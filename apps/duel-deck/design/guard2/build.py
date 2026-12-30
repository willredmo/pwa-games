"""Builds index.html from page.html and the guard scripts, with each one's compressed size. Run: python3 design/guard2/build.py"""
import gzip, json, os, subprocess
from concurrent.futures import ThreadPoolExecutor
D = os.path.dirname(os.path.abspath(__file__)); APP = os.path.join(D, '../..')
NAMES = ['poster', 'ink', 'armour', 'lowpoly', 'figurine', 'puppet', 'beetle', 'bruiser', 'stars', 'totem']
read = lambda f: open(os.path.join(D, f)).read()
def small(js):
    p = subprocess.run([os.path.join(APP, 'node_modules/.bin/esbuild'), '--minify'], input=js, capture_output=True, text=True, cwd=APP, check=True)
    return p.stdout, len(gzip.compress(p.stdout.encode(), 9))
core, gl = read('core.js'), read('gl.js')
# every file's size, once, a few at a time
INK = ['inkkit', 'inkface', 'inkdark', 'ink2', 'ink-units', 'ink-defense', 'ink-attack', 'ink-support', 'ink-trade', 'ink-acolytes']
with ThreadPoolExecutor(4) as pool: GZ = dict(zip(NAMES + INK, pool.map(lambda n: small(read(n + '.js'))[1], NAMES + INK)))
size = {'core': small(core)[1], 'gl': small(gl)[1]}
for n in NAMES: size[n] = GZ[n]
code = '\n'.join([core, gl] + [read(n + '.js') for n in NAMES])
size['all'] = small(code)[1]
html = read('page.html').replace('/*CODE*/', code).replace('/*SIZE*/', json.dumps({k: f'{v/1024:.1f}' for k, v in size.items()}))
open(os.path.join(D, 'index.html'), 'w').write(html); print(size)
# The ink guard's six brushes, and the first ink units
for f, names in (('ink', ['inkkit', 'inkface', 'inkdark', 'ink2']), ('ink-units', ['inkkit', 'inkface', 'inkdark', 'ink2', 'ink-units', 'ink-defense', 'ink-attack', 'ink-support', 'ink-trade', 'ink-acolytes']),
                 ('ink-weapons', ['inkkit', 'inkface', 'inkdark', 'ink2', 'ink-units', 'ink-defense', 'ink-attack']),
                 ('ink-acolyte', ['inkkit', 'inkface', 'inkdark', 'ink2', 'ink-units', 'ink-defense', 'ink-attack', 'ink-support', 'ink-acolytes']),
                 ('ink-faces', ['inkkit', 'inkface', 'inkdark', 'ink2', 'ink-units']),
                 ('ink-compare', ['inkkit', 'inkface', 'inkdark', 'ink2', 'ink-units']),
                 ('ink-dark', ['inkkit', 'inkface', 'inkdark', 'ink2', 'ink-units'])):
    for n in names: size[n] = GZ[n]
    html = read(f + '.page.html').replace('/*CODE*/', '\n'.join([core] + [read(n + '.js') for n in names])).replace('/*SIZE*/', json.dumps({k: f'{v/1024:.1f}' for k, v in size.items()}))
    open(os.path.join(D, f + '.html'), 'w').write(html)
print({n: size[n] for n in ('inkkit', 'inkface', 'inkdark', 'ink2', 'ink-units', 'ink-defense', 'ink-attack', 'ink-support', 'ink-trade')})
# The game's own copy
import game_export
print('game', game_export.export())
