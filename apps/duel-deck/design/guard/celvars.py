# Cel-shading variants of the Chibi knight (the user's chosen look) -> cel-N.html, cel-all.html
from variants import chibi_hd

def band(dx, dy):
    """Filter steps leaving `band`: the silhouette's edge on the side away from the light."""
    return (f'<feOffset in="SourceAlpha" dx="{dx}" dy="{dy}" result="o"/>'
            '<feComposite in="SourceAlpha" in2="o" operator="out" result="band"/>')

def rimlight(dx, dy, col, op):
    return (f'<feOffset in="SourceAlpha" dx="{dx}" dy="{dy}" result="o2"/><feComposite in="SourceAlpha" in2="o2" operator="out" result="rb"/>'
            f'<feFlood flood-color="{col}" flood-opacity="{op}"/><feComposite in2="rb" operator="in" result="rm"/>')

def wrap(pid, steps, merge, base):
    nodes = ''.join('<feMergeNode in="%s"/>' % m for m in merge)
    return (f'<defs><filter id="{pid}" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">{steps}'
            f'<feMerge>{nodes}</feMerge></filter></defs><g filter="url(#{pid})">{base}</g>')

POSTER = ('<feComponentTransfer in="SourceGraphic" result="post">'
          + ''.join(f'<feFunc{c} type="discrete" tableValues="0.1 0.32 0.55 0.78 0.94 1"/>' for c in 'RGB') + '</feComponentTransfer>')

def current(b):  # what's there now
    return wrap('k1', band(-8, -2) + '<feFlood flood-color="#140c2a" flood-opacity=".34"/><feComposite in2="band" operator="in" result="sh"/>'
                + rimlight(1.6, 1.6, '#fff', .7), ['SourceGraphic', 'sh', 'rm'], b)

def soft(b):  # wide, light shadow from the top-left light, no rim
    return wrap('k2', band(-13, -9) + '<feFlood flood-color="#2a2060" flood-opacity=".2"/><feComposite in2="band" operator="in" result="sh"/>'
                + rimlight(2.2, 2.2, '#fff', .35), ['SourceGraphic', 'sh', 'rm'], b)

def toon(b):  # flat colour steps: every gradient snapped to a few tones
    return wrap('k3', POSTER + band(-7, -5) + '<feFlood flood-color="#140c2a" flood-opacity=".28"/><feComposite in2="band" operator="in" result="sh"/>',
                ['post', 'sh'], b)

def coloured(b):  # purple shadow, warm gold rim, bold outer line
    return wrap('k4', band(-9, -6) + '<feFlood flood-color="#4b2f9a" flood-opacity=".42"/><feComposite in2="band" operator="in" result="sh"/>'
                + rimlight(1.8, 1.8, '#ffe08a', .85)
                + '<feMorphology in="SourceAlpha" operator="dilate" radius="1.6" result="d"/><feFlood flood-color="#120c22"/><feComposite in2="d" operator="in" result="line"/>',
                ['line', 'SourceGraphic', 'sh', 'rm'], b)

def manga(b):  # the shadow side hatched with ink lines instead of filled
    return ('<defs><pattern id="k5h" width="2.6" height="2.6" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">'
            '<rect width=".9" height="2.6" fill="#140c2a"/></pattern>'
            '<filter id="k5m" x="-15%" y="-15%" width="130%" height="130%">' + band(-10, -6)
            + '<feFlood flood-color="#fff"/><feComposite in2="band" operator="in"/></filter>'
            f'<mask id="k5k" maskUnits="userSpaceOnUse" x="-80" y="-80" width="160" height="160"><g filter="url(#k5m)">{b}</g></mask></defs>'
            + wrap('k5r', rimlight(1.6, 1.6, '#fff', .8), ['SourceGraphic', 'rm'], b)
            + '<rect x="-80" y="-80" width="160" height="160" fill="url(#k5h)" opacity=".55" mask="url(#k5k)"/>')

def hard(b):  # strong two-tone: a deep, crisp shadow over half the figure
    return wrap('k6', band(-16, -4) + '<feFlood flood-color="#0d0820" flood-opacity=".42"/><feComposite in2="band" operator="in" result="sh"/>'
                + rimlight(1.2, 0, '#fff', .9), ['SourceGraphic', 'sh', 'rm'], b)

def full(b):  # toon colours + coloured shadow + rim: the most "anime"
    return wrap('k7', POSTER + band(-10, -7) + '<feFlood flood-color="#3c2a88" flood-opacity=".36"/><feComposite in2="band" operator="in" result="sh"/>'
                + rimlight(1.8, 1.8, '#ffffff', .8), ['post', 'sh', 'rm'], b)

def glossy(b):  # cel shadow plus sharp white highlight shapes on the top-left edges
    return wrap('k8', band(-8, -5) + '<feFlood flood-color="#1d1440" flood-opacity=".3"/><feComposite in2="band" operator="in" result="sh"/>'
                + '<feOffset in="SourceAlpha" dx="4" dy="4" result="o3"/><feComposite in="SourceAlpha" in2="o3" operator="out" result="hb"/>'
                + '<feMorphology in="hb" operator="erode" radius="1" result="hb2"/><feFlood flood-color="#fff" flood-opacity=".55"/><feComposite in2="hb2" operator="in" result="hl"/>',
                ['SourceGraphic', 'sh', 'hl'], b)

