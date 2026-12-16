import { hexToRgb, shades } from "./color";
import { draw3D, is3D, type Design3D } from "./ants3d";
import { PICKUP_TIME, type Ant } from "./sim";

// The ants. Five designs are true 3D models (see ants3d.ts); the other six are
// drawn here (Classic plus five), each with its own body, gait and
// pick-up move. Everything is in an ant-local frame where forward is -y and
// lengths are fractions of the ant's size `s`; light always comes from the
// screen's top-left whichever way the ant faces.
//
// Cost matters (70+ ants at 60 fps on a phone): shaded body parts are cached
// sprites ("layers"), and only the moving bits (legs, jaws, wings, key) are
// drawn live. Layers can be shifted or squashed per frame for free.

export const ANT_DESIGNS = [
  { id: "balloon", name: "Balloon", swatch: "#e8433f" },
  { id: "gummy", name: "Gummy", swatch: "#3fae49" },
  { id: "liquid", name: "Liquid", swatch: "#3a8fd8" },
  { id: "blocky", name: "Blocky", swatch: "#f0a020" },
  { id: "walker", name: "Walker", swatch: "#8a5bd6" },
  { id: "classic", name: "Classic", swatch: "#3a8fd8" },
  { id: "soldier", name: "Soldier", swatch: "#d8483a" },
  { id: "flyer", name: "Flyer", swatch: "#8a5bd6" },
  { id: "honeypot", name: "Honeypot", swatch: "#f0a020" },
  { id: "clockwork", name: "Clockwork", swatch: "#2fa58e" },
  { id: "miner", name: "Miner", swatch: "#5a9e3a" },
] as const;
export type AntDesign = (typeof ANT_DESIGNS)[number]["id"];

const TAU = Math.PI * 2;
type Ctx = CanvasRenderingContext2D;
type XY = readonly [number, number];

/** A drawing frame: ant-local (lx, ly) in units of `s` to canvas coordinates. */
interface Frame {
  ctx: Ctx;
  x: number;
  y: number;
  s: number;
  th: number;
  cos: number;
  sin: number;
  hex: string;
}
const fx = (f: Frame, lx: number, ly: number) => f.x + (lx * f.cos - ly * f.sin) * f.s;
const fy = (f: Frame, lx: number, ly: number) => f.y + (lx * f.sin + ly * f.cos) * f.s;

// ---------- shaded parts (used when making sprites) ----------

function bodyGradient(ctx: Ctx, hex: string, r: number): CanvasGradient {
  const sh = shades(hex);
  const gr = ctx.createRadialGradient(-r * 0.4, -r * 0.45, r * 0.05, -r * 0.1, -r * 0.1, r * 1.25);
  gr.addColorStop(0, sh.light);
  gr.addColorStop(0.35, hex);
  gr.addColorStop(0.8, sh.dark);
  gr.addColorStop(1, sh.ink);
  return gr;
}

/** A lit ellipsoid with a dark rim; `glint` adds the specular spot. */
function ball(f: Frame, lx: number, ly: number, rx: number, ry: number, glint = true, hex = f.hex) {
  const { ctx, s, th } = f;
  const cx = fx(f, lx, ly), cy = fy(f, lx, ly);
  ctx.fillStyle = shades(hex).ink;
  ctx.beginPath();
  ctx.ellipse(cx, cy, (rx + 0.025) * s, (ry + 0.025) * s, th, 0, TAU);
  ctx.fill();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = bodyGradient(ctx, hex, Math.max(rx, ry) * s);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * s, ry * s, th, 0, TAU);
  ctx.fill();
  ctx.restore();
  if (!glint) return;
  const m = Math.min(rx, ry) * s;
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath();
  ctx.ellipse(cx - rx * s * 0.38, cy - ry * s * 0.42, m * 0.3, m * 0.17, -0.6, 0, TAU);
  ctx.fill();
}

function trace(f: Frame, pts: readonly XY[]) {
  pts.forEach(([x, y], i) => (i ? f.ctx.lineTo(fx(f, x, y), fy(f, x, y)) : f.ctx.moveTo(fx(f, x, y), fy(f, x, y))));
}

function line(f: Frame, pts: readonly XY[], w: number, col: string) {
  const { ctx } = f;
  ctx.strokeStyle = col;
  ctx.lineWidth = w * f.s;
  ctx.beginPath();
  trace(f, pts);
  ctx.stroke();
}

