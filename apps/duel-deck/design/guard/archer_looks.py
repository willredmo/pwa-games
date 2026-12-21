# Five alternative looks for the Archer, same chibi family (B6 Feathered).
# -> archer-looks.html / archer-looks.png
from defense import I, SW, ground, legs, hand, rivets
from variants import arm, mark
from celvars import softv
from support import sgrads, fface, hair_back, bangs
from attack import fierce, bow


def longbow(p, L=46, part='all', draw=0):
    """A tall self bow in local coordinates: grip at (5, 0), limbs curving forward, arrow nocked.
    part='bow' is the wood only and part='string' the string and arrow, so an arm can go between."""
    limbs = f'M-4 {-L}Q14 {-L*.5} 5 0Q14 {L*.5} -4 {L}'
    wood = (f'<path d="{limbs}" stroke="{I}" stroke-width="6" fill="none" stroke-linecap="round"/>'
            f'<path d="{limbs}" stroke="url(#{p}-wood)" stroke-width="3.6" fill="none" stroke-linecap="round"/>'
            f'<rect x="2" y="-5" width="6" height="10" rx="2" fill="#3e2a18" stroke="{I}" stroke-width="1.1"/>')
    if part == 'bow':
        return wood
    n = -4 - draw   # the nock: the string pulled back this far
    sp = f'M-4 {-L}L{n} 0L-4 {L}'
    string = (f'<path d="{sp}" stroke="{I}" stroke-width="2.2" opacity=".55" fill="none"/><path d="{sp}" stroke="#f4f0e6" stroke-width="1.1" fill="none"/>'
            f'<path d="M{n-8} 0H24" stroke="{I}" stroke-width="3.4" stroke-linecap="round"/><path d="M{n-8} 0H24" stroke="#c58a4f" stroke-width="1.8" stroke-linecap="round"/>'
            f'<path d="M32 0L22 -4.5L24 0L22 4.5Z" fill="url(#{p}-bl)" stroke="{I}" stroke-width="1.3" stroke-linejoin="round"/>'
            f'<path d="M{n-10} 0L{n-4} -5L{n+2} -5L{n-2} 0L{n+2} 5L{n-4} 5Z" fill="#f4f0e6" stroke="{I}" stroke-width="1.1" stroke-linejoin="round"/>')
    return string if part == 'string' else wood + string


def crossbow(p):
    """A crossbow levelled forward: grip at (0, 0), the prod at the front, a bolt on top."""
    return (f'<rect x="-10" y="-4" width="38" height="7" rx="2.5" fill="url(#{p}-wood)" {SW}/>'
            f'<path d="M-10 -1L-16 8H-8L-4 3Z" fill="url(#{p}-wood)" stroke="{I}" stroke-width="1.5" stroke-linejoin="round"/>'
            f'<path d="M26 -18Q34 -1 26 16" stroke="{I}" stroke-width="5.4" fill="none" stroke-linecap="round"/>'
            f'<path d="M26 -18Q34 -1 26 16" stroke="url(#{p}-steel)" stroke-width="3" fill="none" stroke-linecap="round"/>'
            '<path d="M26 -18L8 -1L26 16" stroke="#f4f0e6" stroke-width="1" fill="none"/>'
            f'<path d="M6 -6H36" stroke="{I}" stroke-width="3" stroke-linecap="round"/><path d="M6 -6H36" stroke="#8a6440" stroke-width="1.6" stroke-linecap="round"/>'
            f'<path d="M42 -6L34 -9.5L35.5 -6L34 -2.5Z" fill="url(#{p}-bl)" stroke="{I}" stroke-width="1.1"/>'
            f'<rect x="22" y="-6" width="7" height="10" rx="1.5" fill="url(#{p}-steel)" stroke="{I}" stroke-width="1.1"/>'
            f'<path d="M0 3L-1 9" stroke="{I}" stroke-width="2"/>')


def quiver(p, x, y, rot, fl=('red', '#f4f0e6', 'red')):
    feathers = ''.join(f'<path d="M{fx} -18V-30" stroke="{I}" stroke-width="2.6"/><path d="M{fx} -22L{fx-3.4} -28L{fx} -33L{fx+3.4} -28Z" fill="{c if c.startswith("#") else f"url(#{p}-{c})"}" stroke="{I}" stroke-width="1"/>'
                       for fx, c in zip((-3.5, .5, 4.5), fl))
    return (f'<g transform="translate({x} {y}) rotate({rot})">{feathers}'
            f'<rect x="-7" y="-19" width="14" height="38" rx="4" fill="#6b4a2b" {SW}/>'
            f'<path d="M-7 -13H7M-7 11H7" stroke="url(#{p}-gold)" stroke-width="2"/></g>')


