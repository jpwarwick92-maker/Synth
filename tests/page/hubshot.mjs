// The hub page's own checks and review pictures for one variant hub layout: the face, the
// face with the underside shown, and the hub beside the synth at one scale.
//
//   node tests/page/hubshot.mjs build/hub-variants/x/site x out-dir
//
// The site must hold layouts/x.json (the hub variant) and layouts/a3.json (the synth it is
// shown beside). Prints the page's problem list (window.__hub.problems).
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const siteDir = path.resolve(process.argv[2]);
const name = process.argv[3];
const outDir = path.resolve(process.argv[4]);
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
const hub = JSON.parse(await readFile(path.join(siteDir, `layouts/${name}.json`), 'utf8'));
const synth = JSON.parse(await readFile(path.join(siteDir, 'layouts/a3.json'), 'utf8'));
const browser = await chromium.launch();
const url = `http://127.0.0.1:${server.address().port}/hub.html?layout=${name}`;

// the hub alone, about 4 px per mm (the page caps the hub at 460 px wide)
const page = await browser.newPage({ viewport: { width: 700, height: Math.round(hub.panel.height * 4 + 600) } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url);
await page.waitForFunction(() => window.__hub, null, { timeout: 20000 });
await page.waitForTimeout(800);
const problems = await page.evaluate(() => window.__hub.problems);
const panel = page.locator('#panelwrap');
await panel.screenshot({ path: path.join(outDir, 'face.png') });
await page.evaluate(() => document.getElementById('under-toggle').click());
await page.waitForTimeout(400);
await panel.screenshot({ path: path.join(outDir, 'underside.png') });

// beside the synth: the page sizes the pair for a 676 mm synth, so set the widths for this one
const pw = Math.round((synth.panel.width + 20 + hub.panel.width) * 4 + 100);
const pair = await browser.newPage({ viewport: { width: pw, height: Math.round(Math.max(synth.panel.height, hub.panel.height) * 4 + 400) } });
await pair.goto(url);
await pair.waitForFunction(() => window.__hub, null, { timeout: 20000 });
await pair.evaluate(() => document.getElementById('pair-toggle').click());
await pair.waitForTimeout(1500);
await pair.evaluate(([s, h]) => {
  const total = s + 20 + h, $ = (id) => document.getElementById(id);
  $('synthwrap').style.width = `${(s / total) * 100}%`;
  $('synthwrap').style.marginRight = `${(20 / total) * 100}%`;
  $('panelwrap').style.width = `${(h / total) * 100}%`;
  $('pair').style.maxWidth = 'none';
}, [synth.panel.width, hub.panel.width]);
await pair.waitForTimeout(500);
await pair.locator('#pair').screenshot({ path: path.join(outDir, 'pair.png') });

console.log(`${hub.name}: ${hub.panel.width} x ${hub.panel.height} mm, ${problems.length} problems${errors.length ? `, ${errors.length} page errors` : ''}`);
for (const p of problems) console.log('  ' + p);
for (const e of errors) console.log('  page error: ' + e);
await browser.close();
server.close();
