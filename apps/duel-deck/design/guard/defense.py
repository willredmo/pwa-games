# The defense class as chibi units in the chosen look (Chibi knight + B6 Feathered shading).
# -> defense-all.html / defense-all.png
from ideas import clip, lg, rg
from variants import chibi_hd, arm, mark
from celvars import softv

I = '#1b1630'
SW = 'stroke="#1b1630" stroke-width="1.8" stroke-linejoin="round"'

def grads(p):
    return ('<defs>'
            + rg(f'{p}-steel', [(0, '#ffffff', None), (.35, '#dfe6ee', None), (.8, '#a8b4c4', None), (1, '#7d8a9c', None)], .32, .25, .85)
            + lg(f'{p}-tun', [(0, '#4b9cec'), (.55, '#3a86d6'), (1, '#215a9e')], 1, .3)
            + lg(f'{p}-blue', [(0, '#56a6f0'), (1, '#1f5596')], 1, 1)
            + lg(f'{p}-rim', [(0, '#eef2f7'), (1, '#8794a6')], 1, 1)
            + lg(f'{p}-plate', [(0, '#f2f5f9'), (.5, '#c9d3de'), (1, '#8794a6')], 1, .4)
            + rg(f'{p}-face', [(0, '#ffe2c4', None), (1, '#eab48a', None)], .4, .3, .9)
            + lg(f'{p}-bl', [(0, '#ffffff'), (.5, '#dfe6ee'), (1, '#9aa7b8')], 1, 0)
            + lg(f'{p}-gold', [(0, '#ffe58a'), (1, '#c99a22')], 0, 1)
            + lg(f'{p}-wood', [(0, '#b07a4a'), (1, '#6b4426')], 1, 1)
            + lg(f'{p}-stone', [(0, '#d9dde4'), (.6, '#aab2bf'), (1, '#7c8596')], 1, .5)
            + lg(f'{p}-plume', [(0, '#ff6b5a'), (1, '#b8302a')], 1, 1)
            + lg(f'{p}-bplume', [(0, '#7fc0ff'), (1, '#2a6fc2')], 1, 1)
            + clip(f'{p}-fc', '<path d="M-20 -20Q-20 -4 -11 1H11Q20 -4 20 -20Z"/>')
            + '</defs>')

def ground(rx=31):
    return f'<ellipse cy="57" rx="{rx}" ry="5.5" fill="#000" opacity=".22"/><ellipse cy="57" rx="{rx*.7:.0f}" ry="3.6" fill="#000" opacity=".25"/>'

def legs(p, x0=-17, x1=4, w=13, col='#2a3550', cuff='#3b4a6e'):
    s = ''
    for x in (x0, x1):
        s += mark('legL' if x == x0 else 'legR')
        s += f'<rect x="{x}" y="40" width="{w}" height="15" rx="5" fill="{col}" {SW}/>'
        s += f'<rect x="{x-1}" y="39" width="{w+2}" height="5" rx="2.5" fill="{cuff}" stroke="{I}" stroke-width="1.4"/>'
        s += f'<path d="M{x+3} 46V52" stroke="#fff" stroke-width="1.2" opacity=".25" stroke-linecap="round"/>'
    return s + mark('body')

