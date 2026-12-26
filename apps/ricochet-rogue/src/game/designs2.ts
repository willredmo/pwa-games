// Stage designs added for 1.0: eight more per act, the three act bosses, the
// tutorial stages and the boat-race target. Same conventions as stages.ts:
// phone coordinates (x 12–381, y 118–716, keep below ~620 clear for the
// launcher), `v` is a relative weight, v: null is an unbreakable wall.

import { type Vec, arcPts, circlePts, gothicArch, ngon, petalPts, polar, rectPts, rng, shrink, split2, starPts, subdiv } from "./geom";
import { type Design, type DesignBrick, PAPER as P } from "./stages";

const CX = 196.5;
type B = DesignBrick[];

// ---------- Act I: The Desk ----------

function boats(): B {
  const b: B = [], R = rng(41);
  const rows: [number, number][] = [[200, 3], [300, 4], [400, 3], [500, 2]];
  rows.forEach(([y, n], ri) => {
    for (let i = 0; i < n; i++) {
      const x = 60 + ((i + 0.5) * 280) / n + (ri % 2 ? 12 : -12), w = 30 + R() * 8;
      b.push({ pts: [[x - w, y], [x + w, y], [x + w * 0.62, y + 16], [x - w * 0.62, y + 16]], v: 10, role: "hull" + (i % 3) });
      b.push({ pts: shrink([[x + 2, y - 3], [x + 2, y - 44], [x + w * 0.8, y - 3]], 1), v: 7, role: "sail" + ((i + ri) % 3) });
      b.push({ pts: shrink([[x - 3, y - 3], [x - 3, y - 30], [x - w * 0.7, y - 3]], 1), v: 5, role: "sail" + ((i + ri + 1) % 3) });
    }
  });
  for (let i = 0; i < 9; i++) b.push({ pts: arcPts(40 + i * 40, 590, 8, 13, Math.PI, Math.PI * 2), v: 2, role: "wave" });
  return b;
}

function pinwheel(): B {
  const C: Vec = [CX, 300], b: B = [];
  b.push({ pts: circlePts(C[0], C[1], 14), v: 30, role: "pin" });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 - Math.PI / 4, tip = polar(C, 118, a), side = polar(C, 84, a + 0.75), base = polar(C, 22, a), base2 = polar(C, 22, a + Math.PI / 2);
    for (const t of subdiv(base, tip, side, 2)) b.push({ pts: shrink(t, 1.6), v: 14, role: "blade" + i });
    for (const t of split2(base2, base, side)) b.push({ pts: shrink(t, 1.6), v: 9, role: "blade" + ((i + 1) % 4) + "b" });
  }
  for (let i = 0; i < 7; i++) b.push({ pts: rectPts(CX - 5, 430 + i * 22, 10, 19), v: 5, role: "stick" });
  return b;
}

function envelope(): B {
  const b: B = [], x0 = 54, x1 = 339, y0 = 210, y1 = 430, mx = CX, my = 330;
  for (const t of subdiv([x0, y0], [x1, y0], [mx, my], 3)) b.push({ pts: shrink(t, 1.6), v: 12, role: "flap" });
  for (const t of subdiv([x0, y0], [mx, my], [x0, y1], 2)) b.push({ pts: shrink(t, 1.6), v: 9, role: "side" });
  for (const t of subdiv([x1, y0], [x1, y1], [mx, my], 2)) b.push({ pts: shrink(t, 1.6), v: 9, role: "side" });
  for (const t of subdiv([x0, y1], [mx, my], [x1, y1], 3)) b.push({ pts: shrink(t, 1.6), v: 8, role: "front" });
  b.push({ pts: circlePts(mx, my - 18, 15), v: 34, role: "seal" });
  for (let i = 0; i < 5; i++) b.push({ pts: rectPts(70 + i * 56, 470, 44, 12, (i % 2 ? 1 : -1) * 0.05), v: 4, role: "stamp" });
  return b;
}

function fortune(): B {
  const C: Vec = [CX, 310], b: B = [], r = 120;
  const corners = [0, 1, 2, 3].map((i) => polar(C, r, (i * Math.PI) / 2 - Math.PI / 2));
  for (let i = 0; i < 4; i++) {
    const a = corners[i], c = corners[(i + 1) % 4], m: Vec = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
    for (const t of split2(C, a, m)) b.push({ pts: shrink(t, 2), v: 12, role: "q" + i });
    for (const t of split2(C, m, c)) b.push({ pts: shrink(t, 2), v: 12, role: "q" + ((i + 1) % 4) });
  }
  for (let i = 0; i < 4; i++) { const p = polar(C, r + 28, (i * Math.PI) / 2 - Math.PI / 4); b.push({ pts: circlePts(p[0], p[1], 13), v: 10, role: "dot" + i }); }
  return b;
}

