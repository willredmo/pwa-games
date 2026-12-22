# Commanders as characters (the user, 2026-12-22: "design characters for commanders instead of
# just an emoji"). Same family as the units (Chibi + B6 shading), but leaders: each wears a gold
# commander's sash and holds what its power is about. Blue is the side colour, so the enemy's
# turn red like the units. -> commanders.html / commanders.png
from ideas import lg, rg
from variants import arm, mark
from celvars import softv
from defense import I, SW, ground, legs, face, hand
from support import fface, hair_back, bangs, dress, star
from trade import tgrads, coin


def sash(p):
    """The commander's gold sash, shoulder to hip, with a star badge."""
    return (f'<path d="M-17 4L15 38L9 42L-21 9Z" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.3"/>'
            + star(-4, 20, 4.6, '#ffffff', 1))


def coat(p, fill='tun', trim='#e9c25a', long=True):
    """A commander's coat: longer than a tunic, with a gold trim and buttons."""
    y = 50 if long else 44
    return (f'<path d="M-19 2H19L26 {y-4}Q26 {y} 22 {y}H-22Q-26 {y} -26 {y-4}Z" fill="url(#{p}-{fill})" {SW}/>'
            f'<path d="M0 3V{y-2}" stroke="{I}" stroke-width="1.2"/>'
            + ''.join(f'<circle cx="{x}" cy="{yy}" r="1.5" fill="url(#{p}-gold)" stroke="{I}" stroke-width=".7"/>' for x in (-4, 4) for yy in (10, 18, 26))
            + f'<path d="M-25 {y-5}Q0 {y-1} 25 {y-5}" stroke="{trim}" stroke-width="2.2" fill="none"/>')


def beard(p, short=True):
    if short:
        return (f'<path d="M-18 -10Q-18 4 -8 8Q0 11 8 8Q18 4 18 -10Q12 -4 6 -5Q0 0 -6 -5Q-12 -4 -18 -10Z" fill="url(#{p}-hair)" {SW}/>'
                f'<path d="M-6 -4Q0 -7 6 -4" stroke="{I}" stroke-width="1.2" fill="none" stroke-linecap="round"/>')
    return (f'<path d="M-18 -10Q-20 14 -6 24Q0 28 6 24Q20 14 18 -10Q12 -4 6 -5Q0 0 -6 -5Q-12 -4 -18 -10Z" fill="url(#{p}-hair)" {SW}/>'
            f'<path d="M-6 -4Q0 -7 6 -4" stroke="{I}" stroke-width="1.2" fill="none" stroke-linecap="round"/>')


def dome(p, fill=None):
    """The back of the head (hair, or skin for a bald pate), so a hat sits on a head, not on air."""
    f = fill or 'hair'
    return f'<circle cy="-22" r="27" fill="url(#{p}-{f})" {SW}/>'


def seam(p):
    """Hide the face's top edge on a bald head (the units always cover it with hair or a helmet)."""
    return f'<path d="M-19.3 -23H19.3V-18.6Q0 -18 -19.3 -18.6Z" fill="url(#{p}-face)"/>'


def short_hair(p):
    return (f'<path d="M-22 -16Q-26 -46 0 -46Q26 -46 22 -16Q18 -28 8 -30Q0 -24 -8 -30Q-18 -28 -22 -16Z" fill="url(#{p}-hair)" {SW}/>'
            '<path d="M-10 -40Q-2 -43 8 -41" stroke="#fff" stroke-width="1.4" fill="none" opacity=".5" stroke-linecap="round"/>')


# ---------------------------------------------------------------- Captain ----
def captain():
    """Lead from the front: a sea captain, grey beard, a gold-trimmed tricorne, a navy greatcoat,
    a spyglass raised in one hand and a cutlass at the ready."""
    p = 'cc'
    s = tgrads(p, 'white') + ground(32)
    s += mark('body') + legs(p, -15, 3, 12, '#1b2238', '#e9c25a')
    s += coat(p, 'ink', '#e9c25a') + sash(p)
    s += dome(p) + face(p, brows='#c9c0ad') + beard(p)
    # tricorne, sitting on the head
    s += (f'<path d="M-31 -22Q-20 -32 0 -28Q20 -32 31 -22Q28 -44 0 -50Q-28 -44 -31 -22Z" fill="url(#{p}-ink)" {SW}/>'
          f'<path d="M-31 -22Q-20 -32 0 -28Q20 -32 31 -22" stroke="#e9c25a" stroke-width="2.4" fill="none"/>'
          f'<path d="M-4 -40L0 -34L4 -40L0 -44Z" fill="url(#{p}-gold)" stroke="{I}" stroke-width=".9"/>')
    # a cutlass held up and out
    s += mark('weapon') + (f'<g transform="translate(30 22) rotate(24)"><path d="M-2 -6Q8 -30 3 -50Q-4 -30 -4 -6Z" fill="url(#{p}-bl)" {SW}/>'
                           f'<path d="M-8 -5H6" stroke="url(#{p}-gold)" stroke-width="3.6" stroke-linecap="round"/>'
                           f'<path d="M-6 -4Q-9 4 -2 8" stroke="url(#{p}-gold)" stroke-width="2" fill="none"/>'
                           f'<rect x="-2.6" y="-4" width="5" height="11" rx="2" fill="url(#{p}-wood)" stroke="{I}" stroke-width="1.2"/></g>')
    s += arm(16, 8, 30, 22, '#3b4a6e') + hand(p, 30, 22)
    # spyglass raised
    s += mark('off') + (f'<g transform="translate(-26 4) rotate(-50)"><rect x="-3.4" y="-14" width="6.8" height="14" rx="1.5" fill="url(#{p}-wood)" {SW}/>'
                        f'<rect x="-4.4" y="-26" width="8.8" height="13" rx="1.5" fill="url(#{p}-gold)" {SW}/>'
                        f'<rect x="-5.6" y="-31" width="11.2" height="6" rx="1.5" fill="url(#{p}-gold)" {SW}/>'
                        f'<ellipse cy="-31" rx="5" ry="1.8" fill="url(#{p}-sapph)" stroke="{I}" stroke-width="1"/></g>') + arm(-16, 8, -26, 4, '#3b4a6e') + hand(p, -26, 4)
    return s


