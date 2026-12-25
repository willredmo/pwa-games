# Five alternative looks for the Herald, same chibi family (B6 Feathered), each rallying the
# row with something different. -> herald-looks.html
from support import sgrads, fface, hair_back, bangs, dress, star, herald_banner, herald as trumpeter
from defense import I, SW, ground, legs, hand
from variants import arm, mark
from celvars import softv


def braid(p, x, y, s=1, tie='blue'):
    """A plait hanging from (x, y); s = -1 mirrors it."""
    return (f'<g transform="translate({x} {y}) scale({s} 1)">' + ''.join(
        f'<ellipse cx="{dx}" cy="{dy}" rx="{r}" ry="5" fill="url(#{p}-hair)" stroke="{I}" stroke-width="1.6" transform="rotate(18 {dx} {dy})"/>' for dx, dy, r in ((0, 0, 6), (1.5, 7.5, 5.6), (1, 15, 5.2)))
        + f'<path d="M-3 21L-5 30Q1 33 5 29L4 20Z" fill="url(#{p}-hair)" stroke="{I}" stroke-width="1.6" stroke-linejoin="round"/>'
          f'<rect x="-4" y="18.500" width="9" height="4" rx="1.500" fill="url(#{p}-{tie})" stroke="{I}" stroke-width="1.1"/></g>')


def drummer():
    """B: a drummer girl: tall shako, red plaits, a big war drum and two sticks."""
    p = 'h1'
    s = sgrads(p, 'red') + ground(32)
    s += mark('body') + legs(p, -15, 3, 12, '#2a3550', '#f4f7fb')
    s += dress(p, 'tun', '#e9c25a')
    s += ''.join(f'<path d="M-9 {y}H9" stroke="#e9c25a" stroke-width="2.2" stroke-linecap="round"/>' for y in (8, 13))
    s += hair_back(p, -2) + fface(p, '#9a3a18') + bangs(p)
    s += braid(p, -25, -3) + braid(p, 25, -3, -1)
    # shako: a tall flat-topped cap, gold plate and cords, a red pompom
    s += (f'<path d="M-21 -38L-24 -66Q0 -73 24 -66L21 -38Q0 -45 -21 -38Z" fill="url(#{p}-blue)" {SW}/>'
          f'<path d="M-24 -65Q0 -58 24 -65" stroke="#e9c25a" stroke-width="2.6" fill="none"/>'
          f'<path d="M-22 -58Q-8 -46 0 -48Q8 -46 22 -58" stroke="#ffffff" stroke-width="1.8" fill="none"/>'
          f'<path d="M-24 -37Q0 -47 24 -37Q22 -31 0 -39Q-22 -31 -24 -37Z" fill="#22284a" {SW}/>'
          + star(0, -53, 6, f'url(#{p}-gold)', 1.1) + f'<circle cy="-73" r="5.500" fill="url(#{p}-red)" {SW}/>')
    # the drum on its strap
    s += f'<path d="M-15 4L-17 24M15 4L17 24" stroke="#f4f7fb" stroke-width="3.4"/>'
    s += (f'<path d="M-21 24V43Q0 53 21 43V24Z" fill="url(#{p}-red)" {SW}/>'
          f'<path d="M-20 30L-12 45L-4 32L4 47L12 32L20 43" stroke="#ffffff" stroke-width="1.5" fill="none" stroke-linejoin="round"/>'
          f'<path d="M-21 41Q0 51 21 41V45Q0 55 -21 45Z" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.2"/>'
          f'<ellipse cy="24" rx="21" ry="6.500" fill="#f8efd8" {SW}/><ellipse cy="24" rx="21" ry="6.500" fill="none" stroke="#e9c25a" stroke-width="1.6"/>')
    def stick(x2, y2, x1, y1):
        return f'<path d="M{x1} {y1}L{x2} {y2}" stroke="{I}" stroke-width="4.6" stroke-linecap="round"/><path d="M{x1} {y1}L{x2} {y2}" stroke="#c58a4f" stroke-width="2.4" stroke-linecap="round"/><circle cx="{x2}" cy="{y2}" r="3" fill="#ffe0a8" stroke="{I}" stroke-width="1.2"/>'
    s += mark('weapon') + stick(9, 21, 34, 0) + arm(17, 8, 30, 5) + hand(p, 30, 5)
    s += mark('off') + stick(-8, 19, -34, 9) + arm(-17, 8, -29, 12) + hand(p, -29, 12)
    return s


