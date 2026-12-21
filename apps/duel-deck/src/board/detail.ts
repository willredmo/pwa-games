// Unit art at four detail levels (1.30.0; design/guard-detail-levels.svg).
//
// Every unit has one drawing (characters.ts). Shrunk to 18 px it's mush, and
// stretched to 84 px it's bare, so the drawing picks a level from its size on
// screen and adds layers: each level only adds, and the body shape, eyes, item
// and side colour stay the same at every size, so a unit is recognised at once.
//
//   Token     up to 24 px   side colour, body, big eyes, one item
//   Board     25-56 px      the plain drawing (the rows never go above this)
//   Card      57-110 px     clothing or armour, belt, a crest on the item
//   Portrait  over 110 px   everything: plume, texture, shading, wear, a face
//
// Layers are drawn in each unit's own design space (its sheet's coordinates,
// body half-width 33), scaled to the body, so a sheet's SVG paths port over
// as they are (Path2D takes SVG path data; Safari has had it since 10.1).

export enum Detail {
  Token = 0,
  Board = 1,
  Card = 2,
  Portrait = 3,
}

/** The level for a drawing `px` CSS pixels across. */
export function detailFor(px: number): Detail {
  return px <= 24 ? Detail.Token : px <= 56 ? Detail.Board : px <= 110 ? Detail.Card : Detail.Portrait;
}

/** Colours for one draw, already flashed (characters.ts' `m`). */
export interface Paint {
  fill: string;
  edge: string;
  dark: string;
  /** Between fill and dark: lower bands, shadow sides. */
  mid: string;
  /** Between fill and edge: the lit side. */
  light: string;
  steel: string;
  steelD: string;
  wood: string;
  woodD: string;
  gold: string;
  goldD: string;
  ink: string;
  white: string;
  plume: string;
  plumeL: string;
  gem: string;
}

const cache = new Map<string, Path2D>();
/** An SVG path as a Path2D, made once. */
function P(d: string): Path2D {
  let p = cache.get(d);
  if (!p) cache.set(d, (p = new Path2D(d)));
  return p;
}

type C = CanvasRenderingContext2D;
function fill(ctx: C, d: string, f: string, stroke?: string, lw = 1): void {
  const p = P(d);
  ctx.fillStyle = f;
  ctx.fill(p);
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke(p);
  }
}
function line(ctx: C, d: string, s: string, lw: number, alpha = 1): void {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = s;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  ctx.stroke(P(d));
  ctx.restore();
}
function dot(ctx: C, x: number, y: number, r: number, f: string, stroke?: string, lw = 1): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = f;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}
function alpha(ctx: C, a: number, draw: () => void): void {
  ctx.save();
  ctx.globalAlpha *= a;
  draw();
  ctx.restore();
}

/** Body half-width in design units (every sheet draws its body 66 wide). */
const HALF = 33;
/** Run `draw` in design space for a body of radius `R` (the body's half-width is 0.82R for the Guard). */
function design(ctx: C, R: number, bodyHalf: number, draw: () => void): void {
  ctx.save();
  const k = (R * bodyHalf) / HALF;
  ctx.scale(k, k);
  draw();
  ctx.restore();
}

// --- Per unit -------------------------------------------------------------------

/** How far up a unit reaches at this level (in R), where its crown and bow sit. */
export function topAt(key: string, d: Detail, base: number): number {
  if (d >= Detail.Card && key === "guard") return 0.92;
  if (d >= Detail.Card && key === "bulwark") return 0.8;
  return base;
}

