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

export interface View {
  aim: Vec[] | null;
  count: number;
  speed: number;
  /** Endless: visual drop offset in board units (slides bricks into place). */
  drop: number;
  dangerRow: { y0: number; y1: number } | null;
  now: number;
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
  private sprites = new Map<Brick, { c: HTMLCanvasElement; x: number; y: number; w: number; h: number }>();
  private paths = new WeakMap<Brick, Path2D>();
  private shards: Shard[] = [];
  private rings: Ring[] = [];
  private pops: Pop[] = [];
  private shake = 0;
  private reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  private R = rng(99);

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext("2d")!;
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

  /** Forget cached brick art (new stage). */
  reset(): void {
    this.sprites.clear();
    this.shards = [];
    this.rings = [];
    this.pops = [];
  }

  private path(b: Brick): Path2D {
    let p = this.paths.get(b);
    if (!p) { p = pathOf(b.pts); this.paths.set(b, p); }
    return p;
  }

  private buildBg(): HTMLCanvasElement {
    const c = document.createElement("canvas");
    c.width = this.canvas.width;
    c.height = this.canvas.height;
    const g = c.getContext("2d")!;
    g.scale(this.dpr, this.dpr);
    g.fillStyle = "#e4d9c6";
    g.fillRect(0, 0, this.w, this.h);
    g.save();
    g.translate(this.ox, this.oy);
    g.scale(this.s, this.s);
    // the sheet the board sits on, with a soft shadow so its edges read as walls
    g.save();
    g.shadowColor = "rgba(70,45,20,0.25)";
    g.shadowBlur = 10 * this.s;
    g.shadowOffsetY = 3 * this.s;
    g.fillStyle = SHEET;
    g.fillRect(0, 0, BOARD.w, BOARD.h);
    g.restore();
    g.beginPath();
    g.rect(0, 0, BOARD.w, BOARD.h);
    g.clip();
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
    if (sp) return sp;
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
    if (b.type === "tnt") {
      g.fillStyle = PAPER.red;
      g.font = `700 ${Math.min(10, (x1 - x0) * 0.4)}px ${FONT}`;
      g.textAlign = "center";
      g.fillText("✸", b.c[0], y0 + (y1 - y0) * 0.32);
    }
    sp = { c, x: x0 - pad, y: y0 - pad, w, h };
    this.sprites.set(b, sp);
    return sp;
  }

  /** Turn simulation events into effects and sound. */
  consume(sim: Sim): void {
    const ev = sim.events;
    sim.events = [];
    for (const e of ev) this.onEvent(e);
  }

  private onEvent(e: SimEvent): void {
    switch (e.t) {
      case "hit":
        sfx.hit(e.crit);
        if (e.crit) this.pops.push({ x: e.x, y: e.y - 6, text: "×3", t: 0, color: PAPER.red });
        break;
      case "break": {
        sfx.tear();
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
        if (!this.reduced) this.shake = Math.max(this.shake, 0.18);
        break;
      case "pickup":
        sfx.pick(e.p.kind === "plus");
        this.pops.push({ x: e.p.x, y: e.p.y - 10, text: e.p.kind === "plus" ? "+1" : "+coin", t: 0, color: e.p.kind === "plus" ? INK : "#b08a2e" });
        break;
      case "fire":
        sfx.fire();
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
    for (const p of sim.pickups) if (!p.taken) this.pickup(p, v.now);
    for (const b of sim.bricks) if (b.alive) this.brick(b, v);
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

    if (v.aim) this.aim(v.aim);

    // balls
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

  private brick(b: Brick, v: View): void {
    const ctx = this.ctx, sp = this.sprite(b);
    ctx.drawImage(sp.c, sp.x, sp.y, sp.w, sp.h);
    if (b.type === "wall") return;
    const path = this.path(b);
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
      const fl = 0.7 + 0.3 * Math.sin(v.now * 12 + b.id);
      ctx.fillStyle = `rgba(244,162,97,${0.35 * fl})`;
      ctx.fill(path);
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
    const col = kind === "basic" || child ? "#fffdf8" : KINDS[kind].color;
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
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    ctx.fill();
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
