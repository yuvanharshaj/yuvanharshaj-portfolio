# Codebase Concerns

**Analysis Date:** 2026-12-30

Scope: static portfolio site (`index.html`, `style.css`, `script.js`) audited against `assets/resume.pdf` and `assets/profile.jpg`. No source files were modified. No automated test suite, linter, formatter, or build step exists in this repository.

---

## Functional Bugs & Broken Interactions

**Spawning Duplicate Infinite `requestAnimationFrame` Loops on Theme Toggle:**
- Symptoms: Every dark/light mode toggle spawns an additional concurrent `requestAnimationFrame(renderTunnel)` loop on `#storyCanvas`, accelerating the clock-tunnel animation (`tTime` increments faster with each toggle) and multiplying CPU/GPU work per frame indefinitely.
- Files: `script.js:50`, `script.js:661-704`
- Trigger: Pull the cord or press Enter/Space on `#cordHit` multiple times. `setMode()` invokes `window.__redrawTunnel()`, which points directly to `renderTunnel()`, and `renderTunnel()` unconditionally calls `requestAnimationFrame(renderTunnel)` at `script.js:701`.
- Fix approach: Separate frame drawing from loop scheduling — keep one `rafId` loop (and only call `drawFrame()` from `__redrawTunnel`), pausing when `#about` is offscreen via `IntersectionObserver`.

**3D Ability Card (`#hc`) Cannot Flip After Pointer Tilt:**
- Symptoms: Moving the mouse over the ability card modal (`#holo`) and then clicking to flip leaves the card stuck face-up (tilted) instead of rotating to the back face.
- Files: `script.js:784-799`, `style.css:2015-2017`
- Trigger: Open `#holo`, move the pointer across `.holo__card-wrap`, then click `#hc`. The `pointermove` handler sets inline `hc.style.transform = rotateX(...) rotateY(...)` (`script.js:790`), and `pointerleave` resets inline `transform` to `rotateX(0deg) rotateY(0deg)` (`script.js:797`). Inline styles beat `.hc.flipped { transform: rotateY(180deg); }` (`style.css:2015`).
- Fix approach: Clear `hc.style.transform = ''` on click before toggling `.flipped` and on `pointerleave`, or drive tilt via CSS custom properties (`--rx`, `--ry`) composed inside `.hc` transform rules.

**Footer "Expertise" Door Buttons Are Completely Dead:**
- Symptoms: Clicking any of the 4 buttons under "Expertise" in the footer (`Backend Architecture`, `AI & Vector Search`, `Databases & Cloud`, `Web & Vision Tools`) does nothing.
- Files: `index.html:823-826`, `script.js:554-594`
- Trigger: Click any footer `[data-door]` button. `initDoors()` only binds listeners to `doorsSec.querySelectorAll('.doorway')` (`script.js:558`), missing the footer buttons.
- Fix approach: Query `document.querySelectorAll('[data-door]')` for the scroll-and-filter action (and keep `.doorway`-only handling for the door-open animation).

**Broken Sticky Sidebar in "My Story" Section:**
- Symptoms: `.story__clock` fails to stick while scrolling through `#about` chapters on desktop (`>= 1024px`).
- Files: `style.css:1400-1404`, `style.css:1425-1429`
- Trigger: Scroll `#about` on desktop. Ancestor `.story` has `overflow: hidden` (`style.css:1404`), which disables `position: sticky` on descendants per CSS specification. Note also `html, body { overflow-x: hidden; }` (`style.css:107, 113`) can create scroll-container quirks for sticky `.card` elements (`style.css:1194`).
- Fix approach: Replace `overflow: hidden` on `.story` with `overflow-x: clip` (and `overflow-x: clip` on `html`/`body`).

**Door Light-Spill Effects Never Activate (`--o` Unset + Broken Sibling Selector):**
- Symptoms: Hovering or opening a door never lights up `.room`, `.spill`, or `.pool` dynamically.
- Files: `style.css:969`, `style.css:978`, `style.css:1078`, `style.css:1085`, `index.html:200-212`
- Trigger: Hover any `.doorway`. CSS reads `var(--o, 0)` on `.room`, `.spill`, and `.pool`, which `script.js` never sets. Additionally, `.doorway:hover ~ .pool` (`style.css:1085`) uses a general sibling combinator, but `.pool` is a *child* of `<button class="doorway">` (`index.html:211`), so it never matches.
- Fix approach: Change selector to `.doorway:hover .pool` and either set `--o` on hover/focus/open in CSS (`.doorway:hover, .doorway:focus-visible, .unit.opened .doorway { --o: 1; }`) or remove `--o` entirely.

