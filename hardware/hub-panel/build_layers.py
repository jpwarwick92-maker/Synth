"""Turn out/<layout>-panel.json (from export_layers.mjs) into one drawing per panel layer.

Run with the CAD venv, after export_layers.mjs:
    E:\\Jon\\tools\\cad-venv\\Scripts\\python.exe hardware/hub-panel/build_layers.py [layout-name]

Writes to out/:
  - layers/<layer>.svg and layers/<layer>.dxf for face, gel, shield, inlays, pet and steel,
    in true millimetres (the SVGs are sized in mm; the DXFs have $INSUNITS = mm, y up);
  - layers/boards.svg and .dxf: what sits behind the steel, in panel position: the LED
    tiles and the selector boards' outlines with their bushing and pin holes (CUT), and every
    board LED (REF), for drawing the selector boards in KiCad;
  - <layout>-fusion.json: every layer's outline and cut-outs plus the engraving as
    polylines, for the Fusion script (fusion/HubPanel) to build from.

The stack and the hole rules (decisions of 2026-12-12 and 2026-12-13; the tiles and selector
boards moved behind the steel on 2026-12-13):
  face    1.6  TroLase Reverse, engraved and painted from the back; holes for the button
               bushings and the rotaries' bushings only (their nuts hide in the shield)
  gel     0.1  smoke gel, the face's holes
  shield  3.0  black acrylic: the nut holes and lug notches the page checks, a pocket per lit
               legend, the display opening
  inlays  3.0  white diffuser inlays, one per pocket, plain (no recess underneath)
  pet     0.2  clear film: the shield's holes and the display opening only; left whole over
               the light windows, as a floor for the inlays
  steel   1.2  the bushing holes, the lug cut-outs, a round light window over every LED, the
               display opening
  (behind the steel: the LED tiles, taped on, and the selector boards, clamped by the
  selectors; a layout still on the old stack, with tiles in front of the steel, is built the
  old way, with the tile recess and the LED holes and wire exits)
The sizes not settled by a decision are the constants below; the Fusion script makes each a
user parameter.
"""

import json
import math
import sys
from pathlib import Path

import ezdxf
from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

HERE = Path(__file__).parent
REPO = HERE.parent.parent
FONT = REPO / "web" / "fonts" / "Orbitron[wght].ttf"

# Bushing holes in the face, gel and steel. Not yet settled by a decision; check on the mock-up.
HOLE = {
    "button": 12.5,  # decision 2026-12-13: a 12.5 mm hole per button through every layer
    "encoder": 7.5,  # PEC11R: M7 x 0.75 bushing (6.6 mm over the modelled thread)
    "selector": 9.5,  # SR2612F: M9 bushing (9.1 mm over the modelled thread)
}
THICK = {"face": 1.6, "gel": 0.1, "shield": 3.0, "pet": 0.2, "steel": 1.2}


# ---------------------------------------------------------------- lettering
class FlatPen(BasePen):
    """Collects a glyph's contours as point lists, with curves cut into short lines."""

    def __init__(self, glyphset, steps=6):
        super().__init__(glyphset)
        self.contours, self.cur, self.steps = [], [], steps

    def _moveTo(self, p):
        self.cur = [p]

    def _lineTo(self, p):
        self.cur.append(p)

    def _curveToOne(self, p1, p2, p3):
        p0 = self.cur[-1]
        for i in range(1, self.steps + 1):
            t = i / self.steps
            a, b, c, d = (1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t**3
            self.cur.append((a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]))

    def _qCurveToOne(self, p1, p2):
        p0 = self.cur[-1]
        for i in range(1, self.steps + 1):
            t = i / self.steps
            a, b, c = (1 - t) ** 2, 2 * (1 - t) * t, t * t
            self.cur.append((a * p0[0] + b * p1[0] + c * p2[0], a * p0[1] + b * p1[1] + c * p2[1]))

    def _closePath(self):
        if len(self.cur) > 2:
            if self.cur[0] == self.cur[-1]:
                self.cur.pop()
            self.contours.append(self.cur)
        self.cur = []

    _endPath = _closePath


