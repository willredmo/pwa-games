# Other looks for the Hoarder and the Golden golem (the user asked for more, 2026-12-21).
# Same family, rig marks and B6 shading as trade.py. -> trade-looks.html / trade-looks.png
from variants import arm, mark
from celvars import softv
from defense import I, SW, ground, legs, face, hand, rivets
from support import fface, hair_back, bangs, dress, star
from trade import tgrads, coin
from trade import golden_golem_bars as golden_golem
from trade import hoarder_coin_eyes as hoarder


def gold_eyes(p):
    """The family's eyes with gold coins shining in them (the Hoarder's look)."""
    s = ''
    for x in (-8, 8):
        s += f'<ellipse cx="{x}" cy="-11" rx="3.7" ry="4.8" fill="{I}"/><circle cx="{x}" cy="-10.2" r="2.5" fill="url(#{p}-gold)" stroke="#a87a12" stroke-width=".5"/>'
        s += f'<circle cx="{x+1.3}" cy="-13" r="1.3" fill="#fff"/><circle cx="{x-1}" cy="-9.6" r=".6" fill="#fff" opacity=".9"/>'
    return s


def smug(p, brow='#5e3a1c'):
    return (f'<path d="M-12.5 -20Q-8 -23 -4 -19.5M4 -18Q8 -19 12.5 -17.6" stroke="{brow}" stroke-width="1.5" fill="none" stroke-linecap="round"/>'
            f'<path d="M-5 -4.4Q0 -0.6 5.4 -4.8" stroke="{I}" stroke-width="1.4" fill="none" stroke-linecap="round"/>'
            f'<path d="M0.6 -2.9L3.2 -3.6L3 -1.9L0.9 -1.5Z" fill="url(#{p}-gold)" stroke="{I}" stroke-width=".5"/>')


def plain_face(p, brows='transparent'):
    """The family face, its own eyes and mouth covered so a look can draw its own."""
    return face(p, brows=brows)


# ------------------------------------------------------------- Hoarder B ----
def hoarder_squirrel():
    """A squirrel hood and a huge bushy tail, cheeks stuffed round, hugging a giant coin."""
    p = 'h2'
    s = tgrads(p, 'brown') + ground(32)
    s += mark('back') + f'<path d="M-12 36Q-46 40 -44 4Q-42 -28 -18 -40Q-30 -16 -24 6Q-18 22 -6 28Z" fill="#c8743a" {SW}/>'
    s += '<path d="M-36 -8Q-38 10 -28 22M-30 -24Q-34 -10 -32 0" stroke="#f2c08a" stroke-width="2" fill="none" stroke-linecap="round"/>'
    s += mark('body') + legs(p, -15, 3, 12, '#5e3a1c', '#7a5a3a')
    s += f'<path d="M-19 4H19L23 44Q23 47 20 47H-20Q-23 47 -23 44Z" fill="url(#{p}-tun)" {SW}/>'
    s += f'<path d="M-10 8H10L12 40H-12Z" fill="#f2d8b0" {SW}/>'
    # hood with round ears, the face in its opening, cheeks puffed out with coins
    s += f'<circle cy="-24" r="30" fill="#c8743a" {SW}/>'
    s += ''.join(f'<circle cx="{x}" cy="-50" r="8" fill="#c8743a" {SW}/><circle cx="{x}" cy="-50" r="4" fill="#f2b8a0"/>' for x in (-18, 18))
    s += plain_face(p) + gold_eyes(p)
    s += ''.join(f'<circle cx="{x}" cy="-5" r="6" fill="url(#{p}-face)" stroke="{I}" stroke-width="1.2"/><ellipse cx="{x}" cy="-5" rx="3" ry="1.8" fill="#f28b8b" opacity=".6"/>' for x in (-14, 14))
    s += f'<path d="M-2.5 -3.4Q0 -1.6 2.5 -3.4" stroke="{I}" stroke-width="1.3" fill="none" stroke-linecap="round"/><rect x="-1.6" y="-3" width="3.2" height="2.2" rx=".6" fill="#fff" stroke="{I}" stroke-width=".5"/>'
    s += f'<path d="M-12.5 -19Q-8 -21.5 -4 -18.5M4 -18.5Q8 -21.5 12.5 -19" stroke="#5e3a1c" stroke-width="1.4" fill="none" stroke-linecap="round"/>'
    s += mark('weapon') + coin(p, 10, 24, 14) + f'<text x="10" y="29" text-anchor="middle" font-size="13" font-weight="900" fill="#a87a12" font-family="Georgia,serif">G</text>' + arm(15, 8, 24, 20) + hand(p, 24, 20)
    s += mark('off') + arm(-15, 8, -3, 26) + hand(p, -3, 26)
    return s


# ------------------------------------------------------------- Hoarder C ----
def hoarder_king():
    """A little king sitting on his heap of gold: a crown slipping sideways, an ermine cape, a
    golden goblet in one hand and a coin held up in the other."""
    p = 'h3'
    s = tgrads(p, 'blonde') + ground(40)
    s += mark('back') + f'<path d="M-20 0Q-34 28 -30 44L30 44Q34 28 20 0Z" fill="#b8302a" {SW}/>'
    s += mark('body') + legs(p, -15, 3, 12, '#2a3550', '#3b4a6e')
    s += f'<path d="M-18 4H18L21 40Q21 43 18 43H-18Q-21 43 -21 40Z" fill="url(#{p}-tun)" {SW}/>'
    s += f'<path d="M-20 4Q0 12 20 4L18 12Q0 18 -18 12Z" fill="#fff" {SW}/>' + ''.join(f'<circle cx="{x}" cy="10" r="1" fill="{I}"/>' for x in (-12, -4, 4, 12))
    # the heap he sits on
    s += ''.join(coin(p, x, y, r) for x, y, r in ((-34, 52, 6), (-22, 50, 7), (-8, 52, 6.5), (6, 50, 7), (20, 52, 6.5), (33, 51, 6), (-28, 44, 6), (-14, 44, 6.5), (14, 44, 6.5), (27, 44, 6), (0, 46, 6)))
    s += f'<path d="M-30 47l4 -6l4 6z" fill="#e0457f" stroke="{I}" stroke-width=".8"/><path d="M24 39l4 -6l4 6z" fill="#3ec46a" stroke="{I}" stroke-width=".8"/>'
    s += hair_back(p, -6) + plain_face(p) + gold_eyes(p) + smug(p, '#b07a2a') + bangs(p)
    s += f'<g transform="rotate(14 0 -44)"><path d="M-16 -40L-18 -56L-9 -48L0 -60L9 -48L18 -56L16 -40Z" fill="url(#{p}-gold)" {SW}/>'
    s += ''.join(f'<circle cx="{x}" cy="-44" r="2" fill="{c}" stroke="{I}" stroke-width=".6"/>' for x, c in ((-9, '#e0457f'), (0, '#2aa7d6'), (9, '#3ec46a'))) + '</g>'
    s += mark('weapon') + (f'<g transform="translate(30 16)"><path d="M-7 -14H7Q7 -2 0 0Q-7 -2 -7 -14Z" fill="url(#{p}-gold)" {SW}/><rect x="-1.5" y="0" width="3" height="8" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1"/>'
                           f'<ellipse cy="9" rx="6" ry="2" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1"/><circle cx="0" cy="-8" r="2" fill="#e0457f" stroke="{I}" stroke-width=".7"/></g>'
                           + arm(15, 8, 29, 22) + hand(p, 29, 22))
    s += mark('off') + coin(p, -29, -2, 6) + arm(-15, 8, -27, 8) + hand(p, -27, 8)
    return s


