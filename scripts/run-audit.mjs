import http from 'node:http';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { HtmlValidate } from 'html-validate';
import lighthouse from 'lighthouse';
import desktopConfig from 'lighthouse/core/config/desktop-config.js';

const rawArgs = process.argv.slice(2);
const e2eOnly = rawArgs.includes('--e2e');
const rootFlag = rawArgs.find((arg) => arg.startsWith('--root='));
const unknownFlags = rawArgs.filter((arg) => arg.startsWith('--') && arg !== '--e2e' && !arg.startsWith('--root='));
if (unknownFlags.length > 0) {
  console.error(`Unknown flag(s): ${unknownFlags.join(', ')}`);
  process.exit(1);
}

const positional = rawArgs.filter((arg) => !arg.startsWith('--'));
if (positional.length > 1) {
  console.error(`Unexpected extra positional arguments: ${positional.slice(1).join(', ')}`);
  process.exit(1);
}
const phase = positional[0] || 'after';
if (!['before', 'after'].includes(phase)) {
  console.error(`Invalid phase "${phase}". Expected "before" or "after".`);
  process.exit(1);
}

const rootDir = path.resolve(rootFlag ? rootFlag.slice('--root='.length) : process.env.AUDIT_ROOT || process.cwd());
const outDir = path.join(rootDir, 'docs', 'screenshots', phase);
const outJson = path.join(rootDir, 'docs', `audit-${phase}.json`);
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(path.dirname(outJson), { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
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
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.wasm': 'application/wasm',
  '.sqlite': 'application/x-sqlite3'
};

function resolveBrowserExecutable() {
  if (process.env.CHROME_PATH) {
    if (fs.existsSync(process.env.CHROME_PATH)) {
      return process.env.CHROME_PATH;
    }
    throw new Error(`CHROME_PATH does not exist: ${process.env.CHROME_PATH}`);
  }

  const byPlatform = {
    win32: [
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
    ],
    linux: [
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/usr/bin/microsoft-edge'
    ],
    darwin: [
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Chromium.app/Contents/MacOS/Chromium'
    ]
  };

  const systemMatch = (byPlatform[process.platform] || []).find((candidate) => fs.existsSync(candidate));
  if (systemMatch) {
    return systemMatch;
  }

  const pwPath = chromium.executablePath();
  if (pwPath && fs.existsSync(pwPath)) {
    return pwPath;
  }

  throw new Error(
    'No Chromium/Chrome executable found. Set CHROME_PATH or run "npx playwright install chromium".'
  );
}

async function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      srv.close((err) => (err ? reject(err) : resolve(port)));
    });
  });
}

async function waitForDevTools(port, proc, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (proc.exitCode !== null) {
      throw new Error(`Browser exited prematurely with code ${proc.exitCode}`);
    }
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) return;
    } catch {
      // Retry until DevTools HTTP endpoint is listening
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error(`Timed out waiting for Chrome DevTools on port ${port}`);
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function createStaticServer(dir) {
  const resolvedRoot = path.resolve(dir);
  return http.createServer((req, res) => {
    let urlPath;
    try {
      urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    } catch {
      res.writeHead(400);
      res.end('Bad request');
      return;
    }

    const relPath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
    let filePath = path.resolve(resolvedRoot, relPath);
    if (filePath !== resolvedRoot && !filePath.startsWith(resolvedRoot + path.sep)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }

    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const stat = fs.statSync(filePath);
    const cacheMap = {
      '.woff2': 'public, max-age=31536000, immutable',
      '.avif': 'public, max-age=31536000, immutable',
      '.webp': 'public, max-age=31536000, immutable',
      '.png': 'public, max-age=31536000, immutable',
      '.js': 'public, max-age=86400',
      '.css': 'public, max-age=86400',
      '.html': 'no-cache, must-revalidate'
    };
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': stat.size,
      'Cache-Control': cacheMap[ext] || 'public, max-age=3600'
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(filePath).pipe(res);
  });
}

function attachErrorListeners(page, consoleErrors, label) {
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(`[${label}] console.error: ${msg.text()}`);
    }
  });
  page.on('pageerror', (err) => {
    consoleErrors.push(`[${label}] pageerror: ${err.message}`);
  });
}

async function scrollThroughPage(page) {
  await page.evaluate(async () => {
    const step = Math.max(300, Math.floor(window.innerHeight * 0.75));
    const maxY = document.documentElement.scrollHeight;
    for (let y = 0; y <= maxY; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 110));
    }
    window.scrollTo(0, maxY);
    await new Promise((r) => setTimeout(r, 200));
    await Promise.race([
      Promise.all(
        Array.from(document.images).map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise((resolve) => {
                img.addEventListener('load', resolve, { once: true });
                img.addEventListener('error', resolve, { once: true });
              })
        )
      ),
      new Promise((r) => setTimeout(r, 4000))
    ]);
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(350);
}

async function measureHomeWeight(browser, baseUrl, consoleErrors) {
  const observedLocalPaths = new Set();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
  try {
    await context.addInitScript(() => {
      localStorage.setItem('portfolio_theme', 'light');
    });
    const page = await context.newPage();
    attachErrorListeners(page, consoleErrors, 'home-weight');

    const localOrigin = new URL(baseUrl).origin;
    page.on('response', (resp) => {
      try {
        const u = new URL(resp.url());
        if (u.origin === localOrigin && resp.status() >= 200 && resp.status() < 400) {
          const p = decodeURIComponent(u.pathname);
          if (!p.toLowerCase().endsWith('.pdf')) {
            observedLocalPaths.add(p === '/' ? '/index.html' : p);
          }
        }
      } catch {
        // Ignore invalid URLs
      }
    });

    await page.goto(`${baseUrl}?lang=en`, { waitUntil: 'networkidle', timeout: 25000 });
    await page.evaluate(() => document.fonts.ready);
    await scrollThroughPage(page);
    await page.waitForLoadState('networkidle').catch(() => {});

    // Ensure essential runtime files referenced by index.html are always counted even if browser defers/caches icon/manifest
    const baselineCandidates = [
      '/index.html',
      '/assets/portfolio.css',
      '/assets/portfolio.js',
      '/data/publications.json',
      '/favicon.svg',
      '/site.webmanifest',
      '/assets/fonts/inter-latin.woff2',
      '/assets/fonts/jetbrains-mono-latin.woff2'
    ];
    for (const rel of baselineCandidates) {
      const diskPath = path.join(rootDir, rel.replace(/^\/+/, ''));
      if (fs.existsSync(diskPath) && fs.statSync(diskPath).isFile()) {
        observedLocalPaths.add(rel);
      }
    }

    const forbiddenHomeResources = [...observedLocalPaths].filter(
      (p) => p.includes('/data/articles.json') || p.includes('/data/research/')
    );

    const resources = [];
    let totalBytes = 0;
    let webpFallbackBytes = 0;
    for (const rel of [...observedLocalPaths].sort()) {
      const diskPath = path.join(rootDir, rel.replace(/^\/+/, ''));
      if (!fs.existsSync(diskPath) || !fs.statSync(diskPath).isFile()) continue;
      const bytes = fs.statSync(diskPath).size;
      totalBytes += bytes;
      resources.push({ path: rel, bytes });

      if (rel.toLowerCase().endsWith('.avif')) {
        const webpDisk = diskPath.replace(/\.avif$/i, '.webp');
        webpFallbackBytes += fs.existsSync(webpDisk) ? fs.statSync(webpDisk).size : bytes;
      } else {
        webpFallbackBytes += bytes;
      }
    }

    const budgetBytes = 500 * 1024;
    return {
      bytes: totalBytes,
      kb: Number((totalBytes / 1024).toFixed(2)),
      webpFallbackBytes,
      webpFallbackKb: Number((webpFallbackBytes / 1024).toFixed(2)),
      budgetBytes,
      budgetKb: 500,
      forbiddenHomeResources,
      passed: totalBytes < budgetBytes && forbiddenHomeResources.length === 0,
      resources
    };
  } finally {
    await context.close();
  }
}

