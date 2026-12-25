# The support class as chibi units in the chosen look (Chibi knight + B6 Feathered shading).
# Four of the five are women (the user's call, 2026-12-20): Herald, Medic, Acolyte, Beacon.
# The Warden is an old man. -> support-all.html / support-all.png
from ideas import lg, rg
from variants import arm, mark
from celvars import softv
from defense import grads, ground, legs, face, hand, I, SW


def sgrads(p, hair):
    """The shared gradients plus hair and the support colours."""
    lo = {'blonde': ('#ffe9a0', '#d9a441'), 'brown': ('#a8703f', '#5e3a1c'), 'silver': ('#f3eefe', '#b4a8d8'),
          'red': ('#ff9a5a', '#b8441e'), 'white': ('#ffffff', '#c9ced8')}[hair]
    return (grads(p)[:-7]
            + lg(f'{p}-hair', [(0, lo[0]), (1, lo[1])], .4, 1)
            + lg(f'{p}-cloth', [(0, '#ffffff'), (.6, '#eef2f8'), (1, '#c3ccda')], 1, .6)
            + lg(f'{p}-red', [(0, '#ff6b6b'), (1, '#c22f3a')], 1, 1)
            + rg(f'{p}-glow', [(0, '#fffbe0', None), (.5, '#ffd85a', None), (1, '#f08a1a', None)], .45, .4, .7)
            + rg(f'{p}-gem', [(0, '#ffffff', None), (.35, '#ffc1dc', None), (1, '#e0457f', None)], .35, .3, .8)
            + rg(f'{p}-ward', [(0, '#ffffff', None), (.4, '#bff3ff', None), (1, '#2aa7d6', None)], .35, .3, .8)
            + lg(f'{p}-brass', [(0, '#e8a848'), (.55, '#b8701c'), (1, '#6b3a0c')], .2, 1)
            + rg(f'{p}-potion', [(0, '#e9ffe9', None), (.4, '#7de89a', None), (1, '#1f9e52', None)], .35, .3, .8)
            + '</defs>')


def lashes():
    """Eyelashes on the outer corner of each eye."""
    return ''.join(f'<path d="M{x + s*3.2} -14.6L{x + s*6} -17.2M{x + s*3.8} -12.8L{x + s*6.6} -14" stroke="{I}" stroke-width="1.3" stroke-linecap="round"/>'
                   for x, s in ((-8, -1), (8, 1)))


def fface(p, brows):
    """A woman's face: the family face with lashes and a little colour on the lips."""
    return face(p, brows=brows) + lashes() + '<path d="M-2.4 -3.2Q0 -1.9 2.4 -3.2" stroke="#e0607a" stroke-width="1.1" fill="none" stroke-linecap="round"/>'


def hair_back(p, side=14):
    """Hair behind the head, falling to the shoulders (side = how far below the jaw)."""
    return (f'<circle cy="-22" r="29" fill="url(#{p}-hair)" {SW}/>'
            f'<path d="M-29 -24Q-33 -4 -27 {side}Q-21 {side+4} -17 {side-4}L-19 -14Z" fill="url(#{p}-hair)" {SW}/>'
            f'<path d="M29 -24Q33 -4 27 {side}Q21 {side+4} 17 {side-4}L19 -14Z" fill="url(#{p}-hair)" {SW}/>')


def bangs(p):
    return (f'<path d="M-23 -16Q-24 -44 0 -45Q24 -44 23 -16Q17 -24 10 -19Q6 -27 0 -21Q-6 -27 -10 -19Q-17 -24 -23 -16Z" fill="url(#{p}-hair)" {SW}/>'
            '<path d="M-12 -38Q-4 -42 6 -40" stroke="#fff" stroke-width="1.6" fill="none" opacity=".55" stroke-linecap="round"/>')


def dress(p, fill, trim):
    return (f'<path d="M-19 2H19L27 46Q27 50 23 50H-23Q-27 50 -27 46Z" fill="url(#{p}-{fill})" {SW}/>'
            f'<path d="M-26 43Q0 47 26 43" stroke="{trim}" stroke-width="2.4" fill="none"/>')


def star(cx, cy, r, fill, sw=1.2):
    import math
    pts = ' '.join(f'{cx + (r if k % 2 == 0 else r*.45) * math.sin(k*math.pi/5):.1f},{cy - (r if k % 2 == 0 else r*.45) * math.cos(k*math.pi/5):.1f}' for k in range(10))
    return f'<polygon points="{pts}" fill="{fill}" stroke="{I}" stroke-width="{sw}" stroke-linejoin="round"/>'