# ------------------------------------------------------------- Hoarder D ----
def hoarder_pirate():
    """A pirate with his loot: a tricorn with a gold trim, a red bandana, a striped shirt under a
    blue coat, a treasure chest hoisted on his shoulder and a coin in his other hand."""
    p = 'h4'
    s = tgrads(p, 'brown') + ground(32)
    s += mark('body') + legs(p, -15, 3, 12, '#3b2a1a', '#5e3a1c')
    s += f'<path d="M-19 2H19L22 44Q22 47 19 47H-19Q-22 47 -22 44Z" fill="url(#{p}-tun)" {SW}/>'
    s += f'<path d="M-8 2H8L7 30H-7Z" fill="#fff" stroke="{I}" stroke-width="1.2"/>' + ''.join(f'<path d="M-7.6 {y}H7.6" stroke="#c9443a" stroke-width="1.8"/>' for y in (7, 13, 19, 25))
    s += f'<rect x="-21" y="30" width="42" height="5" fill="#3e2a18" stroke="{I}" stroke-width="1.2"/><rect x="-4" y="29" width="8" height="7" rx="1" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1"/>'
    s += plain_face(p) + gold_eyes(p) + smug(p)
    s += f'<path d="M-22 -18Q-24 -40 0 -42Q24 -40 22 -18Q16 -26 0 -27Q-16 -26 -22 -18Z" fill="url(#{p}-red)" {SW}/>' + ''.join(f'<circle cx="{x}" cy="{y}" r="1.4" fill="#fff" opacity=".8"/>' for x, y in ((-10, -34), (4, -36), (14, -30)))
    s += f'<path d="M-34 -34Q-20 -38 0 -36Q20 -38 34 -34Q24 -48 0 -60Q-24 -48 -34 -34Z" fill="#26201c" {SW}/>'
    s += f'<path d="M-34 -34Q-20 -38 0 -36Q20 -38 34 -34" stroke="url(#{p}-gold)" stroke-width="2.4" fill="none"/>' + coin(p, 0, -44, 4.4)
    # the chest on his shoulder
    s += mark('weapon') + (f'<g transform="translate(22 -14) rotate(-8)"><rect x="-14" y="-6" width="28" height="15" rx="2" fill="url(#{p}-wood)" {SW}/>'
                           f'<path d="M-14 -6Q-14 -15 0 -15Q14 -15 14 -6Z" fill="url(#{p}-wood)" {SW}/>' + coin(p, -5, -15, 3) + coin(p, 4, -16, 3)
                           + f'<rect x="-14" y="-7" width="28" height="3" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1"/><rect x="-3" y="-3" width="6" height="7" rx="1.4" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1"/></g>'
                           + arm(15, 8, 30, -4) + hand(p, 30, -4))
    s += mark('off') + coin(p, -30, 16, 5.5) + arm(-15, 8, -27, 20) + hand(p, -27, 20)
    return s


# ------------------------------------------------------------- Hoarder E ----
def hoarder_miser():
    """An old miser up late counting: a drooping nightcap, grey tufts, a patched robe, a candle
    in one hand and a bulging money bag clutched close in the other."""
    p = 'h5'
    s = tgrads(p, 'white') + ground(30)
    s += mark('body') + legs(p, -15, 3, 12, '#3b4a6e', '#2a3550')
    s += f'<path d="M-20 2H20L25 46Q25 49 22 49H-22Q-25 49 -25 46Z" fill="url(#{p}-tun)" {SW}/>'
    s += f'<rect x="-14" y="26" width="9" height="9" fill="#a8703f" stroke="{I}" stroke-width="1"/><path d="M-14 26l9 9M-5 26l-9 9" stroke="#5e3a1c" stroke-width=".6"/>'
    s += f'<path d="M-24 -22Q-30 -16 -26 -8L-20 -14ZM24 -22Q30 -16 26 -8L20 -14Z" fill="url(#{p}-hair)" {SW}/>'
    s += plain_face(p) + gold_eyes(p) + smug(p, '#9a9aa6')
    s += f'<path d="M-24 -20Q-24 -48 4 -48Q26 -46 30 -26Q40 -18 46 -4Q36 -10 30 -16Q26 -22 22 -22Z" fill="#9fb2d8" {SW}/>'
    s += f'<path d="M-24 -22Q0 -16 24 -22L24 -18Q0 -12 -24 -18Z" fill="#fff" {SW}/><circle cx="46" cy="-4" r="5" fill="#fff" {SW}/>'
    s += mark('weapon') + (f'<path d="M14 16Q6 28 12 40Q20 46 30 42Q38 32 30 18Z" fill="#c9b48a" {SW}/><path d="M16 18Q22 22 28 18" stroke="#8a7650" stroke-width="1.4" fill="none"/>'
                           + coin(p, 21, 31, 5) + arm(15, 8, 22, 18) + hand(p, 22, 18))
    s += mark('off') + (f'<rect x="-34" y="0" width="8" height="16" rx="1.5" fill="#fff8e6" {SW}/><path d="M-30 0V-4" stroke="{I}" stroke-width="1.2"/>'
                        f'<path d="M-30 -14Q-26 -8 -30 -4Q-34 -8 -30 -14Z" fill="url(#{p}-ember)" stroke="#f08a1a" stroke-width=".8"/>'
                        f'<ellipse cx="-30" cy="17" rx="9" ry="3" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.2"/>' + arm(-15, 8, -30, 16) + hand(p, -30, 16))
    return s


# ---------------------------------------------------------------- Golems ----
def ggrads(p):
    return tgrads(p, 'white')


def g_eyes(p, y=-27, gap=9):
    return ''.join(f'<ellipse cx="{x}" cy="{y}" rx="4.6" ry="3.6" fill="url(#{p}-sapph)" stroke="{I}" stroke-width="1.2"/><circle cx="{x+1.4}" cy="{y-1.2}" r="1.2" fill="#fff"/>' for x in (-gap, gap))


def golem_coins():
    """Stacked gold coins for a body, a giant coin for a face, coin-stack arms."""
    p = 'g2'
    s = ggrads(p) + ground(34)
    s += mark('body') + legs(p, -18, 4, 14, '#d9a441', '#a8700c')
    for i, (w, y) in enumerate(((30, 38), (32, 28), (33, 18), (31, 8), (28, -2))):
        s += f'<path d="M{-w} {y}V{y+6}Q0 {y+13} {w} {y+6}V{y}Z" fill="#c9941e" {SW}/><ellipse cy="{y}" rx="{w}" ry="6" fill="url(#{p}-aurum)" {SW}/>'
        s += ''.join(f'<path d="M{x} {y+2}V{y+8}" stroke="#8a6410" stroke-width=".8" opacity=".6"/>' for x in range(-w + 6, w - 3, 6))
    s += f'<path d="M-6 -2L0 -7L6 -2L0 3Z" fill="url(#{p}-sapph)" stroke="{I}" stroke-width="1"/>'
    s += f'<circle cy="-30" r="24" fill="url(#{p}-aurum)" stroke="{I}" stroke-width="1.8"/><circle cy="-30" r="19" fill="none" stroke="#a8700c" stroke-width="1.4"/>'
    s += ''.join(f'<circle cx="{20*__import__("math").cos(a/6*3.1416):.1f}" cy="{-30 + 20*__import__("math").sin(a/6*3.1416):.1f}" r=".9" fill="#a8700c"/>' for a in range(12))
    s += '<path d="M-14 -46Q-4 -52 8 -50" stroke="#fff" stroke-width="2" opacity=".7" fill="none" stroke-linecap="round"/>'
    s += g_eyes(p, -32, 8) + f'<path d="M-5 -21Q0 -18 5 -21" stroke="{I}" stroke-width="1.5" fill="none" stroke-linecap="round"/>'
    def stack(x0, y0, x1, y1):
        out = ''
        for k in range(4):
            t = k / 3
            x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            out += f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="6" ry="4" fill="url(#{p}-aurum)" stroke="{I}" stroke-width="1.3"/>'
        return out
    s += mark('weapon') + stack(30, 2, 38, 24) + coin(p, 38, 26, 8)
    s += mark('off') + stack(-30, 2, -38, 24) + coin(p, -38, 26, 8)
    return s


