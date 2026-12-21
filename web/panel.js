// Draws the panel described by a layout file and turns mouse and touch
// into raw hardware readings: a pot position (0..4095), a selector stop,
// encoder clicks, a button going down or up.
//
// This file knows shapes and gestures only. It has no idea what any control
// does; labels come from the layout file, as silk-screen on a real panel.

const NS = 'http://www.w3.org/2000/svg';
const POT_MAX = 4095;

// How knobs, selectors and encoders answer a drag:
//   'turn'   - the control turns with the pointer as it circles the control
//   'updown' - dragging up turns it clockwise, down anticlockwise
// Faders always follow the pointer along their slot.
let knobMode = 'turn';
export function setKnobMode(mode) { knobMode = mode === 'updown' ? 'updown' : 'turn'; }

const MIN_TURN_RADIUS = 8;   // px: closer to the centre than this, an angle means nothing

function el(name, attrs, parent, text) {
  const e = document.createElementNS(NS, name);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text !== undefined) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

// Pictograms for selector stops that name a wave shape, in place of text.
// Each is a path in a box 1 wide and 2 tall (x 0..1, y -1..1, down positive),
// drawn ICON_W by ICON_H millimetres. A layout entry lists one name per stop in
// "icons"; an unknown name falls back to the stop's text and is reported.
const ICON_W = 4.4, ICON_H = 2.4;
const sinePath = () => {
  const pts = [];
  for (let k = 0; k <= 16; k++) pts.push(`${(k / 16).toFixed(4)},${(-0.8 * Math.sin((2 * Math.PI * k) / 16)).toFixed(4)}`);
  return `M${pts.join(' L')}`;
};
const ICONS = {
  saw: 'M0,0.8 L0.5,-0.8 L0.5,0.8 L1,-0.8',
  sawdown: 'M0,-0.8 L0.5,0.8 L0.5,-0.8 L1,0.8',
  square: 'M0,0.8 L0,-0.8 L0.5,-0.8 L0.5,0.8 L1,0.8 L1,-0.8',
  triangle: 'M0,0 L0.25,-0.8 L0.75,0.8 L1,0',
  sine: sinePath(),
  // one line: a saw with a step in the middle of every ramp, as two detuned saws summed
  // draw it (the second saw's reset lands halfway up the first one's ramp)
  supersaw: 'M0,0.8 L0.25,-0.2 L0.25,0.2 L0.5,-0.8 L0.5,0.8 L0.75,-0.2 L0.75,0.2 L1,-0.8',
  doodle: 'M0,0.2 L0.14,-0.6 L0.28,0.45 L0.42,-0.15 L0.57,0.75 L0.72,-0.8 L0.86,0.1 L1,-0.35',
  random: 'M0,0.3 L0.25,0.3 L0.25,-0.6 L0.5,-0.6 L0.5,0.7 L0.75,0.7 L0.75,-0.2 L1,-0.2',
};
export const panelProblems = [];

// One finger or the mouse dragging on one control. Every control captures
// its own pointer, so several can be moved at once on a touch screen.
function onDrag(target, handlers) {
  target.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    e.preventDefault();
    try { target.setPointerCapture(e.pointerId); } catch (_) { /* synthetic pointers cannot be captured */ }
    const box = target.getBoundingClientRect();
    const st = {
      id: e.pointerId, x0: e.clientX, y0: e.clientY, lastY: e.clientY, moved: false, acc: 0,
      cx: box.left + box.width / 2, cy: box.top + box.height / 2,   // the control's centre on screen
      angle: null,
    };
    if (handlers.down) handlers.down(e, st);
    const move = (ev) => {
      if (ev.pointerId !== st.id) return;
      if (Math.abs(ev.clientY - st.y0) > 3 || Math.abs(ev.clientX - st.x0) > 3) st.moved = true;
      const dy = ev.clientY - st.lastY;
      st.lastY = ev.clientY;
      if (handlers.move) handlers.move(ev, st, dy);
    };
    const end = (ev) => {
      if (ev.pointerId !== st.id) return;
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', end);
      target.removeEventListener('pointercancel', end);
      if (handlers.up) handlers.up(ev, st);
    };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', end);
    target.addEventListener('pointercancel', end);
  });
}

// Pointer direction seen from the control's centre, in degrees: 0 = straight
// up, clockwise positive. Null when the pointer is too close to the centre.
function angleOf(e, st) {
  const dx = e.clientX - st.cx, dy = e.clientY - st.cy;
  if (dx * dx + dy * dy < MIN_TURN_RADIUS * MIN_TURN_RADIUS) return null;
  return (Math.atan2(dx, -dy) * 180) / Math.PI;
}

// How many degrees the pointer has swept round the centre since the last call.
function sweep(e, st) {
  const a = angleOf(e, st);
  if (a === null || st.angle === null) {
    st.angle = a;
    return 0;
  }
  let d = a - st.angle;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  st.angle = a;
  return d;
}

// Scrolling over a control (two fingers on a trackpad, or a mouse wheel).
// `fn` gets the scrolled distance in pixels, positive = wheel up; a trackpad
// sends many small amounts, a wheel a few large ones.
function onWheel(target, fn) {
  target.addEventListener('wheel', (e) => {
    if (e.ctrlKey) return;                       // pinch-zoom, not a scroll
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 240 : 1;
    fn(-e.deltaY * unit, e);
  }, { passive: false });
}

const WHEEL_SWEEP = 1200;   // px of scrolling for a knob's full travel
const WHEEL_STEP = 40;      // px of scrolling per selector stop or encoder click

// On-screen pixels per millimetre of panel, for 1:1 feeling drags.
function pxPerMm(svg) {
  const vb = svg.viewBox.baseVal;
  return svg.getBoundingClientRect().width / vb.width;
}

// ---- the control types ----

// A control's name, lettered below it. How far below (to the baseline; the middle of
// the lettering is about 1 mm higher) comes from the layout's sizes.labelY for the
// control's type, so the LED tile under it can clear the control's nut and body;
// a control may move its own with labelDx / labelDy.
// The clock radio's bracket rule: a thin line along a piece of lettering, on the side toward
// its control, its ends turned toward the control. dir 1 puts it under the lettering with the
// ends turned down, -1 over it with the ends turned up. It is as wide as the lettering is
// measured, or reckoned from the letters while nothing can be measured.
const BRACKET = { gap: 0.75, over: 0.8, turn: 0.83 };
function bracket(g, text, dir, cls = 'bracket') {
  let b = null;
  try { b = text.getBBox(); } catch { /* not drawn yet */ }
  if (!b || !b.width) {
    const n = text.textContent.length, x = Number(text.getAttribute('x') || 0), y = Number(text.getAttribute('y') || 0);
    const w = n * 1.7 + (n - 1) * 0.38;
    b = { x: x - w / 2, width: w, y: y - 1.75, height: 1.75 };
  }
  const { gap, over, turn } = BRACKET;
  const x0 = b.x - over, x1 = b.x + b.width + over;
  const y = dir > 0 ? b.y + b.height + gap : b.y - gap;
  return el('polyline', { points: `${x0},${y + dir * turn} ${x0},${y} ${x1},${y} ${x1},${y + dir * turn}`, class: cls }, g);
}

