# Rigged animation preview for the chibi defense and attack classes -> anim.html.
# Each unit is split into parts by the mark() comments in its drawing (back, legs, body, off
# arm, weapon arm); JavaScript moves them every frame around shoulder and foot pivots, the way
# the game canvas would. Effects are CSS. Transform and opacity only.
import re, math, json
import defense, attack, support, trade
from abilities import ability_fx, AB_CSS, ABIL_JS, A as anim_el, heart
from mastered import master, M as MASTER
from celvars import softv

RIG = {  # weapon shoulder, off shoulder, attack style
    'Guard': ((16, 8), (-16, 8), 'sweep'), 'Bulwark': ((18, 8), (-18, 8), 'slam'),
    'Squire': ((15, 8), (-15, 8), 'sweep'), 'Knight': ((16, 8), (-16, 8), 'swing'),
    'Sentinel': ((18, 8), (-18, 8), 'bash'), 'Striker': ((16, 8), (-16, 8), 'swing'),
    'Berserker': ((17, 8), (-17, 8), 'slam'), 'Lancer': ((26, 24), (-16, 8), 'thrust'),
    'Skirmisher': ((15, 8), (-15, 8), 'dual'), 'Archer': ((15, 8), (-15, 8), 'shoot'),
    'Herald': ((16, 8), (-16, 8), 'swing'), 'Medic': ((16, 8), (-16, 8), 'bash'), 'Warden': ((16, 8), (-16, 8), 'bash'),
    'Acolyte': ((16, 8), (-16, 8), 'slam'), 'Beacon': ((16, 8), (-16, 8), 'swing'),
    'Merchant': ((15, 8), (-15, 8), 'swing'), 'Hoarder': ((15, 8), (-15, 8), 'bash'), 'Bounty hunter': ((15, 8), (-15, 8), 'swing'),
    'Tax collector': ((15, 8), (-15, 8), 'bash'), 'Golden golem': ((28, 4), (-28, 4), 'slam'),
}
ORDER = ['back', 'legL', 'legR', 'body', 'off', 'weapon', 'front']
OWN_ORDER = {'Archer': ['back', 'legL', 'legR', 'body', 'weapon', 'off', 'front']}

def split_parts(svg):
    """(defs, {part: svg}) with any 'wrap' transform moved onto each part."""
    wrap = None
    if '<!--@wrap-->' in svg:
        head, rest = svg.split('<!--@wrap-->')
        m = re.match(r'<g transform="([^"]+)">(.*)</g>$', rest, re.S)
        wrap, svg = m.group(1), head + m.group(2)
    bits = re.split(r'<!--@(\w+)-->', svg)
    parts = {'body': bits[0]}
    for name, chunk in zip(bits[1::2], bits[2::2]):
        parts[name] = parts.get(name, '') + chunk
    defs = ''.join(re.findall(r'<defs>.*?</defs>', ''.join(parts.values()), re.S))
    parts = {k: re.sub(r'<defs>.*?</defs>', '', v, flags=re.S) for k, v in parts.items()}
    if wrap:
        parts = {k: f'<g transform="{wrap}">{v}</g>' for k, v in parts.items()}
    return defs, {k: v for k, v in parts.items() if v.strip()}

ARM_RE = re.compile(r'<path d="M([-\d.]+) ([-\d.]+)L([-\d.]+) ([-\d.]+)" stroke="(#\w+)" stroke-width="9.6" stroke-linecap="round"/>'
                    r'<path d="M\1 \2L\3 \4" stroke="(#\w+)" stroke-width="6.2" stroke-linecap="round"/>')
HAND_RE = re.compile(r'<circle cx="([-\d.]+)" cy="([-\d.]+)" r="([\d.]+)" fill="url\(#([\w-]+)-face\)" stroke="#1b1630" stroke-width="1.6"/>'
                     r'(?:<circle cx="[-\d.]+" cy="[-\d.]+" r="1.6" fill="#fff" opacity=".4"/>)?')

def wrap_map(svg):
    m = re.search(r'<!--@wrap--><g transform="translate\(([-\d.]+) ([-\d.]+)\) scale\(([\d.]+)\)">', svg)
    if not m:
        return lambda x, y: (x, y), 1
    tx, ty, s = map(float, m.groups())
    return (lambda x, y: (tx + x * s, ty + y * s)), s

def limbs(svg, defs, part, mp, sc, weapon=False):
    """Pull the sleeve and hand out of a part; they're drawn live so they stay on."""
    out = {}
    a = ARM_RE.search(part)
    if a:
        sx, sy = mp(float(a[1]), float(a[2])); hx, hy = mp(float(a[3]), float(a[4]))
        out['arm'] = [sx, sy, hx, hy, a[6], a[5], 9.6 * sc, 6.2 * sc]
        part = part.replace(a[0], '', 1)
    h = HAND_RE.search(part)
    if h:
        x, y = mp(float(h[1]), float(h[2]))
        g = re.search(r'id="' + re.escape(h[4]) + r'-face".*?stop-color="(#\w+)"', defs, re.S)
        rest = re.sub(r'</g>|<!--.*?-->|\s', '', part[h.end():])
        out['hand'] = [x, y, float(h[3]) * sc, g[1] if g else '#f6cfa8', 1 if (not rest or weapon) else 0]
        part = part.replace(h[0], '', 1)
    return part, out

HAND_BEHIND = {'Sentinel'}   # holds its weapon from behind (the mirror shield covers the hand)

def sprites(svg, tag, unit=''):
    """Each part as its own SVG image, shading baked in (drawn once, moved on a canvas).
    Sleeves and hands are left out and drawn live from the shoulder (see LIMBS)."""
    defs, parts = split_parts(svg)
    mp, sc = wrap_map(svg)
    rig = {}
    for k in ('weapon', 'off'):
        if k in parts:
            parts[k], rig[k] = limbs(svg, defs, parts[k], mp, sc, k == 'weapon' and unit not in HAND_BEHIND)
    out = {'_limbs': rig}
    for k, v in parts.items():
        if not re.sub(r'<g transform="[^"]*">|</g>|\s', '', v):
            continue
        body = softv(f'{tag}{k}', -14, -10, '#2a2060', .26, blur=2.2)(v)
        out[k] = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -110 200 200" width="400" height="400">{defs}{body}</svg>'
    return out

def split(svg):
    """Parts from mark() comments. 'wrap' (the Squire): the rest sits in one transformed <g>,
    which is moved onto every part so each can still move on its own."""
    wrap = None
    if '<!--@wrap-->' in svg:
        head, rest = svg.split('<!--@wrap-->')
        m = re.match(r'<g transform="([^"]+)">(.*)</g>$', rest, re.S)
        wrap, inner = m.group(1), m.group(2)
        svg = head + inner
    parts = {}
    bits = re.split(r'<!--@(\w+)-->', svg)
    parts['body'] = bits[0]
    for name, chunk in zip(bits[1::2], bits[2::2]):
        parts[name] = parts.get(name, '') + chunk
    defs = ''.join(re.findall(r'<defs>.*?</defs>', parts['body'], re.S))
    parts['body'] = re.sub(r'<defs>.*?</defs>', '', parts['body'], flags=re.S)
    out = defs
    for n in ORDER:
        if parts.get(n):
            g = f'<g class="p-{n}">{parts[n]}</g>'
            out += f'<g transform="{wrap}">{g}</g>' if wrap else g
    return out

UNITS = [(n, fn, 'def') for n, _, fn in defense.UNITS] + [(n, fn, 'atk') for n, _, fn in attack.UNITS] + [(n, fn, 'sup') for n, _, fn in support.UNITS] + [(n, fn, 'trd') for n, _, fn in trade.UNITS]
COLS = [("Idle", "idle"), ("Attack", "attack"), ("Ability", "ability"), ("Level up", "level"), ("Mastery", "mastery"), ("Die", "die")]