def golem_ingot():
    """Gold bars: an ingot for a body and a smaller one for a head, bevelled tops, a blue gem stamp."""
    p = 'g3'
    s = ggrads(p) + ground(36)
    s += mark('body') + legs(p, -18, 4, 14, '#d9a441', '#a8700c')
    s += f'<path d="M-34 44L-28 -6H28L34 44Z" fill="url(#{p}-aurum)" {SW}/><path d="M-28 -6L-22 -14H22L28 -6Z" fill="#ffe9a0" {SW}/>'
    s += '<path d="M-24 0L-29 38" stroke="#fff" stroke-width="2.4" opacity=".6" stroke-linecap="round"/>'
    s += f'<rect x="-9" y="10" width="18" height="18" rx="2" fill="#c9941e" {SW}/><path d="M0 12L7 19L0 26L-7 19Z" fill="url(#{p}-sapph)" stroke="{I}" stroke-width="1"/>'
    s += f'<path d="M-22 -14L-18 -50H18L22 -14Z" fill="url(#{p}-aurum)" {SW}/><path d="M-18 -50L-13 -57H13L18 -50Z" fill="#ffe9a0" {SW}/>'
    s += '<path d="M-14 -46L-17 -20" stroke="#fff" stroke-width="2" opacity=".6" stroke-linecap="round"/>'
    s += f'<path d="M-15 -36H-3M3 -36H15" stroke="#a8700c" stroke-width="3" stroke-linecap="round"/>' + g_eyes(p, -30, 8)
    s += f'<path d="M-5 -20H5" stroke="{I}" stroke-width="1.6" stroke-linecap="round"/>'
    def bar(x, y):
        return f'<path d="M{x-8} {y+7}L{x-6} {y-5}H{x+6}L{x+8} {y+7}Z" fill="url(#{p}-aurum)" {SW}/><path d="M{x-6} {y-5}L{x-4} {y-8}H{x+4}L{x+6} {y-5}Z" fill="#ffe9a0" stroke="{I}" stroke-width="1.2"/>'
    s += mark('weapon') + arm(28, 4, 38, 20, '#d9a441') + bar(38, 24)
    s += mark('off') + arm(-28, 4, -38, 20, '#d9a441') + bar(-38, 24)
    return s


def golem_treasure():
    """A heap of treasure come to life: a body of coins and coloured gems, a gold dome head with a
    little crown, and a big blue gem at its heart."""
    p = 'g4'
    s = ggrads(p) + ground(38)
    s += mark('body') + legs(p, -18, 4, 14, '#d9a441', '#a8700c')
    s += f'<path d="M-34 44Q-40 10 -26 -6Q0 -16 26 -6Q40 10 34 44Z" fill="url(#{p}-aurum)" {SW}/>'
    for x, y, r in ((-24, 36, 5.5), (-12, 40, 5.5), (2, 38, 5.5), (16, 40, 5.5), (27, 34, 5), (-27, 20, 5), (26, 18, 5), (-20, 4, 5), (20, 2, 5), (-6, 0, 4.5), (8, 4, 4.5)):
        s += coin(p, x, y, r)
    s += ''.join(f'<path d="M{x} {y-5}L{x+4} {y}L{x} {y+5}L{x-4} {y}Z" fill="{c}" stroke="{I}" stroke-width=".9"/>' for x, y, c in ((-14, 26, '#e0457f'), (14, 28, '#3ec46a'), (-2, 44, '#b06ef0'), (24, 44, '#e0457f')))
    s += f'<circle cx="0" cy="20" r="9" fill="#c9941e" {SW}/><path d="M0 12L7 18L5 27H-5L-7 18Z" fill="url(#{p}-sapph)" stroke="{I}" stroke-width="1.2"/>'
    s += f'<path d="M-22 -10Q-26 -52 0 -54Q26 -52 22 -10Z" fill="url(#{p}-aurum)" {SW}/>'
    s += '<path d="M-14 -46Q-4 -51 8 -49" stroke="#fff" stroke-width="2" opacity=".7" fill="none" stroke-linecap="round"/>'
    s += g_eyes(p, -30, 8) + f'<path d="M-5 -20Q0 -17 5 -20" stroke="{I}" stroke-width="1.5" fill="none" stroke-linecap="round"/>'
    s += f'<path d="M-12 -50L-14 -62L-6 -56L0 -66L6 -56L14 -62L12 -50Z" fill="url(#{p}-gold)" {SW}/><circle cx="0" cy="-56" r="2" fill="#e0457f" stroke="{I}" stroke-width=".6"/>'
    def fist(x, y):
        return f'<circle cx="{x}" cy="{y}" r="8.5" fill="url(#{p}-aurum)" {SW}/>' + coin(p, x - 2, y - 2, 3.4)
    s += mark('weapon') + arm(28, 4, 38, 22, '#d9a441') + fist(38, 25)
    s += mark('off') + arm(-28, 4, -38, 22, '#d9a441') + fist(-38, 25)
    return s


def golem_idol():
    """A chubby golden idol: a round gilded statue with a big belly, a calm carved smile, a little
    topknot, engraved dots, and a blue gem set in its forehead."""
    p = 'g5'
    s = ggrads(p) + ground(36)
    s += mark('body') + legs(p, -18, 4, 14, '#d9a441', '#a8700c')
    s += f'<ellipse cy="22" rx="34" ry="26" fill="url(#{p}-aurum)" {SW}/>'
    s += '<path d="M-24 8Q-14 0 -2 0" stroke="#fff" stroke-width="2.4" opacity=".65" fill="none" stroke-linecap="round"/>'
    s += f'<circle cx="0" cy="26" r="3" fill="none" stroke="#a8700c" stroke-width="1.4"/>'
    s += ''.join(f'<circle cx="{x}" cy="{y}" r="1.2" fill="#a8700c"/>' for x, y in ((-22, 34), (-14, 40), (-4, 43), (6, 43), (16, 40), (24, 34)))
    s += f'<circle cy="-28" r="24" fill="url(#{p}-aurum)" {SW}/><circle cy="-56" r="7" fill="url(#{p}-aurum)" {SW}/>'
    s += ''.join(f'<ellipse cx="{x}" cy="-28" rx="5" ry="9" fill="url(#{p}-aurum)" {SW}/>' for x in (-24, 24))   # long ears
    s += '<path d="M-14 -44Q-4 -49 8 -47" stroke="#fff" stroke-width="2" opacity=".7" fill="none" stroke-linecap="round"/>'
    s += f'<path d="M-14 -26Q-9 -23 -4 -26M4 -26Q9 -23 14 -26" stroke="#7a5208" stroke-width="2" fill="none" stroke-linecap="round"/>'
    s += f'<path d="M-6 -14Q0 -9 6 -14" stroke="#7a5208" stroke-width="1.8" fill="none" stroke-linecap="round"/>'
    s += f'<path d="M0 -44L4 -38L0 -32L-4 -38Z" fill="url(#{p}-sapph)" stroke="{I}" stroke-width="1.1"/>'
    def fist(x, y):
        return f'<circle cx="{x}" cy="{y}" r="8" fill="url(#{p}-aurum)" {SW}/>'
    s += mark('weapon') + arm(26, 10, 36, 22, '#d9a441') + fist(36, 24)
    s += mark('off') + arm(-26, 10, -36, 22, '#d9a441') + fist(-36, 24)
    return s



