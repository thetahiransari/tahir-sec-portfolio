# tahir.sec — Cyber Security & DFIR Portfolio

Forensic Case Dossier portfolio of **Tahir Asif Ansari** — B.Sc. IT '26 graduate, Cyber Security & DFIR enthusiast, **GDG Mumbai** Member, and **NVIDIA Developer Group** Member.

- **Current Version:** `1.5.1` (see [`VERSION`](./VERSION) and [`CHANGELOG.md`](./CHANGELOG.md))
- **Design System:** Matte Ink (`#0b0b0c`), Warm Paper (`#f5f0e8`), Deep Crimson (`#8e1b21`), Blush Rose (`#f19bc2`)

## Features
- Responsive **Forensic Case Dossier** layout (`360px` mobile to desktop)
- Hero highlight strip with **GDG Mumbai · NVIDIA** community credentials
- Live GitHub dashboard (`@thetahiransari`) with static fallback
- **06.A // Latest Published Posts** grid + **06.B // Pinned on X** sticky-stacking paper note deck
- Filterable 16-event log with lazy-loaded certificate modal
- Optional owner-locked `/admin` studio for blog posts & events
- Native SEO (`robots.txt`, `sitemap.xml`, `site.webmanifest`, Open Graph, JSON-LD)

## Security Note (No Secrets in Git)
API keys, Google Cloud project IDs, `.firebaserc`, `firebase-applet-config.json`, and owner credentials are intentionally **excluded** via `.gitignore`.

To connect your own Firebase/Firestore backend locally:
1. Copy `firebase-applet-config.example.json` → `firebase-applet-config.json` and fill in your values.
2. Replace `OWNER_EMAIL_HERE@example.com` in `firebase-client.js` and `firestore.rules` with your verified owner email.
3. Never commit `firebase-applet-config.json` or `.firebaserc` to GitHub.

## Run Locally
```bash
npm install
npm start
```
Static-only hosting (e.g., Netlify) works directly with `index.html`, `styles.css`, `script.js`, `_headers`, `robots.txt`, `sitemap.xml`, `site.webmanifest`, and `assets/`.

## Versioning Workflow
Whenever the portfolio is upgraded:
1. Bump [`VERSION`](./VERSION) (`MAJOR.MINOR.PATCH`).
2. Add the matching release notes section in [`CHANGELOG.md`](./CHANGELOG.md).
3. Commit and tag the release:
   ```bash
   git add -A
   git commit -m "chore(release): vX.Y.Z — short summary"
   git tag vX.Y.Z
   git push origin main --tags
   ```