def glyph_outlines(glyphs):
    """Each placed glyph as closed contours in panel mm."""
    base = TTFont(FONT)
    fonts = {}
    out = []
    for g in glyphs:
        w = g["weight"]
        if w not in fonts:
            f = instancer.instantiateVariableFont(TTFont(FONT), {"wght": w})
            fonts[w] = (f.getGlyphSet(), f.getBestCmap(), f["head"].unitsPerEm)
        gs, cmap, upm = fonts[w]
        name = cmap.get(ord(g["ch"]))
        if name is None:
            raise SystemExit(f"Orbitron has no glyph for {g['ch']!r}")
        pen = FlatPen(gs)
        gs[name].draw(pen)
        s = g["size"] / upm
        ax, ay = g["at"]
        cr, sr = math.cos(math.radians(g["rot"])), math.sin(math.radians(g["rot"]))
        for c in pen.contours:
            pts = []
            for gx, gy in c:
                lx, ly = gx * s, -gy * s
                pts.append((round(ax + lx * cr - ly * sr, 4), round(ay + lx * sr + ly * cr, 4)))
            out.append({"cls": g["cls"], "pts": pts})
    base.close()
    return out


# ---------------------------------------------------------------- layers
def circle(c, d):
    return {"c": list(c), "r": d / 2}


def grow(s, by):
    if "r" in s:
        return {"c": s["c"], "r": s["r"] + by}
    return {"x0": s["x0"] - by, "y0": s["y0"] - by, "x1": s["x1"] + by, "y1": s["y1"] + by}


def build(data):
    u = data["under"]
    bushes = []
    for c in data["controls"]:
        kind = {"button": "button", "encoder": "encoder", "selector": "selector"}.get(c["type"])
        if kind:
            bushes.append({**circle((c["x"], c["y"]), HOLE[kind]), "param": f"{kind.capitalize()}Hole", "id": c["id"]})
    d = data["display"]
    b = d.get("bezel", 0)
    window = {"x0": d["x"] - b, "y0": d["y"] - b, "x1": d["x"] + d["w"] + b, "y1": d["y"] + d["h"] + b}
    # the buttons pass through every layer at the bushing hole; the page's 18 mm shield
    # hole for them is kept where it is larger
    shield_holes = list(u["uhole"])
    if u.get("uwindow"):
        # tiles and boards behind the steel: only the steel is cut for their light
        layers = {
            "face": {"cuts": bushes, "recesses": []},
            "gel": {"cuts": bushes, "recesses": []},
            "shield": {"cuts": shield_holes + u["upocket"] + [window], "recesses": []},
            "inlays": {"pieces": u["upocket"], "recesses": []},
            "pet": {"cuts": shield_holes + [window], "recesses": []},
            "steel": {"cuts": list(bushes) + u["ucut"] + u["uwindow"] + [window], "recesses": []},
        }
        behind = {"tiles": u["utile"], "boards": u["uboard"], "leds": u["uled"]}
        return layers, window, [], behind
    layers = {
        "face": {"cuts": bushes, "recesses": []},
        "gel": {"cuts": bushes, "recesses": []},
        "shield": {"cuts": shield_holes + u["upocket"] + [window], "recesses": u["utile"]},
        "inlays": {"pieces": u["upocket"], "recesses": u["utile"]},
        "pet": {"cuts": shield_holes + u["usteel"] + u["uwire"] + [window], "recesses": []},
        "steel": {"cuts": [s for s in bushes] + u["ucut"] + u["usteel"] + u["uwire"] + [window], "recesses": []},
    }
    # a selector's ring board, drawn as reference on the PET (it lies there with the tiles)
    sb = data.get("selectorBoard")
    rings = []
    if sb:
        for c in data["controls"]:
            if c["type"] == "selector":
                rings.append({"c": [c["x"], c["y"]], "r": sb["ring"]["outer"], "inner": sb["ring"]["inner"]})
    return layers, window, rings, None


