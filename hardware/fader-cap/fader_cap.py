"""Knurled saddle fader cap, machined aluminium, for the Alps RS45111A6A08.

The Alps lever ends in a flat blade 4.0 mm wide (along the travel) and
1.2 mm thick (across the row). The cap takes the blade in a slot with full
round ends, so a 1.4 mm cutter can make it, and an M2 set screw from the
side clamps the blade's broad face.

Run with the CAD venv (E:\\Jon\\tools\\cad-venv):
    E:\\Jon\\tools\\cad-venv\\Scripts\\python.exe fader_cap.py
Writes out/fader-cap.step, out/fader-cap.stl and out/fader-cap-views.svg.

Axes: X across the fader row, Y along the travel, Z up from the cap's
underside. The origin is the centre of the underside.
"""

from pathlib import Path

from build123d import (
    Align,
    Axis,
    Box,
    BuildPart,
    Cylinder,
    ExportSVG,
    LineType,
    Location,
    Locations,
    Mode,
    Plane,
    SlotOverall,
    BuildSketch,
    chamfer,
    export_step,
    export_stl,
    extrude,
    fillet,
)

# --- Overall shape -------------------------------------------------------
WIDTH = 12.0  # X, across the row
LENGTH = 20.0  # Y, along the travel
HEIGHT = 11.0  # Z, at the two ends of the saddle
SADDLE_DIP = 1.5  # how far the middle of the top sits below the ends
CORNER_R = 1.5  # vertical edges
TOP_EDGE_R = 0.6  # round over the top edges
BOTTOM_CHAMFER = 0.3

# --- Socket for the 4.0 x 1.2 mm blade -----------------------------------
SLOT_W = 1.4  # across the row (blade is 1.2)
SLOT_L = 4.8  # along the travel, full round ends (blade is 4.0, corners clear)
SLOT_DEPTH = 5.0  # blade stands 6.5 mm above the face: leaves a 1.5 mm gap

# --- Set screw ------------------------------------------------------------
SET_SCREW_TAP = 1.6  # tap drill for M2 x 0.4
SET_SCREW_Z = 2.0  # height of its axis above the underside

# --- Knurl: straight V-grooves on all four sides --------------------------
KNURL_PITCH = 1.0
KNURL_DEPTH = 0.4
KNURL_Z0 = 3.5  # band starts above the set-screw band
KNURL_Z1 = 8.0  # and stops below the saddle

# --- Position line across the bottom of the saddle -----------------------
LINE_W = 0.6
LINE_DEPTH = 0.3

OUT = Path(__file__).parent / "out"


def saddle_radius(chord: float, dip: float) -> float:
    """Radius of the arc that dips `dip` over a chord of `chord`."""
    return (chord**2 / 4 + dip**2) / (2 * dip)


def make():
    r = saddle_radius(LENGTH, SADDLE_DIP)
    band = KNURL_Z1 - KNURL_Z0

    with BuildPart() as cap:
        Box(WIDTH, LENGTH, HEIGHT, align=(Align.CENTER, Align.CENTER, Align.MIN))
        fillet(cap.edges().filter_by(Axis.Z), CORNER_R)

        with Locations((0, 0, HEIGHT - SADDLE_DIP + r)):
            Cylinder(r, WIDTH + 2, rotation=(0, 90, 0), mode=Mode.SUBTRACT)

        fillet(cap.edges().group_by(Axis.Z)[-1], TOP_EDGE_R)
        chamfer(cap.edges().group_by(Axis.Z)[0], BOTTOM_CHAMFER)

        side = KNURL_DEPTH * 2**0.5
        n_long = int((LENGTH - 2 * CORNER_R - 1) // KNURL_PITCH)
        y0 = -(n_long - 1) * KNURL_PITCH / 2
        long_locs = [
            (sx * WIDTH / 2, y0 + i * KNURL_PITCH, KNURL_Z0 + band / 2)
            for sx in (-1, 1)
            for i in range(n_long)
        ]
        with Locations(*long_locs):
            Box(side, side, band, rotation=(0, 0, 45), mode=Mode.SUBTRACT)

        n_end = int((WIDTH - 2 * CORNER_R - 1) // KNURL_PITCH)
        x0 = -(n_end - 1) * KNURL_PITCH / 2
        end_locs = [
            (x0 + i * KNURL_PITCH, sy * LENGTH / 2, KNURL_Z0 + band / 2)
            for sy in (-1, 1)
            for i in range(n_end)
        ]
        with Locations(*end_locs):
            Box(side, side, band, rotation=(0, 0, 45), mode=Mode.SUBTRACT)

        # Position line across the bottom of the saddle.
        with Locations((0, 0, HEIGHT - SADDLE_DIP)):
            Box(WIDTH + 2, LINE_W, 2 * LINE_DEPTH, mode=Mode.SUBTRACT)

        # Blade socket: slot with full round ends, long axis along Y.
        with BuildSketch(Plane.XY) as slot:
            SlotOverall(SLOT_L, SLOT_W, rotation=90)
        extrude(amount=SLOT_DEPTH, mode=Mode.SUBTRACT)

        # M2 set screw from the +X side into the slot.
        with Locations((WIDTH / 4 + 0.5, 0, SET_SCREW_Z)):
            Cylinder(
                SET_SCREW_TAP / 2,
                WIDTH / 2 + 1,
                rotation=(0, 90, 0),
                mode=Mode.SUBTRACT,
            )

    return cap.part, n_long, n_end


def main():
    OUT.mkdir(exist_ok=True)
    part, n_long, n_end = make()
    export_step(part, OUT / "fader-cap.step")
    export_stl(part, OUT / "fader-cap.stl")

    bb = part.bounding_box()
    print(f"volume {part.volume:.1f} mm3, mass in 6061 {part.volume * 2.70e-3:.2f} g")
    print(f"bounding box {bb.size.X:.2f} x {bb.size.Y:.2f} x {bb.size.Z:.2f} mm")
    print(f"grooves: {n_long} per long side, {n_end} per end")
    print(f"saddle radius {saddle_radius(LENGTH, SADDLE_DIP):.1f} mm")
    print(f"valid solid: {part.is_valid}")

    # Four views for a quick look: top, front (looking along +Y), side, iso.
    views = [
        ("top", (0, 0, 100), (0, 1, 0), (0, 0)),
        ("front", (0, -100, 0), (0, 0, 1), (0, -30)),
        ("side", (100, 0, 0), (0, 0, 1), (30, -30)),
        ("iso", (100, -100, 80), (0, 0, 1), (30, 0)),
    ]
    exporter = ExportSVG(scale=6, margin=10, line_weight=0.15)
    exporter.add_layer("visible")
    exporter.add_layer("hidden", line_color=(150, 150, 150), line_type=LineType.ISO_DASH)
    offsets = {"top": (0, 30), "front": (0, 0), "side": (30, 0), "iso": (30, 30)}
    for name, origin, up, _ in views:
        visible, hidden = part.project_to_viewport(origin, viewport_up=up)
        dx, dy = offsets[name]
        shift = Location((dx, dy, 0))
        exporter.add_shape([shift * s for s in visible], layer="visible")
        if name != "iso":
            exporter.add_shape([shift * s for s in hidden], layer="hidden")
    exporter.write(OUT / "fader-cap-views.svg")


if __name__ == "__main__":
    main()
