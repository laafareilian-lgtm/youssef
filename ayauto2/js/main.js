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
     Language (FR / NL)
     The page is written in French. js/i18n-nl.js holds the Dutch version of every
     text, keyed by the French text itself: switching language swaps text nodes and
     attributes, switching back restores the originals.
     --------------------------------------------------------- */
  const NL = window.AY_NL || { text: {}, ui: {} };
  const UI_FR = {
    openNow: 'Ouvert maintenant · jusqu’à 18h',
    closedReopen: 'Fermé · ouvre {when}',
    reopens: 'Ouvre {when}',
    todayAt10: 'aujourd’hui à 10h',
    tomorrowAt10: 'demain à 10h',
    mondayAt10: 'lundi à 10h',
    contactForm: 'Formulaire de contact',
    errName: 'Merci d’indiquer votre nom.',
    errEmail: 'Adresse e-mail invalide.',
    errPhone: 'Numéro de téléphone invalide.',
    errMessage: 'Votre message est un peu court.',
    send: 'Envoyer le message',
    sending: 'Envoi en cours…',
    sendWaAlt: 'l’envoyer sur WhatsApp',
    emailNotReady: 'L’envoi par e-mail n’est pas encore disponible. Vous pouvez {wa}.',
    sent: 'Merci ! Votre message a bien été envoyé. Nous revenons vers vous très vite.',
    sendFailed: 'L’envoi n’a pas abouti. Vous pouvez <a href="{mailto}">l’envoyer depuis votre messagerie</a> ou {wa}.',
    greeting: 'Bonjour AY Auto Services,',
    from: 'De',
    phone: 'Tél',
    email: 'E-mail',
    vehicle: 'Véhicule',
    request: 'Demande',
    // breakdown form
    errFrom: 'Indiquez où se trouve le véhicule.',
    errTo: 'Indiquez la destination.',
    errBrand: 'Indiquez la marque du véhicule.',
    errGearbox: 'Choisissez le type de boîte.',
    errIssue: 'Choisissez le type de problème.',
    errPhoneReq: 'Indiquez un numéro pour vous rappeler.',
    gpsPosition: 'Ma position GPS',
    geoUnavailable: 'La localisation n’est pas disponible. Saisissez l’adresse.',
    geoFailed: 'Position introuvable. Autorisez la localisation ou saisissez l’adresse.',
    towIntro: 'Bonjour AY Auto Services, j’ai besoin d’un dépannage.',
    towFrom: 'Départ (A)',
    towMap: 'Position sur la carte',
    towTo: 'Destination (B)',
    towVehicle: 'Véhicule',
    towGearbox: 'Transmission',
    towIssue: 'Problème',
    towDetails: 'Précisions',
    towName: 'Nom',
    useTyped: 'Utiliser « {v} »',
    sep: ' : ',
    menuOpen: 'Ouvrir le menu',
    menuClose: 'Fermer le menu',
    towSent: 'WhatsApp s’est ouvert avec votre demande. Il ne reste plus qu’à appuyer sur « Envoyer ».',
  };
  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  let lang = document.documentElement.getAttribute('data-lang') === 'nl' ? 'nl' : 'fr';
  const t = (key, vars = {}) => {
    const s = (lang === 'nl' && NL.ui && NL.ui[key]) || UI_FR[key] || key;
    return s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  };

  const I18N_ATTRS = ['placeholder', 'aria-label', 'alt', 'title', 'data-wa', 'data-caption'];
  const textOrig = new Map();   // text node -> French text
  const attrOrig = [];          // [element, attribute, French value]
  let titleOrig = document.title;
  const collectI18n = () => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => {
        const p = n.parentNode;
        if (!p || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(p.nodeName) || !norm(n.nodeValue)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    while (walker.nextNode()) textOrig.set(walker.currentNode, walker.currentNode.nodeValue);
    $$(I18N_ATTRS.map((a) => `[${a}]`).join(',')).forEach((el) => {
      I18N_ATTRS.forEach((a) => { if (el.hasAttribute(a)) attrOrig.push([el, a, el.getAttribute(a)]); });
    });
    const desc = $('meta[name="description"]');
    if (desc) attrOrig.push([desc, 'content', desc.getAttribute('content')]);
  };
  const translate = (fr) => {
    if (lang !== 'nl') return fr;
    const nl = NL.text[norm(fr)];
    if (nl === undefined) return fr;
    const lead = fr.match(/^\s*/)[0];
    const trail = fr.match(/\s*$/)[0];
    return lead + nl + trail;
  };

  // Links that depend on the language (WhatsApp pre-filled messages, e-mail)
  const refreshLinks = () => {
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
        a.textContent = t('contactForm');
      }
    });
  };

  const langListeners = [];
  const applyLang = () => {
    const root = document.documentElement;
    root.lang = lang;
    root.setAttribute('data-lang', lang);
    textOrig.forEach((fr, node) => {
      const v = translate(fr);
      if (node.nodeValue !== v) node.nodeValue = v;
    });
    attrOrig.forEach(([el, a, fr]) => el.setAttribute(a, translate(fr)));
    document.title = translate(titleOrig);
    $$('[data-only-lang]').forEach((el) => { el.hidden = el.dataset.onlyLang !== lang; });
    $$('[data-set-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setLang === lang)));
    refreshLinks();
    langListeners.forEach((fn) => fn());
    root.classList.remove('i18n-pending');
  };
  const setLang = (l) => {
    lang = l === 'nl' ? 'nl' : 'fr';
    try { localStorage.setItem('ay-lang', lang); } catch (e) { /* private mode */ }
    applyLang();
  };

  collectI18n();
  applyLang();
  $$('[data-set-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.setLang)));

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
    burger.setAttribute('aria-label', t(open ? 'menuClose' : 'menuOpen'));
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  $$('a', nav).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); burger.focus(); }
  });
  const desktopMq = window.matchMedia('(min-width: 1240px)');
  const onDesktop = (e) => { if (e.matches) setMenu(false); };
  if (desktopMq.addEventListener) desktopMq.addEventListener('change', onDesktop);
  else desktopMq.addListener(onDesktop);

  /* ---------------------------------------------------------
     Scroll-spy (active link in the menu)
     --------------------------------------------------------- */
  // "Dépannage" and "Contact" lead to the same section: the open tab decides which one is lit
  const navLinks = $$('.nav__list a');
  const spied = navLinks.map((a) => $(a.getAttribute('href'))).filter((el) => el && el.tagName === 'SECTION');
  let spyCurrent = '';
  let contactTab = 'tow';
  const markNav = () => {
    const href = spyCurrent === 'contact' ? (contactTab === 'tow' ? '#depannage' : '#contact') : `#${spyCurrent}`;
    navLinks.forEach((l) => l.classList.toggle('is-active', l.getAttribute('href') === href));
  };
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        spyCurrent = en.target.id;
        markNav();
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
      reopen = t('todayAt10');
    } else {
      reopen = t(day === 6 ? 'mondayAt10' : 'tomorrowAt10');
    }
    const text = open ? t('openNow') : t('closedReopen', { when: reopen });

    // Hero: positive wording (WhatsApp messages are welcome at any time)
    const heroStatus = $('[data-open-status]');
    if (heroStatus) {
      heroStatus.classList.toggle('is-open', open);
      heroStatus.classList.toggle('is-closed', !open);
      heroStatus.innerHTML = `<span class="dot"></span> ${open ? text : t('reopens', { when: reopen })}`;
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
  langListeners.push(updateStatus);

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
     Shared form helpers
     --------------------------------------------------------- */
  const PHONE_RE = /^\+?[\d\s./()-]{8,}$/;
  const setError = (input, msg = '') => {
    const field = input.closest('.field');
    field.classList.toggle('has-error', Boolean(msg));
    const err = $('.field__error', field);
    if (err) err.textContent = msg;
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  };

  /* ---------------------------------------------------------
     Custom menus (replace the browser's white lists)
     - [data-brands]: brand field with search; "prefix" fills the brand and lets
       the visitor go on typing (model, year)
     - .select > select: dropdown in the site's style; the native <select> stays
       underneath and keeps the value the forms read
     --------------------------------------------------------- */
  const BRANDS = ['Alfa Romeo', 'Audi', 'BMW', 'Citroën', 'Cupra', 'Dacia', 'DS', 'Fiat', 'Ford', 'Honda',
    'Hyundai', 'Jaguar', 'Jeep', 'Kia', 'Land Rover', 'Lexus', 'Mazda', 'Mercedes-Benz', 'MG', 'Mini',
    'Mitsubishi', 'Nissan', 'Opel', 'Peugeot', 'Porsche', 'Renault', 'Seat', 'Škoda', 'Smart', 'Subaru',
    'Suzuki', 'Tesla', 'Toyota', 'Volkswagen', 'Volvo'];
  const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const openMenus = new Set();
  const placeMenu = (anchor, list) => {
    list.classList.remove('menu--up');
    const r = anchor.getBoundingClientRect();
    if (list.classList.contains('menu--grid')) {
      // brand grid: wider than the field, but kept inside the form
      const box = (anchor.closest('form') || anchor.parentElement).getBoundingClientRect();
      const w = Math.min(640, box.width);
      list.style.width = `${w}px`;
      list.style.left = `${Math.min(0, box.right - r.left - w)}px`;
      list.style.right = 'auto';
    }
    const h = Math.min(list.scrollHeight, 300);
    const below = innerHeight - r.bottom;
    if (below < h + 20 && r.top > below) list.classList.add('menu--up');
  };
  const makeMenu = (id, labelId) => {
    const list = document.createElement('ul');
    list.className = 'menu';
    list.id = `${id}-menu`;
    list.setAttribute('role', 'listbox');
    if (labelId) list.setAttribute('aria-labelledby', labelId);
    list.hidden = true;
    list.addEventListener('pointerdown', (e) => e.preventDefault());   // keep focus in the field
    return list;
  };
  const optionEl = (id, i, selected) => {
    const li = document.createElement('li');
    li.className = 'menu__opt';
    li.id = `${id}-opt-${i}`;
    li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', String(selected));
    li.dataset.i = i;
    return li;
  };
  const labelFor = (el) => {
    const label = $(`label[for="${el.id}"]`);
    if (label && !label.id) label.id = `${el.id}-label`;
    return label ? label.id : '';
  };
  document.addEventListener('pointerdown', (e) => {
    openMenus.forEach((m) => { if (!m.root.contains(e.target)) m.close(); });
  });

  const enhanceCombo = (input) => {
    const prefix = input.dataset.brands === 'prefix';
    const root = document.createElement('div');
    root.className = `combo${prefix ? '' : ' combo--chevron'}`;
    input.parentNode.insertBefore(root, input);
    root.append(input);
    const list = makeMenu(input.id, labelFor(input));
    list.classList.add('menu--grid');
    root.append(list);
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', list.id);
    let items = [];
    let active = -1;

    const api = { root };
    const close = () => {
      list.hidden = true; root.classList.remove('is-open'); openMenus.delete(api);
      input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1;
    };
    const setActive = (i) => {
      const lis = $$('.menu__opt', list);
      if (!lis.length) return;
      active = (i + lis.length) % lis.length;
      lis.forEach((li, k) => li.classList.toggle('is-active', k === active));
      input.setAttribute('aria-activedescendant', lis[active].id);
      lis[active].scrollIntoView({ block: 'nearest' });
    };
    const render = (keepActive) => {
      const q = prefix ? input.value.trimStart() : input.value.trim();
      const fq = fold(q);
      // "prefix" field: once a brand is followed by a space, the visitor types the model
      if (prefix && BRANDS.some((b) => fq.startsWith(`${fold(b)} `))) { close(); return; }
      const starts = BRANDS.filter((b) => fold(b).startsWith(fq));
      const inner = fq ? BRANDS.filter((b) => !fold(b).startsWith(fq) && fold(b).includes(fq)) : [];
      items = starts.concat(inner);
      list.innerHTML = '';
      items.forEach((b, i) => {
        const li = optionEl(input.id, i, fold(b) === fq);
        const at = fq ? fold(b).indexOf(fq) : -1;
        if (at >= 0) {
          const mark = document.createElement('mark');
          mark.textContent = b.slice(at, at + fq.length);
          li.append(b.slice(0, at), mark, b.slice(at + fq.length));
        } else li.textContent = b;
        list.append(li);
      });
      if (!prefix && q && !items.length) {
        const li = optionEl(input.id, items.length, false);
        li.classList.add('menu__opt--free');
        li.textContent = t('useTyped', { v: q });
        li.dataset.free = '1';
        list.append(li);
      }
      if (!list.children.length) { close(); return; }
      list.hidden = false; root.classList.add('is-open'); openMenus.add(api);
      input.setAttribute('aria-expanded', 'true');
      placeMenu(root, list);
      if (keepActive && fq) setActive(0); else { active = -1; input.removeAttribute('aria-activedescendant'); }
    };
    const choose = (li) => {
      if (!li.dataset.free) {
        const b = items[+li.dataset.i];
        input.value = prefix ? `${b} ` : b;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      close();
      if (prefix) input.setSelectionRange(input.value.length, input.value.length);
    };
    api.close = close;

    input.addEventListener('focus', () => render(false));
    input.addEventListener('click', () => { if (list.hidden) render(false); });
    input.addEventListener('input', (e) => { if (e.isTrusted) render(true); });
    input.addEventListener('blur', close);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (list.hidden) render(false);
        setActive(active < 0 ? (e.key === 'ArrowDown' ? 0 : -1) : active + (e.key === 'ArrowDown' ? 1 : -1));
      } else if (e.key === 'Enter' && !list.hidden && active >= 0) {
        e.preventDefault();
        choose($$('.menu__opt', list)[active]);
      } else if (e.key === 'Escape' && !list.hidden) {
        e.preventDefault(); close();
      }
    });
    list.addEventListener('click', (e) => { const li = e.target.closest('.menu__opt'); if (li) choose(li); });
  };

  const enhanceSelect = (select) => {
    const root = select.closest('.select');
    const id = select.id;
    const labelId = labelFor(select);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dd__btn';
    btn.setAttribute('role', 'combobox');
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    const value = document.createElement('span');
    value.className = 'dd__value';
    value.id = `${id}-value`;
    btn.append(value);
    btn.setAttribute('aria-labelledby', `${labelId} ${value.id}`.trim());
    const list = makeMenu(id, labelId);
    btn.setAttribute('aria-controls', list.id);
    select.classList.add('dd__native');
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');
    root.classList.add('is-enhanced');
    root.append(btn, list);
    // the label and the error focus still target the <select>: hand focus over to the button
    select.addEventListener('focus', () => btn.focus());

    const opts = () => Array.from(select.options).filter((o) => o.value !== '');
    let active = -1;
    let typed = '';
    let typedAt = 0;
    const api = { root };
    const sync = () => {
      const o = select.options[select.selectedIndex];
      value.textContent = o ? o.text : '';
      btn.classList.toggle('is-placeholder', !o || o.value === '');
    };
    const render = () => {
      list.innerHTML = '';
      opts().forEach((o, i) => {
        const li = optionEl(id, i, o.selected);
        li.textContent = o.text;
        list.append(li);
      });
    };
    const setActive = (i) => {
      const lis = $$('.menu__opt', list);
      active = Math.max(0, Math.min(lis.length - 1, i));
      lis.forEach((li, k) => li.classList.toggle('is-active', k === active));
      btn.setAttribute('aria-activedescendant', lis[active].id);
      lis[active].scrollIntoView({ block: 'nearest' });
    };
    const open = () => {
      render();
      list.hidden = false; root.classList.add('is-open'); openMenus.add(api);
      btn.setAttribute('aria-expanded', 'true');
      placeMenu(root, list);
      const sel = opts().findIndex((o) => o.selected);
      setActive(sel >= 0 ? sel : 0);
    };
    const close = () => {
      list.hidden = true; root.classList.remove('is-open'); openMenus.delete(api);
      btn.setAttribute('aria-expanded', 'false'); btn.removeAttribute('aria-activedescendant');
    };
    const choose = (i) => {
      const o = opts()[i];
      if (o) {
        select.selectedIndex = o.index;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
      sync(); close(); btn.focus();
    };
    api.close = close;

    btn.addEventListener('click', () => (list.hidden ? open() : close()));
    btn.addEventListener('blur', close);
    btn.addEventListener('keydown', (e) => {
      const isOpen = !list.hidden;
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
        e.preventDefault();
        if (!isOpen) { open(); return; }
        const last = opts().length - 1;
        setActive(e.key === 'Home' ? 0 : e.key === 'End' ? last : active + (e.key === 'ArrowDown' ? 1 : -1));
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (isOpen) choose(active); else open();
      } else if (e.key === 'Escape' && isOpen) {
        e.preventDefault(); close();
      } else if (e.key.length === 1 && /\S/.test(e.key)) {
        // type-ahead: jump to the first option starting with the letters typed
        typed = (Date.now() - typedAt > 700 ? '' : typed) + fold(e.key);
        typedAt = Date.now();
        const i = opts().findIndex((o) => fold(o.text).startsWith(typed));
        if (i >= 0) { if (!isOpen) open(); setActive(i); }
      }
    });
    list.addEventListener('click', (e) => { const li = e.target.closest('.menu__opt'); if (li) choose(+li.dataset.i); });
    select.addEventListener('change', sync);
    if (select.form) select.form.addEventListener('reset', () => setTimeout(sync));
    langListeners.push(() => { sync(); if (!list.hidden) render(); });
    sync();
  };

  $$('[data-brands]').forEach(enhanceCombo);
  $$('.select > select').forEach(enhanceSelect);

  /* ---------------------------------------------------------
     Contact card: two tabs (breakdown / question).
     Links to #depannage open the first one, links to #contact the second.
     --------------------------------------------------------- */
  const tabList = $('.tabs[role="tablist"]');
  if (tabList) {
    const tabs = $$('[role="tab"]', tabList);
    const setTab = (name, focus = false) => {
      tabs.forEach((tab) => {
        const on = tab.dataset.tab === name;
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
        $(`#${tab.getAttribute('aria-controls')}`).hidden = !on;
        if (on && focus) tab.focus();
      });
      contactTab = name;
      markNav();
    };
    tabs.forEach((tab) => tab.addEventListener('click', () => setTab(tab.dataset.tab)));
    tabList.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      const i = tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true');
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1
        : (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      setTab(tabs[next].dataset.tab, true);
    });
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href="#depannage"], a[href="#contact"]');
      if (a) setTab(a.getAttribute('href') === '#depannage' ? 'tow' : 'msg');
    });
    if (location.hash === '#contact') setTab('msg');
  }

  /* ---------------------------------------------------------
     Warning-lights panel: ignition sequence once in view
     --------------------------------------------------------- */
  const dash = $('#dash');
  if (dash) {
    if (reduceMotion || !('IntersectionObserver' in window)) dash.classList.add('is-done');
    else {
      const dashIo = new IntersectionObserver(([en]) => {
        if (!en.isIntersecting) return;
        dashIo.disconnect();
        dash.classList.add('is-on');
      }, { threshold: 0.35 });
      dashIo.observe(dash);
    }
  }

  /* ---------------------------------------------------------
     Breakdown / towing request → pre-filled WhatsApp message
     --------------------------------------------------------- */
  const tow = $('#tow-form');
  if (tow) {
    const g = tow.elements;
    const statusBox = $('#tow-status');
    const locateBtn = $('#t-locate');
    const radios = $$('input[name="gearbox"]', tow);
    let coords = null;

    locateBtn.addEventListener('click', () => {
      if (!('geolocation' in navigator) || !window.isSecureContext) {
        setError(g.from, t('geoUnavailable'));
        return;
      }
      locateBtn.classList.add('is-loading');
      navigator.geolocation.getCurrentPosition((pos) => {
        locateBtn.classList.remove('is-loading');
        coords = { lat: pos.coords.latitude.toFixed(5), lng: pos.coords.longitude.toFixed(5) };
        g.from.value = `${t('gpsPosition')} (${coords.lat}, ${coords.lng})`;
        setError(g.from);
      }, () => {
        locateBtn.classList.remove('is-loading');
        setError(g.from, t('geoFailed'));
      }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
    });
    g.from.addEventListener('input', () => { coords = null; });

    $('#t-garage').addEventListener('click', () => {
      g.to.value = 'AY Auto Services, Leuvensesteenweg 595, 1930 Zaventem';
      setError(g.to);
    });

    const read = () => {
      const gear = radios.find((r) => r.checked);
      return {
        from: g.from.value.trim(),
        to: g.to.value.trim(),
        brand: g.brand.value.trim(),
        gearbox: gear ? gear.nextElementSibling.textContent.trim() : '',
        issue: g.issue.value ? g.issue.options[g.issue.selectedIndex].text.trim() : '',
        name: g.name.value.trim(),
        phone: g.phone.value.trim(),
        details: g.details.value.trim(),
      };
    };

    const validate = () => {
      const d = read();
      let ok = true;
      const check = (input, cond, msg) => { if (cond) { setError(input, msg); ok = false; } else setError(input); };
      check(g.from, d.from.length < 3, t('errFrom'));
      check(g.to, d.to.length < 3, t('errTo'));
      check(g.brand, d.brand.length < 2, t('errBrand'));
      check(radios[0], !d.gearbox, t('errGearbox'));
      check(g.issue, !d.issue, t('errIssue'));
      check(g.name, d.name.length < 2, t('errName'));
      check(g.phone, !PHONE_RE.test(d.phone), d.phone ? t('errPhone') : t('errPhoneReq'));
      return ok;
    };
    tow.addEventListener('input', () => { if (tow.dataset.tried) validate(); });
    tow.addEventListener('change', () => { if (tow.dataset.tried) validate(); });
    langListeners.push(() => { if (tow.dataset.tried) validate(); });

    tow.addEventListener('submit', (e) => {
      e.preventDefault();
      tow.dataset.tried = '1';
      if (!validate()) {
        const firstError = $('.has-error input, .has-error .dd__btn, .has-error select', tow);
        if (firstError) firstError.focus();
        return;
      }
      const d = read();
      const kv = (k, v) => `${t(k)}${t('sep')}${v}`;
      const lines = [t('towIntro'), '', kv('towFrom', d.from)];
      if (coords) lines.push(kv('towMap', `https://maps.google.com/?q=${coords.lat},${coords.lng}`));
      lines.push(
        kv('towTo', d.to),
        kv('towVehicle', d.brand),
        kv('towGearbox', d.gearbox),
        kv('towIssue', d.issue),
      );
      if (d.details) lines.push(kv('towDetails', d.details));
      lines.push('', kv('towName', d.name), kv('phone', d.phone));

      window.open(waLink(lines.join('\n')), '_blank', 'noopener');
      statusBox.className = 'form__status is-success';
      statusBox.textContent = t('towSent');
    });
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

    const validate = () => {
      const d = read();
      let ok = true;
      const check = (input, cond, msg) => { if (cond) { setError(input, msg); ok = false; } else setError(input); };
      check(f.name, d.name.length < 2, t('errName'));
      check(f.email, !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email), t('errEmail'));
      check(f.phone, d.phone !== '' && !PHONE_RE.test(d.phone), t('errPhone'));
      check(f.message, d.message.length < 5, t('errMessage'));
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
      const kv = (k, v) => `${t(k)}${t('sep')}${v}`;
      const lines = [d.message, '', kv('from', d.name || 'Client')];
      if (d.phone) lines.push(kv('phone', d.phone));
      if (d.email) lines.push(kv('email', d.email));
      if (d.vehicle) lines.push(kv('vehicle', d.vehicle));
      lines.push(kv('request', d.service));
      return lines.join('\n');
    };

    // Fallback only: if the e-mail cannot be sent, the message can still leave through WhatsApp
    const waText = (d) => `${t('greeting')}\n\n${summary(d)}`;

    const setLoading = (on) => {
      submitBtn.classList.toggle('is-loading', on);
      submitBtn.disabled = on;
      submitLabel.textContent = on ? t('sending') : t('send');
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
      const waAlt = `<a href="${waLink(waText(d))}" target="_blank" rel="noopener">${t('sendWaAlt')}</a>`;

      if (!emailReady()) {
        console.warn('[AY Auto Services] CONFIG.email n’est pas configuré dans js/main.js');
        status('error', t('emailNotReady', { wa: waAlt }));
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
        status('success', t('sent'));
      } catch (err) {
        const mailto = `mailto:${CONFIG.email}?subject=${encodeURIComponent(`Demande (${d.service}) de ${d.name}`)}&body=${encodeURIComponent(summary(d))}`;
        status('error', t('sendFailed', { mailto, wa: waAlt }));
      } finally {
        setLoading(false);
      }
    });
  }
})();