// The bracket over a control's name: one standard width for every control (a name wider
// than that gets a bracket overhanging it by `over` on each side instead), set halfway
// between the bottom of the control and the top of the capitals, the line and its turned-up
// ends taken together.
let capRatio = 0;
// the height of the panel lettering's capitals, as a share of its font size
function capOf(text) {
  if (!capRatio) {
    try {
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.font = `700 100px ${getComputedStyle(text).fontFamily}`;
      capRatio = ctx.measureText('H').actualBoundingBoxAscent / 100;
    } catch { /* below */ }
    if (!(capRatio > 0)) capRatio = 0.7;
  }
  return capRatio;
}
function nameBracket(c, { width = 0, over = 0.8, turn = 0.83 } = {}) {
  const g = c.labelEl.parentNode, text = c.labelEl;
  capOf(text);
  let b;
  try { b = text.getBBox(); } catch { return bracket(g, text, -1, 'bracket name'); }
  if (!b.width) return bracket(g, text, -1, 'bracket name');
  const size = parseFloat(getComputedStyle(text).fontSize) || 2.7;
  const capTop = Number(text.getAttribute('y')) - capRatio * size;
  // the bottom of the control itself: its cap, its dress nut, or the foot of its fader slot
  let bottom = -Infinity;
  for (const e of g.querySelectorAll(':scope > .cap, :scope > .enc, :scope > .bnut, :scope > .slot, :scope > .lens')) {
    const q = e.getBBox(); bottom = Math.max(bottom, q.y + q.height);
  }
  if (!Number.isFinite(bottom)) return bracket(g, text, -1, 'bracket name');
  const half = Math.max(width, b.width + 2 * over) / 2, mid = b.x + b.width / 2;
  const y = (bottom + capTop) / 2 + turn / 2;
  return el('polyline', { points: `${mid - half},${y - turn} ${mid - half},${y} ${mid + half},${y} ${mid + half},${y - turn}`, class: 'bracket name' }, g);
}

// A name set beside its control (labelAnchor "start") starts at labelDx, so a longer name
// grows away from the control instead of back into it.
function label(g, def, sizes, kind, fallback) {
  const y = def.labelDy ?? sizes.labelY?.[kind] ?? fallback;
  const attrs = { x: def.labelDx || 0, y, class: 'label' };
  if (def.labelAnchor) attrs.style = `text-anchor: ${def.labelAnchor}`;   // a style, as the .label class sets the middle
  return el('text', attrs, g, def.label);
}

function makeKnob(g, def, sizes, c, send) {
  const large = def.size === 'large';
  const r = (large ? sizes.knobLarge : sizes.knob) / 2;
  el('circle', { r, class: large ? 'cap large' : 'cap' }, g);
  const ptr = el('line', { x1: 0, y1: -r + 0.9, x2: 0, y2: -r + 0.9 + (large ? 6 : 4), class: large ? 'ptr large' : 'ptr' }, g);
  if (def.label) c.labelEl = label(g, def, sizes, large ? 'knobLarge' : 'knob', r + 4.4);
  const hit = el('circle', { r: r + 2.5, class: 'hit' }, g);

  c.draw = () => ptr.setAttribute('transform', `rotate(${-135 + (270 * c.value) / POT_MAX})`);
  const nudge = (dv) => {
    c.fine = clamp(c.fine + dv, 0, POT_MAX);
    const v = Math.round(c.fine);
    if (v !== c.value) {
      c.value = v;
      c.touched();
      c.draw();
      send(def.id, 'set', v);
    }
  };
  onDrag(hit, {
    down: (e, st) => { c.held = true; c.fine = c.value; st.angle = angleOf(e, st); },
    move: (e, st, dy) => {
      const fine = e.shiftKey ? 0.1 : 1;
      if (knobMode === 'turn') nudge((sweep(e, st) / 270) * POT_MAX * fine);   // the pointer line follows the cursor
      else nudge(-dy * (POT_MAX / 180) * fine);                                // full travel = 180 px
    },
    up: () => { c.held = false; },
  });
  onWheel(hit, (px, e) => { c.fine = c.value; nudge((px / WHEEL_SWEEP) * POT_MAX * (e.shiftKey ? 0.1 : 1)); });
}

function makeFader(g, def, sizes, c, send) {
  const travel = def.travel;
  const [capW, capH] = sizes.faderCap;
  // the slot as cut in the face (travel plus faderSlotPlus), or else as long as the cap's sweep
  const slotLen = travel + (sizes.faderSlotPlus ?? capH);
  el('rect', { x: -sizes.faderSlot / 2, y: -slotLen / 2, width: sizes.faderSlot, height: slotLen, rx: 0.9, class: 'slot' }, g);
  const cap = el('g', {}, g);
  el('rect', { x: -capW / 2, y: -capH / 2, width: capW, height: capH, rx: 0.9, class: 'fcap' }, cap);
  el('line', { x1: -capW / 2 + 1.2, y1: 0, x2: capW / 2 - 1.2, y2: 0, class: 'fline' }, cap);
  if (def.label) c.labelEl = label(g, def, sizes, 'fader', travel / 2 + capH / 2 + 5.6);
  const hit = el('rect', { x: -6.5, y: -travel / 2 - 5, width: 13, height: travel + 10, class: 'hit' }, g);

  c.draw = () => cap.setAttribute('transform', `translate(0 ${travel / 2 - (travel * c.value) / POT_MAX})`);
  const nudge = (dv) => {
    c.fine = clamp(c.fine + dv, 0, POT_MAX);
    const v = Math.round(c.fine);
    if (v !== c.value) {
      c.value = v;
      c.touched();
      c.draw();
      send(def.id, 'set', v);
    }
  };
  onDrag(hit, {
    down: () => { c.held = true; c.fine = c.value; },
    // the cap follows the finger: one millimetre of drag is one millimetre of travel
    move: (e, st, dy) => nudge((-dy / (travel * pxPerMm(g.ownerSVGElement))) * POT_MAX * (e.shiftKey ? 0.1 : 1)),
    up: () => { c.held = false; },
  });
  onWheel(hit, (px, e) => { c.fine = c.value; nudge((px / WHEEL_SWEEP) * POT_MAX * (e.shiftKey ? 0.1 : 1)); });
}