# ---------------------------------------------------------- Quartermaster ----
def quartermaster():
    """A wide row: she keeps the stores. A green bandana, rolled sleeves, a canvas apron, a crate
    on her back, a pencil behind her ear and a ticked clipboard."""
    p = 'cq'
    s = tgrads(p, 'red') + ground(32)
    s += mark('back') + (f'<rect x="-44" y="-12" width="30" height="34" rx="3" fill="url(#{p}-wood)" {SW}/>'
                         f'<path d="M-44 -1H-14M-44 10H-14M-38 -12V22" stroke="#5e3a1c" stroke-width="1.3"/>')
    s += mark('body') + legs(p, -15, 3, 12, '#4a3a2a', '#6b5a44')
    s += dress(p, 'tun', '#e9c25a') + sash(p)
    s += f'<path d="M-13 8H13L15 44Q15 46 12 46H-12Q-15 46 -15 44Z" fill="#d9caa4" {SW}/><path d="M-6 20H6V28H-6Z" fill="none" stroke="#8a7a54" stroke-width="1.2"/>'
    s += hair_back(p, 0) + fface(p, '#a84a22')
    s += (f'<path d="M-24 -20Q-26 -48 0 -50Q26 -48 24 -20Q20 -30 0 -32Q-20 -30 -24 -20Z" fill="#3f8f4e" {SW}/>'
          f'<path d="M-18 -24Q-10 -30 0 -26Q10 -30 18 -24" stroke="url(#{p}-hair)" stroke-width="4" fill="none" stroke-linecap="round"/>'
          f'<path d="M22 -30Q34 -30 34 -20Q28 -24 24 -22Z" fill="#3f8f4e" {SW}/>'
          f'<path d="M14 -34L30 -46" stroke="#f0b429" stroke-width="3" stroke-linecap="round"/><path d="M28 -44.5L31 -46.5" stroke="{I}" stroke-width="2.4" stroke-linecap="round"/>')
    s += mark('weapon') + (f'<g transform="translate(30 18) rotate(8)"><rect x="-9" y="-12" width="18" height="24" rx="2" fill="url(#{p}-wood)" {SW}/>'
                           f'<rect x="-7" y="-9" width="14" height="19" fill="url(#{p}-paper)" stroke="{I}" stroke-width="1"/>'
                           f'<rect x="-4" y="-14" width="8" height="4" rx="1" fill="#c9d3de" stroke="{I}" stroke-width="1"/>'
                           + ''.join(f'<path d="M-5 {y}L-3.6 {y+1.4}L-1.4 {y-1.4}M1 {y}H5" stroke="{I}" stroke-width=".9" fill="none"/>' for y in (-5, 0, 5))
                           + '</g>') + arm(16, 8, 26, 22) + hand(p, 26, 22)
    s += mark('off') + arm(-16, 8, -24, 22) + hand(p, -24, 22)
    return s


# ----------------------------------------------------------------- Banker ----
def banker():
    """Save gold: an old banker with mutton chops, a monocle and a bowler hat, a waistcoat with a
    gold watch chain, and a fat bag of coins."""
    p = 'cb'
    s = tgrads(p, 'white') + ground(32)
    s += mark('body') + legs(p, -15, 3, 12, '#2a2a38', '#3a3a4a')
    s += coat(p, 'ink', '#c9d3de', long=False) + sash(p)
    s += (f'<path d="M-11 6L0 16L11 6L12 30H-12Z" fill="#7a2a3a" stroke="{I}" stroke-width="1.2"/><path d="M-6 3L0 14L6 3Z" fill="#ffffff" stroke="{I}" stroke-width="1"/>'
          f'<path d="M-9 18Q0 24 9 18" stroke="url(#{p}-gold)" stroke-width="1.6" fill="none"/>' + coin(p, 9, 18, 2.6))
    s += dome(p) + face(p, brows='#e6e0d4')
    s += (f'<circle cx="8" cy="-11" r="5.4" fill="none" stroke="url(#{p}-gold)" stroke-width="1.8"/>'
          f'<path d="M13 -9Q16 0 14 10" stroke="#e9c25a" stroke-width=".8" fill="none"/>')
    s += (f'<path d="M-21 -26Q-22 -52 0 -52Q22 -52 21 -26Z" fill="#2a2a38" {SW}/><path d="M-21 -30Q0 -34 21 -30" stroke="#7a2a3a" stroke-width="3"/>'
          f'<path d="M-30 -24Q0 -32 30 -24Q26 -19 0 -22Q-26 -19 -30 -24Z" fill="#2a2a38" {SW}/>')
    s += mark('weapon') + (f'<path d="M22 22Q14 34 22 44Q32 48 40 44Q48 34 38 22Z" fill="url(#{p}-leather)" {SW}/>'
                           f'<path d="M24 22Q31 26 37 22" stroke="#e9c25a" stroke-width="1.6" fill="none"/>' + coin(p, 31, 36, 4.2)
                           + arm(16, 8, 30, 20, '#3b4a6e') + hand(p, 30, 20))
    s += mark('off') + arm(-16, 8, -24, 22, '#3b4a6e') + hand(p, -24, 22)
    return s


# ------------------------------------------------------------ Drillmaster ----
def drillmaster():
    """Merges: a drum major. A tall shako with a plume, a blue jacket with white cross-belts, a
    side drum on her hip and a baton held high."""
    p = 'cd'
    s = tgrads(p, 'brown') + ground(32)
    s += mark('body') + legs(p, -15, 3, 12, '#ffffff', '#c9d3de')
    s += dress(p, 'tun', '#ffffff')
    s += f'<path d="M-16 4L16 34M16 4L-16 34" stroke="#ffffff" stroke-width="4"/><path d="M-16 4L16 34M16 4L-16 34" stroke="{I}" stroke-width=".8" opacity=".4"/>' + sash(p)
    s += hair_back(p, -4) + fface(p, '#6b3e22') + bangs(p)
    s += (f'<path d="M-18 -36L-16 -62Q0 -66 16 -62L18 -36Q0 -40 -18 -36Z" fill="url(#{p}-tun)" {SW}/>'
          f'<path d="M-20 -36Q0 -41 20 -36" stroke="url(#{p}-gold)" stroke-width="3.4" fill="none"/>' + star(0, -48, 5, f'url(#{p}-gold)')
          + f'<path d="M-2 -64Q-6 -80 4 -86Q2 -74 6 -64Z" fill="url(#{p}-plume)" {SW}/>')
    # the drum at her hip
    s += (f'<g transform="translate(-30 30)"><ellipse cy="-6" rx="11" ry="4" fill="#f3eee2" {SW}/><path d="M-11 -6V8Q0 13 11 8V-6" fill="url(#{p}-red)" {SW}/>'
          f'<path d="M-11 -2L-4 8L4 -4L11 6" stroke="#ffffff" stroke-width="1.3" fill="none"/></g>')
    s += mark('weapon') + (f'<g transform="translate(28 18) rotate(-20)"><rect x="-1.6" y="-46" width="3.2" height="46" rx="1.4" fill="#f3eee2" {SW}/>'
                           f'<circle cy="-48" r="4.4" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.3"/></g>') + arm(16, 8, 28, 18) + hand(p, 28, 18)
    s += mark('off') + arm(-16, 8, -22, 20) + hand(p, -22, 20)
    return s


# --------------------------------------------------------------- Chaplain ----
def chaplain():
    """Supports: a round, kindly friar. A tonsure, a brown habit with a rope belt and a blue stole,
    a glowing holy book and a censer on a chain."""
    p = 'ch'
    s = tgrads(p, 'brown') + ground(32)
    s += mark('body') + legs(p, -15, 3, 12, '#5e3a1c', '#7a5230')
    s += f'<path d="M-20 2H20L28 48Q28 52 24 52H-24Q-28 52 -28 48Z" fill="url(#{p}-leather)" {SW}/>'
    s += f'<path d="M-10 3L-8 46M10 3L8 46" stroke="url(#{p}-tun)" stroke-width="5"/>' + star(-8.6, 38, 3, f'url(#{p}-gold)') + star(8.6, 38, 3, f'url(#{p}-gold)')
    s += f'<path d="M-22 26Q0 31 22 26" stroke="#e6d3a8" stroke-width="3" fill="none"/><path d="M8 28L10 40M12 28L15 38" stroke="#e6d3a8" stroke-width="2"/>'
    s += sash(p)
    s += dome(p, 'face') + '<path d="M-10 -42Q-2 -46 8 -44" stroke="#fff" stroke-width="1.6" fill="none" opacity=".5" stroke-linecap="round"/>'
    s += face(p, brows='#5e3a1c', grin=True) + seam(p)
    # the ring of hair round a tonsure
    s += (f'<path d="M-27 -18Q-29 -34 -20 -40Q-14 -32 -21 -16Z" fill="url(#{p}-hair)" {SW}/>'
          f'<path d="M27 -18Q29 -34 20 -40Q14 -32 21 -16Z" fill="url(#{p}-hair)" {SW}/>')
    s += mark('weapon') + (f'<path d="M28 20V34" stroke="#c9d3de" stroke-width="1.2" stroke-dasharray="1.6 1"/>'
                           f'<path d="M22 34H34L32 44Q28 47 24 44Z" fill="url(#{p}-gold)" {SW}/><path d="M24 34Q28 28 32 34" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.2"/>'
                           f'<path d="M26 30Q22 22 28 16Q24 22 30 26" stroke="#dfe6ee" stroke-width="1.6" fill="none" opacity=".8"/>'
                           + arm(16, 8, 28, 18, '#8a5a32') + hand(p, 28, 18))
    s += mark('off') + (f'<g transform="translate(-26 18) rotate(-12)"><circle r="16" fill="url(#{p}-glow)" opacity=".55"/>'
                        f'<rect x="-10" y="-8" width="20" height="16" rx="2" fill="#7a2a2a" {SW}/><path d="M0 -8V8" stroke="{I}" stroke-width="1"/>'
                        f'<path d="M-2 -4H2V-1H5V2H2V6H-2V2H-5V-1H-2Z" fill="url(#{p}-gold)" stroke="{I}" stroke-width=".6"/></g>') + arm(-16, 8, -22, 16, '#8a5a32') + hand(p, -22, 16)
    return s


