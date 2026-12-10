import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const rootDir = process.cwd();
const assetsDir = path.join(rootDir, 'assets');
const fontsDir = path.join(assetsDir, 'fonts');
fs.mkdirSync(fontsDir, { recursive: true });

// 1. Ensure self-hosted Latin subset woff2 fonts exist
const fontSources = [
  {
    name: 'inter-latin.woff2',
    url: 'https://fonts.gstatic.com/s/inter/v18/UcCo3FwrK3iLTcviYwY.woff2'
  },
  {
    name: 'jetbrains-mono-latin.woff2',
    url: 'https://fonts.gstatic.com/s/jetbrainsmono/v20/tDbv2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8yKwBNntkaToggR7BYRbKPxDcwg.woff2'
  }
];

for (const font of fontSources) {
  const dest = path.join(fontsDir, font.name);
  if (!fs.existsSync(dest)) {
    const res = await fetch(font.url);
    if (!res.ok) throw new Error(`Failed to fetch ${font.url}: ${res.status}`);
    fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
  }
}

// 2. Generate clean favicon.svg & PNG icons (192x192, 512x512, 180x180)
const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect width="64" height="64" rx="12" fill="#0f5449"/>
  <path d="M18 16h8v24h14v8H18V16zm24 0h4v8h-4v-8zm0 12h4v20h-4V28z" fill="#f6f5f1"/>
</svg>`;
fs.writeFileSync(path.join(rootDir, 'favicon.svg'), faviconSvg);

await sharp(Buffer.from(faviconSvg)).resize(192, 192).png().toFile(path.join(assetsDir, 'icon-192.png'));
await sharp(Buffer.from(faviconSvg)).resize(512, 512).png().toFile(path.join(assetsDir, 'icon-512.png'));
await sharp(Buffer.from(faviconSvg)).resize(180, 180).png().toFile(path.join(assetsDir, 'apple-touch-icon.png'));

// 3. Generate Open Graph card (1200x630)
const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#111615"/>
  <rect x="64" y="64" width="1072" height="502" rx="16" fill="#171f1d"/>
  <rect x="64" y="64" width="10" height="502" fill="#148573"/>
  <text x="116" y="160" fill="#89a8a1" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="600">LEONARDO JOSUÉ ESCOBAR SOLÍS · ALAJUELA, COSTA RICA</text>
  <text x="116" y="245" fill="#f3f4f2" font-family="system-ui, -apple-system, sans-serif" font-size="56" font-weight="800">AI, Database &amp; Infrastructure</text>
  <text x="116" y="315" fill="#f3f4f2" font-family="system-ui, -apple-system, sans-serif" font-size="56" font-weight="800">Engineer</text>
  <text x="116" y="385" fill="#b7c4c0" font-family="system-ui, -apple-system, sans-serif" font-size="26" font-weight="400">Operating ~10 high-availability database clusters across hundreds of TB at Huawei.</text>
  <g transform="translate(116, 440)">
    <rect x="0" y="0" width="280" height="72" rx="8" fill="#1e2926"/>
    <text x="24" y="32" fill="#5ce1ca" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="700">3rd Worldwide</text>
    <text x="24" y="56" fill="#9fb0ab" font-family="system-ui, -apple-system, sans-serif" font-size="16">Huawei ICT Global Final</text>

    <rect x="304" y="0" width="280" height="72" rx="8" fill="#1e2926"/>
    <text x="328" y="32" fill="#5ce1ca" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="700">~100% SLA</text>
    <text x="328" y="56" fill="#9fb0ab" font-family="system-ui, -apple-system, sans-serif" font-size="16">Zero penalties in production</text>

    <rect x="608" y="0" width="360" height="72" rx="8" fill="#1e2926"/>
    <text x="632" y="32" fill="#5ce1ca" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="700">10 HA Clusters · 100s of TB</text>
    <text x="632" y="56" fill="#9fb0ab" font-family="system-ui, -apple-system, sans-serif" font-size="16">Oracle · GaussDB · PostgreSQL · Spark</text>
  </g>
</svg>`;
await sharp(Buffer.from(ogSvg)).png({ compressionLevel: 9 }).toFile(path.join(assetsDir, 'og-image.png'));

// 4. Generate 4 high-resolution AVIF & WebP architectural plates (for <picture> with width/height & lazy loading)
async function buildPlate(filenameBase, svgString, width = 720, height = 440) {
  const buf = Buffer.from(svgString);
  await sharp(buf).resize(width, height).webp({ quality: 88 }).toFile(path.join(assetsDir, `${filenameBase}.webp`));
  await sharp(buf).resize(width, height).avif({ quality: 78 }).toFile(path.join(assetsDir, `${filenameBase}.avif`));
}