def face(p, freckles=False, brows='#8a5a3a', grin=False):
    s = f'<path d="M-20 -20Q-20 -4 -11 1H11Q20 -4 20 -20Z" fill="url(#{p}-face)" {SW}/>'
    s += '<path d="M-20 -20H20V-16Q0 -13 -20 -16Z" fill="#000" opacity=".12"/>'
    s += f'<path d="M-12.5 -17.5Q-8 -19.5 -4 -17.5M4 -17.5Q8 -19.5 12.5 -17.5" stroke="{brows}" stroke-width="1.4" fill="none" stroke-linecap="round"/>'
    for x in (-8, 8):
        s += f'<ellipse cx="{x}" cy="-11" rx="3.7" ry="4.8" fill="{I}"/><ellipse cx="{x}" cy="-9.5" rx="2.2" ry="2.4" fill="#3a5f9a"/>'
        s += f'<circle cx="{x+1.2}" cy="-13" r="1.4" fill="#fff"/><circle cx="{x-1.2}" cy="-8.6" r=".7" fill="#fff" opacity=".8"/>'
    s += '<ellipse cx="0" cy="-6.6" rx=".9" ry=".6" fill="#c98a6a"/>'
    s += f'<g clip-path="url(#{p}-fc)">' + ''.join(f'<ellipse cx="{x}" cy="-4.5" rx="3.4" ry="1.9" fill="#f28b8b" opacity=".6"/>' for x in (-12.5, 12.5)) + '</g>'
    if freckles:
        s += ''.join(f'<circle cx="{x}" cy="{y}" r=".55" fill="#b9775a"/>' for x, y in ((-14, -6.5), (-12, -7.3), (-10.5, -6.2), (14, -6.5), (12, -7.3), (10.5, -6.2)))
    mouth = 'M-3.6 -3.8Q0 -.4 3.6 -3.8Z' if grin else 'M-3 -3.6Q0 -1.2 3 -3.6'
    s += f'<path d="{mouth}" fill="{"#7a2a2a" if grin else "none"}" stroke="{I}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>'
    return s

def hand(p, x, y, r=5.6):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#{p}-face)" stroke="{I}" stroke-width="1.6"/><circle cx="{x-1.6}" cy="{y-1.8}" r="1.6" fill="#fff" opacity=".4"/>'

def rivets(xs, y, p):
    return ''.join(f'<circle cx="{x}" cy="{y}" r="1.4" fill="url(#{p}-gold)" stroke="{I}" stroke-width=".7"/>' for x in xs)


# ---------------------------------------------------------------- Bulwark ----
def bulwark():
    """Heavy tank: wide plate body, flat-topped great helm with a face window, big pauldrons,
    a tall tower shield and a war hammer."""
    p = 'bw'
    s = grads(p) + ground(36)
    # hammer behind the right side
    s += mark('weapon') + (f'<g transform="translate(31 20) rotate(14)"><rect x="-2.2" y="-40" width="4.4" height="48" rx="1.5" fill="url(#{p}-wood)" {SW}/>'
          f'<rect x="-10" y="-50" width="20" height="12" rx="2.5" fill="url(#{p}-plate)" {SW}/><path d="M-10 -44H10" stroke="#8794a6" stroke-width="1"/>'
          f'<rect x="-3" y="-52" width="6" height="16" rx="1.5" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.2"/></g>')
    s += mark('body') + legs(p, -20, 5, 15)
    # plate body
    s += f'<path d="M-25 2H25L29 44Q29 48 25 48H-25Q-29 48 -29 44Z" fill="url(#{p}-plate)" {SW}/>'
    s += f'<path d="M-25 22H25" stroke="#8794a6" stroke-width="1.2"/><path d="M-27 33H27" stroke="#8794a6" stroke-width="1.2"/>'
    s += f'<path d="M-20 4V44M20 4V44" stroke="#fff" stroke-width=".8" opacity=".5"/>'
    s += f'<rect x="-27" y="38" width="54" height="7" fill="url(#{p}-tun)" stroke="{I}" stroke-width="1.4"/>' + rivets((-18, -6, 6, 18), 41.5, p)
    # head: flat-topped great helm, open face
    s += f'<path d="M-31 -18Q-31 -52 0 -54Q31 -52 31 -18V2Q31 8 24 8H-24Q-31 8 -31 2Z" fill="url(#{p}-steel)" {SW}/>'
    s += f'<path d="M-30 -42H30" stroke="#8794a6" stroke-width="1.4"/><path d="M-27 -46H27" stroke="#fff" stroke-width=".8" opacity=".6"/>'
    s += f'<rect x="-33" y="-40" width="66" height="8" rx="3" fill="url(#{p}-tun)" {SW}/>' + rivets((-22, -11, 0, 11, 22), -36, p)
    s += '<ellipse cx="-14" cy="-48" rx="7" ry="2.6" fill="#fff" opacity=".8" transform="rotate(-10 -14 -48)"/>'
    s += face(p, brows='#5a3a2a')
    # cheek guards
    s += f'<path d="M-31 -24H-21V2Q-21 6 -25 6H-31Z" fill="url(#{p}-plate)" {SW}/><path d="M31 -24H21V2Q21 6 25 6H31Z" fill="url(#{p}-plate)" {SW}/>'
    s += ''.join(f'<circle cx="{x}" cy="{y}" r="1" fill="#5d6878"/>' for x, y in ((-26, -18), (-26, -2), (26, -18), (26, -2)))
    # pauldrons
    for sx in (-1, 1):
        s += f'<path d="M{sx*14} 6Q{sx*32} -2 {sx*36} 14Q{sx*26} 18 {sx*14} 14Z" fill="url(#{p}-plate)" {SW}/>'
        s += f'<path d="M{sx*18} 10Q{sx*30} 5 {sx*33} 14" stroke="#8794a6" stroke-width="1" fill="none"/>'
    s += mark('weapon') + arm(18, 8, 31, 22, '#c9d3de') + hand(p, 31, 22)
    # tower shield, hand behind it
    s += mark('off') + arm(-18, 8, -18, 22, '#c9d3de') + hand(p, -18, 22)
    s += f'<rect x="-56" y="-6" width="38" height="60" rx="6" fill="url(#{p}-rim)" {SW}/>'
    s += f'<rect x="-52" y="-2" width="30" height="52" rx="4" fill="url(#{p}-blue)" stroke="{I}" stroke-width="1"/>'
    s += f'<path d="M-37 0V48M-50 24H-24" stroke="url(#{p}-gold)" stroke-width="2.4"/>'
    s += f'<circle cx="-37" cy="24" r="6.5" fill="url(#{p}-steel)" {SW}/><circle cx="-37" cy="24" r="2.2" fill="url(#{p}-gold)" stroke="{I}" stroke-width=".8"/>'
    s += ''.join(f'<circle cx="{x}" cy="{y}" r="1" fill="#5d6878"/>' for x, y in ((-53, -3), (-21, -3), (-53, 51), (-21, 51)))
    s += '<path d="M-52 0Q-45 -2 -38 -1.5" stroke="#fff" stroke-width="1.4" fill="none" opacity=".8" stroke-linecap="round"/>'
    return s


