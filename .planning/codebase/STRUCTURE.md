# Codebase Structure

**Analysis Date:** 2026-12-30

## Directory Layout

```text
YUVAN-PORTFOLIO-VS-code/
├── .vscode/
│   └── settings.json      # Live Server port config (5501)
├── assets/
│   ├── profile.jpg        # Portrait photo (8,592 bytes) used in hero & ability card
│   └── resume.pdf         # Downloadable CV (313,091 bytes)
├── index.html             # Single-page markup, inline theme script (1,008 lines)
├── style.css              # Design tokens, layout, 3D styles, modals (2,347 lines)
└── script.js              # All interactive modules & physics loops (1,009 lines)
```

> Note: `.planning/codebase/` holds generated GSD analysis docs (not runtime code).

## File Roles

| File | Size / Lines | Role |
|------|--------------|------|
| `index.html` | 43,985 B / 1,008 lines | Semantic document structure, SEO/theme metadata, Google Fonts link, inline dark-mode bootstrap, all 6 page sections, 3 modal/drawer dialogs |
| `style.css` | 47,490 B / 2,347 lines | CSS custom properties (light & dark), base reset, responsive breakpoints, 3D fluted doors, sticky card deck, canvas clock tunnel chrome, glassmorphism modals |
| `script.js` | 33,188 B / 1,009 lines | Vanilla ES6 interaction engine inside one root `'use strict'` IIFE (13 numbered sections) |
| `assets/profile.jpg` | 8,592 B | Hero portrait (`.fig__img`) and holographic ability card front photo (`.hc__front-photo img`) |
| `assets/resume.pdf` | 313,091 B | Linked via `download="Yuvan_Harshaj_Resume.pdf"` in hero (`index.html:164`) and footer (`index.html:813`) |
| `.vscode/settings.json` | 42 B / 3 lines | Sets `"liveServer.settings.port": 5501` |

## HTML Section Map (`index.html`)

| Lines | Element / ID | Purpose |
|-------|--------------|---------|
| `1–28` | `<head>` | Meta tags, `Onest` Google Font, `style.css`, inline `yuvan-mode` theme restoration |
| `32–56` | `#loader` | Preloader overlay with 6 floating pills (`--k`, `--c`, `--t`, `--dir`) and counter HUD |
| `58–62` | `#cord` | Fixed Verlet pull-cord canvas and accessible switch button (`#cordHit`) |
| `64–102` | `#header` | Fixed floating nav pill, IST clock chip, `[F]` fullscreen chip, mobile menu button |
| `106–180` | `#home` | Hero section, 3D portrait trigger (`#fig`), desk-calendar flipper (`#calWord`), CTAs, bottom bar |
| `182–288` | `#works` | 4-column 3D fluted-glass doors wall (`backend`, `ai`, `cloud`, `tools`) + `#doorCursor` |
| `290–568` | `#projects` | Category filter bar + `#projectStack` sticky deck (4 project `<article class="card">` items with IDE/Swagger/HUD mockups) |
| `570–672` | `#about` | Sticky left clock panel (`#storyCanvas`, rolling digits `#dg0`–`#dg3`, meter) + 4 `.ch` timeline chapters |
| `674–777` | `#skills` | Dual grid: 4 `.skill-card` groups + 3 `.cert-card` entries |
| `779–873` | `#contact` | Signature dark footer (`.sf`), copy-email pill, 4 link columns, wordmark, bottom bar |
| `875–935` | `#holo` | 3D holographic ability card dialog (front photo/stats, back bio/core stack) |
| `937–982` | `#modal` | Contact inquiry dialog (`#contactForm` → `mailto:`) |
| `984–1005` | `#navm` | Fullscreen mobile navigation drawer |
| `1007` | `<script>` | Loads `script.js` |

## CSS Section Map (`style.css`)