# ------------------------------------------------------ Hoarder, round 2 ----
def hoarder_dragon():
    """A kid in a dragon onesie sitting on his hoard: a hood with little horns and a snout, a
    spiky tail curled round the coins, wings on his back, hugging a gold coin."""
    p = 'h6'
    s = tgrads(p, 'brown') + ground(40)
    s += mark('back') + f'<path d="M-14 4Q-40 -20 -44 6Q-36 0 -32 8Q-30 -2 -20 12Z" fill="#3ec46a" {SW}/><path d="M14 4Q40 -20 44 6Q36 0 32 8Q30 -2 20 12Z" fill="#3ec46a" {SW}/>'
    s += f'<path d="M18 40Q44 40 44 24Q42 12 34 16Q38 26 26 32Z" fill="#3ec46a" {SW}/><path d="M42 14l4 -6l2 7z" fill="#ffe27a" stroke="{I}" stroke-width=".8"/>'
    s += mark('body') + legs(p, -15, 3, 12, '#2c9a52', '#3ec46a')
    s += f'<path d="M-19 4H19L22 42Q22 45 19 45H-19Q-22 45 -22 42Z" fill="#3ec46a" {SW}/><path d="M-10 8H10L11 40H-11Z" fill="#fff3c4" {SW}/>'
    s += ''.join(f'<path d="M-10 {y}H10" stroke="#e8c66a" stroke-width="1"/>' for y in (16, 24, 32))
    s += ''.join(coin(p, x, y, r) for x, y, r in ((-34, 52, 6), (-22, 50, 7), (-8, 52, 6.5), (6, 50, 7), (20, 52, 6.5), (33, 51, 6), (-28, 44, 6), (27, 44, 6)))
    s += f'<circle cy="-24" r="30" fill="#3ec46a" {SW}/>'
    s += ''.join(f'<path d="M{x} -50L{x+4*d} -64L{x+8*d} -48Z" fill="#fff3c4" {SW}/>' for x, d in ((-14, -1), (14, 1)))
    s += ''.join(f'<path d="M{x} -54l3 -6l3 6z" fill="#ffe27a" stroke="{I}" stroke-width=".8"/>' for x in (-3,))
    s += plain_face(p) + gold_eyes(p) + smug(p)
    s += mark('weapon') + coin(p, 10, 24, 12) + arm(15, 8, 22, 20) + hand(p, 22, 20)
    s += mark('off') + arm(-15, 8, -2, 26) + hand(p, -2, 26)
    return s


def hoarder_magpie():
    """A magpie hood with a little beak and a white-and-black cape, a string of shiny trinkets
    (a ring, a key, coins, a gem) held up proudly, and a sack of more."""
    p = 'h7'
    s = tgrads(p, 'brown') + ground(32)
    s += mark('back') + f'<path d="M-18 2Q-36 24 -30 48L-16 46ZM18 2Q36 24 30 48L16 46Z" fill="#1f2536" {SW}/>'
    s += mark('body') + legs(p, -15, 3, 12, '#2a3550', '#3b4a6e')
    s += f'<path d="M-19 4H19L22 44Q22 47 19 47H-19Q-22 47 -22 44Z" fill="url(#{p}-tun)" {SW}/>'
    s += f'<path d="M-16 4Q0 16 16 4L14 14Q0 22 -14 14Z" fill="#fff" {SW}/>'
    s += f'<circle cy="-24" r="30" fill="#1f2536" {SW}/><path d="M-20 -46Q0 -56 20 -46Q10 -50 0 -50Z" fill="#3a5fb0" opacity=".6"/>'
    s += f'<path d="M-6 -50L0 -64L6 -50Z" fill="#1f2536" {SW}/>'
    s += plain_face(p) + gold_eyes(p) + smug(p)
    s += f'<path d="M-4 -46L0 -40L4 -46Z" fill="#ffb02e" stroke="{I}" stroke-width="1"/>'   # beak on the hood brow
    s += mark('weapon') + (f'<path d="M30 -10Q34 6 30 18" stroke="#c9a46a" stroke-width="1.2" fill="none"/>'
                           + coin(p, 31, -6, 3.6) + f'<circle cx="33" cy="1" r="3.2" fill="none" stroke="url(#{p}-gold)" stroke-width="1.8"/>'
                           + f'<path d="M30 6l3 4l-3 4l-3 -4z" fill="#e0457f" stroke="{I}" stroke-width=".8"/>' + coin(p, 31, 16, 3.2)
                           + arm(15, 8, 30, -12) + hand(p, 30, -12))
    s += mark('off') + (f'<path d="M-36 14Q-42 28 -36 38Q-28 42 -22 36Q-20 24 -26 14Z" fill="#c9b48a" {SW}/>' + coin(p, -30, 14, 3.4)
                        + arm(-15, 8, -27, 16) + hand(p, -27, 16))
    return s


def hoarder_in_chest():
    """Peeking out of his own treasure chest: the lid thrown open behind him, coins on his head
    and spilling over the sides, both arms hugging the rim."""
    p = 'h8'
    s = tgrads(p, 'brown') + ground(40)
    s += mark('back') + f'<path d="M-34 6L-30 -22Q0 -32 30 -22L34 6Z" fill="url(#{p}-wood)" {SW}/><path d="M-32 -6H32" stroke="url(#{p}-gold)" stroke-width="3"/>'
    s += mark('body') + legs(p, -15, 3, 12, '#2a3550', '#3b4a6e')
    s += f'<path d="M-19 4H19L21 30H-21Z" fill="url(#{p}-tun)" {SW}/>'
    s += plain_face(p) + gold_eyes(p) + smug(p)
    s += f'<path d="M-24 -18Q-26 -48 0 -50Q26 -48 24 -18Q16 -30 0 -32Q-16 -30 -24 -18Z" fill="url(#{p}-hair)" {SW}/>'
    s += ''.join(coin(p, x, y, r) for x, y, r in ((-8, -48, 5), (4, -52, 5.5), (14, -46, 4.5)))
    # the chest's front over his body
    s += f'<rect x="-36" y="14" width="72" height="34" rx="3" fill="url(#{p}-wood)" {SW}/>'
    s += f'<rect x="-36" y="14" width="72" height="5" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.2"/>'
    s += ''.join(f'<path d="M{x} 14V48" stroke="url(#{p}-gold)" stroke-width="4"/>' for x in (-22, 22))
    s += f'<rect x="-6" y="24" width="12" height="13" rx="2" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.1"/><circle cy="29" r="1.8" fill="{I}"/>'
    s += ''.join(coin(p, x, y, r) for x, y, r in ((-30, 12, 4.5), (-20, 10, 5), (30, 12, 4.5), (38, 22, 4), (-38, 30, 4)))
    s += mark('weapon') + arm(15, 8, 28, 14) + hand(p, 28, 14)
    s += mark('off') + arm(-15, 8, -28, 14) + hand(p, -28, 14)
    return s


def hoarder_piggy():
    """A pink pig hood with a snout and floppy ears, hugging a big piggy bank with a coin
    going into its slot."""
    p = 'h9'
    s = tgrads(p, 'brown') + ground(32)
    s += mark('body') + legs(p, -15, 3, 12, '#2a3550', '#3b4a6e')
    s += f'<path d="M-19 4H19L22 44Q22 47 19 47H-19Q-22 47 -22 44Z" fill="url(#{p}-tun)" {SW}/>'
    s += f'<circle cy="-24" r="30" fill="#ffb3c6" {SW}/>'
    s += ''.join(f'<path d="M{x} -44Q{x+8*d} -60 {x+16*d} -42Q{x+8*d} -44 {x} -40Z" fill="#ff9ab4" {SW}/>' for x, d in ((-14, -1), (14, 1)))
    s += plain_face(p) + gold_eyes(p) + smug(p)
    s += f'<ellipse cy="-44" rx="7" ry="4.6" fill="#ff9ab4" {SW}/>' + ''.join(f'<ellipse cx="{x}" cy="-44" rx="1.3" ry="1.8" fill="#c2577a"/>' for x in (-2.4, 2.4))
    s += mark('weapon') + (f'<g transform="translate(14 26)"><ellipse rx="17" ry="13" fill="#ffb3c6" {SW}/>'
                           f'<path d="M14 -4L22 -6L22 6L14 4Z" fill="#ff9ab4" {SW}/><circle cx="18" cy="0" r="1.2" fill="#c2577a"/>'
                           f'<path d="M-6 -12L-2 -20L2 -12Z" fill="#ff9ab4" {SW}/><rect x="-6" y="-14" width="10" height="2.4" rx="1" fill="{I}"/>'
                           + coin(p, -1, -19, 4.6) + f'<circle cx="8" cy="-4" r="1.6" fill="{I}"/><path d="M-12 10V15M6 10V15" stroke="{I}" stroke-width="3" stroke-linecap="round"/></g>'
                           + arm(15, 8, 30, 20) + hand(p, 30, 20))
    s += mark('off') + arm(-15, 8, -4, 22) + hand(p, -4, 22)
    return s


