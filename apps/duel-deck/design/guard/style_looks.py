# Kawaii and Bloody looks for the chibi units (the user, 2026-12-22: Bloody and Kawaii should
# have their own designs, then their own animations). Each look is an overlay (plus, for some,
# a recolour) laid on any unit, so a picked look can go to all of them. Shown on four units.
# Run: python3 style_looks.py -> kawaii-looks.html, worn-looks.html
import re
from celvars import softv
from attack import archer, berserker
from support import medic
from defense import bulwark, I

SAMPLES = [("Archer", archer), ("Medic", medic), ("Berserker", berserker), ("Bulwark", bulwark)]

# The game's Kawaii recolour (src/board/chibi.ts KAWAII_RECOLOUR): blues to pinks.
PINK = [("#4b9cec", "#ff8fc8"), ("#3a86d6", "#f06aae"), ("#215a9e", "#b83a7e"), ("#56a6f0", "#ff9fd0"),
        ("#1f5596", "#a8346f"), ("#1c4a84", "#8e2a5e"), ("#8cc4f8", "#ffc4e2"), ("#7fc0ff", "#ffbde0"), ("#2a6fc2", "#d4489a")]
PASTEL = [("#4b9cec", "#c6b3ff"), ("#3a86d6", "#ad97f5"), ("#215a9e", "#7c66c9"), ("#56a6f0", "#cdbdff"),
          ("#1f5596", "#6f5ab8"), ("#1c4a84", "#5f4ca6"), ("#8cc4f8", "#e4dbff"), ("#7fc0ff", "#dcd0ff"), ("#2a6fc2", "#9a83ea")]
# Grim: the blues go grey-blue and the steel darker.
GRIM = [("#4b9cec", "#7d8ea3"), ("#3a86d6", "#6a7b90"), ("#215a9e", "#46546a"), ("#56a6f0", "#8495a8"),
        ("#1f5596", "#3f4c5f"), ("#1c4a84", "#384456"), ("#8cc4f8", "#a9b5c2"), ("#7fc0ff", "#a1aebb"), ("#2a6fc2", "#56667c"),
        ("#ffe2c4", "#ecd2b8"), ("#eab48a", "#cf9e7c")]


def recolour(svg, table):
    for a, b in table:
        svg = re.sub(a, b, svg, flags=re.I)
    return svg


def heart(x, y, r, fill, stroke=I, sw=1.0):
    return (f'<path d="M{x} {y + r*.9}C{x - r*1.4} {y - r*.1} {x - r*.9} {y - r*1.2} {x} {y - r*.45}'
            f'C{x + r*.9} {y - r*1.2} {x + r*1.4} {y - r*.1} {x} {y + r*.9}Z" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"/>')


def sparkle(x, y, r, fill='#ffffff'):
    return f'<path d="M{x} {y-r}Q{x+r*.18} {y-r*.18} {x+r} {y}Q{x+r*.18} {y+r*.18} {x} {y+r}Q{x-r*.18} {y+r*.18} {x-r} {y}Q{x-r*.18} {y-r*.18} {x} {y-r}Z" fill="{fill}"/>'


def bow(x=-23, y=-44, rot=-23, fill='#ff3d8b', knot='#ffb3d4', k=1):
    loops = ''.join(f'<path d="M0 0Q{d*8} -7 {d*10} 0Q{d*8} 7 0 0Z" fill="{fill}" stroke="{I}" stroke-width="1.4" stroke-linejoin="round"/>' for d in (-1, 1))
    return f'<g transform="translate({x} {y}) rotate({rot}) scale({k})">{loops}<circle r="2.6" fill="{knot}" stroke="{I}" stroke-width="1.4"/></g>'


def blush_hearts():
    return heart(-12.5, -4.6, 2.6, '#ff6fa8', 'none') + heart(12.5, -4.6, 2.6, '#ff6fa8', 'none')


def eye_sparkles():
    return ''.join(sparkle(x + 1.4, -13, 2.2) for x in (-8, 8))


# --- Kawaii -----------------------------------------------------------------------------

def k_current(svg):
    return recolour(svg, PINK) + bow()


