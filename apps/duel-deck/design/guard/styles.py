# Five art styles of the same Guard (design 1's outfit), as SVG symbols s1..s5.
import math, random

# ---- shared geometry, in design units (body -33..33) ---------------------------
def rrect(x0,y0,x1,y1,r):
    def f(x,y):
        cx=min(max(x,x0+r),x1-r); cy=min(max(y,y0+r),y1-r)
        return (x-cx)**2+(y-cy)**2<=r*r and x0<=x<=x1 and y0<=y<=y1
    return f
def ell(cx,cy,rx,ry): return lambda x,y: ((x-cx)/rx)**2+((y-cy)/ry)**2<=1
def poly(pts):
    def f(x,y):
        c=False; n=len(pts)
        for i in range(n):
            x1,y1=pts[i]; x2,y2=pts[(i+1)%n]
            if (y1>y)!=(y2>y) and x < (x2-x1)*(y-y1)/(y2-y1)+x1: c=not c
        return c
    return f
def rot(f,cx,cy,deg):
    a=math.radians(-deg)
    return lambda x,y: f(cx+(x-cx)*math.cos(a)-(y-cy)*math.sin(a), cy+(x-cx)*math.sin(a)+(y-cy)*math.cos(a))
U=lambda *fs: (lambda x,y: any(f(x,y) for f in fs))

SHIELD=[(-49,-17),(-19,-17),(-19,8),(-24,24),(-34,33),(-44,24),(-49,8)]
HELM=[(-35,-12),(-35,-27),(-31,-36),(-22,-39),(22,-39),(31,-36),(35,-27),(35,-12)]
PLUME=[(-3,-38),(-7,-55),(2,-63),(14,-65),(28,-62),(37,-50),(38,-43),(27,-51),(15,-49),(5,-46),(4,-38)]
SWORD=[(32.2,9),(32.2,-27),(36,-35),(39.8,-27),(39.8,9)]

# ---- 1. Pixel art: the same shapes, sampled onto a 32x32 grid ------------------
def pixel():
    N=34; cell=4; ox=-68; oy=-74
    C={'K':'#141a26','B':'#3a86d6','L':'#6fb0f0','b':'#225592','E':'#9ecbf5','S':'#eef3f8','s':'#b8c3d0','d':'#7d8a99','W':'#ffffff','P':'#141a26','G':'#f2c24a','g':'#a8761c','R':'#e0444f','r':'#9c1f2a','N':'#7a4f2c','n':'#4d2f17'}
    layers=[  # (shape, colour fn)
      (poly(PLUME), lambda x,y: 'R' if y>-56 or x<20 else 'r'),
      (U(rrect(-13,26,-5,42,2),rrect(5,26,13,42,2)), lambda x,y:'b'),
      (U(ell(-13,45,8.5,4.5),ell(13,45,8.5,4.5)), lambda x,y:'E'),
      (rrect(-33,-33,33,33,8), lambda x,y: 'L' if x+y<-34 else ('b' if x+y>34 else 'B')),
      (rrect(-33,17,33,24,0), lambda x,y:'N'),
      (rrect(-5,15,5,26,1), lambda x,y:'G'),
      (poly(HELM), lambda x,y: 'S' if y<-28 and x<10 else ('d' if x>24 else 's')),
      (poly([(-3,-39),(3,-39),(3,-5),(0,-1),(-3,-5)]), lambda x,y:'S'),
      (U(rrect(-19,-9,-4,5,2),rrect(4,-9,19,5,2)), lambda x,y:'W'),
      (U(rrect(-13,-6,-5,2,0),rrect(9,-6,17,2,0)), lambda x,y:'P'),
      (poly(SHIELD), lambda x,y: 'E' if x<-34 else 'b'),
      (U(rrect(-36,-14,-32,30,0),rrect(-46,-5,-22,-1,0)), lambda x,y:'B'),
      (ell(-34,-3,4,4), lambda x,y:'G'),
      (rot(poly(SWORD),36,9,9), lambda x,y:'S' if x<36.5 else 's'),
      (rot(rrect(29,7,43,11,0),36,9,9), lambda x,y:'G'),
      (rot(rrect(34,11,38,23,0),36,9,9), lambda x,y:'N'),
    ]
    grid=[[None]*N for _ in range(N)]
    for f,col in layers:
        for j in range(N):
            for i in range(N):
                x=ox+(i+.5)*cell; y=oy+(j+.5)*cell
                if f(x,y): grid[j][i]=col(x,y)
    # catchlights
    for (i,j) in []:
        if grid[j][i]=='P': grid[j][i]='W'
    # 1px outline round the silhouette
    out=[row[:] for row in grid]
    for j in range(N):
        for i in range(N):
            if grid[j][i] is None and any(0<=j+dj<N and 0<=i+di<N and grid[j+dj][i+di] for di,dj in ((1,0),(-1,0),(0,1),(0,-1))):
                out[j][i]='K'
    rects=[]
    for j in range(N):
        for i in range(N):
            c=out[j][i]
            if c: rects.append(f'<rect x="{ox+i*cell}" y="{oy+j*cell}" width="{cell+.05}" height="{cell+.05}" fill="{C[c]}"/>')
    return '<g shape-rendering="crispEdges">'+''.join(rects)+'</g>'

