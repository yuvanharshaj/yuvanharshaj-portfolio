# Coding Conventions

**Analysis Date:** 2026-12-30

## Tech Context & Formatting

**Stack:** Zero-build static site (`index.html`, `style.css`, `script.js`) — no bundler, transpiler, linter, or formatter config exists in the repository. Only `.vscode/settings.json` is present (`"liveServer.settings.port": 5501`).

**Code Style:**
- Indentation: 2 spaces across `index.html`, `style.css`, and `script.js`.
- Quotes: double quotes in HTML attributes and CSS attribute selectors (`html[data-mode="dark"]`); single quotes in JS strings (template literals for interpolation).
- Semicolons: always used in JS and CSS declarations.
- File sections: major regions delimited by banner comments (`<!-- ===...=== -->` in `index.html`, `/* ===...=== */` in `style.css` and `script.js`).

## CSS Custom Properties (`style.css`)

**Global Design Tokens (`:root`, lines 9-55):**
- **Palette & surfaces:** `--background`, `--foreground`, `--fg-rgb` (RGB triplet for `rgba(var(--fg-rgb), ...)`), `--ink`, `--muted`, `--subtle`, `--line`, `--surface`, `--surface-2`, `--accent`, `--accent-from`, `--accent-to`, `--hero-from`, `--hero-mid`, `--hero-to`, `--wall`, `--wall-hi`, `--card`, `--card-line`, `--card-shadow`, `--shadow`, `--cord-shadow`, `--glass`, `--glass-border`, `--pill-bg`, `--pill-hover`, `--pill-dark-bg`, `--pill-dark-fg`.
- **Typography & metrics:** `--font` (`'Onest'` with system sans fallbacks), `--font-mono`, `--nav-h` (`72px`), `--container-shell` (`88rem`), `--radius-pill` (`9999px`), `--radius-card` (`28px`), `--radius-card-sm` (`16px`), `--radius-control` (`12px`).
- **Easings:** `--e-line`, `--e-spring`, `--e-soft`, `--e-snap`.

**Dark Mode Override (`html[data-mode="dark"]`, lines 58-87):**
- Override only color, surface, shadow, glass, and pill tokens under `html[data-mode="dark"]`. Do not duplicate typography, radius, or layout tokens.
- Keep `meta[name="theme-color"]` synced (`#E8E4E0` light / `#0E0D0D` dark) in both the inline head script (`index.html`) and `setMode()` (`script.js`).

**Component-Scoped Variables (inline or JS-driven):**
- Preloader pills (`index.html`): `--k` (delay index), `--c` (bg), `--t` (text), `--dir` (drift direction `1`/`-1`).
- 3D doors (`index.html`, `style.css`): `--door`, `--door-dk`, `--gap`, `--o` (room/spill light opacity).
- Project deck (`index.html`, `style.css`): `--i` (sticky stacking offset index).
- Year ticker (`style.css`, `script.js`): `--d` (digit `0`-`9` multiplied by `-10%`).

## Naming Patterns