def fx(kind, cls, unit=''):
    if kind == 'ability':
        return ability_fx(unit)
    if kind == 'attack' and unit == 'Lancer':
        return ('', '')   # the poke streaks ride on the lance itself (POKE)
    if kind == 'die':
        return die_fx(unit)
    if kind == 'attack' and unit == 'Archer':   # draws and looses: twang lines, the arrow flies off right
        arrow = ('<path d="M124 99H148" stroke="#1b1630" stroke-width="3.4" stroke-linecap="round"/><path d="M124 99H148" stroke="#c58a4f" stroke-width="1.8" stroke-linecap="round"/>'
                 '<path d="M156 99L146 94.5L148 99L146 103.5Z" fill="#e6ecf2" stroke="#1b1630" stroke-width="1.2"/>'
                 '<path d="M122 99L127 95L132 95L129 99L132 103L127 103Z" fill="#f4f0e6" stroke="#1b1630" stroke-width="1"/>')
        return (anim_el('atAr-arrow', arrow, '0%,47%{opacity:0;transform:translateX(0)}48%{opacity:1;transform:translateX(0)}62%{opacity:1;transform:translateX(70px)}66%,100%{opacity:0;transform:translateX(80px)}')
                + anim_el('atAr-twang', '<path d="M100 62Q94 99 100 136" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M106 68Q101 99 106 130" stroke="#9fd0ff" stroke-width="1.5" fill="none" stroke-linecap="round"/>',
                          '0%,47%{opacity:0;transform:translateX(0)}50%{opacity:.9}60%,100%{opacity:0;transform:translateX(-8px)}')
                + anim_el('atAr-hit', '<path d="M220 99l6 -12l2 10l10 -3l-7 9l9 6l-12 0l-2 10l-4 -10l-10 3l7 -9z" fill="#fff6c8" stroke="#ffb02e" stroke-width="1.6"/>',
                          '0%,61%{opacity:0;transform:scale(.3)}64%{opacity:1;transform:scale(1.1)}76%,100%{opacity:0;transform:scale(1.4)}'), '')
    if kind == 'attack' and unit in ('Guard', 'Squire'):
        return ('', '')   # the slash trail is drawn from the blade tip (drawTrail)
    if kind == 'attack' and (cls == 'atk' or unit == 'Bounty hunter'):
        return ('<path class="slash" d="M112 30Q152 58 136 112" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>'
                '<path class="slash s2" d="M118 40Q146 64 134 104" stroke="#9fd0ff" stroke-width="3" fill="none" stroke-linecap="round"/>', '')
    if kind == 'attack':
        return ('<circle class="ring" cx="134" cy="84" r="16" fill="none" stroke="#fff" stroke-width="4"/><g class="sparks">' + ''.join(
            f'<path d="M134 84l{dx} {dy}" stroke="#ffe58a" stroke-width="3" stroke-linecap="round"/>' for dx, dy in ((14, -10), (16, 4), (10, 14), (4, -16))) + '</g>', '')
    if kind == 'level':
        return ('<ellipse class="lvring" cx="80" cy="140" rx="34" ry="8" fill="none" stroke="#7dffa8" stroke-width="3"/>'
                + ''.join(f'<path class="arrow a{k}" d="M{x} 120l-6 8h4v10h4v-10h4z" fill="#7dffa8" stroke="#1b4a2e" stroke-width="1"/>' for k, x in enumerate((44, 80, 116)))
                + '<text class="plus" x="80" y="26" text-anchor="middle" font-size="20" font-weight="900" fill="#7dffa8" stroke="#1b4a2e" stroke-width="1">+1</text>', '')
    if kind == 'mastery':
        under = ('<defs><radialGradient id="aura"><stop offset="0" stop-color="#fff3b0" stop-opacity=".9"/><stop offset=".55" stop-color="#ffd24a" stop-opacity=".35"/><stop offset="1" stop-color="#ffd24a" stop-opacity="0"/></radialGradient></defs>'
                 '<ellipse class="aura" cx="80" cy="86" rx="62" ry="70" fill="url(#aura)"/>'
                 '<g class="gather"><circle class="gdot" cx="132" cy="86" r="3" fill="#ffe58a"/><circle class="gdot" cx="117" cy="123" r="3" fill="#ffe58a"/><circle class="gdot" cx="80" cy="138" r="3" fill="#ffe58a"/><circle class="gdot" cx="43" cy="123" r="3" fill="#ffe58a"/><circle class="gdot" cx="28" cy="86" r="3" fill="#ffe58a"/><circle class="gdot" cx="43" cy="49" r="3" fill="#ffe58a"/><circle class="gdot" cx="80" cy="34" r="3" fill="#ffe58a"/><circle class="gdot" cx="117" cy="49" r="3" fill="#ffe58a"/></g>')
        over = ('<defs><radialGradient id="flashg"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".45" stop-color="#fff6c8" stop-opacity=".55"/><stop offset="1" stop-color="#ffe58a" stop-opacity="0"/></radialGradient></defs><circle class="flash" cx="80" cy="84" r="64" fill="url(#flashg)"/>'
                '<ellipse class="shock" cx="80" cy="142" rx="40" ry="9" fill="none" stroke="#ffe58a" stroke-width="4"/>'
                + ''.join(f'<path class="rise r{k}" d="M{x} 140v-10" stroke="#ffe58a" stroke-width="3" stroke-linecap="round"/>' for k, x in enumerate((44, 62, 98, 116)))
                + ''.join(f'<path class="twinkle w{k}" d="M{x} {y-6}L{x+1.6} {y-1.6}L{x+6} {y}L{x+1.6} {y+1.6}L{x} {y+6}L{x-1.6} {y+1.6}L{x-6} {y}L{x-1.6} {y-1.6}Z" fill="#fff"/>'
                          for k, (x, y) in enumerate(((34, 48), (128, 40), (26, 104), (134, 108), (80, 20)))))
        return (over, under)
    if kind == 'die-old':
        return ('<g class="puff">' + ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#c9d3de" opacity=".8"/>' for x, y, r in ((90, 128, 12), (110, 124, 14), (100, 112, 10), (80, 116, 8), (122, 114, 9))) + '</g>'
                + ''.join(f'<text class="star t{k}" x="{x}" y="56" font-size="14" fill="#ffe58a">✦</text>' for k, x in enumerate((60, 80, 100))), '')
    return ('', '')

POKE = '<path class="poke" d="M42.7 -58.9L39.2 -39.2" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><path class="poke p2" d="M42.7 -58.9L39.2 -39.2" stroke="#9fd0ff" stroke-width="3.2" stroke-linecap="round"/><path class="poke" d="M47.6 -58.0L44.1 -38.3" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><path class="poke p2" d="M47.6 -58.0L44.1 -38.3" stroke="#9fd0ff" stroke-width="1.8" stroke-linecap="round"/><path class="poke" d="M37.7 -59.8L34.3 -40.1" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><path class="poke p2" d="M37.7 -59.8L34.3 -40.1" stroke="#9fd0ff" stroke-width="1.8" stroke-linecap="round"/>'

