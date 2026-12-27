// Boss pictures for the two newer worlds: The Paper Sea (crab, jelly, whale)
// and The Paper Sky (owl, storm, moth). Same conventions as designs2.ts:
// phone coordinates (x 12–381, y 118–716, keep below ~600 clear for the
// launcher), `v` is a relative weight. `drifts` make pieces move while balls fly.

import { type Vec, arcPts, circlePts, ngon, petalPts, polar, rectPts, shrink, starPts, subdiv } from "./geom";
import { type Design, type DesignBrick, PAPER as P } from "./stages";

const CX = 196.5;
type B = DesignBrick[];

// ---------- The Paper Sea ----------

function crab(): B {
  const b: B = [];
  const C: Vec = [CX, 400];
  b.push({ pts: circlePts(C[0], C[1], 22), v: 60, role: "core", type: "gold" });
  // body ring around the core
  for (let i = 0; i < 10; i++) { const a0 = (i * Math.PI) / 5 + 0.04; b.push({ pts: arcPts(C[0], C[1], 28, 44, a0, a0 + Math.PI / 5 - 0.08), v: 9, role: "body" }); }
  // the borrowed shell on its back: three arcs of plates over the top
  const S: Vec = [CX, 372];
  [[52, 74, 7], [78, 100, 9], [104, 126, 11]].forEach(([r0, r1, n], k) => {
    for (let i = 0; i < n; i++) {
      const a0 = Math.PI + 0.12 + (i * (Math.PI - 0.24)) / n;
      b.push({ pts: arcPts(S[0], S[1], r0, r1, a0 + 0.03, a0 + (Math.PI - 0.24) / n - 0.03), v: 7 - k, role: k % 2 ? "shellB" : "shellA" });
    }
  });
  // claws: an arm of three plates, then a two-part pincer
  for (const s of [-1, 1]) {
    const side = s < 0 ? "clawL" : "clawR";
    for (let i = 0; i < 3; i++) {
      const x = C[0] + s * (54 + i * 24), y = C[1] + 6 - i * 16;
      b.push({ pts: rectPts(x - 11, y - 9, 22, 18, s * (0.5 + i * 0.15)), v: 6, role: side });
    }
    const px = C[0] + s * 136, py = C[1] - 46;
    b.push({ pts: petalPts(px, py, 44, 18, -Math.PI / 2 + s * 0.35), v: 10, role: side + "p" });
    b.push({ pts: petalPts(px + s * 6, py + 4, 34, 13, -Math.PI / 2 + s * 1.05), v: 8, role: side + "p" });
  }
  // legs
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const x = C[0] + s * (36 + i * 20), y = C[1] + 40 + i * 4;
    b.push({ pts: rectPts(x - 4, y, 8, 34 - i * 4, s * (0.5 + i * 0.25)), v: 3, role: "leg" });
  }
  // eyes on stalks
  for (const s of [-1, 1]) b.push({ pts: circlePts(C[0] + s * 30, C[1] - 52, 8), v: 3, role: "eye" });
  return b;
}

function jelly(): B {
  const b: B = [];
  const C: Vec = [CX, 300];
  b.push({ pts: circlePts(C[0], C[1] - 34, 20), v: 60, role: "core", type: "gold" });
  // the bell: three bands of the dome
  [[60, 82, 7], [84, 106, 9], [108, 128, 11]].forEach(([r0, r1, n], k) => {
    for (let i = 0; i < n; i++) {
      const a0 = Math.PI + (i * Math.PI) / n;
      b.push({ pts: arcPts(C[0], C[1], r0, r1, a0 + 0.03, a0 + Math.PI / n - 0.03), v: 8 - k, role: k === 1 ? "bell2" : "bell" });
    }
  });
  // frills along the rim
  for (let i = 0; i < 9; i++) { const x = C[0] - 112 + i * 28; b.push({ pts: ngon(x, C[1] + 9, 11, 3, Math.PI / 2), v: 3, role: "frill" }); }
  // five tentacles that sway while balls fly
  for (let t = 0; t < 5; t++) {
    const x0 = C[0] - 84 + t * 42;
    for (let i = 0; i < 6; i++) b.push({ pts: circlePts(x0 + Math.sin(i * 0.9 + t) * 6, C[1] + 34 + i * 26, 10 - i * 0.6), v: 4, role: "tent" + t });
  }
  return b;
}

