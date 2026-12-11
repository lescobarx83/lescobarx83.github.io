# Profile Sync & Growth Playbook (`GitHub`, `LinkedIn`, Custom Domain & Analytics)

This guide keeps your external profiles, pinned repositories, optional custom domain, and cookieless analytics aligned 1:1 with the single source of truth in [GEMINI.md](../GEMINI.md).

---

## 1. GitHub Profile README (`github.com/lescobarx83/lescobarx83`)

Create a public repository named `lescobarx83/lescobarx83` and paste the following `README.md`:

```markdown
### Leonardo Josué Escobar Solís
**AI, Database & Infrastructure Engineer** · Alajuela, Costa Rica · [Portfolio](https://lescobarx83.github.io/) · [LinkedIn](https://www.linkedin.com/in/leonardo-escobar-a4441a228)

At **Huawei Technologies**, I administer high-availability relational and distributed database clusters, **Apache Spark** analytics pipelines, and hybrid cloud infrastructure supporting core network operations.

- **Production Scale:** ~5 Oracle HA clusters, 3 GaussDB clusters (hundreds of TB), and 2 PostgreSQL HA clusters (~10 HA clusters total) + Apache Spark processing a mirrored copy of network traffic.
- **Reliability:** ~100% SLA with zero financial penalties under direct operational responsibility.
- **Recognition:** 3rd Place Worldwide at the **Huawei ICT Competition Global Final** (Computing Track, 9th Ed.) and Global Semifinalist at the **Huawei ICT Innovation Competition** (10th Ed.) with **ArenAI**.
- **Education (ULACIT):** *Master of Information Technology with emphasis in Project Management* (2026–2027, in progress) · *B.Sc. Computer Engineering*, Graduated with Honors (2021–2024).

#### Direct Role Views & Resumes
- [AI / ML Engineer View](https://lescobarx83.github.io/?focus=ai)
- [Data & DB Engineer View](https://lescobarx83.github.io/?focus=data)
- [ICT Systems Architect View](https://lescobarx83.github.io/?focus=infra)
- [Download CV (EN)](https://lescobarx83.github.io/Leonardo-Escobar-CV.pdf) · [Descargar CV (ES)](https://lescobarx83.github.io/Leonardo-Escobar-CV-ES.pdf) · [ArenAI Standalone Demo](https://lescobarx83.github.io/arenai/Demo/dist/)
```

### Pinned Repositories Checklist (3–4 Pinned Repos)
1. Pin `lescobarx83.github.io` (this portfolio + ArenAI standalone showcase).
2. Pin your primary ArenAI source repository (if public) with a clear architecture README linking to `https://lescobarx83.github.io/arenai/`.
3. Pin 1–2 focused repositories showcasing database/SQL diagnostics, Apache Spark/Python tooling, or your Ollama/RAG homelab setup once published.

---

## 2. LinkedIn Alignment (`www.linkedin.com/in/leonardo-escobar-a4441a228`)

### Recommended Headline
`AI, Database & Infrastructure Engineer | Oracle, GaussDB, PostgreSQL HA & Apache Spark @ Huawei | 3rd Worldwide Huawei ICT Competition`

### About / Extracto (English)
> ICT Infrastructure, Architecture & Software (A&S) / OSS Systems Engineer at Huawei Technologies with experience across high-availability database administration, real-time network data processing, and applied AI systems.
>
> **Production Impact:**
> • Administer ~5 Oracle HA clusters, 3 distributed GaussDB clusters (hundreds of TB), and 2 PostgreSQL HA clusters (~10 HA clusters total) supporting nearly all core network traffic.
> • Maintain ~100% SLA with zero penalties under direct operational responsibility.
> • Operate Apache Spark pipelines processing a mirrored copy of network traffic for service assurance.
>
> **Featured Project & Recognition:**
> • 3rd Place Worldwide — Huawei ICT Competition Global Final, Computing Track (9th Ed.).
> • Global Semifinalist — Huawei ICT Innovation Competition (10th Ed.) as lead architect of ArenAI (React 19, Ionic 8, Capacitor 7, Node.js/TypeScript, Socket.IO, MySQL 8/openGauss, Gemini API & Ollama).
>
> Portfolio & CV: https://lescobarx83.github.io/

### Acerca de (Español)
> Ingeniero de Infraestructura TIC, Arquitectura y Software (A&S) / Sistemas OSS en Huawei Technologies, enfocado en bases de datos de alta disponibilidad, analítica de tráfico de red e ingeniería de IA aplicada.
>
> **Impacto en Producción:**
> • Administración de ~5 clústeres HA de Oracle, 3 clústeres distribuidos de GaussDB (cientos de TB) y 2 clústeres de PostgreSQL (~10 clústeres HA en total) soportando casi todo el tráfico de la red.
> • Cumplimiento de SLA cercano al 100% con cero multas bajo mi responsabilidad directa.
> • Operación de pipelines en Apache Spark sobre copia del tráfico de red para aseguramiento de calidad.
>
> **Reconocimientos y Proyecto Destacado:**
> • 3.º Lugar Mundial — Final Global de Huawei ICT Competition, Computing Track (9.ª Ed.).
> • Semifinalista Global — Huawei ICT Innovation Competition (10.ª Ed.) con ArenAI.
>
> Portafolio y CV: https://lescobarx83.github.io/?lang=es

---

## 3. Optional Custom Domain (GitHub Pages `CNAME`)

If you later purchase a personal domain (e.g., `leonardoescobar.dev`):
1. Add a `CNAME` file in the repository root containing only your domain name.
2. Configure DNS at your registrar:
   - `A` records for `@`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - `CNAME` record for `www`: `lescobarx83.github.io`
3. Enable **Enforce HTTPS** in GitHub Repository Settings → Pages, then update `canonical`, `og:url`, `sitemap.xml`, and `robots.txt`.

---

## 4. Optional Cookieless Analytics (Cloudflare Web Analytics or Umami)

Because `index.html` enforces a strict Content Security Policy (`script-src 'self'; connect-src 'self'`), when you enable cookieless analytics:
- **Cloudflare Web Analytics:** Add `https://static.cloudflareinsights.com` to `script-src` and `https://cloudflareinsights.com` to `connect-src` in the CSP `<meta>` tag, then include their `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "YOUR_REAL_TOKEN"}'></script>`.
- **Umami (self-hosted or Cloud):** Add your Umami script origin to `script-src` and `connect-src` in the CSP `<meta>` tag.