def hoarder_tower():
    """A tiny hoarder bent under a teetering tower on his back: sacks, a chest, a stack of coins,
    a vase, all of it his, with a coin in his hand for good measure."""
    p = 'ha'
    s = tgrads(p, 'brown') + ground(32)
    s += mark('back') + (f'<g transform="translate(-12 0) rotate(-8 -18 30)"><path d="M-40 28Q-44 10 -30 8Q-14 10 -16 28Z" fill="#c9b48a" {SW}/>'
                         f'<rect x="-40" y="-8" width="26" height="16" rx="2" fill="url(#{p}-wood)" {SW}/><rect x="-40" y="-9" width="26" height="3" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1"/>'
                         + ''.join(f'<ellipse cx="-27" cy="{y}" rx="10" ry="3.2" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.1"/>' for y in (-12, -16, -20, -24))
                         + f'<path d="M-32 -28Q-36 -42 -27 -46Q-18 -42 -22 -28Z" fill="#3a86d6" {SW}/><path d="M-30 -46H-24" stroke="{I}" stroke-width="2"/>'
                         + f'<path d="M-36 -52Q-40 -62 -30 -64Q-20 -62 -24 -52Z" fill="#c9b48a" {SW}/>' + coin(p, -30, -66, 3.6) + '</g>')
    s += mark('body') + legs(p, -15, 3, 12, '#3b2a1a', '#5e3a1c')
    s += f'<path d="M-19 4H19L22 44Q22 47 19 47H-19Q-22 47 -22 44Z" fill="url(#{p}-tun)" {SW}/>'
    s += f'<path d="M-16 2L-8 30M-12 2L-4 30" stroke="#5e3a1c" stroke-width="2.4"/>'   # pack straps
    s += hair_back(p, -8) + plain_face(p) + gold_eyes(p) + smug(p)
    s += f'<path d="M-22 -18Q-24 -46 0 -46Q24 -46 22 -18Q14 -28 0 -28Q-14 -28 -22 -18Z" fill="url(#{p}-hair)" {SW}/>'
    s += f'<path d="M20 -24Q24 -14 22 -8" stroke="#9fd0ff" stroke-width="2" fill="none" stroke-linecap="round"/>'   # a bead of sweat
    s += mark('weapon') + coin(p, 32, 10, 6) + arm(15, 8, 30, 16) + hand(p, 30, 16)
    s += mark('off') + arm(-15, 8, -14, 22) + hand(p, -14, 22)
    return s



def _pig_hood(p):
    s = f'<circle cy="-24" r="30" fill="#ffb3c6" {SW}/>'
    s += ''.join(f'<path d="M{x} -44Q{x+8*d} -60 {x+16*d} -42Q{x+8*d} -44 {x} -40Z" fill="#ff9ab4" {SW}/>' for x, d in ((-14, -1), (14, 1)))
    return s


def _pig_snout(p):
    return f'<ellipse cy="-44" rx="7" ry="4.6" fill="#ff9ab4" {SW}/>' + ''.join(f'<ellipse cx="{x}" cy="-44" rx="1.3" ry="1.8" fill="#c2577a"/>' for x in (-2.4, 2.4))


def _chest_front(p):
    s = f'<rect x="-36" y="14" width="72" height="34" rx="3" fill="url(#{p}-wood)" {SW}/>'
    s += f'<rect x="-36" y="14" width="72" height="5" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.2"/>'
    s += ''.join(f'<path d="M{x} 14V48" stroke="url(#{p}-gold)" stroke-width="4"/>' for x in (-22, 22))
    s += f'<rect x="-6" y="24" width="12" height="13" rx="2" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.1"/><circle cy="29" r="1.8" fill="{I}"/>'
    s += ''.join(coin(p, x, y, r) for x, y, r in ((-30, 12, 4.5), (-20, 10, 5), (30, 12, 4.5), (38, 22, 4), (-38, 30, 4)))
    return s


def _chest_lid(p):
    return f'<path d="M-34 6L-30 -22Q0 -32 30 -22L34 6Z" fill="url(#{p}-wood)" {SW}/><path d="M-32 -6H32" stroke="url(#{p}-gold)" stroke-width="3"/>'


def hoarder_pig_chest():
    """H + I: the pig hood, peeking out of his own open chest, coins spilling over the sides."""
    p = 'hb'
    s = tgrads(p, 'brown') + ground(40)
    s += mark('back') + _chest_lid(p)
    s += mark('body') + legs(p, -15, 3, 12, '#2a3550', '#3b4a6e')
    s += f'<path d="M-19 4H19L21 30H-21Z" fill="url(#{p}-tun)" {SW}/>'
    s += _pig_hood(p) + plain_face(p) + gold_eyes(p) + smug(p) + _pig_snout(p)
    s += _chest_front(p)
    s += mark('weapon') + arm(15, 8, 28, 14) + hand(p, 28, 14)
    s += mark('off') + arm(-15, 8, -28, 14) + hand(p, -28, 14)
    return s


def hoarder_chest_bank():
    """H + I: peeking out of his chest, coins on his head, a piggy bank hugged on the rim."""
    p = 'hc'
    s = tgrads(p, 'brown') + ground(40)
    s += mark('back') + _chest_lid(p)
    s += mark('body') + legs(p, -15, 3, 12, '#2a3550', '#3b4a6e')
    s += f'<path d="M-19 4H19L21 30H-21Z" fill="url(#{p}-tun)" {SW}/>'
    s += plain_face(p) + gold_eyes(p) + smug(p)
    s += f'<path d="M-24 -18Q-26 -48 0 -50Q26 -48 24 -18Q16 -30 0 -32Q-16 -30 -24 -18Z" fill="url(#{p}-hair)" {SW}/>'
    s += ''.join(coin(p, x, y, r) for x, y, r in ((-8, -48, 5), (4, -52, 5.5), (14, -46, 4.5)))
    s += _chest_front(p)
    s += mark('weapon') + (f'<g transform="translate(14 12) scale(.8)"><ellipse rx="17" ry="13" fill="#ffb3c6" {SW}/>'
                           f'<path d="M14 -4L22 -6L22 6L14 4Z" fill="#ff9ab4" {SW}/><circle cx="18" cy="0" r="1.2" fill="#c2577a"/>'
                           f'<path d="M-6 -12L-2 -20L2 -12Z" fill="#ff9ab4" {SW}/><rect x="-6" y="-14" width="10" height="2.4" rx="1" fill="{I}"/>'
                           + coin(p, -1, -19, 4.6) + f'<circle cx="8" cy="-4" r="1.6" fill="{I}"/></g>'
                           + arm(15, 8, 28, 14) + hand(p, 28, 14))
    s += mark('off') + arm(-15, 8, -4, 12) + hand(p, -4, 12)
    return s


# ------------------------------------------------ H and I, variations ----
def _piggy_bank(p, x, y, sc=1.0, coin_in=True):
    s = (f'<g transform="translate({x} {y}) scale({sc})"><ellipse rx="17" ry="13" fill="#ffb3c6" {SW}/>'
         f'<path d="M14 -4L22 -6L22 6L14 4Z" fill="#ff9ab4" {SW}/><circle cx="18" cy="0" r="1.2" fill="#c2577a"/>'
         f'<path d="M-6 -12L-2 -20L2 -12Z" fill="#ff9ab4" {SW}/><rect x="-6" y="-14" width="10" height="2.4" rx="1" fill="{I}"/>'
         f'<circle cx="8" cy="-4" r="1.6" fill="{I}"/><path d="M-12 10V15M6 10V15" stroke="{I}" stroke-width="3" stroke-linecap="round"/>')
    if coin_in:
        s += coin(p, -1, -19, 4.6)
    return s + '</g>'


