// Run-mode stage designs: hand-made pictures built from shaped bricks. They are
// written in the mockups' phone coordinates (board from x 12–381, y 118–716) and
// moved into board space by `design()`. `v` is a relative weight: the run sets
// real numbers from the floor (see run.ts), so only the proportions matter.
// v: null is a paper-clip wall that never breaks.

import {
  type Vec, arcPts, circlePts, gothicArch, ngon, petalPts, polar, rectPts, rng, shrink, split2, starPts, subdiv,
} from "./geom";

export type BrickType = "gold" | "tnt" | "arm" | "wall" | "regen" | "foil" | "ink" | "purse" | "seed" | "ghost" | "mirror" | "key";
export interface DesignBrick { pts: Vec[]; v: number | null; role: string; type?: BrickType }
export interface Design {
  id: string;
  name: string;
  /** Which act the design belongs to. */
  act: 1 | 2 | 3;
  /** Which world's fights it turns up in (boss.ts ENVS); default The Paper House. */
  env?: string;
  /** Has a gold core (good for elites). */
  boss?: boolean;
  /** Rings that turn a step after each shot (phone coordinates). */
  spins?: { roles: string[]; c: Vec; step: number }[];
  /** Pieces that move while balls fly: slide along (ax, ay) by amp, or circle (circ); t0 sets the phase. */
  drifts?: { roles: string[]; ax: number; ay: number; amp: number; w: number; t0?: number; circ?: boolean }[];
  /** Health multiplier so designs that are harder to reach aren't also tougher. */
  hp?: number;
  colors: Record<string, string>;
  build: () => DesignBrick[];
}

// Paper colours.
export const PAPER = {
  red: "#e63946", crimson: "#c92a3a", navy: "#2f5d7c", blue: "#457b9d", sky: "#a8dadc", teal: "#2a9d8f",
  mint: "#7fc8a9", gold: "#e9c46a", plum: "#6d597a", orange: "#f4a261", rust: "#d1683e", black: "#2b2724",
  cream: "#f6efe2", kraft: "#c9a26b", pink: "#e88ca3", olive: "#8a9a5b",
};

const X0 = 12, Y0 = 118, RIGHT = 381;
const T = (b: DesignBrick[]): DesignBrick[] => b.map((k) => ({ ...k, pts: k.pts.map(([x, y]) => [x - X0, y - Y0] as Vec) }));

function crane(): DesignBrick[] {
  const b: DesignBrick[] = [], tris: [Vec[], string][] = [];
  const add = (t: Vec[], role: string) => tris.push([t, role]);
  add([[140, 335], [196, 305], [196, 362]], "body"); add([[196, 305], [252, 335], [196, 362]], "body2");
  for (const t of subdiv([150, 322], [196, 305], [98, 140], 2)) add(t, "wingL");
  for (const t of subdiv([196, 305], [246, 322], [300, 128], 2)) add(t, "wingR");
  for (const t of split2([142, 334], [58, 190], [156, 322])) add(t, "neck");
  add([[58, 190], [34, 226], [70, 204]], "head");
  for (const t of split2([250, 322], [352, 196], [262, 336])) add(t, "tail");
  tris.forEach(([t, role], i) => b.push({ pts: shrink(t, 2.2), v: role.startsWith("body") ? 30 : role === "head" ? 14 : 18 - (i % 4) * 2, role }));
  for (const [x, y, k] of [[86, 520, 0], [300, 486, 1], [206, 590, 2]]) {
    b.push({ pts: [[x - 24, y], [x + 24, y], [x + 16, y + 12], [x - 16, y + 12]], v: 6, role: "boat" + k });
    b.push({ pts: shrink([[x + 1, y - 3], [x + 1, y - 36], [x + 22, y - 3]], 1), v: 4, role: "sail" + k });
    b.push({ pts: shrink([[x - 3, y - 3], [x - 3, y - 26], [x - 20, y - 3]], 1), v: 3, role: "sail" + k });
  }
  const R = rng(31);
  for (const [x, y] of [[330, 280], [40, 300], [250, 420], [120, 440], [350, 380], [60, 620]]) b.push({ pts: ngon(x, y, 9, 4, R()), v: 2, role: "confetti" + Math.floor(R() * 3) });
  return b;
}

