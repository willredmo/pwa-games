# The Trade class as chibi units, same family as defense/attack/support (Chibi + B6 Feathered).
# Each holds the thing its ability is about: the Merchant's coin pouch, the Hoarder's chest,
# the Bounty hunter's wanted poster, the Tax collector's ledger, the Golem's gold veins.
# -> trade-all.html / trade-all.png
from ideas import lg, rg
from variants import arm, mark
from celvars import softv
from defense import I, SW, ground, legs, face, hand, rivets
from support import sgrads, fface, hair_back, bangs, dress, star


def tgrads(p, hair):
    """The support gradients plus leather, parchment and dark cloth."""
    return (sgrads(p, hair)[:-7]
            + lg(f'{p}-leather', [(0, '#b07a4a'), (1, '#5e3a1c')], 1, 1)
            + lg(f'{p}-paper', [(0, '#fffaf0'), (1, '#e6d3a8')], 1, 1)
            + lg(f'{p}-ink', [(0, '#3b4a6e'), (1, '#1b2238')], 1, 1)
            + rg(f'{p}-ember', [(0, '#ffffff', None), (.4, '#ffe58a', None), (1, '#f0a01a', None)], .4, .4, .7)
            + rg(f'{p}-aurum', [(0, '#fffbe0', None), (.3, '#ffe27a', None), (.75, '#e9a91e', None), (1, '#a8700c', None)], .35, .3, .9)
            + rg(f'{p}-sapph', [(0, '#ffffff', None), (.35, '#9fd0ff', None), (1, '#1f5596', None)], .35, .3, .8)
            + '</defs>')


def coin(p, x, y, r=5.5):
    return (f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.3"/>'
            f'<circle cx="{x}" cy="{y}" r="{r*.62:.1f}" fill="none" stroke="#a87a12" stroke-width=".9"/>'
            f'<circle cx="{x - r*.35:.1f}" cy="{y - r*.4:.1f}" r="{r*.22:.1f}" fill="#fff" opacity=".7"/>')


# --------------------------------------------------------------- Merchant ----
def merchant():
    """She trades on the road (+gold each round): a red headscarf, an apron over her dress, a
    big pack with a rolled rug on her back, a fat coin pouch, and a coin held up to show."""
    p = 'mc'
    s = tgrads(p, 'brown') + ground(32)
    s += mark('back') + f'<rect x="-46" y="-2" width="28" height="38" rx="6" fill="url(#{p}-leather)" {SW}/>'
    s += f'<path d="M-46 10H-18M-46 24H-18" stroke="#5e3a1c" stroke-width="1.4"/><rect x="-40" y="12" width="10" height="8" rx="2" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1"/>'
    s += f'<rect x="-50" y="-13" width="34" height="12" rx="6" fill="#c9443a" {SW}/><path d="M-43 -13V-1M-33 -13V-1M-23 -13V-1" stroke="#e9c25a" stroke-width="1.4"/>'
    s += mark('body') + legs(p, -15, 3, 12, '#5e3a1c', '#7a5a3a')
    s += dress(p, 'tun', '#e9c25a')
    s += f'<path d="M-13 6H13L16 42Q16 45 13 45H-13Q-16 45 -16 42Z" fill="url(#{p}-cloth)" {SW}/>'
    s += f'<rect x="-8" y="26" width="16" height="10" rx="2" fill="#eef2f8" stroke="{I}" stroke-width="1.1"/>' + coin(p, 0, 26, 3.2)
    s += f'<path d="M-15 8Q0 13 15 8" stroke="#c9443a" stroke-width="3" fill="none" stroke-linecap="round"/>'
    s += hair_back(p, 4) + fface(p, '#6b4426')
    # headscarf knotted at the side, the bangs peeking out under it
    s += f'<path d="M-24 -20Q-26 -48 0 -50Q26 -48 24 -20Q20 -30 0 -32Q-20 -30 -24 -20Z" fill="url(#{p}-red)" {SW}/>'
    s += f'<path d="M-18 -24Q-10 -30 0 -26Q10 -30 18 -24" stroke="url(#{p}-hair)" stroke-width="4" fill="none" stroke-linecap="round"/>'
    s += ''.join(f'<circle cx="{x}" cy="{y}" r="1.6" fill="#fff" opacity=".8"/>' for x, y in ((-12, -40), (0, -44), (12, -40), (-6, -36), (8, -36)))
    s += f'<path d="M22 -30Q34 -32 36 -22Q30 -24 26 -20Z" fill="url(#{p}-red)" {SW}/><path d="M24 -28Q32 -20 30 -12Q26 -18 22 -22Z" fill="url(#{p}-red)" {SW}/>'
    # the coin pouch hangs from her hand
    s += mark('weapon') + (f'<path d="M24 24Q18 34 24 42Q32 46 38 42Q44 34 36 24Z" fill="url(#{p}-leather)" {SW}/>'
                           f'<path d="M25 25Q31 28 36 25" stroke="#e9c25a" stroke-width="1.6" fill="none"/>' + coin(p, 31, 36, 3.6)
                           + arm(15, 8, 30, 20) + hand(p, 30, 20))
    s += mark('off') + coin(p, -30, 4, 6.5) + arm(-15, 8, -27, 12) + hand(p, -27, 12)
    return s