function whale(): B {
  const b: B = [];
  const C: Vec = [CX - 6, 330], rx = 140, ry = 66;
  // body tiles inside an ellipse, belly in a lighter paper
  for (let r = 0; r < 5; r++) for (let c = 0; c < 10; c++) {
    const x = C[0] - rx + c * 28 + 14, y = C[1] - ry + r * 26.4 + 13.2;
    if (((x - C[0]) / rx) ** 2 + ((y - C[1]) / ry) ** 2 > 0.9) continue;
    if (Math.hypot(x - (C[0] - rx + 40), y - (C[1] - 18)) < 40) continue; // room for the eye
    b.push({ pts: rectPts(x - 13, y - 12, 26, 24), v: 8, role: r >= 3 ? "belly" : c % 2 ? "body" : "body2" });
  }
  // head and the eye (core)
  b.push({ pts: circlePts(C[0] - rx + 40, C[1] - 18, 20), v: 70, role: "core", type: "gold" });
  // tail and flukes on the right
  const T: Vec = [C[0] + rx + 4, C[1] - 6];
  for (const t of subdiv([T[0] - 16, T[1] - 18], [T[0] + 30, T[1] - 70], [T[0] - 6, T[1] + 10], 2)) b.push({ pts: shrink(t, 1.6), v: 5, role: "tail" });
  for (const t of subdiv([T[0] - 16, T[1] + 18], [T[0] + 34, T[1] + 52], [T[0] - 6, T[1] - 4], 1)) b.push({ pts: shrink(t, 1.6), v: 5, role: "tail" });
  // three fins: tear two to make it surface
  b.push({ pts: petalPts(C[0] - 30, C[1] + ry - 6, 54, 18, Math.PI / 2 + 0.4), v: 9, role: "fin" });
  b.push({ pts: petalPts(C[0] + 50, C[1] + ry - 8, 48, 16, Math.PI / 2 - 0.3), v: 9, role: "fin" });
  b.push({ pts: petalPts(C[0] + 20, C[1] - ry + 4, 46, 16, -Math.PI / 2 - 0.4), v: 9, role: "fin" });
  // bubbles
  for (const [x, y, r] of [[70, 170, 10], [104, 150, 7], [300, 470, 9], [80, 480, 8]] as [number, number, number][]) b.push({ pts: circlePts(x, y, r), v: 2, role: "bubble" });
  return b;
}

// ---------- The Paper Sky ----------

