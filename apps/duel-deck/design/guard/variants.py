# Style variants of the two favourites: Chibi knight (new3.chibi) and Hollow knight-errant
# (ideas.hollow_knight). Each figure is redrawn here from a palette, so one drawing can take
# many looks; the HD and crossover versions are drawn on their own.
import math
from ideas import clip, hatch, lg, rg, shadow

BLUE, BLUE_D, BLUE_L, GOLD = '#3a86d6', '#2a6dbc', '#9ecbf5', '#f5c842'

CHIBI = dict(ink='#1b1630', sw=1, plume='#e2473b', boot='#2a3550', tunic=BLUE, tunicD=BLUE_D, stripe='#eef3f8',
             belt='#6b4a2b', buckle=GOLD, helm='#c9d3de', helmD='#9aa7b8', hi='#ffffff', face='#f4cda4', band=BLUE,
             eye='#1b1630', blush='#f28b8b', shield=BLUE, shieldD=BLUE_D, trim=GOLD, cross='#eef3f8', hand='#f4cda4',
             blade='#eef3f8', bladeD='#b9c3cf', guard=GOLD, grip='#6b4a2b', shadow=.3)

HOLLOW = dict(ink='#15110e', sw=1, pl='#5d646c', pld='#3a3f45', pll='#868d95', rust='#8a5a3a', verd='#5f8f7f',
              glow='#7fd4ff', mb='#3d5f86', leath='#5a3e2b', blade='#949ba2', bladeD='#6c737a', slit='#0b0d10',
              pit='#1c1f23', shade=.3, hatch=.3, shadow=.45, grime=True)


def st(P, w):
    d = f' stroke-dasharray="{P["dash"]}"' if P.get('dash') else ''
    return f'stroke="{P["ink"]}" stroke-width="{w*P["sw"]:.2f}" stroke-linejoin="round" stroke-linecap="round"{d}'


# ------------------------------------------------------------------ chibi ----
def chibi_base(P, pid='c'):
    p = lambda k: P[k]
    s = f'<ellipse cy="57" rx="30" ry="5" fill="#000" opacity="{p("shadow")}"/>'
    s += '<defs>' + clip(f'{pid}-tu', '<path d="M-20 4H20L25 44Q25 47 22 47H-22Q-25 47 -25 44Z"/>') \
         + clip(f'{pid}-he', '<circle cy="-22" r="30"/>') + clip(f'{pid}-fc', '<path d="M-20 -20Q-20 -4 -11 1H11Q20 -4 20 -20Z"/>') + clip(f'{pid}-sh', '<path d="M-50 2H-12V24Q-14 42 -31 50Q-48 42 -50 24Z"/>') + '</defs>'
    s += f'<path d="M-2 -48Q6 -70 27 -63Q14 -58 10 -46Z" fill="{p("plume")}" {st(P, 2.4)}/>'
    if P.get('detail'):
        s += f'<path d="M3 -52Q10 -62 20 -62M5 -49Q12 -57 19 -58" stroke="{P["ink"]}" stroke-width="1" opacity=".4" fill="none"/>'
    s += ''.join(f'<rect x="{x}" y="40" width="13" height="15" rx="5" fill="{p("boot")}" {st(P, 2.4)}/>' for x in (-17, 4))
    s += f'<path d="M-20 4H20L25 44Q25 47 22 47H-22Q-25 47 -25 44Z" fill="{p("tunic")}" {st(P, 2.4)}/>'
    s += f'<path d="M8 5.2H18.8L23.6 44Q23.6 45.6 22 45.6H10Z" fill="{p("tunicD")}"/>'
    s += f'<rect x="-3" y="5" width="6" height="28" fill="{p("stripe")}"/>'
    if P.get('hatch'):
        s += hatch(f'{pid}-tu', 6, 4, 26, 48, 2.4, P['ink'], .7, P['hatch'])
    s += f'<rect x="-24" y="32" width="48" height="6" fill="{p("belt")}" {st(P, 1.8)}/>'
    s += f'<rect x="-4.5" y="30.5" width="9" height="9" rx="1.5" fill="{p("buckle")}" {st(P, 1.6)}/>'
    s += (f'<g transform="translate(29 22) rotate(18)"><rect x="-2" y="-6" width="4" height="12" fill="{p("grip")}" {st(P, 1.6)}/>'
          f'<path d="M-3.5 -6V-44L0 -51L3.5 -44V-6Z" fill="{p("blade")}" {st(P, 1.8)}/><path d="M0 -49L3.5 -44V-6H0Z" fill="{p("bladeD")}"/>'
          + (f'<path d="M3.5 -38L1.5 -36L3.5 -34" fill="{P.get("bg", "#1b2030")}" {st(P, 1)}/>' if P.get('worn') else '')
          + f'<rect x="-9" y="-9" width="18" height="4.5" rx="2" fill="{p("guard")}" {st(P, 1.6)}/><circle cy="8" r="3" fill="{p("guard")}" {st(P, 1.4)}/></g>')
    s += f'<circle cy="-22" r="30" fill="{p("helm")}" {st(P, 2.4)}/>'
    s += f'<path d="M12 -49.5A30 30 0 0 1 12 5.5A40 40 0 0 0 12 -49.5Z" fill="{p("helmD")}"/>'
    s += f'<ellipse cx="-12" cy="-40" rx="8" ry="4" fill="{p("hi")}" opacity=".7" transform="rotate(-25 -12 -40)"/>'
    if P.get('hatch'):
        s += hatch(f'{pid}-he', 6, -52, 32, 8, 2.4, P['ink'], .7, P['hatch'])
    if P.get('worn'):
        s += f'<path d="M-6 -46Q-1 -42 -4 -37" stroke="{P["helmD"]}" stroke-width="2.4" fill="none"/><path d="M-7 -46Q-2 -42 -5 -37" stroke="#fff" stroke-width="1" fill="none" opacity=".6"/>'
        s += f'<path d="M-22 -36L-16 -33M16 -44L22 -40M-20 -10L-24 -6" stroke="{P["ink"]}" stroke-width="1" opacity=".55"/>'
    s += f'<path d="M-20 -20Q-20 -4 -11 1H11Q20 -4 20 -20Z" fill="{p("face")}" {st(P, 2.4)}/>'
    s += f'<g clip-path="url(#{pid}-he)"><rect x="-32" y="-28" width="64" height="9" fill="{p("band")}" {st(P, 2.4)}/></g>'
    s += f'<circle cy="-22" r="30" fill="none" {st(P, 2.4)}/>'
    if P.get('detail'):
        s += ''.join(f'<circle cx="{x}" cy="-23.5" r="1.3" fill="{P["helm"]}" {st(P, .8)}/>' for x in (-22, -11, 0, 11, 22))
    for x in (-8, 8):
        e = P.get('eyes', 1)
        s += f'<ellipse cx="{x}" cy="-11" rx="{3.6*e:.1f}" ry="{4.6*e:.1f}" fill="{p("eye")}"/>'
        s += f'<circle cx="{x+1.1*e:.1f}" cy="{-11-1.8*e:.1f}" r="{1.3*e:.1f}" fill="#fff"/>'
    if P.get('worn'):
        s += f'<path d="M-15 -17L-2 -15M2 -15L15 -17" stroke="{P["ink"]}" stroke-width="2" stroke-linecap="round"/>'
        s += f'<rect x="8" y="-8" width="8" height="4" rx="1" fill="#e9e1cf" {st(P, 1)} transform="rotate(-20 12 -6)"/>'
    s += f'<g clip-path="url(#{pid}-fc)">' + ''.join(f'<ellipse cx="{x}" cy="-4.5" rx="3.3" ry="1.9" fill="{p("blush")}" opacity="{P.get("blushOp", .75)}"/>' for x in (-12.5, 12.5)) + '</g>'
    s += f'<path d="M-3 -4Q0 {"-3.5" if P.get("worn") else "-1.5"} 3 -4" fill="none" {st(P, 1.6)}/>'
    s += f'<circle cx="-19" cy="20" r="5.5" fill="{p("hand")}" {st(P, 2)}/>'
    s += f'<path d="M-50 2H-12V24Q-14 42 -31 50Q-48 42 -50 24Z" fill="{p("shield")}" {st(P, 2.4)}/>'
    s += f'<path d="M-31 2H-12V24Q-14 42 -31 50Z" fill="{p("shieldD")}"/>'
    s += f'<path d="M-46 6H-16V24Q-18 38 -31 45Q-44 38 -46 24Z" fill="none" stroke="{p("trim")}" stroke-width="2.2"/>'
    s += f'<rect x="-33" y="9" width="4" height="32" fill="{p("cross")}"/><rect x="-42" y="18" width="22" height="4" fill="{p("cross")}"/>'
    if P.get('hatch'):
        s += hatch(f'{pid}-sh', -31, 2, -10, 52, 2.4, P['ink'], .7, P['hatch'])
    if P.get('worn'):
        s += f'<path d="M-50 10L-44 14L-48 18Z" fill="{P.get("bg", "#1b2030")}"/><path d="M-40 30L-36 36L-38 42M-22 8L-26 14" stroke="{P["ink"]}" stroke-width="1.2" fill="none"/>'
        s += f'<ellipse cx="-24" cy="32" rx="4" ry="2.5" fill="#6b5238" opacity=".6"/>'
    s += f'<path d="M-50 2H-12V24Q-14 42 -31 50Q-48 42 -50 24Z" fill="none" {st(P, 2.4)}/>'
    s += f'<circle cx="29" cy="22" r="5.5" fill="{p("hand")}" {st(P, 2)}/>'
    return s


