// The clock hub's face (layouts/hub.json), drawn by the synth page's own panel code, with a
// stand-in for the hub's behaviour so the face can be judged working: the display, the Beat
// light and the lit names. This is a mockup only. The hub's firmware doesn't exist yet, and
// nothing here is meant to become it.
import { buildPanel, buildUnderside, panelProblems } from './panel.js';

const $ = (id) => document.getElementById(id);

// ---------------------------------------------------------------- the display stand-in
// The firmware's 5x7 font (firmware/font5x7.h, characters 0x20..0x7E, five column bytes per
// glyph, bit 0 at the top) and its amber palette (firmware/gfx.cpp), so the screen looks as
// the hub's would. Text is never smaller than scale 2, as on the synth.
const FONT = [
  0,0,0,0,0,0,0,95,0,0,0,7,0,7,0,20,127,20,127,20,36,42,127,42,18,35,19,8,100,98,54,73,86,32,80,0,8,7,3,0,
  0,28,34,65,0,0,65,34,28,0,42,28,127,28,42,8,8,62,8,8,0,128,112,48,0,8,8,8,8,8,0,0,96,96,0,32,16,8,4,2,
  62,81,73,69,62,0,66,127,64,0,114,73,73,73,70,33,65,73,77,51,24,20,18,127,16,39,69,69,69,57,60,74,73,73,49,65,33,17,9,7,
  54,73,73,73,54,70,73,73,41,30,0,0,20,0,0,0,64,52,0,0,0,8,20,34,65,20,20,20,20,20,0,65,34,20,8,2,1,89,9,6,
  62,65,93,89,78,124,18,17,18,124,127,73,73,73,54,62,65,65,65,34,127,65,65,65,62,127,73,73,73,65,127,9,9,9,1,62,65,65,81,115,
  127,8,8,8,127,0,65,127,65,0,32,64,65,63,1,127,8,20,34,65,127,64,64,64,64,127,2,28,2,127,127,4,8,16,127,62,65,65,65,62,
  127,9,9,9,6,62,65,81,33,94,127,9,25,41,70,38,73,73,73,50,3,1,127,1,3,63,64,64,64,63,31,32,64,32,31,63,64,56,64,63,
  99,20,8,20,99,3,4,120,4,3,97,89,73,77,67,0,127,65,65,65,2,4,8,16,32,0,65,65,65,127,4,2,1,2,4,64,64,64,64,64,
  0,3,7,8,0,32,84,84,120,64,127,40,68,68,56,56,68,68,68,40,56,68,68,40,127,56,84,84,84,24,0,8,126,9,2,24,164,164,156,120,
  127,8,4,4,120,0,68,125,64,0,32,64,64,61,0,127,16,40,68,0,0,65,127,64,0,124,4,120,4,120,124,8,4,4,120,56,68,68,68,56,
  252,24,36,36,24,24,36,36,24,252,124,8,4,4,8,72,84,84,84,36,4,4,63,68,36,60,64,64,32,124,28,32,64,32,28,60,64,48,64,60,
  68,40,16,40,68,76,144,144,144,124,68,100,84,76,68,0,8,54,65,0,0,0,119,0,0,0,65,54,8,0,2,1,2,4,2
];
const PAL = { black: '#000', ink: '#ffe9c4', accent: '#ff6a1f', line: '#ffb000', lineDim: '#96650a', grey: '#a8875e', dark: '#4b3a26', grid: '#2b2015' };
const lcd = $('lcd'), g = lcd.getContext('2d');
function text(x, y, s, scale, color) {
  g.fillStyle = color;
  for (const ch of s) {
    const k = ch.charCodeAt(0) - 0x20;
    if (k >= 0 && k < 95) for (let c = 0; c < 5; c++) {
      const bits = FONT[k * 5 + c];
      for (let r = 0; r < 7; r++) if (bits & (1 << r)) g.fillRect(x + c * scale, y + r * scale, scale, scale);
    }
    x += 6 * scale;
  }
}
const textW = (s, scale) => s.length * 6 * scale - scale;
const centred = (y, s, scale, color) => text(Math.round((320 - textW(s, scale)) / 2), y, s, scale, color);

// ---------------------------------------------------------------- the hub stand-in
const SOURCES = ['USB', 'MIDI', 'INT'];
const st = {
  source: 0, beats: 4, bpm: 120.0, running: false, t0: 0,
  taps: [], lastClick: 0,
};
const LED_IDLE = 0x96876a;     // dim warm white, the synth's idle label light (firmware/patch.h)
const LED_RUN = 0xff8a1f;
const clampBpm = (b) => Math.min(300, Math.max(30, Math.round(b * 10) / 10));
const beatMs = () => 60000 / st.bpm;
let controls;