# 1 -------------------------------------------------------------- Ranger ----
def ranger():
    """A hooded ranger (he): a deep green hood and cloak, a scarf pulled down, a longbow."""
    p = 'r1'
    s = sgrads(p, 'brown') + ground(30)
    s += mark('back') + f'<path d="M-20 0Q-34 28 -30 50Q-12 42 0 48Q12 42 30 50Q34 28 20 0Z" fill="#2f5e45" {SW}/>' + quiver(p, -27, 14, -14)
    s += mark('body') + legs(p, -15, 3, 12, '#3a2a1c', '#5a4028')
    s += f'<path d="M-18 4H18L21 43Q21 46 18 46H-18Q-21 46 -21 43Z" fill="url(#{p}-tun)" {SW}/>'
    s += f'<path d="M-16 5H16L18 30H-18Z" fill="#6b4a2b" {SW}/><rect x="-20" y="29" width="40" height="5" rx="2" fill="#3e2a18" stroke="{I}" stroke-width="1.2"/>'
    s += f'<path d="M-32 -16Q-34 -54 0 -58Q34 -54 32 -16Q30 2 20 6H-20Q-30 2 -32 -16Z" fill="#3d7a58" {SW}/>'
    s += f'<path d="M0 -58Q-6 -66 -18 -64Q-10 -58 -8 -52Z" fill="#3d7a58" {SW}/>'
    s += '<path d="M-24 -40Q0 -52 24 -40" stroke="#7fc49c" stroke-width="1.1" fill="none" opacity=".7"/>'
    s += fierce(p)
    s += f'<path d="M-22 -20Q0 -30 22 -20" stroke="#24513a" stroke-width="3" fill="none" stroke-linecap="round"/>'
    s += f'<path d="M-20 0Q0 8 20 0L18 7Q0 12 -18 7Z" fill="#c9443a" {SW}/>'
    s += mark('weapon') + f'<g transform="translate(27 20)">{longbow(p, 44)}</g>' + arm(15, 8, 32, 20, '#3d7a58') + hand(p, 32, 20)
    s += mark('off') + arm(-15, 8, -22, 22, '#3d7a58') + hand(p, -22, 22)
    return s


# 2 -------------------------------------------------------- Crossbowman ----
def crossbowman():
    """A crossbow sergeant (he): a steel kettle hat, a quilted blue gambeson, a crossbow levelled."""
    p = 'r2'
    s = sgrads(p, 'brown') + ground(31)
    s += mark('back') + f'<g transform="translate(-26 20) rotate(-8)"><rect x="-6" y="-12" width="12" height="24" rx="3" fill="#6b4a2b" {SW}/>' + ''.join(
        f'<path d="M{x} -12V-20" stroke="{I}" stroke-width="2.2"/><path d="M{x} -20L{x-2.4} -16H{x+2.4}Z" fill="#aab4c2" stroke="{I}" stroke-width=".8"/>' for x in (-2.5, 2.5)) + '</g>'
    s += mark('body') + legs(p, -16, 3)
    s += f'<path d="M-20 4H20L23 44Q23 47 20 47H-20Q-23 47 -23 44Z" fill="url(#{p}-tun)" {SW}/>'
    s += ''.join(f'<path d="M{x} 6V42" stroke="#215a9e" stroke-width="1.2"/>' for x in (-12, -4, 4, 12))
    s += '<path d="M-20 16H20M-21 26H21" stroke="#215a9e" stroke-width="1.2"/>'
    s += f'<rect x="-22" y="31" width="44" height="5" fill="#6b4a2b" stroke="{I}" stroke-width="1.3"/><rect x="-3" y="30.5" width="6" height="6" rx="1" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1"/>'
    s += f'<circle cy="-22" r="28" fill="url(#{p}-face)" {SW}/>'
    s += fierce(p)
    s += f'<path d="M-15 -3Q0 6 15 -3Q12 4 0 6Q-12 4 -15 -3Z" fill="#5e3a1c" stroke="{I}" stroke-width="1.2"/>'
    # kettle hat: a round crown and a wide brim
    s += f'<path d="M-24 -26Q-26 -54 0 -56Q26 -54 24 -26Z" fill="url(#{p}-steel)" {SW}/>'
    s += f'<path d="M-40 -24Q0 -38 40 -24Q36 -18 0 -26Q-36 -18 -40 -24Z" fill="url(#{p}-steel)" {SW}/>'
    s += '<path d="M0 -55V-30" stroke="#8794a6" stroke-width="1.4"/><ellipse cx="-11" cy="-44" rx="6" ry="3" fill="#fff" opacity=".8" transform="rotate(-25 -11 -44)"/>'
    s += rivets((-16, 0, 16), -29.5, p)
    s += mark('weapon') + f'<g transform="translate(22 22)">{crossbow(p)}</g>' + arm(16, 8, 22, 22) + hand(p, 22, 22)
    s += mark('off') + arm(-16, 8, -10, 24) + hand(p, -10, 24)
    return s