# ----------------------------------------------------------------- Herald ----
def herald_banner():
    """The first Herald, kept as a design: a blonde ponytail, a blue cap with a white feather, a tabard with a
    gold star, a star banner in one hand and a gold war horn in the other."""
    p = 'he'
    s = sgrads(p, 'blonde') + ground(30)
    # a neat ponytail tied high behind the head, falling behind the shoulder, clear of the horn
    s += mark('back') + (f'<path d="M-16 -40Q-36 -40 -38 -22Q-40 -10 -32 -4Q-30 -14 -26 -20Q-22 -28 -12 -32Z" fill="url(#{p}-hair)" {SW}/>'
                         f'<path d="M-30 -32Q-33 -22 -31 -12" stroke="#b07a2a" stroke-width="1.1" fill="none" opacity=".7"/>'
                         f'<ellipse cx="-17" cy="-38" rx="3.4" ry="4.2" fill="url(#{p}-blue)" stroke="{I}" stroke-width="1.3"/>')
    s += mark('weapon') + (f'<g transform="translate(29 22) rotate(6)"><rect x="-1.8" y="-70" width="3.6" height="82" rx="1.5" fill="url(#{p}-wood)" {SW}/>'
                           f'<path d="M1.8 -68H26L20 -58L26 -48H1.8Z" fill="url(#{p}-blue)" {SW}/>' + star(13, -58, 5.5, f'url(#{p}-gold)', 1)
                           + f'<circle cy="-72" r="3" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.2"/></g>')
    s += mark('body') + legs(p, -15, 3, 12, '#2a3550', '#3b4a6e')
    s += dress(p, 'tun', '#e9c25a')
    s += f'<path d="M-9 2H9L7 40H-7Z" fill="url(#{p}-cloth)" stroke="{I}" stroke-width="1.2"/>' + star(0, 18, 6.5, f'url(#{p}-gold)')
    s += f'<rect x="-22" y="30" width="44" height="5" rx="2" fill="#6b4a2b" stroke="{I}" stroke-width="1.2"/>'
    s += hair_back(p, 4) + fface(p, '#b07a2a') + bangs(p)
    # cap with a feather
    s += f'<path d="M-25 -36Q-22 -54 0 -54Q22 -54 25 -36Q0 -42 -25 -36Z" fill="url(#{p}-blue)" {SW}/>'
    s += f'<path d="M-26 -36Q0 -44 26 -36" stroke="#e9c25a" stroke-width="2.4" fill="none"/>' + star(0, -46, 4.2, f'url(#{p}-gold)', 1)
    # a short white plume tucked into the band, sweeping back
    s += (f'<path d="M12 -45Q14 -62 30 -64Q26 -58 28 -54Q22 -54 21 -49Q17 -48 16 -43Z" fill="#ffffff" {SW}/>'
          f'<path d="M15 -45Q19 -56 27 -61" stroke="#c9d3de" stroke-width="1" fill="none"/>')
    s += mark('weapon') + arm(16, 8, 29, 22) + hand(p, 29, 22)
    # war horn in the other hand
    s += mark('off') + arm(-16, 8, -22, 22) + hand(p, -22, 22)
    # darker brass than her blonde hair, held out and down, its bell rim catching the light
    s += (f'<g transform="translate(-1 17) rotate(-10)"><path d="M-14 15Q-30 15 -36 -2L-47 -1Q-42 25 -16 23Z" fill="url(#{p}-brass)" {SW}/>'
          f'<ellipse cx="-41.5" cy="-1.5" rx="6.6" ry="3.4" fill="#4a2a08" stroke="#ffe7a0" stroke-width="1.8" transform="rotate(-8 -41.5 -1.5)"/>'
          f'<ellipse cx="-41.5" cy="-1.5" rx="7.8" ry="4.4" fill="none" stroke="{I}" stroke-width="1.2" transform="rotate(-8 -41.5 -1.5)"/>'
          f'<path d="M-34 3Q-31 14 -18 18" stroke="#ffe7a0" stroke-width="1.3" fill="none" opacity=".85"/>'
          f'<path d="M-27 6L-24 10M-32 10L-29 14" stroke="#6b3a0c" stroke-width="1.4"/></g>')
    return s