# ---- 4. Low-poly: every part a fan of facets, lit from the top left ------------
def lowpoly():
    random.seed(7)
    def hexc(h): return tuple(int(h[i:i+2],16) for i in (1,3,5))
    def shade(rgb,k): return '#%02x%02x%02x'%tuple(max(0,min(255,int(c*k))) for c in rgb)
    def facets(pts,base,centre=None,seg=2):
        rgb=hexc(base); n=len(pts)
        cx=centre[0] if centre else sum(p[0] for p in pts)/n; cy=centre[1] if centre else sum(p[1] for p in pts)/n
        cx+=random.uniform(-3,3); cy+=random.uniform(-3,3)
        edge=[]
        for i in range(n):
            (x1,y1),(x2,y2)=pts[i],pts[(i+1)%n]
            for k in range(seg): edge.append((x1+(x2-x1)*k/seg+random.uniform(-.8,.8)*(k>0), y1+(y2-y1)*k/seg+random.uniform(-.8,.8)*(k>0)))
        out=''
        for i in range(len(edge)):
            a,b=edge[i],edge[(i+1)%len(edge)]
            mx,my=(a[0]+b[0]+cx)/3-cx,(a[1]+b[1]+cy)/3-cy
            ang=math.atan2(my,mx); k=0.86+0.26*math.cos(ang-math.radians(225))+random.uniform(-.05,.05)
            out+=f'<path d="M{cx:.1f} {cy:.1f}L{a[0]:.1f} {a[1]:.1f}L{b[0]:.1f} {b[1]:.1f}Z" fill="{shade(rgb,k)}" stroke="{shade(rgb,k)}" stroke-width=".4" stroke-linejoin="round"/>'
        return out
    def circ(cx,cy,r,n=10): return [(cx+r*math.cos(2*math.pi*i/n),cy+r*math.sin(2*math.pi*i/n)) for i in range(n)]
    body=[(-33,-33),(0,-34),(33,-33),(34,0),(33,33),(0,34),(-33,33),(-34,0)]
    s='<ellipse cy="51" rx="40" ry="6" fill="url(#shadow)"/>'
    s+=facets(PLUME,'#d8404a',seg=1)
    for x in (-9,9): s+=facets([(x-4,26),(x+4,26),(x+4,42),(x-4,42)],'#225592',seg=1)
    for x in (-13,13): s+=facets(circ(x,45,8,8),'#9ecbf5',seg=1)
    s+=facets(body,'#3a86d6',centre=(-4,-2),seg=3)
    s+=facets([(-33,17),(33,17),(33,24),(-33,24)],'#7a4f2c',seg=2)
    s+=facets([(-5,15),(5,15),(5,26),(-5,26)],'#f2c24a',seg=1)
    s+=facets(HELM,'#d3dbe5',centre=(-6,-28),seg=2)
    s+=facets([(-3,-39),(3,-39),(3,-5),(0,-1),(-3,-5)],'#e8eef5',seg=1)
    for x in (-11,11):
        s+=facets(circ(x,-3,6.8,8),'#ffffff',seg=1)
        s+=facets(circ(x+.5,-4.5,3.6,6),'#1a2030',seg=1)
        s+=f'<circle cx="{x+2}" cy="-6.5" r="1.3" fill="#fff"/>'
    s+=facets(SHIELD,'#9ecbf5',centre=(-36,0),seg=2)
    s+=facets([(-36,-15),(-32,-15),(-32,28),(-36,28)],'#3a86d6',seg=1)
    s+=facets([(-46,-5),(-22,-5),(-22,-1),(-46,-1)],'#3a86d6',seg=1)
    s+=facets(circ(-34,-3,4.5,6),'#f2c24a',seg=1)
    s+='<g transform="rotate(9 36 9)">'+facets(SWORD,'#e2e8f0',seg=1)+facets([(29,7),(43,7),(43,11),(29,11)],'#f2c24a',seg=1)+facets([(34,11),(38,11),(38,22),(34,22)],'#7a4f2c',seg=1)+'</g>'
    s+=facets(circ(36,15,5.5,7),'#9ecbf5',seg=1)
    return s