# ---------------------------------------------------------------- writers
def svg_shape(s, style):
    if "pts" in s:
        return svg_poly(s["pts"], True, style)
    if "r" in s:
        return f'<circle cx="{s["c"][0]}" cy="{s["c"][1]}" r="{s["r"]}" {style}/>'
    return f'<rect x="{s["x0"]}" y="{s["y0"]}" width="{s["x1"] - s["x0"]:.4f}" height="{s["y1"] - s["y0"]:.4f}" {style}/>'


def svg_poly(pts, closed, style):
    tag = "polygon" if closed else "polyline"
    return f'<{tag} points="{" ".join(f"{x},{y}" for x, y in pts)}" {style}/>'


def write_svg(path, W, H, R, parts):
    body = [f'<rect x="0" y="0" width="{W}" height="{H}" rx="{R}" fill="none" stroke="#ff0000" stroke-width="0.05"/>'] + parts
    path.write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}mm" height="{H}mm" viewBox="0 0 {W} {H}">\n'
        "<!-- true size in mm, seen from the front. red: cut; black: engrave; blue: recess engraved from the back; grey: reference -->\n"
        + "\n".join(body)
        + "\n</svg>\n"
    )


def rect_pts(s):
    return [(s["x0"], s["y0"]), (s["x1"], s["y0"]), (s["x1"], s["y1"]), (s["x0"], s["y1"])]


def write_dxf(path, W, H, R, cuts=(), recesses=(), engrave_polys=(), engrave_circles=(), strokes=(), refs=()):
    doc = ezdxf.new("R2010", setup=True)
    doc.units = ezdxf.units.MM
    doc.header["$INSUNITS"] = 4
    for name, colour in (("CUT", 1), ("ENGRAVE", 7), ("RECESS", 5), ("REF", 8)):
        doc.layers.add(name, color=colour)
    msp = doc.modelspace()
    fy = lambda y: H - y  # DXF is y up

    def shape(s, layer):
        if "pts" in s:
            msp.add_lwpolyline([(x, fy(y)) for x, y in s["pts"]], close=True, dxfattribs={"layer": layer})
        elif "r" in s:
            msp.add_circle((s["c"][0], fy(s["c"][1])), s["r"], dxfattribs={"layer": layer})
        else:
            pts = [(s["x0"], fy(s["y0"])), (s["x1"], fy(s["y0"])), (s["x1"], fy(s["y1"])), (s["x0"], fy(s["y1"]))]
            msp.add_lwpolyline(pts, close=True, dxfattribs={"layer": layer})

    # panel outline with its corner radius (bulge = tan(90deg / 4) for each quarter arc)
    k = math.tan(math.pi / 8)
    o = [(R, 0, 0), (W - R, 0, k), (W, R, 0), (W, H - R, k), (W - R, H, 0), (R, H, k), (0, H - R, 0), (0, R, k)]
    msp.add_lwpolyline([(x, fy(y), 0, 0, bl) for x, y, bl in o], format="xyseb", close=True, dxfattribs={"layer": "CUT"})
    for s in cuts:
        shape(s, "CUT")
    for s in recesses:
        shape(s, "RECESS")
    for s in refs:
        shape(s, "REF")
    for s in engrave_circles:
        shape(s, "ENGRAVE")
    for p in engrave_polys:
        msp.add_lwpolyline([(x, fy(y)) for x, y in p["pts"]], close=True, dxfattribs={"layer": "ENGRAVE"})
    for st in strokes:
        pl = msp.add_lwpolyline([(x, fy(y)) for x, y in st["pts"]], close=st["closed"], dxfattribs={"layer": "ENGRAVE"})
        pl.dxf.const_width = st["width"]
    doc.saveas(path)