function makeSelector(g, def, sizes, c, send) {
  const stops = def.stops;
  const n = stops.length;
  // the switch's own step between positions (30 degrees on the 12-position Alpha SR2612F)
  const spacing = sizes.selectorStep || (n === 3 ? 45 : n >= 6 ? 34 : 40);
  const angle = (i) => (i - (n - 1) / 2) * spacing;
  const r = sizes.selector / 2;
  const ticks = [], labels = [];
  for (let i = 0; i < n; i++) {
    const a = (angle(i) * Math.PI) / 180;
    const sx = Math.sin(a), cy = -Math.cos(a);
    const anchor = angle(i) < -10 ? 'end' : angle(i) > 10 ? 'start' : 'middle';
    const side = anchor === 'end' ? -1 : anchor === 'start' ? 1 : 0;
    // With sizes.selectorLeader ({ elbow, run, gap }, or one per stop count), each stop is a
    // two-step leader: out along its angle to the elbow radius, then level, away from the
    // knob, to its name. Without it, a short tick with the name on a ring beyond it.
    // (tx, ty) is where a name's text starts (its baseline); iy is the middle of a pictogram.
    const lead = sizes.selectorLeader?.[n] ?? sizes.selectorLeader;
    let tx, ty, iy;
    if (lead && lead.elbow) {
      const ex = sx * lead.elbow, ey = cy * lead.elbow, run = side ? lead.run : 0, gap = lead.gap ?? 0.9;
      const pts = [[sx * (r + 1.6), cy * (r + 1.6)], [ex, ey], [ex + side * run, ey]];
      ticks.push(el('polyline', { points: pts.map((q) => q.join(',')).join(' '), class: 'tick lead' }, g));
      tx = ex + side * (run + gap);
      ty = side ? ey + 0.9 : ey - gap;   // level names sit on the line's height; the top one above it
      iy = side ? ey : ey - gap - ICON_H / 2;
    } else {
      ticks.push(el('line', { x1: sx * (r + 1.6), y1: cy * (r + 1.6), x2: sx * (r + 3.4), y2: cy * (r + 3.4), class: 'tick' }, g));
      const lr = sizes.selectorLabelR?.[n] ?? r + (n >= 6 ? 8 : 5);   // radius of the stop names, by how many stops
      tx = sx * lr;
      ty = cy * lr + (anchor === 'middle' ? -0.2 : 0.9);
      iy = cy * lr - (anchor === 'middle' ? 0.9 : 0);
    }
    const icon = def.icons ? def.icons[i] : undefined;
    if (icon !== undefined && !ICONS[icon]) panelProblems.push(`"${def.id}" stop ${i + 1}: no pictogram called "${icon}"; its text is shown instead`);
    let w, hy;
    if (icon !== undefined && ICONS[icon]) {
      // a pictogram, placed where the text would be: its box starts where the text would start
      const bx = tx - (anchor === 'end' ? ICON_W : anchor === 'start' ? 0 : ICON_W / 2);
      const p = el('g', { class: 'stop picto', transform: `translate(${bx.toFixed(3)} ${(iy - ICON_H / 2).toFixed(3)})` }, g);
      el('title', {}, p, stops[i]);
      el('rect', { width: ICON_W, height: ICON_H, class: 'picto-box' }, p);   // measured by the page tests, never seen
      el('path', { d: ICONS[icon], transform: `translate(0 ${ICON_H / 2}) scale(${ICON_W} ${ICON_H / 2})`, 'vector-effect': 'non-scaling-stroke' }, p);
      labels.push(p);
      w = ICON_W + 1;
      hy = iy - 2.5;
    } else {
      labels.push(el('text', { x: tx, y: ty, 'text-anchor': anchor, class: 'stop' }, g, stops[i]));
      w = Math.max(5, stops[i].length * 1.9 + 2);
      hy = ty - 4.1;
    }
    // tapping a stop's label (or pictogram) turns the switch straight to it
    const hx = tx - (anchor === 'end' ? w - 1 : anchor === 'start' ? 1 : w / 2);
    const stopHit = el('rect', { x: hx, y: hy, width: w, height: 5, class: 'hit', 'data-stop': i }, g);
    stopHit.addEventListener('pointerdown', (e) => { e.preventDefault(); setStop(i); });
  }
  el('circle', { r, class: 'cap' }, g);
  const ptr = el('line', { x1: 0, y1: 0, x2: 0, y2: -r + 0.2, class: 'ptr' }, g);
  if (def.label) c.labelEl = label(g, def, sizes, 'selector', r + 4.8);
  const hit = el('circle', { r: r + 2.2, class: 'hit' }, g);

  c.draw = () => {
    ptr.setAttribute('transform', `rotate(${angle(c.value)})`);
    for (let i = 0; i < n; i++) {
      ticks[i].classList.toggle('on', i === c.value);
      labels[i].classList.toggle('on', i === c.value);
    }
  };
  const setStop = (i) => {
    i = clamp(i, 0, n - 1);
    if (i === c.value) return;
    c.value = i;
    c.touched();
    c.draw();
    send(def.id, 'set', i);
  };
  onDrag(hit, {
    down: () => { c.held = true; },
    move: (e, st, dy) => {
      if (knobMode === 'turn') {              // the switch points at the stop nearest the cursor
        const a = angleOf(e, st);
        if (a !== null && Math.abs(a) < 150) setStop(Math.round(a / spacing + (n - 1) / 2));
        return;
      }
      st.acc -= dy;                           // one stop per 22 px, up = clockwise
      while (st.acc >= 22) { st.acc -= 22; setStop(c.value + 1); }
      while (st.acc <= -22) { st.acc += 22; setStop(c.value - 1); }
    },
    up: () => { c.held = false; },
  });
  let wheelAcc = 0;
  onWheel(hit, (px) => {
    wheelAcc += px;
    while (wheelAcc >= WHEEL_STEP) { wheelAcc -= WHEEL_STEP; setStop(c.value + 1); }
    while (wheelAcc <= -WHEEL_STEP) { wheelAcc += WHEEL_STEP; setStop(c.value - 1); }
  });
}