function send(id, kind, v) {
  const now = performance.now();
  if (id === 'hub_source' && v !== st.source) { st.source = v; if (st.running) setRun(false); }   // a moved source stops everything first
  if (id === 'hub_beats') st.beats = v + 2;
  if (id === 'hub_tempo' && kind === 'enc') {
    // acceleration (AC3): 0.1 BPM a click when slow, growing to about 1 BPM a click at a fast spin
    const dt = now - st.lastClick;
    st.lastClick = now;
    const step = dt > 150 ? 0.1 : Math.round((0.1 + (0.9 * (150 - dt)) / 150) * 10) / 10;
    retime(clampBpm(st.bpm + v * step));
  }
  if (id === 'btn_tap' && v === 1) {
    if (st.taps.length && now - st.taps[st.taps.length - 1] > 2000) st.taps = [];
    st.taps.push(now);
    st.taps = st.taps.slice(-5);
    if (st.taps.length >= 2) {
      const gaps = st.taps.slice(1).map((t, i) => t - st.taps[i]);
      retime(clampBpm(60000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length)));
    }
  }
  if (id === 'btn_run' && v === 1) setRun(!st.running);
}
// keep the beat where it is when the tempo changes while running
function retime(bpm) {
  if (st.running) {
    const now = performance.now(), pos = (now - st.t0) / beatMs();
    st.bpm = bpm;
    st.t0 = now - pos * beatMs();
  } else st.bpm = bpm;
}
function setRun(on) {
  st.running = on;
  st.t0 = performance.now();   // Run starts from bar 1
  const run = controls.get('btn_run');
  if (!run) return;
  run.value = on ? 1 : 0;
  run.draw();
  run.led(on ? LED_RUN : LED_IDLE);
}

