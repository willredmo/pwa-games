// Fight pictures for The Paper Sky: six per act (Rooftops, Clouds, Stars),
// two of each with a gold core for elites. Same conventions as designs2.ts.

import { type Vec, arcPts, circlePts, ngon, petalPts, polar, rectPts, shrink, starPts, subdiv } from "./geom";
import { type Design, type DesignBrick, PAPER as P } from "./stages";
import { band } from "./designs4";

const CX = 196.5;
type B = DesignBrick[];

// ---------- Act I: The Rooftops ----------

function houses(): B {
  const b: B = [];
  // a row of four houses: walls, pointed roofs, windows, chimneys
  for (let h = 0; h < 4; h++) {
    const x = 34 + h * 84, top = 330 + (h % 2) * 30;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) b.push({ pts: rectPts(x + c * 38, top + r * 40, 36, 38), v: 7, role: (r + c + h) % 2 ? "wall" + (h % 2) : "win" });
    b.push({ pts: [[x - 4, top - 2], [x + 80, top - 2], [x + 38, top - 54]], v: 8, role: h % 2 ? "roof" : "roof2" });
    b.push({ pts: rectPts(x + 54, top - 66, 14, 26), v: 4, role: "chimney" });
  }
  // smoke puffs
  for (let i = 0; i < 6; i++) b.push({ pts: circlePts(100 + i * 40 + (i % 2) * 10, 220 - i * 8, 12 + (i % 3) * 2), v: 3, role: "smoke" });
  return b;
}

function weathervane(): B {
  const b: B = [];
  // a rooster on an arrow over the compass letters
  b.push({ pts: rectPts(CX - 6, 308, 12, 252), v: null, role: "pole", type: "wall" });
  for (let i = 0; i < 8; i++) b.push({ pts: rectPts(CX - 150 + i * 36 + (i >= 4 ? 12 : 0), 290, 34, 14), v: 5, role: "arrow" });
  b.push({ pts: [[CX + 178, 297], [CX + 152, 278], [CX + 152, 316]], v: 6, role: "head" });
  b.push({ pts: [[CX - 153, 290], [CX - 180, 276], [CX - 180, 318], [CX - 153, 304]], v: 6, role: "tail" });
  // the rooster: body triangles, comb and tail feathers
  for (const t of subdiv([CX - 60, 270], [CX + 50, 270], [CX - 10, 170], 3)) b.push({ pts: shrink(t, 1.6), v: 6, role: "rooster" });
  b.push({ pts: circlePts(CX + 46, 190, 16), v: 6, role: "rooster2" });
  for (let i = 0; i < 3; i++) b.push({ pts: circlePts(CX + 34 + i * 13, 166 - (i % 2) * 4, 6), v: 3, role: "comb" });
  for (let i = 0; i < 3; i++) b.push({ pts: petalPts(CX - 66, 226 + i * 22, 60, 10, -Math.PI + 0.2 + i * 0.3), v: 4, role: "feather" });
  // N E S W
  for (const [x, y] of [[CX - 50, 390], [CX + 90, 430], [CX + 50, 480], [CX - 90, 430]] as Vec[]) b.push({ pts: ngon(x, y, 16, 4, Math.PI / 4), v: 5, role: "letter" });
  return b;
}

function pigeons(): B {
  const b: B = [];
  // pigeons sitting along two wires
  for (const [y, n] of [[260, 6], [420, 5]] as [number, number][]) {
    for (let i = 0; i < 9; i++) b.push({ pts: rectPts(24 + i * 38, y + 26, 34, 6), v: 2, role: "wire" });
    for (let i = 0; i < n; i++) {
      const x = 50 + i * (300 / (n - 1 || 1)) * 0.95;
      b.push({ pts: circlePts(x, y, 16), v: 6, role: i % 2 ? "grey" : "grey2" });
      b.push({ pts: circlePts(x + 18, y - 20, 8), v: 4, role: "head" });
      b.push({ pts: [[x - 19, y + 4], [x - 36, y + 14], [x - 17, y + 17]], v: 3, role: "tail" });
    }
  }
  return b;
}

