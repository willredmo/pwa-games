# The attack class as chibi units, same family as defense.py (Chibi knight + B6 Feathered).
# -> attack-all.html / attack-all.png
from defense import I, SW, grads, ground, legs, face, hand, rivets
from variants import arm, mark
from celvars import softv
from support import sgrads, fface, hair_back, bangs

def fierce(p, grin=False, scar=False):
    """The shared face with set, angled brows: the attack class looks keen."""
    s = face(p, brows='transparent', grin=grin)
    s += f'<path d="M-13 -19.5L-4 -16.5M4 -16.5L13 -19.5" stroke="#5a3a2a" stroke-width="1.9" fill="none" stroke-linecap="round"/>'
    if scar:
        s += '<path d="M10 -20L15 -12M11.5 -17.5L14.5 -18.5M12.5 -15L15.5 -16" stroke="#c0605a" stroke-width="1" stroke-linecap="round"/>'
    return s

def spear(p, x, y, rot, L=74, head='bl'):
    return (f'<g transform="translate({x} {y}) rotate({rot})"><rect x="-1.8" y="{-L+14}" width="3.6" height="{L}" rx="1.2" fill="url(#{p}-wood)" {SW}/>'
            f'<path d="M0 {-L+1}L5 {-L+14}L0 {-L+18}L-5 {-L+14}Z" fill="url(#{p}-{head})" stroke="{I}" stroke-width="1.5" stroke-linejoin="round"/>'
            f'<path d="M0 {-L+3}V{-L+16}" stroke="#8b97a7" stroke-width=".8"/>'
            f'<rect x="-3" y="{-L+17}" width="6" height="3" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1"/></g>')


# ---------------------------------------------------------------- Striker ----
def striker():
    """Fast and first to hit (Charge): a pointed sallet with a red crest fin, a light
    brigandine, a scarf streaming back, and a spear levelled forward."""
    p = 'st'
    s = grads(p) + ground(30)
    s += mark('back') + f'<path d="M-14 4Q-34 -2 -46 8Q-36 10 -30 16Q-38 18 -44 26Q-28 22 -14 14Z" fill="#c9443a" {SW}/>'
    s += mark('body') + legs(p, -16, 3)
    s += f'<path d="M-19 4H19L23 43Q23 46 20 46H-20Q-23 46 -23 43Z" fill="url(#{p}-tun)" {SW}/>'
    s += f'<path d="M-17 6H17L19 30H-19Z" fill="#2c3f63" {SW}/>' + ''.join(f'<circle cx="{x}" cy="{y}" r="1.1" fill="url(#{p}-gold)"/>' for y in (12, 19, 26) for x in (-12, -4, 4, 12))
    s += f'<rect x="-22" y="30" width="44" height="5" fill="#6b4a2b" stroke="{I}" stroke-width="1.3"/>'
    s += f'<path d="M-15 2Q0 10 15 2L13 -2Q0 4 -13 -2Z" fill="#c9443a" {SW}/>'
    # helmet: a sallet swept back to a point, with a crest fin
    s += f'<path d="M-6 -50Q8 -66 30 -60Q18 -54 14 -46Z" fill="url(#{p}-plume)" {SW}/>'
    s += f'<path d="M-30 -20Q-32 -50 0 -54Q26 -54 32 -34L40 -26Q34 -22 30 -18Z" fill="url(#{p}-steel)" {SW}/>'
    s += '<path d="M-28 -36Q0 -46 30 -32" stroke="#8794a6" stroke-width="1.4" fill="none"/><ellipse cx="-14" cy="-42" rx="8" ry="3.4" fill="#fff" opacity=".85" transform="rotate(-20 -14 -42)"/>'
    s += fierce(p)
    s += f'<path d="M-28 -24Q0 -34 30 -24L30 -19Q0 -28 -28 -19Z" fill="url(#{p}-tun)" stroke="{I}" stroke-width="1.5"/>' + rivets((-14, 0, 14), -24.5, p)
    # spear levelled forward, both hands on it
    # curved cavalry sabre, held high to charge in; a knuckle-bow guard
    s += mark('weapon') + (f'<g transform="translate(29 22) rotate(14)"><rect x="-2" y="-6" width="4" height="12" rx="1" fill="#5a3c22" stroke="{I}" stroke-width="1.3"/>'
          f'<path d="M-2.8 -6C-4 -26 2 -46 15 -58C9 -42 5 -24 2.8 -6Z" fill="url(#{p}-bl)" stroke="{I}" stroke-width="1.5" stroke-linejoin="round"/>'
          '<path d="M-1.8 -9C-2.6 -27 3 -44 13 -55" stroke="#ffffff" stroke-width="1.3" fill="none" stroke-linecap="round"/>'
          '<path d="M1 -10C1.2 -24 4 -36 9 -46" stroke="#8b97a7" stroke-width=".9" fill="none"/>'
          f'<path d="M-8 -7H7Q11 2 5 10H2" fill="none" stroke="url(#{p}-gold)" stroke-width="2.6" stroke-linecap="round"/>'
          f'<path d="M-8 -7H7Q11 2 5 10H2" fill="none" stroke="{I}" stroke-width=".8"/>'
          f'<circle cy="8.5" r="3" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.1"/></g>')
    s += arm(16, 8, 29, 22, '#2c3f63') + hand(p, 29, 22)
    s += mark('off') + arm(-16, 8, -24, 22, '#2c3f63') + hand(p, -24, 22)
    return s


