# Astrotone wordmark

The badge for the panel: a script "Astrotone" to be laser-cut as one piece from chrome
(mirror) acrylic and fixed to the face in the band above the sections.

`build_logo.py` draws it: a single-line skeleton (the Hershey script, `scripts.jhf`, public
domain, from github.com/kamalmostafa/hershey-fonts), smoothed, slanted and joined letter to
letter, with a drawn capital A, one crossbar shared by both t's, and a comet tail out of the
final e that swells and lifts into a four-point star under the A. A broad pen nib is swept
along every stroke and the result unioned into one outline (needs shapely, numpy, pillow).

`astrotone-v6.svg` is the current outline, in millimetres (85.8 x 17.9 mm as drawn; scale
to fit). It is one piece, and its thinnest stroke is about 0.7 mm.

## Dreamweaver (placeholder) and the SONAMBULISM badge

The working names: SONAMBULISM is the brand, and each piece in the chain gets a Dream- name
in script (Dreamweaver for this synth; Dreamherder, Dreamcaster, Dreamspinner for the others).

`dreamweaver-v2.svg` comes from the same builder with the `DREAM` parameters listed at the
top of `build_logo.py`. It has a drawn capital D (a stem with a curl at its foot, and a bowl
that sweeps round to a flourish over the top), and a tail out of the final r that runs under
the word to a crescent moon. It is 115.3 x 17.7 mm as drawn, one piece, and its thinnest
stroke is about 0.65 mm.

`sonambulism-v3.svg` comes from `build_badge.py '{"lines":false,"reach":0,"bar":0.55,"overlap":0.25}'`.
It is bold Orbitron (weight 900, the panel's own font) on a thin underline exactly the word's
length. The letters' feet sit 0.25 mm into the line, which ties them into one piece. The
`engrave` path is an inline 0.35 mm inside each letter, engraved into the chrome for the
outlined look of a 70s hi-fi badge. It is 58.8 x 4.8 mm, one piece, and its thinnest part
is about 0.6 mm (the line between letters).