// An endless encoder. size "large" is a big machined knob with no indicator line
// (sizes.encoderLarge across, its spun face drawn as faint rings); it shows its turning by
// a glint that walks round with it, as light does on a real spun face.
function makeEncoder(g, def, sizes, c, send) {
  const large = def.size === 'large';
  const r = (large ? sizes.encoderLarge : sizes.encoder) / 2;
  el('circle', { r, class: large ? 'enc large' : 'enc' }, g);
  let ptr;
  if (large) {
    for (let k = 1; k <= 4; k++) el('circle', { r: r - 1.4 - k * ((r - 4) / 5), class: 'enc-spin' }, g);
    ptr = el('path', { d: `M${-1.6},${-r + 1.2} A${r - 1.2},${r - 1.2} 0 0 1 ${1.6},${-r + 1.2}`, class: 'enc-glint' }, g);
  } else {
    ptr = el('line', { x1: 0, y1: -r + 0.9, x2: 0, y2: -r + 4.9, class: 'ptr' }, g);
  }
  if (def.label) c.labelEl = label(g, def, sizes, large ? 'encoderLarge' : 'encoder', r + 4.4);
  const hit = el('circle', { r: r + 2.5, class: 'hit' }, g);
  let lastTap = 0;

  c.draw = () => {
    const clicks = c.value > 32767 ? c.value - 65536 : c.value;   // firmware reports a 16-bit running count
    ptr.setAttribute('transform', `rotate(${(clicks * 15) % 360})`);
  };
  const turn = (d) => {
    c.value = (c.value + d + 65536) % 65536;
    c.touched();
    c.draw();
    send(def.id, 'enc', d);
  };
  onDrag(hit, {
    down: (e, st) => { st.angle = angleOf(e, st); },
    move: (e, st, dy) => {
      const per = knobMode === 'turn' ? 15 : 12;   // 15 degrees, or 12 px, per click
      st.acc += knobMode === 'turn' ? sweep(e, st) : -dy;
      while (st.acc >= per) { st.acc -= per; turn(1); }
      while (st.acc <= -per) { st.acc += per; turn(-1); }
    },
    up: (e, st) => {                          // double tap = push
      if (st.moved) return;
      const now = performance.now();
      if (now - lastTap < 350) {
        send(def.id, 'set', 1);
        send(def.id, 'set', 0);
        g.classList.add('pushed');
        setTimeout(() => g.classList.remove('pushed'), 150);
        lastTap = 0;
      } else {
        lastTap = now;
      }
    },
  });
  let wheelAcc = 0;
  onWheel(hit, (px) => {
    wheelAcc += px;
    while (wheelAcc >= WHEEL_STEP) { wheelAcc -= WHEEL_STEP; turn(1); }
    while (wheelAcc <= -WHEEL_STEP) { wheelAcc += WHEEL_STEP; turn(-1); }
  });
}

// A soft-touch foot switch: a round plunger standing in a bevelled dress nut,
// lettered underneath like the other controls.
function makeButton(g, def, sizes, c, send) {
  const { nut, actuator } = sizes.button;
  el('circle', { r: nut / 2, class: 'bnut' }, g);
  el('circle', { r: nut / 2 - 2.2, class: 'bnut-bevel' }, g);   // where the bevel meets the flat top
  el('circle', { r: actuator / 2, class: 'btn' }, g);
  if (def.label) c.labelEl = label(g, def, sizes, 'button', nut / 2 + 4.2);
  const hit = el('circle', { r: nut / 2, class: 'hit press' }, g);
  c.draw = () => g.classList.toggle('lit', c.value > 0);   // the light is the firmware's, not the finger's
  onDrag(hit, {
    down: () => { g.classList.add('down'); send(def.id, 'set', 1); },
    up: () => { g.classList.remove('down'); send(def.id, 'set', 0); },
  });
}

// A light: a round lens of white inlay in the black shield, lettered underneath like a
// control. The lens, its bracket and its name are one lit pocket over one LED tile under
// the lens, so the name flashes with it. The firmware sets its colour (0xRRGGBB) as value.
function makeLight(g, def, sizes, c) {
  const r = (sizes.light || 6) / 2;
  const lens = el('circle', { r, class: 'lens' }, g);
  if (def.label) c.labelEl = label(g, def, sizes, 'light', r + 6);
  c.draw = () => {
    const css = c.value ? ledCss(c.value) : '';
    lens.style.fill = css;
    if (c.labelEl) c.labelEl.style.fill = css;
    if (c.nameRule) c.nameRule.style.stroke = css;
    g.classList.toggle('lit', c.value > 0);
  };
}

// A two-position lever switch. To the firmware it is a selector with two stops.
function makeToggle(g, def, sizes, c, send) {
  const [w, h] = sizes.toggle || [6, 11];
  const nutR = (sizes.toggleNut || 0) / 2;   // the round dress nut on the bushing
  if (nutR) {
    el('circle', { r: nutR, class: 'tnut' }, g);
    el('circle', { r: nutR - 2.2, class: 'bnut-bevel' }, g);
  }
  el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: w / 2, class: 'tslot' }, g);
  const lever = el('circle', { r: w / 2 - 0.6, class: 'tlever' }, g);
  const top = Math.max(h / 2, nutR);
  const on = el('text', { y: -top - 1.9, class: 'stop' , 'text-anchor': 'middle' }, g, def.stops[1]);
  const off = el('text', { y: top + 3.9, class: 'stop', 'text-anchor': 'middle' }, g, def.stops[0]);
  // the clock radio's bracket rules: a thin line along each position's name, its ends turned
  // toward the lever (the width is reckoned from the letters, as the font may still be loading)
  const onRule = bracket(g, on, 1);
  const offRule = bracket(g, off, -1);
  if (def.label) c.labelEl = label(g, def, sizes, 'toggle', top + 8.6);
  const hit = el('rect', { x: -w / 2 - 3, y: -h / 2 - 5, width: w + 6, height: h + 10, class: 'hit' }, g);

  c.draw = () => {
    lever.setAttribute('cy', c.value ? -h / 2 + w / 2 : h / 2 - w / 2);   // up is on
    on.classList.toggle('on', c.value > 0);
    off.classList.toggle('on', c.value === 0);
    onRule.classList.toggle('on', c.value > 0);
    offRule.classList.toggle('on', c.value === 0);
    g.classList.toggle('lit', c.value > 0);
  };
  const flip = (v) => {
    if (v === c.value) return;
    c.value = v;
    c.touched();
    c.draw();
    send(def.id, 'set', v);
  };
  onDrag(hit, {
    move: (e, st) => { if (st.moved) flip(e.clientY < st.y0 ? 1 : 0); },   // a flick up or down
    up: (e, st) => { if (!st.moved) flip(c.value ? 0 : 1); },             // a tap flips it
  });
}

// How an LED behind a smoked, back-lit label looks: the firmware gives the
// colour it drives the LED at; the eye sees dim light as brighter than its
// number suggests, so the page lifts it before painting the lettering.
// The lift is applied to the brightness only, so a deep red stays a deep
// red and a deep blue a deep blue.
function ledCss(rgb) {
  const r = (rgb >> 16) & 255, g = (rgb >> 8) & 255, b = rgb & 255;
  const peak = Math.max(r, g, b, 1);
  const k = (255 * Math.pow(peak / 255, 0.45)) / peak;
  return `rgb(${Math.round(r * k)}, ${Math.round(g * k)}, ${Math.round(b * k)})`;
}

const MAKERS = { knob: makeKnob, fader: makeFader, selector: makeSelector, encoder: makeEncoder, button: makeButton, toggle: makeToggle, light: makeLight };

