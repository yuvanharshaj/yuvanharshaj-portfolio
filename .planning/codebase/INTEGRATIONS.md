# External Integrations

**Analysis Date:** 2026-12-30

## APIs & External Services

**Typography / CDN:**
- Google Fonts (`Onest`, weights `300`–`900`) — Loaded in `index.html:13-15`
  - Preconnect: `https://fonts.googleapis.com` and `https://fonts.gstatic.com` (`crossorigin`)
  - Stylesheet: `https://fonts.googleapis.com/css2?family=Onest:wght@300;400;500;600;700;800;900&display=swap`
  - Auth: None (public CDN)

**Social & Portfolio Links (Outbound Anchors Only, No SDK/API):**
- GitHub profile — `https://github.com/yuvanharshaj` (`index.html:844`, `target="_blank" rel="noopener noreferrer"`)
- LinkedIn profile — `https://www.linkedin.com/in/yuvanharshaj-34505a331` (`index.html:845`, `target="_blank" rel="noopener noreferrer"`)
- GitHub project repositories (`target="_blank" rel="noopener noreferrer"`):
  - `https://github.com/yuvanharshaj/flyrank-capstone-imagerelevance` (`index.html:334`)
  - `https://github.com/yuvanharshaj/todo-api` (`index.html:402`)
  - `https://github.com/yuvanharshaj/realtime-price-comparison` (`index.html:458`)
  - `https://github.com/yuvanharshaj/Realtime-Color-Identifier` (`index.html:522`)

**Client-Side Communication & Download:**
- Direct email link — `mailto:yuvanharshaj@gmail.com` (`index.html:846`)
- Clipboard email copy — `#copyEmailBtn` copies `yuvanharshaj@gmail.com` via `navigator.clipboard.writeText`, displaying `#copyTip` toast for 2.2s and falling back to `window.location.href = 'mailto:...'` (`script.js:817-838`)
- Contact inquiry modal (`#contactForm`) — No server request; validates name/email/message client-side and redirects to `mailto:yuvanharshaj@gmail.com?subject=...&body=...` (`script.js:874-902`). Note: `#contactService` dropdown (`index.html:958`) is collected in markup but not appended to the composed `mailto:` body
- Static resume download — `assets/resume.pdf` served locally with `download="Yuvan_Harshaj_Resume.pdf"` in hero (`index.html:164`) and footer (`index.html:813`)

**Runtime Network Calls:**
- None (`fetch`, `XMLHttpRequest`, and `WebSocket` are not used in `script.js` or `index.html`)

## Data Storage

**Databases:**
- None (static site; project cards, skills, timeline chapters, and certifications are hardcoded in `index.html`)

**Client-Side Persistence:**
- `localStorage` key `'yuvan-mode'` — Stores `'light'` or `'dark'` theme preference (`index.html:22`, `script.js:27-50`)

**File Storage:**
- Local repository assets only (`assets/profile.jpg`, `assets/resume.pdf`)

**Caching:**
- None configured (no Service Worker, manifest, or custom HTTP cache header config)

## Authentication & Identity

**Auth Provider:**
- None (fully public static portfolio; no login, sessions, or protected routes)

## Monitoring & Observability

**Error Tracking:**
- None (no Sentry or equivalent)

**Analytics:**
- None (no Google Analytics, Plausible, Umami, or PostHog)

**Logs:**
- None (no console logging or remote log shipping)

## CI/CD & Deployment

**Hosting:**
- Not configured in repository (no `vercel.json`, `netlify.toml`, `CNAME`, `Dockerfile`, or GitHub Pages workflow)

**CI Pipeline:**
- None (no `.github/workflows/` or other CI configuration files)

## Environment Configuration

**Required env vars:**
- None

**Secrets location:**
- None (no `.env*` files, API keys, or credentials exist in the repository)

## Webhooks & Callbacks

**Incoming:**
- None

**Outgoing:**
- None

## Missing / Unconfigured Backend & Platform Integrations

- **Contact Form Backend:** `#contactForm` (`index.html:944-977`, `script.js:874-902`) relies on `mailto:` redirection rather than a server endpoint or form service (e.g., Formspree, Web3Forms, EmailJS, or serverless API), so users without a configured mail client cannot submit directly. It also omits the selected `#contactService` value from the email body.
- **No Analytics or Monitoring:** No privacy-friendly analytics, uptime check, or client error reporting is wired up.
- **No SEO / Social Preview Metadata:** `index.html` lacks Open Graph (`og:*`), Twitter Card tags, canonical URL, `robots.txt`, `sitemap.xml`, and a favicon (`<link rel="icon">`).
- **No Deployment / CI Automation:** No hosting config or CI workflow for automated lint, validation, link checking, or deployment.
- **No Automated Resume Sync / CMS:** Resume (`assets/resume.pdf`) and portfolio content (projects, timeline, skills, certs) are manually maintained inside the repo.
- **Mocked Project Previews:** Terminal/API/analytics/OpenCV cards inside `#projects` (`index.html:345-560`) display hardcoded HTML snippets rather than live API responses or interactive embeds.

---

*Integration audit: 2026-12-30*