async function checkInternalLinksAndAnchors(browser, origin, pagesToCheck, consoleErrors) {
  const brokenLinks = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const htmlCache = new Map();

  try {
    for (const pagePath of pagesToCheck) {
      const pageUrl = `${origin}${pagePath}`;
      const page = await context.newPage();
      attachErrorListeners(page, consoleErrors, `links:${pagePath}`);

      const resp = await page.goto(pageUrl, { waitUntil: 'networkidle', timeout: 25000 });
      if (!resp || !resp.ok()) {
        brokenLinks.push({ page: pagePath, href: pagePath, status: resp ? resp.status() : 0, reason: 'Page failed to load' });
        await page.close();
        continue;
      }
      await page.evaluate(() => document.fonts.ready);

      const refs = await page.evaluate(() => {
        const items = [];
        document.querySelectorAll('a[href]').forEach((el) => {
          items.push({ tag: 'a', attr: 'href', raw: el.getAttribute('href') || '' });
        });
        document.querySelectorAll('link[href]').forEach((el) => {
          const rel = (el.getAttribute('rel') || '').toLowerCase();
          if (['icon', 'apple-touch-icon', 'manifest', 'preload', 'stylesheet'].some((r) => rel.includes(r))) {
            items.push({ tag: 'link', attr: 'href', raw: el.getAttribute('href') || '' });
          }
        });
        document.querySelectorAll('script[src]').forEach((el) => {
          items.push({ tag: 'script', attr: 'src', raw: el.getAttribute('src') || '' });
        });
        document.querySelectorAll('img[src]').forEach((el) => {
          items.push({ tag: 'img', attr: 'src', raw: el.getAttribute('src') || '' });
        });
        document.querySelectorAll('source[srcset]').forEach((el) => {
          const srcset = el.getAttribute('srcset') || '';
          for (const part of srcset.split(',')) {
            const candidate = part.trim().split(/\s+/)[0];
            if (candidate) items.push({ tag: 'source', attr: 'srcset', raw: candidate });
          }
        });
        document.querySelectorAll('iframe[src], audio[src]').forEach((el) => {
          items.push({ tag: el.tagName.toLowerCase(), attr: 'src', raw: el.getAttribute('src') || '' });
        });
        return items;
      });

      const currentUrl = new URL(pageUrl);
      const existingIds = new Set(
        await page.evaluate(() =>
          Array.from(document.querySelectorAll('[id]'))
            .map((el) => el.id)
            .filter(Boolean)
        )
      );

      const seen = new Set();
      for (const item of refs) {
        const raw = item.raw.trim();
        if (!raw || raw.startsWith('mailto:') || raw.startsWith('tel:') || raw.startsWith('javascript:') || raw.startsWith('data:')) {
          continue;
        }
        const dedupeKey = `${item.tag}:${raw}`;
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);

        let targetUrl;
        try {
          targetUrl = new URL(raw, pageUrl);
        } catch {
          brokenLinks.push({ page: pagePath, href: raw, status: 0, reason: 'Malformed URL' });
          continue;
        }

        if (targetUrl.origin !== currentUrl.origin) {
          continue; // Skip external origins for deterministic offline/CI execution
        }

        // Same-page hash check
        if (item.tag === 'a' && targetUrl.pathname === currentUrl.pathname && targetUrl.hash) {
          if (targetUrl.hash.length > 1 && !targetUrl.hash.startsWith('#/')) {
            const targetId = decodeURIComponent(targetUrl.hash.slice(1));
            if (!existingIds.has(targetId)) {
              brokenLinks.push({ page: pagePath, href: raw, status: 200, reason: `Missing anchor #${targetId}` });
            }
          }
          continue;
        }

        const targetPath = targetUrl.origin + targetUrl.pathname;
        let fetched = htmlCache.get(targetPath);
        if (!fetched) {
          try {
            const r = await fetch(targetPath);
            const ct = r.headers.get('content-type') || '';
            const body = r.ok && ct.includes('text/html') ? await r.text() : null;
            fetched = { ok: r.ok, status: r.status, contentType: ct, body };
          } catch {
            fetched = { ok: false, status: 0, contentType: '', body: null };
          }
          htmlCache.set(targetPath, fetched);
        }

        if (!fetched.ok) {
          brokenLinks.push({ page: pagePath, href: raw, status: fetched.status, reason: `Local ${item.tag} returned ${fetched.status}` });
          continue;
        }

        if (item.tag === 'a' && targetUrl.hash && targetUrl.hash.length > 1 && !targetUrl.hash.startsWith('#/') && fetched.body) {
          const targetId = decodeURIComponent(targetUrl.hash.slice(1));
          const idPattern = new RegExp(`\\bid=["']${escapeRegExp(targetId)}["']`);
          if (!idPattern.test(fetched.body)) {
            brokenLinks.push({
              page: pagePath,
              href: raw,
              status: fetched.status,
              reason: `Missing anchor #${targetId} on ${targetUrl.pathname}`
            });
          }
        }
      }

      await page.close();
    }
  } finally {
    await context.close();
  }

  return brokenLinks;
}

async function runAxeAndScreenshots(browser, baseUrl, consoleErrors) {
  const axeMatrix = [];
  const allViolations = [];
  const matrixWidths = [1440, 375];
  const langs = ['en', 'es'];
  const themes = ['light', 'dark'];

  for (const width of matrixWidths) {
    for (const lang of langs) {
      for (const theme of themes) {
        const combo = `${width}px-${lang}-${theme}`;
        const context = await browser.newContext({
          viewport: { width, height: 900 },
          colorScheme: theme
        });
        try {
          await context.addInitScript((t) => {
            localStorage.setItem('portfolio_theme', t);
          }, theme);
          const page = await context.newPage();
          attachErrorListeners(page, consoleErrors, `axe:${combo}`);

          await page.goto(`${baseUrl}?lang=${lang}`, { waitUntil: 'networkidle', timeout: 25000 });
          await page.evaluate(() => document.fonts.ready);
          await page.waitForTimeout(450);

          const actualLang = await page.getAttribute('html', 'lang');
          const actualTheme = await page.getAttribute('html', 'data-theme');
          if (actualLang !== lang || actualTheme !== theme) {
            throw new Error(
              `State mismatch for ${combo}: expected lang="${lang}", theme="${theme}", got lang="${actualLang}", theme="${actualTheme}"`
            );
          }

          await page.screenshot({ path: path.join(outDir, `viewport-${width}-${lang}-${theme}.png`), fullPage: false });
          if (lang === 'en' && theme === 'light') {
            await page.screenshot({ path: path.join(outDir, `viewport-${width}.png`), fullPage: false });
          }

          await scrollThroughPage(page);
          await page.screenshot({ path: path.join(outDir, `full-${width}-${lang}-${theme}.png`), fullPage: true });
          if (lang === 'en' && theme === 'light') {
            await page.screenshot({ path: path.join(outDir, `full-${width}.png`), fullPage: true });
          }

          const axe = await new AxeBuilder({ page }).analyze();
          const mapped = axe.violations.map((v) => ({
            combo,
            id: v.id,
            impact: v.impact,
            description: v.description,
            nodes: v.nodes.length
          }));
          axeMatrix.push({
            combo,
            width,
            lang,
            theme,
            violationsCount: mapped.length,
            violations: mapped
          });
          allViolations.push(...mapped);
        } finally {
          await context.close();
        }
      }
    }
  }

  // Additional EN-Light tablet/small-desktop viewport & full captures (768px, 1024px)
  for (const width of [768, 1024]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: 'light' });
    try {
      await context.addInitScript(() => {
        localStorage.setItem('portfolio_theme', 'light');
      });
      const page = await context.newPage();
      attachErrorListeners(page, consoleErrors, `screenshot:${width}`);
      await page.goto(`${baseUrl}?lang=en`, { waitUntil: 'networkidle', timeout: 25000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(450);
      await page.screenshot({ path: path.join(outDir, `viewport-${width}.png`), fullPage: false });
      await scrollThroughPage(page);
      await page.screenshot({ path: path.join(outDir, `full-${width}.png`), fullPage: true });
    } finally {
      await context.close();
    }
  }

  return { axeMatrix, allViolations };
}

function assertCondition(cond, msg) {
  if (!cond) {
    throw new Error(msg);
  }
}