/** Behind the legs: the ground shadow, and a plume that rises behind the body. */
export function behind(ctx: C, key: string, R: number, d: Detail, c: Paint): void {
  if (d < Detail.Portrait) return;
  alpha(ctx, 0.35, () => {
    ctx.beginPath();
    ctx.ellipse(0, R * 1.22, R * 0.9, R * 0.13, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#000";
    ctx.fill();
  });
  if (key === "guard")
    design(ctx, R, 0.82, () => {
      fill(ctx, "M-3 -38Q-8 -58 12 -60Q32 -60 34 -42Q24 -50 14 -47Q5 -45 4 -38Z", c.plume, c.ink, 1.8);
      line(ctx, "M2 -42Q3 -54 16 -55M8 -45Q13 -51 24 -51", c.plumeL, 1.5);
    });
}

/** Leg armour at Portrait (on the leg, between hip and foot): which units wear greaves. */
export const greaves = (key: string, d: Detail): boolean => d >= Detail.Portrait && (key === "guard" || key === "knight" || key === "bulwark");

/** On the body, after its outline: clothing, armour, texture. */
export function onBody(ctx: C, key: string, R: number, d: Detail, c: Paint, mastered: boolean, clip: () => void): void {
  if (d < Detail.Card) return;
  const inBody = (draw: () => void) => {
    ctx.save();
    clip();
    ctx.clip();
    draw();
    ctx.restore();
  };
  switch (key) {
    case "guard":
      return guardBody(ctx, R, d, c, mastered);
    case "bulwark":
      return bulwarkBody(ctx, R, d, c, mastered, inBody);
    case "squire":
      return squireBody(ctx, R, d, c, inBody);
    case "knight":
      return knightBody(ctx, R, d, c, mastered, inBody);
    case "sentinel":
      return sentinelBody(ctx, R, d, c, mastered, inBody);
  }
}

/** A held item's extra layers, drawn in that item's own transform (see each case in characters.ts). */
export type Part = "shield" | "sword" | "club" | "helm";
export function item(ctx: C, key: string, part: Part, R: number, d: Detail, c: Paint): void {
  if (d < Detail.Card) return;
  if (key === "guard" && part === "shield") return guardShield(ctx, R, d, c);
  if (key === "guard" && part === "sword") return guardSword(ctx, R, d, c);
  if (key === "bulwark" && part === "shield") return bulwarkShield(ctx, R, d, c);
  if (key === "bulwark" && part === "club") return bulwarkClub(ctx, R, d, c);
  if (key === "squire" && part === "helm") return squireHelm(ctx, R, d, c);
  if (key === "squire" && part === "sword") return squireSword(ctx, R, d, c);
  if (key === "knight" && part === "shield") return knightShield(ctx, R, d, c);
  if (key === "knight" && part === "sword") return knightSword(ctx, R, d, c);
  if (key === "knight" && part === "helm") return knightHelm(ctx, R, d, c);
  if (key === "sentinel" && part === "shield") return sentinelShield(ctx, R, d, c);
}

// Shared bits, in R units.
function rect(ctx: C, x: number, y: number, w: number, h: number, f: string, stroke?: string, lw = 1): void {
  ctx.fillStyle = f;
  ctx.fillRect(x, y, w, h);
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.strokeRect(x, y, w, h);
  }
}
function seg(ctx: C, pts: number[], s: string, lw: number, a = 1): void {
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i += 2) (i === 0 ? ctx.moveTo : ctx.lineTo).call(ctx, pts[i], pts[i + 1]);
  ctx.strokeStyle = s;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.restore();
}
/** A belt across the body at `y` (R units), with a buckle. */
function belt(ctx: C, R: number, y: number, c: Paint, gold = true): void {
  rect(ctx, -R * 1.2, y, R * 2.4, R * 0.13, c.wood);
  rect(ctx, -R * 0.1, y - R * 0.03, R * 0.2, R * 0.19, gold ? c.gold : c.steel, gold ? c.goldD : c.steelD, R * 0.025);
}
/** Light on the left side, shade on the right: a portrait's modelling. */
function modelling(ctx: C, R: number, c: Paint): void {
  alpha(ctx, 0.5, () => rect(ctx, -R * 1.2, -R * 1.2, R * 0.42, R * 2.4, c.light));
  alpha(ctx, 0.55, () => rect(ctx, R * 0.62, -R * 1.2, R * 0.6, R * 2.4, c.mid));
}

