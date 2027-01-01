/* KAIVALYA — shared interactions (vanilla JavaScript).
   Each module checks that its markup exists, so one file serves every page. */
(function () {
  'use strict';

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Header, mobile menu, active navigation ---------- */
  var header = $('.site-header');
  var toggle = $('.nav-toggle');
  var toTop = $('.to-top');

  function setMenu(open) {
    header.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    $('.sr-only', toggle).textContent = open ? 'Close menu' : 'Open menu';
  }
  toggle.addEventListener('click', function () { setMenu(!header.classList.contains('open')); });
  $$('.menu a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && header.classList.contains('open')) { setMenu(false); toggle.focus(); }
  });
  document.addEventListener('click', function (e) {
    if (!header.contains(e.target)) setMenu(false);
  });
  window.addEventListener('resize', function () { if (window.innerWidth > 1060) setMenu(false); });

  var page = location.pathname.split('/').pop() || 'index.html';
  $$('.menu a:not(.btn), .site-footer a[href$=".html"]:not(.brand)').forEach(function (a) {
    if (a.getAttribute('href') === page) a.setAttribute('aria-current', 'page');
  });

  /* ---------- Scroll state and back to top ---------- */
  function onScroll() {
    header.classList.toggle('scrolled', window.scrollY > 40);
    toTop.classList.toggle('show', window.scrollY > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  toTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    $('.brand').focus({ preventScroll: true });
  });

  /* ---------- Smooth scrolling for on-page links ---------- */
  $$('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      var target = document.getElementById(link.getAttribute('href').slice(1));
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    });
  });

  /* ---------- Scroll reveal ---------- */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('in'); observer.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(function (el) { observer.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Timetable filtering ---------- */
  var filters = $$('[data-filter]');
  if (filters.length) {
    var applyFilter = function (value) {
      var total = 0;
      $$('.day').forEach(function (day) {
        var visible = 0;
        $$('tbody tr', day).forEach(function (row) {
          var match = value === 'all' || row.dataset.tags.split(' ').indexOf(value) > -1;
          row.hidden = !match;
          if (match) visible++;
        });
        day.hidden = visible === 0;
        total += visible;
      });
      filters.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.filter === value)); });
      $('#filter-status').textContent = 'Showing ' + total + (total === 1 ? ' class' : ' classes') +
        (value === 'all' ? ' this week.' : ' for ' + value + '.');
    };
    filters.forEach(function (b) { b.addEventListener('click', function () { applyFilter(b.dataset.filter); }); });
    applyFilter('all');
  }

  /* ---------- FAQ accordion ---------- */
  $$('.faq button').forEach(function (button) {
    button.addEventListener('click', function () {
      var open = button.getAttribute('aria-expanded') !== 'true';
      $$('.faq button', button.closest('.faq')).forEach(function (other) {
        var isThis = other === button && open;
        other.setAttribute('aria-expanded', String(isThis));
        document.getElementById(other.getAttribute('aria-controls')).classList.toggle('open', isThis);
      });
    });
  });

  /* ---------- Testimonial slider ---------- */
  var slider = $('.slider');
  if (slider) {
    var slides = $$('.slide', slider);
    var dots = $$('.dot', slider);
    var pauseButton = $('[data-pause]', slider);
    var current = 0, timer = null, userPaused = reduced, hovering = false;

    var show = function (n) {
      current = (n + slides.length) % slides.length;
      slides.forEach(function (s, i) {
        s.classList.toggle('active', i === current);
        s.setAttribute('aria-hidden', String(i !== current));
      });
      dots.forEach(function (d, i) { d.setAttribute('aria-current', String(i === current)); });
    };
    var schedule = function () {
      clearInterval(timer);
      pauseButton.textContent = userPaused ? '▶' : '❚❚';
      pauseButton.setAttribute('aria-label', userPaused ? 'Play testimonials' : 'Pause testimonials');
      if (!userPaused && !hovering) timer = setInterval(function () { show(current + 1); }, 7000);
    };
    $('[data-prev]', slider).addEventListener('click', function () { show(current - 1); schedule(); });
    $('[data-next]', slider).addEventListener('click', function () { show(current + 1); schedule(); });
    dots.forEach(function (d, i) { d.addEventListener('click', function () { show(i); schedule(); }); });
    pauseButton.addEventListener('click', function () { userPaused = !userPaused; schedule(); });
    slider.addEventListener('mouseenter', function () { hovering = true; schedule(); });
    slider.addEventListener('mouseleave', function () { hovering = false; schedule(); });
    show(0);
    schedule();
  }

  /* ---------- Breathing exercise ---------- */
  var breath = $('#breath');
  if (breath) {
    var patterns = {
      calm:  [['Breathe in', 4, 1], ['Breathe out', 6, 0.55]],
      even:  [['Breathe in', 5, 1], ['Breathe out', 5, 0.55]],
      box:   [['Breathe in', 4, 1], ['Hold', 4, 1], ['Breathe out', 4, 0.55], ['Hold', 4, 0.55]]
    };
    var start = $('#breath-start'), circle = $('.orb i', breath), label = $('#breath-label'),
        count = $('#breath-count'), announce = $('#breath-announce');
    var tick = null, running = false, step = 0, left = 0, rounds = 0;

    var enter = function () {
      var pattern = patterns[$('input[name="pattern"]:checked').value];
      var phase = pattern[step];
      left = phase[1];
      label.textContent = phase[0];
      count.textContent = left;
      announce.textContent = phase[0];
      circle.style.transitionDuration = phase[1] + 's';
      circle.style.transform = 'scale(' + phase[2] + ')';
    };
    var stop = function (message) {
      running = false;
      clearInterval(tick);
      start.textContent = 'Begin breathing';
      label.textContent = message || 'Ready';
      count.textContent = '';
      announce.textContent = message || 'Stopped';
      circle.style.transitionDuration = '1s';
      circle.style.transform = 'scale(.55)';
    };
    var begin = function () {
      running = true; step = 0; rounds = 0;
      start.textContent = 'Stop';
      enter();
      tick = setInterval(function () {
        left--;
        if (left > 0) { count.textContent = left; return; }
        var pattern = patterns[$('input[name="pattern"]:checked').value];
        step = (step + 1) % pattern.length;
        if (step === 0 && ++rounds === 6) { stop('Well done'); return; }
        enter();
      }, 1000);
    };
    start.addEventListener('click', function () { if (running) stop(); else begin(); });
    $$('input[name="pattern"]').forEach(function (i) { i.addEventListener('change', function () { if (running) stop(); }); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && running) stop(); });
  }

  /* ---------- Contact form (demonstration only: nothing is transmitted) ---------- */
  var form = $('#booking-form');
  if (form) {
    var status = $('#form-status');
    var params = new URLSearchParams(location.search);
    var chosen = params.get('class');
    if (chosen) {
      $$('option', form.elements.preferred).forEach(function (o) { if (o.value === chosen) o.selected = true; });
    }
    if (params.get('slot')) {
      form.elements.message.value = 'I would like to join: ' + params.get('slot').slice(0, 120) + '.';
    }

    var rules = {
      name: function (v) { return v.length < 2 ? 'Please enter your name (at least 2 characters).' : ''; },
      email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Please enter an email address like name@example.com.'; },
      phone: function (v) {
        var digits = v.replace(/\D/g, '').length;
        return /^\+?[\d\s().-]+$/.test(v) && digits >= 7 && digits <= 15 ? '' : 'Please enter a phone number with 7 to 15 digits.';
      },
      preferred: function (v) { return v ? '' : 'Please choose a class, or "Not sure yet".'; },
      message: function (v) { return v.length < 10 ? 'Please write at least 10 characters.' : ''; }
    };
    var validate = function (name) {
      var field = form.elements[name];
      var error = rules[name](field.value.trim());
      field.setAttribute('aria-invalid', String(!!error));
      document.getElementById(name + '-error').textContent = error;
      return !error;
    };
    Object.keys(rules).forEach(function (name) {
      var field = form.elements[name];
      field.addEventListener('blur', function () { if (field.value) validate(name); });
      field.addEventListener('input', function () {
        status.hidden = true;
        if (field.getAttribute('aria-invalid') === 'true') validate(name);
      });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var invalid = Object.keys(rules).filter(function (name) { return !validate(name); });
      if (invalid.length) { status.hidden = true; form.elements[invalid[0]].focus(); return; }
      var first = form.elements.name.value.trim().split(/\s+/)[0];
      $('p', status).textContent = 'Thank you, ' + first + '. Your details passed every check. This is a demonstration form, so nothing has been sent or stored and no class has been booked.';
      form.reset();
      status.hidden = false;
      status.focus();
    });
  }

  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
