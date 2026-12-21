# Ten more art styles of the original Guard (no helmet: square body, kite shield, short sword).
import math
from styles import rrect, ell, poly, rot, U

BODY="M-24 -33H24Q33 -33 33 -24V24Q33 33 24 33H-24Q-33 33 -33 24V-24Q-33 -33 -24 -33Z"
SHIELD="M-46 -16H-20V7Q-22 24 -33 29Q-44 24 -46 7Z"
SHIELD_PTS=[(-46,-16),(-20,-16),(-20,7),(-24,20),(-33,29),(-42,20),(-46,7)]
SW='translate(35 8) rotate(9)'
BLADE="M-3.5 0V-33L0 -40L3.5 -33V0Z"
LEGS="M-8.8 28V44M8.8 28V44"
FEET=[(-13,46),(13,46)]
EYES=[(-11,-3),(11,-3)]

# ---- pixel art at any resolution ---------------------------------------------
def pixel(N, pal, dither=False, outline=True):
    cell=128/N; ox=-64; oy=-66
    w=3.5 if N>16 else 5
    sword_blade=rot(poly([(35-w,8),(35-w,-25),(35,-32),(35+w,-25),(35+w,8)]),35,8,9)
    sword_guard=rot(rrect(27,6,43,10,0),35,8,9)
    sword_grip=rot(rrect(33,10,37,20,0),35,8,9)
    def body(x,y):
        t=(x+y)/66
        if t<-.55: return 'L'
        if t>.55: return 'D'
        if dither and abs(t+.55)<.12: return 'L' if (int((x+64)/cell)+int((y+66)/cell))%2 else 'B'
        if dither and abs(t-.55)<.12: return 'D' if (int((x+64)/cell)+int((y+66)/cell))%2 else 'B'
        return 'B'
    layers=[
      (U(rrect(-12.8,26,-4.8,42,2),rrect(4.8,26,12.8,42,2)), lambda x,y:'D'),
      (U(ell(-13,45.5,8.5,4.8),ell(13,45.5,8.5,4.8)), lambda x,y:'E'),
      (rrect(-33,-33,33,33,9), body),
      (poly(SHIELD_PTS), lambda x,y:'E' if x<-33 else 'e'),
      (ell(-33,2,5,5), lambda x,y:'G' if N>16 else 'D'),
      (sword_grip, lambda x,y:'N'),
      (sword_blade, lambda x,y:'S' if x<35.5 else 's'),
      (sword_guard, lambda x,y:'G'),
    ]
    g=[[None]*N for _ in range(N)]
    for f,col in layers:
        for j in range(N):
            for i in range(N):
                x=ox+(i+.5)*cell; y=oy+(j+.5)*cell
                if f(x,y): g[j][i]=col(x,y)
    # Eyes placed cell by cell, so they stay round and centred at any resolution.
    e=max(2,round(14/cell)); pp=max(1,round(e*0.5))
    for (ex,ey) in EYES:
        ex2=ex*(1.4 if e<=2 else 1)
        ci=int(round((ex2-ox)/cell-e/2)); cj=int(round((ey-oy)/cell-e/2))
        for b in range(e):
            for a2 in range(e):
                if e>=5 and (a2 in (0,e-1)) and (b in (0,e-1)): continue
                g[cj+b][ci+a2]='W'
        po=(e-pp)//2; pr=(e-pp+1)//2
        for b in range(pp):
            for a2 in range(pp): g[cj+po+b][ci+(pr if ex<0 else po)+a2]='P'
        if e>=6: g[cj+po][ci+(pr if ex<0 else po)+pp-1]='W'
    # The shield's own outline, so it doesn't merge into the body.
    shield=poly(SHIELD_PTS)
    inS=[[shield(ox+(i+.5)*cell,oy+(j+.5)*cell) for i in range(N)] for j in range(N)]
    for j in range(N):
        for i in range(N):
            if inS[j][i] and any(0<=j+b<N and 0<=i+a<N and not inS[j+b][i+a] and g[j+b][i+a] for a,b in ((1,0),(-1,0),(0,1),(0,-1))): g[j][i]='K'
    out=[r[:] for r in g]
    if outline:
        for j in range(N):
            for i in range(N):
                if g[j][i] is None and any(0<=j+b<N and 0<=i+a<N and g[j+b][i+a] for a,b in ((1,0),(-1,0),(0,1),(0,-1))): out[j][i]='K'
    r=''.join(f'<rect x="{ox+i*cell:.2f}" y="{oy+j*cell:.2f}" width="{cell+.06:.2f}" height="{cell+.06:.2f}" fill="{pal[c]}"/>' for j in range(N) for i in range(N) if (c:=out[j][i]))
    return f'<g shape-rendering="crispEdges">{r}</g>'

