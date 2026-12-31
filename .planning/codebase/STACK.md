# Technology Stack

**Analysis Date:** 2026-12-30

## Languages

**Primary:**
- HTML5 (`<!DOCTYPE html>`) — Single-page static markup in `index.html` (1,008 lines)
- CSS3 — Design tokens, layout, theming, 3D transforms, and responsive styles in `style.css` (2,347 lines)
- Vanilla JavaScript (ES6+) — Strict-mode browser IIFE in `script.js` (1,009 lines) with no transpiler or TypeScript

**Secondary:**
- Inline SVG — UI icons (menu toggle, arrows, email icon) embedded directly in `index.html`
- JSON — Editor config in `.vscode/settings.json` (3 lines)

## Runtime

**Environment:**
- Browser-only static site (client-side execution; no Node.js or server runtime)

**Package Manager:**
- Not used (no `package.json`, `requirements.txt`, or other dependency manifest)
- Lockfile: Not applicable

## Frameworks

**Core:**
- None (zero-framework vanilla HTML/CSS/JS; no React, Vue, Tailwind, GSAP, or Three.js)

**Testing:**
- Not detected (no test runner or spec files)

**Build/Dev:**
- No build pipeline, bundler, minifier, or linter configured
- VS Code Live Server — Local static preview server configured via `.vscode/settings.json` (`"liveServer.settings.port": 5501`)
- Git — Version control (`.git/` present with `main` and `redesign` branches)

## HTML / CSS / JS Feature Usage

**HTML5 (`index.html`):**
- Semantic landmarks: `<header>`, `<main>`, `<section>`, `<article>`, `<footer>`, `<nav>`
- Accessibility & ARIA: `role="switch"`, `role="dialog"`, `role="tablist"`, `role="tab"`, `aria-modal`, `aria-controls`, `aria-haspopup`, `aria-checked`, `aria-labelledby`, `aria-label`, `aria-hidden`, `.sr-only`
- Attributes: `data-*` state/hooks (`data-mode`, `data-go`, `data-door`, `data-filter`, `data-category`, `data-y`, `data-when`, `data-ch`, `data-contact`, `data-time`, `data-date`, `data-dshort`), `hidden`, `fetchpriority="high"`, `download="Yuvan_Harshaj_Resume.pdf"`, `novalidate`
- Inline `<script>` in `<head>` (lines 19-27) restores dark mode before first paint to avoid FOUC

**CSS3 (`style.css`):**
- Design tokens via custom properties on `:root` (light theme) and `html[data-mode="dark"]` (dark theme)
- Fluid sizing & math: `clamp()`, `min()`, `calc()`, `margin-inline`, `aspect-ratio`
- Layout: CSS Grid (`repeat(auto-fit, minmax(...))`), Flexbox, `position: sticky` (project stacking deck & story clock column)
- Visual & 3D effects: `perspective`, `transform-style: preserve-3d`, `backface-visibility: hidden`, `rotateX`/`rotateY`/`translate3d`, `backdrop-filter: blur(...)` (with `-webkit-backdrop-filter`), `mix-blend-mode: color-dodge`, `repeating-linear-gradient`, `radial-gradient`, `font-feature-settings: "tnum"`
- Keyframe animations: `ldPillDrift`, `pulseGreen`, `bounceDown`
- Responsive breakpoints: `520px`, `640px`, `768px`, `900px`, `960px`, `1024px`

**JavaScript ES6+ (`script.js`):**
- Single `'use strict'` outer IIFE with feature-scoped sub-IIFEs; exposes `window.__redrawTunnel` and `window.__cordWake` globals
- Syntax features: `const`/`let`, arrow functions, template literals, optional chaining (`?.`), default parameters, `Math.hypot`, `dataset`, `classList`
- Interactive modules: theme switcher, 000–100 preloader, 26-node Verlet physics pull-cord, live IST clock, hero skill flipper, 3D door interactions & magnetic cursor, project category filtering, canvas clock tunnel & mechanical year ticker, 3D holographic card modal, clipboard copy toast, contact inquiry modal, mobile drawer, fullscreen shortcut (`F`)