# -------------------------------------------------------------- Scavenger ----
def scavenger():
    """Win fights, sell: a scrappy kid with goggles pushed up, a patched jacket with a raccoon tail
    tied to the belt, a sack of loot over one shoulder and a wrench."""
    p = 'cs'
    s = tgrads(p, 'red') + ground(32)
    s += mark('back') + (f'<path d="M-24 -4Q-48 -8 -48 16Q-46 34 -26 32Q-18 20 -18 4Z" fill="#b8a27a" {SW}/>'
                         f'<path d="M-40 4L-34 10M-44 18L-36 20" stroke="#8a7a54" stroke-width="1.3"/>'
                         f'<path d="M-46 -4L-42 -14L-36 -6" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.2"/>')
    s += mark('body') + legs(p, -15, 3, 12, '#4a5a3a', '#6b7a54')
    s += coat(p, 'tun', '#8a7a54', long=False) + sash(p)
    s += (f'<rect x="8" y="24" width="9" height="8" rx="1" fill="#e6d3a8" stroke="{I}" stroke-width="1"/><path d="M10 26L15 30M15 26L10 30" stroke="{I}" stroke-width=".7"/>'
          )
    s += face(p, freckles=True, brows='#a84a22', grin=True)
    s += short_hair(p)
    s += (f'<path d="M-24 -32Q0 -38 24 -32" stroke="#5e3a1c" stroke-width="3.4" fill="none"/>'
          + ''.join(f'<circle cx="{x}" cy="-34" r="6" fill="url(#{p}-sapph)" stroke="#5e3a1c" stroke-width="2.2"/><circle cx="{x-2}" cy="-36" r="1.6" fill="#fff" opacity=".8"/>' for x in (-9, 9)))
    s += mark('weapon') + (f'<g transform="translate(28 18) rotate(150)"><rect x="-2" y="-30" width="4" height="30" rx="1.5" fill="url(#{p}-steel)" {SW}/>'
                           f'<path d="M-7 -36Q-7 -28 0 -28Q7 -28 7 -36L3 -36L3 -32H-3V-36Z" fill="url(#{p}-steel)" {SW}/></g>')
    s += arm(16, 8, 28, 18) + hand(p, 28, 18)
    s += mark('off') + arm(-16, 8, -24, 2) + hand(p, -24, 2)
    return s


# ---------------------------------------------------------------- Gambler ----
def gambler():
    """Choose your cards: a card sharp. A green dealer's visor, a waistcoat over a white shirt,
    a fan of cards in one hand and a pair of dice in the other."""
    p = 'cg'
    s = tgrads(p, 'blonde') + ground(32)
    s += mark('body') + legs(p, -15, 3, 12, '#2a2a38', '#3a3a4a')
    s += dress(p, 'cloth', '#e9c25a')
    s += f'<path d="M-16 4H16L18 30H-18Z" fill="url(#{p}-tun)" {SW}/><path d="M0 4V30" stroke="{I}" stroke-width="1"/>' + sash(p)
    s += hair_back(p, 8) + fface(p, '#b07a2a') + bangs(p)
    s += (f'<path d="M-24 -30Q0 -36 24 -30L30 -22Q0 -30 -30 -22Z" fill="#2f9e5a" {SW}/>'
          f'<path d="M-24 -30Q0 -36 24 -30" stroke="#ffffff" stroke-width="1.2" fill="none" opacity=".5"/>')
    cards = ''
    for i, rot in enumerate((-30, -10, 10, 30)):
        suit = ('#d9434e', I, '#d9434e', I)[i]
        cards += (f'<g transform="rotate({rot} 0 6)"><rect x="-5" y="-12" width="10" height="15" rx="1.6" fill="#ffffff" stroke="{I}" stroke-width="1.1"/>'
                  f'<circle cy="-5" r="2" fill="{suit}"/></g>')
    s += mark('weapon') + f'<g transform="translate(30 12)">{cards}</g>' + arm(16, 8, 28, 18) + hand(p, 28, 18)
    dice = ''.join(f'<g transform="translate({x} {y}) rotate({r})"><rect x="-5" y="-5" width="10" height="10" rx="2" fill="#ffffff" stroke="{I}" stroke-width="1.2"/>'
                   + ''.join(f'<circle cx="{dx}" cy="{dy}" r="1.1" fill="{I}"/>' for dx, dy in pips) + '</g>'
                   for x, y, r, pips in ((-30, 22, -15, ((-2, -2), (2, 2))), (-22, 28, 12, ((-2, -2), (0, 0), (2, 2)))))
    s += mark('off') + dice + arm(-16, 8, -24, 20) + hand(p, -24, 20)
    return s


# ------------------------------------------------------------- Strategist ----
def strategist():
    """Early upgrade: a young tactician with round glasses and a long blue cloak, a rolled battle
    map under one arm and a chess knight held up as she plans."""
    p = 'ct'
    s = tgrads(p, 'silver') + ground(32)
    s += mark('back') + f'<path d="M-22 0Q-34 28 -30 54H30Q34 28 22 0Z" fill="url(#{p}-blue)" {SW}/>'
    s += mark('body') + legs(p, -15, 3, 12, '#2a3550', '#3b4a6e')
    s += dress(p, 'cloth', '#3a86d6') + sash(p)
    s += hair_back(p, 12) + fface(p, '#8a80a8') + bangs(p)
    s += ''.join(f'<circle cx="{x}" cy="-11" r="5.6" fill="#ffffff" fill-opacity=".18" stroke="url(#{p}-gold)" stroke-width="1.5"/>' for x in (-8, 8))
    s += f'<path d="M-2.4 -11H2.4" stroke="url(#{p}-gold)" stroke-width="1.4"/>'
    s += f'<path d="M-20 -36L0 -44L20 -36L0 -32Z" fill="url(#{p}-ink)" {SW}/><path d="M12 -35V-26" stroke="#e9c25a" stroke-width="1.4"/><circle cx="12" cy="-25" r="1.8" fill="#e9c25a"/>'
    s += mark('weapon') + (f'<g transform="translate(30 8)"><path d="M-6 8H6L5 4Q8 -2 4 -8Q1 -14 -4 -10Q-1 -8 -3 -6Q-7 -3 -5 4Z" fill="#f3eee2" {SW}/>'
                           f'<rect x="-7" y="7" width="14" height="4" rx="1.4" fill="#f3eee2" stroke="{I}" stroke-width="1.2"/><circle cx="0" cy="-6" r=".9" fill="{I}"/></g>')
    s += arm(16, 8, 28, 22) + hand(p, 28, 22)
    s += mark('off') + (f'<g transform="translate(-24 20) rotate(-20)"><rect x="-16" y="-5" width="30" height="10" rx="5" fill="url(#{p}-paper)" {SW}/>'
                        f'<ellipse cx="14" cy="0" rx="2.4" ry="5" fill="#e6d3a8" stroke="{I}" stroke-width="1.2"/><path d="M-6 -5V5" stroke="#c9443a" stroke-width="1.6"/></g>')
    s += arm(-16, 8, -22, 20) + hand(p, -22, 20)
    return s