# 3 ------------------------------------------------------------ Huntress ----
def braid(p, pts, r=5.2):
    """A braid: overlapping hair lobes along pts, the last ending in a red tie and a tuft."""
    out = ''
    for i, (x, y) in enumerate(pts):
        k = r * (1 - .1 * i / max(1, len(pts) - 1))
        out += f'<ellipse cx="{x}" cy="{y}" rx="{k:.1f}" ry="{k*1.15:.1f}" fill="url(#{p}-hair)" stroke="{I}" stroke-width="1.5"/>'
        out += f'<path d="M{x-k*.6:.1f} {y-k*.3:.1f}Q{x} {y+k*.4:.1f} {x+k*.6:.1f} {y-k*.3:.1f}" stroke="#b8862e" stroke-width=".9" fill="none"/>'
    x, y = pts[-1]
    out += f'<path d="M{x-3} {y+4}L{x} {y+14}L{x+3} {y+4}Z" fill="url(#{p}-hair)" stroke="{I}" stroke-width="1.2"/>'
    out += f'<rect x="{x-4}" y="{y+3}" width="8" height="3.4" rx="1.2" fill="url(#{p}-red)" stroke="{I}" stroke-width="1"/>'
    return out


def cap(p):
    """Hair over the top and sides of the head, stopping at the ears (no ring under the chin)."""
    return f'<path d="M-29.5 -16Q-32 -52 0 -52Q32 -52 29.5 -16Q26 -9 21 -13L-21 -13Q-26 -9 -29.5 -16Z" fill="url(#{p}-hair)" {SW}/>'


HAIR = {  # style: (behind the body, over the mantle, the head hair, over the face)
    'Loose': lambda p: ('', '', hair_back(p, -2), bangs(p)),
    'Side braid': lambda p: ('', braid(p, [(-21, -8), (-20, 2), (-18, 12), (-15, 22)]), cap(p), bangs(p)),
    'High ponytail': lambda p: (f'<path d="M-8 -50Q-36 -60 -42 -30Q-44 -6 -34 8Q-38 -14 -26 -28Q-22 -40 -10 -40Z" fill="url(#{p}-hair)" {SW}/>'
                                '<path d="M-36 -32Q-38 -16 -34 -4" stroke="#b8862e" stroke-width="1" fill="none"/>', '',
                                cap(p),
                                bangs(p) + f'<rect x="-14" y="-55" width="8" height="5" rx="1.6" fill="url(#{p}-red)" stroke="{I}" stroke-width="1" transform="rotate(-30 -10 -52)"/>'),
    'Twin braids': lambda p: ('', braid(p, [(-24, -4), (-25, 6), (-24, 16), (-22, 26)], 4.6) + braid(p, [(24, -4), (25, 6), (24, 16), (22, 26)], 4.6),
                              cap(p), bangs(p)),
    'Top bun': lambda p: ('', '',
                          f'<circle cx="-2" cy="-56" r="11" fill="url(#{p}-hair)" {SW}/><path d="M-9 -58Q-2 -64 5 -58" stroke="#b8862e" stroke-width="1" fill="none"/>'
                          f'<path d="M-12 -49Q-2 -44 8 -49" stroke="{I}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-12 -49Q-2 -44 8 -49" stroke="#e8453c" stroke-width="3" fill="none" stroke-linecap="round"/>'
                          + cap(p),
                          bangs(p) + f'<path d="M-21 -18Q-25 -6 -20 4M21 -18Q25 -6 20 4" stroke="url(#{p}-hair)" stroke-width="3.4" fill="none" stroke-linecap="round"/>'
                          f'<path d="M-21 -18Q-25 -6 -20 4M21 -18Q25 -6 20 4" stroke="{I}" stroke-width=".9" fill="none" opacity=".6"/>'),
    'Long waves': lambda p: (f'<path d="M-30 -20Q-38 6 -32 26Q-36 40 -26 46Q-18 40 -20 30L20 30Q18 40 26 46Q36 40 32 26Q38 6 30 -20Z" fill="url(#{p}-hair)" {SW}/>'
                             '<path d="M-30 0Q-33 14 -28 26M30 0Q33 14 28 26" stroke="#b8862e" stroke-width="1" fill="none"/>', '',
                             hair_back(p, 10), bangs(p)),
}