// --- Bulwark: hexagon, iron cap, tower shield, club ----------------------------
function bulwarkBody(ctx: C, R: number, d: Detail, c: Paint, mastered: boolean, inBody: (f: () => void) => void): void {
  const portrait = d >= Detail.Portrait;
  inBody(() => {
    if (portrait) modelling(ctx, R, c);
    rect(ctx, -R, R * 0.56, R * 2, R, c.mid);
    belt(ctx, R, R * 0.44, c, false);
    // Iron cap over the brow.
    rect(ctx, -R, -R, R * 2, R * 0.58, c.steel);
    seg(ctx, [-R, -R * 0.42, R, -R * 0.42], mastered ? c.gold : c.steelD, R * (mastered ? 0.07 : 0.05));
    if (portrait) {
      seg(ctx, [-R * 0.5, -R * 0.62, -R * 0.1, -R * 0.68], c.white, R * 0.05, 0.9);
      alpha(ctx, 0.4, () => rect(ctx, R * 0.45, -R, R * 0.5, R * 0.58, c.steelD));
      for (const x of [-0.6, -0.3, 0, 0.3, 0.6]) dot(ctx, x * R, -R * 0.5, R * 0.035, c.steelD);
      seg(ctx, [R * 0.2, -R * 0.7, R * 0.32, -R * 0.6], c.steelD, R * 0.025);
      // Seams down the plates, stitched.
      for (const x of [-0.3, 0.3]) for (let y = -0.3; y < 0.3; y += 0.12) dot(ctx, x * R, y * R, R * 0.018, c.dark);
    }
  });
}
function bulwarkShield(ctx: C, R: number, d: Detail, c: Paint): void {
  const sw = R * 0.34, sh = R * 0.88;
  // Studs at the corners and a ring round the boss.
  for (const [x, y] of [[-0.75, -0.85], [0.75, -0.85], [-0.75, 0.3], [0.75, 0.3]]) dot(ctx, x * sw, y * sh, R * 0.035, c.gold, c.goldD, R * 0.012);
  ctx.beginPath();
  ctx.arc(0, -sh * 0.02, sw * 0.34, 0, Math.PI * 2);
  ctx.strokeStyle = c.goldD;
  ctx.lineWidth = R * 0.025;
  ctx.stroke();
  if (d >= Detail.Portrait) {
    alpha(ctx, 0.18, () => rect(ctx, 0, -sh, sw, sh * 1.9, c.dark));
    seg(ctx, [-sw * 0.8, -sh * 0.93, sw * 0.8, -sh * 0.93], c.white, R * 0.03, 0.8);
    seg(ctx, [sw * 0.3, sh * 0.25, sw * 0.6, sh * 0.42], c.dark, R * 0.02);
    seg(ctx, [-sw * 0.6, -sh * 0.55, -sw * 0.35, -sh * 0.4], c.dark, R * 0.02);
    dot(ctx, -sw * 0.1, -sh * 0.12, sw * 0.1, c.white);
  }
}
function bulwarkClub(ctx: C, R: number, d: Detail, c: Paint): void {
  // Iron bands round the head.
  for (const y of [-0.42, -0.56]) rect(ctx, -R * 0.15, y * R, R * 0.3, R * 0.05, c.steel, c.steelD, R * 0.015);
  if (d >= Detail.Portrait) {
    for (const x of [-0.12, 0, 0.12]) {
      ctx.beginPath();
      ctx.moveTo(x * R - R * 0.035, -R * 0.62);
      ctx.lineTo(x * R, -R * 0.72);
      ctx.lineTo(x * R + R * 0.035, -R * 0.62);
      ctx.fillStyle = c.steel;
      ctx.fill();
    }
    seg(ctx, [0, -R * 0.05, -R * 0.02, -R * 0.38], c.woodD, R * 0.018);
  }
}

