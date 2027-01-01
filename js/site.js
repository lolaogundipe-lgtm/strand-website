/*
 * Shared behaviour: device detection, config links, the install sheet, forms
 * and the two home page demos. Other scripts use window.Strand.
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var config = window.STRAND_CONFIG || {};

  /* ---------- Device ---------- */

  // The app is iPhone only, so iPad and Mac count as desktop.
  var ua = navigator.userAgent || '';
  var device = /iPhone|iPod/.test(ua) ? 'iphone' : /Android/.test(ua) ? 'android' : 'desktop';

  function each(selector, fn, scope) {
    Array.prototype.forEach.call((scope || document).querySelectorAll(selector), fn);
  }

  each('[data-device]', function (el) {
    el.hidden = el.getAttribute('data-device').split(' ').indexOf(device) === -1;
  });

  /* ---------- Config ---------- */

  // Placeholders are all capitals, such as 'WEB_APP_URL'.
  function setting(key) {
    var value = config[key];
    return value && !/^[A-Z_]+$/.test(value) ? value : '';
  }

  var unset = ['TESTFLIGHT_URL', 'TESTFLIGHT_APP_URL', 'WEB_APP_URL', 'FORMS_ENDPOINT', 'MIXPANEL_TOKEN', 'CONTACT_EMAIL']
    .filter(function (key) { return !setting(key); });
  if (unset.length) {
    console.warn('Strand: not set in site.config.js, so the parts that need them are hidden or off: ' + unset.join(', '));
  }

  // Controls that need a setting start hidden in the markup.
  each('[data-config-href]', function (link) {
    var key = link.getAttribute('data-config-href');
    var value = setting(key);
    if (!value) return;
    link.href = key === 'CONTACT_EMAIL' ? 'mailto:' + value : value;
    if (link.hasAttribute('data-config-text')) link.textContent = value;
    link.hidden = false;
  });
  each('[data-requires]', function (el) {
    el.hidden = !setting(el.getAttribute('data-requires'));
  });

  /* ---------- Source: how this visit started ---------- */

  function readSource() {
    var key = 'strand_source';
    try {
      var saved = sessionStorage.getItem(key);
      if (saved) return JSON.parse(saved);
    } catch (e) { /* storage can be blocked */ }

    var params = new URLSearchParams(location.search);
    var referrer = '';
    try { referrer = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) { /* not a URL */ }
    if (referrer === location.hostname) referrer = '';
    // An address pasted into a link must never reach analytics or the sheet.
    function clean(name) {
      var value = (params.get(name) || '').slice(0, 64);
      return value.indexOf('@') === -1 ? value : '';
    }
    var campaign = clean('utm_campaign');
    var source = clean('utm_source') || clean('src') || referrer || 'direct';
    var result = {
      // One short string: this is what the forms store.
      source: (campaign ? source + ' / ' + campaign : source).slice(0, 64),
      utm_source: clean('utm_source'),
      utm_campaign: campaign,
      src: clean('src'),
      referrer_host: referrer
    };
    try { sessionStorage.setItem(key, JSON.stringify(result)); } catch (e) { /* storage can be blocked */ }
    return result;
  }
  var source = readSource();

  // Analytics may be off or blocked. Nothing here waits for it.
  function track(name, props) {
    try { if (window.StrandAnalytics) window.StrandAnalytics.track(name, props); } catch (e) { /* ignore */ }
  }

  /* ---------- Forms ---------- */

  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var TRY_AGAIN = 'That didn’t go through. Check your connection and try again.';

  function post(body) {
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 20000);
    // text/plain keeps this a simple request, so Apps Script gets no CORS preflight.
    return fetch(setting('FORMS_ENDPOINT'), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
      signal: controller.signal
    }).then(function (response) {
      return response.json();
    }).then(function (result) {
      if (!result || result.ok !== true) throw new Error((result && result.error) || 'server');
    }).finally(function () { clearTimeout(timer); });
  }

  /*
   * options.list     list name, when it isn't the form's data-list
   * options.extra    function returning more fields for the request
   * options.success  called instead of showing the form's data-success text
   */
  function setUpForm(form, options) {
    options = options || {};
    var list = options.list || form.getAttribute('data-list');
    var message = form.querySelector('[data-form-message]');
    var button = form.querySelector('[type="submit"]');
    var label = button.textContent;
    var busy = false;

    function say(text, state) {
      message.setAttribute('data-state', state || '');
      message.textContent = text;
    }

    function validate() {
      var errors = [];
      var first = null;
      each('input[required]', function (input) {
        var ok = input.type === 'checkbox' ? input.checked : EMAIL.test(input.value.trim());
        if (ok) { input.removeAttribute('aria-invalid'); return; }
        input.setAttribute('aria-invalid', 'true');
        errors.push(input.getAttribute('data-error') || 'Enter a valid email.');
        first = first || input;
      }, form);
      if (first) { say(errors.join(' '), 'error'); first.focus(); }
      return !first;
    }

    function setBusy(on) {
      busy = on;
      if (on) button.style.minWidth = button.offsetWidth + 'px';
      button.disabled = on;
      button.setAttribute('aria-busy', String(on));
      button.textContent = on ? 'Sending…' : label;
      if (!on) button.style.minWidth = '';
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (busy || !validate()) return;

      var body = { list: list, email: form.elements.email.value.trim(), company: form.elements.company.value };
      each('input[type="checkbox"]', function (box) { body[box.name] = box.checked; }, form);
      var extra = options.extra ? options.extra() : {};
      Object.keys(extra).forEach(function (key) { body[key] = extra[key]; });
      body.source = source.source;

      say('');
      setBusy(true);
      track('Email Signup Submitted', { list: list });
      post(body).then(function () {
        setBusy(false);
        track('Email Signup Succeeded', { list: list });
        form.reset();
        if (options.success) return options.success();
        button.focus({ preventScroll: true });
        say(form.getAttribute('data-success'), 'success');
      }, function (error) {
        track('Email Signup Failed', { list: list });
        setBusy(false);
        if (error.message === 'bad_email') {
          form.elements.email.setAttribute('aria-invalid', 'true');
          say('Enter a valid email.', 'error');
          form.elements.email.focus();
          return;
        }
        button.textContent = 'Try again';
        button.focus({ preventScroll: true });
        say(TRY_AGAIN, 'error');
      });
    });
  }

  each('[data-form]', function (form) {
    var isUpdates = form.getAttribute('data-list') === 'updates';
    setUpForm(form, { list: isUpdates && device === 'android' ? 'android' : undefined });
  });

  each('[data-link-request]', function (details) {
    details.addEventListener('toggle', function () {
      if (!details.open) return;
      track('Link Email Requested', { location: details.getAttribute('data-link-request') });
      details.querySelector('input[type="email"]').focus();
    });
  });

  /* ---------- Calls to action and the install sheet ---------- */

  var sheet = document.getElementById('install-sheet');
  var updates = document.getElementById('updates');
  var webApp = setting('WEB_APP_URL');
  // Until the web app address is set, Android visitors can only leave an email.
  var updatesOnly = device === 'android' && !webApp;
  var ctaLabels = {
    iphone: 'Get the beta',
    android: webApp ? 'Open Strand on the web' : 'Email me beta updates',
    desktop: 'Send to my iPhone'
  };

  function goToUpdates() {
    updates.scrollIntoView();
    updates.querySelector('input[type="email"]').focus({ preventScroll: true });
  }

  each('[data-cta="beta"]', function (cta) {
    if (!cta.hasAttribute('data-fixed-label')) cta.textContent = ctaLabels[device];
    if (updatesOnly) cta.href = '/#updates';
  });

  function panelHeading() {
    var heading = null;
    each('[data-device]', function (panel) {
      if (!panel.hidden) heading = panel.querySelector('h2');
    }, sheet);
    return heading;
  }

  if (sheet && typeof sheet.showModal === 'function') {
    var opener = null;
    var afterClose = null;

    each('[data-cta="beta"]', function (cta) {
      if (!updatesOnly) cta.setAttribute('aria-haspopup', 'dialog');
      cta.addEventListener('click', function (event) {
        // Leave "open in a new tab" alone.
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        if (updatesOnly) return goToUpdates();
        opener = cta;
        var heading = panelHeading();
        sheet.setAttribute('aria-labelledby', heading.id);
        sheet.showModal();
        root.classList.add('sheet-open');
        sheet.scrollTop = 0;
        heading.focus({ preventScroll: true });
        track('Install Sheet Opened', { location: cta.getAttribute('data-location'), device_class: device });
      });
    });

    sheet.addEventListener('click', function (event) {
      if (event.target !== sheet) return;
      // The padding belongs to the sheet too, so check the point as well.
      var box = sheet.getBoundingClientRect();
      var inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
      if (!inside) sheet.close();
    });

    sheet.addEventListener('close', function () {
      root.classList.remove('sheet-open');
      if (afterClose) afterClose();
      else if (opener) opener.focus({ preventScroll: true });
      afterClose = null;
      opener = null;
    });
  }

  // "Email me beta updates" on the home page; elsewhere it is a normal link.
  each('[data-go-updates]', function (link) {
    link.addEventListener('click', function (event) {
      if (!updates) return;
      event.preventDefault();
      afterClose = goToUpdates;
      sheet.close();
    });
  });

  each('[data-step="skip_to_invite"]', function (link) {
    link.addEventListener('click', function (event) {
      event.preventDefault();
      var step = document.getElementById(link.getAttribute('href').slice(1));
      var invite = step.querySelector('a:not([hidden])') || step;
      invite.focus({ preventScroll: true });
      step.scrollIntoView({ block: 'nearest' });
    });
  });

  // The form is revealed by this script, so arriving on /#updates needs a nudge.
  if (updates && location.hash === '#updates') updates.scrollIntoView();

  /* ---------- Routine picker ---------- */

  each('[data-routine]', function (pill, index, pills) {
    pill.addEventListener('click', function () {
      Array.prototype.forEach.call(pills, function (other) { other.setAttribute('aria-pressed', String(other === pill)); });
      document.getElementById('routine-line').textContent = pill.getAttribute('data-line');
      track('Demo Interacted', { action: 'routine_selected', routine: pill.getAttribute('data-routine') });
    });
  });

  /* ---------- Coin demo ---------- */

  var coin = document.getElementById('coin');
  if (coin) {
    var word = document.getElementById('coin-word');
    var sub = document.getElementById('coin-sub');
    var toast = document.getElementById('coin-toast');
    var toastMessage = document.getElementById('coin-message');
    var undo = document.getElementById('coin-undo');
    var saved = false;

    var setSaved = function (next) {
      saved = next;
      word.textContent = saved ? 'SAVED' : 'TAP';
      sub.textContent = saved ? 'Sunday reset' : 'to log';
      toastMessage.textContent = saved ? 'Wash day saved. 6 wash days in a row.' : 'Try it: tap the coin.';
      toast.classList.toggle('toast--saved', saved);
      toast.classList.toggle('on-dark', saved);
      undo.hidden = !saved;
      coin.setAttribute('aria-label', saved ? 'Saved Sunday reset. Tap again to undo' : 'Try it: tap to log your usual routine');
    };

    coin.addEventListener('click', function () {
      setSaved(!saved);
      track('Demo Interacted', { action: 'coin_tapped', saved: saved });
    });
    undo.addEventListener('click', function () {
      setSaved(false);
      coin.focus();
    });
  }

  window.Strand = { device: device, setting: setting, source: source, track: track, setUpForm: setUpForm, each: each };
})();
