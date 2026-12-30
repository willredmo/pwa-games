import type { Side } from "../engine/types";
import { clamp01, easeInCubic, easeInOutSine, easeOutCubic, lerp, prefersReducedMotion } from "./anim";
import { drawInk, type InkBox } from "./ink";
import { particleScale } from "../game/graphics";

// The battle's ink animations: the versions the user picked on design/battle/fight.html (2026-12-30).
// Each effect is a small drawing over time: `u` is seconds since it began, at normal battle speed.
// It draws from the units' places *now*, asked for every frame, so it stays on them while the board
// grows into the battle view or a row closes up. `r` is about half a unit's height, and everything is
// sized by it, so one drawing fits a front unit and a small row alike.
// "Moves" (`MOVES`) act on a unit itself: a dash, a flash of white, a leap to the front.

/** Where a unit stands: its middle, half its height, and the tile or row it's in. */
export interface Spot {
  x: number;
  y: number;
  r: number;
  side: Side;
  /** In the middle row, facing its opponent. */
  front: boolean;
  box: { x: number; y: number; w: number; h: number };
}
interface Pt {
  x: number;
  y: number;
}
export interface InkFxOpts {
  seed?: number;
  /** Words or numbers it carries (a relayed "+3⚔", an upgrade's icon). */
  texts?: string[];
  colour?: string;
  /** A place outside the units (the purse, the Upgrades button), in canvas px. */
  point?: Pt;
  /** The healing was cut short (Grievous wounds). */
  cut?: number;
  /** The unit to draw as a ghost. */
  ghost?: { key: string; side: Side; mastered: boolean; box: InkBox };
}
type Ctx = CanvasRenderingContext2D;
type Draw = (c: Ctx, u: number, s: Spot[], o: InkFxOpts) => void;
interface InkFx {
  /** Seconds. */
  dur: number;
  over?: Draw;
  under?: Draw;
}

const COL = { p: "#4f8fe6", e: "#e0525c", red: "#ff5a4d", green: "#5fdc8c", orange: "#ffab3d", ink: "#1a1330", paper: "#fbf7ee", gold: "#ffd35a", violet: "#b48be0", ice: "#7fc4ff", steel: "#a9c9ee", wilt: "#8b7a9c" };
const TAU = Math.PI * 2;
const io = (v: number) => easeInOutSine(clamp01(v));
const out = (v: number) => easeOutCubic(clamp01(v));
const inn = (v: number) => easeInCubic(clamp01(v));
/** 0..1 between two moments, plain or eased, and 0 → 1 → 0. */
const k01 = (u: number, a: number, b: number) => clamp01((u - a) / (b - a));
const e01 = (u: number, a: number, b: number) => io((u - a) / (b - a));
const arc = (u: number, a: number, b: number) => Math.sin(Math.PI * k01(u, a, b));
const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
/** 1 for a unit facing right (yours), −1 for the enemy's. */
const dir = (s: Spot) => (s.side === "enemy" ? -1 : 1);
const tip = (s: Spot): Pt => ({ x: s.x + dir(s) * s.r * 0.75, y: s.y - s.r * 0.1 });
const feet = (s: Spot) => s.y + s.r;

// ---- brushwork ----

/** A brush stroke along a curve, from `tail` to `head` (0..1 of the way): thick at the head, dry at the tail. */
function stroke(c: Ctx, a: Pt, m: Pt, b: Pt, w: number, col: string, tail: number, head: number, seed = 1): void {
  if (head - tail < 0.01) return;
  const N = 14;
  const at = (t: number) => ({ x: (1 - t) * (1 - t) * a.x + 2 * t * (1 - t) * m.x + t * t * b.x, y: (1 - t) * (1 - t) * a.y + 2 * t * (1 - t) * m.y + t * t * b.y });
  const L: Pt[] = [], R: Pt[] = [];
  for (let i = 0; i <= N; i++) {
    const q = i / N, t = lerp(tail, head, q);
    const p = at(t), n = at(Math.min(1, t + 0.02)), o = at(Math.max(0, t - 0.02));
    const dx = n.x - o.x, dy = n.y - o.y, d = Math.hypot(dx, dy) || 1;
    const h = w * 0.5 * Math.sin(Math.PI * Math.min(1, q * 0.93 + 0.02) ** 1.7) * (0.86 + 0.28 * rnd(seed + i));
    L.push({ x: p.x - (dy / d) * h, y: p.y + (dx / d) * h });
    R.push({ x: p.x + (dy / d) * h, y: p.y - (dx / d) * h });
  }
  c.save();
  c.fillStyle = col;
  c.beginPath();
  for (const p of L) c.lineTo(p.x, p.y);
  for (let i = N; i >= 0; i--) c.lineTo(R[i].x, R[i].y);
  c.closePath();
  c.fill();
  c.globalAlpha *= 0.55;
  c.strokeStyle = "#fff";
  c.lineWidth = Math.max(1, w * 0.09);
  c.lineCap = "round";
  c.beginPath();
  for (let i = 5; i < N - 1; i++) c.lineTo(lerp(L[i].x, R[i].x, 0.32), lerp(L[i].y, R[i].y, 0.32));
  c.stroke();
  c.restore();
}

/** One clear blob with drops thrown out, quick in and slow out. `t` 0..1. */
function splat(c: Ctx, x: number, y: number, r: number, col: string, t: number, seed = 1): void {
  if (t <= 0 || t >= 1) return;
  const g = out(t * 4);
  c.save();
  c.globalAlpha *= 1 - io((t - 0.3) / 0.7);
  c.fillStyle = col;
  c.beginPath();
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * TAU, q = r * g * (0.55 + 0.5 * rnd(seed + i) * (i % 2 ? 1 : 0.45));
    c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.8);
  }
  c.closePath();
  c.fill();
  for (let i = 0; i < 8; i++) {
    const a = rnd(seed * 3 + i) * TAU, d = r * (0.7 + 1.2 * rnd(seed * 5 + i)) * out(t * 1.7);
    dot(c, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8 + t * t * r * 0.6, r * (0.05 + 0.1 * rnd(seed * 7 + i)) * (1 - t * 0.5));
  }
  c.restore();
}

function dot(c: Ctx, x: number, y: number, r: number): void {
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, TAU);
  c.fill();
}

/** Fill the path in a colour with an ink outline. */
function inked(c: Ctx, col: string, w = 2.5): void {
  c.lineJoin = "round";
  c.lineWidth = w;
  c.strokeStyle = COL.ink;
  c.stroke();
  c.fillStyle = col;
  c.fill();
}
/** Draw a small shape at a place, turn and size. */
function put(c: Ctx, x: number, y: number, rot: number, k: number, f: (c: Ctx) => void): void {
  if (k <= 0) return;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(k, k);
  f(c);
  c.restore();
}
const poly = (c: Ctx, pts: number[]) => {
  c.beginPath();
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
};