def k_cat(svg):
    ears = ''
    for d in (-1, 1):
        ears += (f'<path d="M{d*8} -40L{d*19} -60L{d*23} -36Z" fill="#ff8fc8" stroke="{I}" stroke-width="1.6" stroke-linejoin="round"/>'
                 f'<path d="M{d*11} -40L{d*18.5} -54L{d*20.5} -39Z" fill="#ffd3e8"/>')
    whiskers = ''.join(f'<path d="M{d*15} {y}L{d*24} {y+t}" stroke="{I}" stroke-width=".9" stroke-linecap="round"/>' for d in (-1, 1) for y, t in ((-6, -1.5), (-4, 1)))
    return recolour(svg, PINK) + ears + whiskers + eye_sparkles() + '<path d="M-2.6 -3.4Q-1.3 -1.6 0 -3.4Q1.3 -1.6 2.6 -3.4" stroke="#1b1630" stroke-width="1.1" fill="none"/>'


def k_bunny(svg):
    ears = ''
    for d, lean in ((-1, -8), (1, 14)):
        ears += (f'<path d="M{d*6} -40Q{d*4+lean*.3:.1f} -80 {d*10+lean*.5:.1f} -84Q{d*16+lean*.5:.1f} -80 {d*13} -40Z" fill="#ffffff" stroke="{I}" stroke-width="1.6"/>'
                 f'<path d="M{d*8} -44Q{d*7+lean*.3:.1f} -74 {d*10+lean*.5:.1f} -77Q{d*13+lean*.4:.1f} -72 {d*11} -44Z" fill="#ffc4e2"/>')
    return ears + recolour(svg, PASTEL) + blush_hearts() + sparkle(24, -30, 4, '#fff6b0') + sparkle(-26, 6, 3, '#fff6b0')


def k_frills(svg):
    frill = ''.join(f'<circle cx="{x}" cy="2.5" r="3.6" fill="#ffffff" stroke="{I}" stroke-width="1.1"/>' for x in range(-15, 17, 6))
    eyes = ''.join(heart(x + 1.2, -12.6, 1.7, '#ffffff', 'none') for x in (-8, 8))
    return (recolour(svg, PINK) + frill + heart(0, 22, 4.5, '#ff3d8b') + heart(-18, -40, 5.5, '#ff3d8b', I, 1.3)
            + heart(-11, -45, 3, '#ffb3d4', I, 1) + eyes + blush_hearts())


def k_bear(svg):
    ears = ''.join(f'<circle cx="{d*19}" cy="-44" r="8" fill="#c98a5a" stroke="{I}" stroke-width="1.6"/><circle cx="{d*19}" cy="-44" r="4.2" fill="#ffc4e2"/>' for d in (-1, 1))
    paw = ('<g transform="translate(0 20)"><ellipse cy="2" rx="5" ry="4" fill="#ffc4e2" stroke="#1b1630" stroke-width="1"/>'
           + ''.join(f'<circle cx="{x}" cy="-4" r="1.9" fill="#ffc4e2" stroke="#1b1630" stroke-width=".9"/>' for x in (-5, -1.7, 1.7, 5)) + '</g>')
    blush = ''.join(f'<ellipse cx="{x}" cy="-4.5" rx="4.2" ry="2.6" fill="#ff7aa8" opacity=".75"/>' for x in (-12.5, 12.5))
    return recolour(svg, PINK) + ears + paw + blush + eye_sparkles() + sparkle(26, -20, 3.5) + sparkle(-27, -2, 2.6)


KAWAII = [("K1", "Now: pink and a bow", k_current), ("K2", "Cat ears, whiskers, sparkly eyes", k_cat),
          ("K3", "Bunny ears, pastel lilac, heart blush", k_bunny), ("K4", "Frills and hearts: lace collar, heart clip, heart eyes", k_frills),
          ("K5", "Teddy bear: round ears, paw on the chest", k_bear)]


# --- Bloody: battle-worn ----------------------------------------------------------------

BLOOD, DARK = '#b3121f', '#5c0710'


def gash(x, y, rot, L=9):
    return (f'<g transform="translate({x} {y}) rotate({rot})"><path d="M{-L/2} 0Q0 -2.2 {L/2} 0Q0 1.2 {-L/2} 0Z" fill="{BLOOD}" stroke="{DARK}" stroke-width=".8"/>'
            f'<path d="M{L*.1:.1f} .6Q{L*.15:.1f} 3 {L*.05:.1f} 4.6" stroke="{BLOOD}" stroke-width="1.3" stroke-linecap="round"/></g>')