# ---------------------------------------------------------------- Hoarder ----
def hoarder():
    """The user's pick (2026-12-21, look I2): a full pink pig onesie with a curly tail and a pig
    hood, coins shining in his eyes, hugging his piggy bank. Drawn in trade_looks.py."""
    from trade_looks import pig_onesie
    return pig_onesie()


def hoarder_coin_eyes():
    """He keeps it all (stronger the more gold you hold): a knit cap with a coin pinned on, a fur
    vest, a bulging sack over his shoulder, and a treasure chest hugged to his chest."""
    p = 'ho'
    s = tgrads(p, 'brown') + ground(32)
    s += mark('back') + f'<path d="M-14 -4Q-40 -14 -42 10Q-44 30 -26 30Q-16 28 -16 14Z" fill="#c9b48a" {SW}/>'
    s += '<path d="M-36 4Q-30 12 -34 22" stroke="#8a7650" stroke-width="1.2" fill="none"/>' + coin(p, -30, -6, 3.4)
    s += mark('body') + legs(p, -16, 3, 13, '#3b2a1a', '#5e3a1c')
    s += f'<path d="M-20 4H20L24 44Q24 47 21 47H-21Q-24 47 -24 44Z" fill="url(#{p}-tun)" {SW}/>'
    s += f'<path d="M-20 4L-8 4L-10 40H-23ZM20 4L8 4L10 40H23Z" fill="url(#{p}-leather)" {SW}/>'
    s += f'<path d="M-22 4Q-12 -2 0 4Q12 -2 22 4Q18 10 12 7Q6 12 0 8Q-6 12 -12 7Q-18 10 -22 4Z" fill="#e8dcc4" {SW}/>'
    s += face(p, brows='transparent')
    # greedy but cheerful: the family's eyes with gold coins shining in them, one brow cocked,
    # a smug little smile with one gold tooth showing
    for x in (-8, 8):
        s += f'<ellipse cx="{x}" cy="-11" rx="3.7" ry="4.8" fill="{I}"/><circle cx="{x}" cy="-10.2" r="2.5" fill="url(#{p}-gold)" stroke="#a87a12" stroke-width=".5"/>'
        s += f'<circle cx="{x+1.3}" cy="-13" r="1.3" fill="#fff"/><circle cx="{x-1}" cy="-9.6" r=".6" fill="#fff" opacity=".9"/>'
    s += f'<path d="M-12.5 -20Q-8 -23 -4 -19.5M4 -18Q8 -19 12.5 -17.6" stroke="#5e3a1c" stroke-width="1.5" fill="none" stroke-linecap="round"/>'
    s += f'<path d="M-5 -4.4Q0 -0.6 5.4 -4.8" stroke="{I}" stroke-width="1.4" fill="none" stroke-linecap="round"/>'
    s += f'<path d="M0.6 -2.9L3.2 -3.6L3 -1.9L0.9 -1.5Z" fill="url(#{p}-gold)" stroke="{I}" stroke-width=".5"/>'
    s += ''.join(coin(p, x, y, 2.6) for x, y in ((-12, 4), (-6, 6.5), (0, 7.4), (6, 6.5), (12, 4)))   # a coin necklace
    # knit cap, rolled brim, a coin pinned on
    s += f'<path d="M-26 -20Q-28 -54 0 -56Q28 -54 26 -20Z" fill="#7a5a3a" {SW}/>'
    s += ''.join(f'<path d="M{x} -50V-26" stroke="#5e3a1c" stroke-width="1" opacity=".6"/>' for x in (-16, -8, 0, 8, 16))
    s += f'<rect x="-28" y="-26" width="56" height="9" rx="4.5" fill="#8a6440" {SW}/>' + coin(p, 13, -22, 4.2)
    s += f'<circle cy="-58" r="5" fill="#c9443a" {SW}/>'
    # the chest, hugged: both hands on it
    s += mark('weapon') + (f'<g transform="translate(16 25) scale(1.25)"><rect x="-15" y="-6" width="30" height="16" rx="2" fill="url(#{p}-wood)" {SW}/>'
                           f'<path d="M-15 -6Q-15 -16 0 -16Q15 -16 15 -6Z" fill="url(#{p}-wood)" {SW}/>'
                           + coin(p, -6, -17, 3.4) + coin(p, 2, -18, 3.4) + coin(p, 9, -16, 3)
                           +                            f'<rect x="-15" y="-7" width="30" height="3" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1"/>'
                           f'<path d="M-9 -16V10M9 -16V10" stroke="url(#{p}-gold)" stroke-width="3"/><path d="M-9 -16V10M9 -16V10" stroke="{I}" stroke-width=".6" opacity=".5"/>'
                           f'<rect x="-3.5" y="-3" width="7" height="8" rx="1.5" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1"/><circle cy="0" r="1.2" fill="{I}"/></g>'
                           + coin(p, 12, 47, 3.2) + coin(p, 20, 50, 3) + arm(15, 8, 35, 24) + hand(p, 35, 24)
                           + f'<circle cx="31" cy="27" r="2" fill="none" stroke="url(#{p}-gold)" stroke-width="1.6"/><circle cx="31" cy="26" r="1.1" fill="#e0457f"/>')
    s += mark('off') + arm(-15, 8, -3, 22) + hand(p, -3, 22) + f'<circle cx="-6" cy="25" r="2" fill="none" stroke="url(#{p}-gold)" stroke-width="1.6"/>'
    return s


