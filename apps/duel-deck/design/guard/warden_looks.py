# The Warden as a wizard rather than a hooded elder (the user, 2026-12-21: "make him look more
# like a wizard than a rabbi"). A is the current design; B-F swap the hood for a wizard's hat
# and give him a long pointed beard, stars and moons. Run: python3 warden_looks.py -> warden-looks.html
from variants import arm, mark
from defense import ground, legs, face, hand, I, SW
from support import sgrads, hair_back, star, warden_hooded as warden

OCT = ' '.join(f'{v[0]},{v[1]}' for v in ((-5, -84), (5, -84), (11, -78), (11, -68), (5, -62), (-5, -62), (-11, -68), (-11, -78)))


def ward_staff(p):
    """The current staff: wood, a gold collar and the octagonal ward crystal (his Barrier)."""
    return (f'<g transform="translate(29 22) rotate(4)"><rect x="-2" y="-62" width="4" height="74" rx="1.5" fill="url(#{p}-wood)" {SW}/>'
            f'<path d="M-6 -60Q0 -66 6 -60" stroke="url(#{p}-gold)" stroke-width="2.4" fill="none"/>'
            f'<polygon points="{OCT}" fill="url(#{p}-ward)" stroke="{I}" stroke-width="1.6"/>'
            '<path d="M-3 -79L1 -79" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g>')


def gnarled_staff(p):
    """A crooked wooden staff curling round a glowing ward orb."""
    return (f'<g transform="translate(29 22) rotate(4)">'
            f'<path d="M-2 12Q-4 -20 0 -40Q3 -52 -2 -60Q-10 -70 -4 -80Q4 -88 10 -80" stroke="{I}" stroke-width="6.6" fill="none" stroke-linecap="round"/>'
            f'<path d="M-2 12Q-4 -20 0 -40Q3 -52 -2 -60Q-10 -70 -4 -80Q4 -88 10 -80" stroke="url(#{p}-wood)" stroke-width="4" fill="none" stroke-linecap="round"/>'
            f'<circle cx="3" cy="-70" r="8.5" fill="url(#{p}-ward)" stroke="{I}" stroke-width="1.6"/><circle cx="0" cy="-73" r="2.4" fill="#fff"/>'
            '<circle cx="3" cy="-70" r="13" fill="#bff3ff" opacity=".22"/></g>')


def robe(p, stars=False, moons=False, runes=False):
    """A long blue wizard's robe with a gold hem, trimmed sleeves, and what's sewn on it."""
    s = mark('body') + legs(p, -16, 3, 13, '#2a3550', '#3b4a6e')
    s += f'<path d="M-20 0H20L28 47Q28 51 24 51H-24Q-28 51 -28 47Z" fill="url(#{p}-tun)" {SW}/>'
    s += f'<path d="M-27 44Q0 49 27 44" stroke="url(#{p}-gold)" stroke-width="2.6" fill="none"/>'
    s += f'<path d="M0 2V46" stroke="#215a9e" stroke-width="1.4" opacity=".7"/>'
    if stars:
        s += star(-14, 22, 3.6, f'url(#{p}-gold)', 1) + star(15, 34, 3, f'url(#{p}-gold)', 1) + star(10, 14, 2.4, f'url(#{p}-gold)', .9)
    if moons:
        s += f'<path d="M-16 34A6 6 0 1 0 -9 41A5 5 0 1 1 -16 34Z" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1"/>'
    if runes:
        s += ''.join(f'<path d="{d}" stroke="#bff3ff" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".9"/>'
                     for d in ('M-18 18L-14 24L-10 18', 'M12 20V28M9 24H15', 'M-6 36L-2 32L2 36L-2 40Z'))
    return s


def head(p):
    """White hair at the sides and back (the hat covers the top), the face and bushy white brows."""
    s = hair_back(p, 4)
    s += face(p, brows='#ffffff')
    s += '<path d="M-14 -19Q-8 -23 -3 -19M3 -19Q8 -23 14 -19" stroke="#ffffff" stroke-width="3.2" fill="none" stroke-linecap="round"/>'
    return s


def pointed_hat(p, lean=10, brim=34, height=78, band=True, stars=True, moon=True, tip=''):
    """A tall pointed hat whose tip flops over by `lean`, brim `brim` wide, crown `height` tall."""
    top = -28 - height
    s = f'<ellipse cx="0" cy="-27" rx="{brim}" ry="7" fill="url(#{p}-blue)" {SW}/>'
    s += (f'<path d="M-21 -30Q-16 {top*.55:.0f} {lean*.4:.0f} {top+8} Q{lean} {top} {lean+8} {top+4} '
          f'Q{lean*.6+4:.0f} {top+14} 21 -30Z" fill="url(#{p}-tun)" {SW}/>')
    s += f'<path d="M-14 -34Q-10 {top*.5:.0f} {lean*.3:.0f} {top+12}" stroke="#fff" stroke-width="2" opacity=".35" fill="none" stroke-linecap="round"/>'
    if band:
        s += f'<path d="M-21 -31Q0 -37 21 -31L20 -37Q0 -43 -20 -37Z" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.2"/>'
    if stars:
        s += star(-6, -54, 3.8, f'url(#{p}-gold)', 1) + star(8, -68, 2.8, f'url(#{p}-gold)', .9) + star(-2, -80, 2.2, f'url(#{p}-gold)', .8)
    if moon:
        s += f'<path d="M6 -50A6 6 0 1 0 13 -43A5 5 0 1 1 6 -50Z" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1"/>'
    return s + tip