FLAT='''
  <path d="M-33 20L10 63L70 63L70 40L33 3Z" fill="#000" opacity=".18"/>
  <path d="M-3 -38Q-8 -62 14 -64Q36 -64 38 -44Q27 -52 15 -49Q6 -47 4 -38Z" fill="#ef5b5b"/>
  <path d="M14 -64Q36 -64 38 -44Q27 -52 15 -49Z" fill="#c9414b"/>
  <rect x="-13" y="25" width="8" height="18" fill="#1f4f8c"/><rect x="5" y="25" width="8" height="18" fill="#1f4f8c"/>
  <rect x="-22" y="40" width="17" height="8" rx="4" fill="#9ecbf5"/><rect x="5" y="40" width="17" height="8" rx="4" fill="#9ecbf5"/>
  <rect x="-33" y="-33" width="66" height="66" rx="12" fill="#3a86d6"/>
  <path d="M33 -21V21Q33 33 21 33H0V-33H21Q33 -33 33 -21Z" fill="#3279c4"/>
  <rect x="-33" y="17" width="66" height="7" fill="#1f4f8c"/>
  <rect x="-5" y="15" width="10" height="11" rx="2" fill="#ffd166"/>
  <path d="M-35 -12V-25Q-35 -39 -21 -39H21Q35 -39 35 -25V-12Z" fill="#e9eef4"/>
  <path d="M0 -39H21Q35 -39 35 -25V-12H0Z" fill="#cdd6e1"/>
  <path d="M-3 -39H3V-3L0 0L-3 -3Z" fill="#b5c0cd"/>
  <circle cx="-11" cy="-3" r="7" fill="#fff"/><circle cx="11" cy="-3" r="7" fill="#fff"/>
  <circle cx="-10" cy="-3" r="3.6" fill="#16213a"/><circle cx="12" cy="-3" r="3.6" fill="#16213a"/>
  <rect x="-5" y="8" width="10" height="2.6" rx="1.3" fill="#16213a"/>
  <path d="M-49 -17H-19V8Q-21 26 -34 33Q-47 26 -49 8Z" fill="#ffd166"/>
  <path d="M-34 -17H-19V8Q-21 26 -34 33Z" fill="#f4b740"/>
  <circle cx="-34" cy="2" r="7" fill="#3a86d6"/><circle cx="-34" cy="2" r="3" fill="#ffd166"/>
  <g transform="rotate(9 36 9)"><path d="M32 9V-27L36 -35L40 -27V9Z" fill="#e9eef4"/><path d="M36 -35L40 -27V9H36Z" fill="#cdd6e1"/><rect x="29" y="7" width="14" height="4" rx="2" fill="#ffd166"/><rect x="34" y="11" width="4" height="11" fill="#1f4f8c"/></g>
  <circle cx="36" cy="15" r="5.5" fill="#9ecbf5"/>
'''

