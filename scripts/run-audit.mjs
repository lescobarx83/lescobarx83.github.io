import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { HtmlValidate } from 'html-validate';
import lighthouse from 'lighthouse';
import desktopConfig from 'lighthouse/core/config/desktop-config.js';
import { spawn } from 'node:child_process';

const phase = process.argv[2] || 'before';
const rootDir = process.cwd();
const outDir = path.join(rootDir, 'docs', 'screenshots', phase);
fs.mkdirSync(outDir, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  let filePath = path.join(rootDir, urlPath === '/' ? 'index.html' : urlPath);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }
  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}/index.html`;
console.log(`Serving at ${baseUrl}`);

const candidates = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
];
const executablePath = candidates.find((p) => fs.existsSync(p));
console.log('Using browser:', executablePath);

const browser = await chromium.launch({ executablePath, headless: true });
const consoleErrors = [];
const brokenLinks = [];
const widths = [375, 768, 1024, 1440];
let axeResults = null;

for (const w of widths) {
  const context = await browser.newContext({ viewport: { width: w, height: 900 } });
  const page = await context.newPage();
  if (w === 1440) {
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));
  }
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(outDir, `viewport-${w}.png`), fullPage: false });
  await page.screenshot({ path: path.join(outDir, `full-${w}.png`), fullPage: true });

  if (w === 1440) {
    axeResults = await new AxeBuilder({ page }).analyze();
    const hrefs = await page.$$eval('a[href]', (els) => els.map((e) => e.getAttribute('href')));
    for (const h of new Set(hrefs)) {
      if (!h || h.startsWith('#') || h.startsWith('mailto:') || h.startsWith('tel:') || h.startsWith('javascript:')) continue;
      if (h.startsWith('http://') || h.startsWith('https://')) continue;
      const targetUrl = new URL(h, baseUrl).href;
      const resp = await fetch(targetUrl).catch(() => ({ ok: false, status: 0 }));
      if (!resp.ok) brokenLinks.push({ href: h, status: resp.status });
    }
  }

  if (phase === 'after') {
    await page.goto(`${baseUrl}?lang=es`, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(outDir, `viewport-${w}-es-light.png`), fullPage: false });

    await page.evaluate(() => {
      localStorage.setItem('portfolio_theme', 'dark');
      document.documentElement.setAttribute('data-theme', 'dark');
    });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(outDir, `viewport-${w}-es-dark.png`), fullPage: false });

    await page.goto(`${baseUrl}?lang=en`, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await page.evaluate(() => {
      localStorage.setItem('portfolio_theme', 'dark');
      document.documentElement.setAttribute('data-theme', 'dark');
    });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(outDir, `viewport-${w}-en-dark.png`), fullPage: false });
  }
  await context.close();
}

await browser.close();

const htmlvalidate = new HtmlValidate({ extends: ['html-validate:recommended'] });
const htmlReport = await htmlvalidate.validateFile(path.join(rootDir, 'index.html'));

const debugPort = 9231;
const userDataDir = path.join(process.env.TEMP || '.', `lh-profile-${Date.now()}`);
const chromeProc = spawn(executablePath, [
  `--remote-debugging-port=${debugPort}`,
  `--user-data-dir=${userDataDir}`,
  '--headless=new',
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-gpu'
]);
await new Promise((r) => setTimeout(r, 2000));

let lhDesktop = null;
let lhMobile = null;
try {
  const resMobile = await lighthouse(baseUrl, {
    port: debugPort,
    output: 'json',
    logLevel: 'error',
    onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
    formFactor: 'mobile',
    screenEmulation: { mobile: true, width: 375, height: 812, deviceScaleFactor: 2, disabled: false }
  });
  lhMobile = {
    performance: Math.round(resMobile.lhr.categories.performance.score * 100),
    accessibility: Math.round(resMobile.lhr.categories.accessibility.score * 100),
    bestPractices: Math.round(resMobile.lhr.categories['best-practices'].score * 100),
    seo: Math.round(resMobile.lhr.categories.seo.score * 100),
    fcp: resMobile.lhr.audits['first-contentful-paint']?.displayValue,
    lcp: resMobile.lhr.audits['largest-contentful-paint']?.displayValue,
    tbt: resMobile.lhr.audits['total-blocking-time']?.displayValue,
    cls: resMobile.lhr.audits['cumulative-layout-shift']?.displayValue
  };

  const resDesktop = await lighthouse(
    baseUrl,
    {
      port: debugPort,
      output: 'json',
      logLevel: 'error',
      onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo']
    },
    desktopConfig
  );
  lhDesktop = {
    performance: Math.round(resDesktop.lhr.categories.performance.score * 100),
    accessibility: Math.round(resDesktop.lhr.categories.accessibility.score * 100),
    bestPractices: Math.round(resDesktop.lhr.categories['best-practices'].score * 100),
    seo: Math.round(resDesktop.lhr.categories.seo.score * 100),
    fcp: resDesktop.lhr.audits['first-contentful-paint']?.displayValue,
    lcp: resDesktop.lhr.audits['largest-contentful-paint']?.displayValue,
    tbt: resDesktop.lhr.audits['total-blocking-time']?.displayValue,
    cls: resDesktop.lhr.audits['cumulative-layout-shift']?.displayValue
  };
} catch (err) {
  console.error('Lighthouse error:', err.message);
}

chromeProc.kill();
server.close();

const summary = {
  phase,
  htmlBytes: fs.statSync(path.join(rootDir, 'index.html')).size,
  lhMobile,
  lhDesktop,
  axeViolationsCount: axeResults?.violations?.length || 0,
  axeViolations: (axeResults?.violations || []).map((v) => ({
    id: v.id,
    impact: v.impact,
    description: v.description,
    nodes: v.nodes.length
  })),
  htmlValidateErrors: htmlReport.errorCount,
  htmlValidateWarnings: htmlReport.warningCount,
  htmlValidateSample: (htmlReport.results[0]?.messages || []).slice(0, 15),
  brokenLinks,
  consoleErrors
};

const outJson = path.join(rootDir, 'docs', `audit-${phase}.json`);
fs.writeFileSync(outJson, JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
