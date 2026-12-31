# Testing Patterns

**Analysis Date:** 2026-12-30

## Test Framework

**Automated Runner:**
- None — no `package.json`, test runner (Jest/Vitest/Playwright/Cypress), CI workflow, linter, or automated test files exist in this repository.

**Assertion Library:**
- Not applicable.

**Local Serving Command:**
- Static HTML/CSS/JS served directly from the workspace root. `.vscode/settings.json` configures VS Code Live Server on port `5501`:
  - Open `index.html` with Live Server (`http://127.0.0.1:5501`), or run a local static server from the repo root (e.g., `npx serve .` or `python -m http.server 5501`).

## Test File Organization

**Current State:**
- No test files or test directories exist. Only runtime files are present: `index.html`, `style.css`, `script.js`, `assets/profile.jpg`, and `assets/resume.pdf`.

## Manual Browser Verification Approach

Verify changes in a desktop browser (plus DevTools device emulation) against all three source files with DevTools Console open (expect zero errors and zero missing asset 404s).

### 1. Target Viewports

Test layout, overflow (`document.documentElement.scrollWidth <= window.innerWidth`), image framing, and interactive controls at:

| Viewport | Layout Expectations | Key Checks |
|----------|---------------------|------------|
| **360×800** (Mobile) | Single-column `.doors__row` (`max-width: 320px`), compact `.clock` (`.clock__ds` shown, `.clock__date`/`.clock__lbl` hidden), `.hero__bar .mid` hidden, `.hdr nav` hidden (`#menuBtn` visible), cord `L: 90` | No horizontal overflow; pull cord does not block hero/menu controls; `#navm` drawer opens/closes cleanly; `#holo` card fits inside viewport (`90vw`); `.sf__word` does not clip or trigger x-scroll. |
| **768×1024** (Tablet) | `.shell` uses `4.5rem` margin gutter, `.hdr nav` still hidden (`<= 1024px`), `.doors__row` is 2×2 grid (`<= 900px`), `.hero__stage` centered in normal flow, `.card__in` & `.dual-grid` single-column (`< 960px`), cord `L: 150-210` | Door cards align cleanly in 2×2; sticky project cards remain readable; clock chip shows full date; modal panel scrolls inside `max-height: 90vh`. |
| **1440×900** (Desktop) | `.hdr nav` pill visible, `.hero__stage` positioned absolutely right, `.doors__row` 4-column row, `.card__in` & flipped `.card.flip .card__in` 2-column alternating layout, `.story__pin` 2-column with sticky `.story__clock`, `.dual-grid` 2 columns, cord `L: 180-260` | Hover magnetic `#doorCursor` follows pointer over `.doorway` buttons; alternating `.card.flip` visual order; sticky `.story__clock` tracks chapter scroll; giant footer wordmark stays inside container. |

### 2. Core Functional Smoke Checklist

- **Preloader (`#loader`):** Counts `000` to `100` in ~1.4s, fades out (`.loaded`), and removes pointer interception (`display: none`).
- **Live Clock & Footer Year:** `[data-time]` shows IST (`Asia/Kolkata`) time, updates every second, `[data-date]`/`[data-dshort]` match current date, `#fYear` shows current year.
- **Hero Calendar Flipper (`#calWord`):** Cycles through all 5 titles every 2.8s without jarring layout shift.
- **3D Doors (`#works`):** Hover rotates `.door` `24deg` and shows `#doorCursor`; click swings `.opened` (`70deg`), scrolls to `#projects`, and activates the matching `.filter-btn`.
- **Project Filters (`#projects`):** Clicking each `.filter-btn` updates `.active` and `aria-selected`, displaying only matching `data-category` cards (`all` restores all 4 cards). Note: confirm sticky card top offset behaves after filtering.
- **My Story Timeline (`#about`):** Scrolling updates active chapter `.ch.on`, rolls `#dg0`-`#dg3` digits to match `data-y`, updates `#storyWhen`, `#storyCount` (`01`-`04`), and `#storyBar` width; `#storyCanvas` tunnel renders smoothly and adapts stroke color to theme.
- **Ability Card Modal (`#holo`):** Opens via `#fig` or `#holoOpen`, tilts on pointer move, flips on click, closes via backdrop click, `#holoClose`, or `Escape`, and restores body scrolling.
- **Copy Email Pill (`#copyEmailBtn`):** Copies `yuvanharshaj@gmail.com` and briefly shows `#copyTip.active` (~2.2s); falls back to `mailto:` if Clipboard API unavailable.
- **Contact Modal (`#modal`):** Opens from all `[data-contact]` buttons (header, hero, project cards, footer, mobile drawer). Empty fields show `#formStatus.error`; filled form shows `#formStatus.success`, triggers `mailto:`, and auto-closes. *(Known quirk: check `#contactService` value — currently omitted from the generated `mailto:` body.)*
- **Mobile Drawer (`#navm`):** Opens from `#menuBtn`, closes on `#navmClose`, any nav click, or `Escape`; body scroll lock resets after close.
- **Fullscreen Shortcut (`[F]`):** Clicking `#fsToggle` or pressing `F`/`f` toggles fullscreen; typing `f` inside `#contactName`/`#contactEmail`/`#contactMessage` does **not** trigger fullscreen.
- **Assets & Links:** `assets/profile.jpg` loads cleanly in hero and `#holo`; `assets/resume.pdf` downloads as `Yuvan_Harshaj_Resume.pdf`; external GitHub/LinkedIn links open in a new tab with `rel="noopener noreferrer"`. *(Known quirk: footer "Expertise" buttons have `data-door` attributes but are ignored by `initDoors()`, which only queries `#works .doorway`.)*

