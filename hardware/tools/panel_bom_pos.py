"""Write JLCPCB's BOM and placement (CPL) files for a KiKit panel.

Why this exists
---------------
JLCPCB needs every part on a panel to have its own designator, so the panel is
built with KiKit's layout option `renameref: {orig}_{n}` (C1 becomes C1_0 ...
C1_24). KiKit's own `kikit fab jlcpcb --assembly` then writes empty bom.csv and
pos.csv files: it takes the parts from the single board's schematic, whose
names (C1) no longer match the panel's (C1_0).

This script reads the parts straight from the panel's footprints instead. Each
footprint carries its LCSC field and its "exclude from BOM" and "exclude from
position files" flags, copied from the single board. Positions and rotations
are worked out by KiKit's own code, exactly as `kikit fab jlcpcb` would.

How to run it (Windows)
-----------------------
Open "KiCad 10.0 Command Prompt" from the Start menu, then:

    cd /d E:\\Jon\\Documents\\Synth\\hardware\\led-tile
    kikit panelize -p PANEL-SETTINGS.json led-tile.kicad_pcb out\\led-tile-panel.kicad_pcb
    kikit fab jlcpcb out\\led-tile-panel.kicad_pcb out\\jlc
    python ..\\tools\\panel_bom_pos.py out\\led-tile-panel.kicad_pcb out\\jlc

The second command makes out\\jlc\\gerbers.zip (leave out --assembly; this
script writes the BOM and placement file). The last writes out\\jlc\\bom.csv and
out\\jlc\\pos.csv. Upload all three to JLCPCB.

PANEL-SETTINGS.json is the file saved with "Export JSON configuration" in
KiKit's Panelize dialog. Besides the panel layout, it must include:
    "layout": { ..., "renameref": "{orig}_{n}" }
    "post":   { ..., "refillzones": "True" }
Without refillzones, a panel built from the command line has its copper fills
empty, and they are missing from the Gerbers.

Arguments: PANEL.kicad_pcb OUTDIR [LCSC field name, default "LCSC"]
Needs KiCad 10's Python with KiKit installed (both on the Windows PC).
"""
import os
import sys

import pcbnew
import kikit.fab.common as fc
from kikit.fab.jlcpcb import bomToCsv


class Part:
    """A panel footprint, shaped the way KiKit's position code expects."""

    def __init__(self, footprint):
        self.ref = footprint.GetReference()
        self.fields = {f.GetName(): f.GetText() for f in footprint.GetFields()}


def main(panelFile, outDir, lcscField="LCSC"):
    # KiKit's position code looks parts up by reference and reads correction
    # fields from them; point those two helpers at the panel's own parts.
    fc.getReference = lambda part: part.ref
    fc.getField = lambda part, name: part.fields.get(name)

    if not os.path.isfile(panelFile):
        sys.exit(f"No such board file: {panelFile}")
    board = pcbnew.LoadBoard(panelFile)
    parts, bom = [], {}
    for footprint in board.GetFootprints():
        ref = footprint.GetReference()
        if ref.startswith("KiKit_"):  # fiducials, tooling and mouse-bite holes
            continue
        if footprint.GetAttributes() & pcbnew.FP_EXCLUDE_FROM_BOM:
            continue
        if footprint.IsDNP():
            continue
        part = Part(footprint)
        parts.append(part)
        key = (footprint.GetValue(), footprint.GetFPIDAsString(),
               part.fields.get(lcscField, ""))
        bom.setdefault(key, []).append(ref)

    # Leaves out footprints marked "exclude from position files".
    posData = fc.collectPosData(board, ["JLCPCB_CORRECTION"],
        posFilter=fc.noFilter, bom=parts,
        orientationHandling=fc.FootprintOrientationHandling.MirrorBottom)
    placed = {row[0] for row in posData}
    bom = {key: [r for r in refs if r in placed] for key, refs in bom.items()}
    bom = {key: refs for key, refs in bom.items() if refs}

    os.makedirs(outDir, exist_ok=True)
    fc.posDataToFile(posData, os.path.join(outDir, "pos.csv"))
    bomToCsv(bom, os.path.join(outDir, "bom.csv"))

    missing = False
    for (value, _, lcsc), refs in bom.items():
        print(f"{value:16s} {lcsc or 'NO LCSC NUMBER':14s} x{len(refs)}")
        missing = missing or not lcsc
    print(f"placement rows: {len(posData)}")
    if len(placed) != len(posData):
        sys.exit("Some designators repeat: build the panel with renameref {orig}_{n}.")
    if missing:
        sys.exit("Some parts have no LCSC number: add it in the schematic, "
                 "update the board (F8) and rebuild the panel.")


if __name__ == "__main__":
    if len(sys.argv) not in (3, 4):
        sys.exit(__doc__)
    main(*sys.argv[1:])