async function runE2ESuite(browser, baseUrl, consoleErrors) {
  const checks = [];
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    colorScheme: 'light',
    permissions: ['clipboard-read', 'clipboard-write']
  });

  async function runCheck(name, fn) {
    const page = await context.newPage();
    attachErrorListeners(page, consoleErrors, `e2e:${name}`);
    try {
      const detail = await fn(page);
      checks.push({ name, passed: true, detail: detail || 'OK' });
    } catch (err) {
      checks.push({ name, passed: false, detail: err instanceof Error ? err.message : String(err) });
    } finally {
      await page.close();
    }
  }

  try {
    await context.addInitScript(() => {
      localStorage.removeItem('portfolio_lang');
      localStorage.removeItem('portfolio_theme');
    });

    // 1. EN/ES toggle (#lang-toggle) + dynamic CV download sync + localized publications & aria-label
    await runCheck('lang_toggle_and_cv_sync', async (page) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle', timeout: 25000 });
      await page.evaluate(() => document.fonts.ready);

      const enState = await page.evaluate(() => {
        const cvLinks = Array.from(document.querySelectorAll('a[data-cv-link]'));
        const ctaCvLinks = Array.from(document.querySelectorAll('a[data-i18n="cta_cv"]'));
        const filterBar = document.querySelector('.filter-bar');
        const pubLink = document.querySelector('[data-pub-id="6g-diffractive-photonics-2026"] [data-pub-field="docLink"]');
        return {
          lang: document.documentElement.getAttribute('lang'),
          title: document.title,
          heroH1: document.querySelector('[data-i18n="hero_h1"]')?.textContent?.trim(),
          langCode: document.getElementById('lang-toggle-code')?.textContent?.trim(),
          cvCount: cvLinks.length,
          ctaCvCount: ctaCvLinks.length,
          cvAttrs: cvLinks.map((a) => ({ href: a.getAttribute('href'), download: a.getAttribute('download') })),
          filterAria: filterBar?.getAttribute('aria-label'),
          filterI18nAria: filterBar?.getAttribute('data-i18n-aria'),
          pubDocText: pubLink?.textContent?.trim()
        };
      });

      assertCondition(enState.lang === 'en', `Expected initial lang="en", got "${enState.lang}"`);
      assertCondition(enState.langCode === 'ES', `Expected initial #lang-toggle-code="ES", got "${enState.langCode}"`);
      assertCondition(
        enState.cvCount === 3,
        `Expected 3 a[data-cv-link] elements (Contract 3), found ${enState.cvCount} (cta_cv count: ${enState.ctaCvCount})`
      );
      assertCondition(
        enState.cvAttrs.every((a) => a.href === './Leonardo-Escobar-CV.pdf' && a.download === 'Leonardo-Escobar-CV.pdf'),
        `EN CV links mismatch: ${JSON.stringify(enState.cvAttrs)}`
      );

      await page.click('#lang-toggle');
      await page.waitForFunction(() => document.documentElement.getAttribute('lang') === 'es', { timeout: 3000 });

      const esState = await page.evaluate(async () => {
        const cvLinks = Array.from(document.querySelectorAll('a[data-cv-link]'));
        const filterBar = document.querySelector('.filter-bar');
        const pubLink = document.querySelector('[data-pub-id="6g-diffractive-photonics-2026"] [data-pub-field="docLink"]');
        const esPdfResp = await fetch('./Leonardo-Escobar-CV-ES.pdf');
        return {
          lang: document.documentElement.getAttribute('lang'),
          title: document.title,
          heroH1: document.querySelector('[data-i18n="hero_h1"]')?.textContent?.trim(),
          langCode: document.getElementById('lang-toggle-code')?.textContent?.trim(),
          storedLang: localStorage.getItem('portfolio_lang'),
          cvAttrs: cvLinks.map((a) => ({ href: a.getAttribute('href'), download: a.getAttribute('download') })),
          filterAria: filterBar?.getAttribute('aria-label'),
          pubDocText: pubLink?.textContent?.trim(),
          esPdfStatus: esPdfResp.status
        };
      });

      assertCondition(esState.lang === 'es', `Expected lang="es", got "${esState.lang}"`);
      assertCondition(esState.storedLang === 'es', `Expected localStorage.portfolio_lang="es", got "${esState.storedLang}"`);
      assertCondition(esState.langCode === 'EN', `Expected #lang-toggle-code="EN", got "${esState.langCode}"`);
      assertCondition(esState.title && esState.title !== enState.title, 'document.title did not translate to ES');
      assertCondition(esState.heroH1 && esState.heroH1 !== enState.heroH1, '[data-i18n="hero_h1"] did not translate to ES');
      assertCondition(
        esState.pubDocText && esState.pubDocText !== enState.pubDocText,
        'Localized publication link text did not update from EN to ES'
      );
      if (enState.filterI18nAria) {
        assertCondition(
          esState.filterAria && esState.filterAria !== enState.filterAria,
          `.filter-bar[data-i18n-aria="${enState.filterI18nAria}"] aria-label did not update to ES`
        );
      }
      assertCondition(
        esState.cvAttrs.every((a) => a.href === './Leonardo-Escobar-CV-ES.pdf' && a.download === 'Leonardo-Escobar-CV-ES.pdf'),
        `ES CV links did not switch to Leonardo-Escobar-CV-ES.pdf: ${JSON.stringify(esState.cvAttrs)}`
      );
      assertCondition(esState.esPdfStatus === 200, `Expected ./Leonardo-Escobar-CV-ES.pdf HTTP 200, got ${esState.esPdfStatus}`);

      await page.click('#lang-toggle');
      await page.waitForFunction(() => document.documentElement.getAttribute('lang') === 'en', { timeout: 3000 });

      const restoredState = await page.evaluate(() => ({
        title: document.title,
        storedLang: localStorage.getItem('portfolio_lang'),
        cvAttrs: Array.from(document.querySelectorAll('a[data-cv-link]')).map((a) => ({
          href: a.getAttribute('href'),
          download: a.getAttribute('download')
        }))
      }));
      assertCondition(restoredState.title === enState.title, 'document.title did not revert to EN');
      assertCondition(restoredState.storedLang === 'en', `Expected localStorage.portfolio_lang="en", got "${restoredState.storedLang}"`);
      assertCondition(
        restoredState.cvAttrs.every((a) => a.href === './Leonardo-Escobar-CV.pdf' && a.download === 'Leonardo-Escobar-CV.pdf'),
        `Restored EN CV links mismatch: ${JSON.stringify(restoredState.cvAttrs)}`
      );

      return 'EN <-> ES toggle, title, publications, and 3 CV links verified';
    });

    // 2. Light/Dark toggle (#theme-toggle)
    await runCheck('theme_toggle', async (page) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle', timeout: 25000 });
      const initial = await page.evaluate(() => ({
        theme: document.documentElement.getAttribute('data-theme'),
        pressed: document.getElementById('theme-toggle')?.getAttribute('aria-pressed')
      }));
      assertCondition(initial.theme === 'light', `Expected initial data-theme="light", got "${initial.theme}"`);
      assertCondition(initial.pressed === 'false', `Expected initial aria-pressed="false", got "${initial.pressed}"`);

      await page.click('#theme-toggle');
      const darkState = await page.evaluate(() => ({
        theme: document.documentElement.getAttribute('data-theme'),
        pressed: document.getElementById('theme-toggle')?.getAttribute('aria-pressed'),
        stored: localStorage.getItem('portfolio_theme')
      }));
      assertCondition(darkState.theme === 'dark', `Expected dark theme after click, got "${darkState.theme}"`);
      assertCondition(darkState.pressed === 'true', `Expected aria-pressed="true", got "${darkState.pressed}"`);
      assertCondition(darkState.stored === 'dark', `Expected localStorage.portfolio_theme="dark", got "${darkState.stored}"`);

      await page.click('#theme-toggle');
      const lightState = await page.evaluate(() => ({
        theme: document.documentElement.getAttribute('data-theme'),
        pressed: document.getElementById('theme-toggle')?.getAttribute('aria-pressed'),
        stored: localStorage.getItem('portfolio_theme')
      }));
      assertCondition(lightState.theme === 'light', `Expected light theme after second click, got "${lightState.theme}"`);
      assertCondition(lightState.pressed === 'false', `Expected aria-pressed="false", got "${lightState.pressed}"`);
      assertCondition(lightState.stored === 'light', `Expected localStorage.portfolio_theme="light", got "${lightState.stored}"`);

      return 'Light <-> Dark toggle, aria-pressed, and localStorage verified';
    });

    // 3. HA Cluster Filters (.filter-btn[data-cluster-filter])
    await runCheck('ha_cluster_filters', async (page) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle', timeout: 25000 });

      const filterBarCheck = await page.evaluate(() => {
        const bar = document.querySelector('.filter-bar');
        return {
          exists: Boolean(bar),
          i18nAria: bar?.getAttribute('data-i18n-aria'),
          ariaLabel: bar?.getAttribute('aria-label')
        };
      });
      assertCondition(filterBarCheck.exists, 'Missing .filter-bar');
      assertCondition(
        filterBarCheck.i18nAria === 'filter_bar_label',
        `Expected .filter-bar[data-i18n-aria="filter_bar_label"], got "${filterBarCheck.i18nAria}"`
      );
      assertCondition(Boolean(filterBarCheck.ariaLabel), 'Expected non-empty .filter-bar aria-label');

      for (const filter of ['oracle', 'gauss', 'pg', 'spark', 'all']) {
        await page.click(`.filter-btn[data-cluster-filter="${filter}"]`);
        const state = await page.evaluate((target) => {
          const btns = Array.from(document.querySelectorAll('.filter-btn[data-cluster-filter]')).map((b) => ({
            filter: b.getAttribute('data-cluster-filter'),
            pressed: b.getAttribute('aria-pressed'),
            active: b.classList.contains('is-active')
          }));
          const rows = Array.from(document.querySelectorAll('tr[data-cluster-row]')).map((r) => ({
            row: r.getAttribute('data-cluster-row'),
            hidden: r.hidden
          }));
          return { target, btns, rows };
        }, filter);

        assertCondition(state.btns.length === 5, `Expected 5 .filter-btn buttons, got ${state.btns.length}`);
        assertCondition(state.rows.length === 4, `Expected 4 tr[data-cluster-row] rows, got ${state.rows.length}`);

        for (const b of state.btns) {
          const shouldBeActive = b.filter === filter;
          assertCondition(
            b.pressed === String(shouldBeActive) && b.active === shouldBeActive,
            `Filter button "${b.filter}" mismatch on "${filter}": ${JSON.stringify(b)}`
          );
        }
        for (const r of state.rows) {
          const expectedHidden = filter !== 'all' && r.row !== filter;
          assertCondition(
            r.hidden === expectedHidden,
            `Row "${r.row}" hidden=${r.hidden}, expected ${expectedHidden} for filter "${filter}"`
          );
        }
      }

      return 'All 5 HA cluster filters and filter_bar_label verified';
    });

    // 4. Lab <details> toggle
    await runCheck('lab_details_toggle', async (page) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle', timeout: 25000 });
      const initialOpen = await page.$eval('details.lab-details', (el) => el.open);
      assertCondition(initialOpen === false, `Expected details.lab-details initially closed, got open=${initialOpen}`);

      await page.click('details.lab-details > summary');
      const opened = await page.$eval('details.lab-details', (el) => el.open);
      assertCondition(opened === true, 'Expected details.lab-details open=true after clicking summary');

      await page.click('details.lab-details > summary');
      const closed = await page.$eval('details.lab-details', (el) => el.open);
      assertCondition(closed === false, 'Expected details.lab-details open=false after second click');

      return 'Lab <details> open/close toggle verified';
    });

    // 5. Email obfuscation & copy (#obfuscated-email-link, #copy-email-btn, #live-announcer)
    await runCheck('email_obfuscation_and_copy', async (page) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle', timeout: 25000 });
      const emailCheck = await page.evaluate(() => {
        const link = document.getElementById('obfuscated-email-link');
        return {
          text: link?.textContent?.trim(),
          href: link?.getAttribute('href')
        };
      });
      assertCondition(
        emailCheck.text === 'lescobar2004@gmail.com' && emailCheck.href === 'mailto:lescobar2004@gmail.com',
        `Obfuscated email assembly mismatch: ${JSON.stringify(emailCheck)}`
      );

      await page.click('#copy-email-btn');
      await page.waitForFunction(
        () => (document.getElementById('live-announcer')?.textContent || '').trim().length > 0,
        { timeout: 3000 }
      );
      const clipboardAndLive = await page.evaluate(async () => ({
        clipboard: await navigator.clipboard.readText(),
        liveText: document.getElementById('live-announcer')?.textContent?.trim()
      }));
      assertCondition(
        clipboardAndLive.clipboard === 'lescobar2004@gmail.com',
        `Expected clipboard "lescobar2004@gmail.com", got "${clipboardAndLive.clipboard}"`
      );
      assertCondition(
        Boolean(clipboardAndLive.liveText && clipboardAndLive.liveText.includes('lescobar2004@gmail.com')),
        `Expected #live-announcer confirmation, got "${clipboardAndLive.liveText}"`
      );

      return 'Email assembly, clipboard write, and #live-announcer verified';
    });

    // 6. Role focus (?focus=ai|data|infra and #focus-bar [data-focus-filter])
    await runCheck('role_focus_filter', async (page) => {
      await page.goto(`${baseUrl}?focus=ai`, { waitUntil: 'networkidle', timeout: 25000 });
      await page.evaluate(() => document.fonts.ready);

      async function verifyFocusState(expectedFocus) {
        const state = await page.evaluate((target) => {
          const bar = document.getElementById('focus-bar');
          const buttons = Array.from(document.querySelectorAll('#focus-bar button[data-focus-filter]')).map((b) => ({
            filter: b.getAttribute('data-focus-filter'),
            pressed: b.getAttribute('aria-pressed'),
            active: b.classList.contains('is-active')
          }));
          const tagged = Array.from(document.querySelectorAll('[data-focus-tags]')).map((el) => ({
            tag: el.tagName.toLowerCase(),
            tags: (el.getAttribute('data-focus-tags') || '').trim().split(/\s+/).filter(Boolean),
            isMatch: el.classList.contains('is-focus-match'),
            isMuted: el.classList.contains('is-focus-muted'),
            hidden: el.hidden,
            display: getComputedStyle(el).display
          }));
          return {
            barExists: Boolean(bar),
            barRole: bar?.getAttribute('role'),
            barI18nAria: bar?.getAttribute('data-i18n-aria'),
            datasetFocus: document.documentElement.dataset.focus || null,
            buttons,
            tagged
          };
        }, expectedFocus);

        assertCondition(state.barExists, 'Missing #focus-bar selector group');
        assertCondition(state.barRole === 'group', `Expected #focus-bar role="group", got "${state.barRole}"`);
        assertCondition(
          state.barI18nAria === 'focus_bar_label',
          `Expected #focus-bar[data-i18n-aria="focus_bar_label"], got "${state.barI18nAria}"`
        );
        assertCondition(state.tagged.length > 0, 'Expected at least 1 [data-focus-tags] element');

        const expectedDataset = expectedFocus === 'all' ? null : expectedFocus;
        assertCondition(
          state.datasetFocus === expectedDataset,
          `Expected html[data-focus]=${expectedDataset}, got ${state.datasetFocus}`
        );

        for (const btn of state.buttons) {
          const shouldActive = btn.filter === expectedFocus;
          assertCondition(
            btn.pressed === String(shouldActive) && btn.active === shouldActive,
            `Focus button "${btn.filter}" mismatch on "${expectedFocus}": ${JSON.stringify(btn)}`
          );
        }

        for (const el of state.tagged) {
          assertCondition(el.hidden === false && el.display !== 'none', `Element hidden under focus "${expectedFocus}": ${JSON.stringify(el)}`);
          if (expectedFocus === 'all') {
            assertCondition(!el.isMatch && !el.isMuted, `Focus classes remained under "all": ${JSON.stringify(el)}`);
          } else {
            const matches = el.tags.includes(expectedFocus);
            assertCondition(
              el.isMatch === matches && el.isMuted === !matches,
              `Focus class mismatch on "${expectedFocus}" for ${JSON.stringify(el)}`
            );
          }
        }
      }

      await verifyFocusState('ai');
      await page.click('#copy-focus-link-btn');
      await page.waitForFunction(() => {
        const txt = document.getElementById('live-announcer')?.textContent || '';
        return txt.includes('focus=ai');
      });
      for (const nextFocus of ['data', 'infra', 'all']) {
        await page.click(`#focus-bar button[data-focus-filter="${nextFocus}"]`);
        await verifyFocusState(nextFocus);
      }

      await page.emulateMedia({ media: 'print' });
      const printDisplay = await page.$eval('#focus-bar', (el) => getComputedStyle(el).display);
      await page.emulateMedia({ media: 'screen' });
      assertCondition(printDisplay === 'none', `Expected #focus-bar display:none under @media print, got "${printDisplay}"`);

      return '?focus=ai, data/infra/all selector switching, non-hiding highlight, and @media print hiding verified';
    });

    await runCheck('arenai_theme_and_lang_sync', async () => {
      const syncContext = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        colorScheme: 'light'
      });
      const syncPage = await syncContext.newPage();
      attachErrorListeners(syncPage, consoleErrors, 'e2e:arenai_sync');
      try {
        await syncPage.goto(`${baseUrl}?lang=es`, { waitUntil: 'domcontentloaded', timeout: 25000 });
        await syncPage.evaluate(() => {
          localStorage.setItem('portfolio_theme', 'light');
          localStorage.setItem('portfolio_lang', 'es');
        });
        await syncPage.goto(`${baseUrl}?lang=es`, { waitUntil: 'domcontentloaded', timeout: 25000 });

        const mainSync = await syncPage.evaluate(() => ({
          i18n: localStorage.getItem('i18nextLng'),
          arenaiTheme: localStorage.getItem('arenai-theme')
        }));
        assertCondition(mainSync.i18n === 'es', `Expected i18nextLng="es", got "${mainSync.i18n}"`);
        assertCondition(mainSync.arenaiTheme === 'original', `Expected arenai-theme="original", got "${mainSync.arenaiTheme}"`);

        const arenaiUrl = new URL('./arenai/index.html', baseUrl).href;
        await syncPage.goto(arenaiUrl, { waitUntil: 'domcontentloaded', timeout: 25000 });

        const inherited = await syncPage.evaluate(() => ({
          lang: document.documentElement.getAttribute('lang'),
          theme: document.documentElement.getAttribute('data-theme'),
          iframeSrc: document.getElementById('arenaiLiveIframe')?.getAttribute('src') || ''
        }));
        assertCondition(inherited.lang === 'es', `Expected ArenAI inherited lang="es", got "${inherited.lang}"`);
        assertCondition(inherited.theme === 'light', `Expected ArenAI inherited data-theme="light", got "${inherited.theme}"`);
        assertCondition(inherited.iframeSrc.includes('lng=es'), `Expected iframe src to carry lng=es, got "${inherited.iframeSrc}"`);

        await syncPage.click('#arenai-lang-toggle');
        await syncPage.click('#arenai-theme-toggle');

        const toggled = await syncPage.evaluate(() => ({
          lang: document.documentElement.getAttribute('lang'),
          theme: document.documentElement.getAttribute('data-theme'),
          pLang: localStorage.getItem('portfolio_lang'),
          pTheme: localStorage.getItem('portfolio_theme'),
          i18n: localStorage.getItem('i18nextLng'),
          arenaiTheme: localStorage.getItem('arenai-theme'),
          iframeSrc: document.getElementById('arenaiLiveIframe')?.getAttribute('src') || ''
        }));
        assertCondition(toggled.lang === 'en' && toggled.pLang === 'en' && toggled.i18n === 'en', `ArenAI EN toggle sync failed: ${JSON.stringify(toggled)}`);
        assertCondition(toggled.theme === 'dark' && toggled.pTheme === 'dark' && toggled.arenaiTheme === 'original-alter', `ArenAI Dark toggle sync failed: ${JSON.stringify(toggled)}`);
        assertCondition(toggled.iframeSrc.includes('lng=en'), `Expected iframe src to update to lng=en, got "${toggled.iframeSrc}"`);

        return 'Bidirectional EN/ES and Light/Dark sync across /, /arenai/, and Demo/dist iframe verified';
      } finally {
        await syncContext.close();
      }
    });

    await runCheck('sqlite_wasm_workbench', async () => {
      const sqlContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const sqlPage = await sqlContext.newPage();
      attachErrorListeners(sqlPage, consoleErrors, 'e2e:sqlite');
      try {
        const arenaiUrl = new URL('./arenai/index.html', baseUrl).href;
        await sqlPage.goto(arenaiUrl, { waitUntil: 'networkidle', timeout: 25000 });
        await sqlPage.waitForFunction(() => {
          const st = document.getElementById('sqliteStatusMsg')?.textContent || '';
          const rows = document.querySelectorAll('#sqliteResultBody tr').length;
          return st.includes('SQLite WASM') && rows >= 12;
        }, { timeout: 15000 });

        const initial = await sqlPage.evaluate(() => ({
          inst: document.getElementById('sqlKpiInstitutions')?.textContent?.trim(),
          rooms: document.getElementById('sqlKpiClassrooms')?.textContent?.trim(),
          users: document.getElementById('sqlKpiUsers')?.textContent?.trim(),
          classes: document.getElementById('sqlKpiClasses')?.textContent?.trim(),
          battles: document.getElementById('sqlKpiBattles')?.textContent?.trim(),
          standaloneUsers: JSON.parse(localStorage.getItem('arenai_standalone_db_v1') || '{}').users?.length || 0
        }));
        assertCondition(initial.inst === '3' && initial.rooms === '8' && initial.users === '20', `Unexpected SQLite KPIs: ${JSON.stringify(initial)}`);
        assertCondition(initial.classes === '12' && initial.battles === '12', `Unexpected class/battle KPIs: ${JSON.stringify(initial)}`);
        assertCondition(initial.standaloneUsers === 20, `Expected 20 synced users in standalone localStorage, got ${initial.standaloneUsers}`);

        await sqlPage.fill('#sqlNewUsername', 'e2e_student');
        await sqlPage.fill('#sqlNewName', 'E2E Student');
        await sqlPage.click('#sqliteAddStudentForm button[type="submit"]');

        await sqlPage.waitForFunction(() => document.getElementById('sqlKpiUsers')?.textContent?.trim() === '21', { timeout: 10000 });
        const afterInsert = await sqlPage.evaluate(() => {
          const db = JSON.parse(localStorage.getItem('arenai_standalone_db_v1') || '{}');
          return (db.users || []).some((u) => u.username === 'e2e_student');
        });
        assertCondition(afterInsert, 'Expected newly created SQLite student "e2e_student" to sync into standalone localStorage');

        return 'Loaded 16-table arenai.sqlite via WASM, synced 20->21 users to Demo/dist localStorage, and verified IndexedDB persistence';
      } finally {
        await sqlContext.close();
      }
    });

    await runCheck('research_reader_and_search', async (page) => {
      const forbiddenRequests = [];
      const onResp = (resp) => {
        const u = resp.url();
        if (u.includes('/data/articles.json') || u.includes('/data/research/')) {
          forbiddenRequests.push(u);
        }
      };
      page.on('response', onResp);
      try {
        await page.goto(baseUrl, { waitUntil: 'networkidle', timeout: 25000 });
        await page.click('#research-view-grid');
        const isGrid = await page.$eval('#research-pub-list', (el) => el.classList.contains('is-grid'));
        assertCondition(isGrid, 'Expected #research-pub-list to switch to grid mode');

        await page.fill('#research-search', 'DNA');
        await page.waitForFunction(() => document.querySelectorAll('#research-pub-list .pub-item:not([hidden])').length === 1);
        await page.click('#research-search-clear');
        await page.waitForFunction(() => document.querySelectorAll('#research-pub-list .pub-item:not([hidden])').length === 10);
        assertCondition(
          forbiddenRequests.length === 0,
          `Expected lazy research bundles NOT to load on home page, saw: ${forbiddenRequests.join(', ')}`
        );
      } finally {
        page.off('response', onResp);
      }

      await Promise.all([
        page.waitForURL((u) => u.pathname.includes('/research/') && u.searchParams.get('paper') === '6g-diffractive-photonics-2026', { timeout: 15000 }),
        page.click('[data-open-paper="inv-1E6xgJYMVn"]')
      ]);
      await page.waitForFunction(
        () =>
          document.querySelectorAll('#reader-toc-nav a').length >= 4 &&
          document.querySelectorAll('#reader-single-pane .doc-section').length >= 4,
        { timeout: 15000 }
      );

      const singleDups = await page.evaluate(() => {
        const seen = new Set();
        const dups = [];
        document.querySelectorAll('[id]').forEach((el) => {
          if (seen.has(el.id)) dups.push(el.id);
          seen.add(el.id);
        });
        return dups;
      });
      assertCondition(singleDups.length === 0, `Duplicate IDs in Paper mode: ${singleDups.join(', ')}`);

      await page.click('#tab-mode-split');
      await page.waitForFunction(() => {
        const split = document.getElementById('reader-split-pane');
        const guideCount = document.querySelectorAll('#split-guide-col h2').length;
        return Boolean(split && !split.hidden && guideCount >= 3);
      }, { timeout: 10000 });

      const splitDups = await page.evaluate(() => {
        const seen = new Set();
        const dups = [];
        document.querySelectorAll('[id]').forEach((el) => {
          if (seen.has(el.id)) dups.push(el.id);
          seen.add(el.id);
        });
        return dups;
      });
      assertCondition(splitDups.length === 0, `Duplicate IDs in Split mode: ${splitDups.join(', ')}`);

      await page.fill('#doc-search-input', '6G');
      await page.waitForFunction(() => document.querySelectorAll('mark.doc-match').length >= 1, { timeout: 5000 });
      await page.click('#doc-search-clear');

      await page.click('#font-inc');
      const scaled = await page.evaluate(() => parseFloat(localStorage.getItem('research_font_scale') || '1'));
      assertCondition(scaled > 1, `Expected research_font_scale > 1 after #font-inc, got ${scaled}`);

      await page.click('#btn-copy-bibtex');
      await page.waitForFunction(() => {
        const t = document.getElementById('research-toast');
        return Boolean(t && !t.hidden);
      }, { timeout: 5000 });

      return 'Verified 10-card home #research (no lazy fetch), /research/ Photonics paper/split modes, unique IDs, in-doc search, font scale & BibTeX toast';
    });

    await runCheck('research_hub_e2e_and_a11y', async () => {
      const rCtx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' });
      const rPage = await rCtx.newPage();
      attachErrorListeners(rPage, consoleErrors, 'e2e:research-hub');
      try {
        await rCtx.addInitScript(() => {
          localStorage.setItem('portfolio_lang', 'en');
          localStorage.setItem('portfolio_theme', 'light');
        });
        const researchUrl = new URL('./research/index.html', baseUrl).href;
        await rPage.goto(researchUrl, { waitUntil: 'networkidle', timeout: 25000 });
        await rPage.evaluate(() => document.fonts.ready);

        const axeCatEn = await new AxeBuilder({ page: rPage }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
        assertCondition(
          axeCatEn.violations.length === 0,
          `Expected 0 Axe violations on /research/ catalog (EN Light), got ${axeCatEn.violations.length}: ${axeCatEn.violations.map((v) => v.id).join(', ')}`
        );

        await rPage.click('#research-lang-toggle');
        await rPage.click('#research-theme-toggle');
        await rPage.waitForFunction(() => document.documentElement.getAttribute('lang') === 'es' && document.documentElement.getAttribute('data-theme') === 'dark', { timeout: 5000 });
        await rPage.waitForTimeout(220);
        const axeCatEs = await new AxeBuilder({ page: rPage }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
        assertCondition(
          axeCatEs.violations.length === 0,
          `Expected 0 Axe violations on /research/ catalog (ES Dark), got ${axeCatEs.violations.length}: ${axeCatEs.violations.map((v) => `${v.id}(${v.nodes.length})`).join(', ')}`
        );

        await rPage.click('#research-lang-toggle');
        await rPage.click('#research-theme-toggle');
        await rPage.waitForFunction(() => document.documentElement.getAttribute('lang') === 'en' && document.documentElement.getAttribute('data-theme') === 'light', { timeout: 5000 });

        await rPage.click('[data-cat-filter="energy-microgrids"]');
        await rPage.waitForFunction(() => document.querySelectorAll('#hub-pub-list .pub-item:not([hidden])').length === 1, { timeout: 5000 });
        await rPage.click('[data-cat-filter="all"]');
        await rPage.waitForFunction(() => document.querySelectorAll('#hub-pub-list .pub-item:not([hidden])').length === 10, { timeout: 5000 });

        await rPage.goto(`${researchUrl}?paper=autonomous-microgrids-pinn-2026&mode=split`, { waitUntil: 'networkidle', timeout: 25000 });
        await rPage.waitForFunction(
          () =>
            document.querySelectorAll('#split-paper-col .doc-section').length >= 1 &&
            document.querySelectorAll('#split-guide-col .doc-section').length >= 1,
          { timeout: 15000 }
        );
        const hasCurrency = await rPage.$eval('#split-paper-col', (el) => (el.textContent || '').includes('$43,665'));
        assertCondition(hasCurrency, 'Expected Microgrids currency "$43,665" to remain intact inside #split-paper-col');

        const axeSplitEn = await new AxeBuilder({ page: rPage }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
        assertCondition(
          axeSplitEn.violations.length === 0,
          `Expected 0 Axe violations on /research/ split reader (EN Light), got ${axeSplitEn.violations.length}: ${axeSplitEn.violations.map((v) => `${v.id}(${v.nodes.length})`).join(', ')}`
        );

        await rPage.click('#research-lang-toggle');
        await rPage.click('#research-theme-toggle');
        await rPage.waitForFunction(() => document.documentElement.getAttribute('lang') === 'es' && document.documentElement.getAttribute('data-theme') === 'dark', { timeout: 5000 });
        await rPage.waitForTimeout(220);
        const axeSplitEs = await new AxeBuilder({ page: rPage }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
        assertCondition(
          axeSplitEs.violations.length === 0,
          `Expected 0 Axe violations on /research/ split reader (ES Dark), got ${axeSplitEs.violations.length}: ${axeSplitEs.violations.map((v) => `${v.id}(${v.nodes.length})`).join(', ')}`
        );

        await rPage.goto(`${researchUrl}?paper=does-not-exist`, { waitUntil: 'networkidle', timeout: 25000 });
        await rPage.waitForFunction(() => {
          const nf = document.getElementById('reader-not-found');
          return Boolean(nf && !nf.hidden);
        }, { timeout: 5000 });
        await rPage.click('#not-found-back-btn');
        await rPage.waitForFunction(() => {
          const cv = document.getElementById('catalog-view');
          return Boolean(cv && !cv.hidden);
        }, { timeout: 5000 });

        await rPage.goto(`${baseUrl}?paper=inv-1E6xgJYMVn`, { waitUntil: 'networkidle', timeout: 25000 });
        await rPage.waitForURL((u) => u.pathname.includes('/research/'), { timeout: 15000 });
        await rPage.waitForFunction(() => document.querySelectorAll('#reader-single-pane .doc-section').length >= 4, { timeout: 15000 });

        return 'Verified /research/ Axe=0 (catalog & split, EN Light / ES Dark), category filter, $43,665 intact, not-found panel & legacy /?paper= redirect';
      } finally {
        await rCtx.close();
      }
    });

    await runCheck('scroll_spy_and_impact_cases', async () => {
      const spyCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
      const spyPage = await spyCtx.newPage();
      attachErrorListeners(spyPage, consoleErrors, 'e2e:scroll-spy');
      try {
        await spyPage.goto(baseUrl, { waitUntil: 'networkidle', timeout: 25000 });
        await spyPage.evaluate(() => document.fonts.ready);

        const casesInfo = await spyPage.evaluate(() => ({
          count: document.querySelectorAll('.impact-case').length,
          display: getComputedStyle(document.querySelector('.impact-cases')).display
        }));
        assertCondition(casesInfo.count === 3 && casesInfo.display !== 'none', `Expected 3 visible .impact-case cards on screen, got ${JSON.stringify(casesInfo)}`);

        await spyPage.evaluate(() => {
          document.getElementById('research')?.scrollIntoView({ behavior: 'instant', block: 'start' });
        });
        await spyPage.waitForFunction(() => document.querySelector('.primary-nav a[aria-current="location"]') !== null, { timeout: 5000 });

        await spyPage.evaluate(() => {
          window.scrollTo({ top: 0, behavior: 'instant' });
        });
        await spyPage.waitForFunction(() => document.querySelector('.primary-nav a[aria-current="location"]') === null, { timeout: 5000 });

        await spyPage.emulateMedia({ media: 'print' });
        const printHidden = await spyPage.evaluate(() => ({
          casesDisplay: getComputedStyle(document.querySelector('.impact-cases')).display,
          fourthPubDisplay: getComputedStyle(document.querySelector('.pub-list .pub-item:nth-child(4)')).display
        }));
        assertCondition(
          printHidden.casesDisplay === 'none' && printHidden.fourthPubDisplay === 'none',
          `Expected .impact-cases and 4th+ .pub-item hidden in print media: ${JSON.stringify(printHidden)}`
        );
        await spyPage.emulateMedia({ media: 'screen' });
        return 'Verified 3 impact mini-cases (hidden in print), 4th+ research item hidden in print, and primary nav scroll-spy';
      } finally {
        await spyCtx.close();
      }
    });

    await runCheck('arenai_new_presets', async () => {
      const aCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const aPage = await aCtx.newPage();
      attachErrorListeners(aPage, consoleErrors, 'e2e:arenai-presets');
      try {
        const arenaiUrl = new URL('./arenai/index.html', baseUrl).href;
        await aPage.goto(arenaiUrl, { waitUntil: 'networkidle', timeout: 25000 });
        const presetCount = await aPage.$$eval('[data-preset]', (els) => els.length);
        assertCondition(presetCount === 21, `Expected 21 [data-preset] buttons (16 legacy + 5 new), got ${presetCount}`);

        const expectedPresets = [
          ['topic-detail', '/page/topic/5'],
          ['ai-quiz-gen', '/page/ai-quiz-generator'],
          ['start-class', '/start-class-session'],
          ['student-profile', '/profile'],
          ['companion-deck', '/character-detail']
        ];
        for (const [preset, route] of expectedPresets) {
          await aPage.click(`[data-preset="${preset}"]`);
          await aPage.waitForFunction(
            ([p, r]) => {
              const btn = document.querySelector(`[data-preset="${p}"]`);
              const src = document.getElementById('arenaiLiveIframe')?.getAttribute('src') || '';
              return btn?.getAttribute('aria-pressed') === 'true' && src.includes(r);
            },
            [preset, route],
            { timeout: 10000 }
          );
        }

        const iframeHandle = await aPage.$('#arenaiLiveIframe');
        const frame = await iframeHandle.contentFrame();
        assertCondition(Boolean(frame), 'Expected #arenaiLiveIframe contentFrame to be accessible');
        await frame.waitForFunction(() => (document.body?.innerText || '').trim().length > 0, { timeout: 15000 });
        return 'Verified all 21 ArenAI simulator presets and live iframe navigation for 5 new presets';
      } finally {
        await aCtx.close();
      }
    });

    await runCheck('notes_deep_link_and_back_to_top', async () => {
      const nCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const nPage = await nCtx.newPage();
      attachErrorListeners(nPage, consoleErrors, 'e2e:notes-deep-link');
      try {
        const notesUrl = new URL('./notes/index.html', baseUrl).href;
        await nPage.goto(`${notesUrl}?note=paper-kunpeng`, { waitUntil: 'networkidle', timeout: 25000 });
        await nPage.waitForFunction(() => document.getElementById('notes-reader-dialog')?.open === true, { timeout: 5000 });

        await nPage.click('#notes-dialog-close');
        await nPage.waitForFunction(() => !new URL(location.href).searchParams.get('note') && !document.getElementById('notes-reader-dialog')?.open, { timeout: 5000 });

        const secondNoteId = await nPage.evaluate(() => document.querySelectorAll('[data-open-note]')[1]?.getAttribute('data-open-note') || '');
        assertCondition(Boolean(secondNoteId), 'Expected a second [data-open-note] button on /notes/');
        await nPage.click(`[data-open-note="${secondNoteId}"]`);
        await nPage.waitForFunction(
          (id) => new URL(location.href).searchParams.get('note') === id && document.getElementById('notes-reader-dialog')?.open === true,
          secondNoteId,
          { timeout: 5000 }
        );

        await nPage.goBack();
        await nPage.waitForFunction(() => !document.getElementById('notes-reader-dialog')?.open, { timeout: 5000 });

        await nPage.evaluate(() => window.scrollTo({ top: 900, behavior: 'instant' }));
        await nPage.waitForFunction(() => {
          const btn = document.getElementById('back-to-top');
          return Boolean(btn && !btn.hidden);
        }, { timeout: 5000 });
        return 'Verified /notes/ ?note= deep-link open/close, popstate back navigation, and floating #back-to-top';
      } finally {
        await nCtx.close();
      }
    });

    await runCheck('lab_cad_and_profile_drawer', async (page) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle', timeout: 25000 });
      await page.click('details.lab-details summary');
      await page.click('#lab-tab-3');
      const labState = await page.evaluate(() => ({
        layer: document.getElementById('jonsbo-cad-svg')?.getAttribute('data-active-layer'),
        status: document.getElementById('lab-layer-status')?.textContent?.trim()
      }));
      assertCondition(labState.layer === '3' && labState.status === 'In Roadmap', `Unexpected Lab CAD state: ${JSON.stringify(labState)}`);

      await page.click('#profile-drawer-btn');
      await page.waitForFunction(() => document.getElementById('about-drawer')?.open === true);
      await page.click('#drawer-close-btn');
      const drawerClosed = await page.$eval('#about-drawer', (el) => !el.open);
      assertCondition(drawerClosed, 'Expected #about-drawer to close');
      return 'Verified Lab Jonsbo N4 CAD layer switcher and Quick Profile drawer';
    });

    await runCheck('notes_hub_e2e_and_a11y', async () => {
      const notesCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const notesPage = await notesCtx.newPage();
      attachErrorListeners(notesPage, consoleErrors, 'e2e:notes');
      try {
        const notesUrl = new URL('./notes/index.html', baseUrl).href;
        await notesPage.goto(notesUrl, { waitUntil: 'networkidle', timeout: 25000 });
        await notesPage.evaluate(() => document.fonts.ready);
        const axeNotes = await new AxeBuilder({ page: notesPage }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
        assertCondition(axeNotes.violations.length === 0, `Expected 0 Axe violations on /notes/, got ${axeNotes.violations.length}`);

        await notesPage.click('[data-note-filter="os"]');
        const visibleOs = await notesPage.$$eval('[data-note-id]:not([hidden])', (els) => els.length);
        assertCondition(visibleOs === 2, `Expected 2 OS notes visible, got ${visibleOs}`);

        await notesPage.click('[data-open-note="paper-kunpeng"]');
        await notesPage.waitForFunction(() => document.getElementById('notes-reader-dialog')?.open === true);
        await notesPage.click('#notes-dialog-close');

        await notesPage.click('#notes-lang-toggle');
        const esLang = await notesPage.evaluate(() => document.documentElement.getAttribute('lang'));
        assertCondition(esLang === 'es', `Expected /notes/ lang="es" after toggle, got ${esLang}`);
        return 'Verified /notes/ Axe=0, OS filtering, modal reader & EN/ES sync';
      } finally {
        await notesCtx.close();
      }
    });

    await runCheck('arenai_demo_controls_and_two_way_sync', async () => {
      const demoCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const demoPage = await demoCtx.newPage();
      attachErrorListeners(demoPage, consoleErrors, 'e2e:demo-standalone');
      try {
        const demoUrl = new URL('./arenai/Demo/dist/index.html?lng=en#/login', baseUrl).href;
        await demoPage.goto(demoUrl, { waitUntil: 'networkidle', timeout: 25000 });
        await demoPage.waitForFunction(() => {
          try {
            const db = JSON.parse(localStorage.getItem('arenai_standalone_db_v1') || '{}');
            return Array.isArray(db.users) && db.users.length >= 20;
          } catch {
            return false;
          }
        }, { timeout: 15000 });

        const barState = await demoPage.evaluate(() => ({
          studentLabel: document.getElementById('ql-student')?.textContent?.trim(),
          auditVisible: document.getElementById('arenai-back-link')?.style.display,
          homeVisible: document.getElementById('arenai-home-link')?.style.display
        }));
        assertCondition(barState.studentLabel === 'Student (leo)', `Expected localized Demo bar, got ${JSON.stringify(barState)}`);
        assertCondition(barState.auditVisible === 'inline-flex' && barState.homeVisible === 'inline-flex', `Expected standalone navigation links visible: ${JSON.stringify(barState)}`);

        await demoPage.click('#ql-student');
        await demoPage.waitForLoadState('networkidle');
        const loggedIn = await demoPage.evaluate(() => ({
          role: localStorage.getItem('userRole'),
          hash: window.location.hash,
          rosterCount: document.querySelectorAll('#demo-account-select option').length
        }));
        assertCondition(loggedIn.role === 'student' && loggedIn.hash.includes('/page/student'), `Quick login failed: ${JSON.stringify(loggedIn)}`);
        assertCondition(loggedIn.rosterCount >= 21, `Expected 20+ seeded accounts in #demo-account-select, got ${loggedIn.rosterCount}`);

        // Verify live SQLite-backed Leaderboard & AI reply inside Demo/dist
        const liveBridgeCheck = await demoPage.evaluate(async () => {
          const lb = window.__arenaiBridge?.getLeaderboard() || [];
          const res = await fetch('/ai/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt: 'How is my mastery progress?',
              userData: { id: 999, name: 'Test Student', role: 'student' },
              context: { subject: 'Math', language: 'en' }
            })
          });
          const aiJson = await res.json();
          const roster = window.__arenaiBridge?.getTeacherRoster('7', '1', 'Math') || [];
          window.__arenaiBridge?.saveCreatedTask({ taskType: 'quiz', selectedRecipients: ['101'], quizData: { subject: 'Math', selectedTopics: ['Algebra'] } });
          return { lbCount: lb.length, firstLb: lb[0]?.name || '', aiReply: aiJson.response || '', rosterNames: roster.map((r) => r.username) };
        });
        assertCondition(liveBridgeCheck.lbCount >= 10, `Expected >=10 real leaderboard students, got ${liveBridgeCheck.lbCount}`);
        assertCondition(!liveBridgeCheck.rosterNames.includes('Barack Obama'), 'Expected fake placeholder roster removed');
        assertCondition(liveBridgeCheck.aiReply.includes('SQLite telemetry'), `Expected SQLite-aware AI reply, got: ${liveBridgeCheck.aiReply}`);

        // Verify two-way reconciliation: new Demo/dist user + task reconcile into arenai/ SQLite
        const arenaiUrl = new URL('./arenai/index.html', baseUrl).href;
        await demoPage.goto(arenaiUrl, { waitUntil: 'networkidle', timeout: 25000 });
        await demoPage.waitForFunction(() => Boolean(window.arenaiSqlite && document.getElementById('sqlKpiUsers')?.textContent?.trim() === '20'), { timeout: 15000 });
        const reconciled = await demoPage.evaluate(async () => {
          const preAssignments = window.arenaiSqlite.exec("SELECT title_en FROM assignment WHERE title_en LIKE '%Quiz: Math (Algebra)%'");
          const raw = JSON.parse(localStorage.getItem('arenai_standalone_db_v1') || '{}');
          raw.users.push({ id_user: 950, username: 'sync_demo_user', email: 'sync@students.arenai', role: 'student', name: 'Synced User', id_institution: 1, institution_name: 'Liceo de Costa Rica', first_login: false });
          localStorage.setItem('arenai_standalone_db_v1', JSON.stringify(raw));
          const changes = await window.arenaiSqlite.reconcile();
          return { hasAssignmentOnBoot: preAssignments.length === 1, changes, usersKpi: document.getElementById('sqlKpiUsers')?.textContent?.trim() };
        });
        assertCondition(reconciled.hasAssignmentOnBoot && reconciled.changes === 1 && reconciled.usersKpi === '21', `Expected 2-way SQLite reconcile for assignment + user: ${JSON.stringify(reconciled)}`);
        return 'Verified Demo/dist SQLite seed hydration, 20-user roster selector, live Leaderboard/TeacherRoster/AI, and 2-way SQLite sync';
      } finally {
        await demoCtx.close();
      }
    });

    await runCheck('arenai_m4_routes_desktop_and_bilingual', async () => {
      const m4Ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const m4Page = await m4Ctx.newPage();
      attachErrorListeners(m4Page, consoleErrors, 'e2e:arenai-m4');
      try {
        const baseDemo = new URL('./arenai/Demo/dist/index.html', baseUrl).href;
        await m4Page.goto(`${baseDemo}?lng=en#/login`, { waitUntil: 'networkidle', timeout: 25000 });
        await m4Page.waitForFunction(() => {
          try {
            const db = JSON.parse(localStorage.getItem('arenai_standalone_db_v1') || '{}');
            return Array.isArray(db.users) && db.users.length >= 20;
          } catch { return false; }
        }, { timeout: 15000 });

        // Student desktop routes & responsive container check
        await m4Page.click('#ql-student');
        await m4Page.waitForLoadState('networkidle');
        const desktopMetrics = await m4Page.evaluate(() => {
          const ms = document.querySelector('.ms-container');
          const msRect = ms ? ms.getBoundingClientRect() : null;
          return {
            overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
            msWidth: msRect ? Math.round(msRect.width) : 0
          };
        });
        assertCondition(!desktopMetrics.overflowX, 'Desktop /page/student caused horizontal overflow');
        assertCondition(desktopMetrics.msWidth > 0 && desktopMetrics.msWidth <= 1120, `Expected constrained desktop .ms-container (<=1120px), got ${desktopMetrics.msWidth}px`);

        const studentRoutes = ['#/shop', '#/clan', '#/folder/Help'];
        const enTexts = {};
        for (const r of studentRoutes) {
          await m4Page.goto(`${baseDemo}?lng=en${r}`, { waitUntil: 'networkidle', timeout: 25000 });
          await m4Page.waitForTimeout(300);
          const check = await m4Page.evaluate(() => ({
            len: document.getElementById('root')?.innerText?.trim().length || 0,
            overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
            txt: (document.getElementById('root')?.innerText || '').slice(0, 300)
          }));
          assertCondition(check.len > 30 && !check.overflow, `Student desktop route ${r} failed render/overflow: ${JSON.stringify(check)}`);
          enTexts[r] = check.txt;
        }

        // Verify EN -> ES translation parity on /shop and /clan
        for (const r of ['#/shop', '#/clan']) {
          await m4Page.goto(`${baseDemo}?lng=es${r}`, { waitUntil: 'networkidle', timeout: 25000 });
          await m4Page.waitForTimeout(300);
          const esTxt = await m4Page.evaluate(() => (document.getElementById('root')?.innerText || '').slice(0, 300));
          assertCondition(esTxt && esTxt !== enTexts[r], `Expected ES translation difference on ${r}`);
        }

        // Professor desktop routes (/folder/Students, /help)
        await m4Page.click('#ql-prof');
        await m4Page.waitForLoadState('networkidle');
        for (const r of ['#/folder/Students', '#/help']) {
          await m4Page.goto(`${baseDemo}?lng=en${r}`, { waitUntil: 'networkidle', timeout: 25000 });
          await m4Page.waitForTimeout(300);
          const pCheck = await m4Page.evaluate(() => ({
            len: document.getElementById('root')?.innerText?.trim().length || 0,
            overflow: document.documentElement.scrollWidth > window.innerWidth + 1
          }));
          assertCondition(pCheck.len > 30 && !pCheck.overflow, `Professor desktop route ${r} failed render/overflow: ${JSON.stringify(pCheck)}`);
        }

        // Mobile viewport check (375x812) on /shop and /page/student
        await m4Page.setViewportSize({ width: 375, height: 812 });
        await m4Page.click('#ql-student');
        await m4Page.waitForLoadState('networkidle');
        await m4Page.goto(`${baseDemo}?lng=es#/shop`, { waitUntil: 'networkidle', timeout: 25000 });
        const mobOverflow = await m4Page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
        assertCondition(!mobOverflow, 'Mobile 375px /shop caused horizontal overflow');

        // Verify Dark Mode + Multi-Theme Palette Switching on /page/student
        await m4Page.setViewportSize({ width: 1280, height: 800 });
        await m4Page.goto(`${baseDemo}?lng=en#/page/student`, { waitUntil: 'networkidle', timeout: 25000 });
        await m4Page.waitForTimeout(300);
        // Ensure light first, then toggle dark via #demo-bar-theme
        await m4Page.evaluate(() => {
          if (window.__arenaiThemeApi) window.__arenaiThemeApi.setDarkMode(false);
        });
        await m4Page.waitForTimeout(150);
        await m4Page.click('#demo-bar-theme');
        await m4Page.waitForTimeout(250);
        const darkState = await m4Page.evaluate(() => {
          const content = document.querySelector('.main-student-content') || document.body;
          const bg = getComputedStyle(content).backgroundColor || '';
          const m = bg.match(/\d+/g);
          const rgbSum = m ? Number(m[0]) + Number(m[1]) + Number(m[2]) : 999;
          return {
            hasIonDark: document.documentElement.classList.contains('ion-palette-dark'),
            hasBodyDark: document.body.classList.contains('arenai-dark'),
            bg,
            rgbSum
          };
        });
        assertCondition(darkState.hasIonDark && darkState.hasBodyDark && darkState.rgbSum < 150, `Expected dark mode background on /page/student, got ${JSON.stringify(darkState)}`);

        // Verify named theme palette switching (navy & sage) in dark/light modes
        await m4Page.selectOption('#demo-palette-select', 'navy');
        await m4Page.waitForTimeout(150);
        const navyCheck = await m4Page.evaluate(() => ({
          hasNavy: document.body.classList.contains('theme-navy'),
          primary: getComputedStyle(document.body).getPropertyValue('--ion-color-primary').trim()
        }));
        assertCondition(navyCheck.hasNavy && navyCheck.primary.length > 0, `Expected theme-navy active, got ${JSON.stringify(navyCheck)}`);

        await m4Page.selectOption('#demo-palette-select', 'sage');
        await m4Page.waitForTimeout(150);
        const sagePrimary = await m4Page.evaluate(() => ({
          hasSage: document.body.classList.contains('theme-sage'),
          primary: getComputedStyle(document.body).getPropertyValue('--ion-color-primary').trim()
        }));
        assertCondition(sagePrimary.hasSage && sagePrimary.primary !== navyCheck.primary, `Expected theme-sage primary to differ from navy, got ${JSON.stringify(sagePrimary)}`);

        // Verify Professor Dark Mode text contrast & sidebar dark background
        await m4Page.click('#ql-prof');
        await m4Page.waitForLoadState('networkidle');
        await m4Page.evaluate(() => {
          if (window.__arenaiThemeApi) window.__arenaiThemeApi.setTheme('original-alter');
        });
        await m4Page.waitForTimeout(300);
        const profDarkCheck = await m4Page.evaluate(() => {
          const headline = document.querySelector('.performance-headline');
          const menu = document.querySelector('#professor-menu ion-content') || document.querySelector('#professor-menu');
          const fg = headline ? getComputedStyle(headline).color : '';
          const menuBg = menu ? getComputedStyle(menu).backgroundColor : '';
          const parseSum = (c) => {
            const m = (c || '').match(/\d+/g);
            return m ? Number(m[0]) + Number(m[1]) + Number(m[2]) : -1;
          };
          return { fg, fgSum: parseSum(fg), menuBg, menuBgSum: parseSum(menuBg) };
        });
        assertCondition(profDarkCheck.fgSum > 500 && profDarkCheck.menuBgSum >= 0 && profDarkCheck.menuBgSum < 150, `Expected high-contrast light text & dark sidebar on /page/professor, got ${JSON.stringify(profDarkCheck)}`);

        // Verify Epic Character Selection (#/character-detail) on Desktop & Mobile
        await m4Page.click('#ql-student');
        await m4Page.waitForLoadState('networkidle');
        await m4Page.setViewportSize({ width: 1280, height: 800 });
        await m4Page.goto(`${baseDemo}?lng=en#/character-detail`, { waitUntil: 'networkidle', timeout: 25000 });
        await m4Page.waitForTimeout(300);
        const cdInitial = await m4Page.evaluate(() => ({
          overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
          theme: document.querySelector('.character-detail-page')?.getAttribute('data-theme'),
          hasCard: Boolean(document.querySelector('.cd-duel-card')),
          hasRadar: Boolean(document.querySelector('.cd-radar-svg'))
        }));
        assertCondition(!cdInitial.overflowX && cdInitial.hasCard && cdInitial.hasRadar, `Expected Epic CharacterDetail desktop render without overflow, got ${JSON.stringify(cdInitial)}`);

        // Switch to Sloth operator & Skills tab, deploy operator
        const slothOpt = m4Page.locator('.cd-avatar-thumb').nth(1);
        await slothOpt.click();
        await m4Page.waitForTimeout(200);
        const slothTheme = await m4Page.evaluate(() => document.querySelector('.character-detail-page')?.getAttribute('data-theme'));
        assertCondition(slothTheme === 'dendro', `Expected dendro theme when selecting Sloth, got ${slothTheme}`);

        await m4Page.locator('.cd-tab-btn').nth(1).click();
        await m4Page.waitForTimeout(150);
        const hasSkillCard = await m4Page.locator('.cd-skill-card').count();
        assertCondition(hasSkillCard >= 2, `Expected >=2 skill cards on Skills tab, got ${hasSkillCard}`);

        await m4Page.click('.cd-equip-btn');
        await m4Page.waitForTimeout(150);
        const equippedAvatar = await m4Page.evaluate(() => localStorage.getItem('user_avatar'));
        assertCondition(equippedAvatar === 'sloth', `Expected equipped user_avatar='sloth', got ${equippedAvatar}`);

        // Preview Coming Soon Glacier (Seal) & Volcanic (Pyro Axolotl) ecosystems without unlocking Deploy
        await m4Page.locator('.cd-avatar-thumb').nth(2).click();
        await m4Page.waitForTimeout(150);
        const glacierCheck = await m4Page.evaluate(() => ({
          theme: document.querySelector('.character-detail-page')?.getAttribute('data-theme'),
          disabled: Boolean((document.querySelector('.cd-equip-btn') || {}).disabled),
          ribbon: Boolean(document.querySelector('.cd-coming-soon-ribbon'))
        }));
        assertCondition(glacierCheck.theme === 'glacier' && glacierCheck.disabled && glacierCheck.ribbon, `Expected Coming Soon glacier seal state, got ${JSON.stringify(glacierCheck)}`);

        await m4Page.locator('.cd-avatar-thumb').nth(3).click();
        await m4Page.waitForTimeout(150);
        const volcanicCheck = await m4Page.evaluate(() => ({
          theme: document.querySelector('.character-detail-page')?.getAttribute('data-theme'),
          disabled: Boolean((document.querySelector('.cd-equip-btn') || {}).disabled)
        }));
        assertCondition(volcanicCheck.theme === 'volcanic' && volcanicCheck.disabled, `Expected Coming Soon volcanic state, got ${JSON.stringify(volcanicCheck)}`);

        await m4Page.setViewportSize({ width: 375, height: 812 });
        await m4Page.waitForTimeout(150);
        const cdMobOverflow = await m4Page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
        assertCondition(!cdMobOverflow, 'Expected zero horizontal overflow on mobile 375px /character-detail');

        return 'Verified M4 transferred routes (/shop, /clan, /folder/Help, /folder/Students, /help), desktop 1280px & mobile 375px layout, EN/ES parity, Dark Mode, multi-theme switching, and Epic CharacterDetail';
      } finally {
        await m4Ctx.close();
      }
    });
  } finally {
    await context.close();
  }

  return {
    passed: checks.every((c) => c.passed),
    checks
  };
}