# ----------------------------------------------------------------- Squire ----
def squire():
    """The young one: a smaller chibi with hair showing under a kettle hat, a quilted
    gambeson, a wooden buckler and a wooden practice sword."""
    p = 'sq'
    s = grads(p) + ground(26)
    body = ''
    # practice sword (wood)
    body += mark('weapon') + (f'<g transform="translate(27 23) rotate(20)"><rect x="-2" y="-5" width="4" height="10" fill="url(#{p}-wood)" stroke="{I}" stroke-width="1.3"/>'
             f'<path d="M-3.4 -5V-36L0 -41L3.4 -36V-5Z" fill="#d7b27c" {SW}/><path d="M0 -38V-7" stroke="#a37a46" stroke-width="1"/>'
             f'<rect x="-8" y="-8" width="16" height="4" rx="1.5" fill="url(#{p}-wood)" stroke="{I}" stroke-width="1.3"/></g>')
    body += mark('body') + legs(p, -15, 3, 12, '#6b4a2b', '#8a6440')
    # gambeson
    body += f'<path d="M-19 4H19L23 42Q23 45 20 45H-20Q-23 45 -23 42Z" fill="url(#{p}-tun)" {SW}/>'
    body += ''.join(f'<path d="M{x} 6Q{x*1.1:.1f} 25 {x*1.15:.1f} 43" stroke="#1c4a84" stroke-width="1" fill="none" opacity=".7"/>' for x in (-11, -4, 4, 11))
    body += '<path d="M-21 18H21M-22 30H22" stroke="#1c4a84" stroke-width="1" opacity=".55"/>'
    body += f'<rect x="-22" y="33" width="44" height="5" fill="#8a6440" stroke="{I}" stroke-width="1.3"/><rect x="-3" y="32" width="6" height="7" rx="1" fill="#c9d3de" stroke="{I}" stroke-width="1.1"/>'
    # head: hair + kettle hat
    body += f'<circle cy="-20" r="27" fill="#7a4a2a" {SW}/>'
    body += face(p, freckles=True, brows='#6b3e22', grin=True)
    body += f'<path d="M-20 -20Q-22 -30 -14 -32Q-10 -24 -4 -27Q2 -22 8 -27Q12 -24 16 -30Q22 -28 20 -20Z" fill="#8a5632" stroke="{I}" stroke-width="1.4"/>'
    body += f'<ellipse cy="-33" rx="36" ry="7" fill="url(#{p}-rim)" {SW}/>'
    body += f'<path d="M-22 -34Q-22 -58 0 -58Q22 -58 22 -34Z" fill="url(#{p}-steel)" {SW}/>'
    body += '<path d="M0 -58V-35" stroke="#8794a6" stroke-width="1.4"/><ellipse cx="-10" cy="-48" rx="5.5" ry="2.6" fill="#fff" opacity=".85" transform="rotate(-25 -10 -48)"/>'
    body += f'<path d="M-30 -32Q0 -26 30 -32" stroke="#fff" stroke-width=".9" fill="none" opacity=".6"/>'
    body += mark('weapon') + arm(15, 8, 27, 23) + hand(p, 27, 23, 5.2)
    # buckler (wood, round) with hand behind
    body += mark('off') + arm(-15, 8, -18, 20) + hand(p, -18, 20, 5.2)
    body += f'<circle cx="-28" cy="22" r="14" fill="url(#{p}-wood)" {SW}/><circle cx="-28" cy="22" r="10.5" fill="none" stroke="#5a3820" stroke-width="1.2"/>'
    body += f'<circle cx="-28" cy="22" r="4.5" fill="url(#{p}-steel)" stroke="{I}" stroke-width="1.3"/>'
    body += '<path d="M-38 16Q-33 10 -26 9" stroke="#fff" stroke-width="1.2" fill="none" opacity=".45" stroke-linecap="round"/>'
    return s + mark('wrap') + f'<g transform="translate(0 7) scale(.88)">{body}</g>'