// Creates one control inside `parent` (an <svg> or <g>). `send(id, kind, value)`
// reports hardware activity; the returned object's set() shows a position
// reported back by the firmware.
export function makeControl(parent, def, sizes, send) {
  const g = el('g', { transform: `translate(${def.x} ${def.y})`, class: `ctl ${def.type}`, 'data-id': def.id }, parent);
  const c = {
    id: def.id, type: def.type, def, el: g, value: 0, fine: 0, held: false, movedAt: -1e9,
    labelEl: null, ledRgb: 0, placed: false,
    draw() {},
    // The light behind the control's label, as the firmware drives it.
    led(rgb) {
      if (rgb === this.ledRgb) return;
      this.ledRgb = rgb;
      if (this.labelEl) this.labelEl.style.fill = rgb ? ledCss(rgb) : '';
    },
    touched() { this.movedAt = performance.now(); },
    // A position reported back by the firmware. A control under a finger
    // stays where the finger put it, and for a moment afterwards too: the
    // firmware's reports run a frame or two behind and would tug it back.
    set(v) {
      const first = !this.placed;   // the first report puts the control where the firmware last knew it to be
      this.placed = true;
      if (this.held || v === this.value || performance.now() - this.movedAt < 250) return;
      // After that, the firmware's reading of a real pot is never exact, and a real
      // knob does not twitch to agree with it: small differences are left alone.
      const pot = this.type === 'knob' || this.type === 'fader';
      if (pot && !first && Math.abs(v - this.value) <= 40) return;
      this.value = v;
      this.draw();
    },
  };
  MAKERS[def.type](g, def, sizes, c, send);
  c.draw();
  return c;
}

// Draws the whole panel. Returns a Map of control id -> control.
export function buildPanel(svg, layout, send) {
  const { width: W, height: H } = layout.panel;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.replaceChildren();
  el('rect', { x: 0, y: 0, width: W, height: H, rx: 3, class: 'plate' }, svg);
  // the chrome badges fixed to the face: the piece's name in script and the brand
  for (const b of layout.badges || [])
    el('image', { href: b.src, x: b.x, y: b.y, width: b.w, height: b.h, class: 'badge' }, svg);

  // each section's title is centred on its top border, which breaks for it
  for (const s of layout.sections || []) {
    const t = el('text', { x: s.x + s.w / 2, y: s.y, class: s.accent === 'soft' ? 'stitle soft' : 'stitle' }, svg, s.title.toUpperCase());
    const b = t.getBBox(), cap = parseFloat(getComputedStyle(t).fontSize) * capOf(t);
    // centred on the capitals (the letter spacing after the last letter would push them left)
    t.setAttribute('y', (s.y + cap / 2).toFixed(3));
    t.setAttribute('x', (s.x + s.w / 2 + (parseFloat(getComputedStyle(t).letterSpacing) || 0) / 2).toFixed(3));
    const gap = (b.width || s.title.length * 3) / 2 + 1.8, cx = s.x + s.w / 2, r = 3;
    const { x, y, w, h } = s;
    el('path', { class: 'section', d: `M${cx + gap},${y} H${x + w - r} A${r},${r} 0 0 1 ${x + w},${y + r} V${y + h - r} A${r},${r} 0 0 1 ${x + w - r},${y + h}`
      + ` H${x + r} A${r},${r} 0 0 1 ${x},${y + h - r} V${y + r} A${r},${r} 0 0 1 ${x + r},${y} H${cx - gap}` }, svg);
  }
  for (const t of layout.texts || []) {
    el('text', { x: t.x, y: t.y, 'font-size': t.size, 'text-anchor': t.anchor || 'start', class: `ptext ${t.style || ''}` }, svg, t.text);
  }
  if (layout.display) {
    const d = layout.display, b = d.bezel || 0;
    el('rect', { x: d.x - b, y: d.y - b, width: d.w + 2 * b, height: d.h + 2 * b, rx: 1, class: 'bezel' }, svg);
  }

  const controls = new Map();
  for (const def of layout.controls) controls.set(def.id, makeControl(svg, def, layout.sizes, send));
  // every control's name gets the clock's bracket over it, its ends turned up toward the
  // control (a lever switch's name sits under its OFF, whose own bracket already frames it)
  for (const c of controls.values())
    if (c.labelEl && c.type !== 'toggle') c.nameRule = nameBracket(c, layout.sizes.bracket || {});
  return controls;
}

// ---- the underside ----
// What sits behind the panel, drawn in place over the front (seen through it, not
// mirrored): each control's body on the back of the steel, the hole each one needs
// in the black shield for its nut, the display module, and an LED tile under every
// lettered label with the holes its LED, parts and wires need through the steel.
// Anything that collides is drawn red and listed. The sizes come from the layout
// file's "underside" block.

// A shape is { c: [x, y], r }, { x0, y0, x1, y1 } or a convex outline { pts: [[x, y], ...] },
// in panel millimetres.
const isCircle = (s) => s.r !== undefined;
const isPoly = (s) => s.pts !== undefined;
// any shape as a convex polygon (a circle as a 48-gon drawn round it, so never smaller)
function polyOf(s) {
  if (isPoly(s)) return s.pts;
  if (isCircle(s)) {
    const R = s.r / Math.cos(Math.PI / 48);
    return Array.from({ length: 48 }, (_, k) => [s.c[0] + R * Math.cos((k * Math.PI) / 24), s.c[1] + R * Math.sin((k * Math.PI) / 24)]);
  }
  return [[s.x0, s.y0], [s.x1, s.y0], [s.x1, s.y1], [s.x0, s.y1]];
}
// the convex hull of a set of points (monotone chain)
function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const h = [];
    for (const q of list) {
      while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop();
      h.push(q);
    }
    h.pop();
    return h;
  };
  return [...half(p), ...half([...p].reverse())];
}
function inPoly(q, P) {
  let sign = 0;
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length];
    const c = Math.sign((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]));
    if (c && sign && c !== sign) return false;
    if (c) sign = c;
  }
  return true;
}
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
  const t = L ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L, 0, 1) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
