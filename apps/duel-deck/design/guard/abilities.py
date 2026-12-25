# Ability effects for anim.py: per unit, (over, under) SVG in cell space (160x160), plus its CSS.
# Cell coords from drawing units: x = 80 + 1.06x, y = 84 + 1.06y. Allies in front are to the right.
AB_CSS = []

def A(name, inner, frames, origin='center'):
    AB_CSS.append(f'.{name}{{animation:{name} 2.4s infinite;opacity:0;transform-box:fill-box;transform-origin:{origin}}}@keyframes {name}{{{frames}}}')
    return f'<g class="{name}">{inner}</g>'

def heart(cx, cy, s, fill, stroke='#3a1020'):
    return (f'<path transform="translate({cx} {cy}) scale({s})" d="M0 6C-8 0 -8 -6 -4 -7C-2 -7.5 0 -6 0 -4C0 -6 2 -7.5 4 -7C8 -6 8 0 0 6Z" '
            f'fill="{fill}" stroke="{stroke}" stroke-width="{1.2/s:.2f}" stroke-linejoin="round"/>')

def plus(cx, cy, s, fill, stroke='#0d3a1e'):
    return (f'<path transform="translate({cx} {cy}) scale({s})" d="M-1.6 -5H1.6V-1.6H5V1.6H1.6V5H-1.6V1.6H-5V-1.6H-1.6Z" '
            f'fill="{fill}" stroke="{stroke}" stroke-width="{1/s:.2f}"/>')

def sword(cx, cy, s, fill='#ffd27a'):
    return (f'<path transform="translate({cx} {cy}) scale({s}) rotate(45)" d="M-1.2 -8H1.2V3H-1.2ZM-4 3H4V4.6H-4ZM-1 4.6H1V8H-1Z" fill="{fill}" stroke="#3a2408" stroke-width="{.9/s:.2f}"/>')

def text(x, y, s, fill, size=17, stroke='#12151f'):
    return (f'<text x="{x}" y="{y}" text-anchor="middle" font-size="{size}" font-weight="900" fill="{fill}" '
            f'stroke="{stroke}" stroke-width="3" paint-order="stroke">{s}</text>')

def pop(name, inner, t0, t1, rise=14):
    """Fade in at t0%, drift up, fade out by t1%."""
    return A(name, inner, f'0%,{t0}%{{opacity:0;transform:translateY(6px) scale(.6)}}{t0+5}%{{opacity:1;transform:translateY(0) scale(1.15)}}'
                          f'{t0+9}%{{transform:translateY(-2px) scale(1)}}{t1-6}%{{opacity:1}}{t1}%,100%{{opacity:0;transform:translateY(-{rise}px)}}')

LABEL = {'Guard': 'Bodyguard', 'Bulwark': 'Fortify', 'Squire': 'Pass the torch', 'Knight': 'Armour', 'Sentinel': 'Retaliate',
         'Striker': 'Charge', 'Berserker': 'Overflow', 'Lancer': 'Impale', 'Skirmisher': 'Evasion', 'Archer': 'Volley',
         'Herald': 'Rally', 'Medic': 'Mend', 'Warden': 'Barrier', 'Acolyte': 'Lifebond', 'Beacon': 'Relay',
         'Merchant': 'Trade', 'Hoarder': 'Hoard', 'Bounty hunter': 'Bounty', 'Tax collector': 'Collect', 'Golden golem': 'Gilded'}

def coin(cx, cy, r=5):
    return (f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#f1d274" stroke="#1b1630" stroke-width="1.1"/>'
            f'<circle cx="{cx}" cy="{cy}" r="{r*.6:.1f}" fill="none" stroke="#a87a12" stroke-width=".9"/>'
            f'<circle cx="{cx - r*.35:.1f}" cy="{cy - r*.4:.1f}" r="{r*.22:.1f}" fill="#fff" opacity=".8"/>')