**Timezone Mismatch in "Bangalore Local Time" Clock:**
- Symptoms: Visitors outside IST see Bangalore's *time* paired with their own local *date* (off by 1 day near midnight).
- Files: `index.html:80-86`, `script.js:497-516`
- Trigger: Open site when the visitor's local date differs from `Asia/Kolkata`. `istTimeStr` sets `timeZone: 'Asia/Kolkata'` (`script.js:501-506`), but `day`, `month`, and `year` (`script.js:508-510`) call `now.getDate()`, `now.getMonth()`, and `now.getFullYear()` in the browser's local timezone.
- Fix approach: Format date parts with `Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', ... })` using `formatToParts()`.

**Contact Form Drops Selected "Project Focus" & Lacks Validation / Reset:**
- Symptoms: Choosing a value in the `Project Focus` dropdown (`#contactService`) has no effect on the generated `mailto:` message; invalid emails like `"abc"` pass validation; form fields aren't reset after submission; users without a configured mail client see `"Opening your email client..."` and then silence.
- Files: `index.html:946`, `index.html:959-968`, `script.js:875-902`
- Trigger: Submit `#contactForm` with any non-empty strings. `script.js:878-880` reads only `contactName`, `contactEmail`, and `contactMessage`, ignoring `contactService`. `novalidate` (`index.html:946`) disables native email validation, and `script.js:882` checks only emptiness.
- Fix approach: Read `#contactService`, include it in the `mailto:` subject/body, validate email format (or remove `novalidate` and add accessible inline errors), reset form after submit, and offer a copy-email fallback or real form endpoint.

**Modal `body.style.overflow` & `hidden` Race Conditions:**
- Symptoms: (1) Clicking `Contact` inside the mobile drawer `#navm` closes `#navm` and opens `#modal`, but `#navm`'s 300ms close timeout (`script.js:920-923`) sets `document.body.style.overflow = ''` while `#modal` is still open — unlocking background scroll. (2) Pressing `Escape` (`script.js:940-949`) unconditionally calls `closeModal()` and `closeNavm()` even when closed, scheduling timeouts that unlock scroll even if another modal opens within 300ms. (3) Re-opening any modal (`#holo`, `#modal`, `#navm`) within 300–350ms of closing lets the stale `setTimeout` re-hide it (`hidden = true`). (4) `Escape` duplicates `#holo` closing inline (`script.js:943-947`) with a 300ms timeout instead of calling `closeCard()` (350ms at `script.js:760`).
- Files: `script.js:748-761`, `script.js:851-866`, `script.js:910-949`
- Fix approach: Track pending close timer IDs (clear them on open), only run close logic when `!el.hidden`, and compute `document.body.style.overflow` from whether *any* modal is open. Reuse `closeCard()` in the Escape handler.

**Navigation `.active` State Never Updates:**
- Symptoms: The header pill nav permanently highlights `"Home"` regardless of scroll position or clicked section.
- Files: `index.html:69`, `script.js:987-1007`
- Trigger: Scroll to `#works`, `#projects`, `#about`, or `#skills`, or click any nav link. `script.js` never toggles `.active` on `.nav button` or `.navm__nav button`.
- Fix approach: Use `IntersectionObserver` across main sections to sync `.active` (and `aria-current="location"`).

**Hero Skill Flipper First Transition Snaps Without Animation:**
- Symptoms: On the first word swap (`backend developer` → `AI systems engineer`), opacity/transform jump abruptly; subsequent swaps animate smoothly.
- Files: `script.js:537-547`, `style.css:693-699`
- Trigger: Watch `#calWord` at ~2.8s after load. `calWord.style.transition` is only applied *inside* the `setTimeout` (`script.js:543`), after the first fade-out already ran at `script.js:539-540`.
- Fix approach: Move `transition: opacity 0.3s ease, transform 0.3s ease` into `.cal__word` in `style.css`.

**Staggered Sticky Offsets Persist After Project Filtering:**
- Symptoms: Filtering `#projectStack` to a single category leaves cards stuck at lower vertical offsets inherited from inline `--i:1`, `--i:2`, or `--i:3` (e.g., Card 4 sits `42px` lower than Card 1).
- Files: `index.html:312, 380, 437, 501`, `style.css:1195`, `script.js:613-623`
- Fix approach: Re-index visible cards' `--i` CSS custom property inside `initProjectsFilter()`, or disable staggered `top` when filtered.

