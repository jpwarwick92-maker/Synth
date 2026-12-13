# A bespoke "Astrotone" wordmark: a single-line skeleton (from the public-domain Hershey
# script, smoothed and joined), redrawn with badge touches, then a broad pen nib swept along it
# and unioned into one outline. Writes <out>.svg (the cut outline, mm), <out>-skel.svg, and
# <out>-mask.png (20 px/mm) for the cut check.
# Usage: python build_logo.py <out base> '<json params>'   (Astrotone v6: see V6 below; DREAM for Dreamweaver)
# V6 = '{"nibW":2.1,"nibH":0.7,"nibAngle":40,"slant":14,"barRise":1.8,"tailDrop":3.6,"tailEndX":-1.5,"tailLift":2.4,"star":3.0,"kern":{"1":0.8,"4":1.0,"6":1.0,"8":0.8}}'
# DREAM = '{"word":"Dreamweaver","end":"moon","nibW":2.1,"nibH":0.7,"nibAngle":40,"slant":14,"tailDrop":3.4,"tailEndX":-8,"tailLift":1.2,"moon":3.2}'
# CASTER = '{"word":"Dreamcaster","end":"star","nibW":2.1,"nibH":0.7,"nibAngle":40,"slant":14,"tailDrop":3.4,"tailEndX":-8,"tailLift":1.2,"star":3.0,
#   "glyphs":{"c":[-5,6,[[[-5,4],[-3,1],[-0.5,0],[1.5,0.3],[2.3,1.4],[1.5,2.3],[0.6,1.7]],[[-0.5,0],[-3,1],[-4,2],[-5,4],[-5,6],[-4,8],[-2,9],[1,9],[4,7],[6,4]]]],
#   "t":[-3,6,[[[-3,4],[-1,1],[1,-3]],[[4,-12],[-2,6],[-2,8],[-1,9],[1,9],[3,8],[4,7],[6,4]],[[-3.5,-3.6],[6.5,-4.8]]]]}}'
#   (the clock hub's placeholder name: a c entered from the left with a curl on top, so the join
#   into it doesn't close it into an e, and a t whose bar rises a little, so it is kept on its own)
# Needs shapely, numpy, pillow.
import sys, math, json
import numpy as np
from shapely.geometry import Polygon, MultiPolygon, Point
from shapely.ops import unary_union
from shapely import affinity
import os
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from hershey import load

P = json.loads(sys.argv[2]) if len(sys.argv) > 2 else {}
OUT = sys.argv[1]
U = P.get('unit', 0.6)            # mm per Hershey unit
SLANT = math.radians(P.get('slant', 10))
NIB_W, NIB_H, NIB_A = P.get('nibW', 1.5), P.get('nibH', 0.7), math.radians(P.get('nibAngle', 35))
g = load(os.path.join(HERE, 'scripts.jhf'))
WORD = P.get('word', 'Astrotone')
if P.get('customA', 'A' in WORD):
    g['A'] = (-17, 13, [
        [(-17.5, 4.5), (-16, 8.6), (-12.5, 10.6), (-8.5, 9.4), (-5, 5), (-1, -1.5), (3, -8.5), (6.5, -13.5)],
        [(6.5, -13.5), (7.4, -6), (8, 1.5), (8.7, 7.6), (10.4, 9.7), (12.4, 8.6), (13.6, 5.4)],
        [(-6.2, 1.2), (-1, 0.2), (4.5, -0.5), (9, -1.2), (11.4, -2.4)],
    ])