def arm(sx, sy, hx, hy, col='#3a86d6', ink='#1b1630'):
    # A sleeve from the shoulder to the hand (drawn under the hand).
    return (f'<path d="M{sx} {sy}L{hx} {hy}" stroke="{ink}" stroke-width="9.6" stroke-linecap="round"/>'
            f'<path d="M{sx} {sy}L{hx} {hy}" stroke="{col}" stroke-width="6.2" stroke-linecap="round"/>')

def mark(n):
    # Rig marker: what follows belongs to part n (rig.py); a plain comment when drawn whole.
    return f'<!--@{n}-->'


def chibi_hd():
    I = '#1b1630'
    d = ('<defs>' + rg('ch-helm', [(0, '#ffffff', None), (.35, '#dfe6ee', None), (.8, '#a8b4c4', None), (1, '#7d8a9c', None)], .32, .25, .85)
         + lg('ch-tun', [(0, '#4b9cec'), (.55, '#3a86d6'), (1, '#215a9e')], 1, .3)
         + lg('ch-sh', [(0, '#56a6f0'), (1, '#1f5596')], 1, 1)
         + lg('ch-rim', [(0, '#eef2f7'), (1, '#8794a6')], 1, 1)
         + rg('ch-face', [(0, '#ffe2c4', None), (1, '#eab48a', None)], .4, .3, .9)
         + lg('ch-bl', [(0, '#ffffff'), (.5, '#dfe6ee'), (1, '#9aa7b8')], 1, 0)
         + lg('ch-gold', [(0, '#ffe58a'), (1, '#c99a22')], 0, 1)
         + lg('ch-plume', [(0, '#ff6b5a'), (1, '#b8302a')], 1, 1)
         + clip('ch-faceclip', '<path d="M-20 -20Q-20 -4 -11 1H11Q20 -4 20 -20Z"/>')
         + clip('ch-helmclip', '<circle cy="-22" r="30"/>')
         + '</defs>')
    s = d + '<ellipse cy="57" rx="31" ry="5.5" fill="#000" opacity=".22"/><ellipse cy="57" rx="22" ry="3.6" fill="#000" opacity=".25"/>'
    s += f'<path d="M-2 -48Q6 -71 28 -64Q15 -59 10 -46Z" fill="url(#ch-plume)" stroke="{I}" stroke-width="1.8" stroke-linejoin="round"/>'
    s += '<path d="M2 -51Q9 -63 22 -63M4 -48Q11 -58 21 -60M6 -46Q12 -53 18 -56" stroke="#7a1d18" stroke-width=".8" fill="none" opacity=".6"/>'
    for x in (-17, 4):
        s += mark('legL' if x < 0 else 'legR')
        s += f'<rect x="{x}" y="40" width="13" height="15" rx="5" fill="#2a3550" stroke="{I}" stroke-width="1.8"/>'
        s += f'<rect x="{x-1}" y="39" width="15" height="5" rx="2.5" fill="#3b4a6e" stroke="{I}" stroke-width="1.4"/>'
        s += f'<path d="M{x+3} 46V52" stroke="#fff" stroke-width="1.2" opacity=".25" stroke-linecap="round"/>'
    s += mark('body')
    s += f'<path d="M-20 4H20L25 44Q25 47 22 47H-22Q-25 47 -25 44Z" fill="url(#ch-tun)" stroke="{I}" stroke-width="1.8"/>'
    s += '<path d="M-12 8Q-14 26 -15 44M12 10Q14 28 15 44" stroke="#1c4a84" stroke-width="1.4" fill="none" opacity=".6"/>'
    s += '<rect x="-3" y="5" width="6" height="27" fill="#f4f7fb"/><path d="M-3 5V32" stroke="#c5d0de" stroke-width="1"/>'
    s += '<path d="M-23.5 43.5H23.5" stroke="url(#ch-gold)" stroke-width="2.6"/>' + ''.join(f'<circle cx="{x}" cy="43.5" r=".9" fill="#7a5a12"/>' for x in range(-20, 21, 5))
    s += f'<rect x="-24" y="32" width="48" height="6" fill="#6b4a2b" stroke="{I}" stroke-width="1.4"/><path d="M-24 33.6H24" stroke="#8a6440" stroke-width=".8"/>'
    s += f'<rect x="12" y="35" width="8" height="8" rx="1.5" fill="#5a3c22" stroke="{I}" stroke-width="1.2"/><path d="M12 38H20" stroke="{I}" stroke-width=".8"/>'
    s += f'<rect x="-4.5" y="30.5" width="9" height="9" rx="1.5" fill="url(#ch-gold)" stroke="{I}" stroke-width="1.4"/><rect x="-2" y="33" width="4" height="4" fill="none" stroke="#7a5a12" stroke-width=".9"/>'
    s += mark('weapon')
    s += (f'<g transform="translate(29 22) rotate(18)"><rect x="-2" y="-6" width="4" height="12" fill="#5a3c22" stroke="{I}" stroke-width="1.3"/>'
          '<path d="M-2 -3H2M-2 0H2M-2 3H2" stroke="#2e1d10" stroke-width=".7"/>'
          f'<path d="M-3.6 -6V-44L0 -51.5L3.6 -44V-6Z" fill="url(#ch-bl)" stroke="{I}" stroke-width="1.5"/><path d="M0 -46V-8" stroke="#8b97a7" stroke-width="1"/>'
          '<path d="M-2.5 -42L-2.5 -10" stroke="#fff" stroke-width=".7" opacity=".8"/>'
          f'<path d="M-10 -9.5Q0 -5 10 -9.5V-5Q0 -1 -10 -5Z" fill="url(#ch-gold)" stroke="{I}" stroke-width="1.3"/>'
          f'<circle cy="8.5" r="3.2" fill="url(#ch-gold)" stroke="{I}" stroke-width="1.2"/><circle cy="8.5" r="1.3" fill="#d8433a"/></g>')
    s += mark('body')
    s += f'<circle cy="-22" r="30" fill="url(#ch-helm)" stroke="{I}" stroke-width="1.8"/>'
    s += '<path d="M0 -52V-29" stroke="#8794a6" stroke-width="1.6"/><path d="M1 -51V-29" stroke="#fff" stroke-width=".6" opacity=".6"/>'
    s += '<ellipse cx="-13" cy="-41" rx="8.5" ry="4" fill="#fff" opacity=".85" transform="rotate(-28 -13 -41)"/><circle cx="-4" cy="-47" r="1.6" fill="#fff" opacity=".9"/>'
    s += f'<path d="M-20 -20Q-20 -4 -11 1H11Q20 -4 20 -20Z" fill="url(#ch-face)" stroke="{I}" stroke-width="1.8"/>'
    s += '<path d="M-20 -20H20V-16Q0 -13 -20 -16Z" fill="#000" opacity=".12"/>'
    s += (f'<g clip-path="url(#ch-helmclip)"><rect x="-32" y="-28" width="64" height="9" fill="url(#ch-tun)" stroke="{I}" stroke-width="1.8"/>'
          '<path d="M-29 -26H29" stroke="#8cc4f8" stroke-width="1" opacity=".7"/></g>')
    s += f'<circle cy="-22" r="30" fill="none" stroke="{I}" stroke-width="1.8"/>'
    s += ''.join(f'<circle cx="{x}" cy="-23.5" r="1.4" fill="url(#ch-gold)" stroke="{I}" stroke-width=".7"/>' for x in (-19, -9.5, 0, 9.5, 19))
    s += ''.join(f'<circle cx="{x}" cy="-23.5" r="3.2" fill="url(#ch-rim)" stroke="{I}" stroke-width="1.2"/>' for x in (-26, 26))
    s += f'<path d="M-12.5 -17.5Q-8 -19.5 -4 -17.5M4 -17.5Q8 -19.5 12.5 -17.5" stroke="#8a5a3a" stroke-width="1.4" fill="none" stroke-linecap="round"/>'
    for x in (-8, 8):
        s += f'<ellipse cx="{x}" cy="-11" rx="3.7" ry="4.8" fill="{I}"/><ellipse cx="{x}" cy="-9.5" rx="2.2" ry="2.4" fill="#3a5f9a"/>'
        s += f'<circle cx="{x+1.2}" cy="-13" r="1.4" fill="#fff"/><circle cx="{x-1.2}" cy="-8.6" r=".7" fill="#fff" opacity=".8"/>'
    s += '<ellipse cx="0" cy="-6.6" rx=".9" ry=".6" fill="#c98a6a"/>'
    s += '<g clip-path="url(#ch-faceclip)">' + ''.join(f'<ellipse cx="{x}" cy="-4.5" rx="3.4" ry="1.9" fill="#f28b8b" opacity=".6"/>' for x in (-12.5, 12.5)) + '</g>'
    s += f'<path d="M-3 -3.6Q0 -1.2 3 -3.6" fill="none" stroke="{I}" stroke-width="1.3" stroke-linecap="round"/>'
    sh = 'M-50 2H-12V24Q-14 42 -31 50Q-48 42 -50 24Z'
    # The shield hand grips from behind, so it's drawn first and the shield covers it.
    s += mark('off') + arm(-16, 8, -19, 20)
    s += f'<circle cx="-19" cy="20" r="5.6" fill="url(#ch-face)" stroke="{I}" stroke-width="1.6"/>'
    s += f'<path d="{sh}" fill="url(#ch-rim)" stroke="{I}" stroke-width="1.8"/>'
    s += f'<path d="M-47 5H-15V24Q-17 39 -31 46.5Q-45 39 -47 24Z" fill="url(#ch-sh)" stroke="{I}" stroke-width="1"/>'
    s += '<path d="M-44 8H-18V24Q-20 36 -31 42.5Q-42 36 -44 24Z" fill="none" stroke="url(#ch-gold)" stroke-width="1.8"/>'
    s += f'<path d="M-33.5 10H-28.5V18H-20.5V23H-28.5V40H-33.5V23H-41.5V18H-33.5Z" fill="#f4f7fb" stroke="{I}" stroke-width="1"/>'
    s += '<path d="M-33.5 10V40M-41.5 18H-28.5" stroke="#fff" stroke-width=".8" opacity=".8"/><path d="M-28.5 23V40" stroke="#b5c2d2" stroke-width="1"/>'
    s += ''.join(f'<circle cx="{x}" cy="{y}" r=".9" fill="#5d6878"/>' for x, y in ((-48.5, 4), (-13.5, 4), (-48.5, 20), (-13.5, 20), (-41, 38), (-21, 38)))
    s += '<path d="M-46 4Q-40 3 -34 3.5" stroke="#fff" stroke-width="1.4" fill="none" opacity=".8" stroke-linecap="round"/>'
    s += mark('weapon') + arm(16, 8, 29, 22)
    for cx, cy in ((29, 22),):
        s += f'<circle cx="{cx}" cy="{cy}" r="5.6" fill="url(#ch-face)" stroke="{I}" stroke-width="1.6"/><circle cx="{cx-1.6}" cy="{cy-1.8}" r="1.6" fill="#fff" opacity=".4"/>'
    return s