function kite(): B {
  const b: B = [], top: Vec = [CX, 150], l: Vec = [86, 270], r: Vec = [307, 270], bot: Vec = [CX, 440], m: Vec = [CX, 270];
  for (const t of subdiv(top, l, m, 2)) b.push({ pts: shrink(t, 1.6), v: 12, role: "a" });
  for (const t of subdiv(top, m, r, 2)) b.push({ pts: shrink(t, 1.6), v: 12, role: "b" });
  for (const t of subdiv(l, bot, m, 2)) b.push({ pts: shrink(t, 1.6), v: 10, role: "b" });
  for (const t of subdiv(m, bot, r, 2)) b.push({ pts: shrink(t, 1.6), v: 10, role: "a" });
  let x = CX, y = 452;
  for (let i = 0; i < 8; i++) { x += Math.sin(i * 0.9) * 20; y += 18; b.push({ pts: ngon(x, y, 8, 4, i * 0.4), v: 3, role: "bow" + (i % 2) }); }
  return b;
}

function starbox(): B {
  const b: B = [], R = rng(5);
  const stars: [number, number, number][] = [[CX, 290, 70], [80, 180, 34], [310, 190, 30], [96, 430, 28], [300, 420, 36]];
  stars.forEach(([x, y, r], si) => {
    const s = starPts(x, y, r, 0.45, -Math.PI / 2);
    for (let i = 0; i < 10; i += 2) {
      const tip = s[i], a = s[(i + 9) % 10], c = s[i + 1];
      b.push({ pts: shrink([a, tip, c, [x, y]], 1.4), v: si === 0 ? 14 : 7, role: "star" + (si % 3) });
    }
  });
  for (let i = 0; i < 16; i++) b.push({ pts: ngon(30 + R() * 330, 140 + R() * 400, 4, 4, R()), v: 1, role: "dust" });
  return b;
}

function frog(): B {
  const b: B = [], C: Vec = [CX, 320];
  for (let i = 0; i < 10; i++) { const a0 = Math.PI + (i * Math.PI) / 10 + 0.03; b.push({ pts: arcPts(C[0], C[1] + 30, 0, 110, a0, a0 + Math.PI / 10 - 0.06), v: 12, role: i % 2 ? "back" : "back2" }); }
  for (const s of [-1, 1]) {
    b.push({ pts: circlePts(C[0] + s * 56, 196, 22), v: 18, role: "eye" });
    b.push({ pts: circlePts(C[0] + s * 56, 196, 9), v: 8, role: "pupil" });
    b.push({ pts: petalPts(C[0] + s * 98, 360, 74, 30, s > 0 ? 0.5 : Math.PI - 0.5), v: 9, role: "leg" });
    b.push({ pts: petalPts(C[0] + s * 40, 362, 50, 24, s > 0 ? 1.2 : Math.PI - 1.2), v: 7, role: "leg" });
  }
  for (let i = 0; i < 6; i++) b.push({ pts: rectPts(48 + i * 52, 470, 44, 14), v: 4, role: "pad" });
  return b;
}

function fan(): B {
  const C: Vec = [CX, 470], b: B = [];
  for (let i = 0; i < 12; i++) {
    const a0 = Math.PI * 1.08 + (i * Math.PI * 0.84) / 12, a1 = a0 + (Math.PI * 0.84) / 12 - 0.03;
    b.push({ pts: arcPts(C[0], C[1], 140, 188, a0, a1), v: 10, role: i % 2 ? "leafA" : "leafB" });
    b.push({ pts: arcPts(C[0], C[1], 78, 137, a0, a1), v: 7, role: i % 2 ? "leafB" : "leafA" });
    b.push({ pts: arcPts(C[0], C[1], 20, 75, a0 + 0.07, a1 - 0.07), v: 3, role: "rib" });
  }
  b.push({ pts: circlePts(C[0], C[1], 14), v: 20, role: "rivet" });
  return b;
}

// ---------- Act II: The Garden ----------