def catmull(pts, n=8):
    """centripetal Catmull-Rom through pts, keeping sharp corners (turns over 100 degrees) as corners"""
    pts = [np.array(p, float) for p in pts]
    # split at cusps
    runs, cur = [], [pts[0]]
    for i in range(1, len(pts) - 1):
        a, b = pts[i] - pts[i - 1], pts[i + 1] - pts[i]
        cur.append(pts[i])
        if np.linalg.norm(a) and np.linalg.norm(b):
            cosang = np.dot(a, b) / np.linalg.norm(a) / np.linalg.norm(b)
            if cosang < math.cos(math.radians(100)): runs.append(cur); cur = [pts[i]]
    cur.append(pts[-1]); runs.append(cur)
    out = []
    for run in runs:
        if len(run) < 3: out += [tuple(p) for p in run]; continue
        q = [2 * run[0] - run[1]] + run + [2 * run[-1] - run[-2]]
        for i in range(1, len(q) - 2):
            p0, p1, p2, p3 = q[i - 1], q[i], q[i + 1], q[i + 2]
            def tj(ti, a, b): return ti + max(np.linalg.norm(b - a), 1e-6) ** 0.5
            t0 = 0; t1 = tj(t0, p0, p1); t2 = tj(t1, p1, p2); t3 = tj(t2, p2, p3)
            for t in np.linspace(t1, t2, n, endpoint=False):
                A1 = (t1 - t) / (t1 - t0) * p0 + (t - t0) / (t1 - t0) * p1
                A2 = (t2 - t) / (t2 - t1) * p1 + (t - t1) / (t2 - t1) * p2
                A3 = (t3 - t) / (t3 - t2) * p2 + (t - t2) / (t3 - t2) * p3
                B1 = (t2 - t) / (t2 - t0) * A1 + (t - t0) / (t2 - t0) * A2
                B2 = (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3
                out.append(tuple((t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2))
        out.append(tuple(run[-1]))
    return out

def bez(p0, p1, p2, p3, n=40):
    p0, p1, p2, p3 = map(np.array, (p0, p1, p2, p3))
    return [tuple((1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3 * p3) for t in np.linspace(0, 1, n)]

# drawn capitals and other glyph overrides from the parameters: char -> [left, right, [strokes]]
for ch, gl in P.get('glyphs', {}).items():
    g[ch] = (gl[0], gl[1], [[tuple(pt) for pt in st] for st in gl[2]])
if P.get('customD', 'D' in WORD):
    # a script D: stem with a curl at its foot running on along the baseline into the exit, and a
    # bowl rising from the baseline round to a flourish over the top of the stem
    g['D'] = (-9, 14, [
        [(3, -12), (1.6, -4), (0.2, 3), (-1.4, 8), (-3.6, 10.3), (-7, 10.4), (-8.3, 8.5), (-6.3, 7), (-2, 8.9), (3, 9.9), (8, 9.5), (12, 6.8), (14, 4.5)],
        [(8, 9.5), (11.6, 6.4), (13.1, 0), (12.1, -7), (8, -11.8), (2, -12.8), (-3, -11.6), (-5.6, -9.2), (-4.6, -7.4)],
    ])
# ---- lay out the word in Hershey units, y down, baseline y = 9
word = WORD
strokes = []   # (points, kind)  kind: 'main' | 'tbar' | 'other'
x = 0; ends = []
kern = P.get('kern', {})
for k, ch in enumerate(word):
    l, r, st = g[ch]
    x += kern.get(str(k), 0)
    placed = []
    for s in st:
        pts = [(x + px - l, py) for px, py in s]
        kind = 'tbar' if ch == 't' and len(s) == 2 and s[0][1] == s[1][1] else 'main'
        placed.append((pts, kind))
    strokes += [(pts, kind, k) for pts, kind in placed]
    x += r - l
# join each letter's exit to the next letter's entry with a short smooth bridge where they don't meet
joins = []
for k in range(len(word) - 1):
    a = [s for s in strokes if s[2] == k and s[1] == 'main']
    b = [s for s in strokes if s[2] == k + 1 and s[1] == 'main']
    ends_a = [p for s in a for p in (s[0][0], s[0][-1])]
    starts_b = [p for s in b for p in (s[0][0], s[0][-1])]
    pa = max(ends_a, key=lambda p: p[0] - 0.3 * abs(p[1] - 6))       # rightmost exit, near the baseline / x-height
    pb = min(starts_b, key=lambda p: p[0] + 0.3 * abs(p[1] - 6))
    if math.dist(pa, pb) > 0.6: joins.append([pa, ((pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2 + 0.6), pb])

# ---- badge touches
tbars = [s for s in strokes if s[1] == 'tbar']
strokes = [s for s in strokes if s[1] != 'tbar']
extra = []
if P.get('sharedBar', True) and len(tbars) == 2:
    (a0, a1), (b0, b1) = tbars[0][0], tbars[1][0]
    xl, xr, y = min(a0[0], a1[0]) - 2.5, max(b0[0], b1[0]) + 3, a0[1]
    rise = P.get('barRise', 1.2)
    bar = bez((xl, y + 0.6), (xl + (xr - xl) * 0.3, y - 0.3), (xl + (xr - xl) * 0.7, y - rise * 0.6), (xr, y - rise))
    extra.append((bar, 'bar'))
# comet tail: out of the e's exit, dipping under the word and sweeping back left to a star under the A
e_main = [s for s in strokes if s[2] == len(word) - 1 and s[1] == 'main'][0][0]
ex, ey = e_main[-1]
tail_y = 9 + P.get('tailDrop', 3.2)
tail_end_x = P.get('tailEndX', 6)
lift = P.get('tailLift', 2.2)
tail = bez((ex, ey), (ex + 5, ey + 1.5), (ex + 3.5, tail_y + 0.7), (ex - 6, tail_y + 0.5)) + \
       bez((ex - 6, tail_y + 0.5), (ex * 0.55, tail_y + 1.0), (tail_end_x + 9, tail_y + 0.6), (tail_end_x, tail_y - lift))[1:]
extra.append((tail, 'tail'))

# ---- into mm, slanted, y down
def tf(p):
    x, y = p
    return ((x - (y - 9) * math.tan(SLANT)) * U, y * U)

def nib(cx, cy, s):
    t = np.linspace(0, 2 * math.pi, 28, endpoint=False)
    xs, ys = NIB_W / 2 * s * np.cos(t), max(NIB_H * s, 0.12) / 2 * np.sin(t)
    c, sn = math.cos(NIB_A), math.sin(NIB_A)
    return [(cx + x * c - y * sn, cy - (x * sn + y * c)) for x, y in zip(xs, ys)]

def sweep(pts, scale=lambda f: 1.0, step=0.12):
    pts = [np.array(tf(p)) for p in pts]
    dense = [pts[0]]
    for a, b in zip(pts, pts[1:]):
        n = max(1, int(np.linalg.norm(b - a) / step))
        dense += [a + (b - a) * (i / n) for i in range(1, n + 1)]
    L = len(dense); parts = []
    stamps = [nib(p[0], p[1], scale(i / max(1, L - 1))) for i, p in enumerate(dense)]
    for s0, s1 in zip(stamps, stamps[1:] or stamps):
        parts.append(Polygon(s0 + s1).convex_hull)
    return unary_union(parts)

shapes, skel = [], []
for pts, kind, k in strokes:
    sm = catmull(pts)
    if k == 0 and P.get('bigA', 1.0) != 1.0:     # the capital, enlarged about its baseline foot
        f = P['bigA']; cx = sum(p[0] for p in sm) / len(sm)
        sm = [(cx + (px - cx) * f, 9 + (py - 9) * f) for px, py in sm]
    skel.append(sm); shapes.append(sweep(sm))
for j in joins:
    sm = catmull(j); skel.append(sm); shapes.append(sweep(sm))
for pts, kind in extra:
    skel.append(pts)
    if kind == 'tail':
        shapes.append(sweep(pts, scale=lambda f: (0.85 + 0.6 * math.sin(math.pi / 2 * f / 0.4)) if f < 0.4
                                         else max(0.35, 1.45 - 1.1 * ((f - 0.4) / 0.6) ** 1.3)))   # swells, then tapers into the star
    else:
        shapes.append(sweep(pts, scale=lambda f: 0.75 + 0.45 * math.sin(math.pi * f)))
# the end of the tail: a four-point star, or a crescent moon, centred on the tail's last point
sx, sy = tf(extra[-1][0][-1])
if P.get('end', 'star') == 'moon':
    R = P.get('moon', 2.6)
    # the tail meets the moon's back; the hollow opens up and away, its tips rounded to cut cleanly
    outer = Point(sx - R * 0.55, sy - R * 0.2).buffer(R, 96)
    inner = Point(sx - R * 0.55 - R * 0.42, sy - R * 0.2 - R * 0.38).buffer(R * 0.86, 96)
    tip = P.get('moonTip', 0.4)
    shapes.append(outer.difference(inner).buffer(-tip).buffer(tip))
else:
    R, r_ = P.get('star', 2.6), P.get('star', 2.6) * 0.28
    shapes.append(Polygon([(sx + (R if i % 2 == 0 else r_) * math.cos(i * math.pi / 4 - math.pi / 2), sy + (R if i % 2 == 0 else r_) * math.sin(i * math.pi / 4 - math.pi / 2)) for i in range(8)]))
mark = unary_union(shapes).buffer(0.05).buffer(-0.05)
x0, y0, x1, y1 = mark.bounds
mark = affinity.translate(mark, -x0 + 1, -y0 + 1)
W, H = x1 - x0 + 2, y1 - y0 + 2
polys = list(mark.geoms) if isinstance(mark, MultiPolygon) else [mark]

def path_d(poly):
    def ring(c): return 'M' + ' L'.join(f'{x:.3f},{y:.3f}' for x, y in c.coords) + 'Z'
    return ring(poly.exterior) + ''.join(ring(i) for i in poly.interiors)
d = ''.join(path_d(p) for p in polys)
open(OUT + '.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.2f} {H:.2f}" width="{W:.2f}mm" height="{H:.2f}mm"><path fill-rule="evenodd" d="{d}"/></svg>\n')
sk = ''.join('<polyline fill="none" stroke="#ff9a3c" stroke-width=".15" points="' + ' '.join(f'{tf(p)[0] - x0 + 1:.2f},{tf(p)[1] - y0 + 1:.2f}' for p in s) + '"/>' for s in skel)
open(OUT + '-skel.svg', 'w').write(sk)
# mask for the cut check
from PIL import Image, ImageDraw
PX = 20
img = Image.new('L', (int(W * PX) + 1, int(H * PX) + 1), 0); dr = ImageDraw.Draw(img)
for p in polys:
    dr.polygon([(x * PX, y * PX) for x, y in p.exterior.coords], fill=255)
    for i in p.interiors: dr.polygon([(x * PX, y * PX) for x, y in i.coords], fill=0)
img.save(OUT + '-mask.png')
print(json.dumps({'w': round(W - 2, 1), 'h': round(H - 2, 1), 'pieces': len(polys), 'd_len': len(d)}))