def drops(pts):
    return ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{BLOOD}"/>' for x, y, r in pts)


def b_current(svg):
    return svg + gash(10, -8, -20, 7) + gash(-6, 18, 25, 11) + gash(8, 30, -10, 8)


def b_bandaged(svg):
    band = (f'<path d="M-21 -22Q0 -27 21 -22L21 -16Q0 -21 -21 -16Z" fill="#f3eee2" stroke="{I}" stroke-width="1.3"/>'
            '<path d="M-12 -23.6L-11 -17.8M-2 -24.6L-1.6 -18.8M8 -24L7.6 -18.2" stroke="#c9c0ad" stroke-width="1"/>'
            f'<path d="M20 -21L29 -26L27 -18Z" fill="#f3eee2" stroke="{I}" stroke-width="1.1"/><path d="M20 -19L30 -14L26 -12Z" fill="#f3eee2" stroke="{I}" stroke-width="1.1"/>'
            f'<ellipse cx="13" cy="-20" rx="3" ry="2" fill="{BLOOD}" opacity=".85"/>')
    plaster = (f'<g transform="translate(-12 -5) rotate(-30)"><rect x="-5" y="-2" width="10" height="4" rx="1.4" fill="#e9c49a" stroke="{I}" stroke-width=".9"/>'
               '<rect x="-1.6" y="-2" width="3.2" height="4" fill="#d8ad80"/></g>')
    leg = (f'<path d="M-17.5 45H-3.5V51H-17.5Z" fill="#f3eee2" stroke="{I}" stroke-width="1.1"/><path d="M-14 45L-15 51M-9 45L-10 51" stroke="#c9c0ad" stroke-width=".9"/>'
           f'<circle cx="-7" cy="48" r="1.6" fill="{BLOOD}" opacity=".8"/>')
    return svg + band + plaster + leg


