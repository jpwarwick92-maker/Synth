"""Model the parts with no maker's 3D file, and unpack the two that have one.

Run with the CAD venv:
    E:\\Jon\\tools\\cad-venv\\Scripts\\python.exe hardware/hub-panel/build_parts.py

Writes to out/parts/:
  foot-switch.step  Love My Switches standard soft-touch SPST momentary, from the maker's
                    drawing (M12 x 0.75 bushing; bushing length as measured, about 15.2 mm);
                    its two solder lugs stand side by side past the body's end
  dress-nut.step    the silver round dress nut, from the maker's drawing (19.6 mm, 4.5 tall)
  knob-midfi.step   the selectors' knob, 15 mm across, 13 tall, 12.5 mm bore
  knob-full-moon.step  the tempo knob, 41 mm across, 19 tall, no indicator
  msp2401.step      LCDwiki MSP2401 2.4" SPI TFT (ILI9341), from its LCM outline V1.0 of 2024-04-15
  PEC11R-4220F-S0024.stp, SR2612F-0112-21R0B-D8-N.stp  the makers' models, unpacked from
                    hardware/hub-main/LIB_*.zip (SamacSys licence: not for redistribution as a
                    PCB library part, so they stay out of git like everything in out/)

Every model here shares one frame, so the Fusion script places them all the same way:
  +Y is the shaft axis, out through the panel toward the player;
  +X is to the player's right and +Z is down the panel, as seen from the front;
  Y = 0 is the face that seats against the panel (the switch's body top, the nut's
  underside, the display's glass front), on the part's axis (the display's: the centre of
  its active area).
The two makers' models already have +Y along the shaft; parts.json records each one's
seating height, read from the models (bushing base: encoder Y 1.05, selector Y 14.1).
"""

import json
import math
import zipfile
from pathlib import Path

from build123d import (
    Align,
    Box,
    Cone,
    GeomType,
    Polygon,
    SortBy,
    insert,
    BuildPart,
    Cylinder,
    Location,
    Locations,
    Mode,
    RegularPolygon,
    BuildSketch,
    Plane,
    chamfer,
    export_step,
    extrude,
    fillet,
    Axis,
)

HERE = Path(__file__).parent
OUT = HERE / "out" / "parts"
ZIPS = HERE.parent / "hub-main"

# --- Foot switch, from the drawing ------------------------------------------
FS_CAP_D, FS_CAP_H = 8.7, 5.5  # soft-touch cap
FS_STEM_D, FS_STEM_H = 6.0, 5.2  # plunger between the cap and the bushing (diameter assumed)
FS_BUSH_D, FS_BUSH_L = 12.0, 15.2  # M12 x 0.75; drawing reads "15.?", 15.2 measured
FS_BODY_W, FS_BODY_H = 13.0, 13.0  # across (X) and tall (Y)
FS_BODY_UP, FS_BODY_DOWN = 14.1, 11.4  # body length either side of the bushing axis (Z)
FS_LUG_D, FS_LUG_HOLE, FS_LUG_OUT = 4.8, 2.4, 1.8  # the two solder lugs beyond the body's end
FS_LUG_T, FS_LUG_Y, FS_LUG_PITCH = 0.5, -6.0, 6.0  # their thickness, height and spacing (the drawing's side view)

# --- Dress nut, from the maker's drawing ----------------------------------------
NUT_D, NUT_RIM_H, NUT_H = 19.6, 2.25, 4.5  # rim, then a cone up to the top
NUT_TOP_D, NUT_BORE = 13.0, 12.4  # the cone's flat top (read off the side view), the bore
NUT_RECESS_D, NUT_THREAD = 17.0, 2.6  # underside counterbore; the thread left above it

# --- Knobs ---------------------------------------------------------------------
MIDFI_D, MIDFI_H, MIDFI_BORE_D, MIDFI_BORE = 15.0, 13.0, 6.35, 12.5  # selector knob (Love My Switches Mid-Fi)
FULLMOON_D, FULLMOON_H, FULLMOON_BORE_D = 41.0, 19.0, 6.0  # tempo knob (Full Moon, no indicator)
KNURL_PITCH, KNURL_DEPTH = 1.0, 0.35

