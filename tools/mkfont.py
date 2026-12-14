# turns public domain BDF fonts (X11 misc-fixed) into public/fonts.js
import sys, json
src, out = sys.argv[1], sys.argv[2]
OWN = {
    'S': [('W', 6, ['#...#', '#...#', '#.#.#', '#.#.#', '#.#.#', '.#.#.']), ('M', 6, ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#']), ('N', 6, ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#']),
          ('.', 3, ['', '', '', '', '', '#']), (',', 3, ['', '', '', '', '', '.#', '#'])],
    'M': [('0', 6, ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.']), ('.', 4, ['', '', '', '', '', '##', '##']), (',', 4, ['', '', '', '', '', '.#', '.#', '#'])],
}
fonts = {}; bm = None
for name, f in (('T', '4x6'), ('S', '5x7'), ('M', '6x10'), ('B', '7x13B'), ('L', '10x20')):
    g = {}; asc = 0
    for l in open(f'{src}/{f}.bdf', encoding='latin1'):
        p = l.split()
        if not p: continue
        if p[0] == 'FONT_ASCENT': asc = int(p[1])
        elif p[0] == 'ENCODING': cur = int(p[1]); bm = None
        elif p[0] == 'DWIDTH': adv = int(p[1])
        elif p[0] == 'BBX': bb = list(map(int, p[1:]))
        elif p[0] == 'BITMAP': bm = []
        elif p[0] == 'ENDCHAR':
            if 32 <= cur < 127: g[chr(cur)] = (adv, bb, bm)
            bm = None
        elif bm is not None: bm.append((int(p[0], 16), len(p[0]) * 4))
    def rows(c):
        adv, (w, h, xo, yo), bm = g[c]; top = asc - yo - h
        r = {}
        for i, (v, n) in enumerate(bm):
            bits = [(v >> (n - 1 - x)) & 1 for x in range(w)]
            if any(bits): r[top + i] = [x + xo for x in range(w) if bits[x]]
        return r
    h = rows('H'); cap = min(h); height = max(h) - cap + 1
    glyphs = {}
    for c in g:
        r = rows(c); pts = []
        for y, xs in r.items():
            if y >= cap: pts += [v for x in xs for v in (x, y - cap)]
        glyphs[c] = [g[c][0]] + pts
    # a few of these letters read badly as LEDs, so redraw them
    for c, adv, rows_ in OWN.get(name, []):
        glyphs[c] = [adv] + [v for y, r in enumerate(rows_) for x, ch in enumerate(r) if ch == '#' for v in (x, y)]
    fonts[name] = {'h': height, 'g': glyphs}
    print(name, f, 'cap height', height)
open(out, 'w').write('// made by tools/mkfont.py from the public domain X11 "misc-fixed" fonts\n// glyph = [advance, x, y, x, y, ...] with y measured from the top of the capitals\nexport const FONTS = ' + json.dumps(fonts, separators=(',', ':')) + '\n')
