// Reads the clock hub's panel geometry out of the mockup page (web/hub.html), so the layer
// files are cut from exactly what the page draws and checks. Writes out/hub-panel.json:
//   - every engraved line (section borders, brackets, ticks and leaders, pictograms, the
//     display bezel) as a polyline in panel millimetres, with its stroke width;
//   - every engraved letter as a glyph placed where the browser set it (font, weight, size,
//     baseline position), for build_layers.py to turn into outlines with the Orbitron font;
//   - the underside shapes the page's checks use: shield holes, lug cut-outs in the steel, lit
//     pockets, LED tiles, selector boards, LED holes and wire exits;
//   - the controls, the display and the badges.
// Panel millimetres: x to the right and y down from the panel's top-left corner, seen from the front.
//
// Run from the repo (needs the page tests' Playwright, as tests/page does):
//   node hardware/hub-panel/export_layers.mjs [layout-name]
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../..');
const require = createRequire(path.join(repo, 'tests/page/package.json'));
const { chromium } = require('playwright');
process.env.PLAYWRIGHT_BROWSERS_PATH ||= 'E:/Jon/tools/ms-playwright';

const name = process.argv[2] || 'hub';
if (!/^[a-z0-9-]+$/.test(name)) throw new Error(`layout name "${name}": letters, digits and hyphens only`);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.ttf': 'font/ttf' };
const server = createServer(async (req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const f = path.join(repo, p.startsWith('/layouts/') ? '' : 'web', path.normalize(p));
  if (!f.startsWith(repo)) { res.writeHead(403); res.end(); return; }
  try { res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(await readFile(f)); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1400, height: 1100 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${server.address().port}/hub.html?layout=${name}`);
  await page.waitForFunction(() => window.__hub, null, { timeout: 15000 });
  if (errors.length) throw new Error('page errors:\n  ' + errors.join('\n  '));

  const data = await page.evaluate(() => {
    const svg = document.querySelector('#panel');
    const { layout, problems } = window.__hub;
    // the engraving is the same whatever the mock state: drop lit states before reading widths
    for (const e of svg.querySelectorAll('.on')) e.classList.remove('on');
    const toPanel = svg.getScreenCTM().inverse();
    const mat = (e) => toPanel.multiply(e.getScreenCTM());
    const r4 = (v) => Math.round(v * 1e4) / 1e4;
    const at = (m, x, y) => { const p = new DOMPoint(x, y).matrixTransform(m); return [r4(p.x), r4(p.y)]; };

    // ---- engraved lines
    const strokes = [];
    const sample = (e, step) => {
      const m = mat(e), n = Math.max(2, Math.ceil(e.getTotalLength() / step) + 1), L = e.getTotalLength();
      const pts = [];
      for (let i = 0; i < n; i++) { const p = e.getPointAtLength((L * i) / (n - 1)); pts.push(at(m, p.x, p.y)); }
      return pts;
    };
    const lineOf = (e) => {
      const m = mat(e), tag = e.tagName;
      if (tag === 'line') return { pts: [at(m, +e.getAttribute('x1'), +e.getAttribute('y1')), at(m, +e.getAttribute('x2'), +e.getAttribute('y2'))], closed: false };
      if (tag === 'polyline' || tag === 'polygon') return { pts: [...e.points].map((p) => at(m, p.x, p.y)), closed: tag === 'polygon' };
      if (tag === 'rect' && !(+e.getAttribute('rx'))) {
        const x = +e.getAttribute('x'), y = +e.getAttribute('y'), w = +e.getAttribute('width'), h = +e.getAttribute('height');
        return { pts: [at(m, x, y), at(m, x + w, y), at(m, x + w, y + h), at(m, x, y + h)], closed: true };
      }
      const pts = sample(e, e.closest('.picto') ? 0.08 : 0.2);
      const closed = /[zZ]\s*$/.test(e.getAttribute('d') || '') || tag === 'rect' || tag === 'circle';
      if (closed) pts.pop();
      return { pts, closed };
    };
    for (const e of svg.querySelectorAll('.section, .bracket, .tick, .picto path, .bezel')) {
      if (e.closest('.underside')) continue;
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.stroke === 'none') continue;
      const cls = e.closest('.picto') ? 'picto' : e.getAttribute('class');
      strokes.push({ cls, width: parseFloat(cs.strokeWidth), ...lineOf(e) });
    }

    // ---- engraved letters: each glyph at its baseline origin, as the browser laid it out
    const glyphs = [];
    for (const t of svg.querySelectorAll('text.stitle, text.label, text.stop, text.ptext')) {
      if (t.closest('.underside')) continue;
      const cs = getComputedStyle(t), m = mat(t);
      const scale = Math.hypot(m.a, m.b);
      const upper = cs.textTransform === 'uppercase';
      const s = t.textContent;
      for (let i = 0; i < t.getNumberOfChars(); i++) {
        const ch = upper ? s[i].toUpperCase() : s[i];
        if (ch.trim() === '') continue;
        const p = t.getStartPositionOfChar(i);
        glyphs.push({ ch, at: at(m, p.x, p.y), rot: r4(t.getRotationOfChar(i) + (Math.atan2(m.b, m.a) * 180) / Math.PI),
          size: r4(parseFloat(cs.fontSize) * scale), weight: +cs.fontWeight, cls: t.getAttribute('class') });
      }
    }

    // ---- the underside shapes, as the page's checks placed them
    const shape = (e) => e.tagName === 'circle'
      ? { c: [r4(+e.getAttribute('cx')), r4(+e.getAttribute('cy'))], r: r4(+e.getAttribute('r')) }
      : { x0: r4(+e.getAttribute('x')), y0: r4(+e.getAttribute('y')), x1: r4(+e.getAttribute('x') + +e.getAttribute('width')), y1: r4(+e.getAttribute('y') + +e.getAttribute('height')) };
    const under = {};
    for (const cls of ['uhole', 'ubody', 'ucut', 'upocket', 'utile', 'usteel', 'uwire', 'uwindow', 'uled'])
      under[cls] = [...svg.querySelectorAll(`.underside .${cls}:is(circle, rect)`)].map(shape);
    // the generic selector boards behind the steel: a convex outline, with the bushing and pin
    // holes that follow it in the drawing
    under.uboard = [...svg.querySelectorAll('.underside polygon.uboard')].map((e) => {
      const holes = [];
      for (let n = e.nextElementSibling; n && n.classList.contains('uboardhole'); n = n.nextElementSibling) holes.push(shape(n));
      return { pts: e.getAttribute('points').trim().split(/\s+/).map((q) => q.split(',').map((v) => r4(+v))), holes };
    });

    return {
      layout: layout.name, problems,
      panel: { w: layout.panel.width, h: layout.panel.height, r: +svg.querySelector('.plate').getAttribute('rx') || 0 },
      controls: layout.controls.map((c) => ({ id: c.id, type: c.type, size: c.size || null, x: c.x, y: c.y, underRot: c.underRot || 0, stops: c.stops || null })),
      display: layout.display, displayModule: layout.underside?.display || null,
      selectorBoard: layout.underside?.selectorBoard || null,
      lightLens: layout.sizes?.light || 6,
      badges: layout.badges || [], sections: layout.sections || [],
      strokes, glyphs, under,
    };
  });
  if (data.problems.length) console.warn(`warning: the page reports ${data.problems.length} layout problem(s):\n  ` + data.problems.join('\n  '));
  await mkdir(path.join(here, 'out'), { recursive: true });
  const out = path.join(here, 'out', `${name}-panel.json`);
  await writeFile(out, JSON.stringify(data, null, 1));
  const u = data.under;
  console.log(`layout ${data.layout} (${data.panel.w} x ${data.panel.h} mm): ${data.strokes.length} engraved lines, ${data.glyphs.length} letters, ${u.uhole.length} shield holes, ${u.ucut.length} lug cut-outs, ${u.upocket.length} lit pockets, ${u.utile.length} tiles and pads, ${u.usteel.length} LED holes, ${u.uwire.length} wire exits, ${u.uwindow.length} light windows, ${u.uboard.length} selector boards`);
  console.log(`wrote ${out}`);
} finally {
  await browser.close();
  server.close();
}