function bloom(): DesignBrick[] {
  const C: Vec = [196.5, 288], b: DesignBrick[] = [];
  b.push({ pts: circlePts(C[0], C[1], 23), v: 60, role: "core", type: "gold" });
  for (let i = 0; i < 10; i++) { const a0 = (i * Math.PI) / 5 + 0.04; b.push({ pts: arcPts(C[0], C[1], 30, 41, a0, a0 + Math.PI / 5 - 0.08), v: 18 + (i % 3) * 3, role: "ring" }); }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2, [bx, by] = polar(C, 47, a), role = i % 2 ? "petalB" : "petalA";
    b.push({ pts: petalPts(bx, by, 92, 42, a, 0.03, 0.5), v: 24 - (i % 2) * 4, role });
    b.push({ pts: petalPts(bx, by, 92, 42, a, 0.53, 0.99), v: 14 - (i % 2) * 3, role });
  }
  for (let i = 0; i < 6; i++) { const x = C[0] + Math.sin(i * 0.55) * 7; b.push({ pts: rectPts(x - 7, 438 + i * 27, 14, 23, Math.cos(i * 0.55) * 0.12), v: 8, role: "stem" }); }
  for (const [by, ang] of [[492, Math.PI + 0.55], [548, -0.5]]) {
    const bx = C[0] + (ang > 0 ? -6 : 6);
    b.push({ pts: petalPts(bx, by, 86, 34, ang, 0.04, 0.5), v: 12, role: "leaf" });
    b.push({ pts: petalPts(bx, by, 86, 34, ang, 0.53, 0.98), v: 9, role: "leaf" });
  }
  return b;
}

function orbit(): DesignBrick[] {
  const C: Vec = [196.5, 300], b: DesignBrick[] = [];
  b.push({ pts: circlePts(C[0], C[1], 19), v: 80, role: "core", type: "gold" });
  const rings: [number, number, number, number[]][] = [[26, 38, 6, []], [44, 56, 10, [3]], [62, 74, 14, [9, 10]], [80, 92, 18, [0, 1, 13]], [98, 110, 22, [5, 6, 7, 17]]];
  rings.forEach(([r1, r2, n, gaps], ri) => {
    const span = (2 * Math.PI) / n, off = ri * 0.37;
    for (let i = 0; i < n; i++) {
      if (gaps.includes(i)) continue;
      const a0 = off + i * span + 0.045;
      const type: BrickType | undefined = ri === 1 && i === 7 ? "tnt" : ri === 2 && i % 4 === 0 ? "arm" : undefined;
      b.push({ pts: arcPts(C[0], C[1], r1, r2, a0, a0 + span - 0.09), v: 30 - ri * 4 - (i % 3) * 2, role: "ring" + ri, type });
    }
  });
  for (const [x, y, r, n, v] of [[66, 172, 15, 5, 22], [330, 468, 13, 4, 18]]) {
    b.push({ pts: circlePts(x, y, r), v, role: "moon" });
    for (let i = 0; i < n; i++) { const a0 = (i * 2 * Math.PI) / n + 0.08; b.push({ pts: arcPts(x, y, r + 5, r + 11, a0, a0 + (2 * Math.PI) / n - 0.16), v: 6, role: "moonring" }); }
  }
  const R = rng(7);
  for (let i = 0; i < 14; i++) {
    const x = 26 + R() * 341, y = 135 + R() * 470;
    if (Math.hypot(x - C[0], y - C[1]) < 126 || Math.hypot(x - 66, y - 172) < 40 || Math.hypot(x - 330, y - 468) < 38) continue;
    b.push({ pts: ngon(x, y, 9, 4, R() * 0.5), v: 1 + Math.floor(R() * 4), role: "star" });
  }
  return b;
}

function hive(): DesignBrick[] {
  const C: Vec = [196.5, 280], r = 17, dx = Math.sqrt(3) * r + 3.5, dy = 1.5 * r + 3, b: DesignBrick[] = [], R = rng(3);
  for (let q = -4; q <= 4; q++)
    for (let s = -4; s <= 4; s++) {
      const d = Math.max(Math.abs(q), Math.abs(s), Math.abs(q + s));
      if (d > 4 || (d === 4 && R() < 0.3)) continue;
      const x = C[0] + dx * (q + s / 2), y = C[1] + dy * s, mid = d === 0;
      b.push({ pts: ngon(x, y, r, 6, -Math.PI / 2), v: mid ? 50 : 6 + (4 - d) * 6 + Math.floor(R() * 5), role: "cell" + (d % 3), type: mid ? "gold" : R() < 0.07 ? "tnt" : undefined });
    }
  for (const [x, len] of [[130, 46], [214, 64], [262, 38]]) b.push({ pts: petalPts(x, 410, len, 20, Math.PI / 2, 0.02, 0.98), v: 4, role: "drip" });
  return b;
}