# ----------------------------------------------------------------- Knight ----
def knight():
    """The squire grown up: a raised visor and a blue plume, a cape, a gold-
    trimmed breastplate, a gold shield and a longsword held high."""
    p = 'kn'
    s = grads(p) + ground(33)
    # cape behind
    s += mark('back') + f'<path d="M-22 2Q-34 30 -30 52H30Q34 30 22 2Z" fill="#1f4f8f" {SW}/><path d="M-12 8Q-18 30 -16 50M12 8Q18 30 16 50" stroke="#163a6c" stroke-width="1.4" fill="none"/>'
    # plume
    s += mark('body') + f'<path d="M4 -50Q10 -74 34 -66Q20 -60 16 -48Z" fill="url(#{p}-bplume)" {SW}/>'
    s += '<path d="M8 -53Q14 -65 27 -65M10 -50Q16 -60 26 -62" stroke="#1d4f8f" stroke-width=".8" fill="none" opacity=".6"/>'
    # longsword raised
    s += mark('weapon') + (f'<g transform="translate(30 20) rotate(8)"><rect x="-2" y="-6" width="4" height="12" fill="#5a3c22" stroke="{I}" stroke-width="1.3"/>'
          f'<path d="M-4 -6V-58L0 -66L4 -58V-6Z" fill="url(#{p}-bl)" stroke="{I}" stroke-width="1.5"/><path d="M0 -60V-8" stroke="#8b97a7" stroke-width="1"/>'
          f'<path d="M-12 -10Q0 -5 12 -10V-5Q0 0 -12 -5Z" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.3"/>'
          f'<circle cy="9" r="3.4" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.2"/><circle cy="9" r="1.4" fill="#2a6fc2"/></g>')
    s += mark('body') + legs(p, -17, 4, 13, '#c9d3de', '#e6ebf1')
    # breastplate over tunic skirt
    s += f'<path d="M-22 30H22L25 44Q25 47 22 47H-22Q-25 47 -25 44Z" fill="url(#{p}-tun)" {SW}/>'
    s += '<path d="M-23.5 43.5H23.5" stroke="url(#kn-gold)" stroke-width="2.6"/>'
    s += f'<path d="M-20 3H20L22 30Q0 36 -22 30Z" fill="url(#{p}-plate)" {SW}/>'
    s += f'<path d="M0 5V31" stroke="#8794a6" stroke-width="1.2"/><path d="M-18 6Q0 12 18 6" stroke="url(#{p}-gold)" stroke-width="2" fill="none"/>'
    s += f'<path d="M-21 28Q0 34 21 28" stroke="url(#{p}-gold)" stroke-width="2" fill="none"/>'
    # helmet with raised visor (the crown comes with Mastery)
    s += f'<circle cy="-22" r="30" fill="url(#{p}-steel)" {SW}/>'
    s += '<path d="M0 -52V-38" stroke="#8794a6" stroke-width="1.6"/><ellipse cx="-13" cy="-41" rx="8.5" ry="4" fill="#fff" opacity=".85" transform="rotate(-28 -13 -41)"/>'
    s += face(p)
    s += f'<path d="M-26 -27Q0 -40 26 -27L24 -21Q0 -32 -24 -21Z" fill="url(#{p}-plate)" {SW}/>'
    s += '<path d="M-14 -27H-6M6 -27H14" stroke="#5d6878" stroke-width="1.6" stroke-linecap="round"/>'
    s += mark('weapon') + arm(16, 8, 30, 22, '#c9d3de') + hand(p, 30, 22)
    # gold shield with blue cross, hand behind
    s += mark('off') + arm(-16, 8, -19, 20, '#c9d3de') + hand(p, -19, 20)
    sh = 'M-50 2H-12V24Q-14 42 -31 50Q-48 42 -50 24Z'
    s += f'<path d="{sh}" fill="url(#{p}-gold)" {SW}/>'
    s += f'<path d="M-47 5H-15V24Q-17 39 -31 46.5Q-45 39 -47 24Z" fill="#f4f7fb" stroke="{I}" stroke-width="1"/>'
    s += f'<path d="M-33.5 9H-28.5V18H-19.5V23H-28.5V41H-33.5V23H-42.5V18H-33.5Z" fill="url(#{p}-blue)" stroke="{I}" stroke-width="1"/>'
    s += '<path d="M-46 4Q-40 3 -34 3.5" stroke="#fff" stroke-width="1.4" fill="none" opacity=".8" stroke-linecap="round"/>'
    return s


