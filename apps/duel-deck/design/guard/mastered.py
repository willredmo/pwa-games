# Mastered looks for the chibi defense and attack classes (a unit at the level cap).
# Every mastered unit: gilded armour (steel recoloured to gold), an enchanted weapon with a
# glint on it, and something of its own on top. The side colour (blue) stays, so it's still
# clearly yours. The Squire never masters: it's knighted at level 7 and the cap is 10.
# -> master-all.html / master-all.png
import re
import defense, attack, support, trade
from celvars import softv

I = '#1b1630'
SW = 'stroke="#1b1630" stroke-width="1.8" stroke-linejoin="round"'
GOLD_RAMP = [(0, (0x6e, 0x48, 0x0c)), (.45, (0xc9, 0x93, 0x2a)), (.75, (0xf1, 0xd2, 0x74)), (1, (0xff, 0xf8, 0xdc))]

def _gold(hexc):
    r, g, b = (int(hexc[i:i + 2], 16) for i in (1, 3, 5))
    L = (0.3 * r + 0.59 * g + 0.11 * b) / 255
    for (a, ca), (b2, cb) in zip(GOLD_RAMP, GOLD_RAMP[1:]):
        if L <= b2:
            f = (L - a) / (b2 - a)
            return '#%02x%02x%02x' % tuple(round(x + (y - x) * f) for x, y in zip(ca, cb))
    return '#fff8dc'

def recolour(svg, ids, fn):
    """Rewrite the stop colours of the named gradients."""
    def one(m):
        return re.sub(r'stop-color="(#[0-9a-fA-F]{6})"', lambda s: f'stop-color="{fn(s.group(1))}"', m.group(0))
    for i in ids:
        svg = re.sub(rf'<(linear|radial)Gradient id="{re.escape(i)}".*?</\1Gradient>', one, svg, flags=re.S)
    return svg

def enchant(colours):
    lo, mid, hi = colours
    def f(h):
        r, g, b = (int(h[i:i + 2], 16) for i in (1, 3, 5))
        L = (r + g + b) / 765
        return hi if L > .9 else mid if L > .75 else lo
    return f

def glint(x, y, s=1, col='#fff'):
    return (f'<path d="M{x} {y-5*s}L{x+1.3*s} {y-1.3*s}L{x+5*s} {y}L{x+1.3*s} {y+1.3*s}L{x} {y+5*s}L{x-1.3*s} {y+1.3*s}L{x-5*s} {y}L{x-1.3*s} {y-1.3*s}Z" fill="{col}"/>')

def cape(fill, trim, w=24, low=52):
    return (f'<path d="M-{w} 2Q-{w+12} 30 -{w+8} {low}H{w+8}Q{w+12} 30 {w} 2Z" fill="{fill}" {SW}/>'
            f'<path d="M-{w+8} {low-2}H{w+8}" stroke="{trim}" stroke-width="3"/>'
            f'<path d="M-{w-10} 8Q-{w-4} 30 -{w-6} {low-2}M{w-10} 8Q{w-4} 30 {w-6} {low-2}" stroke="#000" stroke-width="1.2" fill="none" opacity=".25"/>')

def wings(y=-30, x=30):
    one = lambda s: (f'<path d="M{s*x} {y}Q{s*(x+14)} {y-14} {s*(x+10)} {y-24}Q{s*(x+6)} {y-14} {s*(x-1)} {y-9}Z" fill="#fff8dc" {SW}/>'
                     f'<path d="M{s*(x+2)} {y-6}Q{s*(x+8)} {y-12} {s*(x+8)} {y-19}" stroke="#c9932a" stroke-width="1" fill="none"/>')
    return one(-1) + one(1)

import math

def ward_rings():
    """Two faint octagons behind the Archwarden."""
    out = ''
    for r, o in ((46, .5), (54, .3)):
        pts = ' '.join('%.1f,%.1f' % (x * r, -10 + y * r) for x, y in ((-.41, -1), (.41, -1), (1, -.41), (1, .41), (.41, 1), (-.41, 1), (-1, .41), (-1, -.41)))
        out += '<polygon points="%s" fill="none" stroke="#7fe3ff" stroke-width="2" opacity="%s"/>' % (pts, o)
    return out

