/* /research/: six questions, then one of three outcomes. Needs js/site.js. */
(function () {
  'use strict';

  var IPHONE = 'iPhone (iOS 16 or later)';
  var QUESTIONS = [
    { id: 'phone', title: 'Which phone do you use?', options: [IPHONE, 'Android', 'An older iPhone'] },
    { id: 'last_wash', title: 'When was your last wash day?', options: ['This week', '1–2 weeks ago', 'Longer ago'] },
    { id: 'routine', title: 'How would you describe your routine?', options: ['I follow a named method', 'My own routine I repeat', 'It changes most times', 'No set routine'] },
    { id: 'tracking', title: 'How do you keep track of what you use and how it went?', options: ['Notes app', 'Photos', 'Spreadsheet or doc', 'Another app', 'Memory', 'I don’t'] },
    { id: 'tries_new', title: 'How often do you try a new product or technique?', options: ['Most wash days', 'About monthly', 'A few times a year', 'Rarely'] },
    { id: 'commit', title: 'Can you log your wash days in Strand for 4 weeks and answer a 2-minute check-in each week?', options: ['Yes', 'Not sure'] }
  ];

  var Strand = window.Strand;
  var $ = function (id) { return document.getElementById(id); };
  var optionList = $('options');
  var wide = window.matchMedia('(min-width: 900px)');
  var answers = {};
  var index = 0;
  var screen = 'intro';
  var reported = '';

  function segment() {
    if (answers.tracking === 'Memory' || answers.tracking === 'I don’t') return 'memory_only';
    if (answers.tries_new === 'Most wash days' || answers.tries_new === 'About monthly') return 'experimenter';
    return 'core';
  }

  function isFit() {
    return answers.commit === 'Yes' &&
      answers.last_wash !== 'Longer ago' &&
      !(answers.routine === 'No set routine' && answers.tries_new === 'Rarely');
  }

  function show(name, moveFocus) {
    screen = name;
    ['intro', 'question', 'email', 'yes', 'open', 'web'].forEach(function (id) { $('screen-' + id).hidden = id !== name; });

    var done = name === 'intro' ? 0 : name === 'question' ? index : name === 'web' ? 1 : QUESTIONS.length;
    Strand.each('#bars i', function (bar, i) { bar.classList.toggle('is-done', i < done); });
    $('answer-count').textContent = done + ' of ' + QUESTIONS.length;

    var count = 'Question ' + (index + 1) + ' of ' + QUESTIONS.length;
    $('question-count').textContent = count;
    $('progress').textContent = name === 'question' ? count : name === 'intro' ? 'About a minute' : '';

    if (moveFocus === false) return;
    window.scrollTo(0, 0);
    var target = name === 'intro' ? $('start') : $('screen-' + name).querySelector('[tabindex="-1"]');
    target.focus({ preventScroll: true });
  }

  function showQuestion() {
    var question = QUESTIONS[index];
    $('question-h').textContent = question.title;
    optionList.textContent = '';
    question.options.forEach(function (label, i) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'option';
      button.setAttribute('aria-pressed', String(answers[question.id] === label));
      var key = document.createElement('span');
      key.className = 'label desktop-view';
      key.setAttribute('aria-hidden', 'true');
      key.textContent = i + 1;
      button.append(key, label);
      button.addEventListener('click', function () { answer(label); });
      optionList.append(button);
    });
    show('question');
  }

  function finish(name, outcome) {
    var props = { outcome: outcome };
    if (outcome !== 'web_app') props.segment = segment();
    // Going back and landing on the same result again isn't a second completion.
    if (reported !== outcome) Strand.track('Research Screener Completed', props);
    reported = outcome;
    show(name);
  }

  function answer(label) {
    var id = QUESTIONS[index].id;
    answers[id] = label;
    Strand.track('Research Question Answered', { question: id, answer: label });

    if (id === 'phone' && label !== IPHONE) {
      // The Android wording doesn't apply to someone with an older iPhone.
      Strand.each('[data-phone-note]', function (el) { el.hidden = el.getAttribute('data-phone-note') !== label || !Strand.setting('WEB_APP_URL'); });
      return finish('web', 'web_app');
    }
    if (index < QUESTIONS.length - 1) {
      index += 1;
      return showQuestion();
    }
    if (isFit()) finish('email', 'fit');
    else finish('open', 'open_beta');
  }

  function back() {
    if (screen !== 'question') return showQuestion(); // an outcome: back to the last question
    if (index === 0) return show('intro');
    index -= 1;
    showQuestion();
  }

  $('start').addEventListener('click', function () {
    index = 0;
    Strand.track('Research Screener Started');
    showQuestion();
  });
  Strand.each('[data-back]', function (button) { button.addEventListener('click', back); });

  // Number keys answer a question on wide screens.
  document.addEventListener('keydown', function (event) {
    if (screen !== 'question' || !wide.matches || event.repeat) return;
    if (event.metaKey || event.ctrlKey || event.altKey || !/^[1-6]$/.test(event.key)) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName) || event.target.isContentEditable) return;
    var option = optionList.children[Number(event.key) - 1];
    if (option) option.click();
  });

  Strand.setUpForm($('research-form'), {
    extra: function () { return { answers: answers, segment: segment() }; },
    success: function () { show('yes'); }
  });

  show('intro', false);
})();