# --------------------------------------------------------------- Sentinel ----
def sentinel():
    """A walking watchtower: a turret helm with battlements, stone-grey armour laid like
    bricks, and a polished mirror shield ringed with spikes (Retaliate sends blows back)."""
    p = 'se'
    s = grads(p) + ground(32)
    s += legs(p, -18, 5, 13, '#5d6878', '#7c8596')
    # brick body
    s += f'<path d="M-23 2H23V46H-23Z" fill="url(#{p}-stone)" {SW}/>'
    for row, y in enumerate((12, 22, 32)):
        s += f'<path d="M-23 {y}H23" stroke="#6c7485" stroke-width="1"/>'
        off = 0 if row % 2 else 8
        s += ''.join(f'<path d="M{x} {y-10}V{y}" stroke="#6c7485" stroke-width="1"/>' for x in range(-15 + off, 23, 16))
    s += f'<rect x="-25" y="36" width="50" height="7" fill="url(#{p}-tun)" stroke="{I}" stroke-width="1.4"/>' + rivets((-14, 0, 14), 39.5, p)
    # turret helm: cylinder with battlements, face in an arch
    s += f'<path d="M-29 -46H-19V-52H-9V-46H-4V-52H4V-46H9V-52H19V-46H29V2Q29 8 23 8H-23Q-29 8 -29 2Z" fill="url(#{p}-stone)" {SW}/>'
    s += '<path d="M-29 -38H29M-29 -30H-21M21 -30H29M-29 -12H-21M21 -12H29" stroke="#6c7485" stroke-width="1"/>'
    s += '<path d="M-24 -46V-38M-8 -46V-38M8 -46V-38M24 -46V-38M-25 -30V-12M25 -30V-12" stroke="#6c7485" stroke-width="1"/>'
    s += f'<rect x="-31" y="-38" width="62" height="7" rx="2" fill="url(#{p}-tun)" {SW}/>' + rivets((-20, -10, 0, 10, 20), -34.5, p)
    s += '<path d="M-27 -45H-21M-7 -45H-5M5 -45H7M21 -45H27" stroke="#fff" stroke-width="1" opacity=".7"/>'
    s += face(p, brows='#4a3a30')
    s += mark('off') + arm(-18, 8, -26, 22, '#aab2bf') + hand(p, -26, 22)
    # mirror shield on the right, ringed with spikes
    cx, cy = 28, 24
    spikes = ''.join(f'<path d="M0 -17L3 -12H-3Z" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1" transform="translate({cx} {cy}) rotate({a})"/>' for a in range(0, 360, 30))
    s += mark('weapon') + arm(18, 8, 22, 22, '#aab2bf') + hand(p, 20, 22)
    s += spikes + f'<circle cx="{cx}" cy="{cy}" r="13" fill="url(#{p}-rim)" {SW}/>'
    s += f'<circle cx="{cx}" cy="{cy}" r="9.5" fill="url(#{p}-steel)" stroke="{I}" stroke-width="1.1"/>'
    s += f'<path d="M{cx-6} {cy-3}Q{cx-3} {cy-8} {cx+3} {cy-7}" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".9"/>'
    s += f'<circle cx="{cx}" cy="{cy}" r="2.4" fill="url(#{p}-gold)" stroke="{I}" stroke-width=".8"/>'
    return s