GB={'K':'#0f380f','B':'#8bac0f','L':'#9bbc0f','D':'#306230','E':'#9bbc0f','e':'#9bbc0f','W':'#e0f8d0','P':'#0f380f','S':'#e0f8d0','s':'#9bbc0f','G':'#306230','N':'#306230'}
SNES={'K':'#141a26','B':'#3a86d6','L':'#7cbaf2','D':'#225592','E':'#9ecbf5','e':'#5ea4e6','W':'#ffffff','P':'#141a26','S':'#eef3f8','s':'#9aa7b7','G':'#f2c24a','N':'#7a4f2c'}
HD=dict(SNES, K='#0d1220')

# ---- shared vector guard, styled by a dict -------------------------------------
def guard(st):
    f=lambda k,d='none': st.get(k,d)
    sw=st.get('sw',2.2); ink=st.get('ink','#141a26')
    s=''
    s+=f'<path d="{LEGS}" stroke="{f("legE",ink)}" stroke-width="{10 if st.get("legE") else 9.5}" stroke-linecap="round"/>'
    s+=f'<path d="{LEGS}" stroke="{f("leg")}" stroke-width="7" stroke-linecap="round"/>'
    for x,y in FEET: s+=f'<ellipse cx="{x}" cy="{y}" rx="8.5" ry="4.8" fill="{f("foot")}" stroke="{ink}" stroke-width="{sw*.7}"/>'
    s+=f'<path d="{BODY}" fill="{f("body")}" stroke="{f("bodyS",ink)}" stroke-width="{sw}"/>'
    s+=st.get('onBody','')
    for x,y in EYES:
        s+=f'<circle cx="{x}" cy="{y}" r="6.8" fill="{f("eye","#fff")}" stroke="{f("eyeS","none")}" stroke-width="{sw*.6}"/><circle cx="{x}" cy="{y-1.7}" r="3.5" fill="{f("pupil",ink)}"/>'
        if st.get('glint',True): s+=f'<circle cx="{x+1.5}" cy="{y-3.6}" r="1.3" fill="#fff"/>'
    s+=f'<g transform="translate(0 0)"><path d="{SHIELD}" fill="{f("shield")}" stroke="{f("shieldS",ink)}" stroke-width="{sw}"/>{st.get("onShield","")}<circle cx="-33" cy="2" r="5" fill="{f("boss")}" stroke="{f("bossS","none")}" stroke-width="{sw*.6}"/></g>'
    s+=f'<g transform="{SW}"><rect x="-2" y="0" width="4" height="12" fill="{f("grip")}" stroke="{f("gripS","none")}" stroke-width="{sw*.5}"/><path d="{BLADE}" fill="{f("blade")}" stroke="{f("bladeS",ink)}" stroke-width="{sw*.7}"/>{st.get("onBlade","")}<rect x="-8" y="-2" width="16" height="4" rx="1.5" fill="{f("hilt")}" stroke="{f("hiltS",ink)}" stroke-width="{sw*.5}"/></g>'
    return s

def silhouette(fill, stroke, w):
    return (f'<g fill="{fill}" stroke="{stroke}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round">'
            f'<path d="{LEGS}" stroke-width="{w+9}"/>' + ''.join(f'<ellipse cx="{x}" cy="{y}" rx="8.5" ry="4.8"/>' for x,y in FEET) +
            f'<path d="{BODY}"/><path d="{SHIELD}"/><g transform="{SW}"><path d="{BLADE}"/><rect x="-8" y="-2" width="16" height="14"/></g></g>')

STICKER = silhouette('#fff','#fff',9) + guard(dict(sw=2.4, ink='#1b1630', leg='#2a63b0', foot='#9ecbf5', body='#3a86d6',
    onBody='<path d="M33 -8V24Q33 33 24 33H-24Q-33 33 -33 24V12Q0 18 33 -8Z" fill="#2a6dbc"/><path d="M-26 -26Q-20 -30 -8 -29" stroke="#fff" stroke-width="3.5" stroke-linecap="round" fill="none" opacity=".9"/>',
    shield='#9ecbf5', onShield='<path d="M-33 -16H-20V7Q-22 24 -33 29Z" fill="#7cb3e8"/>', boss='#f5c842', bossS='#1b1630', grip='#8a5a32', blade='#eef3f8', hilt='#f5c842',
    onBlade='<path d="M0 -38L3.5 -33V0H0Z" fill="#b9c3cf"/>'))