def b_veteran(svg):
    scar = (f'<path d="M-13 -21L-3 -3" stroke="#b86a5a" stroke-width="2" stroke-linecap="round"/>'
            + ''.join(f'<path d="M{x-2.2} {y+1.2}L{x+2.2} {y-1.2}" stroke="#7a3a2e" stroke-width=".9"/>' for x, y in ((-11, -17.4), (-8.4, -12.8), (-5.8, -8.2))))
    dirt = ''.join(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="#5a3e22" opacity=".28"/>' for x, y, rx, ry in ((12, -3, 3.4, 2), (-14, 26, 5, 3), (9, 36, 4, 2.4), (-3, 52, 6, 2)))
    notches = ''.join(f'<path d="M{x} {y}l3 2l-2 2.6Z" fill="#1b1630" opacity=".7"/>' for x, y in ((-20, 6), (17, 14), (-18, 32)))
    return svg + scar + dirt + notches + gash(14, 22, 30, 7)


def b_torn(svg):
    hem = ''.join(f'<path d="M{x} 41l3 6l3 -6Z" fill="#12151f"/>' for x in (-19, -10, 2, 11))
    drip = f'<path d="M6 -24Q7 -18 6.4 -14Q6 -11 7.4 -10.4Q8.8 -11 8.4 -14Q7.8 -18 9 -24Z" fill="{BLOOD}" stroke="{DARK}" stroke-width=".6"/>'
    spatter = drops([(-15, -8, 1.4), (-17, -11, .8), (-13, -3, .7), (14, 10, 2.2), (17, 6, 1), (11, 15, 1.1), (-9, 30, 2), (-12, 27, .9), (3, 36, 1.3), (28, 20, 2.4), (31, 16, 1.1), (-30, 26, 1.8)])
    pool = f'<ellipse cx="6" cy="57" rx="12" ry="2.6" fill="{BLOOD}" opacity=".7"/>'
    return svg + hem + drip + spatter + gash(-4, 14, 20, 12) + pool


def b_grim(svg):
    patch = (f'<path d="M-20 -21L18 -8" stroke="{I}" stroke-width="1.6"/>'
             f'<ellipse cx="-8" cy="-11" rx="5.4" ry="5.8" fill="#1f1a24" stroke="{I}" stroke-width="1.2"/><path d="M-11 -14Q-8 -15.6 -5.2 -14" stroke="#4a4252" stroke-width="1" fill="none"/>')
    stitches = '<path d="M5 -6L15 -2" stroke="#7a3a2e" stroke-width="1.3"/>' + ''.join(f'<path d="M{x} {y-2}L{x+.6} {y+2}" stroke="#1b1630" stroke-width=".8"/>' for x, y in ((7, -5.2), (10, -4), (13, -2.8)))
    cracks = ''.join(f'<path d="{d}" stroke="#1b1630" stroke-width="1.1" fill="none" stroke-linecap="round" opacity=".8"/>' for d in ('M-16 10L-11 15L-13 20', 'M14 26L10 30L12 34', 'M-4 44L-2 50'))
    return recolour(svg, GRIM) + patch + stitches + cracks + gash(-12, 24, -30, 8)


WORN = [("B1", "Now: wounds appear as it loses health", b_current), ("B2", "Bandaged: head wrap, plaster, wrapped leg", b_bandaged),
        ("B3", "Scarred veteran: stitched scar, dirt, dented gear", b_veteran), ("B4", "Torn and bloodied: spatter, a drip, torn hem, blood pool", b_torn),
        ("B5", "Grim: eye patch, stitches, cracked gear, washed-out colours", b_grim)]


def unique(svg, n):
    """Every cell defines its unit's gradients under the same ids, and the first definition
    in a page wins: suffix them so each cell's recolour shows."""
    svg = re.sub(r'id="([^"]+)"', lambda m: f'id="{m.group(1)}_{n}"', svg)
    return re.sub(r'url\(#([^)]+)\)', lambda m: f'url(#{m.group(1)}_{n})', svg)


def sheet(name, title, sub, looks):
    syms, cells = '', ''
    CW, RH, LW = 200, 230, 250
    W = 40 + LW + len(SAMPLES) * (CW + 12)
    H = 150 + len(looks) * (RH + 14)
    n = 0
    for r, (tag, blurb, fn) in enumerate(looks):
        y = 150 + r * (RH + 14)
        cells += (f'<rect x="30" y="{y}" width="{W-60}" height="{RH}" rx="18" fill="#1b2030" stroke="#333b52"/>'
                  f'<text x="50" y="{y+42}" font-size="26" font-weight="800" fill="#e9c25a">{tag}</text>')
        words, line, ly = blurb.split(' '), '', y + 72
        for w in words:
            if len(line) + len(w) > 24:
                cells += f'<text x="50" y="{ly}" font-size="15" fill="#9ecbf5">{line}</text>'
                line, ly = '', ly + 20
            line += w + ' '
        cells += f'<text x="50" y="{ly}" font-size="15" fill="#9ecbf5">{line}</text>'
        for c, (uname, ufn) in enumerate(SAMPLES):
            syms += f'<symbol id="s{n}" viewBox="-70 -92 140 152" overflow="visible">{softv(f"q{n}", -14, -10, "#2a2060", .26, blur=2.2)(unique(fn(ufn()), n))}</symbol>'
            x = 30 + LW + c * (CW + 12)
            cells += f'<use href="#s{n}" x="{x}" y="{y+6}" width="{CW}" height="{RH-40}"/>'
            cells += f'<use href="#s{n}" x="{x+150}" y="{y+RH-52}" width="44" height="48"/>'
            if r == 0:
                cells += f'<text x="{x+CW/2}" y="138" text-anchor="middle" font-size="16" fill="#a9b2c8">{uname}</text>'
            n += 1
    html = f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#12151f}}</style></head><body>
<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg" fill="#fff" font-family="system-ui,-apple-system,sans-serif"><defs>{syms}</defs>
<rect width="{W}" height="{H}" fill="#12151f"/>
<text x="40" y="58" font-size="34" font-weight="800">{title}</text>
<text x="40" y="92" font-size="18" fill="#9ecbf5">{sub}</text>{cells}</svg></body></html>'''
    open(name, 'w').write(html)
    return W, H


if __name__ == '__main__':
    print(sheet('kawaii-looks.html', 'Kawaii looks', 'Your units in the Kawaii style. Each look goes on every unit; small copy at board size.', KAWAII))
    print(sheet('worn-looks.html', 'Bloody looks: battle-worn', 'Units in the Bloody style. Each look goes on every unit (B1 grows as it loses health); small copy at board size.', WORN))