**Site Permanently Blocked Behind Preloader Without JavaScript:**
- Symptoms: With JS disabled or if `script.js` fails to load/throw, `.loader` (`position: fixed; inset: 0; z-index: 99999;`) covers the entire viewport permanently.
- Files: `index.html:33-56`, `style.css:171-188`, `script.js:64-93`
- Fix approach: Add a `<noscript><style>.loader{display:none!important}</style></noscript>` fallback (or remove the artificial 2.35s preloader altogether).

**`header.scrolled` Has No CSS Effect (Minor Dead Toggle):**
- Symptoms: `script.js:999-1007` adds/removes `.scrolled` on `#header`, which has no styles defined in `style.css`. (See also Dead CSS/JS section.)
- Files: `script.js:999-1007`, `style.css:345-360`

---

## Accessibility Gaps

**WCAG 2.1 AA Color Contrast Failures (Verified Ratios):**
- `--muted` (`#857878`, `style.css:15`) fails 4.5:1 normal-text AA on every light-mode surface where it's heavily used (eyebrow, bio, dates, labels, nav buttons, captions, hints, filter buttons):
  - vs `--background` (`#E8E4E0`): **3.35:1**
  - vs `--card` (`#F2EFEA`): **3.70:1**
  - vs `--surface` (`#DED8D4`): **3.00:1**
  - vs `--wall` (`#D5CBC6`): **2.66:1** (fails even 3:1 large text)
- `.sf__cols h3` (`style.css:1903`) and `.sf__bot` (`style.css:1957`) use `#7D7373`:
  - vs `#141212` (light mode footer): **4.06:1** (fails AA)
  - vs `#0A0909` (dark mode footer): **4.33:1** (fails AA)
- `.form-status.success` (`#22C55E`, `style.css:2267`) on `--card` `#F2EFEA` (light mode): **1.99:1** (severe failure).
- `.form-status.error` (`#EF4444`, `style.css:2268`) on `--card` `#F2EFEA` (light mode): **3.28:1** (fails AA).
- `.sf__copy-tip` (`#FFFFFF` on `#22C55E`, `style.css:1856-1857`): **2.28:1** (severe failure).
- `.code-comm` (`#6B7280` on `#121111`, `style.css:1366`): **3.90:1** (inside `aria-hidden="true"` mockups, so decorative/lower impact).
- Fix approach: Darken light-mode `--muted` to `~#615656` (>5:1 on `#DED8D4`/`#E8E4E0`), lighten footer muted headings/text to `~#9A8F8F`, and use darker semantic colors for light-mode form status/toasts (e.g. `#15803D` / `#B91C1C`).

**Missing Focus Indicators (`outline: none` With No Replacement):**
- `.cord__hit` (`style.css:330`, `index.html:61`): `outline: none` with zero `:focus-visible` style — keyboard users tabbing to the theme switch cannot see focus.
- `.hc` (`style.css:2012`, `index.html:878`): `tabindex="0"` interactive flip card with `outline: none` and zero `:focus-visible` style.
- `.doorway` (`style.css:934`): `outline: none`; only rotates the door 24° on `:focus-visible` (`style.css:996`), which is subtle and disappears under reduced motion.
- `.form-group input/textarea/select` (`style.css:2250`): relies solely on border-color swap without a visible outline/ring for high-contrast/Windows Forced Colors mode.
- Fix approach: Add clear `:focus-visible` outlines (e.g. `outline: 2px solid var(--foreground); outline-offset: 4px;`).

**Modals (`#holo`, `#modal`, `#navm`) Lack Focus Management:**
- Files: `index.html:876, 938, 985`, `script.js:748-761, 851-866, 910-925`
- Issues: Opening any `role="dialog" aria-modal="true"` does not move focus inside; Tab can escape to obscured background elements (no focus trap); background is not marked `inert`; closing does not restore focus to the opener (`#holoOpen`, `[data-contact]`, `#menuBtn`).
- Fix approach: Save `document.activeElement`, set `inert` on `#main`/header/footer while a dialog is open, move focus to the close button or first input, trap Tab/Shift+Tab, and restore focus on close.

**Non-Interactive Elements Used as Controls:**
- `index.html:171`: `<span class="scroll" data-go="works">` acts as a button (click handler at `script.js:987`) but lacks `<button>`, `tabindex`, or keyboard handler.
- `index.html:112`: `<div class="fig" id="fig">` duplicates click handling for `#holoOpen` (`script.js:764`) without keyboard/button semantics (minor since inner `#holoOpen` button is focusable, but misleading).
- Fix approach: Change `<span class="scroll">` to `<button type="button" class="scroll" data-go="works">`.