function clocktower(): B {
  const b: B = [];
  // a tower with a big clock face; the centre of the clock is the core
  for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) b.push({ pts: rectPts(CX - 66 + c * 44, 380 + r * 38, 42, 36), v: 8, role: (r + c) % 2 ? "brick" : "brick2" });
  const C: Vec = [CX, 290];
  b.push({ pts: circlePts(C[0], C[1], 18), v: 40, role: "core", type: "gold" });
  band(b, C, 26, 70, 12, 0, Math.PI * 2, 6, (i) => (i % 3 ? "face" : "hour"));
  band(b, C, 74, 88, 16, 0, Math.PI * 2, 4, "rim");
  b.push({ pts: [[CX - 96, 200], [CX + 96, 200], [CX, 120]], v: 8, role: "spire" });
  return b;
}

function bunting(): B {
  const b: B = [];
  // three strings of paper flags hanging between rooftops
  for (const [y0, sag, n] of [[190, 40, 9], [300, 50, 8], [410, 40, 9]] as [number, number, number][]) {
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = 30 + t * 330, y = y0 + Math.sin(t * Math.PI) * sag;
      b.push({ pts: [[x - 16, y], [x + 16, y], [x, y + 36]], v: 5, role: "flag" + (i % 4) });
    }
  }
  return b;
}

function windmill(): B {
  const b: B = [];
  const C: Vec = [CX, 300];
  b.push({ pts: circlePts(C[0], C[1], 14), v: 12, role: "hub" });
  // four sails that turn after each shot
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    for (let k = 0; k < 4; k++) {
      const r0 = 24 + k * 30, p0 = polar(C, r0, a - 0.12), p1 = polar(C, r0 + 28, a - 0.12), p2 = polar(C, r0 + 28, a + 0.12 + k * 0.015), p3 = polar(C, r0, a + 0.12);
      b.push({ pts: [p0, p1, p2, p3], v: 6, role: "sail" + (i % 2) });
    }
  }
  // the mill body below
  for (let r = 0; r < 4; r++) { const w = 40 + r * 8; b.push({ pts: [[CX - w, 420 + r * 36], [CX + w, 420 + r * 36], [CX + w + 8, 454 + r * 36], [CX - w - 8, 454 + r * 36]], v: 8, role: r % 2 ? "mill" : "mill2" }); }
  return b;
}

// ---------- Act II: The Clouds ----------

function balloon(): B {
  const b: B = [];
  const C: Vec = [CX, 280];
  // envelope: vertical gores in bands, basket below (the core rides in the basket)
  for (let r = 0; r < 5; r++) {
    const y0 = C[1] - 130 + r * 44, y1 = y0 + 42, w0 = 120 * Math.sin(((r + 0.2) / 5.4) * Math.PI), w1 = 120 * Math.sin(((r + 1.2) / 5.4) * Math.PI);
    for (let g = 0; g < 6; g++) {
      const a = -w0 + (g * 2 * w0) / 6, a2 = -w0 + ((g + 1) * 2 * w0) / 6, c = -w1 + (g * 2 * w1) / 6, c2 = -w1 + ((g + 1) * 2 * w1) / 6;
      b.push({ pts: [[C[0] + a + 1, y0], [C[0] + a2 - 1, y0], [C[0] + c2 - 1, y1], [C[0] + c + 1, y1]], v: 7, role: g % 2 ? "gore" : "gore2" });
    }
  }
  for (const s of [-1, 1]) b.push({ pts: rectPts(CX + s * 30 - 2, 384, 4, 50), v: null, role: "rope", type: "wall" });
  for (let c = 0; c < 3; c++) b.push({ pts: rectPts(CX - 48 + c * 33, 436, 31, 34), v: 8, role: "basket" });
  b.push({ pts: circlePts(CX, 420, 14), v: 40, role: "core", type: "gold" });
  return b;
}

function rainbow(): B {
  const b: B = [];
  const C: Vec = [CX, 460];
  ["r0", "r1", "r2", "r3", "r4"].forEach((role, k) => band(b, C, 60 + k * 22, 80 + k * 22, 7 + k, Math.PI, Math.PI * 2, 8 - k, role, 0.02));
  // clouds at each foot
  for (const x of [CX - 150, CX - 110, CX + 110, CX + 150]) b.push({ pts: circlePts(x, 486, 17), v: 4, role: "cloud" });
  return b;
}

