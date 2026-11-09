# Baseline Portfolio Audit (`/docs/audit-before.md`)

**Date:** 2026-11-09  
**Commit / Tag Audited:** `pre-redesign` (`bef9a4a`)  
**Target File:** `index.html` (`356,599 bytes` monolithic document)

---

## 1. Lighthouse Scores (Before Redesign)

| Metric / Category | Mobile (`375×812`) | Desktop (`1440×900`) | Target Criterion | Status |
| :--- | :---: | :---: | :---: | :---: |
| **Performance** | **71** | **52** | `>= 95` | ❌ FAIL |
| **Accessibility** | **88** | **88** | `100` | ❌ FAIL |
| **Best Practices** | **96** | **96** | `>= 95` | ✅ PASS |
| **SEO** | **100** | **100** | `100` | ✅ PASS |
| **First Contentful Paint (FCP)** | `4.2 s` | `4.1 s` | `< 1.2 s` | ❌ FAIL |
| **Largest Contentful Paint (LCP)** | `5.1 s` | `4.5 s` | `< 1.8 s` | ❌ FAIL |
| **Total Blocking Time (TBT)** | `0 ms` | `0 ms` | `0 ms` | ✅ PASS |
| **Cumulative Layout Shift (CLS)** | `0` | `0.161` | `< 0.05` | ❌ FAIL (Desktop) |

---

## 2. Accessibility Audit (`@axe-core/playwright`)

**Total Rule Violations:** `6` categories affecting **144 DOM nodes** (**1 Critical**, **3 Serious**, **2 Moderate**).

| Rule ID | Impact | Affected Nodes | Description & Root Cause |
| :--- | :---: | :---: | :--- |
| `aria-required-children` | **Critical** | `3` | Elements with `role="tablist"` / ARIA roles missing required child roles. |
| `color-contrast` | **Serious** | `8` | Low foreground/background contrast ratios (e.g., `3.9:1` on muted slate labels over `#060911`). |
| `link-in-text-block` | **Serious** | `1` | Links inside prose distinguished solely by color without underline or sufficient contrast. |
| `role-img-alt` | **Serious** | `94` | External `<ion-icon>` web components inject `[role="img"]` shadow nodes without accessible labels or `aria-hidden="true"`. |
| `landmark-one-main` | **Moderate** | `1` | Document lacks a `<main>` landmark wrapping primary content. |
| `region` | **Moderate** | `37` | 37 content blocks sit outside semantic HTML5 landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`). |

---

## 3. HTML Validation (`html-validate`) & Console Errors

- **HTML Validation Errors:** `146 errors`, `0 warnings`
  - `void-style`: Self-closing `<meta />` and `<link />` tags instead of standard HTML5 void tags.
  - `no-raw-characters`: Unescaped `&` characters in `<title>` and navigation links.
  - `long-title`: `<title>` exceeds 70 characters.
  - `no-implicit-button-type`: `<button>` elements missing explicit `type="button"`.
  - `no-inline-style`: Extensive inline `style="..."` attributes throughout the markup.
  - `unique-landmark`: Multiple `<nav>` landmarks lacking unique `aria-label` attributes.
- **Browser Console Errors (`9` errors at load):**
  - `Access to fetch at 'https://unpkg.com/ionicons@7.1.0/dist/ionicons/svg/...' blocked by CORS policy` (`Failed to load resource: net::ERR_FAILED`).
- **Broken Internal Links:** `0` broken local links, but the **Google Drive Research Hub** displays `"0 documentos / Cargando..."` when dynamic fetch fails or before hydration.

---

## 4. Design, Typography & Credibility Audit (`inspect.mjs` & `lint.mjs`)

- **Source Lint (`lint.mjs`):** `303 FAIL`, `112 WARN`
- **Real-Browser Visual Inspection (`inspect.mjs`):** `20 FAIL`, `10 WARN`
  - **Credibility Issues:**
    1. Top warning banner `"BANCO DE PRUEBAS ACTIVO"` undermines confidence for recruiters.
    2. Decorative NOC status ticker, fake YAML configuration block, fake interactive terminal shell, and `⌘K` command palette add visual noise without recruiter value.
    3. Unverified model names (`Gemini 3.8 Flash`, `Gemini 4 Argon`) and simulated "LIVE" telemetry counters presented alongside factual metrics.
    4. Public demo credentials (`admin`, `student`, `professor`) exposed on the main portfolio page.
    5. Public phone number exposed in the contact section.
    6. Homelab section mixes completed Proxmox hardware with planned roadmap items (Ollama/RAG) and mentions recreational video game hosting.
  - **Visual & Layout Issues:**
    1. 16 different font sizes in use (`11px` to `86px`); 192 text blocks smaller than `13px`; body text set at `14.4px`.
    2. 3 external Google Font families (`Inter`, `JetBrains Mono`, `Space Grotesk` / `Syne`) blocking initial render.
    3. Asymmetric margins (`24px` left vs. `103px` right at `390px` mobile width) and horizontal overflow on mobile.
    4. With `prefers-reduced-motion: reduce`, 7 text blocks on the first screen remain invisible (`opacity: 0`).

---

## 5. Baseline Screenshots Captured
Saved in `docs/screenshots/before/` and `.taste-skill/before/`:
- `docs/screenshots/before/viewport-375.png` & `full-375.png`
- `docs/screenshots/before/viewport-768.png` & `full-768.png`
- `docs/screenshots/before/viewport-1024.png` & `full-1024.png`
- `docs/screenshots/before/viewport-1440.png` & `full-1440.png`

