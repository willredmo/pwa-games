#!/usr/bin/env python3
"""Writes end.html and fight.html, each one file with everything in it: python3 design/battle/build.py"""
import re, pathlib
here = pathlib.Path(__file__).parent
root = here.parent.parent
art = re.sub(r"^export ", "", (root / "src/board/ink-art.js").read_text(), flags=re.M)
# A victory move keeps the floor shadow on the floor while the unit flips (the game does the same).
assert art.count("INK_FLOOR.shadow") == 5
art = art.replace("INK_FLOOR.shadow", "!window.NO_SHADOW")
ids = re.search(r"const IDS[^=]*= (\{.*?\n\};)", (root / "src/board/ink.ts").read_text(), re.S).group(1)
page = (here / "end.src.html").read_text()
# The art's helpers stay inside their own function, so names can't clash with the page's.
code = "const INK_UNITS=(()=>{" + art + "\nreturn INK_UNITS})();\nconst IDS=" + ids + "\n" + (here / "end.js").read_text().replace("// ---- the page ---", (here / "victory.js").read_text() + "\n// ---- the page ---", 1)
assert "</script" not in code
(here / "end.html").write_text(page.replace("/*CODE*/", code))
print("end.html", (here / "end.html").stat().st_size)

# The Start and Fight page borrows the End page's ink effects and sounds.
end = (here / "end.js").read_text()
part = lambda a, z: end[end.index(a):end.index(z)]
shared = part("const W=360", "let labels").replace("H=300", "H=250") + "let labels=true;\n" + part("function rr(", "function unit(") + part("// ---- ink effects", "/** Health lost so far") + part("// ---- sound: made", "// ---- the page ---")
code = "const INK_UNITS=(()=>{" + art + "\nreturn INK_UNITS})();\nconst IDS=" + ids + "\n" + shared + (here / "fight.js").read_text()
assert "</script" not in code
(here / "fight.html").write_text((here / "fight.src.html").read_text().replace("/*CODE*/", code))
print("fight.html", (here / "fight.html").stat().st_size)