# --------------------------------------------- Strategist: new options (2026-12-22) ----
def strategist_marshal():
    """S1 Field marshal: a young general in a sideways bicorne with a gold cockade, a blue coat
    with gold epaulettes, a pointer stick, and a battle map unrolled in the other hand."""
    p = 's1'
    s = tgrads(p, 'brown') + ground(32)
    s += mark('body') + legs(p, -15, 3, 12, '#ffffff', '#c9d3de')
    s += coat(p, 'tun', '#e9c25a') + sash(p)
    s += ''.join(f'<path d="M{d*13} 2Q{d*24} 0 {d*24} 8L{d*14} 9Z" fill="url(#{p}-gold)" {SW}/>' + ''.join(f'<path d="M{d*(15+k*3)} 9V13" stroke="#e9c25a" stroke-width="1.4"/>' for k in range(3)) for d in (-1, 1))
    s += hair_back(p, -6) + fface(p, '#6b3e22') + bangs(p)
    s += (f'<path d="M-36 -30Q-20 -54 0 -46Q20 -54 36 -30Q18 -38 0 -36Q-18 -38 -36 -30Z" fill="url(#{p}-ink)" {SW}/>'
          f'<path d="M-36 -30Q-18 -38 0 -36Q18 -38 36 -30" stroke="#e9c25a" stroke-width="2" fill="none"/>'
          f'<circle cx="0" cy="-42" r="4.6" fill="url(#{p}-blue)" stroke="#e9c25a" stroke-width="1.6"/><circle cx="0" cy="-42" r="1.6" fill="#ffffff"/>')
    s += mark('weapon') + (f'<g transform="translate(29 20) rotate(28)"><rect x="-1.4" y="-44" width="2.8" height="44" rx="1.2" fill="url(#{p}-wood)" {SW}/>'
                           f'<circle cy="-45" r="2.6" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1"/></g>') + arm(16, 8, 29, 20) + hand(p, 29, 20)
    s += mark('off') + (f'<g transform="translate(-30 22)"><path d="M-12 -12H10V12H-12Z" fill="url(#{p}-paper)" {SW}/>'
                        f'<path d="M-8 -6Q-2 -2 2 -8Q6 -2 6 4M-8 6Q-4 2 0 6" stroke="#5e8a4a" stroke-width="1.3" fill="none"/>'
                        f'<path d="M-4 -2L0 2M0 -2L-4 2" stroke="#c9443a" stroke-width="1.6"/><path d="M2 4L4 6L7 2" stroke="#3a86d6" stroke-width="1.4" fill="none"/>'
                        f'<rect x="-14" y="-14" width="4" height="28" rx="2" fill="#e6d3a8" stroke="{I}" stroke-width="1.2"/></g>') + arm(-16, 8, -24, 20) + hand(p, -24, 20)
    return s


def strategist_chess():
    """S2 Chess master: dark hair in a high bun with a crown-shaped pin, a cape checkered black
    and white, a big chess king held up, a knight piece in the other hand."""
    p = 's2'
    s = tgrads(p, 'brown') + ground(32)
    s += mark('back') + f'<path d="M-22 0Q-40 28 -36 54H36Q40 28 22 0Z" fill="#f3eee2" {SW}/>'
    sq = ''.join(f'<rect x="{x}" y="{y}" width="8" height="8" fill="#1b1630"/>' for i, x in enumerate(range(-40, 40, 8)) for j, y in enumerate(range(6, 54, 8)) if (i + j) % 2 == 0)
    s += f'<g clip-path="url(#{p}-cape)">{sq}</g><clipPath id="{p}-cape"><path d="M-22 0Q-40 28 -36 54H36Q40 28 22 0Z"/></clipPath>'
    s += mark('body') + legs(p, -15, 3, 12, '#2a2a38', '#3a3a4a')
    s += dress(p, 'tun', '#ffffff') + sash(p)
    s += f'<circle cy="-50" r="11" fill="url(#{p}-hair)" {SW}/>' + hair_back(p, -2) + fface(p, '#3a2a1a') + bangs(p)
    s += f'<path d="M-6 -58L-4 -64L-1 -60L2 -66L4 -60L7 -64L8 -58Z" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.1"/>'
    s += mark('weapon') + (f'<g transform="translate(31 -2) scale(1.25)"><path d="M-7 16H7L5 4Q8 0 4 -4H-4Q-8 0 -5 4Z" fill="#f3eee2" {SW}/>'
                           f'<rect x="-8" y="15" width="16" height="4" rx="1.4" fill="#f3eee2" stroke="{I}" stroke-width="1.2"/>'
                           f'<path d="M-4 -4Q0 -10 4 -4" fill="#f3eee2" stroke="{I}" stroke-width="1.2"/><path d="M0 -14V-7M-3 -11H3" stroke="{I}" stroke-width="2"/></g>')
    s += arm(16, 8, 28, 22) + hand(p, 28, 22)
    s += mark('off') + (f'<g transform="translate(-26 22) scale(.8)"><path d="M-6 8H6L5 4Q8 -2 4 -8Q1 -14 -4 -10Q-1 -8 -3 -6Q-7 -3 -5 4Z" fill="#2a2a38" {SW}/>'
                        f'<rect x="-7" y="7" width="14" height="4" rx="1.4" fill="#2a2a38" stroke="{I}" stroke-width="1.2"/><circle cx="0" cy="-6" r="1" fill="#fff"/></g>')
    s += arm(-16, 8, -24, 22) + hand(p, -24, 22)
    return s