function planes(): B {
  const b: B = [];
  // a squadron of paper planes in a V
  const at: Vec[] = [[CX, 180], [CX - 70, 250], [CX + 70, 250], [CX - 140, 320], [CX + 140, 320], [CX - 70, 400], [CX + 70, 400]];
  at.forEach(([x, y], i) => {
    b.push({ pts: [[x, y - 34], [x - 34, y + 30], [x - 3, y + 16]], v: 6, role: i % 2 ? "plane" : "plane2" });
    b.push({ pts: [[x, y - 34], [x + 34, y + 30], [x + 3, y + 16]], v: 6, role: i % 2 ? "plane2" : "plane" });
    b.push({ pts: [[x - 3, y + 16], [x + 3, y + 16], [x, y + 36]], v: 3, role: "keel" });
  });
  return b;
}

function umbrella(): B {
  const b: B = [];
  const C: Vec = [CX, 330];
  band(b, C, 30, 130, 8, Math.PI, Math.PI * 2, 8, (i) => (i % 2 ? "canopy" : "canopy2"), 0.02);
  band(b, C, 12, 28, 4, Math.PI, Math.PI * 2, 4, "tip");
  for (let i = 0; i < 6; i++) b.push({ pts: rectPts(CX - 6, 336 + i * 30, 12, 28), v: 5, role: "handle" });
  band(b, [CX + 22, 516], 14, 26, 4, 0, Math.PI, 4, "handle");
  // raindrops above
  for (let i = 0; i < 8; i++) { const x = 40 + i * 44, y = 150 + (i % 3) * 20; b.push({ pts: [[x, y - 14], [x + 8, y + 2], [x, y + 10], [x - 8, y + 2]], v: 3, role: "drop" }); }
  return b;
}

function castle(): B {
  const b: B = [];
  // a castle on a cloud: towers with pointed roofs, a gate, the core in the keep
  for (const [x, h] of [[70, 5], [CX, 7], [323, 5]] as [number, number][]) {
    for (let r = 0; r < h; r++) if (x !== CX || (r !== 4 && r !== 5)) b.push({ pts: rectPts(x - 26, 470 - r * 34, 52, 32), v: 7, role: r % 2 ? "stone" : "stone2" });
    const top = 470 - (h - 1) * 34;
    b.push({ pts: [[x - 32, top], [x + 32, top], [x, top - 56]], v: 6, role: "roof" });
  }
  for (let c = 0; c < 4; c++) b.push({ pts: rectPts(98 + c * 18 + (c >= 2 ? 118 : 0), 410, 16, 60), v: 6, role: "wallc" });
  b.push({ pts: circlePts(CX, 330, 18), v: 40, role: "core", type: "gold" });
  for (let i = 0; i < 8; i++) b.push({ pts: circlePts(40 + i * 45, 530 + (i % 2) * 10, 22), v: 4, role: "cloud" });
  return b;
}

function sun(): B {
  const b: B = [];
  const C: Vec = [CX, 320];
  b.push({ pts: circlePts(C[0], C[1], 34), v: 20, role: "face" });
  band(b, C, 40, 62, 12, 0, Math.PI * 2, 8, (i) => (i % 2 ? "ring" : "ring2"));
  // rays: long and short in turn
  for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, L = i % 2 ? 50 : 86; b.push({ pts: [polar(C, 70, a - 0.12), polar(C, 70 + L, a), polar(C, 70, a + 0.12)], v: i % 2 ? 4 : 6, role: i % 2 ? "rayS" : "rayL" }); }
  return b;
}

// ---------- Act III: The Stars ----------

function crescent(): B {
  const b: B = [];
  // a crescent moon cut into slices, with little stars around
  for (let i = 0; i < 12; i++) {
    const a0 = Math.PI * 0.55 + i * 0.16, a1 = a0 + 0.15;
    b.push({ pts: arcPts(CX + 20, 330, 60 + Math.sin(((i + 0.5) / 12) * Math.PI) * 4, 70 + Math.sin(((i + 0.5) / 12) * Math.PI) * 70, a0, a1), v: 8, role: i % 2 ? "moon" : "moon2" });
  }
  for (const [x, y, r] of [[300, 180, 14], [330, 300, 10], [280, 440, 12], [90, 160, 10], [320, 520, 9], [160, 520, 10]] as [number, number, number][]) b.push({ pts: starPts(x, y, r), v: 4, role: "star" });
  return b;
}