CEL = [
    ("A · Current", "Dark shadow down the right, thin white rim", current),
    ("B · Soft", "Wide, light shadow from the top-left, faint rim", soft),
    ("C · Toon colours", "Gradients snapped to flat tones, plain shadow", toon),
    ("D · Coloured", "Purple shadow, warm gold rim, bold outer line", coloured),
    ("E · Manga hatch", "Shadow side drawn in ink lines", manga),
    ("F · Hard split", "Deep, crisp shadow over a third of the figure", hard),
    ("G · Full anime", "Flat tones + purple shadow + white rim", full),
    ("H · Glossy", "Cel shadow plus a sharp white edge highlight", glossy),
]

def softv(pid, dx, dy, col, op, rim='#fff', rimop=.35, rdx=2.2, blur=0, light=None):
    """Soft cel shading with knobs: shadow offset, colour and strength, edge-light colour, a blurred
    shadow edge, and an optional light band on the lit side."""
    s = band(dx, dy)
    if blur:
        s += f'<feGaussianBlur in="band" stdDeviation="{blur}" result="bb"/><feComposite in="bb" in2="SourceAlpha" operator="in" result="band"/>'
    s += f'<feFlood flood-color="{col}" flood-opacity="{op}"/><feComposite in2="band" operator="in" result="sh"/>'
    s += rimlight(rdx, rdx, rim, rimop)
    m = ['SourceGraphic', 'sh', 'rm']
    if light:
        s += (f'<feOffset in="SourceAlpha" dx="7" dy="7" result="o4"/><feComposite in="SourceAlpha" in2="o4" operator="out" result="lb"/>'
              f'<feFlood flood-color="{light[0]}" flood-opacity="{light[1]}"/><feComposite in2="lb" operator="in" result="li"/>')
        m.append('li')
    return lambda b: wrap(pid, s, m, b)

SOFT = [
    ("B · Soft", "The one you picked", softv('s1', -13, -9, '#2a2060', .2)),
    ("B1 · Lighter", "Same shadow, barely there", softv('s2', -13, -9, '#2a2060', .12, rimop=.25)),
    ("B2 · Deeper", "Same shape, more contrast", softv('s3', -13, -9, '#1a1240', .32, rimop=.45)),
    ("B3 · Wider", "Shadow reaches further across", softv('s4', -18, -12, '#2a2060', .2)),
    ("B4 · Blue tint", "Cool blue shadow, crisp white rim", softv('s5', -13, -9, '#1e4ea8', .26, rimop=.55)),
    ("B5 · Purple tint", "Violet shadow, warm cream rim", softv('s6', -13, -9, '#5b2fa0', .26, rim='#fff1c8', rimop=.6)),
    ("B6 · Feathered", "Shadow edge blurred, a gentle fade", softv('s7', -14, -10, '#2a2060', .26, blur=2.2)),
    ("B7 · Sunlit", "Soft shadow plus a warm glow on the lit side", softv('s8', -13, -9, '#2a2060', .2, rimop=.2, light=('#ffe6a8', .28))),
]

def sheet(items, title, sub, out):
    syms = ''.join(f'<symbol id="c{i+1}" viewBox="-66 -70 132 132" overflow="visible">{fn(chibi_hd())}</symbol>' for i, (_, _, fn) in enumerate(items))
    W, H = 1200, 1340
    cells = ''
    for i, (n, h, _) in enumerate(items):
        x, y = 30 + (i % 4) * 290, 110 + (i // 4) * 610
        cells += (f'<rect x="{x}" y="{y}" width="270" height="590" rx="18" fill="#1b2030" stroke="#333b52"/>'
                  f'<use href="#c{i+1}" x="{x+5}" y="{y+10}" width="260" height="260"/>'
                  f'<text x="{x+18}" y="{y+300}" font-size="20" font-weight="800">{n}</text>'
                  f'<text x="{x+18}" y="{y+324}" font-size="13" fill="#9ecbf5">{h}</text>'
                  f'<use href="#c{i+1}" x="{x+20}" y="{y+345}" width="128" height="128"/>'
                  f'<use href="#c{i+1}" x="{x+160}" y="{y+385}" width="64" height="64"/>'
                  f'<use href="#c{i+1}" x="{x+40}" y="{y+500}" width="44" height="44"/><use href="#c{i+1}" x="{x+100}" y="{y+500}" width="44" height="44"/><use href="#c{i+1}" x="{x+160}" y="{y+506}" width="32" height="32"/>'
                  f'<text x="{x+135}" y="{y+575}" text-anchor="middle" font-size="12" fill="#a9b2c8">128 · 64 · 44 · 44 · 32 px</text>')
    html = f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#12151f}}</style></head><body>
    <svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg" fill="#fff" font-family="system-ui,-apple-system,sans-serif"><defs>{syms}</defs>
    <rect width="{W}" height="{H}" fill="#12151f"/>
    <text x="40" y="58" font-size="34" font-weight="800">{title}</text>
    <text x="40" y="90" font-size="18" fill="#9ecbf5">{sub}</text>{cells}</svg></body></html>'''
    open(out, 'w').write(html)


sheet(CEL, 'Chibi knight · cel-shading options', 'Same drawing, eight ways to shade it', 'cel-all.html')
sheet(SOFT, 'Chibi knight · Soft shading versions', 'Option B, tuned eight ways', 'soft-all.html')
