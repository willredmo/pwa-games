import type { Side } from "../engine/types";
import { bloodySide, cuteSide } from "./looks";
import { INK_FLOOR, INK_UNITS, type InkMove } from "./ink-art";
import { drawVictory, victoryAt, type VictoryFrame } from "./victory";
import { clamp01, easeInOutSine, easeOutBack, easeOutCubic, prefersReducedMotion, pulse, type Pose } from "./anim";

// The ink units (design/guard2, the user's chosen look): every unit is a small
// program of brush strokes, no pictures. This file turns the game's poses into
// the drawings' own moves and times, and keeps the result in a small canvas per
// unit on screen, so an idle unit isn't painted again more often than it needs.
//
// Art space: 200 units across, x right, y down, feet on the ground at y 85. A
// unit faces right; enemies wear red and are mirrored to face left.
// Kawaii and Bloody dress up the older chibi art (chibi.ts), so a side in one
// of those styles still draws with that.

const IDS: Record<string, string> = {
  guard: "inkT5", bulwark: "inkBulwark", squire: "inkSquire", knight: "inkKnight", sentinel: "inkSentinel",
  striker: "inkStriker", berserker: "inkBerserker", lancer: "inkLancer", skirmisher: "inkSkirmisher", archer: "inkArcher5",
  herald: "inkHerald", medic: "inkMedic5", warden: "inkWarden", acolyte: "inkAcolyte", beacon: "inkBeacon",
  merchant: "inkMerchant", hoarder: "inkHoarder", bounty: "inkBounty", taxman: "inkTaxman", golem: "inkGolem",
};

/** Whether this side's units of this type draw in ink (not in Kawaii or Bloody, which keep the chibi art). */
export const inkSide = (side: Side): boolean => !cuteSide(side) && !bloodySide(side);

/** The box size for a square portrait, and how far below its middle it sits, so the tallest hat fits.
 *  `fill` is the share asked for; a big one stands the feet at the picture's bottom edge. */
export function portraitFit(px: number, fill: number): { size: number; down: number } {
  const size = px * Math.min(fill * 0.94, 0.46);
  const feet = px * (fill > 0.5 ? 0.97 : 0.82);
  return { size, down: feet - size * FEET_AT - px / 2 };
}

/** The part of art space a drawing can reach, with room for swings and puddles. */
const BOX = { x: -132, y: -140, w: 272, h: 238 };
const FEET = 85;
/** Art units to the box: a unit stands about 1.8 × `size` tall, its feet where the chibi art's were. */
const TALL = 1.8 / 186;
const FEET_AT = 0.71;
/** Each unit's height in art units, hat and plume included (measured), for fitting it in a row. */
const HEIGHT: Record<string, number> = {
  guard: 189, bulwark: 187, squire: 154, knight: 204, sentinel: 200, striker: 206, berserker: 207, lancer: 212, skirmisher: 150, archer: 178,
  herald: 213, medic: 180, warden: 212, acolyte: 172, beacon: 167, merchant: 167, hoarder: 192, bounty: 191, taxman: 196, golem: 188,
};

/** Seconds of the death the dying pose plays; the rest (the puddle blending) is `drawInkPuddle`. */
const DEATH: [number, number] = [0.12, 2.1];
const DEATH_END = 3;
/** How long the puddle blends, then stays while it fades (ms). */
const BLEND_MS = 650;
const FADE_MS = 700;
export const PUDDLE_MS = BLEND_MS + FADE_MS;

/** The attack's time in the drawing for the pose's 0..1: every blow lands at 0.45, the game's beat. */
const attackTime = (t: number) => (t < 0.45 ? 0.06 + (0.38 * t) / 0.45 : 0.44 + (0.62 * (t - 0.45)) / 0.55);

interface Sprite {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  /** What's painted on it now. */
  move: InkMove;
  t: number;
  /** When it was painted, and when last shown (ms). */
  at: number;
  used: number;
}
const sprites = new Map<string, Sprite>();
const MAX_SPRITES = 40;
/** What one painting costs lately (ms): slow phones repaint idle units less often. */
let cost = 0.5;

function room(): Sprite | undefined {
  if (sprites.size < MAX_SPRITES) return undefined;
  let old: [string, Sprite] | undefined;
  for (const e of sprites) if (!old || e[1].used < old[1].used) old = e;
  if (!old) return undefined;
  sprites.delete(old[0]);
  return old[1];
}

