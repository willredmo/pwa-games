# Three new Guard designs that drop the "shape with eyes" body altogether.
# Same symbol space as styles2 (viewBox -66 -70 132 132). Flat fills and strokes only,
# so all three could be drawn live on the canvas.
INK = '#1b1630'
BLUE, BLUE_D, BLUE_L = '#3a86d6', '#2a6dbc', '#9ecbf5'
STEEL, STEEL_D = '#c9d3de', '#9aa7b8'
GOLD, WOOD, SKIN, WHITE = '#f5c842', '#6b4a2b', '#f4cda4', '#eef3f8'

def s(w=2.4): return f'stroke="{INK}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"'

def sword_up(x, y, rot, length=40):
    return (f'<g transform="translate({x} {y}) rotate({rot})">'
            f'<rect x="-2" y="-6" width="4" height="12" fill="{WOOD}" {s(1.6)}/>'
            f'<path d="M-3.5 -6V-{length}L0 -{length+7}L3.5 -{length}V-6Z" fill="{WHITE}" {s(1.8)}/>'
            f'<path d="M0 -{length+5}L3.5 -{length}V-6H0Z" fill="#b9c3cf"/>'
            f'<rect x="-9" y="-9" width="18" height="4.5" rx="2" fill="{GOLD}" {s(1.6)}/>'
            f'<circle cy="8" r="3" fill="{GOLD}" {s(1.4)}/></g>')

def eyes(dx, y, rx, ry, glint=True):
    out = ''
    for x in (-dx, dx):
        out += f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{INK}"/>'
        if glint: out += f'<circle cx="{x+rx*.3}" cy="{y-ry*.4}" r="{max(1.2, rx*.35)}" fill="#fff"/>'
    return out

def shadow(rx=32): return f'<ellipse cy="57" rx="{rx}" ry="5" fill="#000" opacity=".3"/>'

def chibi():
    """A little knight: big helmeted head, small body, kite shield and raised sword."""
    return (shadow(30)
        + f'<path d="M-2 -48Q6 -70 27 -63Q14 -58 10 -46Z" fill="#e2473b" {s()}/>'   # plume
        + ''.join(f'<rect x="{x}" y="40" width="13" height="15" rx="5" fill="#2a3550" {s()}/>' for x in (-17, 4))
        + f'<path d="M-20 4H20L25 44Q25 47 22 47H-22Q-25 47 -25 44Z" fill="{BLUE}" {s()}/>'
        + '<path d="M8 5.2H18.8L23.6 44Q23.6 45.6 22 45.6H10Z" fill="#2a6dbc"/>'
        + f'<rect x="-3" y="5" width="6" height="28" fill="{WHITE}"/>'
        + f'<rect x="-24" y="32" width="48" height="6" fill="{WOOD}" {s(1.8)}/>'
        + f'<rect x="-4.5" y="30.5" width="9" height="9" rx="1.5" fill="{GOLD}" {s(1.6)}/>'
        + sword_up(29, 22, 18, 44)
        + f'<circle cy="-22" r="30" fill="{STEEL}" {s()}/>'
        + f'<path d="M12 -49.5A30 30 0 0 1 12 5.5A40 40 0 0 0 12 -49.5Z" fill="{STEEL_D}"/>'
        + '<ellipse cx="-12" cy="-40" rx="8" ry="4" fill="#fff" opacity=".7" transform="rotate(-25 -12 -40)"/>'
        + f'<path d="M-20 -20Q-20 -4 -11 1H11Q20 -4 20 -20Z" fill="{SKIN}" {s()}/>'
        + f'<rect x="-31" y="-28" width="62" height="9" rx="4.5" fill="{BLUE}" {s()}/>'
        + eyes(8, -11, 3.6, 4.6)
        + ''.join(f'<ellipse cx="{x}" cy="-4" rx="3.5" ry="2" fill="#f28b8b" opacity=".75"/>' for x in (-14, 14))
        + f'<path d="M-3 -4Q0 -1.5 3 -4" fill="none" {s(1.6)}/>'
        + f'<path d="M-50 2H-12V24Q-14 42 -31 50Q-48 42 -50 24Z" fill="{BLUE}" {s()}/>'
        + '<path d="M-31 2H-12V24Q-14 42 -31 50Z" fill="#2a6dbc"/>'
        + f'<path d="M-46 6H-16V24Q-18 38 -31 45Q-44 38 -46 24Z" fill="none" stroke="{GOLD}" stroke-width="2.2"/>'
        + f'<rect x="-33" y="9" width="4" height="32" fill="{WHITE}"/><rect x="-42" y="18" width="22" height="4" fill="{WHITE}"/>'
        + f'<path d="M-50 2H-12V24Q-14 42 -31 50Q-48 42 -50 24Z" fill="none" {s()}/>'
        + f'<circle cx="29" cy="22" r="5.5" fill="{SKIN}" {s(2)}/>'
        + f'<circle cx="-14" cy="20" r="5.5" fill="{SKIN}" {s(2)}/>')