def strategist_sage():
    """S3 Sage: the classic strategist. A tall scholar's cap, a long robe with wide sleeves and a
    cloud trim, a long beard, and a white feather fan held up to the chin."""
    p = 's3'
    s = tgrads(p, 'white') + ground(32)
    s += mark('body') + legs(p, -15, 3, 12, '#2a3550', '#3b4a6e')
    s += f'<path d="M-20 2H20L30 50Q30 53 26 53H-26Q-30 53 -30 50Z" fill="url(#{p}-cloth)" {SW}/>'
    s += f'<path d="M-6 2L0 14L6 2" fill="url(#{p}-tun)" stroke="{I}" stroke-width="1.2"/><path d="M-29 46Q-20 40 -12 46Q-4 40 4 46Q12 40 20 46Q26 42 29 46" stroke="url(#{p}-tun)" stroke-width="3" fill="none"/>'
    s += sash(p)
    s += dome(p) + face(p, brows='#e6e0d4') + beard(p, short=False)
    s += (f'<path d="M-14 -36H14L12 -60H-12Z" fill="url(#{p}-ink)" {SW}/><path d="M-20 -36Q0 -41 20 -36L18 -32Q0 -36 -18 -32Z" fill="url(#{p}-ink)" {SW}/>'
          f'<rect x="-3" y="-56" width="6" height="10" rx="1.4" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1"/>')
    fan = ''.join(f'<path d="M0 0L{12*__import__("math").sin(a):.1f} {-26*__import__("math").cos(a):.1f}" stroke="#d9dde4" stroke-width="7" stroke-linecap="round"/>' for a in (-.5, -.25, 0, .25, .5))
    s += mark('weapon') + (f'<g transform="translate(26 12) rotate(-14)"><path d="M0 2L-14 -22Q0 -34 14 -22Z" fill="#ffffff" {SW}/>'
                           + ''.join(f'<path d="M0 2L{x} -27" stroke="#c9d3de" stroke-width=".9"/>' for x in (-8, -3, 3, 8))
                           + f'<rect x="-2" y="0" width="4" height="12" rx="1.5" fill="url(#{p}-wood)" stroke="{I}" stroke-width="1.1"/></g>')
    s += arm(16, 8, 26, 18, '#eef2f8') + hand(p, 26, 18)
    s += mark('off') + arm(-16, 8, -24, 24, '#eef2f8') + hand(p, -24, 24)
    return s


def strategist_scout():
    """S4 Spymaster: a hooded cloak over short silver hair, a compass on a chain, and a rolled map
    held out like a pointer, a raven perched on her shoulder."""
    p = 's4'
    s = tgrads(p, 'silver') + ground(32)
    s += mark('back') + f'<path d="M-24 -8Q-38 26 -32 54H32Q38 26 24 -8Z" fill="url(#{p}-ink)" {SW}/>'
    s += mark('body') + legs(p, -15, 3, 12, '#2a2a38', '#3a3a4a')
    s += dress(p, 'tun', '#e9c25a') + sash(p)
    s += (f'<path d="M-6 4L0 20L6 4" stroke="url(#{p}-gold)" stroke-width="1" fill="none"/>'
          f'<circle cx="0" cy="22" r="5" fill="url(#{p}-gold)" stroke="{I}" stroke-width="1.2"/><circle cx="0" cy="22" r="3.2" fill="#f3eee2"/><path d="M0 19.6L1 22L0 24.4L-1 22Z" fill="#c9443a"/>')
    s += f'<path d="M-30 -6Q-34 -46 0 -52Q34 -46 30 -6Q20 -14 18 -22Q0 -26 -18 -22Q-20 -14 -30 -6Z" fill="url(#{p}-ink)" {SW}/>'
    s += fface(p, '#8a80a8') + bangs(p)
    s += f'<path d="M-24 -18Q-26 -44 0 -46Q26 -44 24 -18Q22 -32 0 -34Q-22 -32 -24 -18Z" fill="url(#{p}-ink)" {SW}/>'
    # raven on the shoulder
    s += (f'<g transform="translate(-20 0)"><path d="M-8 4Q-10 -8 -2 -10Q6 -10 6 -2Q8 4 2 6Z" fill="#2a2a38" {SW}/>'
          f'<path d="M5 -6L11 -5L5 -3Z" fill="#e9c25a" stroke="{I}" stroke-width=".8"/><circle cx="2" cy="-6" r="1.1" fill="#fff"/></g>')
    s += mark('weapon') + (f'<g transform="translate(30 18) rotate(-35)"><rect x="-4" y="-30" width="8" height="30" rx="4" fill="url(#{p}-paper)" {SW}/>'
                           f'<ellipse cy="-30" rx="4" ry="2" fill="#e6d3a8" stroke="{I}" stroke-width="1.1"/><path d="M-4 -14H4" stroke="#c9443a" stroke-width="1.6"/></g>')
    s += arm(16, 8, 28, 20, '#2a3550') + hand(p, 28, 20)
    s += mark('off') + arm(-16, 8, -24, 22, '#2a3550') + hand(p, -24, 22)
    return s


# ----------------------------------------- Strategist: chess looks (2026-12-22) ----
def _king(p, fill='#f3eee2', k=1.0):
    return (f'<g transform="scale({k})"><path d="M-7 16H7L5 4Q8 0 4 -4H-4Q-8 0 -5 4Z" fill="{fill}" {SW}/>'
            f'<rect x="-8" y="15" width="16" height="4" rx="1.4" fill="{fill}" stroke="{I}" stroke-width="1.2"/>'
            f'<path d="M-4 -4Q0 -10 4 -4" fill="{fill}" stroke="{I}" stroke-width="1.2"/><path d="M0 -14V-7M-3 -11H3" stroke="{I}" stroke-width="2"/></g>')


def _knight(fill, k=1.0):
    return (f'<g transform="scale({k})"><path d="M-6 8H6L5 4Q8 -2 4 -8Q1 -14 -4 -10Q-1 -8 -3 -6Q-7 -3 -5 4Z" fill="{fill}" {SW}/>'
            f'<rect x="-7" y="7" width="14" height="4" rx="1.4" fill="{fill}" stroke="{I}" stroke-width="1.2"/><circle cx="0" cy="-6" r="1" fill="#e9c25a"/></g>')


def _checks(p, path, x0, x1, y0, y1, n=8, dark='#1b1630'):
    sq = ''.join(f'<rect x="{x}" y="{y}" width="{n}" height="{n}" fill="{dark}"/>' for i, x in enumerate(range(x0, x1, n)) for j, y in enumerate(range(y0, y1, n)) if (i + j) % 2 == 0)
    cid = f'{p}-ck{abs(hash(path)) % 9999}'
    return f'<clipPath id="{cid}"><path d="{path}"/></clipPath><g clip-path="url(#{cid})">{sq}</g>'


def chess_queen():
    """C1 Chess queen: a white-and-black checkered gown, a crown shaped like the queen piece's
    coronet, long dark hair, and the white king held up like a prize."""
    p = 'k1'
    s = tgrads(p, 'brown') + ground(32)
    gown = 'M-19 2H19L29 50Q29 53 25 53H-25Q-29 53 -29 50Z'
    s += mark('body') + legs(p, -15, 3, 12, '#2a2a38', '#3a3a4a')
    s += f'<path d="{gown}" fill="#f3eee2" {SW}/>' + _checks(p, gown, -32, 32, 14, 56, 7) + f'<path d="{gown}" fill="none" {SW}/>'
    s += f'<path d="M-19 2H19L20 14Q0 18 -20 14Z" fill="url(#{p}-tun)" {SW}/>' + sash(p)
    s += hair_back(p, 20) + fface(p, '#3a2a1a') + bangs(p)
    # the queen's coronet: a band of points, each with a ball
    pts = ''.join(f'L{x} {-58 if i % 2 == 0 else -46}' for i, x in enumerate(range(-16, 17, 4)))
    s += (f'<path d="M-18 -38{pts}L18 -38Q0 -42 -18 -38Z" fill="url(#{p}-gold)" {SW}/>'
          + ''.join(f'<circle cx="{x}" cy="-59" r="2" fill="#ffffff" stroke="{I}" stroke-width="1"/>' for x in range(-16, 17, 8))
          + f'<circle cx="0" cy="-42" r="2.6" fill="url(#{p}-sapph)" stroke="{I}" stroke-width="1"/>')
    s += mark('weapon') + f'<g transform="translate(31 -2)">{_king(p, k=1.2)}</g>' + arm(16, 8, 28, 22) + hand(p, 28, 22)
    s += mark('off') + arm(-16, 8, -24, 22) + hand(p, -24, 22)
    return s


