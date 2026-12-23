import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, statSync, createReadStream, existsSync } from 'node:fs';
import { resolve, join, extname } from 'node:path';

const root = resolve('.');
const candidates = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome'
].filter(Boolean);
const pwExecutable = chromium.executablePath();
const executablePath =
  candidates.find((p) => existsSync(p)) ||
  (pwExecutable && existsSync(pwExecutable) ? pwExecutable : undefined);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2'
};

const server = createServer((req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    let filePath = resolve(join(root, pathname === '/' ? 'index.html' : pathname.slice(1)));
    if (statSync(filePath).isDirectory()) filePath = join(filePath, 'index.html');
    const ext = extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    createReadStream(filePath).pipe(res);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const targets = [
  {
    lang: 'en',
    filename: 'Leonardo-Escobar-CV.pdf',
    expectedPubTitle: 'Diffractive Photonic Computing'
  },
  {
    lang: 'es',
    filename: 'Leonardo-Escobar-CV-ES.pdf',
    expectedPubTitle: 'Computación Fotónica Difractiva'
  }
];

const failures = [];
let browser;

try {
  browser = await chromium.launch({
    ...(executablePath ? { executablePath } : {}),
    headless: true,
    args: process.platform === 'linux' ? ['--no-sandbox', '--disable-dev-shm-usage'] : []
  });

  for (const target of targets) {
    const context = await browser.newContext();
    try {
      const page = await context.newPage();
      await page.goto(`http://127.0.0.1:${port}/?lang=${target.lang}`, {
        waitUntil: 'networkidle'
      });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(
        ({ lang, expectedPubTitle }) =>
          document.documentElement.getAttribute('lang') === lang &&
          Array.from(document.querySelectorAll('[data-pub-field="title"]')).some((el) =>
            (el.textContent || '').includes(expectedPubTitle)
          ),
        target,
        { timeout: 10000 }
      );

      const pdfPath = resolve(root, target.filename);
      await page.pdf({
        path: pdfPath,
        format: 'Letter',
        printBackground: false,
        margin: { top: '8mm', bottom: '8mm', left: '10mm', right: '10mm' }
      });

      const pdfBytes = readFileSync(pdfPath);
      const pageMatches = pdfBytes.toString('latin1').match(/\/Type\s*\/Page(?!s)\b/g) || [];
      const pageCount = pageMatches.length;
      console.log(
        `Generated ${target.filename} (${Math.round(pdfBytes.length / 1024)} KB, ${pageCount} pages)`
      );
      if (pageCount !== 2) {
        failures.push(`${target.filename}: expected 2 pages, got ${pageCount}`);
      }
    } finally {
      await context.close();
    }
  }
} finally {
  await browser?.close();
  server.close();
}

if (failures.length > 0) {
  console.error('PDF page count verification failed:\n' + failures.join('\n'));
  process.exit(1);
}
