(() => {
  const root = document.documentElement;
  root.classList.remove('no-js');

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------- Split titles into words ---------- */
  $$('[data-split]').forEach((el) => {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span');
            w.className = 'w';
            const wi = document.createElement('span');
            wi.className = 'wi';
            wi.style.setProperty('--i', i++);
            wi.textContent = part;
            w.appendChild(wi);
            frag.appendChild(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) {
          walk(child);
        }
      });
    };
    walk(el);
  });

  /* ---------- Manifesto: words light up on scroll ---------- */
  const scrub = $('[data-scrub]');
  let scrubWords = [];
  if (scrub) {
    scrub.innerHTML = scrub.textContent.trim().split(/\s+/).map((w) => `<span class="sw">${w}</span>`).join(' ');
    scrubWords = $$('.sw', scrub);
  }

  /* ---------- Intro, then hero ---------- */
  const start = () => {
    root.classList.add('is-loaded');
    setTimeout(() => $$('.hero [data-split], .hero [data-reveal]').forEach((el) => el.classList.add('is-in')), reduce ? 0 : 380);
  };
  const ready = Promise.race([
    Promise.all([document.fonts ? document.fonts.ready : null, new Promise((r) => (document.readyState === 'complete' ? r() : window.addEventListener('load', r, { once: true })))]),
    new Promise((r) => setTimeout(r, 1200)),
  ]);
  ready.then(() => setTimeout(start, reduce ? 0 : 300));

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
  $$('[data-reveal], [data-split]').forEach((el) => { if (!el.closest('.hero')) io.observe(el); });

  /* ---------- Smooth scroll ---------- */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new window.Lenis({ duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: true });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }

  /* ---------- Anchor links ---------- */
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (ev) => {
      const id = a.getAttribute('href');
      const target = id === '#top' ? document.body : $(id);
      if (!target) return;
      ev.preventDefault();
      closeMenu();
      if (lenis) lenis.scrollTo(id === '#top' ? 0 : target, { offset: -70 });
      else window.scrollTo({ top: id === '#top' ? 0 : target.getBoundingClientRect().top + window.scrollY - 70, behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* ---------- Mobile menu ---------- */
  const burger = $('[data-burger]');
  const menu = $('[data-menu]');
  function closeMenu() {
    if (!menu || !menu.classList.contains('is-open')) return;
    menu.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', burger.dataset.labelOpen || 'Menu');
    if (lenis) lenis.start();
    setTimeout(() => { if (!menu.classList.contains('is-open')) menu.hidden = true; }, 800);
  }
  burger?.addEventListener('click', () => {
    if (menu.classList.contains('is-open')) { closeMenu(); return; }
    menu.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('is-open')));
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', burger.dataset.labelClose || 'Menu');
    if (lenis) lenis.stop();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

  /* ---------- FAQ ---------- */
  $$('[data-faq] .q').forEach((q) => {
    const btn = $('.q__btn', q);
    btn.addEventListener('click', () => {
      const open = !q.classList.contains('is-open');
      $$('[data-faq] .q.is-open').forEach((o) => { if (o !== q) { o.classList.remove('is-open'); $('.q__btn', o).setAttribute('aria-expanded', 'false'); } });
      q.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });

  /* ---------- Services: image follows the cursor ---------- */
  const preview = $('[data-preview]');
  if (preview && finePointer && !reduce) {
    const img = $('img', preview);
    let x = 0, y = 0, cx = 0, cy = 0, s = 0.6, on = false, running = false;
    const loop = () => {
      cx += (x - cx) * 0.14; cy += (y - cy) * 0.14;
      s += ((on ? 1 : 0.6) - s) * 0.15;
      const tilt = Math.max(-8, Math.min(8, (x - cx) * 0.06));
      preview.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%) rotate(${tilt}deg) scale(${s.toFixed(3)})`;
      if (on || Math.abs(x - cx) > 0.5 || Math.abs(s - 0.6) > 0.01) requestAnimationFrame(loop); else running = false;
    };
    const kick = () => { if (!running) { running = true; requestAnimationFrame(loop); } };
    $$('[data-soins] .soin').forEach((row) => {
      row.addEventListener('mouseenter', (e) => {
        img.src = row.dataset.img;
        if (!on) { cx = e.clientX; cy = e.clientY; }
        on = true; preview.classList.add('is-on'); kick();
      });
      row.addEventListener('mouseleave', () => { on = false; preview.classList.remove('is-on'); kick(); });
    });
    window.addEventListener('mousemove', (e) => { x = e.clientX; y = e.clientY; if (on) kick(); }, { passive: true });
    // Hide the preview when scrolling moves the row away from under the cursor
    window.addEventListener('scroll', () => {
      if (!on) return;
      const under = document.elementFromPoint(x, y);
      const row = under && under.closest('[data-soins] .soin');
      if (!row) { on = false; preview.classList.remove('is-on'); kick(); }
      else if (img.getAttribute('src') !== row.dataset.img) img.src = row.dataset.img;
    }, { passive: true });
  }

  /* ---------- Magnetic buttons ---------- */
  if (finePointer && !reduce) {
    $$('[data-magnetic]').forEach((el) => {
      const span = $('span', el);
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${dx * 0.18}px, ${dy * 0.28}px)`;
        if (span) span.style.transform = `translate(${dx * 0.08}px, ${dy * 0.12}px)`;
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; if (span) span.style.transform = ''; });
    });
  }

  /* ---------- Scroll-driven effects ---------- */
  const header = $('[data-header]');
  const mbar = $('[data-mbar]');
  const hero = $('.hero');
  const parcours = $('[data-parcours] .parcours__steps');
  const parallax = $$('[data-parallax]').map((el) => ({ el, img: $('img', el), k: parseFloat(el.dataset.parallax) || 0.1 }));
  let lastY = window.scrollY;
  let ticking = false;

  const update = () => {
    ticking = false;
    const y = window.scrollY;
    const vh = window.innerHeight;

    if (header) {
      header.classList.toggle('is-scrolled', y > 40);
      const goingDown = y > lastY + 4;
      const goingUp = y < lastY - 4;
      if (goingDown && y > 160 && !(menu && menu.classList.contains('is-open'))) header.classList.add('is-hidden');
      else if (goingUp || y < 160) header.classList.remove('is-hidden');
    }
    if (mbar && hero) {
      const rdv = document.getElementById('rdv');
      const rdvVisible = rdv && rdv.getBoundingClientRect().top < vh;
      mbar.classList.toggle('is-on', y > hero.offsetHeight * 0.6 && !rdvVisible);
    }
    lastY = y;

    if (reduce) return;

    parallax.forEach(({ el, img, k }) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      const center = r.top + r.height / 2 - vh / 2;
      (img || el).style.translate = `0 ${(-center * k).toFixed(1)}px`;
    });

    if (scrubWords.length) {
      const r = scrub.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
      const n = Math.round(p * scrubWords.length);
      scrubWords.forEach((w, idx) => w.classList.toggle('on', idx < n));
    }

    if (parcours) {
      const r = parcours.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (vh * 0.6 - r.top) / r.height));
      parcours.style.setProperty('--p', p.toFixed(3));
    }
  };

  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  if (lenis) lenis.on('scroll', onScroll);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();

  /* ---------- Map: loaded only on request (no Google cookies before consent) ---------- */
  $$('[data-map]').forEach((box) => {
    const btn = $('[data-map-load]', box);
    if (!btn) return;
    btn.addEventListener('click', () => {
      const frame = document.createElement('iframe');
      frame.src = box.dataset.src;
      frame.title = box.dataset.title || '';
      frame.referrerPolicy = 'no-referrer-when-downgrade';
      box.innerHTML = '';
      box.appendChild(frame);
    });
  });

  /* ---------- Year ---------- */
  const yr = $('[data-year]');
  if (yr) yr.textContent = new Date().getFullYear();
})();
