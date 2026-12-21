from styles import symbols, EXTRA_DEFS
defs=open('defs.svg.part').read().replace('</defs>',EXTRA_DEFS+symbols()+'</defs>')
NAMES=[("Pixel art","A 34×34 sprite, hard 1-pixel outline","Canvas: yes (drawn from a pixel map, crisp at any size)","#1b2030"),
       ("Flat vector","No outlines, flat two-tone shapes, long shadow","Canvas: yes, and cheapest to draw","#1b2030"),
       ("Ink and hatching","Wobbly pen lines, crosshatched shade, offset colour","Canvas: yes, if the wobble is baked into the paths","#f3ede0"),
       ("Low poly","Every part cut into lit facets, like a gem","Canvas: yes (many small triangles; Portrait only)","#1b2030"),
       ("Watercolour storybook","Bleeding washes, paper grain, soft pencil","Canvas: no live (filters); pre-rendered images","#f3ede0")]
def page(i):
    n,sub,how,bg=NAMES[i-1]
    light = bg!="#1b2030"
    lab = "#6b6377" if light else "#a9b2c8"
    return f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#12151f}}</style></head><body>
<svg width="1200" height="900" viewBox="0 0 1200 900" xmlns="http://www.w3.org/2000/svg" fill="#fff" font-family="system-ui,-apple-system,sans-serif">{defs}
<rect width="1200" height="900" fill="#12151f"/>
<text x="40" y="58" font-size="34" font-weight="800">Style {i}: {n}</text>
<text x="40" y="92" font-size="19" fill="#9ecbf5">{sub}</text>
<text x="1160" y="92" font-size="16" fill="#a9b2c8" text-anchor="end">{how}</text>
<rect x="30" y="115" width="680" height="760" rx="22" fill="{bg}" stroke="#333b52"/>
<use href="#s{i}" x="40" y="130" width="660" height="660"/>
<text x="370" y="850" text-anchor="middle" font-size="16" fill="{lab}">Portrait · 660 px</text>
<rect x="730" y="115" width="440" height="370" rx="22" fill="#1b2030" stroke="#333b52"/>
<use href="#s{i}" x="770" y="135" width="330" height="330"/>
<text x="950" y="472" text-anchor="middle" font-size="15" fill="#a9b2c8">On the game's dark background</text>
<rect x="730" y="505" width="440" height="370" rx="22" fill="#1b2030" stroke="#333b52"/>
<text x="950" y="540" text-anchor="middle" font-size="15" fill="#a9b2c8">In the game, actual size</text>
<use href="#s{i}" x="755" y="570" width="150" height="150"/><text x="830" y="745" text-anchor="middle" font-size="13" fill="#a9b2c8">Card 150</text>
<use href="#s{i}" x="925" y="610" width="84" height="84"/><text x="967" y="745" text-anchor="middle" font-size="13" fill="#a9b2c8">84</text>
<use href="#s{i}" x="1025" y="626" width="56" height="56"/><text x="1053" y="745" text-anchor="middle" font-size="13" fill="#a9b2c8">56</text>
<use href="#s{i}" x="1095" y="640" width="32" height="32"/><text x="1111" y="745" text-anchor="middle" font-size="13" fill="#a9b2c8">32</text>
</svg></body></html>'''
for i in range(1,6): open(f'style-{i}.html','w').write(page(i))
cells=''.join(f'''<rect x="{20+i*236}" y="80" width="224" height="300" rx="16" fill="{NAMES[i][3]}" stroke="#333b52"/>
<use href="#s{i+1}" x="{22+i*236}" y="95" width="220" height="220"/>
<text x="{132+i*236}" y="350" text-anchor="middle" font-size="18" font-weight="700" fill="{'#2a2338' if NAMES[i][3]!='#1b2030' else '#fff'}">{i+1}. {NAMES[i][0]}</text>
<use href="#s{i+1}" x="{62+i*236}" y="395" width="70" height="70"/><use href="#s{i+1}" x="{150+i*236}" y="412" width="36" height="36"/>''' for i in range(5))
open('style-all.html','w').write(f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#12151f}}</style></head><body><svg width="1200" height="490" viewBox="0 0 1200 490" xmlns="http://www.w3.org/2000/svg" font-family="system-ui,-apple-system,sans-serif" fill="#fff">{defs}<rect width="1200" height="490" fill="#12151f"/><text x="24" y="50" font-size="28" font-weight="800">The Guard in five art styles</text>{cells}</svg></body></html>''')
