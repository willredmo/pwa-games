// Fight pictures for The Paper Sea: six per act (Harbour, Reef, Deep), two of
// each with a gold core for elites. Same conventions as designs2.ts: phone
// coordinates (x 12–381, y 118–716; keep below ~590 clear for the launcher),
// `v` is a relative weight, v: null is an unbreakable wall.

import { type Vec, arcPts, circlePts, ngon, petalPts, polar, rectPts, shrink, starPts, subdiv } from "./geom";
import { type Design, type DesignBrick, PAPER as P } from "./stages";

const CX = 196.5;
type B = DesignBrick[];

/** A band of arc pieces from a0 to a1 split into n, with a small gap. */
export function band(b: B, c: Vec, r0: number, r1: number, n: number, a0: number, a1: number, v: number, role: string | ((i: number) => string), gap = 0.03) {
  const step = (a1 - a0) / n;
  for (let i = 0; i < n; i++) b.push({ pts: arcPts(c[0], c[1], r0, r1, a0 + i * step + gap, a0 + (i + 1) * step - gap), v, role: typeof role === "string" ? role : role(i) });
}

// ---------- Act I: The Harbour ----------

function lighthouse(): B {
  const b: B = [];
  // tower: stacked bands that narrow toward the top, red and white
  for (let i = 0; i < 9; i++) {
    const y = 520 - i * 34, w0 = 74 - i * 4, w1 = 70 - i * 4;
    b.push({ pts: [[CX - w0, y], [CX + w0, y], [CX + w1, y - 30], [CX - w1, y - 30]], v: 10, role: i % 2 ? "white" : "red" });
  }
  // gallery, lamp (the core) and roof
  b.push({ pts: rectPts(CX - 50, 196, 100, 12), v: 6, role: "rail" });
  b.push({ pts: circlePts(CX, 172, 20), v: 40, role: "core", type: "gold" });
  b.push({ pts: [[CX - 34, 150], [CX + 34, 150], [CX, 124]], v: 6, role: "roof" });
  // beams of light either side
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const x0 = CX + s * (38 + i * 44), x1 = CX + s * (78 + i * 44), h0 = 8 + i * 9, h1 = 12 + i * 9;
    b.push({ pts: [[x0, 172 - h0], [x1, 172 - h1], [x1, 172 + h1], [x0, 172 + h0]], v: 4, role: "beam" + i });
  }
  // rocks at the foot
  for (let i = 0; i < 6; i++) b.push({ pts: ngon(70 + i * 50, 552, 20, 6, i * 0.4), v: 5, role: "rock" });
  return b;
}

function anchor(): B {
  const b: B = [];
  band(b, [CX, 170], 18, 32, 6, 0, Math.PI * 2, 8, "ring");
  // shank
  for (let i = 0; i < 7; i++) b.push({ pts: rectPts(CX - 12, 206 + i * 36, 24, 32), v: 9, role: i % 2 ? "iron" : "iron2" });
  // stock (cross bar)
  for (let i = 0; i < 6; i++) b.push({ pts: rectPts(CX - 134 + i * 40 + (i >= 3 ? 28 : 0), 236, 36, 16), v: 7, role: "stock" });
  // the curved arms and flukes
  band(b, [CX, 380], 112, 138, 10, 0.1, Math.PI - 0.1, 9, (i) => (i % 2 ? "iron" : "iron2"));
  // a coil of rope
  for (let i = 0; i < 5; i++) b.push({ pts: circlePts(CX - 52 - i * 20, 168 + i * 10, 8), v: 3, role: "rope" });
  return b;
}