# --- MSP2401, LCM outline V1.0 (2024-04-15), portrait: header at the bottom ----------
PCB_W, PCB_L, PCB_T = 42.72, 77.18, 1.60
GLASS_L, GLASS_TOP, GLASS_T, TAPE_T = 60.26, 6.51, 2.20, 0.50
AA_W, AA_L, AA_TOP = 36.72, 48.96, 9.26
HOLE_D, HOLE_SIDE, HOLE_TOP, HOLE_PITCH_L = 3.20, 3.00, 3.00, 67.26
HDR_PINS, HDR_PITCH, HDR_FROM_BOTTOM, HDR_BODY, HDR_BACK = 14, 2.54, 2.00, 2.54, 8.38
SD_W, SD_L, SD_T, SD_FROM_LEFT, SD_FROM_TOP = 17.0, 29.0, 2.0, 0.5, 14.5  # micro SD socket on the back (approximate)


def foot_switch():
    with BuildPart() as p:
        # body: Y from -13 to 0, long along Z, lug end up the panel (-Z)
        zc = (FS_BODY_DOWN - FS_BODY_UP) / 2
        with Locations((0, -FS_BODY_H / 2, zc)):
            Box(FS_BODY_W, FS_BODY_H, FS_BODY_UP + FS_BODY_DOWN)
        fillet(p.edges().filter_by(Axis.Y), 0.8)
        # bushing, plunger, cap along +Y
        Cylinder(FS_BUSH_D / 2, FS_BUSH_L, rotation=(-90, 0, 0), align=(Align.CENTER, Align.CENTER, Align.MIN))
        with Locations((0, FS_BUSH_L, 0)):
            Cylinder(FS_STEM_D / 2, FS_STEM_H, rotation=(-90, 0, 0), align=(Align.CENTER, Align.CENTER, Align.MIN))
        with Locations((0, FS_BUSH_L + FS_STEM_H, 0)):
            Cylinder(FS_CAP_D / 2, FS_CAP_H, rotation=(-90, 0, 0), align=(Align.CENTER, Align.CENTER, Align.MIN))
        top = p.faces().sort_by(Axis.Y)[-1]
        fillet(top.edges(), 1.2)
        # the two solder lugs (the electrical connections): tabs past the body's end, side by
        # side, each with a round end and a hole
        zl = -FS_BODY_UP - FS_LUG_OUT
        for x in (-FS_LUG_PITCH / 2, FS_LUG_PITCH / 2):
            with Locations((x, FS_LUG_Y, (zl - FS_BODY_UP) / 2)):
                Box(FS_LUG_T, FS_LUG_D, FS_LUG_OUT + 0.5)
            with Locations((x, FS_LUG_Y, zl)):
                Cylinder(FS_LUG_D / 2, FS_LUG_T, rotation=(0, 90, 0))
                Cylinder(FS_LUG_HOLE / 2, FS_LUG_T + 1, rotation=(0, 90, 0), mode=Mode.SUBTRACT)
    return p.part


def upright(part):
    """Built with its axis on +Z and 12 o'clock on +Y; turned into the shared frame (axis +Y,
    12 o'clock up the panel, -Z)."""
    return part.rotate(Axis.X, -90)


def dress_nut():
    with BuildPart() as p:
        Cylinder(NUT_D / 2, NUT_RIM_H, align=(Align.CENTER, Align.CENTER, Align.MIN))
        with Locations((0, 0, NUT_RIM_H)):
            Cone(NUT_D / 2, NUT_TOP_D / 2, NUT_H - NUT_RIM_H, align=(Align.CENTER, Align.CENTER, Align.MIN))
        Cylinder(NUT_BORE / 2, NUT_H, align=(Align.CENTER, Align.CENTER, Align.MIN), mode=Mode.SUBTRACT)
        Cylinder(NUT_RECESS_D / 2, NUT_H - NUT_THREAD, align=(Align.CENTER, Align.CENTER, Align.MIN), mode=Mode.SUBTRACT)
        chamfer(p.edges().filter_by(GeomType.CIRCLE).group_by(Axis.Z)[0].sort_by(SortBy.RADIUS)[-1:], 0.2)
    return upright(p.part)