def ability_fx(u):
    lab = f'<text x="80" y="155" text-anchor="middle" font-size="11" font-weight="700" fill="#9ecbf5">{LABEL[u]}</text>'
    k = u[:3]
    over, under = '', ''
    if u == 'Guard':      # braces; when it falls, the unit behind gains health
        under = A('abGu-aura', '<ellipse cx="80" cy="98" rx="46" ry="54" fill="#ffe58a" fill-opacity=".12" stroke="#ffe58a" stroke-width="3"/>',
                  '0%,16%{opacity:0;transform:scale(.8)}28%{opacity:1;transform:scale(1)}58%{opacity:.7}68%,100%{opacity:0;transform:scale(1.1)}')
        over = A('abGu-heart', heart(80, 110, 1.8, '#ff6b8a'),
                 '0%,40%{opacity:0;transform:translate(0,0) scale(.4)}47%{opacity:1;transform:translate(0,-14px) scale(1.15)}'
                 '74%{opacity:1;transform:translate(-62px,-50px) scale(1)}84%,100%{opacity:0;transform:translate(-70px,-52px) scale(.7)}')
        over += pop('abGu-t', text(22, 38, '+3', '#ff8aa4') + heart(40, 32, .9, '#ff6b8a'), 70, 94)
        over += pop('abGu-b', text(22, 22, 'behind', '#c9d3de', 10, '#12151f'), 70, 94)
    elif u == 'Bulwark':  # survives the round and grows
        under = A('abBu-ring', '<ellipse cx="80" cy="144" rx="44" ry="10" fill="none" stroke="#7dffa8" stroke-width="3"/>',
                  '0%,30%{opacity:0;transform:scale(.4)}36%{opacity:1}60%,100%{opacity:0;transform:scale(1.4)}')
        over = ''.join(A(f'abBu-a{i}', f'<path d="M{x} 128l-7 9h4.5v11h5v-11h4.5z" fill="#7dffa8" stroke="#1b4a2e" stroke-width="1"/>',
                         f'0%,{38+i*5}%{{opacity:0;transform:translateY(0)}}{44+i*5}%{{opacity:1}}{70+i*5}%,100%{{opacity:0;transform:translateY(-70px)}}')
                       for i, x in enumerate((40, 120, 80)))
        over += pop('abBu-t', text(80, 26, '+2', '#7dffa8') + heart(100, 20, .9, '#7dffa8', '#1b4a2e'), 46, 88)
    elif u == 'Squire':   # when it falls, the unit behind gains attack: the torch passes back
        flame = ('<path d="M0 -14C6 -6 8 0 4 6C2 9 -2 9 -4 6C-8 0 -6 -6 0 -14Z" fill="#ff9a2e" stroke="#7a2a08" stroke-width="1.2"/>'
                 '<path d="M0 -6C3 -2 3 2 1 4C0 5 -1 5 -2 4C-3 2 -2 -2 0 -6Z" fill="#ffe58a"/>')
        over = A('abSq-fl', f'<g transform="translate(116 46)">{flame}</g>',
                 '0%,24%{opacity:0;transform:scale(.2)}32%{opacity:1;transform:scale(1.2)}46%{opacity:1;transform:translate(0,0) scale(1)}'
                 '74%{opacity:1;transform:translate(-96px,18px) scale(.9)}84%,100%{opacity:0;transform:translate(-104px,20px) scale(.6)}')
        over += pop('abSq-t', text(26, 44, '+2', '#ffb35a') + sword(44, 38, .9), 72, 94)
        over += pop('abSq-b', text(24, 26, 'behind', '#c9d3de', 10), 72, 94)
    elif u == 'Knight':   # armour takes a point off every blow
        over = A('abKn-in', '<path d="M160 92H128" stroke="#ff6b5a" stroke-width="5" stroke-linecap="round"/><path d="M128 92l8 -5v10z" fill="#ff6b5a"/>',
                 '0%,22%{opacity:0;transform:translateX(30px)}26%{opacity:1}34%{opacity:1;transform:translateX(0)}38%,100%{opacity:0;transform:translateX(-4px)}')
        over += A('abKn-hit', ''.join(f'<path d="M122 92l{dx} {dy}" stroke="#bfe3ff" stroke-width="3" stroke-linecap="round"/>' for dx, dy in ((10, -10), (14, 2), (8, 12), (-2, -14), (-4, 14))),
                  '0%,33%{opacity:0;transform:scale(.3)}37%{opacity:1;transform:scale(1)}50%,100%{opacity:0;transform:scale(1.5)}')
        under = A('abKn-glow', '<ellipse cx="80" cy="96" rx="44" ry="56" fill="#7fc0ff" fill-opacity=".18" stroke="#9fd0ff" stroke-width="2.5"/>',
                  '0%,33%{opacity:0}38%{opacity:1}60%,100%{opacity:0}')
        over += pop('abKn-t', text(128, 58, '−1', '#9fd0ff'), 38, 80)
        over += pop('abKn-b', text(128, 40, 'blocked', '#c9d3de', 10), 38, 80)
    elif u == 'Sentinel': # a blow comes in, part of it goes back
        over = A('abSe-in', '<circle cx="156" cy="110" r="7" fill="#ff6b5a" stroke="#7a1a10" stroke-width="1.5"/>',
                 '0%,20%{opacity:0;transform:translateX(10px)}24%{opacity:1}36%{opacity:1;transform:translateX(-36px)}38%,100%{opacity:0;transform:translateX(-38px)}')
        over += A('abSe-fl', '<circle cx="114" cy="110" r="18" fill="#fff6c8" opacity=".9"/>', '0%,35%{opacity:0;transform:scale(.3)}39%{opacity:1;transform:scale(1)}50%,100%{opacity:0;transform:scale(1.5)}')
        over += A('abSe-out', '<circle cx="118" cy="110" r="9" fill="#ffd85a" stroke="#7a5a10" stroke-width="1.5"/><path d="M110 110H96" stroke="#ffd85a" stroke-width="3" stroke-linecap="round" opacity=".7"/>',
                  '0%,38%{opacity:0;transform:translateX(0)}41%{opacity:1}58%{opacity:1;transform:translateX(42px)}62%,100%{opacity:0;transform:translateX(46px)}')
        over += pop('abSe-t', text(134, 74, '↩ 20%', '#ffd85a', 14), 42, 84)
    elif u == 'Striker':  # charges in: the first blow hits harder
        under = ''.join(A(f'abSt-s{i}', f'<path d="M{70-i*6} {82+i*14}H{30-i*6}" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>',
                          '0%,28%{opacity:0;transform:translateX(10px)}33%{opacity:.8}46%,100%{opacity:0;transform:translateX(-30px)}') for i in range(3))
        under += A('abSt-fire', '<ellipse cx="62" cy="104" rx="26" ry="10" fill="#ff8a2e" opacity=".55"/>', '0%,28%{opacity:0;transform:scaleX(.3)}34%{opacity:.8;transform:scaleX(1)}48%,100%{opacity:0;transform:scaleX(1.4) translateX(-16px)}')
        over = A('abSt-hit', '<path d="M146 88l8 -16l2 14l14 -4l-10 12l12 8l-16 0l-2 14l-6 -14l-14 4l10 -12z" fill="#fff6c8" stroke="#ffb02e" stroke-width="2"/>',
                 '0%,38%{opacity:0;transform:scale(.3)}42%{opacity:1;transform:scale(1.1)}54%,100%{opacity:0;transform:scale(1.4)}')
        over += pop('abSt-t', text(126, 44, '+4', '#ffb35a') + sword(146, 38, .9), 42, 84)
    elif u == 'Berserker':  # an overkill carries on into the next enemy
        over = ''.join(A(f'abBe-w{i}', f'<path d="M126 {148-i*2}Q140 {112} 154 {148-i*2}" stroke="{c}" stroke-width="{w}" fill="none" stroke-linecap="round"/>',
                         f'0%,{49+i*3}%{{opacity:0;transform:translateX(0) scale(.6)}}{53+i*3}%{{opacity:1}}{74+i*3}%,100%{{opacity:0;transform:translateX(40px) scale(1.2)}}')
                       for i, (c, w) in enumerate((('#ff7a3a', 5), ('#ffd27a', 3))))
        over += A('abBe-boom', '<ellipse cx="124" cy="146" rx="22" ry="7" fill="#ffb35a" opacity=".8"/>', '0%,48%{opacity:0;transform:scale(.3)}52%{opacity:1;transform:scale(1)}64%,100%{opacity:0;transform:scale(1.6)}')
        over += pop('abBe-t', text(138, 118, 'overflow', '#ffb35a', 13), 54, 90)
    elif u == 'Lancer':   # the blow goes through to the unit behind its target
        over = A('abLa-pierce', '<path d="M156 107H240" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M156 107H240" stroke="#9fd0ff" stroke-width="8" stroke-linecap="round" opacity=".35"/>',
                 '0%,40%{opacity:0;transform:scaleX(.1)}44%{opacity:1;transform:scaleX(1)}62%,100%{opacity:0;transform:scaleX(1.05)}', 'left center')
        over += ''.join(A(f'abLa-h{i}', f'<circle cx="{x}" cy="107" r="11" fill="none" stroke="#ffd85a" stroke-width="3"/>',
                          f'0%,{43+i*4}%{{opacity:0;transform:scale(.3)}}{46+i*4}%{{opacity:1;transform:scale(1)}}{60+i*4}%,100%{{opacity:0;transform:scale(1.6)}}') for i, x in enumerate((176, 218)))
        over += pop('abLa-t', text(214, 82, '+1 behind', '#ffd85a', 12), 50, 86)
    elif u == 'Archer':   # from second in line: an arrow lobbed up over your front unit, at the enemy's
        under = A('abAr-arc', '<path d="M140 92Q150 24 178 4" stroke="#ffe58a" stroke-width="2" stroke-dasharray="4 5" fill="none"/>',
                  '0%,30%{opacity:0}38%{opacity:.8}64%{opacity:.5}74%,100%{opacity:0}')
        arrow = ('<path d="M-12 0H8" stroke="#1b1630" stroke-width="3.4" stroke-linecap="round"/><path d="M-12 0H8" stroke="#c58a4f" stroke-width="1.8" stroke-linecap="round"/>'
                 '<path d="M14 0L5 -4L7 0L5 4Z" fill="#e6ecf2" stroke="#1b1630" stroke-width="1.1"/><path d="M-14 0L-10 -3.5L-6 -3.5L-8 0L-6 3.5L-10 3.5Z" fill="#e8453c" stroke="#1b1630" stroke-width=".9"/>')
        # loosed up and away, off the top right: over the ally in front, onto the enemy front
        pts = [(140, 92, -78), (143, 62, -70), (150, 38, -55), (162, 18, -40), (178, 4, -28)]
        keys = ''.join(f'{38 + k*5}%{{opacity:1;transform:translate({x-140}px,{y-92}px) rotate({r}deg)}}' for k, (x, y, r) in enumerate(pts))
        over = A('abAr-fly', f'<g transform="translate(140 92)">{arrow}</g>', '0%,37%{opacity:0;transform:translate(0,0) rotate(-78deg)}' + keys + '60%,100%{opacity:0;transform:translate(42px,-94px) rotate(-28deg)}')
        over += pop('abAr-t', text(110, 140, 'over the front', '#ffe58a', 10), 44, 88)
        over += pop('abAr-d', text(140, 46, '−2', '#ffb35a'), 54, 92)
    elif u == 'Skirmisher':  # dodges the first blow aimed at it
        over = A('abSk-in', '<path d="M150 70Q120 92 140 120" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>',
                 '0%,26%{opacity:0;transform:translateX(20px)}30%{opacity:1}40%{opacity:1;transform:translateX(-24px)}46%,100%{opacity:0;transform:translateX(-30px)}')
        over += pop('abSk-t', text(104, 46, 'MISS', '#ffffff', 18), 38, 80)
    elif u == 'Herald':   # a three-note fanfare from the trumpet's bell: the unit in front gains attack
        under = ''.join(A(f'abHe-w{i}', '<g transform="translate(146 58) rotate(-20)"><path d="M0 -9Q7 0 0 9M8 -14Q18 0 8 14" stroke="#ffd85a" stroke-width="3" fill="none" stroke-linecap="round"/></g>',
                          f'0%,{32+i*12}%{{opacity:0;transform:scale(.6)}}{35+i*12}%{{opacity:1}}{46+i*12}%,100%{{opacity:0;transform:scale(1.4)}}') for i in range(3))
        over = A('abHe-go', text(110, 80, '+3', '#ffb35a') + sword(130, 74, .9),
                 '0%,48%{opacity:0;transform:translateX(0) scale(.6)}54%{opacity:1;transform:translateX(0) scale(1.15)}78%{opacity:1;transform:translateX(30px) scale(1)}88%,100%{opacity:0;transform:translateX(40px)}')
    elif u == 'Medic':    # mends the unit in front
        under = A('abMe-ring', '<ellipse cx="80" cy="144" rx="40" ry="9" fill="none" stroke="#7de89a" stroke-width="3"/>', '0%,26%{opacity:0;transform:scale(.4)}32%{opacity:1}54%,100%{opacity:0;transform:scale(1.4)}')
        over = ''.join(A(f'abMe-p{i}', plus(116, 62 + dy, 1.3, '#7de89a'),
                         f'0%,{34+i*6}%{{opacity:0;transform:translate(0,0) scale(.4)}}{40+i*6}%{{opacity:1;transform:translate(6px,-8px) scale(1.1)}}{72+i*6}%{{opacity:1;transform:translate(38px,{-4+i*8}px) scale(1)}}{80+i*6}%,100%{{opacity:0;transform:translate(46px,{-4+i*8}px)}}')
                       for i, dy in enumerate((0, 14, -10)))
        over += pop('abMe-t', text(132, 34, '+3', '#7de89a') + heart(150, 28, .9, '#7de89a', '#0d3a1e'), 56, 92)
    elif u == 'Warden':   # shields the unit in front
        pts = ' '.join('%.1f,%.1f' % (146 + x * 22, 92 + y * 30) for x, y in ((-.41, -1), (.41, -1), (1, -.41), (1, .41), (.41, 1), (-.41, 1), (-1, .41), (-1, -.41)))
        over = A('abWa-bar', f'<polygon points="{pts}" fill="#7fe3ff" fill-opacity=".22" stroke="#bff3ff" stroke-width="3"/>',
                 '0%,36%{opacity:0;transform:scale(.2)}44%{opacity:1;transform:scale(1.1)}50%{transform:scale(1)}80%{opacity:1}90%,100%{opacity:0;transform:scale(1.05)}')
        over += A('abWa-fl', '<circle cx="116" cy="34" r="16" fill="#bff3ff" opacity=".85"/>', '0%,30%{opacity:0;transform:scale(.3)}36%{opacity:1;transform:scale(1)}46%,100%{opacity:0;transform:scale(1.6)}')
        over += pop('abWa-t', text(140, 40, '+4', '#bff3ff') + '<path d="M156 30l6 2v5c0 3 -3 5 -6 6c-3 -1 -6 -3 -6 -6v-5z" fill="#7fe3ff" stroke="#0d2a3a" stroke-width="1"/>', 46, 90)
    elif u == 'Acolyte':  # gives up half her health to the unit in front
        under = A('abAc-glow', '<ellipse cx="80" cy="96" rx="42" ry="54" fill="#ff8ac0" fill-opacity=".18" stroke="#ffc1dc" stroke-width="2.5"/>', '0%,18%{opacity:0}30%{opacity:1}50%,100%{opacity:0}')
        over = A('abAc-heart', heart(70, 98, 1.9, '#ff6b9a'),
                 '0%,30%{opacity:0;transform:translate(0,0) scale(.3)}38%{opacity:1;transform:translate(0,-12px) scale(1.1)}'
                 '70%{opacity:1;transform:translate(66px,-20px) scale(1.4)}80%,100%{opacity:0;transform:translate(74px,-20px) scale(1.2)}')
        over += pop('abAc-m', text(46, 50, '−½', '#ffc1dc', 15), 36, 70)
        over += pop('abAc-t', text(136, 50, '+5', '#ff8ac0') + heart(154, 44, .9, '#ff6b9a'), 66, 94)
    elif u == 'Beacon':   # an ability reaching her goes on, bigger
        over = A('abBc-in', '<circle cx="2" cy="62" r="6" fill="#ffd85a" stroke="#7a5a10" stroke-width="1.2"/>',
                 '0%,16%{opacity:0;transform:translate(0,0)}20%{opacity:1}40%{opacity:1;transform:translate(126px,-2px)}43%,100%{opacity:0;transform:translate(128px,-2px)}')
        over += A('abBc-fl', '<circle cx="130" cy="60" r="20" fill="#fff3b0" opacity=".9"/>', '0%,40%{opacity:0;transform:scale(.3)}45%{opacity:1;transform:scale(1.1)}58%,100%{opacity:0;transform:scale(1.6)}')
        over += A('abBc-out', '<circle cx="134" cy="60" r="10" fill="#ffd85a" stroke="#7a5a10" stroke-width="1.5"/>',
                  '0%,45%{opacity:0;transform:translate(0,0) scale(.6)}49%{opacity:1;transform:scale(1.1)}70%{opacity:1;transform:translate(36px,4px) scale(1)}74%,100%{opacity:0;transform:translate(40px,4px)}')
        over += pop('abBc-t', text(118, 28, '×1.5', '#ffd85a', 16), 46, 86)
    elif u == 'Merchant':  # round end: coins pop out of her pouch, gold for next round
        over = ''.join(A(f'abMc-c{i}', coin(112, 100, 4.6),
                         f'0%,{30+i*6}%{{opacity:0;transform:translate(0,0) scale(.4)}}{36+i*6}%{{opacity:1;transform:translate({dx*.5:.0f}px,-30px) scale(1)}}'
                         f'{52+i*6}%{{opacity:1;transform:translate({dx}px,-44px)}}{62+i*6}%,100%{{opacity:0;transform:translate({dx}px,-60px)}}')
                       for i, dx in enumerate((-10, 12, 2)))
        under = A('abMc-glow', '<circle cx="112" cy="104" r="20" fill="#ffe58a" opacity=".45"/>', '0%,26%{opacity:0;transform:scale(.4)}34%{opacity:1;transform:scale(1)}60%,100%{opacity:0;transform:scale(1.4)}')
        over += pop('abMc-t', text(80, 30, '+1', '#ffd85a') + coin(98, 24, 6), 50, 90)
        over += pop('abMc-b', text(80, 46, 'next round', '#c9d3de', 10), 50, 90)
    elif u == 'Hoarder':   # the more gold you hold, the stronger he gets: coins fly into his bank
        over = ''.join(A(f'abHo-c{i}', coin(x, y, 4.4),
                         f'0%,{18+i*5}%{{opacity:0;transform:translate(0,0) scale(.6)}}{22+i*5}%{{opacity:1;transform:translate(0,0) scale(1)}}'
                         f'{38+i*5}%{{opacity:1;transform:translate({95-x}px,{108-y}px) scale(.6)}}{41+i*5}%,100%{{opacity:0;transform:translate({95-x}px,{108-y}px) scale(.3)}}')
                       for i, (x, y) in enumerate(((150, 30), (14, 40), (156, 130), (10, 120), (80, 8))))
        under = A('abHo-aura', '<ellipse cx="80" cy="96" rx="46" ry="56" fill="#ffd24a" fill-opacity=".16" stroke="#ffe58a" stroke-width="3"/>',
                  '0%,50%{opacity:0;transform:scale(.8)}60%{opacity:1;transform:scale(1.05)}84%{opacity:.8}94%,100%{opacity:0;transform:scale(1.1)}')
        over += pop('abHo-t', text(80, 26, '+1', '#ffb35a') + sword(98, 20, .9) + text(126, 26, '+2', '#ff8aa4') + heart(144, 20, .9, '#ff6b8a'), 58, 94)
    elif u == 'Bounty hunter':  # a kill pays: the fallen enemy drops a coin that flies to him
        over = A('abBh-hit', '<path d="M150 80l8 -16l2 14l14 -4l-10 12l12 8l-16 0l-2 14l-6 -14l-14 4l10 -12z" fill="#fff6c8" stroke="#ffb02e" stroke-width="2"/>',
                 '0%,44%{opacity:0;transform:scale(.3)}48%{opacity:1;transform:scale(1.1)}58%,100%{opacity:0;transform:scale(1.4)}')
        over += pop('abBh-k', text(150, 50, '☠', '#ffffff', 18), 48, 70)
        over += A('abBh-coin', coin(152, 84, 5.4),
                  '0%,56%{opacity:0;transform:translate(0,0) scale(.4)}60%{opacity:1;transform:translate(0,-20px) scale(1.1)}'
                  '76%{opacity:1;transform:translate(-40px,16px) scale(1)}80%,100%{opacity:0;transform:translate(-42px,18px) scale(.6)}')
        over += pop('abBh-t', text(100, 40, '+1', '#ffd85a') + coin(118, 34, 6), 76, 96)
    elif u == 'Tax collector':  # still standing at round end: he ticks off the ledger, and a stack of coins builds up beside him
        under = A('abTx-bell', '<circle cx="80" cy="96" r="58" fill="none" stroke="#ffe58a" stroke-width="2.4"/>', '0%,10%{opacity:0;transform:scale(.6)}16%{opacity:.8}30%,100%{opacity:0;transform:scale(1.2)}')
        over = pop('abTx-r', text(80, 22, 'round end', '#c9d3de', 10), 8, 34)
        over += ''.join(A(f'abTx-k{i}', f'<path d="M{40+i*9} 92l3 4l6 -8" stroke="#3ec46a" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
                          f'0%,{30+i*7}%{{opacity:0;transform:scale(.2)}}{34+i*7}%{{opacity:1;transform:scale(1.3)}}{38+i*7}%{{transform:scale(1)}}88%{{opacity:1}}96%,100%{{opacity:0}}') for i in range(3))
        over += ''.join(A(f'abTx-s{i}', f'<ellipse cx="138" cy="{146-i*5}" rx="11" ry="3.6" fill="#f1d274" stroke="#1b1630" stroke-width="1.1"/>',
                          f'0%,{52+i*5}%{{opacity:0;transform:translateY(-40px)}}{56+i*5}%{{opacity:1;transform:translateY(2px)}}{58+i*5}%{{transform:translateY(0)}}88%{{opacity:1}}96%,100%{{opacity:0}}') for i in range(5))
        over += A('abTx-gl', '<path d="M150 112L151.6 116.4L156 118L151.6 119.6L150 124L148.4 119.6L144 118L148.4 116.4Z" fill="#fff"/>',
                  '0%,78%{opacity:0;transform:scale(0)}82%{opacity:1;transform:scale(1.4)}90%,100%{opacity:0;transform:scale(0)}')
        over += pop('abTx-t', text(134, 96, '+2', '#ffd85a') + coin(152, 90, 6), 76, 96)
    elif u == 'Golden golem':   # a level bought with gold counts twice
        over = A('abGg-coin', coin(80, 4, 7), '0%,14%{opacity:0;transform:translateY(-20px)}18%{opacity:1}32%{opacity:1;transform:translateY(22px)}35%,100%{opacity:0;transform:translateY(24px) scale(.4)}')
        over += A('abGg-fl', '<circle cx="80" cy="34" r="18" fill="#fff3b0" opacity=".9"/>', '0%,33%{opacity:0;transform:scale(.3)}36%{opacity:1;transform:scale(1)}48%,100%{opacity:0;transform:scale(1.6)}')
        under = ''.join(A(f'abGg-r{i}', '<ellipse cx="80" cy="140" rx="36" ry="8" fill="none" stroke="#ffd24a" stroke-width="3"/>',
                          f'0%,{36+i*12}%{{opacity:0;transform:scale(.4)}}{42+i*12}%{{opacity:1}}{62+i*12}%,100%{{opacity:0;transform:scale(1.5)}}') for i in range(2))
        over += ''.join(A(f'abGg-a{i}', f'<path d="M{x} 128l-7 9h4.5v11h5v-11h4.5z" fill="#ffd24a" stroke="#5e3a0a" stroke-width="1"/>',
                          f'0%,{38+i*4}%{{opacity:0;transform:translateY(0)}}{44+i*4}%{{opacity:1}}{72+i*4}%,100%{{opacity:0;transform:translateY(-74px)}}') for i, x in enumerate((36, 124, 52, 108)))
        over += pop('abGg-t', text(126, 58, 'Lv+1 ×2', '#ffd85a', 13), 46, 92)
    return over + lab, under

