"""Build the clock hub's panel stack and controls into the open Fusion design.

Reads hardware/hub-panel/out/hub-fusion.json (build_layers.py) and out/parts/ (build_parts.py),
so run those first. Needs, in the active design, the construction plane FrontPlaneTop (the
panel's face, with the panel's bottom edge on its sketch x axis and x = 0 at the panel's left
edge) and the user parameter FaceHeight. Everything it makes goes into one timeline group,
"Hub panel <layout>", so it can be rolled back or deleted in one go; run it again only after
deleting that group.

Made, all in the root component:
  - user parameters (left alone if they already exist): FaceThk, GelThk, ShieldThk, PetThk,
    SteelThk, TileThk, SelBoardThk, TileRecess, ButtonPack, ButtonHole, EncoderHole,
    SelectorHole; FrontWidth is set to the layout's width if it differs;
  - offset planes for each layer's top, behind FrontPlaneTop, driven by those parameters;
  - bodies Face, Gel, Shield, Inlay 1..n, PET, Steel, and behind the steel the LED tiles and
    the selector boards (with a layout on the old stack, the tiles and boards lie on the PET
    instead, in a recess cut into the underside of the shield and inlays);
  - sketches: the face engraving (letters, lines, window and lens), the badge outlines;
  - the parts: two foot switches with dress nuts, the encoder, two selectors, their knobs and the display,
    placed at the layout's positions. Their placement is worked out from the parameters'
    values when the script runs; after changing FaceAngle, FaceHeight or a thickness, delete
    the group and run it again (the layers themselves follow the parameters).
"""

import json
import math
import os
import traceback

import adsk.core
import adsk.fusion

HERE = os.path.dirname(os.path.realpath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "..", "out"))
LAYOUT = "hub"

PARAMS = [  # name, expression, comment
    ("FaceThk", "1.6 mm", "TroLase Reverse face"),
    ("GelThk", "0.1 mm", "smoke gel"),
    ("ShieldThk", "3 mm", "black acrylic shield and white inlays"),
    ("PetThk", "0.2 mm", "PET insulator"),
    ("SteelThk", "1.2 mm", "steel sub-panel"),
    ("TileThk", "0.8 mm", "LED tile PCB"),
    ("SelBoardThk", "0.8 mm", "selector lighting board, clamped between the steel and the selector"),
    ("TileRecess", "0.95 mm", "recess over each tile (only on the old stack, tiles in front of the steel)"),
    ("ButtonPack", "2.75 mm", "nuts packing the foot switch behind the steel"),
    ("ButtonHole", "12.5 mm", "foot switch hole in the face, gel and steel"),
    ("EncoderHole", "7.5 mm", "encoder bushing hole in the face, gel and steel (assumed)"),
    ("SelectorHole", "9.5 mm", "selector bushing hole in the face, gel and steel (assumed)"),
]


def mm(v):
    return v / 10.0  # Fusion's internal unit is the centimetre


class Panel:
    """Panel millimetres (x right, y down from the top-left corner, z out of the face) to
    model space, from FrontPlaneTop and the parameters."""

    def __init__(self, design, plane):
        g = plane.geometry
        self.n = g.normal.copy()
        self.n.normalize()
        self.r = g.uDirection.copy()
        self.r.normalize()
        self.s = self.n.crossProduct(self.r)  # up the slope, in the plane
        # make "up" point away from the panel's bottom edge, i.e. the way the face rises
        if self.s.z < 0 or (abs(self.s.z) < 1e-9 and self.s.y < 0):
            self.s.scaleBy(-1)
        if self.r.crossProduct(self.s).dotProduct(self.n) < 0:
            self.n.scaleBy(-1)  # keep r, s, n right-handed with n toward the player
        self.o = g.origin.copy()
        self.H = design.userParameters.itemByName("FaceHeight").value * 10.0

    def point(self, x, y, z=0.0):
        p = self.o.copy()
        for v, k in ((self.r, mm(x)), (self.s, mm(self.H - y)), (self.n, mm(z))):
            w = v.copy()
            w.scaleBy(k)
            p.translateBy(w)
        return p

    def down(self):
        d = self.s.copy()
        d.scaleBy(-1)
        return d


def ensure_params(design):
    up = design.userParameters
    for name, expr, comment in PARAMS:
        if up.itemByName(name) is None:
            up.add(name, adsk.core.ValueInput.createByString(expr), "mm", comment)


def value(design, expr):
    return design.unitsManager.evaluateExpression(expr, "mm") * 10.0