| Lines | Section | Key Selectors / Breakpoints |
|-------|---------|-----------------------------|
| `8–56` | Core Design Tokens (`:root`) | `--background`, `--foreground`, `--card`, `--glass`, `--font`, `--nav-h`, `--container-shell`, `--e-spring` |
| `57–88` | Dark Theme | `html[data-mode="dark"]` token overrides |
| `89–167` | Global Reset & Base | `*, html, body, ::selection, .sr-only, .shell` (`min-width: 768px`) |
| `168–292` | Preloader | `.loader`, `.loader.loaded`, `.ld__stack`, `.ld__pill`, `@keyframes ldPillDrift`, `.ld__hud`, `.ld__bar` |
| `293–341` | Verlet Physics Pull Cord | `.cord`, `.cord__cv`, `.cord__hit`, `.cord.dragging`, `.cord.away` |
| `342–479` | Floating Pill Header | `.hdr`, `.hdr.away`, `.nav`, `.chip`, `.clock`, `.menu-btn` (`max-width: 1024px`, `640px`) |
| `480–833` | Hero Section | `.hero`, `.hero__stage`, `.fig`, `.eyebrow`, `.h1`, `.cal`, `.ctas`, `.pill*`, `.hero__bar` (`max-width: 900px`, `640px`) |
| `834–1131` | 3D Doors Wall | `.doors`, `.doors__row`, `.unit`, `.doorway`, `.casing`, `.room`, `.spill`, `.door`, `.door__flute`, `.plate`, `.handle`, `.pool`, `.door-cursor` (`max-width: 900px`, `520px`) |
| `1132–1395` | Projects Stacking Deck | `.projects-section`, `.filter-bar`, `.filter-btn`, `.stack`, `.card`, `.card.flip`, `.card__visual`, `.frame__*`, `.code-*`, `.metric-grid` (`min-width: 960px`) |
| `1396–1628` | "My Story" Timeline | `.story`, `.story__pin`, `.story__clock`, `.story__bg`, `.story__yr`, `.dg`, `.dg__c`, `.story__meter`, `.story__list`, `.ch`, `.ch.on` (`min-width: 1024px`) |
| `1629–1747` | Skills & Certifications | `.skills-cert-section`, `.dual-grid`, `.skills-cards`, `.skill-card`, `.cert-cards`, `.cert-card`, `.cert-badge` (`min-width: 960px`) |
| `1748–1970` | Signature Contact Footer | `.sf`, `.sf__eye`, `.sf__h`, `.sf__cta`, `.sf__email-pill`, `.sf__copy-tip`, `.sf__ghost`, `.sf__cols`, `.sf__word`, `.sf__bot` |
| `1971–2141` | 3D Ability Card Modal | `.holo`, `.holo.active`, `.holo__card-wrap`, `.hc`, `.hc.flipped`, `.hc__face`, `.hc__foil`, `.hc__stats`, `.holo__close` |
| `2142–2269` | Contact Inquiry Modal | `.modal`, `.modal.active`, `.modal__panel`, `.modal__close`, `.mhead`, `.mform`, `.form-group`, `.form-status` |
| `2270–2347` | Mobile Drawer Navigation | `.navm`, `.navm.active`, `.navm__top`, `.navm__nav`, `.navm__bot` |

## JS Module Map (`script.js`)

Single root `'use strict'` IIFE (`script.js:16-1009`) exposing `root`, `isReduced`, `canHover`:

| Lines | Section | Module / Function | Global Hooks / Key Listeners |
|-------|---------|-------------------|------------------------------|
| `25–60` | 1. Theme Management | `getMode`, `setMode`, `toggleMode` | Calls `window.__redrawTunnel`, `window.__cordWake`; writes `localStorage['yuvan-mode']` |
| `62–94` | 2. Preloader Animation | `updateLoader` (inline `if`) | `requestAnimationFrame` (`1400ms`), removes `#loader` |
| `96–491` | 3. Verlet Physics Pull Cord | `initPullCord()` IIFE | Sets `window.__cordWake`; `pointerdown`/`keydown` on `#cordHit`; `window` `pointermove`/`pointerup`/`resize` |
| `493–520` | 4. Bangalore Live Clock | `tickClock()` | `setInterval(tickClock, 1000)` |
| `522–549` | 5. Hero Desk Calendar Flipper | `initCalFlipper()` IIFE | `setInterval(..., 2800)` rotating 5 titles |
| `551–596` | 6. 3D Doors & Magnetic Cursor | `initDoors()` IIFE | `pointermove` on `#works`; `pointerenter`/`pointerleave`/`click` on `.doorway` |
| `598–627` | 7. Projects Category Filter | `initProjectsFilter()` IIFE | `click` on `.filter-btn` |
| `629–736` | 8. Story Tunnel & Year Ticker | `initStory()` IIFE | Sets `window.__redrawTunnel`; `resize`, `scroll` (`checkActiveChapter`), rAF `renderTunnel` |
| `738–812` | 9. 3D Holographic Ability Card | `initAbilityCard()` IIFE | `click` on `#holoOpen`, `#fig`, `#holoClose`, `#holo`, `#hc`; `keydown` on `#hc`; `pointermove`/`pointerleave` on `.holo__card-wrap`; `window` `deviceorientation` |
| `814–839` | 10. Copy Email Pill | `initCopyEmail()` IIFE | `click` on `#copyEmailBtn` → `navigator.clipboard.writeText` with `mailto:` fallback |
| `841–950` | 11. Contact Modal & Mobile Drawer | `initModals()` IIFE | `click` on `[data-contact]`, `#modalClose`, `#modal`, `#menuBtn`, `#navmClose`, `#navm button/a`; `submit` on `#contactForm`; global `Escape` `keydown` |
| `953–983` | 12. Fullscreen Shortcut | `initFullscreen()` IIFE | `click` on `#fsToggle`; global `f`/`F` `keydown` (ignored inside form controls) |
| `985–1007` | 13. Smooth Nav & Header Scroll | Inline top-level listeners | `click` on `[data-go]`; `window` `scroll` toggling `.scrolled` on `#header` |

## Key Element IDs