def ink():
    parts=[  # (path, wash colour or None, stroke width)
      ("M-3 -38Q-9 -62 13 -65Q37 -65 38 -43Q27 -52 15 -49Q5 -47 4 -38Z","#e8737a",1.8),
      ("M-13 26H-5V42H-13ZM5 26H13V42H5Z","#5b88c4",1.5),
      ("M-22 46Q-13 39 -4 46Q-13 51 -22 46ZM4 46Q13 39 22 46Q13 51 4 46Z","#bcd9f4",1.5),
      ("M-30 -33H30Q33.5 -33 33 -29V29Q33 33 29 33H-30Q-33 33 -33 29V-29Q-33.5 -33 -30 -33Z","#7fb4e8",2.2),
      ("M-33 17H33V24H-33Z","#a77a52",1.4),
      ("M-6 15H6V26H-6Z","#f0c95a",1.4),
      ("M-35 -12V-25Q-35 -39 -22 -39H22Q35 -39 35 -25V-12Z","#e6ebf0",2),
      ("M-3.5 -39H3.5V-5L0 -1L-3.5 -5Z","#f4f6f8",1.3),
      ("M-49 -17H-19V8Q-21 26 -34 33Q-47 26 -49 8Z","#bcd9f4",2),
    ]
    out='<ellipse cy="49" rx="36" ry="4.5" fill="url(#hatch)" opacity=".6"/>'
    for d,wash,w in parts:
        out+=f'<path d="{d}" fill="#f3ede0"/><path d="{d}" fill="{wash}" opacity=".9" transform="translate(1.6 1.3)"/><path d="{d}" fill="none" stroke="#1d1a24" stroke-width="{w}" stroke-linejoin="round"/>'
        if d.startswith("M-30 -33"):
            out+='<g stroke="#1d1a24" stroke-width=".7" opacity=".75"><path d="M20 -8l11 -11M21 -2l11 -11M22 4l10 -10M22 10l10 -10M21 16l11 -11M18 25l14 -14M24 31l8 -8"/></g>'
            out+='<g fill="#fff" stroke="#1d1a24" stroke-width="1.5"><circle cx="-11" cy="-3" r="7"/><circle cx="11" cy="-3" r="7"/></g><g fill="#1d1a24"><circle cx="-10.5" cy="-4" r="3.4"/><circle cx="11.5" cy="-4" r="3.4"/></g>'
            out+='<path d="M-5 9Q0 12 5 9" fill="none" stroke="#1d1a24" stroke-width="1.8" stroke-linecap="round"/>'
        if d.startswith("M-35 -12"):
            out+='<g stroke="#1d1a24" stroke-width=".7" opacity=".7"><path d="M24 -37l8 -8M27 -33l7 -7M27 -26l7 -7M28 -19l6 -6"/></g><path d="M-35 -14.5H35" stroke="#1d1a24" stroke-width="1.2"/>'
        if d.startswith("M-3 -38"):
            out+='<path d="M3 -44Q4 -56 17 -59M10 -47Q15 -54 28 -54" fill="none" stroke="#1d1a24" stroke-width="1"/>'
        if d.startswith("M-49"):
            out+='<path d="M-34 -15V30M-47 -3H-21" stroke="#1d1a24" stroke-width="1.6"/><circle cx="-34" cy="-3" r="4" fill="#f0c95a" stroke="#1d1a24" stroke-width="1.4"/><g stroke="#1d1a24" stroke-width=".7" opacity=".7"><path d="M-31 20l6 -6M-30 26l6 -6M-28 30l3 -3"/></g>'
    out+='<path d="M-5 -12L-17 -14M5 -12L17 -14" stroke="#1d1a24" stroke-width="1.8" stroke-linecap="round"/>'
    sword="M32.5 9V-27L36 -35L39.5 -27V9Z"
    out+=f'<g transform="rotate(9 36 9)"><path d="{sword}" fill="#f3ede0" stroke="#1d1a24" stroke-width="1.5"/><path d="M36 4V-28" stroke="#1d1a24" stroke-width=".8"/><path d="M34 11H38V22H34Z" fill="#a77a52" stroke="#1d1a24" stroke-width="1.3"/><path d="M29 7H43V11H29Z" fill="#f0c95a" stroke="#1d1a24" stroke-width="1.3"/></g>'
    out+='<circle cx="36" cy="15" r="5.5" fill="#bcd9f4" stroke="#1d1a24" stroke-width="1.5"/>'
    return f'<g filter="url(#wobble)">{out}</g>'