def chest_lid_hat():
    """H: in his chest, the lid perched on his head like a hat, coins on top."""
    p = 'hd'
    s = tgrads(p, 'brown') + ground(40)
    s += mark('body') + legs(p, -15, 3, 12, '#2a3550', '#3b4a6e')
    s += f'<path d="M-19 4H19L21 30H-21Z" fill="url(#{p}-tun)" {SW}/>'
    s += plain_face(p) + gold_eyes(p) + smug(p)
    s += f'<path d="M-24 -18Q-26 -44 0 -46Q26 -44 24 -18Q16 -28 0 -30Q-16 -28 -24 -18Z" fill="url(#{p}-hair)" {SW}/>'
    s += f'<g transform="rotate(-8 0 -44)"><path d="M-30 -38Q-30 -58 0 -58Q30 -58 30 -38Z" fill="url(#{p}-wood)" {SW}/><rect x="-30" y="-40" width="60" height="4" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.1"/>'
    s += ''.join(f'<path d="M{x} -57V-38" stroke="url(#{p}-gold)" stroke-width="3.6"/>' for x in (-18, 18)) + coin(p, -4, -60, 4.4) + coin(p, 6, -62, 4) + '</g>'
    s += _chest_front(p)
    s += mark('weapon') + arm(15, 8, 28, 14) + hand(p, 28, 14)
    s += mark('off') + arm(-15, 8, -28, 14) + hand(p, -28, 14)
    return s


def chest_walking():
    """H: a walking chest, his legs out the bottom, only his eyes peeking through the open gap."""
    p = 'he2'
    s = tgrads(p, 'brown') + ground(36)
    s += mark('body') + legs(p, -16, 4, 12, '#2a3550', '#3b4a6e')
    s += f'<rect x="-34" y="-6" width="68" height="48" rx="4" fill="url(#{p}-wood)" {SW}/>'
    s += f'<rect x="-30" y="-12" width="60" height="10" fill="#1b1630" {SW}/>'   # the dark gap
    s += ''.join(f'<ellipse cx="{x}" cy="-7" rx="3.4" ry="3.6" fill="url(#{p}-gold)" stroke="{I}" stroke-width=".8"/><circle cx="{x+1}" cy="-8.2" r="1" fill="#fff"/>' for x in (-7, 7))
    s += f'<path d="M-36 -12Q-36 -36 0 -36Q36 -36 36 -12Z" fill="url(#{p}-wood)" {SW}/><rect x="-36" y="-14" width="72" height="4" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.1"/>'
    s += ''.join(f'<path d="M{x} -35V42" stroke="url(#{p}-gold)" stroke-width="4"/>' for x in (-22, 22))
    s += f'<rect x="-6" y="10" width="12" height="13" rx="2" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.1"/><circle cy="15" r="1.8" fill="{I}"/>'
    s += coin(p, -8, -38, 4.4) + coin(p, 4, -40, 4.8)
    s += mark('weapon') + arm(32, 14, 40, 26) + hand(p, 40, 26)
    s += mark('off') + arm(-32, 14, -40, 26) + hand(p, -40, 26)
    return s


def chest_glowing():
    """H: waving a coin from his chest, gold light glowing up out of it."""
    p = 'hf'
    s = tgrads(p, 'brown') + ground(40)
    s += mark('back') + _chest_lid(p)
    s += f'<ellipse cy="0" rx="44" ry="34" fill="url(#{p}-ember)" opacity=".45"/>'
    s += mark('body') + legs(p, -15, 3, 12, '#2a3550', '#3b4a6e')
    s += f'<path d="M-19 4H19L21 30H-21Z" fill="url(#{p}-tun)" {SW}/>'
    s += plain_face(p) + gold_eyes(p)
    s += f'<path d="M-12.5 -21Q-8 -24 -4 -20.5M4 -20.5Q8 -24 12.5 -21" stroke="#5e3a1c" stroke-width="1.5" fill="none" stroke-linecap="round"/>'
    s += f'<path d="M-6 -5Q0 2 6 -5Z" fill="#7a2a2a" stroke="{I}" stroke-width="1.3" stroke-linejoin="round"/>'
    s += f'<path d="M-24 -18Q-26 -48 0 -50Q26 -48 24 -18Q16 -30 0 -32Q-16 -30 -24 -18Z" fill="url(#{p}-hair)" {SW}/>'
    s += _chest_front(p)
    s += mark('weapon') + coin(p, 30, -12, 6) + arm(15, 8, 30, -4) + hand(p, 30, -4)
    s += mark('off') + arm(-15, 8, -28, 14) + hand(p, -28, 14)
    return s


def chest_shy():
    """H: deep in his chest, just his eyes, hair and fingers over the rim, a pile of coins on his head."""
    p = 'hg'
    s = tgrads(p, 'brown') + ground(40)
    s += mark('back') + _chest_lid(p)
    s += mark('body') + legs(p, -15, 3, 12, '#2a3550', '#3b4a6e')
    s += f'<g transform="translate(0 12)">' + plain_face(p) + gold_eyes(p)
    s += f'<path d="M-24 -18Q-26 -48 0 -50Q26 -48 24 -18Q16 -30 0 -32Q-16 -30 -24 -18Z" fill="url(#{p}-hair)" {SW}/>'
    s += ''.join(coin(p, x, y, r) for x, y, r in ((-12, -48, 5), (0, -54, 5.5), (12, -48, 5), (-5, -58, 4.6), (6, -62, 4.4))) + '</g>'
    s += _chest_front(p)
    s += mark('weapon') + ''.join(f'<circle cx="{x}" cy="13" r="3.2" fill="url(#{p}-face)" stroke="{I}" stroke-width="1.1"/>' for x in (10, 16))
    s += mark('off') + ''.join(f'<circle cx="{x}" cy="13" r="3.2" fill="url(#{p}-face)" stroke="{I}" stroke-width="1.1"/>' for x in (-10, -16))
    return s


def pig_onesie():
    """I: a full pig onesie, curly tail and trotter feet, hugging his piggy bank."""
    p = 'hh'
    s = tgrads(p, 'brown') + ground(32)
    s += mark('back') + f'<path d="M-18 34Q-30 30 -28 22Q-24 16 -22 24Q-20 28 -26 26" stroke="#ff9ab4" stroke-width="3" fill="none" stroke-linecap="round"/>'
    s += mark('body') + legs(p, -15, 3, 12, '#ffb3c6', '#ff9ab4')
    s += f'<path d="M-19 4H19L22 44Q22 47 19 47H-19Q-22 47 -22 44Z" fill="#ffb3c6" {SW}/><ellipse cy="28" rx="10" ry="12" fill="#ffd3df"/>'
    s += _pig_hood(p) + plain_face(p) + gold_eyes(p) + smug(p) + _pig_snout(p)
    s += mark('weapon') + _piggy_bank(p, 14, 26) + arm(15, 8, 30, 20, '#ffb3c6') + hand(p, 30, 20)
    s += mark('off') + arm(-15, 8, -4, 22, '#ffb3c6') + hand(p, -4, 22)
    return s


def pig_shaking():
    """I: the piggy bank held over his head and shaken, coins tumbling out."""
    p = 'hi'
    s = tgrads(p, 'brown') + ground(32)
    s += mark('body') + legs(p, -15, 3, 12, '#2a3550', '#3b4a6e')
    s += f'<path d="M-19 4H19L22 44Q22 47 19 47H-19Q-22 47 -22 44Z" fill="url(#{p}-tun)" {SW}/>'
    s += _pig_hood(p) + plain_face(p) + gold_eyes(p) + _pig_snout(p)
    s += f'<path d="M-6 -5Q0 2 6 -5Z" fill="#7a2a2a" stroke="{I}" stroke-width="1.3" stroke-linejoin="round"/>'
    s += ''.join(coin(p, x, y, 3.4) for x, y in ((2, 40), (-6, 48), (8, 52), (-2, 56)))
    s += mark('weapon') + f'<g transform="rotate(140 14 22)">' + _piggy_bank(p, 14, 22, 1, False) + '</g>' + arm(15, 8, 30, 14) + hand(p, 30, 14)
    s += '<path d="M-4 34Q-8 38 -6 42M22 40Q26 44 24 48" stroke="#fff" stroke-width="1.4" fill="none" opacity=".7" stroke-linecap="round"/>'
    s += mark('off') + arm(-15, 8, 0, 26) + hand(p, 0, 26)
    return s