def viking_axe(p, kind=1):
    """The Berserker's axe, in local coordinates: the haft runs up from the grip at (0, 0)."""
    haft = f'<rect x="-2.4" y="-60" width="4.8" height="68" rx="1.5" fill="url(#{p}-wood)" {SW}/>'
    wraps = '<path d="M-2.4 -2H2.4M-2.4 2H2.4M-2.4 6H2.4" stroke="#3e2a18" stroke-width=".9"/>'
    if kind == 1:   # bearded axe: one blade with a long hooked beard
        return (haft + wraps
                + f'<path d="M1 -58L10 -60Q20 -62 25 -66Q33 -50 29 -30Q27 -24 22 -24Q17 -26 15 -34Q10 -44 1 -45Z" fill="url(#{p}-bl)" {SW}/>'
                + '<path d="M24.5 -63Q31 -49 27.5 -31" stroke="#ffffff" stroke-width="2" fill="none" stroke-linecap="round"/>'
                + '<path d="M22 -61Q27 -49 24.5 -33" stroke="#9aa7b8" stroke-width="1" fill="none"/>'
                + '<path d="M6 -55L13 -54M7 -50L12 -49M8 -46Q11 -46 13 -44" stroke="#6b7789" stroke-width=".9" fill="none"/>'
                + f'<rect x="-4.6" y="-60" width="7" height="16" rx="1.5" fill="url(#{p}-steel)" stroke="{I}" stroke-width="1.2"/>'
                + f'<path d="M-4.6 -55H2.4M-4.6 -49H2.4" stroke="url(#{p}-gold)" stroke-width="1.6"/>')
    if kind == 2:   # Dane axe: a broad crescent blade on a longer haft
        return (f'<rect x="-2.4" y="-66" width="4.8" height="74" rx="1.5" fill="url(#{p}-wood)" {SW}/>' + wraps
                + f'<path d="M1 -60Q14 -64 22 -76Q38 -56 22 -26Q14 -36 1 -40Z" fill="url(#{p}-bl)" {SW}/>'
                + '<path d="M23 -72Q34 -56 23.5 -31" stroke="#ffffff" stroke-width="2.2" fill="none" stroke-linecap="round"/>'
                + '<path d="M20 -68Q29 -56 21 -36" stroke="#9aa7b8" stroke-width="1" fill="none"/>'
                + '<circle cx="9" cy="-50" r="2.6" fill="#1b2030" stroke="#6b7789" stroke-width="1"/>'
                + f'<rect x="-4.2" y="-62" width="6.4" height="24" rx="1.5" fill="url(#{p}-steel)" stroke="{I}" stroke-width="1.2"/>'
                + f'<path d="M-4.2 -56H2.2M-4.2 -44H2.2" stroke="url(#{p}-gold)" stroke-width="1.6"/>')
    # axe 3: a compact blade, a spike on the back, a leather-wrapped haft
    return (haft + ''.join(f'<path d="M-2.4 {y}L2.4 {y+3}" stroke="#2e1d10" stroke-width="1.4"/>' for y in range(-30, 8, 5))
            + f'<path d="M1 -58L12 -58Q22 -60 26 -64Q31 -50 26 -36Q20 -38 12 -42L1 -44Z" fill="url(#{p}-bl)" {SW}/>'
            + '<path d="M25 -61Q29 -50 25.5 -39" stroke="#ffffff" stroke-width="2" fill="none" stroke-linecap="round"/>'
            + f'<path d="M-2 -56L-14 -52L-2 -47Z" fill="url(#{p}-bl)" stroke="{I}" stroke-width="1.4" stroke-linejoin="round"/>'
            + f'<path d="M-2 -66L0 -74L2 -66Z" fill="url(#{p}-bl)" stroke="{I}" stroke-width="1.2"/>'
            + f'<rect x="-3.6" y="-60" width="7.2" height="18" rx="1.5" fill="url(#{p}-steel)" stroke="{I}" stroke-width="1.2"/>'
            + f'<path d="M-3.6 -54H3.6M-3.6 -48H3.6" stroke="url(#{p}-gold)" stroke-width="1.6"/>')