function pier(): B {
  const b: B = [];
  // planks in rows, posts below
  for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) b.push({ pts: rectPts(36 + c * 40, 300 + r * 22, 37, 19), v: 6, role: (r + c) % 2 ? "plank" : "plank2" });
  for (let i = 0; i < 5; i++) b.push({ pts: rectPts(44 + i * 76, 392, 16, 80), v: 8, role: "post" });
  // bollards and a crate on top
  for (const x of [60, 330]) b.push({ pts: circlePts(x, 282, 12), v: 6, role: "bollard" });
  for (let i = 0; i < 4; i++) b.push({ pts: rectPts(150 + (i % 2) * 34, 230 + Math.floor(i / 2) * 34, 32, 32), v: 7, role: "crate" });
  // little waves under the pier
  for (let i = 0; i < 9; i++) b.push({ pts: arcPts(40 + i * 40, 520, 8, 14, Math.PI, Math.PI * 2), v: 2, role: "wave" });
  return b;
}

function gulls(): B {
  const b: B = [];
  const at: [number, number, number][] = [[105, 200, 1.35], [285, 210, 1.3], [195, 310, 1.5], [95, 420, 1.25], [295, 430, 1.3]];
  for (const [x, y, s] of at) {
    b.push({ pts: [[x - 12 * s, y - 2 * s], [x - 64 * s, y - 28 * s], [x - 36 * s, y - 8 * s]], v: 6, role: "wing" });
    b.push({ pts: [[x + 12 * s, y - 2 * s], [x + 64 * s, y - 28 * s], [x + 36 * s, y - 8 * s]], v: 6, role: "wing2" });
    b.push({ pts: circlePts(x, y + 6 * s, 8 * s), v: 5, role: "body" });
  }
  return b;
}

function buoys(): B {
  const b: B = [];
  // life rings: four bands of red and white each
  for (const [x, y] of [[100, 230], [290, 230], [195, 360], [100, 490], [290, 490]] as Vec[]) {
    band(b, [x, y], 26, 46, 8, 0, Math.PI * 2, 6, (i) => (i % 2 ? "white" : "red"));
  }
  // a rope between them
  for (let i = 0; i < 6; i++) b.push({ pts: circlePts(150 + i * 18, 295 + (i % 2) * 4, 6), v: 2, role: "rope" });
  return b;
}

function net(): B {
  const b: B = [];
  // a hanging fishing net: a mesh of diamonds, floats along the top
  for (let r = 0; r < 6; r++) for (let c = 0; c < 7 - (r % 2); c++) {
    const x = 60 + c * 46 + (r % 2) * 23, y = 220 + r * 40;
    b.push({ pts: [[x, y - 18], [x + 21, y], [x, y + 18], [x - 21, y]], v: 5, role: (r + c) % 3 ? "mesh" : "mesh2" });
  }
  for (let i = 0; i < 7; i++) b.push({ pts: circlePts(60 + i * 46, 178, 12), v: 5, role: "float" });
  // two fish caught in it
  for (const [x, y] of [[120, 490], [270, 480]] as Vec[]) b.push({ pts: petalPts(x - 26, y, 52, 22, 0), v: 6, role: "fish" });
  return b;
}

// ---------- Act II: The Reef ----------

function starfish(): B {
  const b: B = [];
  const C: Vec = [CX, 340];
  b.push({ pts: circlePts(C[0], C[1], 26), v: 14, role: "middle" });
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5, tip = polar(C, 170, a), l = polar(C, 40, a - 0.5), r = polar(C, 40, a + 0.5);
    for (const t of subdiv(l, tip, r, 3)) b.push({ pts: shrink(t, 1.6), v: 7, role: i % 2 ? "arm" : "arm2" });
  }
  return b;
}