/** The unit's canvas, painted for this move and time. */
function paint(id: string, foe: 0 | 1, who: string, move: InkMove, t: number, scale: number): Sprite | null {
  const w = Math.max(1, Math.ceil(BOX.w * scale)), h = Math.max(1, Math.ceil(BOX.h * scale));
  const name = `${id}:${foe}:${who}:${w}`;
  const now = performance.now();
  let s = sprites.get(name);
  if (s) {
    s.used = now;
    // An idle unit may skip a frame or two when painting is slow: at most about 3% of the time each.
    const still = move === "idle" && s.move === "idle" && now - s.at < Math.min(66, cost * 35);
    if (s.move === move && (s.t === t || still)) return s;
  } else {
    const free = room();
    const canvas = free?.canvas ?? document.createElement("canvas");
    const ctx = free?.ctx ?? canvas.getContext("2d");
    if (!ctx) return null;
    s = { canvas, ctx, move, t, at: now, used: now };
    sprites.set(name, s);
  }
  if (s.canvas.width !== w || s.canvas.height !== h) {
    s.canvas.width = w;
    s.canvas.height = h;
  }
  const c = s.ctx;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = "source-over";
  c.clearRect(0, 0, w, h);
  c.setTransform(scale, 0, 0, scale, -BOX.x * scale, -BOX.y * scale);
  c.save();
  INK_UNITS[id](c, move, t, foe);
  c.restore();
  s.move = move;
  s.t = t;
  s.at = now;
  cost += (performance.now() - now - cost) * 0.05;
  return s;
}

const blit = (ctx: CanvasRenderingContext2D, s: Sprite) => ctx.drawImage(s.canvas, BOX.x, BOX.y, BOX.w, BOX.h);

/** The canvas's own pixels per CSS pixel, whatever it's scaled or turned by. */
const pixels = (ctx: CanvasRenderingContext2D) => {
  const m = ctx.getTransform();
  return Math.hypot(m.a, m.b) || 1;
};

export interface InkOpts {
  key: string;
  side: Side;
  cx: number;
  cy: number;
  size: number;
  time: number;
  pose: Pose;
  t: number;
  seed: number;
  mastered?: boolean;
  /** The most room it may take, feet to hat (CSS px): taller units shrink to it. */
  tall?: number;
  /** Where its feet stand (CSS y), when not at the box's usual line. */
  feet?: number;
  /** Room around it for a victory move's coins, sparks and dust (the front pair; not a queue row). */
  flair?: boolean;
}

const idOf = (key: string, mastered?: boolean) => {
  const id = IDS[key];
  return id && mastered && INK_UNITS[`${id}M`] ? `${id}M` : id;
};