CLAY = '<ellipse cy="51" rx="38" ry="7" fill="#000" opacity=".35" filter="url(#soft)"/>' + guard(dict(sw=0, ink='none', leg='url(#clayLeg)', foot='url(#clayFoot)', body='url(#clayBody)', bodyS='none',
    onBody='<ellipse cx="-14" cy="-20" rx="12" ry="7" fill="#fff" opacity=".35" filter="url(#soft)"/><ellipse cx="-19" cy="-24" rx="4" ry="2.4" fill="#fff" opacity=".8"/>',
    pupil='#1b2238', shield='url(#clayShield)', shieldS='none', boss='url(#clayGold)', grip='#7a4f2c', blade='url(#clayBlade)', bladeS='none', hilt='url(#clayGold)', hiltS='none',
    onShield='<ellipse cx="-39" cy="-8" rx="3" ry="6" fill="#fff" opacity=".55" filter="url(#soft)"/>'))

NEON = '<g filter="url(#glow)" fill="none" stroke-linecap="round" stroke-linejoin="round">' + \
    f'<path d="{LEGS}" stroke="#4fc3ff" stroke-width="2"/>' + ''.join(f'<ellipse cx="{x}" cy="{y}" rx="8.5" ry="4.8" stroke="#4fc3ff" stroke-width="2"/>' for x,y in FEET) + \
    f'<path d="{BODY}" stroke="#36a3ff" stroke-width="2.6"/><path d="{SHIELD}" stroke="#ff4fd8" stroke-width="2.4"/><circle cx="-33" cy="2" r="5" stroke="#ffe14f" stroke-width="2"/>' + \
    f'<g transform="{SW}"><path d="{BLADE}" stroke="#7dfcff" stroke-width="2"/><path d="M-8 0H8M0 0V12" stroke="#ffe14f" stroke-width="2"/></g>' + \
    ''.join(f'<circle cx="{x}" cy="{y}" r="6.8" stroke="#fff" stroke-width="2"/><circle cx="{x}" cy="{y-1.7}" r="2.2" fill="#fff" stroke="none"/>' for x,y in EYES) + \
    '<path d="M-5 9Q0 12 5 9" stroke="#fff" stroke-width="1.8"/></g>' + \
    '<path d="M-60 52H60" stroke="#ff4fd8" stroke-width="1" opacity=".5"/><path d="M-40 56H40M-20 60H20" stroke="#ff4fd8" stroke-width=".6" opacity=".35"/>'

def paper():
    def layer(d, fill, dx=0, rot=0, extra=''):
        return f'<g transform="rotate({rot})" filter="url(#paperShadow)"><path d="{d}" fill="{fill}"/>{extra}</g>'
    s='<rect x="-62" y="-60" width="124" height="118" fill="url(#paperGrain)" opacity="0"/>'
    s+=layer(LEGS.replace("M-8.8 28V44","M-12.5 26H-5V44H-12.5Z").replace("M8.8 28V44","M5 26H12.5V44H5Z"),'#1f4f8c')
    s+=''.join(layer(f'M{x-9} {y}Q{x} {y-9} {x+9} {y}Q{x} {y+6} {x-9} {y}Z','#9ecbf5') for x,y in FEET)
    s+=layer(BODY,'#3a86d6',rot=-1.5, extra='<path d="M-33 14Q0 22 33 10V24Q33 33 24 33H-24Q-33 33 -33 24Z" fill="#2d73c2"/>')
    for x,y in EYES:
        s+=layer(f'M{x-6.8} {y}a6.8 6.8 0 1 0 13.6 0a6.8 6.8 0 1 0 -13.6 0Z','#fffdf6')
        s+=f'<circle cx="{x}" cy="{y-1.7}" r="3.4" fill="#16213a"/>'
    s+='<path d="M-5 9Q0 12 5 9" fill="none" stroke="#16213a" stroke-width="2" stroke-linecap="round"/>'
    s+=layer(SHIELD,'#cfe4f8',rot=2, extra='<path d="M-33 -16V29Q-22 24 -20 7V-16Z" fill="#a9cdf0"/>')
    s+=layer('M-38 2a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z','#f2c24a')
    s+=f'<g transform="{SW}">'+layer(BLADE,'#eef2f6')+layer('M-2 0H2V12H-2Z','#8a5a32')+layer('M-8 -2H8V2H-8Z','#f2c24a')+'</g>'
    return f'<g filter="url(#paperTex)">{s}</g>'

