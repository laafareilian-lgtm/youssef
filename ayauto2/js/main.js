/* =========================================================
   AY Auto Services · scripts
   ========================================================= */
(() => {
  'use strict';

  /* ---------------------------------------------------------
     CONFIGURATION : à adapter
     --------------------------------------------------------- */
  const CONFIG = {
    // Numéro WhatsApp Business au format international, sans "+" ni espaces.
    whatsapp: '32493975935',

    // ⚠️ À REMPLACER par l'adresse e-mail du garage : c'est là qu'arrivent les messages du formulaire.
    email: 'VOTRE-EMAIL@exemple.com',

    // Service d'envoi d'e-mails sans serveur (https://formsubmit.co).
    // Au tout premier envoi, FormSubmit envoie un e-mail d'activation à l'adresse ci-dessus :
    // il suffit de cliquer sur « Activate Form » une seule fois.
    formEndpoint: 'https://formsubmit.co/ajax/',
  };

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const waLink = (text = '') =>
    `https://wa.me/${CONFIG.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
  const emailReady = () => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(CONFIG.email) && !/exemple|example/i.test(CONFIG.email);

  /* ---------------------------------------------------------
     WhatsApp & e-mail links
     --------------------------------------------------------- */
  $$('[data-wa]').forEach((a) => {
    a.href = waLink(a.dataset.wa);
    a.target = '_blank';
    a.rel = 'noopener';
  });

  $$('[data-email]').forEach((a) => {
    if (emailReady()) {
      a.href = `mailto:${CONFIG.email}`;
      a.textContent = CONFIG.email;
    } else {
      a.href = '#contact';
      a.textContent = 'Formulaire de contact';
    }
  });

  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------------------------------------------------------
     Header state, floating button, hero parallax
     --------------------------------------------------------- */
  const header = $('#header');
  const fab = $('#wa-fab');
  const heroBg = $('.hero__bg');
  let fabLabelShown = false;
  let ticking = false;

  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 24);

    if (fab) {
      const show = y > window.innerHeight * 0.55;
      fab.classList.toggle('is-visible', show);
      if (show && !fabLabelShown) {
        fabLabelShown = true;
        fab.classList.add('show-label');
        setTimeout(() => fab.classList.remove('show-label'), 5000);
      }
    }

    if (heroBg && !reduceMotion && y < window.innerHeight * 1.2) {
      heroBg.style.transform = `translate3d(0, ${(y * 0.28).toFixed(1)}px, 0)`;
    }
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ---------------------------------------------------------
     Mobile navigation
     --------------------------------------------------------- */
  const burger = $('#burger');
  const nav = $('#nav');
  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  $$('a', nav).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); burger.focus(); }
  });
  const desktopMq = window.matchMedia('(min-width: 1080px)');
  const onDesktop = (e) => { if (e.matches) setMenu(false); };
  if (desktopMq.addEventListener) desktopMq.addEventListener('change', onDesktop);
  else desktopMq.addListener(onDesktop);

  /* ---------------------------------------------------------
     Scroll-spy (active link in the menu)
     --------------------------------------------------------- */
  const navLinks = $$('.nav__list a');
  const spied = navLinks.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        navLinks.forEach((l) => l.classList.toggle('is-active', l.getAttribute('href') === `#${en.target.id}`));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    spied.forEach((s) => spy.observe(s));
  }

  /* ---------------------------------------------------------
     Reveal on scroll
     --------------------------------------------------------- */
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target;
        io.unobserve(el);
        el.classList.add('is-visible');
        // Once revealed, hand transitions back to the element's own styles (hover effects…)
        const delay = parseFloat(getComputedStyle(el).getPropertyValue('--d')) || 0;
        setTimeout(() => el.classList.remove('reveal', 'is-visible'), 950 + delay * 1000);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.remove('reveal'));
  }

  /* ---------------------------------------------------------
     Services: the large photo follows the service being read
     --------------------------------------------------------- */
  const svcSteps = $$('.svc-step');
  const svcFrames = $$('.svc-visual__frame');
  const svcBars = $$('.svc-visual__bars i');
  const svcNow = $('#svc-now');
  if (svcSteps.length && svcFrames.length) {
    let current = -1;
    const setStep = (i) => {
      if (i < 0 || i === current) return;
      current = i;
      svcSteps.forEach((s, k) => s.classList.toggle('is-active', k === i));
      svcFrames.forEach((f, k) => f.classList.toggle('is-active', k === i));
      svcBars.forEach((b, k) => b.classList.toggle('is-on', k === i));
      if (svcNow) svcNow.textContent = String(i + 1).padStart(2, '0');
    };
    setStep(0);
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => { if (en.isIntersecting) setStep(svcSteps.indexOf(en.target)); });
      }, { rootMargin: '-45% 0px -45% 0px' });
      svcSteps.forEach((s) => io.observe(s));
    }
  }

  /* ---------------------------------------------------------
     Animated emblem: gauge ticks, 3D tilt, metallic shine
     --------------------------------------------------------- */
  const ticks = $('#gauge-ticks');
  if (ticks) {
    const NS = 'http://www.w3.org/2000/svg';
    const N = 54;               // 55 ticks over a 270° arc, like a rev counter
    const START = 135;
    const SWEEP = 270;
    const frag = document.createDocumentFragment();
    for (let i = 0; i <= N; i += 1) {
      const a = ((START + (SWEEP * i) / N) * Math.PI) / 180;
      const major = i % 6 === 0;
      const r1 = major ? 157 : 164;
      const r2 = 174;
      const line = document.createElementNS(NS, 'line');
      line.setAttribute('x1', (r1 * Math.cos(a)).toFixed(2));
      line.setAttribute('y1', (r1 * Math.sin(a)).toFixed(2));
      line.setAttribute('x2', (r2 * Math.cos(a)).toFixed(2));
      line.setAttribute('y2', (r2 * Math.sin(a)).toFixed(2));
      if (major) line.classList.add('major');
      line.style.setProperty('--i', i);
      frag.appendChild(line);
    }
    ticks.appendChild(frag);
  }

  const emblem = $('#emblem');
  const hero = $('.hero');

  // 3D tilt following the mouse (desktop only)
  if (emblem && hero && finePointer && !reduceMotion) {
    let tx = 0; let ty = 0; let cx = 0; let cy = 0; let raf = 0;
    const loop = () => {
      cx += (tx - cx) * 0.07;
      cy += (ty - cy) * 0.07;
      emblem.style.setProperty('--rx', `${(-cy * 12).toFixed(2)}deg`);
      emblem.style.setProperty('--ry', `${(cx * 16).toFixed(2)}deg`);
      raf = Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001 ? requestAnimationFrame(loop) : 0;
    };
    hero.addEventListener('pointermove', (e) => {
      const r = emblem.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2)));
      ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2)));
      if (!raf) raf = requestAnimationFrame(loop);
    });
    hero.addEventListener('pointerleave', () => {
      tx = 0; ty = 0;
      if (!raf) raf = requestAnimationFrame(loop);
    });
  }

  // Metallic light sweep, drawn on a canvas clipped to the logo's shape
  const canvas = $('#emblem-shine');
  const emblemImg = $('.emblem__img');
  // Desktop only: on iPhone Safari the canvas could show up as a white square
  if (canvas && emblemImg && !reduceMotion && finePointer && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    const src = new Image();
    src.src = emblemImg.currentSrc || emblemImg.src;

    const SWEEP_MS = 1500;
    const PAUSE_MS = 3800;
    const FIRST_DELAY = 1900;
    let w = 0; let h = 0; let raf = 0; let running = false; let origin = 0; let cleared = true;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      w = canvas.width = Math.max(1, Math.round(r.width * dpr));
      h = canvas.height = Math.max(1, Math.round(r.height * dpr));
    };

    const frame = (now) => {
      if (!origin) origin = now + FIRST_DELAY;
      const t = now - origin;
      const p = t >= 0 ? (t % (SWEEP_MS + PAUSE_MS)) / SWEEP_MS : -1;

      if (p >= 0 && p <= 1) {
        const e = p < 0.5 ? 2 * p * p : 1 - ((-2 * p + 2) ** 2) / 2;   // easeInOutQuad
        const ang = 0.5;
        const dx = Math.cos(ang); const dy = Math.sin(ang);
        const travel = (w + h) * 0.95;
        const px = w / 2 + dx * (e - 0.5) * travel;
        const py = h / 2 + dy * (e - 0.5) * travel;
        const band = w * 0.2;
        const g = ctx.createLinearGradient(px - dx * band, py - dy * band, px + dx * band, py + dy * band);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.5, 'rgba(255,249,230,.92)');
        g.addColorStop(1, 'rgba(255,255,255,0)');

        ctx.globalCompositeOperation = 'source-over';
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(src, 0, 0, w, h);
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'source-over';
        cleared = false;
      } else if (!cleared) {
        ctx.clearRect(0, 0, w, h);
        cleared = true;
      }
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (running || !src.complete || !src.naturalWidth) return;
      running = true;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => { running = false; cancelAnimationFrame(raf); };

    const init = () => { resize(); start(); };
    if (src.complete && src.naturalWidth) init();
    else src.addEventListener('load', init, { once: true });

    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    if ('IntersectionObserver' in window && hero) {
      new IntersectionObserver(([en]) => (en.isIntersecting ? start() : stop())).observe(hero);
    }
  }

  /* ---------------------------------------------------------
     Opening hours: live status (Europe/Brussels)
     --------------------------------------------------------- */
  const OPEN_FROM = 10 * 60;
  const OPEN_TO = 18 * 60;
  const isOpenDay = (d) => d >= 1 && d <= 6;   // lundi → samedi

  const brusselsNow = () => {
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Brussels', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
      }).formatToParts(new Date());
      const get = (type) => (parts.find((p) => p.type === type) || {}).value;
      const days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      return { day: days[get('weekday')], minutes: parseInt(get('hour'), 10) * 60 + parseInt(get('minute'), 10) };
    } catch (err) {
      const d = new Date();
      return { day: d.getDay(), minutes: d.getHours() * 60 + d.getMinutes() };
    }
  };

  const updateStatus = () => {
    const { day, minutes } = brusselsNow();
    let open = false;
    let reopen = '';
    if (isOpenDay(day) && minutes >= OPEN_FROM && minutes < OPEN_TO) {
      open = true;
    } else if (isOpenDay(day) && minutes < OPEN_FROM) {
      reopen = 'aujourd’hui à 10h';
    } else {
      reopen = `${day === 6 ? 'lundi' : 'demain'} à 10h`;
    }
    const text = open ? 'Ouvert maintenant · jusqu’à 18h' : `Fermé · ouvre ${reopen}`;

    // Hero: positive wording (WhatsApp messages are welcome at any time)
    const heroStatus = $('[data-open-status]');
    if (heroStatus) {
      heroStatus.classList.toggle('is-open', open);
      heroStatus.classList.toggle('is-closed', !open);
      heroStatus.innerHTML = `<span class="dot"></span> ${open ? text : `Ouvre ${reopen}`}`;
    }
    const card = $('[data-open-status-card]');
    if (card) {
      card.classList.toggle('is-open', open);
      card.classList.toggle('is-closed', !open);
      $('.infos__status-text', card).textContent = text;
    }
    $$('.hours tr').forEach((tr) => tr.classList.toggle('is-today', Number(tr.dataset.day) === day));
  };
  updateStatus();
  setInterval(updateStatus, 60 * 1000);

  /* ---------------------------------------------------------
     Reviews carousel
     --------------------------------------------------------- */
  const track = $('#reviews-track');
  if (track) {
    const prev = $('#reviews-prev');
    const next = $('#reviews-next');
    const bar = $('#reviews-progress');

    const step = () => {
      const card = $('.review', track);
      const gap = parseFloat(getComputedStyle(track).columnGap) || 24;
      return card ? card.getBoundingClientRect().width + gap : track.clientWidth;
    };
    const maxScroll = () => track.scrollWidth - track.clientWidth;

    const update = () => {
      const max = maxScroll();
      const ratio = Math.min(1, track.clientWidth / track.scrollWidth);
      const progress = max > 0 ? track.scrollLeft / max : 0;
      bar.style.width = `${ratio * 100}%`;
      bar.style.transform = `translateX(${progress * ((1 - ratio) / ratio) * 100}%)`;
      prev.disabled = track.scrollLeft <= 4;
      next.disabled = track.scrollLeft >= max - 4;
    };

    const go = (dir) => track.scrollBy({ left: dir * step(), behavior: reduceMotion ? 'auto' : 'smooth' });
    prev.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => go(1));
    track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    window.addEventListener('resize', update);
    update();

    // Gentle autoplay, paused while the visitor interacts or when off-screen
    if (!reduceMotion) {
      let paused = false;
      let inView = false;
      let resumeTimer = 0;
      const zone = track.closest('.reviews');
      const pause = () => { paused = true; clearTimeout(resumeTimer); };
      const resumeLater = (ms = 4000) => { clearTimeout(resumeTimer); resumeTimer = setTimeout(() => { paused = false; }, ms); };

      zone.addEventListener('pointerenter', pause);
      zone.addEventListener('pointerleave', () => resumeLater(1500));
      zone.addEventListener('focusin', pause);
      zone.addEventListener('focusout', () => resumeLater());
      track.addEventListener('touchstart', pause, { passive: true });
      track.addEventListener('touchend', () => resumeLater(8000), { passive: true });

      if ('IntersectionObserver' in window) {
        new IntersectionObserver(([en]) => { inView = en.isIntersecting; }, { threshold: 0.35 }).observe(track);
      }
      setInterval(() => {
        if (paused || !inView || document.hidden) return;
        if (track.scrollLeft >= maxScroll() - 4) track.scrollTo({ left: 0, behavior: 'smooth' });
        else go(1);
      }, 5500);
    }
  }

  /* ---------------------------------------------------------
     Google score counter
     --------------------------------------------------------- */
  const counter = $('[data-count]');
  if (counter && !reduceMotion && 'IntersectionObserver' in window) {
    const target = parseFloat(counter.dataset.count);
    const fmt = (v) => v.toFixed(1).replace('.', ',');
    counter.textContent = fmt(0);
    const obs = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      obs.disconnect();
      const t0 = performance.now();
      const D = 1400;
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / D);
        counter.textContent = fmt(target * (1 - (1 - p) ** 3));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.6 });
    obs.observe(counter);
  }

  /* ---------------------------------------------------------
     Gallery lightbox
     --------------------------------------------------------- */
  const items = $$('.gallery__item');
  const lb = $('#lightbox');
  if (items.length && lb) {
    const img = $('#lightbox-img');
    const cap = $('#lightbox-cap');
    const btnClose = $('.lightbox__close', lb);
    const btnPrev = $('.lightbox__nav--prev', lb);
    const btnNext = $('.lightbox__nav--next', lb);
    let idx = 0;
    let lastFocus = null;

    const show = (i) => {
      idx = (i + items.length) % items.length;
      const it = items[idx];
      const full = it.dataset.full;
      img.classList.add('is-switching');
      const pre = new Image();
      const apply = () => {
        img.src = full;
        img.alt = $('img', it).alt;
        cap.textContent = `${it.dataset.caption}  ·  ${idx + 1} / ${items.length}`;
        requestAnimationFrame(() => img.classList.remove('is-switching'));
      };
      pre.onload = apply;
      pre.onerror = apply;
      pre.src = full;
      [idx + 1, idx - 1].forEach((j) => { new Image().src = items[(j + items.length) % items.length].dataset.full; });
    };

    const open = (i) => {
      lastFocus = document.activeElement;
      lb.hidden = false;
      document.body.classList.add('lb-open');
      requestAnimationFrame(() => lb.classList.add('is-open'));
      show(i);
      btnClose.focus();
    };
    const close = () => {
      lb.classList.remove('is-open');
      document.body.classList.remove('lb-open');
      setTimeout(() => { lb.hidden = true; img.removeAttribute('src'); }, 350);
      if (lastFocus) lastFocus.focus();
    };

    items.forEach((it, i) => it.addEventListener('click', () => open(i)));
    btnClose.addEventListener('click', close);
    btnPrev.addEventListener('click', () => show(idx - 1));
    btnNext.addEventListener('click', () => show(idx + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb) close(); });

    document.addEventListener('keydown', (e) => {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(idx - 1);
      else if (e.key === 'ArrowRight') show(idx + 1);
      else if (e.key === 'Tab') {
        const focusables = [btnClose, btnPrev, btnNext];
        const pos = focusables.indexOf(document.activeElement);
        e.preventDefault();
        focusables[(pos + (e.shiftKey ? -1 : 1) + focusables.length) % focusables.length].focus();
      }
    });

    let startX = null;
    lb.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', (e) => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
      startX = null;
    }, { passive: true });
  }

  /* ---------------------------------------------------------
     Contact form: e-mail (FormSubmit)
     --------------------------------------------------------- */
  const form = $('#contact-form');
  if (form) {
    const statusBox = $('#form-status');
    const submitBtn = $('#form-submit');
    const submitLabel = $('span', submitBtn);
    const f = form.elements;

    const read = () => ({
      name: f.name.value.trim(),
      phone: f.phone.value.trim(),
      email: f.email.value.trim(),
      vehicle: f.vehicle.value.trim(),
      service: f.service.value,
      message: f.message.value.trim(),
    });

    const setError = (input, msg = '') => {
      const field = input.closest('.field');
      field.classList.toggle('has-error', Boolean(msg));
      const err = $('.field__error', field);
      if (err) err.textContent = msg;
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    };

    const validate = () => {
      const d = read();
      let ok = true;
      const check = (input, cond, msg) => { if (cond) { setError(input, msg); ok = false; } else setError(input); };
      check(f.name, d.name.length < 2, 'Merci d’indiquer votre nom.');
      check(f.email, !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email), 'Adresse e-mail invalide.');
      check(f.phone, d.phone !== '' && !/^\+?[\d\s./()-]{8,}$/.test(d.phone), 'Numéro de téléphone invalide.');
      check(f.message, d.message.length < 5, 'Votre message est un peu court.');
      return ok;
    };

    [f.name, f.email, f.phone, f.message].forEach((input) => {
      input.addEventListener('input', () => { if (form.dataset.tried) validate(); });
    });

    const status = (type, html) => {
      statusBox.className = `form__status is-${type}`;
      statusBox.innerHTML = html;
    };

    const summary = (d) => {
      const lines = [d.message, '', `De : ${d.name || 'Client'}`];
      if (d.phone) lines.push(`Tél : ${d.phone}`);
      if (d.email) lines.push(`E-mail : ${d.email}`);
      if (d.vehicle) lines.push(`Véhicule : ${d.vehicle}`);
      lines.push(`Demande : ${d.service}`);
      return lines.join('\n');
    };

    // Fallback only: if the e-mail cannot be sent, the message can still leave through WhatsApp
    const waText = (d) => `Bonjour AY Auto Services,\n\n${summary(d)}`;

    const setLoading = (on) => {
      submitBtn.classList.toggle('is-loading', on);
      submitBtn.disabled = on;
      submitLabel.textContent = on ? 'Envoi en cours…' : 'Envoyer le message';
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      form.dataset.tried = '1';
      if (f._honey.value) return;                       // bot
      if (!validate()) {
        const firstError = $('.has-error input, .has-error textarea', form);
        if (firstError) firstError.focus();
        return;
      }

      const d = read();
      const waAlt = `<a href="${waLink(waText(d))}" target="_blank" rel="noopener">l’envoyer sur WhatsApp</a>`;

      if (!emailReady()) {
        console.warn('[AY Auto Services] CONFIG.email n’est pas configuré dans js/main.js');
        status('error', `L’envoi par e-mail n’est pas encore disponible. Vous pouvez ${waAlt}.`);
        return;
      }

      setLoading(true);
      try {
        const res = await fetch(CONFIG.formEndpoint + encodeURIComponent(CONFIG.email), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            Nom: d.name,
            Téléphone: d.phone || 'Non renseigné',
            email: d.email,
            Véhicule: d.vehicle || 'Non renseigné',
            Demande: d.service,
            Message: d.message,
            _subject: `Nouvelle demande (${d.service}) de ${d.name}`,
            _template: 'table',
            _captcha: 'false',
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || String(json.success) !== 'true') throw new Error(json.message || `HTTP ${res.status}`);

        form.reset();
        delete form.dataset.tried;
        status('success', 'Merci ! Votre message a bien été envoyé. Nous revenons vers vous très vite.');
      } catch (err) {
        const mailto = `mailto:${CONFIG.email}?subject=${encodeURIComponent(`Demande (${d.service}) de ${d.name}`)}&body=${encodeURIComponent(summary(d))}`;
        status('error', `L’envoi n’a pas abouti. Vous pouvez <a href="${mailto}">l’envoyer depuis votre messagerie</a> ou ${waAlt}.`);
      } finally {
        setLoading(false);
      }
    });
  }
})();