// Plate 1: High-Availability Database Topology (~5 Oracle, 3 GaussDB, 2 PostgreSQL + Spark)
await buildPlate('fig-ha-topology', `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="440" viewBox="0 0 720 440">
  <rect width="720" height="440" fill="#141d1b"/>
  <rect x="28" y="28" width="664" height="384" rx="8" fill="#1b2623"/>
  <text x="52" y="68" fill="#5ce1ca" font-family="system-ui, sans-serif" font-size="18" font-weight="700">PRODUCTION HIGH-AVAILABILITY TOPOLOGY · HUAWEI OSS/A&amp;S</text>
  <text x="52" y="94" fill="#a9bab5" font-family="system-ui, sans-serif" font-size="14">~10 HA Clusters · Hundreds of TB · ~100% SLA Compliance</text>
  <g transform="translate(52, 122)">
    <rect x="0" y="0" width="192" height="128" rx="6" fill="#23312d"/>
    <text x="20" y="34" fill="#f3f4f2" font-family="system-ui, sans-serif" font-size="20" font-weight="700">~5 Oracle HA</text>
    <text x="20" y="60" fill="#9fb0ab" font-family="system-ui, sans-serif" font-size="13">Active-Active / Failover</text>
    <text x="20" y="84" fill="#5ce1ca" font-family="system-ui, sans-serif" font-size="13" font-weight="600">Core OSS Transactions</text>
    <rect x="20" y="100" width="152" height="8" rx="4" fill="#148573"/>

    <rect x="212" y="0" width="192" height="128" rx="6" fill="#23312d"/>
    <text x="232" y="34" fill="#f3f4f2" font-family="system-ui, sans-serif" font-size="20" font-weight="700">3 GaussDB HA</text>
    <text x="232" y="60" fill="#9fb0ab" font-family="system-ui, sans-serif" font-size="13">Distributed Multi-Node</text>
    <text x="232" y="84" fill="#5ce1ca" font-family="system-ui, sans-serif" font-size="13" font-weight="600">Hundreds of TB Scale</text>
    <rect x="232" y="100" width="152" height="8" rx="4" fill="#148573"/>

    <rect x="424" y="0" width="192" height="128" rx="6" fill="#23312d"/>
    <text x="444" y="34" fill="#f3f4f2" font-family="system-ui, sans-serif" font-size="20" font-weight="700">2 PostgreSQL HA</text>
    <text x="444" y="60" fill="#9fb0ab" font-family="system-ui, sans-serif" font-size="13">Replicated Clusters</text>
    <text x="444" y="84" fill="#5ce1ca" font-family="system-ui, sans-serif" font-size="13" font-weight="600">Service Metadata</text>
    <rect x="444" y="100" width="152" height="8" rx="4" fill="#148573"/>
  </g>
  <g transform="translate(52, 272)">
    <rect x="0" y="0" width="616" height="108" rx="6" fill="#23312d"/>
    <text x="24" y="36" fill="#f3f4f2" font-family="system-ui, sans-serif" font-size="18" font-weight="700">Apache Spark Mirrored Network Traffic Pipeline</text>
    <text x="24" y="64" fill="#a9bab5" font-family="system-ui, sans-serif" font-size="14">Processes a mirrored copy of core network traffic on openEuler / EulerOS / RHEL (Kunpeng ARM64)</text>
    <text x="24" y="88" fill="#5ce1ca" font-family="system-ui, sans-serif" font-size="13" font-weight="600">Service Assurance · Anomaly Detection · Zero SLA Penalties</text>
  </g>
</svg>`);