# Motion for each ability (same track keys as the rest of the page).
ABIL_JS = r'''
const ABIL = {
  Guard:     { O: [[.14,0],[.26,-26],[.66,-26],[.80,0]], X: [[.14,0],[.26,-3],[.80,0]], SY: [[.14,1],[.26,.96],[.80,1]], W: [[.14,0],[.26,10],[.80,0]] },
  Bulwark:   { W: [[.14,0],[.24,-60],[.32,96],[.60,96],[.76,0]], Y: [[.24,-2],[.32,2],[.40,0]], S: [[.36,1],[.52,1.09],[.80,1.09],[.95,1]] },
  Squire:    { W: [[.14,0],[.26,-34],[.60,-34],[.76,0]], WY: [[.14,0],[.26,-14],[.60,-14],[.76,0]], Y: [[.14,0],[.26,-3],[.60,-3],[.76,0]] },
  Knight:    { X: [[.30,0],[.36,-4],[.56,0]], R: [[.30,0],[.36,-3],[.56,0]], O: [[.20,0],[.30,-18],[.70,-18],[.84,0]] },
  Sentinel:  { W: [[.16,0],[.30,-24],[.62,-24],[.74,0]], WX: [[.16,0],[.30,-4],[.38,4],[.62,0]], X: [[.34,0],[.38,-3],[.50,0]] },
  Striker:   { SY: [[.14,1],[.28,.88],[.34,1.04],[.42,1]], X: [[.28,-4],[.40,26],[.56,26],[.80,0]], R: [[.28,-6],[.40,8],[.56,0]], W: [[.28,-50],[.40,80],[.56,60],[.80,0]], LR: [[.30,0],[.40,8],[.60,0]], LL: [[.30,0],[.40,-6],[.60,0]] },
  Berserker: { W: [[.28,0],[.40,-100],[.50,95],[.64,80],[.80,0]], O: [[.40,14],[.50,-10],[.80,0]], X: [[.40,-3],[.50,8],[.64,6],[.80,0]], Y: [[.40,-3],[.50,2],[.80,0]], R: [[.40,-7],[.50,8],[.80,0]], J: [[.50,0],[.52,2.5],[.62,2.5],[.64,0]] },
  Lancer:    { W: [[.26,0],[.36,76],[.66,76],[.76,0]], WX: [[.36,0],[.40,-6],[.44,14],[.62,10],[.72,0]], X: [[.40,-2],[.44,6],[.66,4],[.76,0]], LR: [[.44,5],[.72,0]] },
  Skirmisher:{ X: [[.30,0],[.36,-22],[.62,-22],[.80,0]], Y: [[.30,0],[.33,-8],[.36,0]], R: [[.30,0],[.36,-8],[.62,-4],[.80,0]], GA: [[.30,0],[.33,.45],[.50,0]] },
  Archer:    { W: [[.16,0],[.28,-14],[.47,-14],[.50,-8],[.66,0]], WX: [[.28,6],[.47,6],[.49,-2],[.60,0]], WY: [[.16,0],[.28,-6],[.47,-6],[.60,0]], O: [[.16,0],[.28,-14],[.47,-16],[.50,-40],[.58,-40],[.70,0]], X: [[.28,-3],[.47,-3],[.50,-5],[.66,0]], Y: [[.16,0],[.28,-2],[.60,-2],[.70,0]] },
  // trumpet to her lips, fist up, three notes
  Herald:    { W: [[.14,0],[.26,18],[.72,18],[.84,0]], WX: [[.14,0],[.26,-1],[.32,-1],[.35,2],[.40,-1],[.44,-1],[.47,2],[.52,-1],[.56,-1],[.60,3],[.72,-1],[.84,0]], WY: [[.14,0],[.26,-25],[.72,-25],[.84,0]], O: [[.14,0],[.28,95],[.70,95],[.84,0]], R: [[.14,0],[.24,3],[.32,0],[.36,-5],[.41,0],[.44,0],[.48,-5],[.53,0],[.56,0],[.61,-8],[.70,-6],[.82,0]], SY: [[.18,1],[.28,1.05],[.35,.97],[.42,1.04],[.47,.97],[.54,1.05],[.60,.95],[.72,1]], Y: [[.32,0],[.35,-3],[.41,0],[.44,0],[.47,-3],[.53,0],[.56,0],[.60,-6],[.70,0]] },
  Medic:     { W: [[.14,0],[.26,-40],[.62,-40],[.76,0]], WY: [[.14,0],[.26,-14],[.62,-14],[.76,0]], Y: [[.26,0],[.32,-3],[.40,0]] },
  Warden:    { W: [[.16,0],[.30,26],[.80,26],[.92,0]], WX: [[.16,0],[.30,8],[.80,8],[.92,0]], X: [[.16,0],[.30,3],[.80,3],[.92,0]], R: [[.16,0],[.30,4],[.80,4],[.92,0]] },
  Acolyte:   { A: [[.30,1],[.42,.72],[.80,.72],[.94,1]], S: [[.30,1],[.42,.95],[.80,.95],[.94,1]], O: [[.14,0],[.26,-10],[.80,-10],[.92,0]] },
  Merchant:  { W: [[.14,0],[.26,-30],[.62,-30],[.76,0]], WY: [[.14,0],[.26,-6],[.62,-6],[.76,0]], O: [[.30,0],[.40,24],[.66,24],[.80,0]], Y: [[.26,0],[.32,-3],[.40,0]] },
  Hoarder:   { S: [[.40,1],[.56,1.1],[.84,1.1],[.96,1]], Y: [[.20,0],[.28,-2],[.40,0]], J: [[.22,0],[.24,1],[.42,1],[.44,0]] },
  'Bounty hunter': { W: [[.30,0],[.40,-60],[.47,80],[.55,64],[.72,0]], X: [[.40,-3],[.47,9],[.56,7],[.72,0]], R: [[.40,-4],[.47,6],[.72,0]], O: [[.70,0],[.78,30],[.90,30],[.98,0]] },
  'Tax collector': { O: [[.14,0],[.24,-36],[.70,-36],[.82,0]], W: [[.26,0],[.32,36],[.36,26],[.40,38],[.44,28],[.48,40],[.54,30],[.72,0]], WX: [[.26,0],[.32,-18],[.54,-18],[.72,0]], WY: [[.26,0],[.32,-4],[.54,-4],[.72,0]], Y: [[.56,0],[.62,-3],[.70,0]], R: [[.76,0],[.82,-4],[.90,0]] },
  'Golden golem': { SY: [[.30,1],[.36,.88],[.44,1.08],[.54,1]], Y: [[.36,2],[.44,-12],[.54,0]], S: [[.44,1],[.58,1.1],[.86,1.1],[.96,1]], W: [[.40,0],[.50,-30],[.80,-30],[.90,0]], O: [[.40,0],[.50,30],[.80,30],[.90,0]] },
  Beacon:    { W: [[.10,0],[.22,-16],[.64,-16],[.76,0]], WY: [[.10,0],[.22,-6],[.64,-6],[.76,0]], J: [[.44,0],[.46,1.5],[.52,1.5],[.54,0]] },
};
'''