def herald():
    """She rallies the row: a royal trumpeter (the user's pick of herald_looks.py, 2026-12-25). A neat brown
    bob, a blue beret with a red feather, a red cape, a long gold trumpet with a star banner under it."""
    p = 'he'
    # the cape and trumpet have gradients of their own, so mastering can change just those
    own = lg(f'{p}-cape', [(0, '#ff6b6b'), (1, '#c22f3a')], 1, 1) + lg(f'{p}-horn', [(0, '#ffe58a'), (1, '#c99a22')], 0, 1)
    s = sgrads(p, 'brown')[:-7] + own + '</defs>' + ground(30)
    s += mark('back') + f'<path d="M-18 2Q-34 26 -28 48Q0 54 28 48Q34 26 18 2Z" fill="url(#{p}-cape)" {SW}/>'
    s += mark('body') + legs(p, -15, 3, 12, '#2a3550', '#f4f7fb')
    s += dress(p, 'tun', '#e9c25a')
    # quartered tabard
    s += (f'<path d="M-13 3H13L12 40H-12Z" fill="url(#{p}-cloth)" stroke="{I}" stroke-width="1.3"/><path d="M0 3H13L12.500 21H0ZM-12.500 21H0V40H-12Z" fill="url(#{p}-red)"/>' + star(0, 21, 6.500, f'url(#{p}-gold)'))
    s += hair_back(p, -8) + fface(p, '#5e3a1c') + bangs(p)
    s += (f'<path d="M-27 -35Q-36 -52 -12 -57Q16 -64 31 -50Q36 -42 26 -35Q0 -44 -27 -35Z" fill="url(#{p}-blue)" {SW}/>'
          f'<path d="M-27 -35Q0 -45 26 -35" stroke="#e9c25a" stroke-width="3" fill="none"/>'
          f'<path d="M-17 -50Q-24 -66 -40 -64Q-35 -60 -37 -55Q-30 -55 -29 -50Q-24 -49 -20 -44Z" fill="url(#{p}-red)" {SW}/>' + star(-17, -46, 4.600, f'url(#{p}-gold)', 1))
    # the trumpet held up and out, banner under it
    s += mark('weapon') + (f'<g transform="translate(24 14) rotate(-38)"><path d="M-3 2H27V24L20 19L12 25L4 19L-3 24Z" fill="url(#{p}-blue)" {SW}/><path d="M-1.500 5H25.500" stroke="#e9c25a" stroke-width="1.8"/>' + star(12, 12.500, 5, f'url(#{p}-gold)', 1)
                           + f'<path d="M-15 -2.200H34Q41 -3 46 -10V10Q41 3 34 2.200H-15Z" fill="url(#{p}-horn)" {SW}/><ellipse cx="46" rx="3.200" ry="10.500" fill="#6b3a0c" stroke="{I}" stroke-width="1.6"/><path d="M-13 -.8H33" stroke="#fff6cf" stroke-width="1.2"/><rect x="-18" y="-3.200" width="4" height="6.400" rx="1.500" fill="url(#{p}-horn)" stroke="{I}" stroke-width="1.2"/></g>')
    s += arm(16, 8, 25, 13) + hand(p, 25, 13)
    s += mark('off') + arm(-16, 8, -26, 24) + hand(p, -26, 24)
    return s


