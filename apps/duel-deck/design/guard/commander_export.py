# Writes src/ui/commander-art.json: each commander's portrait as an SVG, in your
# colours and the enemy's (the user picked G2 "Young prodigy" for the Strategist,
# 2026-12-22). Run after changing commanders.py.
import json, re
import commanders as C
from celvars import softv

PICKS = {"captain": C.captain, "quartermaster": C.quartermaster, "banker": C.banker, "drillmaster": C.drillmaster,
         "chaplain": C.chaplain, "scavenger": C.scavenger, "gambler": C.gambler, "strategist": C.gm_prodigy}


def svg(raw, uid):
    raw = re.sub(r'id="([^"]+)"', lambda m: f'id="{m.group(1)}{uid}"', raw)
    raw = re.sub(r'url\(#([^)]+)\)', lambda m: f'url(#{m.group(1)}{uid})', raw)
    body = softv(f"sh{uid}", -14, -10, "#2a2060", .26, blur=2.2)(raw)
    body = re.sub(r'<!--.*?-->', '', body)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-62 -92 124 152">{body}</svg>'


out = {}
for cid, fn in PICKS.items():
    raw = fn()
    red = raw
    for a, b in C.ENEMY:
        red = re.sub(a, b, red, flags=re.I)
    out[cid] = {"mine": svg(raw, "m"), "foe": svg(red, "f")}
path = '../../src/ui/commander-art.json'
json.dump(out, open(path, 'w'), separators=(',', ':'))
import os
print(len(out), 'commanders', os.path.getsize(path) // 1024, 'KB')