function lilies(): B {
  const b: B = [], R = rng(17);
  const pads: [number, number, number][] = [[110, 200, 46], [280, 230, 52], [180, 360, 58], [70, 470, 38], [310, 450, 42]];
  for (const [x, y, r] of pads) {
    const notch = R() * Math.PI * 2;
    for (let i = 0; i < 8; i++) {
      const a0 = notch + 0.35 + (i * (Math.PI * 2 - 0.7)) / 8, a1 = a0 + (Math.PI * 2 - 0.7) / 8 - 0.05;
      b.push({ pts: arcPts(x, y, r * 0.35, r, a0, a1), v: 6 + Math.round(r / 10), role: i % 2 ? "padA" : "padB" });
    }
    b.push({ pts: circlePts(x, y, r * 0.28), v: 10, role: "bud" });
  }
  return b;
}

function bonsai(): B {
  const b: B = [];
  const clouds: [number, number, number][] = [[120, 220, 46], [270, 200, 52], [196, 150, 40], [90, 320, 36], [300, 310, 40]];
  clouds.forEach(([x, y, r]) => {
    for (let i = 0; i < 6; i++) { const a0 = (i * Math.PI) / 3 + 0.05; b.push({ pts: arcPts(x, y, r * 0.4, r, a0, a0 + Math.PI / 3 - 0.1), v: 8, role: i % 2 ? "leafA" : "leafB" }); }
    b.push({ pts: circlePts(x, y, r * 0.34), v: 10, role: "leafC" });
  });
  const trunk: Vec[] = [[196, 470], [180, 420], [205, 370], [185, 320], [210, 270]];
  for (let i = 0; i < trunk.length - 1; i++) {
    const [x0, y0] = trunk[i], [x1, y1] = trunk[i + 1], a = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0);
    b.push({ pts: rectPts((x0 + x1) / 2 - len / 2, (y0 + y1) / 2 - 9, len, 18, a), v: 12, role: "trunk" });
  }
  b.push({ pts: [[110, 480], [283, 480], [262, 520], [131, 520]], v: null, role: "pot", type: "wall" });
  return b;
}

function butterfly(): B {
  const b: B = [], C: Vec = [CX, 320];
  for (const s of [-1, 1]) {
    const a = s > 0 ? -0.55 : Math.PI + 0.55, a2 = s > 0 ? 0.6 : Math.PI - 0.6;
    b.push({ pts: petalPts(C[0] + s * 8, C[1] - 10, 150, 110, a, 0.03, 0.45), v: 16, role: "upper" });
    b.push({ pts: petalPts(C[0] + s * 8, C[1] - 10, 150, 110, a, 0.48, 0.98), v: 12, role: "upper2" });
    b.push({ pts: petalPts(C[0] + s * 8, C[1] + 20, 110, 80, a2, 0.04, 0.5), v: 12, role: "lower" });
    b.push({ pts: petalPts(C[0] + s * 8, C[1] + 20, 110, 80, a2, 0.53, 0.98), v: 9, role: "lower2" });
    const sp = polar(C, 90, s > 0 ? -0.55 : Math.PI + 0.55);
    b.push({ pts: circlePts(sp[0], sp[1], 12), v: 8, role: "spot" });
  }
  for (let i = 0; i < 6; i++) b.push({ pts: circlePts(C[0], C[1] - 50 + i * 24, 10), v: 14, role: "body" });
  return b;
}

function snail(): B {
  const b: B = [], C: Vec = [210, 300];
  let a = 0, r = 18;
  for (let i = 0; i < 26; i++) {
    const step = 0.55 - i * 0.008, w = 10 + i * 0.9;
    b.push({ pts: arcPts(C[0], C[1], r, r + w, a, a + step - 0.05), v: 4 + i, role: i % 2 ? "shellA" : "shellB" });
    a += step; r += w * step / (Math.PI * 2) * 2.2;
  }
  b.push({ pts: circlePts(C[0], C[1], 15), v: 30, role: "eye" });
  for (let i = 0; i < 7; i++) b.push({ pts: rectPts(60 + i * 40, 470, 36, 18 - i, -0.05), v: 6, role: "foot" });
  b.push({ pts: petalPts(62, 466, 50, 10, -2.0), v: 4, role: "horn" });
  return b;
}

