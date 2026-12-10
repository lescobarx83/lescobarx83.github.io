# GEMINI.md — Portfolio Engineering Rules & Single Source of Truth

This file defines the permanent architectural, factual, design, and quality rules for `lescobarx83.github.io`. All future AI agent sessions must strictly adhere to this specification.

## 1. Role & Objective
- **Target Audience:** Technical recruiters, Staff/Principal Engineers, and Hiring Managers evaluating candidates for **AI/ML Engineer**, **Database/Data Engineer**, and **ICT Systems Architect** roles.
- **5-Second Rule:** Immediately communicate who Leonardo is, what he builds/operates, and the quantifiable evidence of his work.
- **Language:** Default language is **English (`en`)** with a complete, persistent **EN / ES** toggle (`localStorage` + `lang` attribute update). Every string must be translated without mixing languages within a locale.
- **Protected Directories:** Do **NOT** modify `/arenai/` or `/arenai/Demo/dist/` unless explicitly requested; link to them cleanly from the main portfolio.

## 2. Permitted Facts (Single Source of Truth — Never Invent Data)
Only the following verified facts may appear as claims on the portfolio. If any additional data is needed, insert an explicit `TODO(Leonardo): ...` placeholder.

- **Identity & Contact:**
  - **Name:** Leonardo Josué Escobar Solís
  - **Location:** Alajuela, Costa Rica
  - **Email:** `lescobar2004@gmail.com` (must be obfuscated against scrapers in HTML/JS; no phone number on public pages)
  - **GitHub:** `https://github.com/lescobarx83` (`lescobarx83`)
  - **LinkedIn:** `https://www.linkedin.com/in/leonardo-escobar-a4441a228`
- **Experience — Huawei Technologies:**
  - **ICT Infrastructure, Architecture & Software (A&S) / OSS Systems Engineer** (`Jan 2026 – Present`)
  - **Data Analytics & Service Assurance Engineer** (`Apr 2025 – Jan 2026`)
  - **A&S Engineering Intern** (`Apr 2024 – Apr 2025`)
  - **Quantifiable Impact (redacted for client confidentiality):**
    - Administers **~5 high-availability (HA) Oracle clusters**, **3 GaussDB clusters**, and **2 PostgreSQL clusters** (~10 HA clusters total) supporting nearly all core network traffic.
    - Manages **hundreds of terabytes (TB)** across the distributed GaussDB clusters.
    - Maintains **~100% service-level availability (SLA) with zero SLA penalties** under his direct operational responsibility.
    - Operates **Apache Spark** pipelines processing a mirrored copy of network traffic for analytics and service assurance.
- **Experience — Ministerio de Educación Pública (MEP), Costa Rica (`2023`):**
  - Data Consultant: normalized the national institutional agreements inventory, built a business intelligence pipeline in **Power BI**, and authored the migration strategy from spreadsheet workflows to **SQL / PostgreSQL**.
- **Education (Use Exact Degree Titles Always):**
  - **Master of Information Technology with emphasis in Project Management** — ULACIT (`2026 – 2027`, in progress)
  - **B.Sc. Computer Engineering** (Graduated with Honors / *Cum Laude*) — ULACIT (`2021 – 2024`)
- **Awards & Global Recognition:**
  - **3rd Place Worldwide** — Huawei ICT Competition Global Final, Computing Track (9th Edition)
  - **Global Semifinalist** — Huawei ICT Innovation Competition (10th Edition) with **ArenAI**
- **Featured Project — ArenAI:**
  - Adaptive EdTech platform featuring Socratic AI tutoring, real-time 1v1 academic battles (`Socket.IO`), built with **React 19 + Ionic 8 + Capacitor 7**, **Node.js + Express + TypeScript** backend, and **MySQL 8 / openGauss** relational schema.
  - Standalone self-contained demo deployed at `/arenai/Demo/dist/` and architectural audit at `/arenai/`. Recognized before the Ministry of Public Education (MEP) of Costa Rica.
- **Technical Stack:**
  - **Databases & Big Data:** Oracle SQL, PostgreSQL, GaussDB / openGauss, MySQL 8, Apache Spark, Power BI
  - **Systems & Cloud Infrastructure:** openEuler / EulerOS / RHEL, Kunpeng ARM64, Docker, Huawei Cloud (ECS, VPC, OBS, EVS), Google Cloud (Cloud Run, Cloud SQL, Cloud Storage)
  - **AI & Software Engineering:** Python (Flask), Node.js / TypeScript, React 19, Ionic 8, Capacitor 7, Gemini API, Ollama, Qwen, Gemma
  - **Human Languages:** Spanish (Native), English (Advanced — C1)
- **Secondary Collapsible Homelab Section ("Lab"):**
  - Hardware: Jonsbo N4 Micro-ATX NAS, AMD Ryzen 7 5700G (8C/16T), ASUS B550M, 32 GB DDR4, Agiler 600W SFX, 12.5 TB storage (500 GB SATA SSD + 4 TB HDD + 8 TB HDD).
  - **Operational (`Completed`):** Physical NAS assembly, storage layout, and **Proxmox VE** hypervisor deployment.
  - **Planned (`In Roadmap`):** Ollama LXC/container integration, distributed inference pipeline with AMD Radeon RX 7800 XT workstation, and local RAG dataset mounts on the 8 TB / 4 TB arrays. (Exclude video game hosting.)

## 3. Credibility, Design & Engineering Standards
- **Banned Elements:** No "ACTIVE TESTBED" banners, no decorative terminal tickers, no fake YAML config blocks, no fake interactive shell, no `⌘K` command palette, no unverified model version claims, no public demo passwords on the main page, and no empty marketing buzzwords ("mission-critical", "frontier", "cybernetic").
- **Design System:** CSS custom properties for color, typography, spacing, and surfaces; automatic `prefers-color-scheme` support plus manual Light/Dark toggle; max 2 self-hosted `.woff2` font families (`font-display: swap`); `<= 70ch` reading measure; strict WCAG AA/AAA contrast; respects `prefers-reduced-motion`.
- **Resilience & Performance:** Static `data/publications.json` with progressive enhancement (essential content rendered in HTML without requiring JS); total home page weight `< 500 KB`; dedicated `@media print` stylesheet producing a clean 2-page CV + downloadable `Leonardo-Escobar-CV.pdf`.
- **Archive Policy:** Never delete legacy files or content without archiving a copy in `docs/archive/`.