AXE_NAMES = {1: "Bearded axe", 2: "Dane axe", 3: "Spiked axe"}


# -------------------------------------------------------------- Berserker ----
def berserker(axe=3):
    """Hits hardest, wildest (Overflow): a horned helm over a mane of hair, a fur mantle,
    bare arms with blue war paint, a grin, and a great axe."""
    p = 'be'
    s = grads(p) + ground(32)
    # Viking axe (three designs: viking_axe)
    s += mark('weapon') + f'<g transform="translate(30 24) rotate(22)">{viking_axe(p, axe)}</g>'
    s += mark('body') + legs(p, -18, 4, 14, '#4a3526', '#6b4a2b')
    s += f'<path d="M-21 4H21L25 44Q25 47 22 47H-22Q-25 47 -25 44Z" fill="#d9a47a" {SW}/>'
    s += f'<path d="M-24 28H24L25 44Q25 47 22 47H-22Q-25 47 -25 44Z" fill="url(#{p}-tun)" {SW}/>'
    s += f'<path d="M-10 10L-4 20M10 10L4 20" stroke="#2a6fc2" stroke-width="2.4" stroke-linecap="round"/>'
    s += f'<rect x="-24" y="26" width="48" height="5" fill="#6b4a2b" stroke="{I}" stroke-width="1.3"/><circle cy="28.5" r="3.4" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1"/>'
    # fur mantle
    s += f'<path d="M-30 6Q-26 -4 0 -2Q26 -4 30 6Q26 14 20 10Q14 16 8 11Q0 16 -8 11Q-14 16 -20 10Q-26 14 -30 6Z" fill="#8a6a4a" {SW}/>'
    s += '<path d="M-22 4L-20 8M-12 3L-11 8M0 3V8M12 3L11 8M22 4L20 8" stroke="#5e4630" stroke-width="1.1" stroke-linecap="round"/>'
    # hair mane behind the head
    s += f'<path d="M-30 -14Q-38 4 -26 8Q-30 -2 -22 0Q-20 6 -14 4L14 4Q20 6 22 0Q30 -2 26 8Q38 4 30 -14Z" fill="#b5652a" {SW}/>'
    s += f'<circle cy="-22" r="28" fill="url(#{p}-steel)" {SW}/>'
    s += f'<ellipse cx="-12" cy="-40" rx="7.5" ry="3.4" fill="#fff" opacity=".85" transform="rotate(-25 -12 -40)"/>'
    # horns
    s += f'<path d="M-24 -36Q-44 -40 -44 -62Q-36 -48 -20 -46Z" fill="#f1e6cf" {SW}/><path d="M24 -36Q44 -40 44 -62Q36 -48 20 -46Z" fill="#f1e6cf" {SW}/>'
    s += '<path d="M-38 -44L-34 -48M-32 -41L-29 -45M38 -44L34 -48M32 -41L29 -45" stroke="#bfae8c" stroke-width="1"/>'
    s += fierce(p, grin=True, scar=True)
    s += f'<path d="M-15 -8L-11 -2M15 -8L11 -2" stroke="#2a6fc2" stroke-width="1.8" stroke-linecap="round"/>'
    s += f'<rect x="-29" y="-27" width="58" height="7" rx="3.5" fill="url(#{p}-tun)" {SW}/>' + rivets((-18, -9, 0, 9, 18), -23.5, p)
    # full beard with two braids and a moustache, kept below the grin
    s += (f'<path d="M-18 -7Q-20 8 -10 14L-8 24L-4 16L0 22L4 16L8 24L10 14Q20 8 18 -7Q14 -1 8 0Q4 3 0 2Q-4 3 -8 0Q-14 -1 -18 -7Z" fill="#b5652a" {SW}/>'
          '<path d="M-12 3Q-10 9 -7 12M12 3Q10 9 7 12M-4 6V12M4 6V12" stroke="#8a4a1e" stroke-width="1" fill="none"/>'
          f'<circle cx="-8" cy="20" r="1.6" fill="url(#{p}-gold)"/><circle cx="8" cy="20" r="1.6" fill="url(#{p}-gold)"/>'
          f'<path d="M-1 -5.5Q-6 -8 -11 -3.5M1 -5.5Q6 -8 11 -3.5" stroke="#8a4a1e" stroke-width="3.2" fill="none" stroke-linecap="round"/>'
          '<path d="M-1 -5.5Q-6 -8 -11 -3.5M1 -5.5Q6 -8 11 -3.5" stroke="#c8773a" stroke-width="1.8" fill="none" stroke-linecap="round"/>')
    s += mark('weapon') + arm(17, 8, 28, 22, '#d9a47a') + hand(p, 28, 22, 6)
    s += mark('off') + arm(-17, 8, -27, 22, '#d9a47a') + hand(p, -27, 22, 6)
    return s


