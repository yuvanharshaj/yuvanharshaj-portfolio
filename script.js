/**
 * YUVAN HARSHAJ — PORTFOLIO SCRIPT
 * Plain JS, no framework:
 * - Theme management + Verlet physics pull-cord switch
 * - Bengaluru IST live clock (minute-aligned)
 * - Hero role flipper with grammar & zero layout shift
 * - Doors filter action (upgraded to walk-in rooms in Phase 4)
 * - Project category filter (role=group + aria-pressed)
 * - Single-loop offscreen-paused clock tunnel + rolling year ticker
 * - Shared modal scroll lock, focus trap, inert background, focus restore
 * - Copy email with safe fallback + validated contact form
 * - rAF-throttled scroll spy for active nav state
 */

(function () {
  'use strict';

  const root = document.documentElement;
  const reducedMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  let isReduced = reducedMQ.matches;
  reducedMQ.addEventListener?.('change', e => {
    isReduced = e.matches;
    if (redrawTunnel) redrawTunnel();
  });

  let wakeCord = null;
  let redrawTunnel = null;
  let lenis = null;

  function smoothScrollTo(target, offset = -72) {
    if (lenis && !isReduced) {
      lenis.scrollTo(target, { offset });
      return;
    }
    if (typeof target === 'number') {
      window.scrollTo({ top: target, behavior: isReduced ? 'instant' : 'smooth' });
    } else if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: isReduced ? 'instant' : 'smooth' });
    }
  }

  /* ==========================================================================
     1. THEME MANAGEMENT
     ========================================================================== */
  const MODE_KEY = 'yuvan-mode';

  function getMode() {
    try {
      const saved = localStorage.getItem(MODE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch (_) { }
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function setMode(mode, save = true) {
    const isDark = mode === 'dark';
    root.dataset.mode = isDark ? 'dark' : 'light';
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.setAttribute('content', isDark ? '#0F0E0D' : '#ECE8E2');
    const cordHit = document.getElementById('cordHit');
    if (cordHit) cordHit.setAttribute('aria-checked', String(isDark));
    if (save) {
      try { localStorage.setItem(MODE_KEY, root.dataset.mode); } catch (_) { }
    }
    if (redrawTunnel) redrawTunnel();
    if (wakeCord) wakeCord();
  }

  function toggleMode() {
    setMode(root.dataset.mode === 'dark' ? 'light' : 'dark', true);
  }

  setMode(getMode(), false);

  /* ==========================================================================
     1B. PREMIUM SMOOTH SCROLL (Lenis with native fallback)
     ========================================================================== */
  (function initLenis() {
    if (isReduced || typeof window.Lenis !== 'function') return;
    try {
      lenis = new window.Lenis({
        duration: 1.15,
        easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        syncTouch: false,
        wheelMultiplier: 0.95
      });
      let rafId = 0;
      const raf = time => {
        if (lenis) lenis.raf(time);
        rafId = requestAnimationFrame(raf);
      };
      rafId = requestAnimationFrame(raf);
      reducedMQ.addEventListener?.('change', e => {
        if (e.matches && lenis) {
          cancelAnimationFrame(rafId);
          lenis.destroy();
          lenis = null;
        }
      });
    } catch (_) {
      lenis = null;
    }
  })();

  /* ==========================================================================
     2. VERLET PHYSICS PULL CORD
     ========================================================================== */
  (function initPullCord() {
    const wrap = document.getElementById('cord');
    const cv = document.getElementById('cordCanvas');
    const hit = document.getElementById('cordHit');
    if (!wrap || !cv || !hit) return;

    const ctx = cv.getContext('2d');
    const N = 22;
    const G = 4500;
    const ITER = 14;
    let dpr = 1, W = 240, H = 360;
    let L = 180, EXT_MAX = 50, HIDDEN = 66, seg = 10, ax = 180, thick = 3.2, knobS = 1.1;
    let pts = [];
    let ext = 0, extV = 0;
    let lastT = 0, acc = 0, t = 0;
    let sleeping = false, still = 0;

    function layout() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      let offset;
      if (vw >= 1280) {
        offset = 2.75 * 16;
        L = Math.min(132, Math.max(96, vh * 0.145));
        EXT_MAX = 40;
        thick = 2.4;
        knobS = 0.82;
        W = 120;
      } else if (vw >= 768) {
        // Dedicated right-edge gutter clear of clock/Menu & portrait
        offset = 1.45 * 16;
        L = 50;
        EXT_MAX = 30;
        thick = 2.1;
        knobS = 0.68;
        W = 60;
      } else {
        // Dedicated right-edge gutter clear of mobile header & content
        offset = 1.15 * 16;
        L = 42;
        EXT_MAX = 28;
        thick = 1.9;
        knobS = 0.62;
        W = 54;
      }

      HIDDEN = EXT_MAX + 16;
      H = Math.round(L + EXT_MAX + 140);
      wrap.style.height = H + 'px';
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);

      const newAx = W - offset;
      seg = (L + HIDDEN) / N;

      if (!pts.length) {
        for (let i = 0; i <= N; i++) {
          const x = newAx, y = -HIDDEN + i * seg;
          pts.push({ x, y, px: x, py: y, w: i === 0 ? 0 : i === N ? 0.3 : 1 });
        }
      } else {
        const dx = newAx - ax;
        for (const p of pts) { p.x += dx; p.px += dx; }
      }
      ax = newAx;
      drawCord();
      wake();
    }

    function stepPhysics(dt) {
      t += dt;
      // Critically damped return so the cord settles cleanly after a click tug
      // and never bounces back to double-trigger the theme.
      const K = 420, C = 2 * Math.sqrt(K);
      extV += (-K * ext - C * extV) * dt;
      ext += extV * dt;

      const a = pts[0];
      a.x = a.px = ax;
      a.y = a.py = -HIDDEN + ext;

      const wind = isReduced ? 0 : (Math.sin(t * 0.6) * 10 + Math.sin(t * 1.6 + 1.2) * 5);
      const damp = 0.986;

      for (let i = 1; i <= N; i++) {
        const p = pts[i];
        const vx = (p.x - p.px) * damp;
        const vy = (p.y - p.py) * damp;
        p.px = p.x;
        p.py = p.y;
        p.x += vx + wind * dt * dt * (i / N);
        p.y += vy + G * dt * dt;
      }

      for (let k = 0; k < ITER; k++) {
        for (let i = 0; i < N; i++) {
          const p1 = pts[i], p2 = pts[i + 1];
          const w1 = p1.w;
          const w2 = p2.w;
          const sw = w1 + w2;
          if (!sw) continue;
          const dx = p2.x - p1.x, dy = p2.y - p1.y;
          const d = Math.hypot(dx, dy) || 1e-6;
          const diff = (d - seg) / d / sw;
          p1.x += dx * diff * w1;
          p1.y += dy * diff * w1;
          p2.x -= dx * diff * w2;
          p2.y -= dy * diff * w2;
        }
      }

      for (let i = 1; i <= N; i++) {
        const p = pts[i];
        p.x = Math.max(12, Math.min(W - 12, p.x));
        if (p.y > H - 44) p.y = H - 44;
      }
    }

    function localCoord(e) {
      const r = wrap.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }

    function tug() {
      toggleMode();
      try { navigator.vibrate?.(15); } catch (_) { }
      if (isReduced) return;
      wake();
      ext = Math.min(EXT_MAX * 0.55, 22);
      extV = 0;
      pts[N].px = pts[N].x + 1.5;
    }

    // Simple, reliable single-click toggle (also handles Enter/Space on the button)
    hit.addEventListener('click', e => {
      e.preventDefault();
      tug();
    });

    // Subtle sway when the cursor brushes near the hanging cord
    window.addEventListener('pointermove', e => {
      if (isReduced || e.pointerType !== 'mouse') return;
      if (e.clientX < window.innerWidth - W - 20 || e.clientY > H + 20) return;
      const p = localCoord(e);
      let nudged = false;
      for (let i = 2; i <= N; i++) {
        const q = pts[i];
        const d = Math.hypot(q.x - p.x, q.y - p.y);
        if (d < 18) {
          q.x += (p.x - q.x) * (1 - d / 18) * 0.3;
          nudged = true;
        }
      }
      if (nudged) wake();
    }, { passive: true });

    function pathThrough(c, ps) {
      c.beginPath();
      c.moveTo(ps[0].x, ps[0].y);
      for (let i = 1; i < ps.length - 1; i++) {
        c.quadraticCurveTo(ps[i].x, ps[i].y, (ps[i].x + ps[i + 1].x) / 2, (ps[i].y + ps[i + 1].y) / 2);
      }
      c.lineTo(ps[ps.length - 1].x, ps[ps.length - 1].y);
    }

    function knobPath(c) {
      c.beginPath();
      c.moveTo(-3.1, 6.2);
      c.bezierCurveTo(-3.6, 10.5, -9.6, 13.5, -9.6, 22.5);
      c.bezierCurveTo(-9.6, 30.5, -5.4, 35, 0, 35);
      c.bezierCurveTo(5.4, 35, 9.6, 30.5, 9.6, 22.5);
      c.bezierCurveTo(9.6, 13.5, 3.6, 10.5, 3.1, 6.2);
      c.closePath();
    }

    function drawKnob(c, x, y, ang, shadowOnly) {
      c.save();
      c.translate(x, y);
      c.rotate(ang - Math.PI / 2);
      c.scale(knobS, knobS);
      if (shadowOnly) {
        knobPath(c);
        c.fill();
        c.fillRect(-3.4, -0.5, 6.8, 7.5);
        c.restore();
        return;
      }
      const fg = c.createLinearGradient(-3.6, 0, 3.6, 0);
      fg.addColorStop(0, '#5b4a2c');
      fg.addColorStop(0.35, '#e8d59e');
      fg.addColorStop(1, '#4a3a1f');
      c.fillStyle = fg;
      c.fillRect(-3.5, -0.6, 7, 7.6);
      knobPath(c);
      const bg = c.createLinearGradient(-9.6, 0, 9.6, 0);
      bg.addColorStop(0, '#24150c');
      bg.addColorStop(0.38, '#a8693d');
      bg.addColorStop(1, '#1d110a');
      c.fillStyle = bg;
      c.fill();
      c.fillStyle = 'rgba(255,240,220,0.4)';
      c.beginPath();
      c.ellipse(-4.4, 20.5, 1.2, 5.2, -0.08, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    function drawCord() {
      const c = ctx;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, W, H);
      const last = pts[N], prev = pts[N - 1];
      const ang = Math.atan2(last.y - prev.y, last.x - prev.x);

      c.save();
      c.translate(2, 3);
      c.strokeStyle = 'rgba(0,0,0,0.14)';
      c.lineWidth = thick + 0.8;
      c.lineCap = 'round';
      pathThrough(c, pts);
      c.stroke();
      c.fillStyle = 'rgba(0,0,0,0.16)';
      drawKnob(c, last.x, last.y, ang, true);
      c.restore();

      c.lineCap = 'round';
      c.lineJoin = 'round';
      pathThrough(c, pts);
      c.strokeStyle = '#6f6455';
      c.lineWidth = thick + 1.2;
      c.stroke();
      c.strokeStyle = '#d6ccba';
      c.lineWidth = thick;
      c.stroke();

      drawKnob(c, last.x, last.y, ang, false);
      const kx = last.x + Math.cos(ang) * 20 * knobS;
      const ky = last.y + Math.sin(ang) * 20 * knobS;
      hit.style.transform = `translate(${kx}px, ${ky}px)`;
    }

    function wake() {
      still = 0;
      if (!sleeping) return;
      sleeping = false;
      lastT = 0;
      acc = 0;
      requestAnimationFrame(cordLoop);
    }
    wakeCord = wake;

    function cordLoop(now) {
      if (!lastT) lastT = now;
      acc += Math.min(0.04, (now - lastT) / 1000);
      lastT = now;
      while (acc >= 1 / 120) {
        stepPhysics(1 / 120);
        acc -= 1 / 120;
      }
      drawCord();

      let vMax = Math.abs(extV);
      for (let i = 1; i <= N; i++) {
        vMax = Math.max(vMax, Math.hypot(pts[i].x - pts[i].px, pts[i].y - pts[i].py));
      }
      if (vMax < 0.04 && Math.abs(ext) < 0.2) {
        still++;
        if (still > 50) { sleeping = true; return; }
      } else {
        still = 0;
      }
      requestAnimationFrame(cordLoop);
    }

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        // Snap particles cleanly to the new anchor right after breakpoint changes
        pts = [];
        layout();
      }, 60);
    });
    layout();
    window.addEventListener('load', () => { pts = []; layout(); });
    requestAnimationFrame(cordLoop);
  })();

  /* ==========================================================================
     3. BENGALURU IST LIVE CLOCK (minute-aligned)
     ========================================================================== */
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const istTimeFmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
  const istDateFmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'numeric',
    year: 'numeric'
  });

  let clockTimer = null;
  function tickClock() {
    const now = new Date();
    const timeStr = istTimeFmt.format(now).toLowerCase();
    const parts = Object.fromEntries(istDateFmt.formatToParts(now).map(p => [p.type, p.value]));
    const day = parts.day;
    const month = MONTHS[Math.max(0, Math.min(11, Number(parts.month) - 1))];
    const year = parts.year;

    document.querySelectorAll('[data-time]').forEach(el => { el.textContent = timeStr; });
    document.querySelectorAll('[data-date]').forEach(el => { el.textContent = `${day} ${month}, ${year}`; });
    document.querySelectorAll('[data-dshort]').forEach(el => { el.textContent = `${day} ${month.slice(0, 3)}`; });
    const fYear = document.getElementById('fYear');
    if (fYear) fYear.textContent = year;

    clearTimeout(clockTimer);
    const msToNextMin = (60 - now.getSeconds()) * 1000 - now.getMilliseconds() + 50;
    clockTimer = setTimeout(tickClock, Math.max(1000, msToNextMin));
  }
  tickClock();

  /* ==========================================================================
     4. HERO ROLE FLIPPER (grammar + zero layout shift + reduced motion)
     ========================================================================== */
  (function initCalFlipper() {
    const calWord = document.getElementById('calWord');
    const calArt = document.getElementById('calArt');
    if (!calWord) return;

    const roles = [
      { art: 'a', text: 'backend developer' },
      { art: 'a', text: 'backend AI engineer' },
      { art: 'a', text: 'REST API builder' },
      { art: 'a', text: 'CS undergraduate' }
    ];
    let index = 0;

    setInterval(() => {
      if (isReduced || document.hidden) return;
      index = (index + 1) % roles.length;
      calWord.style.opacity = '0';
      calWord.style.transform = 'translateY(6px)';
      setTimeout(() => {
        if (calArt) calArt.textContent = roles[index].art;
        calWord.textContent = roles[index].text;
        calWord.style.opacity = '1';
        calWord.style.transform = 'translateY(0)';
      }, 220);
    }, 3200);
  })();

  /* ==========================================================================
     5. PROJECT CATEGORY FILTER + GLIDING PILL
     ========================================================================== */
  function positionGlide(container, glideEl, activeEl) {
    if (!container || !glideEl || !activeEl || activeEl.offsetParent === null) return;
    const cr = container.getBoundingClientRect();
    const ar = activeEl.getBoundingClientRect();
    glideEl.style.width = `${ar.width}px`;
    glideEl.style.height = `${ar.height}px`;
    glideEl.style.transform = `translate3d(${(ar.left - cr.left).toFixed(1)}px, ${(ar.top - cr.top).toFixed(1)}px, 0)`;
    container.classList.add('has-glide');
  }

  let syncNavGlide = null;

  (function initProjectsFilter() {
    const filterBar = document.getElementById('filterBar');
    const filterGlide = document.getElementById('filterGlide');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const items = document.querySelectorAll('#projectList .proj');

    const syncFilterGlide = () => {
      const active = filterBar ? filterBar.querySelector('.filter-btn.active') : null;
      positionGlide(filterBar, filterGlide, active);
    };

    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        const filter = btn.dataset.filter;
        items.forEach(item => {
          const cats = (item.dataset.category || '').split(/\s+/);
          const show = filter === 'all' || cats.includes(filter);
          item.hidden = !show;
          if (show) item.classList.add('is-revealed');
        });
        syncFilterGlide();
      });
    });

    window.addEventListener('resize', syncFilterGlide, { passive: true });
    document.fonts?.ready?.then(syncFilterGlide);
    requestAnimationFrame(syncFilterGlide);
  })();

  /* ==========================================================================
     6. WALK-THROUGH-THE-DOORWAY ROOM EXPERIENCE
     ========================================================================== */
  const ROOMS = {
    backend: {
      kicker: 'Room 01 · Backend',
      title: 'Backend',
      desc: 'Multi-tenant billing services and authenticated REST APIs built with Node.js, Express, and PostgreSQL.',
      bg: '#22304a',
      fg: '#F4F1EC',
      muted: '#C9D3E4',
      line: 'rgba(244, 241, 236, 0.22)',
      card: 'rgba(8, 13, 24, 0.3)',
      projects: [
        {
          title: 'Usage Metering & Billing Engine',
          role: 'FlyRank Backend Capstone · Schema review identified 4 critical issues & produced a fix roadmap',
          problem: 'Multi-tenant SaaS backends need to track billable usage, enforce subscription quotas, calculate costs, and sync Stripe subscription states.',
          built: 'Designed and built the billing API using Node.js, Express, Prisma, PostgreSQL, and Stripe test mode. Ran a pre-deployment schema review that identified 4 critical issues — missing idempotency keys, unverified Stripe webhook signatures, Float-based money storage, and incorrect webhook event-type handling — and produced a staged fix roadmap with README documentation.',
          stack: ['Node.js', 'Express', 'Prisma', 'PostgreSQL', 'Stripe', 'Zod'],
          repo: 'https://github.com/yuvanharshaj/flyrank-capstone-metering-billing'
        },
        {
          title: 'Task Management REST API',
          role: 'Backend REST API · JWT-protected CRUD with interactive Swagger docs',
          problem: 'Task management apps need authenticated user-scoped CRUD endpoints and clear documentation for API consumers.',
          built: 'Built a REST API using Node.js, Express, PostgreSQL (Docker), and Supabase Auth with sign-up/login, JWT Bearer authorization, protected CRUD operations, and Swagger UI documentation.',
          stack: ['Node.js', 'Express', 'PostgreSQL', 'Supabase Auth', 'Swagger UI', 'Docker'],
          repo: 'https://github.com/yuvanharshaj/todo-api'
        }
      ]
    },
    ai: {
      kicker: 'Room 02 · AI',
      title: 'AI',
      desc: 'Responsible data collection for RAG pipelines and semantic image matching.',
      bg: '#4a3540',
      fg: '#F4F1EC',
      muted: '#E0CFD8',
      line: 'rgba(244, 241, 236, 0.22)',
      card: 'rgba(20, 10, 15, 0.3)',
      projects: [
        {
          title: 'Compliant Web Scraper (RAG data)',
          role: 'FlyRank Week 5 · Processes up to 50 pages per run into structured JSON',
          problem: 'Downstream RAG pipelines need clean, structured catalogue data collected responsibly while respecting site rules.',
          built: 'Built a modular Node.js scraper for books.toscrape.com that verifies robots.txt before fetching, enforces configurable request delays, retries failed requests, follows pagination, and stores raw HTML separately from cleaned JSON consumed by a Week 6 RAG pipeline.',
          stack: ['Node.js', 'Axios', 'Cheerio', 'robots-parser', 'dotenv', 'Winston'],
          repo: 'https://github.com/yuvanharshaj/FlyRank-Week5-Polite-Scraper'
        },
        {
          title: 'Image Relevance AI System',
          role: 'FlyRank Capstone · Semantic matching with confidence-based mismatch guard',
          problem: 'Matching images to blog posts by filename alone causes mismatched visuals.',
          built: 'Built a JavaScript backend using Ollama\'s llava vision model with Zod schema validation, nomic-embed-text embeddings stored in PostgreSQL via pgvector, Bull queue background jobs (Redis), a mismatch guard, and a review API for approving or rejecting pairings.',
          stack: ['JavaScript', 'Express', 'PostgreSQL', 'pgvector', 'Bull / Redis', 'Ollama', 'Zod', 'Docker'],
          repo: 'https://github.com/yuvanharshaj/flyrank-capstone-imagerelevance'
        }
      ]
    },
    cloud: {
      kicker: 'Room 03 · Databases',
      title: 'Databases',
      desc: 'Relational schema design and billing data review with PostgreSQL and Prisma.',
      bg: '#46513e',
      fg: '#F4F1EC',
      muted: '#D6DEC8',
      line: 'rgba(244, 241, 236, 0.24)',
      card: 'rgba(18, 24, 14, 0.3)',
      projects: [
        {
          title: 'Usage Metering & Billing Engine',
          role: 'FlyRank Backend Capstone · Schema review identified 4 critical issues & produced a fix roadmap',
          problem: 'Multi-tenant SaaS billing requires isolated customer/usage records and accurate money and webhook handling.',
          built: 'Modeled tenants, customers, subscriptions, usage events, and API keys with Prisma and PostgreSQL. The schema review identified 4 critical pre-deployment issues (missing idempotency keys, unverified Stripe webhook signatures, Float-based money storage, and incorrect webhook event-type handling) and produced a staged fix roadmap.',
          stack: ['PostgreSQL', 'Prisma', 'Node.js', 'Express', 'Stripe'],
          repo: 'https://github.com/yuvanharshaj/flyrank-capstone-metering-billing'
        }
      ]
    },
    tools: {
      kicker: 'Room 04 · Web & Vision',
      title: 'Web & Vision',
      desc: 'Python desktop price comparison and real-time OpenCV webcam color identification.',
      bg: '#8a4421',
      fg: '#F4F1EC',
      muted: '#F3D8C8',
      line: 'rgba(244, 241, 236, 0.24)',
      card: 'rgba(38, 14, 4, 0.28)',
      projects: [
        {
          title: 'Realtime Price Comparison',
          role: 'Python Desktop App · Live comparison between Amazon and Flipkart',
          problem: 'Checking product prices manually across retail sites requires repeated searches.',
          built: 'Built a Python desktop app using headless Selenium and a dark-themed Tkinter interface to fetch live prices from Amazon and Flipkart, highlight the best deal, and export results to CSV.',
          stack: ['Python', 'Selenium', 'Tkinter', 'CSV'],
          repo: 'https://github.com/yuvanharshaj/realtime-price-comparison'
        },
        {
          title: 'Realtime Color Identifier',
          role: 'Computer Vision · Webcam LAB color space & ΔE2000 matching',
          problem: 'Raw RGB comparison often disagrees with human color perception.',
          built: 'Built an OpenCV webcam tool in Python that samples a live region, converts to LAB color space, and matches against a 138-color dataset using the ΔE2000 (CIEDE2000) formula with RGB preview output.',
          stack: ['Python', 'OpenCV', 'LAB Color Space', 'ΔE2000'],
          repo: 'https://github.com/yuvanharshaj/Realtime-Color-Identifier'
        }
      ]
    }
  };

  let roomCtrl = null;

  (function initRoomExperience() {
    const portal = document.getElementById('portal');
    const roomView = document.getElementById('roomView');
    const roomKicker = document.getElementById('roomKicker');
    const roomTitle = document.getElementById('roomTitle');
    const roomDesc = document.getElementById('roomDesc');
    const roomProjects = document.getElementById('roomProjects');
    const roomExit = document.getElementById('roomExit');
    const headerEl = document.getElementById('header');
    const mainEl = document.getElementById('main');
    const cordEl = document.getElementById('cord');
    const footerEl = document.getElementById('contact');
    if (!portal || !roomView || !roomExit || !roomProjects) return;

    // States: 'idle' | 'entering' | 'open' | 'exiting'
    let state = 'idle';
    let activeRoomId = null;
    let activeUnit = null;
    let openerEl = null;
    let savedScrollY = 0;
    let enteredFromFooter = false;
    let pushedHistory = false;
    let pendingAnim = null;
    let pendingMainAnim = null;
    let navDuringEnter = false;
    let pendingNavRoom = undefined; // undefined = none, null = outside, string = roomId

    function applyRoomTheme(room) {
      const vars = {
        '--room-bg': room.bg,
        '--room-fg': room.fg,
        '--room-muted': room.muted,
        '--room-line': room.line,
        '--room-card': room.card
      };
      Object.entries(vars).forEach(([k, v]) => {
        portal.style.setProperty(k, v);
        roomView.style.setProperty(k, v);
      });
    }

    let stackTicking = false;
    function roomStackFx() {
      stackTicking = false;
      if (isReduced) return;
      const cards = Array.from(roomProjects.querySelectorAll('.room-card'));
      if (!cards.length) return;
      const viewTop = roomView.getBoundingClientRect().top;
      cards.forEach((c, i) => {
        const next = cards[i + 1];
        let p = 0;
        if (next) {
          const top = parseFloat(getComputedStyle(c).top) || 0;
          const h = c.offsetHeight || 1;
          const nextRelTop = next.getBoundingClientRect().top - viewTop;
          p = Math.min(1, Math.max(0, (top + h - nextRelTop) / h));
        }
        c.style.transform = p ? `scale(${(1 - p * 0.06).toFixed(4)})` : '';
        const dim = c.querySelector('.room-card__dim');
        if (dim) dim.style.opacity = (p * 0.32).toFixed(3);
      });
    }

    function onRoomScroll() {
      if (!stackTicking) {
        stackTicking = true;
        requestAnimationFrame(roomStackFx);
      }
    }

    roomView.addEventListener('scroll', onRoomScroll, { passive: true });
    window.addEventListener('resize', onRoomScroll, { passive: true });

    function renderRoomContent(room) {
      roomKicker.textContent = room.kicker;
      roomTitle.textContent = room.title;
      roomDesc.textContent = room.desc;
      roomProjects.replaceChildren();

      const total = String(room.projects.length).padStart(2, '0');
      room.projects.forEach((p, idx) => {
        const card = document.createElement('article');
        card.className = idx % 2 === 1 ? 'room-card is-flip' : 'room-card';
        card.style.setProperty('--i', String(idx));

        const inner = document.createElement('div');
        inner.className = 'room-card__in';

        const info = document.createElement('div');
        info.className = 'room-card__info';

        const meta = document.createElement('div');
        meta.className = 'room-card__meta';
        const curNum = document.createElement('span');
        curNum.textContent = String(idx + 1).padStart(2, '0');
        const rule = document.createElement('i');
        rule.setAttribute('aria-hidden', 'true');
        const totNum = document.createElement('span');
        totNum.className = 'no';
        totNum.textContent = total;
        meta.append(curNum, rule, totNum);

        const h3 = document.createElement('h3');
        h3.className = 'room-card__title';
        h3.textContent = p.title;

        const role = document.createElement('p');
        role.className = 'room-card__role';
        role.textContent = p.role;

        const foot = document.createElement('div');
        foot.className = 'room-card__foot';

        const ul = document.createElement('ul');
        ul.className = 'tags';
        ul.setAttribute('role', 'list');
        p.stack.forEach(item => {
          const li = document.createElement('li');
          li.textContent = item;
          ul.appendChild(li);
        });
        foot.appendChild(ul);

        if (p.repo) {
          const actions = document.createElement('div');
          actions.className = 'room-card__actions';

          const gh = document.createElement('a');
          gh.className = 'room-card__link';
          gh.href = p.repo;
          gh.target = '_blank';
          gh.rel = 'noopener noreferrer';
          gh.textContent = 'GitHub Repo ↗';

          const src = document.createElement('a');
          src.className = 'room-card__link room-card__link--primary';
          src.href = p.repo;
          src.target = '_blank';
          src.rel = 'noopener noreferrer';
          src.textContent = 'Source Code ↗';

          actions.append(gh, src);
          foot.appendChild(actions);
        }

        info.append(meta, h3, role, foot);

        const body = document.createElement('div');
        body.className = 'room-card__body';

        const dl = document.createElement('dl');
        dl.className = 'room-card__dl';

        const probWrap = document.createElement('div');
        const probDt = document.createElement('dt');
        probDt.textContent = 'Problem';
        const probDd = document.createElement('dd');
        probDd.textContent = p.problem;
        probWrap.append(probDt, probDd);

        const builtWrap = document.createElement('div');
        const builtDt = document.createElement('dt');
        builtDt.textContent = 'What I built';
        const builtDd = document.createElement('dd');
        builtDd.textContent = p.built;
        builtWrap.append(builtDt, builtDd);

        dl.append(probWrap, builtWrap);
        body.appendChild(dl);

        inner.append(info, body);

        const dim = document.createElement('span');
        dim.className = 'room-card__dim';
        dim.setAttribute('aria-hidden', 'true');

        card.append(inner, dim);
        roomProjects.appendChild(card);
      });
    }

    const worksSec = document.getElementById('works');
    let walkRaf = 0;
    let lastWalk = { X: 0, Y: 0, S: 1 };

    function stopWalk() {
      if (walkRaf) {
        cancelAnimationFrame(walkRaf);
        walkRaf = 0;
      }
    }

    function resetDoorsWall() {
      stopWalk();
      if (worksSec) {
        worksSec.style.transform = '';
        worksSec.style.transformOrigin = '';
        worksSec.classList.remove('through');
      }
    }

    function runWalkThrough(roomId) {
      const opening = activeUnit?.querySelector('.opening');
      const doorLeaf = activeUnit?.querySelector('.door');
      if (!worksSec || !opening || !doorLeaf) return Promise.resolve();

      const r = opening.getBoundingClientRect();
      const dr = doorLeaf.getBoundingClientRect();
      const gapL = Math.min(Math.max(dr.right, r.left), r.right - 6);
      const gw = Math.max(r.right - gapL, 10);
      const gh = Math.max(r.height, 10);
      const cx = (gapL + r.right) / 2;
      const cy = r.top + gh * 0.5;
      const sr = worksSec.getBoundingClientRect();

      worksSec.style.transformOrigin = `${(cx - sr.left).toFixed(1)}px ${(cy - sr.top).toFixed(1)}px`;
      worksSec.classList.add('through');

      const tx = window.innerWidth / 2 - cx;
      const ty = window.innerHeight / 2 - cy;
      const sEnd = Math.min(28, Math.max(window.innerWidth / gw, window.innerHeight / gh) * 1.15);
      const easeInOutCubic = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      const duration = 1250;
      const t0 = performance.now();

      portal.style.setProperty('--portal-x', `${cx.toFixed(1)}px`);
      portal.style.setProperty('--portal-y', `${cy.toFixed(1)}px`);
      portal.style.clipPath = 'none';
      portal.style.opacity = '0';

      return new Promise(resolve => {
        let handed = false;
        const step = now => {
          if (navDuringEnter) {
            stopWalk();
            resolve();
            return;
          }
          const p = Math.min(1, (now - t0) / duration);
          const e = easeInOutCubic(p);
          const sc = Math.exp(Math.log(sEnd) * e);
          const f = Math.min(1, e * 1.6); // drift doorway to viewport center early
          const x = tx * f;
          const y = ty * f;
          worksSec.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${sc.toFixed(4)})`;
          lastWalk = { X: x, Y: y, S: sc };

          // Blend matching room color smoothly during the final crossing
          const fadeP = Math.max(0, (p - 0.58) / 0.42);
          portal.style.opacity = (fadeP * fadeP).toFixed(3);

          if (!handed && (sc >= sEnd / 1.15 || p >= 1)) {
            handed = true;
            portal.style.opacity = '1';
            resolve();
          }
          if (p < 1) walkRaf = requestAnimationFrame(step);
          else walkRaf = 0;
        };
        walkRaf = requestAnimationFrame(step);
      });
    }

    function runWalkBack() {
      if (!worksSec || !lastWalk || lastWalk.S <= 1.01) {
        resetDoorsWall();
        return Promise.resolve();
      }
      const { X, Y, S } = lastWalk;
      const duration = 950;
      const t0 = performance.now();
      const easeOutCubic = x => 1 - Math.pow(1 - x, 3);

      return new Promise(resolve => {
        const step = now => {
          const p = Math.min(1, (now - t0) / duration);
          const e = easeOutCubic(p);
          const sc = Math.exp(Math.log(S) * (1 - e));
          worksSec.style.transform = `translate(${(X * (1 - e)).toFixed(2)}px, ${(Y * (1 - e)).toFixed(2)}px) scale(${sc.toFixed(4)})`;

          // Fade room veil away right at the start so you see yourself backing out
          portal.style.opacity = Math.max(0, 1 - p * 2.2).toFixed(3);

          if (p < 1) {
            walkRaf = requestAnimationFrame(step);
          } else {
            resetDoorsWall();
            portal.style.opacity = '0';
            resolve();
          }
        };
        walkRaf = requestAnimationFrame(step);
      });
    }

    function setChromeHidden(hidden) {
      if (cordEl) cordEl.classList.toggle('hidden-for-room', hidden);
      if (headerEl) headerEl.classList.toggle('hidden-for-room', hidden);
      const progBtn = document.getElementById('progressBtn');
      if (progBtn) progBtn.classList.toggle('hidden-for-room', hidden);
      if (lenis) {
        if (hidden) lenis.stop();
        else lenis.start();
      }
      [headerEl, mainEl, footerEl].forEach(el => {
        if (el) el.inert = hidden;
      });
    }

    function getOpeningRect(roomId) {
      const btn = document.querySelector(`.doorway[data-door="${roomId}"]`);
      const opening = btn ? btn.querySelector('.opening') : null;
      return opening ? opening.getBoundingClientRect() : null;
    }

    function wait(ms) {
      return new Promise(resolve => setTimeout(resolve, ms));
    }

    function cancelPortalAnim() {
      if (pendingAnim) {
        try { pendingAnim.cancel(); } catch (_) { }
        pendingAnim = null;
      }
      if (pendingMainAnim) {
        try { pendingMainAnim.cancel(); } catch (_) { }
        pendingMainAnim = null;
      }
    }

    function getDoorBloom(rect) {
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = Math.max(cx, vw - cx);
      const dy = Math.max(cy, vh - cy);
      const maxR = Math.ceil(Math.hypot(dx, dy)) + 24;
      return { cx: cx.toFixed(1), cy: cy.toFixed(1), maxR };
    }

    function resetMainCamera() {
      if (mainEl) {
        mainEl.classList.remove('room-walking');
        mainEl.style.transform = '';
        mainEl.style.filter = '';
      }
    }

    async function waitForDoorVisible(roomId) {
      const worksSec = document.getElementById('works');
      if (!worksSec) return;
      const targetBtn = worksSec.querySelector(`.doorway[data-door="${roomId}"]`);
      if (!targetBtn) return;

      const r = targetBtn.getBoundingClientRect();
      const inView = r.top >= 40 && r.bottom <= window.innerHeight - 20;
      if (inView) return;

      targetBtn.scrollIntoView({ behavior: isReduced ? 'instant' : 'smooth', block: 'center' });
      if (isReduced) {
        await wait(20);
        return;
      }
      // Wait up to 480ms for smooth scroll to settle cleanly
      let lastY = window.scrollY;
      let stable = 0;
      const start = performance.now();
      while (performance.now() - start < 480) {
        await wait(45);
        if (Math.abs(window.scrollY - lastY) < 1.5) {
          stable++;
          if (stable >= 2) break;
        } else {
          stable = 0;
          lastY = window.scrollY;
        }
      }
    }

    function finishOpen(roomId, shouldPushHistory) {
      roomView.hidden = false;
      roomView.scrollTop = 0;
      roomView.classList.add('active');
      document.body.style.overflow = 'hidden';
      setChromeHidden(true);

      if (shouldPushHistory) {
        history.pushState({ room: roomId }, '', `#room-${roomId}`);
        pushedHistory = true;
      }

      state = 'open';
      requestAnimationFrame(() => {
        roomStackFx();
        roomExit.focus({ preventScroll: true });
      });
    }

    function setMainZoomOrigin(rect) {
      if (!mainEl) return;
      const mRect = mainEl.getBoundingClientRect();
      mainEl.style.setProperty('--zoom-ox', `${rect.left + rect.width / 2 - mRect.left}px`);
      mainEl.style.setProperty('--zoom-oy', `${rect.top + rect.height / 2 - mRect.top}px`);
    }

    async function enterRoom(roomId, trigger, opts = {}) {
      const room = ROOMS[roomId];
      if (!room || state !== 'idle') return;
      state = 'entering';
      activeRoomId = roomId;
      openerEl = trigger || document.querySelector(`.doorway[data-door="${roomId}"]`);
      savedScrollY = window.scrollY;
      enteredFromFooter = Boolean(trigger && trigger.closest('#contact'));
      navDuringEnter = false;
      pendingNavRoom = undefined;

      applyRoomTheme(room);
      renderRoomContent(room);

      const wallBtn = document.querySelector(`.doorway[data-door="${roomId}"]`);
      activeUnit = wallBtn ? wallBtn.closest('.unit') : null;

      // Instant open when refreshing directly onto #room-...
      if (opts.instant) {
        if (activeUnit) activeUnit.classList.add('opened');
        pushedHistory = false;
        finishOpen(roomId, false);
        return;
      }

      if (isReduced) {
        finishOpen(roomId, !opts.fromPopstate);
        return;
      }

      if (enteredFromFooter) {
        await waitForDoorVisible(roomId);
      }

      if (navDuringEnter) {
        activeRoomId = null;
        state = 'idle';
        return;
      }

      if (activeUnit) activeUnit.classList.add('entering', 'opened');
      setChromeHidden(true);
      document.body.style.overflow = 'hidden';

      // Wait for handle dip + door swing into the room (~420ms)
      await wait(420);

      if (navDuringEnter) {
        resetDoorsWall();
        if (activeUnit) activeUnit.classList.remove('entering', 'opened');
        setChromeHidden(false);
        document.body.style.overflow = '';
        activeRoomId = null;
        state = 'idle';
        return;
      }

      // Rishi Thakor's exact exponential doorway walk-through
      await runWalkThrough(roomId);

      // If user navigated back/elsewhere during entry, cancel cleanly
      if (navDuringEnter) {
        portal.style.opacity = '0';
        portal.style.clipPath = '';
        resetDoorsWall();
        resetMainCamera();
        if (activeUnit) activeUnit.classList.remove('entering', 'opened');
        setChromeHidden(false);
        document.body.style.overflow = '';
        activeRoomId = null;
        state = 'idle';
        const m = location.hash.match(/^#room-(backend|ai|cloud|tools)$/);
        if (m) enterRoom(m[1], null, { fromPopstate: true });
        return;
      }

      finishOpen(roomId, !opts.fromPopstate);
      await wait(80);
      portal.style.opacity = '0';
      portal.style.clipPath = '';
      if (activeUnit) activeUnit.classList.remove('entering');
    }

    async function exitRoom(opts = {}) {
      if (state !== 'open' || !activeRoomId) return;
      // Use browser history so Back button & Exit stay perfectly synchronized
      if (!opts.fromPopstate && pushedHistory) {
        pushedHistory = false;
        history.back();
        return;
      }

      state = 'exiting';
      const roomId = activeRoomId;
      const prevOpener = openerEl;
      const restoreY = savedScrollY;
      const wasFooter = enteredFromFooter;

      if (!opts.fromPopstate && location.hash === `#room-${roomId}`) {
        history.replaceState(null, '', location.pathname + location.search);
      }
      pushedHistory = false;

      if (isReduced) {
        roomView.classList.remove('active');
        await wait(160);
        roomView.hidden = true;
        if (activeUnit) activeUnit.classList.remove('opened', 'entering');
        setChromeHidden(false);
        document.body.style.overflow = '';
        if (wasFooter) window.scrollTo({ top: restoreY, behavior: 'instant' });
        activeRoomId = null;
        state = 'idle';
        if (prevOpener && prevOpener.isConnected) prevOpener.focus({ preventScroll: true });
        return;
      }

      // Reverse: room fades out, then back smoothly out of the doorway as the door swings shut
      portal.style.clipPath = 'none';
      portal.style.opacity = '1';
      roomView.classList.remove('active');
      await wait(160);
      roomView.hidden = true;

      if (activeUnit) activeUnit.classList.add('opened');
      await runWalkBack();

      portal.style.opacity = '0';
      portal.style.clipPath = '';
      resetMainCamera();

      // Close the door leaf & handle (~280ms)
      if (activeUnit) activeUnit.classList.remove('opened', 'entering');
      await wait(280);

      setChromeHidden(false);
      document.body.style.overflow = '';

      if (wasFooter) {
        window.scrollTo({ top: restoreY, behavior: 'smooth' });
      } else {
        window.scrollTo({ top: restoreY, behavior: 'instant' });
      }

      activeRoomId = null;
      activeUnit = null;
      const reconcileRoom = pendingNavRoom;
      pendingNavRoom = undefined;
      state = 'idle';
      if (reconcileRoom) {
        enterRoom(reconcileRoom, null, { fromPopstate: true });
        return;
      }
      if (prevOpener && prevOpener.isConnected) {
        prevOpener.focus({ preventScroll: true });
      }
    }

    document.querySelectorAll('[data-door]').forEach(btn => {
      btn.addEventListener('click', () => enterRoom(btn.dataset.door, btn));
    });
    roomExit.addEventListener('click', () => exitRoom());

    roomView.addEventListener('keydown', e => {
      if (state !== 'open') return;
      if (e.key === 'Escape') {
        e.preventDefault();
        exitRoom();
        return;
      }
      trapFocus(e, roomView);
    });

    window.addEventListener('popstate', () => {
      const m = location.hash.match(/^#room-(backend|ai|cloud|tools)$/);
      if (state === 'entering') {
        navDuringEnter = true;
        return;
      }
      if (state === 'exiting') {
        pendingNavRoom = m ? m[1] : null;
        return;
      }
      if (m && state === 'idle') {
        enterRoom(m[1], null, { fromPopstate: true });
      } else if (!m && state === 'open') {
        exitRoom({ fromPopstate: true });
      }
    });

    // Safe refresh on a #room-... URL — never leave a blank or locked page
    const initMatch = location.hash.match(/^#room-(backend|ai|cloud|tools)$/);
    if (initMatch) {
      enterRoom(initMatch[1], null, { instant: true });
    } else if (location.hash.startsWith('#room-')) {
      history.replaceState(null, '', location.pathname + location.search);
    }

    roomCtrl = {
      isOpen: () => state !== 'idle',
      exit: () => exitRoom()
    };
  })();

  /* ==========================================================================
     7. EXPERIENCE TIMELINE (2024 → 2027) & SINGLE-LOOP CANVAS TUNNEL
     ========================================================================== */
  (function initStory() {
    const storySec = document.getElementById('about');
    const cv = document.getElementById('storyCanvas');
    if (!storySec || !cv) return;

    const ctx = cv.getContext('2d');
    const digits = ['dg0', 'dg1', 'dg2', 'dg3'].map(id => document.getElementById(id));
    const storyWhen = document.getElementById('storyWhen');
    const storyCount = document.getElementById('storyCount');
    const storyBar = document.getElementById('storyBar');
    const chapters = Array.from(storySec.querySelectorAll('.ch'));

    let W = 0, H = 0, dpr = 1;
    let tTime = 0, rafId = 0, visible = false;

    function resizeCanvas() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = cv.clientWidth;
      H = cv.clientHeight;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      drawFrame();
    }

    function drawFrame() {
      if (!W || !H) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const isDark = root.dataset.mode === 'dark';
      ctx.strokeStyle = isDark ? 'rgba(240, 235, 229, 0.14)' : 'rgba(24, 22, 21, 0.08)';
      ctx.lineWidth = 1.1;

      const cx = W * 0.5, cy = H * 0.55;
      const RINGS = 10, GAP = 260, FOCAL = 460, R = 420;
      const scrollFraction = Math.max(0, Math.min(1, (window.scrollY - storySec.offsetTop + 300) / (storySec.offsetHeight || 1)));
      const camZ = scrollFraction * 720 + tTime * 18;

      for (let i = 0; i < RINGS; i++) {
        const z = ((i * GAP - camZ) % (RINGS * GAP) + (RINGS * GAP)) % (RINGS * GAP) + 60;
        const rr = R * (FOCAL / z);
        if (rr > 0 && rr < Math.max(W, H) * 2) {
          ctx.beginPath();
          ctx.arc(cx, cy, rr, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    function loop() {
      rafId = 0;
      if (!visible || document.hidden || isReduced) return;
      tTime += 0.008;
      drawFrame();
      rafId = requestAnimationFrame(loop);
    }

    function start() {
      if (isReduced) { drawFrame(); return; }
      if (!rafId && visible && !document.hidden) rafId = requestAnimationFrame(loop);
    }

    function stop() {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    }

    redrawTunnel = drawFrame;
    resizeCanvas();

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resizeCanvas, 120);
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        visible = entries.some(e => e.isIntersecting);
        if (visible) start();
        else stop();
      }, { rootMargin: '120px 0px' }).observe(storySec);
    } else {
      visible = true;
      start();
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else if (visible) start();
    });

    function setYear(yearStr) {
      const chars = String(yearStr || '2024').padStart(4, '0').split('');
      digits.forEach((el, i) => { if (el) el.style.setProperty('--d', chars[i]); });
    }

    let currentIdx = -1;
    function applyChapter(idx) {
      if (idx === currentIdx || !chapters[idx]) return;
      currentIdx = idx;
      const ch = chapters[idx];
      chapters.forEach((c, i) => c.classList.toggle('on', i === idx));
      setYear(ch.dataset.y);
      if (storyWhen && ch.dataset.when) storyWhen.textContent = ch.dataset.when;
      if (storyCount) storyCount.textContent = String(idx + 1).padStart(2, '0');
      if (storyBar) storyBar.style.width = `${((idx + 1) / chapters.length) * 100}%`;
    }

    let scrollTick = false;
    function checkChapter() {
      scrollTick = false;
      if (!chapters.length) return;
      const mid = window.innerHeight * 0.5;
      let activeIdx = 0;
      let bestDist = Infinity;
      chapters.forEach((ch, idx) => {
        const r = ch.getBoundingClientRect();
        if (r.top <= mid && r.bottom >= mid) {
          activeIdx = idx;
          bestDist = -1;
        } else if (bestDist >= 0) {
          const dist = Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid));
          if (dist < bestDist) {
            bestDist = dist;
            activeIdx = idx;
          }
        }
      });
      applyChapter(activeIdx);
      if (visible && isReduced) drawFrame();
    }

    function onScroll() {
      if (!scrollTick) {
        scrollTick = true;
        requestAnimationFrame(checkChapter);
      }
    }

    applyChapter(0);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
  })();

  /* ==========================================================================
     8. SHARED DIALOG ACCESSIBILITY (inert, scroll lock, focus trap, restore)
     ========================================================================== */
  const bgRegions = ['header', 'main', 'contact'].map(id => document.getElementById(id)).filter(Boolean);
  const dialogIds = ['holo', 'projModal', 'modal', 'navm'];
  const returnFocusMap = new Map();

  function syncOverlayState() {
    const anyOpen = dialogIds.some(id => {
      const el = document.getElementById(id);
      return el && el.classList.contains('active');
    }) || Boolean(roomCtrl && roomCtrl.isOpen());
    document.body.style.overflow = anyOpen ? 'hidden' : '';
    if (lenis) {
      if (anyOpen) lenis.stop();
      else lenis.start();
    }
    bgRegions.forEach(r => { r.inert = anyOpen; });
    const menuBtn = document.getElementById('menuBtn');
    const navm = document.getElementById('navm');
    if (menuBtn && navm) menuBtn.setAttribute('aria-expanded', String(navm.classList.contains('active')));
  }

  function getFocusable(container) {
    return Array.from(container.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )).filter(el => el.offsetParent !== null);
  }

  function trapFocus(e, container) {
    if (e.key !== 'Tab') return;
    const items = getFocusable(container);
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function makeDialog(id, closeBtnId, onOpenFocusSelector) {
    const el = document.getElementById(id);
    if (!el) return null;
    const closeBtn = closeBtnId ? document.getElementById(closeBtnId) : null;
    let timer = null;

    function open(trigger) {
      clearTimeout(timer);
      if (trigger) returnFocusMap.set(id, trigger);
      else if (document.activeElement instanceof HTMLElement) returnFocusMap.set(id, document.activeElement);
      el.hidden = false;
      requestAnimationFrame(() => {
        el.classList.add('active');
        syncOverlayState();
        const target = (onOpenFocusSelector && el.querySelector(onOpenFocusSelector)) || closeBtn || getFocusable(el)[0];
        if (target) target.focus({ preventScroll: true });
      });
    }

    function close(restoreFocus = true) {
      if (el.hidden && !el.classList.contains('active')) return;
      clearTimeout(timer);
      el.classList.remove('active');
      syncOverlayState();
      timer = setTimeout(() => {
        el.hidden = true;
        syncOverlayState();
        if (restoreFocus) {
          const opener = returnFocusMap.get(id);
          returnFocusMap.delete(id);
          if (opener && opener.isConnected) opener.focus({ preventScroll: true });
        }
      }, isReduced ? 20 : 260);
    }

    if (closeBtn) closeBtn.addEventListener('click', () => close(true));
    el.addEventListener('keydown', e => trapFocus(e, el));
    return { el, open, close };
  }

  const holoDlg = makeDialog('holo', 'holoClose', '#hc');
  const projDlg = makeDialog('projModal', 'projModalClose', '#projModalClose');
  const modalDlg = makeDialog('modal', 'modalClose', '#contactName');
  const navmDlg = makeDialog('navm', 'navmClose', '.navm__nav button');

  // Compact project cards -> click to open full detail modal
  (function initProjectCards() {
    const cards = document.querySelectorAll('#projectList .proj');
    if (!cards.length) return;

    const CAT_LABELS = {
      backend: 'Backend',
      ai: 'AI & Data',
      cloud: 'Databases',
      tools: 'Web & Vision'
    };

    const pmKicker = document.getElementById('projModalKicker');
    const pmTitle = document.getElementById('projModalTitle');
    const pmRole = document.getElementById('projModalRole');
    const pmBody = document.getElementById('projModalBody');
    const pmFoot = document.getElementById('projModalFoot');

    function openProject(card) {
      if (!projDlg || !pmBody || !pmFoot) return;
      const title = card.querySelector('.proj__title')?.textContent?.trim() || '';
      const role = card.querySelector('.proj__role')?.textContent?.trim() || '';
      const cats = (card.dataset.category || '').split(/\s+/).filter(Boolean)
        .map(c => CAT_LABELS[c] || c);
      const detail = card.querySelector('.proj__detail');
      const dl = detail?.querySelector('.proj__dl');
      const tags = detail?.querySelector('.tags');
      const repoLink = detail?.querySelector('a[href]');

      if (pmKicker) pmKicker.textContent = cats.length ? `Project · ${cats.join(' / ')}` : 'Project';
      if (pmTitle) pmTitle.textContent = title;
      if (pmRole) pmRole.textContent = role;

      pmBody.replaceChildren();
      if (dl) pmBody.appendChild(dl.cloneNode(true));

      pmFoot.replaceChildren();
      if (tags) pmFoot.appendChild(tags.cloneNode(true));
      if (repoLink) pmFoot.appendChild(repoLink.cloneNode(true));

      projDlg.open(card);
    }

    cards.forEach(card => {
      // Populate compact stack chip preview (first 3 + "+N")
      const chipWrap = card.querySelector('.proj__chips');
      const allTags = Array.from(card.querySelectorAll('.proj__detail .tags li'))
        .map(li => li.textContent.trim())
        .filter(Boolean);
      if (chipWrap && allTags.length) {
        chipWrap.replaceChildren();
        const visible = allTags.slice(0, 3);
        visible.forEach(t => {
          const span = document.createElement('span');
          span.className = 'proj__chip';
          span.textContent = t;
          chipWrap.appendChild(span);
        });
        if (allTags.length > 3) {
          const more = document.createElement('span');
          more.className = 'proj__chip proj__chip--more';
          more.textContent = `+${allTags.length - 3}`;
          chipWrap.appendChild(more);
        }
      }

      card.addEventListener('click', () => openProject(card));
      card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openProject(card);
        }
      });
    });

    if (projDlg) {
      projDlg.el.addEventListener('click', e => {
        if (e.target === projDlg.el) projDlg.close(true);
      });
    }
  })();

  // Profile card interactions
  if (holoDlg) {
    const holoOpen = document.getElementById('holoOpen');
    const hc = document.getElementById('hc');
    if (holoOpen) holoOpen.addEventListener('click', () => holoDlg.open(holoOpen));
    holoDlg.el.addEventListener('click', e => {
      if (e.target === holoDlg.el) holoDlg.close(true);
    });
    if (hc) {
      const toggleFlip = () => {
        hc.style.setProperty('--rx', '0deg');
        hc.style.setProperty('--ry', '0deg');
        hc.classList.toggle('flipped');
      };
      hc.addEventListener('click', toggleFlip);
      hc.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleFlip(); }
      });
      const wrap = holoDlg.el.querySelector('.holo__card-wrap');
      if (wrap) {
        wrap.addEventListener('pointermove', e => {
          if (isReduced || hc.classList.contains('flipped')) return;
          const r = wrap.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5;
          const y = (e.clientY - r.top) / r.height - 0.5;
          hc.style.setProperty('--rx', `${(-y * 16).toFixed(2)}deg`);
          hc.style.setProperty('--ry', `${(x * 16).toFixed(2)}deg`);
        });
        wrap.addEventListener('pointerleave', () => {
          hc.style.setProperty('--rx', '0deg');
          hc.style.setProperty('--ry', '0deg');
        });
      }
    }
  }

  // Contact modal interactions
  if (modalDlg) {
    document.querySelectorAll('[data-contact]').forEach(btn => {
      btn.addEventListener('click', () => {
        const fromNavm = btn.closest('#navm');
        if (fromNavm && navmDlg) navmDlg.close(false);
        modalDlg.open(fromNavm ? document.getElementById('menuBtn') : btn);
      });
    });
    modalDlg.el.addEventListener('click', e => {
      if (e.target === modalDlg.el) modalDlg.close(true);
    });

    const form = document.getElementById('contactForm');
    const status = document.getElementById('formStatus');
    if (form) {
      form.addEventListener('submit', e => {
        e.preventDefault();
        const name = document.getElementById('contactName')?.value.trim();
        const email = document.getElementById('contactEmail')?.value.trim();
        const message = document.getElementById('contactMessage')?.value.trim();

        if (!name || !email || !message) {
          if (status) { status.textContent = 'Please fill out all required fields.'; status.className = 'form-status error'; }
          return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          if (status) { status.textContent = 'Please enter a valid email address.'; status.className = 'form-status error'; }
          return;
        }
        if (status) { status.textContent = 'Opening your email client...'; status.className = 'form-status success'; }

        const subject = encodeURIComponent(`Project Inquiry from ${name}`);
        const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`);
        form.reset();
        setTimeout(() => {
          window.location.href = `mailto:yuvanharshaj@gmail.com?subject=${subject}&body=${body}`;
          setTimeout(() => modalDlg.close(true), 900);
        }, 350);
      });
    }
  }

  // Mobile nav drawer
  if (navmDlg) {
    const menuBtn = document.getElementById('menuBtn');
    if (menuBtn) menuBtn.addEventListener('click', () => navmDlg.open(menuBtn));
    navmDlg.el.querySelectorAll('[data-go]').forEach(el => {
      el.addEventListener('click', () => navmDlg.close(false));
    });
  }

  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (projDlg && projDlg.el.classList.contains('active')) projDlg.close(true);
    if (modalDlg && modalDlg.el.classList.contains('active')) modalDlg.close(true);
    if (navmDlg && navmDlg.el.classList.contains('active')) navmDlg.close(true);
    if (holoDlg && holoDlg.el.classList.contains('active')) holoDlg.close(true);
  });

  /* ==========================================================================
     9. COPY EMAIL WITH SAFE FALLBACK
     ========================================================================== */
  (function initCopyEmail() {
    const btn = document.getElementById('copyEmailBtn');
    const tip = document.getElementById('copyTip');
    if (!btn || !tip) return;
    let timer = null;

    function notify(msg) {
      tip.textContent = msg;
      tip.classList.add('active');
      clearTimeout(timer);
      timer = setTimeout(() => tip.classList.remove('active'), 2200);
    }

    function fallbackCopy(text) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (_) { }
      ta.remove();
      notify(ok ? 'Copied!' : 'Copy manually: ' + text);
    }

    btn.addEventListener('click', () => {
      const email = 'yuvanharshaj@gmail.com';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email)
          .then(() => notify('Copied!'))
          .catch(() => fallbackCopy(email));
      } else {
        fallbackCopy(email);
      }
    });
  })();

  /* ==========================================================================
     10. NAVIGATION JUMP & ACTIVE SCROLL SPY
     ========================================================================== */
  document.querySelectorAll('[data-go]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault();
      const target = document.getElementById(btn.dataset.go);
      if (target) smoothScrollTo(target, -72);
    });
  });

  (function initScrollSpy() {
    const mainNav = document.getElementById('mainNav');
    const navGlide = document.getElementById('navGlide');
    const navBtns = document.querySelectorAll('.nav [data-go], .navm__nav [data-go]');
    const sections = ['home', 'works', 'about', 'skills', 'certifications', 'contact']
      .map(id => document.getElementById(id))
      .filter(Boolean);
    if (!sections.length) return;

    syncNavGlide = () => {
      const active = mainNav ? mainNav.querySelector('button.active') : null;
      positionGlide(mainNav, navGlide, active);
    };

    function setActive(id) {
      navBtns.forEach(btn => {
        const active = btn.dataset.go === id;
        btn.classList.toggle('active', active);
        if (active) btn.setAttribute('aria-current', 'location');
        else btn.removeAttribute('aria-current');
      });
      syncNavGlide();
    }

    let ticking = false;
    function updateActive() {
      ticking = false;
      const vh = window.innerHeight;
      const probe = vh * 0.35;
      let bestId = sections[0].id;
      let bestVis = -1;
      for (const sec of sections) {
        const r = sec.getBoundingClientRect();
        if (r.top <= probe && r.bottom >= probe) { bestId = sec.id; break; }
        const vis = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
        if (vis > bestVis) { bestVis = vis; bestId = sec.id; }
      }
      setActive(bestId);
    }

    function onScroll() {
      if (!ticking) { ticking = true; requestAnimationFrame(updateActive); }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => { onScroll(); syncNavGlide(); }, { passive: true });
    document.fonts?.ready?.then(syncNavGlide);
    updateActive();
  })();

  /* ==========================================================================
     11. MAGNETIC PRIMARY CTA (fine pointer + respects reduced motion)
     ========================================================================== */
  (function initMagneticButton() {
    const btn = document.getElementById('magneticCta');
    if (!btn || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const inner = btn.querySelector('.magnetic__inner');

    btn.addEventListener('pointermove', e => {
      if (isReduced) return;
      const r = btn.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
      const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      btn.classList.add('is-pulling');
      btn.style.transform = `translate3d(${(dx * 7).toFixed(2)}px, ${(dy * 5).toFixed(2)}px, 0)`;
      if (inner) inner.style.transform = `translate3d(${(dx * 3).toFixed(2)}px, ${(dy * 2).toFixed(2)}px, 0)`;
    });

    btn.addEventListener('pointerleave', () => {
      btn.classList.remove('is-pulling');
      btn.style.transform = '';
      if (inner) inner.style.transform = '';
    });
  })();

  /* ==========================================================================
     12. SMOOTH SCROLL REVEAL (progressive enhancement, respects reduced motion)
     ========================================================================== */
  (function initScrollReveal() {
    const targets = document.querySelectorAll('.proj, .unit, .skill-card, .cert-card');
    if (!targets.length || isReduced || !('IntersectionObserver' in window)) return;

    const obs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });

    const vh = window.innerHeight;
    targets.forEach(el => {
      const r = el.getBoundingClientRect();
      el.classList.add('reveal-item');
      if (r.top < vh * 0.96) el.classList.add('is-revealed');
      else obs.observe(el);
    });
  })();

  /* ==========================================================================
     13. FLOATING SCROLL-PROGRESS / BACK-TO-TOP BUTTON
     ========================================================================== */
  (function initProgressButton() {
    const btn = document.getElementById('progressBtn');
    const ring = document.getElementById('progressRing');
    if (!btn || !ring) return;

    const CIRCUMFERENCE = 2 * Math.PI * 21; // matches r="21"
    ring.style.strokeDasharray = String(CIRCUMFERENCE);
    ring.style.strokeDashoffset = String(CIRCUMFERENCE);

    let ticking = false;
    function update() {
      ticking = false;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      ring.style.strokeDashoffset = (CIRCUMFERENCE * (1 - ratio)).toFixed(2);
      btn.classList.toggle('is-visible', window.scrollY > 240);
    }

    function onScroll() {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }

    btn.addEventListener('click', () => {
      smoothScrollTo(0, 0);
    });

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();
  })();
})();