// --- Squire: small heater body, pot helmet, wooden sword -----------------------
function squireBody(ctx: C, R: number, d: Detail, c: Paint, inBody: (f: () => void) => void): void {
  const portrait = d >= Detail.Portrait;
  inBody(() => {
    if (portrait) modelling(ctx, R, c);
    // A rope belt, knotted, and a patch on the tunic.
    rect(ctx, -R, R * 0.42, R * 2, R * 0.07, c.wood);
    rect(ctx, -R * 0.34, R * 0.54, R * 0.18, R * 0.14, c.mid);
    if (portrait) {
      ctx.save();
      ctx.setLineDash([R * 0.035, R * 0.03]);
      ctx.strokeStyle = c.edge;
      ctx.lineWidth = R * 0.018;
      ctx.strokeRect(-R * 0.32, R * 0.56, R * 0.14, R * 0.1);
      ctx.restore();
    }
  });
  dot(ctx, R * 0.14, R * 0.455, R * 0.05, c.wood, c.woodD, R * 0.015);
  seg(ctx, [R * 0.14, R * 0.49, R * 0.18, R * 0.62], c.wood, R * 0.04);
  if (portrait) {
    // Freckles.
    for (const i of [-1, 1]) for (const [dx, dy] of [[-0.06, 0.2], [0.02, 0.24], [0.08, 0.19]]) alpha(ctx, 0.5, () => dot(ctx, i * 0.24 * R + dx * R, dy * R, R * 0.022, c.dark));
  }
}
function squireHelm(ctx: C, R: number, d: Detail, c: Paint): void {
  // The helmet's rim, and at Portrait rust and a shine.
  seg(ctx, [-R * 0.68, R * 0.02, R * 0.68, R * 0.02], c.steel, R * 0.05);
  if (d >= Detail.Portrait) {
    seg(ctx, [-R * 0.42, -R * 0.12, -R * 0.2, -R * 0.24], c.white, R * 0.04, 0.8);
    for (const [x, y] of [[0.4, -0.06], [-0.3, -0.04], [0.05, -0.2]]) alpha(ctx, 0.6, () => dot(ctx, x * R, y * R, R * 0.03, c.wood));
  }
}
function squireSword(ctx: C, R: number, d: Detail, c: Paint): void {
  seg(ctx, [0, -R * 0.1, 0, -R * 0.72], c.woodD, R * 0.02);
  if (d >= Detail.Portrait) {
    for (const y of [0.02, 0.07]) seg(ctx, [-R * 0.06, y * R, R * 0.06, y * R + R * 0.03], c.white, R * 0.025, 0.85);
    seg(ctx, [R * 0.06, -R * 0.5, R * 0.03, -R * 0.47], c.woodD, R * 0.02);
  }
}

// --- Knight: heater body, tabard, great helm, crested shield, longsword --------
function knightBody(ctx: C, R: number, d: Detail, c: Paint, mastered: boolean, inBody: (f: () => void) => void): void {
  const portrait = d >= Detail.Portrait;
  inBody(() => {
    if (portrait) {
      modelling(ctx, R, c);
      // Mail at the shoulders.
      ctx.save();
      ctx.globalAlpha *= 0.6;
      ctx.strokeStyle = c.edge;
      ctx.lineWidth = R * 0.02;
      ctx.beginPath();
      for (const y of [-0.66, -0.56]) for (let x = -0.72; x < 0.72; x += 0.12) {
        if (Math.abs(x + 0.06) < 0.3) continue;
        ctx.moveTo(x * R, y * R);
        ctx.quadraticCurveTo((x + 0.06) * R, (y + 0.07) * R, (x + 0.12) * R, y * R);
      }
      ctx.stroke();
      ctx.restore();
    }
    // A tabard down the middle, edged in gold.
    rect(ctx, -R * 0.22, -R, R * 0.44, R * 2, c.light);
    seg(ctx, [-R * 0.22, -R, -R * 0.22, R], c.gold, R * 0.035);
    seg(ctx, [R * 0.22, -R, R * 0.22, R], c.gold, R * 0.035);
    belt(ctx, R, R * 0.38, c);
    if (mastered) seg(ctx, [-R, R * 0.58, R, R * 0.58], c.gold, R * 0.04);
  });
  if (portrait) {
    // The order's emblem on the tabard.
    ctx.beginPath();
    ctx.moveTo(0, R * 0.56);
    ctx.lineTo(R * 0.06, R * 0.66);
    ctx.lineTo(0, R * 0.76);
    ctx.lineTo(-R * 0.06, R * 0.66);
    ctx.closePath();
    ctx.fillStyle = c.gold;
    ctx.fill();
    for (const i of [-1, 1]) dot(ctx, i * R * 0.09, R * 0.64, R * 0.03, c.gold);
  }
}
function knightShield(ctx: C, R: number, d: Detail, c: Paint): void {
  const sw = R * 0.32, sh = R * 0.56;
  dot(ctx, 0, -sh * 0.22, R * 0.07, c.gold, c.goldD, R * 0.02);
  if (d >= Detail.Portrait) {
    alpha(ctx, 0.18, () => rect(ctx, 0, -sh, sw, sh * 1.9, c.dark));
    seg(ctx, [-sw * 0.8, -sh * 0.9, sw * 0.8, -sh * 0.9], c.white, R * 0.03, 0.8);
    dot(ctx, -R * 0.02, -sh * 0.26, R * 0.025, c.white);
    seg(ctx, [-sw * 0.6, sh * 0.2, -sw * 0.35, sh * 0.38], c.dark, R * 0.02);
  }
}
function knightSword(ctx: C, R: number, d: Detail, c: Paint): void {
  if (d < Detail.Portrait) return;
  seg(ctx, [0, -R * 0.05, 0, -R * 1.0], c.white, R * 0.03);
  for (const y of [0.06, 0.13, 0.2]) seg(ctx, [-R * 0.05, y * R, R * 0.05, y * R], c.woodD, R * 0.02);
  dot(ctx, 0, R * 0.32, R * 0.06, c.gold, c.goldD, R * 0.02);
  dot(ctx, 0, -R * 0.025, R * 0.04, c.gem);
}
function knightHelm(ctx: C, R: number, d: Detail, c: Paint): void {
  // Breaths under the visor.
  for (const i of [-1, 1]) for (const k of [0, 1, 2]) dot(ctx, i * R * (0.12 + k * 0.08), R * 0.13, R * 0.022, c.ink);
  if (d >= Detail.Portrait) {
    seg(ctx, [-R * 0.38, -R * 0.1, -R * 0.12, -R * 0.24], c.white, R * 0.045, 0.9);
    alpha(ctx, 0.4, () => rect(ctx, R * 0.28, -R * 0.16, R * 0.22, R * 0.38, c.steelD));
    for (const i of [-1, 1]) dot(ctx, i * R * 0.43, R * 0.16, R * 0.03, c.steelD);
  }
}