def pig_riding():
    """I: riding a giant piggy bank, a coin held up like a prize."""
    p = 'hj'
    s = tgrads(p, 'brown') + ground(40)
    s += mark('body') + _piggy_bank(p, 0, 34, 1.7, False)
    s += f'<path d="M-15 4H15L17 26H-17Z" fill="url(#{p}-tun)" {SW}/>'
    s += f'<path d="M-14 22L-24 34M14 22L24 34" stroke="#2a3550" stroke-width="7" stroke-linecap="round"/>'
    s += f'<g transform="translate(0 2) scale(.9)">' + _pig_hood(p) + plain_face(p) + gold_eyes(p) + smug(p) + _pig_snout(p) + '</g>'
    s += mark('weapon') + coin(p, 28, -8, 6) + arm(13, 8, 28, 0) + hand(p, 28, 0)
    s += mark('off') + arm(-13, 8, -24, 18) + hand(p, -24, 18)
    return s


def pig_slot():
    """I: a coin slot on top of his own pig hood, dropping a coin into it."""
    p = 'hk'
    s = tgrads(p, 'brown') + ground(32)
    s += mark('body') + legs(p, -15, 3, 12, '#2a3550', '#3b4a6e')
    s += f'<path d="M-19 4H19L22 44Q22 47 19 47H-19Q-22 47 -22 44Z" fill="url(#{p}-tun)" {SW}/>'
    s += _pig_hood(p) + f'<rect x="10" y="-54" width="14" height="3" rx="1.2" fill="{I}" transform="rotate(28 17 -52)"/>' + plain_face(p) + gold_eyes(p) + smug(p) + _pig_snout(p)
    s += mark('weapon') + coin(p, 22, -60, 5) + arm(17, 6, 30, -58) + hand(p, 30, -58)
    s += mark('off') + _piggy_bank(p, -22, 30, .55, False) + arm(-15, 8, -22, 20) + hand(p, -22, 20)
    return s


# ------------------------------------------------ golem C, variations ----
def _happy_face(p, y=-30, gap=8):
    s = f'<path d="M{-gap-6} {y-8}Q{-gap} {y-12} {-gap+4} {y-8}M{gap-4} {y-8}Q{gap} {y-12} {gap+6} {y-8}" stroke="#a8700c" stroke-width="2.2" fill="none" stroke-linecap="round"/>'
    s += ''.join(f'<ellipse cx="{x}" cy="{y}" rx="4.4" ry="5" fill="url(#{p}-sapph)" stroke="{I}" stroke-width="1.2"/><circle cx="{x+1.5}" cy="{y-2}" r="1.5" fill="#fff"/><circle cx="{x-1.3}" cy="{y+2}" r=".7" fill="#fff"/>' for x in (-gap, gap))
    s += ''.join(f'<ellipse cx="{x}" cy="{y+7}" rx="3.6" ry="2" fill="#ff8a7a" opacity=".55"/>' for x in (-gap-5, gap+5))
    s += f'<path d="M-6 {y+8}Q0 {y+15} 6 {y+8}Z" fill="#7a2a2a" stroke="{I}" stroke-width="1.3" stroke-linejoin="round"/><path d="M-3 {y+11.4}Q0 {y+13} 3 {y+11.4}" stroke="#ff8a8a" stroke-width="1.4" fill="none" stroke-linecap="round"/>'
    return s


def _bar(p, x, y, w=8, h=12, top=3):
    """A gold bar seen from the front: a trapezoid with a lighter bevelled top."""
    return (f'<path d="M{x-w} {y+h/2}L{x-w+2} {y-h/2}H{x+w-2}L{x+w} {y+h/2}Z" fill="url(#{p}-aurum)" {SW}/>'
            f'<path d="M{x-w+2} {y-h/2}L{x-w+4} {y-h/2-top}H{x+w-4}L{x+w-2} {y-h/2}Z" fill="#ffe9a0" stroke="{I}" stroke-width="1.2"/>')


def golem_stack():
    """C2: a body of gold bars stacked like a little pyramid, an ingot head."""
    p = 'gc2'
    s = tgrads(p, 'white') + ground(38)
    s += mark('body') + legs(p, -18, 4, 14, '#d9a441', '#a8700c')
    for x, y in ((-22, 38), (0, 38), (22, 38), (-11, 24), (11, 24), (-22, 10), (0, 10), (22, 10)):
        s += _bar(p, x, y, 12, 12, 3)
    s += f'<path d="M-6 30L0 24L6 30L0 36Z" fill="url(#{p}-sapph)" stroke="{I}" stroke-width="1"/>'
    s += f'<path d="M-22 -2L-18 -50H18L22 -2Z" fill="url(#{p}-aurum)" {SW}/><path d="M-18 -50L-13 -57H13L18 -50Z" fill="#ffe9a0" {SW}/>'
    s += '<path d="M-14 -46L-17 -10" stroke="#fff" stroke-width="2" opacity=".6" stroke-linecap="round"/>' + _happy_face(p, -28)
    s += mark('weapon') + arm(28, 6, 38, 20, '#d9a441') + _bar(p, 38, 24)
    s += mark('off') + arm(-28, 6, -38, 20, '#d9a441') + _bar(p, -38, 24)
    return s


def golem_chubby():
    """C3: a softer, chubbier ingot: rounded corners, a round belly stamp, stubby bar arms."""
    p = 'gc3'
    s = tgrads(p, 'white') + ground(38)
    s += mark('body') + legs(p, -18, 4, 14, '#d9a441', '#a8700c')
    s += f'<path d="M-36 38Q-38 -4 -22 -10H22Q38 -4 36 38Q36 46 28 46H-28Q-36 46 -36 38Z" fill="url(#{p}-aurum)" {SW}/>'
    s += '<path d="M-28 4Q-30 24 -26 36" stroke="#fff" stroke-width="2.6" opacity=".6" fill="none" stroke-linecap="round"/>'
    s += f'<circle cx="0" cy="20" r="10" fill="#c9941e" {SW}/><path d="M0 12L7 19L0 27L-7 19Z" fill="url(#{p}-sapph)" stroke="{I}" stroke-width="1"/>'
    s += f'<path d="M-24 -12Q-26 -54 -12 -56H12Q26 -54 24 -12Z" fill="url(#{p}-aurum)" {SW}/>'
    s += '<path d="M-16 -48Q-6 -52 6 -50" stroke="#fff" stroke-width="2" opacity=".7" fill="none" stroke-linecap="round"/>' + _happy_face(p, -32)
    s += mark('weapon') + arm(28, 4, 36, 18, '#d9a441') + f'<rect x="28" y="16" width="16" height="12" rx="5" fill="url(#{p}-aurum)" {SW}/>'
    s += mark('off') + arm(-28, 4, -36, 18, '#d9a441') + f'<rect x="-44" y="16" width="16" height="12" rx="5" fill="url(#{p}-aurum)" {SW}/>'
    return s


def golem_bullion():
    """C4: a stamped bullion bar: '999' and a crest pressed into its chest, a blue ribbon bow."""
    p = 'gc4'
    s = tgrads(p, 'white') + ground(36)
    s += mark('body') + legs(p, -18, 4, 14, '#d9a441', '#a8700c')
    s += f'<path d="M-34 44L-28 -6H28L34 44Z" fill="url(#{p}-aurum)" {SW}/><path d="M-28 -6L-22 -14H22L28 -6Z" fill="#ffe9a0" {SW}/>'
    s += '<path d="M-24 0L-29 38" stroke="#fff" stroke-width="2.4" opacity=".6" stroke-linecap="round"/>'
    s += f'<rect x="-16" y="6" width="32" height="26" rx="3" fill="none" stroke="#a8700c" stroke-width="1.6"/>'
    s += '<text x="0" y="17" text-anchor="middle" font-size="8" font-weight="900" fill="#a8700c" font-family="Georgia,serif">999</text>'
    s += star(0, 25, 4.4, '#c9941e', .8)
    s += f'<path d="M-22 -14L-18 -50H18L22 -14Z" fill="url(#{p}-aurum)" {SW}/><path d="M-18 -50L-13 -57H13L18 -50Z" fill="#ffe9a0" {SW}/>'
    s += '<path d="M-14 -46L-17 -20" stroke="#fff" stroke-width="2" opacity=".6" stroke-linecap="round"/>' + _happy_face(p, -32)
    # a blue ribbon bow at the neck, the side's colour
    s += f'<path d="M0 -12L-14 -20L-14 -4Z" fill="url(#{p}-tun)" {SW}/><path d="M0 -12L14 -20L14 -4Z" fill="url(#{p}-tun)" {SW}/><circle cy="-12" r="4" fill="url(#{p}-tun)" {SW}/>'
    s += f'<path d="M-3 -9L-8 2M3 -9L8 2" stroke="#215a9e" stroke-width="3.4" stroke-linecap="round"/>'
    s += mark('weapon') + arm(28, 4, 38, 20, '#d9a441') + _bar(p, 38, 24)
    s += mark('off') + arm(-28, 4, -38, 20, '#d9a441') + _bar(p, -38, 24)
    return s


