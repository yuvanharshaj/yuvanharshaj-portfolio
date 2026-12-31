<!-- refreshed: 2026-12-30 -->
# Architecture

**Analysis Date:** 2026-12-30

## System Overview

Static, zero-build single-page portfolio site served directly from `index.html`, `style.css`, and `script.js` (configured for VS Code Live Server on port `5501` via `.vscode/settings.json`). No framework, bundler, backend server, or external JS runtime is used.

```text
┌──────────────────────────────────────────────────────────────────┐
│                     Presentation / DOM Layer                     │
│                          `index.html`                            │
├────────────────┬───────────────────┬─────────────────────────────┤
│ Inline Theme   │ Page Sections     │ Overlays & Fixed Chrome     │
│ Bootstrap      │ `#home` `#works`  │ `#loader` `#cord` `#header` │
│ `<head>` L19-27│ `#projects`       │ `#doorCursor` `#holo`       │
│                │ `#about` `#skills`│ `#modal` `#navm`            │
│                │ `#contact`        │                             │
└────────┬───────┴─────────┬─────────┴──────────────┬──────────────┘
         │                 │                        │
         ▼                 ▼                        ▼
┌──────────────────────────────────────────────────────────────────┐
│                      Styling & Token Layer                       │
│                           `style.css`                            │
│  `:root` / `html[data-mode="dark"]` tokens, layout, 3D CSS,      │
│  sticky stacking deck, glassmorphism, keyframe animations        │
└──────────────────────────┬───────────────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────────────┐
│                 Interaction & Physics Layer                      │
│                           `script.js`                            │
│  Single root IIFE containing 13 numbered sections / sub-IIFEs    │
│  DOM queries · Event delegation · Canvas 2D · `requestAnimation` │
└──────────────────────────┬───────────────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────────────┐
│                     Static Assets & Browser APIs                 │
│  `assets/profile.jpg`, `assets/resume.pdf`, Google Fonts (`Onest`│
│  ), `localStorage`, `Intl.DateTimeFormat`, Clipboard, Fullscreen │
│  `mailto:` protocol, `navigator.vibrate`, `deviceorientation`    │
└──────────────────────────────────────────────────────────────────┘
```

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| Inline theme bootstrap | Restores `data-mode="dark"` and `<meta name="theme-color">` before first paint to prevent light/dark flash | `index.html:19-27` |
| Design token & theme engine | Defines light/dark custom properties, glass surfaces, shadows, radii, easings, and responsive breakpoints | `style.css:8-88` |
| Preloader HUD | Displays animated pill stack and `000`–`100` ease-out cubic counter for `1400ms`, then fades and hides | `index.html:32-56`, `script.js:62-94` |
| Verlet physics pull cord | Simulates 26-segment hanging rope on `<canvas id="cordCanvas">`; toggles theme when pulled past `EXT_MAX * 0.78` | `index.html:58-62`, `script.js:96-491` |
| Floating pill header | Fixed top navigation (`data-go`, `data-contact`), live IST clock chip, fullscreen toggle `[F]`, mobile menu trigger | `index.html:64-102`, `script.js:493-520`, `script.js:953-1007` |
| Hero & portrait trigger | Editorial headline, desk-calendar role flipper (`2800ms` interval), CTAs, and 3D portrait frame opening `#holo` | `index.html:106-180`, `script.js:522-549`, `script.js:738-812` |
| 3D doors wall | Four CSS 3D fluted-glass doors (`data-door`) with pointer-tracked `#doorCursor` badge; click opens door, scrolls to `#projects`, and clicks matching filter tab | `index.html:182-288`, `script.js:551-596` |
| Projects stacking deck | Sticky-positioned `.card` stack (`top: calc(var(--nav-h) + 1rem + var(--i) * 14px)`) with category filtering across `data-category` | `index.html:290-568`, `script.js:598-627` |
| "My Story" timeline | Sticky clock panel with 2D `<canvas id="storyCanvas">` perspective ring tunnel, 4-digit CSS rolling year counter (`--d`), and scroll-activated `.ch` chapters | `index.html:570-672`, `script.js:629-736` |
| Skills & certifications | Static two-column responsive grid displaying skill pill groups and verified certification cards | `index.html:674-777`, `style.css:1629-1747` |
| Signature footer | Dark full-bleed contact footer with clipboard copy email pill (`#copyTip` toast), link columns, giant display wordmark, and dynamic `#fYear` | `index.html:779-873`, `script.js:814-839` |
| 3D holographic ability card | Modal dialog (`#holo`) with pointer/gyroscope-tilted `.hc` card, iridescent `.hc__foil` overlay, click/keyboard flip | `index.html:875-935`, `script.js:738-812` |
| Contact inquiry modal | Modal dialog (`#modal`) with client-side non-empty check that composes and navigates to a `mailto:` URI | `index.html:937-982`, `script.js:841-910` |
| Mobile navigation drawer | Fullscreen dialog (`#navm`) duplicating primary nav links and closing on selection or `Escape` | `index.html:984-1005`, `script.js:912-950` |