/** Filled shape, rounded by its own stroke, with a dark rim. */
function plate(f: Frame, pts: readonly XY[], fill: string, rim: string, round = 0.05) {
  const { ctx } = f;
  ctx.lineJoin = "round";
  for (const [w, col] of [[round + 0.05, rim], [round, fill]] as const) {
    ctx.beginPath();
    trace(f, pts);
    ctx.closePath();
    ctx.lineWidth = w * f.s;
    ctx.strokeStyle = col;
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.fill();
  }
}

/** Curved band across a body part, `w` wide and bowing backwards. */
function band(f: Frame, ly: number, half: number, w: number, col: string, bow = 0.05) {
  const { ctx } = f;
  ctx.strokeStyle = col;
  ctx.lineWidth = w * f.s;
  ctx.beginPath();
  ctx.moveTo(fx(f, -half, ly), fy(f, -half, ly));
  ctx.quadraticCurveTo(fx(f, 0, ly + bow), fy(f, 0, ly + bow), fx(f, half, ly), fy(f, half, ly));
  ctx.stroke();
}

function dot(f: Frame, lx: number, ly: number, r: number, col: string) {
  f.ctx.fillStyle = col;
  f.ctx.beginPath();
  f.ctx.arc(fx(f, lx, ly), fy(f, lx, ly), r * f.s, 0, TAU);
  f.ctx.fill();
}

function eyes(f: Frame, lx: number, ly: number, r: number) {
  for (const side of [-1, 1]) {
    dot(f, side * lx, ly, r, "#16131b");
    f.ctx.fillStyle = "#ffffff";
    f.ctx.beginPath();
    f.ctx.arc(fx(f, side * lx, ly) - f.s * 0.02, fy(f, side * lx, ly) - f.s * 0.025, r * f.s * 0.37, 0, TAU);
    f.ctx.fill();
  }
}

function antennae(f: Frame, base: XY, mid: XY, tip: XY) {
  const ink = shades(f.hex).ink;
  f.ctx.lineCap = "round";
  f.ctx.lineJoin = "round";
  for (const side of [-1, 1]) {
    line(f, [[side * base[0], base[1]], [side * mid[0], mid[1]], [side * tip[0], tip[1]]], 0.05, ink);
    dot(f, side * tip[0], tip[1], 0.04, ink);
  }
}

// ---------- sprite layers ----------

const BRASS = "#e2b24a";
const HAT = "#ffc93c";