function frame() {
  const now = performance.now();
  const pos = st.running ? (now - st.t0) / beatMs() : 0;
  const beatNo = Math.floor(pos), inBeat = pos - beatNo;
  const bar = Math.floor(beatNo / st.beats) + 1, beat = (beatNo % st.beats) + 1;

  // the Beat light: a short flash on every beat, amber and full on the downbeat
  const beatLight = controls.get('hub_beat');
  const flash = st.running && inBeat < 0.18 ? (beat === 1 ? 0xffb000 : 0x8c806b) : 0;
  if (beatLight && beatLight.value !== flash) { beatLight.value = flash; beatLight.draw(); }

  g.fillStyle = PAL.black;
  g.fillRect(0, 0, 320, 240);
  // top line: where the clock comes from, and the meter
  text(8, 8, SOURCES[st.source], 2, PAL.accent);
  const meter = `${st.beats}/4`;
  text(312 - textW(meter, 2), 8, meter, 2, PAL.grey);
  g.fillStyle = PAL.grid;
  g.fillRect(0, 28, 320, 2);
  // the tempo, big
  const t = st.bpm.toFixed(1);
  centred(44, t, 8, PAL.ink);
  text(Math.round((320 + textW(t, 8)) / 2) - textW('BPM', 2), 106, 'BPM', 2, PAL.grey);
  // the bar's beats, the downbeat in the accent colour
  const n = st.beats, w = 30, gap = 8, x0 = Math.round((320 - (n * w + (n - 1) * gap)) / 2);
  for (let i = 0; i < n; i++) {
    const on = st.running && i === beat - 1;
    g.fillStyle = on ? (i === 0 ? PAL.accent : PAL.line) : PAL.dark;
    g.fillRect(x0 + i * (w + gap), 134, w, on ? 14 : 6);
    if (!on) g.fillRect(x0 + i * (w + gap), 142, w, 6);
  }
  g.fillStyle = PAL.grid;
  g.fillRect(0, 164, 320, 2);
  // the song position as bar:beat
  centred(184, st.running ? `${bar} : ${beat}` : 'STOPPED', 4, st.running ? PAL.ink : PAL.grey);
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- the checks
// The page tests' layout checks (tests/page/run.mjs), run here on the hub: control spacing,
// the grid, lettering on top of anything or too close, room inside each section, engraved
// line widths, and the underside.
function findClashes(svg, room = {}) {
  const mm = svg.viewBox.baseVal.width / svg.getBoundingClientRect().width;
  const box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left * mm, t: r.top * mm, r: r.right * mm, b: r.bottom * mm }; };
  const owner = (e) => e.closest('.ctl')?.dataset.id || '';
  const hits = (a, b, gap) => a.l < b.r - gap && b.l < a.r - gap && a.t < b.b - gap && b.t < a.b - gap;
  const what = (e) => e.tagName === 'text' ? `"${e.textContent}"`
    : e.classList.contains('bracket') ? `the bracket of "${e.parentNode.querySelector('.label')?.textContent || ''}"` : 'a pictogram';
  const texts = [...svg.querySelectorAll('text'), ...svg.querySelectorAll('.picto-box'), ...svg.querySelectorAll('.bracket')]
    .map((e) => ({ what: what(e), id: owner(e), ...box(e) }));
  const bodies = [...svg.querySelectorAll('.cap, .enc, .btn, .bnut, .tnut, .tslot, .fcap, .bezel, .lens')].map((e) => ({ what: owner(e) || 'display', id: owner(e), ...box(e) }));
  const frame = box(svg.querySelector('.plate'));
  const out = [];
  for (let i = 0; i < texts.length; i++) {
    const t = texts[i];
    if (t.l < frame.l || t.r > frame.r || t.t < frame.t || t.b > frame.b) out.push(`${t.what} runs off the panel`);
    for (let j = i + 1; j < texts.length; j++) {
      if (hits(t, texts[j], 0.15)) out.push(`${t.what} on ${texts[j].what}`);
      else if (room.lettering && t.id !== texts[j].id && hits(t, texts[j], -room.lettering)) out.push(`${t.what} within ${room.lettering} mm of ${texts[j].what}`);
    }
    for (const b of bodies) if (b.id !== t.id && hits(t, b, 0.15)) out.push(`${t.what} on ${b.what}`);
  }
  for (let i = 0; i < bodies.length; i++)
    for (let j = i + 1; j < bodies.length; j++)
      if (bodies[i].id !== bodies[j].id && hits(bodies[i], bodies[j], 0)) out.push(`${bodies[i].what} on ${bodies[j].what}`);
  const sections = [...svg.querySelectorAll('.section')].map(box);
  for (const t of texts) {
    if (!t.id) continue;
    const s = sections.find((q) => (t.l + t.r) / 2 > q.l && (t.l + t.r) / 2 < q.r && (t.t + t.b) / 2 > q.t && (t.t + t.b) / 2 < q.b);
    if (!s || t.l < s.l + 0.5 || t.r > s.r - 0.5 || t.t < s.t + 0.5 || t.b > s.b - 0.5) out.push(`${t.what} crosses its section's outline`);
    else if (room.text && (t.l < s.l + room.text || t.r > s.r - room.text)) out.push(`${t.what} within ${room.text} mm of its section's side`);
    else if (room.ends && (t.t < s.t + room.ends || t.b > s.b - room.ends)) out.push(`${t.what} within ${room.ends} mm of its section's top or bottom`);
  }
  if (room.body) for (const b of bodies) {
    if (!b.id) continue;
    const cx = (b.l + b.r) / 2, cy = (b.t + b.b) / 2;
    const s = sections.find((q) => cx > q.l && cx < q.r && cy > q.t && cy < q.b);
    if (s && (b.l < s.l + room.body || b.r > s.r - room.body)) out.push(`${b.what} within ${room.body} mm of its section's side`);
    else if (s && room.ends && (b.t < s.t + room.ends || b.b > s.b - room.ends)) out.push(`${b.what} within ${room.ends} mm of its section's top or bottom`);
  }
  return out;
}

