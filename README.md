# Leonardo Josué Escobar Solís — Engineering Portfolio

Professional portfolio published at [lescobarx83.github.io](https://lescobarx83.github.io/), designed for technical recruiters and hiring managers across **AI/ML Engineering**, **Database & Data Engineering**, and **ICT Systems Architecture** roles.

## Profile Summary

- **Current Role:** ICT Infrastructure, Architecture & Software (A&S) / OSS Systems Engineer at **Huawei Technologies** (`Jan 2026 – Present`; previously Data Analytics & Service Assurance Engineer `Apr 2025 – Jan 2026`, A&S Engineering Intern `Apr 2024 – Apr 2025`).
- **Production Impact:** Administers **~5 Oracle HA clusters**, **3 GaussDB distributed clusters** (totaling **hundreds of TB**), and **2 PostgreSQL HA clusters** (~10 HA clusters total) supporting nearly all core network traffic, maintaining **~100% SLA with zero financial penalties** under direct responsibility, alongside **Apache Spark** pipelines processing a mirrored copy of network traffic.
- **Featured Project — ArenAI:** Adaptive EdTech platform combining guided Socratic AI tutoring (`Gemini API`, local `Ollama` with `Qwen` and `Gemma`) and real-time 1v1 multiplayer academic battles (`Socket.IO`, `React 19`, `Ionic 8`, `Capacitor 7`, `Node.js/Express/TypeScript`, `MySQL 8 / openGauss`).
  - **Standalone Browser Demo:** [`/arenai/Demo/dist/`](./arenai/Demo/dist/)
  - **Technical Architecture & Audit:** [`/arenai/`](./arenai/)
- **International Honors:**
  - **3rd Place Worldwide**, Huawei ICT Competition Global Final — Computing Track (9th Edition, Shenzhen).
  - **Global Semifinalist**, Huawei ICT Innovation Competition (10th Edition) with **ArenAI**.
- **Academic Background (ULACIT):**
  - *Master of Information Technology with emphasis in Project Management* (`2026 – 2027`, in progress).
  - *B.Sc. Computer Engineering* (`2021 – 2024`, graduated with honors).

---

## Repository Structure

```text
├── index.html                  # Semantic HTML5 portfolio (EN default + complete ES toggle, Light/Dark, 2-page @media print CV)
├── Leonardo-Escobar-CV.pdf     # Generated 2-page PDF CV rendered directly from index.html print styles
├── assets/
│   ├── portfolio.js            # Progressive enhancement: persistent EN/ES i18n, Light/Dark theme, HA table filter, obfuscated email
│   ├── fonts/                  # Self-hosted Latin subset WOFF2 fonts (Inter & JetBrains Mono)
│   ├── fig-*.avif / .webp      # Responsive architectural diagrams & summary plates
│   └── og-image.png            # 1200x630 Open Graph / social preview card
├── data/
│   ├── publications.json       # Bilingual static manifest of technical manuscripts (replaces legacy Drive proxy)
│   └── articles.json           # Original publication records
├── arenai/                     # Standalone ArenAI technical showcase & interactive app (/arenai/Demo/dist/)
├── docs/
│   ├── audit-before.md         # Baseline Lighthouse, axe-core, HTML validation & visual audit
│   ├── audit-after.md          # Post-redesign verification report & before/after metrics comparison
│   ├── screenshots/            # Automated Playwright screenshots across 375, 768, 1024, and 1440 px
│   └── archive/                # Archived pre-redesign files (preserved under the anti-loss rule)
├── scripts/
│   ├── run-audit.mjs           # End-to-end Lighthouse, axe-core, html-validate, broken-link & console audit runner
│   ├── generate-assets.mjs     # Reproducible SVG/AVIF/WebP asset and icon pipeline
│   └── generate-cv-pdf.mjs     # Automated 2-page Letter PDF generator from index.html
├── GEMINI.md                   # Single-source-of-truth rules, factual guardrails, and QA standards
├── robots.txt                  # Search engine crawler directives
├── sitemap.xml                 # Canonical sitemap
└── site.webmanifest            # Web app manifest
```

---

## Quality Assurance & Verification Commands

All quality gates run locally with zero external runtime dependencies shipped to production:

```bash
# 1. Run full Lighthouse (Mobile & Desktop), @axe-core/playwright, HTML validation, and link/console audit
node scripts/run-audit.mjs after

# 2. Regenerate the 2-page executive CV PDF from index.html @media print styles
node scripts/generate-cv-pdf.mjs

# 3. Run static anti-slop & typography/layout inspection
node .agents/skills/design-taste-frontend/scripts/lint.mjs index.html assets/portfolio.js
node .agents/skills/design-taste-frontend/scripts/inspect.mjs index.html --out .taste-skill/after
```
