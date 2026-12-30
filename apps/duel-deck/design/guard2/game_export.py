"""Writes the game's copy of the ink units, src/board/ink-art.js, from the design scripts here.
Run after any change to them: python3 design/guard2/game_export.py  (build.py runs it too)."""
import os, re
D = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(D, '../../src/board/ink-art.js')
FILES = ['core', 'inkkit', 'inkface', 'inkdark', 'ink2', 'ink-units', 'ink-defense', 'ink-attack', 'ink-support', 'ink-trade', 'ink-acolytes']
# On the board the two fronts stand side by side, so a blow steps in only this much of what the design page shows.
STEP = '.35'

def swap(s, a, b):
    assert s.count(a) == 1, f'expected once: {a!r}, found {s.count(a)}'
    return s.replace(a, b)

def export():
    src = {f: open(os.path.join(D, f + '.js')).read() for f in FILES}
    src['core'] = swap(src['core'], "p.k=clamp(t/1.5);\n  return p;", f"p.k=clamp(t/1.5);\n  p.dx*={STEP};return p;")
    src['ink-defense'] = swap(src['ink-defense'], "o.move(v,clamp(u,0,L));return v", f"{{o.move(v,clamp(u,0,L));v.dx*={STEP}}}return v")
    js = '\n'.join(src[f] for f in FILES)
    # A victory move flips and turns the whole drawing: the game then draws the floor shadow itself.
    js, n = re.subn(r"(fillStyle=)(['`]rgba\(8,4,20,[^;]*?\)['`])(?=;c\.beginPath\(\);c\.ellipse\([^;]*?,85,)", r"\1INK_FLOOR.shadow?\2:'transparent'", js)
    assert n == 5, f'expected 5 shadows, found {n}'
    open(OUT, 'w').write('// Made by design/guard2/game_export.py from the design scripts there. Change those, not this.\n/** Whether units draw their own floor shadow. */\nexport const INK_FLOOR = { shadow: true };\n' + js +
        "\n/** Each drawing by its id (inkT5, inkT5M…). */\nexport const INK_UNITS = Object.fromEntries(GUARDS.map((g) => [g.id, g.draw]));\n")
    return len(js)

if __name__ == '__main__':
    print('src/board/ink-art.js', export())