def bard():
    """D: a travelling bard: a wide plumed hat, long auburn waves, a lute across her front."""
    p = 'h3'
    s = sgrads(p, 'brown') + ground(31)
    s += mark('back') + f'<path d="M-20 0Q-38 26 -30 50Q0 42 30 50Q38 26 20 0Z" fill="#7a2f52" {SW}/>'
    s += f'<path d="M-28 -26Q-42 6 -30 26Q-20 24 -17 8ZM28 -26Q42 6 30 26Q20 24 17 8Z" fill="url(#{p}-hair)" {SW}/>'
    s += mark('body') + legs(p, -15, 3, 12, '#4a2f1c', '#6b4a2b')
    s += dress(p, 'tun', '#e9c25a')
    s += f'<path d="M-14 3L0 16L14 3" fill="#fff6e4" stroke="{I}" stroke-width="1.4"/>'
    s += hair_back(p, 6) + fface(p, '#5e3a1c') + bangs(p)
    s += (f'<path d="M-42 -33Q-20 -48 0 -46Q24 -48 42 -36Q34 -28 0 -36Q-30 -26 -42 -33Z" fill="url(#{p}-blue)" {SW}/>'
          f'<path d="M-23 -40Q-20 -62 2 -61Q22 -60 23 -41Q0 -48 -23 -40Z" fill="url(#{p}-blue)" {SW}/>'
          f'<path d="M-23 -40Q0 -48 23 -41" stroke="#e9c25a" stroke-width="3.2" fill="none"/>'
          f'<path d="M14 -46Q20 -72 46 -70Q58 -62 54 -46Q48 -56 38 -56Q26 -56 20 -42Z" fill="#fff6e4" {SW}/><path d="M18 -45Q26 -62 46 -64" stroke="#d9b98a" stroke-width="1.3" fill="none"/>')
    # lute: neck up to her left hand side, bowl at her right hand
    s += mark('off') + (f'<g transform="translate(3 28) rotate(-62)"><rect x="-3" y="-46" width="6" height="34" rx="1.500" fill="#4a2f1c" {SW}/>'
                        f'<path d="M-4 -46L-9 -57L0 -60L4 -46Z" fill="url(#{p}-wood)" {SW}/>'
                        f'<path d="M0 -17Q17 -9 16 6Q14 19 0 19Q-14 19 -16 6Q-17 -9 0 -17Z" fill="url(#{p}-wood)" {SW}/>'
                        f'<circle cy="1" r="4.600" fill="#2a1408" stroke="#e9c25a" stroke-width="1.5"/><path d="M-6 12H6" stroke="#2a1408" stroke-width="2.400"/>'
                        '<path d="M-1.600 -50V12M1.600 -50V12" stroke="#fff6e4" stroke-width=".8"/></g>')
    s += arm(-16, 8, -28, 13) + hand(p, -28, 13)
    s += mark('weapon') + arm(17, 8, 12, 28) + hand(p, 12, 28)
    return s