// --- Sentinel: a stone pillar with battlements, spiked round shield ------------
function sentinelBody(ctx: C, R: number, d: Detail, c: Paint, mastered: boolean, inBody: (f: () => void) => void): void {
  const portrait = d >= Detail.Portrait;
  inBody(() => {
    if (portrait) modelling(ctx, R, c);
    // Stone courses with staggered joints.
    ctx.save();
    ctx.globalAlpha *= 0.45;
    ctx.strokeStyle = c.dark;
    ctx.lineWidth = R * 0.03;
    ctx.beginPath();
    let row = 0;
    for (let y = -0.32; y < 0.95; y += 0.3, row++) {
      ctx.moveTo(-R, y * R);
      ctx.lineTo(R, y * R);
      for (let x = row % 2 ? -0.54 : -0.36; x < 0.72; x += 0.36) {
        ctx.moveTo(x * R, y * R);
        ctx.lineTo(x * R, (y + 0.3) * R);
      }
    }
    ctx.stroke();
    ctx.restore();
    // A lintel under the battlements.
    rect(ctx, -R, -R * 0.72, R * 2, R * 0.12, c.steel);
    seg(ctx, [-R, -R * 0.6, R, -R * 0.6], mastered ? c.gold : c.steelD, R * (mastered ? 0.05 : 0.03));
    if (portrait) {
      for (let y = -0.3; y < 0.9; y += 0.3) seg(ctx, [-R * 0.66, (y + 0.03) * R, -R * 0.42, (y + 0.03) * R], c.white, R * 0.02, 0.5);
      seg(ctx, [R * 0.38, R * 0.32, R * 0.3, R * 0.44, R * 0.4, R * 0.52, R * 0.33, R * 0.66], c.dark, R * 0.025, 0.8);
      for (const [x, y] of [[-0.55, 0.82], [-0.45, 0.86], [0.5, 0.8]]) alpha(ctx, 0.75, () => dot(ctx, x * R, y * R, R * 0.05, "#5f9a4a"));
    }
  });
}
function sentinelShield(ctx: C, R: number, d: Detail, c: Paint): void {
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.26, 0, Math.PI * 2);
  ctx.strokeStyle = c.steelD;
  ctx.lineWidth = R * 0.025;
  ctx.stroke();
  dot(ctx, 0, 0, R * 0.12, c.gold, c.goldD, R * 0.025);
  if (d >= Detail.Portrait) {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      dot(ctx, Math.cos(a) * R * 0.3, Math.sin(a) * R * 0.3, R * 0.022, c.steelD);
    }
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.31, Math.PI * 1.1, Math.PI * 1.45);
    ctx.strokeStyle = c.white;
    ctx.lineWidth = R * 0.035;
    ctx.stroke();
    dot(ctx, -R * 0.03, -R * 0.04, R * 0.03, c.white);
    seg(ctx, [R * 0.08, R * 0.16, R * 0.16, R * 0.22], c.steelD, R * 0.02);
  }
}

