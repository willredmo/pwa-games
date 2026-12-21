# Chibi art for the game -> ../../src/board/chibi-art.json
# The same per-part sprites as anim.html (shading baked in, sleeves and hands left out and
# described as limbs so the game draws them live from the shoulder), plus each unit's rig:
# shoulder pivots, attack style and part order. The game loads the file lazily, recolours
# the side's blue to red for the enemy, rasterises each part once and moves them on its canvas.
# Add a unit here once its design is final; units not listed keep the shape art.
import json, os, sys, io, contextlib

with contextlib.redirect_stdout(io.StringIO()):   # anim prints its page size
    import anim
from anim import sprites, RIG, OWN_ORDER, UNITS as ALL
from mastered import master, M as MASTER

GAME = {'Guard': 'guard', 'Bulwark': 'bulwark', 'Squire': 'squire', 'Knight': 'knight', 'Sentinel': 'sentinel',
        'Striker': 'striker', 'Berserker': 'berserker', 'Lancer': 'lancer', 'Skirmisher': 'skirmisher', 'Archer': 'archer',
        'Herald': 'herald', 'Medic': 'medic', 'Warden': 'warden', 'Acolyte': 'acolyte', 'Beacon': 'beacon',
        'Merchant': 'merchant', 'Hoarder': 'hoarder', 'Bounty hunter': 'bounty', 'Tax collector': 'taxman', 'Golden golem': 'golem'}   # design name -> game unit key


def tracks():
    """The design page's attack and death keyframes, read from its JavaScript with node,
    so the game moves exactly like anim.html."""
    import subprocess
    js = anim.js
    attack = js[js.index('const ATTACK = {') + 15: js.index('};', js.index('const ATTACK = {')) + 1]
    die = js[js.index('const DIE = {') + 12: js.index('};', js.index('const DIE = {')) + 1]
    more = js[js.index('Object.assign(DIE, {') + 19: js.index('});', js.index('Object.assign(DIE, {')) + 1]
    from abilities import ABIL_JS
    abil = ABIL_JS[ABIL_JS.index('const ABIL = {') + 13: ABIL_JS.rindex('};') + 1]
    src = f'const A = {attack}; const D = Object.assign({die}, {more}); const B = {abil}; process.stdout.write(JSON.stringify({{attack: A, die: D, ability: B}}));'
    return json.loads(subprocess.run(['node', '-e', src], capture_output=True, text=True, check=True).stdout)

T = tracks()
out = {'attack': T['attack'], 'units': {}}
for i, (name, fn, _cls) in enumerate(ALL):
    if name not in GAME:
        continue
    raw = fn()
    wp, op, style = RIG[name]
    sets = {'base': sprites(raw, f'g{i}', name)}
    if name in MASTER:
        sets['mastered'] = sprites(master(name, raw), f'gm{i}', name)
    for s in sets.values():
        s['_limbs'].pop('_order', None)
    out['units'][GAME[name]] = {'wp': wp, 'op': op, 'style': style, 'order': OWN_ORDER.get(name), 'die': T['die'].get(name, {}), 'ability': T['ability'].get(name, {}), **sets}

dst = os.path.join(os.path.dirname(__file__), '../../src/board/chibi-art.json')
with open(dst, 'w') as f:
    json.dump(out, f, separators=(',', ':'))
print(f'{len(out["units"])} units, {os.path.getsize(dst) // 1024} KB ->', os.path.normpath(dst))
