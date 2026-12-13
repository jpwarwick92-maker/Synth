# Turn the cut outlines into the chrome pictures the drawn panel shows (web/logo/*.svg):
# the outline filled with a chrome gradient, a dark edge and a drop shadow, and the badge's
# engraved inline drawn as a darker groove. Prints each picture's size in mm.
# Usage: python make_web_assets.py
import os, re
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'web', 'logo')
CHROME = ('<linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfbfb"/><stop offset=".38" stop-color="#b9bec5"/>'
          '<stop offset=".5" stop-color="#4a4f57"/><stop offset=".56" stop-color="#7b8189"/><stop offset=".72" stop-color="#f2f4f6"/><stop offset="1" stop-color="#8d939b"/></linearGradient>'
          '<filter id="s" x="-5%" y="-20%" width="110%" height="160%"><feDropShadow dx=".25" dy=".35" stdDeviation=".25" flood-color="#000" flood-opacity=".7"/></filter>')
for src, dst in [('dreamweaver-v2.svg', 'dreamweaver.svg'), ('dreamcaster-v1.svg', 'dreamcaster.svg'), ('sonambulism-v3.svg', 'sonambulism.svg')]:
    s = open(os.path.join(HERE, src)).read()
    vb = re.search(r'viewBox="([^"]+)"', s).group(1)
    cut = re.search(r'<path(?: id="cut")?[^>]* d="([^"]+)"', s).group(1)
    eng = re.search(r'id="engrave"[^>]* d="([^"]*)"', s)
    w, h = vb.split()[2:]
    body = f'<path d="{cut}" fill-rule="evenodd" fill="url(#c)" stroke="#2b2e33" stroke-width=".1" filter="url(#s)"/>'
    if eng: body += f'<path d="{eng.group(1)}" fill="none" stroke="#3b3f45" stroke-opacity=".85" stroke-width=".16"/>'
    open(os.path.join(OUT, dst), 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{w}mm" height="{h}mm"><defs>{CHROME}</defs>{body}</svg>\n')
    print(dst, w, 'x', h, 'mm (1 mm margin all round)')