BLUEPRINT = ('<g fill="none" stroke="#e8f4ff" stroke-linecap="round" stroke-linejoin="round">'
    f'<path d="{BODY}" stroke-width="1.3"/><path d="{SHIELD}" stroke-width="1.3"/><circle cx="-33" cy="2" r="5" stroke-width="1"/>'
    f'<path d="{LEGS}" stroke-width="1.1"/>' + ''.join(f'<ellipse cx="{x}" cy="{y}" rx="8.5" ry="4.8" stroke-width="1"/>' for x,y in FEET) +
    ''.join(f'<circle cx="{x}" cy="{y}" r="6.8" stroke-width="1"/><circle cx="{x}" cy="{y-1.7}" r="3.5" stroke-width=".8"/>' for x,y in EYES) +
    f'<g transform="{SW}"><path d="{BLADE}" stroke-width="1.1"/><path d="M0 -3V-33" stroke-width=".5" stroke-dasharray="2 1.5"/><rect x="-8" y="-2" width="16" height="4" stroke-width="1"/><rect x="-2" y="2" width="4" height="10" stroke-width="1"/></g>'
    '<path d="M-33 -33L33 33M-33 33L33 -33" stroke-width=".35" stroke-dasharray="1.5 1.5" opacity=".6"/>'
    '<path d="M-33 -40V-46M33 -40V-46M-33 -43H33" stroke-width=".6"/><path d="M-33 -43l3 -1.5v3zM33 -43l-3 -1.5v3z" fill="#e8f4ff" stroke="none"/>'
    '<path d="M40 -33H46M40 33H46M43 -33V33" stroke-width=".6"/>'
    '<path d="M-33 2H-52M-52 2l-3 -3" stroke-width=".5"/>'
    '</g><g fill="#e8f4ff" font-family="ui-monospace,Menlo,monospace" font-size="4.2">'
    '<text x="0" y="-45.5" text-anchor="middle">66</text><text x="45" y="2" transform="rotate(90 45 2)" text-anchor="middle">66</text>'
    '<text x="-58" y="-2" text-anchor="end">KITE SHIELD</text><text x="-60" y="56">GUARD · MK I · SCALE 1:1</text></g>')

def stained():
    lead='#151018'
    cells=[  # body split into panes
      ('M-24 -33H0V-10H-33V-24Q-33 -33 -24 -33Z','url(#glB1)'),('M0 -33H24Q33 -33 33 -24V-10H0Z','url(#glB2)'),
      ('M-33 -10H0V14H-33Z','url(#glB2)'),('M0 -10H33V14H0Z','url(#glB3)'),
      ('M-33 14H0V33H-24Q-33 33 -33 24Z','url(#glB3)'),('M0 14H33V24Q33 33 24 33H0Z','url(#glB1)'),
    ]
    s=f'<path d="{LEGS}" stroke="{lead}" stroke-width="10" stroke-linecap="round"/><path d="{LEGS}" stroke="#2a4f9e" stroke-width="6" stroke-linecap="round"/>'
    s+=''.join(f'<ellipse cx="{x}" cy="{y}" rx="8.5" ry="4.8" fill="url(#glS)" stroke="{lead}" stroke-width="2"/>' for x,y in FEET)
    s+=''.join(f'<path d="{d}" fill="{c}" stroke="{lead}" stroke-width="2.4" stroke-linejoin="round"/>' for d,c in cells)
    s+=f'<path d="{BODY}" fill="none" stroke="{lead}" stroke-width="3.2"/>'
    s+=''.join(f'<circle cx="{x}" cy="{y}" r="6.8" fill="#fffbe6" stroke="{lead}" stroke-width="2"/><circle cx="{x}" cy="{y-1.7}" r="3.5" fill="{lead}"/>' for x,y in EYES)
    s+=f'<path d="{SHIELD}" fill="url(#glS)" stroke="{lead}" stroke-width="3"/><path d="M-33 -16V29M-46 2H-20" stroke="{lead}" stroke-width="2.4"/>'
    s+='<path d="M-46 -16H-33V2H-46Z" fill="#e2b33c" opacity=".55"/><path d="M-33 2H-20V7Q-22 24 -33 29Z" fill="#c0392b" opacity=".55"/>'
    s+=f'<circle cx="-33" cy="2" r="5" fill="#f4c542" stroke="{lead}" stroke-width="2"/>'
    s+=f'<g transform="{SW}"><path d="{BLADE}" fill="#dff3ff" stroke="{lead}" stroke-width="2"/><path d="M0 -38V0" stroke="{lead}" stroke-width="1.3"/><rect x="-2" y="2" width="4" height="10" fill="#9a5a2a" stroke="{lead}" stroke-width="1.6"/><rect x="-8" y="-2" width="16" height="4" fill="#f4c542" stroke="{lead}" stroke-width="1.6"/></g>'
    return f'<g filter="url(#glassGlow)">{s}</g>'

