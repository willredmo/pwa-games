from styles2 import STYLES, DEFS2
from new3 import NEW
NEW_NAMES={n for n,*_ in NEW}
STYLES=NEW+[s for s in STYLES if s[0]!="Blueprint" and not s[0].startswith("Pixel")]
syms=''.join(f'<symbol id="t{i+1}" viewBox="-66 -70 132 132" overflow="visible">{fn()}</symbol>' for i,(n,h,bg,fn) in enumerate(STYLES))
defs=open('defs.svg.part').read().replace('</defs>',DEFS2+syms+'</defs>')
def dark(bg): return int(bg[1:3],16)+int(bg[3:5],16)+int(bg[5:7],16) < 380
def page(i):
    n,h,bg,_=STYLES[i-1]
    lab='#a9b2c8' if dark(bg) else '#5d5466'
    sizes=[(256,0),(128,0),(64,0),(48,0),(32,0),(24,0)]
    x=742; row=''
    pos=[(742,140,256),(1010,204,128),(742,470,64),(830,478,48),(902,486,32),(958,490,24)]
    for (px,py,sz) in pos:
        row+=f'<use href="#t{i}" x="{px}" y="{py}" width="{sz}" height="{sz}"/><text x="{px+sz/2}" y="{py+sz+18 if sz>100 else 560}" text-anchor="middle" font-size="13" fill="#a9b2c8">{sz}px</text>'
    return f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#12151f}}</style></head><body>
<svg width="1200" height="900" viewBox="0 0 1200 900" xmlns="http://www.w3.org/2000/svg" fill="#fff" font-family="system-ui,-apple-system,sans-serif">{defs}
<rect width="1200" height="900" fill="#12151f"/>
<text x="40" y="58" font-size="34" font-weight="800">{i}. {n}</text>
<text x="40" y="92" font-size="19" fill="#9ecbf5">{h} · {"a new design" if n in NEW_NAMES else "the original Guard"}</text>
<rect x="30" y="115" width="680" height="760" rx="22" fill="{bg}" stroke="#333b52"/>
{'<rect x="30" y="115" width="680" height="760" rx="22" fill="url(#bpGrid)"/>' if n=="Blueprint" else ''}
<use href="#t{i}" x="40" y="140" width="660" height="660"/>
<text x="370" y="850" text-anchor="middle" font-size="16" fill="{lab}">660 px</text>
<rect x="730" y="115" width="440" height="470" rx="22" fill="#1b2030" stroke="#333b52"/>
<text x="950" y="140" text-anchor="middle" font-size="15" fill="#a9b2c8">Different resolutions, on the game's background</text>
{row}
<rect x="730" y="605" width="440" height="270" rx="22" fill="{bg}" stroke="#333b52"/>
<text x="950" y="632" text-anchor="middle" font-size="15" fill="{lab}">A row of them at board size (44px)</text>
{''.join(f'<use href="#t{i}" x="{760+k*80}" y="{680+(k%2)*30}" width="{64 if k==0 else 44}" height="{64 if k==0 else 44}"/>' for k in range(5))}
<text x="950" y="850" text-anchor="middle" font-size="13" fill="{lab}">front unit 64px, the rest 44px</text>
</svg></body></html>'''
for i in range(1,len(STYLES)+1): open(f'art-{i}.html','w').write(page(i))
cells=''
for k,(n,h,bg,_) in enumerate(STYLES):
    cx=20+(k%5)*236; cy=80+(k//5)*410
    lab='#fff' if dark(bg) else '#2a2338'
    cells+=f'''<rect x="{cx}" y="{cy}" width="224" height="390" rx="16" fill="{bg}" stroke="#333b52"/>
<use href="#t{k+1}" x="{cx+12}" y="{cy+10}" width="200" height="200"/>
<text x="{cx+112}" y="{cy+232}" text-anchor="middle" font-size="17" font-weight="700" fill="{lab}">{k+1}. {n}</text>
<rect x="{cx+8}" y="{cy+250}" width="208" height="130" rx="10" fill="#1b2030"/>
<use href="#t{k+1}" x="{cx+14}" y="{cy+262}" width="96" height="96"/><use href="#t{k+1}" x="{cx+114}" y="{cy+284}" width="48" height="48"/><use href="#t{k+1}" x="{cx+168}" y="{cy+296}" width="24" height="24"/>
<text x="{cx+112}" y="{cy+372}" text-anchor="middle" font-size="11" fill="#a9b2c8">96 · 48 · 24 px</text>'''
open('art-all.html','w').write(f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#12151f}}</style></head><body><svg width="1200" height="920" viewBox="0 0 1200 920" xmlns="http://www.w3.org/2000/svg" font-family="system-ui,-apple-system,sans-serif" fill="#fff">{defs}<rect width="1200" height="920" fill="#12151f"/><text x="24" y="52" font-size="28" font-weight="800">The Guard: three new designs (1-3) and seven art styles of the original (4-10)</text>{cells}</svg></body></html>''')
print(len(STYLES))