# ---------------------------------------------------------- Bounty hunter ----
def bounty_hunter():
    """He is paid by the kill: a wide hat with a feather, a bandana round his neck, keen eyes, a
    smirk and a small scar, a dark leather duster with a bullet belt and a star badge, a big
    hooked blade and a wanted poster."""
    p = 'bh'
    s = tgrads(p, 'brown') + ground(32)
    s += mark('back') + f'<path d="M-18 6Q-32 30 -34 52L-18 48Z" fill="#3a2a20" {SW}/><path d="M18 6Q32 30 34 52L18 48Z" fill="#3a2a20" {SW}/>'
    s += mark('body') + legs(p, -15, 3, 12, '#2a1d14', '#3e2a18')
    s += f'<path d="M-18 2H18L21 44Q21 47 18 47H-18Q-21 47 -21 44Z" fill="url(#{p}-tun)" {SW}/>'
    s += f'<path d="M-19 2L-7 2L-6 46H-24ZM19 2L7 2L6 46H24Z" fill="#3a2a20" {SW}/>'
    s += f'<path d="M-18 6L16 34" stroke="#1f150e" stroke-width="4"/>' + ''.join(f'<rect x="{x-1.5}" y="{y-3}" width="3" height="6" rx="1" fill="url(#{p}-gold)" stroke="{I}" stroke-width=".7" transform="rotate(40 {x} {y})"/>' for x, y in ((-10, 13), (-2, 19.5), (6, 26)))
    s += star(-11, 30, 5.5, f'url(#{p}-gold)', 1.1)
    # short dark hair at the sides, then a hard face
    s += f'<path d="M-24 -30Q-26 -12 -20 -6L-18 -22ZM24 -30Q26 -12 20 -6L18 -22Z" fill="url(#{p}-hair)" {SW}/>'
    s += face(p, brows='transparent')
    for x in (-8, 8):   # a little narrowed: lids just over the top of each eye
        s += f'<path d="M{x-4.4} -16.4H{x+4.4}V-14Q{x} -15.6 {x-4.4} -13.2Z" fill="url(#{p}-face)"/><path d="M{x-4.4} -13.4Q{x} -15.8 {x+4.4} -14.2" stroke="{I}" stroke-width="1.4" fill="none" stroke-linecap="round"/>'
    s += f'<path d="M-13 -19.5L-4 -16.8M4 -16.8L13 -19.5" stroke="#2a1d14" stroke-width="1.8" fill="none" stroke-linecap="round"/>'
    s += '<path d="M11 -9L14 -4" stroke="#c0605a" stroke-width="1" stroke-linecap="round"/>'   # a small scar on the cheek
    s += f'<path d="M-3 -3.4Q1 -1.6 4 -4" stroke="{I}" stroke-width="1.3" fill="none" stroke-linecap="round"/>'   # a lopsided smirk
    # the bandana, down round his neck
    s += f'<path d="M-15 0Q0 6 15 0L13 6Q0 12 -13 6Z" fill="#7a1d18" {SW}/><path d="M-4 9L0 15L4 9Z" fill="#7a1d18" {SW}/>'
    # the hat, pulled low, its brim shading the eyes
    s += f'<ellipse cy="-27" rx="38" ry="6.5" fill="#3e2a18" {SW}/>'
    s += f'<path d="M-20 -28Q-22 -54 -8 -54Q0 -48 8 -54Q22 -54 20 -28Z" fill="#4a3526" {SW}/>'
    s += f'<path d="M-20 -33Q0 -29 20 -33L20 -28Q0 -24 -20 -28Z" fill="url(#{p}-blue)" stroke="{I}" stroke-width="1.2"/>'
    s += f'<path d="M14 -32Q24 -44 30 -42Q24 -36 18 -30Z" fill="#c9443a" {SW}/>'   # a feather in the band
    # a big hooked blade
    s += mark('weapon') + (f'<g transform="translate(30 20) rotate(-16)"><rect x="-2.8" y="-4" width="5.6" height="13" rx="2" fill="#2a1d14" stroke="{I}" stroke-width="1.2"/>'
                           f'<path d="M-3 -4H3L5 -22Q5 -36 -9 -40Q-1 -32 -2 -22L-3 -4Z" fill="url(#{p}-bl)" stroke="{I}" stroke-width="1.4" stroke-linejoin="round"/>'
                           '<path d="M1 -8L2.6 -22Q2.6 -30 -4 -35" stroke="#fff" stroke-width=".9" fill="none" opacity=".7"/>'
                           f'<rect x="-5.5" y="-6" width="11" height="3" rx="1.2" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1"/></g>'
                           + arm(15, 8, 30, 20, '#3a2a20') + hand(p, 30, 20))
    s += mark('off') + (f'<g transform="translate(-30 10) rotate(-8)"><rect x="-11" y="-16" width="22" height="28" rx="1.5" fill="url(#{p}-paper)" {SW}/>'
                        '<text x="0" y="-9" text-anchor="middle" font-size="4.4" font-weight="900" fill="#5e3a1c" font-family="Georgia,serif">WANTED</text>'
                        f'<circle cx="0" cy="0" r="4.6" fill="none" stroke="#5e3a1c" stroke-width="1"/><path d="M-6 9Q0 4 6 9" stroke="#5e3a1c" stroke-width="1" fill="none"/>'
                        f'<path d="M-6 -3L-2 -1M2 -1L6 -3" stroke="#5e3a1c" stroke-width=".8"/><path d="M-9 -13L9 11" stroke="#b8302a" stroke-width="1.4" opacity=".8"/></g>'
                        + arm(-15, 8, -26, 20, '#3a2a20') + hand(p, -26, 20))
    return s