**CSS Classes (BEM-ish + Kebab-Case):**
- Use double underscores (`__`) for child elements and double hyphens (`--`) for modifiers inside core interactive blocks:
  - `.ld__hud`, `.ld__top`, `.ld__bot`, `.ld__num`, `.ld__bar`, `.ld__stack`, `.ld__pill`
  - `.cord__cv`, `.cord__hit`, `.hdr__in`, `.hdr__right`, `.clock__lbl`, `.clock__time`, `.clock__sep`, `.clock__date`, `.clock__ds`
  - `.hero__vig`, `.hero__stage`, `.hero__content`, `.hero__left`, `.hero__bar`, `.fig__frame`, `.fig__img`, `.fig__overlay`, `.fig__badge`, `.fig__badge-arrow`, `.cal__body`, `.cal__word`
  - `.pill`, `.pill--dark`, `.pill--outline`, `.pill--ghost`, `.pill__badge`
  - `.doors__tex`, `.doors__wall`, `.doors__header`, `.doors__hint`, `.doors__row`, `.door__flute`, `.handle__lever`, `.handle__lock`, `.unit__caption`, `.unit__title`, `.unit__desc`
  - `.card__in`, `.card__info`, `.card__meta`, `.card__actions`, `.card__visual`, `.frame__bar`, `.frame__dots`, `.frame__title`, `.frame__body`
  - `.story__track`, `.story__pin`, `.story__clock`, `.story__bg`, `.story__h`, `.story__yr`, `.story__when`, `.story__meter`, `.story__bar`, `.story__list`, `.dg__c`, `.ch__date`, `.ch__tags`
  - `.sf__in`, `.sf__eye`, `.sf__h`, `.sf__p`, `.sf__cta`, `.sf__email-pill`, `.sf__copy-tip`, `.sf__ghost`, `.sf__cols`, `.sf__word`, `.sf__bot`
  - `.holo__card-wrap`, `.holo__close`, `.hc__face`, `.hc__front`, `.hc__front-photo`, `.hc__foil`, `.hc__stats`, `.hc__stat-row`, `.hc__stat-bar`, `.hc__back`, `.hc__hint`
  - `.modal__panel`, `.modal__close`, `.navm__top`, `.navm__brand`, `.navm__close`, `.navm__nav`, `.navm__bot`
- Use flat kebab-case for layout wrappers, sections, utilities, and syntax/form helpers: `.sr-only`, `.shell`, `.menu-btn`, `.hero-bio`, `.cal-line`, `.door-cursor`, `.projects-section`, `.section-head`, `.filter-bar`, `.filter-btn`, `.code-kw`, `.code-fn`, `.code-str`, `.code-num`, `.code-comm`, `.metric-grid`, `.metric-box`, `.skills-cert-section`, `.dual-grid`, `.category-block`, `.category-title`, `.skills-cards`, `.skill-card`, `.skill-pill-list`, `.cert-cards`, `.cert-card`, `.cert-badge`, `.cert-info`, `.form-group`, `.form-status`.
- Use short single-word state classes toggled from JS: `.active`, `.loaded`, `.dragging`, `.opened`, `.on`, `.flipped`, `.scrolled`, `.away`, `.success`, `.error`.

**Note on Drift:** Avoid inline `style` attributes for typography/layout (currently present in `index.html` inside metric highlights, `#holo` ability card, and `#contactForm` submit button); keep inline `style` strictly for CSS custom properties. Also note `.hdr.scrolled` is toggled in `script.js` but only `.hdr.away` has styles in `style.css`.

**HTML IDs & `data-*` Attributes:**
- IDs use `camelCase` (`#ldCount`, `#cordCanvas`, `#cordHit`, `#fsToggle`, `#menuBtn`, `#holoOpen`, `#holoClose`, `#calWord`, `#doorCursor`, `#projectStack`, `#storyCanvas`, `#storyWhen`, `#storyCount`, `#storyBar`, `#storyList`, `#copyEmailBtn`, `#copyEmailText`, `#copyTip`, `#fYear`, `#contactForm`, `#contactName`, `#contactEmail`, `#contactService`, `#contactMessage`, `#formStatus`, `#navmClose`) or short lowercase tokens (`#loader`, `#cord`, `#header`, `#main`, `#home`, `#works`, `#projects`, `#about`, `#skills`, `#contact`, `#fig`, `#cal`, `#holo`, `#hc`, `#modal`, `#navm`).
- Bind JS behavior via `data-*` attributes instead of CSS classes:
  - Navigation & actions: `data-go`, `data-contact`, `data-door`, `data-filter`.
  - Clock outputs: `data-time`, `data-date`, `data-dshort`.
  - Filtering & timeline metadata: `data-category`, `data-y`, `data-when`, `data-ch`.