# ------------------------------------------------------------------ Medic ----
def medic():
    """She heals the unit in front: brown hair in a bun, a white cap with a red cross, a white
    dress with a red-cross apron, a green potion and a satchel."""
    p = 'me'
    s = sgrads(p, 'brown') + ground(30)
    s += mark('weapon') + (f'<g transform="translate(29 21) rotate(10)"><path d="M-3 -14V-20H3V-14Q10 -10 10 -2Q10 8 0 8Q-10 8 -10 -2Q-10 -10 -3 -14Z" fill="url(#{p}-potion)" {SW}/>'
                           f'<rect x="-4" y="-25" width="8" height="6" rx="1.5" fill="url(#{p}-wood)" stroke="{I}" stroke-width="1.2"/>'
                           f'<ellipse cx="-4" cy="-4" rx="2" ry="3.4" fill="#fff" opacity=".7"/></g>')
    s += mark('body') + legs(p, -15, 3, 12, '#3a4258', '#ffffff')
    s += dress(p, 'cloth', '#d9434e')
    s += f'<path d="M-12 8H12L14 40H-14Z" fill="#ffffff" stroke="{I}" stroke-width="1.2"/>'
    s += f'<path d="M-3 16H3V21H8V27H3V32H-3V27H-8V21H-3Z" fill="url(#{p}-red)" stroke="{I}" stroke-width="1"/>'
    s += f'<path d="M-19 4L18 34" stroke="#7a5230" stroke-width="3.4"/>'  # satchel strap
    s += f'<circle cy="-50" r="10" fill="url(#{p}-hair)" {SW}/>'  # bun
    s += hair_back(p, -2) + fface(p, '#6b3e22') + bangs(p)
    s += f'<path d="M-20 -38Q-18 -50 0 -51Q18 -50 20 -38Q0 -42 -20 -38Z" fill="url(#{p}-cloth)" {SW}/>'
    s += f'<path d="M-2.4 -49H2.4V-46.4H5V-42.6H2.4V-40H-2.4V-42.6H-5V-46.4H-2.4Z" fill="url(#{p}-red)" stroke="{I}" stroke-width=".8"/>'
    s += mark('weapon') + arm(16, 8, 29, 22, '#f4f6fa') + hand(p, 29, 22)
    s += mark('off') + arm(-16, 8, -22, 24, '#f4f6fa') + hand(p, -22, 24)
    s += (f'<rect x="-36" y="26" width="22" height="18" rx="4" fill="#9a6a3e" {SW}/><path d="M-36 32H-14" stroke="{I}" stroke-width="1.2"/>'
          f'<path d="M-26.5 35H-23.5V37.5H-21V40.5H-23.5V43H-26.5V40.5H-29V37.5H-26.5Z" fill="#ffffff" stroke="{I}" stroke-width=".8"/>')
    return s


def beard_svg(p):
    return (f'<path d="M-18 -8Q-20 10 -8 20Q0 26 8 20Q20 10 18 -8Q12 -2 6 -4Q0 2 -6 -4Q-12 -2 -18 -8Z" fill="url(#{p}-hair)" {SW}/>'
            f'<path d="M-8 -4Q0 -8 8 -4" stroke="{I}" stroke-width="1.3" fill="none" stroke-linecap="round"/>')


# ----------------------------------------------------------------- Warden ----
def warden():
    """He shields the unit in front: an old wizard (look D, the user's pick 2026-12-21, from
    warden_looks.py): a wide-brimmed starry hat, a long white beard, a moon-and-star robe, a
    spellbook and the staff with the octagonal ward crystal."""
    from warden_looks import wizard_book
    return wizard_book('wa')


def warden_hooded():
    """Before 2026-12-21 (read as a rabbi): an old man with a white beard and bushy brows, a deep
    blue hood and cloak, and a staff topped with an octagonal ward crystal."""
    p = 'wa'
    s = sgrads(p, 'white') + ground(32)
    s += mark('back') + f'<path d="M-24 0Q-36 30 -32 54H32Q36 30 24 0Z" fill="#244a7a" {SW}/>'
    oct_ = ' '.join(f'{v[0]},{v[1]}' for v in ((-5, -84), (5, -84), (11, -78), (11, -68), (5, -62), (-5, -62), (-11, -68), (-11, -78)))
    s += mark('weapon') + (f'<g transform="translate(29 22) rotate(4)"><rect x="-2" y="-62" width="4" height="74" rx="1.5" fill="url(#{p}-wood)" {SW}/>'
                           f'<path d="M-6 -60Q0 -66 6 -60" stroke="url(#{p}-gold)" stroke-width="2.4" fill="none"/>'
                           f'<polygon points="{oct_}" fill="url(#{p}-ward)" stroke="{I}" stroke-width="1.6"/>'
                           '<path d="M-3 -79L1 -79" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g>')
    s += mark('body') + legs(p, -16, 3, 13, '#2a3550', '#3b4a6e')
    s += f'<path d="M-20 2H20L27 46Q27 50 23 50H-23Q-27 50 -27 46Z" fill="url(#{p}-tun)" {SW}/>'
    s += f'<rect x="-23" y="30" width="46" height="5" rx="2" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.2"/>'
    s += f'<path d="M-27 -20Q-30 -56 0 -58Q30 -56 27 -20L22 4H-22Z" fill="#2f5e98" {SW}/>'  # hood
    s += f'<path d="M-21 -22Q-21 -46 0 -47Q21 -46 21 -22" fill="#16304f"/>'
    s += face(p, brows='#ffffff')
    s += f'<path d="M-14 -19Q-8 -23 -3 -19M3 -19Q8 -23 14 -19" stroke="#ffffff" stroke-width="3.2" fill="none" stroke-linecap="round"/>'
    s += f'<path d="M-24 -26Q0 -36 24 -26" stroke="url(#{p}-gold)" stroke-width="2" fill="none"/>'
    s += mark('weapon') + arm(16, 8, 29, 22, '#2f5e98') + hand(p, 29, 22)
    s += mark('off') + arm(-16, 8, -24, 20, '#2f5e98') + hand(p, -24, 20)
    # the beard hangs in front of his arms
    s += mark('front') + beard_svg(p)
    return s