def chess_knight():
    """C2 Knight helm: a girl in a helmet shaped like the chess knight's horse head, a tabard of
    black and white squares, and a lance with a checkered pennant."""
    p = 'k2'
    s = tgrads(p, 'red') + ground(32)
    s += mark('weapon') + (f'<g transform="translate(29 22) rotate(6)"><rect x="-1.8" y="-74" width="3.6" height="86" rx="1.5" fill="url(#{p}-wood)" {SW}/>'
                           f'<path d="M1.8 -72H26L1.8 -56Z" fill="#f3eee2" {SW}/>'
                           f'<path d="M1.8 -72H9V-66H1.8ZM9 -66H16V-61.5H9Z" fill="#1b1630"/><path d="M1.8 -72H26L1.8 -56Z" fill="none" {SW}/></g>')
    s += mark('body') + legs(p, -15, 3, 12, '#2a2a38', '#3a3a4a')
    tab = 'M-19 2H19L24 46Q24 49 21 49H-21Q-24 49 -24 46Z'
    s += f'<path d="{tab}" fill="#f3eee2" {SW}/>' + _checks(p, tab, -26, 26, 2, 50, 8) + f'<path d="{tab}" fill="none" {SW}/>' + sash(p)
    s += hair_back(p, 6) + fface(p, '#a84a22')
    # a steel cap crested with the chess knight's horse head: arched neck, mane, muzzle forward
    s += (f'<path d="M-24 -18Q-26 -48 0 -48Q26 -48 24 -18Q14 -28 0 -28Q-14 -28 -24 -18Z" fill="url(#{p}-steel)" {SW}/>'
          f'<path d="M-24 -24Q0 -30 24 -24" stroke="url(#{p}-gold)" stroke-width="2.6" fill="none"/>'
          f'<path d="M-12 -46Q-16 -62 -8 -74Q-4 -84 4 -82L6 -88L10 -80Q20 -74 26 -62Q28 -56 22 -54Q18 -58 12 -56Q8 -52 12 -46Z" fill="url(#{p}-steel)" {SW}/>'
          f'<path d="M-12 -46Q-20 -60 -14 -74Q-8 -82 -2 -82Q-8 -72 -8 -60Q-8 -52 -6 -46Z" fill="url(#{p}-plume)" {SW}/>'
          f'<circle cx="12" cy="-70" r="1.8" fill="{I}"/><path d="M22 -58Q24 -60 23 -62" stroke="{I}" stroke-width="1.1" fill="none"/>')
    s += arm(16, 8, 29, 22) + hand(p, 29, 22)
    s += mark('off') + arm(-16, 8, -24, 22) + hand(p, -24, 22)
    return s


def chess_grandmaster():
    """C3 Grandmaster: an old master with a neat white beard and a beret, a vest with a pocket
    watch, a folding chessboard under one arm and a chess clock held up in the other hand."""
    p = 'k3'
    s = tgrads(p, 'white') + ground(32)
    s += mark('body') + legs(p, -15, 3, 12, '#2a2a38', '#3a3a4a')
    s += coat(p, 'ink', '#c9d3de', long=False) + sash(p)
    s += f'<path d="M-11 6L0 16L11 6L12 30H-12Z" fill="url(#{p}-tun)" stroke="{I}" stroke-width="1.2"/><path d="M-6 3L0 14L6 3Z" fill="#ffffff" stroke="{I}" stroke-width="1"/>'
    s += dome(p) + face(p, brows='#e6e0d4') + beard(p)
    s += ''.join(f'<circle cx="{x}" cy="-11" r="5.4" fill="#ffffff" fill-opacity=".15" stroke="{I}" stroke-width="1.3"/>' for x in (-8, 8)) + f'<path d="M-2.6 -11H2.6" stroke="{I}" stroke-width="1.2"/>'
    s += f'<path d="M-26 -28Q-28 -50 0 -50Q30 -50 26 -30Q10 -34 -26 -28Z" fill="#2a2a38" {SW}/><path d="M0 -50V-55" stroke="{I}" stroke-width="2.4" stroke-linecap="round"/>'
    # chess clock: two faces, two buttons
    s += mark('weapon') + (f'<g transform="translate(31 4) rotate(8)"><rect x="-12" y="-8" width="24" height="16" rx="3" fill="url(#{p}-wood)" {SW}/>'
                           + ''.join(f'<circle cx="{x}" cy="0" r="5" fill="#ffffff" stroke="{I}" stroke-width="1.1"/><path d="M{x} 0V-3.4M{x} 0L{x+2.4} 1" stroke="{I}" stroke-width="1"/>' for x in (-6, 6))
                           + ''.join(f'<rect x="{x-2.6}" y="-12" width="5.2" height="4" rx="1" fill="#c9443a" stroke="{I}" stroke-width="1"/>' for x in (-6, 6)) + '</g>')
    s += arm(16, 8, 28, 18, '#3b4a6e') + hand(p, 28, 18)
    board = 'M-14 -14H14V14H-14Z'
    s += mark('off') + (f'<g transform="translate(-30 24) rotate(-12) scale(.9)"><path d="{board}" fill="#f3eee2" {SW}/>' + _checks(p, board, -14, 14, -14, 14, 7, '#6b4426')
                        + f'<path d="{board}" fill="none" stroke="#6b4426" stroke-width="3"/><path d="{board}" fill="none" {SW}/></g>')
    s += arm(-16, 8, -24, 22, '#3b4a6e') + hand(p, -24, 22)
    return s


def chess_bishop():
    """C4 Bishop: a tall mitre shaped like the bishop piece, slit and topped with a ball, robes
    in black with a white-square stole, and a crook staff shaped like the piece."""
    p = 'k4'
    s = tgrads(p, 'silver') + ground(32)
    s += mark('weapon') + (f'<g transform="translate(29 22) rotate(4)"><rect x="-1.8" y="-64" width="3.6" height="76" rx="1.5" fill="#f3eee2" {SW}/>'
                           f'<path d="M0 -62Q-9 -70 0 -84Q9 -70 0 -62Z" fill="#f3eee2" {SW}/><path d="M-2 -76L3 -71" stroke="{I}" stroke-width="1.4"/>'
                           f'<circle cy="-86" r="2.6" fill="#f3eee2" stroke="{I}" stroke-width="1.2"/></g>')
    s += mark('body') + legs(p, -15, 3, 12, '#2a2a38', '#3a3a4a')
    s += f'<path d="M-20 2H20L28 50Q28 53 24 53H-24Q-28 53 -28 50Z" fill="#2a2a38" {SW}/>'
    for x in (-9, 9):
        st = f'M{x-4} 3H{x+4}L{x+3.4} 50H{x-3.4}Z'
        s += f'<path d="{st}" fill="#f3eee2" stroke="{I}" stroke-width="1.1"/>' + _checks(p, st, x - 5, x + 5, 3, 51, 4) + f'<path d="{st}" fill="none" stroke="{I}" stroke-width="1.1"/>'
    s += sash(p)
    s += hair_back(p, 2) + fface(p, '#8a80a8') + bangs(p)
    s += (f'<path d="M-18 -36Q-20 -60 0 -74Q20 -60 18 -36Q0 -40 -18 -36Z" fill="#f3eee2" {SW}/>'
          f'<path d="M-6 -66L6 -52" stroke="{I}" stroke-width="2.2" stroke-linecap="round"/>'
          f'<circle cx="0" cy="-77" r="3.6" fill="#f3eee2" stroke="{I}" stroke-width="1.4"/>'
          f'<path d="M-18 -40Q0 -44 18 -40" stroke="url(#{p}-gold)" stroke-width="3" fill="none"/>')
    s += arm(16, 8, 29, 22, '#2a2a38') + hand(p, 29, 22)
    s += mark('off') + arm(-16, 8, -24, 22, '#2a2a38') + hand(p, -24, 22)
    return s