def huntress(style='Loose', p=None):
    """A huntress (she): blonde, a wolf-pelt mantle, a red headband, a longbow taller than she is.
    `style` picks her hair (HAIR)."""
    p = p or 'r3' + ''.join(c for c in style if c.isalpha())[:6]
    back, front, head, over = HAIR[style](p)
    s = sgrads(p, 'blonde') + ground(30)
    s += mark('back') + back + quiver(p, -28, 12, -18, ('#f4f0e6', '#9a6b3c', '#f4f0e6'))
    s += mark('body') + legs(p, -15, 3, 12, '#4a3526', '#6b4a2b')
    s += f'<path d="M-18 2H18L20.5 45Q20.5 48 17.5 48H-17.5Q-20.5 48 -20.5 45Z" fill="url(#{p}-tun)" {SW}/>'
    s += f'<path d="M-19.5 40L-15 48M-10 42L-7 48M10 42L7 48M19.5 40L15 48" stroke="#215a9e" stroke-width="1.4"/>'
    s += f'<rect x="-20" y="28" width="40" height="5" rx="2" fill="#4a3526" stroke="{I}" stroke-width="1.2"/>'
    # pelt mantle
    s += f'<path d="M-30 6Q-24 -6 0 -4Q24 -6 30 6Q26 14 20 10Q14 16 8 11Q0 16 -8 11Q-14 16 -20 10Q-26 14 -30 6Z" fill="#9aa0ad" {SW}/>'
    s += '<path d="M-22 4L-20 8M-12 3L-11 8M0 3V8M12 3L11 8M22 4L20 8" stroke="#6b7180" stroke-width="1.1" stroke-linecap="round"/>'
    s += head + fface(p, '#b07a2a') + over
    if style != 'Top bun':
        s += f'<path d="M-12 -46Q0 -52 12 -46" stroke="#c9443a" stroke-width="3" fill="none" stroke-linecap="round"/>'
        s += f'<circle cx="-10" cy="-47" r="2.4" fill="url(#{p}-gold)" stroke="{I}" stroke-width=".8"/>'
    s += front
    # the string and arrow in front of the bow arm, the hand over all of it
    # one hand holds the bow out, the other draws the string back to her chest
    s += (mark('weapon') + f'<g transform="translate(28 14)">{longbow(p, 46, "bow")}</g>' + arm(15, 8, 33, 14)
          + f'<g transform="translate(28 14)">{longbow(p, 46, "string", 18)}</g>' + hand(p, 33, 14))
    s += mark('off') + arm(-15, 8, 6, 14) + hand(p, 6, 14)
    return s


# 4 ------------------------------------------------------- Royal bowman ----
def royal():
    """A royal bowman (he): a blue beret with a gold and white plume, a tabard with a gold arrow,
    a gold-tipped recurve bow. Closest to the Guard's family colours."""
    p = 'r4'
    s = sgrads(p, 'brown') + ground(30)
    s += mark('back') + quiver(p, -27, 12, -16, ('gold', '#f4f0e6', 'gold'))
    s += mark('body') + legs(p, -16, 3)
    s += f'<path d="M-19 4H19L23 44Q23 47 20 47H-20Q-23 47 -23 44Z" fill="url(#{p}-tun)" {SW}/>'
    s += f'<path d="M-10 4H10L8 42H-8Z" fill="url(#{p}-cloth)" stroke="{I}" stroke-width="1.2"/>'
    s += f'<path d="M0 38V12M-5 18L0 10L5 18M-4 38L0 33L4 38" stroke="url(#{p}-gold)" stroke-width="2.6" fill="none" stroke-linejoin="round" stroke-linecap="round"/>'
    s += f'<rect x="-21" y="30" width="42" height="5" fill="#6b4a2b" stroke="{I}" stroke-width="1.3"/>'
    s += hair_back(p, -10) + fierce(p)
    s += f'<path d="M-24 -18Q-25 -36 0 -38Q24 -36 24 -18Q16 -26 8 -22Q2 -28 -4 -22Q-12 -27 -24 -18Z" fill="url(#{p}-hair)" {SW}/>'
    # beret, plume
    s += f'<path d="M2 -48Q-8 -74 -30 -70Q-16 -62 -6 -44Z" fill="#ffffff" {SW}/><path d="M6 -48Q0 -68 -18 -72Q-6 -62 0 -46Z" fill="url(#{p}-gold)" {SW}/>'
    s += f'<path d="M-30 -32Q-34 -52 -6 -54Q26 -56 34 -38Q20 -36 -30 -32Z" fill="url(#{p}-blue)" {SW}/>'
    s += f'<path d="M-30 -33Q2 -40 34 -38" stroke="url(#{p}-gold)" stroke-width="2.6" fill="none"/><circle cx="-4" cy="-45" r="3" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1"/>'
    s += mark('weapon') + f'<g transform="translate(28 22) scale(.8)">{bow(p)}</g>' + arm(16, 8, 33, 22) + hand(p, 33, 22)
    s += mark('off') + arm(-16, 8, -22, 22) + hand(p, -22, 22)
    return s