const sword = (c: Ctx) => {
  poly(c, [-8, -3, 22, -3, 29, 0, 22, 3, -8, 3]);
  inked(c, COL.paper);
  poly(c, [-10, -8, -6, -8, -6, 8, -10, 8]);
  inked(c, COL.gold, 2);
  poly(c, [-19, -2.5, -10, -2.5, -10, 2.5, -19, 2.5]);
  inked(c, "#8a4f2c", 2);
};
const shieldPath = (c: Ctx, k = 1) => {
  c.beginPath();
  c.moveTo(0, -15 * k);
  c.quadraticCurveTo(8 * k, -11 * k, 13 * k, -12 * k);
  c.quadraticCurveTo(14 * k, 8 * k, 0, 16 * k);
  c.quadraticCurveTo(-14 * k, 8 * k, -13 * k, -12 * k);
  c.quadraticCurveTo(-8 * k, -11 * k, 0, -15 * k);
  c.closePath();
};
const heart = (c: Ctx, col: string) => {
  c.beginPath();
  c.moveTo(0, 10);
  c.bezierCurveTo(-15, -1, -9, -13, 0, -5);
  c.bezierCurveTo(9, -13, 15, -1, 0, 10);
  inked(c, col);
};
const drip = (c: Ctx, col: string) => {
  c.beginPath();
  c.moveTo(0, -10);
  c.bezierCurveTo(9, 1, 7, 9, 0, 9);
  c.bezierCurveTo(-7, 9, -9, 1, 0, -10);
  inked(c, col, 2);
};
const plus = (c: Ctx) => {
  poly(c, [-3, -9, 3, -9, 3, -3, 9, -3, 9, 3, 3, 3, 3, 9, -3, 9, -3, 3, -9, 3, -9, -3, -3, -3]);
  inked(c, COL.green, 2);
};
const note = (c: Ctx) => {
  c.beginPath();
  c.ellipse(-3, 8, 5.5, 4, -0.4, 0, TAU);
  inked(c, COL.orange, 2);
  poly(c, [1, 8, 1, -11, 10, -6, 10, -1, 4, -4, 4, 8]);
  inked(c, COL.orange, 1.5);
};
const hex = (c: Ctx, col: string) => {
  c.beginPath();
  for (let i = 0; i < 6; i++) c.lineTo(Math.cos((i * Math.PI) / 3 + Math.PI / 6), Math.sin((i * Math.PI) / 3 + Math.PI / 6));
  c.closePath();
  inked(c, col, 0.16);
};
const axe = (c: Ctx) => {
  poly(c, [-3, -16, 3, -16, 3, 20, -3, 20]);
  inked(c, "#8a4f2c", 2);
  c.beginPath();
  c.moveTo(2, -16);
  c.quadraticCurveTo(18, -20, 18, -4);
  c.quadraticCurveTo(12, -6, 2, -3);
  c.closePath();
  inked(c, "#e9e2f2", 2);
};
const arrow = (c: Ctx) => {
  for (const [col, w] of [[COL.ink, 5], ["#c98a55", 2.4]] as const) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(-16, 0);
    c.lineTo(8, 0);
    c.stroke();
  }
  poly(c, [6, -5, 17, 0, 6, 5]);
  inked(c, COL.paper, 2);
  poly(c, [-18, -5, -11, 0, -18, 5, -22, 0]);
  inked(c, COL.orange, 1.5);
};
const bottle = (c: Ctx) => {
  poly(c, [-3, -13, 3, -13, 3, -6, -3, -6]);
  inked(c, "#d9d0ee", 2);
  c.beginPath();
  c.arc(0, 3, 9, 0, TAU);
  inked(c, COL.green);
  c.fillStyle = COL.orange;
  c.beginPath();
  c.arc(0, 3, 7.6, -Math.PI / 2, Math.PI / 2);
  c.fill();
};
const coin = (c: Ctx, x: number, y: number, r: number, spin: number) => {
  c.save();
  c.translate(x, y);
  c.scale(Math.max(0.18, Math.abs(Math.cos(spin))), 1);
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  inked(c, COL.gold, r * 0.3);
  c.fillStyle = "#fff1b8";
  dot(c, -r * 0.25, -r * 0.3, r * 0.33);
  c.restore();
};
/** A four-pointed glint. */
const star = (c: Ctx, x: number, y: number, r: number, col = "#fff") => {
  if (r <= 0) return;
  c.fillStyle = col;
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const q = i % 2 ? r * 0.24 : r;
    c.lineTo(x + Math.sin((i * Math.PI) / 4) * q, y - Math.cos((i * Math.PI) / 4) * q);
  }
  c.fill();
};
/** Short lines thrown out from a hit. `t` 0..1. */
const burst = (c: Ctx, x: number, y: number, r: number, col: string, t: number, n = 9) => {
  if (t <= 0 || t >= 1) return;
  c.save();
  c.strokeStyle = col;
  c.lineCap = "round";
  c.lineWidth = r * 0.13 * (1 - t) + 0.5;
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const g = (i / n) * TAU + 0.3, l = 0.8 + 0.4 * rnd(i);
    c.moveTo(x + Math.cos(g) * r * l * out(t * 0.7), y + Math.sin(g) * r * l * out(t * 0.7));
    c.lineTo(x + Math.cos(g) * r * l * out(t * 1.6), y + Math.sin(g) * r * l * out(t * 1.6));
  }
  c.stroke();
  c.restore();
};
const ring = (c: Ctx, x: number, y: number, r: number, col: string, t: number, flat = 1) => {
  if (t <= 0 || t >= 1) return;
  c.save();
  c.globalAlpha *= 1 - t;
  c.strokeStyle = col;
  c.lineWidth = 5 * (1 - t) + 1;
  c.beginPath();
  c.ellipse(x, y, r * out(t), r * out(t) * flat, 0, 0, TAU);
  c.stroke();
  c.restore();
};
const dust = (c: Ctx, x: number, y: number, k: number, t: number) => {
  if (t <= 0 || t >= 1) return;
  c.save();
  c.globalAlpha *= 0.7 * (1 - t);
  c.fillStyle = "#d9cbe8";
  for (let i = 0; i < 8; i++) dot(c, x + (i % 2 ? 1 : -1) * (8 + 34 * rnd(i) * out(t)) * k, y - 9 * rnd(i + 4) * out(t) * k, (3 + 4 * rnd(i + 2)) * k * (1 - t * 0.6));
  c.restore();
};
/** A soft light behind a unit; `a` its strength. */
const halo = (c: Ctx, s: Spot, col: string, a: number, reach = 1.6) => {
  if (a <= 0) return;
  c.save();
  const g = c.createRadialGradient(s.x, s.y, 2, s.x, s.y, s.r * reach);
  g.addColorStop(0, col);
  g.addColorStop(1, "rgba(0,0,0,0)");
  c.globalAlpha *= 0.8 * a;
  c.fillStyle = g;
  dot(c, s.x, s.y, s.r * reach);
  c.restore();
};
function boxPath(c: Ctx, b: Spot["box"], r = 10): void {
  c.beginPath();
  c.moveTo(b.x + r, b.y);
  c.arcTo(b.x + b.w, b.y, b.x + b.w, b.y + b.h, r);
  c.arcTo(b.x + b.w, b.y + b.h, b.x, b.y + b.h, r);
  c.arcTo(b.x, b.y + b.h, b.x, b.y, r);
  c.arcTo(b.x, b.y, b.x + b.w, b.y, r);
  c.closePath();
}
/** A coloured wash brushed across a unit's tile from the left, then gone. */
const wash = (c: Ctx, s: Spot, col: string, a: number, u: number, strength = 0.7) => {
  const t = k01(u, a, a + 0.24), f = 1 - k01(u, a + 0.26, a + 0.56);
  if (t <= 0 || f <= 0) return;
  const { x, y, w, h } = s.box;
  c.save();
  c.globalAlpha *= strength * f;
  boxPath(c, s.box);
  c.clip();
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(x, y);
  for (let i = 0; i <= 10; i++) c.lineTo(x + w * 1.12 * io(t) - w * 0.08 * rnd(i * 3), y + (h * i) / 10);
  c.lineTo(x, y + h);
  c.fill();
  c.restore();
};
/** Outlined text, sized in px. */
const say = (c: Ctx, str: string, x: number, y: number, size: number, col: string) => {
  c.save();
  c.font = `900 ${size.toFixed(1)}px system-ui, -apple-system, sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.lineWidth = Math.max(2.5, size * 0.24);
  c.strokeStyle = COL.ink;
  c.strokeText(str, x, y);
  c.fillStyle = col;
  c.fillText(str, x, y);
  c.restore();
};
/** The ⚔ part of "+3⚔ +2♥" reads orange, anything else green. */
const statCol = (t: string) => (t.includes("⚔") ? COL.orange : t.includes("🔰") ? COL.ice : COL.green);
/** Something on its way from a to b in an arc `h` high; null before and after. */
function fly(u: number, t0: number, t1: number, a: Pt, b: Pt, h: number, ease: (v: number) => number = io): (Pt & { t: number; turn: number }) | null {
  if (u < t0 || u >= t1) return null;
  const at = (t: number) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) - h * 4 * t * (1 - t) });
  const t = ease((u - t0) / (t1 - t0));
  const n = at(Math.min(1, t + 0.02)), o = at(Math.max(0, t - 0.02));
  return { ...at(t), t, turn: Math.atan2(n.y - o.y, n.x - o.x) };
}
const slash = (c: Ctx, s: Spot, r: number, col: string, t: number, seed: number) => {
  if (t >= 1) return;
  c.save();
  c.translate(s.x, s.y);
  c.rotate(s.side === "enemy" ? -0.7 : 0.7);
  stroke(c, { x: -r, y: r * 0.25 }, { x: 0, y: -r * 0.55 }, { x: r, y: r * 0.25 }, r * 0.42, col, io((t - 0.4) / 0.6), out((t + 0.2) / 0.45), seed);
  c.restore();
};
/** The armour chip knocked off a damage number (fx.ts draws the number). */
export function drawChip(c: Ctx, x: number, y: number, size: number, n: number, t: number): void {
  if (t <= 0 || t >= 1) return;
  c.save();
  c.globalAlpha *= 1 - t * t;
  c.translate(x + size * 1.1 * t, y - size * 0.9 * Math.sin(Math.PI * t) + size * 1.4 * t * t);
  c.rotate(t * 2);
  c.scale(size / 34, size / 34);
  shieldPath(c);
  inked(c, COL.steel, 3);
  c.restore();
  c.save();
  c.globalAlpha *= 1 - t * t;
  say(c, `${n}`, x + size * 1.1 * t, y - size * 0.9 * Math.sin(Math.PI * t) + size * 1.4 * t * t, size * 0.4, "#fff");
  c.restore();
}

// ---- the effects ----
// `s` holds the places it was given, in the order playback passes them.

/** Small canvas for `shade`, stretched over the board: soft anyway, and far fewer pixels to fill. */
let shadeCtx: CanvasRenderingContext2D | null = null;
/** Darkness everywhere but round (x, y), and fading out at the board's edges so it never ends in a hard line. Shares of the board. */
function shade(x: number, y: number, near: number, ratio: number): HTMLCanvasElement | null {
  shadeCtx ??= document.createElement("canvas").getContext("2d");
  const c = shadeCtx;
  if (!c) return null;
  const w = 96, h = Math.max(24, Math.round(w / ratio));
  c.canvas.width = w;
  c.canvas.height = h;
  const g = c.createRadialGradient(x * w, y * h, near * w, x * w, y * h, near * w * 2.8);
  g.addColorStop(0, "rgba(10,5,20,0)");
  g.addColorStop(1, "rgba(10,5,20,0.72)");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = "destination-out";
  const edge = (x0: number, y0: number, x1: number, y1: number) => {
    const e = c.createLinearGradient(x0, y0, x1, y1);
    e.addColorStop(0, "#000");
    e.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = e;
    c.fillRect(0, 0, w, h);
  };
  edge(0, 0, 14, 0);
  edge(w, 0, w - 14, 0);
  edge(0, 0, 0, 14);
  edge(0, h, 0, h - 14);
  return c.canvas;
}

export const INK_FX = {
  // Start
  /** Class bonus: its colour washes through the row, front to back. */
  "class-wash": {
    dur: 1.1,
    under: (c, u, s, o) => s.forEach((q, i) => wash(c, q, o.colour ?? COL.orange, i * Math.min(0.16, 0.4 / s.length), u)),
  },
  /** Each upgrade's icon flies from the Upgrades button to the unit it helps. */
  upgrades: {
    dur: 0.95,
    over: (c, u, s, o) =>
      s.forEach((q, i) => {
        const a = i * Math.min(0.12, 0.3 / s.length), k = q.r / 42;
        const p = fly(u, a, a + 0.38, o.point ?? { x: q.x, y: 0 }, q, q.r * 0.7);
        if (p) {
          const r = Math.max(10, q.r * 0.42);
          c.fillStyle = COL.ink;
          dot(c, p.x, p.y, r + 2.5);
          c.fillStyle = COL.gold;
          dot(c, p.x, p.y, r);
          c.save();
          c.font = `${(r * 1.15).toFixed(1)}px system-ui, sans-serif`;
          c.textAlign = "center";
          c.textBaseline = "middle";
          c.fillStyle = COL.ink;
          c.fillText(o.texts?.[i] ?? "⬆", p.x, p.y + r * 0.06);
          c.restore();
        }
        burst(c, q.x, q.y, q.front ? 46 * k : 58 * k, COL.gold, (u - a - 0.38) / 0.3);
      }),
  },
  /** Sabotage: black ink drips on the enemy front and its attack falls. */
  sabotage: {
    dur: 1.05,
    over: (c, u, [q], o) => {
      const k = q.r / 42;
      const p = fly(u, 0, 0.24, { x: q.x, y: q.y - q.r * 2.4 }, { x: q.x, y: q.y - q.r * 0.7 }, 0, inn);
      if (p) put(c, p.x, p.y, 0, 1.8 * k, (c) => drip(c, "#140d24"));
      splat(c, q.x, q.y - 22 * k, 36 * k, "#140d24", (u - 0.24) / 0.6, 3);
      for (let i = 0; i < 3; i++) {
        const t = (u - 0.32 - i * 0.05) / 0.45;
        if (t <= 0 || t >= 1) continue;
        c.save();
        c.globalAlpha *= 1 - inn(t);
        c.strokeStyle = "#140d24";
        c.lineCap = "round";
        c.lineWidth = 5 * k;
        c.beginPath();
        c.moveTo(q.x + (i - 1) * 17 * k, q.y - 18 * k);
        c.lineTo(q.x + (i - 1) * 17 * k, q.y + (-10 + 44 * out(t)) * k);
        c.stroke();
        c.restore();
      }
      if (u > 0.36) {
        c.save();
        c.globalAlpha *= 1 - e01(u, 0.85, 1.05);
        say(c, o.texts?.[0] ?? "", q.x, q.y - q.r * 0.85 - 10 * out((u - 0.36) / 0.6), 25 * k, "#d8c6ea");
        c.restore();
      }
    },
  },

  // Hits
  hit: {
    dur: 0.4,
    over: (c, u, [q], o) => {
      slash(c, q, q.r * 0.85, COL.red, u / 0.26, o.seed ?? 1);
      splat(c, q.x, q.y + q.r * 0.15, q.r * 0.36, COL.red, (u - 0.02) / 0.34, (o.seed ?? 1) + 2);
    },
  },
  /** A big hit cuts right across the tile. */
  big: {
    dur: 0.5,
    over: (c, u, [q]) => {
      const { x, y, w, h } = q.box, t = u / 0.5 + 0.08, f = q.side === "enemy" ? 1 : -1;
      const X = (v: number) => x + w / 2 + (f * (v - 0.5)) * w, th = Math.min(h * 0.24, q.r * 0.8);
      const gap = th * 0.2 * out((t - 0.1) * 3) * (1 - t);
      c.save();
      boxPath(c, q.box);
      c.clip();
      c.globalAlpha *= 1 - io((t - 0.6) / 0.4);
      stroke(c, { x: X(-0.06), y: y + h * 0.95 }, { x: X(0.48), y: y + h * 0.56 }, { x: X(1.08), y: y + h * 0.03 }, th, "#140d24", 0, out(t / 0.2), 2);
      stroke(c, { x: X(-0.06), y: y + h * 0.92 - gap }, { x: X(0.48), y: y + h * 0.51 - gap }, { x: X(1.08), y: y - gap }, th * 0.63, COL.red, io((t - 0.55) / 0.45), out(t / 0.2), 7);
      c.restore();
    },
  },
  kill: { dur: 0.6, over: (c, u, [q]) => slash(c, q, q.r * 1.35, COL.red, u / 0.6, 4) },
  /** The slow last moment: everything but the falling units goes dark. */
  dark: {
    dur: 0.42,
    over: (c, u, s) => {
      if (particleScale() < 0.3) return;
      const x = s.reduce((n, q) => n + q.x, 0) / s.length, y = s.reduce((n, q) => n + q.y, 0) / s.length;
      const near = s.reduce((n, q) => Math.max(n, Math.hypot(q.x - x, q.y - y) + q.r * 1.1), 0);
      const m = c.getTransform(), k = Math.hypot(m.a, m.b) || 1, w = c.canvas.width / k, h = c.canvas.height / k;
      const d = shade(x / w, y / h, near / w, w / h);
      if (!d) return;
      c.globalAlpha *= arc(u, 0, 0.42);
      c.drawImage(d, 0, 0, w, h);
    },
  },
  /** Executioner: two quick strokes cross the unit out. */
  cross: {
    dur: 0.5,
    over: (c, u, [q]) => {
      const r = q.r * 0.88, f = e01(u, 0.26, 0.48);
      stroke(c, { x: q.x - r, y: q.y - r }, q, { x: q.x + r, y: q.y + r }, q.r * 0.36, COL.red, f, out((u + 0.04) / 0.1), 2);
      stroke(c, { x: q.x + r, y: q.y - r }, q, { x: q.x - r, y: q.y + r }, q.r * 0.36, COL.red, f, out((u - 0.06) / 0.1), 5);
    },
  },
  /** The next unit lands at the front. */
  land: {
    dur: 0.4,
    over: (c, u, [q]) => {
      dust(c, q.x, feet(q), (q.r / 42) * 1.5, u / 0.4);
      ring(c, q.x, feet(q), q.r * 1.9, q.side === "enemy" ? "#ff9aa0" : "#8fbcff", u / 0.3, 0.2);
    },
  },

  // Defense
  /** Bodyguard: a brush draws a shield round the ally. Places: the Guard, the ally. */
  bodyguard: {
    dur: 0.95,
    over: (c, u, [, q]) => {
      const t = e01(u, 0, 0.42), f = 1 - e01(u, 0.72, 0.95);
      if (t <= 0 || f <= 0) return;
      c.save();
      c.globalAlpha *= f;
      c.translate(q.x, q.y);
      const k = (q.r * 1.3) / 15;
      shieldPath(c, k);
      if (u > 0.4) {
        c.save();
        c.globalAlpha *= 0.35;
        c.fillStyle = "#9fd0ff";
        c.fill();
        c.restore();
      }
      c.lineCap = "round";
      c.setLineDash([98 * k * t, 400 * k]);
      for (const [w, col] of [[0.42, COL.ink], [0.24, "#7fb2f5"]] as const) {
        c.lineWidth = q.r * w;
        c.strokeStyle = col;
        c.stroke();
      }
      c.setLineDash([]);
      c.restore();
    },
  },
  /** Pass the torch: the Squire's sword is thrown, and the ally catches it. */
  torch: {
    dur: 0.95,
    over: (c, u, [a, q]) => {
      const d = dir(q), hand = { x: q.x + d * q.r * 0.66, y: q.y - q.r * 0.25 }, k = q.r / 25;
      const p = fly(u, 0, 0.42, a, hand, a.r * 0.9);
      if (p) put(c, p.x, p.y, -d * p.t * 13, lerp(Math.max(k, a.r / 36), k, p.t), sword);
      const f = 1 - e01(u, 0.72, 0.95);
      if (u > 0.42 && f > 0) {
        c.save();
        c.globalAlpha *= f;
        put(c, hand.x, hand.y, d > 0 ? -1.3 : Math.PI + 1.3, k, sword);
        c.restore();
        star(c, hand.x + d * k * 7, hand.y - 26 * k, 17 * k * arc(u, 0.42, 0.7));
      }
    },
  },
  /** Last rally: a flag drops where the Knight fell, and every ally's place lights up. */
  "last-rally": {
    dur: 1.05,
    under: (c, u, [, ...rest]) => rest.forEach((q, i) => wash(c, q, COL.gold, 0.2 + i * 0.05, u, 0.6)),
    over: (c, u, [q]) => {
      const y = lerp(q.y - q.r * 3, feet(q), inn(u / 0.18)), f = 1 - e01(u, 0.85, 1.05), k = q.r / 42, d = dir(q);
      if (f <= 0) return;
      c.save();
      c.globalAlpha *= f;
      put(c, q.x, y, 0, k, (c) => {
        c.scale(d, 1);
        poly(c, [-2.5, -78, 2.5, -78, 2.5, 2, -2.5, 2]);
        inked(c, "#8a4f2c");
        const w = Math.sin(u * 9) * 4;
        c.beginPath();
        c.moveTo(2, -76);
        c.quadraticCurveTo(24, -84 + w, 48, -72 - w);
        c.lineTo(38, -58);
        c.lineTo(48, -44 - w);
        c.quadraticCurveTo(24, -52 + w, 2, -42);
        c.closePath();
        inked(c, COL.gold, 3);
      });
      c.restore();
      dust(c, q.x, feet(q), k * 1.2, (u - 0.18) / 0.4);
      ring(c, q.x, feet(q), q.r * 2.8, COL.gold, (u - 0.18) / 0.4, 0.25);
    },
  },
  /** Fortify: it swells (`MOVES.swell`) and settles with a thump. */
  fortify: {
    dur: 0.85,
    under: (c, u, [q]) => halo(c, q, COL.green, arc(u, 0.16, 0.8)),
    over: (c, u, [q]) => dust(c, q.x, feet(q), (q.r / 42) * 1.5, (u - 0.36) / 0.4),
  },
  /** Retaliate, first version: the blow bounces off the mirror shield. Places: the Sentinel, the attacker. */
  "retaliate-a": {
    dur: 0.55,
    over: (c, u, [a, b]) => {
      const m = { x: a.x + dir(a) * a.r * 0.57, y: a.y };
      star(c, m.x, m.y, a.r * arc(u, 0, 0.2));
      stroke(c, m, { x: (m.x + b.x) / 2, y: Math.min(m.y, b.y) - a.r * 0.8 }, b, a.r * 0.36, "#bfe0ff", e01(u, 0.12, 0.3), out((u - 0.04) / 0.16), 4);
      burst(c, b.x, b.y, b.r * 0.75, "#bfe0ff", (u - 0.2) / 0.3);
    },
  },
  /** Second version: the same slash appears on the attacker, reversed and pale. */
  "retaliate-b": {
    dur: 0.55,
    over: (c, u, [a, b]) => {
      const t = arc(u, 0, 0.24);
      if (t > 0 && a.front && b.front) {
        const x = (a.x + b.x) / 2;
        c.save();
        c.globalAlpha *= 0.8 * t;
        c.fillStyle = "#dff0ff";
        c.fillRect(x - 1, a.box.y + 4, 2, a.box.h - 8);
        c.restore();
        star(c, x, a.y, a.r * 0.3 * t);
      }
      if (u > 0.14) slash(c, b, b.r * 0.92, "#cfe6ff", (u - 0.18) / 0.34, 3);
    },
  },

  // Attack
  /** Charge: speed strokes behind the dash (`MOVES.dash`) and a burst where it lands. Places: the Striker, its target. */
  charge: {
    dur: 0.6,
    over: (c, u, [a, b]) => {
      const x0 = a.x - dir(a) * a.r * 1.7, x1 = lerp(a.x, b.x, 0.5);
      for (let i = 0; i < 5; i++) {
        const y = a.y + (i - 2) * a.r * 0.4;
        stroke(c, { x: x0 + dir(a) * i * a.r * 0.2, y }, { x: (x0 + x1) / 2, y: y - 2 }, { x: x1, y }, a.r * [0.14, 0.24, 0.17, 0.26, 0.12][i], i % 2 ? (a.side === "enemy" ? "#ff9aa0" : "#8fbcff") : "#fff", e01(u, 0.18, 0.38), out((u - 0.03) / 0.2), i + 2);
      }
      burst(c, b.x - dir(a) * b.r * 0.25, b.y, b.r * 1.3, COL.orange, (u - 0.26) / 0.3, 12);
    },
  },
  /** Overflow: the axe goes right through and on into the next unit. Places: the unit it killed, the next. */
  overflow: {
    dur: 0.5,
    over: (c, u, [a, b]) => {
      const out1 = a.side === "enemy" ? 1 : -1, bend = { x: a.x + out1 * a.r * 1.6, y: lerp(a.y, b.y, 0.6) };
      const from = { x: a.x - out1 * a.r * 0.9, y: a.y + a.r * 0.5 };
      stroke(c, from, bend, b, a.r * 0.55, COL.red, e01(u, 0.14, 0.42), out(u / 0.24), 4);
      if (u < 0.24) {
        const t = u / 0.24;
        put(c, (1 - t) ** 2 * from.x + 2 * t * (1 - t) * bend.x + t * t * b.x, (1 - t) ** 2 * from.y + 2 * t * (1 - t) * bend.y + t * t * b.y, -t * 13, a.r / 36, axe);
      }
    },
  },
  /** Cleave: one wide arc crosses both units. */
  cleave: {
    dur: 0.42,
    over: (c, u, [a, b]) => {
      const o = a.side === "enemy" ? 1 : -1;
      stroke(c, { x: a.x - o * a.r * 1.4, y: a.y + a.r * 1.2 }, { x: a.x + o * a.r * 3.2, y: lerp(a.y, b.y, 0.45) }, { x: b.x + o * b.r, y: b.y }, a.r * 0.7, COL.red, e01(u, 0.14, 0.4), out((u + 0.04) / 0.18), 4);
    },
  },
  /** Impale: one white line pierces them all at once. Places: the Lancer, then everyone it hits. */
  impale: {
    dur: 0.36,
    over: (c, u, [a, ...hit]) => {
      const w = a.r * 0.22 * (1 - e01(u, 0.04, 0.34));
      if (w < 0.2) return;
      const t = tip(a);
      c.save();
      c.lineCap = c.lineJoin = "round";
      for (const [z, col] of [[w * 1.6, COL.red], [w, "#fff"]] as const) {
        c.strokeStyle = col;
        c.lineWidth = z;
        c.beginPath();
        c.moveTo(t.x, t.y);
        for (const q of hit) c.lineTo(q.x, q.y);
        c.stroke();
      }
      for (const q of hit) star(c, q.x, q.y, w * (q.front ? 3 : 2));
      c.restore();
    },
  },
  /** Volley, first version: three arrows fall together. Places: the Archer, its target. */
  "volley-b": {
    dur: 0.85,
    over: (c, u, [a, b]) => {
      const k = b.r / 45, f = 1 - e01(u, 0.62, 0.82);
      for (let i = 0; i < 3; i++) {
        const to = { x: b.x + (i - 1) * b.r * 0.58, y: b.y + b.r * (0.2 - 0.1 * Math.abs(i - 1)) };
        const p = fly(u, 0.04 + i * 0.03, 0.38 + i * 0.03, tip(a), to, b.r * (1.7 + i * 0.35), (v) => clamp01(v));
        if (p) put(c, p.x, p.y, p.turn, k, arrow);
        else if (u > 0.3 && f > 0) {
          c.save();
          c.globalAlpha *= f;
          put(c, to.x, to.y - b.r * 0.1, dir(a) > 0 ? 1.2 : Math.PI - 1.2, k, arrow);
          c.restore();
        }
      }
    },
  },
  /** Second version: one flat, very fast shot past the front unit. */
  "volley-c": {
    dur: 0.55,
    over: (c, u, [a, b]) => {
      const t0 = tip(a), t = k01(u, 0.06, 0.15), f = 1 - e01(u, 0.4, 0.55);
      stroke(c, t0, { x: (t0.x + b.x) / 2, y: (t0.y + b.y) / 2 }, b, b.r * 0.22, "#fff", e01(u, 0.14, 0.32), out((u - 0.06) / 0.09), 3);
      c.save();
      c.globalAlpha *= f;
      if (t > 0) put(c, lerp(t0.x, b.x, t), lerp(t0.y, b.y, t), Math.atan2(b.y - t0.y, b.x - t0.x), b.r / 38, arrow);
      c.restore();
      burst(c, b.x, b.y, b.r * 0.8, COL.orange, (u - 0.15) / 0.3);
    },
  },
  /** Rain of arrows: a shower falls on both. Places: the Archer, the front, the unit behind. */
  rain: {
    dur: 0.65,
    over: (c, u, [a, ...hit]) => {
      hit.forEach((q, j) => {
        for (let i = 0; i < 5; i++) {
          const wide = q.front ? q.r * 1.7 : q.box.w * 0.55;
          const to = { x: (q.front ? q.x - q.r * 0.85 : q.x - q.r) + (wide * i) / 4, y: q.y + q.r * (0.1 + 0.5 * rnd(i + j * 5)) };
          const t = 0.04 + (i + j * 2) * 0.03;
          const p = fly(u, t, t + 0.28, { x: to.x - dir(a) * q.r * 0.8, y: Math.min(-20, q.y - q.r * 5) }, to, 0, inn);
          if (p) put(c, p.x, p.y, p.turn, Math.max(0.5, q.r / 62), arrow);
        }
      });
    },
  },
  /** Evasion: a puff of ink where a unit vanishes or comes back. With `texts`, a word over it. */
  smoke: {
    dur: 0.6,
    over: (c, u, [q], o) => {
      const x = q.x + (o.point?.x ?? 0), t = u / 0.4, k = q.r / 42;
      if (t < 1) {
        c.save();
        c.globalAlpha *= 0.9 * (1 - io((t - 0.3) / 0.7));
        c.fillStyle = "#3d2f63";
        for (let i = 0; i < 9; i++) dot(c, x + (rnd(i) - 0.5) * 62 * k * out(t + 0.2), q.y + ((rnd(i + 5) - 0.5) * 66 * out(t + 0.2) - 10 * t) * k, (8 + 11 * rnd(i + 3)) * k * (1 - t * 0.35));
        c.restore();
      }
      if (o.texts) {
        c.save();
        c.globalAlpha *= 1 - e01(u, 0.42, 0.6);
        say(c, o.texts[0], q.x, q.y - q.r * 0.7 - 10 * out(u / 0.5), 21 * k, "#fff");
        c.restore();
      }
    },
  },
  /** Feint: marks gather at its feet as it coils (`MOVES.coil`). */
  feint: {
    dur: 0.6,
    over: (c, u, [q]) => {
      c.save();
      c.strokeStyle = COL.orange;
      c.lineCap = "round";
      for (let i = 0; i < 7; i++) {
        const t = (u - i * 0.02) / 0.4;
        if (t <= 0 || t >= 1) continue;
        const g = Math.PI + (i * Math.PI) / 6, r = q.r * lerp(1.5, 0.4, io(t));
        c.lineWidth = q.r * (0.1 * (1 - t) + 0.03);
        c.beginPath();
        c.moveTo(q.x + Math.cos(g) * r, feet(q) + Math.sin(g) * r * 0.7);
        c.lineTo(q.x + Math.cos(g) * (r + q.r * 0.3), feet(q) + Math.sin(g) * (r + q.r * 0.3) * 0.7);
        c.stroke();
      }
      c.restore();
    },
  },

  // Support. Places: who gives, who gets.
  rally: {
    dur: 1.0,
    under: (c, u, [, q]) => halo(c, q, COL.orange, arc(u, 0.4, 1)),
    over: (c, u, [a, q]) => {
      for (let i = 0; i < 3; i++) {
        const p = fly(u, 0.06 + i * 0.1, 0.4 + i * 0.1, tip(a), { x: q.x + (i - 1) * q.r * 0.35, y: q.y }, q.r * 0.5);
        if (p) put(c, p.x + 7 * Math.sin(p.t * 9 + i), p.y, 0, Math.max(0.7, q.r / 36), note);
      }
    },
  },
  /** Mend: green drops float over. Cut short by Grievous wounds, they wilt on the way. */
  mend: {
    dur: 1.05,
    under: (c, u, [, q], o) => halo(c, q, o.cut ? COL.wilt : COL.green, arc(u, 0.4, 1)),
    over: (c, u, [a, q], o) => {
      const k = Math.max(0.6, q.r / 42);
      const n = o.cut ? 3 : 6;
      for (let i = 0; i < n; i++) {
        const p = fly(u, i * 0.04, 0.34 + i * 0.04, tip(a), { x: q.x + (i - (n - 1) / 2) * q.r * 0.24, y: q.y + q.r * (0.3 - 0.8 * rnd(i)) }, q.r * 0.35);
        if (p) put(c, p.x, p.y + 5 * Math.sin(p.t * 8 + i), 0, k * (0.85 + 0.3 * rnd(i)) * (o.cut ? lerp(1.6, 0.7, e01(p.t, 0.4, 0.8)) : 1), (c) => drip(c, o.cut && p.t > 0.5 ? COL.wilt : COL.green));
      }
      if (o.cut) {
        if (u > 0.5) {
          c.save();
          c.globalAlpha *= 1 - e01(u, 0.85, 1.05);
          say(c, `🥀 −${o.cut}`, q.x, q.y + q.r * 0.1, 17 * k, "#c9b3e0");
          c.restore();
        }
        return;
      }
      for (let i = 0; i < 3; i++) {
        const t = (u - 0.44 - i * 0.07) / 0.45;
        if (t <= 0 || t >= 1) continue;
        c.save();
        c.globalAlpha *= 1 - t;
        put(c, q.x + (i - 1) * q.r * 0.57, q.y + q.r * (0.3 - 0.7 * t), 0, 0.8 * k, plus);
        c.restore();
      }
    },
  },
  /** Barrier: a rune circle turns under the ally and sends up a wall of light. */
  barrier: {
    dur: 0.95,
    under: (c, u, [, q]) => {
      const t = out(u / 0.3), f = 1 - e01(u, 0.7, 0.95), r = q.r * 1.48;
      if (f <= 0) return;
      c.save();
      c.globalAlpha *= f;
      c.translate(q.x, feet(q));
      c.scale(1, 0.3);
      c.rotate(u * 2.4);
      c.strokeStyle = "#9fdcff";
      for (const [z, w] of [[1, 0.14], [0.74, 0.07]]) {
        c.lineWidth = q.r * w;
        c.beginPath();
        c.arc(0, 0, r * z * t, 0, TAU);
        c.stroke();
      }
      c.lineWidth = q.r * 0.12;
      for (let i = 0; i < 8; i++) {
        c.rotate(Math.PI / 4);
        c.beginPath();
        c.moveTo(r * 0.79 * t, -q.r * 0.1);
        c.lineTo(r * 0.93 * t, 0);
        c.lineTo(r * 0.79 * t, q.r * 0.12);
        c.stroke();
      }
      c.restore();
    },
    over: (c, u, [, q]) => {
      const f = 1 - e01(u, 0.7, 0.95), h = e01(u, 0.28, 0.44), y = feet(q), r = q.r * 1.48;
      if (h <= 0 || f <= 0) return;
      const top = y - q.r * 2.05 * h, g = c.createLinearGradient(0, top, 0, y);
      g.addColorStop(0, "rgba(143,216,255,0)");
      g.addColorStop(1, "rgba(143,216,255,0.7)");
      c.save();
      c.globalAlpha *= f;
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(q.x - r, top);
      c.lineTo(q.x + r, top);
      c.lineTo(q.x + r, y);
      c.ellipse(q.x, y, r, r * 0.3, 0, 0, Math.PI);
      c.fill();
      c.restore();
    },
  },
  /** Lifebond: one big heart leaves the Acolyte and beats twice in the ally. */
  lifebond: {
    dur: 1.0,
    over: (c, u, [a, q]) => {
      const k = q.r / 42;
      const p = fly(u, 0.04, 0.42, tip(a), q, q.r * 0.6);
      if (p) put(c, p.x, p.y, 0, lerp(Math.max(0.6, k * 0.6), 1.7 * k, p.t) * (1 + 0.12 * Math.sin(u * 34)), (c) => heart(c, p.t < 0.5 ? "#ff6f7d" : "#8fe0a0"));
      const f = 1 - e01(u, 0.66, 0.84);
      if (u > 0.42 && f > 0) {
        c.save();
        c.globalAlpha *= f;
        put(c, q.x, q.y, 0, k * (1.7 + 0.5 * (arc(u, 0.42, 0.52) + arc(u, 0.56, 0.68))), (c) => heart(c, COL.green));
        c.restore();
      }
      ring(c, q.x, q.y, q.r * 1.3, COL.green, (u - 0.44) / 0.35);
      ring(c, q.x, q.y, q.r * 1.5, COL.green, (u - 0.58) / 0.35);
    },
  },
  /** Relay: the number itself flies on, bigger from each Beacon. Places: the source, its Beacons, the target. */
  relay: {
    dur: 2.4,
    over: (c, u, s, o) => {
      const last = s.length - 2;
      for (let i = 0; i <= last; i++) {
        const a = s[i], b = s[i + 1], t0 = i * RELAY_HOP, str = o.texts?.[i] ?? "";
        const p = fly(u, t0, t0 + RELAY_HOP, i ? a : tip(a), b, b.r * 0.45);
        const size = (j: number) => 15 + 9 * Math.min(3, j);
        if (p) say(c, str, p.x, p.y, lerp(size(i), i === last ? size(i) + 10 : size(i), p.t), statCol(str));
        const t = u - t0 - RELAY_HOP;
        if (i < last) {
          ring(c, b.x, b.y, b.r * 2.1, COL.violet, t / 0.3);
          burst(c, b.x, b.y, b.r * 1.9, COL.violet, t / 0.3, 10);
        } else burst(c, b.x, b.y, b.r * 1.1, statCol(str), t / 0.3);
      }
    },
  },
  /** Stimulant: a bottle, half green and half orange, splashes both. */
  stimulant: {
    dur: 0.95,
    over: (c, u, [a, q]) => {
      const k = q.r / 42;
      const p = fly(u, 0.04, 0.4, tip(a), { x: q.x, y: q.y - q.r * 0.3 }, q.r * 0.8);
      if (p) put(c, p.x, p.y, p.t * 9, Math.max(0.7, 1.2 * k), bottle);
      splat(c, q.x - 14 * k, q.y - 8 * k, 34 * k, COL.green, (u - 0.4) / 0.5, 5);
      splat(c, q.x + 16 * k, q.y - 14 * k, 30 * k, COL.orange, (u - 0.42) / 0.5, 8);
    },
  },

  // Trade
  /** Gold earned: coins spill on the ground, then all roll into the purse (`point`). */
  coins: {
    dur: 0.95,
    over: (c, u, [q], o) => {
      const purse = o.point ?? { x: 24, y: q.y + 200 }, r = Math.max(5, Math.min(9, q.r * 0.24));
      for (let i = 0; i < 6; i++) {
        const t = (u - i * 0.025) / 0.3;
        const gx = q.front ? q.x + (i - 2.5) * q.r * 0.45 : q.x + q.r * 1.4 + i * q.r * 1.1 + 8 * rnd(i), gy = feet(q) - r * 0.4;
        if (t <= 0) continue;
        if (t < 1) coin(c, lerp(q.x, gx, t), lerp(q.y, gy, t) - q.r * 2 * t * (1 - t), r, t * 9);
        else {
          const w = inn(k01(u, 0.4 + i * 0.03, 0.72 + i * 0.03));
          if (w < 1) coin(c, lerp(gx, purse.x, w), lerp(gy, purse.y, w), r, w * 14);
        }
      }
    },
  },

  // Upgrade effects
  /** Lifesteal: a stroke pulls the life back, red to green. Places: who was hit, who heals. */
  steal: {
    dur: 0.6,
    under: (c, u, [, q]) => halo(c, q, COL.green, arc(u, 0.18, 0.58), 1.3),
    over: (c, u, [a, q]) => {
      const t = k01(u, 0, 0.24);
      stroke(c, a, { x: (a.x + q.x) / 2, y: Math.max(a.y, q.y) + q.r * 1.2 }, q, q.r * 0.34, t < 0.5 ? COL.red : COL.green, e01(u, 0.12, 0.36), io(t), 3);
    },
  },
  /** A shield soaks a hit: one hexagon plate lights up and dims. */
  soak: {
    dur: 0.4,
    over: (c, u, [q]) => {
      const t = u / 0.4 + 0.1, d = dir(q);
      c.save();
      c.globalAlpha *= 1 - io((t - 0.5) / 0.5);
      for (let i = -1; i < 2; i++) put(c, q.x + d * q.r * (0.8 - Math.abs(i) * 0.14), q.y + i * q.r * 0.55, 0, q.r * 0.32, (c) => hex(c, i ? "#5f97d6" : t < 0.35 ? "#fff" : COL.ice));
      c.restore();
    },
  },
  /** Armour breaker: the plate shows up cracked and flies off. */
  plate: {
    dur: 0.42,
    over: (c, u, [q]) => {
      const t = u / 0.42, d = q.side === "enemy" ? 1 : -1, k = q.r / 42;
      c.save();
      c.globalAlpha *= 1 - t;
      put(c, q.x + d * (-14 + 70 * t) * k, q.y + (-60 * t + 90 * t * t) * k, d * t * 4, k, (c) => {
        for (const h of [-1, 1]) {
          poly(c, [0, -22, h * 17, -17, h * 19, 14, 0, 24]);
          inked(c, COL.steel, 3);
        }
        c.strokeStyle = COL.ink;
        c.lineWidth = 2.5;
        c.beginPath();
        for (const [x, y] of [[-14, -16], [-2, -3], [-8, 6], [9, 18]]) c.lineTo(x, y);
        c.stroke();
      });
      c.restore();
    },
  },
  /** Last breath: a pale copy of the fallen unit swings once more. Places: the fallen, its target. */
  ghost: {
    dur: 0.65,
    over: (c, u, [, q], o) => {
      if (!o.ghost) return;
      const { key, side, mastered, box } = o.ghost;
      c.save();
      c.globalAlpha *= 0.8 * e01(u, 0, 0.12) * (1 - e01(u, 0.42, 0.65));
      drawInk(c, { ...box, cx: box.cx + (side === "enemy" ? -1 : 1) * box.size * 0.35 * arc(u, 0.1, 0.6), key, side, mastered, time: performance.now(), pose: "attack", t: clamp01(u / 0.62), seed: 9000, tint: ["#dfeaff", 0.55] });
      c.restore();
      if (u > 0.24) slash(c, q, q.r * 0.85, "#dfeaff", (u - 0.28) / 0.34, 3);
    },
  },
  /** Last light: wisps rise from the fallen into the last unit. Places: it. */
  wisps: {
    dur: 0.95,
    under: (c, u, [q]) => halo(c, q, "#bcd9ff", arc(u, 0.4, 0.95), 1.8),
    over: (c, u, [q]) => {
      for (let i = 0; i < 5; i++) {
        const a = { x: q.box.x + q.box.w * (0.04 + 0.23 * i), y: q.box.y + q.box.h * 0.98 }, t = i * 0.05;
        stroke(c, a, { x: (a.x + q.x) / 2, y: Math.min(a.y, q.y) - q.r * 0.6 }, q, q.r * 0.2, "#cfe0ff", io(k01(u, t + 0.13, t + 0.52)), io(k01(u, t, t + 0.38)), i + 1);
      }
    },
  },
  /** Phoenix, Undying: a ring as the unit pulls itself back up (the "melt" pose). */
  undying: { dur: 0.75, over: (c, u, [q]) => ring(c, q.x, feet(q), q.r * 1.7, COL.green, (u - 0.3) / 0.4, 0.25) },
} satisfies Record<string, InkFx>;

export type InkFxName = keyof typeof INK_FX;
/** Seconds a relayed number takes from one unit to the next. */
export const RELAY_HOP = 0.32;

// ---- moves: what happens to a unit itself ----

export interface Move {
  /** Offsets in px. */
  dx?: number;
  dy?: number;
  turn?: number;
  /** Stretch, from the feet. */
  sx?: number;
  sy?: number;
  alpha?: number;
  /** A colour laid over the drawing, and how strongly. */
  tint?: [string, number];
  /** Where in the queue it's shown, instead of sliding there. */
  spot?: number;
}
type MoveFn = (u: number, s: Spot[], n: number) => Move;

export const MOVES = {
  /** Charge: lean back, then run at the target (`s`: itself, its target). `u` 0 is the start of the swing. */
  dash: { dur: 0.62, at: (u, [a, b]) => ({ dx: (b.x - a.x) * 0.6 * inn(u / 0.24) * (1 - e01(u, 0.38, 0.6)) }) },
  lean: { dur: 0.3, at: (u, [a]) => ({ dx: -dir(a) * a.r * 0.35 * io(u / 0.24), turn: -dir(a) * 0.12 * io(u / 0.24) }) },
  /** The killing blow: white, thrown back a little, held. */
  struck: { dur: 0.3, at: (u, [q]) => ({ dx: -dir(q) * q.r * 0.28 * out(u / 0.3), turn: -dir(q) * 0.16 * out(u / 0.3), tint: ["#fff", 0.75 * (1 - k01(u, 0, 0.16))] }) },
  /** Evasion: gone for a moment. */
  gone: { dur: 0.3, at: (u) => ({ alpha: u > 0.05 ? 0 : 1 }) },
  /** Riposte: gone, then behind its attacker (`s`: itself, the attacker), then home. */
  behind: {
    dur: 0.56,
    at: (u, [a, b]) => (u < 0.1 || u > 0.48 ? { alpha: u < 0.04 ? 1 : 0 } : { dx: b.x - a.x + dir(a) * b.r * 1.15, sx: -1 }),
  },
  /** First strike: the slower unit is held, grey, until the blow has landed. */
  grey: { dur: 0.42, at: (u) => ({ tint: ["#8f88a0", 0.75 * (1 - e01(u, 0.3, 0.42))] }) },
  /** An Acolyte pales as its health leaves it. */
  pale: { dur: 0.6, at: (u) => ({ tint: ["#7c6f92", 0.5 * arc(u, 0, 0.6)] }) },
  /** Fortify. */
  swell: {
    dur: 1.3,
    at: (u) => {
      const z = lerp(u < 0.34 ? 1 + 0.24 * e01(u, 0.04, 0.34) : 1.24 - 0.16 * out((u - 0.34) / 0.12), 1, e01(u, 0.9, 1.3));
      return { sx: z, sy: z };
    },
  },
  /** Feint: it crouches like a spring. */
  coil: { dur: 0.4, at: (u) => ({ sx: 1 + 0.18 * arc(u, 0, 0.4), sy: 1 - 0.14 * arc(u, 0, 0.4) }) },
  /** The next unit leaps from its row (`n`: its old spot) to the front, and lands with a squash. */
  leap: {
    dur: 0.48,
    at: (u, [q], n) => {
      const t = io(u / 0.34), land = arc(u, 0.34, 0.48);
      return { spot: n * (1 - t), dy: -q.r * 1.1 * arc(u, 0, 0.34), sx: 1 + 0.16 * land, sy: 1 - 0.1 * land };
    },
  },
} satisfies Record<string, { dur: number; at: MoveFn }>;
export type MoveName = keyof typeof MOVES;

/** The places an effect plays between, as they are now (null: the canvas is gone). */
export type Places = () => Spot[] | null;

interface Live {
  fx: InkFx;
  t0: number;
  /** Real ms per second of the effect. */
  pace: number;
  places: Places;
  o: InkFxOpts;
}

/** The effects playing now, and the units being moved. One per board (FxLayer owns it). */
export class InkLayer {
  private live: Live[] = [];
  private moves = new Map<string, { move: MoveName; t0: number; pace: number; places: Places; n: number }>();

  add(name: InkFxName, places: Places, now: number, pace: number, o: InkFxOpts = {}): void {
    this.live.push({ fx: INK_FX[name], t0: now, pace, places, o });
  }
  /** Give a unit a move. Under Reduce Motion units stay put: the effects alone tell what happened. */
  move(id: string, move: MoveName, places: Places, now: number, pace: number, n = 0): void {
    if (!prefersReducedMotion()) this.moves.set(id, { move, t0: now, pace, places, n });
  }
  /** What a unit's move is doing to it now. */
  moveOf(id: string, now: number): Move | null {
    const m = this.moves.get(id);
    if (!m) return null;
    const u = (now - m.t0) / m.pace, def = MOVES[m.move];
    const s = u < def.dur ? m.places() : null;
    if (!s) {
      this.moves.delete(id);
      return null;
    }
    return (def.at as MoveFn)(Math.max(0, u), s, m.n);
  }
  draw(c: Ctx, now: number, layer: "under" | "over"): void {
    if (layer === "under") {
      this.live = this.live.filter((e) => now - e.t0 < e.fx.dur * e.pace);
      // A unit that left mid-move is never asked about again.
      for (const [id, m] of this.moves) if (now - m.t0 >= MOVES[m.move].dur * m.pace) this.moves.delete(id);
    }
    const still = prefersReducedMotion();
    for (const e of this.live) {
      const f = e.fx[layer];
      const s = f && now >= e.t0 ? e.places() : null;
      if (!f || !s) continue;
      let u = (now - e.t0) / e.pace;
      if (u >= e.fx.dur) continue;
      c.save();
      if (still) {
        // Reduce Motion: one still moment that fades in and out.
        c.globalAlpha *= Math.min(1, arc(u, 0, e.fx.dur) * 1.6);
        u = e.fx.dur * 0.42;
      }
      f(c, u, s, e.o);
      c.restore();
    }
  }
  busy(): boolean {
    return this.live.length > 0 || this.moves.size > 0;
  }
  clear(): void {
    this.live = [];
    this.moves.clear();
  }
}