STRATEGISTS_CHESS = [("C1 Chess queen", chess_queen), ("C2 Knight helm", chess_knight), ("C3 Grandmaster", chess_grandmaster),
                     ("C4 Bishop", chess_bishop), ("C5 Chess master (S2)", strategist_chess)]


# ------------------------------------- Strategist: Grandmaster variations (2026-12-22) ----
def _clock(p, rot=8):
    return (f'<g transform="rotate({rot})"><rect x="-12" y="-8" width="24" height="16" rx="3" fill="url(#{p}-wood)" {SW}/>'
            + ''.join(f'<circle cx="{x}" cy="0" r="5" fill="#ffffff" stroke="{I}" stroke-width="1.1"/><path d="M{x} 0V-3.4M{x} 0L{x+2.4} 1" stroke="{I}" stroke-width="1"/>' for x in (-6, 6))
            + ''.join(f'<rect x="{x-2.6}" y="-12" width="5.2" height="4" rx="1" fill="#c9443a" stroke="{I}" stroke-width="1"/>' for x in (-6, 6)) + '</g>')


def _board(p, k=.9, rot=-12):
    b = 'M-14 -14H14V14H-14Z'
    return (f'<g transform="rotate({rot}) scale({k})"><path d="{b}" fill="#f3eee2" {SW}/>' + _checks(p, b, -14, 14, -14, 14, 7, '#6b4426')
            + f'<path d="{b}" fill="none" stroke="#6b4426" stroke-width="3"/><path d="{b}" fill="none" {SW}/></g>')


def _beret(p, col='#2a2a38', pin=False):
    s = f'<path d="M-26 -28Q-28 -50 0 -50Q30 -50 26 -30Q10 -34 -26 -28Z" fill="{col}" {SW}/><path d="M0 -50V-55" stroke="{I}" stroke-width="2.4" stroke-linecap="round"/>'
    if pin:
        s += f'<g transform="translate(14 -40) scale(.45)">{_king(p)}</g>'
    return s


def _specs(col=I, round_=True):
    return (''.join(f'<circle cx="{x}" cy="-11" r="5.4" fill="#ffffff" fill-opacity=".15" stroke="{col}" stroke-width="1.3"/>' for x in (-8, 8))
            + f'<path d="M-2.6 -11H2.6" stroke="{col}" stroke-width="1.2"/>')


def _scarf(p, tail=True):
    band = 'M-17 0Q0 8 17 0L18 6Q0 14 -18 6Z'
    s = f'<path d="{band}" fill="#f3eee2" {SW}/>' + _checks(p, band, -20, 20, -2, 16, 4) + f'<path d="{band}" fill="none" {SW}/>'
    if tail:
        t = 'M6 8L14 8L16 34L8 34Z'
        s += f'<path d="{t}" fill="#f3eee2" {SW}/>' + _checks(p, t + 'x', 4, 18, 8, 36, 4) + f'<path d="{t}" fill="none" {SW}/><path d="M8 34V38M11 34V38M14 34V38" stroke="{I}" stroke-width="1"/>'
    return s


def gm_prodigy():
    """G2 Young prodigy: the Grandmaster's kit on a young woman. A beret over a dark bob, round
    glasses, a checkered scarf, and the chess clock and folding board."""
    p = 'g2'
    s = tgrads(p, 'brown') + ground(32)
    s += mark('body') + legs(p, -15, 3, 12, '#2a2a38', '#3a3a4a')
    s += coat(p, 'ink', '#c9d3de', long=False) + sash(p)
    s += f'<path d="M-11 6L0 16L11 6L12 30H-12Z" fill="url(#{p}-tun)" stroke="{I}" stroke-width="1.2"/>' + _scarf(p)
    s += hair_back(p, 0) + fface(p, '#3a2a1a') + bangs(p) + _specs() + _beret(p, '#7a2a3a')
    s += mark('weapon') + f'<g transform="translate(31 4)">{_clock(p)}</g>' + arm(16, 8, 28, 18, '#3b4a6e') + hand(p, 28, 18)
    s += mark('off') + f'<g transform="translate(-30 24)">{_board(p)}</g>' + arm(-16, 8, -24, 22, '#3b4a6e') + hand(p, -24, 22)
    return s


def gm_cane():
    """G3 Old master: long white beard and a beret with a little king pin, a checkered waistcoat,
    leaning on a cane topped with a knight's head, the chess clock in the other hand."""
    p = 'g3'
    s = tgrads(p, 'white') + ground(32)
    s += mark('weapon') + (f'<g transform="translate(29 22) rotate(6)"><rect x="-1.8" y="-24" width="3.6" height="58" rx="1.5" fill="url(#{p}-wood)" {SW}/>'
                           f'<g transform="translate(0 -32)">{_knight("#f3eee2", 1.1)}</g></g>')
    s += mark('body') + legs(p, -15, 3, 12, '#2a2a38', '#3a3a4a')
    s += coat(p, 'ink', '#c9d3de', long=True) + sash(p)
    v = 'M-11 6L0 16L11 6L12 30H-12Z'
    s += f'<path d="{v}" fill="#f3eee2" {SW}/>' + _checks(p, v, -14, 14, 4, 32, 4) + f'<path d="{v}" fill="none" {SW}/>'
    s += dome(p) + face(p, brows='#e6e0d4') + beard(p, short=False) + _specs() + _beret(p, pin=True)
    s += arm(16, 8, 29, 22, '#3b4a6e') + hand(p, 29, 22)
    s += mark('off') + f'<g transform="translate(-28 18)">{_clock(p, -10)}</g>' + arm(-16, 8, -24, 22, '#3b4a6e') + hand(p, -24, 22)
    return s


def gm_champion():
    """G4 Champion: a cardigan and bow tie, a beret, glasses on the nose, a gold trophy shaped like
    a king held high, and the board under the other arm."""
    p = 'g4'
    s = tgrads(p, 'white') + ground(32)
    s += mark('body') + legs(p, -15, 3, 12, '#2a2a38', '#3a3a4a')
    s += coat(p, 'tun', '#e9c25a', long=False) + sash(p)
    s += f'<path d="M-6 3L0 14L6 3Z" fill="#ffffff" stroke="{I}" stroke-width="1"/><path d="M-6 3L0 6L-6 9ZM6 3L0 6L6 9Z" fill="#c9443a" stroke="{I}" stroke-width="1"/>'
    s += dome(p) + face(p, brows='#c9c0ad', grin=True) + beard(p) + _specs('url(#' + p + '-gold)') + _beret(p, '#1f5596')
    s += mark('weapon') + (f'<g transform="translate(30 -4)">{_king(p, "url(#" + p + "-gold)", 1.25)}'
                           f'<path d="M-12 2Q-16 -6 -8 -6M12 2Q16 -6 8 -6" stroke="url(#{p}-gold)" stroke-width="2.4" fill="none"/></g>')
    s += arm(16, 8, 28, 22, '#3a86d6') + hand(p, 28, 22)
    s += mark('off') + f'<g transform="translate(-30 24)">{_board(p)}</g>' + arm(-16, 8, -24, 22, '#3a86d6') + hand(p, -24, 22)
    return s