# ---------------------------------------------------------------- Acolyte ----
def acolyte():
    """She gives her own health away: long silver hair, a white veil with a gold circlet and a
    pink teardrop gem, a white-and-blue robe and a slim staff with a heart crystal."""
    p = 'ac'
    s = sgrads(p, 'silver') + ground(30)
    s += mark('back') + f'<path d="M-28 -20Q-38 20 -30 46Q-20 50 -16 40L-18 -10Z" fill="url(#{p}-hair)" {SW}/><path d="M28 -20Q38 20 30 46Q20 50 16 40L18 -10Z" fill="url(#{p}-hair)" {SW}/>'
    s += mark('weapon') + (f'<g transform="translate(29 22) rotate(5)"><rect x="-1.6" y="-60" width="3.2" height="72" rx="1.4" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.4"/>'
                           f'<path d="M0 -60Q-12 -70 -6 -78Q0 -82 0 -74Q0 -82 6 -78Q12 -70 0 -60Z" fill="url(#{p}-gem)" {SW}/>'
                           f'<path d="M-8 -62Q0 -56 8 -62" stroke="url(#{p}-gold)" stroke-width="2" fill="none"/></g>')
    s += mark('body') + legs(p, -15, 3, 12, '#3a4258', '#c9d3de')
    s += dress(p, 'cloth', '#3a86d6')
    s += f'<path d="M-4 2H4L6 48H-6Z" fill="url(#{p}-blue)" stroke="{I}" stroke-width="1.1"/>'
    s += f'<path d="M0 8Q-5 14 0 20Q5 14 0 8Z" fill="url(#{p}-gem)" stroke="{I}" stroke-width="1"/>'  # pendant
    s += f'<path d="M-29 -18Q-30 -54 0 -56Q30 -54 29 -18L25 6H-25Z" fill="url(#{p}-cloth)" {SW}/>'  # veil
    s += hair_back(p, 10)[: hair_back(p, 10).index('/>') + 2].replace('r="29"', 'r="25"')
    s += fface(p, '#9a8cc8') + bangs(p)
    s += f'<path d="M-24 -32Q0 -42 24 -32" stroke="url(#{p}-gold)" stroke-width="2.6" fill="none"/>'
    s += f'<path d="M0 -44Q-4 -39 0 -35Q4 -39 0 -44Z" fill="url(#{p}-gem)" stroke="{I}" stroke-width="1"/>'
    s += mark('weapon') + arm(16, 8, 29, 22, '#f4f6fa') + hand(p, 29, 22)
    s += mark('off') + arm(-16, 8, -10, 16, '#f4f6fa') + hand(p, -10, 16)  # hand to the heart
    return s