## Pattern Overview

**Overall:** Vanilla DOM-driven single-page architecture with CSS-variable theming, isolated IIFE feature modules, and declarative `data-*` action bindings.

**Key Characteristics:**
- Zero build step, zero third-party JS dependencies; external dependency is Google Fonts (`Onest`) in `index.html:13-15`.
- All JS runs inside one `'use strict'` top-level IIFE (`script.js:16-1009`), with most interactive features further encapsulated in named sub-IIFEs (`initPullCord`, `initCalFlipper`, `initDoors`, `initProjectsFilter`, `initStory`, `initAbilityCard`, `initCopyEmail`, `initModals`, `initFullscreen`).
- Styling pairs semantic BEM-like class names (`.block__elem`, `.block--mod`) with inline CSS custom properties for per-item parameters (`--k`, `--c`, `--t`, `--dir` on loader pills; `--door`, `--door-dk` on doors; `--i` on project cards; `--d` on rolling year digits).
- Visual state transitions rely on toggling CSS classes (`.loaded`, `.dragging`, `.on`, `.opened`, `.active`, `.flipped`, `.scrolled`) and `hidden` attributes.

## Layers

**Markup / DOM Layer (`index.html`):**
- Purpose: Semantic document skeleton, inline pre-paint theme guard, SVG icons, code/metric mockup HTML, and dialog markup.
- Location: `index.html`
- Depends on: `style.css`, `script.js`, `assets/profile.jpg`, `assets/resume.pdf`.

**Design System & Visual Layer (`style.css`):**
- Purpose: Light/dark token definitions, responsive grid/flex layouts, glassmorphism chrome, 3D transforms (`perspective`, `transform-style: preserve-3d`, `backface-visibility: hidden`), sticky stacking deck, and keyframe animations (`ldPillDrift`, `pulseGreen`, `bounceDown`).
- Location: `style.css`
- Depends on: `html[data-mode="dark"]` attribute and state classes toggled by `script.js`.

**Behavioral & Animation Layer (`script.js`):**
- Purpose: Theme persistence, canvas physics/rendering, scroll tracking, clipboard/fullscreen/mailto integration, and modal/drawer lifecycle.
- Location: `script.js`
- Depends on: Fixed DOM element IDs and `data-*` hooks in `index.html`.

## Data Flow

### Theme Toggle Flow

1. On initial `<head>` parse, inline script checks `localStorage.getItem('yuvan-mode')` or `prefers-color-scheme: dark` and sets `document.documentElement.dataset.mode` (`index.html:19-27`).
2. `script.js` re-applies `setMode(getMode(), false)` to synchronize `<meta name="theme-color">` and `#cordHit[aria-checked]` (`script.js:25-60`).
3. User drags `#cordHit` past `ext > EXT_MAX * 0.78` (or presses `Enter`/`Space` to call `tug()`) (`script.js:179-184`, `script.js:315-326`).
4. `toggleMode()` flips `root.dataset.mode` between `'light'` and `'dark'`, persists to `localStorage` under `'yuvan-mode'`, updates `theme-color` (`#0E0D0D` / `#E8E4E0`), triggers `navigator.vibrate?.(15)`, and calls `window.__redrawTunnel()` and `window.__cordWake()` (`script.js:35-56`).
5. CSS rules scoped to `html[data-mode="dark"]` switch all surface, ink, card, glass, and shadow tokens with a `0.4s ease` root transition (`style.css:57-88`, `style.css:104`).

### Door-to-Project Navigation Flow

1. Hovering a `.doorway` triggers `pointerenter`/`pointerleave` to toggle `.on` on `#doorCursor`; `pointermove` on `#works` positions the badge using `translate3d` (`script.js:560-571`).
2. Clicking a `.doorway` reads `doorBtn.dataset.door` (`backend`, `ai`, `cloud`, `tools`), adds `.opened` to `.unit` for `1400ms` (rotating `.door` to `70deg`), smooth-scrolls to `#projects`, and programmatically invokes `.click()` on `.filter-btn[data-filter="${category}"]` (`script.js:574-594`).
3. `initProjectsFilter()` marks the clicked tab `.active` / `aria-selected="true"` and toggles `card.style.display` between `'block'` and `'none'` by substring-matching `card.dataset.category` (`script.js:600-626`).