def woodcut():
    ink='#1a1410'; paperc='#efe6d2'
    s=f'<path d="{LEGS}" stroke="{ink}" stroke-width="9" stroke-linecap="round"/>'
    s+=''.join(f'<ellipse cx="{x}" cy="{y}" rx="8.5" ry="4.8" fill="{ink}"/>' for x,y in FEET)
    s+=f'<path d="{BODY}" fill="#b8322a" stroke="{ink}" stroke-width="3"/>'
    # carved gouge lines on the body
    s+='<g stroke="'+paperc+'" stroke-width="1.3" stroke-linecap="round" fill="none">'+''.join(f'<path d="M{18+(i%2)*3} {-24+i*6}Q{24} {-22+i*6} {29} {-25+i*6}"/>' for i in range(9))+'<path d="M-27 -27Q-20 -30 -12 -29M-28 -22Q-24 -24 -18 -24"/></g>'
    s+=''.join(f'<circle cx="{x}" cy="{y}" r="6.8" fill="{paperc}" stroke="{ink}" stroke-width="2"/><circle cx="{x}" cy="{y-1.7}" r="3.5" fill="{ink}"/>' for x,y in EYES)
    s+=f'<path d="M-6 9Q0 13 6 9" fill="none" stroke="{ink}" stroke-width="2.2" stroke-linecap="round"/>'
    s+=f'<path d="{SHIELD}" fill="{paperc}" stroke="{ink}" stroke-width="3"/>'
    s+='<g stroke="'+ink+'" stroke-width="1.2" stroke-linecap="round">'+''.join(f'<path d="M{-31+i*2.2} -12V{20-abs(i-3)*3}"/>' for i in range(0,6))+'</g>'
    s+=f'<circle cx="-33" cy="2" r="5" fill="{ink}"/><circle cx="-34.5" cy="0.5" r="1.4" fill="{paperc}"/>'
    s+=f'<g transform="{SW}"><path d="{BLADE}" fill="{paperc}" stroke="{ink}" stroke-width="2"/><path d="M1.2 -4V-32" stroke="{ink}" stroke-width="1"/><rect x="-2" y="0" width="4" height="12" fill="{ink}"/><rect x="-8" y="-2" width="16" height="4" fill="{ink}"/></g>'
    return f'<g filter="url(#rough)">{s}</g>'

def comic():
    ink='#111'
    s=f'<g transform="translate(2.5 2.5)" opacity=".9">{silhouette("#111","#111",1)}</g>'
    s+=guard(dict(sw=2.6, ink=ink, leg='#1f5fbf', foot='#7fc4ff', body='#2f8cff',
        onBody=f'<path d="M33 -12V24Q33 33 24 33H-10Q22 14 33 -12Z" fill="url(#halftone)"/><path d="M-25 -27L-14 -29" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
        shield='#ffe23d', onShield='<path d="M-33 -16H-20V7Q-22 24 -33 29Z" fill="url(#halftoneR)"/><path d="M-33 -12V25M-43 2H-23" stroke="#e8262e" stroke-width="3"/>', boss='#e8262e', bossS=ink,
        grip='#7a3d14', blade='#fff', hilt='#ffe23d', onBlade='<path d="M0 -38L3.5 -33V0H0Z" fill="url(#halftone)"/>'))
    s+='<path d="M-5 9Q0 13 5 9" fill="none" stroke="#111" stroke-width="2.2" stroke-linecap="round"/>'
    s+='<g stroke="#111" stroke-width="1.6" stroke-linecap="round"><path d="M44 -30l7 -5M47 -22l9 -2M45 -38l4 -7"/></g>'
    return s