def golem_one_bar():
    """C5: one tall gold bar standing up, the face on the bar itself, stubby arms and feet."""
    p = 'gc5'
    s = tgrads(p, 'white') + ground(32)
    s += mark('body') + legs(p, -16, 3, 13, '#d9a441', '#a8700c')
    s += f'<path d="M-28 44L-22 -46H22L28 44Z" fill="url(#{p}-aurum)" {SW}/><path d="M-22 -46L-16 -56H16L22 -46Z" fill="#ffe9a0" {SW}/>'
    s += '<path d="M-18 -40L-23 36" stroke="#fff" stroke-width="2.6" opacity=".6" stroke-linecap="round"/>'
    s += _happy_face(p, -26)
    s += f'<rect x="-9" y="8" width="18" height="18" rx="2" fill="#c9941e" {SW}/><path d="M0 10L7 17L0 24L-7 17Z" fill="url(#{p}-sapph)" stroke="{I}" stroke-width="1"/>'
    s += mark('weapon') + arm(24, 4, 34, 18, '#d9a441') + _bar(p, 34, 22, 7, 10)
    s += mark('off') + arm(-24, 4, -34, 18, '#d9a441') + _bar(p, -34, 22, 7, 10)
    return s

HOARDERS_2 = [("F", "Dragon onesie, sitting on his gold", hoarder_dragon), ("G", "Magpie hood, a string of shiny things", hoarder_magpie),
              ("H", "Peeking out of his own chest", hoarder_in_chest), ("I", "Pig hood, hugging a piggy bank", hoarder_piggy),
              ("J", "A tiny hoarder under a tower of loot", hoarder_tower)]

ROWS = [
    ("Hoarder", [("A", "Current: coin-eyed, hugging his chest", hoarder), ("B", "Squirrel hood, bushy tail, stuffed cheeks", hoarder_squirrel),
                 ("C", "Little king on his heap of gold", hoarder_king), ("D", "Pirate, chest on his shoulder", hoarder_pirate),
                 ("E", "Old miser: nightcap, candle, money bag", hoarder_miser)]),
    ("Golden golem", [("A", "Current: smooth gold nuggets", golden_golem), ("B", "Stacked coins, a coin for a face", golem_coins),
                      ("C", "Gold bars, a blue gem stamp", golem_ingot), ("D", "A treasure heap, gems and a crown", golem_treasure),
                      ("E", "A chubby golden idol", golem_idol)]),
]

import sys
if 'golem' in sys.argv:   # variations on the gold-bar golem (C)
    ROWS = [("Golden golem · variations on C", [("C", "As drawn: gold bars, happy", golden_golem), ("C2", "A pyramid of stacked bars", golem_stack),
             ("C3", "Softer and chubbier", golem_chubby), ("C4", "Stamped bullion, a blue bow", golem_bullion),
             ("C5", "One tall bar, the face on it", golem_one_bar)])]
elif 'vary' in sys.argv:   # variations on H and on I, kept apart
    ROWS = [("H · peeking out of his chest", [("H", "As drawn", hoarder_in_chest), ("H2", "The lid on his head like a hat", chest_lid_hat),
             ("H3", "A walking chest, eyes peeking out", chest_walking), ("H4", "Waving a coin, the chest glowing", chest_glowing),
             ("H5", "Shy: eyes and fingers over the rim", chest_shy)]),
            ("I · pig hood and piggy bank", [("I", "As drawn", hoarder_piggy), ("I2", "A full pig onesie, curly tail", pig_onesie),
             ("I3", "Shaking the coins out of his piggy bank", pig_shaking), ("I4", "Riding a giant piggy bank", pig_riding),
             ("I5", "A coin slot on his own hood", pig_slot)])]
elif 'blend' in sys.argv:   # H and I, which the user liked, beside two blends of them
    ROWS = [("Hoarder · H and I, and two blends", [("H", "Peeking out of his own chest", hoarder_in_chest), ("I", "Pig hood, hugging a piggy bank", hoarder_piggy),
             ("H+I", "Pig hood, peeking out of his chest", hoarder_pig_chest), ("H+I", "In his chest, hugging a piggy bank", hoarder_chest_bank)])]
elif 'more' in sys.argv:   # the second round of Hoarder looks, beside the golem the user picked
    from trade import golden_golem_bars as golem_pick
    ROWS = [("Hoarder · more looks", HOARDERS_2), ("Golden golem · your pick (C), happier", [("C", "Gold bars, a happy face", golem_pick)])]

if __name__ == '__main__':
    syms, cells = '', ''
    CW, RH = 260, 360
    W, H = 30 + 5 * (CW + 16), 100 + len(ROWS) * (RH + 50)
    n = 0
    for r, (title, looks) in enumerate(ROWS):
        y0 = 100 + r * (RH + 50)
        cells += f'<text x="40" y="{y0 + 24}" font-size="24" font-weight="800">{title}</text>'
        for i, (tag, blurb, fn) in enumerate(looks):
            syms += f'<symbol id="u{n}" viewBox="-66 -70 132 132" overflow="visible">{softv(f"q{n}", -14, -10, "#2a2060", .26, blur=2.2)(fn())}</symbol>'
            x, y = 30 + i * (CW + 16), y0 + 40
            cells += (f'<rect x="{x}" y="{y}" width="{CW}" height="{RH}" rx="18" fill="#1b2030" stroke="#333b52"/>'
                      f'<text x="{x+16}" y="{y+28}" font-size="16" font-weight="800" fill="#e9c25a">{tag}</text>'
                      f'<use href="#u{n}" x="{x+20}" y="{y+16}" width="220" height="220"/>'
                      f'<text x="{x+16}" y="{y+262}" font-size="12.5" fill="#9ecbf5">{blurb}</text>'
                      f'<use href="#u{n}" x="{x+30}" y="{y+278}" width="64" height="64"/><use href="#u{n}" x="{x+120}" y="{y+294}" width="44" height="44"/><use href="#u{n}" x="{x+190}" y="{y+306}" width="28" height="28"/>')
            n += 1
    html = f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#12151f}}</style></head><body>
<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg" fill="#fff" font-family="system-ui,-apple-system,sans-serif"><defs>{syms}</defs>
<rect width="{W}" height="{H}" fill="#12151f"/>
<text x="40" y="58" font-size="32" font-weight="800">{"Golden golem · variations" if 'golem' in sys.argv else "Hoarder · variations on H and I" if 'vary' in sys.argv else "Hoarder · H, I and blends" if 'blend' in sys.argv else "Hoarder · five more looks" if 'more' in sys.argv else "Hoarder and Golden golem · other looks"}</text>
<text x="40" y="86" font-size="17" fill="#9ecbf5">{"All gold bars, all happy. Also shown at 64, 44 and 28 px." if 'golem' in sys.argv else "Each row keeps to one idea. Also shown at 64, 44 and 28 px." if 'vary' in sys.argv else "Your two favourites and two ways to combine them." if 'blend' in sys.argv else "F to J follow A to E. Each also shown at 64, 44 and 28 px." if 'more' in sys.argv else "A is the current design. Each also shown at 64, 44 and 28 px."}</text>{cells}</svg></body></html>'''
    open('trade-looks5.html' if 'golem' in sys.argv else 'trade-looks4.html' if 'vary' in sys.argv else 'trade-looks3.html' if 'blend' in sys.argv else 'trade-looks2.html' if 'more' in sys.argv else 'trade-looks.html', 'w').write(html)
    print(W, H)
