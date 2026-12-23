# Archive of Pre-Redesign Portfolio Assets (`pre-redesign`)

All legacy files from the initial NOC-themed portfolio have been preserved here before removing dead code from the root directory:

| Archived File | Original Path | Reason for Archival & Relocation |
|---|---|---|
| `index.before.html` | `/index.html` | Replaced by the executive bilingual (EN/ES) semantic HTML5 portfolio in `/index.html`. |
| `style.before.css` | `/style.css` | Replaced by token-based Light/Dark/Print CSS inlined into `/index.html` for zero render-blocking requests. |
| `script.before.js` | `/script.js` | Contained decorative NOC terminal animations (`Math.random()` telemetry, typewriter effects) and legacy DOM handlers. Replaced by `/assets/portfolio.js`. |
| `drive-sync.before.js` | `/drive-sync.js` | Relied on a local Node.js proxy server (`/api/sync-drive`) incompatible with static GitHub Pages hosting. Replaced by static manifest `/data/publications.json` and server-free HTML in `#research`. |
| `papers-data.before.js` | `/papers-data.js` | Legacy global script wrapper for articles. Replaced by bilingual static manifest `/data/publications.json`. |
| `README.before.md` | `/README.md` | Legacy README containing a decorative terminal prompt and an unverified homelab section. Replaced by updated `/README.md`. |
| `cv.before/` | `/cv/` | Legacy static CV template (`cv/cv.html`, `cv/cv.css`) that contained an exposed phone number and unverified metrics. Replaced by the unified `@media print` 2-page CV stylesheet in `/index.html` and generated `/Leonardo-Escobar-CV.pdf`. |
| `google-apps-script.before.js` | `/google-apps-script.js` | Legacy Google Apps Script Web App (`doGet`) bridge for dynamic Drive JSON sync referenced by `drive-sync.js`. Replaced by the static bilingual manifest `/data/publications.json`. |
| `notes.before/` | `/notes/` | Legacy Spanish-only NOC "Notas Técnicas" hub (`index.html`, `script.js`, `style.css`) with Google Fonts/Ionicons CDNs, broken links to `/cv/index.html` and `/papers-data.js`, decorative terminal, and unverified metrics. Replaced by `/index.html#research` and `/data/publications.json`. |
| `sync-drive.before-r2.js` | `/scripts/sync-drive.js` | Pre-R2 Drive sync script using public `embeddedfolderview` scraping and plain-text (`format=txt`) export that flattened tables/lists into `<br><br>` and crashed on empty folders. Replaced by dual-mode (`gdrive` CLI + HTTP fallback) HTML-first `scripts/sync-drive.js`. |