# ----------------------------------------------------------------- Lancer ----
def lancer():
    """Reaches through the line (Impale): a tall pointed helm with a nasal bar, small
    pauldrons, and a long lance with a cone guard and a blue pennant."""
    p = 'la'
    s = grads(p) + ground(30)
    # lance: long, near upright, pennant at the tip
    s += mark('weapon') + (f'<g transform="translate(27 30) rotate(10) scale(.86)"><rect x="-2" y="-92" width="4" height="100" rx="1.2" fill="url(#{p}-wood)" {SW}/>'
          f'<path d="M0 -112L4 -92H-4Z" fill="url(#{p}-bl)" stroke="{I}" stroke-width="1.5" stroke-linejoin="round"/>'
          f'<path d="M2 -90L24 -86L14 -82L24 -78L2 -76Z" fill="url(#{p}-blue)" {SW}/>'
          f'<path d="M-8 -6L0 -24L8 -6Z" fill="url(#{p}-plate)" {SW}/><path d="M0 -22V-6" stroke="#8794a6" stroke-width="1"/></g>')
    s += mark('body') + legs(p, -16, 3)
    s += f'<path d="M-19 4H19L23 43Q23 46 20 46H-20Q-23 46 -23 43Z" fill="url(#{p}-tun)" {SW}/>'
    s += f'<path d="M-3 4V43" stroke="#f4f7fb" stroke-width="6"/><path d="M-22 40H22" stroke="url(#{p}-gold)" stroke-width="2.4"/>'
    s += f'<rect x="-21" y="30" width="42" height="5" fill="#6b4a2b" stroke="{I}" stroke-width="1.3"/>'
    for sx in (-1, 1):
        s += f'<path d="M{sx*12} 4Q{sx*26} -2 {sx*28} 12Q{sx*20} 15 {sx*12} 12Z" fill="url(#{p}-plate)" {SW}/>'
    # tall conical helm with nasal
    s += f'<path d="M-29 -18Q-30 -42 0 -62Q30 -42 29 -18Z" fill="url(#{p}-steel)" {SW}/>'
    s += '<path d="M0 -61V-26" stroke="#8794a6" stroke-width="1.5"/><path d="M-10 -46Q-6 -52 -2 -56" stroke="#fff" stroke-width="2" opacity=".8" stroke-linecap="round"/>'
    s += f'<circle cy="-62" r="3" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1"/>'
    s += f'<path d="M-30 -20Q-30 -4 -22 4H-18V-20ZM30 -20Q30 -4 22 4H18V-20Z" fill="url(#{p}-rim)" {SW}/>'
    s += fierce(p)
    s += f'<rect x="-30" y="-27" width="60" height="7" rx="3.5" fill="url(#{p}-tun)" {SW}/>' + rivets((-19, -9.5, 0, 9.5, 19), -23.5, p)
    s += f'<path d="M-2 -21H2V-10L0 -8L-2 -10Z" fill="url(#{p}-plate)" stroke="{I}" stroke-width="1.2"/>'
    s += mark('weapon') + arm(16, 8, 26, 24) + hand(p, 26, 24)
    s += mark('off') + arm(-16, 8, -22, 20) + hand(p, -22, 20)
    return s


