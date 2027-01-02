/**
 * "Also in Strand" on the home page: plays a short clip of each feature in turn.
 * Choosing a feature stops the autoplay. With reduced motion, or if the browser
 * won't play video, each feature shows its finished screen instead.
 */
(function () {
  'use strict';

  var root = document.querySelector('[data-features]');
  if (!root) return;

  var Strand = window.Strand;
  var items = Array.prototype.slice.call(root.querySelectorAll('.fx__item'));
  var scenes = Array.prototype.slice.call(root.querySelectorAll('.fx__scene'));
  var stage = root.querySelector('.fx__stage');
  var screen = root.querySelector('.fx__screen');
  var phone = root.querySelector('.fx__phone');
  var disc = root.querySelector('.fx__disc');
  var toggle = root.querySelector('.fx__toggle');
  var caption = root.querySelector('.fx__caption');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  var CAMERA_ENDS = 2.95; // seconds into the scan clip
  var current = 0;
  var auto = true;
  var visible = false;
  var near = false;
  var turn = 0;
  var frame = 0;
  var nextTimer = 0;

  function video(i) { return scenes[i].querySelector('video'); }

  function load(i) {
    var v = video(i);
    if (!v.getAttribute('src')) v.src = v.getAttribute('data-src');
    return v;
  }

  function showToggle() {
    toggle.hidden = reduced.matches;
    toggle.classList.toggle('is-paused', !auto);
    toggle.querySelector('span').textContent = auto ? 'Pause' : 'Play';
  }

  function draw() {
    var v = video(current);
    var live = !v.hidden;
    items[current].style.setProperty('--progress', auto && live ? Math.min(1, v.currentTime / (v.duration || 6)) : 1);
    screen.classList.toggle('is-camera', current === 0 && live && v.currentTime < CAMERA_ENDS);
  }

  function loop() {
    draw();
    frame = video(current).paused ? 0 : requestAnimationFrame(loop);
  }

  function play() {
    if (reduced.matches || !visible) return;
    var v = load(current);
    v.hidden = false;
    var started = v.play();
    if (started) {
      started.then(function () {
        if (!frame) loop();
        if (v === video(current)) load((current + 1) % scenes.length);
      }, function (error) {
        // Low Power Mode and some settings block video: keep the finished screen.
        if (error.name === 'AbortError' || v !== video(current)) return;
        v.hidden = true;
        auto = false;
        showToggle();
        draw();
      });
    }
  }

  function show(i, animate) {
    clearTimeout(nextTimer);
    video(current).pause();
    current = (i + scenes.length) % scenes.length;
    scenes.forEach(function (scene, k) { scene.classList.toggle('is-on', k === current); });
    items.forEach(function (item, k) {
      item.setAttribute('aria-pressed', String(k === current));
      item.style.setProperty('--progress', 0);
    });
    caption.querySelector('strong').textContent = items[current].querySelector('b').textContent;
    caption.querySelector('p').textContent = items[current].querySelector('span').textContent;

    var v = video(current);
    if (reduced.matches) {
      v.hidden = true;
    } else {
      v.hidden = false;
      if (near) load(current);
      if (v.readyState) v.currentTime = 0;
      play();
      if (animate) {
        turn -= 72;
        disc.style.transform = 'rotate(' + turn + 'deg)';
        phone.classList.remove('is-turning');
        void phone.offsetWidth; // restarts the turn
        phone.classList.add('is-turning');
      }
    }
    draw();
  }

  function choose(i) {
    auto = false;
    showToggle();
    show(i, true);
    Strand.track('Demo Interacted', { action: 'feature_selected', feature: items[current].getAttribute('data-feature') });
  }

  items.forEach(function (item, i) {
    item.addEventListener('click', function () { choose(i); });
    video(i).addEventListener('ended', function () {
      if (i !== current || !auto) return;
      nextTimer = setTimeout(function () {
        if (auto && visible && i === current) show(i + 1, true);
      }, 500);
    });
  });

  toggle.addEventListener('click', function () {
    auto = !auto;
    showToggle();
    clearTimeout(nextTimer);
    if (!auto) video(current).pause();
    else if (video(current).ended) show(current + 1, true);
    else play();
    draw();
  });

  var startX = null;
  stage.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', function (e) {
    if (startX === null) return;
    var moved = e.changedTouches[0].clientX - startX;
    startX = null;
    if (Math.abs(moved) > 40) choose(current + (moved < 0 ? 1 : -1));
  });

  function onMotionChange() {
    showToggle();
    show(current, false);
  }
  if (reduced.addEventListener) reduced.addEventListener('change', onMotionChange);

  root.classList.add('is-ready');
  showToggle();
  show(0, false);

  // Clips download only when the section is close, and play only while it's on screen.
  new IntersectionObserver(function (entries, observer) {
    if (!entries[entries.length - 1].isIntersecting) return;
    observer.disconnect();
    near = true;
    if (!reduced.matches) load(current);
  }, { rootMargin: '600px 0px' }).observe(stage);

  new IntersectionObserver(function (entries) {
    visible = entries[entries.length - 1].isIntersecting;
    var v = video(current);
    if (reduced.matches) return;
    if (!visible) v.pause();
    else if (!v.ended) play();
    else if (auto) show(current + 1, true);
  }, { threshold: 0.35 }).observe(stage);
})();