function bamboo(): B {
  const b: B = [], R = rng(23);
  for (const [x, top] of [[60, 180], [120, 150], [196, 200], [262, 140], [326, 190]] as [number, number][]) {
    for (let y = top; y < 520; y += 46) b.push({ pts: rectPts(x - 13, y, 26, 42), v: 8 + Math.floor(R() * 6), role: R() < 0.5 ? "caneA" : "caneB" });
    b.push({ pts: petalPts(x + 10, top + 60, 48, 14, -0.5), v: 3, role: "leaf" });
    b.push({ pts: petalPts(x - 10, top + 150, 44, 13, Math.PI + 0.5), v: 3, role: "leaf" });
  }
  return b;
}

function dragonfly(): B {
  const b: B = [], C: Vec = [CX, 250];
  for (const s of [-1, 1]) for (const k of [0, 1]) {
    const a = s > 0 ? -0.12 + k * 0.4 : Math.PI + 0.12 - k * 0.4;
    b.push({ pts: petalPts(C[0] + s * 8, C[1] + k * 16, 160, 34, a, 0.03, 0.48), v: 12, role: "wing" + k });
    b.push({ pts: petalPts(C[0] + s * 8, C[1] + k * 16, 160, 34, a, 0.51, 0.98), v: 8, role: "wing" + k });
  }
  b.push({ pts: circlePts(C[0], C[1] - 26, 15), v: 18, role: "head" });
  for (let i = 0; i < 11; i++) b.push({ pts: rectPts(C[0] - 7 + Math.sin(i * 0.3) * 4, C[1] - 8 + i * 25, 14, 22), v: 10 - Math.floor(i / 2), role: i % 2 ? "tailA" : "tailB" });
  return b;
}

function moongate(): B {
  const C: Vec = [CX, 330], b: B = [];
  for (let i = 0; i < 20; i++) { const a0 = (i * Math.PI) / 10 + 0.03; b.push({ pts: arcPts(C[0], C[1], 100, 130, a0, a0 + Math.PI / 10 - 0.06), v: i % 5 === 0 ? 14 : 8, role: i % 2 ? "stoneA" : "stoneB" }); }
  for (let row = 0; row < 6; row++) for (const side of [-1, 1]) for (let k = 0; k < 2; k++) {
    const x = side < 0 ? 22 + k * 22 : 327 + k * 22;
    b.push({ pts: rectPts(x, 200 + row * 40, 20, 36), v: 5, role: "wall" });
  }
  b.push({ pts: circlePts(C[0], C[1] - 10, 34), v: 26, role: "moon" });
  return b;
}

function ripples(): B {
  const b: B = [];
  for (const [x, y, n] of [[120, 230, 3], [280, 300, 4], [170, 440, 3]] as [number, number, number][]) {
    for (let k = 0; k < n; k++) {
      const r1 = 14 + k * 20, r2 = r1 + 13, segs = 6 + k * 4;
      for (let i = 0; i < segs; i++) { const a0 = (i * 2 * Math.PI) / segs + k * 0.3 + 0.04; b.push({ pts: arcPts(x, y, r1, r2, a0, a0 + (2 * Math.PI) / segs - 0.08), v: 12 - k * 2, role: "r" + (k % 3) }); }
    }
  }
  return b;
}

// ---------- Act III: The Temple ----------

function pagoda(): B {
  const b: B = [];
  const tiers = [[150, 110], [220, 140], [290, 170], [360, 200], [430, 230]];
  tiers.forEach(([y, w], i) => {
    b.push({ pts: [[CX - w / 2 - 16, y + 22], [CX + w / 2 + 16, y + 22], [CX + w / 2 - 6, y], [CX - w / 2 + 6, y]], v: 12 + i * 2, role: "roof" });
    for (let k = 0; k < 4 + i; k++) {
      const ww = (w - 40) / (4 + i);
      b.push({ pts: rectPts(CX - (w - 40) / 2 + k * ww + 2, y + 26, ww - 4, 36), v: 6 + i, role: k % 2 ? "wallA" : "wallB", type: k === Math.floor((4 + i) / 2) && i === 4 ? "gold" : undefined });
    }
  });
  b.push({ pts: rectPts(CX - 3, 112, 6, 34), v: 8, role: "spire" });
  return b;
}

