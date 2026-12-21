import sys
parts=[open(f).read() for f in ['defs.svg.part','g1.svg.part','g2.svg.part','g3.svg.part','g4.svg.part','g5.svg.part']]
defs=parts[0].replace('</defs>','')+''.join(parts[1:])+'</defs>'
NAMES=[("Knight of the Wall","Nasal helm, plume, kite shield, mail"),("Legionary","Crested galea, plates, tall scutum, gladius"),("City Watch","Kettle hat, tabard, buckler, spear, lantern"),("Shieldwall","Spangenhelm, fur mantle, beard, round shield, axe"),("Royal Guard","Bearskin, epaulettes, cross-belts, sabre")]
P='style="--f:#3a86d6;--e:#9ecbf5;--d:#225592;--b:url(#body)"'
E='style="--f:#d1483a;--e:#f2a294;--d:#8c2720;--b:url(#bodyE)"'
def page(i):
    n,sub=NAMES[i-1]
    return f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#12151f;font-family:system-ui,-apple-system,sans-serif;color:#fff}}</style></head><body>
<svg width="1200" height="900" viewBox="0 0 1200 900" xmlns="http://www.w3.org/2000/svg" fill="#fff" font-family="system-ui,-apple-system,sans-serif">{defs}
<rect width="1200" height="900" fill="#12151f"/>
<text x="40" y="58" font-size="34" font-weight="800">Guard {i}: {n}</text>
<text x="40" y="92" font-size="19" fill="#9ecbf5">{sub}</text>
<rect x="30" y="115" width="680" height="760" rx="22" fill="#1b2030" stroke="#333b52"/>
<use href="#g{i}" x="40" y="130" width="660" height="660" {P}/>
<text x="370" y="850" text-anchor="middle" font-size="16" fill="#a9b2c8">Portrait · 660 px</text>
<rect x="730" y="115" width="440" height="370" rx="22" fill="#1b2030" stroke="#333b52"/>
<use href="#g{i}" x="770" y="135" width="330" height="330" {E}/>
<text x="950" y="472" text-anchor="middle" font-size="15" fill="#a9b2c8">Enemy</text>
<rect x="730" y="505" width="440" height="370" rx="22" fill="#1b2030" stroke="#333b52"/>
<text x="950" y="540" text-anchor="middle" font-size="15" fill="#a9b2c8">In the game, actual size</text>
<use href="#g{i}" x="755" y="570" width="150" height="150" {P}/>
<text x="830" y="745" text-anchor="middle" font-size="13" fill="#a9b2c8">Card 150</text>
<use href="#g{i}" x="925" y="610" width="84" height="84" {P}/>
<text x="967" y="745" text-anchor="middle" font-size="13" fill="#a9b2c8">84</text>
<use href="#g{i}" x="1025" y="626" width="56" height="56" {P}/>
<text x="1053" y="745" text-anchor="middle" font-size="13" fill="#a9b2c8">56</text>
<use href="#g{i}" x="1095" y="640" width="32" height="32" {P}/>
<text x="1111" y="745" text-anchor="middle" font-size="13" fill="#a9b2c8">32</text>
<use href="#g{i}" x="820" y="780" width="64" height="64" {E}/><use href="#g{i}" x="900" y="790" width="44" height="44" {E}/><use href="#g{i}" x="960" y="796" width="32" height="32" {E}/>
<text x="1060" y="820" text-anchor="middle" font-size="13" fill="#a9b2c8">enemy 64 / 44 / 32</text>
</svg></body></html>'''
for i in range(1,6): open(f'guard-{i}.html','w').write(page(i))
cells=''.join(f'''<rect x="{20+i*236}" y="80" width="224" height="300" rx="16" fill="#1b2030" stroke="#333b52"/>
<use href="#g{i+1}" x="{22+i*236}" y="95" width="220" height="220" {P}/>
<text x="{132+i*236}" y="345" text-anchor="middle" font-size="18" font-weight="700">{i+1}. {NAMES[i][0]}</text>
<use href="#g{i+1}" x="{52+i*236}" y="395" width="70" height="70" {P}/><use href="#g{i+1}" x="{132+i*236}" y="400" width="60" height="60" {E}/><use href="#g{i+1}" x="{196+i*236}" y="412" width="30" height="30" {P}/>''' for i in range(5))
open('guard-all.html','w').write(f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#12151f}}</style></head><body><svg width="1200" height="490" viewBox="0 0 1200 490" xmlns="http://www.w3.org/2000/svg" font-family="system-ui,-apple-system,sans-serif" fill="#fff">{defs}<rect width="1200" height="490" fill="#12151f"/><text x="24" y="50" font-size="28" font-weight="800">Five Guard designs</text>{cells}</svg></body></html>''')