# 5 --------------------------------------------------------------- Scout ----
def scout():
    """A scout (she): a high ponytail, a red headband with long tails flying back, a light
    leather vest and a short bow, quick and light."""
    p = 'r5'
    s = sgrads(p, 'silver') + ground(28)
    s += mark('back') + f'<path d="M-6 -50Q-34 -66 -44 -40Q-38 -46 -30 -42Q-40 -30 -36 -18Q-28 -34 -14 -40Z" fill="url(#{p}-hair)" {SW}/>'
    s += quiver(p, 22, 34, 22)
    s += mark('body') + legs(p, -15, 3, 12, '#2a3550', '#3b4a6e')
    s += f'<path d="M-17 4H17L20 42Q20 45 17 45H-17Q-20 45 -20 42Z" fill="url(#{p}-tun)" {SW}/>'
    s += f'<path d="M-16 5L-6 5L-4 28H-17ZM16 5L6 5L4 28H17Z" fill="#7a5a3a" {SW}/>'
    s += f'<rect x="-19" y="28" width="38" height="5" rx="2" fill="#4a3526" stroke="{I}" stroke-width="1.2"/>'
    s += hair_back(p, -6) + fface(p, '#8a7aa8') + bangs(p)
    s += f'<path d="M-24 -34Q0 -44 24 -34L23 -29Q0 -38 -23 -29Z" fill="url(#{p}-red)" stroke="{I}" stroke-width="1.4"/>'
    s += f'<path d="M-23 -32Q-38 -30 -46 -20Q-36 -24 -30 -22Q-38 -14 -40 -6Q-30 -16 -22 -28Z" fill="url(#{p}-red)" {SW}/>'
    s += mark('weapon') + f'<g transform="translate(28 22) scale(.66)">{bow(p)}</g>' + arm(15, 8, 32, 22, '#7a5a3a') + hand(p, 32, 22, 5.2)
    s += mark('off') + arm(-15, 8, -21, 22, '#7a5a3a') + hand(p, -21, 22, 5.2)
    return s


LOOKS = [("Ranger", "He · a green hood and cloak, scarf, longbow", ranger),
         ("Crossbowman", "He · a kettle hat, quilted gambeson, crossbow", crossbowman),
         ("Huntress", "She · a long braid, wolf-pelt mantle, a tall longbow", huntress),
         ("Royal bowman", "He · a plumed beret, a gold arrow tabard, gold-tipped bow", royal),
         ("Scout", "She · a silver ponytail, flying headband, short bow", scout)]

