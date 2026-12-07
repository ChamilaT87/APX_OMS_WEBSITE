/* APX_OMS public site: small behaviours only. No libraries, no tracking,
   nothing sent anywhere. Every effect respects "reduce motion". */
(function () {
  'use strict';
  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Top bar: solid once the page scrolls past the dark head. */
  var bar = document.querySelector('.topbar');
  function onScroll() { if (bar) bar.classList.toggle('solid', window.scrollY > 24); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Mobile menu: one button opens and closes it; Escape closes it. */
  var toggle = document.querySelector('.nav-toggle');
  if (toggle && bar) {
    toggle.addEventListener('click', function () {
      var open = bar.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && bar.classList.contains('open')) {
        bar.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });
  }

  /* Theme: light by default; the choice stays on this device (localStorage). */
  var themeBtn = document.querySelector('.theme-toggle');
  function setTheme(dark) {
    doc.dataset.theme = dark ? 'dark' : 'light';
    if (themeBtn) themeBtn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    try { localStorage.setItem('apx-theme', dark ? 'dark' : 'light'); } catch (e) { /* storage blocked: keep for this page only */ }
  }
  if (themeBtn) {
    themeBtn.setAttribute('aria-pressed', doc.dataset.theme === 'dark' ? 'true' : 'false');
    themeBtn.addEventListener('click', function () { setTheme(doc.dataset.theme !== 'dark'); });
  }

  /* Hero: the stack of screens tilts a little with the pointer. */
  var stack = document.querySelector('.hero-stack');
  if (stack && !reduce && window.matchMedia('(pointer: fine)').matches) {
    var hero = document.querySelector('.hero');
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      stack.style.setProperty('--ry', (x * 8).toFixed(2) + 'deg');
      stack.style.setProperty('--rx', (-y * 6).toFixed(2) + 'deg');
    });
    hero.addEventListener('pointerleave', function () {
      stack.style.setProperty('--ry', '0deg');
      stack.style.setProperty('--rx', '0deg');
    });
  }

  /* Story: the step in the middle of the screen picks the pinned picture;
     stations before it on the rail show as checked. */
  var steps = document.querySelectorAll('.story-step');
  if (steps.length && 'IntersectionObserver' in window) {
    var pics = document.querySelectorAll('.story-pics img');
    var stations = document.querySelectorAll('.rail li');
    var show = function (i) {
      steps.forEach(function (s) { s.classList.toggle('on', +s.dataset.i === i); });
      pics.forEach(function (p) { p.classList.toggle('on', +p.dataset.i === i); });
      stations.forEach(function (s) {
        var n = +s.dataset.i;
        s.classList.toggle('on', n === i);
        s.classList.toggle('done', n < i);
      });
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) show(+en.target.dataset.i); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach(function (s) { io.observe(s); });
    show(0);
  }

  /* Screen gallery: tabs by area, arrows, keyboard, autoplay with a pause button.
     Autoplay is off for "reduce motion" and stops for good once the visitor takes over. */
  var sc = document.querySelector('.showcase');
  if (sc) {
    var slides = sc.querySelectorAll('.sc-slide');
    var tabs = sc.querySelectorAll('.sc-tab');
    var count = sc.querySelector('.sc-count');
    var prog = sc.querySelector('.sc-progress i');
    var play = sc.querySelector('.sc-play');
    var cur = 0, timer = null, playing = !reduce, DWELL = 6000, started = 0, raf = 0;
    var go = function (i) {
      cur = (i + slides.length) % slides.length;
      slides.forEach(function (s, k) {
        s.classList.toggle('on', k === cur);
        s.setAttribute('aria-hidden', k === cur ? 'false' : 'true');
        var img = s.querySelector('img');
        if (k === cur && img && img.loading === 'lazy') img.loading = 'eager';
      });
      var area = slides[cur].dataset.area;
      tabs.forEach(function (t) { t.setAttribute('aria-current', t.dataset.area === area ? 'true' : 'false'); });
      if (count) count.textContent = (cur + 1) + ' / ' + slides.length;
      restart();
    };
    var tick = function (t) {
      if (!playing) return;
      var p = Math.min(1, (t - started) / DWELL);
      if (prog) prog.style.width = (p * 100) + '%';
      if (p >= 1) { go(cur + 1); return; }
      raf = requestAnimationFrame(tick);
    };
    var restart = function () {
      cancelAnimationFrame(raf);
      if (prog) prog.style.width = '0';
      if (playing) { started = performance.now(); raf = requestAnimationFrame(tick); }
    };
    var setPlaying = function (on) {
      playing = on;
      if (play) { play.textContent = on ? 'Pause' : 'Play'; play.setAttribute('aria-pressed', on ? 'true' : 'false'); }
      restart();
    };
    var takeOver = function () { if (playing) setPlaying(false); };
    sc.querySelector('.sc-arrow.prev').addEventListener('click', function () { takeOver(); go(cur - 1); });
    sc.querySelector('.sc-arrow.next').addEventListener('click', function () { takeOver(); go(cur + 1); });
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        takeOver();
        for (var k = 0; k < slides.length; k++) { if (slides[k].dataset.area === t.dataset.area) { go(k); break; } }
      });
    });
    if (play) play.addEventListener('click', function () { setPlaying(!playing); });
    sc.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { takeOver(); go(cur + 1); }
      if (e.key === 'ArrowLeft') { takeOver(); go(cur - 1); }
    });
    /* Pause while the gallery is off screen or hovered, so nothing moves unseen. */
    var hover = false, visible = false;
    sc.addEventListener('pointerenter', function () { hover = true; cancelAnimationFrame(raf); });
    sc.addEventListener('pointerleave', function () { hover = false; if (visible) restart(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        visible = en[0].isIntersecting;
        if (visible && !hover) restart(); else cancelAnimationFrame(raf);
      }, { threshold: 0.4 }).observe(sc);
    }
    setPlaying(playing);
    go(0);
  }
})();