def offset_plane(root, base, expr, name):
    if expr is None:
        return base
    inp = root.constructionPlanes.createInput()
    inp.setByOffset(base, adsk.core.ValueInput.createByString(expr))
    pl = root.constructionPlanes.add(inp)
    pl.name = name
    return pl


class Sk:
    """A sketch on a plane parallel to the face, drawn in panel millimetres."""

    def __init__(self, root, plane, panel, z, name):
        self.sk = root.sketches.add(plane)
        self.sk.name = name
        self.sk.isComputeDeferred = True
        self.panel, self.z = panel, z

    def p(self, x, y):
        q = self.sk.modelToSketchSpace(self.panel.point(x, y, self.z))
        q.z = 0
        return q

    def poly(self, pts, closed):
        lines = self.sk.sketchCurves.sketchLines
        first = prev = None
        for i, (x, y) in enumerate(pts):
            q = self.p(x, y)
            if prev is None:
                first = prev = q
                continue
            ln = lines.addByTwoPoints(prev, q)
            if i == 1:
                first = ln.startSketchPoint
            prev = ln.endSketchPoint
        if closed and len(pts) > 2:
            lines.addByTwoPoints(prev, first)

    def shape(self, s):
        if "r" in s:
            return self.sk.sketchCurves.sketchCircles.addByCenterRadius(self.p(*s["c"]), mm(s["r"]))
        return self.sk.sketchCurves.sketchLines.addTwoPointRectangle(self.p(s["x0"], s["y0"]), self.p(s["x1"], s["y1"]))

    def outline(self, W, H, R):
        """The panel's outline with its corner radius."""
        L = self.sk.sketchCurves.sketchLines
        A = self.sk.sketchCurves.sketchArcs
        c = math.cos(math.pi / 4)
        segs = [((R, 0), (W - R, 0)), ((W, R), (W, H - R)), ((W - R, H), (R, H)), ((0, H - R), (0, R))]
        corners = [((W - R, 0), (W - R + R * c, R - R * c), (W, R)), ((W, H - R), (W - R + R * c, H - R + R * c), (W - R, H)),
                   ((R, H), (R - R * c, H - R + R * c), (0, H - R)), ((0, R), (R - R * c, R - R * c), (R, 0))]
        for (a, b) in segs:
            L.addByTwoPoints(self.p(*a), self.p(*b))
        if R > 0:
            for (a, m, b) in corners:
                A.addByThreePoints(self.p(*a), self.p(*m), self.p(*b))

    def done(self):
        self.sk.isComputeDeferred = False
        return self.sk


def extrude(root, profiles, expr, op, panel, sk, name=None, bodies=None, toward_player=False):
    """Extrude by the expression, away from the player (into the panel) unless toward_player."""
    _, _, _, zax = sk.transform.getAsCoordinateSystem()
    into = zax.dotProduct(panel.n) > 0  # the sketch's normal points at the player
    sign = "" if (into == toward_player) else "-"
    coll = adsk.core.ObjectCollection.create()
    for p in profiles:
        coll.add(p)
    ext = root.features.extrudeFeatures
    inp = ext.createInput(coll, op)
    inp.setDistanceExtent(False, adsk.core.ValueInput.createByString(f"{sign}({expr})"))
    if bodies:
        inp.participantBodies = bodies
    f = ext.add(inp)
    if name:
        for i, b in enumerate(f.bodies):
            b.name = name if f.bodies.count == 1 else f"{name} {i + 1}"
    return f


def largest(sk):
    return max(sk.profiles, key=lambda p: p.areaProperties().area)


def layer(root, panel, data, plane, z, name, cuts, thick_expr, bush_params=True):
    W, H, R = data["panel"]["w"], data["panel"]["h"], data["panel"]["r"]
    s = Sk(root, plane, panel, z, f"{name} cut-outs")
    s.outline(W, H, R)
    for c in cuts:
        crv = s.shape(c)
        if bush_params and c.get("param") and "r" in c:
            d = s.sk.sketchDimensions.addDiameterDimension(crv, s.p(c["c"][0] + c["r"] + 2, c["c"][1]))
            d.parameter.expression = c["param"]
    sk = s.done()
    return extrude(root, [largest(sk)], thick_expr, adsk.fusion.FeatureOperations.NewBodyFeatureOperation, panel, sk, name).bodies.item(0)


_step_cache = {}


def smt_of(path):
    return os.path.splitext(path)[0] + ".smt"


