# Three axe designs for the Berserker -> axes.html
from attack import berserker, AXE_NAMES
from celvars import softv
BLURB = {1: "One blade with a long hooked beard; the classic Viking axe",
         2: "A broad crescent blade on a long two-handed haft",
         3: "Small blade, glowing runes, a back spike"}
syms = ''.join(f'<symbol id="x{k}" viewBox="-66 -70 132 132" overflow="visible">{softv(f"ax{k}", -14, -10, "#2a2060", .26, blur=2.2)(berserker(k))}</symbol>' for k in (1, 2, 3))
cells = ''
for i, k in enumerate((1, 2, 3)):
    x = 30 + i * 380
    cells += (f'<rect x="{x}" y="110" width="360" height="520" rx="18" fill="#1b2030" stroke="#333b52"/>'
              f'<use href="#x{k}" x="{x+20}" y="120" width="320" height="320"/>'
              f'<text x="{x+20}" y="470" font-size="24" font-weight="800">{k} · {AXE_NAMES[k]}</text>'
              f'<text x="{x+20}" y="496" font-size="13" fill="#9ecbf5">{BLURB[k]}</text>'
              f'<use href="#x{k}" x="{x+40}" y="530" width="64" height="64"/><use href="#x{k}" x="{x+130}" y="546" width="44" height="44"/><use href="#x{k}" x="{x+200}" y="556" width="32" height="32"/>')
open('axes.html', 'w').write(f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#12151f}}</style></head><body>
<svg width="1200" height="660" viewBox="0 0 1200 660" xmlns="http://www.w3.org/2000/svg" fill="#fff" font-family="system-ui,-apple-system,sans-serif"><defs>{syms}</defs>
<rect width="1200" height="660" fill="#12151f"/><text x="40" y="58" font-size="34" font-weight="800">Berserker · three axes, now with a beard</text>
<text x="40" y="90" font-size="18" fill="#9ecbf5">Pick one</text>{cells}</svg></body></html>''')