def turtle():
    """A turtle in a steel cap: the shell is the shield, so it carries only the sword."""
    GREEN, GREEN_D, CREAM = '#7cc46a', '#5aa64a', '#f3e3b5'
    import math
    plates = ''
    for k in range(12):
        a = math.radians(k * 30 + 15)
        x1, y1 = 35 * math.cos(a), 8 + 35 * math.sin(a)
        x2, y2 = 44 * math.cos(a), 8 + 44 * math.sin(a)
        plates += f'M{x1:.1f} {y1:.1f}L{x2:.1f} {y2:.1f}'
    return (shadow(38)
        + ''.join(f'<ellipse cx="{x}" cy="48" rx="11" ry="8" fill="{GREEN}" {s()}/>' for x in (-20, 20))
        + f'<circle cy="8" r="44" fill="{BLUE_D}" {s()}/>'
        + f'<circle cy="8" r="35" fill="{BLUE}" {s(1.8)}/>'
        + f'<path d="{plates}" {s(1.8)}/>'
        + '<path d="M-30 -14A35 35 0 0 1 4 -27" fill="none" stroke="#9ecbf5" stroke-width="3" stroke-linecap="round" opacity=".8"/>'
        + f'<ellipse cx="-40" cy="18" rx="7" ry="11" fill="{GREEN}" {s()} transform="rotate(20 -40 18)"/>'
        + f'<path d="M-24 -12H24Q31 10 22 34Q0 48 -22 34Q-31 10 -24 -12Z" fill="{CREAM}" {s()}/>'
        + '<path d="M-26 4H26M-25 20H25M0 -12V43" stroke="#c9b07a" stroke-width="1.8" fill="none"/>'
        + sword_up(40, 22, 14, 40)
        + f'<circle cx="40" cy="22" r="6" fill="{GREEN}" {s(2)}/>'
        + f'<circle cy="-28" r="22" fill="{GREEN}" {s()}/>'
        + f'<path d="M10 -47.6A22 22 0 0 1 10 -8.4A30 30 0 0 0 10 -47.6Z" fill="{GREEN_D}"/>'
        + f'<path d="M-21 -35Q-21 -57 0 -57Q21 -57 21 -35Z" fill="{STEEL}" {s()}/>'
        + '<ellipse cx="-8" cy="-49" rx="6" ry="2.6" fill="#fff" opacity=".7" transform="rotate(-20 -8 -49)"/>'
        + f'<rect x="-24" y="-38" width="48" height="6" rx="3" fill="{BLUE}" {s(2)}/>'
        + eyes(8, -24, 4, 5)
        + ''.join(f'<ellipse cx="{x}" cy="-15" rx="3.5" ry="2" fill="#f28b8b" opacity=".7"/>' for x in (-14, 14))
        + f'<path d="M-6 -15Q0 -10 6 -15" fill="none" {s(1.8)}/>')

def warden():
    """A tall cloaked figure in a porcelain mask behind a tower shield; sword held point down."""
    CLOAK, CLOAK_D, MASK = '#2a4f8a', '#1e3a6a', '#f2efe6'
    return (shadow(36)
        + ''.join(f'<ellipse cx="{x}" cy="54" rx="8" ry="4.5" fill="#141a26" {s(1.8)}/>' for x in (-12, 12))
        + f'<path d="M0 -26C-26 -26 -33 4 -38 50Q0 58 38 50C33 4 26 -26 0 -26Z" fill="{CLOAK}" {s()}/>'
        + f'<path d="M-9 -6Q-13 22 -15 52M12 -4Q14 24 17 52" stroke="{CLOAK_D}" stroke-width="3" fill="none" stroke-linecap="round"/>'
        # sword, point down, behind the hand
        + f'<g transform="translate(30 -6) rotate(-6)"><path d="M-3.5 4V50L0 57L3.5 50V4Z" fill="{WHITE}" {s(1.8)}/>'
          f'<path d="M0 55L3.5 50V4H0Z" fill="#b9c3cf"/><rect x="-2" y="-10" width="4" height="12" fill="{WOOD}" {s(1.6)}/>'
          f'<rect x="-10" y="1" width="20" height="4.5" rx="2" fill="{GOLD}" {s(1.6)}/><circle cy="-12" r="3.2" fill="{GOLD}" {s(1.4)}/></g>'
        + f'<circle cx="30" cy="-6" r="5.5" fill="#141a26" {s(1.8)}/>'
        + f'<path d="M-29 -28Q-31 -66 0 -66Q31 -66 29 -28Q20 -8 0 -8Q-20 -8 -29 -28Z" fill="{BLUE}" {s()}/>'
        + '<path d="M10 -64Q29 -60 29 -28Q24 -16 14 -11Q24 -36 10 -64Z" fill="#2a6dbc"/>'
        + f'<ellipse cy="-34" rx="17" ry="19" fill="{MASK}" {s()}/>'
        + '<path d="M-12 -46Q-6 -51 2 -51" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>'
        + eyes(7, -33, 4.6, 7.5)
        + f'<circle cy="-48" r="2.6" fill="{BLUE_L}" {s(1.2)}/>'
        + f'<rect x="-46" y="-10" width="36" height="60" rx="6" fill="{STEEL}" {s()}/>'
        + f'<rect x="-42" y="-6" width="28" height="52" rx="4" fill="{BLUE}"/>'
        + '<path d="M-28 -6H-14V46H-28Z" fill="#2a6dbc"/>'
        + f'<path d="M-28 6L-19 20L-28 34L-37 20Z" fill="{WHITE}" {s(1.8)}/>'
        + f'<circle cx="-28" cy="-1" r="2" fill="{GOLD}"/><circle cx="-28" cy="41" r="2" fill="{GOLD}"/>'
        + f'<rect x="-42" y="-6" width="28" height="52" rx="4" fill="none" {s(1.8)}/>')

NEW = [
 ("Chibi knight", "A character, not a shape: big helmeted head, small body, kite shield", "#1b2030", chibi),
 ("Turtle guardian", "A creature: the shell is the shield, a steel cap, a short sword", "#1b2030", turtle),
 ("Cloaked warden", "A tall silhouette: porcelain mask, cloak, tower shield, sword point down", "#1b2030", warden),
]