def gm_thinker():
    """G5 Deep thought: one hand on the chin, the other holding a white queen up to study it.
    A checkered scarf, a beret and a short beard, a pencil behind the ear."""
    p = 'g5'
    s = tgrads(p, 'white') + ground(32)
    s += mark('body') + legs(p, -15, 3, 12, '#2a2a38', '#3a3a4a')
    s += coat(p, 'ink', '#c9d3de', long=True) + sash(p) + _scarf(p)
    s += dome(p) + face(p, brows='#8a8a96') + beard(p) + _specs() + _beret(p, '#3f5e3a')
    s += f'<path d="M20 -30L30 -44" stroke="#f0b429" stroke-width="3" stroke-linecap="round"/><path d="M28.6 -42L31 -45.4" stroke="{I}" stroke-width="2.4" stroke-linecap="round"/>'
    queen = (f'<path d="M-7 16H7L5 4Q8 0 4 -4H-4Q-8 0 -5 4Z" fill="#f3eee2" {SW}/><rect x="-8" y="15" width="16" height="4" rx="1.4" fill="#f3eee2" stroke="{I}" stroke-width="1.2"/>'
             f'<path d="M-6 -4L-7 -11L-3 -7L0 -13L3 -7L7 -11L6 -4Z" fill="#f3eee2" stroke="{I}" stroke-width="1.2"/><circle cy="-14" r="1.8" fill="#f3eee2" stroke="{I}" stroke-width="1"/>')
    s += mark('weapon') + f'<g transform="translate(32 0)">{queen}</g>' + arm(16, 8, 30, 20, '#3b4a6e') + hand(p, 30, 20)
    s += mark('off') + arm(-16, 8, -6, 6, '#3b4a6e') + hand(p, -6, 6)
    return s


def gm_professor():
    """G6 Professor: a tweed jacket with elbow patches, a bow tie, a beret, half-moon glasses,
    a huge pawn held under one arm like a lecture prop, the clock in the other hand."""
    p = 'g6'
    s = tgrads(p, 'white') + ground(32)
    s += mark('body') + legs(p, -15, 3, 12, '#4a3a2a', '#5e4a34')
    s += coat(p, 'leather', '#c9a26a', long=False) + sash(p)
    s += f'<path d="M-6 3L0 14L6 3Z" fill="#ffffff" stroke="{I}" stroke-width="1"/><path d="M-6 3L0 6L-6 9ZM6 3L0 6L6 9Z" fill="url(#{p}-tun)" stroke="{I}" stroke-width="1"/>'
    s += dome(p) + face(p, brows='#e6e0d4') + beard(p)
    s += ''.join(f'<path d="M{x-5.4} -11H{x+5.4}Q{x+5} -5 {x} -5Q{x-5} -5 {x-5.4} -11Z" fill="#ffffff" fill-opacity=".15" stroke="{I}" stroke-width="1.3"/>' for x in (-8, 8)) + f'<path d="M-2.6 -10H2.6" stroke="{I}" stroke-width="1.2"/>'
    s += _beret(p, '#5e3a1c')
    s += mark('weapon') + f'<g transform="translate(31 4)">{_clock(p)}</g>' + arm(16, 8, 28, 18, '#8a5a32') + hand(p, 28, 18)
    pawn = (f'<path d="M-10 20H10L7 6Q4 2 4 -2H-4Q-4 2 -7 6Z" fill="#2a2a38" {SW}/><circle cy="-7" r="7" fill="#2a2a38" {SW}/>'
            f'<rect x="-12" y="18" width="24" height="5" rx="2" fill="#2a2a38" stroke="{I}" stroke-width="1.2"/><circle cx="-2" cy="-9" r="2" fill="#fff" opacity=".4"/>')
    s += mark('off') + f'<g transform="translate(-30 14)">{pawn}</g>' + arm(-16, 8, -24, 22, '#8a5a32') + hand(p, -24, 22)
    return s


STRATEGISTS_GM = [("G1 Grandmaster (C3)", chess_grandmaster), ("G2 Young prodigy", gm_prodigy), ("G3 Old master", gm_cane),
                  ("G4 Champion", gm_champion), ("G5 Deep thought", gm_thinker), ("G6 Professor", gm_professor)]


STRATEGISTS = [("S0 Current", strategist), ("S1 Field marshal", strategist_marshal), ("S2 Chess master", strategist_chess),
               ("S3 Sage", strategist_sage), ("S4 Spymaster", strategist_scout)]


COMMANDERS = [("Captain", captain), ("Quartermaster", quartermaster), ("Banker", banker), ("Drillmaster", drillmaster),
              ("Chaplain", chaplain), ("Scavenger", scavenger), ("Gambler", gambler), ("Strategist", strategist)]

ENEMY = [("#4b9cec", "#ec6b5c"), ("#3a86d6", "#d1483a"), ("#215a9e", "#8c2720"), ("#56a6f0", "#f07c6c"), ("#1f5596", "#962b22")]


def sheet(name='commanders.html', CW=230, CH=270, cols=4, only=None, title='Commanders'):
    import re
    W = 40 + cols * (CW + 14)
    H = 120 + -(-len(only or COMMANDERS) // cols) * (CH + 16)
    syms, cells = '', ''
    for i, (nm, fn) in enumerate(only or COMMANDERS):
        raw = fn()
        syms += f'<symbol id="c{i}" viewBox="-70 -96 140 156" overflow="visible">{softv(f"cs{i}", -14, -10, "#2a2060", .26, blur=2.2)(raw)}</symbol>'
        red = raw
        for a, b in ENEMY:
            red = re.sub(a, b, red, flags=re.I)
        red = re.sub(r'id="([^"]+)"', lambda m: f'id="{m.group(1)}_e"', red)
        red = re.sub(r'url\(#([^)]+)\)', lambda m: f'url(#{m.group(1)}_e)', red)
        syms += f'<symbol id="e{i}" viewBox="-70 -96 140 156" overflow="visible">{softv(f"ce{i}", -14, -10, "#2a2060", .26, blur=2.2)(red)}</symbol>'
        x = 30 + (i % cols) * (CW + 14)
        y = 100 + (i // cols) * (CH + 16)
        cells += (f'<rect x="{x}" y="{y}" width="{CW}" height="{CH}" rx="18" fill="#1b2030" stroke="#e9c25a" stroke-opacity=".5"/>'
                  f'<use href="#c{i}" x="{x+10}" y="{y+8}" width="{CW-20}" height="{CH-60}"/>'
                  f'<use href="#e{i}" x="{x+CW-58}" y="{y+CH-96}" width="48" height="54"/>'
                  f'<text x="{x+CW/2}" y="{y+CH-18}" text-anchor="middle" font-size="20" font-weight="800" fill="#e9c25a">{nm}</text>')
    html = f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#12151f}}</style></head><body>
<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg" fill="#fff" font-family="system-ui,-apple-system,sans-serif"><defs>{syms}</defs>
<rect width="{W}" height="{H}" fill="#12151f"/>
<text x="40" y="52" font-size="32" font-weight="800">{title}</text>
<text x="40" y="82" font-size="16" fill="#9ecbf5">Leaders in the units' style, each with a gold commander's sash. Small copy: the enemy's colours.</text>{cells}</svg></body></html>'''
    open(name, 'w').write(html)
    return W, H


if __name__ == '__main__':
    print(sheet())
    print(sheet('strategist-looks.html', 300, 350, 5, STRATEGISTS, 'Strategist: new looks'))
    print(sheet('strategist-chess.html', 300, 350, 5, STRATEGISTS_CHESS, 'Strategist: chess looks'))
    print(sheet('strategist-grandmaster.html', 300, 350, 3, STRATEGISTS_GM, 'Strategist: Grandmaster variations'))