function torii(): B {
  const b: B = [];
  for (const [y, s] of [[170, 1], [330, 0.8], [470, 0.6]] as [number, number][]) {
    const w = 300 * s, h = 120 * s;
    for (let i = 0; i < 6; i++) b.push({ pts: rectPts(CX - w / 2 + (i * w) / 6 + 1, y, w / 6 - 2, 14 * s + 4), v: 10, role: "beam" });
    for (let i = 0; i < 4; i++) b.push({ pts: rectPts(CX - w * 0.42 + (i * w * 0.84) / 4 + 1, y + 26 * s, (w * 0.84) / 4 - 2, 10 * s + 3), v: 7, role: "beam2" });
    for (const side of [-1, 1]) for (let k = 0; k < 3; k++) b.push({ pts: rectPts(CX + side * w * 0.33 - 8 * s, y + 20 * s + k * (h / 3), 16 * s, h / 3 - 3), v: 6, role: "post" });
  }
  return b;
}

function mandala(): B {
  const C: Vec = [CX, 320], b: B = [];
  b.push({ pts: circlePts(C[0], C[1], 18), v: 40, role: "core" });
  for (let i = 0; i < 8; i++) b.push({ pts: petalPts(...polar(C, 22, (i * Math.PI) / 4), 50, 22, (i * Math.PI) / 4), v: 12, role: "p1" });
  for (let i = 0; i < 16; i++) { const a0 = (i * Math.PI) / 8 + 0.03; b.push({ pts: arcPts(C[0], C[1], 76, 92, a0, a0 + Math.PI / 8 - 0.06), v: 8, role: "ring" }); }
  for (let i = 0; i < 12; i++) b.push({ pts: petalPts(...polar(C, 96, (i * Math.PI) / 6 + 0.26), 52, 26, (i * Math.PI) / 6 + 0.26), v: 10, role: "p2" });
  for (let i = 0; i < 24; i++) { const a0 = (i * Math.PI) / 12 + 0.03; b.push({ pts: arcPts(C[0], C[1], 152, 162, a0, a0 + Math.PI / 12 - 0.06), v: 4, role: "outer" }); }
  return b;
}

function bell(): B {
  const b: B = [], C: Vec = [CX, 200];
  for (let row = 0; row < 7; row++) {
    const y = C[1] + row * 34, w = Math.min(176, 70 + row * 22 + (row > 4 ? (row - 4) * 18 : 0)), n = 3 + row;
    for (let i = 0; i < n; i++) b.push({ pts: rectPts(CX - w + (i * 2 * w) / n + 1.5, y, (2 * w) / n - 3, 31), v: 8 + (6 - row), role: row % 2 ? "bronzeA" : "bronzeB" });
  }
  b.push({ pts: arcPts(CX, C[1], 0, 70, Math.PI, Math.PI * 2), v: 20, role: "crown" });
  b.push({ pts: circlePts(CX, 470, 18), v: 22, role: "clapper" });
  b.push({ pts: rectPts(CX - 5, 120, 10, 28), v: null, role: "rope", type: "wall" });
  return b;
}

function lamps(): B {
  const b: B = [];
  for (const [x, y] of [[80, 200], [196, 170], [312, 200], [120, 400], [272, 400]] as [number, number][]) {
    b.push({ pts: [[x - 34, y], [x + 34, y], [x + 22, y - 18], [x - 22, y - 18]], v: 8, role: "cap" });
    for (let i = 0; i < 3; i++) b.push({ pts: rectPts(x - 24 + i * 16.5, y + 4, 14.5, 52), v: 9, role: "paper" + (i % 2) });
    b.push({ pts: rectPts(x - 30, y + 60, 60, 10), v: 6, role: "cap" });
    b.push({ pts: rectPts(x - 7, y + 72, 14, 40), v: 7, role: "post" });
  }
  return b;
}

function screen(): B {
  const b: B = [], R = rng(9);
  for (let p = 0; p < 6; p++) {
    const x = 26 + p * 57, lean = p % 2 ? 6 : -6;
    for (let row = 0; row < 8; row++) {
      const y = 170 + row * 44;
      b.push({ pts: [[x + lean * (row / 8), y], [x + 52 + lean * (row / 8), y], [x + 52 + lean * ((row + 1) / 8), y + 40], [x + lean * ((row + 1) / 8), y + 40]], v: 6 + Math.floor(R() * 6), role: (p + row) % 3 === 0 ? "panelA" : (p + row) % 3 === 1 ? "panelB" : "panelC" });
    }
  }
  return b;
}

function scales(): B {
  const b: B = [];
  for (let row = 0; row < 8; row++) {
    const y = 170 + row * 38, off = row % 2 ? 22 : 0;
    for (let x = 34 + off; x < 370; x += 44) b.push({ pts: arcPts(x, y, 0, 26, 0.05, Math.PI - 0.05), v: 6 + row, role: row % 2 ? "scaleA" : "scaleB" });
  }
  return b;
}