function fortress(): DesignBrick[] {
  const b: DesignBrick[] = [], R = rng(11), A: Vec = [196.5, 552], gone = () => R() < 0.13, bh = 14, pitch = 17;
  for (let row = 0; row < 8; row++) {
    const y = 410 + row * pitch, off = row % 2 ? -16.5 : 0;
    for (let x = X0 + 4 + off; x < RIGHT - 4; x += 33) {
      const x0 = Math.max(X0 + 4, x), x1 = Math.min(RIGHT - 4, x + 30);
      if (x1 - x0 < 10) continue;
      if (Math.hypot((x0 + x1) / 2 - A[0], y + bh / 2 - A[1]) < 70 || (row < 3 && gone())) continue;
      b.push({ pts: rectPts(x0, y, x1 - x0, bh), v: 1 + Math.floor(R() * 6), role: "wall" });
    }
  }
  for (let i = 0; i < 9; i++) { const a0 = Math.PI + (i * Math.PI) / 9 + 0.03; b.push({ pts: arcPts(A[0], A[1], 48, 64, a0, a0 + Math.PI / 9 - 0.06), v: i === 4 ? 20 : 9, role: "arch", type: i === 4 ? "gold" : undefined }); }
  for (const x of [178, 193, 208]) b.push({ pts: rectPts(x - 3, 512, 7, 40), v: null, role: "bars", type: "wall" });
  for (const tx of [26, 292]) {
    for (let row = 0; row < 9; row++) {
      const y = 254 + row * pitch, off = row % 2 ? 13 : 0;
      for (let k = 0; k < 3; k++) {
        const x0 = tx + Math.max(0, k * 26 - off), x1 = tx + Math.min(75, k * 26 + 23 - off);
        if (x1 - x0 < 8 || (row >= 3 && row <= 4 && k === 1) || (row < 2 && gone())) continue;
        b.push({ pts: rectPts(x0, y, x1 - x0, bh), v: 2 + Math.floor(R() * 6), role: "tower" });
      }
    }
    b.push({ pts: circlePts(tx + 37.5, 322, 10), v: 12, role: "window", type: "arm" });
    for (let k = 0; k < 3; k++) b.push({ pts: rectPts(tx + k * 28, 234, 19, 15), v: 4, role: "crenel" });
  }
  for (let x = 112; x < 284; x += 30) b.push({ pts: rectPts(x, 392, 18, 13), v: 3, role: "crenel" });
  return b;
}

function serpent(): DesignBrick[] {
  const path = (t: number): Vec => [196.5 + 118 * Math.sin(t * 2.2 * Math.PI + 0.35), 150 + t * 420];
  const S: Vec[] = []; for (let i = 0; i <= 1500; i++) S.push(path(i / 1500));
  const radius = (k: number) => 16 - Math.min(9, k * 0.42), b: DesignBrick[] = [], body: [number, number, number][] = [[S[0][0], S[0][1], 23]];
  let idx = 0, k = 0, prevR = 23;
  while (idx < S.length - 1) {
    const r = radius(k), need = prevR + r + 3;
    let j = idx; while (j < S.length - 1 && Math.hypot(S[j][0] - S[idx][0], S[j][1] - S[idx][1]) < need) j++;
    if (j >= S.length - 1) break;
    body.push([S[j][0], S[j][1], r]); idx = j; prevR = r; k++;
  }
  body.slice(1).forEach(([x, y, r], i) => b.push({ pts: circlePts(x, y, r), v: Math.max(2, 22 - i), role: i % 2 ? "bodyA" : "bodyB", type: i % 6 === 5 ? "gold" : undefined }));
  const [hx, hy] = body[0];
  b.push({ pts: circlePts(hx, hy, 23), v: 40, role: "head" });
  const R = rng(5), placed: Vec[] = [];
  for (let n = 0; n < 60 && placed.length < 16; n++) {
    const x = 30 + R() * 333, y = 135 + R() * 470;
    if (body.some(([bx, by, br]) => Math.hypot(x - bx, y - by) < br + 26) || placed.some(([px, py]) => Math.hypot(x - px, y - py) < 34)) continue;
    placed.push([x, y]);
    const tri = R() < 0.7;
    b.push({ pts: tri ? ngon(x, y, 13, 3, -Math.PI / 2 + (R() < 0.5 ? 0 : Math.PI)) : ngon(x, y, 11, 4), v: 4 + Math.floor(R() * 9), role: tri ? "crystal" : "gem" });
  }
  return b;
}