# ------------------------------------------------------------------ hollow ----
def hollow_base(P, pid='h'):
    p = lambda k: P[k]
    ht = 'M-46 -12H-14V8Q-15 30 -30 42Q-45 30 -46 8Z'
    bp = 'M-21 -16Q-24 6 -20 18H20Q24 6 21 -16Q0 -22 -21 -16Z'
    s = '<defs>' + clip(f'{pid}-bp', f'<path d="{bp}"/>') + clip(f'{pid}-ht', f'<path d="{ht}"/>') + clip(f'{pid}-hm', '<path d="M-15 -50H15V-24Q15 -20 11 -20H-11Q-15 -20 -15 -24Z"/>') + '</defs>'
    s += f'<ellipse cy="57" rx="32" ry="5" fill="#000" opacity="{p("shadow")}"/>'
    for sgn in (-1, 1):
        x = -15 if sgn < 0 else 4
        s += f'<rect x="{x}" y="28" width="11" height="21" fill="{p("pl")}" {st(P, 2)}/>'
        s += f'<circle cx="{x+5.5}" cy="34" r="5" fill="{p("pll")}" {st(P, 1.4)}/>'
        s += f'<path d="M{x-1} 48H{x+12}L{x+12+sgn*3} 54H{x-1-(sgn<0)*3}Z" fill="{p("pld")}" {st(P, 1.8)}/>'
    s += f'<path d="M-20 16H20L22 30H-22Z" fill="{p("pl")}" {st(P, 2)}/><path d="M-21 21H21M-21.6 26H21.6" stroke="{p("pld")}" stroke-width="1.4"/>'
    if P.get('tabard'):
        s += f'<path d="M-7 18H7L8 40L4 37L0 42L-4 37L-8 40Z" fill="{p("mb")}" {st(P, 1.6)}/>'
    s += f'<path d="{bp}" fill="{p("pl")}" {st(P, 2.2)}/>'
    s += f'<g clip-path="url(#{pid}-bp)"><rect x="0" y="-22" width="25" height="42" fill="#000" opacity="{p("shade")}"/>'
    if P.get('grime'):
        s += ''.join(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{p("rust")}" opacity=".75"/>' for x, y, rx, ry in ((-12, 8, 5, 3.5), (10, -6, 3, 2.2), (14, 12, 4, 2.6), (-4, -12, 2, 1.4)))
        s += f'<path d="M-15 -14V4M-7 -16V-2M12 -14V0" stroke="{p("verd")}" stroke-width="1.8" opacity=".7" stroke-linecap="round"/>'
    s += '</g>'
    if P.get('hatch'):
        s += hatch(f'{pid}-bp', 2, -22, 24, 20, 2.4, P['ink'], .7, P['hatch'])
    s += f'<path d="M0 -19V18" stroke="{p("pll")}" stroke-width="2"/>'
    s += f'<ellipse cy="-18" rx="11" ry="3.5" fill="{p("glow")}" opacity=".45"/>'
    for sgn in (-1, 1):
        s += f'<ellipse cx="{sgn*22}" cy="-14" rx="10" ry="8" fill="{p("pl")}" {st(P, 2)}/><path d="M{sgn*14} -12Q{sgn*22} -8 {sgn*30} -12" stroke="{p("pld")}" stroke-width="1.4" fill="none"/>'
    s += f'<path d="M24 -8L28 16" stroke="{p("ink")}" stroke-width="{13*P["sw"]:.1f}" stroke-linecap="round"/><path d="M24 -8L28 16" stroke="{p("pl")}" stroke-width="9.5" stroke-linecap="round"/>'
    s += (f'<g transform="translate(28 16) rotate(-8)"><rect x="-2" y="-14" width="4" height="14" fill="{p("leath")}" {st(P, 1.4)}/>'
          f'<circle cy="-16" r="3" fill="{p("pld")}" {st(P, 1.2)}/><rect x="-10" y="-1" width="20" height="4" fill="{p("pld")}" {st(P, 1.4)}/>'
          f'<path d="M-3.5 3V28L-1 25L1 31L3.5 27V3Z" fill="{p("blade")}" {st(P, 1.6)}/><path d="M0 3V28.5L1 31L3.5 27V3Z" fill="{p("bladeD")}"/></g>')
    s += f'<circle cx="28" cy="16" r="5.5" fill="{p("pld")}" {st(P, 1.8)}/>'
    s += f'<path d="M-15 -50H15V-24Q15 -20 11 -20H-11Q-15 -20 -15 -24Z" fill="{p("pl")}" {st(P, 2.2)}/>'
    s += f'<path d="M5 -50H15V-24Q15 -20 11 -20H5Z" fill="#000" opacity="{p("shade")}"/><path d="M0 -50V-20" stroke="{p("pll")}" stroke-width="1.6"/>'
    if P.get('hatch'):
        s += hatch(f'{pid}-hm', 4, -52, 16, -18, 2.2, P['ink'], .7, P['hatch'])
    s += f'<path d="M-15 -45H15" stroke="{p("pld")}" stroke-width="1.4"/>'
    s += f'<rect x="-13" y="-39.5" width="11" height="6" rx="2" fill="{p("glow")}" opacity=".25"/><rect x="2" y="-39.5" width="11" height="6" rx="2" fill="{p("glow")}" opacity=".25"/>'
    s += f'<rect x="-12" y="-38" width="9" height="3" fill="{p("slit")}"/><rect x="3" y="-38" width="9" height="3" fill="{p("slit")}"/>'
    sl = P.get('slitScale', 1)
    if sl > 1:
        s += f'<rect x="-13" y="{-36.5-2*sl:.1f}" width="11" height="{4*sl:.1f}" fill="{p("slit")}"/><rect x="2" y="{-36.5-2*sl:.1f}" width="11" height="{4*sl:.1f}" fill="{p("slit")}"/>'
    s += f'<rect x="-10.5" y="{-36.5-.8*sl:.1f}" width="6" height="{1.6*sl:.1f}" fill="{p("glow")}"/><rect x="4.5" y="{-36.5-.8*sl:.1f}" width="6" height="{1.6*sl:.1f}" fill="{p("glow")}"/>'
    s += ''.join(f'<circle cx="{x}" cy="{y}" r=".9" fill="{p("slit")}"/>' for x, y in ((6, -29), (9, -29), (6, -26), (9, -26)))
    if P.get('grime'):
        s += f'<ellipse cx="-9" cy="-46" rx="3" ry="1.8" fill="{p("rust")}" opacity=".8"/><path d="M11 -44V-34" stroke="{p("verd")}" stroke-width="1.6" opacity=".7"/>'
    s += f'<path d="M-8 -20Q-14 -30 -10 -40M8 -18Q16 -28 12 -38" stroke="{p("glow")}" stroke-width="1.6" fill="none" opacity=".3"/>'
    s += f'<path d="{ht}" fill="{p("pld")}" {st(P, 2.2)}/>'
    s += f'<g clip-path="url(#{pid}-ht)"><path d="M-44 2L-30 -8L-16 2V10L-30 0L-44 10Z" fill="{p("mb")}" opacity=".85"/>'
    if P.get('grime'):
        s += ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{p("pit")}" opacity=".7"/>' for x, y, r in ((-38, -4, 1.2), (-22, 16, 1.5), (-34, 22, 1), (-26, 30, 1.3), (-40, 12, .9), (-20, -6, 1)))
        s += f'<path d="M-46 -12H-14" stroke="{p("rust")}" stroke-width="3" opacity=".7"/>'
    s += f'<rect x="-30" y="-14" width="18" height="60" fill="#000" opacity="{p("shade")*.8:.2f}"/></g>'
    if P.get('hatch'):
        s += hatch(f'{pid}-ht', -30, -14, -14, 44, 2.6, P['ink'], .7, P['hatch'])
    s += f'<path d="{ht}" fill="none" {st(P, 2.2)}/>'
    return s


def hollow_hd():
    I = '#100d0b'
    d = ('<defs>' + lg('hh-pl', [(0, '#9aa2ab'), (.45, '#6a727b'), (1, '#33383e')], 1, .4)
         + lg('hh-pld', [(0, '#5a6169'), (1, '#24282c')], 1, .6)
         + rg('hh-glow', [(0, '#c8f0ff', .9), (.35, '#7fd4ff', .55), (1, '#7fd4ff', 0)], .5, .5, .5)
         + lg('hh-bl', [(0, '#c7ccd2'), (.5, '#8e959c'), (1, '#5a6067')], 1, 0)
         + lg('hh-tab', [(0, '#4a76a6'), (1, '#223a58')], 0, 1)
         + '<pattern id="hh-mail" width="3" height="2.4" patternUnits="userSpaceOnUse"><path d="M0 2.4Q1.5 0 3 2.4" fill="none" stroke="#2a2e33" stroke-width=".7"/></pattern>'
         + clip('hh-bp', '<path d="M-21 -16Q-24 6 -20 18H20Q24 6 21 -16Q0 -22 -21 -16Z"/>')
         + clip('hh-sh', '<path d="M-46 -12H-14V8Q-15 30 -30 42Q-45 30 -46 8Z"/>') + '</defs>')
    s = d + '<ellipse cy="57" rx="33" ry="5.5" fill="#000" opacity=".35"/><ellipse cy="57" rx="22" ry="3.5" fill="#000" opacity=".3"/>'
    s += '<rect x="-14" y="24" width="28" height="10" fill="url(#hh-mail)"/><rect x="-14" y="24" width="28" height="10" fill="#3a3f45" opacity=".5"/>'
    for sgn in (-1, 1):
        x = -15 if sgn < 0 else 4
        s += f'<path d="M{x} 28H{x+11}L{x+10} 49H{x+1}Z" fill="url(#hh-pl)" stroke="{I}" stroke-width="1.6"/>'
        s += f'<path d="M{x+5.5} 38V48" stroke="#b5bcc4" stroke-width=".8" opacity=".6"/>'
        s += f'<ellipse cx="{x+5.5}" cy="34" rx="5.6" ry="5" fill="url(#hh-pl)" stroke="{I}" stroke-width="1.3"/><circle cx="{x+5.5}" cy="34" r="1.4" fill="#2a2e33"/>'
        s += f'<path d="M{x-1} 48H{x+12}L{x+12+sgn*3} 54H{x-1-(sgn<0)*3}Z" fill="url(#hh-pld)" stroke="{I}" stroke-width="1.5"/>'
        s += f'<path d="M{x+1} 51H{x+11}" stroke="#7a828b" stroke-width=".8"/>'
    s += f'<path d="M-7 18H7L8 44L4 40L1 46L-3 40L-8 44Z" fill="url(#hh-tab)" stroke="{I}" stroke-width="1.3"/>'
    s += '<path d="M-5 22L-5.5 38M3 22L4 37" stroke="#162638" stroke-width=".9" opacity=".8"/><path d="M-4 26L4 26" stroke="#c9a24a" stroke-width="1" opacity=".7"/>'
    for k, y in enumerate((16, 21, 26)):
        s += f'<path d="M{-20-k} {y}H{20+k}L{21+k} {y+5}H{-21-k}Z" fill="url(#hh-pl)" stroke="{I}" stroke-width="1.3"/>'
        s += ''.join(f'<circle cx="{xx}" cy="{y+2.5}" r=".7" fill="#c3c9cf"/>' for xx in (-17-k, 17+k))
    s += f'<path d="M-21 -16Q-24 6 -20 18H20Q24 6 21 -16Q0 -22 -21 -16Z" fill="url(#hh-pl)" stroke="{I}" stroke-width="1.8"/>'
    s += '<g clip-path="url(#hh-bp)">'
    s += '<path d="M-21 -16Q-24 6 -20 18" stroke="#c9a24a" stroke-width="1.4" fill="none" opacity=".45" transform="translate(2.5 0)"/><path d="M21 -16Q24 6 20 18" stroke="#c9a24a" stroke-width="1.4" fill="none" opacity=".45" transform="translate(-2.5 0)"/>'
    s += ''.join(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="#8a5a3a" opacity="{o}"/>' for x, y, rx, ry, o in ((-12, 8, 5, 3.5, .55), (-13, 9, 2.6, 1.8, .7), (10, -6, 3, 2.2, .6), (14, 12, 4, 2.6, .55), (-4, -12, 2, 1.4, .6)))
    s += '<path d="M-15 -14V4M-7 -16V-4M12 -14V0" stroke="#5f8f7f" stroke-width="1.5" opacity=".6" stroke-linecap="round"/>'
    s += '<path d="M-18 -12Q-14 -16 -6 -17" stroke="#fff" stroke-width="1.4" fill="none" opacity=".45" stroke-linecap="round"/></g>'
    s += '<path d="M0 -19V18" stroke="#b5bcc4" stroke-width="1.6"/><path d="M1 -19V18" stroke="#24282c" stroke-width=".8"/>'
    s += '<ellipse cy="-18" rx="14" ry="6" fill="url(#hh-glow)"/>'
    for sgn in (-1, 1):
        for k in range(3):
            s += f'<path d="M{sgn*12} {-20+k*4}Q{sgn*22} {-24+k*4} {sgn*32} {-18+k*4}L{sgn*31} {-12+k*4}Q{sgn*22} {-17+k*4} {sgn*13} {-14+k*4}Z" fill="url(#hh-pl)" stroke="{I}" stroke-width="1.2"/>'
        s += f'<circle cx="{sgn*22}" cy="-17" r="1" fill="#c3c9cf"/>'
    s += f'<path d="M24 -8L28 16" stroke="{I}" stroke-width="12" stroke-linecap="round"/><path d="M24 -8L28 16" stroke="#6a727b" stroke-width="9" stroke-linecap="round"/>'
    s += '<path d="M22.5 -2L28.5 -3.5M24 4L30 2.5M25.4 10L31 8.6" stroke="#2a2e33" stroke-width="1"/>'
    s += (f'<g transform="translate(28 16) rotate(-8)"><rect x="-2" y="-14" width="4" height="14" fill="#4a3322" stroke="{I}" stroke-width="1.2"/>'
          '<path d="M-2 -11L2 -9M-2 -7L2 -5M-2 -3L2 -1" stroke="#2a1a0e" stroke-width=".8"/>'
          f'<circle cy="-16" r="3.2" fill="url(#hh-pld)" stroke="{I}" stroke-width="1.1"/>'
          f'<path d="M-11 0Q-6 -2 0 -1Q6 -2 11 0V3.5Q6 2.5 0 3.5Q-6 2.5 -11 3.5Z" fill="url(#hh-pld)" stroke="{I}" stroke-width="1.2"/>'
          f'<path d="M-3.6 3.5V28L-1.2 25L0.8 31.5L3.6 27V3.5Z" fill="url(#hh-bl)" stroke="{I}" stroke-width="1.4"/>'
          '<path d="M0 5V26" stroke="#4a5057" stroke-width="1"/><path d="M-2.4 6V24" stroke="#e5e9ee" stroke-width=".6" opacity=".7"/>'
          '<path d="M3.6 12L2.4 13.5L3.6 15" fill="none" stroke="#2a2e33" stroke-width=".7"/></g>')
    s += f'<circle cx="28" cy="16" r="5.6" fill="url(#hh-pld)" stroke="{I}" stroke-width="1.5"/><path d="M25 14Q28 12 31 14" stroke="#7a828b" stroke-width=".8" fill="none"/>'
    s += f'<path d="M-15 -50H15V-24Q15 -20 11 -20H-11Q-15 -20 -15 -24Z" fill="url(#hh-pl)" stroke="{I}" stroke-width="1.8"/>'
    s += '<path d="M-15 -50H15V-47H-15Z" fill="#9aa2ab" opacity=".6"/><path d="M0 -50V-20" stroke="#b5bcc4" stroke-width="1.4"/><path d="M1 -50V-20" stroke="#24282c" stroke-width=".7"/>'
    s += '<path d="M-15 -44.5H15" stroke="#2a2e33" stroke-width="1.2"/>' + ''.join(f'<circle cx="{x}" cy="-47" r=".8" fill="#c3c9cf"/>' for x in (-12, -6, 6, 12))
    s += '<ellipse cx="-7.5" cy="-36.5" rx="9" ry="6" fill="url(#hh-glow)"/><ellipse cx="7.5" cy="-36.5" rx="9" ry="6" fill="url(#hh-glow)"/>'
    s += '<rect x="-12" y="-38" width="9" height="3" fill="#060708"/><rect x="3" y="-38" width="9" height="3" fill="#060708"/>'
    s += '<rect x="-10.5" y="-37.3" width="6" height="1.6" fill="#bfeeff"/><rect x="4.5" y="-37.3" width="6" height="1.6" fill="#bfeeff"/>'
    s += ''.join(f'<circle cx="{x}" cy="{y}" r=".85" fill="#060708"/>' for x in (5, 7.5, 10, 12.5) for y in (-30, -27, -24))
    s += '<path d="M-13 -48Q-9 -50 -4 -50" stroke="#fff" stroke-width="1.2" fill="none" opacity=".5"/><ellipse cx="-9" cy="-42" rx="2.6" ry="1.5" fill="#8a5a3a" opacity=".7"/>'
    s += '<path d="M11 -44V-34" stroke="#5f8f7f" stroke-width="1.3" opacity=".6"/>'
    s += '<path d="M-8 -20Q-15 -31 -10 -42Q-8 -46 -11 -50M8 -18Q17 -29 12 -40" stroke="#7fd4ff" stroke-width="1.3" fill="none" opacity=".35"/>'
    s += '<path d="M-5 -20Q-9 -26 -6 -31" stroke="#c8f0ff" stroke-width=".8" fill="none" opacity=".5"/>'
    ht = 'M-46 -12H-14V8Q-15 30 -30 42Q-45 30 -46 8Z'
    s += f'<path d="{ht}" fill="url(#hh-pld)" stroke="{I}" stroke-width="1.8"/>'
    s += '<g clip-path="url(#hh-sh)"><path d="M-44 2L-30 -8L-16 2V10L-30 0L-44 10Z" fill="#4a76a6" opacity=".55"/>'
    s += '<path d="M-44 4L-30 -6L-16 4" stroke="#7fa6d0" stroke-width=".8" fill="none" opacity=".4"/>'
    s += ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#0f1113" opacity=".75"/><circle cx="{x-.3}" cy="{y-.3}" r="{r*.5}" fill="#7a828b" opacity=".4"/>' for x, y, r in ((-38, -4, 1.2), (-22, 16, 1.5), (-34, 22, 1), (-26, 30, 1.3), (-40, 12, .9), (-20, -6, 1), (-30, 10, .8)))
    s += '<path d="M-46 -12H-14" stroke="#8a5a3a" stroke-width="3" opacity=".55"/><path d="M-40 20L-34 26M-20 22L-24 30" stroke="#9aa2ab" stroke-width=".7" opacity=".5"/>'
    s += '<rect x="-30" y="-14" width="18" height="60" fill="#000" opacity=".2"/></g>'
    s += '<path d="M-43.5 -9.5H-16.5V8Q-17.5 28 -30 38.5Q-42.5 28 -43.5 8Z" fill="none" stroke="#7a828b" stroke-width="1" opacity=".7"/>'
    s += ''.join(f'<circle cx="{x}" cy="{y}" r="1" fill="#a7adb3"/>' for x, y in ((-44, -10), (-16, -10), (-44, 6), (-16, 6), (-30, 39)))
    return s


# --------------------------------------------------------------- crossovers ----
def chibi_worn():
    P = dict(CHIBI, ink='#15110e', plume='#8a3a30', boot='#2b2a2e', tunic='#3d5f86', tunicD='#26405e', stripe='#cfc8b8',
             belt='#4a3222', buckle='#a8863a', helm='#8e959c', helmD='#585e66', hi='#d8dde2', face='#d9a986', band='#3d5f86',
             eye='#15110e', blush='#b86a5a', shield='#3d5f86', shieldD='#26405e', trim='#8a7040', cross='#cfc8b8', hand='#d9a986',
             blade='#aab0b6', bladeD='#7d838a', guard='#7a6a4a', grip='#4a3222', shadow=.45, worn=True, hatch=.3, bg='#16181d')
    return chibi_base(P, 'cw')


def hollow_cute():
    I = '#1b1630'
    PL, PLD, PLL, GLOW = '#8e98a4', '#5d6672', '#c3cbd5', '#7fd4ff'
    s = '<ellipse cy="57" rx="28" ry="5" fill="#000" opacity=".3"/>'
    for x in (-12, 3):
        s += f'<rect x="{x}" y="38" width="10" height="13" rx="3" fill="{PL}" stroke="{I}" stroke-width="2.2"/>'
        s += f'<rect x="{x-2}" y="48" width="14" height="7" rx="3.5" fill="{PLD}" stroke="{I}" stroke-width="2.2"/>'
    s += f'<path d="M-6 30H6L7 50L3 47L0 52L-3 47L-7 50Z" fill="{BLUE}" stroke="{I}" stroke-width="2"/>'
    s += f'<path d="M-18 8Q-20 30 -16 40H16Q20 30 18 8Z" fill="{PL}" stroke="{I}" stroke-width="2.4"/>'
    s += f'<path d="M6 9H18Q20 30 16 40H6Z" fill="{PLD}" opacity=".5"/><path d="M0 9V40" stroke="{PLL}" stroke-width="2"/>'
    s += '<ellipse cx="-8" cy="22" rx="3" ry="2" fill="#a86a3a" opacity=".55"/>'
    s += (f'<g transform="translate(26 26) rotate(-10)"><rect x="-2" y="-12" width="4" height="12" fill="#5a3e2b" stroke="{I}" stroke-width="1.6"/>'
          f'<circle cy="-14" r="3" fill="{PLD}" stroke="{I}" stroke-width="1.4"/><rect x="-8" y="-1" width="16" height="4" rx="2" fill="{PLD}" stroke="{I}" stroke-width="1.6"/>'
          f'<path d="M-3.5 3V18L-1 15.5L1 21L3.5 17V3Z" fill="#c9d0d8" stroke="{I}" stroke-width="1.8"/></g>')
    s += f'<circle cx="26" cy="26" r="6" fill="{PL}" stroke="{I}" stroke-width="2"/>'
    s += f'<path d="M-30 -50H30V-10Q30 6 14 6H-14Q-30 6 -30 -10Z" fill="{PL}" stroke="{I}" stroke-width="2.4"/>'
    s += f'<path d="M12 -50H30V-10Q30 6 14 6H12Z" fill="{PLD}" opacity=".55"/><path d="M0 -50V6" stroke="{PLL}" stroke-width="2.4"/>'
    s += f'<path d="M-30 -42H30" stroke="{PLD}" stroke-width="2"/>'
    s += '<path d="M-24 -47Q-16 -50 -6 -49" stroke="#fff" stroke-width="2.6" fill="none" opacity=".6" stroke-linecap="round"/>'
    for x in (-13, 13):
        s += f'<rect x="{x-9}" y="-28" width="18" height="10" rx="5" fill="#0b0d10" stroke="{I}" stroke-width="1.6"/>'
        s += f'<ellipse cx="{x}" cy="-23" rx="11" ry="7" fill="{GLOW}" opacity=".25"/><ellipse cx="{x}" cy="-23" rx="5" ry="3.4" fill="{GLOW}"/><circle cx="{x+1.6}" cy="-24.4" r="1.2" fill="#fff"/>'
    s += ''.join(f'<circle cx="{x}" cy="{y}" r="1.3" fill="#0b0d10"/>' for x, y in ((14, -8), (19, -8), (14, -3), (19, -3)))
    s += '<ellipse cx="-18" cy="-36" rx="3.4" ry="2" fill="#a86a3a" opacity=".6"/>'
    s += f'<path d="M-6 6Q-10 -2 -7 -10" stroke="{GLOW}" stroke-width="1.6" fill="none" opacity=".4"/>'
    sh = 'M-46 4H-16V20Q-17 36 -31 44Q-45 36 -46 20Z'
    s += f'<path d="{sh}" fill="{PLD}" stroke="{I}" stroke-width="2.4"/><path d="M-44 14L-31 6L-18 14V21L-31 13L-44 21Z" fill="{BLUE}"/>'
    s += f'<path d="M-31 4H-16V20Q-17 36 -31 44Z" fill="#000" opacity=".18"/><path d="{sh}" fill="none" stroke="{I}" stroke-width="2.4"/>'
    s += f'<circle cx="-14" cy="20" r="5.5" fill="{PL}" stroke="{I}" stroke-width="2"/>'
    return s


# --------------------------------------------------------- filtered looks ----
def painted(base, pid, seed=3):
    f = (f'<filter id="{pid}-f" x="-10%" y="-10%" width="120%" height="120%">'
         f'<feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="{seed}" result="n"/>'
         '<feColorMatrix in="n" type="matrix" values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .55 0" result="g"/>'
         '<feComposite in="g" in2="SourceAlpha" operator="in" result="gi"/>'
         '<feBlend in="SourceGraphic" in2="gi" mode="overlay" result="b0"/><feBlend in="b0" in2="gi" mode="overlay" result="b"/>'
         f'<feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="{seed+4}" result="w"/>'
         '<feDisplacementMap in="b" in2="w" scale="2.2"/></filter>'
         f'<radialGradient id="{pid}-l" cx=".3" cy=".2" r=".9"><stop offset="0" stop-color="#fff3d6" stop-opacity=".35"/><stop offset=".6" stop-color="#fff3d6" stop-opacity="0"/>'
         '<stop offset="1" stop-color="#1a1030" stop-opacity=".35"/></radialGradient>')
    return f'<defs>{f}</defs><g filter="url(#{pid}-f)">{base}</g>'


def rough(base, pid, scale=1.6, freq=.18):
    return (f'<defs><filter id="{pid}-r" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="{freq}" numOctaves="2" seed="7"/>'
            f'<feDisplacementMap in="SourceGraphic" scale="{scale}"/></filter></defs><g filter="url(#{pid}-r)">{base}</g>')


def felt(base, pid):
    return (f'<defs><filter id="{pid}-p" x="-10%" y="-10%" width="120%" height="120%">'
            '<feTurbulence type="fractalNoise" baseFrequency="2.2" numOctaves="1" seed="2" result="n"/>'
            '<feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .35 0" result="g"/>'
            '<feComposite in="g" in2="SourceAlpha" operator="in" result="gi"/>'
            '<feMorphology in="SourceAlpha" operator="dilate" radius="1.2" result="d"/>'
            '<feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="1" seed="5" result="n2"/>'
            '<feDisplacementMap in="d" in2="n2" scale="2.4" result="fuzz"/>'
            '<feFlood flood-color="#000" flood-opacity=".18"/><feComposite in2="fuzz" operator="in" result="fz"/>'
            '<feMerge><feMergeNode in="fz"/><feMergeNode in="SourceGraphic"/><feMergeNode in="gi"/></feMerge></filter></defs>'
            f'<g filter="url(#{pid}-p)">{base}</g>')


def glowing(base, pid, color='#7fd4ff'):
    return (f'<defs><filter id="{pid}-g" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur in="SourceGraphic" stdDeviation="2.2" result="b"/>'
            f'<feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>'
            f'<g filter="url(#{pid}-g)">{base}</g>')


def render3d(base, pid, light='#ffffff', k=.6):
    """Glossy 3D-render look: each part's brightness becomes height, lit from the top left."""
    return (f'<defs><filter id="{pid}-3" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">'
            '<feColorMatrix in="SourceGraphic" type="luminanceToAlpha" result="h0"/><feGaussianBlur in="h0" stdDeviation="2.4" result="h"/>'
            f'<feSpecularLighting in="h" surfaceScale="3" specularConstant=".9" specularExponent="14" lighting-color="{light}" result="s"><feDistantLight azimuth="225" elevation="50"/></feSpecularLighting>'
            '<feComposite in="s" in2="SourceAlpha" operator="in" result="si"/>'
            f'<feComposite in="SourceGraphic" in2="si" operator="arithmetic" k2="1" k3="{k}" result="lit"/>'
            '<feOffset in="SourceAlpha" dx="-2.5" dy="-2.5" result="o"/><feComposite in="SourceAlpha" in2="o" operator="out" result="edge"/>'
            '<feGaussianBlur in="edge" stdDeviation="1.4" result="eb"/><feFlood flood-color="#0a0614" flood-opacity=".45"/><feComposite in2="eb" operator="in"/>'
            '<feComposite in2="SourceAlpha" operator="in" result="ao"/>'
            '<feMerge><feMergeNode in="lit"/><feMergeNode in="ao"/></feMerge></filter></defs>'
            f'<g filter="url(#{pid}-3)">{base}</g>')


def cel(base, pid, rim='#ffffff', shade='#140c2a'):
    """Cel shading: a hard shadow band on the right of the silhouette and a thin rim light on the left."""
    return (f'<defs><filter id="{pid}-c" x="-10%" y="-10%" width="120%" height="120%">'
            '<feOffset in="SourceAlpha" dx="-8" dy="-2" result="o"/><feComposite in="SourceAlpha" in2="o" operator="out" result="band"/>'
            f'<feFlood flood-color="{shade}" flood-opacity=".34"/><feComposite in2="band" operator="in" result="sh"/>'
            '<feOffset in="SourceAlpha" dx="1.6" dy="1.6" result="o2"/><feComposite in="SourceAlpha" in2="o2" operator="out" result="rimband"/>'
            f'<feFlood flood-color="{rim}" flood-opacity=".7"/><feComposite in2="rimband" operator="in" result="rm"/>'
            '<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="sh"/><feMergeNode in="rm"/></feMerge></filter></defs>'
            f'<g filter="url(#{pid}-c)">{base}</g>')


INK_CHIBI = dict(CHIBI, ink='#2a2320', sw=1.15, plume='#c94a3a', boot='#f4efe4', tunic=BLUE, tunicD='#2f6fb5', stripe='#f4efe4',
                 belt='#f4efe4', buckle='#f4efe4', helm='#f4efe4', helmD='#e3dccd', hi='#f4efe4', face='#f4efe4', band=BLUE,
                 eye='#2a2320', blush='#f4efe4', shield=BLUE, shieldD='#2f6fb5', trim='#f4efe4', cross='#f4efe4', hand='#f4efe4',
                 blade='#f4efe4', bladeD='#e3dccd', guard='#f4efe4', grip='#f4efe4', shadow=.15, hatch=.45)
INK_HOLLOW = dict(HOLLOW, ink='#2a2320', sw=1.15, pl='#f4efe4', pld='#e3dccd', pll='#f4efe4', glow='#3a86d6', mb='#3a86d6',
                  leath='#f4efe4', blade='#f4efe4', bladeD='#e3dccd', slit='#2a2320', shade=.0, hatch=.5, shadow=.15, grime=False)
PLUSH = dict(CHIBI, ink='#ffffff', sw=.7, dash='1.6 1.6', plume='#f2766a', boot='#46557a', tunic='#5b9ee6', tunicD='#4688d0',
             stripe='#fdfaf3', belt='#9a7552', buckle='#f7d56a', helm='#d9e0e8', helmD='#bcc6d2', hi='#ffffff', face='#f7d7b8',
             band='#5b9ee6', eye='#2b2540', blush='#f59a9a', shield='#5b9ee6', shieldD='#4688d0', trim='#f7d56a', cross='#fdfaf3',
             hand='#f7d7b8', blade='#e9eef4', bladeD='#cbd4de', guard='#f7d56a', grip='#9a7552', shadow=.25)
SPECTRAL = dict(HOLLOW, ink='#9fe6ff', sw=.8, pl='#2a6f9e', pld='#1d4f78', pll='#bff0ff', rust='#7fd4ff', verd='#bff0ff',
                glow='#e6fbff', mb='#7fd4ff', leath='#2a6f9e', blade='#bff0ff', bladeD='#7fd4ff', slit='#e6fbff', pit='#bff0ff',
                shade=.15, hatch=0, shadow=.25, grime=False)

PX_CHIBI = ['#1b1630', '#e2473b', '#2a3550', BLUE, BLUE_D, '#eef3f8', '#6b4a2b', GOLD, '#c9d3de', '#9aa7b8', '#ffffff', '#f4cda4', '#f28b8b', '#b9c3cf']
PX_HOLLOW = ['#15110e', '#5d646c', '#3a3f45', '#868d95', '#8a5a3a', '#5f8f7f', '#7fd4ff', '#3d5f86', '#5a3e2b', '#949ba2', '#6c737a', '#0b0d10']


def px(src_id):
    return f'<image class="px" data-src="{src_id}" x="-66" y="-70" width="132" height="132" style="image-rendering:pixelated"/>'


def chibi_src(e=1): return lambda: chibi_base(dict(CHIBI, eyes=e, blushOp=.75 if e == 1 else 0), 'cs')
def hollow_src(sl=1): return lambda: hollow_base(dict(HOLLOW, tabard=True, slitScale=sl, pl='#6a727b', pll='#9aa2ab', pld='#454a51'), 'hs')

# (name, description, background, symbol svg, pixel source or None)
VARIANTS = [
 ("Chibi knight · HD", "High detail: gradients, rivets, embroidered hem, gem pommel, bevelled shield", "#1b2030", chibi_hd),
 ("Chibi knight · Painted", "Hand-painted texture: grain, soft light, slightly wobbly edges", "#1b2030", lambda: painted(chibi_base(CHIBI, 'cp'), 'cp')),
 ("Chibi knight · Ink sketch", "Pen and hatching on paper, only the blue kept", "#efe9dc", lambda: rough(chibi_base(INK_CHIBI, 'ci'), 'ci')),
 ("Chibi knight · 3D render", "The HD knight lit like a glossy 3D model: highlights and soft shading on every part", "#1b2030", lambda: render3d(chibi_hd(), 'c3')),
 ("Chibi knight · Cel-shaded", "The HD knight in anime cel shading: a hard shadow side and a bright rim light", "#1b2030", lambda: cel(chibi_hd(), 'cc')),
 ("Chibi knight · Plush", "A felt toy: soft colours, fuzzy edge, white stitching", "#2a2f45", lambda: felt(chibi_base(PLUSH, 'cf'), 'cf')),
 ("Chibi knight · Battle-worn", "Same little knight, gritty: muted, dented helm, bandage, chipped shield", "#16181d", chibi_worn),
 ("Hollow knight · HD", "High detail: lames and rivets, mail at the joints, glow, tattered blue tabard", "#16181d", hollow_hd),
 ("Hollow knight · Painted", "Hand-painted texture over the original", "#16181d", lambda: painted(hollow_base(dict(HOLLOW, tabard=True), 'hp'), 'hp', 9)),
 ("Hollow knight · Ink sketch", "Pen and hatching on paper, blue glow kept", "#efe9dc", lambda: rough(hollow_base(INK_HOLLOW, 'hi'), 'hi')),
 ("Hollow knight · 3D render", "The HD knight lit like polished, pitted metal, with a cold blue key light", "#16181d", lambda: render3d(hollow_hd(), 'h3', '#cfeaff', .75)),
 ("Hollow knight · Cel-shaded", "The HD knight in cel shading with a blue rim light", "#16181d", lambda: cel(hollow_hd(), 'hc', '#7fd4ff', '#000000')),
 ("Hollow knight · Spectral", "A ghost of the knight: translucent blue armour, glowing lines", "#07090f", lambda: glowing(hollow_base(SPECTRAL, 'hg'), 'hg')),
 ("Hollow knight · Little", "The cute crossover: chibi proportions, big helm, glowing eyes", "#1b2030", hollow_cute),
]
PIXEL = {}
_OLD_PIXEL = {'chibi64': (chibi_src(1.2), 64, PX_CHIBI), 'chibi32': (chibi_src(1.7), 32, PX_CHIBI),
         'hollow64': (hollow_src(1.4), 64, PX_HOLLOW + ['#6a727b', '#9aa2ab', '#454a51']), 'hollow32': (hollow_src(2), 32, PX_HOLLOW + ['#6a727b', '#9aa2ab', '#454a51'])}