# ----------------------------------------------------------------- Beacon ----
def beacon():
    """She passes abilities on: a red braid over the shoulder, a teal hooded cloak, and a glowing
    lantern hung from a hooked pole."""
    p = 'bc'
    s = sgrads(p, 'red') + ground(30)
    s += mark('back') + f'<path d="M-23 -2Q-34 30 -30 54H30Q34 30 23 -2Z" fill="#1f5f66" {SW}/>'
    s += mark('weapon') + (f'<g transform="translate(29 22) rotate(4)"><rect x="-1.8" y="-58" width="3.6" height="70" rx="1.5" fill="url(#{p}-wood)" {SW}/>'
                           f'<path d="M0 -58Q12 -64 16 -54" stroke="{I}" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M0 -58Q12 -64 16 -54" stroke="#6b7789" stroke-width="1.8" fill="none" stroke-linecap="round"/>'
                           f'<path d="M16 -54V-50" stroke="{I}" stroke-width="1.4"/>'
                           f'<circle cx="16" cy="-38" r="14" fill="url(#{p}-glow)" opacity=".35"/>'
                           f'<path d="M10 -50H22L24 -46V-30L22 -26H10L8 -30V-46Z" fill="url(#{p}-glow)" {SW}/>'
                           f'<path d="M12 -48V-28M16 -48V-28M20 -48V-28" stroke="#8a5a12" stroke-width="1"/>'
                           f'<rect x="9" y="-52" width="14" height="4" rx="1.5" fill="#3b4250" stroke="{I}" stroke-width="1.2"/><rect x="9" y="-28" width="14" height="4" rx="1.5" fill="#3b4250" stroke="{I}" stroke-width="1.2"/></g>')
    s += mark('body') + legs(p, -15, 3, 12, '#2a3550', '#3b4a6e')
    s += dress(p, 'tun', '#e9c25a')
    s += f'<rect x="-22" y="28" width="44" height="5" rx="2" fill="#6b4a2b" stroke="{I}" stroke-width="1.2"/><circle cy="30.5" r="3" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1"/>'
    s += f'<path d="M-27 -20Q-30 -56 0 -58Q30 -56 27 -20L23 4H-23Z" fill="#2a7a82" {SW}/>'  # hood
    s += f'<circle cy="-22" r="24" fill="url(#{p}-hair)" {SW}/>'
    s += fface(p, '#a8401c') + bangs(p)
    s += f'<path d="M-27 -20Q-30 -56 0 -58Q30 -56 27 -20Q22 -44 0 -46Q-22 -44 -27 -20Z" fill="#2a7a82" {SW}/>'  # hood brim over the hair
    # braid over her right shoulder (viewer's left)
    s += ''.join(f'<ellipse cx="{-20 + k*.6}" cy="{-2 + k*7}" rx="5.2" ry="4.6" fill="url(#{p}-hair)" stroke="{I}" stroke-width="1.4"/>' for k in range(5))
    s += f'<rect x="-21.5" y="32" width="6" height="3.5" rx="1" fill="#2a7a82" stroke="{I}" stroke-width="1"/>'
    s += mark('weapon') + arm(16, 8, 29, 22, '#2a7a82') + hand(p, 29, 22)
    s += mark('off') + arm(-16, 8, -24, 20, '#2a7a82') + hand(p, -24, 20)
    return s


UNITS = [("Herald", "Royal trumpeter: brown bob, beret, long gold trumpet with a banner", herald),
         ("Medic", "Nurse's cap, red-cross apron, potion, satchel", medic),
         ("Warden", "Old wizard: starry hat, long beard, spellbook, ward-crystal staff", warden),
         ("Acolyte", "Silver hair, veil and circlet, heart-crystal staff", acolyte),
         ("Beacon", "Red braid, teal hood, lantern on a hooked pole", beacon)]

if __name__ == '__main__':
    shade = [softv(f's{i}', -14, -10, '#2a2060', .26, blur=2.2) for i in range(len(UNITS))]
    syms = ''.join(f'<symbol id="u{i}" viewBox="-66 -70 132 132" overflow="visible">{shade[i](fn())}</symbol>' for i, (_, _, fn) in enumerate(UNITS))
    W, H = 1500, 780
    cells = ''
    for i, (n, h, _) in enumerate(UNITS):
        x = 30 + i * 292
        cells += (f'<rect x="{x}" y="110" width="272" height="640" rx="18" fill="#1b2030" stroke="#333b52"/>'
                  f'<use href="#u{i}" x="{x+6}" y="130" width="260" height="260"/>'
                  f'<text x="{x+18}" y="420" font-size="24" font-weight="800">{n}</text>'
                  f'<text x="{x+18}" y="446" font-size="13" fill="#9ecbf5">{h}</text>'
                  f'<use href="#u{i}" x="{x+20}" y="480" width="128" height="128"/><use href="#u{i}" x="{x+170}" y="520" width="64" height="64"/>'
                  f'<use href="#u{i}" x="{x+40}" y="656" width="44" height="44"/><use href="#u{i}" x="{x+110}" y="662" width="32" height="32"/><use href="#u{i}" x="{x+170}" y="666" width="24" height="24"/>'
                  f'<text x="{x+136}" y="740" text-anchor="middle" font-size="12" fill="#a9b2c8">128 · 64 · 44 · 32 · 24 px</text>')
    html = f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#12151f}}</style></head><body>
<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg" fill="#fff" font-family="system-ui,-apple-system,sans-serif"><defs>{syms}</defs>
<rect width="{W}" height="{H}" fill="#12151f"/>
<text x="40" y="58" font-size="34" font-weight="800">Support units · Chibi, B6 Feathered</text>
<text x="40" y="90" font-size="18" fill="#9ecbf5">Four women and an old warden; each holds the thing its ability uses</text>{cells}</svg></body></html>'''
    open('support-all.html', 'w').write(html)
    print(len(html) // 1024, 'KB')