def sunburst():
    """A warm glow and fine rays behind the Lightbearer."""
    glow = ('<defs><radialGradient id="sunM"><stop offset="0" stop-color="#fff3b0" stop-opacity=".75"/>'
            '<stop offset=".5" stop-color="#ffc44a" stop-opacity=".3"/><stop offset="1" stop-color="#ffb02e" stop-opacity="0"/></radialGradient></defs>'
            '<circle cy="-14" r="58" fill="url(#sunM)"/>')
    return glow + ''.join('<path d="M%.1f %.1f L%.1f %.1f" stroke="#ffe58a" stroke-width="2.4" opacity=".55" stroke-linecap="round"/>'
                          % (38 * math.cos(a * math.pi / 6), -14 + 38 * math.sin(a * math.pi / 6), 56 * math.cos(a * math.pi / 6), -14 + 56 * math.sin(a * math.pi / 6)) for a in range(12))

# per unit: gradient prefix, armour gradients, weapon gradient + enchant colours, weapon glints,
# behind (cape etc.), on top of the body, on the weapon, and extra recolours
M = {
    'Guard': dict(p='ch', armour=['ch-helm', 'ch-rim'], blade='ch-bl', ench=('#e9c25a', '#fff1b8', '#ffffff'),
                  glints=[(44, -27, 1.2), (36, -4, .8)], back=cape('#f4f7fb', '#e9c25a'), top='',
                  title='Paladin', blurb='Gilded plate, a white cape, a holy blade'),
    'Bulwark': dict(p='bw', armour=['bw-steel', 'bw-plate', 'bw-rim'], blade='bw-plate', ench=('#c9932a', '#f1d274', '#fff8dc'),
                    glints=[(42, -24, 1.1)], back=cape('#1f4f8f', '#e9c25a', 28, 54),
                    top=''.join(f'<path d="M{sx*x} {y}L{sx*(x+3)} {y-9}L{sx*(x+6)} {y}Z" fill="#fff1b8" {SW}/>' for sx in (-1, 1) for x, y in ((18, 6), (24, 4), (30, 7))),
                    title='Fortress', blurb='Gold plate, spiked pauldrons, a heavy war cloak'),
    'Knight': dict(p='kn', armour=['kn-steel', 'kn-plate'], blade='kn-bl', ench=('#e9c25a', '#fff1b8', '#ffffff'),
                   glints=[(39, -45, 1.3), (34, -14, .8)],
                   top=(f'<path d="M-20 -44L-16 -58L-9 -48L0 -62L9 -48L16 -58L20 -44Z" fill="url(#knM-gold)" {SW}/>'
                        + ''.join(f'<circle cx="{x}" cy="{y}" r="2" fill="{c}" stroke="{I}" stroke-width=".7"/>' for x, y, c in ((-16, -55, '#d8433a'), (0, -58, '#2a6fc2'), (16, -55, '#d8433a')))),
                   title='Champion', blurb='Gold armour and a tall jewelled crown'),
    'Sentinel': dict(p='se', armour=['se-stone', 'se-rim', 'se-steel'], blade='se-steel', ench=('#c9932a', '#fff1b8', '#ffffff'),
                     glints=[(24, 19, 1.2)], back=cape('#1f4f8f', '#e9c25a', 24, 52),
                     top=(f'<rect x="-1.2" y="-76" width="2.4" height="26" fill="url(#seM-wood)" stroke="{I}" stroke-width="1"/>'
                          f'<path d="M1 -75H18L13 -69L18 -63H1Z" fill="#2a6fc2" {SW}/><circle cx="8" cy="-69" r="2" fill="#e9c25a"/>'
                          + ''.join(f'<path d="M28 24L{28+22*__import__("math").cos(a*0.785):.1f} {24+22*__import__("math").sin(a*0.785):.1f}" stroke="#fff1b8" stroke-width="1.4" opacity=".8"/>' for a in range(8))),
                     title='Citadel', blurb='Marble-and-gold tower, a banner on top, a blazing mirror'),
    'Striker': dict(p='st', armour=['st-steel'], blade='st-bl', ench=('#3a8cff', '#aee0ff', '#ffffff'),
                    glints=[(57, -30, 1.2), (44, -8, .8)],
                    back=f'<path d="M-14 6Q-44 2 -60 18Q-46 18 -40 26Q-50 30 -58 40Q-36 34 -14 18Z" fill="#e9c25a" {SW}/>',
                    recol={'st-plume': lambda h: {'#ff6b5a': '#ffd25a', '#b8302a': '#e0662a'}.get(h, h)},
                    top=f'<path d="M-4 -52Q14 -76 42 -66Q24 -60 18 -48Z" fill="url(#stM-plume)" {SW}/>',
                    title='Vanguard', blurb='Gilded sallet, a flame crest, a gold scarf, a lightning sabre'),
    'Berserker': dict(p='be', armour=['be-steel'], blade='be-bl', ench=('#ff5a1f', '#ffb35a', '#fff1c8'),
                      glints=[(66, -18, 1.3), (60, -30, .8)],
                      back=f'<path d="M-30 2Q-42 30 -36 54H36Q42 30 30 2Z" fill="#5e4630" {SW}/><path d="M-34 50L-30 56L-24 50L-18 56L-12 50L-6 56L0 50L6 56L12 50L18 56L24 50L30 56L34 50" stroke="{I}" stroke-width="1.2" fill="#5e4630"/>',
                      top=(f'<path d="M-44 -62L-48 -72L-38 -64Z" fill="url(#beM-gold)" {SW}/><path d="M44 -62L48 -72L38 -64Z" fill="url(#beM-gold)" {SW}/>'
                           '<path d="M-15 -8L-11 -2M15 -8L11 -2M-10 10L-4 20M10 10L4 20" stroke="#ff6a2a" stroke-width="2.6" stroke-linecap="round"/>'),
                      title='Warlord', blurb='Gold helm and horn tips, fur cloak, ember axe'),
    'Lancer': dict(p='la', armour=['la-steel', 'la-plate', 'la-rim'], blade='la-bl', ench=('#e9c25a', '#fff1b8', '#ffffff'),
                   glints=[(44, -64, 1.3)], back=cape('#1f4f8f', '#e9c25a', 22, 50), top=wings(-46, 14),
                   recol={'la-blue': lambda h: _gold(h)},
                   title='Dragoon', blurb='Gold helm with wings, a gold pennant, a cape'),
    'Skirmisher': dict(p='sk', armour=['sk-bl'], blade='sk-bl', ench=('#7b4dff', '#c8b0ff', '#ffffff'),
                       glints=[(38, -1, 1.1), (-38, 40, .9)],
                       top=('<path d="M-22 -20Q0 -30 22 -20" stroke="#e9c25a" stroke-width="2" fill="none" stroke-linecap="round"/>'
                            '<path d="M-21 -8Q0 -2 21 -8" stroke="#e9c25a" stroke-width="1.6" fill="none"/>'),
                       recol={'sk-tun': lambda h: {'#4b9cec': '#2c3f8a', '#3a86d6': '#22306e', '#215a9e': '#141b46'}.get(h, h)},
                       title='Shadow', blurb='A midnight hood trimmed in gold, violet-glowing daggers'),
    'Archer': dict(p='ar', armour=['ar-wood'], blade='ar-bl', ench=('#1f9e6a', '#9ff0c8', '#ffffff'),
                   glints=[(60, 14, 1.3), (24, -32, .8)], back=cape('#1f6f4f', '#e9c25a', 22, 50),
                   top='<path d="M-12 -49Q-2 -44 8 -49" stroke="#1b1630" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-12 -49Q-2 -44 8 -49" stroke="#e9c25a" stroke-width="3" fill="none" stroke-linecap="round"/>'
                       '<path d="M6 -64L-10 -50" stroke="#1b1630" stroke-width="3.4" stroke-linecap="round"/><path d="M6 -64L-10 -50" stroke="#f1d274" stroke-width="1.8" stroke-linecap="round"/><circle cx="7" cy="-65" r="2.6" fill="#9ff0c8" stroke="#1b1630" stroke-width="1"/>',
                   title='Sharpshooter', blurb='A gilded longbow, an emerald arrow, a gold hairpin, a forest cloak'),
    'Herald': dict(p='he', armour=[], blade='he-horn', ench=('#e9c25a', '#fff1b8', '#ffffff'),
                   glints=[(59, -15, 1.4), (38, 2, .9)], back='',
                   recol={'he-blue': lambda h: {'#56a6f0': '#ffe58a', '#1f5596': '#cf9a28'}.get(h, h), 'he-cape': lambda h: {'#ff6b6b': '#ffffff', '#c22f3a': '#c9d0de'}.get(h, h)},
                   top='<path d="M-25 48Q0 55 25 48" stroke="#e9c25a" stroke-width="2.6" fill="none"/>',
                   title='Marshal', blurb='A golden beret and banner, a shining trumpet, a white cape'),
    'Medic': dict(p='me', armour=['me-wood'], blade='me-potion', ench=('#c9932a', '#ffe58a', '#fffbe6'),
                  glints=[(31, 8, 1.2), (-25, 30, .8)], back='', top='<ellipse cy="-62" rx="15" ry="4.2" fill="none" stroke="#1b1630" stroke-width="5.4"/><ellipse cy="-62" rx="15" ry="4.2" fill="none" stroke="#ffe58a" stroke-width="2.8"/>',
                  recol={'me-red': lambda h: {'#ff6b6b': '#ffd75a', '#c22f3a': '#c9932a'}.get(h, h)},
                  title='Lifebringer', blurb='A golden elixir, gold crosses, a halo'),
    'Warden': dict(p='wa', armour=['wa-wood', 'wa-tun', 'wa-blue'], blade='wa-ward', ench=('#2aa7d6', '#bff3ff', '#ffffff'),
                   glints=[(34, -51, 1.4), (24, -40, .8)],
                   back=ward_rings(),
                   top='', title='Archwarden', blurb='A gilded hat and robe, a blazing ward crystal, ward rings behind'),
    'Acolyte': dict(p='ac', armour=['ac-cloth'], blade='ac-gem', ench=('#e0457f', '#ffc1dc', '#ffffff'),
                    glints=[(35, -48, 1.3), (0, 14, .8)], back='', top='<ellipse cy="-62" rx="15" ry="4.2" fill="none" stroke="#1b1630" stroke-width="5.4"/><ellipse cy="-62" rx="15" ry="4.2" fill="none" stroke="#ffe58a" stroke-width="2.8"/>',
                    title='Saint', blurb='A golden robe, a radiant heart crystal, a halo'),
    'Beacon': dict(p='bc', armour=['bc-wood'], blade='bc-glow', ench=('#ffb02e', '#fff1a8', '#ffffff'),
                   glints=[(48, -15, 1.5), (44, -30, .8)],
                   back=sunburst(),
                   top='', recol={'bc-hair': lambda h: {'#ff9a5a': '#ffc266', '#b8441e': '#d9772a'}.get(h, h)},
                   title='Lightbearer', blurb='A blazing lantern on a gold pole, a sunburst behind'),
}

