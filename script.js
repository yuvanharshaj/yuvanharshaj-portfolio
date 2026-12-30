/**
 * YUVAN HARSHAJ — PORTFOLIO INTERACTIONS SCRIPT
 * Replicating therishithakor.com motion, physics & micro-interactions:
 * - 26-node Verlet Rope physics pull-cord for Dark/Light mode
 * - 000-100 Preloader HUD counter & curtain exit
 * - Bangalore live local-time ticker
 * - 3D desk-calendar skill flipper in hero
 * - 3D fluted glass doors with light spills & magnetic cursor badge
 * - Stacking project cards deck with category filters
 * - Scroll-synced canvas clock tunnel & mechanical rolling year counter
 * - 3D holographic tilt-and-flip ability card
 * - Copy email pill with instant feedback toast
 * - Contact inquiry modal & mobile drawer
 * - Fullscreen toggle on key 'F'
 */

(function () {
  'use strict';

  const root = document.documentElement;
  const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ==========================================================================
     1. THEME MANAGEMENT (DARK / LIGHT MODE)
     ========================================================================== */
  const MODE_KEY = 'yuvan-mode';

  function getMode() {
    try {
      const saved = localStorage.getItem(MODE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch (e) {}
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function setMode(mode, save = true) {
    root.dataset.mode = mode;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', mode === 'dark' ? '#0E0D0D' : '#E8E4E0');
    }
    const cordHit = document.getElementById('cordHit');
    if (cordHit) {
      cordHit.setAttribute('aria-checked', String(mode === 'dark'));
    }
    if (save) {
      try { localStorage.setItem(MODE_KEY, mode); } catch (e) {}
    }
    if (window.__redrawTunnel) window.__redrawTunnel();
    if (window.__cordWake) window.__cordWake();
  }

  function toggleMode() {
    const next = root.dataset.mode === 'dark' ? 'light' : 'dark';
    setMode(next, true);
  }

  setMode(getMode(), false);

  /* ==========================================================================
     2. PRELOADER ANIMATION (000 -> 100)
     ========================================================================== */
  const loader = document.getElementById('loader');
  const ldCount = document.getElementById('ldCount');
  const ldBar = document.getElementById('ldBar');

  if (loader && ldCount && ldBar) {
    let progress = 0;
    const duration = 1400; // ms
    const startTime = performance.now();

    function updateLoader(now) {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Ease out cubic
      const ease = 1 - Math.pow(1 - t, 3);
      progress = Math.round(ease * 100);

      ldCount.textContent = String(progress).padStart(3, '0');
      ldBar.style.width = progress + '%';

      if (t < 1) {
        requestAnimationFrame(updateLoader);
      } else {
        setTimeout(() => {
          loader.classList.add('loaded');
          setTimeout(() => { loader.style.display = 'none'; }, 800);
        }, 150);
      }
    }
    requestAnimationFrame(updateLoader);
  }

  /* ==========================================================================
     3. VERLET PHYSICS PULL CORD
     A 26-particle physical hanging rope that swings, reacts to pointer & pulls down
     ========================================================================== */
  (function initPullCord() {
    const wrap = document.getElementById('cord');
    const cv = document.getElementById('cordCanvas');
    const hit = document.getElementById('cordHit');
    if (!wrap || !cv || !hit) return;

    const ctx = cv.getContext('2d');
    const N = 26;            // segments
    const G = 4500;          // gravity px/s²
    const ITER = 16;         // constraint relaxation passes
    let dpr = 1, W = 320, H = 480;
    let L = 210, EXT_MAX = 54, HIDDEN = 65, seg = 10, ax = 220, thick = 3.4, knobS = 1.15;
    let pts = [];
    let ext = 0, extV = 0, armed = true;
    let grab = -1, grabOff = { x: 0, y: 0 }, target = null, ptr = null, ptrPrev = null;
    let downAt = 0, downPos = null, moved = 0;
    let lastT = 0, acc = 0, t = 0;
    let sleeping = false, still = 0;

    function layout() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      let offset = 4.5 * 16;
      if (vw >= 1024) {
        offset = 4.5 * 16;
        L = Math.min(260, Math.max(180, vh * 0.28));
        EXT_MAX = 68;
        thick = 3.6;
        knobS = 1.25;
      } else if (vw >= 640) {
        offset = 5.5 * 16;
        L = Math.min(210, Math.max(150, vh * 0.22));
        EXT_MAX = 58;
        thick = 3.2;
        knobS = 1.15;
      } else {
        offset = 4.2 * 16;
        L = 90;
        EXT_MAX = 50;
        thick = 3.0;
        knobS = 1.05;
      }

      HIDDEN = EXT_MAX + 16;
      W = Math.min(vw, 340);
      H = Math.round(L + EXT_MAX + 160);
      wrap.style.height = H + 'px';
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);

      const newAx = W - offset;
      const total = L + HIDDEN;
      seg = total / N;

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
      wake();
    }

    function stepPhysics(dt) {
      t += dt;
      if (grab < 0) {
        const K = 740, C = 22;
        extV += (-K * ext - C * extV) * dt;
        ext += extV * dt;
      }

      // Check click threshold
      if (ext > EXT_MAX * 0.78 && armed) {
        armed = false;
        toggleMode();
        try { navigator.vibrate?.(15); } catch (e) {}
      }
      if (ext < EXT_MAX * 0.25) armed = true;

      const a = pts[0];
      a.x = a.px = ax;
      a.y = a.py = -HIDDEN + ext;

      const wind = isReduced ? 0 : (Math.sin(t * 0.6) * 12 + Math.sin(t * 1.6 + 1.2) * 6);
      const damp = grab >= 0 ? 0.992 : 0.988;

      for (let i = 1; i <= N; i++) {
        if (i === grab) continue;
        const p = pts[i];
        const vx = (p.x - p.px) * damp;
        const vy = (p.y - p.py) * damp;
        p.px = p.x;
        p.py = p.y;
        p.x += vx + wind * dt * dt * (i / N);
        p.y += vy + G * dt * dt;
      }

      if (grab >= 0 && target) {
        const g = pts[grab];
        g.px = g.x;
        g.py = g.y;
        g.x = target.x;
        g.y = target.y;
      }

      for (let k = 0; k < ITER; k++) {
        for (let i = 0; i < N; i++) {
          const p1 = pts[i], p2 = pts[i + 1];
          const w1 = (i === grab) ? 0 : p1.w;
          const w2 = (i + 1 === grab) ? 0 : p2.w;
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
        if (p.x < 14) p.x = 14;
        else if (p.x > W - 14) p.x = W - 14;
        if (p.y > H - 46) p.y = H - 46;
      }
    }

    function updateDrag() {
      if (grab < 0 || !ptr) return;
      let tx = ptr.x - grabOff.x, ty = ptr.y - grabOff.y;
      const bx = ax, by = -HIDDEN;
      const reach = grab * seg;
      let dx = tx - bx, dy = ty - by, d = Math.hypot(dx, dy) || 1e-6;
      let need = d - reach;
      if (need > EXT_MAX) {
        const over = need - EXT_MAX;
        const allowed = reach + EXT_MAX + over * 0.14 / (1 + over / 160);
        tx = bx + dx / d * allowed;
        ty = by + dy / d * allowed;
        need = EXT_MAX;
      }
      const targetExt = Math.max(0, need);
      const prevExt = ext;
      ext += (targetExt - ext) * 0.55;
      extV = (ext - prevExt) * 60;
      target = { x: Math.max(14, Math.min(W - 14, tx)), y: Math.min(H - 46, ty) };
    }

    const localCoord = e => {
      const r = wrap.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };

    function startDrag(e, idx) {
      wake();
      grab = idx;
      const p = localCoord(e), g = pts[idx];
      grabOff = { x: p.x - g.x, y: p.y - g.y };
      ptr = ptrPrev = p;
      target = { x: g.x, y: g.y };
      downAt = performance.now();
      downPos = p;
      moved = 0;
      wrap.classList.add('dragging');
      window.addEventListener('pointermove', onMove, { passive: false });
      window.addEventListener('pointerup', endDrag);
      window.addEventListener('pointercancel', endDrag);
    }

    function onMove(e) {
      if (grab < 0) return;
      e.preventDefault();
      ptrPrev = ptr;
      ptr = localCoord(e);
      moved = Math.max(moved, Math.hypot(ptr.x - downPos.x, ptr.y - downPos.y));
    }

    function endDrag() {
      if (grab < 0) return;
      const g = pts[grab];
      if (ptr && ptrPrev) {
        const vx = ptr.x - ptrPrev.x, vy = ptr.y - ptrPrev.y;
        g.px = g.x - vx * 0.5;
        g.py = g.y - vy * 0.5;
      }
      const tap = moved < 6 && performance.now() - downAt < 300;
      grab = -1;
      target = null;
      ptr = ptrPrev = null;
      wrap.classList.remove('dragging');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
      if (tap) tug();
    }

    function tug() {
      wake();
      extV = EXT_MAX * 42;
      pts[N].px = pts[N].x + 2;
    }

    hit.addEventListener('pointerdown', e => {
      e.preventDefault();
      try { hit.setPointerCapture(e.pointerId); } catch (_) {}
      startDrag(e, N);
    });

    hit.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        tug();
      }
    });

    // Brushing the rope nudges it
    window.addEventListener('pointermove', e => {
      if (grab >= 0 || e.pointerType !== 'mouse') return;
      const p = localCoord(e);
      if (p.x < -20 || p.y < -20 || p.x > W + 20 || p.y > H + 20) return;
      wake();
      for (let i = 2; i <= N; i++) {
        const q = pts[i];
        const d = Math.hypot(q.x - p.x, q.y - p.y);
        if (d < 18) {
          const f = (1 - d / 18) * 0.35;
          q.x += (p.x - q.x) * f;
        }
      }
    }, { passive: true });

    function pathThrough(c, ps) {
      c.beginPath();
      c.moveTo(ps[0].x, ps[0].y);
      for (let i = 1; i < ps.length - 1; i++) {
        const mx = (ps[i].x + ps[i + 1].x) / 2;
        const my = (ps[i].y + ps[i + 1].y) / 2;
        c.quadraticCurveTo(ps[i].x, ps[i].y, mx, my);
      }
      const l = ps[ps.length - 1];
      c.lineTo(l.x, l.y);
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

      // Brass ferrule
      const fg = c.createLinearGradient(-3.6, 0, 3.6, 0);
      fg.addColorStop(0, '#5b4a2c');
      fg.addColorStop(0.3, '#e8d59e');
      fg.addColorStop(0.55, '#b0924f');
      fg.addColorStop(1, '#4a3a1f');
      c.fillStyle = fg;
      c.beginPath();
      c.rect(-3.5, -0.6, 7, 7.6);
      c.fill();

      // Turned Walnut wood bob
      knobPath(c);
      const bg = c.createLinearGradient(-9.6, 0, 9.6, 0);
      bg.addColorStop(0, '#24150c');
      bg.addColorStop(0.22, '#6b3f22');
      bg.addColorStop(0.4, '#a8693d');
      bg.addColorStop(0.58, '#7c4828');
      bg.addColorStop(0.85, '#3b2213');
      bg.addColorStop(1, '#1d110a');
      c.fillStyle = bg;
      c.fill();

      // Specular shine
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
      const ps = pts;
      const last = ps[N], prev = ps[N - 1];
      const ang = Math.atan2(last.y - prev.y, last.x - prev.x);

      // Shadow
      c.save();
      c.translate(6, 10);
      c.strokeStyle = 'rgba(0,0,0,0.18)';
      c.lineWidth = thick + 1.2;
      c.lineCap = 'round';
      pathThrough(c, ps);
      c.stroke();
      c.fillStyle = 'rgba(0,0,0,0.22)';
      drawKnob(c, last.x, last.y, ang, true);
      c.restore();

      // Braided cotton cord
      c.lineCap = 'round';
      c.lineJoin = 'round';
      pathThrough(c, ps);
      c.strokeStyle = '#6f6455';
      c.lineWidth = thick + 1.2;
      c.stroke();
      c.strokeStyle = '#d6ccba';
      c.lineWidth = thick;
      c.stroke();

      // Walnut knob
      drawKnob(c, last.x, last.y, ang, false);

      // Keep hit button attached to knob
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
    window.__cordWake = wake;

    function cordLoop(now) {
      if (!lastT) lastT = now;
      let dt = Math.min(0.04, (now - lastT) / 1000);
      lastT = now;
      acc += dt;

      updateDrag();
      while (acc >= 1 / 120) {
        stepPhysics(1 / 120);
        acc -= 1 / 120;
      }
      drawCord();

      // Energy check
      let vMax = Math.abs(extV);
      for (let i = 1; i <= N; i++) {
        vMax = Math.max(vMax, Math.hypot(pts[i].x - pts[i].px, pts[i].y - pts[i].py));
      }
      if (grab < 0 && vMax < 0.04 && Math.abs(ext) < 0.2) {
        still++;
        if (still > 60) {
          sleeping = true;
          return;
        }
      } else {
        still = 0;
      }

      requestAnimationFrame(cordLoop);
    }

    layout();
    window.addEventListener('resize', layout);
    requestAnimationFrame(cordLoop);
  })();

  /* ==========================================================================
     4. BANGALORE LIVE CLOCK TICKER
     ========================================================================== */
  const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

  function tickClock() {
    // Current IST Time
    const now = new Date();
    // Use Intl for IST time format
    const istTimeStr = now.toLocaleTimeString('en-US', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).toLowerCase();

    const day = now.getDate();
    const month = MONTHS[now.getMonth()];
    const year = now.getFullYear();

    document.querySelectorAll('[data-time]').forEach(el => el.textContent = istTimeStr);
    document.querySelectorAll('[data-date]').forEach(el => el.textContent = `${day} ${month}, ${year}`);
    document.querySelectorAll('[data-dshort]').forEach(el => el.textContent = `${day} ${month.slice(0, 3)}`);
    const fYear = document.getElementById('fYear');
    if (fYear) fYear.textContent = year;
  }
  tickClock();
  setInterval(tickClock, 1000);

  /* ==========================================================================
     5. HERO DESK CALENDAR SKILL FLIPPER
     ========================================================================== */
  (function initCalFlipper() {
    const calWord = document.getElementById('calWord');
    if (!calWord) return;

    const words = [
      'backend developer',
      'AI systems engineer',
      'REST API architect',
      'database optimizer',
      'microservices builder'
    ];
    let index = 0;

    setInterval(() => {
      index = (index + 1) % words.length;
      calWord.style.opacity = '0';
      calWord.style.transform = 'translateY(8px)';
      setTimeout(() => {
        calWord.textContent = words[index];
        calWord.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
        calWord.style.opacity = '1';
        calWord.style.transform = 'translateY(0)';
      }, 200);
    }, 2800);
  })();

  /* ==========================================================================
     6. THE 3D DOORS INTERACTION & MAGNETIC CURSOR
     ========================================================================== */
  (function initDoors() {
    const doorsSec = document.getElementById('works');
    const badge = document.getElementById('doorCursor');
    if (!doorsSec) return;

    const doorways = doorsSec.querySelectorAll('.doorway');

    // Magnetic cursor badge
    if (canHover && badge) {
      doorsSec.addEventListener('pointermove', e => {
        badge.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;
      }, { passive: true });

      doorways.forEach(w => {
        w.addEventListener('pointerenter', () => badge.classList.add('on'));
        w.addEventListener('pointerleave', () => badge.classList.remove('on'));
      });
    }

    // Door Click Handlers
    doorways.forEach(doorBtn => {
      doorBtn.addEventListener('click', () => {
        const category = doorBtn.dataset.door;
        const unit = doorBtn.closest('.unit');

        // Toggle opened class
        unit.classList.add('opened');
        setTimeout(() => unit.classList.remove('opened'), 1400);

        // Smooth scroll to projects section and trigger category filter
        const targetSection = document.getElementById('projects');
        if (targetSection) {
          targetSection.scrollIntoView({ behavior: 'smooth' });
        }

        // Trigger corresponding filter button in projects deck
        const filterBtn = document.querySelector(`.filter-btn[data-filter="${category}"]`);
        if (filterBtn) {
          filterBtn.click();
        }
      });
    });
  })();

  /* ==========================================================================
     7. PROJECTS STACKING DECK & CATEGORY FILTERING
     ========================================================================== */
  (function initProjectsFilter() {
    const filterBtns = document.querySelectorAll('.filter-btn');
    const cards = document.querySelectorAll('#projectStack .card');

    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');

        const filter = btn.dataset.filter;
        cards.forEach(card => {
          const cats = card.dataset.category || '';
          if (filter === 'all' || cats.includes(filter)) {
            card.style.display = 'block';
            card.style.opacity = '1';
            card.style.transform = 'none';
          } else {
            card.style.display = 'none';
          }
        });
      });
    });
  })();

  /* ==========================================================================
     8. "MY STORY" 3D CANVAS CLOCK TUNNEL & MECHANICAL YEAR TICKER
     ========================================================================== */
  (function initStory() {
    const storySec = document.getElementById('about');
    const cv = document.getElementById('storyCanvas');
    if (!storySec || !cv) return;

    const ctx = cv.getContext('2d');
    const dg0 = document.getElementById('dg0');
    const dg1 = document.getElementById('dg1');
    const dg2 = document.getElementById('dg2');
    const dg3 = document.getElementById('dg3');
    const storyWhen = document.getElementById('storyWhen');
    const storyCount = document.getElementById('storyCount');
    const storyBar = document.getElementById('storyBar');
    const chapters = storySec.querySelectorAll('.ch');

    let W = 0, H = 0, dpr = 1;
    function resizeCanvas() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = cv.clientWidth;
      H = cv.clientHeight;
      cv.width = W * dpr;
      cv.height = H * dpr;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Canvas Clock Tunnel
    const RINGS = 12, GAP = 280, FOCAL = 480, R = 440;
    let tTime = 0;

    function renderTunnel() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const isDark = root.dataset.mode === 'dark';
      const strokeColor = isDark ? 'rgba(237, 232, 227, 0.12)' : 'rgba(26, 24, 24, 0.08)';
      const cx = W * 0.5;
      const cy = H * 0.55;

      tTime += 0.008;
      const scrollFraction = Math.max(0, Math.min(1, (window.scrollY - storySec.offsetTop + 400) / (storySec.offsetHeight || 1)));
      const camZ = scrollFraction * 800 + tTime * 20;

      ctx.lineWidth = 1.2;
      ctx.strokeStyle = strokeColor;

      for (let i = 0; i < RINGS; i++) {
        let z = ((i * GAP - camZ) % (RINGS * GAP) + (RINGS * GAP)) % (RINGS * GAP) + 50;
        const s = FOCAL / z;
        const rr = R * s;
        if (rr > 0 && rr < Math.max(W, H) * 2) {
          ctx.beginPath();
          ctx.arc(cx, cy, rr, 0, Math.PI * 2);
          ctx.stroke();

          // Clock tick marks
          for (let a = 0; a < 12; a++) {
            const angle = (a / 12) * Math.PI * 2 - tTime * 0.2;
            const x1 = cx + Math.cos(angle) * (rr - 4);
            const y1 = cy + Math.sin(angle) * (rr - 4);
            const x2 = cx + Math.cos(angle) * rr;
            const y2 = cy + Math.sin(angle) * rr;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
          }
        }
      }

      requestAnimationFrame(renderTunnel);
    }
    requestAnimationFrame(renderTunnel);
    window.__redrawTunnel = renderTunnel;

    // Rolling Year Ticker Scroll Observer
    function setYearDigits(yearStr) {
      const digits = String(yearStr).split('');
      if (digits[0] && dg0) dg0.style.setProperty('--d', digits[0]);
      if (digits[1] && dg1) dg1.style.setProperty('--d', digits[1]);
      if (digits[2] && dg2) dg2.style.setProperty('--d', digits[2]);
      if (digits[3] && dg3) dg3.style.setProperty('--d', digits[3]);
    }

    function checkActiveChapter() {
      const mid = window.innerHeight * 0.5;
      chapters.forEach((ch, idx) => {
        const rect = ch.getBoundingClientRect();
        if (rect.top <= mid && rect.bottom >= mid) {
          chapters.forEach(c => c.classList.remove('on'));
          ch.classList.add('on');

          const y = ch.dataset.y;
          const when = ch.dataset.when;
          setYearDigits(y);
          if (storyWhen) storyWhen.textContent = when;
          if (storyCount) storyCount.textContent = String(idx + 1).padStart(2, '0');
          if (storyBar) storyBar.style.width = ((idx + 1) / chapters.length * 100) + '%';
        }
      });
    }

    window.addEventListener('scroll', checkActiveChapter, { passive: true });
    checkActiveChapter();
  })();

  /* ==========================================================================
     9. 3D HOLOGRAPHIC ABILITY CARD MODAL (#holo)
     ========================================================================== */
  (function initAbilityCard() {
    const holo = document.getElementById('holo');
    const holoOpen = document.getElementById('holoOpen');
    const holoClose = document.getElementById('holoClose');
    const hc = document.getElementById('hc');
    const fig = document.getElementById('fig');

    if (!holo || !hc) return;

    function openCard() {
      holo.hidden = false;
      requestAnimationFrame(() => holo.classList.add('active'));
      document.body.style.overflow = 'hidden';
    }

    function closeCard() {
      holo.classList.remove('active');
      setTimeout(() => {
        holo.hidden = true;
        document.body.style.overflow = '';
      }, 350);
    }

    if (holoOpen) holoOpen.addEventListener('click', e => { e.stopPropagation(); openCard(); });
    if (fig) fig.addEventListener('click', e => { if (!e.target.closest('#holoOpen')) openCard(); });
    if (holoClose) holoClose.addEventListener('click', closeCard);

    holo.addEventListener('click', e => {
      if (e.target === holo) closeCard();
    });

    // Tap or space to flip
    hc.addEventListener('click', () => hc.classList.toggle('flipped'));
    hc.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        hc.classList.toggle('flipped');
      }
    });

    // 3D perspective mouse tilt
    let cx = 0, cy = 0;
    const cardWrap = holo.querySelector('.holo__card-wrap');
    if (cardWrap) {
      cardWrap.addEventListener('pointermove', e => {
        const r = cardWrap.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        cx = x * 22;
        cy = -y * 22;
        if (!hc.classList.contains('flipped')) {
          hc.style.transform = `rotateX(${cy}deg) rotateY(${cx}deg)`;
        }
      });

      cardWrap.addEventListener('pointerleave', () => {
        if (!hc.classList.contains('flipped')) {
          hc.style.transform = 'rotateX(0deg) rotateY(0deg)';
        }
      });
    }

    // Gyroscope tilt on mobile
    window.addEventListener('deviceorientation', e => {
      if (holo.hidden || hc.classList.contains('flipped')) return;
      if (e.gamma != null && e.beta != null) {
        const rotY = Math.max(-20, Math.min(20, e.gamma / 1.5));
        const rotX = Math.max(-20, Math.min(20, (e.beta - 45) / 1.5));
        hc.style.transform = `rotateX(${-rotX}deg) rotateY(${rotY}deg)`;
      }
    });
  })();

  /* ==========================================================================
     10. COPY EMAIL PILL WITH INSTANT TOAST
     ========================================================================== */
  (function initCopyEmail() {
    const btn = document.getElementById('copyEmailBtn');
    const tip = document.getElementById('copyTip');
    if (!btn || !tip) return;

    btn.addEventListener('click', () => {
      const email = 'yuvanharshaj@gmail.com';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(showToast).catch(fallback);
      } else {
        fallback();
      }

      function showToast() {
        tip.classList.add('active');
        setTimeout(() => tip.classList.remove('active'), 2200);
      }

      function fallback() {
        window.location.href = `mailto:${email}`;
      }
    });
  })();

  /* ==========================================================================
     11. CONTACT INQUIRY MODAL & MOBILE DRAWER
     ========================================================================== */
  (function initModals() {
    // Contact Modal
    const modal = document.getElementById('modal');
    const modalClose = document.getElementById('modalClose');
    const contactBtns = document.querySelectorAll('[data-contact]');
    const contactForm = document.getElementById('contactForm');
    const formStatus = document.getElementById('formStatus');

    function openModal() {
      if (!modal) return;
      modal.hidden = false;
      requestAnimationFrame(() => modal.classList.add('active'));
      document.body.style.overflow = 'hidden';
    }

    function closeModal() {
      if (!modal) return;
      modal.classList.remove('active');
      setTimeout(() => {
        modal.hidden = true;
        document.body.style.overflow = '';
      }, 300);
    }

    contactBtns.forEach(btn => btn.addEventListener('click', openModal));
    if (modalClose) modalClose.addEventListener('click', closeModal);
    if (modal) {
      modal.addEventListener('click', e => {
        if (e.target === modal) closeModal();
      });
    }

    if (contactForm) {
      contactForm.addEventListener('submit', e => {
        e.preventDefault();
        const name = document.getElementById('contactName')?.value.trim();
        const email = document.getElementById('contactEmail')?.value.trim();
        const message = document.getElementById('contactMessage')?.value.trim();

        if (!name || !email || !message) {
          if (formStatus) {
            formStatus.textContent = 'Please fill out all required fields.';
            formStatus.className = 'form-status error';
          }
          return;
        }

        if (formStatus) {
          formStatus.textContent = 'Opening your email client...';
          formStatus.className = 'form-status success';
        }

        // Direct mailto link compose
        const subject = encodeURIComponent(`Project Inquiry from ${name}`);
        const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`);
        setTimeout(() => {
          window.location.href = `mailto:yuvanharshaj@gmail.com?subject=${subject}&body=${body}`;
          setTimeout(closeModal, 1200);
        }, 500);
      });
    }

    // Mobile Drawer
    const navm = document.getElementById('navm');
    const menuBtn = document.getElementById('menuBtn');
    const navmClose = document.getElementById('navmClose');

    function openNavm() {
      if (!navm) return;
      navm.hidden = false;
      requestAnimationFrame(() => navm.classList.add('active'));
      document.body.style.overflow = 'hidden';
    }

    function closeNavm() {
      if (!navm) return;
      navm.classList.remove('active');
      setTimeout(() => {
        navm.hidden = true;
        document.body.style.overflow = '';
      }, 300);
    }

    if (menuBtn) menuBtn.addEventListener('click', openNavm);
    if (navmClose) navmClose.addEventListener('click', closeNavm);

    // Close drawers on any anchor click inside
    if (navm) {
      navm.querySelectorAll('button, a').forEach(el => {
        el.addEventListener('click', () => {
          if (el !== navmClose) closeNavm();
        });
      });
    }

    // Global ESC key listener to close modals
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        closeModal();
        closeNavm();
        const holo = document.getElementById('holo');
        if (holo && !holo.hidden) {
          holo.classList.remove('active');
          setTimeout(() => { holo.hidden = true; document.body.style.overflow = ''; }, 300);
        }
      }
    });
  })();

  /* ==========================================================================
     12. FULLSCREEN SHORTCUT [F]
     ========================================================================== */
  (function initFullscreen() {
    const fsToggle = document.getElementById('fsToggle');

    function toggleFS() {
      const doc = document;
      if (!doc.fullscreenElement && !doc.webkitFullscreenElement) {
        const el = doc.documentElement;
        if (el.requestFullscreen) el.requestFullscreen();
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      } else {
        if (doc.exitFullscreen) doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen();
      }
    }

    if (fsToggle) fsToggle.addEventListener('click', toggleFS);

    window.addEventListener('keydown', e => {
      const isInput = e.target && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
      if (isInput) return;
      if (e.key === 'f' || e.key === 'F') {
        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          toggleFS();
        }
      }
    });
  })();

  /* ==========================================================================
     13. SMOOTH NAVIGATION SCROLL JUMP (data-go)
     ========================================================================== */
  document.querySelectorAll('[data-go]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault();
      const targetId = btn.dataset.go;
      const target = document.getElementById(targetId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  // Sticky header active state on scroll
  const header = document.getElementById('header');
  window.addEventListener('scroll', () => {
    if (!header) return;
    if (window.scrollY > 40) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  }, { passive: true });

})();
