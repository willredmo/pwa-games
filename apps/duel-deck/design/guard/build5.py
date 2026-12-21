# Sheets for the style variants of the two favourites (variants.py) -> var-N.html, var-all.html
import json
from variants import VARIANTS, PIXEL
syms=''.join(f'<symbol id="v{i+1}" viewBox="-66 -70 132 132" overflow="visible">{fn()}</symbol>' for i,(n,h,bg,fn) in enumerate(VARIANTS))
defs=f'<defs>{syms}</defs>'
src={k:{'svg':f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-66 -70 132 132" width="{n}" height="{n}">{fn()}</svg>','n':n,'pal':pal} for k,(fn,n,pal) in PIXEL.items()}
script='''<script>
const SRC=%s;
function hex(h){return [1,3,5].map(i=>parseInt(h.slice(i,i+2),16))}
async function make(k){const s=SRC[k],n=s.n,pal=s.pal.map(hex);
 const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s.svg);await img.decode();
 const B=8,big=document.createElement('canvas');big.width=big.height=n*B;const bx=big.getContext('2d');bx.drawImage(img,0,0,n*B,n*B);const bd=bx.getImageData(0,0,n*B,n*B).data;
 const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d');const d=x.createImageData(n,n),p=d.data,op=new Uint8Array(n*n);
 for(let yy=0;yy<n;yy++)for(let xx=0;xx<n;xx++){const si=((yy*B+B/2)*n*B+xx*B+B/2)*4,di=(yy*n+xx)*4;for(let k=0;k<4;k++)p[di+k]=bd[si+k]}
 for(let i=0;i<n*n;i++){if(p[i*4+3]<110){p[i*4+3]=0;continue}op[i]=1;let b=0,bd=1e9;
  for(let j=0;j<pal.length;j++){const q=pal[j],dd=(p[i*4]-q[0])**2+(p[i*4+1]-q[1])**2+(p[i*4+2]-q[2])**2;if(dd<bd){bd=dd;b=j}}
  p[i*4]=pal[b][0];p[i*4+1]=pal[b][1];p[i*4+2]=pal[b][2];p[i*4+3]=255}
 for(let y=0;y<n;y++)for(let xx=0;xx<n;xx++){const i=y*n+xx;if(op[i])continue;
  if((xx>0&&op[i-1])||(xx<n-1&&op[i+1])||(y>0&&op[i-n])||(y<n-1&&op[i+n])){p[i*4]=pal[0][0];p[i*4+1]=pal[0][1];p[i*4+2]=pal[0][2];p[i*4+3]=255}}
 x.putImageData(d,0,0);return c.toDataURL()}
(async()=>{const urls={};for(const k in SRC)urls[k]=await make(k);
 document.querySelectorAll('image.px').forEach(e=>e.setAttribute('href',urls[e.dataset.src]))})();
</script>'''%json.dumps(src)
def page(i):
    n,h,bg,_=VARIANTS[i-1]
    lab='#5d5466' if bg=='#efe9dc' else '#a9b2c8'
    pos=[(742,140,256),(1010,204,128),(742,470,64),(830,478,48),(902,486,32),(958,490,24)]
    row=''.join(f'<use href="#v{i}" x="{px}" y="{py}" width="{sz}" height="{sz}"/><text x="{px+sz/2}" y="{py+sz+18 if sz>100 else 560}" text-anchor="middle" font-size="13" fill="#a9b2c8">{sz}px</text>' for px,py,sz in pos)
    return f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#12151f}}</style></head><body>
<svg width="1200" height="900" viewBox="0 0 1200 900" xmlns="http://www.w3.org/2000/svg" fill="#fff" font-family="system-ui,-apple-system,sans-serif">{defs}
<rect width="1200" height="900" fill="#12151f"/>
<text x="40" y="58" font-size="34" font-weight="800">{n}</text>
<text x="40" y="92" font-size="19" fill="#9ecbf5">{h}</text>
<rect x="30" y="115" width="680" height="760" rx="22" fill="{bg}" stroke="#333b52"/>
<use href="#v{i}" x="40" y="140" width="660" height="660"/>
<text x="370" y="850" text-anchor="middle" font-size="16" fill="{lab}">660 px</text>
<rect x="730" y="115" width="440" height="470" rx="22" fill="#1b2030" stroke="#333b52"/>
<text x="950" y="140" text-anchor="middle" font-size="15" fill="#a9b2c8">Different resolutions, on the game's background</text>
{row}
<rect x="730" y="605" width="440" height="270" rx="22" fill="#1b2030" stroke="#333b52"/>
<text x="950" y="632" text-anchor="middle" font-size="15" fill="#a9b2c8">A row of them at board size (44px)</text>
{''.join(f'<use href="#v{i}" x="{760+k*80}" y="{680+(k%2)*30}" width="{64 if k==0 else 44}" height="{64 if k==0 else 44}"/>' for k in range(5))}
<text x="950" y="850" text-anchor="middle" font-size="13" fill="#a9b2c8">front unit 64px, the rest 44px</text>
</svg>{script}</body></html>'''
for i in range(1,len(VARIANTS)+1): open(f'var-{i}.html','w').write(page(i))
cells=''
for k,(n,h,bg,_) in enumerate(VARIANTS):
    cx=20+(k%7)*168; cy=110+(k//7)*470
    lab='#2a2338' if bg=='#efe9dc' else '#fff'
    nm=n.split(' · ')[1]
    cells+=f'''<rect x="{cx}" y="{cy}" width="160" height="440" rx="14" fill="{bg}" stroke="#333b52"/>
<use href="#v{k+1}" x="{cx+4}" y="{cy+8}" width="152" height="152"/>
<text x="{cx+80}" y="{cy+184}" text-anchor="middle" font-size="15" font-weight="700" fill="{lab}">{nm}</text>
<rect x="{cx+6}" y="{cy+200}" width="148" height="232" rx="10" fill="#12151f"/>
<use href="#v{k+1}" x="{cx+16}" y="{cy+206}" width="128" height="128"/><use href="#v{k+1}" x="{cx+14}" y="{cy+350}" width="48" height="48"/><use href="#v{k+1}" x="{cx+74}" y="{cy+362}" width="32" height="32"/><use href="#v{k+1}" x="{cx+118}" y="{cy+368}" width="24" height="24"/>
<text x="{cx+80}" y="{cy+424}" text-anchor="middle" font-size="11" fill="#a9b2c8">128 · 48 · 32 · 24 px</text>'''
labels='<text x="24" y="98" font-size="20" font-weight="700" fill="#9ecbf5">Chibi knight</text><text x="24" y="568" font-size="20" font-weight="700" fill="#9ecbf5">Hollow knight-errant</text>'
open('var-all.html','w').write(f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#12151f}}</style></head><body><svg width="1200" height="1060" viewBox="0 0 1200 1060" xmlns="http://www.w3.org/2000/svg" font-family="system-ui,-apple-system,sans-serif" fill="#fff">{defs}<rect width="1200" height="1060" fill="#12151f"/><text x="24" y="50" font-size="28" font-weight="800">Your two favourites in seven styles each</text>{labels}{cells}</svg>{script}</body></html>''')
print(len(VARIANTS))
