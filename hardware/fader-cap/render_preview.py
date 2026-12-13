"""Render out/fader-cap.stl to out/fader-cap-preview.png: three shaded views.

Run with the CAD venv after fader_cap.py:
    E:\\Jon\\tools\\cad-venv\\Scripts\\python.exe render_preview.py
"""

from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
from mpl_toolkits.mplot3d.art3d import Poly3DCollection  # noqa: E402
from stl import mesh  # noqa: E402

OUT = Path(__file__).parent / "out"


def shaded(ax, tris, elev, azim, title):
    normals = np.cross(tris[:, 1] - tris[:, 0], tris[:, 2] - tris[:, 0])
    normals /= np.linalg.norm(normals, axis=1, keepdims=True) + 1e-12
    light = np.array([0.4, -0.5, 0.8]) if elev >= 0 else np.array([0.4, -0.5, -0.8])
    light /= np.linalg.norm(light)
    shade = 0.35 + 0.65 * np.clip(normals @ light, 0, 1)
    colours = np.outer(shade, [0.78, 0.80, 0.83])
    coll = Poly3DCollection(tris, facecolors=colours, edgecolors="none")
    ax.add_collection3d(coll)
    lo, hi = tris.reshape(-1, 3).min(0), tris.reshape(-1, 3).max(0)
    mid, span = (lo + hi) / 2, (hi - lo).max() / 2
    for setter, m in zip((ax.set_xlim, ax.set_ylim, ax.set_zlim), mid):
        setter(m - span, m + span)
    ax.set_box_aspect((1, 1, 1))
    ax.view_init(elev=elev, azim=azim)
    ax.set_axis_off()
    ax.set_title(title, fontsize=10)


def main():
    m = mesh.Mesh.from_file(OUT / "fader-cap.stl")
    tris = m.vectors.astype(float)

    fig = plt.figure(figsize=(12, 4.2), dpi=150)
    shaded(fig.add_subplot(131, projection="3d"), tris, 28, -55, "Top, from the player")
    shaded(fig.add_subplot(132, projection="3d"), tris, 2, 0, "Side (along the travel)")
    shaded(fig.add_subplot(133, projection="3d"), tris, -60, -55, "Underside: blade slot, set screw")
    fig.tight_layout()
    fig.savefig(OUT / "fader-cap-preview.png")


if __name__ == "__main__":
    main()
