# The SONAMBULISM brand badge: bold Orbitron capitals (the panel's own font) on a speed-line bar
# that runs under them and tapers out past both ends, so the badge cuts as one piece. An inline,
# a thin groove engraved into the chrome a little inside each letter's edge, gives the outlined
# look of a 70s hi-fi badge. Writes <out>.svg (cut outline + inline engraving, mm) and
# <out>-mask.png (20 px/mm) for the cut check.
# Usage: python build_badge.py <out base> '<json params>'   Needs fonttools, shapely, pillow.
import sys, os, json, math
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.basePen import BasePen
from shapely.geometry import Polygon, MultiPolygon, box
from shapely.ops import unary_union
from shapely import affinity

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]; P = json.loads(sys.argv[2]) if len(sys.argv) > 2 else {}
TEXT = P.get('text', 'SONAMBULISM')
CAP = P.get('cap', 4.5)            # mm, capital height
TRACK = P.get('track', 0.12)       # extra space between letters, in cap heights
WGHT = P.get('weight', 900)

class Flat(BasePen):
    """records each contour as a list of points, curves flattened"""
    def __init__(self, gs): super().__init__(gs); self.contours = []; self.cur = None
    def _moveTo(self, p): self.cur = [p]
    def _lineTo(self, p): self.cur.append(p)
    def _curveToOne(self, a, b, c):
        p0 = self.cur[-1]
        for i in range(1, 9):
            t = i / 8
            self.cur.append(tuple((1-t)**3*p0[k] + 3*(1-t)**2*t*a[k] + 3*(1-t)*t*t*b[k] + t**3*c[k] for k in (0, 1)))
    def _qCurveToOne(self, a, b):
        p0 = self.cur[-1]
        for i in range(1, 7):
            t = i / 6
            self.cur.append(tuple((1-t)**2*p0[k] + 2*(1-t)*t*a[k] + t*t*b[k] for k in (0, 1)))
    def _closePath(self):
        if self.cur and len(self.cur) > 2: self.contours.append(self.cur)
        self.cur = None
    _endPath = _closePath

font = instantiateVariableFont(TTFont(os.path.join(HERE, '..', '..', 'web', 'fonts', 'Orbitron[wght].ttf')), {'wght': WGHT})
gs, cmap, hmtx = font.getGlyphSet(), font.getBestCmap(), font['hmtx']
k = CAP / font['OS/2'].sCapHeight
letters, x = [], 0.0
for ch in TEXT:
    name = cmap[ord(ch)]; pen = Flat(gs); gs[name].draw(pen)
    shape = None
    for c in pen.contours:        # even-odd: holes are contours inside contours
        poly = Polygon([(x + px * k, -py * k) for px, py in c]).buffer(0)
        shape = poly if shape is None else shape.symmetric_difference(poly)
    if shape is not None: letters.append(shape)
    x += hmtx[name][0] * k + TRACK * CAP
word = unary_union(letters)
x0, y0, x1, y1 = word.bounds     # y down: y1 is the baseline
# the speed bar: under the letters (overlapping their feet), running past both ends to points
bar_h, over, reach = P.get('bar', 0.9), P.get('overlap', 0.35), P.get('reach', 7)
top = y1 - over; bot = top + bar_h
if reach > 0:
    bar = Polygon([(x0 - reach, (top + bot) / 2 + 0.25), (x0 - reach * 0.55, top), (x1 + reach * 0.55, top),
                   (x1 + reach, (top + bot) / 2 + 0.25), (x1 + reach * 0.55, bot), (x0 - reach * 0.55, bot)])
else:   # exactly the word's length
    bar = box(x0, top, x1, bot)
lines = []
if P.get('lines', True):          # two shorter speed lines under the bar at each end, joined to it by its own taper
    for side in (-1, 1):
        ex = x0 - reach if side < 0 else x1 + reach
        for j, (ln, gap) in enumerate([(0.75, 0.55), (0.5, 0.55)]):
            yy = bot + gap + j * (0.7 + gap)
            L = reach * ln
            xa, xb = (ex + 0.8, ex + 0.8 + L) if side < 0 else (ex - 0.8 - L, ex - 0.8)
            seg = Polygon([(xa, yy), (xb, yy), (xb, yy + 0.7), (xa, yy + 0.7)])
            lines.append(seg)
mark = unary_union([word, bar])
# the extra speed lines would be loose pieces: tie each to the bar with a short upright at its inner end
ties = []
for seg in lines:
    sx0, sy0, sx1, sy1 = seg.bounds
    side_inner = sx1 if sx0 < x0 else sx0
    ties.append(box(side_inner - 0.7 if sx0 < x0 else side_inner, bot - 0.2, side_inner if sx0 < x0 else side_inner + 0.7, sy1))
mark = unary_union([mark] + lines + ties).buffer(0.05).buffer(-0.05)
bx0, by0, bx1, by1 = mark.bounds
mark = affinity.translate(mark, -bx0 + 1, -by0 + 1)
inline = affinity.translate(word, -bx0 + 1, -by0 + 1).buffer(-P.get('inline', 0.35), join_style=2)
W, H = bx1 - bx0 + 2, by1 - by0 + 2
polys = list(mark.geoms) if isinstance(mark, MultiPolygon) else [mark]
def ring(c): return 'M' + ' L'.join(f'{a:.3f},{b:.3f}' for a, b in c.coords) + 'Z'
def path(p): return ring(p.exterior) + ''.join(ring(i) for i in p.interiors)
d = ''.join(path(p) for p in polys)
inl = ''.join(path(p) for p in (inline.geoms if isinstance(inline, MultiPolygon) else [inline]) if not p.is_empty)
open(OUT + '.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.2f} {H:.2f}" width="{W:.2f}mm" height="{H:.2f}mm">'
    f'<path id="cut" fill-rule="evenodd" d="{d}"/><path id="engrave" fill="none" stroke="#000" stroke-width="0.15" d="{inl}"/></svg>\n')
from PIL import Image, ImageDraw
PX = 20; img = Image.new('L', (int(W * PX) + 1, int(H * PX) + 1), 0); dr = ImageDraw.Draw(img)
for p in polys:
    dr.polygon([(a * PX, b * PX) for a, b in p.exterior.coords], fill=255)
    for i in p.interiors: dr.polygon([(a * PX, b * PX) for a, b in i.coords], fill=0)
img.save(OUT + '-mask.png')
print(json.dumps({'w': round(W - 2, 1), 'h': round(H - 2, 1), 'pieces': len(polys)}))
