# Changelog

All notable updates to Tahir Asif Ansari's Cyber Security & DFIR portfolio (`tahir.sec`) are tracked here by version.

Format follows [Semantic Versioning](https://semver.org/): `MAJOR.MINOR.PATCH`
- **MAJOR**: Full redesign or architecture change
- **MINOR**: New sections, features, or CMS capabilities
- **PATCH**: Fixes, copy edits, SEO tweaks, or mobile polish

---

## [1.5.1] - 2026-12-27
### Changed
- Updated `CASE-04` and GitHub Dashboard (`#github`) fallback cards to link directly to `tahir-sec-portfolio` (replacing archived `Portfolio---V1`) and showcase `wedding-manager-pwa`.
- Synced static repository count (`17` public / `15` original / `2` forked) and detected language distribution (`HTML (4)`, `JavaScript (2)`, `CSS (1)`), plus `og:description`.
- Synced `package.json` version with `VERSION` (`1.5.1`).
### Added
- `LICENSE` (MIT), `SECURITY.md` responsible disclosure policy, `.github/workflows/ci.yml` syntax/version verification workflow, and `.github/dependabot.yml`.

---

## [1.5.0] - 2026-12-27
### Added
- **GDG Mumbai** (full chapter name, joined `07 Dec 2026`) and **NVIDIA Developer Group — Member** across:
  - Top Hero kicker & 4-column balanced Hero highlight strip (`Community: GDG Mumbai · NVIDIA`)
  - Profile (`#about`) community stamp badges
  - **Honors & Community** (`#credentials`, count synced to `05`)
  - JSON-LD `Person.memberOf` structured data
- Dedicated `VERSION`, `CHANGELOG.md`, `README.md`, and `firebase-applet-config.example.json` for clean version-tracked GitHub sync (zero API keys or Google Cloud credentials committed).

---

## [1.4.0] - 2026-12-27
### Added
- **06.A // Latest Published Posts** (`#published-posts-wrap`): visible card grid for published blog posts with cover image, tag, date, excerpt, and `Read Post` toggle.
- **06.B // Pinned on X — Sticky Dispatches** (`#dispatches`): tactile 3-card scroll-stacking paper note deck featuring:
  - `PIN-01`: Cryptography Foundations (`Day 1/28 · @LoLHS_`)
  - `PIN-02`: Zero-day Remediation concept
  - `PIN-03`: More Threads on X (`@TahirAnsar69826`)
### Changed
- Upgraded public CMS loader (`public-cms.js`) to direct Firestore REST query (faster load, no heavy SDK/WebChannel hang on the public homepage).
- Switched `body` `overflow-x` to `clip` so `position: sticky` works reliably on desktop and mobile.
- Hardened owner-only guards in `admin.js` and updated `admin.html` sign-in copy (`OWNER ACCESS ONLY · LOCKED`).
- Reduced CSS/JS `Cache-Control` TTL in `server.js` to `max-age=60, must-revalidate` and added `?v=` cache-busting queries.

---

## [1.3.0] - 2026-12-27
### Added
- Optional full-stack CMS studio (`/admin`) with Express server (`server.js`), owner-locked authentication (`admin.html`, `admin.css`, `admin.js`), schema blueprint (`firebase-blueprint.json`), and hardened security rules (`firestore.rules`).
- In-browser WebP image compression for blog covers, event photos, and certificates.
- Free custom domain mapping support (`.cloud.run`).

---

## [1.2.0] - 2026-12-26
### Added
- Native SEO suite: `robots.txt`, `sitemap.xml`, `site.webmanifest`, `assets/og-preview.jpg`, Open Graph/Twitter cards, JSON-LD (`Person`, `WebSite`, `ProfilePage`), Google Site Verification meta tag, and Netlify `_headers` CSP config.
- Auto-synced Credentials & Events summary strip (`#count-certs`, `#count-honors`, `#count-event-certs`, `#count-events`).
- Live GitHub dashboard (`#github`) hydrated from `@thetahiransari` REST API with 10-minute `sessionStorage` cache and static fallback.

---

## [1.1.0] - 2026-12-26
### Added
- Filterable **Conferences & Community Events** log (16 events across Security & Infra, Dev/AI/Data, Industry & Edu).
- Lazy-loaded certificate preview modal (`assets/cert-geis-2026.webp`).
- Full mobile audit (`360×740` & `390×844`): zero horizontal overflow, opaque navbar, scrollable drawer, `44px+` touch targets.

---

## [1.0.0] - 2026-12-26
### Added
- Initial **Forensic Case Dossier** portfolio design (`index.html`, `styles.css`, `script.js`).
- Optimized WebP portraits (`assets/hero.webp`, `assets/about.webp`, `assets/niche.webp`).
- Sections: Hero, Profile, Case Files, DFIR Lab & Stack, Academic Snapshot, Short Field Notes accordion, Credentials & Honors, Direction, Contact.

---

## Future Release Template
```markdown
## [1.6.0] - YYYY-MM-DD
### Added
- ...
### Changed
- ...
### Fixed
- ...
```
