// Screenshots of a built site's panel for layout review: the face, and the face with the
// underside shown (bodies, nuts, tiles, boards; clashes in red).
//
//   node tests/page/shoot.mjs build/variants/x/site out-dir
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const siteDir = path.resolve(process.argv[2]);
const outDir = path.resolve(process.argv[3]);
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const body = await readFile(path.join(siteDir, path.normalize(p)));
    res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const layout = JSON.parse(await readFile(path.join(siteDir, 'layouts/synth.json'), 'utf8'));
const browser = await chromium.launch();
// about 4 px per mm, whatever the panel's size
const page = await browser.newPage({ viewport: { width: Math.round(layout.panel.width * 4 + 200), height: Math.round(layout.panel.height * 4 + 600) } });
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForFunction(() => window.__synth && window.__synth.underside, null, { timeout: 20000 });
await page.evaluate(() => document.getElementById('start')?.remove());
await page.waitForTimeout(800);
const panel = page.locator('#panel');
await panel.screenshot({ path: path.join(outDir, 'face.png') });
await page.evaluate(() => document.getElementById('under-toggle').click());
await page.waitForTimeout(400);
await panel.screenshot({ path: path.join(outDir, 'underside.png') });
const under = await page.evaluate(() => window.__synth.underside);
console.log(`${layout.name}: ${layout.panel.width} x ${layout.panel.height} mm, ${under.length} underside clashes`);
for (const u of under) console.log('  ' + u);
await browser.close();
server.close();