function labyrinth(): B {
  const b: B = [], C: Vec = [CX, 320];
  for (let k = 0; k < 4; k++) {
    const r1 = 30 + k * 34, r2 = r1 + 14, segs = 8 + k * 4, gap = (k * 3) % segs;
    for (let i = 0; i < segs; i++) {
      if (i === gap) continue;
      const a0 = (i * 2 * Math.PI) / segs + 0.04;
      b.push({ pts: arcPts(C[0], C[1], r1, r2, a0, a0 + (2 * Math.PI) / segs - 0.08), v: k === 3 && i % 3 === 0 ? null : 10 - k, role: "ring" + (k % 2), type: k === 3 && i % 3 === 0 ? "wall" : undefined });
    }
  }
  b.push({ pts: circlePts(C[0], C[1], 20), v: 40, role: "core", type: "gold" });
  return b;
}

// ---------- Bosses ----------

function matriarch(): B {
  const b: B = [], tris: [Vec[], string, number][] = [];
  for (const t of subdiv([120, 360], [196, 320], [196, 400], 2)) tris.push([t, "body", 16]);
  for (const t of subdiv([196, 320], [272, 360], [196, 400], 2)) tris.push([t, "body2", 16]);
  for (const t of subdiv([132, 350], [196, 320], [70, 140], 3)) tris.push([t, "wingL", 10]);
  for (const t of subdiv([196, 320], [262, 350], [330, 130], 3)) tris.push([t, "wingR", 10]);
  for (const t of subdiv([124, 362], [36, 210], [142, 348], 2)) tris.push([t, "neck", 8]);
  tris.push([[[36, 210], [16, 248], [52, 226]], "head", 10]);
  for (const t of subdiv([268, 348], [372, 214], [280, 364], 2)) tris.push([t, "tail", 7]);
  for (const [t, role, v] of tris) b.push({ pts: shrink(t, 1.8), v, role });
  b.push({ pts: circlePts(196, 364, 20), v: 60, role: "core", type: "gold" });
  return b;
}

function koi(): B {
  const C: Vec = [CX, 320], b: B = [];
  b.push({ pts: circlePts(C[0], C[1], 22), v: 60, role: "core", type: "gold" });
  for (let i = 0; i < 12; i++) { const a0 = (i * Math.PI) / 6 + 0.04; b.push({ pts: arcPts(C[0], C[1], 30, 42, a0, a0 + Math.PI / 6 - 0.08), v: 8, role: "ring" }); }
  for (const [start, role] of [[0, "koiA"], [Math.PI, "koiB"]] as [number, string][]) {
    for (let i = 0; i < 9; i++) {
      const a0 = start + i * 0.26, w = 26 - i * 2;
      b.push({ pts: arcPts(C[0], C[1], 100 - w / 2, 100 + w / 2, a0, a0 + 0.23), v: 14 - i, role });
    }
    const tail = polar(C, 100, start + 9 * 0.26 + 0.1);
    b.push({ pts: ngon(tail[0], tail[1], 14, 3, start + 9 * 0.26 + 0.1), v: 5, role: role + "t" });
    for (const s of [-1, 1]) { const f = polar(C, 100 + s * 22, start + 0.6); b.push({ pts: petalPts(f[0], f[1], 26, 12, start + 0.6 + s * 1.2), v: 4, role: role + "t" }); }
  }
  for (let i = 0; i < 18; i++) { const a0 = (i * Math.PI) / 9 + 0.03; b.push({ pts: arcPts(C[0], C[1], 150, 160, a0, a0 + Math.PI / 9 - 0.06), v: 4, role: "ripple" }); }
  return b;
}