function constellation(): B {
  const b: B = [];
  // the Great Bear: seven stars joined by thin links
  const s: Vec[] = [[60, 220], [130, 250], [190, 270], [250, 300], [270, 390], [350, 400], [340, 300]];
  for (let i = 0; i < s.length - 1; i++) {
    const [a, c] = [s[i], s[i + 1]];
    for (const k of [0.4, 0.6]) { const x = a[0] + (c[0] - a[0]) * k, y = a[1] + (c[1] - a[1]) * k; b.push({ pts: circlePts(x, y, 4), v: 2, role: "link" }); }
  }
  // close the bowl
  for (const k of [0.4, 0.6]) b.push({ pts: circlePts(250 + (340 - 250) * k, 300, 4), v: 2, role: "link" });
  s.forEach(([x, y]) => b.push({ pts: starPts(x, y, 20, 0.45), v: 10, role: "star" }));
  for (let i = 0; i < 12; i++) b.push({ pts: starPts(30 + ((i * 97) % 330), 460 + ((i * 53) % 110), 7, 0.5), v: 2, role: "dust" });
  return b;
}

function planet(): B {
  const b: B = [];
  const C: Vec = [CX, 320];
  b.push({ pts: circlePts(C[0], C[1], 22), v: 40, role: "core", type: "gold" });
  // bands of the planet, then a tilted ring of pieces around it
  band(b, C, 28, 56, 10, 0, Math.PI * 2, 8, (i) => (i % 2 ? "band" : "band2"));
  band(b, C, 60, 84, 14, 0, Math.PI * 2, 6, (i) => (i % 2 ? "band2" : "band3"));
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12, x = C[0] + Math.cos(a) * 160, y = C[1] + Math.sin(a) * 40;
    if (Math.hypot(x - C[0], y - C[1]) < 96) continue;
    b.push({ pts: rectPts(x - 12, y - 6, 24, 12, Math.atan2(Math.cos(a) * 40, -Math.sin(a) * 160)), v: 4, role: "ring" });
  }
  // two moons
  b.push({ pts: circlePts(70, 170, 16), v: 6, role: "moon" });
  b.push({ pts: circlePts(320, 480, 12), v: 5, role: "moon" });
  return b;
}

function comet(): B {
  const b: B = [];
  // a comet head and a long fanning tail
  b.push({ pts: circlePts(300, 190, 26), v: 16, role: "head" });
  const dir = Math.atan2(290, -230), nx = Math.cos(dir + Math.PI / 2), ny = Math.sin(dir + Math.PI / 2);
  for (let i = 0; i < 8; i++) {
    const t = i / 7, x = 280 - t * 210, y = 230 + t * 265, off = 12 + t * 16;
    for (const s of [-1, 1]) b.push({ pts: petalPts(x + s * nx * off, y + s * ny * off, 28, 10, dir), v: 4, role: i % 2 ? "tail" : "tail2" });
  }
  return b;
}

function rocket(): B {
  const b: B = [];
  // a paper rocket: nose, body rows, window, fins and flame
  b.push({ pts: [[CX - 40, 210], [CX + 40, 210], [CX, 130]], v: 8, role: "nose" });
  for (let r = 0; r < 7; r++) if (r !== 1) for (let c = 0; c < 2; c++) b.push({ pts: rectPts(CX - 40 + c * 40, 212 + r * 34, 38, 32), v: 7, role: (r + c) % 2 ? "body" : "body2" });
  b.push({ pts: circlePts(CX, 262, 14), v: 6, role: "window" });
  for (const s of [-1, 1]) b.push({ pts: [[CX + s * 42, 380], [CX + s * 96, 470], [CX + s * 42, 450]], v: 7, role: "fin" });
  for (let i = 0; i < 3; i++) b.push({ pts: petalPts(CX - 22 + i * 22, 456, 58 - Math.abs(i - 1) * 16, 14, Math.PI / 2), v: 3, role: i % 2 ? "flame" : "flame2" });
  for (const [x, y] of [[70, 200], [320, 260], [60, 420], [330, 470]] as Vec[]) b.push({ pts: starPts(x, y, 12), v: 3, role: "star" });
  return b;
}

function galaxy(): B {
  const b: B = [];
  const C: Vec = [CX, 330];
  b.push({ pts: circlePts(C[0], C[1], 20), v: 40, role: "core", type: "gold" });
  // two spiral arms of stars that sweep round after each shot
  for (const arm of [0, Math.PI]) for (let i = 0; i < 12; i++) {
    const a = arm + i * 0.42, r = 34 + i * 12, p = polar(C, r, a);
    b.push({ pts: starPts(p[0], p[1], 9 + i * 0.5, 0.5, a), v: 5, role: i % 2 ? "armA" : "armB" });
  }
  return b;
}