function owl(): B {
  const b: B = [];
  const C: Vec = [CX, 360];
  b.push({ pts: circlePts(C[0], C[1] + 30, 20), v: 60, role: "core", type: "gold" });
  // chest feathers in rows of scallops around the core
  for (let r = 0; r < 3; r++) for (let i = 0; i < (r === 1 ? 4 : 3); i++) {
    const n = r === 1 ? 4 : 3, x = C[0] - (n * 30) / 2 + i * 30 + 15, y = C[1] + 70 + r * 24;
    b.push({ pts: arcPts(x, y, 6, 18, 0.15, Math.PI - 0.15), v: 6, role: r % 2 ? "chest2" : "chest" });
  }
  for (const s of [-1, 1]) {
    b.push({ pts: arcPts(C[0], C[1] + 30, 28, 46, s < 0 ? Math.PI / 2 + 0.1 : -Math.PI / 2 + 0.1, s < 0 ? Math.PI * 1.5 - 0.1 : Math.PI / 2 - 0.1), v: 8, role: "chest" });
  }
  // face: a disc with two big eyes and a beak
  const F: Vec = [C[0], C[1] - 64];
  for (let i = 0; i < 12; i++) { const a0 = (i * Math.PI) / 6 + 0.04; b.push({ pts: arcPts(F[0], F[1], 46, 62, a0, a0 + Math.PI / 6 - 0.08), v: 6, role: "face" }); }
  for (const s of [-1, 1]) b.push({ pts: circlePts(F[0] + s * 22, F[1] - 4, 17), v: 10, role: "eye" });
  b.push({ pts: ngon(F[0], F[1] + 22, 9, 3, Math.PI / 2), v: 4, role: "beak" });
  // ear tufts
  for (const s of [-1, 1]) b.push({ pts: [[F[0] + s * 26, F[1] - 58], [F[0] + s * 56, F[1] - 96], [F[0] + s * 52, F[1] - 50]], v: 5, role: "ear" });
  // wings: fold to card stock
  for (const t of subdiv([C[0] - 82, C[1] - 10], [C[0] - 82, C[1] + 130], [C[0] - 178, C[1] + 60], 3)) b.push({ pts: shrink(t, 1.8), v: 7, role: "wingL" });
  for (const t of subdiv([C[0] + 82, C[1] - 10], [C[0] + 82, C[1] + 130], [C[0] + 178, C[1] + 60], 3)) b.push({ pts: shrink(t, 1.8), v: 7, role: "wingR" });
  // feet on a branch
  for (const s of [-1, 1]) b.push({ pts: ngon(C[0] + s * 18, C[1] + 152, 9, 3, -Math.PI / 2), v: 3, role: "foot" });
  for (let i = 0; i < 6; i++) b.push({ pts: rectPts(C[0] - 120 + i * 40, C[1] + 164, 38, 12), v: 3, role: "branch" });
  return b;
}

function storm(): B {
  const b: B = [];
  const C: Vec = [CX, 290];
  b.push({ pts: circlePts(C[0], C[1], 22), v: 60, role: "core", type: "gold" });
  // the cloud: a ring of puffs around the core, then an outer billow
  for (let i = 0; i < 8; i++) { const p = polar(C, 52, (i * Math.PI) / 4); b.push({ pts: circlePts(p[0], p[1], 18), v: 8, role: i % 2 ? "puffB" : "puffA", type: i % 4 === 1 ? "regen" : undefined }); }
  // an outer billow over the top, and a flat underside
  for (let i = 0; i < 9; i++) { const p = polar(C, 98, Math.PI + 0.15 + (i * (Math.PI - 0.3)) / 8); b.push({ pts: circlePts(p[0], p[1], 17), v: 6, role: i % 2 ? "puffA" : "puffC" }); }
  for (let i = 0; i < 7; i++) b.push({ pts: circlePts(C[0] - 120 + i * 40, C[1] + 98, 16), v: 6, role: "puffC" });
  // three lightning bolts below
  for (const bx of [C[0] - 80, C[0], C[0] + 80]) {
    const pts: Vec[] = [[bx, C[1] + 126], [bx - 16, C[1] + 162], [bx + 4, C[1] + 162], [bx - 12, C[1] + 206]];
    for (let i = 0; i < 3; i++) {
      const [a, c] = [pts[i], pts[i + 1]];
      b.push({ pts: [[a[0] - 6, a[1]], [a[0] + 6, a[1]], [c[0] + 6, c[1]], [c[0] - 6, c[1]]], v: 4, role: "bolt" });
    }
  }
  return b;
}