function clownfish(): B {
  const b: B = [];
  for (const [x, y, s, d] of [[150, 240, 1, 1], [250, 400, 1.1, -1]] as [number, number, number, number][]) {
    // body slices: orange with white bands
    for (let i = 0; i < 7; i++) {
      const t = (i - 3) / 3.5, h = 52 * s * Math.sqrt(Math.max(0.1, 1 - t * t));
      const x0 = x + d * (i - 3.5) * 18 * s;
      b.push({ pts: [[x0, y - h], [x0 + d * 17 * s, y - h], [x0 + d * 17 * s, y + h], [x0, y + h]], v: 7, role: i === 1 || i === 4 ? "white" : "orange" });
    }
    b.push({ pts: [[x - d * 66 * s, y], [x - d * 110 * s, y - 40 * s], [x - d * 110 * s, y + 40 * s]], v: 5, role: "fin" });
  }
  // anemone fronds at the bottom
  for (let i = 0; i < 9; i++) b.push({ pts: petalPts(60 + i * 34, 560, 70, 14, -Math.PI / 2 + (i - 4) * 0.12), v: 3, role: i % 2 ? "anem" : "anem2" });
  return b;
}

function coral(): B {
  const b: B = [];
  // branching coral: each branch splits twice
  const grow = (x: number, y: number, a: number, len: number, depth: number, role: string) => {
    const s0 = polar([x, y], 16, a), e = polar([x, y], len, a);
    const w = 6 + depth * 2.5, n: Vec = [Math.cos(a + Math.PI / 2) * w, Math.sin(a + Math.PI / 2) * w];
    b.push({ pts: [[s0[0] - n[0], s0[1] - n[1]], [s0[0] + n[0], s0[1] + n[1]], [e[0] + n[0] * 0.8, e[1] + n[1] * 0.8], [e[0] - n[0] * 0.8, e[1] - n[1] * 0.8]], v: 4 + depth * 2, role });
    if (depth > 0) { grow(e[0], e[1], a - 0.42, len * 0.8, depth - 1, role); grow(e[0], e[1], a + 0.42, len * 0.8, depth - 1, role); }
    else { const t = polar([x, y], len + 12, a); b.push({ pts: circlePts(t[0], t[1], 6), v: 3, role: "tip" }); }
  };
  grow(122, 570, -Math.PI / 2 - 0.12, 84, 2, "coralA");
  grow(272, 570, -Math.PI / 2 + 0.12, 84, 2, "coralB");
  return b;
}

function scallop(): B {
  const b: B = [];
  const C: Vec = [CX, 470];
  // a scallop shell: ribs fanning out, in rows
  for (let r = 0; r < 4; r++) band(b, C, 36 + r * 40, 72 + r * 40, 6 + r * 2, Math.PI + 0.35, Math.PI * 2 - 0.35, 7 - r, r % 2 ? "shellB" : "shellA", 0.025);
  b.push({ pts: [[C[0] - 36, C[1] + 10], [C[0] + 36, C[1] + 10], [C[0] + 20, C[1] + 44], [C[0] - 20, C[1] + 44]], v: 8, role: "hinge" });
  // a pearl
  b.push({ pts: circlePts(C[0], C[1] - 10, 14), v: 10, role: "pearl" });
  return b;
}

function turtle(): B {
  const b: B = [];
  const C: Vec = [CX, 340];
  // shell: a hex core, a ring of hexes, then an edge band
  b.push({ pts: ngon(C[0], C[1], 26, 6, Math.PI / 6), v: 40, role: "core", type: "gold" });
  for (let i = 0; i < 6; i++) { const p = polar(C, 50, (i * Math.PI) / 3); b.push({ pts: ngon(p[0], p[1], 24, 6, Math.PI / 6), v: 10, role: "plate" }); }
  band(b, C, 82, 104, 14, 0, Math.PI * 2, 6, (i) => (i % 2 ? "rim" : "rim2"));
  // head, flippers, tail
  b.push({ pts: circlePts(C[0], C[1] - 128, 22), v: 8, role: "skin" });
  for (const s of [-1, 1]) {
    b.push({ pts: petalPts(C[0] + s * 90, C[1] - 60, 90, 34, s < 0 ? -Math.PI + 0.6 : -0.6), v: 7, role: "skin" });
    b.push({ pts: petalPts(C[0] + s * 80, C[1] + 70, 64, 26, s < 0 ? Math.PI - 0.6 : 0.6), v: 6, role: "skin" });
  }
  b.push({ pts: [[C[0] - 12, C[1] + 106], [C[0] + 12, C[1] + 106], [C[0], C[1] + 136]], v: 4, role: "skin" });
  return b;
}

