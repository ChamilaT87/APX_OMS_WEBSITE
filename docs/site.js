// APX-OMS public site behaviour (redesign, Dec 2026). Plain JavaScript, no libraries.
(function () {
  'use strict';
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasIO = 'IntersectionObserver' in window;

  // Top bar: transparent over the dark hero, solid once the page scrolls.
  const bar = document.querySelector('.topbar');
  const onScroll = () => bar.classList.toggle('solid', window.scrollY > 40 || document.getElementById('site-nav').classList.contains('open'));
  onScroll(); window.addEventListener('scroll', onScroll, { passive: true });

  // Small-screen menu: open/close, and close after a link is chosen.
  const toggle = document.querySelector('.nav-toggle'), nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => { const open = nav.classList.toggle('open'); toggle.setAttribute('aria-expanded', String(open)); onScroll(); });
    nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); onScroll(); }));
  }

  // Sections fade up once as they come into view.
  const reveals = document.querySelectorAll('.reveal');
  if (still || !hasIO) reveals.forEach(el => el.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: 0.15 });
    reveals.forEach(el => io.observe(el));
  }

  // Ribbon figures count up once, the first time they are on screen.
  document.querySelectorAll('.count').forEach(el => {
    const to = +el.dataset.to, plus = 'plus' in el.dataset;
    const show = v => { el.textContent = v.toLocaleString('en-US') + (plus && v === to ? '+' : ''); };
    if (still || !hasIO) return show(to);
    show(0);
    const io = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return; io.disconnect();
      const t0 = performance.now(), d = 1400;
      const step = t => { const k = Math.min(1, (t - t0) / d); show(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }, { threshold: 0.6 });
    io.observe(el);
  });

  // Hero: the stack of screens tilts a little with the pointer.
  const stack = document.querySelector('.hero-stack'), hero = document.querySelector('.hero');
  if (stack && hero && !still && window.matchMedia('(pointer: fine)').matches) {
    hero.addEventListener('pointermove', ev => {
      const r = hero.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width - 0.5, y = (ev.clientY - r.top) / r.height - 0.5;
      stack.style.setProperty('--ry', (x * 8).toFixed(2) + 'deg'); stack.style.setProperty('--rx', (-y * 6).toFixed(2) + 'deg');
    });
    hero.addEventListener('pointerleave', () => { stack.style.setProperty('--ry', '0deg'); stack.style.setProperty('--rx', '0deg'); });
  }

  // Story: the step in the middle of the screen picks the pinned screenshot.
  const steps = [...document.querySelectorAll('.story-step')];
  const pics = [...document.querySelectorAll('.story-pics img')], dots = [...document.querySelectorAll('.story-dots i')];
  const pick = i => {
    steps.forEach((s, n) => s.classList.toggle('on', n === i));
    pics.forEach((p, n) => { p.classList.toggle('on', n === i); if (Math.abs(n - i) <= 1) p.loading = 'eager'; });
    dots.forEach((d, n) => d.classList.toggle('on', n <= i));
  };
  if (steps.length) {
    pick(0);
    if (hasIO) {
      const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) pick(+en.target.dataset.i); }), { rootMargin: '-45% 0px -45% 0px' });
      steps.forEach(s => io.observe(s));
    }
  }

  // Showcase: one screen at a time; plays on its own while on screen, pauses on hover/focus; tabs, arrows, keys, swipe.
  const sc = document.querySelector('.showcase');
  if (!sc) return;
  const slides = [...sc.querySelectorAll('.sc-slide')], tabs = [...sc.querySelectorAll('.sc-tab')];
  const fill = sc.querySelector('.sc-progress i'), count = sc.querySelector('.sc-count'), play = sc.querySelector('.sc-play');
  const DUR = 6000;
  let at = 0, playing = !still, held = false, visible = !hasIO, elapsed = 0, last = performance.now();
  const show = n => {
    const prev = at; at = (n + slides.length) % slides.length; elapsed = 0;
    slides.forEach((s, i) => { s.classList.toggle('on', i === at); s.classList.toggle('out', i === prev && prev !== at); s.setAttribute('aria-hidden', String(i !== at)); });
    const area = slides[at].dataset.area;
    tabs.forEach(t => t.setAttribute('aria-selected', String(t.textContent === area)));
    count.textContent = (at + 1) + ' / ' + slides.length;
    const next = slides[(at + 1) % slides.length].querySelector('img'); if (next) next.loading = 'eager';
  };
  show(0);
  const tick = t => {
    const dt = t - last; last = t;
    if (playing && !held && visible) { elapsed += dt; if (elapsed >= DUR) show(at + 1); }
    fill.style.width = Math.min(100, elapsed / DUR * 100) + '%';
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  if (hasIO) new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0.3 }).observe(sc);
  sc.querySelector('.sc-arrow.next').addEventListener('click', () => show(at + 1));
  sc.querySelector('.sc-arrow.prev').addEventListener('click', () => show(at - 1));
  tabs.forEach(t => t.addEventListener('click', () => show(+t.dataset.go)));
  const setPlay = p => { playing = p; play.textContent = p ? 'Pause' : 'Play'; play.setAttribute('aria-pressed', String(p)); };
  setPlay(playing);
  play.addEventListener('click', () => setPlay(!playing));
  sc.addEventListener('mouseenter', () => { held = true; }); sc.addEventListener('mouseleave', () => { held = false; });
  sc.addEventListener('focusin', () => { held = true; }); sc.addEventListener('focusout', () => { held = false; });
  sc.addEventListener('keydown', ev => { if (ev.key === 'ArrowRight') show(at + 1); if (ev.key === 'ArrowLeft') show(at - 1); });
  let x0 = null;
  sc.addEventListener('touchstart', ev => { x0 = ev.touches[0].clientX; }, { passive: true });
  sc.addEventListener('touchend', ev => { if (x0 === null) return; const dx = ev.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) show(at + (dx < 0 ? 1 : -1)); x0 = null; });
})();