WATER='''
  <ellipse cy="50" rx="38" ry="6" fill="#4a3a6a" opacity=".22" filter="url(#bleed)"/>
  <g filter="url(#wash)">
    <path d="M-3 -38Q-9 -62 13 -65Q37 -65 38 -43Q27 -52 15 -49Q5 -47 4 -38Z" fill="#e0525d" opacity=".97"/>
    <path d="M-12 26H-5V43H-12ZM5 26H12V43H5Z" fill="#2c5f9e" opacity=".97"/>
    <ellipse cx="-13" cy="46" rx="9" ry="5" fill="#8ec0ee" opacity=".97"/><ellipse cx="13" cy="46" rx="9" ry="5" fill="#8ec0ee" opacity=".97"/>
    <rect x="-33" y="-33" width="66" height="66" rx="10" fill="#4a90dc" opacity=".97"/>
    <path d="M8 -33H23Q33 -33 33 -23V23Q33 33 23 33H-6Q20 20 8 -33Z" fill="#1f5ca8" opacity=".5"/>
    <rect x="-33" y="17" width="66" height="7" fill="#8a5a32" opacity=".97"/>
    <rect x="-5" y="15" width="10" height="11" fill="#eab73f"/>
    <path d="M-35 -12V-25Q-35 -39 -22 -39H22Q35 -39 35 -25V-12Z" fill="#dfe5ec" opacity=".97"/>
    <path d="M12 -39H22Q35 -39 35 -25V-12H18Q24 -26 12 -39Z" fill="#8f9cb0" opacity=".5"/>
    <g transform="rotate(9 36 9)"><path d="M32.5 9V-27L36 -35L39.5 -27V9Z" fill="#e3e8ee"/><rect x="29" y="7" width="14" height="4" fill="#eab73f"/><rect x="34" y="11" width="4" height="11" fill="#8a5a32"/></g>
    <circle cx="36" cy="15" r="5.5" fill="#8ec0ee"/>
  </g>
  <g fill="none" stroke="#3a2f4a" stroke-linecap="round" stroke-linejoin="round" opacity=".7" filter="url(#pencil)">
    <path d="M-3 -38Q-9 -62 13 -65Q37 -65 38 -43" stroke-width=".9"/>
    <path d="M-30 -33H30Q33 -33 33 -29V29Q33 33 29 33H-29Q-33 33 -33 29V-29Q-33 -33 -30 -33" stroke-width="1"/>
    <path d="M-35 -12V-25Q-35 -39 -22 -39H22Q35 -39 35 -25V-12H-35" stroke-width="1"/>
    <path d="M-5 -12L-16 -13.5M5 -12L16 -13.5M-5 9Q0 12 5 9" stroke-width="1.3"/>
  </g>
  <circle cx="-11" cy="-3" r="6.8" fill="#fffdf7"/><circle cx="11" cy="-3" r="6.8" fill="#fffdf7"/>
  <circle cx="-10.5" cy="-4" r="3.6" fill="#2a2338"/><circle cx="11.5" cy="-4" r="3.6" fill="#2a2338"/>
  <circle cx="-9" cy="-6" r="1.3" fill="#fff"/><circle cx="13" cy="-6" r="1.3" fill="#fff"/>
  <ellipse cx="-20" cy="6" rx="4.5" ry="3" fill="#f08a9a" opacity=".45" filter="url(#bleed)"/><ellipse cx="20" cy="6" rx="4.5" ry="3" fill="#f08a9a" opacity=".45" filter="url(#bleed)"/>
  <g filter="url(#wash)">
    <path d="M-49 -17H-19V8Q-21 26 -34 33Q-47 26 -49 8Z" fill="#a8cdf2" opacity=".97"/>
    <path d="M-36 -15H-32V30H-36ZM-47 -5H-21V-1H-47Z" fill="#3a7fcc" opacity=".97"/>
  </g>
  <g fill="none" stroke="#3a2f4a" opacity=".7" filter="url(#pencil)">
    <path d="M-49 -17H-19V8Q-21 26 -34 33Q-47 26 -49 8Z" stroke-width="1"/>
  </g>
'''

EXTRA_DEFS='''
<filter id="wobble" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="2.2"/></filter>
<pattern id="hatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V3" stroke="#1d1a24" stroke-width=".8"/></pattern>
<filter id="wash" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="8" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3" result="d"/><feGaussianBlur in="d" stdDeviation=".3" result="b"/><feTurbulence type="fractalNoise" baseFrequency=".35" numOctaves="3" seed="2" result="grain"/><feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1.25" result="g2"/><feComposite in="b" in2="g2" operator="in" result="tex"/><feMerge><feMergeNode in="b"/><feMergeNode in="tex"/></feMerge></filter>
<filter id="bleed" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter>
<filter id="pencil" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="1" seed="5"/><feDisplacementMap in="SourceGraphic" scale="1.4"/></filter>
'''

def symbols():
    return ''.join([
      f'<symbol id="s1" viewBox="-70 -78 140 140" overflow="visible"><ellipse cy="52" rx="38" ry="5" fill="#000" opacity=".3"/>{pixel()}</symbol>',
      f'<symbol id="s2" viewBox="-70 -78 140 140" overflow="visible">{FLAT}</symbol>',
      f'<symbol id="s3" viewBox="-70 -78 140 140" overflow="visible">{ink()}</symbol>',
      f'<symbol id="s4" viewBox="-70 -78 140 140" overflow="visible">{lowpoly()}</symbol>',
      f'<symbol id="s5" viewBox="-70 -78 140 140" overflow="visible">{WATER}</symbol>',
    ])