DEFS2='''
<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2"/></filter>
<radialGradient id="clayBody" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#8cc4ff"/><stop offset=".5" stop-color="#3f8de0"/><stop offset="1" stop-color="#1c4f96"/></radialGradient>
<radialGradient id="clayShield" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#e6f3ff"/><stop offset=".6" stop-color="#9ecbf5"/><stop offset="1" stop-color="#5b8fc8"/></radialGradient>
<radialGradient id="clayGold" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#fff2b8"/><stop offset=".5" stop-color="#f2c24a"/><stop offset="1" stop-color="#a7701a"/></radialGradient>
<linearGradient id="clayBlade" x1="0" x2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#d7dee8"/><stop offset="1" stop-color="#8e9bab"/></linearGradient>
<radialGradient id="clayLeg" cx=".3" cy=".3" r="1"><stop offset="0" stop-color="#4f86d0"/><stop offset="1" stop-color="#1c4382"/></radialGradient>
<radialGradient id="clayFoot" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#e6f3ff"/><stop offset="1" stop-color="#6d9fd6"/></radialGradient>
<filter id="glow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2" result="b"/><feGaussianBlur stdDeviation="5" result="b2"/><feMerge><feMergeNode in="b2"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="paperShadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="1.2" dy="1.8" stdDeviation="1.1" flood-color="#000" flood-opacity=".45"/></filter>
<filter id="paperTex"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" type="saturate" values="0" result="g"/><feComponentTransfer in="g" result="g2"><feFuncA type="table" tableValues="0 .12"/></feComponentTransfer><feComposite in="g2" in2="SourceGraphic" operator="in" result="t"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="t"/></feMerge></filter>
<pattern id="paperGrain" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#fff"/></pattern>
<pattern id="bpGrid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#8fc1ff" stroke-width=".35" opacity=".5"/></pattern>
<linearGradient id="glB1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6fb4ff"/><stop offset="1" stop-color="#1d5bb8"/></linearGradient>
<linearGradient id="glB2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a9af0"/><stop offset="1" stop-color="#173f8a"/></linearGradient>
<linearGradient id="glB3" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#2a72d4"/><stop offset="1" stop-color="#8ccaff"/></linearGradient>
<linearGradient id="glS" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6f6ff"/><stop offset="1" stop-color="#7fb7e8"/></linearGradient>
<filter id="glassGlow"><feGaussianBlur in="SourceGraphic" stdDeviation=".4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="rough" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".25" numOctaves="2" seed="11"/><feDisplacementMap in="SourceGraphic" scale="1.6"/></filter>
<pattern id="halftone" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><rect width="3" height="3" fill="#1c5fd0"/><circle cx="1.5" cy="1.5" r=".9" fill="#0b2f78"/></pattern>
<pattern id="halftoneR" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><rect width="3" height="3" fill="#ffe23d"/><circle cx="1.5" cy="1.5" r=".95" fill="#f29a1d"/></pattern>
'''

STYLES=[  # (name, how it's made, background, svg)
 ("Pixel 16 · Game Boy","16×16 sprite in four greens","#9bbc0f", lambda: pixel(16,GB)),
 ("Pixel 32 · 16-bit","32×32 sprite, outline, three-tone shading","#1b2030", lambda: pixel(32,SNES)),
 ("Pixel 64 · HD sprite","64×64 sprite with dithered shading","#1b2030", lambda: pixel(64,HD,dither=True)),
 ("Sticker","Cel-shaded with a thick white die-cut border","#2a2f45", lambda: STICKER),
 ("Soft clay","Rounded 3D look: soft light, gloss, blurred shadow","#262b3d", lambda: CLAY),
 ("Neon","Glowing outlines on black, synthwave floor","#07060f", lambda: NEON),
 ("Paper cut-out","Layered card with drop shadows and grain","#e9dcc4", lambda: paper()),
 ("Blueprint","White line drawing with dimensions on a grid","#1d4f9a", lambda: BLUEPRINT),
 ("Stained glass","Leaded panes in jewel gradients","#191420", lambda: stained()),
 ("Woodcut","Two-colour print with carved gouge lines","#efe6d2", lambda: woodcut()),
 ("Comic halftone","Bold ink, Ben-Day dots, offset print shadow","#fff6dc", lambda: comic()),
]