**Incomplete WAI-ARIA Tabs Pattern on Project Filters:**
- Files: `index.html:299-305`, `script.js:600-625`
- Issues: Buttons use `role="tablist"` / `role="tab"` / `aria-selected`, but lack `aria-controls`, corresponding `role="tabpanel"` containers, and Left/Right/Home/End arrow-key navigation. In practice these are filter toggle buttons — either implement full keyboard tabs or switch to `role="group"` with `aria-pressed`.

**Missing Live Regions & Missing Skip Link:**
- `#copyTip` (`index.html:806`) and `#formStatus` (`index.html:978`) lack `role="status"` / `aria-live="polite"`, so screen readers are not notified of clipboard copy or form validation/submission feedback.
- `#calWord` (`index.html:139`) mutates text every 2.8s inside the `<h1>` without `aria-live="off"` or static screen-reader text — some AT setups announce/re-read changing headings unexpectedly.
- No skip-to-content link (`<a href="#main" class="sr-only">Skip to content</a>`) before the fixed `<header>` (`index.html:65`).

**Minor Semantic & Labeling Notes:**
- `index.html:114` (`assets/profile.jpg`) lacks explicit `width`/`height` attributes (mitigated by parent `aspect-ratio`, still recommended).
- `index.html:94` (`#menuBtn`) has `aria-haspopup="dialog"` and `aria-controls="navm"`, but omits dynamic `aria-expanded` syncing.
- `index.html:326, 394, 451, 515` (`<ul class="tags">`) omit `role="list"` unlike `index.html:196`, which can strip list announcements in Safari VoiceOver when `list-style: none` is applied.
- `index.html:939-943` & `script.js:87`: Contact modal close button `✕` (`index.html:940`) and mobile close `Close ✕` (`index.html:988`) use literal `✕` character (fine for `#modalClose` since it has `aria-label="Close dialog"`; wrap `✕` in `aria-hidden="true"` on `#navmClose`).
- `script.js:11`: Header `[F]` fullscreen chip (`index.html:89-91`) exposes keyboard shortcut `"F"` globally (`script.js:972-980`) with no mechanism to disable single-key shortcuts (WCAG 2.1.4 Character Key Shortcuts risk if a user uses voice commands/speech-to-text).

---

## Reduced-Motion Issues

Only **one** check for `prefers-reduced-motion` exists in the entire codebase (`script.js:21`, `script.js:187`, zero `@media (prefers-reduced-motion: reduce)` rules in `style.css`), and it only zeros out the cord's ambient wind force. Every other animation continues unaffected:

- **CSS animations/transitions ignoring reduced motion (`style.css`):**
  - `html { scroll-behavior: smooth; }` (`style.css:102`)
  - `html` background/color transition (`style.css:106`)
  - Preloader `.ld__pill` infinite `ldPillDrift` keyframes (`style.css:204-222`)
  - Hero `.eyebrow::before` infinite `pulseGreen` keyframes (`style.css:635-650`)
  - Hero `.hero__bar .scroll i` infinite `bounceDown` keyframes (`style.css:819-828`)
  - 3D door hover/open rotations (`style.css:991, 996, 1000`)
  - Rolling mechanical digit spring `cubic-bezier(0.34, 1.56, 0.64, 1)` (`style.css:1500`)
  - 3D portrait tilt & scale hover (`style.css:539-559`)
  - 3D ability card flip (`style.css:2010-2017`)
- **JS animations ignoring `isReduced` (`script.js`):**
  - Preloader `requestAnimationFrame` counter loop (`script.js:68-92`)
  - Pull-cord Verlet physics oscillation / tug / pointer nudge (`script.js:100-489` — only `wind` checks `isReduced` at `script.js:187`)
  - Hero skill flipper `setInterval(..., 2800)` (`script.js:537-547`)
  - Story 3D clock-tunnel continuous canvas animation (`script.js:661-703`)
  - Smooth scroll jumps: `targetSection.scrollIntoView({ behavior: 'smooth' })` (`script.js:585, 993`)
  - Ability card mouse tilt and `deviceorientation` gyroscope tilt (`script.js:784-809`)
