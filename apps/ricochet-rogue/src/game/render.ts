// Origami look for the board: folded paper bricks with soft paper shadows, a
// cream paper ball, a dashed cut-line aim guide. Each brick's paper (shadow,
// fold, crease) is drawn once into its own small canvas; a frame only places
// those and writes the numbers, which keeps iPhones at full frame rate.
// No ctx.filter, no roundRect: both misbehave in Safari.

import { BOARD, type Vec, rng } from "./geom";
import { KINDS, type Kind } from "./content";
import type { Brick, Pickup, Sim, SimEvent } from "./engine";
import { PAPER } from "./stages";
import { sfx } from "./audio";
import { reducedMotion } from "../settings";

export const FONT = 'Futura, "Avenir Next", "Trebuchet MS", system-ui, sans-serif';
const INK = "#3d3328";
const SHEET = "#f1e9da";

function hex2rgb(h: string): [number, number, number] {
  const n = parseInt(h.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}
function mix(a: string, b: string, t: number): string {
  const A = hex2rgb(a), B = hex2rgb(b);
  return "#" + [0, 1, 2].map((i) => Math.round(A[i] + (B[i] - A[i]) * t).toString(16).padStart(2, "0")).join("");
}
const shade = (h: string, amt: number) => (amt < 0 ? mix(h, "#000000", -amt) : mix(h, "#ffffff", amt));
const lum = (h: string) => { const [r, g, b] = hex2rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
const hexRgb = (h: string) => hex2rgb(h).join(",");
/** The highest point of a polygon's outline straight above or below x (null if x misses it). */
function topAt(pts: Vec[], x: number): number | null {
  let best: number | null = null;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
    if ((x < Math.min(x0, x1)) || (x > Math.max(x0, x1)) || x0 === x1) continue;
    const y = y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
    if (best == null || y < best) best = y;
  }
  return best;
}

// ---------- world backgrounds ----------
// Kept pale and low-contrast so bricks and the dark balls stay easy to read.

const SHEETS: Record<string, string[]> = {
  house: [SHEET, SHEET, SHEET, SHEET, SHEET],
  sea: ["#edf3ef", "#edf3ef", "#e4eeee", "#dbe6ea", "#d7e1e8"],
  sky: ["#f0f2f6", "#f0f2f6", "#eaedf6", "#e5e3f0", "#e1deee"],
};
function sheetColor(t: { env: string; act: number }): string {
  return (SHEETS[t.env] ?? SHEETS.house)[Math.min(4, Math.max(0, t.act))];
}

/** A paper cloud: overlapping circles with a soft shadow under them. */
function cloud(g: CanvasRenderingContext2D, x: number, y: number, w: number, a: number) {
  const puffs: [number, number, number][] = [[-0.32, 0.1, 0.24], [-0.1, -0.08, 0.3], [0.16, -0.02, 0.26], [0.36, 0.12, 0.2], [0.02, 0.14, 0.26]];
  g.fillStyle = `rgba(120,130,160,${0.08 * a})`;
  for (const [dx, dy, r] of puffs) { g.beginPath(); g.arc(x + dx * w, y + dy * w + 3, r * w, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = `rgba(255,255,255,${0.75 * a})`;
  for (const [dx, dy, r] of puffs) { g.beginPath(); g.arc(x + dx * w, y + dy * w, r * w, 0, Math.PI * 2); g.fill(); }
}

/** A little folded fish, as a faint silhouette. */
function fish(g: CanvasRenderingContext2D, x: number, y: number, s: number, dir: number, col: string) {
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(x - 14 * s * dir, y); g.lineTo(x, y - 6 * s); g.lineTo(x + 10 * s * dir, y); g.lineTo(x, y + 6 * s); g.closePath();
  g.moveTo(x - 12 * s * dir, y); g.lineTo(x - 20 * s * dir, y - 6 * s); g.lineTo(x - 20 * s * dir, y + 6 * s); g.closePath();
  g.fill();
}

function star4(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  g.beginPath();
  g.moveTo(x, y - r); g.lineTo(x + r * 0.25, y - r * 0.25); g.lineTo(x + r, y); g.lineTo(x + r * 0.25, y + r * 0.25);
  g.lineTo(x, y + r); g.lineTo(x - r * 0.25, y + r * 0.25); g.lineTo(x - r, y); g.lineTo(x - r * 0.25, y - r * 0.25);
  g.closePath(); g.fill();
}

/** Each world's scenery on the sheet: sea waves and fish, or sky clouds and stars. */
function drawScene(g: CanvasRenderingContext2D, t: { env: string; act: number }) {
  const W = BOARD.w, H = BOARD.h, R = rng(17 + t.act * 7), act = Math.min(4, t.act);
  if (t.env === "sea") {
    // deeper water toward the top in later acts
    const deep = [0, 0.04, 0.07, 0.12, 0.15][act];
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, `rgba(47,93,124,${deep})`);
    gr.addColorStop(1, "rgba(47,93,124,0)");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // light rays from the surface in the harbour and reef
    if (act <= 2) {
      g.fillStyle = "rgba(255,255,255,0.22)";
      for (let i = 0; i < 3; i++) { const x = 40 + i * 120 + R() * 30; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 26, 0); g.lineTo(x + 90, H * 0.7); g.lineTo(x + 50, H * 0.7); g.fill(); }
    }
    // the reef: seaweed fronds and paper coral rising from the floor
    if (act === 2) {
      for (let i = 0; i < 7; i++) {
        const x = 20 + i * 55 + R() * 20, h = 90 + R() * 120;
        g.strokeStyle = i % 2 ? "rgba(42,157,143,0.16)" : "rgba(138,154,91,0.16)";
        g.lineWidth = 7; g.lineCap = "round";
        g.beginPath(); g.moveTo(x, H - 30);
        for (let y = 0; y <= h; y += 10) g.lineTo(x + Math.sin(y / 18 + i) * 8, H - 30 - y);
        g.stroke();
      }
      g.fillStyle = "rgba(232,140,163,0.16)";
      for (let i = 0; i < 4; i++) {
        const x = 50 + i * 90 + R() * 20;
        for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + (k - 1.5) * 10, H - 70 - (k % 2) * 16, 9, 0, Math.PI * 2); g.fill(); }
      }
    }
    // the deep: faint glowing specks
    if (act >= 3) {
      g.fillStyle = "rgba(168,218,220,0.35)";
      for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(R() * W, R() * (H - 80), 1 + R() * 1.5, 0, Math.PI * 2); g.fill(); }
    }
    // fish
    for (let i = 0; i < 5; i++) fish(g, 30 + R() * (W - 60), 60 + R() * (H - 200), 0.7 + R() * 0.6, R() < 0.5 ? -1 : 1, "rgba(47,93,124,0.07)");
    // bubbles
    g.strokeStyle = "rgba(47,93,124,0.12)"; g.lineWidth = 1;
    for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(R() * W, R() * (H - 120), 2 + R() * 4, 0, Math.PI * 2); g.stroke(); }
    // paper waves along the bottom: three rows of folded scallops
    const rows: [number, string][] = [[H - 46, "rgba(42,157,143,0.10)"], [H - 30, "rgba(69,123,157,0.12)"], [H - 14, "rgba(47,93,124,0.14)"]];
    rows.forEach(([y, col], k) => {
      g.fillStyle = col;
      g.beginPath(); g.moveTo(0, H);
      for (let x = -((k * 13) % 36); x <= W + 36; x += 36) g.arc(x + 18, y, 18, Math.PI, 0);
      g.lineTo(W, H); g.closePath(); g.fill();
    });
  } else if (t.env === "sky") {
    // dusk creeps down from the top in later acts
    const dusk = [0, 0, 0.08, 0.18, 0.24][act];
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, `rgba(80,70,140,${dusk})`);
    gr.addColorStop(0.7, "rgba(80,70,140,0)");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (act <= 1) {
      // rooftops: a row of folded paper roofs low on the sheet
      g.fillStyle = "rgba(109,89,122,0.12)";
      g.beginPath(); g.moveTo(0, H);
      let x = 0;
      while (x < W) { const w = 40 + R() * 30, h = 30 + R() * 40; g.lineTo(x, H - 40 - h * 0.6); g.lineTo(x + w / 2, H - 40 - h); g.lineTo(x + w, H - 40 - h * 0.6); x += w; }
      g.lineTo(W, H); g.closePath(); g.fill();
    }
    if (act >= 3) {
      g.fillStyle = "rgba(214,173,78,0.6)";
      for (let i = 0; i < 18; i++) star4(g, R() * W, R() * H * 0.6, 2 + R() * 3);
      // a paper moon
      g.fillStyle = "rgba(255,250,235,0.6)";
      g.beginPath(); g.arc(W - 60, 70, 26, 0, Math.PI * 2); g.fill();
      g.fillStyle = sheetColor(t);
      g.beginPath(); g.arc(W - 48, 62, 22, 0, Math.PI * 2); g.fill();
    }
    // clouds, more of them in the cloud act
    const n = act === 2 ? 6 : 4;
    for (let i = 0; i < n; i++) cloud(g, 30 + R() * (W - 60), 60 + R() * (H - 220), 60 + R() * 50, act >= 3 ? 0.5 : 1);
  }
}