def knurled(d, h, z0=0.0):
    """A straight-knurled prism: V grooves KNURL_DEPTH deep at about KNURL_PITCH round the rim."""
    n = int(math.pi * d / KNURL_PITCH)
    pts = []
    for i in range(2 * n):
        a = math.pi * i / n
        r = d / 2 if i % 2 == 0 else d / 2 - KNURL_DEPTH
        pts.append((r * math.cos(a), r * math.sin(a)))
    with BuildPart() as p:
        with BuildSketch(Plane.XY.offset(z0)):
            Polygon(*pts)
        extrude(amount=h)
    return p.part


def midfi_knob():
    """Selector knob: knurled all the way up, a chamfered flat top with an indicator line at
    12 o'clock, a blind bore for the 1/4 in shaft."""
    with BuildPart() as p:
        insert(knurled(MIDFI_D, MIDFI_H))
        # the top's chamfer, by intersecting with a chamfered cylinder
        with BuildPart(mode=Mode.PRIVATE) as env:
            Cylinder(MIDFI_D / 2, MIDFI_H, align=(Align.CENTER, Align.CENTER, Align.MIN))
            chamfer(env.edges().group_by(Axis.Z)[-1], 0.6)
        insert(env.part, mode=Mode.INTERSECT)
        # indicator line, from the centre to the rim at 12 o'clock
        with Locations((0, MIDFI_D / 4, MIDFI_H)):
            Box(0.5, MIDFI_D / 2, 0.6, mode=Mode.SUBTRACT)
        Cylinder(MIDFI_BORE_D / 2, MIDFI_BORE, align=(Align.CENTER, Align.CENTER, Align.MIN), mode=Mode.SUBTRACT)
    return upright(p.part)


def full_moon_knob():
    """Tempo knob: plain rims top and bottom, a knurled band between, a flat top with a
    chamfer, no indicator. Hollow underneath round a hub with a blind bore and two set screws."""
    band0, band1 = 3.0, 15.0
    with BuildPart() as p:
        Cylinder(FULLMOON_D / 2 - 0.3, band0, align=(Align.CENTER, Align.CENTER, Align.MIN))
        insert(knurled(FULLMOON_D, band1 - band0, band0))
        with Locations((0, 0, band1)):
            Cylinder(FULLMOON_D / 2 - 0.3, FULLMOON_H - band1, align=(Align.CENTER, Align.CENTER, Align.MIN))
        chamfer(p.edges().group_by(Axis.Z)[-1].sort_by(SortBy.RADIUS)[-1:], 1.0)
        chamfer(p.edges().group_by(Axis.Z)[0].sort_by(SortBy.RADIUS)[-1:], 0.5)
        # hollow skirt round a central hub
        Cylinder(FULLMOON_D / 2 - 3, 8, align=(Align.CENTER, Align.CENTER, Align.MIN), mode=Mode.SUBTRACT)
        Cylinder(7, 8, align=(Align.CENTER, Align.CENTER, Align.MIN))
        Cylinder(FULLMOON_BORE_D / 2, 15, align=(Align.CENTER, Align.CENTER, Align.MIN), mode=Mode.SUBTRACT)
        for a in (0, 90):
            with Locations(Location((0, 0, 4), (0, 0, a))):
                Cylinder(1.25, 8, rotation=(0, 90, 0), align=(Align.CENTER, Align.CENTER, Align.MIN), mode=Mode.SUBTRACT)
    return upright(p.part)