def captain():
    """E: the banner captain: a winged silver helm, a breastplate, a long plait and a tall war banner."""
    p = 'h4'
    s = sgrads(p, 'blonde') + ground(32)
    s += mark('back') + f'<path d="M-20 0Q-38 28 -32 52Q0 44 32 52Q38 28 20 0Z" fill="url(#{p}-blue)" {SW}/>'
    s += mark('weapon') + (f'<g transform="translate(33 20) rotate(13)"><rect x="-2" y="-84" width="4" height="116" rx="1.500" fill="url(#{p}-wood)" {SW}/>'
                           f'<path d="M0 -98L6 -87L0 -80L-6 -87Z" fill="url(#{p}-bl)" {SW}/>'
                           f'<rect x="-5" y="-80" width="36" height="4" rx="2" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.3"/>'
                           f'<path d="M2 -76H29V-34L22 -41L15.500 -32L9 -41L2 -34Z" fill="url(#{p}-blue)" {SW}/><path d="M5 -73H26V-42" stroke="#e9c25a" stroke-width="1.6" fill="none"/>' + star(15.500, -58, 8.500, f'url(#{p}-gold)', 1.2) + '</g>')
    s += mark('body') + legs(p, -15, 3, 12, '#5d6878', '#c9d3de')
    s += dress(p, 'tun', '#e9c25a')
    s += (f'<path d="M-18 3H18Q21 18 14 29H-14Q-21 18 -18 3Z" fill="url(#{p}-plate)" {SW}/><path d="M0 4V28" stroke="#8794a6" stroke-width="1.3"/>' + star(0, 14, 5.500, f'url(#{p}-gold)', 1)
          + f'<rect x="-18" y="28" width="36" height="5" rx="2" fill="#6b4a2b" stroke="{I}" stroke-width="1.2"/>')
    s += hair_back(p, -4) + fface(p, '#b07a2a') + bangs(p) + braid(p, -24, 0, 1, 'gold')
    s += (f'<path d="M-26 -31Q-26 -58 0 -60Q26 -58 26 -31Q13 -40 0 -31Q-13 -40 -26 -31Z" fill="url(#{p}-steel)" {SW}/>'
          f'<path d="M-26 -32Q-13 -41 0 -32Q13 -41 26 -32" stroke="#e9c25a" stroke-width="2.800" fill="none"/><path d="M0 -60V-36" stroke="#8794a6" stroke-width="1.6"/>')
    wing = f'<path d="M23 -42Q28 -62 46 -72Q46 -64 42 -59Q49 -60 51 -63Q50 -54 42 -50Q47 -50 49 -52Q46 -42 34 -39Q28 -37 23 -42Z" fill="#ffffff" {SW}/><path d="M28 -45Q33 -56 41 -60M30 -42Q37 -46 42 -50" stroke="#b9c6d8" stroke-width="1.2" fill="none"/><circle cx="24.500" cy="-40" r="3.600" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.2"/>'
    s += wing + f'<g transform="scale(-1 1)">{wing}</g>'
    s += mark('weapon') + arm(17, 8, 33, 20) + hand(p, 33, 20)
    s += mark('off') + arm(-17, 8, -25, 26) + hand(p, -25, 26)
    return s


def crier():
    """F: the town crier: a tricorn, silver curls, a long blue coat, a big hand bell and a scroll."""
    p = 'h5'
    s = sgrads(p, 'silver') + ground(31)
    s += mark('body') + legs(p, -15, 3, 12, '#2a3550', '#f4f7fb')
    s += dress(p, 'tun', '#e9c25a')
    s += (f'<path d="M-8 2H8L10 46H-10Z" fill="url(#{p}-cloth)" stroke="{I}" stroke-width="1.3"/>'
          f'<path d="M-8 2L-14 14L-9 22M8 2L14 14L9 22" stroke="#e9c25a" stroke-width="2.200" fill="none"/>'
          + ''.join(f'<circle cx="{x}" cy="{y}" r="1.900" fill="url(#{p}-gold)" stroke="{I}" stroke-width=".9"/>' for x in (-13, 13) for y in (26, 33, 40))
          + f'<path d="M-7 3Q0 0 7 3L5 10Q8 15 3 18Q0 14 -3 18Q-8 15 -5 10Z" fill="#ffffff" stroke="{I}" stroke-width="1.3"/>')
    s += hair_back(p, -10) + fface(p, '#8a7ab0') + bangs(p)
    s += ''.join(f'<circle cx="{x}" cy="{y}" r="6.200" fill="url(#{p}-hair)" stroke="{I}" stroke-width="1.6"/><path d="M{x-2.500} {y}Q{x} {y-3} {x+2.500} {y}" stroke="#8a7ab0" stroke-width="1.1" fill="none"/>' for x in (-28, 28) for y in (-14, -4, 6))
    s += (f'<path d="M-21 -40Q-18 -62 0 -62Q18 -62 21 -40Z" fill="#26305a" {SW}/>'
          f'<path d="M-43 -44Q-34 -58 0 -42Q34 -58 43 -44Q26 -34 0 -31Q-26 -34 -43 -44Z" fill="#26305a" {SW}/>'
          f'<path d="M-40 -44Q-32 -53 0 -38Q32 -53 40 -44" stroke="#e9c25a" stroke-width="2.400" fill="none"/>'
          f'<circle cx="19" cy="-45" r="6" fill="url(#{p}-red)" stroke="{I}" stroke-width="1.400"/><circle cx="19" cy="-45" r="2.400" fill="url(#{p}-gold)"/>')
    # hand bell raised, ringing
    s += mark('weapon') + arm(16, 8, 34, 6) + (f'<g transform="translate(34 6) rotate(24)"><rect x="-2.600" y="-17" width="5.200" height="22" rx="2.500" fill="url(#{p}-wood)" {SW}/>'
                           f'<circle cy="-42" r="4" fill="#6b3a0c" stroke="{I}" stroke-width="1.400"/>'
                           f'<path d="M-5 -18Q-7 -30 -14 -38Q0 -44 14 -38Q7 -30 5 -18Q0 -14 -5 -18Z" fill="url(#{p}-gold)" {SW}/><path d="M-13 -37Q0 -42 13 -37" stroke="#fff6cf" stroke-width="1.600" fill="none"/></g>') + hand(p, 34, 6)
    s += '<path d="M42 -44Q50 -44 54 -38M32 -44Q30 -50 34 -55M56 -20Q61 -22 62 -28" stroke="#ffe58a" stroke-width="2" fill="none" stroke-linecap="round"/>'
    # proclamation
    s += mark('off') + (f'<g transform="translate(-27 27) rotate(-8)"><path d="M-10 -12H10V17H-10Z" fill="#fff3d6" {SW}/><path d="M-6 -5H6M-6 0H6M-6 5H3" stroke="#8a6440" stroke-width="1.400"/>'
                        f'<circle cx="4" cy="11" r="3" fill="url(#{p}-red)" stroke="{I}" stroke-width="1"/><rect x="-12.500" y="-15" width="25" height="5.500" rx="2.700" fill="#f3dfb0" {SW}/><rect x="-12.500" y="14.500" width="25" height="5.500" rx="2.700" fill="#f3dfb0" {SW}/></g>')
    s += arm(-16, 8, -26, 15) + hand(p, -26, 15)
    return s


