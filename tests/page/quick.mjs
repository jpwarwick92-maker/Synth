// A quick layout check for iterating on a variant: only the layout rules of the page tests
// (spacing, grid, lettering overlaps and breathing room, engraved line widths, underside),
// in a few seconds instead of the full run's minutes. The full run is still the verdict.
//
//   node tests/page/quick.mjs build/variants/x/site
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const siteDir = path.resolve(process.argv[2]);
// the overlap and breathing-room checks are the page tests' own, read out of run.mjs
const src = await readFile(new URL('./run.mjs', import.meta.url), 'utf8');
const fcSrc = src.slice(src.indexOf('const findClashes ='), src.indexOf('}, room);') + 8);
const findClashes = (0, eval)(fcSrc.replace('const findClashes =', '(') + ')');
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
const page = await browser.newPage({ viewport: { width: 1500, height: 1400 } });   // the page tests' size
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForFunction(() => window.__synth && window.__synth.underside, null, { timeout: 20000 });
const out = [];
const report = (what, list) => { if (list.length) out.push(`${what}:\n  ${list.join('\n  ')}`); };

const r = layout.rules;
const round = layout.controls.filter((c) => ['knob', 'selector', 'encoder', 'toggle'].includes(c.type));
const faders = layout.controls.filter((c) => c.type === 'fader');
const tight = [];
for (let i = 0; i < round.length; i++) for (let j = i + 1; j < round.length; j++) {
  const d = Math.hypot(round[i].x - round[j].x, round[i].y - round[j].y);
  if (d < r.knobSpacingMin) tight.push(`${round[i].id}/${round[j].id} ${d.toFixed(1)} mm`);
}
for (let i = 0; i < faders.length; i++) for (let j = i + 1; j < faders.length; j++) {
  const d = Math.hypot(faders[i].x - faders[j].x, faders[i].y - faders[j].y);
  if (d < r.faderSpacingMin) tight.push(`${faders[i].id}/${faders[j].id} ${d.toFixed(1)} mm`);
}
for (const f of faders) for (const c of round)
  if (Math.abs(f.x - c.x) < 18 && Math.abs(f.y - c.y) < f.travel / 2 + 12) tight.push(`${f.id}/${c.id} too close`);
report('spacing', tight);

const rows = new Map();
for (const s of layout.sections) { if (!rows.has(s.y)) rows.set(s.y, []); rows.get(s.y).push(s); }
const edges = [...rows.values()].map((q) => q.sort((a, b) => a.x - b.x).flatMap((s) => [s.x, s.x + s.w]).join(' '));
const grid = [];
if (!(rows.size === 2 && new Set(edges).size === 1)) grid.push(`rows ${rows.size}; upright edges per row: ${edges.join(' | ')}`);
if (![...rows.values()].every((q) => new Set(q.map((s) => s.h)).size === 1)) grid.push('sections in a row differ in height');
const gaps = new Set();
for (const q of rows.values()) for (let k = 1; k < q.length; k++) gaps.add(q[k].x - (q[k - 1].x + q[k - 1].w));
const ys = [...rows.keys()].sort((a, b) => a - b);
for (let k = 1; k < ys.length; k++) gaps.add(ys[k] - (ys[k - 1] + rows.get(ys[k - 1])[0].h));
if (gaps.size !== 1) grid.push(`gaps differ: ${[...gaps].join(', ')}`);
const first = [...rows.values()][0];
if (first[0].x !== layout.panel.width - (first.at(-1).x + first.at(-1).w)) grid.push('margins differ at the two ends');
const outside = layout.controls.filter((c) => !layout.sections.some((s) => c.x > s.x + 3 && c.x < s.x + s.w - 3 && c.y > s.y + 8 && c.y < s.y + s.h - 3)).map((c) => c.id);
if (outside.length) grid.push(`outside every section: ${outside.join(', ')}`);
report('grid', grid);

report('overlaps', await findClashes(page));
report('breathing room', (await findClashes(page, { lettering: r.letteringGapMin, body: r.sectionPaddingBody, text: r.sectionPaddingText, ends: r.sectionPaddingEnds })).filter((m) => m.includes(' within ')));
if (r.engraveMinLine) report('engraved lines', await page.evaluate((min) => {
  const o = new Set();
  for (const e of document.querySelectorAll('#panel .section, #panel .bracket, #panel .tick, #panel .picto path')) {
    const w = parseFloat(getComputedStyle(e).strokeWidth);
    if (!(w >= min - 1e-6)) o.add(`${e.getAttribute('class') || e.parentNode.getAttribute('class')} ${w} mm`);
  }
  return [...o];
}, r.engraveMinLine));
report('underside', await page.evaluate(() => window.__synth.underside));
report('page errors', errors);
console.log(`${layout.name}: ${layout.panel.width} x ${layout.panel.height} mm`);
console.log(out.length ? out.join('\n') : 'layout checks: all clear');
await browser.close();
server.close();