def display():
    """Landscape as the layout mounts it: the board's top (nearest the active area) to the
    player's left (-X), the header end to the right. Y = 0 is the glass front; origin on the
    active area's centre."""
    x_top = -(AA_TOP + AA_L / 2)  # the board's top edge, in X
    xc = lambda from_top: x_top + from_top  # a distance from the board's top edge, as X
    zl = lambda from_left: -PCB_W / 2 + from_left  # from the board's left edge (portrait), as Z: left is down the panel
    with BuildPart() as p:
        # glass with its backlight, tape, then the board
        with Locations((xc(GLASS_TOP + GLASS_L / 2), -GLASS_T / 2, 0)):
            Box(GLASS_L, GLASS_T, PCB_W)
        with Locations((xc(GLASS_TOP + GLASS_L / 2), -GLASS_T - TAPE_T / 2, 0)):
            Box(GLASS_L, TAPE_T, PCB_W)
        with Locations((xc(PCB_L / 2), -GLASS_T - TAPE_T - PCB_T / 2, 0)):
            Box(PCB_L, PCB_T, PCB_W)
        # the active area, marked 0.05 mm into the glass so it shows in the model
        with Locations((0, -0.025, 0)):
            Box(AA_L, 0.05, AA_W, mode=Mode.SUBTRACT)
        back = -GLASS_T - TAPE_T - PCB_T
        # mounting holes
        for ft in (HOLE_TOP, HOLE_TOP + HOLE_PITCH_L):
            for fl in (HOLE_SIDE, PCB_W - HOLE_SIDE):
                with Locations((xc(ft), back + PCB_T / 2, zl(fl))):
                    Cylinder(HOLE_D / 2, PCB_T + 0.2, rotation=(90, 0, 0), mode=Mode.SUBTRACT)
        # 14-pin header on the back, along the board's bottom edge
        span = (HDR_PINS - 1) * HDR_PITCH
        with Locations((xc(PCB_L - HDR_FROM_BOTTOM), back - HDR_BODY / 2, 0)):
            Box(HDR_PITCH, HDR_BODY, span + HDR_PITCH)
        for i in range(HDR_PINS):
            with Locations((xc(PCB_L - HDR_FROM_BOTTOM), back - HDR_BACK / 2, -span / 2 + i * HDR_PITCH)):
                Box(0.64, HDR_BACK, 0.64)
        # micro SD socket on the back (position read off the drawing's back view, approximate)
        with Locations((xc(SD_FROM_TOP + SD_L / 2), back - SD_T / 2, zl(SD_FROM_LEFT + SD_W / 2))):
            Box(SD_L, SD_T, SD_W)
    return p.part


def unpack():
    found = {}
    for z in sorted(ZIPS.glob("LIB_*.zip")):
        with zipfile.ZipFile(z) as zf:
            for n in zf.namelist():
                if n.lower().endswith((".stp", ".step")) and "/3D/" in n:
                    target = OUT / Path(n).name
                    target.write_bytes(zf.read(n))
                    found[Path(n).stem] = target.name
    return found


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    built = {"foot-switch": foot_switch(), "dress-nut": dress_nut(), "msp2401": display(),
             "knob-midfi": midfi_knob(), "knob-full-moon": full_moon_knob()}
    for name, part in built.items():
        export_step(part, OUT / f"{name}.step")
        bb = part.bounding_box()
        print(f"{name}: valid {part.is_valid}, X {bb.min.X:.2f}..{bb.max.X:.2f}  Y {bb.min.Y:.2f}..{bb.max.Y:.2f}  Z {bb.min.Z:.2f}..{bb.max.Z:.2f}")
    vendor = unpack()
    print("unpacked:", ", ".join(vendor.values()) or "nothing (put the LIB_*.zip files in hardware/hub-main)")
    # where each model seats: its Y at the face that bears on the panel stack
    parts = {
        "button": {"file": "foot-switch.step", "seatY": 0.0, "seat": "steelBack-ButtonPack"},
        "buttonNut": {"file": "dress-nut.step", "seatY": 0.0, "seat": "faceTop"},
        "encoder": {"file": vendor.get("PEC11R-4220F-S0024", "PEC11R-4220F-S0024.stp"), "seatY": 1.05, "seat": "steelBack"},
        "selector": {"file": vendor.get("SR2612F-0112-21R0B-D8-N", "SR2612F-0112-21R0B-D8-N.stp"), "seatY": 14.1, "seat": "steelBack-SelBoard"},
        "display": {"file": "msp2401.step", "seatY": 0.0, "seat": "steelBack"},
        # the Mid-Fi's 12.5 mm bore bottoms on the selector's shaft, which ends 21.0 mm above
        # the selector's mounting face; the Full Moon is set 1 mm clear of the face (its shaft
        # stands 13.9 mm proud of the face and the knob's bore is 15 deep)
        "selectorKnob": {"file": "knob-midfi.step", "seatY": -(21.0 - MIDFI_BORE), "seat": "steelBack-SelBoard"},
        "encoderKnob": {"file": "knob-full-moon.step", "seatY": -1.0, "seat": "faceTop"},
    }
    (OUT / "parts.json").write_text(json.dumps(parts, indent=1))
    print(f"wrote {OUT}")


if __name__ == "__main__":
    main()