| Group | IDs |
|-------|-----|
| Layout / Sections | `main`, `header`, `home`, `works`, `projects`, `about`, `skills`, `contact` |
| Preloader | `loader`, `ldCount`, `ldBar` |
| Pull Cord | `cord`, `cordCanvas`, `cordHit` |
| Header Controls | `fsToggle`, `menuBtn` |
| Hero | `fig`, `holoOpen`, `cal`, `calWord` |
| Doors | `doorsTitle`, `doorCursor` |
| Projects | `projectsTitle`, `projectStack` |
| Story Timeline | `storyCanvas`, `storyTitle`, `dg0`, `dg1`, `dg2`, `dg3`, `storyWhen`, `storyCount`, `storyBar`, `storyList` |
| Skills / Footer | `skillsTitle`, `sfTitle`, `copyEmailBtn`, `copyEmailText`, `copyTip`, `fYear` |
| Ability Card Modal | `holo`, `hc`, `holoClose` |
| Contact Modal | `modal`, `modalClose`, `modalTitle`, `contactForm`, `contactName`, `contactEmail`, `contactService`, `contactMessage`, `formStatus` |
| Mobile Drawer | `navm`, `navmClose` |

## Key Data Attributes

| Attribute | Values / Format | Purpose | Locations |
|-----------|-----------------|---------|-----------|
| `data-mode` | `"light"` \| `"dark"` | Active theme state on `<html>` | `index.html:2`, `script.js:36` |
| `data-go` | `"home"` \| `"works"` \| `"projects"` \| `"about"` \| `"skills"` | Smooth-scroll target section ID | Nav, hero CTA/scroll bar, footer, `#navm` |
| `data-contact` | Boolean attribute (no value) | Opens `#modal` contact inquiry dialog | Header, hero CTA, project cards, footer, `#navm` |
| `data-door` | `"backend"` \| `"ai"` \| `"cloud"` \| `"tools"` | Door category mapping to project filter | `.doorway` (`index.html:200–263`); footer buttons (`index.html:823–826`, currently unwired) |
| `data-filter` | `"all"` \| `"ai"` \| `"backend"` \| `"cloud"` \| `"tools"` | Category filter button trigger | `.filter-btn` (`index.html:300–304`) |
| `data-category` | Space-separated tags (e.g. `"ai cloud"`) | Project card filter membership | `#projectStack .card` (`index.html:312–501`) |
| `data-y` | 4-digit year string (`"2026"`, `"2024"`, `"2023"`) | Drives `#dg0`–`#dg3` `--d` CSS offsets | `.ch` (`index.html:603–653`) |
| `data-when` | Label string (e.g. `"July 2026 — Present"`) | Updates `#storyWhen` text on scroll | `.ch` (`index.html:603–653`) |
| `data-ch` | `"0"`–`"3"` | Chapter index marker | `.ch` (`index.html:603–653`) |
| `data-time`, `data-date`, `data-dshort` | Boolean attributes (no value) | Targets populated by `tickClock()` every `1000ms` | Header clock chip (`index.html:82–85`) |

## Naming Conventions

- **Files:** Flat lowercase (`index.html`, `style.css`, `script.js`, `assets/profile.jpg`, `assets/resume.pdf`).
- **CSS classes:** Short BEM-like names (`block__element`, `block--modifier`), e.g., `.ld__pill`, `.pill--dark`, `.hc__face`.
- **Element IDs:** `camelCase` (`cordCanvas`, `copyEmailBtn`, `contactForm`, `projectStack`).
- **CSS custom properties:** `--kebab-case` for tokens and `--short` for inline component params (`--i`, `--d`, `--o`, `--k`, `--c`, `--t`).
- **JS functions:** `camelCase` (`initPullCord`, `setYearDigits`, `checkActiveChapter`); internal module hooks prefixed with `window.__`.

## Where to Add New Code

- **New page section:** Add `<section id="...">` in `index.html`, a matching section block in `style.css` (and nav button with `data-go="..."` in `#header` and `#navm`).
- **New project card:** Duplicate `<article class="card" data-category="..." style="--i:N">` inside `#projectStack` (`index.html:309`) with matching category slugs; no JS change required.
- **New project category / door:** Add `<li class="unit">` with `data-door="<slug>"` in `#works`, `<button class="filter-btn" data-filter="<slug>">` in `#projects`, and tag relevant cards via `data-category`.
- **New interactive module:** Add a numbered self-contained IIFE inside the root closure in `script.js`, reusing `root`, `isReduced`, `canHover`.
- **New theme tokens:** Define both `:root` (`style.css:9`) and `html[data-mode="dark"]` (`style.css:58`).
- **New static assets:** Place in `assets/` and reference via relative path `assets/<filename>`.

## Special Directories

- `.vscode/`: Editor config (`settings.json` for Live Server port `5501`); committed, not generated.
- `assets/`: Static binary media (`profile.jpg`, `resume.pdf`); committed, not generated.
- `.planning/codebase/`: GSD codebase mapping docs generated during `/gsd-map-codebase`.

---

*Structure analysis: 2026-12-30*