// Plate 2: ArenAI Architecture & Real-Time Socratic Loop
await buildPlate('fig-arenai-architecture', `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="440" viewBox="0 0 720 440">
  <rect width="720" height="440" fill="#14241b"/>
  <rect x="28" y="28" width="664" height="384" rx="8" fill="#1b3226"/>
  <text x="52" y="68" fill="#f4a261" font-family="system-ui, sans-serif" font-size="18" font-weight="700">ARENAI · ADAPTIVE EDTECH &amp; REAL-TIME 1V1 ARCHITECTURE</text>
  <text x="52" y="94" fill="#d8e6de" font-family="system-ui, sans-serif" font-size="14">React 19 + Ionic 8 + Capacitor 7 · Node.js + Express + Socket.IO · MySQL 8 / openGauss</text>
  <g transform="translate(52, 124)">
    <rect x="0" y="0" width="184" height="248" rx="6" fill="#234031"/>
    <text x="20" y="36" fill="#ffffff" font-family="system-ui, sans-serif" font-size="17" font-weight="700">Client SPA / Mobile</text>
    <text x="20" y="64" fill="#b8d0c3" font-family="system-ui, sans-serif" font-size="13">React 19 + Ionic 8</text>
    <text x="20" y="88" fill="#b8d0c3" font-family="system-ui, sans-serif" font-size="13">Capacitor 7 Hybrid</text>
    <text x="20" y="112" fill="#b8d0c3" font-family="system-ui, sans-serif" font-size="13">7 Dynamic Palettes</text>
    <text x="20" y="136" fill="#b8d0c3" font-family="system-ui, sans-serif" font-size="13">Cognitive Quiz (&gt;=25%)</text>
    <text x="20" y="160" fill="#f4a261" font-family="system-ui, sans-serif" font-size="13" font-weight="600">Standalone /Demo/dist</text>

    <rect x="216" y="0" width="184" height="248" rx="6" fill="#234031"/>
    <text x="236" y="36" fill="#ffffff" font-family="system-ui, sans-serif" font-size="17" font-weight="700">Backend &amp; Sockets</text>
    <text x="236" y="64" fill="#b8d0c3" font-family="system-ui, sans-serif" font-size="13">Node.js + Express + TS</text>
    <text x="236" y="88" fill="#b8d0c3" font-family="system-ui, sans-serif" font-size="13">Socket.IO 1v1 Rooms</text>
    <text x="236" y="112" fill="#b8d0c3" font-family="system-ui, sans-serif" font-size="13">8s Sudden Death Timer</text>
    <text x="236" y="136" fill="#b8d0c3" font-family="system-ui, sans-serif" font-size="13">JWT + bcryptjs + Zod</text>
    <text x="236" y="160" fill="#f4a261" font-family="system-ui, sans-serif" font-size="13" font-weight="600">Race-Condition Safe</text>

    <rect x="432" y="0" width="184" height="248" rx="6" fill="#234031"/>
    <text x="452" y="36" fill="#ffffff" font-family="system-ui, sans-serif" font-size="17" font-weight="700">AI &amp; Persistence</text>
    <text x="452" y="64" fill="#b8d0c3" font-family="system-ui, sans-serif" font-size="13">Gemini API &amp; Ollama</text>
    <text x="452" y="88" fill="#b8d0c3" font-family="system-ui, sans-serif" font-size="13">Qwen &amp; Gemma Models</text>
    <text x="452" y="112" fill="#b8d0c3" font-family="system-ui, sans-serif" font-size="13">Socratic System Prompts</text>
    <text x="452" y="136" fill="#b8d0c3" font-family="system-ui, sans-serif" font-size="13">MySQL 8 / openGauss</text>
    <text x="452" y="160" fill="#f4a261" font-family="system-ui, sans-serif" font-size="13" font-weight="600">18+ Normalized Entities</text>
  </g>
</svg>`);