def convert_steps(paths):
    """Fusion reads solids into temporary bodies only from SMT or SAT, so each STEP is
    imported once into a throwaway document, its bodies saved beside it as .smt, and the
    document closed unsaved. Later runs reuse the .smt while it is newer than the STEP."""
    app = adsk.core.Application.get()
    tbm = adsk.fusion.TemporaryBRepManager.get()
    todo = [p for p in paths if not (os.path.exists(smt_of(p)) and os.path.getmtime(smt_of(p)) >= os.path.getmtime(p))]
    if not todo:
        return
    home = app.activeDocument
    for p in todo:
        im = app.importManager
        doc = im.importToNewDocument(im.createSTEPImportOptions(p))
        try:
            d = adsk.fusion.Design.cast(doc.products.itemByProductType("DesignProductType"))
            r = d.rootComponent
            found = [b for b in r.bRepBodies]
            for occ in r.allOccurrences:
                found += [b for b in occ.bRepBodies]  # proxies, in the document's own space
            temps = [tbm.copy(b) for b in found if b.isSolid]
            if not temps or not tbm.exportToFile(temps, smt_of(p)):
                raise RuntimeError(f"could not convert {p} to SMT")
        finally:
            doc.close(False)
            home.activate()


def step_bodies(path):
    """A STEP file's solids as temporary bodies, merged into one where they union cleanly.
    A Part Design document holds one component, so parts come in as bodies, not components."""
    if path not in _step_cache:
        tbm = adsk.fusion.TemporaryBRepManager.get()
        got = tbm.createFromFile(smt_of(path))
        bodies = [got.item(i) for i in range(got.count)]
        if not bodies:
            raise RuntimeError(f"{path} has no solids")
        base, rest = bodies[0], []
        for b in bodies[1:]:
            try:
                if not tbm.booleanOperation(base, b, adsk.fusion.BooleanTypes.UnionBooleanType):
                    rest.append(b)
            except Exception:
                rest.append(b)
        _step_cache[path] = [base] + rest
    return _step_cache[path]


def place(root, design, panel, path, x, y, z_seat, seat_y, rot_deg, name):
    """Add a part's STEP model as bodies in a base feature, with its model frame (+Y out of
    the panel, +X right, +Z down the panel; Y = seat_y seats on the panel) at panel position
    (x, y), its seat at z_seat, turned rot_deg clockwise seen from the front."""
    t = math.radians(rot_deg)
    r = panel.r.copy()
    d = panel.down()
    xa = r.copy(); xa.scaleBy(math.cos(t)); w = d.copy(); w.scaleBy(math.sin(t)); xa.add(w)
    za = r.copy(); za.scaleBy(-math.sin(t)); w = d.copy(); w.scaleBy(math.cos(t)); za.add(w)
    origin = panel.point(x, y, z_seat - seat_y)
    m = adsk.core.Matrix3D.create()
    m.setWithCoordinateSystem(origin, xa, panel.n, za)
    tbm = adsk.fusion.TemporaryBRepManager.get()
    bodies = [tbm.copy(b) for b in step_bodies(path)]
    for b in bodies:
        tbm.transform(b, m)
    bf = root.features.baseFeatures.add()
    bf.startEdit()
    try:
        for b in bodies:
            root.bRepBodies.add(b, bf)
    finally:
        bf.finishEdit()
    bf.name = name
    for i in range(bf.bodies.count):
        bf.bodies.item(i).name = name if bf.bodies.count == 1 else f"{name} {i + 1}"
    return bf