function segsCross(a, b, c, d) {
  const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
}
// the distance between two convex polygons, 0 where they overlap
function polyDist(A, B) {
  if (A.some((q) => inPoly(q, B)) || B.some((q) => inPoly(q, A))) return 0;
  let d = Infinity;
  for (let i = 0; i < A.length; i++)
    for (let j = 0; j < B.length; j++) {
      const a = A[i], a2 = A[(i + 1) % A.length], b = B[j], b2 = B[(j + 1) % B.length];
      if (segsCross(a, a2, b, b2)) return 0;
      d = Math.min(d, segDist(a, b, b2), segDist(a2, b, b2), segDist(b, a, a2), segDist(b2, a, a2));
    }
  return d;
}
function overlaps(a, b, gap = 0) {
  if (isPoly(a) || isPoly(b)) {
    const d = polyDist(polyOf(a), polyOf(b));
    return d === 0 || d < gap;
  }
  if (isCircle(a) && isCircle(b)) return Math.hypot(a.c[0] - b.c[0], a.c[1] - b.c[1]) < a.r + b.r + gap;
  if (isCircle(b)) [a, b] = [b, a];
  if (isCircle(a)) {
    const nx = clamp(a.c[0], b.x0, b.x1), ny = clamp(a.c[1], b.y0, b.y1);
    return Math.hypot(a.c[0] - nx, a.c[1] - ny) < a.r + gap;
  }
  return a.x0 < b.x1 + gap && b.x0 < a.x1 + gap && a.y0 < b.y1 + gap && b.y0 < a.y1 + gap;
}
// A body spec ({ d } or { w, h, dx, dy }) placed at a control's centre.
function place(spec, x, y) {
  if (spec.d) return { c: [x + (spec.dx || 0), y + (spec.dy || 0)], r: spec.d / 2 };
  const cx = x + (spec.dx || 0), cy = y + (spec.dy || 0);
  return { x0: cx - spec.w / 2, y0: cy - spec.h / 2, x1: cx + spec.w / 2, y1: cy + spec.h / 2 };
}
function drawShape(parent, s, cls) {
  if (isPoly(s)) return el('polygon', { points: s.pts.map((q) => q.map((v) => +v.toFixed(3)).join(',')).join(' '), class: cls }, parent);
  return isCircle(s)
    ? el('circle', { cx: s.c[0], cy: s.c[1], r: s.r, class: cls }, parent)
    : el('rect', { x: s.x0, y: s.y0, width: s.x1 - s.x0, height: s.y1 - s.y0, class: cls }, parent);
}