def die_fx(unit):
    puff = lambda cx, cy, k=1: '<g class="puff">' + ''.join(f'<circle cx="{cx+dx*k}" cy="{cy+dy*k}" r="{r*k}" fill="#c9d3de" opacity=".8"/>' for dx, dy, r in ((-10, 4, 12), (10, 0, 14), (0, -12, 10), (-20, -8, 8), (22, -10, 9))) + '</g>'
    if unit == 'Bulwark':   # falls like a tree: a wide dust cloud on the thud
        return ('<g class="dust">' + ''.join(f'<ellipse cx="{x}" cy="{136+dy}" rx="{rx}" ry="{rx*.6:.0f}" fill="#b7a58c" opacity=".75"/>' for x, dy, rx in ((40, 0, 16), (64, -4, 20), (92, -2, 22), (120, 0, 18), (140, 2, 12))) + '</g>', '')
    if unit == 'Squire':    # spins and flops: dizzy stars
        return ('<g class="dizzy">' + ''.join(f'<text x="{x}" y="{y}" font-size="15" fill="#ffe58a">★</text>' for x, y in ((24, 84), (40, 74), (56, 84))) + '</g>' + puff(70, 122, .7), '')
    if unit == 'Knight':    # kneels, plants the sword, fades up in a beam of light
        return ('', '<defs><linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c8" stop-opacity="0"/><stop offset=".5" stop-color="#fff6c8" stop-opacity=".7"/><stop offset="1" stop-color="#fff6c8" stop-opacity=".2"/></linearGradient></defs>'
                '<rect class="beam" x="50" y="-10" width="60" height="160" fill="url(#beam)"/>' + ''.join(f'<circle class="mote m{k}" cx="{x}" cy="120" r="2.4" fill="#fff6c8"/>' for k, x in enumerate((60, 76, 92, 104))))
    if unit == 'Sentinel':  # crumbles: bricks fall away, dust
        return ('<g class="rubble">' + ''.join(f'<rect class="brick b{k}" x="{x}" y="{y}" width="10" height="6" rx="1" fill="#aab2bf" stroke="#1b1630" stroke-width="1"/>' for k, (x, y) in enumerate(((56, 70), (90, 64), (70, 90), (100, 92), (48, 104), (84, 110)))) + '</g>' + puff(80, 132, .9), '')
    if unit == 'Striker':   # launched spinning out of the fight: a hit flash and speed lines
        return ('<g class="hitflash"><path d="M100 70l8 -16l2 14l14 -4l-10 12l12 8l-16 0l-2 14l-6 -14l-14 4l10 -12z" fill="#fff6c8" stroke="#ffb02e" stroke-width="2"/></g>'
                + '<g class="speed">' + ''.join(f'<path d="M{x} {y}h-30" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>' for x, y in ((150, 60), (156, 76), (146, 92))) + '</g>', '')
    if unit == 'Lancer':    # the lance slips and clatters to the ground; he sinks to his knees and slumps
        clang = anim_el('dLa-clang', ''.join(f'<path d="{d}" stroke="#fff6c8" stroke-width="2" stroke-linecap="round"/>' for d in ('M150 118l6 -6', 'M154 128h8', 'M118 116l-4 -6')),
                        '0%,39%{opacity:0;transform:scale(.6)}41%{opacity:1;transform:scale(1)}50%,100%{opacity:0;transform:scale(1.3)}')
        dust = anim_el('dLa-dust', puff(80, 138, .6), '0%,46%{opacity:0;transform:scale(.3)}52%{opacity:.85}70%,100%{opacity:0;transform:scale(1.3) translateY(-6px)}')
        return (clang + dust, '')
    if unit == 'Berserker': # rages (steam), then crashes face-first; the axe tumbles away
        return ('<g class="steam">' + ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#ff7a5a" opacity=".55"/>' for x, y, r in ((52, 26, 7), (66, 16, 9), (96, 18, 8), (108, 28, 6))) + '</g>' + puff(110, 130, .9), '')
    if unit == 'Skirmisher':  # gone in a smoke bomb
        return ('<g class="bomb">' + ''.join(f'<circle cx="{80+dx}" cy="{96+dy}" r="{r}" fill="#5a6378" opacity=".9"/>' for dx, dy, r in ((-16, 6, 22), (14, 2, 24), (0, -18, 20), (-26, -14, 14), (26, -14, 15), (0, 22, 18))) + '</g>'
                + ''.join(f'<text class="spark s{k}" x="{x}" y="{y}" font-size="14" fill="#c8b0ff">✦</text>' for k, (x, y) in enumerate(((42, 60), (116, 56), (36, 120), (122, 124)))), '')
    if unit == 'Herald':    # faints backwards: dust where she lands
        return (anim_el('dHe-puff', puff(66, 138, .7), '0%,58%{opacity:0;transform:scale(.3)}64%{opacity:.9}84%,100%{opacity:0;transform:scale(1.4) translateY(-8px)}'), '')
    if unit == 'Medic':     # she drops her potion to the right (it shatters and spills), then faints backwards
        lx, ly = 129, 137   # where it lands (art 46, 50); the puddle spreads on the ground below
        flash = anim_el('dMe-fl', f'<circle cx="{lx}" cy="{ly}" r="12" fill="#e9ffe9"/>', '0%,39.5%{opacity:0;transform:scale(.3)}41%{opacity:.95;transform:scale(1)}48%,100%{opacity:0;transform:scale(1.7)}')
        shards = ''.join(anim_el(f'dMe-s{k}', f'<path d="M{lx} {ly}l3 -6l3 5l-2 3z" fill="#d9ffe4" stroke="#1f5e3a" stroke-width=".8"/>',
                                 f'0%,39.5%{{opacity:0;transform:translate(0,0) rotate(0)}}40.5%{{opacity:1}}48%{{opacity:1;transform:translate({dx}px,{dy}px) rotate({r//2}deg)}}58%,100%{{opacity:0;transform:translate({dx*1.4:.0f}px,{dy+20}px) rotate({r}deg)}}')
                         for k, (dx, dy, r) in enumerate(((-20, -16, -220), (-9, -26, 160), (5, -30, -140), (17, -20, 200), (24, -8, -180), (-25, -4, 140))))
        drops = ''.join(anim_el(f'dMe-d{k}', f'<circle cx="{lx}" cy="{ly}" r="{rr}" fill="#4fd17a" stroke="#1f5e3a" stroke-width=".7"/>',
                                f'0%,40%{{opacity:0;transform:translate(0,0)}}41%{{opacity:1}}47%{{transform:translate({dx}px,{dy}px)}}54%,100%{{opacity:0;transform:translate({dx*1.3:.0f}px,{dy+16}px)}}')
                        for k, (dx, dy, rr) in enumerate(((-14, -12, 2.2), (12, -14, 2), (-4, -18, 1.8), (20, -6, 1.6))))
        pool = anim_el('dMe-pool', f'<ellipse cx="{lx}" cy="145" rx="23" ry="5.5" fill="#4fd17a" opacity=".8" stroke="#1f5e3a" stroke-width=".8"/><ellipse cx="{lx-6}" cy="144" rx="8" ry="1.8" fill="#d9ffe4" opacity=".75"/>'
                       + ''.join(f'<path d="M{lx+x} 145l2 -4l2 3z" fill="#d9ffe4" stroke="#1f5e3a" stroke-width=".6"/>' for x in (-14, 3, 12)),
                       '0%,40.5%{opacity:0;transform:scale(.1,.4)}55%{opacity:1;transform:scale(1,1)}80%{opacity:1;transform:scale(1.08,1)}92%,100%{opacity:0;transform:scale(1.1,1)}')
        return (flash + shards + drops, pool)
    if unit == 'Warden':    # the crystal shatters; he fades into blue sparks
        shards = ''.join(anim_el(f'dWa-s{k}', f'<path d="M114 22l3 -6l3 6l-3 3z" fill="#bff3ff" stroke="#0d2a3a" stroke-width=".8"/>',
                                 f'0%,36%{{opacity:0;transform:translate(0,0) rotate(0)}}40%{{opacity:1}}62%,100%{{opacity:0;transform:translate({dx}px,{dy}px) rotate({r}deg)}}')
                         for k, (dx, dy, r) in enumerate(((-26, -14, -140), (22, -20, 160), (-18, 22, 90), (26, 16, -120), (0, -30, 200))))
        sparks = ''.join(anim_el(f'dWa-p{k}', f'<circle cx="{x}" cy="{y}" r="2.6" fill="#7fe3ff"/>',
                                 f'0%,{44+k*4}%{{opacity:0;transform:translateY(0)}}{50+k*4}%{{opacity:1}}{86}%,100%{{opacity:0;transform:translateY(-60px)}}')
                         for k, (x, y) in enumerate(((60, 120), (80, 100), (100, 118), (70, 80), (94, 86))))
        flash = anim_el('dWa-fl', '<circle cx="114" cy="22" r="16" fill="#e6fbff"/>', '0%,35%{opacity:0;transform:scale(.3)}39%{opacity:.95;transform:scale(1)}50%,100%{opacity:0;transform:scale(1.6)}')
        return (flash + shards + sparks, '')
    if unit == 'Acolyte':   # floats up and away in pink hearts
        return (''.join(anim_el(f'dAc-h{k}', heart(x, 130, 1, '#ff8ac0'),
                                f'0%,{20+k*6}%{{opacity:0;transform:translateY(0) scale(.4)}}{28+k*6}%{{opacity:1;transform:scale(1)}}{80}%,100%{{opacity:0;transform:translateY(-110px)}}')
                        for k, x in enumerate((54, 80, 106, 66, 94))), '')
    if unit == 'Beacon':    # the lantern flickers out
        return ('', anim_el('dBc-glow', '<circle cx="130" cy="66" r="26" fill="#ffd85a" opacity=".55"/>',
                            '0%,14%{opacity:.6}18%{opacity:.1}22%{opacity:.7}26%{opacity:.05}30%{opacity:.5}36%,100%{opacity:0}')
                + anim_el('dBc-smoke', '<path d="M130 48Q124 38 132 30Q138 22 132 12" stroke="#8a93a6" stroke-width="3" fill="none" stroke-linecap="round"/>',
                          '0%,36%{opacity:0;transform:translateY(4px)}44%{opacity:.8}70%,100%{opacity:0;transform:translateY(-16px)}'))
    if unit == 'Archer':    # an arrow loosed wild as she faints backwards: dust where she lands
        return (anim_el('dAr-puff', puff(66, 138, .7), '0%,58%{opacity:0;transform:scale(.3)}64%{opacity:.9}84%,100%{opacity:0;transform:scale(1.4) translateY(-8px)}')
                + anim_el('dAr-wild', '<path d="M118 70L150 24" stroke="#c58a4f" stroke-width="2" stroke-linecap="round"/><path d="M150 24L154 18" stroke="#e6ecf2" stroke-width="3" stroke-linecap="round"/>',
                          '0%,18%{opacity:0;transform:translate(0,0)}22%{opacity:1}40%,100%{opacity:0;transform:translate(26px,-40px)}'), '')
    coin = lambda x, y, r=4: f'<circle cx="{x}" cy="{y}" r="{r}" fill="#f1d274" stroke="#1b1630" stroke-width="1"/><circle cx="{x}" cy="{y}" r="{r*.6:.1f}" fill="none" stroke="#a87a12" stroke-width=".8"/>'
    if unit == 'Merchant':  # drops her pouch: coins roll out across the floor, she slumps down
        return (''.join(anim_el(f'dMc-c{k}', coin(114, 140, 3.6),
                                f'0%,{34+k*2}%{{opacity:0;transform:translate(0,0) rotate(0)}}{38+k*2}%{{opacity:1;transform:translate({dx*.3:.0f}px,-{h}px)}}{60+k*3}%{{opacity:1;transform:translate({dx}px,0) rotate({dx*8}deg)}}{86}%,100%{{opacity:0;transform:translate({dx*1.1:.0f}px,0)}}')
                        for k, (dx, h) in enumerate(((30, 10), (-22, 14), (44, 6), (14, 18), (-36, 8)))), '')
    if unit == 'Hoarder':   # the piggy bank smashes: pink shards and coins burst, he sobs
        shards = ''.join(anim_el(f'dHo-s{k}', f'<path d="M95 138l5 -6l4 5l-3 5z" fill="#ffb3c6" stroke="#1b1630" stroke-width=".9"/>',
                                 f'0%,38%{{opacity:0;transform:translate(0,0) rotate(0)}}40%{{opacity:1}}62%,100%{{opacity:0;transform:translate({dx}px,{dy}px) rotate({r}deg)}}')
                         for k, (dx, dy, r) in enumerate(((-30, -20, -160), (28, -26, 140), (-14, -34, 90), (36, -6, -120), (-38, -4, 200))))
        coins = ''.join(anim_el(f'dHo-c{k}', coin(96, 138, 3.4),
                                f'0%,38%{{opacity:0;transform:translate(0,0)}}41%{{opacity:1;transform:translate({dx*.5:.0f}px,-24px)}}56%{{opacity:1;transform:translate({dx}px,2px)}}80%,100%{{opacity:0;transform:translate({dx}px,2px)}}')
                        for k, dx in enumerate((-24, -8, 10, 26)))
        boom = anim_el('dHo-fl', '<circle cx="96" cy="136" r="14" fill="#fff6c8"/>', '0%,37%{opacity:0;transform:scale(.3)}40%{opacity:.95;transform:scale(1)}50%,100%{opacity:0;transform:scale(1.6)}')
        tears = ''.join(anim_el(f'dHo-t{k}', f'<path d="M{x} 70q-2 4 0 6q2 -2 0 -6z" fill="#9fd0ff"/>',
                                f'0%,{50+k*6}%{{opacity:0;transform:translateY(0)}}{54+k*6}%{{opacity:1}}{66+k*6}%,100%{{opacity:0;transform:translateY(16px)}}') for k, x in enumerate((70, 90, 72)))
        return (boom + shards + coins + tears, '')
    if unit == 'Bounty hunter':  # staggers, sways, falls flat on his back; a tumbleweed rolls past
        weed = ('<circle r="9" fill="none" stroke="#b08a52" stroke-width="2"/><path d="M-7 -4Q0 6 7 -3M-6 5Q0 -6 6 6M-3 -8Q4 0 -2 8" stroke="#b08a52" stroke-width="1.6" fill="none"/>')
        return (anim_el('dBh-weed', f'<g transform="translate(176 138)">{weed}</g>',
                        '0%,58%{opacity:0;transform:translateX(0) rotate(0)}62%{opacity:1}94%{opacity:1;transform:translateX(-200px) rotate(-720deg)}100%{opacity:0;transform:translateX(-210px) rotate(-760deg)}')
                + anim_el('dBh-puff', puff(52, 138, .7), '0%,50%{opacity:0;transform:scale(.3)}56%{opacity:.9}76%,100%{opacity:0;transform:scale(1.4) translateY(-8px)}'), '')
    if unit == 'Tax collector':  # the ledger bursts open, its pages flutter away; he topples forward
        return (''.join(anim_el(f'dTx-p{k}', f'<rect x="48" y="104" width="9" height="11" rx="1" fill="#fffaf0" stroke="#1b1630" stroke-width=".9"/>',
                                f'0%,{22+k*3}%{{opacity:0;transform:translate(0,0) rotate(0)}}{26+k*3}%{{opacity:1}}{48+k*3}%{{transform:translate({dx*.6:.0f}px,-{h}px) rotate({r//2}deg)}}{84}%,100%{{opacity:0;transform:translate({dx}px,-{h-30}px) rotate({r}deg)}}')
                        for k, (dx, h, r) in enumerate(((-30, 60, -200), (-6, 74, 160), (16, 56, -140), (-44, 40, 120), (30, 66, 240)))), '')
    if unit == 'Golden golem':   # melts down into a puddle of gold, a few coins left in it
        return ('', anim_el('dGg-pool', '<ellipse cx="80" cy="144" rx="40" ry="8" fill="#e9a91e"/><ellipse cx="72" cy="142" rx="16" ry="3" fill="#fff3b0" opacity=".8"/>'
                            + coin(60, 144, 3.4) + coin(98, 145, 3.8),
                            '0%,24%{opacity:0;transform:scale(.2,.4)}52%{opacity:1;transform:scale(1,1)}86%{opacity:1}97%,100%{opacity:0;transform:scale(1.1,1)}'))
    if unit == 'Guard':   # drops its sword and shield, sinks to its knees: just a clatter of dust
        return (puff(104, 138, .5), '')
    return (puff(92, 128), '')   # Lancer

cells = ''
SPR = {}
TABS = [('def', 'Defense'), ('atk', 'Attack'), ('sup', 'Support'), ('trd', 'Trade')]
last = None
for i, (n, fn, cls) in enumerate(UNITS):
    if cls != last:   # one tab per class
        cells += ('</div></section>' if last else '') + f'<section class="tab" id="tab-{cls}"{"" if cls == "def" else " hidden"}><div class="grid">__HEAD__'
        last = cls
    wp, op, style = RIG[n]
    raw = fn()
    SPR[n] = sprites(raw, f'n{i}', n)
    if n in MASTER:
        SPR[n + '*'] = sprites(master(n, raw), f'm{i}', n)
    if n in OWN_ORDER:   # e.g. the Archer's drawing hand goes over the bow string
        for key in (n, n + '*'):
            if key in SPR:
                SPR[key]['_limbs']['_order'] = OWN_ORDER[n]
    cells += f'<div class="name">{n}<small>{dict(sup="Support", atk="Attack", trd="Trade").get(cls, "Defense")} · {style}</small></div>'
    for _, kind in COLS:
        over, under = fx(kind, cls, n)
        if kind == 'mastery' and n == 'Squire':
            over += '<text x="80" y="152" text-anchor="middle" font-size="11" fill="#e9c25a">knighted at 7, never masters</text>'
        wide = (kind in ('attack', 'ability') and n == 'Lancer') or (kind == 'attack' and n == 'Archer')
        cells += (f'<div class="cell{" reach" if wide else ""}"><svg viewBox="0 0 160 160" class="fx c {kind} {cls} u-{n}">{under}</svg>'
                  f'<canvas width="160" height="160" data-rig=\'{json.dumps(dict(kind=kind, style=style, wp=wp, op=op, unit=n))}\'></canvas>'
                  f'<svg viewBox="0 0 160 160" class="fx c {kind} {cls} u-{n}">{over}</svg></div>')

css = '\n'.join(AB_CSS) + '''
.tabs{display:flex;gap:8px;padding:0 32px 18px;position:sticky;top:0;background:#12151f;z-index:5;padding-top:10px}
.tabs button{font:700 15px system-ui,sans-serif;color:#9ecbf5;background:#1b2030;border:1px solid #333b52;border-radius:999px;padding:8px 18px;cursor:pointer}
.tabs button.on{background:#e9c25a;color:#12151f;border-color:#e9c25a}
.tab[hidden]{display:none}
body{margin:0;background:#12151f;color:#fff;font-family:system-ui,-apple-system,sans-serif}
h1{margin:28px 32px 4px;font-size:30px} p{margin:0 32px 18px;color:#9ecbf5;max-width:980px}
.grid{display:grid;grid-template-columns:130px repeat(6,160px);gap:10px;padding:0 32px 40px;align-items:center}
.hd{font-weight:800;color:#a9b2c8;text-align:center}
.name{font-weight:800;font-size:18px}.name small{display:block;font-weight:500;font-size:12px;color:#9ecbf5}
.cell{position:relative;background:#1b2030;border:1px solid #333b52;border-radius:14px;height:160px;overflow:hidden}
.cell>svg,.cell>canvas{position:absolute;left:0;top:0;width:160px;height:160px;overflow:visible}
.cell.reach{overflow:visible;z-index:2}.cell.reach>canvas{width:240px}
.slash,.ring,.sparks,.lvring,.arrow,.plus,.rays,.burst,.crown,.glint,.puff,.star{animation-duration:2.4s;animation-iteration-count:infinite;opacity:0;transform-box:fill-box;transform-origin:center}
.poke,.dust,.dizzy,.beam,.mote,.rubble,.brick,.hitflash,.speed,.steam,.bomb,.spark{animation-duration:2.4s;animation-iteration-count:infinite;opacity:0;transform-box:fill-box;transform-origin:center}
@keyframes poke{0%,42%{opacity:0}45%{opacity:1}50%,100%{opacity:0}}
.poke{animation-name:poke}.p2{animation-delay:.29s}
.u-Guard .puff{animation-delay:-.38s}.u-Lancer .puff{animation-delay:.05s}.u-Berserker .puff{animation-delay:.2s}.u-Squire .puff{animation-delay:-.1s}.u-Squire .dizzy{animation-delay:.42s}
@keyframes dust{0%,70%{opacity:0;transform:scale(.3,.2)}74%{opacity:.9;transform:scale(1,1)}92%,100%{opacity:0;transform:scale(1.3,1.1) translateY(-6px)}}
.dust{animation-name:dust;transform-origin:50% 100%}
@keyframes dizzy{0%,30%{opacity:0;transform:rotate(0)}38%{opacity:1}70%{opacity:1;transform:rotate(360deg)}80%,100%{opacity:0;transform:rotate(420deg)}}
.dizzy{animation-name:dizzy}
@keyframes beam{0%,48%{opacity:0;transform:scaleX(.2)}58%{opacity:1;transform:scaleX(1)}86%{opacity:.8}96%,100%{opacity:0}}
.beam{animation-name:beam}
@keyframes mote{0%,54%{opacity:0;transform:translateY(0)}62%{opacity:1}92%,100%{opacity:0;transform:translateY(-110px)}}
.mote{animation-name:mote}.m1{animation-delay:.15s}.m2{animation-delay:.3s}.m3{animation-delay:.45s}
@keyframes rubble{0%,36%{opacity:0}40%,66%{opacity:1}74%,100%{opacity:0}}
.rubble{animation-name:rubble}
@keyframes brick{0%,38%{transform:translate(0,0) rotate(0)}70%,100%{transform:translate(var(--bx),36px) rotate(var(--br))}}
.brick{animation-name:brick;opacity:1}.b0{--bx:-18px;--br:-120deg}.b1{--bx:20px;--br:140deg}.b2{--bx:-8px;--br:80deg}.b3{--bx:24px;--br:-90deg}.b4{--bx:-24px;--br:160deg}.b5{--bx:12px;--br:-60deg}
.u-Sentinel .puff{animation-delay:-.05s}
@keyframes hitflash{0%,20%{opacity:0;transform:scale(.3)}24%{opacity:1;transform:scale(1.2)}32%,100%{opacity:0;transform:scale(1.5)}}
.hitflash{animation-name:hitflash}
@keyframes speed{0%,26%{opacity:0;transform:translateX(0)}32%{opacity:1}48%,100%{opacity:0;transform:translateX(-60px)}}
.speed{animation-name:speed}
@keyframes steam{0%,18%{opacity:0;transform:translateY(0) scale(.5)}24%{opacity:1}42%{opacity:.8;transform:translateY(-14px) scale(1.2)}48%,100%{opacity:0;transform:translateY(-20px) scale(1.4)}}
.steam{animation-name:steam}
@keyframes bomb{0%,28%{opacity:0;transform:scale(.2)}32%{opacity:1;transform:scale(1.1)}48%{opacity:.8;transform:scale(1.3)}62%,100%{opacity:0;transform:scale(1.6) translateY(-10px)}}
.bomb{animation-name:bomb}
@keyframes spark{0%,30%{opacity:0;transform:scale(0)}36%{opacity:1;transform:scale(1.4)}50%,100%{opacity:0;transform:scale(0)}}
.spark{animation-name:spark}.s1{animation-delay:.06s}.s2{animation-delay:.12s}.s3{animation-delay:.18s}
.gather,.aura,.flash,.shock,.rise,.twinkle{animation-duration:2.4s;animation-iteration-count:infinite;opacity:0;transform-box:fill-box;transform-origin:center}
@keyframes gather{0%,8%{opacity:0;transform:rotate(0) scale(1.2)}14%{opacity:1}40%{opacity:1;transform:rotate(200deg) scale(.15)}44%,100%{opacity:0;transform:rotate(220deg) scale(.1)}}
.gather{animation-name:gather}
@keyframes aura{0%,20%{opacity:0;transform:scale(.6)}44%{opacity:.8;transform:scale(1)}50%{opacity:1;transform:scale(1.15)}60%{opacity:.55;transform:scale(1)}88%{opacity:.5}97%,100%{opacity:0}}
.aura{animation-name:aura}
@keyframes flash{0%,45%{opacity:0;transform:scale(.2)}48%{opacity:.85;transform:scale(1)}56%,100%{opacity:0;transform:scale(1.4)}}
.flash{animation-name:flash}
@keyframes shock{0%,52%{opacity:0;transform:scale(.3)}55%{opacity:1}70%,100%{opacity:0;transform:scale(2)}}
.shock{animation-name:shock}
@keyframes rise{0%,53%{opacity:0;transform:translateY(0)}58%{opacity:1}82%,100%{opacity:0;transform:translateY(-90px)}}
.rise{animation-name:rise}.r1{animation-delay:.08s}.r2{animation-delay:.04s}.r3{animation-delay:.12s}
@keyframes twinkle{0%,60%{opacity:0;transform:scale(0) rotate(0)}66%{opacity:1;transform:scale(1.3) rotate(45deg)}74%{opacity:0;transform:scale(0) rotate(90deg)}100%{opacity:0}}
.twinkle{animation-name:twinkle}.w1{animation-delay:.18s}.w2{animation-delay:.36s}.w3{animation-delay:.54s}.w4{animation-delay:.27s}
@keyframes slash{0%,44%{opacity:0;transform:rotate(-40deg) scale(.6)}48%{opacity:1}60%{opacity:0;transform:rotate(10deg) scale(1.1)}100%{opacity:0}}
.slash{animation-name:slash}.s2{animation-delay:.04s}
@keyframes ring{0%,45%{opacity:0;transform:scale(.3)}49%{opacity:1}64%{opacity:0;transform:scale(1.8)}100%{opacity:0}}
.ring{animation-name:ring}
@keyframes sparks{0%,46%{opacity:0;transform:scale(.4)}51%{opacity:1}63%{opacity:0;transform:scale(1.4)}100%{opacity:0}}
.sparks{animation-name:sparks}
@keyframes lvring{0%,36%{opacity:0;transform:scale(.4)}44%{opacity:1}70%{opacity:0;transform:scale(1.5)}100%{opacity:0}}
.lvring{animation-name:lvring}
@keyframes arrow{0%,38%{opacity:0;transform:translateY(0)}46%{opacity:1}80%{opacity:0;transform:translateY(-70px)}100%{opacity:0}}
.arrow{animation-name:arrow}.a1{animation-delay:.12s}.a2{animation-delay:.24s}
@keyframes plus{0%,42%{opacity:0;transform:translateY(10px) scale(.6)}52%{opacity:1;transform:translateY(0) scale(1.2)}62%{transform:scale(1)}84%{opacity:1}96%,100%{opacity:0}}
.plus{animation-name:plus}
@keyframes rays{0%,40%{opacity:0;transform:rotate(0) scale(.5)}50%{opacity:1;transform:rotate(20deg) scale(1)}90%{opacity:.7;transform:rotate(60deg)}100%{opacity:0;transform:rotate(70deg)}}
.rays{animation-name:rays}
@keyframes burst{0%,46%{opacity:0;transform:scale(.4)}50%{opacity:1}68%{opacity:0;transform:scale(2)}100%{opacity:0}}
.burst{animation-name:burst}
@keyframes crown{0%,52%{opacity:0;transform:translateY(-30px)}62%{opacity:1;transform:translateY(4px)}68%{transform:translateY(0)}90%{opacity:1}100%{opacity:0}}
.crown{animation-name:crown}
@keyframes glint{0%,52%{opacity:0;transform:scale(0)}60%{opacity:1;transform:scale(1.6)}72%,100%{opacity:0;transform:scale(0)}}
.glint{animation-name:glint}.g1{animation-delay:.1s}.g2{animation-delay:.2s}.g3{animation-delay:.3s}
@keyframes puff{0%,50%{opacity:0;transform:scale(.3)}58%{opacity:.9}78%{opacity:0;transform:scale(1.4) translateY(-10px)}100%{opacity:0}}
.puff{animation-name:puff}
@keyframes star{0%,22%{opacity:0;transform:translateY(0)}30%{opacity:1}48%{opacity:0;transform:translateY(-24px) rotate(90deg)}100%{opacity:0}}
.star{animation-name:star}.t1{animation-delay:.05s}.t2{animation-delay:.1s}
'''

js = r'''
// Keyframe tracks: [[t, value], ...] over one 2.4 s loop, eased between keys.
const ease = x => x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2;
function at(track, t, rest = 0) {
  if (!track) return rest;
  let prev = [0, track[0][0] === 0 ? track[0][1] : rest];
  for (const k of track) {
    if (t <= k[0]) { const span = k[0] - prev[0]; return span <= 0 ? k[1] : prev[1] + (k[1] - prev[1]) * ease((t - prev[0]) / span); }
    prev = k;
  }
  // after the last key, settle back to rest by the end of the loop
  return prev[1] + (rest - prev[1]) * ease(Math.min(1, (t - prev[0]) / Math.max(.001, 1 - prev[0])));
}
const ATTACK = {
  swing:  { W: [[.30,0],[.40,-60],[.47,80],[.55,64],[.72,0]], O: [[.40,8],[.47,-12],[.72,0]], X: [[.30,0],[.40,-3],[.47,9],[.56,7],[.72,0]], R: [[.40,-4],[.47,6],[.72,0]], LR: [[.40,0],[.47,5],[.72,0]], LL: [[.47,-3],[.72,0]] },
  sweep:  { W: [[.26,0],[.38,-48],[.41,-50],[.47,78],[.54,70],[.72,0]], O: [[.38,10],[.47,-14],[.72,0]], X: [[.30,0],[.38,-4],[.47,9],[.56,7],[.72,0]], R: [[.38,-7],[.47,7],[.72,0]], SX: [[.38,.96],[.47,1.04],[.60,1]], LR: [[.38,0],[.47,6],[.72,0]], LL: [[.38,-2],[.47,-4],[.72,0]] },
  slam:   { W: [[.28,0],[.40,-100],[.50,95],[.60,80],[.76,0]], O: [[.40,14],[.50,-10],[.76,0]], X: [[.40,-3],[.50,8],[.60,6],[.76,0]], Y: [[.40,-3],[.50,2],[.76,0]], R: [[.40,-7],[.50,8],[.76,0]], LR: [[.50,6],[.76,0]], LL: [[.50,-3],[.76,0]] },
  thrust: { W: [[.26,0],[.36,76],[.64,76],[.74,0]], WX: [[0.36,0.00],[0.41,-5.99],[0.45,11.97],[0.5,2.00],[0.53,-5.99],[0.57,11.97],[0.62,2.00],[0.7,0.00]], WY: [[0.36,-0.00],[0.41,0.42],[0.45,-0.84],[0.5,-0.14],[0.53,0.42],[0.57,-0.84],[0.62,-0.14],[0.7,-0.00]], X: [[.41,-2],[.45,5],[.53,-2],[.57,5],[.70,0]], R: [[.45,3],[.70,0]], LR: [[.45,4],[.57,4],[.70,0]] },
  bash:   { W: [[.40,6],[.46,-10],[.72,0]], WX: [[.30,0],[.40,-6],[.46,16],[.56,12],[.72,0]], O: [[.40,-10],[.46,16],[.72,0]], X: [[.40,-3],[.46,7],[.56,5],[.72,0]], R: [[.46,4],[.72,0]], LR: [[.46,5],[.72,0]] },
  shoot:  { W: [[.22,0],[.34,-4],[.47,-4],[.50,3],[.62,0]], WX: [[.22,0],[.34,4],[.47,4],[.49,-3],[.60,0]], O: [[.22,0],[.34,-6],[.47,-8],[.50,-30],[.58,-30],[.70,0]], X: [[.22,0],[.34,-3],[.47,-3],[.50,-5],[.64,0]], R: [[.34,-3],[.47,-3],[.50,-5],[.64,0]], LR: [[.34,-2],[.64,0]] },
  dual:   { W: [[.26,0],[.32,-60],[.38,80],[.46,0]], O: [[.40,0],[.46,60],[.52,-80],[.60,0]], X: [[.32,-2],[.38,7],[.46,3],[.52,8],[.66,0]], R: [[.38,5],[.46,-2],[.52,5],[.66,0]], LR: [[.38,4],[.52,5],[.66,0]], LL: [[.46,-3],[.66,0]] },
};
const MOVES = {
  level:   { Y: [[.20,0],[.28,3],[.40,-18],[.52,0]], SX: [[.20,1],[.28,1.08],[.40,.95],[.52,1.06],[.60,1]], SY: [[.20,1],[.28,.9],[.40,1.06],[.52,.94],[.60,1]], W: [[.28,0],[.40,-10],[.58,-10],[.68,0]], WY: [[.28,0],[.40,-16],[.58,-16],[.68,0]], O: [[.28,0],[.40,30],[.58,30],[.68,0]], LY: [[.30,0],[.40,-4],[.50,0]] },
  mastery: { Y: [[.10,0],[.22,3],[.30,2],[.44,-14],[.49,-16],[.56,0]], SX: [[.10,1],[.22,1.08],[.30,1.06],[.44,.96],[.56,1.12],[.62,1]], SY: [[.10,1],[.22,.9],[.30,.92],[.44,1.05],[.56,.88],[.62,1]], J: [[.30,0],[.33,1.2],[.46,1.2],[.48,0]], W: [[.56,0],[.64,-14],[.90,-14],[.97,0]], WY: [[.56,0],[.64,-26],[.90,-26],[.97,0]], O: [[.56,0],[.64,30],[.90,30],[.97,0]], LY: [[.30,0],[.44,-3],[.56,0]] },
  die:     { X: [[.18,0],[.24,-5],[.34,-3],[.50,24],[.999,24]], Y: [[.24,0],[.34,-10],[.50,2],[.999,2]], R: [[.18,0],[.24,-6],[.34,-20],[.50,-74],[.64,-80],[.999,-80]], S: [[.24,1],[.34,.92],[.50,.72],[.64,.6],[.999,.6]], A: [[.50,1],[.64,0],[.999,0]], W: [[.24,0],[.34,-55],[.50,-30],[.999,-30]], O: [[.24,0],[.34,45],[.50,20],[.999,20]] },
};
const FIX = new URLSearchParams(location.search).get('t');
const DIE = {
  Guard:     { X: [[.14,0],[.20,-5],[.30,-2]], R: [[.14,0],[.20,-5],[.30,0],[.56,0],[.70,8],[.999,8]], GX: [[.22,0],[.36,6],[.999,6]], GY: [[.22,0],[.34,24],[.37,20],[.40,24],[.56,24],[.70,16],[.999,16]], GR: [[.22,0],[.34,52],[.37,44],[.40,48],[.56,48],[.70,42],[.999,42]], OGX: [[.24,0],[.38,-10],[.56,-10],[.70,-8],[.999,-8]], OGY: [[.24,0],[.36,8],[.39,5],[.42,8],[.56,8],[.70,0],[.999,0]], OGR: [[.24,0],[.36,-22],[.56,-22],[.70,-28],[.999,-28]], W: [[.22,-6],[.30,24],[.999,24]], O: [[.24,6],[.32,-18],[.999,-18]], Y: [[.40,0],[.48,3],[.56,3],[.70,8],[.999,8]], SY: [[.56,1],[.70,.88],[.999,.88]], A: [[.74,1],[.86,0],[.999,0]] },
  Bulwark:   { J: [[.18,0],[.22,3],[.34,3],[.36,0]], R: [[.36,0],[.42,6],[.72,-86],[.75,-81],[.78,-86],[.999,-86]], X: [[.42,0],[.72,26],[.999,26]], S: [[.42,1],[.72,.74],[.999,.74]], A: [[.84,1],[.94,0],[.999,0]], W: [[.40,0],[.72,40],[.999,40]] },
  Squire:    { C: 20, X: [[.20,0],[.46,14],[.999,14]], Y: [[.20,0],[.31,-40],[.46,-4],[.50,-12],[.54,-4],[.999,-4]], S: [[.20,1],[.46,.9],[.999,.9]], R: [[.20,0],[.46,-450],[.999,-450]], A: [[.82,1],[.94,0],[.999,0]], W: [[.22,0],[.36,-70],[.999,-70]], O: [[.22,0],[.36,50],[.999,50]] },
  Knight:    { Y: [[.20,0],[.32,8],[.56,8],[.88,-30],[.999,-30]], SY: [[.20,1],[.32,.86],[.999,.86]], R: [[.32,0],[.40,4],[.999,4]], P: [30, 22], W: [[.22,0],[.32,166],[.999,166]], WY: [[.22,0],[.32,-14],[.999,-14]], O: [[.30,0],[.40,-20],[.999,-20]], A: [[.56,1],[.88,0],[.999,0]] },
  Sentinel:  { J: [[.18,0],[.22,2.5],[.50,2.5],[.54,0]], SY: [[.24,1],[.40,.8],[.56,.4],[.999,.4]], SX: [[.40,1],[.56,1.15],[.999,1.15]], A: [[.52,1],[.66,0],[.999,0]] },
  Striker:   { X: [[.18,0],[.24,-4],[.62,-100],[.999,-100]], Y: [[.24,0],[.40,-46],[.62,-20],[.999,-20]], R: [[.24,0],[.62,-360],[.999,-360]], S: [[.24,1],[.62,.6],[.999,.6]], A: [[.52,1],[.64,0],[.999,0]], W: [[.24,0],[.30,-60],[.999,-60]] },
  Berserker: { J: [[.18,0],[.20,3],[.42,3],[.44,0]], SY: [[.18,1],[.30,1.06],[.42,1.06],[.46,1]], R: [[.44,0],[.58,84],[.999,84]], X: [[.44,0],[.58,-40],[.999,-40]], S: [[.44,1],[.58,.74],[.999,.74]], A: [[.68,1],[.80,0],[.999,0]], W: [[.18,0],[.24,-70],[.42,-70],[.60,110],[.999,110]], WX: [[.44,0],[.60,30],[.999,30]], WY: [[.44,0],[.52,-30],[.60,10],[.999,10]], O: [[.18,0],[.24,50],[.42,50],[.50,0]] },
  Lancer:    { X: [[.18,0],[.24,-6],[.34,0],[.999,0]], R: [[.18,0],[.24,-8],[.34,0],[.50,12],[.56,9],[.62,12],[.999,12]], W: [[.20,0],[.36,30],[.999,30]], O: [[.30,0],[.48,24],[.999,24]], GX: [[.24,0],[.40,10],[.999,10]], GY: [[.24,0],[.36,22],[.40,30],[.43,26],[.46,30],[.999,30]], GR: [[.24,0],[.40,52],[.43,47],[.46,52],[.50,42],[.999,42]], Y: [[.30,0],[.48,16],[.999,16]], SY: [[.30,1],[.48,.78],[.999,.78]], A: [[.74,1],[.86,0],[.999,0]] },
  Skirmisher:{ S: [[.26,1],[.30,1.1],[.34,.1],[.999,.1]], A: [[.30,1],[.34,0],[.999,0]] },
};
__ABIL__
Object.assign(DIE, {
  // GX/GY/GR (sampled) hold the dropped trumpet still on the ground while she tips over
  Herald:  { GX: [[.18,0],[.19,0.1],[.2,0.2],[.21,0.6],[.22,1],[.23,1.6],[.24,2.3],[.25,3.2],[.26,4.5],[.27,6.3],[.28,8.5],[.29,11.3],[.3,14.1],[.31,16.6],[.32,18.7],[.33,20.1],[.34,20.8],[.35,20.8],[.36,20.1],[.37,19.5],[.38,19.7],[.39,20.4],[.4,21.3],[.41,21.8],[.42,21.8],[.43,21.7],[.44,21.8],[.45,22.3],[.46,22.9],[.47,23.4],[.48,23.5],[.49,23.6],[.5,23.9],[.51,24.3],[.52,24.5],[.53,24.6],[.54,24.1],[.55,23],[.56,21.1],[.57,18.7],[.58,16.6],[.59,14.7],[.6,13.2],[.61,12.2],[.62,11.4],[.63,11],[.64,10.9],[.65,10.9],[.66,11],[.67,11.1],[.68,11],[.69,10.9],[.7,10.9],[.71,10.9],[.72,10.9],[.999,10.9]], GY: [[.18,0],[.19,-0.4],[.2,-1.6],[.21,-3.4],[.22,-4.7],[.23,-5.3],[.24,-5],[.25,-3.6],[.26,-1.2],[.27,2.2],[.28,6.5],[.29,11.5],[.3,15.5],[.31,18.5],[.32,20.4],[.33,21.3],[.34,21.4],[.35,20.2],[.36,17.6],[.37,15],[.38,14],[.39,14.2],[.4,15.7],[.41,16.9],[.42,17.1],[.43,16.9],[.44,17.1],[.45,17.5],[.46,18.2],[.47,18.7],[.48,18.8],[.49,19.2],[.5,20.4],[.51,22.4],[.52,25.1],[.53,28.5],[.54,32.3],[.55,36.3],[.56,40.1],[.57,43.2],[.58,45.1],[.59,46.2],[.6,46.7],[.61,47],[.62,47.1],[.63,47.1],[.64,47.1],[.65,46.8],[.66,46.1],[.67,45.8],[.68,46.1],[.69,46.8],[.7,47.1],[.71,47.1],[.72,47.1],[.999,47.1]], GR: [[.18,0],[.19,0.5],[.2,1.8],[.21,3.9],[.22,6.5],[.23,9.6],[.24,13.3],[.25,17.5],[.26,22.2],[.27,26.6],[.28,29.7],[.29,31.9],[.3,33.5],[.31,34.6],[.32,35.2],[.33,35.2],[.34,34.8],[.35,30.4],[.36,19],[.37,7.8],[.38,4],[.39,4.7],[.4,6.7],[.41,8.3],[.42,8.3],[.43,8],[.44,8.3],[.45,9.3],[.46,10.7],[.47,11.7],[.48,12],[.49,12.7],[.5,14.6],[.51,17.9],[.52,22.5],[.53,28.4],[.54,35.6],[.55,44.2],[.56,54],[.57,63.8],[.58,72.4],[.59,79.6],[.6,85.5],[.61,90.1],[.62,93.4],[.63,95.3],[.64,96],[.65,94.9],[.66,92.1],[.67,91],[.68,92.1],[.69,94.9],[.7,96],[.71,96],[.72,96],[.999,96]], O: [[.16,0],[.28,150],[.999,150]], W: [[.2,0],[.36,24],[.999,24]], R: [[.38,0],[.43,4],[.48,0],[.64,-84],[.67,-79],[.7,-84],[.999,-84]], X: [[.48,0],[.64,26],[.999,26]], A: [[.82,1],[.93,0],[.999,0]] },
  Medic:   { SY: [[.18,1],[.34,.86],[.42,.86],[.58,1],[.999,1]], Y: [[.18,0],[.34,7],[.42,7],[.60,0],[.999,0]], W: [[.18,0],[.30,30],[.999,30]], GX: [[.22,0],[.30,4],[.40,15.5],[.999,15.5]], GY: [[.22,0],[.30,-40],[.40,-10.3],[.999,-10.3]], GR: [[.22,0],[.30,40],[.40,460],[.999,460]], GA: [[.40,1],[.405,0],[.999,0]], R: [[.34,0],[.40,2],[.44,0],[.62,-84],[.65,-78],[.68,-84],[.999,-84]], X: [[.44,0],[.62,34],[.999,34]], O: [[.44,0],[.58,140],[.999,140]], A: [[.80,1],[.92,0],[.999,0]] },
  Warden:  { J: [[.16,0],[.20,1.5],[.40,1.5],[.42,0]], Y: [[.40,0],[.84,-36],[.999,-36]], S: [[.40,1],[.84,.6],[.999,.6]], A: [[.42,1],[.84,0],[.999,0]] },
  Acolyte: { Y: [[.18,0],[.82,-64],[.999,-64]], A: [[.40,1],[.82,0],[.999,0]], O: [[.12,0],[.22,-12],[.999,-12]], W: [[.12,0],[.22,-24],[.999,-24]], R: [[.18,0],[.82,-6],[.999,-6]] },
  Archer:  { W: [[.16,0],[.30,-30],[.44,70],[.999,70]], WX: [[.16,0],[.30,4],[.999,4]], Y: [[.30,0],[.58,-12],[.999,-12]], O: [[.30,0],[.40,-40],[.999,-40]], R: [[.30,0],[.58,-84],[.61,-79],[.64,-84],[.999,-84]], X: [[.30,0],[.58,44],[.999,44]], S: [[.30,1],[.58,.8],[.999,.8]], A: [[.78,1],[.90,0],[.999,0]] },
  Merchant: { W: [[.16,0],[.30,40],[.999,40]], GX: [[.24,0],[.36,4],[.999,4]], GY: [[.24,0],[.36,22],[.39,18],[.42,22],[.999,22]], GR: [[.24,0],[.36,70],[.999,70]],
              O: [[.16,0],[.28,-30],[.999,-30]], SY: [[.30,1],[.46,.78],[.999,.78]], Y: [[.30,0],[.46,8],[.999,8]], R: [[.46,0],[.62,-18],[.999,-18]], A: [[.74,1],[.88,0],[.999,0]] },
  Hoarder:  { GY: [[.20,0],[.38,26],[.999,26]], GX: [[.20,0],[.38,-4],[.999,-4]], W: [[.20,0],[.30,30],[.999,30]], O: [[.20,0],[.30,24],[.999,24]],
              SY: [[.40,1],[.50,.86],[.999,.86]], Y: [[.40,0],[.50,6],[.999,6]], J: [[.50,0],[.52,1.4],[.82,1.4],[.84,0]], A: [[.78,1],[.92,0],[.999,0]] },
  'Bounty hunter': { X: [[.10,0],[.16,-6],[.40,-2],[.54,44],[.999,44]], R: [[.10,0],[.16,-6],[.24,5],[.32,-5],[.40,4],[.54,-86],[.57,-81],[.60,-86],[.999,-86]], W: [[.16,0],[.30,50],[.999,50]],
              GY: [[.30,0],[.44,22],[.999,22]], GR: [[.30,0],[.44,90],[.999,90]], O: [[.10,0],[.18,-40],[.999,-40]], S: [[.40,1],[.54,.82],[.999,.82]], A: [[.80,1],[.92,0],[.999,0]] },
  'Tax collector': { O: [[.16,0],[.24,-50],[.999,-50]], OGX: [[.18,0],[.30,-8],[.999,-8]], OGY: [[.18,0],[.30,20],[.999,20]], OGR: [[.18,0],[.30,-60],[.999,-60]],
              W: [[.16,0],[.24,-60],[.40,20],[.999,20]], R: [[.30,0],[.38,-6],[.58,84],[.61,79],[.64,84],[.999,84]], X: [[.38,0],[.58,-40],[.999,-40]], S: [[.38,1],[.58,.76],[.999,.76]], A: [[.74,1],[.88,0],[.999,0]] },
  'Golden golem': { J: [[.10,0],[.14,1.5],[.26,1.5],[.28,0]], SY: [[.24,1],[.56,.18],[.999,.18]], SX: [[.24,1],[.56,1.5],[.999,1.5]], W: [[.24,0],[.50,40],[.999,40]], O: [[.24,0],[.50,-40],[.999,-40]], A: [[.62,1],[.84,0],[.999,0]] },
  Beacon:  { SY: [[.40,1],[.58,.86],[.999,.86]], Y: [[.40,0],[.58,8],[.999,8]], W: [[.16,0],[.26,-14],[.40,60],[.999,60]], GY: [[.42,0],[.54,26],[.999,26]], GR: [[.42,0],[.54,40],[.999,40]], A: [[.64,1],[.82,0],[.999,0]] },
});
const SPR = __SPR__;
const ORDER = ['back', 'legL', 'legR', 'body', 'off', 'weapon', 'front'];
const IMG = {};
for (const [unit, parts] of Object.entries(SPR)) {
  IMG[unit] = {};
  for (const [k, svg] of Object.entries(parts)) {
    if (k === '_limbs') continue;
    const im = new Image();
    im.onload = () => {   // rasterise once: drawing the SVG itself re-runs its blur filter every frame
      const c = document.createElement('canvas'); c.width = c.height = 400;
      c.getContext('2d').drawImage(im, 0, 0, 400, 400);
      c.complete = true; IMG[unit][k] = c;
    };
    im.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  }
}
// poke streaks on the lance, in its rest coordinates (they move with it)
const POKE_LINES = __POKE__;
const DPR = Math.min(2, window.devicePixelRatio || 1), K = 140 / 132;
const rigs = [...document.querySelectorAll('canvas[data-rig]')].map(el => {
  el.width = (el.parentElement.classList.contains('reach') ? 240 : 160) * DPR; el.height = 160 * DPR;
  return { ...JSON.parse(el.dataset.rig), el, ctx: el.getContext('2d'), on: true };
});
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
  document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('.tab').forEach(s => s.hidden = s.id !== 'tab-' + b.dataset.tab);
  // effects restart when shown: put them back in step with the rigs
  requestAnimationFrame(() => document.getAnimations().forEach(a => { if (FIX !== null) { a.pause(); a.currentTime = +FIX; } else a.startTime = 0; }));
  window.scrollTo(0, 0);
});
const io = new IntersectionObserver(es => es.forEach(e => { rigs.find(r => r.el === e.target).on = e.isIntersecting; }));
rigs.forEach(r => io.observe(r.el));
document.getAnimations().forEach(a => { if (FIX !== null) { a.pause(); a.currentTime = +FIX; } else a.startTime = 0; });
const rad = d => d * Math.PI / 180;
const TIP = { Guard: [44.8, -26.5], Squire: [36.1, -6.6] };   // blade tips at rest, for the slash trail
function limbAt(k, P, x, y) {   // where a point on the weapon/off arm is this frame
  const piv = k === 'weapon' ? P.wpiv : P.op, a = rad(k === 'weapon' ? P.W : P.O);
  const dx = x - piv[0], dy = y - piv[1], c = Math.cos(a), s = Math.sin(a);
  return [piv[0] + dx * c - dy * s + (k === 'weapon' ? P.WX : 0), piv[1] + dx * s + dy * c + (k === 'weapon' ? P.WY : 0)];
}
function drawArm(ctx, L, k, P) {
  if (!L || !L.arm) return;
  const [sx, sy, hx, hy, col, ink, w1, w2] = L.arm, h = limbAt(k, P, hx, hy);
  ctx.lineCap = 'round';
  for (const [c, w] of [[ink, w1], [col, w2]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(h[0], h[1]); ctx.stroke(); }
}
function drawHand(ctx, L, k, P) {
  if (!L || !L.hand) return;
  const [x, y, r, fill] = L.hand, h = limbAt(k, P, x, y);
  ctx.fillStyle = fill; ctx.strokeStyle = '#1b1630'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(h[0], h[1], r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.arc(h[0] - 1.6, h[1] - 1.8, 1.6, 0, Math.PI * 2); ctx.fill();
}
function drawUnit(ctx, set, alpha, P, limbs) {
  if (!set || alpha <= 0) return;
  ctx.globalAlpha = alpha;
  for (const k of (limbs && limbs._order) || ORDER) {
    const im = set[k], L = limbs && limbs[k];
    if (k === 'weapon' || k === 'off') {
      drawArm(ctx, L, k, P);
      if (L && L.hand && !L.hand[4]) drawHand(ctx, L, k, P);
    }
    if (im && im.complete) {
      ctx.save();
      if (k === 'weapon' || k === 'off') {
        const piv = k === 'weapon' ? P.wpiv : P.op, a = k === 'weapon' ? P.W : P.O;
        if (k === 'weapon') ctx.translate(P.WX, P.WY);
        ctx.translate(piv[0], piv[1]); ctx.rotate(rad(a)); ctx.translate(-piv[0], -piv[1]);
        // dropped gear: falls away from the hand, which stays on the arm
        const g = k === 'weapon' ? P.gear : P.ogear, hp = L && L.hand ? L.hand : [0, 0];
        if (g[0] || g[1] || g[2]) { ctx.translate(hp[0] + g[0], hp[1] + g[1]); ctx.rotate(rad(g[2])); ctx.translate(-hp[0], -hp[1]); }
        if (g[3] !== undefined && g[3] < 1) ctx.globalAlpha = alpha * g[3];   // gear that breaks (the Medic's potion)
      }
      if (k === 'legL') ctx.translate(P.LL, P.LY);
      if (k === 'legR') ctx.translate(P.LR, P.LY);
      ctx.drawImage(im, -100, -110, 200, 200);
      if (k === 'weapon' && P.poke > 0) {
        ctx.globalAlpha = alpha * P.poke; ctx.lineCap = 'round';
        for (const [x1, y1, x2, y2, w] of POKE_LINES) { ctx.strokeStyle = '#fff'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
        ctx.globalAlpha = alpha;
      }
      ctx.restore();
    }
    if ((k === 'weapon' || k === 'off') && L && L.hand && L.hand[4]) drawHand(ctx, L, k, P);
  }
}
function drawTrail(ctx, r, m, t) {   // a slash trail from the blade tip's recent path
  const tip = TIP[r.unit]; if (!tip) return;
  const pts = [];
  for (let i = 0; i <= 10; i++) {
    const u = t - i * 0.0055;
    const P = { W: at(m.W, u), WX: at(m.WX, u), WY: at(m.WY, u), wpiv: m.P || r.wp };
    pts.push(limbAt('weapon', P, tip[0], tip[1]));
  }
  ctx.lineCap = 'round';
  for (let i = 0; i < 10; i++) {
    const [a, b] = [pts[i], pts[i + 1]];
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.2) continue;
    ctx.globalAlpha = 0.9 * (1 - i / 10);
    ctx.strokeStyle = i < 3 ? '#ffffff' : '#bfe3ff'; ctx.lineWidth = 7 * (1 - i / 11);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function frame(now) {
  const t = ((FIX !== null ? +FIX : now) % 2400) / 2400;
  for (const r of rigs) {
    if (!r.on && FIX === null) continue;
    const m = r.kind === 'attack' ? ATTACK[r.style] : r.kind === 'die' ? (DIE[r.unit] || MOVES.die) : r.kind === 'ability' ? ABIL[r.unit] : MOVES[r.kind] || {};
    let X = at(m.X, t), Y = at(m.Y, t), R = at(m.R, t), S = at(m.S, t, 1), SX = at(m.SX, t, 1), SY = at(m.SY, t, 1), A = at(m.A, t, 1);
    const P = { W: at(m.W, t), O: at(m.O, t), WX: at(m.WX, t), WY: at(m.WY, t), LR: at(m.LR, t), LL: at(m.LL, t), LY: at(m.LY, t), wpiv: m.P || r.wp, op: r.op, poke: 0,
      gear: [at(m.GX, t), at(m.GY, t), at(m.GR, t), at(m.GA, t, 1)], ogear: [at(m.OGX, t), at(m.OGY, t), at(m.OGR, t)] };
    X += at(m.J, t) * Math.sin(t * 2400 / 18);
    if (r.kind === 'idle') { Y = -2 * (.5 - .5 * Math.cos(2 * Math.PI * t)); P.W = 3 * Math.sin(2 * Math.PI * t); P.O = -2 * Math.sin(2 * Math.PI * t); }
    if (r.kind === 'attack' && r.unit === 'Lancer') P.poke = at([[.42,0],[.45,1],[.50,0],[.54,0],[.57,1],[.62,0]], t);
    const c = r.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, r.el.width, r.el.height);
    c.setTransform(DPR * K, 0, 0, DPR * K, DPR * (10 + 66 * K), DPR * (10 + 70 * K));
    const C = m.C ?? 55; c.translate(X, Y); c.translate(0, C); c.rotate(rad(R)); c.scale(S * SX, S * SY); c.translate(0, -C);
    const g = r.kind === 'mastery' && SPR[r.unit + '*'] ? at([[.46,0],[.49,1],[.93,1],[.99,0]], t) : 0;
    const ga = at(m.GA, t);
    if (ga > 0) { c.save(); c.translate(-X, 0); drawUnit(c, IMG[r.unit], ga, P, SPR[r.unit]._limbs); c.restore(); }
    drawUnit(c, IMG[r.unit], A * (1 - g), P, SPR[r.unit]._limbs);
    if (g > 0) drawUnit(c, IMG[r.unit + '*'], A * g, P, SPR[r.unit + '*']._limbs);
    if (r.kind === 'attack') drawTrail(c, r, m, t);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
'''
head = '<div></div>' + ''.join(f'<div class="hd">{t}</div>' for t, _ in COLS)
POKE_LINES = [[float(v) for v in re.findall(r"-?[\d.]+", m.group(1))] + [float(m.group(2))]
              for m in re.finditer(r'class="poke" d="M([^"]+)" stroke="#fff" stroke-width="([\d.]+)"', POKE)]
POKE_LINES = [[a[0], a[1], a[2], a[3], a[4]] for a in POKE_LINES]
js = js.replace('__ABIL__', ABIL_JS.strip()).replace('__SPR__', json.dumps(SPR)).replace('__POKE__', json.dumps(POKE_LINES))
html = f'''<!doctype html><html><head><meta charset="utf-8"><title>Unit animations</title><style>{css}</style></head><body>
<h1>Unit animations · defense, attack, support and Trade</h1><p>Ability shows what each unit does in a fight: allies in front are to the right, behind to the left. Rigged: arms swing from the shoulder and legs step. Attacks: sweeping slashes (Guard, Squire), sword chops (Knight, Striker), overhead slams (Bulwark hammer, Berserker axe), a lance thrust (Lancer), a shield punch (Sentinel), alternating dagger slashes (Skirmisher) and a bow shot (Archer). Level up hops and cheers. Mastery: gold gathers in, the unit rises and trembles, a flash turns it into its mastered look, and it lands with a shockwave. Each unit dies its own way: the Guard drops its sword and shield and sinks to its knees, the Bulwark topples like a tree, the Squire spins and flops, the Knight kneels on its sword and fades into light, the Sentinel crumbles, the Striker is launched spinning away, the Berserker rages then crashes face-first as its axe flies, the Lancer's legs give out, the Skirmisher vanishes in a smoke bomb, and the Archer looses one wild arrow as she faints backwards. Trade: the Merchant drops her pouch and its coins roll away, the Hoarder's piggy bank smashes and he sobs, the Bounty hunter staggers and falls flat as a tumbleweed rolls by, the Tax collector's ledger pages flutter off as he topples, and the Golden golem melts into a puddle of gold.</p>
<nav class="tabs">{"".join(f'<button data-tab="{c}" class="{"on" if c == "def" else ""}">{l}</button>' for c, l in TABS)}</nav>{cells.replace("__HEAD__", head)}</div></section><script>{js}</script></body></html>'''
open('anim.html', 'w').write(html)
print(len(html) // 1024, 'KB')