**JavaScript (`script.js`):**
- `camelCase` for functions and variables (`setMode`, `toggleMode`, `initPullCord`, `checkActiveChapter`, `resizeCanvas`).
- `UPPER_SNAKE_CASE` for constants (`MODE_KEY`, `N`, `G`, `ITER`, `EXT_MAX`, `HIDDEN`, `MONTHS`, `RINGS`, `GAP`, `FOCAL`, `R`).
- Boolean flags prefixed with `is`/`can` (`isReduced`, `canHover`, `isDark`, `isInput`).
- Cross-module globals prefixed with double underscore (`window.__redrawTunnel`, `window.__cordWake`).

## Responsive Breakpoints (`style.css` & `script.js`)

Fluid sizing uses `clamp()` and `min()` inside `.shell` (`width: min(calc(100% - 2.5rem), var(--container-shell))`). Media queries mix `min-width` and `max-width`:

| Breakpoint | Rule | Behavior |
|------------|------|----------|
| `min-width: 768px` | `style.css` | `.shell` horizontal margin grows from `2.5rem` to `4.5rem`. |
| `min-width: 960px` | `style.css` | `.card__in` and `.card.flip .card__in` become 2-column grids (flipped card uses `order: 2`); `.dual-grid` becomes 2 columns. |
| `min-width: 1024px` | `style.css` | `.story__pin` becomes 2 columns with sticky `.story__clock`. |
| `max-width: 1024px` | `style.css` | `.hdr nav` hides (drawer `#menuBtn` takes over). |
| `max-width: 900px` | `style.css` | `.hero__stage` shifts from absolute right overlay to centered flow; `.doors__row` drops from 4 to 2 columns. |
| `max-width: 640px` | `style.css` | `.clock__date`, `.clock__lbl`, and `.hero__bar .mid` hide; `.clock__ds` shows. |
| `max-width: 520px` | `style.css` | `.doors__row` stacks to 1 column (`max-width: 320px`). |

**JS Cord Layout Breakpoints (`script.js`, `initPullCord()`):**
- `vw >= 1024`: `L` `180-260`, `EXT_MAX: 68`, `thick: 3.6`, `knobS: 1.25`.
- `vw >= 640`: `L` `150-210`, `EXT_MAX: 58`, `thick: 3.2`, `knobS: 1.15`.
- `vw < 640`: `L: 90`, `EXT_MAX: 50`, `thick: 3.0`, `knobS: 1.05`.

## JavaScript Patterns (`script.js`)

- **Module encapsulation:** Wrap the entire script in one `'use strict'` IIFE, organized into 13 numbered sections. Isolate each feature in its own named IIFE (`initPullCord`, `initCalFlipper`, `initDoors`, `initProjectsFilter`, `initStory`, `initAbilityCard`, `initCopyEmail`, `initModals`, `initFullscreen`).
- **Pre-paint theme init:** Keep the synchronous inline `<script>` in `index.html` `<head>` to set `document.documentElement.dataset.mode` and `theme-color` before stylesheet paint.
- **Defensive DOM & browser API guards:** Check queried elements before attaching listeners (`if (!el) return;`). Wrap `localStorage`, `navigator.vibrate`, and `setPointerCapture` in `try { ... } catch (e) {}`.
- **Event listener discipline:** Mark passive scroll/pointer listeners with `{ passive: true }`; use `{ passive: false }` only during active drag `pointermove` to call `e.preventDefault()`.
- **Modal / drawer lifecycle:** Open by setting `el.hidden = false`, adding `.active` inside `requestAnimationFrame`, and setting `document.body.style.overflow = 'hidden'`. Close by removing `.active`, waiting `300-350ms` via `setTimeout`, restoring `el.hidden = true` and `overflow = ''`. Wire `Escape` globally to close `#modal`, `#navm`, and `#holo`.
- **Canvas & animation loops:** Cap DPR with `Math.min(window.devicePixelRatio || 1, 2)` and call `ctx.setTransform(dpr, 0, 0, dpr, 0, 0)` every frame. Put physics loops to sleep when settled (`still > 60` in `cordLoop`) and wake on interaction via `wake()`.
- **Media feature flags:** Evaluate `isReduced` (`prefers-reduced-motion: reduce`) and `canHover` (`(hover: hover) and (pointer: fine)`) once at top of IIFE.
- **Keyboard shortcut guard:** Ignore global hotkeys (`F` fullscreen) when focus is inside `contentEditable`, `INPUT`, `TEXTAREA`, or `SELECT`, or when modifier keys are held.