function guardBody(ctx: C, R: number, d: Detail, c: Paint, mastered: boolean): void {
  design(ctx, R, 0.82, () => {
    const portrait = d >= Detail.Portrait;
    if (portrait) {
      // Lit left, shaded right, a strip of mail above the belt.
      fill(ctx, "M-31 -20V-5Q-25 8 -27 16H-31Z", c.light);
      fill(ctx, "M31 -20V24Q31 31 23 31H10Q24 22 24 -10Z", c.mid);
      ctx.save();
      ctx.globalAlpha *= 0.55;
      ctx.strokeStyle = c.edge;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (const y of [7, 11]) for (let x = -22; x <= 18; x += 5) {
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 2.5, y + 3, x + 5, y);
      }
      ctx.stroke();
      ctx.restore();
    } else {
      fill(ctx, "M-32 18H32V24Q32 32 24 32H-24Q-32 32 -32 24Z", c.mid);
    }
    // Belt and buckle.
    fill(ctx, "M-33 17h66v7h-66Z", c.wood);
    fill(ctx, "M-4 15.5h8q2 0 2 2v6q0 2 -2 2h-8q-2 0 -2 -2v-6q0 -2 2 -2Z", c.gold, c.goldD, 1);
    if (portrait) line(ctx, "M-31 25h24M8 25h23", c.dark, 1.2);
    // Helmet with a nose guard.
    fill(ctx, "M-35 -13V-25Q-35 -37 -23 -37H23Q35 -37 35 -25V-13Z", c.steel, mastered ? c.gold : c.steelD, mastered ? 2.6 : 2);
    if (mastered) line(ctx, "M-35 -14H35", c.gold, 2.4);
    fill(ctx, "M-3.5 -37H3.5V-5L0 -1L-3.5 -5Z", c.steel, c.steelD, 1.5);
    if (portrait) {
      line(ctx, "M-30 -27Q-29 -33 -21 -33H-9", c.white, 2.5);
      alpha(ctx, 0.45, () => fill(ctx, "M35 -16V-25Q35 -36 24 -37Q29 -28 28 -14Z", c.steelD));
      for (const x of [-29, -20, -11, 11, 20, 29]) dot(ctx, x, -17, 1.5, c.steelD);
      line(ctx, "M14 -31l6 5M18 -32l3 3", c.steelD, 1.2);
      // Pauldron on the sword shoulder.
      fill(ctx, "M24 -2Q38 -6 42 6Q36 12 25 9Z", c.steel, c.steelD, 1.5);
      line(ctx, "M29 0Q36 -1 39 5", c.white, 1.3);
    }
  });
}

/** The Guard's shield, in the shield's own transform (its half-width is 0.3R). */
function guardShield(ctx: C, R: number, d: Detail, c: Paint): void {
  if (d < Detail.Card) return;
  ctx.save();
  const k = (R * 0.3) / 13;
  ctx.scale(k, k);
  // The crest: a cross in the side's colour, a gold boss.
  line(ctx, "M0 -17V23M-11 -2H11", c.fill, 5);
  dot(ctx, 0, -2, 4.5, c.gold, c.goldD, 1);
  if (d >= Detail.Portrait) {
    alpha(ctx, 0.18, () => fill(ctx, "M0 -17V24Q10 19 11 4V-17Z", c.dark));
    line(ctx, "M-10 -16H10", c.white, 1.5, 0.8);
    for (const [x, y] of [[-9.5, -14], [9.5, -14], [-9.5, 7], [9.5, 7], [0, 21]]) dot(ctx, x, y, 1.3, c.dark);
    line(ctx, "M3 8l5 5M5 -12l4 4", c.dark, 1.2);
  }
  ctx.restore();
}

/** The Guard's sword, in the sword's transform (blade 0.95R up from the grip). */
function guardSword(ctx: C, R: number, d: Detail, c: Paint): void {
  if (d < Detail.Portrait) return;
  ctx.save();
  const k = (R * 0.95) / 40;
  ctx.scale(k, k);
  line(ctx, "M0 -3V-33", c.white, 1.3);
  line(ctx, "M-2 4h4M-2 7h4M-2 10h4", c.woodD, 1);
  dot(ctx, 0, 13, 2.6, c.gold, c.goldD, 1);
  dot(ctx, 0, -1, 1.6, c.gem);
  fill(ctx, "M3.5 -22l-1.6 1.5l1.6 1.5Z", c.steelD);
  // The hand on the grip.
  dot(ctx, 0, 6, 5, c.edge, c.dark, 1.5);
  ctx.restore();
}