function gears(): DesignBrick[] {
  const b: DesignBrick[] = [];
  function gear(c: Vec, hub: number, sp: [number, number], body: [number, number], nBody: number, nTeeth: number, th: number, v: number) {
    b.push({ pts: circlePts(c[0], c[1], hub), v: v * 2, role: "hub", type: "gold" });
    for (let i = 0; i < 3; i++) { const a0 = (i * 2 * Math.PI) / 3 + 0.5; b.push({ pts: arcPts(c[0], c[1], sp[0], sp[1], a0, a0 + Math.PI / 3), v, role: "spoke" }); }
    const span = (2 * Math.PI) / nBody;
    for (let i = 0; i < nBody; i++) b.push({ pts: arcPts(c[0], c[1], body[0], body[1], i * span + 0.04, (i + 1) * span - 0.04), v: v + (i % 3), role: "gbody" });
    const tp = (2 * Math.PI) / nTeeth, r0 = body[1] + 3, r1 = r0 + th;
    for (let i = 0; i < nTeeth; i++) { const a = i * tp; b.push({ pts: [polar(c, r0, a - tp * 0.3), polar(c, r1, a - tp * 0.18), polar(c, r1, a + tp * 0.18), polar(c, r0, a + tp * 0.3)], v: Math.max(1, v - 4), role: "tooth" }); }
  }
  gear([150, 255], 15, [19, 34], [38, 54], 10, 16, 12, 12);
  gear([262, 368], 11, [15, 25], [28, 40], 8, 12, 10, 9);
  gear([92, 412], 8, [11, 15], [18, 28], 6, 10, 8, 6);
  for (const [x, y] of [[332, 196], [350, 246], [60, 530], [322, 506], [206, 486]]) b.push({ pts: ngon(x, y, 9, 6), v: 3, role: "bolt" });
  for (let i = 0; i < 7; i++) { const x = 150 + i * 30; b.push({ pts: rectPts(x, 566, 26, 13), v: 5, role: "rack" }); b.push({ pts: rectPts(x + 9, 555, 8, 8), v: 2, role: "tooth" }); }
  return b;
}

function rose(): DesignBrick[] {
  const C: Vec = [196.5, 288], b: DesignBrick[] = [];
  b.push({ pts: circlePts(C[0], C[1], 16), v: 70, role: "core", type: "gold" });
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2, base = polar(C, 21, a);
    b.push({ pts: petalPts(base[0], base[1], 54, 30, a, 0.03, 0.5), v: 22, role: i % 2 ? "petalB" : "petalA" });
    b.push({ pts: petalPts(base[0], base[1], 54, 30, a, 0.53, 0.98), v: 16, role: i % 2 ? "petalA" : "petalB" });
  }
  for (let i = 0; i < 16; i++) { const a0 = (i * Math.PI) / 8 + 0.04; b.push({ pts: arcPts(C[0], C[1], 77, 91, a0, a0 + Math.PI / 8 - 0.08), v: 14, role: "ring" }); }
  for (let i = 0; i < 16; i++) { const p = polar(C, 105, (i * Math.PI) / 8 + Math.PI / 16); b.push({ pts: circlePts(p[0], p[1], 10), v: 10, role: i % 2 ? "roundelA" : "roundelB" }); }
  for (let i = 0; i < 24; i++) { if (i % 6 === 3) continue; const a0 = (i * Math.PI) / 12 + 0.03; b.push({ pts: arcPts(C[0], C[1], 120, 132, a0, a0 + Math.PI / 12 - 0.06), v: 8, role: i % 2 ? "outerA" : "outerB" }); }
  for (const [x0, x1, ys] of [[66, 130, 500], [170, 223, 486], [263, 327, 500]]) {
    b.push({ pts: shrink(gothicArch(x0, x1, ys), 2.5), v: 12, role: "archhead" });
    const pw = (x1 - x0) / 2, ph = (612 - ys) / 3;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) b.push({ pts: rectPts(x0 + c * pw + 1.5, ys + r * ph + 3, pw - 3, ph - 3), v: 6 + r * 2, role: "pane" + ((r + c) % 3) });
  }
  return b;
}