function runChecks(layout, svg, under) {
  const problems = [...panelProblems];
  const r = layout.rules;
  const round = layout.controls.filter((c) => ['knob', 'selector', 'encoder', 'toggle'].includes(c.type));
  for (let i = 0; i < round.length; i++)
    for (let j = i + 1; j < round.length; j++) {
      const d = Math.hypot(round[i].x - round[j].x, round[i].y - round[j].y);
      if (d < r.knobSpacingMin) problems.push(`${round[i].id}/${round[j].id} only ${d.toFixed(1)} mm apart`);
    }
  // every row of sections on the same column edges, and one gap between all neighbours,
  // however many rows there are (H3 has two; a hub on layout B's rows has three)
  const rows = new Map();
  for (const s of layout.sections) { if (!rows.has(s.y)) rows.set(s.y, []); rows.get(s.y).push(s); }
  const edges = [...rows.values()].map((row) => row.sort((p, q) => p.x - q.x).flatMap((s) => [s.x, s.x + s.w]).join(' '));
  if (new Set(edges).size !== 1) problems.push(`section edges don't line up between the rows: ${edges.join(' | ')}`);
  const gaps = new Set(), mmOf = (v) => +v.toFixed(3);
  for (const row of rows.values()) for (let k = 1; k < row.length; k++) gaps.add(mmOf(row[k].x - (row[k - 1].x + row[k - 1].w)));
  const ys = [...rows.keys()].sort((p, q) => p - q);
  for (let k = 1; k < ys.length; k++) gaps.add(mmOf(ys[k] - (ys[k - 1] + Math.max(...rows.get(ys[k - 1]).map((s) => s.h)))));
  if (gaps.size > 1) problems.push(`gaps between sections differ: ${[...gaps].join(', ')}`);
  const outside = layout.controls.filter((c) => !layout.sections.some((s) => c.x > s.x + 3 && c.x < s.x + s.w - 3 && c.y > s.y + 8 && c.y < s.y + s.h - 3));
  for (const c of outside) problems.push(`${c.id} is outside every section`);
  problems.push(...findClashes(svg));
  problems.push(...findClashes(svg, { lettering: r.letteringGapMin, body: r.sectionPaddingBody, text: r.sectionPaddingText, ends: r.sectionPaddingEnds }).filter((m) => m.includes(' within ')));
  for (const e of svg.querySelectorAll('.section, .bracket, .tick, .picto path')) {
    const w = parseFloat(getComputedStyle(e).strokeWidth);
    if (!(w >= r.engraveMinLine - 1e-6)) problems.push(`${e.getAttribute('class')} line ${w} mm, under ${r.engraveMinLine}`);
  }
  problems.push(...under.map((u) => `underside: ${u}`));
  return [...new Set(problems)];
}

// ---------------------------------------------------------------- start
// ?layout=name draws layouts/name.json instead (letters, digits and hyphens only), to compare variants
const pick = new URLSearchParams(location.search).get('layout');
const layoutName = pick && /^[a-z0-9-]+$/.test(pick) ? pick : 'hub';
const layout = await (await fetch(`layouts/${layoutName}.json`)).json();
if (layoutName !== 'hub') document.querySelector('#bar .name').textContent = `Clock hub face · ${layout.name || layoutName} · mockup`;
try { await Promise.all(['700', '500'].map((w) => document.fonts.load(`${w} 3px "Orbitron"`))); } catch { /* system font */ }
const svg = $('panel');
controls = buildPanel(svg, layout, send);
const under = buildUnderside(svg, layout, controls);
for (const c of controls.values()) if (c.type !== 'light') c.led(LED_IDLE);
for (const c of controls.values()) if (c.type === 'selector') { c.value = c.id === 'hub_beats' ? 2 : 0; c.draw(); }

const { width: W, height: H } = layout.panel, d = layout.display;
Object.assign(lcd.style, { left: `${(d.x / W) * 100}%`, top: `${(d.y / H) * 100}%`, width: `${(d.w / W) * 100}%`, height: `${(d.h / H) * 100}%` });
requestAnimationFrame(frame);

const problems = runChecks(layout, svg, under);
const chk = $('checks');
chk.className = `stat ${problems.length ? 'bad' : 'ok'}`;
chk.innerHTML = problems.length ? `Checks: <b>${problems.length} problem${problems.length > 1 ? 's' : ''}</b>` : 'Checks: <b>0 problems</b>';
chk.title = problems.join('\n') || 'Spacing, grid, lettering, breathing room, engraved line widths and the underside all pass.';
window.__hub = { layout, problems, under, st };

// the underside, and the hub beside the synth at the same scale
$('under-toggle').addEventListener('click', (e) => {
  const on = !svg.classList.contains('show-under');
  svg.classList.toggle('show-under', on);
  $('panelwrap').classList.toggle('show-under', on);
  e.currentTarget.setAttribute('aria-pressed', String(on));
});
let synth = null;
$('pair-toggle').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  const on = !$('pair').classList.contains('both');
  if (on && !synth) {
    synth = await (await fetch('layouts/synth.json')).json();
    const sc = buildPanel($('synth'), synth, () => {});
    for (const c of sc.values()) c.led(LED_IDLE);
  }
  $('pair').classList.toggle('both', on);
  // both panels at one scale: widths in proportion to their millimetres (the synth's from its
  // layout), with a 20 mm gap
  const sw = synth.panel.width, total = sw + 20 + layout.panel.width;
  $('synthwrap').style.width = on ? `${(sw / total) * 100}%` : '';
  $('synthwrap').style.marginRight = on ? `${(20 / total) * 100}%` : '';
  $('panelwrap').style.width = on ? `${(layout.panel.width / total) * 100}%` : '';
  btn.setAttribute('aria-pressed', String(on));
});