function seahorse(): B {
  const b: B = [];
  // a curl of shrinking discs: head at the top, tail curling at the bottom
  const pts: Vec[] = [];
  for (let i = 0; i < 9; i++) { const t = i / 8; pts.push([CX + 20 + Math.sin(t * 3.2) * 50 - t * 30, 200 + t * 300]); }
  pts.forEach(([x, y], i) => b.push({ pts: circlePts(x, y, 19 - i * 1.1), v: 9 - Math.floor(i / 2), role: i % 2 ? "body" : "body2" }));
  const [ex, ey] = pts[8];
  for (let i = 0; i < 6; i++) { const p = polar([ex - 38, ey + 14], 22, i * 1.05); b.push({ pts: circlePts(p[0], p[1], 6), v: 3, role: "tail" }); }
  // snout and fin
  b.push({ pts: rectPts(pts[0][0] - 58, pts[0][1] - 6, 38, 12, -0.15), v: 5, role: "snout" });
  b.push({ pts: petalPts(pts[4][0] + 20, pts[4][1], 50, 22, 0.4), v: 5, role: "fin" });
  // bubbles
  for (const [x, y, r] of [[90, 160, 10], [70, 230, 7], [310, 300, 9], [300, 420, 7]] as [number, number, number][]) b.push({ pts: circlePts(x, y, r), v: 2, role: "bubble" });
  return b;
}

// ---------- Act III: The Deep ----------

function angler(): B {
  const b: B = [];
  const C: Vec = [CX + 20, 360];
  // a round body of wedges, a wide jaw of teeth, and the lure (the core)
  band(b, C, 40, 92, 11, -Math.PI + 0.5, Math.PI - 0.5, 9, (i) => (i % 2 ? "body" : "body2"));
  band(b, C, 18, 38, 6, 0, Math.PI * 2, 8, "inner");
  for (let i = 0; i < 3; i++) { const x = C[0] - 82 + i * 14; b.push({ pts: [[x, C[1] - 14], [x + 10, C[1] - 14], [x + 5, C[1] - 2]], v: 3, role: "tooth" }); b.push({ pts: [[x, C[1] + 14], [x + 10, C[1] + 14], [x + 5, C[1] + 2]], v: 3, role: "tooth" }); }
  for (let i = 0; i < 6; i++) { const p = polar(C, 98 + i * 0, -Math.PI / 2 - 0.4 - i * 0.18); b.push({ pts: circlePts(p[0] - i * 10, p[1] - i * 18, 5), v: 2, role: "stalk" }); }
  b.push({ pts: circlePts(C[0] - 112, C[1] - 196, 20), v: 40, role: "core", type: "gold" });
  b.push({ pts: [[C[0] + 92, C[1]], [C[0] + 150, C[1] - 50], [C[0] + 150, C[1] + 50]], v: 6, role: "tail" });
  return b;
}

function squid(): B {
  const b: B = [];
  // mantle: a tall pointed body in rows, eyes, then eight arms
  for (let r = 0; r < 7; r++) {
    const y = 160 + r * 30, w = 16 + r * 9;
    for (let c = 0; c < 2; c++) b.push({ pts: rectPts(CX - w + c * w, y, w - 2, 28), v: 8, role: (r + c) % 2 ? "mantle" : "mantle2" });
  }
  for (const s of [-1, 1]) b.push({ pts: circlePts(CX + s * 30, 390, 13), v: 6, role: "eye" });
  for (let a = 0; a < 6; a++) {
    const x0 = CX - 70 + a * 28;
    for (let i = 0; i < 5; i++) b.push({ pts: circlePts(x0 + (a - 2.5) * i * 6, 422 + i * 26, 9 - i), v: 3, role: "arm" + (a % 2) });
  }
  return b;
}