function jelly(): DesignBrick[] {
  const C: Vec = [196.5, 252], b: DesignBrick[] = [];
  ([[14, 30, 4], [34, 52, 6], [56, 76, 8], [80, 98, 10]] as const).forEach(([r1, r2, n], ri) => {
    const span = Math.PI / n;
    for (let i = 0; i < n; i++) b.push({ pts: arcPts(C[0], C[1], r1, r2, Math.PI + i * span + 0.04, Math.PI + (i + 1) * span - 0.04), v: 26 - ri * 5, role: "bell" + (ri % 2) });
  });
  for (let i = 0; i < 9; i++) b.push({ pts: circlePts(104 + i * 23, 263, 9.5), v: 6, role: "rim" });
  for (const [x, ang] of [[184, Math.PI / 2 + 0.12], [209, Math.PI / 2 - 0.12]]) for (const [t0, t1] of [[0.02, 0.34], [0.36, 0.66], [0.68, 0.98]]) b.push({ pts: petalPts(x, 276, 120, 22, ang, t0, t1), v: 8, role: "arm" });
  for (const [k, x0] of [[0, 100], [1, 124], [2, 148], [3, 245], [4, 269], [5, 293]]) {
    for (let i = 0; i < 12; i++) { const y = 286 + i * 18, x = x0 + Math.sin(i * 0.55 + k) * 9; b.push({ pts: circlePts(x, y, 7 - i * 0.15), v: 1 + (i < 5 ? 2 : i < 9 ? 1 : 0), role: "tentacle" }); }
  }
  for (const [x, y, r] of [[56, 152, 9], [330, 170, 11], [348, 300, 13], [42, 330, 9], [330, 430, 11]]) b.push({ pts: circlePts(x, y, r), v: 2, role: "bubble" });
  b.push({ pts: starPts(56, 600, 20, 0.4), v: 9, role: "starfish" });
  b.push({ pts: starPts(340, 590, 17, 0.4, 0.3), v: 7, role: "starfish" });
  return b;
}

function composition(): DesignBrick[] {
  const b: DesignBrick[] = [], C1: Vec = [132, 236];
  b.push({ pts: circlePts(C1[0], C1[1], 20), v: 40, role: "red" });
  for (const [r1, r2, n] of [[24, 44, 6], [48, 68, 10]]) for (let i = 0; i < n; i++) { const s = (2 * Math.PI) / n; b.push({ pts: arcPts(C1[0], C1[1], r1, r2, i * s + 0.04, (i + 1) * s - 0.04), v: r1 < 30 ? 18 : 12, role: "red" }); }
  const C2: Vec = [302, 266];
  for (const [r1, r2, n] of [[4, 26, 2], [30, 48, 4], [52, 70, 6]]) for (let i = 0; i < n; i++) { const s = Math.PI / n; b.push({ pts: arcPts(C2[0], C2[1], r1, r2, Math.PI + i * s + 0.04, Math.PI + (i + 1) * s - 0.04), v: (14 - r1 / 6) | 0, role: "yellow" }); }
  for (const t of subdiv([206, 548], [374, 548], [290, 382], 3)) b.push({ pts: shrink(t, 2), v: 10, role: "blue" });
  for (let i = 0; i < 7; i++) b.push({ pts: rectPts(20 + i * 30, 332, 27, 14), v: 6, role: "black" });
  for (let i = 0; i < 7; i++) b.push({ pts: rectPts(30, 380 + i * 26, 15, 23), v: 5, role: "black" });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) b.push({ pts: rectPts(72 + c * 26, 420 + r * 26, 22, 22), v: 4, role: (r + c) % 2 ? "red" : "black" });
  for (let i = 0; i < 5; i++) b.push({ pts: circlePts(214 + i * 30, 612, 10), v: 3, role: i % 2 ? "yellow" : "black" });
  return b;
}