- **Fix approach:** Add a `@media (prefers-reduced-motion: reduce)` block in `style.css` disabling keyframes/smooth-scroll/heavy transforms, and gate `renderTunnel()`, `initCalFlipper()`, preloader duration, tilt handlers, and `behavior: isReduced ? 'auto' : 'smooth'` in `script.js`. Also listen for live preference changes via `matchMedia(...).addEventListener('change', ...)`.

---

## Responsive & Layout Issues

**Hero Portrait Overlaps Headline at Medium Desktop Widths (`901px–1250px`):**
- Files: `style.css:502-520`, `style.css:618-620`, `style.css:652-660`
- Problem: `.hero__stage` is `position: absolute; right: ...; width: min(380px, 34vw);` above `900px`, while `.hero__left` allows `max-width: 760px`. At `901–1250px`, the portrait overlaps the right side of the hero copy and the long rotating `.cal__word` (`"microservices builder"`, `"AI systems engineer"` at `clamp(2.5rem, 6.5vw, 5.25rem)`).
- Fix approach: Switch `.hero` to a 2-column grid above `1024px` (and stack vertically below `1024px`) instead of absolute positioning `.hero__stage`.

**Pull Cord Overlaps Header Controls on Mobile & Narrow Desktop:**
- Files: `style.css:296-331`, `style.css:345-353`, `script.js:118-140`
- Problem: `.cord` is fixed at `top: 0; right: 0; width: 320px; z-index: 1000`, strictly above `.hdr` (`z-index: 800`). On `< 640px`, the cord hangs at `offset = 4.2rem` (`~67px`) from the right edge with `L = 90`, dropping the interactive `48×48px` `.cord__hit` button right over `.hdr__right` (`Menu` / `[F]` chips), intercepting taps.
- Fix approach: Lower `.cord` z-index or offset its anchor clear of `.hdr__right` (or hide/reposition the hanging cord on narrow viewports with an accessible header toggle).

**`assets/profile.jpg` Severe Aspect-Ratio Crop & Low Resolution:**
- Files: `index.html:114`, `index.html:883`, `style.css:507`, `style.css:547-554`, `style.css:2044`
- Problem: `assets/profile.jpg` is **318×288 px** (8.6 KB, landscape ~1.1:1). `.hero__stage` renders it up to `380×513 px` (`aspect-ratio: 1 / 1.35`), causing ~1.78× vertical upscaling (even worse on 2× Retina: ~3.5×) and aggressive side cropping. `#holo` renders it square (`~324×324 px`), still blurred on Retina.
- Fix approach: Replace `assets/profile.jpg` with a high-resolution portrait photo (e.g., ≥800×1080 px) and add responsive `srcset`/WebP.

**Project Card Mockups Cramped on Mobile & Unstacked Metric Grids:**
- Files: `style.css:1304-1315`, `style.css:1350-1357`, `style.css:1368-1373`
- Problem: `.card__visual` enforces `aspect-ratio: 16 / 11` with `overflow: hidden` at all viewports (short ~195px box on 320–360px phones), forcing inner scrollbars inside `.frame__body` (`overflow: auto`). `.metric-grid` stays hardcoded at `repeat(2, 1fr)` with no mobile single-column fallback, causing `$249.00 (Standard)` and `R:212 G:163 B:115` to wrap awkwardly.
- Fix approach: Use `aspect-ratio: auto; min-height: 220px;` on `< 640px` and stack `.metric-grid` to `1fr` on `< 480px`.

**Giant Footer Wordmark Clips on Narrow Viewports:**
- Files: `style.css:1929-1948`
- Problem: `.sf__word span` uses `font-size: clamp(3rem, 12.5vw, 11rem)` with `white-space: nowrap` inside `overflow: hidden`. At `320px–390px`, `"YUVAN HARSHAJ"` at `3rem` (`48px`) exceeds container width and gets clipped on the right edge.
- Fix approach: Lower the `clamp` minimum (e.g., `clamp(2rem, 10.5vw, 11rem)`).

**Both Full Nav and Mobile "Menu" Button Shown Simultaneously on Desktop:**
- Files: `index.html:67-99`, `style.css:404-408`, `style.css:467-477`
- Problem: `.hdr nav` hides below `1024px`, but `.menu-btn` has no `@media (min-width: 1025px) { display: none; }` rule, so desktop users see a redundant `"Menu"` button alongside all 6 nav links.
- Fix approach: Hide `.menu-btn` at `@media (min-width: 1025px)`.

