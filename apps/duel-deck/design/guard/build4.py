# Sheets for the fifteen whole-figure ideas (ideas.py) -> idea-N.html, idea-all.html
from ideas import IDEAS
syms=''.join(f'<symbol id="i{i+1}" viewBox="-66 -70 132 132" overflow="visible">{fn()}</symbol>' for i,(n,h,bg,fn) in enumerate(IDEAS))
defs=f'<defs>{syms}</defs>'
def page(i):
    n,h,bg,_=IDEAS[i-1]
    pos=[(742,140,256),(1010,204,128),(742,470,64),(830,478,48),(902,486,32),(958,490,24)]
    row=''.join(f'<use href="#i{i}" x="{px}" y="{py}" width="{sz}" height="{sz}"/><text x="{px+sz/2}" y="{py+sz+18 if sz>100 else 560}" text-anchor="middle" font-size="13" fill="#a9b2c8">{sz}px</text>' for px,py,sz in pos)
    return f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#12151f}}</style></head><body>
<svg width="1200" height="900" viewBox="0 0 1200 900" xmlns="http://www.w3.org/2000/svg" fill="#fff" font-family="system-ui,-apple-system,sans-serif">{defs}
<rect width="1200" height="900" fill="#12151f"/>
<text x="40" y="58" font-size="34" font-weight="800">{i}. {n}</text>
<text x="40" y="92" font-size="19" fill="#9ecbf5">{h}</text>
<rect x="30" y="115" width="680" height="760" rx="22" fill="{bg}" stroke="#333b52"/>
<use href="#i{i}" x="40" y="140" width="660" height="660"/>
<text x="370" y="850" text-anchor="middle" font-size="16" fill="#a9b2c8">660 px</text>
<rect x="730" y="115" width="440" height="470" rx="22" fill="#1b2030" stroke="#333b52"/>
<text x="950" y="140" text-anchor="middle" font-size="15" fill="#a9b2c8">Different resolutions, on the game's background</text>
{row}
<rect x="730" y="605" width="440" height="270" rx="22" fill="#1b2030" stroke="#333b52"/>
<text x="950" y="632" text-anchor="middle" font-size="15" fill="#a9b2c8">A row of them at board size (44px)</text>
{''.join(f'<use href="#i{i}" x="{760+k*80}" y="{680+(k%2)*30}" width="{64 if k==0 else 44}" height="{64 if k==0 else 44}"/>' for k in range(5))}
<text x="950" y="850" text-anchor="middle" font-size="13" fill="#a9b2c8">front unit 64px, the rest 44px</text>
</svg></body></html>'''
for i in range(1,len(IDEAS)+1): open(f'idea-{i}.html','w').write(page(i))
cells=''
groups=[(0,'Cartoony'),(5,'Gritty'),(10,'In between')]
for k,(n,h,bg,_) in enumerate(IDEAS):
    cx=20+(k%5)*236; cy=100+(k//5)*430
    cells+=f'''<rect x="{cx}" y="{cy}" width="224" height="390" rx="16" fill="{bg}" stroke="#333b52"/>
<use href="#i{k+1}" x="{cx+12}" y="{cy+10}" width="200" height="200"/>
<text x="{cx+112}" y="{cy+232}" text-anchor="middle" font-size="17" font-weight="700">{k+1}. {n}</text>
<rect x="{cx+8}" y="{cy+250}" width="208" height="130" rx="10" fill="#12151f"/>
<use href="#i{k+1}" x="{cx+14}" y="{cy+262}" width="96" height="96"/><use href="#i{k+1}" x="{cx+114}" y="{cy+284}" width="48" height="48"/><use href="#i{k+1}" x="{cx+168}" y="{cy+296}" width="24" height="24"/>
<text x="{cx+112}" y="{cy+372}" text-anchor="middle" font-size="11" fill="#a9b2c8">96 · 48 · 24 px</text>'''
labels=''.join(f'<text x="24" y="{92+r*430}" font-size="18" font-weight="700" fill="#9ecbf5">{t}</text>' for r,(_,t) in enumerate(groups))
open('idea-all.html','w').write(f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#12151f}}</style></head><body><svg width="1200" height="1400" viewBox="0 0 1200 1400" xmlns="http://www.w3.org/2000/svg" font-family="system-ui,-apple-system,sans-serif" fill="#fff">{defs}<rect width="1200" height="1400" fill="#12151f"/><text x="24" y="50" font-size="28" font-weight="800">Fifteen more Guard designs</text>{labels}{cells}</svg></body></html>''')
print(len(IDEAS))