def crown(y, w=12, h=12):
    """A small gold crown sitting at y (its base), three points with jewels."""
    return (f'<path d="M{-w} {y}L{-w-1} {y-h}L{-w/2:.1f} {y-h/2:.1f}L0 {y-h-3}L{w/2:.1f} {y-h/2:.1f}L{w+1} {y-h}L{w} {y}Z" fill="#f1d274" {SW}/>'
            f'<path d="M{-w} {y-2}H{w}" stroke="#c9932a" stroke-width="1.4"/>'
            + ''.join(f'<circle cx="{x}" cy="{yy}" r="1.8" fill="{c}" stroke="{I}" stroke-width=".7"/>' for x, yy, c in ((-w-1, y-h, '#d8433a'), (0, y-h-3, '#2a6fc2'), (w+1, y-h, '#d8433a'))))

def coin_ring(cy=-10, r=52, n=12):
    """A ring of floating coins behind the Midas golem."""
    out = '<circle cy="%s" r="%s" fill="none" stroke="#ffe58a" stroke-width="1.2" opacity=".35"/>' % (cy, r)
    for k in range(n):
        a = k * 2 * math.pi / n
        x, y = r * math.cos(a), cy + r * math.sin(a)
        out += (f'<circle cx="{x:.1f}" cy="{y:.1f}" r="4.2" fill="#f1d274" stroke="{I}" stroke-width="1"/>'
                f'<circle cx="{x:.1f}" cy="{y:.1f}" r="2.4" fill="none" stroke="#a87a12" stroke-width=".7"/>')
    return out