## Typography & Fonts

**Webfont:**
- `Onest` (weights `300;400;500;600;700;800;900`) — Loaded from Google Fonts in `index.html` (lines 13-15)

**Fallback Font Stacks (`style.css`):**
- `--font`: `'Onest', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`
- `--font-mono`: `ui-monospace, 'SF Mono', Menlo, Monaco, Consolas, monospace`

## Browser Web APIs

- `localStorage` — Theme persistence under key `'yuvan-mode'` (`index.html:22`, `script.js:27-50`), wrapped in `try/catch`
- `window.matchMedia` — `(prefers-color-scheme: dark)`, `(prefers-reduced-motion: reduce)`, `(hover: hover) and (pointer: fine)`
- HTML5 Canvas 2D (`getContext('2d')`, DPR scaling via `devicePixelRatio`) — Pull cord (`#cordCanvas`) and clock tunnel (`#storyCanvas`)
- `requestAnimationFrame` & `performance.now()` — Preloader, Verlet physics loop, and tunnel rendering
- Pointer Events API (`pointerdown`/`pointermove`/`pointerup`/`pointercancel`, `setPointerCapture`) — Cord dragging (`touch-action: none`) and 3D card tilt
- `Date.prototype.toLocaleTimeString` (`Intl` timezone `'Asia/Kolkata'`) — Live Bangalore IST clock
- Clipboard API (`navigator.clipboard.writeText`) — One-click email copy with `mailto:` fallback (`script.js:823-836`)
- Fullscreen API (`requestFullscreen`/`exitFullscreen` + `webkit` fallbacks) — Toggle via `#fsToggle` or `F` key (`script.js:952-975`)
- DeviceOrientation API (`deviceorientation`) — Mobile tilt on `#holo` ability card (`script.js:803-810`)
- Vibration API (`navigator.vibrate?.(15)`) — Haptic feedback when pull cord triggers theme toggle (`script.js:179`)
- `Element.prototype.scrollIntoView({ behavior: 'smooth' })` — Navigation and door-to-project scrolling

## Local Assets

- `assets/profile.jpg` (8,592 bytes) — Hero portrait (`index.html:114`, `fetchpriority="high"`) and holographic card front image (`index.html:883`)
- `assets/resume.pdf` (313,091 bytes) — Downloadable CV linked from hero (`index.html:164`) and footer (`index.html:813`) as `Yuvan_Harshaj_Resume.pdf`

## Key Dependencies

**Critical:**
- Google Fonts CDN (`Onest`) — Only external runtime dependency; falls back to system sans fonts if offline

**Infrastructure:**
- None (no third-party JS/CSS packages or CDNs)

## Configuration

**Environment:**
- No `.env` files, API keys, or runtime environment variables

**Build:**
- `.vscode/settings.json` — Live Server port (`5501`) only; no compiler/bundler/linter config files

## Platform Requirements

**Development:**
- Any browser + static HTTP server (e.g., VS Code Live Server on port `5501`); no build step required

**Production:**
- Any static file host (GitHub Pages, Netlify, Vercel, S3, etc.) serving `index.html`, `style.css`, `script.js`, and `assets/`
- Target browsers: Modern evergreen browsers supporting ES6+ optional chaining (`?.`), CSS custom properties, Grid, `aspect-ratio`, `backdrop-filter`, Canvas 2D, Pointer Events, and `Intl` timeZone (Chrome 88+, Edge 88+, Firefox 89+, Safari 15+)
- Note: Fullscreen and `backdrop-filter` include `webkit` prefixes; iOS 13+ requires explicit permission for `deviceorientation` (not requested in `script.js`), and `navigator.vibrate` is unsupported on Safari/iOS

---

*Stack analysis: 2026-12-30*