### 3. Theme, Keyboard & Reduced-Motion Checks

**Theme (Light / Dark Mode):**
- Verify initial load honors OS `prefers-color-scheme: dark` when `localStorage.getItem('yuvan-mode')` is unset, and persists user choice across reloads without flash of wrong theme (inline head script).
- Pull `#cordHit` down past threshold (~78% `EXT_MAX`) or click/tap to tug: confirms `html[data-mode]` flips, `meta[name="theme-color"]` updates (`#E8E4E0` ↔ `#0E0D0D`), `#cordHit[aria-checked]` updates, `#storyCanvas` tunnel redraws via `window.__redrawTunnel()`, and `#cord` physics wakes and settles back to sleep.
- Spot-check contrast across hero, `.doors` casing/plates, `.card` mockups, `#storyCanvas`, `#skills`, `.sf` footer, `#modal`, and `#navm` in both modes.

**Keyboard Navigation:**
- Tab through header nav, `#cordHit`, `#fsToggle`, `#menuBtn`, `#holoOpen`, hero CTAs, all 4 `.doorway` buttons (confirm hover-like door swing on `:focus-visible`), `.filter-btn` tabs, project links, footer buttons, and modals.
- Press `Enter` or `Space` on `#cordHit` to tug/toggle dark mode.
- Press `Enter` or `Space` on `#hc` inside `#holo` to flip the ability card.
- Press `Escape` while `#holo`, `#modal`, or `#navm` is open to verify each closes cleanly.
- Press `F` outside inputs to toggle fullscreen; verify `Ctrl+F`/`Cmd+F`/`Alt+F` still behave normally.
- Inspect focus visibility on `.cord__hit`, `.doorway`, and `.hc` (currently styled with `outline: none`).

**Reduced Motion (`prefers-reduced-motion: reduce`):**
- Enable reduced motion in DevTools Rendering panel (`Emulate CSS media feature prefers-reduced-motion: reduce`) or OS settings.
- Confirm pull cord ambient wind drops to `0` (`isReduced` check in `script.js`).
- Observe known unguarded motion areas during QA: `#loader` pill drift and counter, `#calWord` swap timer, `#storyCanvas` continuous `requestAnimationFrame` tunnel rotation, CSS transitions/animations (`.door`, `.card`, `.dg__c`, `.eyebrow::before`), and smooth `scrollIntoView({ behavior: 'smooth' })`.

## Test Coverage Gaps

- **No automated regression suite:** No unit, visual regression, or E2E tests exist to catch broken selectors, layout overflow, or JS exceptions after edits.
- **No accessibility audit automation:** No axe/Lighthouse checks guard contrast, focus rings, ARIA live regions, or keyboard focus trapping in dialogs (`#holo`, `#modal`, `#navm`).
- **Known untested/broken interactions discovered in code inspection:**
  - Footer `button[data-door]` elements inside `.sf__cols` have no click handler (`initDoors()` scopes queries to `#works`).
  - `#contactForm` `select#contactService` value is not included in the composed `mailto:` body, and `novalidate` bypasses email format checking.
  - `header.classList.add('scrolled')` (`script.js`) has no matching `.hdr.scrolled` style rule in `style.css`.
  - `prefers-reduced-motion` is not handled in CSS or outside the pull-cord wind calculation in JS.
- **Priority for future automated tests (if added):**
  - High: Playwright smoke test across `360×800`, `768×1024`, `1440×900` checking zero console errors, no horizontal overflow, theme toggle persistence, door-to-filter jump, and modal open/Esc close.
  - Medium: axe-core accessibility check in both light and dark modes.
  - Low: Visual snapshot diffing for `.doors`, `.stack`, and `.sf` footer.

---

*Testing analysis: 2026-12-30*