function moth(): B {
  const b: B = [];
  const C: Vec = [CX, 340];
  b.push({ pts: circlePts(C[0], C[1], 18), v: 60, role: "core", type: "gold" });
  // body segments above and below the core
  for (let i = 0; i < 4; i++) b.push({ pts: circlePts(C[0], C[1] + 30 + i * 22, 13 - i * 1.5), v: 6, role: "body" });
  b.push({ pts: circlePts(C[0], C[1] - 30, 14), v: 8, role: "body" });
  for (const s of [-1, 1]) b.push({ pts: petalPts(C[0] + s * 6, C[1] - 40, 46, 9, -Math.PI / 2 + s * 0.5), v: 3, role: "antenna" });
  // four wings, each cut into triangles, with eye spots
  for (const s of [-1, 1]) {
    for (const t of subdiv([C[0] + s * 20, C[1] - 16], [C[0] + s * 130, C[1] - 96], [C[0] + s * 128, C[1] + 10], 2)) b.push({ pts: shrink(t, 1.8), v: 7, role: s < 0 ? "wingUL" : "wingUR" });
    for (const t of subdiv([C[0] + s * 20, C[1] + 10], [C[0] + s * 116, C[1] + 30], [C[0] + s * 70, C[1] + 118], 2)) b.push({ pts: shrink(t, 1.8), v: 6, role: s < 0 ? "wingLL" : "wingLR" });
  }
  // five stars that circle the moth while balls fly (tear 3 to lift the eclipse)
  for (let i = 0; i < 5; i++) b.push({ pts: starPts(C[0], C[1], 14, 0.45, -Math.PI / 2), v: 6, role: "star" + i });
  return b;
}

const W = 1.6;
export const SEA_BOSS_DESIGNS: Design[] = [
  { id: "crab", name: "Hermit Crab", act: 1, boss: true, build: crab, colors: { core: P.gold, body: P.rust, shellA: P.kraft, shellB: "#b48a57", clawL: P.red, clawR: P.red, clawLp: P.crimson, clawRp: P.crimson, leg: P.rust, stalk: P.rust, eye: P.black, barnacle: P.cream } },
  {
    id: "moonjelly", name: "Moon Jelly", act: 2, boss: true, build: jelly,
    colors: { core: P.gold, bell: P.pink, bell2: "#f2b5c4", frill: P.plum, tent0: P.sky, tent1: P.mint, tent2: P.sky, tent3: P.mint, tent4: P.sky },
    drifts: [
      { roles: ["tent0", "tent2", "tent4"], ax: 1, ay: 0, amp: 16, w: W },
      { roles: ["tent1", "tent3"], ax: 1, ay: 0, amp: 16, w: W, t0: Math.PI / W },
    ],
  },
  { id: "whale", name: "Paper Whale", act: 3, boss: true, build: whale, colors: { core: P.gold, body: P.navy, body2: P.blue, belly: P.sky, tail: P.navy, fin: P.teal, bubble: "#cfe3ea", drop: P.sky } },
];
export const SKY_BOSS_DESIGNS: Design[] = [
  { id: "owl", name: "Paper Owl", act: 1, boss: true, hp: 1.2, build: owl, colors: { core: P.gold, chest: P.kraft, chest2: "#dcc093", face: P.cream, eye: P.orange, beak: P.gold, ear: "#b48a57", wingL: "#8f6b45", wingR: "#7d5c3a", foot: P.gold, branch: P.olive } },
  { id: "storm", name: "Storm Cloud", act: 2, boss: true, hp: 0.65, build: storm, colors: { core: P.gold, puffA: "#c3c9cf", puffB: "#aeb5bc", puffC: "#d6dade", bolt: P.gold, drop: P.blue } },
  {
    id: "moth", name: "Moon Moth", act: 3, boss: true, build: moth,
    colors: { core: P.gold, body: P.cream, antenna: P.kraft, wingUL: P.mint, wingUR: P.mint, wingLL: P.teal, wingLR: P.teal, spot: P.plum, star0: P.gold, star1: P.gold, star2: P.gold, star3: P.gold, star4: P.gold },
    drifts: [0, 1, 2, 3, 4].map((i) => ({ roles: ["star" + i], ax: 1, ay: 1, amp: 150, w: 0.9, circ: true, t0: (i * 2 * Math.PI) / 5 / 0.9 })),
  },
];
