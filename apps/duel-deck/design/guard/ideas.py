# Fifteen more whole-figure Guard designs: 5 cartoony, 5 gritty, 5 in between.
# Same symbol space as the others (viewBox -66 -70 132 132). Every gradient/clip id is
# prefixed per design so the symbols can share one page.
import math

INK = '#1b1630'
BLUE, BLUE_D, BLUE_L = '#3a86d6', '#2a6dbc', '#9ecbf5'
STEEL, STEEL_D = '#c9d3de', '#9aa7b8'
GOLD, WOOD, SKIN, WHITE = '#f5c842', '#6b4a2b', '#f4cda4', '#eef3f8'
# gritty palette
GINK = '#15110e'
MB, MB_D = '#3d5f86', '#26405e'
GSKIN, GSKIN_D = '#c99a78', '#93684f'
IRON, IRON_D, IRON_L = '#80878e', '#50565d', '#a7adb3'
LEATH = '#5a3e2b'


def S(w=2.4, ink=INK):
    return f'stroke="{ink}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"'

def shadow(rx=32, op=.3):
    return f'<ellipse cy="57" rx="{rx}" ry="5" fill="#000" opacity="{op}"/>'

def lg(i, stops, x2=0, y2=1):
    st = ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops)
    return f'<linearGradient id="{i}" x1="0" y1="0" x2="{x2}" y2="{y2}">{st}</linearGradient>'

def rg(i, stops, cx=.35, cy=.3, r=.85):
    st = ''.join(f'<stop offset="{o}" stop-color="{c}"' + (f' stop-opacity="{a}"' if a is not None else '') + '/>'
                 for o, c, a in stops)
    return f'<radialGradient id="{i}" cx="{cx}" cy="{cy}" r="{r}">{st}</radialGradient>'

def clip(i, shape):
    return f'<clipPath id="{i}">{shape}</clipPath>'

def hatch(cid, x0, y0, x1, y1, step=3, color='#000', w=.8, op=.35):
    h = y1 - y0
    d = ''.join(f'M{x:.1f} {y0}L{x - h:.1f} {y1}' for x in frange(x0, x1 + h, step))
    return f'<path d="{d}" stroke="{color}" stroke-width="{w}" opacity="{op}" clip-path="url(#{cid})"/>'

def frange(a, b, s):
    x = a
    while x <= b:
        yield x
        x += s

def blade_up(x, y, rot, L, w=3.5, blade=WHITE, edge='#b9c3cf', guard=GOLD, grip=WOOD, ink=INK, sw=1.8, gw=9):
    return (f'<g transform="translate({x} {y}) rotate({rot})">'
            f'<rect x="-2" y="-6" width="4" height="12" fill="{grip}" {S(sw*.85, ink)}/>'
            f'<path d="M-{w} -6V-{L}L0 -{L+7}L{w} -{L}V-6Z" fill="{blade}" {S(sw, ink)}/>'
            f'<path d="M0 -{L+5}L{w} -{L}V-6H0Z" fill="{edge}"/>'
            f'<rect x="-{gw}" y="-9" width="{gw*2}" height="4.5" rx="2" fill="{guard}" {S(sw*.85, ink)}/>'
            f'<circle cy="8" r="3" fill="{guard}" {S(sw*.75, ink)}/></g>')

def cartoon_eyes(dx, y, r=7.5, p=3.8, look=0):
    out = ''
    for x in (-dx, dx):
        out += (f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" {S(2)}/>'
                f'<circle cx="{x+look}" cy="{y+.5}" r="{p}" fill="{INK}"/>'
                f'<circle cx="{x+look+p*.35}" cy="{y-p*.35}" r="{p*.35}" fill="#fff"/>')
    return out