# ---------------------------------------------------------- Tax collector ----
def tax_collector():
    """He collects for you (+gold for each standing): a tall top hat, round spectacles, grey
    side whiskers, a frock coat with gold buttons and a cravat, a quill and an open ledger."""
    p = 'tx'
    s = tgrads(p, 'white') + ground(30)
    s += mark('back') + f'<path d="M-16 20L-24 52L-12 48ZM16 20L24 52L12 48Z" fill="url(#{p}-ink)" {SW}/>'
    s += mark('body') + legs(p, -15, 3, 12, '#1b2238', '#3b4a6e')
    s += f'<path d="M-19 2H19L22 44Q22 47 19 47H-19Q-22 47 -22 44Z" fill="url(#{p}-tun)" {SW}/>'
    s += f'<path d="M-6 2H6L4 30H-4Z" fill="#eef2f8" stroke="{I}" stroke-width="1.2"/>' + ''.join(f'<circle cx="{x}" cy="{y}" r="1.6" fill="url(#{p}-gold)" stroke="{I}" stroke-width=".7"/>' for x in (-9, 9) for y in (12, 22, 32))
    s += f'<path d="M-6 2Q0 8 6 2L4 10Q0 14 -4 10Z" fill="#ffffff" {SW}/>'   # cravat
    s += f'<rect x="-21" y="32" width="42" height="4" fill="#3e2a18" stroke="{I}" stroke-width="1.1"/>'
    # grey whiskers, then the face, spectacles and a thin satisfied smile
    s += f'<path d="M-22 -26Q-26 -10 -18 -2L-16 -18ZM22 -26Q26 -10 18 -2L16 -18Z" fill="url(#{p}-hair)" {SW}/>'
    s += face(p, brows='#9a9aa6')
    s += ''.join(f'<circle cx="{x}" cy="-10.5" r="5.8" fill="#bfe3ff" fill-opacity=".25" stroke="url(#{p}-gold)" stroke-width="1.6"/>' for x in (-8, 8))
    s += f'<path d="M-2.2 -10.5H2.2" stroke="url(#{p}-gold)" stroke-width="1.4"/>'
    # top hat with a blue band and a coin pin
    s += f'<ellipse cy="-30" rx="27" ry="5.5" fill="url(#{p}-ink)" {SW}/>'
    s += f'<path d="M-17 -31L-19 -68Q0 -72 19 -68L17 -31Z" fill="url(#{p}-ink)" {SW}/>'
    s += f'<path d="M-17.6 -42L17.6 -42L17.2 -34L-17.2 -34Z" fill="url(#{p}-blue)" stroke="{I}" stroke-width="1.1"/>' + coin(p, 10, -38, 3.6)
    s += '<path d="M-12 -64Q-14 -50 -12 -44" stroke="#fff" stroke-width="1.6" opacity=".35" fill="none" stroke-linecap="round"/>'
    # the quill, writing
    s += mark('weapon') + (f'<g transform="translate(29 18) rotate(28)"><path d="M0 4L1 -6Q10 -20 6 -36Q-2 -22 -1 -6Z" fill="#fff" {SW}/>'
                           f'<path d="M0.5 -4Q3 -20 6 -34" stroke="#c3ccda" stroke-width="1" fill="none"/><path d="M-0.5 4L0 10" stroke="{I}" stroke-width="1.6"/></g>'
                           + arm(15, 8, 29, 18) + hand(p, 29, 18))
    # the open ledger
    s += mark('off') + (f'<g transform="translate(-28 22) rotate(-10)"><path d="M-14 -8L0 -6L14 -8V10L0 12L-14 10Z" fill="url(#{p}-ink)" {SW}/>'
                        f'<path d="M-12 -7L0 -5V10L-12 8ZM12 -7L0 -5V10L12 8Z" fill="url(#{p}-paper)" stroke="{I}" stroke-width="1"/>'
                        + ''.join(f'<path d="M-10 {y}L-2 {y+0.6}M2 {y+0.6}L10 {y}" stroke="#8a7650" stroke-width=".7"/>' for y in (-3, 0, 3, 6))
                        + f'<path d="M4 6L10 5.4" stroke="#c22f3a" stroke-width="1"/></g>'
                        + arm(-15, 8, -24, 22) + hand(p, -24, 22))
    return s