def run(context):
    app = adsk.core.Application.get()
    ui = app.userInterface
    try:
        design = adsk.fusion.Design.cast(app.activeProduct)
        if design is None:
            ui.messageBox("Open the hub's design first.", "HubPanel")
            return
        root = design.rootComponent
        data_path = os.path.join(OUT, f"{LAYOUT}-fusion.json")
        parts_path = os.path.join(OUT, "parts", "parts.json")
        for p in (data_path, parts_path):
            if not os.path.exists(p):
                ui.messageBox(f"Missing {p}.\nRun export_layers.mjs, build_layers.py and build_parts.py first.", "HubPanel")
                return
        data = json.load(open(data_path))
        parts = json.load(open(parts_path))
        group_name = f"Hub panel {data['layout']}"
        tl = design.timeline
        for i in range(tl.timelineGroups.count):
            old = tl.timelineGroups.item(i)
            if old.name == group_name:
                # replace an earlier build, but only while nothing comes after it in the
                # timeline (anything later could depend on what it made)
                old.isCollapsed = False  # items inside a collapsed group have no index
                last = old.item(old.count - 1).index
                if last != tl.count - 1:
                    ui.messageBox(f'The timeline already has a group "{group_name}", with features after it. '
                                  "Delete the group yourself, then run this again.", "HubPanel")
                    return
                tl.moveToEnd()
                # deleteMe(True) on the group is refused, so take its features out newest first
                items = [old.item(k) for k in range(old.count)]
                for it in reversed(items):
                    it.entity.deleteMe()
                try:
                    old.deleteMe(False)
                except Exception:
                    pass  # an emptied group may already be gone
                break
        face = root.constructionPlanes.itemByName("FrontPlaneTop")
        if face is None or design.userParameters.itemByName("FaceHeight") is None:
            ui.messageBox("This design needs the construction plane FrontPlaneTop and the user parameter FaceHeight.", "HubPanel")
            return
        W, H = data["panel"]["w"], data["panel"]["h"]
        notes = []
        p = design.userParameters.itemByName("FrontWidth")
        if p is not None and abs(p.value * 10 - W) > 0.01:
            notes.append(f"FrontWidth was {p.expression}; set to {W:g} mm, layout {data['layout']}'s width.")
            p.expression = f"{W:g} mm"
        p = design.userParameters.itemByName("FaceHeight")
        if p is not None and abs(p.value * 10 - H) > 0.01:
            notes.append(f"FaceHeight is {p.value * 10:g} mm but layout {data['layout']} is {H:g} mm.")

        # convert the parts' STEP files before touching the design's timeline
        convert_steps(sorted({os.path.join(OUT, "parts", s["file"]) for s in parts.values()}))
        _step_cache.clear()
        design = adsk.fusion.Design.cast(app.activeProduct)
        root = design.rootComponent
        tl = design.timeline
        face = root.constructionPlanes.itemByName("FrontPlaneTop")
        start = tl.count
        try:
            build(design, root, face, data, parts, tl, start, group_name, notes, ui)
        except Exception:
            # take back everything this run added, newest first, so a failure leaves the design as it was
            for i in range(tl.count - 1, start - 1, -1):
                try:
                    tl.item(i).entity.deleteMe()
                except Exception:
                    pass
            raise
    except Exception:
        ui.messageBox("HubPanel failed (anything it had added was removed again):\n" + traceback.format_exc(), "HubPanel")


def build(design, root, face, data, parts, tl, start, group_name, notes, ui):
    if True:
        ensure_params(design)
        panel = Panel(design, face)

        # ---- the layers: each sketched on the plane of its top surface
        tops = {
            "face": None,
            "gel": "-(FaceThk)",
            "shield": "-(FaceThk + GelThk)",
            "pet": "-(FaceThk + GelThk + ShieldThk)",
            "steel": "-(FaceThk + GelThk + ShieldThk + PetThk)",
        }
        planes = {k: offset_plane(root, face, v, f"Hub {k} top") for k, v in tops.items()}
        z = {k: (value(design, v) if v else 0.0) for k, v in tops.items()}
        L = data["layers"]
        layer(root, panel, data, planes["face"], z["face"], "Face", L["face"]["cuts"], "FaceThk")
        layer(root, panel, data, planes["gel"], z["gel"], "Gel", L["gel"]["cuts"], "GelThk")
        shield = layer(root, panel, data, planes["shield"], z["shield"], "Shield", L["shield"]["cuts"], "ShieldThk")
        layer(root, panel, data, planes["pet"], z["pet"], "PET", L["pet"]["cuts"], "PetThk")
        layer(root, panel, data, planes["steel"], z["steel"], "Steel", L["steel"]["cuts"], "SteelThk")

        # the white inlays fill the shield's pockets
        s = Sk(root, planes["shield"], panel, z["shield"], "Inlays")
        for pk in L["inlays"]["pieces"]:
            s.shape(pk)
        sk = s.done()
        inlay_f = extrude(root, list(sk.profiles), "ShieldThk", adsk.fusion.FeatureOperations.NewBodyFeatureOperation, panel, sk, "Inlay")

        behind = data.get("behind")
        if behind:
            # the LED tiles and the selector boards sit behind the steel: the tiles taped to it,
            # the boards clamped between it and the selectors
            back_expr = "-(FaceThk + GelThk + ShieldThk + PetThk + SteelThk)"
            back = offset_plane(root, face, back_expr, "Hub steel back")
            zb = value(design, back_expr)
            s = Sk(root, back, panel, zb, "LED tiles")
            for t in behind["tiles"]:
                s.shape(t)
            sk = s.done()
            extrude(root, list(sk.profiles), "TileThk", adsk.fusion.FeatureOperations.NewBodyFeatureOperation, panel, sk, "LED tile")
            s = Sk(root, back, panel, zb, "Selector boards")
            holes = []
            for b in behind["boards"]:
                s.poly(b["pts"], True)
                for h in b["holes"]:
                    s.shape(h)
                    holes.append(h)
            sk = s.done()

            def in_board_hole(p):
                c = p.areaProperties().centroid
                return any(c.distanceTo(panel.point(h["c"][0], h["c"][1], zb)) < mm(h["r"]) - 1e-4 for h in holes)

            extrude(root, [p for p in sk.profiles if not in_board_hole(p)], "SelBoardThk",
                    adsk.fusion.FeatureOperations.NewBodyFeatureOperation, panel, sk, "Selector board")
        else:
            build_old_tiles(root, panel, data, planes, z, L, shield, inlay_f)
        tail(design, root, face, panel, data, parts, tl, start, group_name, notes, ui, inlay_f, bool(behind))