LOOKS = [("A", "First Herald", "Star banner and war horn", herald_banner), ("B", "Drummer", "War drum, tall shako, red plaits", drummer),
         ("C", "Trumpeter (chosen)", "Long gold trumpet with a banner, beret, red cape", trumpeter), ("D", "Bard", "Lute, wide plumed hat, long waves", bard),
         ("E", "Banner captain", "Winged helm, breastplate, tall war banner", captain), ("F", "Town crier", "Hand bell and scroll, tricorn, silver curls", crier)]

if __name__ == '__main__':
    syms, cells = '', ''
    CW, RH = 340, 470
    W, H = 30 + 3 * (CW + 16) + 14, 30 + 2 * (RH + 18)
    for n, (tag, name, blurb, fn) in enumerate(LOOKS):
        syms += f'<symbol id="u{n}" viewBox="-66 -84 132 146" overflow="visible">{softv(f"q{n}", -14, -10, "#2a2060", .26, blur=2.2)(fn())}</symbol>'
        x, y = 30 + (n % 3) * (CW + 16), 24 + (n // 3) * (RH + 18)
        cells += (f'<rect x="{x}" y="{y}" width="{CW}" height="{RH}" rx="18" fill="#2a2242" stroke="#4a3d72"/>'
                  f'<use href="#u{n}" x="{x+36}" y="{y+26}" width="268" height="296"/>'
                  f'<text x="{x+18}" y="{y+38}" font-size="24" font-weight="800" fill="#ffc24a">{tag}</text>'
                  f'<text x="{x+18}" y="{y+360}" font-size="21" font-weight="800">{name}</text>'
                  f'<text x="{x+18}" y="{y+382}" font-size="13" fill="#c3b8d6">{blurb}</text>'
                  f'<use href="#u{n}" x="{x+18}" y="{y+392}" width="64" height="71"/><use href="#u{n}" x="{x+100}" y="{y+410}" width="44" height="49"/><use href="#u{n}" x="{x+160}" y="{y+424}" width="30" height="33"/>')
    open('herald-looks.html', 'w').write(f'''<!doctype html><html><head><meta charset="utf-8"><title>Herald looks</title><style>body{{margin:0;background:#171229}}svg{{display:block;width:100%;height:auto;max-width:{W}px;margin:auto}}</style></head><body>
<svg viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg" fill="#fff" font-family="'Avenir Next',system-ui,sans-serif"><defs>{syms}</defs>{cells}</svg></body></html>''')
    # The game's own material grain (src/board/texture.ts) over the lot.
    import subprocess
    js = ("import{textured}from'../../src/board/texture';import{readFileSync as r,writeFileSync as w}from'fs';"
          "w('herald-looks.html',textured(r('herald-looks.html','utf8')))")
    out = subprocess.run(['npx', 'esbuild', '--bundle', '--platform=node', '--loader=ts'], input=js, capture_output=True, text=True)
    print(out.stderr[-400:], subprocess.run(['node', '-e', out.stdout], capture_output=True, text=True).stderr[-400:])