def blush(dx, y, rx=3.6):
    return ''.join(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{rx*.55}" fill="#f28b8b" opacity=".7"/>' for x in (-dx, dx))

def mirror(d):
    """mirror a path made of M/L/Q/H/V/Z with absolute coords around x=0 (simple tokens only)"""
    out, toks, i = [], d.replace(',', ' ').split(), 0
    import re
    toks = re.findall(r'[MLQCHVZA]|-?\d+\.?\d*', d)
    cmd = None; k = 0
    for t in toks:
        if t.isalpha():
            cmd = t; k = 0; out.append(t); continue
        v = float(t)
        if cmd in 'MLQC' and k % 2 == 0: v = -v
        if cmd == 'H': v = -v
        out.append(f'{v:g}'); k += 1
    return ' '.join(out)


# ---------------------------------------------------------------- cartoony ----
def living_shield():
    sh = 'M-34 -40H34V-4Q31 26 0 44Q-31 26 -34 -4Z'
    s = shadow(30)
    for x in (-10, 10):
        s += f'<rect x="{x-4.5}" y="24" width="9" height="24" fill="#2a3550" {S()}/>'
        s += f'<ellipse cx="{x + (3 if x > 0 else -3)}" cy="50" rx="9" ry="5" fill="#1f2840" {S()}/>'
    s += f'<path d="M-30 -2L-45 10M30 -6L42 8" stroke="{INK}" stroke-width="9" stroke-linecap="round"/>'
    s += f'<path d="M-30 -2L-45 10M30 -6L42 8" stroke="{BLUE_D}" stroke-width="5.5" stroke-linecap="round"/>'
    s += blade_up(42, 8, 14, 40)
    s += f'<path d="M-2 -56Q10 -73 27 -64Q14 -61 10 -52Z" fill="#e2473b" {S()}/>'
    s += f'<path d="M-18 -37Q-18 -60 0 -60Q18 -60 18 -37Z" fill="{STEEL}" {S()}/>'
    s += '<ellipse cx="-7" cy="-52" rx="6" ry="2.6" fill="#fff" opacity=".75" transform="rotate(-20 -7 -52)"/>'
    s += f'<path d="{sh}" fill="{BLUE}"/><path d="M0 -40H34V-4Q31 26 0 44Z" fill="{BLUE_D}"/>'
    s += f'<path d="M-28 -34H28V-4Q25 21 0 37Q-25 21 -28 -4Z" fill="none" stroke="{GOLD}" stroke-width="2.6"/>'
    s += f'<path d="{sh}" fill="none" {S()}/>'
    s += '<path d="M-28 -30Q-20 -36 -6 -35" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/>'
    s += cartoon_eyes(11, -14, 8, 4)
    s += f'<path d="M-9 3Q0 12 9 3Z" fill="#7a2a3a" {S(2)}/>' + blush(19, 0)
    s += f'<path d="M0 20L2.6 25.4L8.5 26L4 30L5.3 36L0 33L-5.3 36L-4 30L-8.5 26L-2.6 25.4Z" fill="{GOLD}" {S(1.4)}/>'
    s += f'<circle cx="-45" cy="10" r="5.5" fill="{STEEL}" {S(2)}/><circle cx="42" cy="8" r="5.5" fill="{STEEL}" {S(2)}/>'
    return s

def bulldog():
    TAN, TAN_D, MUZ = '#d9a66b', '#b9844c', '#f3dcb8'
    s = shadow(32)
    for x in (-13, 13):
        s += f'<rect x="{x-6}" y="30" width="12" height="18" fill="{TAN}" {S()}/>'
        s += f'<ellipse cx="{x}" cy="50" rx="10" ry="5.5" fill="{TAN}" {S()}/>'
        s += f'<path d="M{x-3} 48V53M{x+3} 48V53" stroke="{TAN_D}" stroke-width="1.6"/>'
    s += f'<path d="M-24 0Q-27 28 -20 38H20Q27 28 24 0Q0 -6 -24 0Z" fill="{STEEL}" {S()}/>'
    s += f'<path d="M0 -3Q14 -3 24 0Q27 28 20 38H0Z" fill="{STEEL_D}" opacity=".7"/>'
    s += f'<path d="M0 -3V37" stroke="#fff" stroke-width="1.6" opacity=".6"/>'
    s += f'<rect x="-23" y="30" width="46" height="6" fill="{WOOD}" {S(1.8)}/>'
    s += blade_up(32, 18, 14, 38) + f'<circle cx="32" cy="18" r="6" fill="{TAN}" {S(2)}/>'
    for x in (-16, -6, 4, 14):
        s += f'<path d="M{x-3} 2L{x} 8L{x+3} 2Z" fill="{STEEL}" {S(1.4)}/>'
    s += f'<rect x="-22" y="-6" width="44" height="8" rx="4" fill="{BLUE}" {S()}/>'
    ear = 'M-21 -42Q-38 -48 -35 -28Q-28 -28 -19 -34Z'
    s += f'<path d="{ear}" fill="{TAN_D}" {S()}/><path d="{mirror(ear)}" fill="{TAN_D}" {S()}/>'
    s += f'<path d="M-29 -26Q-31 -51 0 -51Q31 -51 29 -26Q29 -5 0 -3Q-29 -5 -29 -26Z" fill="{TAN}" {S()}/>'
    s += f'<path d="M-6 -44Q0 -46 6 -44M-4 -40Q0 -41 4 -40" stroke="{TAN_D}" stroke-width="1.8" fill="none" stroke-linecap="round"/>'
    s += f'<ellipse cy="-15" rx="18" ry="10.5" fill="{MUZ}" {S(1.8)}/>'
    s += f'<path d="M-11 -11Q0 -6 11 -11" fill="none" {S(1.8)}/>'
    for x in (-6, 6):
        s += f'<path d="M{x-2.2} -10L{x} -15L{x+2.2} -10Z" fill="#fff" {S(1.2)}/>'
    s += f'<ellipse cy="-22" rx="6" ry="4" fill="{INK}"/><ellipse cx="-1.5" cy="-23.5" rx="2" ry="1" fill="#fff" opacity=".7"/>'
    for x in (-11, 11):
        s += f'<circle cx="{x}" cy="-32" r="4" fill="{INK}"/><circle cx="{x+1.3}" cy="-33.4" r="1.3" fill="#fff"/>'
    s += f'<path d="M-18 -39L-6 -36M18 -39L6 -36" stroke="{INK}" stroke-width="3.2" stroke-linecap="round"/>'
    s += f'<circle cx="-32" cy="20" r="19" fill="{STEEL}" {S()}/><circle cx="-32" cy="20" r="15" fill="{BLUE}"/>'
    s += '<path d="M-32 5A15 15 0 0 1 -32 35Z" fill="#2a6dbc"/>'
    s += f'<circle cx="-32" cy="20" r="15" fill="none" {S(1.6)}/><circle cx="-32" cy="20" r="5" fill="{STEEL}" {S(1.6)}/>'
    return s

def toy_soldier():
    WD, RED, NAVY = '#efc08c', '#d8433a', '#1e2f55'
    s = f'<ellipse cy="54" rx="28" ry="7" fill="#5a3e24" {S()}/><ellipse cy="51" rx="28" ry="6" fill="#8a603a" {S(1.8)}/>'
    s += '<path d="M-18 51Q0 48 18 51M-10 53Q4 51 14 53" stroke="#6b4a2b" stroke-width="1" fill="none"/>'
    for x in (-13, 2):
        s += f'<rect x="{x}" y="16" width="11" height="28" fill="{WHITE}" {S()}/>'
        s += f'<rect x="{x-1}" y="40" width="13" height="10" rx="2" fill="#1b1d26" {S()}/>'
        s += f'<path d="M{x+2} 42V47" stroke="#fff" stroke-width="1.4" opacity=".5"/>'
    for x in (-27, 19):
        s += f'<rect x="{x}" y="-14" width="8" height="24" rx="4" fill="{BLUE}" {S()}/>'
    s += f'<rect x="-19" y="-16" width="38" height="34" rx="5" fill="{BLUE}" {S()}/>'
    s += f'<rect x="8" y="-14.8" width="9.8" height="31.6" fill="{BLUE_D}"/>'
    s += f'<path d="M-17 -14L17 12M17 -14L-17 12" stroke="{WHITE}" stroke-width="4.5"/>'
    s += f'<rect x="-19" y="10" width="38" height="6" fill="#1b1d26"/><circle cy="-1" r="3.6" fill="{GOLD}" {S(1.4)}/>'
    s += f'<rect x="-19" y="-16" width="38" height="34" rx="5" fill="none" {S()}/>'
    for x in (-20, 20):
        s += f'<ellipse cx="{x}" cy="-14" rx="7" ry="4" fill="{GOLD}" {S(1.6)}/>'
    s += blade_up(23, 8, 10, 32) + f'<circle cx="23" cy="8" r="5" fill="#fff" {S(2)}/>'
    s += f'<rect x="-14" y="-42" width="28" height="27" rx="6" fill="{WD}" {S()}/>'
    s += f'<rect x="-11" y="-26" width="22" height="10" rx="3" fill="{WD}" {S(1.6)}/>'
    s += f'<rect x="-6" y="-24" width="12" height="3.5" fill="#fff" {S(1)}/>'
    s += f'<path d="M-11 -27Q-5 -32 0 -28.5Q5 -32 11 -27Q5 -25 0 -26.5Q-5 -25 -11 -27Z" fill="{INK}"/>'
    for x in (-6, 6):
        s += f'<circle cx="{x}" cy="-34" r="2.6" fill="{INK}"/><circle cx="{x+.9}" cy="-35" r=".9" fill="#fff"/>'
        s += f'<circle cx="{x*1.75}" cy="-29" r="3" fill="{RED}" opacity=".8"/>'
    s += f'<rect x="-15" y="-64" width="30" height="24" rx="3" fill="{NAVY}" {S()}/>'
    s += '<rect x="-12" y="-62" width="4" height="20" fill="#fff" opacity=".25"/>'
    s += f'<path d="M-17 -42H17L15 -38H-15Z" fill="{INK}"/>'
    s += f'<circle cy="-52" r="6" fill="{GOLD}" {S(1.4)}/><path d="M0 -56L1.2 -53H4L1.8 -51L2.6 -48L0 -49.8L-2.6 -48L-1.8 -51L-4 -53H-1.2Z" fill="#b8892a"/>'
    s += f'<ellipse cy="-67" rx="5" ry="6" fill="{RED}" {S(1.8)}/>'
    s += f'<circle cx="-30" cy="6" r="12" fill="{BLUE}" {S()}/><circle cx="-30" cy="6" r="9" fill="none" stroke="{GOLD}" stroke-width="2"/>'
    s += f'<circle cx="-30" cy="6" r="3" fill="{GOLD}" {S(1.2)}/>'
    return s

def snowman():
    SNOW, SNOW_D = '#f4f8fc', '#cddbea'
    s = '<defs>' + clip('sm-b', '<circle cy="30" r="25"/>') + clip('sm-h', '<circle cy="-14" r="19"/>') + '</defs>'
    s += shadow(30)
    s += '<path d="M-18 2L-40 -4M-32 -2L-37 -10M18 2L36 -6M30 -3L33 -12" stroke="#6b4a2b" stroke-width="3.2" stroke-linecap="round" fill="none"/>'
    s += f'<circle cy="30" r="25" fill="{SNOW}"/><circle cx="8" cy="34" r="24" fill="{SNOW_D}" clip-path="url(#sm-b)"/>'
    s += f'<circle cx="-2" cy="28" r="21" fill="{SNOW}" clip-path="url(#sm-b)"/><circle cy="30" r="25" fill="none" {S()}/>'
    s += f'<circle cy="22" r="3" fill="{INK}"/><circle cy="34" r="3" fill="{INK}"/>'
    s += f'<g transform="translate(36 -6) rotate(14)"><path d="M-3 0L0 -40L3 0Z" fill="#d8f2ff" stroke="#6aa9cc" stroke-width="1.8" stroke-linejoin="round"/>'
    s += f'<path d="M0 -38L3 0H0Z" fill="#a9dcf5"/><rect x="-3" y="0" width="6" height="11" rx="1.5" fill="{BLUE}" {S(1.6)}/>'
    s += f'<rect x="-7" y="-2" width="14" height="4" rx="2" fill="{STEEL}" {S(1.4)}/></g>'
    s += f'<circle cy="-14" r="19" fill="{SNOW}"/><circle cx="7" cy="-11" r="18" fill="{SNOW_D}" clip-path="url(#sm-h)"/>'
    s += f'<circle cx="-2" cy="-15" r="16" fill="{SNOW}" clip-path="url(#sm-h)"/><circle cy="-14" r="19" fill="none" {S()}/>'
    s += f'<path d="M-18 -1Q0 7 18 -1V6Q0 14 -18 6Z" fill="{BLUE}" {S()}/>'
    s += f'<path d="M7 6L13 24H5L2 8Z" fill="{BLUE}" {S()}/><path d="M6 13H11M7 18H12" stroke="#fff" stroke-width="1.6"/>'
    s += f'<path d="M-15 -28L-12 -52H12L15 -28Z" fill="{BLUE}" {S()}/><path d="M4 -52H12L15 -28H6Z" fill="{BLUE_D}"/>'
    s += f'<path d="M-15 -28L-12 -52H12L15 -28Z" fill="none" {S()}/>'
    s += f'<rect x="-17" y="-31" width="34" height="5" rx="2" fill="{BLUE_D}" {S(1.8)}/>'
    s += '<path d="M-9 -48V-34" stroke="#fff" stroke-width="2.4" opacity=".55" stroke-linecap="round"/>'
    for x in (-6, 6):
        s += f'<circle cx="{x}" cy="-17" r="3" fill="{INK}"/><circle cx="{x+1}" cy="-18" r="1" fill="#fff"/>'
    s += f'<path d="M0 -13L17 -10.5L0 -8Z" fill="#f08a2b" {S(1.4)}/>'
    for x, y in ((-8, -6), (-4, -3.5), (0, -2.8), (4, -3.5)):
        s += f'<circle cx="{x}" cy="{y}" r="1.5" fill="{INK}"/>'
    s += f'<circle cx="-42" cy="4" r="14" fill="{STEEL}" {S()}/><circle cx="-42" cy="4" r="10" fill="none" stroke="{STEEL_D}" stroke-width="1.6"/>'
    s += f'<path d="M-50 -2Q-46 -7 -40 -7" stroke="#fff" stroke-width="2" fill="none" opacity=".7" stroke-linecap="round"/>'
    s += f'<circle cx="-42" cy="4" r="3.5" fill="{INK}"/>'
    return s

def robot():
    G, GL, GD, DARK, CY = '#8f9bab', '#b7c1cf', '#5d6878', '#1d2330', '#6fe3ff'
    s = shadow(32)
    for x in (-16, 7):
        s += f'<rect x="{x}" y="30" width="9" height="18" fill="{GD}" {S()}/>'
        s += f'<rect x="{x-4}" y="46" width="17" height="7" rx="3" fill="{G}" {S()}/>'
    s += f'<path d="M-29 4L-44 4" stroke="{INK}" stroke-width="10" stroke-linecap="round"/><path d="M-29 4L-44 4" stroke="{G}" stroke-width="6.5" stroke-linecap="round"/>'
    s += f'<rect x="-24" y="-8" width="48" height="40" rx="8" fill="{G}" {S()}/>'
    s += f'<path d="M12 -7H16Q23 -7 23 0V24Q23 31 16 31H12Z" fill="{GD}" opacity=".55"/>'
    s += f'<rect x="-18" y="16" width="36" height="10" rx="3" fill="{BLUE}" {S(1.6)}/>'
    s += f'<circle cy="4" r="9" fill="{CY}" opacity=".25"/><circle cy="4" r="6" fill="{DARK}" {S(1.6)}/><circle cy="4" r="3.4" fill="{CY}"/>'
    for x, y in ((-19, -3), (19, -3), (-19, 27), (19, 27)):
        s += f'<circle cx="{x}" cy="{y}" r="1.4" fill="{GD}"/>'
    s += f'<rect x="-6" y="-14" width="12" height="8" fill="{GD}" {S(1.8)}/>'
    s += f'<path d="M0 -46V-57" stroke="{INK}" stroke-width="2.4"/><circle cy="-60" r="7" fill="{BLUE_L}" opacity=".35"/><circle cy="-60" r="3.6" fill="{BLUE}" {S(1.4)}/>'
    s += f'<rect x="-21" y="-46" width="42" height="34" rx="9" fill="{GL}" {S()}/>'
    s += f'<path d="M10 -45H12Q20 -45 20 -37V-21Q20 -13 12 -13H10Z" fill="{G}" opacity=".7"/>'
    s += f'<circle cx="-21" cy="-29" r="4" fill="{GD}" {S(1.6)}/><circle cx="21" cy="-29" r="4" fill="{GD}" {S(1.6)}/>'
    s += f'<rect x="-16" y="-38" width="32" height="15" rx="6" fill="{DARK}" {S(1.6)}/>'
    s += f'<ellipse cy="-30.5" rx="12" ry="6" fill="{CY}" opacity=".25"/><ellipse cy="-30.5" rx="7" ry="4" fill="{CY}"/><ellipse cy="-31" rx="3" ry="1.6" fill="#fff"/>'
    s += '<path d="M-15 -42Q-10 -45 -2 -44" stroke="#fff" stroke-width="2" fill="none" opacity=".7" stroke-linecap="round"/>'
    s += f'<path d="M-54 -14L-40 -22L-30 -8V20L-40 34L-54 26Z" fill="{CY}" opacity=".12" stroke="{CY}" stroke-width="7" stroke-linejoin="round" stroke-opacity=".18"/>'
    s += f'<path d="M-54 -14L-40 -22L-30 -8V20L-40 34L-54 26Z" fill="{BLUE_L}" fill-opacity=".3" stroke="{CY}" stroke-width="2.2" stroke-linejoin="round"/>'
    s += f'<path d="M-47 -10L-38 -14L-33 -4M-47 22L-38 28L-33 18" stroke="{CY}" stroke-width="1.2" fill="none" opacity=".7"/>'
    s += f'<circle cx="-44" cy="4" r="5" fill="{GD}" {S(1.8)}/>'
    s += f'<rect x="24" y="-4" width="10" height="22" rx="5" fill="{G}" {S()}/>'
    s += (f'<g transform="rotate(10 29 18)"><rect x="23" y="-40" width="12" height="56" rx="6" fill="{CY}" opacity=".28"/>'
          f'<rect x="26" y="-37" width="6" height="51" rx="3" fill="{CY}"/><rect x="28.2" y="-34" width="1.6" height="46" fill="#fff"/>'
          f'<rect x="25" y="14" width="8" height="12" rx="2" fill="{GD}" {S(1.8)}/></g>')
    return s


# ------------------------------------------------------------------ gritty ----
def veteran():
    MAIL, WOODG = '#6f757c', '#6b5238'
    face = 'M-13 -42Q-14 -22 -8 -18Q0 -14 8 -18Q14 -22 13 -42Z'
    coat = 'M-18 -16H18L21 34L16 38L11 34L6 39L1 34L-4 38L-9 34L-14 39L-21 34Z'
    s = ('<defs>'
         '<pattern id="vt-mail" width="4" height="3" patternUnits="userSpaceOnUse"><path d="M0 3Q2 0 4 3" fill="none" stroke="#3e4247" stroke-width=".9"/></pattern>'
         '<pattern id="vt-stub" width="2.4" height="2.4" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.2" r=".45" fill="#4a3226"/></pattern>'
         + clip('vt-coat', f'<path d="{coat}"/>') + clip('vt-face', f'<path d="{face}"/>')
         + clip('vt-sh', '<circle cx="-26" cy="10" r="24"/>') + '</defs>')
    s += shadow(34, .45)
    for sgn in (-1, 1):
        s += f'<path d="M{sgn*16} 30L{sgn*14} 48H{sgn*4}L{sgn*5} 30Z" fill="#2b2a2e" {S(2.2, GINK)}/>'
        s += f'<path d="M{sgn*17} 46H{sgn*3}L{sgn*2} 54H{sgn*19}Z" fill="{LEATH}" {S(2.2, GINK)}/>'
    s += f'<path d="M-24 -16Q-28 10 -24 34H24Q28 10 24 -16Z" fill="{MAIL}" {S(2.2, GINK)}/>'
    s += '<path d="M-24 -16Q-28 10 -24 34H24Q28 10 24 -16Z" fill="url(#vt-mail)"/>'
    s += f'<path d="{coat}" fill="{MB}" {S(2.2, GINK)}/>'
    s += f'<g clip-path="url(#vt-coat)"><ellipse cx="-8" cy="24" rx="9" ry="6" fill="{MB_D}" opacity=".7"/><ellipse cx="10" cy="4" rx="5" ry="8" fill="{MB_D}" opacity=".5"/>'
    s += f'<rect x="6" y="-16" width="16" height="56" fill="#000" opacity=".25"/></g>'
    s += hatch('vt-coat', 4, -16, 24, 40, 2.6, '#000', .7, .35)
    s += f'<path d="M-6 -16L-7 20M5 -16L6 20" stroke="{MB_D}" stroke-width="1.4"/>'
    s += f'<rect x="-22" y="18" width="44" height="5" fill="{LEATH}" {S(1.6, GINK)}/><rect x="-3" y="17" width="6" height="7" fill="none" stroke="{IRON_L}" stroke-width="1.6"/>'
    s += f'<path d="M21 -12L32 16" stroke="{GINK}" stroke-width="14" stroke-linecap="round"/><path d="M21 -12L32 16" stroke="{MAIL}" stroke-width="10.5" stroke-linecap="round"/>'
    s += (f'<g transform="translate(32 16) rotate(25)"><rect x="-2" y="-6" width="4" height="12" fill="{LEATH}" {S(1.4, GINK)}/>'
          f'<path d="M-3.5 -6V-20L-1.8 -22L-3.5 -24V-38L0 -44L3.5 -38V-29L1.8 -27L3.5 -25V-6Z" fill="#aab0b6" {S(1.6, GINK)}/>'
          f'<path d="M0 -42L3.5 -38V-29L1.8 -27L3.5 -25V-6H0Z" fill="#7d838a"/>'
          f'<rect x="-9" y="-9" width="18" height="4" fill="{IRON_D}" {S(1.4, GINK)}/><circle cy="8" r="3" fill="{IRON_D}" {S(1.2, GINK)}/></g>')
    s += f'<circle cx="32" cy="16" r="5.5" fill="{GSKIN}" {S(1.8, GINK)}/>'
    s += f'<rect x="-7" y="-24" width="14" height="10" fill="{GSKIN_D}" {S(1.8, GINK)}/>'
    s += f'<path d="{face}" fill="{GSKIN}" {S(2.2, GINK)}/>'
    s += f'<g clip-path="url(#vt-face)"><ellipse cy="-21" rx="12" ry="7" fill="url(#vt-stub)"/><rect x="3" y="-44" width="12" height="30" fill="#000" opacity=".22"/></g>'
    s += hatch('vt-face', 5, -44, 14, -16, 2, '#3a2418', .6, .4)
    s += f'<path d="M-11 -36L-2 -34M2 -34L11 -36" stroke="{GINK}" stroke-width="3.4" stroke-linecap="round"/>'
    s += f'<path d="M-9 -32.5L-3.5 -31.8M3.5 -31.8L9 -32.5" stroke="{GINK}" stroke-width="2.4" stroke-linecap="round"/>'
    s += f'<path d="M0 -32L-1.8 -25H2" stroke="{GSKIN_D}" stroke-width="1.6" fill="none" stroke-linecap="round"/>'
    s += f'<path d="M-5 -20.5Q0 -21.5 5 -20.5" stroke="{GINK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>'
    s += '<path d="M5 -39L10 -26" stroke="#8a3e30" stroke-width="1.8" stroke-linecap="round"/><path d="M6 -35.5L8.6 -36.6M7.3 -32L9.9 -33.1M8.6 -28.6L11 -29.7" stroke="#8a3e30" stroke-width="1"/>'
    s += f'<path d="M-15 -40Q-16 -58 0 -58Q16 -58 15 -40Z" fill="{IRON}" {S(2.2, GINK)}/>'
    s += f'<path d="M6 -56Q15 -52 15 -40H6Z" fill="#000" opacity=".25"/>'
    s += f'<path d="M4 -53Q8 -49 6 -45" stroke="{IRON_D}" stroke-width="2" fill="none"/><path d="M3 -53Q6 -50 5 -46" stroke="{IRON_L}" stroke-width="1" fill="none"/>'
    s += '<path d="M-10 -53Q-6 -56 -1 -56" stroke="#fff" stroke-width="2" fill="none" opacity=".5" stroke-linecap="round"/>'
    s += f'<path d="M-16 -42H16V-38H-16Z" fill="{IRON_D}" {S(1.6, GINK)}/><rect x="-2" y="-40" width="4" height="13" fill="{IRON_D}" {S(1.4, GINK)}/>'
    s += f'<circle cx="-26" cy="10" r="27" fill="{WOODG}" {S(2.2, GINK)}/><circle cx="-26" cy="10" r="24" fill="{MB}"/>'
    s += '<g clip-path="url(#vt-sh)">' + ''.join(f'<path d="M{x} -20V40" stroke="{MB_D}" stroke-width="1.2"/>' for x in range(-44, -6, 7))
    s += f'<ellipse cx="-38" cy="20" rx="6" ry="4" fill="{WOODG}"/><ellipse cx="-14" cy="-4" rx="4" ry="2.5" fill="{WOODG}"/><ellipse cx="-30" cy="28" rx="3" ry="2" fill="{WOODG}"/>'
    s += '<rect x="-26" y="-20" width="30" height="60" fill="#000" opacity=".22"/></g>'
    s += hatch('vt-sh', -26, -14, -2, 34, 2.6, '#000', .7, .3)
    s += f'<circle cx="-26" cy="10" r="25.5" fill="none" stroke="{IRON_D}" stroke-width="3.6" stroke-dasharray="30 4 50 3 80"/>'
    s += f'<path d="M-46 -6L-40 0L-43 6L-38 11" stroke="{GINK}" stroke-width="1.6" fill="none"/>'
    s += f'<path d="M-44 -12L-38 -8L-41 -16Z" fill="{GINK}"/>'
    s += f'<circle cx="-26" cy="10" r="7" fill="{IRON}" {S(1.8, GINK)}/><path d="M-30 6Q-27 4 -24 5" stroke="#fff" stroke-width="1.4" fill="none" opacity=".5"/>'
    for a in range(0, 360, 45):
        r = math.radians(a)
        s += f'<circle cx="{-26 + 22.5*math.cos(r):.1f}" cy="{10 + 22.5*math.sin(r):.1f}" r="1.2" fill="{IRON_L}"/>'
    return s

def watchman():
    COAT, COAT_D, COAT_L = '#3b3029', '#251d18', '#56463a'
    pav = 'M-48 -10Q-32 -20 -16 -10V48H-48Z'
    s = ('<defs>' + rg('wm-lamp', [(0, '#ffcf6b', .7), (.5, '#ff9a3a', .18), (1, '#ff9a3a', 0)], .5, .5, .5)
         + clip('wm-pav', f'<path d="{pav}"/>') + clip('wm-coat', '<path d="M-14 -22Q-30 -18 -32 52Q0 58 32 52Q30 -18 14 -22Z"/>') + '</defs>')
    s += shadow(34, .45)
    s += ''.join(f'<ellipse cx="{x}" cy="54" rx="7" ry="4" fill="#1a1512" {S(1.8, GINK)}/>' for x in (-10, 10))
    s += f'<path d="M-14 -22Q-30 -18 -32 52Q0 58 32 52Q30 -18 14 -22Z" fill="{COAT}" {S(2.2, GINK)}/>'
    s += f'<g clip-path="url(#wm-coat)"><rect x="8" y="-30" width="30" height="90" fill="#000" opacity=".3"/>'
    s += f'<path d="M-20 0Q-24 26 -24 54M-10 6Q-12 30 -12 54M14 4Q17 30 20 54" stroke="{COAT_D}" stroke-width="2.4" fill="none"/>'
    s += f'<path d="M-25 -6Q-29 20 -30 50" stroke="{COAT_L}" stroke-width="1.6" fill="none"/></g>'
    s += hatch('wm-coat', 6, -22, 34, 56, 2.6, '#000', .7, .35)
    s += f'<path d="M0 -8V55" stroke="{COAT_D}" stroke-width="2.2"/>'
    s += f'<path d="M-29 14Q0 18 29 14V20Q0 24 -29 20Z" fill="{LEATH}" {S(1.6, GINK)}/>'
    s += f'<path d="M20 -16L31 5" stroke="{GINK}" stroke-width="13" stroke-linecap="round"/><path d="M20 -16L31 5" stroke="{COAT}" stroke-width="9.5" stroke-linecap="round"/>'
    s += (f'<g transform="translate(31 5) rotate(15)"><rect x="-2" y="-6" width="4" height="12" fill="{LEATH}" {S(1.4, GINK)}/>'
          f'<path d="M-3 -6V-30Q-3.5 -40 7 -45Q6 -34 3.5 -26V-6Z" fill="#a3a9ae" {S(1.6, GINK)}/>'
          f'<path d="M0 -6V-34Q1 -40 6 -43Q5 -34 3.5 -26V-6Z" fill="#787e84"/>'
          f'<path d="M-1 -12V-28" stroke="#d7dbe0" stroke-width=".8" opacity=".7"/>'
          f'<rect x="-8" y="-9" width="16" height="4" fill="{IRON_D}" {S(1.4, GINK)}/></g>')
    s += f'<circle cx="31" cy="5" r="5.2" fill="#8a6a52" {S(1.8, GINK)}/>'
    s += f'<path d="M16 20V26" stroke="{IRON_D}" stroke-width="1.6"/>'
    s += f'<circle cx="16" cy="33" r="22" fill="url(#wm-lamp)"/>'
    s += f'<rect x="10" y="25" width="12" height="16" rx="2" fill="{IRON_D}" {S(1.6, GINK)}/><rect x="12.5" y="28" width="7" height="10" fill="#ffd27a"/>'
    s += '<ellipse cx="16" cy="34" rx="1.8" ry="3" fill="#fff6d8"/>'
    s += f'<path d="M-14 -24L-18 -10Q0 -4 18 -10L14 -24Q0 -18 -14 -24Z" fill="{COAT_L}" {S(2, GINK)}/>'
    s += f'<path d="M-10 -40Q-11 -22 0 -18Q11 -22 10 -40Z" fill="#a88a73" {S(2, GINK)}/>'
    s += '<path d="M-11 -41H11V-30Q0 -27 -11 -30Z" fill="#000" opacity=".6"/>'
    s += ''.join(f'<ellipse cx="{x}" cy="-33" rx="3" ry="2" fill="#20170f"/><circle cx="{x}" cy="-33" r="1.2" fill="#e8dcc0"/>' for x in (-4.5, 4.5))
    s += f'<path d="M-7 -28Q-6 -23 -4 -21M7 -28Q6 -23 4 -21" stroke="#6f5646" stroke-width="1.4" fill="none"/><path d="M-3 -22H3" stroke="{GINK}" stroke-width="1.4"/>'
    s += f'<path d="M-14 -40Q-14 -58 0 -58Q14 -58 14 -40Z" fill="{IRON}" {S(2.2, GINK)}/><path d="M5 -57Q14 -54 14 -40H5Z" fill="#000" opacity=".25"/>'
    s += f'<ellipse cy="-40" rx="31" ry="7" fill="{IRON}" {S(2.2, GINK)}/><path d="M-31 -40Q0 -32 31 -40Q0 -30 -31 -40Z" fill="#000" opacity=".35"/>'
    s += ''.join(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{rx*.6}" fill="#7a4a2e" opacity=".75"/>' for x, y, rx in ((-20, -41, 3), (8, -50, 2.4), (22, -39, 2)))
    s += '<path d="M-9 -54Q-5 -57 0 -57" stroke="#fff" stroke-width="1.6" fill="none" opacity=".4"/>'
    s += f'<path d="{pav}" fill="{MB}" {S(2.2, GINK)}/>'
    s += f'<g clip-path="url(#wm-pav)"><rect x="-35" y="-20" width="6" height="70" fill="{MB_D}"/><rect x="-32" y="-20" width="20" height="70" fill="#000" opacity=".22"/>'
    s += '<rect x="-50" y="38" width="40" height="12" fill="#4a3a2c" opacity=".7"/>'
    s += '<path d="M-44 4L-40 -2M-22 26L-18 20M-42 30L-36 33M-20 0L-24 6" stroke="#d9d4c6" stroke-width=".9" opacity=".45"/></g>'
    s += f'<path d="M-37 10V24H-27V10H-29V12H-31V10H-33V12H-35V10Z" fill="#d9d4c6" {S(1.2, GINK)}/><rect x="-33.5" y="18" width="3" height="6" fill="{GINK}"/>'
    s += hatch('wm-pav', -32, -20, -14, 50, 2.6, '#000', .7, .3)
    s += f'<path d="{pav}" fill="none" {S(2.2, GINK)}/>'
    return s

def gladiator():
    T, TD, SAND, BRASS = '#c58e66', '#94603f', '#d8c6a3', '#b48a46'
    sc = 'M-50 -18Q-32 -24 -14 -18V40Q-32 46 -50 40Z'
    s = '<defs>' + clip('gl-sc', f'<path d="{sc}"/>') + clip('gl-t', '<path d="M-18 -16Q-22 0 -18 16H18Q22 0 18 -16Q0 -20 -18 -16Z"/>') + '</defs>'
    s += shadow(34, .45)
    s += f'<rect x="-15" y="30" width="10" height="20" fill="{T}" {S(2, GINK)}/><rect x="5" y="30" width="10" height="20" fill="{T}" {S(2, GINK)}/>'
    s += f'<path d="M-16.5 33H-3.5V49H-16.5Z" fill="{IRON}" {S(1.8, GINK)}/><path d="M-10 34V48" stroke="{IRON_L}" stroke-width="1"/>'
    s += f'<path d="M5 36H15M5 40H15M5 44H15" stroke="{LEATH}" stroke-width="1.6"/>'
    s += ''.join(f'<path d="M{x-7} 49H{x+7}L{x+8} 54H{x-8}Z" fill="{LEATH}" {S(1.8, GINK)}/>' for x in (-10, 10))
    s += f'<path d="M-18 18H18L14 34Q0 38 -14 34Z" fill="{SAND}" {S(2, GINK)}/><ellipse cx="6" cy="28" rx="5" ry="3" fill="#a8966f" opacity=".5"/>'
    s += f'<path d="M-18 -16Q-22 0 -18 16H18Q22 0 18 -16Q0 -20 -18 -16Z" fill="{T}" {S(2.2, GINK)}/>'
    s += f'<g clip-path="url(#gl-t)"><rect x="6" y="-20" width="16" height="40" fill="#000" opacity=".22"/></g>' + hatch('gl-t', 6, -20, 22, 18, 2.4, '#3a2418', .6, .35)
    s += f'<path d="M-14 -6Q-7 -2 -1 -6M1 -6Q7 -2 14 -6M0 -3V13M-6 4H6M-5 9H5" stroke="{TD}" stroke-width="1.4" fill="none"/>'
    s += f'<path d="M-18 -14L18 14" stroke="{GINK}" stroke-width="6.5"/><path d="M-18 -14L18 14" stroke="{LEATH}" stroke-width="4.5"/>'
    s += f'<rect x="-19" y="14" width="38" height="7" fill="{MB}" {S(1.6, GINK)}/><path d="M10 20L15 32H8Z" fill="{MB}" {S(1.4, GINK)}/>'
    s += f'<path d="M19 -14L30 14" stroke="{GINK}" stroke-width="13.5" stroke-linecap="round"/><path d="M19 -14L30 14" stroke="{IRON}" stroke-width="10" stroke-linecap="round"/>'
    s += ''.join(f'<path d="M{19+11*t/5-5:.1f} {-14+28*t/5+2:.1f}L{19+11*t/5+5:.1f} {-14+28*t/5-2:.1f}" stroke="{IRON_D}" stroke-width="1.4"/>' for t in range(1, 5))
    s += blade_up(30, 14, 12, 28, 4.5, '#b9bfc5', '#868c93', BRASS, LEATH, GINK, 1.6, 8)
    s += f'<circle cx="30" cy="14" r="5.5" fill="{T}" {S(1.8, GINK)}/>'
    s += f'<rect x="-6" y="-24" width="12" height="9" fill="{TD}" {S(1.8, GINK)}/>'
    s += f'<path d="M-3 -55Q0 -68 15 -64Q9 -60 4 -53Z" fill="{MB}" {S(1.8, GINK)}/><path d="M1 -60Q6 -64 11 -63" stroke="{MB_D}" stroke-width="1" fill="none"/>'
    s += f'<path d="M-15 -27Q-15 -56 0 -56Q15 -56 15 -27Z" fill="{IRON}" {S(2.2, GINK)}/><path d="M6 -54Q15 -48 15 -27H6Z" fill="#000" opacity=".25"/>'
    s += f'<ellipse cy="-26" rx="22" ry="5" fill="{IRON}" {S(2, GINK)}/>'
    s += f'<path d="M-11 -47H11V-29Q0 -25 -11 -29Z" fill="{IRON_D}" {S(1.8, GINK)}/>'
    for y in range(-43, -29, 4):
        for x in range(-8, 9, 4):
            s += f'<circle cx="{x}" cy="{y}" r="1.25" fill="#0d0b0a"/>'
    s += '<circle cx="-4" cy="-39" r=".9" fill="#fff" opacity=".8"/><circle cx="4" cy="-39" r=".9" fill="#fff" opacity=".8"/>'
    s += '<path d="M-10 -52Q-6 -55 -1 -55" stroke="#fff" stroke-width="1.6" fill="none" opacity=".45"/><ellipse cx="9" cy="-36" rx="2.5" ry="1.5" fill="#7a4a2e" opacity=".7"/>'
    s += f'<path d="{sc}" fill="{MB}" {S(2.2, GINK)}/>'
    s += f'<g clip-path="url(#gl-sc)"><rect x="-32" y="-30" width="20" height="80" fill="#000" opacity=".22"/><rect x="-52" y="32" width="40" height="14" fill="#8a7a5a" opacity=".55"/>'
    s += '<path d="M-46 -6L-42 -10M-20 24L-16 20M-44 18L-40 22M-22 -10L-18 -6" stroke="#e8dcc0" stroke-width=".9" opacity=".5"/></g>'
    s += f'<path d="M-47 -15Q-32 -20 -17 -15V37Q-32 42 -47 37Z" fill="none" stroke="{BRASS}" stroke-width="2"/>'
    s += f'<path d="M-32 -12L-36 4H-30L-34 20M-32 34L-28 18H-34L-30 2" stroke="#d8b24a" stroke-width="2.4" fill="none" stroke-linejoin="round"/>'
    s += f'<ellipse cx="-32" cy="11" rx="6" ry="8" fill="{BRASS}" {S(1.6, GINK)}/><path d="M-35 7Q-33 5 -31 5" stroke="#fff" stroke-width="1.2" fill="none" opacity=".5"/>'
    s += hatch('gl-sc', -30, -24, -14, 44, 2.6, '#000', .7, .3) + f'<path d="{sc}" fill="none" {S(2.2, GINK)}/>'
    return s

def hollow_knight():
    PL, PLD, PLL, RUST, VERD, GLOW = '#5d646c', '#3a3f45', '#868d95', '#8a5a3a', '#5f8f7f', '#7fd4ff'
    ht = 'M-46 -12H-14V8Q-15 30 -30 42Q-45 30 -46 8Z'
    bp = 'M-21 -16Q-24 6 -20 18H20Q24 6 21 -16Q0 -22 -21 -16Z'
    s = '<defs>' + clip('hk-bp', f'<path d="{bp}"/>') + clip('hk-ht', f'<path d="{ht}"/>') + '</defs>'
    s += shadow(32, .45)
    for sgn in (-1, 1):
        x = -15 if sgn < 0 else 4
        s += f'<rect x="{x}" y="28" width="11" height="21" fill="{PL}" {S(2, GINK)}/>'
        s += f'<circle cx="{x+5.5}" cy="34" r="5" fill="{PLL}" {S(1.4, GINK)}/>'
        s += f'<path d="M{x-1} 48H{x+12}L{x+12+sgn*3} 54H{x-1-(sgn<0)*3}Z" fill="{PLD}" {S(1.8, GINK)}/>'
    s += f'<path d="M-20 16H20L22 30H-22Z" fill="{PL}" {S(2, GINK)}/><path d="M-21 21H21M-21.6 26H21.6" stroke="{PLD}" stroke-width="1.4"/>'
    s += f'<path d="{bp}" fill="{PL}" {S(2.2, GINK)}/>'
    s += f'<g clip-path="url(#hk-bp)"><rect x="0" y="-22" width="25" height="42" fill="#000" opacity=".3"/>'
    s += ''.join(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{RUST}" opacity=".75"/>' for x, y, rx, ry in ((-12, 8, 5, 3.5), (10, -6, 3, 2.2), (14, 12, 4, 2.6), (-4, -12, 2, 1.4)))
    s += f'<path d="M-15 -14V4M-7 -16V-2M12 -14V0" stroke="{VERD}" stroke-width="1.8" opacity=".7" stroke-linecap="round"/></g>'
    s += hatch('hk-bp', 2, -22, 24, 20, 2.4, '#000', .7, .3)
    s += f'<path d="M0 -19V18" stroke="{PLL}" stroke-width="2"/>'
    s += f'<ellipse cy="-18" rx="11" ry="3.5" fill="{GLOW}" opacity=".45"/>'
    for sgn in (-1, 1):
        s += f'<ellipse cx="{sgn*22}" cy="-14" rx="10" ry="8" fill="{PL}" {S(2, GINK)}/><path d="M{sgn*14} -12Q{sgn*22} -8 {sgn*30} -12" stroke="{PLD}" stroke-width="1.4" fill="none"/>'
    s += f'<path d="M24 -8L28 16" stroke="{GINK}" stroke-width="13" stroke-linecap="round"/><path d="M24 -8L28 16" stroke="{PL}" stroke-width="9.5" stroke-linecap="round"/>'
    s += (f'<g transform="translate(28 16) rotate(-8)"><rect x="-2" y="-14" width="4" height="14" fill="{LEATH}" {S(1.4, GINK)}/>'
          f'<circle cy="-16" r="3" fill="{PLD}" {S(1.2, GINK)}/><rect x="-10" y="-1" width="20" height="4" fill="{PLD}" {S(1.4, GINK)}/>'
          f'<path d="M-3.5 3V28L-1 25L1 31L3.5 27V3Z" fill="#949ba2" {S(1.6, GINK)}/><path d="M0 3V28.5L1 31L3.5 27V3Z" fill="#6c737a"/></g>')
    s += f'<circle cx="28" cy="16" r="5.5" fill="{PLD}" {S(1.8, GINK)}/>'
    s += f'<path d="M-15 -50H15V-24Q15 -20 11 -20H-11Q-15 -20 -15 -24Z" fill="{PL}" {S(2.2, GINK)}/>'
    s += f'<path d="M5 -50H15V-24Q15 -20 11 -20H5Z" fill="#000" opacity=".3"/><path d="M0 -50V-20" stroke="{PLL}" stroke-width="1.6"/>'
    s += f'<path d="M-15 -45H15" stroke="{PLD}" stroke-width="1.4"/>'
    s += f'<rect x="-13" y="-39.5" width="11" height="6" rx="2" fill="{GLOW}" opacity=".25"/><rect x="2" y="-39.5" width="11" height="6" rx="2" fill="{GLOW}" opacity=".25"/>'
    s += f'<rect x="-12" y="-38" width="9" height="3" fill="#0b0d10"/><rect x="3" y="-38" width="9" height="3" fill="#0b0d10"/>'
    s += f'<rect x="-10.5" y="-37.3" width="6" height="1.6" fill="{GLOW}"/><rect x="4.5" y="-37.3" width="6" height="1.6" fill="{GLOW}"/>'
    s += ''.join(f'<circle cx="{x}" cy="{y}" r=".9" fill="#0b0d10"/>' for x, y in ((6, -29), (9, -29), (6, -26), (9, -26)))
    s += f'<ellipse cx="-9" cy="-46" rx="3" ry="1.8" fill="{RUST}" opacity=".8"/><path d="M11 -44V-34" stroke="{VERD}" stroke-width="1.6" opacity=".7"/>'
    s += f'<path d="M-8 -20Q-14 -30 -10 -40M8 -18Q16 -28 12 -38" stroke="{GLOW}" stroke-width="1.6" fill="none" opacity=".3"/>'
    s += f'<path d="{ht}" fill="{PLD}" {S(2.2, GINK)}/>'
    s += f'<g clip-path="url(#hk-ht)"><path d="M-44 2L-30 -8L-16 2V10L-30 0L-44 10Z" fill="{MB}" opacity=".75"/>'
    s += ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#1c1f23" opacity=".7"/>' for x, y, r in ((-38, -4, 1.2), (-22, 16, 1.5), (-34, 22, 1), (-26, 30, 1.3), (-40, 12, .9), (-20, -6, 1)))
    s += f'<rect x="-30" y="-14" width="18" height="60" fill="#000" opacity=".25"/><path d="M-46 -12H-14" stroke="{RUST}" stroke-width="3" opacity=".7"/></g>'
    s += hatch('hk-ht', -30, -14, -14, 44, 2.6, '#000', .7, .3) + f'<path d="{ht}" fill="none" {S(2.2, GINK)}/>'
    return s

def shieldmaiden():
    HAIR, HAIRD, FUR, FURD, TUN = '#c9893f', '#9a6428', '#6e5236', '#45321f', '#5b4a3a'
    face = 'M-11 -46Q-12 -28 0 -24Q12 -28 11 -46Z'
    s = '<defs>' + clip('sm2-sh', '<circle cx="-24" cy="10" r="25"/>') + clip('sm2-f', f'<path d="{face}"/>') + '</defs>'
    s += shadow(34, .45)
    for x in (-14, 4):
        s += f'<rect x="{x}" y="30" width="10" height="18" fill="#4a3d33" {S(2, GINK)}/>'
        s += f'<path d="M{x} 35L{x+10} 37M{x} 40L{x+10} 42M{x} 45L{x+10} 47" stroke="#8a7a62" stroke-width="1.2"/>'
        s += f'<path d="M{x-2} 47H{x+12}L{x+13} 54H{x-3}Z" fill="{LEATH}" {S(1.8, GINK)}/>'
    cl = 'M-30 -16Q-37 20 -31 42L-21 34Q-24 10 -20 -14Z'
    s += f'<path d="{cl}" fill="{FUR}" {S(2, GINK)}/><path d="{mirror(cl)}" fill="{FUR}" {S(2, GINK)}/>'
    s += f'<path d="M-20 -14Q-24 10 -22 30L-17 34L-12 30L-7 35L-2 30L3 34L8 30L13 35L18 30L22 30Q24 10 20 -14Z" fill="{TUN}" {S(2.2, GINK)}/>'
    s += f'<rect x="-22" y="16" width="44" height="5" fill="{LEATH}" {S(1.6, GINK)}/><circle cy="18.5" r="3" fill="#b48a46" {S(1.2, GINK)}/>'
    s += f'<path d="M18 -10L30 14" stroke="{GINK}" stroke-width="11.5" stroke-linecap="round"/><path d="M18 -10L30 14" stroke="{GSKIN}" stroke-width="8" stroke-linecap="round"/>'
    s += f'<path d="M22 -3L27 -5M24 1L29 -1" stroke="#b48a46" stroke-width="2"/>'
    s += (f'<g transform="translate(30 14) rotate(18)"><rect x="-2.5" y="-4" width="5" height="12" rx="1.5" fill="#d8ccb0" {S(1.4, GINK)}/>'
          f'<path d="M-3 -4V-26L3 -33V-4Z" fill="#a9afb5" {S(1.6, GINK)}/><path d="M0 -4V-29.5L3 -33V-4Z" fill="#7d838a"/>'
          f'<rect x="-5" y="-6" width="10" height="3" fill="{IRON_D}" {S(1.2, GINK)}/></g>')
    s += f'<circle cx="30" cy="14" r="5" fill="{GSKIN}" {S(1.8, GINK)}/>'
    mantle = 'M-27 -18L-23 -10L-19 -16L-15 -8L-11 -14L-7 -7L-3 -13L1 -7L5 -13L9 -7L13 -14L17 -8L21 -15L25 -9L28 -18Q0 -28 -27 -18Z'
    s += f'<path d="{mantle}" fill="{FUR}" {S(2, GINK)}/>'
    s += f'<path d="M-20 -19L-18 -14M-12 -21L-10 -15M-4 -22L-3 -16M4 -22L4 -16M12 -21L11 -15M20 -19L18 -14" stroke="{FURD}" stroke-width="1.4"/>'
    s += f'<path d="{face}" fill="{GSKIN}" {S(2.2, GINK)}/>'
    s += f'<g clip-path="url(#sm2-f)"><rect x="-12" y="-40.5" width="24" height="7" fill="{MB}" opacity=".9"/><rect x="4" y="-48" width="10" height="26" fill="#000" opacity=".2"/></g>'
    s += hatch('sm2-f', 4, -48, 12, -22, 2, '#3a2418', .6, .35)
    for x in (-5, 5):
        s += f'<ellipse cx="{x}" cy="-37" rx="2.5" ry="1.6" fill="#e8e2d0"/><circle cx="{x}" cy="-37" r="1.1" fill="{GINK}"/>'
    s += f'<path d="M-8 -42L-2 -41M2 -41L8 -42" stroke="{HAIRD}" stroke-width="2" stroke-linecap="round"/>'
    s += f'<path d="M0 -36L-1.4 -31H1.4" stroke="{GSKIN_D}" stroke-width="1.4" fill="none"/><path d="M-3.4 -28H3.4" stroke="#7a4a3a" stroke-width="1.6" stroke-linecap="round"/>'
    s += f'<path d="M-13 -42Q-15 -59 0 -59Q15 -59 13 -42Q9 -51 0 -51Q-9 -51 -13 -42Z" fill="{HAIR}" {S(2, GINK)}/>'
    s += f'<path d="M-6 -56Q-2 -53 2 -57M4 -55Q7 -52 10 -54" stroke="{HAIRD}" stroke-width="1.2" fill="none"/>'
    for sgn in (-1, 1):
        for k in range(6):
            s += f'<ellipse cx="{sgn*(12 + k*.5)}" cy="{-40 + k*5}" rx="3" ry="3.4" fill="{HAIR}" {S(1.2, GINK)}/>'
        s += f'<rect x="{sgn*15-2.5}" y="-12" width="5" height="3" fill="#b48a46" {S(1, GINK)}/>'
    s += f'<circle cx="-24" cy="10" r="28" fill="#7a5a3a" {S(2.2, GINK)}/>'
    s += '<g clip-path="url(#sm2-sh)">' + ''.join(f'<path d="M{x} -20V40" stroke="#5a4028" stroke-width="1.4"/>' for x in range(-46, -2, 6))
    s += f'<path d="M-24 10L-24 -15A25 25 0 0 0 -49 10Z" fill="{MB}" opacity=".9"/><path d="M-24 10L-24 35A25 25 0 0 0 1 10Z" fill="{MB}" opacity=".9"/>'
    s += '<path d="M-44 -2L-40 -6M-12 22L-8 18M-30 26L-26 30" stroke="#d9c7a3" stroke-width=".9" opacity=".5"/>'
    s += '<rect x="-24" y="-20" width="30" height="60" fill="#000" opacity=".22"/></g>' + hatch('sm2-sh', -22, -16, 2, 36, 2.6, '#000', .7, .3)
    s += f'<circle cx="-24" cy="10" r="26.5" fill="none" stroke="#8a6a48" stroke-width="3" stroke-dasharray="20 2 30 2 40 2"/>'
    s += f'<circle cx="-24" cy="10" r="7" fill="{IRON}" {S(1.8, GINK)}/><path d="M-28 6Q-25 4 -22 5" stroke="#fff" stroke-width="1.4" fill="none" opacity=".5"/>'
    return s


# ---------------------------------------------------------------- in between ----
def paladin():
    sh = 'M-48 -10H-14V10Q-16 32 -31 44Q-46 32 -48 10Z'
    s = ('<defs>' + lg('pl-m', [(0, '#f4f7fb'), (.55, '#c9d3de'), (1, '#8e9bab')], 1, 1)
         + lg('pl-s', [(0, '#ffffff'), (1, '#c4ccd8')], 1, 1) + lg('pl-b', [(0, '#4a96e4'), (1, '#2560a8')], 0, 1)
         + lg('pl-cape', [(0, '#2f73c0'), (1, '#1d4c86')], 1, 0) + '</defs>')
    s += shadow(32)
    s += f'<path d="M-20 -14Q-34 20 -32 50H32Q34 20 20 -14Z" fill="url(#pl-cape)" {S(2.2)}/>'
    for x in (-14, 4):
        s += f'<rect x="{x}" y="30" width="10" height="18" rx="3" fill="url(#pl-m)" {S(2)}/>'
        s += f'<path d="M{x-2} 47H{x+12}L{x+13} 54H{x-3}Z" fill="url(#pl-m)" {S(1.8)}/>'
    s += f'<path d="M-20 -14Q-23 8 -19 30H19Q23 8 20 -14Q0 -19 -20 -14Z" fill="url(#pl-m)" {S(2.2)}/>'
    s += f'<path d="M-11 -10H11L14 36Q0 40 -14 36Z" fill="url(#pl-b)" {S(2)}/>'
    s += f'<path d="M-8.5 -7H8.5L11 33Q0 36.5 -11 33Z" fill="none" stroke="{GOLD}" stroke-width="1.6"/>'
    s += f'<circle cy="10" r="4.5" fill="{GOLD}" {S(1.2)}/>' + ''.join(
        f'<path d="M{6*math.cos(math.radians(a)):.1f} {10+6*math.sin(math.radians(a)):.1f}L{9*math.cos(math.radians(a)):.1f} {10+9*math.sin(math.radians(a)):.1f}" stroke="{GOLD}" stroke-width="1.6" stroke-linecap="round"/>' for a in range(0, 360, 45))
    s += f'<path d="M19 -10L30 12" stroke="{INK}" stroke-width="12" stroke-linecap="round"/><path d="M19 -10L30 12" stroke="#c9d3de" stroke-width="8.5" stroke-linecap="round"/>'
    s += blade_up(30, 12, 8, 50, 3.5, 'url(#pl-s)', '#aeb9c7', GOLD, '#3a2a55')
    s += f'<circle cx="30" cy="12" r="5.5" fill="url(#pl-m)" {S(2)}/>'
    for sgn in (-1, 1):
        s += f'<ellipse cx="{sgn*20}" cy="-13" rx="10" ry="7" fill="url(#pl-m)" {S(2)}/><path d="M{sgn*12} -12Q{sgn*20} -8 {sgn*28} -12" stroke="{GOLD}" stroke-width="1.4" fill="none"/>'
    s += f'<path d="M-2 -55Q6 -70 22 -64Q12 -60 9 -52Z" fill="{BLUE}" {S(2)}/>'
    s += f'<path d="M-14 -34Q-15 -58 0 -58Q15 -58 14 -34L13 -22Q0 -18 -13 -22Z" fill="url(#pl-m)" {S(2.2)}/>'
    s += f'<path d="M-9 -42H9V-26Q0 -21 -9 -26Z" fill="{SKIN}" {S(1.8)}/><path d="M3 -42H9V-26Q6 -24 3 -24Z" fill="#e0b48a"/>'
    for x in (-4.5, 4.5):
        s += f'<ellipse cx="{x}" cy="-35" rx="1.8" ry="2.2" fill="{INK}"/><circle cx="{x+.6}" cy="-35.8" r=".6" fill="#fff"/>'
    s += f'<path d="M-7 -39L-2.5 -38.4M2.5 -38.4L7 -39" stroke="#6b4a2b" stroke-width="1.4" stroke-linecap="round"/>'
    s += f'<path d="M-2.5 -28.5Q0 -27.5 2.5 -28.5" stroke="{INK}" stroke-width="1.4" fill="none" stroke-linecap="round"/>'
    s += f'<path d="M-14 -44H14" stroke="{GOLD}" stroke-width="2.4"/><path d="M-9 -54Q-4 -57 2 -57" stroke="#fff" stroke-width="2" fill="none" opacity=".8" stroke-linecap="round"/>'
    s += f'<path d="{sh}" fill="url(#pl-s)" {S(2.2)}/><path d="M-44 -6H-18V10Q-20 28 -31 38Q-42 28 -44 10Z" fill="none" stroke="{GOLD}" stroke-width="2"/>'
    s += f'<path d="M-31 -10H-14V10Q-16 32 -31 44Z" fill="#000" opacity=".08"/>'
    s += f'<circle cx="-31" cy="12" r="6" fill="{BLUE}" {S(1.4)}/>' + ''.join(
        f'<path d="M{-31+8*math.cos(math.radians(a)):.1f} {12+8*math.sin(math.radians(a)):.1f}L{-31+12*math.cos(math.radians(a)):.1f} {12+12*math.sin(math.radians(a)):.1f}" stroke="{BLUE}" stroke-width="2" stroke-linecap="round"/>' for a in range(0, 360, 45))
    return s

def elven():
    CL, CLD = '#2d5f8a', '#1f4466'
    leaf = 'M-30 -22Q-50 4 -30 42Q-10 4 -30 -22Z'
    s = ('<defs>' + lg('el-leaf', [(0, '#9fd08a'), (1, '#3f7a4a')], 1, 1) + lg('el-cl', [(0, '#3a76aa'), (1, '#1d3f63')], 0, 1)
         + lg('el-bl', [(0, '#ffffff'), (1, '#b8c6d4')], 1, 0) + '</defs>')
    s += shadow(28)
    s += f'<path d="M-16 -20Q-30 14 -26 52Q0 46 26 52Q30 14 16 -20Z" fill="url(#el-cl)" {S(2)}/>'
    for x in (-10, 3):
        s += f'<path d="M{x} 26H{x+7}L{x+7} 46H{x}Z" fill="#3b4a3a" {S(1.8)}/><path d="M{x-1} 40H{x+8}L{x+10} 54H{x-1}Z" fill="#6b4a2b" {S(1.8)}/>'
    s += f'<path d="M-12 -16Q-14 10 -12 30H12Q14 10 12 -16Z" fill="#4f7a5a" {S(2)}/>'
    s += f'<path d="M-12 14H12" stroke="#6b4a2b" stroke-width="3"/><path d="M-8 -14Q0 -8 8 -14" stroke="{GOLD}" stroke-width="1.4" fill="none"/>'
    s += f'<path d="M12 -12L26 10" stroke="{INK}" stroke-width="9" stroke-linecap="round"/><path d="M12 -12L26 10" stroke="#4f7a5a" stroke-width="6" stroke-linecap="round"/>'
    s += (f'<g transform="translate(26 10) rotate(18)"><rect x="-1.8" y="-4" width="3.6" height="12" rx="1.5" fill="#5a3e2b" {S(1.4)}/>'
          f'<path d="M-2.5 -4Q-7 -26 0 -50Q6 -26 2.5 -4Z" fill="url(#el-bl)" {S(1.6)}/>'
          f'<path d="M-9 -2Q0 -9 9 -2Q0 -5 -9 -2Z" fill="{GOLD}" {S(1.2)}/></g>')
    s += f'<circle cx="26" cy="10" r="4.5" fill="{SKIN}" {S(1.8)}/>'
    s += f'<path d="M-16 -32L-27 -38L-15 -27Z" fill="{SKIN}" {S(1.8)}/><path d="M16 -32L27 -38L15 -27Z" fill="{SKIN}" {S(1.8)}/>'
    s += f'<path d="M-17 -22Q-22 -60 0 -62Q22 -60 17 -22Q10 -14 0 -14Q-10 -14 -17 -22Z" fill="url(#el-cl)" {S(2.2)}/>'
    s += f'<path d="M-10 -44Q-11 -24 0 -20Q11 -24 10 -44Q5 -50 0 -50Q-5 -50 -10 -44Z" fill="{SKIN}" {S(1.8)}/>'
    s += '<path d="M3 -49Q10 -46 10 -40Q9 -26 3 -21Z" fill="#e0b48a" opacity=".6"/>'
    s += f'<path d="M-10 -44Q-4 -50 2 -48Q-4 -46 -8 -40Z" fill="#e8d6a0" {S(1.2)}/>'
    for x in (-4.5, 4.5):
        s += f'<path d="M{x-3} -35Q{x} -37.5 {x+3} -35Q{x} -33.5 {x-3} -35Z" fill="#2f6b5e"/><circle cx="{x}" cy="-35.2" r="1" fill="{INK}"/>'
    s += f'<path d="M-7.5 -38.5L-2 -38M2 -38L7.5 -38.5" stroke="#b8a070" stroke-width="1.2" stroke-linecap="round"/>'
    s += f'<path d="M-2 -26Q0 -25.4 2 -26" stroke="{INK}" stroke-width="1.2" fill="none" stroke-linecap="round"/>'
    s += f'<circle cy="-52" r="2.2" fill="{BLUE_L}" {S(1)}/>'
    s += f'<path d="{leaf}" fill="url(#el-leaf)" {S(2.2)}/>'
    s += f'<path d="M-30 -18V38M-30 -4L-38 4M-30 -4L-22 4M-30 10L-40 20M-30 10L-20 20M-30 24L-37 32M-30 24L-23 32" stroke="{GOLD}" stroke-width="1.4" fill="none" stroke-linecap="round"/>'
    s += f'<path d="M-36 -8Q-40 0 -40 8" stroke="#fff" stroke-width="1.6" fill="none" opacity=".5" stroke-linecap="round"/>'
    return s

def automaton():
    BR, BRL, BRD, CY = '#c8963e', '#ecc879', '#8a6324', '#6fe3ff'
    def gear(cx, cy, r, n, fill, stroke_w=1.4):
        pts = []
        for k in range(n * 2):
            a = math.pi * k / n
            rr = r if k % 2 == 0 else r * .78
            pts.append(f'{cx + rr*math.cos(a):.1f} {cy + rr*math.sin(a):.1f}')
        return f'<path d="M{"L".join(pts)}Z" fill="{fill}" {S(stroke_w)}/>'
    s = ('<defs>' + rg('am-b', [(0, BRL, None), (.6, BR, None), (1, BRD, None)]) + rg('am-g', [(0, '#3a4a5a', None), (1, '#141a22', None)], .4, .35, .8) + '</defs>')
    s += shadow(32)
    for x in (-12, 12):
        s += f'<path d="M{x} 28V46" stroke="{INK}" stroke-width="7"/><path d="M{x} 28V46" stroke="#8a8f98" stroke-width="4"/>'
        s += f'<circle cx="{x}" cy="37" r="3.5" fill="{BRD}" {S(1.4)}/><path d="M{x-9} 54Q{x-9} 46 {x} 46Q{x+9} 46 {x+9} 54Z" fill="url(#am-b)" {S(1.8)}/>'
    s += f'<rect x="-23" y="-12" width="46" height="42" rx="12" fill="url(#am-b)" {S(2.2)}/>'
    s += ''.join(f'<circle cx="{x}" cy="{y}" r="1.3" fill="{BRD}"/>' for x in (-18, -9, 0, 9, 18) for y in (-8, 26))
    s += f'<circle cy="8" r="10" fill="url(#am-g)" {S(2)}/>' + gear(0, 8, 7, 8, BRL, 1.2) + f'<circle cy="8" r="2.4" fill="{BRD}"/>'
    s += f'<path d="M-6 2Q-2 -1 3 0" stroke="#fff" stroke-width="1.4" fill="none" opacity=".6"/>'
    s += f'<rect x="-16" y="20" width="32" height="6" rx="2" fill="{BLUE}" {S(1.4)}/>'
    s += f'<path d="M22 -4L30 16" stroke="{INK}" stroke-width="9"/><path d="M22 -4L30 16" stroke="{BR}" stroke-width="6"/><circle cx="26" cy="6" r="3" fill="{BRD}" {S(1.2)}/>'
    s += blade_up(30, 16, 10, 32, 3.5, '#e8edf2', '#aeb8c4', BRD, '#3a2a1a')
    s += f'<circle cx="30" cy="16" r="5" fill="url(#am-b)" {S(1.8)}/>'
    s += f'<rect x="4" y="-60" width="7" height="12" fill="{BRD}" {S(1.8)}/><circle cx="12" cy="-64" r="3.5" fill="#fff" opacity=".55"/><circle cx="17" cy="-68" r="2.6" fill="#fff" opacity=".4"/>'
    s += f'<path d="M-19 -26Q-19 -54 0 -54Q19 -54 19 -26V-16H-19Z" fill="url(#am-b)" {S(2.2)}/>'
    s += f'<circle cy="-32" r="13" fill="{BRD}" {S(2)}/><circle cy="-32" r="10" fill="url(#am-g)" {S(1.4)}/>'
    s += ''.join(f'<circle cx="{13*math.cos(math.radians(a)):.1f}" cy="{-32+11.5*math.sin(math.radians(a)):.1f}" r="1.1" fill="{BRL}"/>' for a in range(0, 360, 45))
    for x in (-4, 4):
        s += f'<circle cx="{x}" cy="-32" r="4" fill="{CY}" opacity=".3"/><circle cx="{x}" cy="-32" r="2.2" fill="{CY}"/><circle cx="{x}" cy="-32.4" r=".8" fill="#fff"/>'
    s += f'<path d="M-6 -39Q-2 -41 3 -40" stroke="#fff" stroke-width="1.2" fill="none" opacity=".6"/>'
    s += f'<rect x="-20" y="-18" width="40" height="5" rx="2" fill="{BRD}" {S(1.6)}/>'
    s += f'<circle cx="-32" cy="12" r="20" fill="url(#am-b)" {S(2.2)}/>' + gear(-32, 12, 20, 14, 'none', 1.6)
    s += f'<circle cx="-32" cy="12" r="12" fill="{BLUE}" {S(1.6)}/>' + gear(-32, 12, 6, 6, BRL, 1.2) + f'<circle cx="-32" cy="12" r="2" fill="{BRD}"/>'
    s += f'<path d="M-44 0Q-38 -5 -30 -6" stroke="#fff" stroke-width="2" fill="none" opacity=".55" stroke-linecap="round"/>'
    return s

def golem():
    ST, STD, STL, MOSS, RUNE = '#8a8f98', '#5f646c', '#aeb3bb', '#5e8a4a', '#6fd0ff'
    s = '<defs>' + lg('go-s', [(0, STL), (1, STD)], 1, 1) + '</defs>'
    s += shadow(38, .35)
    s += f'<path d="M-24 30H-6L-5 52H-26Z" fill="url(#go-s)" {S(2.2)}/><path d="M6 30H24L26 52H5Z" fill="url(#go-s)" {S(2.2)}/>'
    s += f'<path d="M-30 -18L-18 -26H18L30 -18L28 22L18 32H-18L-28 22Z" fill="url(#go-s)" {S(2.4)}/>'
    s += f'<path d="M-30 -18L-18 -26H18L30 -18L28 22L18 32H-18L-28 22Z" fill="none" stroke="{STD}" stroke-width="1" transform="translate(1.5 1.5) scale(.9)"/>'
    s += f'<path d="M-14 -10L-6 -2L-12 8M6 -6L14 2L8 14L14 22M-2 14V24" stroke="{RUNE}" stroke-width="4" opacity=".3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
    s += f'<path d="M-14 -10L-6 -2L-12 8M6 -6L14 2L8 14L14 22M-2 14V24" stroke="{RUNE}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
    s += f'<path d="M20 -6L24 4L21 10M-22 12L-18 18" stroke="{STD}" stroke-width="1.4" fill="none"/>'
    s += f'<path d="M30 -16L40 -4L38 22L28 22" fill="url(#go-s)" {S(2.2)}/>'
    s += f'<g transform="translate(36 20) rotate(8)"><path d="M-6 -4L-5 -48L0 -54L6 -46L5 -4Z" fill="#3a3f46" {S(2)}/>'
    s += f'<path d="M0 -50V-8" stroke="{RUNE}" stroke-width="1.6" opacity=".9"/><rect x="-9" y="-6" width="18" height="6" fill="{STD}" {S(1.8)}/><rect x="-3" y="0" width="6" height="10" fill="{STD}" {S(1.6)}/></g>'
    s += f'<rect x="31" y="16" width="12" height="10" rx="3" fill="url(#go-s)" {S(2)}/>'
    s += f'<path d="M-12 -24L-14 -44L-8 -50H8L14 -44L12 -24Z" fill="url(#go-s)" {S(2.2)}/>'
    s += f'<rect x="-10" y="-40" width="20" height="6" rx="2" fill="#1d2228"/><rect x="-8" y="-38.6" width="5" height="3" fill="{RUNE}"/><rect x="3" y="-38.6" width="5" height="3" fill="{RUNE}"/>'
    s += f'<rect x="-11" y="-41" width="22" height="8" rx="3" fill="{RUNE}" opacity=".18"/>'
    s += f'<path d="M-28 -18Q-24 -24 -16 -24Q-20 -18 -28 -14Z M10 -26Q16 -26 22 -22Q16 -20 12 -22Z M-8 -50Q-2 -53 6 -50Q0 -47 -8 -48Z" fill="{MOSS}" {S(1.4)}/>'
    s += f'<path d="M-30 -16L-46 -10L-48 30L-34 34L-28 22Z" fill="url(#go-s)" {S(2.2)}/>'
    s += f'<path d="M-50 -18H-22V34Q-36 40 -50 34Z" fill="#767b84" {S(2.4)}/><path d="M-36 -18H-22V34Q-29 37 -36 37Z" fill="#000" opacity=".15"/>'
    s += f'<circle cx="-36" cy="8" r="9" fill="none" stroke="{RUNE}" stroke-width="4" opacity=".3"/><circle cx="-36" cy="8" r="9" fill="none" stroke="{RUNE}" stroke-width="1.8"/>'
    s += f'<path d="M-36 0V16M-42 4L-30 12M-30 4L-42 12" stroke="{RUNE}" stroke-width="1.4"/><path d="M-48 -12L-44 -8M-26 24L-30 30" stroke="{STD}" stroke-width="1.4"/>'
    s += f'<path d="M-50 -18H-22V34Q-36 40 -50 34Z" fill="none" stroke="{BLUE}" stroke-width="2" transform="translate(-36 8) scale(.86) translate(36 -8)"/>'
    return s

def hoplite():
    BZ, BZL, BZD, LIN = '#b9853c', '#e2b366', '#7c5523', '#ece4d0'
    s = ('<defs>' + rg('hp-bz', [(0, BZL, None), (.6, BZ, None), (1, BZD, None)]) + lg('hp-lin', [(0, '#f6f1e4'), (1, '#cfc5ad')], 1, 0)
         + clip('hp-as', '<circle cx="-26" cy="10" r="22"/>') + '</defs>')
    s += shadow(32)
    for x in (-13, 3):
        s += f'<rect x="{x}" y="30" width="10" height="6" fill="{SKIN}" {S(1.8)}/><path d="M{x-.5} 35H{x+10.5}L{x+10} 50H{x}Z" fill="url(#hp-bz)" {S(1.8)}/>'
        s += f'<path d="M{x-1} 50H{x+11}L{x+12} 54H{x-2}Z" fill="#6b4a2b" {S(1.6)}/>'
    for k, x in enumerate(range(-18, 18, 6)):
        s += f'<rect x="{x}" y="16" width="6" height="16" fill="{BLUE if k % 2 else LIN}" {S(1.4)}/>'
    s += f'<path d="M-18 -16Q-21 2 -18 18H18Q21 2 18 -16Q0 -20 -18 -16Z" fill="url(#hp-lin)" {S(2.2)}/>'
    s += f'<rect x="-18" y="4" width="36" height="6" fill="{BLUE}"/><path d="M-16 7H-12V5H-9V9H-6V5H-3V9H0V5H3V9H6V5H9V9H12V7H16" stroke="{LIN}" stroke-width="1" fill="none"/>'
    s += f'<path d="M-18 -16Q-21 2 -18 18H18Q21 2 18 -16Q0 -20 -18 -16Z" fill="none" {S(2.2)}/>'
    s += f'<path d="M18 -12L30 12" stroke="{INK}" stroke-width="10.5" stroke-linecap="round"/><path d="M18 -12L30 12" stroke="{SKIN}" stroke-width="7" stroke-linecap="round"/>'
    s += (f'<g transform="translate(30 12) rotate(14)"><rect x="-2" y="-4" width="4" height="12" fill="#5a3e2b" {S(1.4)}/>'
          f'<path d="M-3 -4Q-6 -18 -3 -30L0 -36L3 -30Q6 -18 3 -4Z" fill="#e8edf2" {S(1.6)}/><path d="M0 -34L3 -30Q6 -18 3 -4H0Z" fill="#aeb8c4"/>'
          f'<rect x="-7" y="-6" width="14" height="3.5" rx="1.5" fill="url(#hp-bz)" {S(1.2)}/></g>')
    s += f'<circle cx="30" cy="12" r="4.8" fill="{SKIN}" {S(1.8)}/>'
    s += f'<rect x="-6" y="-24" width="12" height="8" fill="#e0b48a" {S(1.6)}/>'
    s += '<path d="M-7 -31H7V-18H-7Z" fill="#3a2a1e"/><path d="M-4 -24Q0 -23 4 -24" stroke="#1a1410" stroke-width="1.4" fill="none"/>'
    s += f'<path d="M-16 -62Q0 -74 18 -58L14 -54Q0 -64 -12 -56Z" fill="{BLUE}" {S(2)}/>'
    s += ''.join(f'<path d="M{x} {y}L{x+1} {y+5}" stroke="{BLUE_D}" stroke-width="1"/>' for x, y in ((-10, -63), (-4, -66), (2, -67), (8, -65), (13, -61)))
    s += f'<path d="M-1 -60V-55M3 -60V-55" stroke="{INK}" stroke-width="1.6"/>'
    s += f'<path d="M-15 -36Q-16 -56 0 -56Q16 -56 15 -36L14 -24L6 -20V-30H-6V-20L-14 -24Z" fill="url(#hp-bz)" {S(2.2)}/>'
    s += f'<path d="M-10 -38Q-6 -41 -2 -38L-2 -35Q-6 -34 -10 -35Z M10 -38Q6 -41 2 -38L2 -35Q6 -34 10 -35Z" fill="#1a1410"/>'
    s += f'<path d="M-1.6 -38V-29H1.6V-38" fill="url(#hp-bz)" {S(1.2)}/>'
    s += f'<path d="M-6 -30V-21M6 -30V-21" stroke="#1a1410" stroke-width="2.4"/>'
    s += '<circle cx="-6" cy="-36.5" r=".8" fill="#fff" opacity=".7"/><circle cx="6" cy="-36.5" r=".8" fill="#fff" opacity=".7"/>'
    s += f'<path d="M-9 -51Q-4 -54 2 -54" stroke="#fff" stroke-width="2" fill="none" opacity=".6" stroke-linecap="round"/>'
    s += f'<circle cx="-26" cy="10" r="28" fill="url(#hp-bz)" {S(2.2)}/><circle cx="-26" cy="10" r="22" fill="{BLUE}" {S(1.6)}/>'
    s += f'<g clip-path="url(#hp-as)"><path d="M-26 -12A22 22 0 0 1 -26 32Z" fill="#2a6dbc"/></g>'
    s += f'<path d="M-37 22L-26 -4L-15 22" stroke="{LIN}" stroke-width="5" fill="none" stroke-linejoin="round" stroke-linecap="round"/>'
    s += f'<path d="M-44 -4Q-38 -12 -28 -14" stroke="#fff" stroke-width="2.2" fill="none" opacity=".55" stroke-linecap="round"/>'
    return s


IDEAS = [
 ("Living shield", "Cartoony · a walking kite shield with a face, small helmet, stubby arms", "#1b2030", living_shield),
 ("Bulldog sentry", "Cartoony · a stocky bulldog in a breastplate and spiked collar", "#1b2030", bulldog),
 ("Toy soldier", "Cartoony · painted wooden nutcracker on a round base, tall shako", "#1b2030", toy_soldier),
 ("Snowman guard", "Cartoony · bucket helmet, pot-lid shield, icicle sword", "#1b2030", snowman),
 ("Robot sentinel", "Cartoony · boxy mech, one visor eye, energy shield, laser blade", "#1b2030", robot),
 ("Shieldwall veteran", "Gritty · scarred soldier, dented helm, cracked round shield, notched sword", "#16181d", veteran),
 ("Plague-era watchman", "Gritty · wet leather coat, kettle hat, lantern, pavise, falchion", "#16181d", watchman),
 ("Iron-masked gladiator", "Gritty · grille helmet, armoured sword arm, scuffed scutum, gladius", "#16181d", gladiator),
 ("Hollow knight-errant", "Gritty · empty rusting plate, blue glow in the visor, broken longsword", "#16181d", hollow_knight),
 ("Barbarian shieldmaiden", "Gritty · fur mantle, braids, war paint, painted round shield, seax", "#16181d", shieldmaiden),
 ("Paladin", "In between · clean plate, blue tabard and cape, sun shield, longsword", "#1b2030", paladin),
 ("Elven warden", "In between · slender, hooded, leaf shield, leaf-shaped blade", "#1b2030", elven),
 ("Brass automaton", "In between · clockwork brass body, porthole face, gear shield", "#1b2030", automaton),
 ("Stone golem", "In between · carved stone, glowing runes, slab shield, obsidian blade", "#1b2030", golem),
 ("Hoplite", "In between · bronze Corinthian helm, blue crest, aspis, linen armour", "#1b2030", hoplite),
]