function geode(): DesignBrick[] {
  const C: Vec = [196.5, 300], b: DesignBrick[] = [], R = rng(17);
  b.push({ pts: ngon(C[0], C[1], 11, 6, -Math.PI / 2), v: 60, role: "core", type: "gold" });
  for (let i = 0; i < 6; i++) { const p = polar(C, 22, (i * Math.PI) / 3 + Math.PI / 6); b.push({ pts: ngon(p[0], p[1], 11, 6, -Math.PI / 2), v: 24, role: "cluster" }); }
  for (let i = 0; i < 13; i++) {
    const a = (i * 2 * Math.PI) / 13 + (R() - 0.5) * 0.22, L = 70 + R() * 55, w = 22 + R() * 8, u = [Math.cos(a), Math.sin(a)], n = [-u[1], u[0]], d0 = 38;
    const P = (d: number, s: number): Vec => [C[0] + u[0] * d + n[0] * s, C[1] + u[1] * d + n[1] * s];
    const bl = P(d0, -w * 0.3), br = P(d0, w * 0.3), ml = P(d0 + L * 0.45, -w / 2), mr = P(d0 + L * 0.45, w / 2), tip = P(d0 + L, 0);
    b.push({ pts: shrink([bl, ml, mr, br], 1.5), v: 20, role: i % 2 ? "shardA" : "shardB" });
    b.push({ pts: shrink([ml, tip, mr], 1.5), v: 12, role: i % 2 ? "shardB" : "shardA" });
  }
  for (const [x, y, r] of [[52, 560, 15], [120, 610, 12], [282, 600, 14], [346, 548, 12], [196, 520, 11]]) b.push({ pts: ngon(x, y, r, 5, R()).map((p) => [p[0] + (R() - 0.5) * 5, p[1] + (R() - 0.5) * 5] as Vec), v: 7, role: "rock" });
  return b;
}

function lanterns(): DesignBrick[] {
  // A gentle first stage: three paper lanterns on a string, a few birds.
  const b: DesignBrick[] = [];
  for (const [cx, cy, s, k] of [[96, 300, 1, 0], [196, 250, 1.15, 1], [298, 310, 1, 2]]) {
    const w = 30 * s, h = 22 * s;
    for (let r = 0; r < 4; r++) {
      const y = cy + (r - 2) * h, bulge = [0.7, 1, 1, 0.7][r];
      b.push({ pts: [[cx - w * bulge, y + 2], [cx, y + 2], [cx, y + h - 1], [cx - w * bulge * 0.95, y + h - 1]], v: 6 + (r === 1 || r === 2 ? 3 : 0), role: "lantern" + k });
      b.push({ pts: [[cx + 1.5, y + 2], [cx + w * bulge + 1.5, y + 2], [cx + w * bulge * 0.95 + 1.5, y + h - 1], [cx + 1.5, y + h - 1]], v: 6 + (r === 1 || r === 2 ? 3 : 0), role: "lantern" + k + "b" });
    }
    b.push({ pts: rectPts(cx - 12 * s, cy - 2 * h - 9, 24 * s + 1.5, 7), v: 3, role: "cap" });
    b.push({ pts: rectPts(cx - 12 * s, cy + 2 * h + 2, 24 * s + 1.5, 7), v: 3, role: "cap" });
  }
  for (const [x, y, d] of [[70, 470, 1], [190, 520, 1], [310, 470, -1], [130, 590, -1], [262, 590, 1]]) {
    b.push({ pts: shrink([[x, y], [x + 26 * d, y - 18], [x + 12 * d, y + 4]], 1), v: 4, role: "bird" });
    b.push({ pts: shrink([[x, y], [x - 20 * d, y - 12], [x - 4 * d, y + 6]], 1), v: 3, role: "bird2" });
  }
  return b;
}