// Plate 3: Kunpeng ARM64 & Hybrid Cloud Stack
await buildPlate('fig-stack-layers', `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="440" viewBox="0 0 720 440">
  <rect width="720" height="440" fill="#151921"/>
  <rect x="28" y="28" width="664" height="384" rx="8" fill="#1c222d"/>
  <text x="52" y="68" fill="#7dd3fc" font-family="system-ui, sans-serif" font-size="18" font-weight="700">LAYERED INFRASTRUCTURE, DATA &amp; AI STACK</text>
  <text x="52" y="94" fill="#b0bac9" font-family="system-ui, sans-serif" font-size="14">Enterprise Linux · Distributed Databases · Hybrid Cloud · Local &amp; Cloud LLM Orchestration</text>
  <g transform="translate(52, 118)">
    <rect x="0" y="0" width="616" height="60" rx="6" fill="#252d3b"/>
    <text x="20" y="26" fill="#f8fafc" font-family="system-ui, sans-serif" font-size="15" font-weight="700">Layer 4 · AI &amp; Application Services</text>
    <text x="20" y="46" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="13">Gemini API · Ollama (Qwen, Gemma) · Python (Flask) · Node.js / TypeScript · React 19 + Ionic 8</text>

    <rect x="0" y="72" width="616" height="60" rx="6" fill="#252d3b"/>
    <text x="20" y="98" fill="#f8fafc" font-family="system-ui, sans-serif" font-size="15" font-weight="700">Layer 3 · Distributed Data &amp; Analytics</text>
    <text x="20" y="118" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="13">Oracle SQL HA · GaussDB / openGauss · PostgreSQL · MySQL 8 · Apache Spark · Power BI</text>

    <rect x="0" y="144" width="616" height="60" rx="6" fill="#252d3b"/>
    <text x="20" y="170" fill="#f8fafc" font-family="system-ui, sans-serif" font-size="15" font-weight="700">Layer 2 · Cloud &amp; Container Runtime</text>
    <text x="20" y="190" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="13">Docker · Huawei Cloud (ECS, VPC, OBS, EVS) · Google Cloud (Cloud Run, Cloud SQL, GCS)</text>

    <rect x="0" y="216" width="616" height="60" rx="6" fill="#252d3b"/>
    <text x="20" y="242" fill="#f8fafc" font-family="system-ui, sans-serif" font-size="15" font-weight="700">Layer 1 · Operating Systems &amp; Compute Architecture</text>
    <text x="20" y="262" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="13">openEuler · EulerOS · Red Hat Enterprise Linux (RHEL) · Kunpeng ARM64 · x86_64</text>
  </g>
</svg>`);

// Plate 4: Global Awards & Academic Credentials
await buildPlate('fig-credentials', `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="440" viewBox="0 0 720 440">
  <rect width="720" height="440" fill="#181715"/>
  <rect x="28" y="28" width="664" height="384" rx="8" fill="#22201c"/>
  <text x="52" y="68" fill="#eab308" font-family="system-ui, sans-serif" font-size="18" font-weight="700">GLOBAL COMPETITIONS &amp; ACADEMIC CREDENTIALS</text>
  <text x="52" y="94" fill="#c4bfb6" font-family="system-ui, sans-serif" font-size="14">Verified International Recognition &amp; University Degrees at ULACIT</text>
  <g transform="translate(52, 124)">
    <rect x="0" y="0" width="296" height="120" rx="6" fill="#2c2924"/>
    <text x="20" y="36" fill="#fde047" font-family="system-ui, sans-serif" font-size="18" font-weight="700">3rd Place Worldwide</text>
    <text x="20" y="62" fill="#f5f5f4" font-family="system-ui, sans-serif" font-size="14" font-weight="600">Huawei ICT Competition Global Final</text>
    <text x="20" y="88" fill="#a8a29e" font-family="system-ui, sans-serif" font-size="13">Computing Track · 9th Edition</text>

    <rect x="320" y="0" width="296" height="120" rx="6" fill="#2c2924"/>
    <text x="340" y="36" fill="#fde047" font-family="system-ui, sans-serif" font-size="18" font-weight="700">Global Semifinalist</text>
    <text x="340" y="62" fill="#f5f5f4" font-family="system-ui, sans-serif" font-size="14" font-weight="600">Huawei ICT Innovation Competition</text>
    <text x="340" y="88" fill="#a8a29e" font-family="system-ui, sans-serif" font-size="13">10th Edition · ArenAI Platform</text>

    <rect x="0" y="140" width="296" height="120" rx="6" fill="#2c2924"/>
    <text x="20" y="176" fill="#5ce1ca" font-family="system-ui, sans-serif" font-size="16" font-weight="700">B.Sc. Computer Engineering</text>
    <text x="20" y="202" fill="#f5f5f4" font-family="system-ui, sans-serif" font-size="14" font-weight="600">Graduated with Honors · ULACIT</text>
    <text x="20" y="228" fill="#a8a29e" font-family="system-ui, sans-serif" font-size="13">2021 – 2024 · Costa Rica</text>

    <rect x="320" y="140" width="296" height="120" rx="6" fill="#2c2924"/>
    <text x="340" y="176" fill="#5ce1ca" font-family="system-ui, sans-serif" font-size="16" font-weight="700">Master of Information Technology</text>
    <text x="340" y="202" fill="#f5f5f4" font-family="system-ui, sans-serif" font-size="14" font-weight="600">Emphasis in Project Management</text>
    <text x="340" y="228" fill="#a8a29e" font-family="system-ui, sans-serif" font-size="13">ULACIT · 2026 – 2027 (In Progress)</text>
  </g>
</svg>`);

console.log('Generated all 4 architectural AVIF/WebP plates successfully.');