function dragon(): B {
  const b: B = [];
  const path: Vec[] = [];
  for (let i = 0; i < 22; i++) { const t = i / 21; path.push([40 + t * 300, 380 - Math.sin(t * Math.PI * 2.2) * 110 - t * 80]); }
  path.forEach(([x, y], i) => b.push({ pts: circlePts(x, y, 17 - i * 0.35), v: 12 - Math.floor(i / 4), role: i % 2 ? "bodyA" : "bodyB" }));
  const [hx, hy] = path[path.length - 1];
  b.push({ pts: circlePts(hx + 6, hy - 22, 22), v: 70, role: "core", type: "gold" });
  b.push({ pts: petalPts(hx + 18, hy - 36, 44, 10, -0.6), v: 4, role: "whisker" });
  b.push({ pts: petalPts(hx - 8, hy - 38, 44, 10, -2.4), v: 4, role: "whisker" });
  for (const [x, y] of [[60, 180], [150, 150], [330, 420], [240, 500], [70, 520]] as [number, number][]) {
    b.push({ pts: [[x - 14, y - 22], [x + 14, y - 22], [x + 18, y + 12], [x - 18, y + 12]], v: 8, role: "lantern" });
  }
  return b;
}

// ---------- Tutorial and boat race ----------

function tut1(): B {
  const b: B = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) b.push({ pts: rectPts(96 + c * 42, 230 + r * 34, 38, 30), v: 3, role: "a" + ((r + c) % 2) });
  return b;
}
function tut2(): B {
  const b: B = [];
  b.push({ pts: circlePts(CX, 220, 22), v: 20, role: "core", type: "gold" });
  for (let i = 0; i < 7; i++) b.push({ pts: rectPts(80 + i * 34, 300, 30, 14), v: null, role: "clip", type: "wall" });
  for (let i = 0; i < 6; i++) b.push({ pts: rectPts(40 + i * 54, 380, 48, 22), v: 3, role: "a" + (i % 2) });
  return b;
}
function tut3(): B {
  const b: B = [];
  for (let i = 0; i < 9; i++) b.push({ pts: ngon(70 + (i % 3) * 126, 200 + Math.floor(i / 3) * 90, 26, 6, Math.PI / 6), v: 6, role: "a" + (i % 2) });
  return b;
}
function race(): B {
  const b: B = [];
  for (let i = 0; i < 6; i++) {
    const x = 60 + i * 55, y = 220 + (i % 2) * 70;
    b.push({ pts: [[x - 22, y], [x + 22, y], [x + 14, y + 12], [x - 14, y + 12]], v: 4, role: "hull" + (i % 3) });
    b.push({ pts: shrink([[x + 1, y - 3], [x + 1, y - 34], [x + 20, y - 3]], 1), v: 3, role: "sail" + (i % 3) });
  }
  return b;
}

const boatColors = { hull0: P.blue, hull1: P.teal, hull2: P.plum, sail0: P.sky, sail1: P.gold, sail2: P.orange, wave: P.sky };