const P = PAPER;
export const BASE_DESIGNS: Design[] = [
  { id: "lanterns", name: "Lanterns", act: 1, build: lanterns, colors: { lantern0: P.red, lantern0b: P.crimson, lantern1: P.orange, lantern1b: P.rust, lantern2: P.gold, lantern2b: "#d6ad4e", cap: P.black, bird: P.blue, bird2: P.navy } },
  { id: "crane", name: "Crane", act: 1, hp: 0.85, build: crane, colors: { body: P.red, body2: P.crimson, wingL: P.red, wingR: P.crimson, neck: P.red, head: P.black, tail: P.crimson, boat0: P.blue, sail0: P.sky, boat1: P.teal, sail1: P.gold, boat2: P.plum, sail2: P.orange, confetti0: P.orange, confetti1: P.teal, confetti2: P.blue } },
  { id: "composition", name: "Composition", act: 1, hp: 0.85, build: composition, colors: { red: P.red, yellow: P.gold, blue: P.blue, black: P.black } },
  { id: "jelly", name: "Jellyfish", act: 1, hp: 0.7, build: jelly, colors: { bell0: P.pink, bell1: "#d97590", rim: P.plum, arm: P.sky, tentacle: P.mint, bubble: P.sky, starfish: P.orange } },
  { id: "bloom", name: "Bloom", act: 2, boss: true, hp: 0.65, build: bloom, colors: { core: P.gold, ring: P.orange, petalA: P.pink, petalB: "#d97590", stem: P.teal, leaf: P.mint } },
  { id: "serpent", name: "Serpent", act: 2, hp: 0.9, build: serpent, colors: { bodyA: P.teal, bodyB: P.mint, head: "#237a70", crystal: P.plum, gem: P.blue } },
  { id: "geode", name: "Geode", act: 2, boss: true, hp: 0.95, build: geode, colors: { core: P.gold, cluster: P.plum, shardA: "#8b6fa3", shardB: P.blue, rock: P.kraft } },
  { id: "gears", name: "Gearworks", act: 2, boss: true, hp: 1.15, build: gears, colors: { hub: P.gold, spoke: P.kraft, gbody: P.rust, tooth: "#b85a33", bolt: P.navy, rack: P.kraft } },
  { id: "hive", name: "Hive", act: 3, boss: true, hp: 1.5, build: hive, colors: { cell0: P.gold, cell1: P.orange, cell2: "#d6ad4e", drip: P.gold } },
  { id: "fortress", name: "Fortress", act: 3, hp: 0.8, build: fortress, colors: { wall: P.kraft, tower: "#b48a57", arch: P.rust, crenel: "#dcc093", window: P.sky } },
  { id: "orbit", name: "Orbit", act: 3, boss: true, spins: [{ roles: ["ring1"], c: [196.5, 300], step: 0.2 }, { roles: ["ring3"], c: [196.5, 300], step: -0.15 }], hp: 0.8, build: orbit, colors: { core: P.gold, ring0: P.sky, ring1: P.blue, ring2: P.navy, ring3: P.plum, ring4: P.pink, moon: P.teal, moonring: P.mint, star: P.gold } },
  { id: "rose", name: "Rose Window", act: 3, boss: true, spins: [{ roles: ["outerA", "outerB"], c: [196.5, 288], step: 0.13 }], hp: 0.6, build: rose, colors: { core: P.gold, petalA: P.red, petalB: P.crimson, ring: P.navy, roundelA: P.gold, roundelB: P.teal, outerA: P.blue, outerB: P.plum, archhead: P.navy, pane0: P.red, pane1: P.blue, pane2: P.gold } },
];

export interface BuiltBrick extends DesignBrick { pivot?: Vec; spin?: number }

/** A design's bricks in board space, mirrored left-right if asked; spinners get their pivot. */
export function buildDesign(d: Design, mirror: boolean): BuiltBrick[] {
  const out: BuiltBrick[] = T(d.build());
  for (const sp of d.spins ?? []) {
    const c: Vec = [sp.c[0] - X0, sp.c[1] - Y0];
    for (const b of out) if (sp.roles.includes(b.role)) { b.pivot = c; b.spin = sp.step; }
  }
  if (!mirror) return out;
  return out.map((b) => ({
    ...b,
    pts: b.pts.map(([x, y]) => [369 - x, y] as Vec).reverse(),
    pivot: b.pivot ? ([369 - b.pivot[0], b.pivot[1]] as Vec) : undefined,
    spin: b.spin ? -b.spin : undefined,
  }));
}

/** Phone coordinates to board coordinates, for designs written elsewhere. */
export const toBoard = T;