UNITS = [("Guard", "The Chibi knight", chibi_hd), ("Bulwark", "Tower shield, great helm, war hammer", bulwark),
         ("Squire", "Kettle hat, gambeson, wooden sword", squire), ("Knight", "The Squire grown up: visor, plume, cape", knight),
         ("Sentinel", "Turret helm, brick armour, mirror shield", sentinel)]

if __name__ == '__main__':
    shade = [softv(f'd{i}', -14, -10, '#2a2060', .26, blur=2.2) for i in range(len(UNITS))]
    syms = ''.join(f'<symbol id="u{i}" viewBox="-66 -70 132 132" overflow="visible">{shade[i](fn())}</symbol>' for i, (_, _, fn) in enumerate(UNITS))
    W, H = 1500, 780
    cells = ''
    for i, (n, h, _) in enumerate(UNITS):
        x = 30 + i * 292
        cells += (f'<rect x="{x}" y="110" width="272" height="640" rx="18" fill="#1b2030" stroke="#333b52"/>'
                  f'<use href="#u{i}" x="{x+6}" y="120" width="260" height="260"/>'
                  f'<text x="{x+18}" y="410" font-size="24" font-weight="800">{n}</text>'
                  f'<text x="{x+18}" y="436" font-size="13" fill="#9ecbf5">{h}</text>'
                  f'<use href="#u{i}" x="{x+20}" y="470" width="128" height="128"/><use href="#u{i}" x="{x+170}" y="510" width="64" height="64"/>'
                  f'<use href="#u{i}" x="{x+40}" y="650" width="44" height="44"/><use href="#u{i}" x="{x+110}" y="656" width="32" height="32"/><use href="#u{i}" x="{x+170}" y="660" width="24" height="24"/>'
                  f'<text x="{x+136}" y="740" text-anchor="middle" font-size="12" fill="#a9b2c8">128 · 64 · 44 · 32 · 24 px</text>')
    row = ''.join(f'<use href="#u{i}" x="{80 + i*90}" y="770" width="64" height="64"/>' for i in range(5))
    html = f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#12151f}}</style></head><body>
<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg" fill="#fff" font-family="system-ui,-apple-system,sans-serif"><defs>{syms}</defs>
<rect width="{W}" height="{H}" fill="#12151f"/>
<text x="40" y="58" font-size="34" font-weight="800">Defense units · Chibi, B6 Feathered</text>
<text x="40" y="90" font-size="18" fill="#9ecbf5">One family: same face, colours and shading; each told apart by its helmet, shield and weapon</text>{cells}</svg></body></html>'''
    open('defense-all.html', 'w').write(html)