**Mobile Header Density at `320px–390px`:**
- Files: `index.html:78-99`, `style.css:404-465`
- Problem: Even after hiding `.clock__lbl` and `.clock__date` below `640px`, `.hdr__right` still renders clock chip + `[F]` fullscreen chip (largely irrelevant on touch phones) + `"Menu"` button.
- Fix approach: Hide `#fsToggle` on touch/small screens (`@media (max-width: 640px)` or `(hover: none)`).

**Header/Story Layout Detail:**
- Files: `style.css:1540-1542`, `style.css:1556`
- Note: `.story__list` has `padding-left: 2rem` with timeline dots positioned at `left: calc(-2rem - 9px)` — tight on narrow screens; works visually, just leaves slightly narrow card text column at `320px`.

---

## Performance Bottlenecks (Loops, Listeners & Timers)

**Unthrottled Continuous Canvas Loop in `#storyCanvas`:**
- Problem: `renderTunnel()` draws 12 rings × 12 ticks (144 line strokes + 12 arcs) every single frame forever via `requestAnimationFrame(renderTunnel)`, even when `#about` is far offscreen or the tab is backgrounded, and *multiplies* on every theme toggle (see Functional Bugs above).
- Files: `script.js:50`, `script.js:661-704`
- Improvement path: Pause loop with `IntersectionObserver` and `document.visibilitychange`, decouple single-frame redraws from loop scheduling, and skip animation under `isReduced`.

**Forced Layout Read on Every Global Mousemove (Pull Cord):**
- Problem: `window.addEventListener('pointermove', ...)` (`script.js:323-336`) executes `localCoord(e)` (`wrap.getBoundingClientRect()`, `script.js:252-255`) on every mouse movement across the entire page and calls `wake()` (`script.js:327`) whenever the pointer enters the 320px right-edge column — even without touching the cord.
- Files: `script.js:252-255`, `script.js:323-336`, `script.js:446-485`
- Improvement path: Fast-reject with `if (e.clientX < window.innerWidth - W - 20) return;` using cached `W`/`H` before calling `getBoundingClientRect()`, and only call `wake()` when a particle is actually nudged (`d < 18`).

**1-Second `setInterval` for a Minute-Precision Clock:**
- Problem: `tickClock()` runs every `1000ms` (`script.js:519`) querying `[data-time]`, `[data-date]`, `[data-dshort]`, and `#fYear` plus constructing `Intl` formatting, even though only hours and minutes are displayed (`script.js:501-506`).
- Files: `script.js:497-519`
- Improvement path: Align a single timeout to the next minute boundary, then tick every `60000ms` (or `1000ms` only if seconds are shown).

**Unpaused `setInterval` in Hero Skill Flipper & Artificial 2.35s Preloader:**
- Problem: `initCalFlipper()` (`script.js:537-547`) runs `setInterval(..., 2800)` endlessly with no `visibilitychange` pause. Meanwhile, the fake preloader (`script.js:70-92`) delays interaction for `1400ms + 150ms` (plus `800ms` fade) using `requestAnimationFrame` even when the page is completely loaded.
- Files: `script.js:68-92`, `script.js:537-547`
- Improvement path: Pause flipper when tab is hidden or hero is offscreen; shorten/remove fake preloader so LCP isn't artificially delayed.

**Unthrottled `scroll` and `resize` Listeners:**
- Problem:
  - `checkActiveChapter` (`script.js:715-734`) calls `getBoundingClientRect()` on every `.ch` article on every scroll event.
  - `layout()` (`script.js:488`) and `resizeCanvas()` (`script.js:655`) reallocate canvas backing stores on every resize pixel with no debounce/rAF.
  - `deviceorientation` (`script.js:803-809`) attaches unconditionally even on desktop, never checks iOS 13+ `requestPermission()`, and runs continuously whenever the page is open.
- Files: `script.js:488`, `script.js:655`, `script.js:715-734`, `script.js:803-809`
- Improvement path: Use `IntersectionObserver` for active story chapters, rAF-debounce resize handlers, and only bind `deviceorientation` while `#holo` is open on capable devices.

**External Render-Blocking Google Font & No Local Fallback:**
- Files: `index.html:13-15`, `style.css:40`
- Problem: Loads 7 font weights (`300;400;500;600;700;800;900`) of `Onest` from Google Fonts CDN even though not all weights are needed; blocks initial text style rendering and fails offline/behind restrictive networks (also sends visitor IP/headers to Google).

**Heavy Backdrop-Blur Compositing:**
- Files: `style.css:371, 424, 576, 1979, 2152`
- Problem: Multiple `backdrop-filter: blur(20px–25px)` layers on fixed/sticky surfaces (`header`, chips, modal backdrops) can cause frame drops on low-end mobile GPUs during scrolling.