PIG_GOLD = {'#ffb3c6': '#f1d274', '#ff9ab4': '#d9a441', '#ffd3df': '#fff3c4', '#c2577a': '#8a5a12'}

M.update({
    'Merchant': dict(p='mc', armour=[], blade='mc-gold', ench=('#e9c25a', '#fff1b8', '#ffffff'),
                     glints=[(31, 36, 1.1), (-30, 4, 1.2)],
                     recol={'mc-red': lambda h: {'#ff6b6b': '#b07aff', '#c22f3a': '#4b1f8a'}.get(h, h)},
                     top=''.join(f'<path d="M{x} {y}V{y+2.5}" stroke="#a87a12" stroke-width=".8"/><circle cx="{x}" cy="{y+4.4}" r="2.1" fill="#f1d274" stroke="{I}" stroke-width=".8"/>'
                                 for x, y in ((-21, -24), (-14, -28.5), (-5, -31), (5, -31), (14, -28.5), (21, -24)))
                         + ''.join(f'<circle cx="{x}" cy="-6" r="2.4" fill="#f1d274" stroke="{I}" stroke-width=".9"/>' for x in (-20.5, 20.5)),
                     title='Trade Queen', blurb='A royal purple headscarf hung with gold coins'),
    'Hoarder': dict(p='hh', armour=[], blade='hh-gold', ench=('#e9c25a', '#fff1b8', '#ffffff'),
                    glints=[(4, 14, 1.2), (24, 32, .8)], top=crown(-51, 11, 11),
                    title='Golden Hog', blurb='A pig suit and piggy bank of solid gold, a crown'),
    'Bounty hunter': dict(p='bh', armour=[], blade='bh-bl', ench=('#ff5a1f', '#ffb35a', '#fff1c8'),
                          glints=[(16, -18, 1.3), (-11, 30, 1)],
                          recol={'bh-blue': lambda h: _gold(h)},
                          top=('<path d="M-7 4L-6 46M7 4L6 46" stroke="#e9c25a" stroke-width="1.6"/>'
                               f'<path d="M10 -32Q16 -50 24 -50Q20 -40 14 -30Z" fill="#f1d274" {SW}/>'),
                          title='Legend', blurb='An ember blade, a gold feather, a gold-trimmed duster'),
    'Tax collector': dict(p='tx', armour=[], blade='tx-gold', ench=('#e9c25a', '#fff1b8', '#ffffff'),
                          glints=[(50, -11, 1.3), (10, -38, .8)],
                          recol={'tx-ink': lambda h: {'#3b4a6e': '#4b2a7a', '#1b2238': '#22103e'}.get(h, h), 'tx-blue': lambda h: _gold(h)},
                          top=('<path d="M-15 4Q-12 20 0 22Q12 20 15 4" stroke="#1b1630" stroke-width="4.4" fill="none"/>'
                               '<path d="M-15 4Q-12 20 0 22Q12 20 15 4" stroke="#f1d274" stroke-width="2.4" fill="none" stroke-dasharray="3 1.4"/>'
                               f'<circle cy="24" r="4.6" fill="#f1d274" {SW}/><path d="M0 21L2.6 24L0 27L-2.6 24Z" fill="#2a6fc2"/>'),
                          title='Chancellor', blurb='A purple top hat with a gold band, a chain of office, a golden quill'),
    'Golden golem': dict(p='gc3', armour=[], blade='gc3-sapph', ench=('#2a6fc2', '#bfe3ff', '#ffffff'),
                         glints=[(-30, -40, 1.3), (32, -20, 1), (0, 19, 1.1)], back=coin_ring(),
                         top='', title='Midas', blurb='A blazing gem and a ring of floating coins'),
})