const sky = (d: Omit<Design, "env">): Design => ({ ...d, env: "sky" });
export const SKY_DESIGNS: Design[] = [
  sky({ id: "houses", name: "Rooftops", act: 1, build: houses, colors: { wall0: P.cream, wall1: "#e9dcc4", win: P.gold, roof: P.red, roof2: P.crimson, chimney: P.rust, smoke: "#d6dade" } }),
  sky({ id: "weathervane", name: "Weathervane", act: 1, hp: 0.85, build: weathervane, colors: { arrow: P.black, head: P.black, tail: P.black, rooster: P.rust, rooster2: P.rust, comb: P.red, feather: P.gold, letter: P.kraft } }),
  sky({ id: "pigeons", name: "Pigeons", act: 1, build: pigeons, colors: { grey: "#aeb5bc", grey2: "#9aa1a6", head: P.plum, tail: "#8f9499" } }),
  sky({ id: "clocktower", name: "Clock Tower", act: 1, boss: true, build: clocktower, colors: { brick: P.rust, brick2: "#9a5530", core: P.gold, face: P.cream, hour: P.black, rim: P.kraft, spire: P.navy } }),
  sky({ id: "bunting", name: "Bunting", act: 1, hp: 0.85, build: bunting, colors: { flag0: P.red, flag1: P.gold, flag2: P.blue, flag3: P.teal } }),
  sky({ id: "windmill", name: "Windmill", act: 1, boss: false, spins: [{ roles: ["sail0", "sail1"], c: [CX, 300], step: 0.35 }], build: windmill, colors: { hub: P.gold, sail0: P.cream, sail1: "#e9dcc4", mill: P.kraft, mill2: "#b48a57" } }),
  sky({ id: "balloon", name: "Hot-Air Balloon", act: 2, boss: true, hp: 0.7, build: balloon, colors: { gore: P.red, gore2: P.gold, basket: P.kraft, core: P.gold } }),
  sky({ id: "rainbow", name: "Rainbow", act: 2, hp: 0.7, build: rainbow, colors: { r0: P.red, r1: P.orange, r2: P.gold, r3: P.mint, r4: P.blue, cloud: P.cream } }),
  sky({ id: "planes", name: "Paper Planes", act: 2, build: planes, colors: { plane: P.cream, plane2: P.sky, keel: P.blue } }),
  sky({ id: "umbrella", name: "Umbrella", act: 2, build: umbrella, colors: { canopy: P.plum, canopy2: P.pink, tip: P.black, handle: P.kraft, drop: P.blue } }),
  sky({ id: "castle", name: "Cloud Castle", act: 2, boss: true, hp: 0.9, build: castle, colors: { stone: P.cream, stone2: "#e9dcc4", roof: P.blue, wallc: "#ddd0b6", core: P.gold, cloud: "#eef1f6" } }),
  sky({ id: "sun", name: "Paper Sun", act: 2, hp: 0.85, build: sun, colors: { face: P.gold, ring: P.orange, ring2: P.rust, rayS: P.gold, rayL: P.orange } }),
  sky({ id: "crescent", name: "Crescent Moon", act: 3, hp: 0.4, build: crescent, colors: { moon: P.gold, moon2: "#d6ad4e", star: P.cream } }),
  sky({ id: "constellation", name: "Great Bear", act: 3, hp: 0.45, build: constellation, colors: { star: P.gold, link: P.sky, dust: P.cream } }),
  sky({ id: "planet", name: "Ringed Planet", act: 3, boss: true, hp: 0.65, build: planet, colors: { core: P.gold, band: P.orange, band2: P.rust, band3: P.kraft, ring: P.sky, moon: P.cream } }),
  sky({ id: "comet", name: "Comet", act: 3, hp: 0.75, build: comet, colors: { head: P.gold, tail: P.sky, tail2: "#cfe3ea" } }),
  sky({ id: "rocket", name: "Rocket", act: 3, hp: 0.75, build: rocket, colors: { nose: P.red, body: P.cream, body2: "#e9dcc4", window: P.blue, fin: P.red, flame: P.orange, flame2: P.gold, star: P.gold } }),
  sky({ id: "galaxy", name: "Spiral Galaxy", act: 3, boss: true, hp: 0.75, spins: [{ roles: ["armA", "armB"], c: [CX, 330], step: 0.3 }], build: galaxy, colors: { core: P.gold, armA: P.plum, armB: P.pink } }),
];