def long_beard(p, tip=38, tie=False):
    """A long white beard tapering to a point, a moustache over it, in front of his arms."""
    s = (f'<path d="M-19 -9Q-22 10 -10 24Q-4 {tip-6} 0 {tip}Q4 {tip-6} 10 24Q22 10 19 -9Q12 -3 6 -5Q0 1 -6 -5Q-12 -3 -19 -9Z" fill="url(#{p}-hair)" {SW}/>'
         f'<path d="M-6 6Q-4 18 -2 {tip-8}M6 6Q4 18 2 {tip-8}" stroke="#c9ced8" stroke-width="1.2" fill="none" stroke-linecap="round"/>'
         f'<path d="M-12 -5Q-6 -9 0 -5Q6 -9 12 -5Q8 -1 0 -3Q-8 -1 -12 -5Z" fill="#ffffff" stroke="{I}" stroke-width="1.3"/>')
    if tie:
        s += f'<rect x="-5" y="{tip-14}" width="10" height="5" rx="2" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.1"/>'
    return s


def arms(p, off_item=''):
    s = mark('weapon') + arm(16, 8, 29, 22, '#2f5e98') + hand(p, 29, 22)
    s += mark('off') + arm(-16, 8, -24, 20, '#2f5e98') + hand(p, -24, 20) + off_item
    return s


def wizard_classic():
    """B: the storybook wizard: a tall starry hat flopping at the tip, a long beard, the ward staff."""
    p = 'wz1'
    s = sgrads(p, 'white') + ground(32)
    s += mark('back') + f'<path d="M-24 0Q-36 30 -32 54H32Q36 30 24 0Z" fill="#244a7a" {SW}/>'
    s += mark('weapon') + ward_staff(p)
    s += robe(p, stars=True)
    s += head(p) + pointed_hat(p)
    s += arms(p)
    s += mark('front') + long_beard(p)
    return s


def wizard_crooked():
    """C: a floppy, crooked hat, a gnarled staff round a glowing orb, a beard to his belt."""
    p = 'wz2'
    s = sgrads(p, 'white') + ground(32)
    s += mark('back') + f'<path d="M-24 0Q-36 30 -32 54H32Q36 30 24 0Z" fill="#244a7a" {SW}/>'
    s += mark('weapon') + gnarled_staff(p)
    s += robe(p)
    s += f'<rect x="-23" y="30" width="46" height="5" rx="2" fill="#6b4a2b" stroke="{I}" stroke-width="1.2"/>'
    # a floppy crown kinked over to his right, a gold bobble on the drooping tip
    s += head(p) + f'<ellipse cx="0" cy="-27" rx="36" ry="7" fill="url(#{p}-blue)" {SW}/>'
    s += (f'<path d="M-21 -30Q-14 -50 -8 -62Q-18 -64 -30 -74Q-10 -84 6 -72Q14 -52 21 -30Z" fill="url(#{p}-tun)" {SW}/>'
          f'<path d="M-12 -36Q-8 -50 -4 -60" stroke="#fff" stroke-width="2" opacity=".35" fill="none" stroke-linecap="round"/>'
          f'<circle cx="-31" cy="-75" r="4" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.2"/>')
    s += f'<path d="M-20 -36Q0 -42 20 -36" stroke="#6b4a2b" stroke-width="3" fill="none"/>'
    s += arms(p)
    s += mark('front') + long_beard(p, tip=42)
    return s


def wizard_book(p='wz3'):
    """D (the user's pick, 2026-12-21): a wide-brimmed hat with a moon, stars and a moon on his
    robe, a spellbook in his other hand. The staff is drawn with his hand, in front of the hat."""
    s = sgrads(p, 'white') + ground(32)
    s += mark('back') + f'<path d="M-24 0Q-36 30 -32 54H32Q36 30 24 0Z" fill="#244a7a" {SW}/>'
    s += robe(p, stars=True, moons=True)
    s += head(p) + pointed_hat(p, lean=6, brim=42, height=50, stars=False)
    book = (f'<g transform="translate(-30 22) rotate(-12)"><rect x="-9" y="-11" width="18" height="22" rx="2" fill="#6b2a4a" {SW}/>'
            f'<rect x="7" y="-10" width="3" height="20" fill="#f3ead2" stroke="{I}" stroke-width="1"/>'
            + star(0, 0, 4.2, f'url(#{p}-gold)', .9) + '</g>')
    s += mark('weapon') + ward_staff(p) + arm(16, 8, 29, 22, '#2f5e98') + hand(p, 29, 22)
    s += mark('off') + arm(-16, 8, -24, 20, '#2f5e98') + hand(p, -24, 20) + book
    s += mark('front') + long_beard(p, tip=34)
    return s