## Accessibility Attributes (`index.html`, `style.css`, `script.js`)

**Implemented Patterns:**
- Landmarks: `<html lang="en">`, `<header>`, `<nav aria-label="Primary Navigation">`, `<nav aria-label="Mobile Navigation">`, `<main id="main">`, sections with `aria-label` or `aria-labelledby`, `<article>` cards/chapters, `<footer aria-labelledby="sfTitle">`.
- Screen-reader-only heading: `.sr-only` on `#doorsTitle`.
- Decorative elements hidden with `aria-hidden="true"`: `#loader`, `#cordCanvas`, `.clock__sep`, `.hero__vig`, `.fig__overlay`, `.doors__tex`, `.casing`, `.opening`, `.pool`, `#doorCursor`, `.card__visual`, `#storyCanvas`, `.story__yr`, `.story__meter`, `.cert-badge`, `.sf__word`, `.hc__foil`, decorative `<svg>` icons, and scroll arrow `<i>`.
- Interactive roles & ARIA state:
  - `#cordHit`: `role="switch"`, `aria-label`, `aria-checked` updated dynamically in `setMode()`.
  - `#menuBtn` & `#holoOpen`: `aria-controls` + `aria-haspopup="dialog"`.
  - `.doors__row`: `role="list"`; each `.doorway` button has an explicit `aria-label`.
  - `.filter-bar`: `role="tablist"` with `aria-label`; `.filter-btn` uses `role="tab"` and updates `aria-selected`.
  - `#holo`, `#modal`, `#navm`: `role="dialog"`, `aria-modal="true"`, `aria-label` or `aria-labelledby`, `hidden` when closed.
  - `#hc`: `tabindex="0"` with `Enter`/`Space` flip handler.
  - `#copyEmailBtn`: `aria-label="Copy email address to clipboard"`.
  - Contact form: explicit `<label for="...">` bound to each input/select/textarea.
  - External links: `target="_blank" rel="noopener noreferrer"`.

**Conventions / Gaps to Address When Editing:**
- Use `:focus-visible` outlines instead of bare `outline: none` (currently set on `.cord__hit`, `.doorway`, `.hc` — only `.doorway` provides a `:focus-visible` visual change).
- Add `@media (prefers-reduced-motion: reduce)` CSS rules and guard JS loops (`#calWord` ticker, preloader, `renderTunnel`, smooth scroll) with `isReduced` — currently only pull-cord wind checks `isReduced`.
- Add `aria-live="polite"` / `role="status"` on `#copyTip` and `#formStatus`, and implement focus trapping + focus return for `#holo`, `#modal`, and `#navm`.

## Error Handling & Logging

- No logging framework or console statements are used in `script.js`.
- Storage/API errors (`localStorage`, `navigator.vibrate`, `setPointerCapture`) are swallowed silently with empty `catch` blocks so UI interactions remain functional in restricted environments.
- Clipboard failures in `initCopyEmail()` fall back to `window.location.href = 'mailto:...'`.
- Form validation checks non-empty `name`/`email`/`message` in JS (`novalidate` disables native HTML5 validation) and renders feedback in `#formStatus` (`.error` / `.success`).

---

*Convention analysis: 2026-12-30*
