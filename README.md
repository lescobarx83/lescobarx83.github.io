# Leonardo Josué Escobar Solís — Engineering Portfolio

Professional portfolio published at [lescobarx83.github.io](https://lescobarx83.github.io/), designed for technical recruiters and hiring managers across **AI/ML Engineering**, **Database & Data Engineering**, and **ICT Systems Architecture** roles.

## Profile Summary

- **Current Role:** ICT Infrastructure, Architecture & Software (A&S) / OSS Systems Engineer at **Huawei Technologies** (`Jan 2026 – Present`; previously Data Analytics & Service Assurance Engineer `Apr 2025 – Jan 2026`, A&S Engineering Intern `Apr 2024 – Apr 2025`).
- **Production Impact:** Administers **~5 Oracle HA clusters**, **3 GaussDB distributed clusters** (totaling **hundreds of TB**), and **2 PostgreSQL HA clusters** (~10 HA clusters total) supporting nearly all core network traffic, maintaining **~100% service-level availability (SLA) with zero SLA penalties** under direct operational responsibility, alongside **Apache Spark** pipelines processing a mirrored copy of network traffic.
- **Previous Consulting (`2023`):** Data Consultant at **Ministerio de Educación Pública (MEP), Costa Rica** — normalized the national institutional agreements inventory, built a **Power BI** business intelligence pipeline, and authored the migration strategy from spreadsheet workflows to **SQL / PostgreSQL**.
- **Featured Project — ArenAI:** Adaptive EdTech platform combining guided Socratic AI tutoring (`Gemini API`, local `Ollama` with `Qwen` and `Gemma`) and real-time 1v1 multiplayer academic battles (`Socket.IO`, `React 19`, `Ionic 8`, `Capacitor 7`, `Node.js/Express/TypeScript`, `MySQL 8 / openGauss`).
  - **Standalone Browser Demo:** [`/arenai/Demo/dist/`](./arenai/Demo/dist/)
  - **Technical Architecture & Audit:** [`/arenai/`](./arenai/)
- **International Honors:**
  - **3rd Place Worldwide**, Huawei ICT Competition Global Final — Computing Track (9th Edition).
  - **Global Semifinalist**, Huawei ICT Innovation Competition (10th Edition) with **ArenAI**.
- **Academic Background (ULACIT):**
  - *Master of Information Technology with emphasis in Project Management* (`2026 – 2027`, in progress).
  - *B.Sc. Computer Engineering* (`2021 – 2024`, graduated with honors / *Cum Laude*).

---

## Repository Structure

```text
├── .github/
│   └── workflows/
│       └── ci.yml                  # CI workflow: html-validate, taste lint, link check, Playwright E2E + axe-core, secret scan
├── index.html                      # Semantic HTML5 portfolio (EN default + ES toggle, Light/Dark, ?focus= role filter, 2-page @media print CV)
├── Leonardo-Escobar-CV.pdf         # Generated 2-page English PDF CV rendered from index.html print styles
├── Leonardo-Escobar-CV-ES.pdf      # Generated 2-page Spanish PDF CV rendered from index.html?lang=es print styles
├── assets/
│   ├── portfolio.js                # Progressive enhancement: EN/ES i18n, Light/Dark theme, HA filter, ?focus=ai|data|infra, dynamic CV sync, obfuscated email
│   ├── fonts/                      # Self-hosted Latin subset WOFF2 fonts (Inter & JetBrains Mono)
│   ├── fig-*.avif / .webp          # Responsive architectural diagrams & summary plates
│   ├── arenai-mascot.avif / .webp  # ArenAI showcase illustration
│   ├── arenai-banner.svg / avatar.svg
│   ├── icon-192.png / icon-512.png / apple-touch-icon.png
│   └── og-image.png                # 1200x630 Open Graph / social preview card
├── data/
│   ├── publications.json           # Bilingual static manifest of technical manuscripts (replaces legacy Drive proxy)
│   └── articles.json               # Original publication records
├── arenai/                         # Standalone ArenAI technical showcase & interactive app (/arenai/Demo/dist/)
├── docs/
│   ├── audit-before.md / .json     # Baseline Lighthouse, axe-core, HTML validation & visual audit
│   ├── audit-after.md / .json      # Post-redesign verification report & before/after metrics comparison
│   ├── screenshots/                # Automated Playwright screenshots across 375, 768, 1024, and 1440 px
│   └── archive/                    # Archived pre-redesign assets (google-apps-script.before.js, notes.before/, cv.before/, *.before.*)
├── scripts/
│   ├── run-audit.mjs               # Playwright E2E + axe-core matrix (--e2e) & full Lighthouse, HTML validation, weight & link audit runner
│   ├── generate-cv-pdf.mjs         # Automated 2-page bilingual Letter PDF generator (EN + ES) from index.html
│   ├── generate-assets.mjs         # Reproducible SVG/AVIF/WebP asset and icon pipeline
│   └── sync-drive.js               # Offline Drive publication sync utility
├── GEMINI.md                       # Single-source-of-truth rules, factual guardrails, and QA standards
├── package.json                    # Standardized QA, PDF generation, linting, and link-checking scripts
├── package-lock.json               # Locked devDependencies
├── favicon.svg                     # Root vector favicon
├── robots.txt                      # Search engine crawler directives
├── sitemap.xml                     # Canonical sitemap
└── site.webmanifest                # Web app manifest
```

---

## Quality Assurance & Verification Commands

All quality gates run locally with zero external runtime dependencies shipped to production:

```bash
# 1. Validate HTML5 markup
npm run validate:html

# 2. Regenerate bilingual 2-page executive CV PDFs (EN + ES)
npm run pdf

# 3. Run full QA gate (Lighthouse Mobile & Desktop, @axe-core/playwright matrix, E2E, < 500 KB budget, links & console)
npm run audit

# 4. Run static design, typography & anti-slop lint
npm run lint:taste

# 5. Run self-contained local HTTP internal link check across index.html and arenai/index.html
npm run check:links

# 6. Run CI-equivalent fast verification suite (validate:html, lint:taste, check:links, and run-audit.mjs after --e2e)
npm test

# 7. Format source files with Prettier
npm run format
```