# ------------------------------------------------------------- Skirmisher ----
def skirmisher():
    """Quick and hard to hit (Evasion, Riposte): a blue hood and a scarf over the mouth,
    light leathers, and a dagger in each hand."""
    p = 'sk'
    s = grads(p) + ground(28)
    # cloak tail behind
    s += mark('back') + f'<path d="M-18 0Q-30 26 -26 48Q-10 40 0 46Q10 40 26 48Q30 26 18 0Z" fill="#1f4f8f" {SW}/>'
    s += mark('body') + legs(p, -15, 3, 12, '#4a3526', '#6b4a2b')
    s += f'<path d="M-17 4H17L20 42Q20 45 17 45H-17Q-20 45 -20 42Z" fill="#7a5a3a" {SW}/>'
    s += f'<path d="M-17 6L17 26M17 6L-17 26" stroke="#4a3526" stroke-width="2.4"/><circle cy="16" r="2.4" fill="url(#{p}-gold)" stroke="{I}" stroke-width=".8"/>'
    s += f'<rect x="-19" y="30" width="38" height="5" fill="#4a3526" stroke="{I}" stroke-width="1.3"/>'
    s += ''.join(f'<rect x="{x}" y="31" width="4" height="7" rx="1" fill="#8a6440" stroke="{I}" stroke-width=".8"/>' for x in (-14, -8, 6, 12))
    # hood
    s += f'<path d="M-32 -16Q-34 -52 0 -56Q34 -52 32 -16Q30 2 20 6H-20Q-30 2 -32 -16Z" fill="url(#{p}-tun)" {SW}/>'
    s += f'<path d="M0 -56Q8 -64 18 -60Q10 -56 8 -50Z" fill="url(#{p}-tun)" {SW}/>'
    s += '<path d="M-24 -40Q0 -52 24 -40" stroke="#8cc4f8" stroke-width="1" fill="none" opacity=".7"/>'
    s += fierce(p)
    # scarf mask over the lower face
    s += f'<path d="M-21 -8Q0 -2 21 -8L19 4Q0 8 -19 4Z" fill="#2c3f63" {SW}/><path d="M-16 -2Q0 2 16 -2" stroke="#1c2a44" stroke-width="1" fill="none"/>'
    s += f'<path d="M14 2L22 14L16 14Z" fill="#2c3f63" stroke="{I}" stroke-width="1.3"/>'
    # hood rim over the forehead
    s += f'<path d="M-22 -20Q0 -30 22 -20" stroke="#163a6c" stroke-width="3" fill="none" stroke-linecap="round"/>'
    # daggers, reversed grip on the left
    def dagger(x, y, rot):
        return (f'<g transform="translate({x} {y}) rotate({rot})"><rect x="-1.6" y="-4" width="3.2" height="9" fill="#5a3c22" stroke="{I}" stroke-width="1.2"/>'
                f'<path d="M-2.8 -4V-22L0 -27L2.8 -22V-4Z" fill="url(#{p}-bl)" stroke="{I}" stroke-width="1.3"/>'
                f'<rect x="-6" y="-6" width="12" height="3" rx="1.2" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1"/></g>')
    s += mark('weapon') + dagger(25, 22, 30) + arm(15, 8, 25, 22, '#7a5a3a') + hand(p, 25, 22, 5.2)
    s += mark('off') + dagger(-24, 24, 200) + arm(-15, 8, -24, 22, '#7a5a3a') + hand(p, -24, 22, 5.2)
    return s