export const fmt = (n: number) => (n >= 10000 ? Math.round(n / 1000) + "k" : n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "k" : String(Math.ceil(n)));

function pathOf(p: Vec[]): Path2D {
  const path = new Path2D();
  p.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  return path;
}

interface Shard { x: number; y: number; vx: number; vy: number; a: number; va: number; s: number; color: string; life: number; t: number }
interface Ring { x: number; y: number; r: number; t: number }
interface Pop { x: number; y: number; text: string; t: number; color: string }
interface Confetti { x: number; y: number; vx: number; vy: number; a: number; va: number; color: string; t: number }
export interface Consumed { breaks: number; booms: number }

export interface View {
  aim: Vec[] | null;
  count: number;
  speed: number;
  /** Endless: visual drop offset in board units (slides bricks into place). */
  drop: number;
  dangerRow: { y0: number; y1: number } | null;
  now: number;
  /** Faint line along the last shot's first leg. */
  ghost?: Vec[] | null;
  /** Wind direction (-1, 0, 1) for the little arrows. */
  wind?: number;
  /** Swipe-back aim: where the drag started and where the finger is (board units). */
  pull?: { from: Vec; to: Vec; ok: boolean } | null;
}

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private s = 1;
  private ox = 0;
  private oy = 0;
  private dpr = 1;
  private w = 0;
  private h = 0;
  private bg: HTMLCanvasElement | null = null;
  private sprites = new Map<Brick, { c: HTMLCanvasElement; x: number; y: number; w: number; h: number; ver: number; bx: number; by: number }>();
  private paths = new WeakMap<Brick, { p: Path2D; ver: number; bx: number; by: number }>();
  private confetti: Confetti[] = [];
  private combo = 0;
  private comboT = 0;
  private nudge: Vec = [0, 0];
  private windX = 0;
  /** Launch puffs at the launcher, one per ball fired. */
  private puffs: { x: number; t: number }[] = [];
  private fireX = BOARD.w / 2;
  private shards: Shard[] = [];
  private rings: Ring[] = [];
  private pops: Pop[] = [];
  private shake = 0;
  private get reduced(): boolean { return reducedMotion(); }
  private R = rng(99);
  /** The desk colour around the sheet. */
  desk = "#e4d9c6";
  /** The world and act, for the sheet's art (see buildBg). */
  theme: { env: string; act: number } = { env: "house", act: 1 };

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext("2d")!;
  }

  /** Draws one brick, centred and scaled to fit this canvas (the brick guide). */
  icon(b: Brick, cssW: number, cssH: number, dpr: number, now = 0): void {
    this.dpr = Math.min(3, dpr);
    this.canvas.width = Math.round(cssW * this.dpr);
    this.canvas.height = Math.round(cssH * this.dpr);
    const [x0, y0, x1, y1] = b.bb, pad = 5;
    this.s = Math.min(cssW / (x1 - x0 + pad * 2), cssH / (y1 - y0 + pad * 2));
    this.sprites.clear();
    const k = this.s * this.dpr;
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(k, 0, 0, k, (cssW / 2 - ((x0 + x1) / 2) * this.s) * this.dpr, (cssH / 2 - ((y0 + y1) / 2) * this.s) * this.dpr);
    this.brick(b, { aim: null, count: 0, speed: 1, drop: 0, dangerRow: null, now });
  }

  resize(cssW: number, cssH: number, dpr: number): void {
    this.dpr = Math.min(3, dpr);
    this.w = cssW;
    this.h = cssH;
    this.canvas.width = Math.round(cssW * this.dpr);
    this.canvas.height = Math.round(cssH * this.dpr);
    this.s = Math.min(cssW / BOARD.w, cssH / BOARD.h);
    this.ox = (cssW - BOARD.w * this.s) / 2;
    this.oy = (cssH - BOARD.h * this.s) / 2;
    this.bg = null;
    this.sprites.clear();
  }

  toBoard(cssX: number, cssY: number): Vec {
    return [(cssX - this.ox) / this.s, (cssY - this.oy) / this.s];
  }

  /** Change the world/act art; the sheet is redrawn on the next frame. */
  setTheme(t: { env: string; act: number }, desk: string): void {
    if (t.env === this.theme.env && t.act === this.theme.act && desk === this.desk) return;
    this.theme = t;
    this.desk = desk;
    this.bg = null;
  }

  /** Forget cached brick art (new stage). */
  reset(): void {
    this.sprites.clear();
    this.shards = [];
    this.rings = [];
    this.pops = [];
    this.confetti = [];
    this.combo = 0;
  }

  private path(b: Brick): Path2D {
    let p = this.paths.get(b);
    if (!p || p.ver !== b.ver || p.bx !== b.bb[0] || p.by !== b.bb[1]) { p = { p: pathOf(b.pts), ver: b.ver, bx: b.bb[0], by: b.bb[1] }; this.paths.set(b, p); }
    return p.p;
  }

  private buildBg(): HTMLCanvasElement {
    const c = document.createElement("canvas");
    c.width = this.canvas.width;
    c.height = this.canvas.height;
    const g = c.getContext("2d")!;
    g.scale(this.dpr, this.dpr);
    g.fillStyle = this.desk;
    g.fillRect(0, 0, this.w, this.h);
    g.save();
    g.translate(this.ox, this.oy);
    g.scale(this.s, this.s);
    // the sheet the board sits on, with a soft shadow so its edges read as walls
    g.save();
    g.shadowColor = "rgba(70,45,20,0.25)";
    g.shadowBlur = 10 * this.s;
    g.shadowOffsetY = 3 * this.s;
    g.fillStyle = sheetColor(this.theme);
    g.fillRect(0, 0, BOARD.w, BOARD.h);
    g.restore();
    g.beginPath();
    g.rect(0, 0, BOARD.w, BOARD.h);
    g.clip();
    drawScene(g, this.theme);
    g.fillStyle = "rgba(0,0,0,0.035)";
    g.beginPath(); g.moveTo(0, 0); g.lineTo(BOARD.w, 400); g.lineTo(BOARD.w, 0); g.fill();
    g.fillStyle = "rgba(255,255,255,0.3)";
    g.beginPath(); g.moveTo(0, 600); g.lineTo(BOARD.w, 210); g.lineTo(0, 210); g.fill();
    const R = rng(3);
    g.strokeStyle = "rgba(90,70,40,0.08)";
    g.lineWidth = 0.6;
    for (let i = 0; i < 170; i++) {
      const x = R() * BOARD.w, y = R() * BOARD.h;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 16, y + (R() - 0.5) * 6); g.stroke();
    }
    g.strokeStyle = "rgba(61,51,40,0.3)";
    g.lineWidth = 1;
    g.setLineDash([6, 4]);
    g.beginPath(); g.moveTo(0, BOARD.h - 0.5); g.lineTo(BOARD.w, BOARD.h - 0.5); g.stroke();
    g.restore();
    return c;
  }

  private sprite(b: Brick) {
    let sp = this.sprites.get(b);
    if (sp && sp.ver === b.ver) return sp;
    const pad = 8, [x0, y0, x1, y1] = b.bb, w = x1 - x0 + pad * 2, h = y1 - y0 + pad * 2, k = this.s * this.dpr;
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.ceil(w * k));
    c.height = Math.max(1, Math.ceil(h * k));
    const g = c.getContext("2d")!;
    g.scale(k, k);
    g.translate(pad - x0, pad - y0);
    const path = pathOf(b.pts), R = rng(Math.floor(b.c[0] * 13 + b.c[1] * 7) + 1);
    const base = b.type === "gold" ? PAPER.gold : b.color;
    const col = b.type === "wall" ? base : shade(base, (R() - 0.55) * 0.22);
    g.save();
    g.shadowColor = "rgba(70,45,20,0.3)";
    g.shadowBlur = 5 * k;
    g.shadowOffsetY = 2.5 * k;
    g.shadowOffsetX = 0.8 * k;
    g.fillStyle = col;
    g.fill(path);
    g.restore();
    g.save();
    g.clip(path);
    // the fold: one half a shade darker
    if (b.pts.length > 3) {
      g.fillStyle = "rgba(0,0,0,0.11)";
      g.beginPath(); g.moveTo(x0, y1); g.lineTo(x1, y0); g.lineTo(x1, y1); g.fill();
    }
    if (b.type === "arm") {
      g.strokeStyle = "rgba(255,255,255,0.35)";
      g.lineWidth = 1.2;
      for (let x = x0 - (y1 - y0); x < x1; x += 5) { g.beginPath(); g.moveTo(x, y1); g.lineTo(x + (y1 - y0), y0); g.stroke(); }
    }
    if (b.type === "gold") {
      g.fillStyle = "rgba(255,255,255,0.35)";
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + (x1 - x0) * 0.45, y0); g.lineTo(x0, y0 + (y1 - y0) * 0.45); g.fill();
    }
    if (b.type === "wall") {
      g.strokeStyle = "rgba(90,80,70,0.5)";
      g.lineWidth = 1;
      g.setLineDash([2, 2]);
      g.stroke(path);
    }
    g.restore();
    // crease along the longest edge
    let li = 0, lm = 0;
    b.pts.forEach((p, i) => { const q = b.pts[(i + 1) % b.pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > lm) { lm = l; li = i; } });
    const p = b.pts[li], q = b.pts[(li + 1) % b.pts.length];
    g.strokeStyle = "rgba(255,255,255,0.5)";
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
    // shape marks, so special bricks read without colour
    const mark = (ch: string, color: string) => {
      g.fillStyle = color;
      g.font = `700 ${Math.max(6, Math.min(10, (x1 - x0) * 0.4))}px ${FONT}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(ch, b.c[0], y0 + (y1 - y0) * 0.24);
    };
    if (b.type === "tnt") mark("✸", PAPER.red);
    if (b.type === "purse") mark("¢", "#7a5a12");
    if (b.type === "regen") mark("↻", "rgba(255,255,255,0.85)");
    if (b.type === "seed") mark("✿", "#fffaf0");
    if (b.type === "ink") mark("●", "#11131f");
    if (b.type === "key") {
      g.strokeStyle = "#7a5a12"; g.lineWidth = 1.4;
      g.beginPath(); g.arc(b.c[0] - 4, y0 + (y1 - y0) * 0.24, 2.4, 0, Math.PI * 2); g.moveTo(b.c[0] - 1.6, y0 + (y1 - y0) * 0.24); g.lineTo(b.c[0] + 5, y0 + (y1 - y0) * 0.24); g.stroke();
    }
    if (b.type === "mirror") {
      g.save(); g.clip(path);
      g.strokeStyle = "rgba(255,255,255,0.8)"; g.lineWidth = 2;
      for (let x = x0; x < x1 + (y1 - y0); x += 9) { g.beginPath(); g.moveTo(x, y0); g.lineTo(x - (y1 - y0), y1); g.stroke(); }
      g.restore();
    }
    if (b.shield) {
      // the shiny side: edges facing the shield direction
      g.strokeStyle = "#f4f7fa"; g.lineWidth = 2.6; g.lineCap = "round";
      b.pts.forEach((p0, i) => {
        const q0 = b.pts[(i + 1) % b.pts.length], ex = q0[0] - p0[0], ey = q0[1] - p0[1], l = Math.hypot(ex, ey) || 1;
        let nx = ey / l, ny = -ex / l;
        const mx = (p0[0] + q0[0]) / 2 - b.c[0], my = (p0[1] + q0[1]) / 2 - b.c[1];
        if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }
        if (nx * b.shield![0] + ny * b.shield![1] > 0.55) { g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(q0[0], q0[1]); g.stroke(); }
      });
    }
    sp = { c, x: x0 - pad, y: y0 - pad, w, h, ver: b.ver, bx: x0, by: y0 };
    this.sprites.set(b, sp);
    return sp;
  }

  /** Turn simulation events into effects and sound. */
  consume(sim: Sim): Consumed {
    const ev = sim.events;
    sim.events = [];
    const out: Consumed = { breaks: 0, booms: 0 };
    for (const e of ev) {
      if (e.t === "break") out.breaks++;
      if (e.t === "boom") out.booms++;
      if (e.t === "fire" && sim.stats.fired === 1) { this.combo = 0; sfx.shotStart(); }
      this.onEvent(e);
    }
    return out;
  }

  private onEvent(e: SimEvent): void {
    switch (e.t) {
      case "hit":
        sfx.hit(e.crit, e.blocked ? "blocked" : e.b.type === "arm" || e.b.tempArm > 0 ? "arm" : undefined);
        if (e.crit) this.pops.push({ x: e.x, y: e.y - 6, text: "×3", t: 0, color: PAPER.red });
        break;
      case "clear":
        if (!this.reduced) for (let i = 0; i < 70; i++) {
          const cols = [PAPER.red, PAPER.gold, PAPER.teal, PAPER.blue, PAPER.pink, PAPER.orange];
          this.confetti.push({ x: this.R() * BOARD.w, y: -10 - this.R() * 80, vx: (this.R() - 0.5) * 60, vy: 60 + this.R() * 120, a: this.R() * 6, va: (this.R() - 0.5) * 10, color: cols[i % cols.length], t: 0 });
        }
        break;
      case "break": {
        sfx.tear();
        this.combo++;
        this.comboT = 0;
        const b = e.b, n = this.reduced ? 0 : Math.min(6, 3 + Math.round((b.bb[2] - b.bb[0]) / 20));
        for (let i = 0; i < n; i++) {
          const x = b.bb[0] + this.R() * (b.bb[2] - b.bb[0]), y = b.bb[1] + this.R() * (b.bb[3] - b.bb[1]);
          const a = Math.atan2(y - b.c[1], x - b.c[0]) + (this.R() - 0.5);
          const sp = 60 + this.R() * 120;
          this.shards.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, a: this.R() * 6, va: (this.R() - 0.5) * 14, s: 4 + this.R() * 6, color: b.type === "gold" ? PAPER.gold : b.color, life: 0.6 + this.R() * 0.4, t: 0 });
        }
        if (this.shards.length > 260) this.shards.splice(0, this.shards.length - 260);
        break;
      }
      case "boom":
        sfx.boom();
        this.rings.push({ x: e.x, y: e.y, r: e.r, t: 0 });
        if (!this.reduced) {
          this.shake = Math.max(this.shake, 0.18);
          // a soft nudge toward the blast
          this.nudge = [(e.x - BOARD.w / 2) * 0.012, (e.y - BOARD.h / 2) * 0.012];
        }
        break;
      case "pickup":
        sfx.pick(e.p.kind === "plus");
        this.pops.push({ x: e.p.x, y: e.p.y - 10, text: e.p.kind === "plus" ? "+1" : e.p.kind === "chest" ? "relic!" : "+coin", t: 0, color: e.p.kind === "plus" ? INK : "#b08a2e" });
        break;
      case "fire":
        sfx.fire();
        this.puffs.push({ x: this.fireX, t: 0 });
        if (this.puffs.length > 12) this.puffs.shift();
        break;
      case "land":
        break;
    }
  }

  draw(sim: Sim, v: View, dt: number): void {
    const ctx = this.ctx;
    if (!this.bg) this.bg = this.buildBg();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.bg, 0, 0);
    let sx = 0, sy = 0;
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt);
      const m = this.shake * 16;
      sx = (this.R() - 0.5) * m; sy = (this.R() - 0.5) * m;
    }
    this.nudge = [this.nudge[0] * Math.max(0, 1 - dt * 6), this.nudge[1] * Math.max(0, 1 - dt * 6)];
    sx += this.nudge[0] * this.s; sy += this.nudge[1] * this.s;
    const k = this.s * this.dpr;
    ctx.setTransform(k, 0, 0, k, (this.ox + sx) * this.dpr, (this.oy + sy) * this.dpr);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-10, -10, BOARD.w + 20, BOARD.h + 10);
    ctx.clip();

    if (v.dangerRow) {
      const pulse = 0.08 + 0.05 * Math.sin(v.now * 5);
      ctx.fillStyle = `rgba(230,57,70,${pulse})`;
      ctx.fillRect(0, v.dangerRow.y0, BOARD.w, v.dangerRow.y1 - v.dangerRow.y0);
    }

    ctx.save();
    if (v.drop) ctx.translate(0, v.drop);
    for (const p of sim.pickups) if (!p.taken && p.kind !== "chest") this.pickup(p, v.now);
    for (const b of sim.bricks) if (b.alive) this.brick(b, v);
    for (const p of sim.pickups) if (!p.taken && p.kind === "chest") this.chest(p);
    ctx.restore();

    // effects
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      s.t += dt;
      if (s.t > s.life) { this.shards.splice(i, 1); continue; }
      s.vy += 700 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.a += s.va * dt;
      ctx.save();
      ctx.globalAlpha = 1 - s.t / s.life;
      ctx.translate(s.x, s.y);
      ctx.rotate(s.a);
      ctx.fillStyle = s.color;
      ctx.beginPath(); ctx.moveTo(-s.s / 2, s.s / 3); ctx.lineTo(s.s / 2, s.s / 3); ctx.lineTo(0, -s.s / 2); ctx.fill();
      ctx.restore();
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.t += dt;
      if (r.t > 0.4) { this.rings.splice(i, 1); continue; }
      const f = r.t / 0.4;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r * (0.4 + 0.6 * f), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(230,57,70,${0.7 * (1 - f)})`;
      ctx.lineWidth = 3 * (1 - f) + 1;
      ctx.stroke();
    }

    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.t += dt;
      if (c.t > 2.2 || c.y > BOARD.h + 10) { this.confetti.splice(i, 1); continue; }
      c.x += c.vx * dt + Math.sin(c.t * 4 + i) * 0.4; c.y += c.vy * dt; c.a += c.va * dt;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.a);
      ctx.scale(1, Math.cos(c.t * 6 + i));
      ctx.fillStyle = c.color;
      ctx.fillRect(-3, -2, 6, 4);
      ctx.restore();
    }

    if (v.wind) {
      // gusts: arrows drift faster and darker as the wind rises; a meter shows how strong
      const w = Math.abs(v.wind), dir = Math.sign(v.wind);
      this.windX = (this.windX + dt * (25 + 90 * w) * dir) % 1000;
      ctx.fillStyle = `rgba(61,51,40,${0.12 + 0.3 * w})`;
      ctx.font = `400 ${12 + 6 * w}px ${FONT}`;
      ctx.textAlign = "center";
      for (let i = 0; i < 5; i++) {
        const span = BOARD.w + 40;
        const x = (((this.windX + i * 83) % span) + span) % span - 20;
        ctx.fillText(dir > 0 ? "〉" : "〈", x, 430 + (i % 3) * 34);
      }
      const mx = BOARD.w - 70, my = 14;
      ctx.fillStyle = "rgba(61,51,40,0.12)";
      ctx.fillRect(mx, my, 56, 5);
      ctx.fillStyle = `rgba(42,157,143,${0.6 + 0.4 * w})`;
      ctx.fillRect(dir > 0 ? mx : mx + 56 - 56 * w, my, 56 * w, 5);
      ctx.fillStyle = "rgba(61,51,40,0.55)";
      ctx.font = `400 10px ${FONT}`;
      ctx.textAlign = "right";
      ctx.fillText(dir > 0 ? "wind ›" : "‹ wind", mx - 4, my + 6);
    }
    if (v.ghost && v.ghost.length > 1 && !v.aim) {
      ctx.save();
      ctx.strokeStyle = "rgba(61,51,40,0.16)";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      v.ghost.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
      ctx.restore();
    }
    if (v.pull) {
      const { from, to, ok } = v.pull;
      ctx.save();
      ctx.strokeStyle = ok ? "rgba(61,51,40,0.28)" : "rgba(230,57,70,0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(from[0], from[1]); ctx.lineTo(to[0], to[1]); ctx.stroke();
      ctx.fillStyle = ok ? "rgba(61,51,40,0.3)" : "rgba(230,57,70,0.4)";
      ctx.beginPath(); ctx.arc(from[0], from[1], 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(to[0], to[1], 7, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    if (v.aim) this.aim(v.aim);

    // launch puffs: a quick ring at the launcher for each ball fired
    this.fireX = sim.launcherX;
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i];
      p.t += dt;
      if (p.t > 0.25) { this.puffs.splice(i, 1); continue; }
      const f = p.t / 0.25;
      ctx.beginPath();
      ctx.arc(p.x, BOARD.h - 6, 6 + f * 12, Math.PI, Math.PI * 2);
      ctx.strokeStyle = `rgba(230,57,70,${0.6 * (1 - f)})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // balls, each with a short trail so they read against the paper
    for (const b of sim.ballList()) {
      const sp = Math.hypot(b.vx, b.vy) || 1, len = Math.min(26, b.r * 4);
      const tx = b.x - (b.vx / sp) * len, ty = b.y - (b.vy / sp) * len;
      const g = ctx.createLinearGradient(tx, ty, b.x, b.y);
      const col = b.kind === "basic" || b.child ? "61,51,40" : hexRgb(KINDS[b.kind].color);
      g.addColorStop(0, `rgba(${col},0)`);
      g.addColorStop(1, `rgba(${col},0.45)`);
      ctx.strokeStyle = g;
      ctx.lineWidth = b.r * 1.3;
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    for (const b of sim.ballList()) this.ball(b.x, b.y, b.r, b.kind, b.child);

    // launcher
    if (sim.phase !== "fire" || sim.inFlight > 0) {
      const lx = sim.launcherX;
      if (sim.phase !== "fire" || sim.queue.length) this.ball(lx, BOARD.h - 6, 6, "basic", false);
      const n = sim.phase === "fire" ? sim.queue.length : v.count;
      if (n > 0) {
        ctx.font = `500 13px ${FONT}`;
        ctx.fillStyle = INK;
        ctx.textAlign = lx > BOARD.w - 50 ? "right" : "left";
        ctx.textBaseline = "alphabetic";
        ctx.fillText("×" + n, lx > BOARD.w - 50 ? lx - 12 : lx + 12, BOARD.h - 2);
      }
    }
    if (sim.phase === "fire" && sim.nextX != null) {
      ctx.globalAlpha = 0.5;
      this.ball(sim.nextX, BOARD.h - 6, 6, "basic", false);
      ctx.globalAlpha = 1;
    }

    this.comboT += dt;
    if (this.combo >= 8 && this.comboT < 1.4) {
      ctx.globalAlpha = Math.min(1, 1.4 - this.comboT);
      ctx.font = `600 ${Math.min(26, 14 + this.combo / 6)}px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = INK;
      ctx.fillText(`×${this.combo} torn`, BOARD.w / 2, 26);
      ctx.globalAlpha = 1;
    }
    for (let i = this.pops.length - 1; i >= 0; i--) {
      const p = this.pops[i];
      p.t += dt;
      if (p.t > 0.8) { this.pops.splice(i, 1); continue; }
      ctx.globalAlpha = 1 - p.t / 0.8;
      ctx.font = `600 11px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y - p.t * 24);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  private chest(p: Pickup): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = "rgba(70,45,20,0.2)";
    ctx.fillRect(-10, -5, 22, 16);
    ctx.fillStyle = p.locked ? "#9a8a70" : PAPER.gold;
    ctx.fillRect(-11, -7, 22, 15);
    ctx.fillStyle = "rgba(0,0,0,0.15)";
    ctx.fillRect(-11, -1, 22, 2);
    ctx.font = `600 9px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = INK;
    ctx.fillText(p.locked ? "🔒︎" : "★", 0, 1);
    ctx.restore();
  }

  private brick(b: Brick, v: View): void {
    const ctx = this.ctx, path = this.path(b);
    if (!b.ghostOn) {
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = b.color;
      ctx.fill(path);
      ctx.globalAlpha = 0.7;
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.8;
      ctx.stroke(path);
      ctx.restore();
      return;
    }
    const sp = this.sprite(b);
    // drifting bricks move without re-caching: draw the art where the box is now
    ctx.drawImage(sp.c, sp.x + b.bb[0] - sp.bx, sp.y + b.bb[1] - sp.by, sp.w, sp.h);
    if (b.type === "wall") return;
    if (b.role === "drifter") {
      ctx.fillStyle = "rgba(255,250,240,0.85)";
      ctx.font = `500 9px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillText("⇆", b.c[0], b.bb[3] - 2);
    }
    if (b.tempArm > 0) {
      ctx.save();
      ctx.clip(path);
      ctx.fillStyle = "rgba(154,161,166,0.55)";
      ctx.fill(path);
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 1.2;
      for (let x = b.bb[0] - (b.bb[3] - b.bb[1]); x < b.bb[2]; x += 5) { ctx.beginPath(); ctx.moveTo(x, b.bb[3]); ctx.lineTo(x + (b.bb[3] - b.bb[1]), b.bb[1]); ctx.stroke(); }
      ctx.restore();
    }
    const worn = 1 - b.hp / b.max;
    if (worn > 0.02) {
      ctx.fillStyle = `rgba(250,246,238,${worn * 0.42})`;
      ctx.fill(path);
    }
    if (b.hitAge < 0.12) {
      ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - b.hitAge / 0.12)})`;
      ctx.fill(path);
    }
    if (b.burn > 0) {
      // burning: hot orange wash, glowing edge and little flames on top
      const fl = 0.7 + 0.3 * Math.sin(v.now * 12 + b.id);
      ctx.fillStyle = `rgba(244,120,40,${0.4 * fl})`;
      ctx.fill(path);
      ctx.strokeStyle = `rgba(230,80,30,${0.75 + 0.25 * Math.sin(v.now * 9 + b.id)})`;
      ctx.lineWidth = 2;
      ctx.stroke(path);
      const w = b.bb[2] - b.bb[0], n = Math.max(1, Math.min(3, Math.round(w / 14)));
      for (let i = 0; i < n; i++) {
        // sit each flame on the shape's own top edge (not its bounding box)
        const fx = b.bb[0] + ((i + 0.5) / n) * w, top = topAt(b.pts, fx);
        if (top == null) continue;
        const fy = top + 1.5;
        const h = 7 + 3 * Math.sin(v.now * (10 + i) + b.id * 3 + i);
        ctx.fillStyle = "rgba(244,162,97,0.95)";
        ctx.beginPath(); ctx.moveTo(fx - 3.5, fy); ctx.quadraticCurveTo(fx - 3, fy - h * 0.6, fx, fy - h); ctx.quadraticCurveTo(fx + 3, fy - h * 0.6, fx + 3.5, fy); ctx.fill();
        ctx.fillStyle = "rgba(230,57,70,0.9)";
        ctx.beginPath(); ctx.moveTo(fx - 1.8, fy); ctx.quadraticCurveTo(fx - 1.5, fy - h * 0.35, fx, fy - h * 0.6); ctx.quadraticCurveTo(fx + 1.5, fy - h * 0.35, fx + 1.8, fy); ctx.fill();
      }
    }
    if (b.lit > 0) {
      ctx.strokeStyle = `rgba(246,196,83,${0.7 + 0.3 * Math.sin(v.now * 6 + b.id)})`;
      ctx.lineWidth = 2;
      ctx.stroke(path);
    }
    if (b.immune) {
      ctx.beginPath();
      ctx.arc(b.c[0], b.c[1], Math.max(b.bb[2] - b.bb[0], b.bb[3] - b.bb[1]) / 2 + 5, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(246,196,83,${0.5 + 0.3 * Math.sin(v.now * 4)})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    if (v.dangerRow && b.row != null && b.bb[1] >= v.dangerRow.y0 - 1) {
      ctx.strokeStyle = PAPER.red;
      ctx.lineWidth = 1.5;
      ctx.stroke(path);
    }
    const w = b.bb[2] - b.bb[0], h = b.bb[3] - b.bb[1];
    const size = Math.max(7, Math.min(15, Math.min(w, h) * 0.55, Math.sqrt(w * h) * 0.38));
    const shown = worn > 0.02 ? mix(b.type === "gold" ? PAPER.gold : b.color, "#faf6ee", worn * 0.42) : b.type === "gold" ? PAPER.gold : b.color;
    ctx.font = `600 ${size.toFixed(1)}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = lum(shown) > 0.62 ? INK : "#fffaf0";
    ctx.fillText(fmt(b.hp), b.c[0], b.c[1] + 0.5);
  }

  private pickup(p: Pickup, now: number): void {
    const ctx = this.ctx, bob = this.reduced ? 0 : Math.sin(now * 3 + p.id) * 1.2;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    if (p.kind === "plus") {
      ctx.rotate(0.2);
      ctx.fillStyle = "rgba(70,45,20,0.18)";
      ctx.fillRect(-10, -8, 22, 22);
      ctx.fillStyle = "#fffaf0";
      ctx.fillRect(-11, -11, 22, 22);
      ctx.fillStyle = "rgba(0,0,0,0.06)";
      ctx.beginPath(); ctx.moveTo(-11, 11); ctx.lineTo(11, -11); ctx.lineTo(11, 11); ctx.fill();
      ctx.rotate(-0.2);
      ctx.font = `600 10px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = INK;
      ctx.fillText("+1", 0, 0.5);
    } else {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 + 0.2; ctx.lineTo(Math.cos(a) * 8, Math.sin(a) * 8 + 1.5); }
      ctx.closePath();
      ctx.fillStyle = "rgba(70,45,20,0.2)";
      ctx.fill();
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 + 0.2; ctx.lineTo(Math.cos(a) * 8, Math.sin(a) * 8); }
      ctx.closePath();
      ctx.fillStyle = PAPER.gold;
      ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,0.1)";
      ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.lineTo(6, 6); ctx.lineTo(-6, 6); ctx.fill();
    }
    ctx.restore();
  }

  ball(x: number, y: number, r: number, kind: Kind, child: boolean): void {
    const ctx = this.ctx;
    // basic balls are ink-dark with a light rim so they stand out on the cream sheet
    const plain = kind === "basic" || child;
    const col = plain ? INK : KINDS[kind].color;
    ctx.beginPath();
    ctx.arc(x + 0.6, y + 1.6, r, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(70,45,20,0.22)";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - r, y); ctx.lineTo(x + r * 0.6, y - r * 0.75); ctx.lineTo(x + r, y);
    ctx.arc(x, y, r, 0, Math.PI);
    ctx.fillStyle = plain ? "rgba(0,0,0,0.25)" : "rgba(0,0,0,0.12)";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = plain ? "rgba(255,250,240,0.9)" : "rgba(40,30,20,0.45)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  private aim(pts: Vec[]): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = "rgba(61,51,40,0.6)";
    ctx.lineWidth = 1.3;
    ctx.setLineDash([8, 4, 2, 4]);
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    ctx.restore();
    const e = pts[pts.length - 1];
    ctx.font = `400 13px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = INK;
    ctx.fillText("✂", e[0], e[1]);
  }
}
