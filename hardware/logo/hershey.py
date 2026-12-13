# Read a Hershey .jhf font: glyph -> (left, right, [strokes of (x, y)]), y down, units ~ 1/21 of cap height... per Hershey grid
def load(path):
    glyphs = {}
    lines = open(path, encoding='latin-1').read().splitlines()
    for i, ln in enumerate(lines):
        n = int(ln[5:8]); data = ln[8:]
        pairs = [data[k:k + 2] for k in range(0, len(data), 2)]
        l, r = ord(pairs[0][0]) - 82, ord(pairs[0][1]) - 82
        strokes, cur = [], []
        for p in pairs[1:n]:
            if p == ' R':
                if cur: strokes.append(cur); cur = []
            else: cur.append((ord(p[0]) - 82, ord(p[1]) - 82))
        if cur: strokes.append(cur)
        glyphs[chr(32 + i)] = (l, r, strokes)
    return glyphs