### Modals & Drawers Lifecycle (`#holo`, `#modal`, `#navm`)

All three dialogs share the same two-step visibility pattern to allow CSS opacity transitions alongside `hidden`:
- **Open:** Set `el.hidden = false`, then on next `requestAnimationFrame` add `.active`; lock scroll via `document.body.style.overflow = 'hidden'`.
- **Close:** Remove `.active`, wait `300ms` (`modal`, `navm`) or `350ms` (`holo`), set `el.hidden = true`, and restore `document.body.style.overflow = ''`.
- **Dismiss triggers:** Close button, backdrop click (`e.target === el` for `#holo` and `#modal`), any child nav button/link inside `#navm`, and global `keydown` for `Escape` (`script.js:933-949`).

### State Management

No centralized store exists. State lives in:
- `document.documentElement.dataset.mode` + `localStorage['yuvan-mode']` (theme).
- DOM classes/attributes (`.active`, `.on`, `.opened`, `.flipped`, `.loaded`, `.dragging`, `.scrolled`, `hidden`, `aria-selected`, `aria-checked`).
- Module-scoped closure variables inside each IIFE (`pts`, `ext`, `grab`, `sleeping` in `initPullCord`; `index` in `initCalFlipper`; `tTime` in `initStory`; `cx`, `cy` in `initAbilityCard`).

## Animation Loops & Timers

| Mechanism | Type | Cadence / Stop Condition | Respects `prefers-reduced-motion` | Location |
|-----------|------|--------------------------|-----------------------------------|----------|
| Preloader counter | `requestAnimationFrame` | `1400ms` ease-out cubic, stops at `t >= 1` | No | `script.js:72-91` |
| Verlet pull cord | `requestAnimationFrame` | Fixed-step `1/120s` physics accumulator (`dt <= 0.04s`, `ITER = 16`); sleeps after `60` calm frames | Partial (`wind = 0`) | `script.js:170-237`, `script.js:447-481` |
| Story clock tunnel | `requestAnimationFrame` | Continuous infinite loop, never pauses off-screen | No | `script.js:658-703` |
| Bangalore IST clock | `setInterval` | Every `1000ms` via `toLocaleTimeString` (`Asia/Kolkata`) | N/A | `script.js:495-520` |
| Hero role flipper | `setInterval` + `setTimeout` | Cycles 5 strings every `2800ms` with `200ms` fade swap | No | `script.js:524-549` |
| CSS keyframes | CSS animation | `ldPillDrift` (`3.5s`), `pulseGreen` (`2.2s`), `bounceDown` (`1.8s`) | No | `style.css:213`, `style.css:674`, `style.css:821` |

## Z-Index Layering Stack

| Layer | Selector | `z-index` |
|-------|----------|-----------|
| Content / hero overlays | `.hero__content`, `.hero__bar`, `.story__h`, `.sf__in` | `2` |
| Door leaf / casing | `.door` (`3`), `.casing` (`4`), `.doors` (`5`) | `3–5` |
| Hero portrait stage | `.hero__stage` | `10` |
| Floating header | `.hdr` | `800` |
| Pull cord canvas & hit target | `.cord` | `1000` |
| Magnetic door cursor badge | `.door-cursor` | `9999` |
| Ability card modal / mobile drawer | `.holo`, `.navm` | `99990` |
| Contact inquiry modal | `.modal` | `99995` |
| Preloader curtain | `.loader` | `99999` |

## Entry Points

**Document Entry:**
- Location: `index.html`
- Triggers: Direct HTTP serve (e.g., Live Server port `5501`) or browser file open.
- Responsibilities: Runs inline theme script, loads Google Fonts and `style.css`, renders all sections and dialogs, executes `script.js` at end of `<body>`.

**Script Entry:**
- Location: `script.js:16`
- Triggers: Synchronous execution after DOM parsing (script tag placed at `index.html:1007`).
- Responsibilities: Syncs initial theme, starts preloader, initializes all 13 interactive modules, registers global `scroll`/`keydown`/`resize`/`pointermove` listeners.

## Architectural Constraints