def master(name, svg):
    d = M[name]
    svg = recolour(svg, d['armour'], _gold)
    svg = recolour(svg, [d['blade']], enchant(d['ench']))
    for gid, fn in d.get('recol', {}).items():
        svg = recolour(svg, [gid], fn)
    if name == 'Sentinel':
        svg = svg.replace('stroke="#6c7485"', 'stroke="#b08a3a"')
    if name == 'Hoarder':
        for a, b in PIG_GOLD.items():
            svg = svg.replace(a, b)
    if name == 'Tax collector':   # the quill turns gold
        svg = svg.replace('Q10 -20 6 -36Q-2 -22 -1 -6Z" fill="#fff"', 'Q10 -20 6 -36Q-2 -22 -1 -6Z" fill="#f1d274"')
    if name == 'Skirmisher':
        svg = svg.replace('fill="#1f4f8f"', 'fill="#141b46"')
    if name == 'Knight':
        svg = re.sub(r'<path d="M4 -50Q10 -74 34 -66Q20 -60 16 -48Z"[^>]*/>', '', svg)   # the crown replaces the plume
        svg = re.sub(r'<path d="M8 -53Q14 -65 27 -65M10 -50Q16 -60 26 -62"[^>]*/>', '', svg)   # and its feather lines
        cape = '<path d="M-22 2Q-34 30 -30 52H30Q34 30 22 2Z" fill="#1f4f8f"'
        i = svg.index(cape); j = svg.index('/>', i) + 2   # a gold hem on the cape, behind the body
        svg = svg[:j] + '<path d="M-30 52H30" stroke="#1b1630" stroke-width="5" stroke-linecap="round"/><path d="M-30 52H30" stroke="#e9c25a" stroke-width="2.6" stroke-linecap="round"/>' + svg[j:]
    pre = d['p']
    svg = svg.replace(f'id="{pre}-', f'id="{pre}M-').replace(f'url(#{pre}-', f'url(#{pre}M-')
    glints = ''.join(glint(x, y, s) for x, y, s in d['glints'])
    # behind everything; on the body last; glints ride with the weapon arm
    return f'<!--@back-->{d.get("back", "")}<!--@body-->' + svg + f'<!--@body-->{d.get("top", "")}<!--@weapon-->{glints}'