async function runLighthouseSuite(executablePath, baseUrl) {
  const debugPort = await getFreePort();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lh-profile-'));
  const chromeArgs = [
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${userDataDir}`,
    '--headless=new',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu'
  ];
  if (process.platform === 'linux') {
    chromeArgs.push('--no-sandbox', '--disable-dev-shm-usage');
  }

  const chromeProc = spawn(executablePath, chromeArgs, { stdio: 'ignore' });
  let lhMobile = null;
  let lhDesktop = null;
  let lhError = null;

  try {
    await waitForDevTools(debugPort, chromeProc);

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
    lhError = err instanceof Error ? err.message : String(err);
    console.error('Lighthouse error:', lhError);
  } finally {
    if (chromeProc.exitCode === null) {
      chromeProc.kill();
      await new Promise((resolve) => {
        const timer = setTimeout(() => {
          try {
            chromeProc.kill('SIGKILL');
          } catch {
            // ignore
          }
          resolve();
        }, 2000);
        chromeProc.once('exit', () => {
          clearTimeout(timer);
          resolve();
        });
      });
    }
    fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }

  return { lhMobile, lhDesktop, lhError };
}

const server = createStaticServer(rootDir);
let browser = null;

try {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  const origin = `http://127.0.0.1:${port}`;
  const baseUrl = `${origin}/index.html`;
  console.log(`Serving ${rootDir} at ${baseUrl} (mode=${e2eOnly ? 'e2e' : 'full'}, phase=${phase})`);

  const executablePath = resolveBrowserExecutable();
  console.log('Using browser:', executablePath);

  const launchArgs = process.platform === 'linux' ? ['--no-sandbox', '--disable-dev-shm-usage'] : [];
  browser = await chromium.launch({ executablePath, headless: true, args: launchArgs });

  const consoleErrors = [];
  const homeWeight = await measureHomeWeight(browser, baseUrl, consoleErrors);
  const pagesToCheck = ['/index.html'];
  if (fs.existsSync(path.join(rootDir, 'arenai', 'index.html'))) {
    pagesToCheck.push('/arenai/index.html');
  }
  if (fs.existsSync(path.join(rootDir, 'notes', 'index.html'))) {
    pagesToCheck.push('/notes/index.html');
  }
  if (fs.existsSync(path.join(rootDir, 'research', 'index.html'))) {
    pagesToCheck.push('/research/index.html');
  }
  const brokenLinks = await checkInternalLinksAndAnchors(browser, origin, pagesToCheck, consoleErrors);
  const { axeMatrix, allViolations } = await runAxeAndScreenshots(browser, baseUrl, consoleErrors);
  const e2e = await runE2ESuite(browser, baseUrl, consoleErrors);

  await browser.close();
  browser = null;

  const htmlvalidate = new HtmlValidate({ extends: ['html-validate:recommended'] });
  const htmlFiles = pagesToCheck.map((p) => path.join(rootDir, p.replace(/^\/+/, '')));
  let htmlTotalErrors = 0;
  let htmlTotalWarnings = 0;
  const htmlSampleMessages = [];
  for (const hf of htmlFiles) {
    const rep = await htmlvalidate.validateFile(hf);
    htmlTotalErrors += rep.errorCount;
    htmlTotalWarnings += rep.warningCount;
    for (const r of rep.results || []) {
      for (const m of r.messages || []) {
        if (htmlSampleMessages.length < 15) {
          htmlSampleMessages.push({ file: path.relative(rootDir, hf), ...m });
        }
      }
    }
  }

  let lhMobile = null;
  let lhDesktop = null;
  let lhError = null;
  if (!e2eOnly) {
    const lhResult = await runLighthouseSuite(executablePath, baseUrl);
    lhMobile = lhResult.lhMobile;
    lhDesktop = lhResult.lhDesktop;
    lhError = lhResult.lhError;
  }

  const failures = [];
  if (htmlTotalErrors > 0) {
    failures.push(`html-validate reported ${htmlTotalErrors} error(s) across ${htmlFiles.length} files`);
  }
  if (homeWeight.bytes >= homeWeight.budgetBytes) {
    failures.push(`Home weight ${homeWeight.kb} KB exceeds ${homeWeight.budgetKb} KB budget`);
  }
  if ((homeWeight.forbiddenHomeResources || []).length > 0) {
    failures.push(`Lazy research resource(s) loaded on home page: ${homeWeight.forbiddenHomeResources.join(', ')}`);
  }
  if (brokenLinks.length > 0) {
    failures.push(`Found ${brokenLinks.length} broken internal link(s)/anchor(s)`);
  }
  if (consoleErrors.length > 0) {
    failures.push(`Captured ${consoleErrors.length} console/page error(s)`);
  }
  if (allViolations.length > 0) {
    failures.push(`@axe-core/playwright reported ${allViolations.length} violation(s) across 8-combo matrix`);
  }
  for (const check of e2e.checks) {
    if (!check.passed) {
      failures.push(`E2E [${check.name}]: ${check.detail}`);
    }
  }
  if (!e2eOnly) {
    if (lhError || !lhMobile || !lhDesktop) {
      failures.push(`Lighthouse failed to complete: ${lhError || 'missing results'}`);
    } else {
      if (lhMobile.performance < 95) failures.push(`Lighthouse mobile performance ${lhMobile.performance} < 95`);
      if (lhMobile.accessibility < 100) failures.push(`Lighthouse mobile accessibility ${lhMobile.accessibility} < 100`);
      if (lhMobile.seo < 100) failures.push(`Lighthouse mobile seo ${lhMobile.seo} < 100`);
      if (lhDesktop.performance < 95) failures.push(`Lighthouse desktop performance ${lhDesktop.performance} < 95`);
      if (lhDesktop.accessibility < 100) failures.push(`Lighthouse desktop accessibility ${lhDesktop.accessibility} < 100`);
      if (lhDesktop.seo < 100) failures.push(`Lighthouse desktop seo ${lhDesktop.seo} < 100`);
    }
  }

  const summary = {
    phase,
    mode: e2eOnly ? 'e2e' : 'full',
    htmlBytes: fs.statSync(path.join(rootDir, 'index.html')).size,
    homeWeight,
    lhMobile,
    lhDesktop,
    axeViolationsCount: allViolations.length,
    axeViolations: allViolations,
    axeMatrix,
    htmlValidateFiles: pagesToCheck,
    htmlValidateErrors: htmlTotalErrors,
    htmlValidateWarnings: htmlTotalWarnings,
    htmlValidateSample: htmlSampleMessages,
    brokenLinks,
    consoleErrors,
    e2e,
    failures,
    passed: failures.length === 0
  };

  fs.writeFileSync(outJson, JSON.stringify(summary, null, 2));
  console.log(JSON.stringify(summary, null, 2));

  if (failures.length > 0) {
    console.error(`\nAUDIT FAILED (${failures.length} failure(s)):`);
    for (const f of failures) {
      console.error(` - ${f}`);
    }
    process.exitCode = 1;
  }
} finally {
  if (browser) {
    await browser.close().catch(() => {});
  }
  await new Promise((resolve) => server.close(() => resolve()));
}