# ----------------------------------------------------------- Golden golem ----
def golden_golem():
    """The user's pick (2026-12-21, look C3): a soft, chubby gold ingot with rounded corners,
    a happy face (arched brows, sparkly gem eyes, rosy cheeks, a wide smile), a round blue
    gem stamp on its belly and stubby bar arms. Drawn in trade_looks.py."""
    from trade_looks import golem_chubby
    return golem_chubby()


def golden_golem_bars():
    """The user's pick (2026-12-21, look C, made happier): a golem of gold bars, an ingot for a
    body and a smaller one for a head with bevelled tops, sparkly blue gem eyes under arched
    brows, a wide smile and rosy cheeks, a blue gem stamped in its chest (the side's colour),
    and little ingots for fists. Gold level-ups give it double."""
    p = 'gg'
    s = tgrads(p, 'white') + ground(36)
    s += mark('body') + legs(p, -18, 4, 14, '#d9a441', '#a8700c')
    s += f'<path d="M-34 44L-28 -6H28L34 44Z" fill="url(#{p}-aurum)" {SW}/><path d="M-28 -6L-22 -14H22L28 -6Z" fill="#ffe9a0" {SW}/>'
    s += '<path d="M-24 0L-29 38" stroke="#fff" stroke-width="2.4" opacity=".6" stroke-linecap="round"/>'
    s += f'<rect x="-9" y="10" width="18" height="18" rx="2" fill="#c9941e" {SW}/><path d="M0 12L7 19L0 26L-7 19Z" fill="url(#{p}-sapph)" stroke="{I}" stroke-width="1"/>'
    s += '<path d="M-2 14L-4 19" stroke="#fff" stroke-width="1" opacity=".7"/>'
    s += f'<path d="M-22 -14L-18 -50H18L22 -14Z" fill="url(#{p}-aurum)" {SW}/><path d="M-18 -50L-13 -57H13L18 -50Z" fill="#ffe9a0" {SW}/>'
    s += '<path d="M-14 -46L-17 -20" stroke="#fff" stroke-width="2" opacity=".6" stroke-linecap="round"/>'
    # a happy face: arched brows, big sparkly gem eyes, rosy cheeks, a wide open smile
    s += f'<path d="M-14 -38Q-9 -42 -4 -38M4 -38Q9 -42 14 -38" stroke="#a8700c" stroke-width="2.2" fill="none" stroke-linecap="round"/>'
    s += ''.join(f'<ellipse cx="{x}" cy="-30" rx="4.4" ry="5" fill="url(#{p}-sapph)" stroke="{I}" stroke-width="1.2"/><circle cx="{x+1.5}" cy="-32" r="1.5" fill="#fff"/><circle cx="{x-1.3}" cy="-28" r=".7" fill="#fff"/>' for x in (-8, 8))
    s += ''.join(f'<ellipse cx="{x}" cy="-23" rx="3.6" ry="2" fill="#ff8a7a" opacity=".55"/>' for x in (-13, 13))
    s += f'<path d="M-6 -22Q0 -15 6 -22Z" fill="#7a2a2a" stroke="{I}" stroke-width="1.3" stroke-linejoin="round"/><path d="M-3 -18.6Q0 -17 3 -18.6" stroke="#ff8a8a" stroke-width="1.4" fill="none" stroke-linecap="round"/>'
    def bar(x, y):
        return f'<path d="M{x-8} {y+7}L{x-6} {y-5}H{x+6}L{x+8} {y+7}Z" fill="url(#{p}-aurum)" {SW}/><path d="M{x-6} {y-5}L{x-4} {y-8}H{x+4}L{x+6} {y-5}Z" fill="#ffe9a0" stroke="{I}" stroke-width="1.2"/>'
    s += mark('weapon') + arm(28, 4, 38, 20, '#d9a441') + bar(38, 24)
    s += mark('off') + arm(-28, 4, -38, 20, '#d9a441') + bar(-38, 24)
    return s


