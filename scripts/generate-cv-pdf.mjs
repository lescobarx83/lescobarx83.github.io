import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, statSync, createReadStream, existsSync } from 'node:fs';
import { resolve, join, extname } from 'node:path';

const root = resolve('.');
const candidates = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
];
const executablePath = candidates.find((p) => existsSync(p));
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

const browser = await chromium.launch({ executablePath, headless: true });
const page = await browser.newPage();
await page.goto(`http://127.0.0.1:${port}/?lang=en`, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);

const pdfPath = resolve(root, 'Leonardo-Escobar-CV.pdf');
await page.pdf({
  path: pdfPath,
  format: 'Letter',
  printBackground: false,
  margin: { top: '8mm', bottom: '8mm', left: '10mm', right: '10mm' }
});

await browser.close();
server.close();

const pdfBytes = readFileSync(pdfPath);
const pageMatches = pdfBytes.toString('latin1').match(/\/Type\s*\/Page(?!s)\b/g) || [];
console.log(`Generated Leonardo-Escobar-CV.pdf (${Math.round(pdfBytes.length / 1024)} KB, ${pageMatches.length} pages)`);