/** Static parts of each design, back to front. Drawn once per colour and facing. */
const LAYERS: Record<string, (f: Frame) => void> = {
  classic(f) {
    const sh = shades(f.hex);
    ball(f, 0, 0.34, 0.2, 0.26);
    ball(f, 0, 0.11, 0.06, 0.06, false);
    ball(f, 0, -0.04, 0.13, 0.16);
    ball(f, 0, -0.33, 0.18, 0.17);
    band(f, 0.3, 0.17, 0.03, sh.dark);
    band(f, 0.42, 0.17, 0.03, sh.dark);
    antennae(f, [0.06, -0.44], [0.2, -0.58], [0.15, -0.76]);
    eyes(f, 0.09, -0.4, 0.065);
  },

  // Soldier: armoured, pointed abdomen, spined shoulders, an outsized head.
  "soldier:rear"(f) {
    const sh = shades(f.hex);
    plate(f, [[0, 0.62], [-0.06, 0.5], [0.06, 0.5]], sh.ink, sh.ink, 0.02);
    ball(f, 0, 0.35, 0.2, 0.23);
    for (const y of [0.24, 0.35, 0.46]) band(f, y, 0.2 - Math.abs(y - 0.33) * 0.35, 0.055, sh.ink, 0.07);
    for (const y of [0.225, 0.335, 0.445]) band(f, y, 0.14 - Math.abs(y - 0.33) * 0.3, 0.022, sh.light, 0.07);
    ball(f, 0, 0.12, 0.07, 0.06, false);
    for (const side of [-1, 1]) plate(f, [[side * 0.1, -0.06], [side * 0.27, 0.06], [side * 0.11, 0.05]], sh.dark, sh.ink, 0.02);
    ball(f, 0, -0.03, 0.15, 0.15);
    band(f, -0.03, 0.12, 0.03, sh.ink, 0.04);
  },
  "soldier:head"(f) {
    const sh = shades(f.hex);
    antennae(f, [0.14, -0.4], [0.32, -0.46], [0.36, -0.6]);
    ball(f, 0, -0.34, 0.26, 0.2);
    // brow ridge and centre crest
    line(f, [[0, -0.2], [0, -0.4]], 0.035, sh.ink);
    eyes(f, 0.15, -0.41, 0.055);
    for (const side of [-1, 1]) line(f, [[side * 0.07, -0.43], [side * 0.22, -0.48]], 0.045, sh.ink);
  },

  // Flyer: slim and striped, with big eyes. Wings are live.
  flyer(f) {
    const sh = shades(f.hex);
    ball(f, 0, 0.37, 0.135, 0.31);
    for (const [y, w] of [[0.22, 0.12], [0.35, 0.13], [0.48, 0.11]]) band(f, y, w, 0.055, "rgba(255,255,255,0.62)", 0.05);
    ball(f, 0, -0.02, 0.15, 0.15);
    ball(f, 0, -0.31, 0.16, 0.14);
    antennae(f, [0.05, -0.42], [0.12, -0.6], [0.26, -0.7]);
    for (const side of [-1, 1]) dot(f, side * 0.11, -0.34, 0.095, sh.ink);
    eyes(f, 0.11, -0.345, 0.08);
  },

  // Honeypot: small up front, towing a huge glossy honey bubble.
  "honeypot:rear"(f) {
    const sh = shades(f.hex);
    const [r, g, b] = hexToRgb(f.hex);
    const R = 0.34;
    const { ctx, s } = f;
    const cx = fx(f, 0, 0.4), cy = fy(f, 0, 0.4);
    ctx.fillStyle = sh.ink;
    ctx.beginPath();
    ctx.arc(cx, cy, (R + 0.025) * s, 0, TAU);
    ctx.fill();
    // Lit from behind: pale lower right, deep upper left, like a full drop.
    const gr = ctx.createRadialGradient(cx + R * s * 0.35, cy + R * s * 0.4, R * s * 0.05, cx, cy, R * s);
    gr.addColorStop(0, sh.light);
    gr.addColorStop(0.45, f.hex);
    gr.addColorStop(1, sh.dark);
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(cx, cy, R * s, 0, TAU);
    ctx.fill();
    // small plates stretched apart over the bubble
    for (const [y, w] of [[0.18, 0.11], [0.34, 0.14], [0.52, 0.1]]) band(f, y, w, 0.06, sh.ink, 0.05);
    // window glint and rim light
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.ellipse(cx - R * s * 0.42, cy - R * s * 0.48, R * s * 0.24, R * s * 0.14, -0.7, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = `rgba(${Math.min(255, r + 130)},${Math.min(255, g + 130)},${Math.min(255, b + 130)},0.7)`;
    ctx.lineWidth = s * 0.035;
    ctx.beginPath();
    ctx.arc(cx, cy, R * s * 0.8, 0.15, 1.35);
    ctx.stroke();
  },
  "honeypot:front"(f) {
    ball(f, 0, -0.06, 0.1, 0.12);
    ball(f, 0, -0.31, 0.16, 0.15);
    antennae(f, [0.05, -0.42], [0.2, -0.5], [0.24, -0.66]);
    eyes(f, 0.08, -0.37, 0.062);
  },

  // Clockwork: tin plates, brass seams and rivets. The key is live.
  clockwork(f) {
    const sh = shades(f.hex);
    const box = (y0: number, y1: number, w0: number, w1: number) => {
      plate(f, [[-w0, y0], [w0, y0], [w1, y1], [-w1, y1]], f.hex, sh.ink, 0.06);
      // sheen along whichever long side faces the light
      const lit = f.cos + f.sin > 0 ? -1 : 1;
      line(f, [[lit * w0 * 0.72, y0 + 0.02], [lit * w1 * 0.72, y1 - 0.02]], 0.045, sh.light);
      line(f, [[-lit * w0 * 0.85, y0], [-lit * w1 * 0.85, y1]], 0.04, sh.dark);
    };
    f.ctx.lineCap = "round";
    line(f, [[0, -0.2], [0, 0.2]], 0.13, sh.ink);
    line(f, [[0, -0.2], [0, 0.2]], 0.07, BRASS);
    box(0.2, 0.55, 0.19, 0.13);
    line(f, [[-0.17, 0.44], [0.17, 0.44]], 0.045, BRASS);
    box(-0.1, 0.08, 0.12, 0.12);
    box(-0.45, -0.24, 0.13, 0.17);
    line(f, [[-0.19, -0.23], [0.19, -0.23]], 0.04, BRASS);
    for (const side of [-1, 1]) {
      dot(f, side * 0.13, 0.22, 0.025, BRASS);
      dot(f, side * 0.08, -0.01, 0.025, BRASS);
      // lamp eyes
      dot(f, side * 0.1, -0.4, 0.08, sh.ink);
      dot(f, side * 0.1, -0.4, 0.055, "#fff2b0");
      dot(f, side * 0.1, -0.41, 0.024, "#16131b");
    }
    line(f, [[0, -0.36], [0, -0.28]], 0.03, sh.ink);
  },

  // Miner: hard hat with a lamp, and a pick strapped across the back.
  "miner:rear"(f) {
    const sh = shades(f.hex);
    ball(f, 0, 0.33, 0.2, 0.24);
    band(f, 0.3, 0.17, 0.03, sh.dark);
    band(f, 0.41, 0.17, 0.03, sh.dark);
    ball(f, 0, 0.1, 0.06, 0.06, false);
    ball(f, 0, -0.04, 0.14, 0.16);
    f.ctx.lineCap = "round";
    line(f, [[-0.2, 0.36], [0.15, -0.08]], 0.085, "#4a2c16");
    line(f, [[-0.2, 0.36], [0.15, -0.08]], 0.045, "#b9783c");
    const head: XY[] = [[-0.04, -0.13], [0.15, -0.08], [0.25, 0.1]];
    line(f, head, 0.1, "#3c4250");
    line(f, head, 0.05, "#c3cad6");
  },
  "miner:head"(f) {
    antennae(f, [0.12, -0.38], [0.28, -0.46], [0.28, -0.6]);
    ball(f, 0, -0.34, 0.18, 0.17, false);
    // hat: brim, dome, ridge, lamp
    const ink = shades(HAT).ink;
    ball(f, 0, -0.29, 0.21, 0.16, false, HAT);
    ball(f, 0, -0.27, 0.155, 0.135, true, HAT);
    line(f, [[0, -0.17], [0, -0.36]], 0.035, ink);
    dot(f, 0, -0.41, 0.065, ink);
    dot(f, 0, -0.41, 0.042, "#ffffff");
    eyes(f, 0.12, -0.45, 0.06);
  },
};

// One sprite per layer, colour, facing (36 steps of 10°) and pixel density.
// Ants mostly face four ways, so few get made.
const SPRITE_DIRS = 36;
const SPRITE_SPAN = 2; // sprite width in ant sizes
const spriteCache = new Map<string, HTMLCanvasElement>();

/** Draw a cached layer, shifted by (dx, dy) in ant units and squashed on screen. */
function layer(f: Frame, name: string, px: number, dx = 0, dy = 0, kx = 1, ky = 1) {
  const step = TAU / SPRITE_DIRS;
  const dir = ((Math.round(f.th / step) % SPRITE_DIRS) + SPRITE_DIRS) % SPRITE_DIRS;
  const key = `${name}|${f.hex}|${dir}|${f.s}|${px.toFixed(2)}`;
  let c = spriteCache.get(key);
  if (!c) {
    if (spriteCache.size > 900) spriteCache.clear();
    c = document.createElement("canvas");
    const d = Math.ceil(f.s * SPRITE_SPAN * px);
    c.width = d;
    c.height = d;
    const ctx = c.getContext("2d")!;
    ctx.setTransform(px, 0, 0, px, d / 2, d / 2);
    const th = dir * step;
    LAYERS[name]({ ctx, x: 0, y: 0, s: f.s, th, cos: Math.cos(th), sin: Math.sin(th), hex: f.hex });
    spriteCache.set(key, c);
  }
  const w = (c.width / px) * kx, h = (c.height / px) * ky;
  f.ctx.drawImage(c, fx(f, dx, dy) - w / 2, fy(f, dx, dy) - h / 2, w, h);
}

// ---------- live parts ----------

/** A small cube seen from above at an angle: top, front and side faces. */
function drawCube(ctx: Ctx, x: number, y: number, s: number, hex: string) {
  const sh = shades(hex);
  const d = s * 0.32;
  ctx.lineJoin = "round";
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = sh.ink;
  ctx.fillStyle = sh.dark;
  ctx.beginPath();
  ctx.rect(x - s / 2, y - s / 2 + d, s, s - d);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = sh.ink;
  ctx.beginPath();
  ctx.moveTo(x + s / 2, y - s / 2 + d);
  ctx.lineTo(x + s / 2 + d * 0.8, y - s / 2);
  ctx.lineTo(x + s / 2 + d * 0.8, y + s / 2 - d);
  ctx.lineTo(x + s / 2, y + s / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = hex;
  ctx.beginPath();
  ctx.moveTo(x - s / 2, y - s / 2 + d);
  ctx.lineTo(x - s / 2 + d * 0.8, y - s / 2);
  ctx.lineTo(x + s / 2 + d * 0.8, y - s / 2);
  ctx.lineTo(x + s / 2, y - s / 2 + d);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = sh.light;
  ctx.fillRect(x - s / 2 + 2, y - s / 2 + d + 1.5, s * 0.5, 1.6);
}

interface LegStyle {
  /** Outline and fill widths. */
  w: XY;
  /** How far knees and feet reach sideways. */
  knee: number;
  foot: number;
  /** Swing of the feet, forwards and back. */
  swing: number;
  /** Hips' centre, and how far the feet splay front to back. */
  hip: number;
  splay: number;
  col?: string;
}
const LEGS: LegStyle = { w: [0.11, 0.05], knee: 0.3, foot: 0.46, swing: 0.09, hip: 0.02, splay: 0.28 };

/** Six legs in a tripod gait; feet reach down to the ground, `lift` below the body. */
function legs(f: Frame, gait: number, lift: number, st: LegStyle = LEGS) {
  const { ctx, s } = f;
  const sh = shades(f.hex);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [w, col] of [[st.w[0], sh.ink], [st.w[1], st.col ?? sh.dark]] as const) {
    ctx.lineWidth = w * s;
    ctx.strokeStyle = col;
    ctx.beginPath();
    for (const side of [-1, 1]) for (let k = -1; k <= 1; k++) {
      const ph = Math.sin(gait + (k === 0 ? Math.PI : 0) + (side > 0 ? Math.PI : 0));
      const hy = st.hip + k * 0.08;
      const kx = side * st.knee, ky = hy + k * 0.1 - 0.08 + ph * st.swing * 0.55;
      const ex = side * st.foot, ey = hy + k * st.splay + ph * st.swing;
      ctx.moveTo(fx(f, side * 0.07, hy), fy(f, side * 0.07, hy));
      ctx.lineTo(fx(f, kx, ky), fy(f, kx, ky) - lift * s * 0.4);
      ctx.lineTo(fx(f, ex, ey), fy(f, ex, ey) + lift * s);
    }
    ctx.stroke();
  }
}

function shadow(f: Frame, rx: number, ry: number, off: number, alpha = 0.26) {
  const { ctx, s } = f;
  ctx.fillStyle = `rgba(70,35,10,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(f.x + s * off, f.y + s * (off + 0.04), s * rx, s * ry, f.th, 0, TAU);
  ctx.fill();
}

/** Two curved mandibles through [base, bend, tip] points for the right-hand side. */
function jaws(f: Frame, pts: readonly [XY, XY, XY], w: XY, fill: string) {
  const { ctx, s } = f;
  const [[x0, y0], [x1, y1], [x2, y2]] = pts;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [lw, col] of [[w[0], shades(f.hex).ink], [w[1], fill]] as const) {
    ctx.lineWidth = lw * s;
    ctx.strokeStyle = col;
    ctx.beginPath();
    for (const side of [-1, 1]) {
      ctx.moveTo(fx(f, side * x0, y0), fy(f, side * x0, y0));
      ctx.quadraticCurveTo(fx(f, side * x1, y1), fy(f, side * x1, y1), fx(f, side * x2, y2), fy(f, side * x2, y2));
    }
    ctx.stroke();
  }
}

const CUBE = 0.4;
const OPEN: readonly [XY, XY, XY] = [[0.08, -0.47], [0.25, -0.56], [0.17, -0.78]];
const SHUT: readonly [XY, XY, XY] = [[0.07, -0.47], [0.13, -0.6], [0.03, -0.64]];
const blend = (a: readonly [XY, XY, XY], b: readonly [XY, XY, XY], k: number) =>
  a.map(([x, y], i) => [x + (b[i][0] - x) * k, y + (b[i][1] - y) * k] as const) as unknown as readonly [XY, XY, XY];

/** The carried cube, held out in front of the head (never over it). */
function cargo(f: Frame, lift: number, bob: number) {
  const { ctx, s } = f;
  const b = CUBE * s;
  const ly = -0.5 - CUBE / 2;
  const cx = fx(f, 0, ly), cy = fy(f, 0, ly) + bob;
  ctx.fillStyle = "rgba(70,35,10,0.24)";
  ctx.fillRect(cx - b / 2 + s * 0.08, cy + lift * s + s * 0.02, b, b * 0.7);
  drawCube(ctx, cx, cy, b, f.hex);
}

// ---------- designs ----------

interface Pose {
  /** Seconds, offset per ant so they don't move in step. */
  t: number;
  /** Leg phase; frozen while picking up. */
  gait: number;
  /** 0 walking, else how far through the pick-up it is (0–1). */
  pick: number;
  carrying: boolean;
  /** 0 with Reduce Motion on (legs still walk), else 1. */
  fun: number;
  px: number;
}

/** Each draws a whole ant; `g` is on the ground, and lifted() raises the body. */
const lifted = (g: Frame, lift: number): Frame => ({ ...g, y: g.y - lift * g.s });

const DRAW: Record<Exclude<AntDesign, Design3D>, (g: Frame, p: Pose) => void> = {
  classic(g, p) {
    const f = lifted(g, 0.12);
    shadow(g, 0.24, 0.5, 0.12);
    legs(f, p.gait, 0.12);
    layer(f, "classic", p.px);
    if (p.carrying) cargo(f, 0.12, Math.sin(p.gait) * 0.4);
    jaws(f, p.carrying ? OPEN : blend(SHUT, OPEN, Math.sin(p.pick * Math.PI)), [0.085, 0.04], shades(f.hex).dark);
  },

  // Marches: the body stamps forward on every step, the head swings, and the
  // big jaws snap open and shut until they have something to hold.
  soldier(g, p) {
    const stomp = Math.abs(Math.sin(p.gait)) * 0.05 * p.fun;
    const sway = Math.sin(p.gait) * 0.03 * p.fun;
    const f = lifted(g, 0.13 + stomp);
    shadow(g, 0.28, 0.52, 0.13);
    legs(f, p.gait, 0.13 + stomp, { ...LEGS, w: [0.15, 0.085], knee: 0.34, foot: 0.5, swing: 0.12 });
    layer(f, "soldier:rear", p.px, -sway * 0.6, 0);
    const lunge = Math.sin(p.pick * Math.PI) * 0.07 * p.fun;
    const h: Frame = { ...f, x: fx(f, sway, -lunge), y: fy(f, sway, -lunge) };
    if (p.carrying) cargo(h, 0.13, 0);
    layer(h, "soldier:head", p.px);
    const wide = [[0.16, -0.46], [0.38, -0.6], [0.24, -0.86]] as const;
    const shut = [[0.15, -0.46], [0.27, -0.68], [0.02, -0.76]] as const;
    const grip = [[0.16, -0.46], [0.34, -0.62], [0.17, -0.84]] as const;
    // Snaps shut fast, opens slowly.
    const cyc = (p.t * 1.6) % 1;
    const open = p.pick ? 1 - p.pick : p.fun ? (cyc < 0.15 ? 1 - cyc / 0.15 : (cyc - 0.15) / 0.85) : 0.6;
    jaws(h, p.carrying ? grip : blend(shut, wide, open), [0.12, 0.065], shades(f.hex).light);
  },

  // Hovers: wings blur, the body bobs well clear of its shadow, legs dangle.
  // Dips down to take a block.
  flyer(g, p) {
    const dip = Math.sin(p.pick * Math.PI) * 0.22;
    const lift = 0.36 + (Math.sin(p.t * 5) * 0.05 - dip) * p.fun;
    const f = lifted(g, lift);
    shadow(g, 0.2 - lift * 0.1, 0.42 - lift * 0.1, 0.1 + lift * 0.3, 0.2);
    legs(f, p.t * 4, 0.06, { w: [0.08, 0.035], knee: 0.19, foot: 0.25, swing: 0.05, hip: 0.05, splay: 0.26 });
    if (p.carrying) cargo(f, lift, 0);
    layer(f, "flyer", p.px);
    const beat = p.fun ? Math.sin(p.t * 52) : 0.3;
    const { ctx, s } = f;
    ctx.lineWidth = 0.03 * s;
    ctx.strokeStyle = "rgba(60,50,80,0.6)";
    for (const side of [-1, 1]) for (const [len, w, rest] of [[0.36, 0.12, 0.35], [0.26, 0.09, 1.0]]) {
      // Angle back from straight out sideways.
      const ang = rest + beat * 0.32;
      const ox = side * (0.07 + Math.cos(ang) * len * 0.95), oy = -0.06 + Math.sin(ang) * len * 0.95;
      ctx.fillStyle = "rgba(255,255,255,0.62)";
      ctx.beginPath();
      ctx.ellipse(fx(f, ox, oy), fy(f, ox, oy), len * s, w * s, f.th + (side > 0 ? ang : Math.PI - ang), 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    jaws(f, p.carrying ? OPEN : blend(SHUT, OPEN, Math.sin(p.pick * Math.PI)), [0.07, 0.03], shades(f.hex).dark);
  },

  // Waddles on short legs; the honey bubble swings behind and wobbles like
  // jelly, hardest when it stops for a block.
  honeypot(g, p) {
    const swing = Math.sin(p.gait * 0.5) * 0.07 * p.fun;
    const jig = (p.pick ? Math.sin(p.pick * TAU * 1.5) * 0.13 * (1 - p.pick * 0.6) : Math.sin(p.gait) * 0.055) * p.fun;
    const f = lifted(g, 0.1);
    shadow({ ...g, x: fx(g, 0, 0.2), y: fy(g, 0, 0.2) }, 0.36, 0.5, 0.1);
    legs(f, p.gait, 0.1, { ...LEGS, knee: 0.24, foot: 0.36, swing: 0.08, hip: -0.06, splay: 0.22 });
    // Squash about the bubble's own centre, not the ant's.
    const cx = -f.sin * 0.4, cy = f.cos * 0.4; // bubble offset on screen, in ant units
    const b: Frame = { ...f, x: f.x - cx * jig * f.s, y: f.y + cy * jig * f.s };
    layer(b, "honeypot:rear", p.px, swing, 0, 1 + jig, 1 - jig);
    layer(f, "honeypot:front", p.px, -swing * 0.35, 0);
    const h: Frame = { ...f, x: fx(f, -swing * 0.35, 0.02), y: fy(f, -swing * 0.35, 0.02) };
    if (p.carrying) cargo(h, 0.1, 0);
    jaws(h, p.carrying ? OPEN : blend(SHUT, OPEN, Math.sin(p.pick * Math.PI)), [0.08, 0.04], shades(f.hex).dark);
  },

  // Ticks: legs and key move in quick steps with a rest between, the aerial
  // blinks, and the key whirs while it grabs a block.
  clockwork(g, p) {
    const tick = (v: number) => { const n = Math.floor(v), k = Math.min(1, (v - n) * 2.2); return n + k * k * (3 - 2 * k); };
    const gait = p.fun ? tick(p.gait / (Math.PI / 2)) * (Math.PI / 2) : p.gait;
    const f = lifted(g, 0.15);
    shadow(g, 0.24, 0.5, 0.14);
    legs(f, gait, 0.15, { ...LEGS, w: [0.1, 0.05], knee: 0.34, foot: 0.4, splay: 0.3, swing: 0.11, col: BRASS });
    // aerial
    const lit = !p.fun || (p.t * 2.2) % 1 < 0.45;
    f.ctx.lineCap = "round";
    line(f, [[0.06, -0.3], [0.27, -0.36]], 0.045, shades(f.hex).ink);
    layer(f, "clockwork", p.px);
    if (lit) dot(f, 0.29, -0.37, 0.1, "rgba(255,90,70,0.35)");
    dot(f, 0.29, -0.37, 0.055, lit ? "#ff5a46" : "#8d3a30");
    // wind-up key: two brass loops turning on the back
    const a = p.fun ? (p.pick ? p.t * 26 : tick(p.t * 4) * (Math.PI / 4)) : 0.6;
    const { ctx, s } = f;
    const kx = fx(f, 0, 0.31), ky = fy(f, 0, 0.31) - s * 0.06;
    for (const [w, col] of [[0.1, "#5e4312"], [0.05, BRASS]] as const) {
      ctx.lineWidth = w * s;
      ctx.strokeStyle = col;
      ctx.beginPath();
      for (const side of [0, Math.PI]) {
        const r = 0.085 * s, ox = Math.cos(a + side) * 0.125 * s, oy = Math.sin(a + side) * 0.125 * s;
        ctx.moveTo(kx + ox + r, ky + oy);
        ctx.arc(kx + ox, ky + oy, r, 0, TAU);
      }
      ctx.stroke();
    }
    if (p.carrying) cargo(f, 0.15, 0);
    // square pincers
    const k = p.carrying ? 1 : Math.sin(p.pick * Math.PI);
    const reach: XY[] = [[0.08, -0.47], [0.12 + 0.14 * k, -0.53], [0.12 + 0.14 * k, -0.64 - 0.12 * k], [0.05 + 0.13 * k, -0.68 - 0.12 * k]];
    ctx.lineJoin = "miter";
    for (const [w, col] of [[0.09, shades(f.hex).ink], [0.045, BRASS]] as const) {
      for (const side of [-1, 1]) line(f, reach.map(([x, y]) => [side * x, y] as const), w, col);
    }
  },

  // Trudges with a nodding lamp whose beam flickers ahead, and kicks up dust
  // digging a block out.
  miner(g, p) {
    const nod = Math.sin(p.gait * 0.5) * 0.04 * p.fun;
    const dig = Math.abs(Math.sin(p.pick * TAU)) * 0.1 * p.fun;
    const f = lifted(g, 0.12);
    const h: Frame = { ...f, x: fx(f, nod, -dig), y: fy(f, nod, -dig) };
    shadow(g, 0.25, 0.5, 0.12);
    // beam: two flat cones, so no gradient per ant
    const flick = p.fun ? 0.9 + Math.sin(p.t * 31) * 0.06 + Math.sin(p.t * 13) * 0.06 : 0.9;
    const aim = nod * 2;
    for (const [len, w, al] of [[0.95, 0.3, 0.2], [0.7, 0.17, 0.28]]) {
      f.ctx.fillStyle = `rgba(255,226,110,${al * flick})`;
      f.ctx.beginPath();
      trace(h, [[-0.04, -0.42], [aim - w, -0.42 - len], [aim, -0.48 - len], [aim + w, -0.42 - len], [0.04, -0.42]]);
      f.ctx.closePath();
      f.ctx.fill();
    }
    legs(f, p.gait, 0.12, { ...LEGS, w: [0.12, 0.06], foot: 0.43 });
    layer(f, "miner:rear", p.px, -nod * 0.5, 0);
    if (p.carrying) cargo(h, 0.12, 0);
    layer(h, "miner:head", p.px);
    jaws(h, p.carrying ? OPEN : blend(SHUT, OPEN, Math.sin(p.pick * Math.PI)), [0.085, 0.04], shades(f.hex).dark);
    if (p.pick && p.fun) {
      f.ctx.fillStyle = `rgba(196,160,118,${0.75 * (1 - p.pick)})`;
      for (const side of [-1, 0, 1]) {
        const ox = side * (0.16 + p.pick * 0.26), oy = -0.62 - (side ? 0 : p.pick * 0.2);
        f.ctx.beginPath();
        f.ctx.arc(fx(g, ox, oy), fy(g, ox, oy) - p.pick * 0.12 * f.s, (0.07 + p.pick * 0.1) * f.s, 0, TAU);
        f.ctx.fill();
      }
    }
  },
};

export type AntLook = Pick<Ant, "x" | "y" | "heading" | "carrying" | "wait" | "seed">;

/** 3D ants are foreshortened by the tilted view, so they're drawn a bit bigger. */
export const SIZE_3D = 1.2;
/** Steps per second (radians) for the heavier 3D walks. */
const GAIT_3D: Record<Design3D, number> = { balloon: 11, gummy: 10, liquid: 9.5, blocky: 11, walker: 8 };

/**
 * Draw one ant. `t` is game time in seconds, `size` its length in world units.
 * Returns false only if `canBake` is off and a 3D sprite isn't ready yet.
 */
export function drawAnt(ctx: Ctx, a: AntLook, hex: string, t: number, size: number, design: AntDesign, reduced: boolean, canBake = true): boolean {
  const th = a.heading + Math.PI / 2;
  const picking = a.wait > 0;
  const pick = picking ? Math.min(1, Math.max(0.001, 1 - a.wait / PICKUP_TIME)) : 0;
  const px = ctx.getTransform().a; // device pixels per world unit
  if (is3D(design)) {
    const pose = { x: a.x, y: a.y, heading: a.heading, gait: t * GAIT_3D[design] + a.seed, pick, carrying: a.carrying };
    if (draw3D(ctx, design, pose, hex, size * SIZE_3D, px, reduced, canBake)) return true;
    if (!canBake) return false;
    design = "classic"; // no WebGL here
  }
  DRAW[design](
    { ctx, x: a.x, y: a.y, s: size, th, cos: Math.cos(th), sin: Math.sin(th), hex },
    {
      t: t + a.seed,
      // Legs hold still while it picks up its block.
      gait: picking ? a.seed : t * 13 + a.seed,
      pick,
      carrying: a.carrying,
      fun: reduced ? 0 : 1,
      px,
    },
  );
  return true;
}