export const MORE_DESIGNS: Design[] = [
  { id: "boats", name: "Paper Boats", act: 1, hp: 0.9, build: boats, colors: boatColors },
  { id: "pinwheel", name: "Pinwheel", act: 1, hp: 0.9, build: pinwheel, colors: { pin: P.gold, blade0: P.red, blade0b: P.crimson, blade1: P.blue, blade1b: P.navy, blade2: P.gold, blade2b: "#d6ad4e", blade3: P.teal, blade3b: "#237a70", stick: P.kraft } },
  { id: "envelope", name: "Envelope", act: 1, hp: 0.8, build: envelope, colors: { flap: P.cream, side: "#e9dcc4", front: "#ddd0b6", seal: P.crimson, stamp: P.blue } },
  { id: "fortune", name: "Fortune Teller", act: 1, hp: 0.9, build: fortune, colors: { q0: P.red, q1: P.blue, q2: P.gold, q3: P.teal, dot0: P.pink, dot1: P.sky, dot2: P.orange, dot3: P.mint } },
  { id: "kite", name: "Kite", act: 1, hp: 0.8, build: kite, colors: { a: P.red, b: P.gold, bow0: P.blue, bow1: P.teal } },
  { id: "starbox", name: "Star Box", act: 1, boss: false, hp: 0.65, build: starbox, colors: { star0: P.gold, star1: P.orange, star2: P.pink, dust: P.kraft } },
  { id: "frog", name: "Frog", act: 1, build: frog, colors: { back: P.mint, back2: P.teal, eye: P.cream, pupil: P.black, leg: "#5aa987", pad: P.olive } },
  { id: "fan", name: "Folding Fan", act: 1, hp: 0.6, build: fan, colors: { leafA: P.red, leafB: P.pink, rib: P.kraft, rivet: P.gold } },
  { id: "lilies", name: "Lily Pads", act: 2, build: lilies, colors: { padA: P.mint, padB: P.teal, bud: P.pink } },
  { id: "bonsai", name: "Bonsai", act: 2, build: bonsai, colors: { leafA: P.mint, leafB: P.teal, leafC: P.olive, trunk: P.rust, pot: P.plum } },
  { id: "butterfly", name: "Butterfly", act: 2, hp: 0.6, build: butterfly, colors: { upper: P.orange, upper2: P.rust, lower: P.gold, lower2: "#d6ad4e", spot: P.cream, body: P.black } },
  { id: "snail", name: "Snail Shell", act: 2, boss: false, build: snail, colors: { shellA: P.orange, shellB: P.kraft, eye: P.gold, foot: P.mint, horn: P.mint } },
  { id: "bamboo", name: "Bamboo", act: 2, build: bamboo, colors: { caneA: P.mint, caneB: P.olive, leaf: P.teal } },
  { id: "dragonfly", name: "Dragonfly", act: 2, hp: 0.85, build: dragonfly, colors: { wing0: P.sky, wing1: "#c9e7e8", head: P.navy, tailA: P.blue, tailB: P.teal } },
  { id: "moongate", name: "Moon Gate", act: 2, build: moongate, colors: { stoneA: "#b9b2a5", stoneB: "#a39a8b", wall: P.kraft, moon: P.gold } },
  { id: "ripples", name: "Koi Pond", act: 2, build: ripples, colors: { r0: P.blue, r1: P.sky, r2: P.teal } },
  { id: "pagoda", name: "Pagoda", act: 3, boss: true, build: pagoda, colors: { roof: P.navy, wallA: P.red, wallB: P.crimson, spire: P.gold, core: P.gold } },
  { id: "torii", name: "Torii Gates", act: 3, build: torii, colors: { beam: P.red, beam2: P.crimson, post: P.rust } },
  { id: "mandala", name: "Mandala", act: 3, hp: 0.85, build: mandala, colors: { core: P.gold, p1: P.orange, ring: P.plum, p2: P.pink, outer: P.teal } },
  { id: "bell", name: "Temple Bell", act: 3, hp: 0.8, build: bell, colors: { bronzeA: "#b07a3a", bronzeB: "#9a6a32", crown: P.rust, clapper: P.gold, rope: P.kraft } },
  { id: "lamps", name: "Shrine Lamps", act: 3, build: lamps, colors: { cap: P.black, paper0: P.cream, paper1: "#f3dfb8", post: "#8f8676" } },
  { id: "screen", name: "Folding Screen", act: 3, build: screen, colors: { panelA: P.gold, panelB: P.cream, panelC: P.teal } },
  { id: "scales", name: "Dragon Scales", act: 3, hp: 0.85, build: scales, colors: { scaleA: P.teal, scaleB: "#237a70" } },
  { id: "labyrinth", name: "Labyrinth", act: 3, boss: true, hp: 0.65, spins: [{ roles: ["ring1"], c: [CX, 320], step: 0.18 }], build: labyrinth, colors: { ring0: P.navy, ring1: P.blue, core: P.gold } },
];

export const BOSS_DESIGNS: Design[] = [
  { id: "matriarch", name: "Paper Crane Matriarch", act: 1, boss: true, build: matriarch, colors: { body: P.red, body2: P.crimson, wingL: P.red, wingR: P.crimson, neck: P.red, head: P.black, tail: P.crimson, core: P.gold, chick: P.pink } },
  { id: "koi", name: "Koi Spirit", act: 2, boss: true, build: koi, colors: { core: P.gold, ring: P.mint, koiA: P.orange, koiAt: P.rust, koiB: P.cream, koiBt: P.red, ripple: P.sky } },
  { id: "dragon", name: "Lantern Dragon", act: 3, boss: true, build: dragon, colors: { bodyA: P.red, bodyB: P.crimson, core: P.gold, whisker: P.gold, lantern: P.orange } },
];

export const TUTORIAL_DESIGNS: Design[] = [
  { id: "tut1", name: "First Fold", act: 1, build: tut1, colors: { a0: P.red, a1: P.orange } },
  { id: "tut2", name: "Bank Shot", act: 1, boss: true, build: tut2, colors: { core: P.gold, a0: P.blue, a1: P.teal } },
  { id: "tut3", name: "More Paper", act: 1, build: tut3, colors: { a0: P.plum, a1: P.pink } },
  { id: "race", name: "Paper Boat Race", act: 1, build: race, colors: boatColors },
];

// keep the unused helpers referenced (tree-shaken in builds)
void gothicArch;