def wizard_crystal():
    """E: a tall hat with a ward crystal at its tip, glowing runes on his robe."""
    p = 'wz4'
    s = sgrads(p, 'white') + ground(32)
    s += mark('back') + f'<path d="M-24 0Q-36 30 -32 54H32Q36 30 24 0Z" fill="#244a7a" {SW}/>'
    s += mark('weapon') + ward_staff(p)
    s += robe(p, runes=True)
    gem = f'<g transform="translate(12 -104) scale(.55)"><polygon points="{OCT}" transform="translate(0 73)" fill="url(#{p}-ward)" stroke="{I}" stroke-width="2.6"/></g>'
    s += head(p) + pointed_hat(p, lean=4, height=74, stars=False, moon=False, tip=gem)
    s += ''.join(f'<path d="{d}" stroke="#bff3ff" stroke-width="1.6" fill="none" stroke-linecap="round"/>' for d in ('M-10 -48L-6 -56L-2 -48', 'M4 -62V-70M0 -66H8'))
    s += arms(p)
    s += mark('front') + long_beard(p)
    return s


def wizard_spectacles():
    """F: a kindly old wizard: round spectacles, a starry hat, his beard tied with a gold band."""
    p = 'wz5'
    s = sgrads(p, 'white') + ground(32)
    s += mark('back') + f'<path d="M-24 0Q-36 30 -32 54H32Q36 30 24 0Z" fill="#244a7a" {SW}/>'
    s += mark('weapon') + ward_staff(p)
    s += robe(p, stars=True)
    s += head(p)
    s += ''.join(f'<circle cx="{x}" cy="-11" r="6" fill="#ffffff" fill-opacity=".18" stroke="#c99a22" stroke-width="1.6"/>' for x in (-8, 8))
    s += '<path d="M-2 -11H2" stroke="#c99a22" stroke-width="1.6"/>'
    s += pointed_hat(p, lean=14, height=70)
    s += arms(p)
    s += mark('front') + long_beard(p, tip=44, tie=True)
    return s


LOOKS = [("A", "Current: hood and cloak", warden), ("B", "Storybook wizard: starry hat, long beard", wizard_classic),
         ("C", "Crooked hat, gnarled staff and orb", wizard_crooked), ("D", "Wide brim, spellbook, moon robe", wizard_book),
         ("E", "Ward crystal on his hat, glowing runes", wizard_crystal), ("F", "Spectacles, beard tied with gold", wizard_spectacles)]

if __name__ == '__main__':
    from celvars import softv
    syms, cells = '', ''
    CW, RH = 280, 400
    W, H = 30 + 3 * (CW + 16), 110 + 2 * (RH + 20)
    for n, (tag, blurb, fn) in enumerate(LOOKS):
        syms += f'<symbol id="u{n}" viewBox="-70 -112 140 174" overflow="visible">{softv(f"q{n}", -14, -10, "#2a2060", .26, blur=2.2)(fn())}</symbol>'
        x, y = 30 + (n % 3) * (CW + 16), 110 + (n // 3) * (RH + 20)
        cells += (f'<rect x="{x}" y="{y}" width="{CW}" height="{RH}" rx="18" fill="#1b2030" stroke="#333b52"/>'
                  f'<text x="{x+16}" y="{y+28}" font-size="16" font-weight="800" fill="#e9c25a">{tag}</text>'
                  f'<use href="#u{n}" x="{x+40}" y="{y+30}" width="200" height="250"/>'
                  f'<text x="{x+16}" y="{y+300}" font-size="13" fill="#9ecbf5">{blurb}</text>'
                  f'<use href="#u{n}" x="{x+40}" y="{y+314}" width="64" height="80"/><use href="#u{n}" x="{x+130}" y="{y+334}" width="44" height="55"/><use href="#u{n}" x="{x+200}" y="{y+352}" width="28" height="35"/>')
    html = f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#12151f}}</style></head><body>
<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg" fill="#fff" font-family="system-ui,-apple-system,sans-serif"><defs>{syms}</defs>
<rect width="{W}" height="{H}" fill="#12151f"/>
<text x="40" y="58" font-size="32" font-weight="800">Warden · wizard looks</text>
<text x="40" y="86" font-size="17" fill="#9ecbf5">A is the current design. Each also shown at 64, 44 and 28 px.</text>{cells}</svg></body></html>'''
    open('warden-looks.html', 'w').write(html)