def build_old_tiles(root, panel, data, planes, z, L, shield, inlay_f):
    if True:
        # the LED tiles and selector boards lie on the PET, in a recess cut up into the
        # underside of the shield and inlays
        s = Sk(root, planes["pet"], panel, z["pet"], "Tiles and boards")
        inner = []
        for t in L["shield"]["recesses"]:
            s.shape(t)
        for rg in data["rings"]:
            s.shape({"c": rg["c"], "r": rg["r"]})
            s.shape({"c": rg["c"], "r": rg["inner"]})
            inner.append(rg)
        sk = s.done()

        def in_hole(p):
            c = p.areaProperties().centroid
            for rg in inner:
                q = panel.point(rg["c"][0], rg["c"][1], z["pet"])
                if c.distanceTo(q) < mm(rg["inner"]) - 1e-4:
                    return True
            return False

        board_profiles = [p for p in sk.profiles if not in_hole(p)]
        cut_bodies = [shield] + [b for b in inlay_f.bodies]
        extrude(root, board_profiles, "TileRecess", adsk.fusion.FeatureOperations.CutFeatureOperation, panel, sk,
                bodies=cut_bodies, toward_player=True)
        extrude(root, board_profiles, "TileThk", adsk.fusion.FeatureOperations.NewBodyFeatureOperation, panel, sk,
                "Tile or board", toward_player=True)


def tail(design, root, face, panel, data, parts, tl, start, group_name, notes, ui, inlay_f, behind):
    if True:

        # ---- the engraving and the badges, as sketches on the face
        e = data["engrave"]
        s = Sk(root, face, panel, 0.0, f"Engraving {data['layout']}")
        for f in e["fills"]:
            s.shape(f)
        for pts in e["letters"]:
            s.poly(pts, True)
        for st in e["strokes"]:
            s.poly(st["pts"], st["closed"])
        s.done()
        s = Sk(root, face, panel, 0.0, "Badges (chrome, on the face)")
        for b in data["badges"]:
            s.shape(b)
        s.done()

        # ---- the parts
        steel_back = -value(design, "FaceThk + GelThk + ShieldThk + PetThk + SteelThk")
        pack = value(design, "ButtonPack")
        board = value(design, "SelBoardThk") if behind else 0.0
        seat = {"steelBack": steel_back, "steelBack-ButtonPack": steel_back - pack, "faceTop": 0.0,
                "steelBack-SelBoard": steel_back - board}
        def put(kind, x, y, rot, name):
            spec = parts[kind]
            place(root, design, panel, os.path.join(OUT, "parts", spec["file"]), x, y, seat[spec["seat"]], spec["seatY"], rot, name)

        for c in data["controls"]:
            tag = c["id"].split("_", 1)[-1].capitalize()
            if c["type"] == "button":
                put("button", c["x"], c["y"], c["underRot"], f"{tag} foot switch")
                put("buttonNut", c["x"], c["y"], 0, f"{tag} dress nut")
            elif c["type"] == "encoder":
                put("encoder", c["x"], c["y"], c["underRot"], f"{tag} encoder PEC11R")
                put("encoderKnob", c["x"], c["y"], 0, f"{tag} knob Full Moon")
            elif c["type"] == "selector":
                put("selector", c["x"], c["y"], c["underRot"], f"{tag} selector SR2612F")
                put("selectorKnob", c["x"], c["y"], 0, f"{tag} knob Mid-Fi")
        d = data["display"]
        put("display", d["x"] + d["w"] / 2, d["y"] + d["h"] / 2, 0, "Display MSP2401")

        end = tl.count - 1
        if end >= start:
            g = tl.timelineGroups.add(start, end)
            g.name = group_name
        msg = (f'Built layout {data["layout"]} into "{group_name}": face, gel, shield with {inlay_f.bodies.count} inlays, PET, steel, '
               f'the tiles and boards, the engraving and badge sketches, and the parts.')
        if notes:
            msg += "\n\n" + "\n".join(notes)
        ui.messageBox(msg, "HubPanel")