function wreck(): B {
  const b: B = [];
  // a sunken ship lying tilted, broken mast and sail
  const tilt = -0.12;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) {
    const w = 300 - r * 40;
    b.push({ pts: rectPts(CX - w / 2 + c * (w / 8), 430 + r * 30, w / 8 - 2, 28, tilt), v: 8, role: (r + c) % 2 ? "hull" : "hull2" });
  }
  b.push({ pts: rectPts(CX - 8, 230, 16, 190, tilt + 0.25), v: 9, role: "mast" });
  for (const t of subdiv([CX + 26, 250], [CX + 130, 300], [CX + 44, 380], 2)) b.push({ pts: shrink(t, 1.6), v: 5, role: "sail" });
  // portholes and an iron cannon
  for (let i = 0; i < 4; i++) b.push({ pts: circlePts(CX - 90 + i * 60, 418 + i * -6, 9), v: 4, role: "port" });
  b.push({ pts: rectPts(40, 350, 60, 18, 0.3), v: null, role: "cannon", type: "wall" });
  return b;
}

function nautilus(): B {
  const b: B = [];
  // a spiral shell: chambers that grow around and outward
  const C: Vec = [CX, 330];
  for (let i = 0; i < 18; i++) {
    const a0 = i * 0.55, a1 = a0 + 0.52, r0 = 10 + i * 7.2, r1 = r0 + 12 + i * 1.6;
    b.push({ pts: arcPts(C[0], C[1], r0, r1, a0, a1), v: 4 + Math.floor(i / 3), role: i % 2 ? "shell" : "shell2" });
  }
  // tentacles from the opening
  for (const [x, y, r] of [[50, 520, 10], [80, 556, 7], [330, 160, 9], [350, 200, 6]] as [number, number, number][]) b.push({ pts: circlePts(x, y, r), v: 2, role: "tent" });
  return b;
}

function chest(): B {
  const b: B = [];
  // a treasure chest, lid open, coins piled inside (the core is the jewel)
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) b.push({ pts: rectPts(80 + c * 39, 400 + r * 40, 37, 38), v: 9, role: (r + c) % 2 ? "wood" : "wood2" });
  for (let c = 0; c < 6; c++) b.push({ pts: rectPts(80 + c * 39, 300, 37, 40, 0), v: 7, role: "lid" });
  for (const x of [66, 318]) b.push({ pts: rectPts(x, 300, 10, 160), v: null, role: "band", type: "wall" });
  b.push({ pts: circlePts(CX, 372, 18), v: 40, role: "core", type: "gold" });
  for (let i = 0; i < 8; i++) { const x = 100 + i * 28; if (Math.abs(x - CX) > 32) b.push({ pts: circlePts(x, 380 - (i % 2) * 10, 10), v: 3, role: "coin" }); }
  // spilled coins around
  for (const [x, y] of [[50, 560], [340, 560], [70, 250], [320, 240]] as Vec[]) b.push({ pts: circlePts(x, y, 10), v: 3, role: "coin" });
  return b;
}

function eel(): B {
  const b: B = [];
  // two long eels weaving across the deep
  for (const [y0, ph, role] of [[220, 0, "eelA"], [400, 2, "eelB"]] as [number, number, string][]) {
    for (let i = 0; i < 16; i++) {
      const x = 30 + i * 21.5, y = y0 + Math.sin(i * 0.6 + ph) * 40;
      b.push({ pts: circlePts(x, y, 10.5 - Math.abs(i - 5) * 0.3), v: 6, role });
    }
  }
  for (let i = 0; i < 10; i++) b.push({ pts: starPts(40 + i * 34, 560 - (i % 2) * 14, 10, 0.5), v: 2, role: "glow" });
  return b;
}

