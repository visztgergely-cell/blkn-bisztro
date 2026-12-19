/* ==========================================================
   BLKN Bistro — main.js
   GSAP + ScrollTrigger + Lenis
   ========================================================== */
(() => {
  const html = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------- helpers that work without GSAP ---------- */
  initHours();
  initMobileMenu();
  initMenuTabs();
  initReviewLoop();
  initEmbers();

  const preloader = $('.preloader');
  if (!window.gsap || reduced) {
    preloader && preloader.remove();
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const target = id === '#top' ? 0 : $(id);
    if (target === null) return;
    e.preventDefault();
    html.classList.remove('menu-open');
    lenis ? lenis.scrollTo(target, { offset: 0, duration: 1.6 }) : window.scrollTo({ top: target ? target.offsetTop : 0, behavior: 'smooth' });
  }));

  /* ---------- text splitting ---------- */
  // letters of one word sit in a nowrap .wordwrap, so a line can only break BETWEEN words, never inside one
  $$('[data-split="chars"]').forEach(el => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map(word =>
      '<span class="wordwrap">' + [...word].map(c => `<span class="char"><span>${c}</span></span>`).join('') + '</span>'
    ).join(' ');
  });
  $$('[data-split="words"]').forEach(el => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map(w => `<span class="word">${w}</span>`).join(' ');
  });

  /* ---------- intro: preloader → hero ---------- */
  const heroChars = $$('.hero__word .char > span');
  gsap.set(heroChars, { yPercent: 110 });
  gsap.set(['.hero__eyebrow', '.hero__sub', '.hero__actions', '.hero__meta li', '.hero__badge', '.nav'], { autoAlpha: 0, y: 20 });

  // 1) loading letters rise in while the bar fills
  // 2) MORPH: each loading letter flies + grows into the exact spot of its big hero letter
  //    while the black loading screen fades away around it (FLIP: measure both, tween the difference)
  // 3) swap to the real hero letters, reveal the rest of the hero
  const preLetters = $$('.preloader__word span');
  const preWord = $('.preloader__word');
  const loading = gsap.timeline({ defaults: { ease: 'expo.out' } })
    .fromTo(preLetters, { y: 0, yPercent: 110 }, { yPercent: 0, duration: 1, stagger: .08 })
    .to('.preloader__bar i', { scaleX: 1, duration: 1.1, ease: 'power2.inOut' }, '<.1');

  const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
  Promise.all([fontsReady, new Promise(r => loading.eventCallback('onComplete', r))]).then(morph);

  function morph() {
    window.scrollTo(0, 0);
    lenis && lenis.scrollTo(0, { immediate: true });
    const targets = $$('.hero__word .char');
    const preSize = parseFloat(getComputedStyle(preLetters[0]).fontSize);
    const heroSize = parseFloat(getComputedStyle($('.hero__word')).fontSize);
    const scale = heroSize / preSize;

    preWord.style.overflow = 'visible';
    const tl = gsap.timeline({ onComplete: () => preloader.remove() });

    preLetters.forEach((letter, i) => {
      const a = letter.getBoundingClientRect();
      const b = targets[i].getBoundingClientRect();
      tl.to(letter, {
        x: (b.left + b.width / 2) - (a.left + a.width / 2),
        y: (b.top + b.height / 2) - (a.top + a.height / 2),
        scale, transformOrigin: '50% 50%',
        duration: 1.5, ease: 'expo.inOut'
      }, i * .05);
    });

    tl.to('.preloader__bar', { autoAlpha: 0, duration: .4 }, 0)
      .to(preloader, { backgroundColor: 'rgba(12, 11, 10, 0)', duration: 1.2, ease: 'power2.inOut' }, .25)
      // hand over to the real hero letters, then fade the flying copies out
      .set(heroChars, { yPercent: 0 }, 1.5 + (preLetters.length - 1) * .05)
      .to(preLetters, { autoAlpha: 0, duration: .2 }, '>')
      .to('.hero__eyebrow, .hero__sub, .hero__actions', { autoAlpha: 1, y: 0, duration: 1, stagger: .1, ease: 'expo.out' }, 1.1)
      .to('.hero__meta li, .hero__badge, .nav', { autoAlpha: 1, y: 0, duration: 1, stagger: .06, ease: 'expo.out' }, 1.3);
  }

  /* ---------- hero scroll-out ---------- */
  // scroll parallax moves the outer .char mask, the intro moves the inner span – separate targets, no conflict
  gsap.to('.hero__word .char', {
    yPercent: i => [-12, -24, -18, -30][i % 4],
    ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
  });
  gsap.to('.hero__inner', {
    autoAlpha: .15, scale: .94, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
  });
  gsap.to('.hero__glow', {
    scale: 1.4, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
  });

  /* glow follows the mouse */
  if (finePointer) {
    const gx = gsap.quickTo('.hero__glow', 'xPercent', { duration: 1.2, ease: 'power3' });
    const gy = gsap.quickTo('.hero__glow', 'yPercent', { duration: 1.2, ease: 'power3' });
    $('.hero').addEventListener('mousemove', e => {
      gx(-50 + (e.clientX / innerWidth - .5) * 40);
      gy(-50 + (e.clientY / innerHeight - .5) * 40);
    });
  }

  /* ---------- nav hide/show ---------- */
  const nav = $('.nav');
  ScrollTrigger.create({
    start: 'top -80',
    onUpdate: self => {
      nav.classList.toggle('is-scrolled', self.scroll() > 80);
      if (!html.classList.contains('menu-open')) nav.classList.toggle('is-hidden', self.direction === 1 && self.scroll() > 400);
    }
  });

  /* ---------- marquee (scroll-velocity reactive) ---------- */
  const track = $('.marquee__track');
  track.innerHTML += track.innerHTML;
  const loop = gsap.to(track, { xPercent: -50, duration: 22, ease: 'none', repeat: -1 });
  ScrollTrigger.create({
    trigger: '.marquee', start: 'top bottom', end: 'bottom top',
    onUpdate: self => {
      const v = self.getVelocity() / 300;
      gsap.to(loop, { timeScale: gsap.utils.clamp(-6, 6, v === 0 ? 1 : v), duration: .2, overwrite: true });
      gsap.to(loop, { timeScale: self.direction === -1 ? -1 : 1, duration: 1, delay: .25 });
    }
  });

  /* ---------- story: word-by-word light-up ---------- */
  gsap.fromTo('.story__text .word', { opacity: .12 }, {
    opacity: 1, stagger: .1, ease: 'none',
    scrollTrigger: { trigger: '.story__text', start: 'top 80%', end: 'bottom 45%', scrub: true }
  });

  /* ---------- parallax photos ---------- */
  $$('[data-parallax]').forEach(el => {
    const amt = parseFloat(el.dataset.parallax);
    gsap.fromTo(el.querySelector('.ph__inner'), { yPercent: -amt }, {
      yPercent: amt, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true }
    });
    gsap.from(el, {
      clipPath: 'inset(100% 0 0 0)', duration: 1.4, ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 85%' }
    });
  });

  /* ---------- photo captions slide in from the side of their photo ---------- */
  $$('.ph__cap').forEach(cap => {
    const fromLeft = cap.dataset.from !== 'right';
    gsap.from(cap, {
      xPercent: fromLeft ? -140 : 140, autoAlpha: 0,
      duration: 1.4, ease: 'expo.out', delay: .5,
      scrollTrigger: { trigger: cap.parentElement, start: 'top 80%' }
    });
  });

  /* ---------- counters ---------- */
  $$('[data-count]').forEach(el => {
    const end = parseFloat(el.dataset.count);
    const dec = parseInt(el.dataset.decimals || 0, 10);
    const suf = el.dataset.suffix || '';
    const obj = { v: 0 };
    gsap.to(obj, {
      v: end, duration: 2, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%' },
      onUpdate: () => { el.textContent = obj.v.toFixed(dec).replace('.', ',') + suf; }
    });
  });

  /* ---------- section headings reveal ---------- */
  $$('.h2, .eyebrow').forEach(el => {
    if (el.closest('.hero')) return;
    gsap.from(el, { y: 40, autoAlpha: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
  });

  /* ---------- platters: pinned horizontal scroll ---------- */
  const mm = gsap.matchMedia();
  mm.add('(min-width: 769px)', () => {
    const section = $('.platters');
    const rail = $('.platters__track');
    const dist = () => rail.scrollWidth - innerWidth;
    const tween = gsap.to(rail, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: {
        trigger: section, start: 'top top', end: () => '+=' + dist(),
        pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1
      }
    });
    $$('.dish', rail).forEach(card => {
      gsap.fromTo(card.querySelector('.ph__inner'), { xPercent: 8 }, {
        xPercent: -8, ease: 'none',
        scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true }
      });
      gsap.from(card.querySelector('.dish__body'), {
        y: 40, autoAlpha: 0, duration: 1, ease: 'expo.out',
        scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 85%' }
      });
    });
  });

  /* ---------- menu items cascade ---------- */
  gsap.from('.menu__list.is-active .item', {
    y: 30, autoAlpha: 0, duration: .9, stagger: .07, ease: 'expo.out',
    scrollTrigger: { trigger: '.menu__panels', start: 'top 85%' }
  });
  document.addEventListener('menu:tab', e => {
    gsap.fromTo($$('.item', e.detail), { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .7, stagger: .05, ease: 'expo.out' });
    ScrollTrigger.refresh();
  });

  /* ---------- reviews ---------- */
  gsap.from('.reviews__score strong', {
    yPercent: 60, autoAlpha: 0, duration: 1.4, ease: 'expo.out',
    scrollTrigger: { trigger: '.reviews', start: 'top 75%' }
  });
  // fade the whole block in (not the rows themselves, so the CSS loop is never disturbed)
  gsap.from('.reviews__rows', {
    autoAlpha: 0, y: 40, duration: 1.4, ease: 'expo.out',
    scrollTrigger: { trigger: '.reviews__rows', start: 'top 90%' }
  });

  /* ---------- visit ---------- */
  gsap.from('.visit__map', {
    clipPath: 'inset(0 0 0 100%)', duration: 1.6, ease: 'expo.inOut',
    scrollTrigger: { trigger: '.visit', start: 'top 70%' }
  });
  gsap.from('.hours li', {
    x: -20, autoAlpha: 0, duration: .8, stagger: .05, ease: 'expo.out',
    scrollTrigger: { trigger: '.hours', start: 'top 85%' }
  });

  /* ---------- CTA ---------- */
  gsap.from('.cta__title .char > span', {
    yPercent: 110, rotate: 8, duration: 1.2, stagger: .035, ease: 'expo.out',
    scrollTrigger: { trigger: '.cta', start: 'top 70%' }
  });
  gsap.from('.cta__phone, .cta__sub', {
    y: 30, autoAlpha: 0, duration: 1, stagger: .1, ease: 'expo.out', delay: .3,
    scrollTrigger: { trigger: '.cta', start: 'top 70%' }
  });

  /* ---------- footer word fills with red ---------- */
  gsap.to('.footer__word', {
    '--fill': '100%', ease: 'none',
    scrollTrigger: { trigger: '.footer__word', start: 'top 95%', end: 'bottom 85%', scrub: true }
  });

  /* ---------- cursor + magnetic buttons ---------- */
  if (finePointer) {
    const cursor = $('.cursor');
    const label = $('.cursor__label');
    const cx = gsap.quickTo(cursor, 'x', { duration: .25, ease: 'power3' });
    const cy = gsap.quickTo(cursor, 'y', { duration: .25, ease: 'power3' });
    window.addEventListener('mousemove', e => { cx(e.clientX); cy(e.clientY); cursor.style.opacity = 1; }, { passive: true });
    document.addEventListener('mouseleave', () => { cursor.style.opacity = 0; });

    $$('a, button').forEach(el => {
      el.addEventListener('mouseenter', () => {
        if (el.dataset.cursor) { label.textContent = el.dataset.cursor; cursor.classList.add('is-label'); }
        else cursor.classList.add('is-hover');
      });
      el.addEventListener('mouseleave', () => cursor.classList.remove('is-hover', 'is-label'));
    });

    $$('[data-magnetic]').forEach(el => {
      const mx = gsap.quickTo(el, 'x', { duration: .6, ease: 'elastic.out(1, .4)' });
      const my = gsap.quickTo(el, 'y', { duration: .6, ease: 'elastic.out(1, .4)' });
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        mx((e.clientX - r.left - r.width / 2) * .3);
        my((e.clientY - r.top - r.height / 2) * .4);
      });
      el.addEventListener('mouseleave', () => { mx(0); my(0); });
    });
  }

  window.addEventListener('load', () => ScrollTrigger.refresh());

  /* ==========================================================
     Non-GSAP features
     ========================================================== */

  function initHours() {
    const status = $('.hours__status');
    if (!status) return;
    // current time in Budapest regardless of visitor's timezone
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Budapest' }));
    const day = now.getDay();
    const mins = now.getHours() * 60 + now.getMinutes();
    const today = $(`.hours li[data-day="${day}"]`);
    today && today.classList.add('is-today');
    const open = day !== 1 && mins >= 12 * 60 && mins < 21 * 60 + 30;
    status.textContent = open ? 'Most nyitva' : 'Most zárva';
    status.classList.toggle('is-open', open);
  }

  function initMobileMenu() {
    const btn = $('.nav__burger');
    const menu = $('.mobile-menu');
    btn.addEventListener('click', () => {
      const open = html.classList.toggle('menu-open');
      btn.setAttribute('aria-expanded', open);
      menu.setAttribute('aria-hidden', !open);
    });
    $$('a', menu).forEach(a => a.addEventListener('click', () => {
      html.classList.remove('menu-open');
      btn.setAttribute('aria-expanded', false);
      menu.setAttribute('aria-hidden', true);
    }));
  }

  function initMenuTabs() {
    const tabs = $$('.menu__tabs button');
    const ink = $('.menu__tabs-ink');
    const moveInk = btn => { ink.style.left = btn.offsetLeft + 'px'; ink.style.width = btn.offsetWidth + 'px'; };
    const active = () => tabs.find(t => t.getAttribute('aria-selected') === 'true');
    tabs.forEach(btn => btn.addEventListener('click', () => {
      tabs.forEach(t => t.setAttribute('aria-selected', t === btn));
      $$('.menu__list').forEach(p => p.classList.toggle('is-active', p.dataset.panel === btn.dataset.tab));
      moveInk(btn);
      document.dispatchEvent(new CustomEvent('menu:tab', { detail: $(`.menu__list[data-panel="${btn.dataset.tab}"]`) }));
    }));
    moveInk(active());
    window.addEventListener('resize', () => moveInk(active()));
    document.fonts && document.fonts.ready.then(() => moveInk(active()));
  }

  function initReviewLoop() {
    if (reduced) return;
    // duplicate each row so the -50% CSS loop is seamless
    $$('.reviews__row').forEach(row => {
      row.innerHTML += row.innerHTML;
      $$('.review', row).slice(row.children.length / 2).forEach(r => r.setAttribute('aria-hidden', 'true'));
    });
  }

  function initEmbers() {
    const canvas = $('.hero__embers');
    if (!canvas || reduced) return;
    const ctx = canvas.getContext('2d');
    let w, h, dpr, parts = [], running = true;
    const count = () => (innerWidth < 700 ? 40 : 90);

    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.offsetWidth; h = canvas.offsetHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const spawn = (initial) => ({
      x: Math.random() * w,
      y: initial ? Math.random() * h : h + 10,
      r: Math.random() * 1.8 + .4,
      vy: Math.random() * .7 + .25,
      sway: Math.random() * 2 * Math.PI,
      swaySpeed: Math.random() * .02 + .005,
      hue: 8 + Math.random() * 28,
      life: 1
    });
    resize();
    parts = Array.from({ length: count() }, () => spawn(true));
    window.addEventListener('resize', resize);

    new IntersectionObserver(([e]) => {
      running = e.isIntersecting;
      if (running) requestAnimationFrame(tick);
    }).observe(canvas);

    function tick() {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (const p of parts) {
        p.sway += p.swaySpeed;
        p.x += Math.sin(p.sway) * .4;
        p.y -= p.vy;
        p.life = Math.min(1, p.y / h + .15);
        const flicker = .6 + Math.random() * .4;
        const a = Math.max(0, p.life) * flicker;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
        g.addColorStop(0, `hsla(${p.hue}, 100%, 62%, ${a})`);
        g.addColorStop(1, `hsla(${p.hue}, 100%, 50%, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2); ctx.fill();
        if (p.y < -10) Object.assign(p, spawn(false));
      }
      requestAnimationFrame(tick);
    }
  }
})();