def sheet(items, title, sub, out):
    shade = [softv(f'{out[:2]}{i}', -14, -10, '#2a2060', .26, blur=2.2) for i in range(len(items))]
    syms = ''.join(f'<symbol id="u{i}" viewBox="-66 -70 132 132" overflow="visible">{shade[i](fn())}</symbol>' for i, (_, _, fn) in enumerate(items))
    W, H = 30 + len(items) * 292, 780
    cells = ''
    for i, (n, h, _) in enumerate(items):
        x = 30 + i * 292
        cells += (f'<rect x="{x}" y="110" width="272" height="640" rx="18" fill="#1b2030" stroke="#333b52"/>'
                  f'<text x="{x+18}" y="142" font-size="15" font-weight="800" fill="#e9c25a">{chr(65+i)}</text>'
                  f'<use href="#u{i}" x="{x+6}" y="120" width="260" height="260"/>'
                  f'<text x="{x+18}" y="410" font-size="24" font-weight="800">{n}</text>'
                  f'<text x="{x+18}" y="436" font-size="12.5" fill="#9ecbf5">{h}</text>'
                  f'<use href="#u{i}" x="{x+20}" y="470" width="128" height="128"/><use href="#u{i}" x="{x+170}" y="510" width="64" height="64"/>'
                  f'<use href="#u{i}" x="{x+40}" y="650" width="44" height="44"/><use href="#u{i}" x="{x+110}" y="656" width="32" height="32"/><use href="#u{i}" x="{x+170}" y="660" width="24" height="24"/>'
                  f'<text x="{x+136}" y="730" text-anchor="middle" font-size="12" fill="#a9b2c8">128 · 64 · 44 · 32 · 24 px</text>')
    html = f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#12151f}}</style></head><body>
<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg" fill="#fff" font-family="system-ui,-apple-system,sans-serif"><defs>{syms}</defs>
<rect width="{W}" height="{H}" fill="#12151f"/>
<text x="40" y="58" font-size="34" font-weight="800">{title}</text>
<text x="40" y="90" font-size="18" fill="#9ecbf5">{sub}</text>{cells}</svg></body></html>'''
    open(out, 'w').write(html)


HAIRS = [("Loose", "Shoulder length, bangs (as drawn)", lambda: huntress('Loose')),
         ("Side braid", "One thick braid over her shoulder", lambda: huntress('Side braid')),
         ("High ponytail", "Tied high, swinging out behind", lambda: huntress('High ponytail')),
         ("Twin braids", "Two braids down the front", lambda: huntress('Twin braids')),
         ("Top bun", "Pinned up in a bun, two loose strands", lambda: huntress('Top bun')),
         ("Long waves", "Long and wavy, down her back", lambda: huntress('Long waves'))]

if __name__ == '__main__':
    sheet(HAIRS, 'Huntress · hair styles', 'Same blonde, same outfit and bow: only the hair changes.', 'huntress-hair.html')
    shade = [softv(f'l{i}', -14, -10, '#2a2060', .26, blur=2.2) for i in range(len(LOOKS))]
    syms = ''.join(f'<symbol id="u{i}" viewBox="-66 -70 132 132" overflow="visible">{shade[i](fn())}</symbol>' for i, (_, _, fn) in enumerate(LOOKS))
    W, H = 30 + len(LOOKS) * 292, 780
    cells = ''
    for i, (n, h, _) in enumerate(LOOKS):
        x = 30 + i * 292
        cells += (f'<rect x="{x}" y="110" width="272" height="640" rx="18" fill="#1b2030" stroke="#333b52"/>'
                  f'<text x="{x+18}" y="142" font-size="15" font-weight="800" fill="#e9c25a">{i+1}</text>'
                  f'<use href="#u{i}" x="{x+6}" y="120" width="260" height="260"/>'
                  f'<text x="{x+18}" y="410" font-size="24" font-weight="800">{n}</text>'
                  f'<text x="{x+18}" y="436" font-size="12.5" fill="#9ecbf5">{h}</text>'
                  f'<use href="#u{i}" x="{x+20}" y="470" width="128" height="128"/><use href="#u{i}" x="{x+170}" y="510" width="64" height="64"/>'
                  f'<use href="#u{i}" x="{x+40}" y="650" width="44" height="44"/><use href="#u{i}" x="{x+110}" y="656" width="32" height="32"/><use href="#u{i}" x="{x+170}" y="660" width="24" height="24"/>'
                  f'<text x="{x+136}" y="730" text-anchor="middle" font-size="12" fill="#a9b2c8">128 · 64 · 44 · 32 · 24 px</text>')
    html = f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#12151f}}</style></head><body>
<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg" fill="#fff" font-family="system-ui,-apple-system,sans-serif"><defs>{syms}</defs>
<rect width="{W}" height="{H}" fill="#12151f"/>
<text x="40" y="58" font-size="34" font-weight="800">Archer · five looks</text>
<text x="40" y="90" font-size="18" fill="#9ecbf5">Same chibi family and B6 shading. The current one (feathered cap, recurve bow) is on the attack sheet.</text>{cells}</svg></body></html>'''
    open('archer-looks.html', 'w').write(html)