- **Single-threaded main thread:** Canvas physics (`initPullCord`), tunnel rendering (`initStory`), and DOM scroll/pointer listeners all share the browser main thread.
- **Global bridge hooks:** Two functions are attached to `window` for cross-IIFE signaling: `window.__cordWake` (`script.js:445`) and `window.__redrawTunnel` (`script.js:704`).
- **Scroll listener coupling:** `checkActiveChapter` (`script.js:715-734`) and header `.scrolled` toggle (`script.js:999-1007`) run on unthrottled `scroll` events (both marked `{ passive: true }`).
- **Static client-only contact:** No backend API exists; `#contactForm` submits via `window.location.href = mailto:...` (`script.js:896-899`).
- **External font dependency:** Typography relies on `https://fonts.googleapis.com` for `Onest`; falls back to `ui-sans-serif, system-ui` offline (`style.css:42`).

## Anti-Patterns / Notable Implementation Quirks

### Duplicate `requestAnimationFrame` Loop on Theme Toggle

**What happens:** `window.__redrawTunnel = renderTunnel` (`script.js:704`), and `setMode()` calls `window.__redrawTunnel()` on every theme switch (`script.js:47`). Because `renderTunnel()` unconditionally ends with `requestAnimationFrame(renderTunnel)` (`script.js:701`), each cord pull spawns an additional concurrent animation loop and accelerates `tTime`.
**Why it's wrong:** Repeated theme toggles multiply CPU/GPU canvas redraws indefinitely and speed up tunnel rotation.
**Do this instead:** Separate `drawTunnelFrame()` from the `loop()` wrapper, or expose a flag/ref instead of re-entering the rAF-scheduling function.

### Unwired Footer `data-door` Links & Unused `.scrolled` Class

**What happens:**
- Footer Expertise buttons carry `data-door="backend|ai|cloud|tools"` (`index.html:823-826`), but `initDoors()` binds only `doorsSec.querySelectorAll('.doorway')` (`script.js:558`).
- Scroll handler toggles `.scrolled` on `#header` (`script.js:1001-1006`), whereas `style.css` only defines `.hdr.away` (`style.css:359`) and has no `.hdr.scrolled` rule.
- `#contactService` `<select>` (`index.html:960`) is ignored when building the `mailto:` body (`script.js:876-899`).
**Do this instead:** Delegate `[data-door]` clicks globally, add matching `.hdr.scrolled` styles (or remove dead class toggle), and include `contactService.value` in the `mailto:` body.

### Global `overflow-x: hidden` vs `position: sticky`

**What happens:** Both `html` (`style.css:105`) and `body` (`style.css:112`) declare `overflow-x: hidden`, and `.story` declares `overflow: hidden` (`style.css:1404`).
**Why it's wrong:** `overflow: hidden` on an ancestor container breaks `position: sticky` on `.story__clock` (`style.css:1422`) and can interfere with sticky behavior across browsers.
**Do this instead:** Use `overflow-x: clip` where sticky descendants are required.

### `Escape` Handler Diverges from `closeCard()`

**What happens:** Global `Escape` handler in `initModals()` duplicates `#holo` close logic with a `300ms` timeout (`script.js:943-947`) instead of reusing `closeCard()` (`350ms`) from `initAbilityCard()`.
**Do this instead:** Share a single modal close helper or dispatch a click on `#holoClose`.

## Error Handling & Cross-Cutting Concerns

- **Storage/API guards:** `localStorage` reads/writes are wrapped in `try/catch` (`index.html:20-26`, `script.js:29-33`, `script.js:44-46`). `navigator.vibrate`, `hit.setPointerCapture`, and `navigator.clipboard.writeText` use optional chaining, `try/catch`, or `mailto:` fallback.
- **Accessibility:** Includes `sr-only` heading (`#doorsTitle`), `role="switch"` with `aria-checked` on `#cordHit`, `role="tablist"`/`aria-selected` on filter buttons, `role="dialog"` + `aria-modal="true"` on `#holo`/`#modal`/`#navm`, keyboard activation (`Enter`/`Space`) on `#cordHit` and `#hc`, and `Escape` dismissal.
- **Validation:** `#contactForm` uses `novalidate` (`index.html:947`) with manual truthy checks on name, email, and message only (`script.js:880-886`); no email format validation or focus trap inside modals.
- **Security:** Static client-side markup only; external links include `target="_blank" rel="noopener noreferrer"`; no HTML injection (`textContent` used for dynamic clock, counter, email status, and calendar words).

---

*Architecture analysis: 2026-12-30*