/** Draws the unit in ink. False (drawing nothing) if it has no ink art or its side wears another style. */
export function drawInk(ctx: CanvasRenderingContext2D, o: InkOpts): boolean {
  const id = idOf(o.key, o.mastered);
  if (!id || !inkSide(o.side)) return false;
  const { pose, t, time, seed } = o;
  // Fallen: from here on it's the puddle on the floor (drawInkPuddle).
  if (pose === "dying" && t >= 1) return true;

  const amp = prefersReducedMotion() ? 0.5 : 1;
  let move: InkMove = "idle";
  let at = time > 0 ? time / 1000 + (seed % 97) * 0.37 : 0;
  // Sharing one canvas between all still copies of a unit; moving ones have their own.
  let who = time > 0 ? `${seed}` : "still";
  let vic: VictoryFrame | null = null;
  let X = 0, Y = 0, turn = 0, S = 1, SX = 1, SY = 1, A = 1, flash = 0, glow = 0;
  const hop = (height: number, beat: number) => {
    const up = Math.sin(Math.PI * beat) * amp, land = 1 - up;
    Y = -up * height;
    SY = 1 + 0.06 * up - 0.08 * land ** 3;
    SX = 1 - 0.04 * up + 0.06 * land ** 3;
    return up;
  };

  switch (pose) {
    case "attack":
      move = "attack";
      at = attackTime(clamp01(t));
      break;
    case "ability":
      move = "guard";
      at = 1.5 * clamp01(t);
      glow = 0.35 * pulse(t);
      break;
    case "dying":
      move = "death";
      at = DEATH[0] + (DEATH[1] - DEATH[0]) * clamp01(t);
      flash = t < 0.15 ? 0.5 * (1 - t / 0.15) : 0;
      break;
    case "hit": {
      const p = pulse(Math.min(1, t * 1.6));
      flash = (1 - easeOutCubic(t)) * 0.7;
      // A flinch, not a shove (the user's call, 2.1.2).
      SY = 1 - 0.06 * p;
      SX = 1 + 0.04 * p;
      X = -2.5 * p;
      turn = -0.04 * Math.sin(Math.PI * Math.min(1, t * 1.4));
      break;
    }
    case "rise":
      // The death, backwards: the puddle runs back up into the unit.
      move = "death";
      at = DEATH_END * (1 - easeInOutSine(clamp01(t)));
      break;
    case "victory": {
      const v = victoryAt(o.key, clamp01(t));
      if (!v) break;
      vic = v;
      if (v.move !== "idle") {
        move = v.move;
        at = v.at;
      }
      who = `${seed}v`;
      break;
    }
    case "spawn":
      S = Math.max(0.001, easeOutBack(clamp01(t)));
      A = clamp01(t * 3);
      break;
    case "merge": {
      const f = clamp01((t - 0.15) / 0.6);
      if (f > 0 && f < 1) hop(22, f);
      glow = pulse(t);
      flash = 0.3 * pulse(t);
      break;
    }
    case "selected":
      hop(12, (time / 330 + seed * 2.399) % 1);
      glow = 0.25;
      break;
    case "dodge": {
      const p = pulse(t);
      X = -18 * p;
      turn = -0.14 * p;
      break;
    }
    case "dance": {
      const beat = time / 380 + seed * 2.399;
      turn = (Math.floor(beat) % 2 ? -0.14 : 0.14) * hop(18, beat % 1);
      break;
    }
    case "sad":
      Y = 0;
      SY = 0.93 + 0.02 * Math.sin(time / 650 + seed) * amp;
      SX = 1.03;
      turn = 0.05 * Math.sin((time / 1500 + seed) * Math.PI * 2) * amp;
      break;
    default:
  }
  if (A <= 0) return true;
  if (move !== "idle" && time <= 0 && !vic) who = `${seed}`;

  const k = scaleOf(o);
  INK_FLOOR.shadow = !vic;
  const s = paint(id, o.side === "enemy" ? 1 : 0, who, move, at, k * pixels(ctx));
  INK_FLOOR.shadow = true;
  if (!s) return false;
  ctx.save();
  ctx.globalAlpha *= A;
  place(ctx, o.cx, o.feet ?? o.cy + o.size * FEET_AT, k, o.side);
  if (vic) {
    drawVictory(ctx, o.key, clamp01(t), vic, !!o.flair, () => blit(ctx, s));
    ctx.restore();
    return true;
  }
  if (glow > 0) {
    ctx.save();
    ctx.globalAlpha *= Math.min(1, glow) * 0.55;
    const g = ctx.createRadialGradient(0, 0, 14, 0, 0, 110);
    g.addColorStop(0, "rgba(255, 216, 102, 0.9)");
    g.addColorStop(1, "rgba(255, 216, 102, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 110, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.translate(X, FEET + Y);
  ctx.rotate(turn);
  ctx.scale(S * SX, S * SY);
  ctx.translate(0, -FEET);
  blit(ctx, s);
  if (flash > 0.02) {
    // A hit flash: the same picture added on top.
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha *= flash;
    blit(ctx, s);
  }
  ctx.restore();
  return true;
}

/** CSS px per art unit. */
const scaleOf = (o: { key: string; size: number; tall?: number }) => Math.min(o.size * TALL, o.tall ? o.tall / HEIGHT[o.key] : Infinity);

/** Art space with the feet at (cx, feet). */
function place(ctx: CanvasRenderingContext2D, cx: number, feet: number, k: number, side: Side): void {
  ctx.translate(cx, feet);
  if (side === "enemy") ctx.scale(-1, 1);
  ctx.scale(k, k);
  ctx.translate(0, -FEET);
}

/** The box a unit is drawn in. */
export type InkBox = Pick<InkOpts, "cx" | "cy" | "size" | "tall" | "feet">;
/** What the floor needs to finish a death: the unit's look and the box it was drawn in. */
export type InkPuddle = InkBox & { key: string; side: Side; mastered: boolean };

/** The end of a death, on the board's floor: the last of the unit runs into its puddle, whose colours blend, then it fades. `age` in ms, from the end of the dying pose. */
export function drawInkPuddle(ctx: CanvasRenderingContext2D, p: InkPuddle, age: number): void {
  const id = idOf(p.key, p.mastered);
  if (!id || age < 0 || age >= PUDDLE_MS) return;
  const f = clamp01(age / BLEND_MS);
  const at = f >= 1 ? DEATH_END : DEATH[1] + (DEATH_END - DEATH[1]) * f;
  const s = paint(id, p.side === "enemy" ? 1 : 0, `puddle${Math.round(p.cx)},${Math.round(p.cy)}`, "death", at, scaleOf(p) * pixels(ctx));
  if (!s) return;
  ctx.save();
  ctx.globalAlpha *= 1 - clamp01((age - BLEND_MS) / FADE_MS) ** 1.5;
  place(ctx, p.cx, p.feet ?? p.cy + p.size * FEET_AT, scaleOf(p), p.side);
  blit(ctx, s);
  ctx.restore();
}