# ----------------------------------------------------------------- Archer ----
def bow(p):
    """The Archer's recurve bow with an arrow nocked, in local coordinates: the grip is at (6, 0)
    and the arrow points forward (right)."""
    limbs = 'M-6 -36Q-2 -36 0 -32Q14 -18 6 0Q14 18 0 32Q-2 36 -6 36'
    return (f'<path d="{limbs}" stroke="{I}" stroke-width="6" fill="none" stroke-linecap="round"/>'
            f'<path d="{limbs}" stroke="url(#{p}-wood)" stroke-width="3.6" fill="none" stroke-linecap="round"/>'
            '<path d="M1 -28Q10 -16 5 -4" stroke="#e0b07a" stroke-width="1" fill="none" opacity=".8"/>'
            '<path d="M-6 -36L-6 36" stroke="#f4f0e6" stroke-width="1.1"/>'
            f'<rect x="3" y="-5" width="6" height="10" rx="2" fill="#4a3526" stroke="{I}" stroke-width="1.1"/>'
            # the arrow: shaft, steel head, red fletching
            f'<path d="M-14 0H24" stroke="{I}" stroke-width="3.4" stroke-linecap="round"/><path d="M-14 0H24" stroke="#c58a4f" stroke-width="1.8" stroke-linecap="round"/>'
            f'<path d="M32 0L22 -4.5L24 0L22 4.5Z" fill="url(#{p}-bl)" stroke="{I}" stroke-width="1.3" stroke-linejoin="round"/>'
            f'<path d="M-16 0L-10 -5L-4 -5L-8 0L-4 5L-10 5Z" fill="url(#{p}-red)" stroke="{I}" stroke-width="1.1" stroke-linejoin="round"/>')


def archer():
    """The Archer, chosen 2026-12-21: the Huntress (she) with her hair in a top bun: blonde, a
    wolf-pelt mantle, a quiver, a longbow taller than she is. Drawn in archer_looks.py."""
    from archer_looks import huntress
    return huntress('Top bun', p='ar')


UNITS = [("Striker", "Sallet helm, scarf, curved sabre", striker), ("Berserker", "Horned helm, beard, war paint, spiked axe", berserker),
         ("Lancer", "Tall pointed helm, long lance with a pennant", lancer), ("Skirmisher", "Hood and scarf mask, twin daggers", skirmisher),
         ("Archer", "Top bun, wolf-pelt mantle, longbow (she)", archer)]

if __name__ == '__main__':
    shade = [softv(f'a{i}', -14, -10, '#2a2060', .26, blur=2.2) for i in range(len(UNITS))]
    syms = ''.join(f'<symbol id="u{i}" viewBox="-66 -70 132 132" overflow="visible">{shade[i](fn())}</symbol>' for i, (_, _, fn) in enumerate(UNITS))
    W, H = 30 + len(UNITS) * 292, 780
    cells = ''
    for i, (n, h, _) in enumerate(UNITS):
        x = 30 + i * 292
        cells += (f'<rect x="{x}" y="110" width="272" height="640" rx="18" fill="#1b2030" stroke="#333b52"/>'
                  f'<use href="#u{i}" x="{x+6}" y="120" width="260" height="260"/>'
                  f'<text x="{x+18}" y="410" font-size="24" font-weight="800">{n}</text>'
                  f'<text x="{x+18}" y="436" font-size="13" fill="#9ecbf5">{h}</text>'
                  f'<use href="#u{i}" x="{x+20}" y="470" width="128" height="128"/><use href="#u{i}" x="{x+170}" y="510" width="64" height="64"/>'
                  f'<use href="#u{i}" x="{x+40}" y="650" width="44" height="44"/><use href="#u{i}" x="{x+110}" y="656" width="32" height="32"/><use href="#u{i}" x="{x+170}" y="660" width="24" height="24"/>'
                  f'<text x="{x+136}" y="730" text-anchor="middle" font-size="12" fill="#a9b2c8">128 · 64 · 44 · 32 · 24 px</text>')
    html = f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#12151f}}</style></head><body>
<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg" fill="#fff" font-family="system-ui,-apple-system,sans-serif"><defs>{syms}</defs>
<rect width="{W}" height="{H}" fill="#12151f"/>
<text x="40" y="58" font-size="34" font-weight="800">Attack units · Chibi, B6 Feathered</text>
<text x="40" y="90" font-size="18" fill="#9ecbf5">Same family as the defense class, lighter armour and keener faces</text>{cells}</svg></body></html>'''
    open('attack-all.html', 'w').write(html)