---

## Dead CSS & Dead JavaScript

**Unused CSS Classes / Selectors:**
- `.cord.away` (`style.css:337-340`): never toggled in `index.html` or `script.js`.
- `.hdr.away` (`style.css:355-358`): never toggled in `index.html` or `script.js`.
- `.doorway:hover ~ .pool` (`style.css:1085-1087`): never matches DOM (`.pool` is inside `.doorway`, not a sibling).

**Unused CSS Custom Properties (`style.css`):**
- `--ink` (`style.css:14, 62`)
- `--subtle` (`style.css:16, 64`)
- `--accent-from` (`style.css:21, 69`)
- `--accent-to` (`style.css:22, 70`)
- `--hero-from` (`style.css:23, 71`)
- `--hero-mid` (`style.css:24, 72`)
- `--hero-to` (`style.css:25, 73`)
- `--shadow` (`style.css:31, 79`)
- `--cord-shadow` (`style.css:32, 80`)
- `--e-line` (`style.css:51`)
- `--e-snap` (`style.css:54`)
- `--door-dk` (set inline on all 4 door `<li>` elements at `index.html:199, 220, 241, 262`, never referenced in `style.css` or `script.js`).
- `--o` (read at `style.css:969, 978, 1078`, never set anywhere).

**Dead JavaScript / Unused HTML Attributes:**
- `header.classList.add('scrolled')` / `.remove('scrolled')` (`script.js:999-1007`): no CSS rule styles `.hdr.scrolled`.
- `data-ch="0..3"` (`index.html:603, 621, 637, 653`): never read in `script.js` (uses array `idx` instead).
- `#contactService` (`index.html:960-966`): never read on form submission (`script.js:875-902`).
- Footer `[data-door]` attributes (`index.html:823-826`): never bound by `script.js:558`.
- `cx`, `cy` local variables in `initAbilityCard()` (`script.js:781`): unnecessarily declared outside the handler (only used inside `pointermove`).
- `window.__cordWake` / `window.__redrawTunnel` global hooks (`script.js:49-50, 454, 704`): pollutes `window` instead of internal module references (and `__redrawTunnel` triggers the duplicate-loop bug).
- Minor note on `index.html:19-27`: dark-mode restoration script duplicates `getMode()` in `script.js:29-35` (intentional for FOUC prevention, keep in sync).

---

## Factual Mismatch Risks vs `assets/resume.pdf`

Significant contradictions exist between the live portfolio copy (`index.html`) and the downloadable resume linked on the same page (`assets/resume.pdf` via `index.html:160, 813`). Recruiters downloading the CV will immediately notice these discrepancies:

| Area | Portfolio (`index.html`) | Resume (`assets/resume.pdf`) | Risk / Action |
|------|-------------------------|------------------------------|---------------|
| **Education dates & school** | `2024 — 2026`, `BE Computer Science Engineering`, `Bangalore, India` (`index.html:637-643`) | `Sep 2024 – Sep 2028`, `East Point College of Engineering and Technology, Bengaluru — affiliated with Visvesvaraya Technological University (VTU)` | **Critical:** Implies 2-year degree / already graduating 2026 instead of 2028; omits college/university. Reconcile dates & add institution. |
| **FlyRank AI internship start date** | `July 2026 — Present` (`index.html:590, 603-604`) | `June 2026 – Present \| Remote, India` | **High:** 1-month start-date mismatch. Align both. |
| **CodeAlpha internship** | `C Programming Intern` at `CodeAlpha`, `July 2026` (`index.html:621-634`) | **Not listed** in Experience | **High:** Verify whether CodeAlpha belongs on both or should be removed from portfolio. |
| **FlyRank AI Capstone project** | **Image Relevance AI System** — `PostgreSQL, pgvector, Redis, Docker, Python, Vector Search` (`index.html:320-375`) | **Usage Metering & Billing Engine** (`Node.js, Express, Prisma, PostgreSQL, Stripe`) & **Compliant Web Scraper** (`Node.js, Axios, Cheerio, robots-parser, Winston`) | **Critical:** Completely different flagship capstone and tech stack. Neither `pgvector` nor `Redis` appears in `assets/resume.pdf`. Verify which capstone is accurate and keep both consistent. |
| **Missing resume projects on portfolio** | Absent | **Usage Metering & Billing Engine**, **Compliant Web Scraper**, **Smart Travel Recommendation System** (Flask/DP-based AI), **Student Database Management System** (MERN) | **High:** Strong resume projects (including Stripe webhook/idempotency schema review & 50-page RAG scraper) are completely missing from the portfolio. |
| **Portfolio projects absent from resume** | **Realtime Price Comparison** (`index.html:445-497`), **Realtime Color Identifier** (`index.html:509-560`) | **Not listed** | **Medium:** Ensure GitHub repos are public and match descriptions; optionally add best ones to resume. |
| **Task Management REST API scope** | Claims JWT auth, RBAC, rate limiting, PostgreSQL (`index.html:392-399`) | Lists `Node.js, Express, Swagger`, routing, request handling, database integration (no JWT/RBAC/rate-limiting/PostgreSQL claim) | **Medium:** Verify `todo-api` repo actually implements JWT, RBAC, rate limiting, and PostgreSQL. |
| **Certifications** | `Anthropic Academy`, `FlyRank AI` ("Backend AI Engineering Training & Certifications"), `HackerRank Frontend Developer` (`index.html:744-769`) | **Oracle Cloud Infrastructure 2025 Certified AI Foundations Associate**, `Anthropic Academy – AI Fluency: Framework & Foundations`, `Anthropic Academy – Claude 101`, `HackerRank – Frontend Developer (React)` (NO FlyRank AI cert) | **Critical:** Portfolio **omits** the Oracle Cloud 2025 AI cert and adds an unlisted FlyRank AI certification. Align both. |
| **Skills mismatch** | Lists `pgvector`, `Redis`, `Vector Embeddings`, `Microservices`, `Linux` (`index.html:702-735, 921`) — **absent** from resume | Lists `C++`, `Prisma`, `Pandas`, `NumPy`, `OpenCV`, `dotenv`, `Winston`, `Stripe`, `Axios`, `Cheerio`, `robots-parser`, `Flask`, `MERN`, `RAG pipeline data prep` — **absent** from `#skills` | **High:** Audit actual proficiency and sync skill lists across site, `#holo` card, and resume. |
| **LinkedIn URL slug** | `https://www.linkedin.com/in/yuvanharshaj-34505a331` (`index.html:845`) | `linkedin.com/in/yuvanharshaj` | **Medium:** Verify which URL is canonical and active; update the other. |
| **Headline / role title** | `Backend Web Developer & AI Engineering Intern` (`index.html:6, 10, 128`) | `Backend AI Engineer — Node.js · Express · REST APIs · PostgreSQL · Postman API` | **Low–Medium:** Align positioning (and `Bangalore` vs `Bengaluru` spelling). |
| **Hardcoded mockup metrics & ability ratings** | `"LIVE SIMULATION"`, `"HTTP 200 OK"`, `"UPDATED REALTIME"`, `"FPS: 60"` with specific numbers (`0.9482`, `11.4 ms`, `99.1%`, `14ms`, `$249.00`/`$204.18`, `62 ms`, `99.8%` at `index.html:346-556`); `#holo` bars `95%/90%/92%/94%` (`index.html:890-906`) | No such benchmark numbers claimed in resume | **Medium:** Label code mockups clearly as illustrative examples (not live benchmarks) so claims cannot be challenged in interviews. |
| **Reply-time SLA promise** | `"reply within a few hours"` (`index.html:786`) & `"Replies within 5 hours"` (`index.html:854`) | Not stated | **Low:** Confirm SLA is realistic or soften wording. |
| **Unverified external links & PII exposure** | 4 GitHub repo links (`index.html:334, 402, 458, 522`) and LinkedIn (`index.html:845`) unverified in static audit | `assets/resume.pdf` exposes phone `+91 9535814455` and email `yuvanharshaj@gmail.com` publicly via download link (`index.html:160, 813`) | **Low (Privacy/Link hygiene):** Verify all external URLs return HTTP 200; confirm intentional public exposure of phone number in `assets/resume.pdf`. |

---

## Security & Robustness Notes

- **Missing Subresource Integrity / CSP:** `index.html:15` loads Google Fonts CSS externally with no Content-Security-Policy header/meta tag (minor for a static portfolio).
- **Clipboard Fallback Behavior:** `script.js:834-836` navigates to `mailto:` if `navigator.clipboard.writeText` fails or is denied (e.g., non-HTTPS `file://` or older browsers), instead of attempting fallback copy or showing a manual-copy message.
- **No Automated Verification:** No package manifest, HTML/CSS/JS linter, link checker, or accessibility audit script exists in the workspace to catch regressions.

---

*Concerns audit: 2026-12-30*