const sea = (d: Omit<Design, "env">): Design => ({ ...d, env: "sea" });
export const SEA_DESIGNS: Design[] = [
  sea({ id: "lighthouse", name: "Lighthouse", act: 1, boss: true, build: lighthouse, colors: { red: P.red, white: P.cream, rail: P.black, core: P.gold, roof: P.crimson, beam0: "#f6e7b0", beam1: "#f3dd94", beam2: "#efd47a", rock: "#a39a8b" } }),
  sea({ id: "anchor", name: "Anchor", act: 1, build: anchor, colors: { ring: P.navy, iron: P.navy, iron2: P.blue, stock: P.kraft, fluke: P.navy, rope: P.kraft } }),
  sea({ id: "pier", name: "Pier", act: 1, build: pier, colors: { plank: P.kraft, plank2: "#b48a57", post: P.rust, bollard: P.black, crate: P.orange, wave: P.sky } }),
  sea({ id: "gulls", name: "Gulls", act: 1, hp: 0.85, build: gulls, colors: { wing: P.cream, wing2: "#e9dcc4", body: P.gold } }),
  sea({ id: "buoys", name: "Life Rings", act: 1, build: buoys, colors: { red: P.red, white: P.cream, rope: P.kraft } }),
  sea({ id: "net", name: "Fishing Net", act: 1, boss: false, build: net, colors: { mesh: P.teal, mesh2: "#237a70", float: P.orange, fish: P.sky } }),
  sea({ id: "starfish", name: "Starfish", act: 2, hp: 0.85, build: starfish, colors: { middle: P.gold, arm: P.orange, arm2: P.rust } }),
  sea({ id: "clownfish", name: "Clownfish", act: 2, build: clownfish, colors: { orange: P.orange, white: P.cream, fin: P.rust, anem: P.pink, anem2: P.plum } }),
  sea({ id: "coral", name: "Coral", act: 2, hp: 0.8, build: coral, colors: { coralA: P.pink, coralB: P.orange, coralC: P.plum, tip: P.gold } }),
  sea({ id: "scallop", name: "Scallop", act: 2, hp: 0.8, build: scallop, colors: { shellA: P.pink, shellB: "#f2b5c4", hinge: P.plum, pearl: P.cream } }),
  sea({ id: "turtle", name: "Sea Turtle", act: 2, boss: true, build: turtle, colors: { core: P.gold, plate: P.olive, rim: P.teal, rim2: "#237a70", skin: P.mint } }),
  sea({ id: "seahorse", name: "Seahorse", act: 2, hp: 0.85, build: seahorse, colors: { body: P.gold, body2: P.orange, tail: P.orange, snout: P.gold, fin: P.sky, bubble: "#cfe3ea" } }),
  sea({ id: "angler", name: "Anglerfish", act: 3, boss: true, hp: 0.7, build: angler, colors: { body: P.navy, body2: "#24475f", inner: P.plum, tooth: P.cream, stalk: P.kraft, core: P.gold, tail: P.navy } }),
  sea({ id: "squid", name: "Squid", act: 3, hp: 0.85, build: squid, colors: { mantle: P.crimson, mantle2: P.red, eye: P.cream, arm0: P.pink, arm1: P.red } }),
  sea({ id: "wreck", name: "Shipwreck", act: 3, hp: 0.6, build: wreck, colors: { hull: P.rust, hull2: "#9a5530", mast: P.kraft, sail: P.cream, port: P.sky } }),
  sea({ id: "nautilus", name: "Nautilus", act: 3, hp: 0.75, build: nautilus, colors: { shell: P.cream, shell2: P.orange, tent: P.pink } }),
  sea({ id: "chest", name: "Sunken Treasure", act: 3, boss: true, hp: 0.75, build: chest, colors: { wood: P.rust, wood2: "#9a5530", lid: "#b48a57", core: P.gold, coin: P.gold } }),
  sea({ id: "eel", name: "Eels", act: 3, build: eel, colors: { eelA: P.olive, eelB: P.teal, glow: P.mint } }),
];