// Draws the underside layer into `svg` (after buildPanel). Returns the list of clashes.
export function buildUnderside(svg, layout, controls) {
  const u = layout.underside;
  svg.querySelector('.underside')?.remove();
  if (!u) return [];
  const layer = el('g', { class: 'underside' }, svg);
  const gap = u.minGap || 0;
  const bodies = [], holes = [], cuts = [], tiles = [], backs = [];

  for (const def of layout.controls) {
    const key = def.size === 'large' ? `${def.type}Large` : def.type;   // knobLarge, encoderLarge
    const s = u.bodies[key] || u.bodies[def.type];
    if (!s) continue;
    // a part with "travelPlus" is as long as the fader's travel plus that much; a control's
    // "underRot" (90, 180 or 270, clockwise) turns its parts, to point pins and lugs away
    const rot = ((def.underRot || 0) % 360 + 360) % 360;
    const turn = (p) => {
      let { dx = 0, dy = 0, w, h } = p;
      for (let k = 0; k < rot / 90; k++) { [dx, dy] = [-dy, dx]; if (w !== undefined) [w, h] = [h, w]; }
      return { ...p, dx, dy, w, h };
    };
    const sized = (p) => turn(p.travelPlus !== undefined ? { ...p, h: (def.travel || 0) + p.travelPlus } : p);
    for (const part of s.parts || []) bodies.push({ id: def.id, shape: place(sized(part), def.x, def.y) });
    for (const part of s.shield || []) holes.push({ id: def.id, shape: place(sized(part), def.x, def.y) });
    // extra cut-outs in the steel itself, such as for anti-rotation lugs and keys
    for (const part of s.steel || []) cuts.push({ id: def.id, shape: place(sized(part), def.x, def.y) });
    // what else sits right behind the steel, such as a button's packing nut
    for (const part of s.back || []) backs.push({ id: def.id, shape: place(sized(part), def.x, def.y) });
  }
  if (layout.display && u.display) {
    const d = layout.display, m = u.display;
    bodies.push({ id: 'display', shape: place(m, d.x + d.w / 2, d.y + d.h / 2) });
  }

  // where a piece of lettering sits on the panel, in panel millimetres
  const inv = svg.getScreenCTM()?.inverse();
  const boxOf = (e) => {
    const r = e.getBoundingClientRect();
    const a = new DOMPoint(r.left, r.top).matrixTransform(inv), b = new DOMPoint(r.right, r.bottom).matrixTransform(inv);
    return { x0: a.x, y0: a.y, x1: b.x, y1: b.y };
  };
  const grow = (q, d) => ({ x0: q.x0 - d, y0: q.y0 - d, x1: q.x1 + d, y1: q.y1 + d });
  const mid = (q) => [(q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2];

  // Each selector has one lighting board in the shield layer instead of a label tile: a
  // ring round its nut hole, reaching out to a pad under each stop name, with an LED under
  // every stop name and under the selector's own name, and its wires leaving outside the
  // switch body. Every lit name sits in its own pocket of white inlay, which must keep a
  // web of acrylic between it and any nut hole.
  const sb = u.selectorBoard, boards = [], pockets = [];
  // selectors and lever switches get a board of their own: their position names sit round them
  const ringed = (c) => c.type === 'selector' || c.type === 'toggle';
  const inlay = u.inlay || { margin: sb?.pocketMargin ?? 0.6, web: sb?.web ?? 1.5 };
  const ledAt = ([x, y]) => place({ w: sb.led[0], h: sb.led[1] }, x, y);
  if (sb && inv) for (const c of controls.values()) {
    if (!ringed(c)) continue;
    // a lever switch's ON and OFF are lit with the bracket beside each
    const rules = [...c.el.querySelectorAll('.bracket:not(.name)')].map(boxOf);
    const names = [...c.el.querySelectorAll('.stop')].map(boxOf).map((q) => {
      const cy = (q.y0 + q.y1) / 2;
      const r = rules.sort((a, b) => Math.abs((a.y0 + a.y1) / 2 - cy) - Math.abs((b.y0 + b.y1) / 2 - cy))[0];
      return r && Math.abs((r.y0 + r.y1) / 2 - cy) < 3
        ? { x0: Math.min(q.x0, r.x0), y0: Math.min(q.y0, r.y0), x1: Math.max(q.x1, r.x1), y1: Math.max(q.y1, r.y1) } : q;
    });
    const [x, y] = [c.def.x, c.def.y];
    const rad = (a) => (a * Math.PI) / 180;
    const section = (layout.sections || []).findIndex((s) => x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h);
    if (sb.stops && c.type === 'toggle') {
      // behind the steel a lever switch gets its own small board ("leverBoard"), clamped like
      // a selector's between the steel and the switch body's base: an LED under ON, one under
      // OFF and one under the name, all on the switch's axis
      const lb = u.leverBoard;
      if (!lb) continue;
      const led = (q) => place({ w: lb.led[0], h: lb.led[1] }, ...q);
      const used = [...c.el.querySelectorAll('.stop')].map(boxOf).map(mid);
      const nameAt = c.labelEl ? mid(boxOf(c.labelEl)) : null;
      const leds = [...used, ...(nameAt ? [nameAt] : [])].map(led);
      const pts = leds.flatMap((q) => polyOf(grow(q, lb.margin))).concat(polyOf({ c: [x, y], r: lb.hub }));
      boards.push({
        id: c.id, section, generic: true, outline: { pts: hull(pts) }, leds, used, names,
        windows: [...used.map((q) => ({ c: q, r: lb.window / 2 })), ...(nameAt ? [{ c: nameAt, r: (lb.nameWindow ?? lb.window) / 2 }] : [])],
        holes: [{ c: [x, y], r: lb.bushing / 2 }],
      });
      for (const q of names) pockets.push({ id: c.id, shape: grow(q, inlay.margin) });
      continue;
    }
    if (sb.stops) {
      // the generic board behind the steel: one LED for every position of its grid (odd or
      // even stop counts sit 15 degrees apart, as the stops are centred on 12 o'clock), placed
      // where makeSelector puts that position's name, and one under the selector's name
      if (c.type !== 'selector') continue;
      const step = layout.sizes.selectorStep || 30, lead = layout.sizes.selectorLeader;
      const n = c.def.stops.length, odd = n % 2 === 1;
      const most = sb.stops % 2 === (odd ? 1 : 0) ? sb.stops : sb.stops - 1;
      const ledXY = (a) => {
        const t = rad(a), sx = Math.sin(t), cy = -Math.cos(t), side = a < -10 ? -1 : a > 10 ? 1 : 0;
        const ex = sx * lead.elbow, ey = cy * lead.elbow, g0 = lead.gap ?? 0.9;
        return side ? [x + ex + side * (lead.run + g0 + sb.ledIn), y + ey] : [x, y + ey - g0 - (sb.ledTop ?? 1)];
      };
      const led = (q) => place({ w: sb.led[0], h: sb.led[1] }, ...q);
      const grid = Array.from({ length: most }, (_, i) => ledXY((i - (most - 1) / 2) * step));
      const used = c.def.stops.map((_, i) => ledXY((i - (n - 1) / 2) * step));
      const nameAt = c.labelEl ? mid(boxOf(c.labelEl)) : null;
      const leds = [...grid, ...(nameAt ? [nameAt] : [])].map(led);
      const pts = leds.flatMap((q) => polyOf(grow(q, sb.margin))).concat(polyOf({ c: [x, y], r: sb.hub }));
      boards.push({
        id: c.id, section, generic: true, outline: { pts: hull(pts) }, leds, used, names,
        windows: [...used.map((q) => ({ c: q, r: sb.window / 2 })), ...(nameAt ? [{ c: nameAt, r: (sb.nameWindow ?? sb.window) / 2 }] : [])],
        holes: [{ c: [x, y], r: sb.bushing / 2 }, ...cuts.filter((k) => k.id === c.id).map((k) => k.shape)],
      });
      for (const q of names) pockets.push({ id: c.id, shape: grow(q, inlay.margin) });
      continue;
    }
    boards.push({
      id: c.id, section,
      ring: { c: [x, y], r: sb.ring.outer }, inner: sb.ring.inner,
      pads: names.map((q) => place({ w: sb.pad[0], h: sb.pad[1] }, ...mid(q))),
      leds: names.map((q) => ledAt(mid(q))),
      wires: sb.wires.map((a) => place({ w: sb.wire[0], h: sb.wire[1] }, x + sb.wireR * Math.sin(rad(a)), y - sb.wireR * Math.cos(rad(a)))),
    });
    for (const q of names) pockets.push({ id: c.id, shape: grow(q, inlay.margin) });
  }
  // a control's name and the bracket over it are one lit pocket of white inlay, with a
  // diffuser under it that carries the light of the LED under the name up to the bracket
  const named = new Map();
  if (inv) for (const c of controls.values()) {
    if (!c.labelEl) continue;
    const lens = c.type === 'light' ? c.el.querySelector('.lens') : null;
    const parts = [c.labelEl, ...(c.nameRule ? [c.nameRule] : []), ...(lens ? [lens] : [])].map(boxOf);
    const q = { x0: Math.min(...parts.map((r) => r.x0)), y0: Math.min(...parts.map((r) => r.y0)), x1: Math.max(...parts.map((r) => r.x1)), y1: Math.max(...parts.map((r) => r.y1)) };
    named.set(c.id, q);
    pockets.push({ id: c.id, shape: grow(q, inlay.margin) });
  }
  for (const bd of boards) { const c = controls.get(bd.id); if (c?.labelEl && !bd.generic) bd.leds.push(ledAt(mid(boxOf(c.labelEl)))); }

  // one tile under each other lettered label, its LED on the middle of the lettering. With a
  // "window", the tile sits behind the steel and its LED shines through a round window in it;
  // otherwise it lies in front of the steel, with holes through the PET and steel for its
  // parts and wires.
  const t = u.tile, behind = !!t.window;
  for (const c of controls.values()) {
    if (!c.labelEl || (sb && ringed(c))) continue;
    // the LED stays under the name; the diffuser carries its light up to the bracket
    // (a light's LED sits under its lens instead, and carries on to the name)
    const b = c.labelEl.getBBox();
    const m = c.labelEl.parentNode.transform.baseVal.consolidate()?.matrix;
    let x = (m ? m.e : 0) + b.x + b.width / 2 + (t.dx || 0), y = (m ? m.f : 0) + b.y + b.height / 2 + (t.dy || 0);
    if (c.type === 'light') [x, y] = [c.def.x + (t.dx || 0), c.def.y + (t.dy || 0)];
    const at = ([x0, y0, x1, y1]) => ({ x0: x + x0, y0: y + y0, x1: x + x1, y1: y + y1 });
    tiles.push(behind
      ? { id: c.id, outline: place({ w: t.size[0], h: t.size[1] }, x, y), windows: [{ c: [x, y], r: t.window / 2 }], holes: [], wires: [] }
      : { id: c.id, outline: place({ w: t.size[0], h: t.size[1] }, x, y), holes: t.holes.map(at), wires: t.wires.map(at) });
  }

  const clashes = [], bad = new Set();
  const flag = (what, ...keys) => { clashes.push(what); keys.forEach((k) => bad.add(k)); };
  for (let i = 0; i < bodies.length; i++)
    for (let j = i + 1; j < bodies.length; j++)
      if (bodies[i].id !== bodies[j].id && overlaps(bodies[i].shape, bodies[j].shape, gap))
        flag(`${bodies[i].id} body on ${bodies[j].id} body`, bodies[i], bodies[j]);
  if (behind) {
    // behind the steel a tile shares the space with the bodies and nuts there
    const back = [...bodies.map((b) => ({ ...b, what: 'body' })), ...backs.map((b) => ({ ...b, what: 'nut' }))];
    for (const tl of tiles) {
      for (const b of back)
        if (overlaps(tl.outline, b.shape, gap)) flag(`${tl.id} tile on ${b.id} ${b.what}`, tl, bodies.find((q) => q.shape === b.shape) || tl);
      for (const o of tiles)
        if (o !== tl && o.id > tl.id && overlaps(tl.outline, o.outline, gap)) flag(`${tl.id} tile on ${o.id} tile`, tl, o);
      for (const k of cuts)
        if (tl.windows.some((h) => overlaps(h, k.shape, gap))) flag(`${tl.id} tile's window runs into ${k.id}'s lug cut-out`, tl, k);
    }
  }
  if (!behind) for (const tl of tiles) {
    // the LED and its parts stop short of the back of the steel, so a body may cover
    // their holes; the wires have to get out, so their exits must be clear
    for (const b of bodies)
      if (tl.wires.some((h) => overlaps(h, b.shape, gap))) flag(`${tl.id} tile's wire exits under ${b.id} body`, tl, b);
    for (const h of holes)
      if (overlaps(tl.outline, h.shape)) flag(`${tl.id} tile in ${h.id}'s shield hole`, tl, h);
    for (const o of tiles)
      if (o !== tl && o.id > tl.id && overlaps(tl.outline, o.outline)) flag(`${tl.id} tile on ${o.id} tile`, tl, o);
    for (const k of cuts)
      if ([...tl.holes, ...tl.wires].some((h) => overlaps(h, k.shape, gap))) flag(`${tl.id} tile's steel holes run into ${k.id}'s lug cut-out`, tl, k);
  }

  // the selector boards: clear of other controls' nut holes, tiles and boards; their wire exits
  // clear of every body; their LED holes clear of the lug cut-outs; every lit pocket keeps
  // its web from the nut holes
  const outlineOf = (bd) => [bd.ring, ...bd.pads];
  for (const bd of boards.filter((b) => b.generic)) {
    // a generic board behind the steel: clear of other controls' bodies and nuts, of tiles and
    // of other boards; its windows clear of lug cut-outs; each used LED under its own name
    for (const b of [...bodies, ...backs])
      if (b.id !== bd.id && overlaps(bd.outline, b.shape, gap)) flag(`${bd.id} board on ${b.id} ${backs.includes(b) ? 'nut' : 'body'}`, bd, b);
    for (const tl of tiles)
      if (overlaps(bd.outline, tl.outline, gap)) flag(`${bd.id} board on ${tl.id} tile`, bd, tl);
    for (const o of boards)
      if (o.generic && o.id > bd.id && overlaps(bd.outline, o.outline, gap)) flag(`${bd.id} board on ${o.id} board`, bd, o);
    for (const k of cuts)
      if (k.id !== bd.id && bd.windows.some((h) => overlaps(h, k.shape, gap))) flag(`${bd.id} board's windows run into ${k.id}'s lug cut-out`, bd, k);
    bd.used.forEach(([qx, qy], i) => {
      const nm = bd.names[i];
      if (nm && !(qx > nm.x0 - inlay.margin && qx < nm.x1 + inlay.margin && qy > nm.y0 - inlay.margin && qy < nm.y1 + inlay.margin))
        flag(`${bd.id} board: the LED for stop ${i + 1} is not under its name`, bd);
    });
  }
  for (const bd of boards) {
    if (bd.generic) continue;
    for (const h of holes)
      if (h.id !== bd.id && outlineOf(bd).some((s) => overlaps(s, h.shape))) flag(`${bd.id} board in ${h.id}'s shield hole`, bd, h);
    for (const tl of tiles)
      if (outlineOf(bd).some((s) => overlaps(s, tl.outline))) flag(`${bd.id} board on ${tl.id} tile`, bd, tl);
    // neighbouring selectors in one section may share a board (two rings on one PCB)
    for (const o of boards)
      if (o.id > bd.id && o.section !== bd.section && outlineOf(bd).some((s) => outlineOf(o).some((q) => overlaps(s, q)))) flag(`${bd.id} board on ${o.id} board`, bd, o);
    for (const b of bodies)
      if (bd.wires.some((w) => overlaps(w, b.shape, gap))) flag(`${bd.id} board's wire exits under ${b.id} body`, bd, b);
    for (const k of cuts)
      if ([...bd.leds, ...bd.wires].some((h) => overlaps(h, k.shape, gap))) flag(`${bd.id} board's steel holes run into ${k.id}'s lug cut-out`, bd, k);
  }
  for (const pk of pockets)
    for (const h of holes)
      if (overlaps(pk.shape, h.shape, inlay.web)) flag(`a lit name of ${pk.id} within ${inlay.web} mm of ${h.id}'s shield hole`, pk, h);

  for (const h of holes) drawShape(layer, h.shape, bad.has(h) ? 'uhole bad' : 'uhole');
  for (const b of bodies) drawShape(layer, b.shape, bad.has(b) ? 'ubody bad' : 'ubody');
  for (const k of cuts) drawShape(layer, k.shape, bad.has(k) ? 'ucut bad' : 'ucut');
  for (const bd of boards.filter((b) => b.generic)) {
    drawShape(layer, bd.outline, bad.has(bd) ? 'uboard bad' : 'uboard');
    for (const h of bd.holes) drawShape(layer, h, 'uboardhole');
    for (const h of bd.leds) drawShape(layer, h, 'uled');
    for (const h of bd.windows) drawShape(layer, h, 'uwindow');
  }
  for (const bd of boards) {
    if (bd.generic) continue;
    const cls = bad.has(bd) ? 'utile bad' : 'utile';
    const [cx, cy] = bd.ring.c, R = bd.ring.r, r = bd.inner;
    el('path', { d: `M${cx - R},${cy} a${R},${R} 0 1,0 ${2 * R},0 a${R},${R} 0 1,0 ${-2 * R},0 Z M${cx - r},${cy} a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0 Z`, 'fill-rule': 'evenodd', class: cls }, layer);
    for (const pd of bd.pads) drawShape(layer, pd, cls);
    for (const h of bd.leds) drawShape(layer, h, 'usteel');
    for (const h of bd.wires) drawShape(layer, h, 'uwire');
  }
  for (const pk of pockets) drawShape(layer, pk.shape, bad.has(pk) ? 'upocket bad' : 'upocket');
  for (const tl of tiles) {
    drawShape(layer, tl.outline, bad.has(tl) ? 'utile bad' : 'utile');
    for (const h of tl.windows || []) drawShape(layer, h, 'uwindow');
    for (const h of tl.holes) drawShape(layer, h, 'usteel');
    for (const h of tl.wires) drawShape(layer, h, 'uwire');
  }
  return clashes;
}