UNITS = [("Merchant", "Headscarf, apron, a pack and a coin pouch (she)", merchant),
         ("Hoarder", "Pig onesie, curly tail, hugging his piggy bank", hoarder),
         ("Bounty hunter", "Wide hat, neck bandana, smirk, hooked blade (he)", bounty_hunter),
         ("Tax collector", "Top hat, spectacles, quill and ledger", tax_collector),
         ("Golden golem", "A chubby gold ingot, happy, a blue gem belly", golden_golem)]

if __name__ == '__main__':
    shade = [softv(f't{i}', -14, -10, '#2a2060', .26, blur=2.2) for i in range(len(UNITS))]
    syms = ''.join(f'<symbol id="u{i}" viewBox="-66 -70 132 132" overflow="visible">{shade[i](fn())}</symbol>' for i, (_, _, fn) in enumerate(UNITS))
    W, H = 30 + len(UNITS) * 292, 780
    cells = ''
    for i, (n, h, _) in enumerate(UNITS):
        x = 30 + i * 292
        cells += (f'<rect x="{x}" y="110" width="272" height="640" rx="18" fill="#1b2030" stroke="#333b52"/>'
                  f'<use href="#u{i}" x="{x+6}" y="120" width="260" height="260"/>'
                  f'<text x="{x+18}" y="410" font-size="24" font-weight="800">{n}</text>'
                  f'<text x="{x+18}" y="436" font-size="12.5" fill="#9ecbf5">{h}</text>'
                  f'<use href="#u{i}" x="{x+20}" y="470" width="128" height="128"/><use href="#u{i}" x="{x+170}" y="510" width="64" height="64"/>'
                  f'<use href="#u{i}" x="{x+40}" y="650" width="44" height="44"/><use href="#u{i}" x="{x+110}" y="656" width="32" height="32"/><use href="#u{i}" x="{x+170}" y="660" width="24" height="24"/>'
                  f'<text x="{x+136}" y="730" text-anchor="middle" font-size="12" fill="#a9b2c8">128 · 64 · 44 · 32 · 24 px</text>')
    html = f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#12151f}}</style></head><body>
<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg" fill="#fff" font-family="system-ui,-apple-system,sans-serif"><defs>{syms}</defs>
<rect width="{W}" height="{H}" fill="#12151f"/>
<text x="40" y="58" font-size="34" font-weight="800">Trade units · Chibi, B6 Feathered</text>
<text x="40" y="90" font-size="18" fill="#9ecbf5">Same family; each holds what its ability is about: coins, a chest, a poster, a ledger, gold veins</text>{cells}</svg></body></html>'''
    open('trade-all.html', 'w').write(html)