def main():
    name = sys.argv[1] if len(sys.argv) > 1 else "hub"
    src = HERE / "out" / f"{name}-panel.json"
    data = json.loads(src.read_text())
    W, H, R = data["panel"]["w"], data["panel"]["h"], data["panel"]["r"]
    letters = glyph_outlines(data["glyphs"])
    layers, window, rings, behind = build(data)
    # areas engraved clear through the face's black: the display window (inside its bezel line)
    # and each light's lens
    lenses = [{"c": [c["x"], c["y"]], "r": data["lightLens"] / 2} for c in data["controls"] if c["type"] == "light"]
    fills = [window] + lenses
    badges = [{"x0": b["x"], "y0": b["y"], "x1": b["x"] + b["w"], "y1": b["y"] + b["h"]} for b in data["badges"]]

    out = HERE / "out" / "layers"
    out.mkdir(parents=True, exist_ok=True)
    cut, rec, ref = 'fill="none" stroke="#ff0000" stroke-width="0.05"', 'fill="none" stroke="#0050ff" stroke-width="0.05"', 'fill="none" stroke="#999" stroke-width="0.05" stroke-dasharray="0.6 0.4"'
    for lname, L in layers.items():
        parts, dxf = [], {}
        if lname == "face":
            # one even-odd path, so the counters of O, A, B and the rest stay open
            d = " ".join("M" + " L".join(f"{x},{y}" for x, y in p["pts"]) + " Z" for p in letters)
            parts.append(f'<path d="{d}" fill="#000" fill-rule="evenodd"/>')
            # engraved clear: the display window and each light's lens
            parts += [svg_shape(f, 'fill="#000"') for f in fills]
            parts += [svg_poly(s["pts"], s["closed"], f'fill="none" stroke="#000" stroke-width="{s["width"]}" stroke-linejoin="round" stroke-linecap="round"') for s in data["strokes"]]
            parts += [svg_shape(b, ref) for b in badges]
            dxf.update(engrave_polys=letters + [{"pts": rect_pts(f)} for f in fills if "r" not in f], strokes=data["strokes"], refs=badges,
                       engrave_circles=[f for f in fills if "r" in f])
        if lname == "inlays":
            parts += [svg_shape(s, cut) for s in L["pieces"]]
            dxf["cuts"] = L["pieces"]
        else:
            parts += [svg_shape(s, cut) for s in L["cuts"]]
            dxf["cuts"] = L["cuts"]
        parts += [svg_shape(s, rec) for s in L["recesses"]]
        dxf["recesses"] = L["recesses"]
        if lname == "pet":
            parts += [svg_shape({"c": r["c"], "r": r["r"]}, ref) + svg_shape({"c": r["c"], "r": r["inner"]}, ref) for r in rings]
        write_svg(out / f"{lname}.svg", W, H, R, parts)
        write_dxf(out / f"{lname}.dxf", W, H, R, **dxf)
    if behind:
        outlines = behind["tiles"] + [{"pts": b["pts"]} for b in behind["boards"]] + [h for b in behind["boards"] for h in b["holes"]]
        write_svg(out / "boards.svg", W, H, R, [svg_shape(s, cut) for s in outlines] + [svg_shape(s, ref) for s in behind["leds"]])
        write_dxf(out / "boards.dxf", W, H, R, cuts=outlines, refs=behind["leds"])

    fusion = {
        "layout": data["layout"], "panel": data["panel"], "thick": THICK, "holes": HOLE,
        "layers": layers, "window": window, "rings": rings, "behind": behind, "badges": badges,
        "engrave": {"fills": fills, "letters": [p["pts"] for p in letters], "strokes": [{"pts": s["pts"], "closed": s["closed"], "width": s["width"]} for s in data["strokes"]]},
        "controls": data["controls"], "display": data["display"], "displayModule": data["displayModule"],
    }
    (HERE / "out" / f"{name}-fusion.json").write_text(json.dumps(fusion))
    print(f"{len(letters)} letter contours from {len(data['glyphs'])} letters; layers: " + ", ".join(
        f"{k} {len(v.get('cuts', v.get('pieces', [])))} cuts" for k, v in layers.items()))
    print(f"wrote {out} and out/{name}-fusion.json")


if __name__ == "__main__":
    main()