FNS = {n: fn for n, _, fn in defense.UNITS + attack.UNITS + support.UNITS + trade.UNITS}
import sys
TRADE = [n for n, _, _ in trade.UNITS]
NAMES = TRADE if 'trade' in sys.argv else [n for n in FNS if n != 'Squire' and n not in TRADE]

if __name__ == '__main__':
    shade = lambda i: softv(f'm{i}', -14, -10, '#2a2060', .26, blur=2.2)
    syms = ''
    for i, n in enumerate(NAMES):
        syms += f'<symbol id="n{i}" viewBox="-66 -70 132 132" overflow="visible">{shade(f"a{i}")(FNS[n]())}</symbol>'
        syms += f'<symbol id="g{i}" viewBox="-66 -70 132 132" overflow="visible">{shade(f"b{i}")(master(n, FNS[n]()))}</symbol>'
    W, H = 1500, 110 + (len(NAMES) + 3) // 4 * 570 + 20
    cells = ''
    for i, n in enumerate(NAMES):
        x, y = 30 + (i % 4) * 365, 110 + (i // 4) * 570
        cells += (f'<rect x="{x}" y="{y}" width="345" height="550" rx="18" fill="#1b2030" stroke="#333b52"/>'
                  f'<use href="#n{i}" x="{x}" y="{y+40}" width="170" height="170"/><use href="#g{i}" x="{x+170}" y="{y+40}" width="170" height="170"/>'
                  f'<text x="{x+85}" y="{y+30}" text-anchor="middle" font-size="14" fill="#a9b2c8">{n}</text>'
                  f'<text x="{x+255}" y="{y+30}" text-anchor="middle" font-size="14" fill="#e9c25a">Mastered</text>'
                  f'<use href="#g{i}" x="{x+60}" y="{y+215}" width="230" height="230"/>'
                  f'<text x="{x+18}" y="{y+478}" font-size="24" font-weight="800" fill="#f1d274">{M[n]["title"]}</text>'
                  f'<text x="{x+18}" y="{y+502}" font-size="13" fill="#9ecbf5">{M[n]["blurb"]}</text>'
                  f'<use href="#n{i}" x="{x+190}" y="{y+512}" width="32" height="32"/><use href="#g{i}" x="{x+230}" y="{y+512}" width="32" height="32"/>'
                  f'<text x="{x+270}" y="{y+534}" font-size="11" fill="#a9b2c8">32 px</text>')
    html = f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#12151f}}</style></head><body>
<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg" fill="#fff" font-family="system-ui,-apple-system,sans-serif"><defs>{syms}</defs>
<rect width="{W}" height="{H}" fill="#12151f"/>
<text x="40" y="58" font-size="34" font-weight="800">{'Mastered looks · Trade' if 'trade' in sys.argv else 'Mastered looks · defense and attack'}</text>
<text x="40" y="90" font-size="18" fill="#9ecbf5">At the level cap: gilded armour, an enchanted weapon, and something of its own. {'' if 'trade' in sys.argv else '(The Squire is knighted at 7, so it never masters.)'}</text>{cells}</svg></body></html>'''
    open('master-trade.html' if 'trade' in sys.argv else 'master-all.html', 'w').write(html)
