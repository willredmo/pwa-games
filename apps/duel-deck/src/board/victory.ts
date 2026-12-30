import type { InkMove } from "./ink-art";
import { clamp01 } from "./anim";

// Each unit's own victory move, played by the survivors when a side wins the
// round (the user's picks, 2026-12-30; the other versions are still on
// design/battle/end.html). A move is a track of the unit's own drawing, what
// the whole body does, and what is drawn around it, all over 0..1. Art space:
// x -100..100, feet at y 85, facing right.

const FEET = 85;

const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
const io = (v: number) => {
  v = clamp01(v);
  return v * v * (3 - 2 * v);
};
const out = (v: number) => 1 - (1 - clamp01(v)) ** 3;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 → 1 → 0 between two moments. */
const bump = (v: number, a = 0, b = 1) => (v <= a || v >= b ? 0 : Math.sin((Math.PI * (v - a)) / (b - a)));
/** Up, held, and back down. */
const hold = (v: number, i = 0.14, o = 0.84) => io(v / i) * (1 - io((v - o) / (1 - o)));

/** What the whole body does: moved, leaned about the feet, squashed, turned over about its middle. */
interface Body {
  x: number;
  y: number;
  lean: number;
  sx: number;
  sy: number;
  turn: number;
}
const STILL: Body = { x: 0, y: 0, lean: 0, sx: 1, sy: 1, turn: 0 };
type BodyMove = (v: number) => Partial<Body>;
/** [when, which drawing, its time in seconds] */
type Track = [number, InkMove, number][];
type Ctx = CanvasRenderingContext2D;
interface Effect {
  draw: (c: Ctx, v: number) => void;
  /** Behind the unit. */
  back?: boolean;
}

const IDLE: Track = [[0, "idle", 0]];
/** Lift the weapon (or whatever `move` lifts), pump it, and lower it. */
const raise = (t: number, move: InkMove = "attack", pump = 0): Track => [
  [0, move, 0],
  [0.14, move, t],
  ...(pump ? ([[0.28, move, t - pump], [0.42, move, t], [0.56, move, t - pump], [0.7, move, t]] as Track) : []),
  [0.82, move, t],
  [1, move, 0],
];

const hops = (n: number, h: number): BodyMove => (v) => {
  const s = Math.abs(Math.sin(Math.PI * n * v));
  const land = (1 - s) ** 4 * (v > 0.02 && v < 0.98 ? 1 : 0);
  return { y: -h * s, sy: 1 + 0.05 * s - 0.12 * land, sx: 1 - 0.03 * s + 0.1 * land };
};
const flip = (dir: number, h: number): BodyMove => (v) => ({
  turn: dir * Math.PI * 2 * io((v - 0.18) / 0.5),
  y: -h * bump(v, 0.16, 0.7),
  sy: 1 - 0.16 * bump(v, 0, 0.18) - 0.14 * bump(v, 0.68, 0.84),
});
const leap = (h: number): BodyMove => (v) => ({
  y: -h * bump(v, 0.14, 0.52),
  sy: 1 - 0.17 * bump(v, 0, 0.16) - 0.24 * bump(v, 0.51, 0.72),
  sx: 1 + 0.1 * bump(v, 0, 0.16) + 0.16 * bump(v, 0.51, 0.72),
});
const still: BodyMove = () => ({});

function star(c: Ctx, x: number, y: number, r: number, color = "#fff"): void {
  if (r <= 0) return;
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const q = i % 2 ? r * 0.24 : r;
    c.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q);
  }
  c.fill();
}
const glint = (x: number, y: number, at: number, r = 20): Effect => ({ draw: (c, v) => star(c, x, y, r * bump(v, at, at + 0.26)) });
function dot(c: Ctx, x: number, y: number, r: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  c.fill();
}
function coin(c: Ctx, x: number, y: number, r: number, spin: number): void {
  c.save();
  c.translate(x, y);
  c.scale(Math.max(0.15, Math.abs(Math.cos(spin))), 1);
  dot(c, 0, 0, r + 1.6, "#8a4f16");
  dot(c, 0, 0, r, "#ffc24a");
  dot(c, -r * 0.25, -r * 0.25, r * 0.35, "#fff1b8");
  c.restore();
}

type DrawOne = (c: Ctx, x: number, y: number, i: number, t: number) => void;
/** Things thrown up from a point that fall back down. */
const toss = (x: number, y: number, n: number, at: number, one: DrawOne, o: { gap?: number; life?: number; w?: number; dx?: number; h?: number; fall?: number } = {}): Effect => ({
  draw: (c, v) => {
    for (let i = 0; i < n; i++) {
      const t = (v - at - i * (o.gap ?? 0.03)) / (o.life ?? 0.6);
      if (t <= 0 || t >= 1) continue;
      const vx = (rnd(i * 3.7 + n) - 0.5) * (o.w ?? 120) + (o.dx ?? 0);
      const h = (o.h ?? 80) * (0.7 + 0.5 * rnd(i * 5.1));
      c.save();
      c.globalAlpha *= 1 - io((t - 0.75) / 0.25);
      one(c, x + vx * t, y - h * 4 * t * (1 - t) * 0.9 + (o.fall ?? 60) * t * t, i, t);
      c.restore();
    }
  },
});
const coins = (x: number, y: number, n: number, at: number, o: Parameters<typeof toss>[5]): Effect =>
  toss(x, y, n, at, (c, X, Y, i, t) => coin(c, X, Y, 6 + 2 * rnd(i), t * 12 + i), o);
/** Things that drift up and fade. */
const rise = (n: number, x: number, w: number, y: number, one: DrawOne, at = 0.1): Effect => ({
  draw: (c, v) => {
    for (let i = 0; i < n; i++) {
      const t = (v - at - i * 0.08) / 0.55;
      if (t <= 0 || t >= 1) continue;
      c.save();
      c.globalAlpha *= Math.min(1, t * 6) * (1 - io((t - 0.6) / 0.4));
      one(c, x + (rnd(i * 2.3) - 0.5) * w + 7 * Math.sin(t * 7 + i), y - 62 * out(t), i, t);
      c.restore();
    }
  },
});
/** Dust along the ground where something heavy lands. */
const quake = (at: number, big = 1): Effect => ({
  draw: (c, v) => {
    const t = (v - at) / 0.42;
    if (t <= 0 || t >= 1) return;
    c.save();
    c.globalAlpha *= 0.85 * (1 - t);
    for (let i = 0; i < 10; i++) {
      const q = (24 + rnd(i) * 64) * out(t) * big + 22;
      dot(c, (i % 2 ? 1 : -1) * q, 84 - rnd(i + 3) * 16 * out(t), (4 + 6 * rnd(i + 7)) * big * (1 - t * 0.6), "#d9cbe8");
    }
    c.strokeStyle = "#fff";
    c.lineWidth = 3 * (1 - t);
    c.beginPath();
    c.ellipse(0, FEET, (20 + 90 * out(t)) * big, (4 + 9 * out(t)) * big, 0, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  },
});
const rays = (x: number, y: number, color: string, at = 0.1, to = 0.95, r = 120): Effect => ({
  back: true,
  draw: (c, v) => {
    if (v < at || v > to) return;
    const a = hold((v - at) / (to - at), 0.25, 0.7);
    c.save();
    c.globalAlpha *= 0.34 * a;
    c.translate(x, y);
    c.rotate(v * 0.9);
    c.fillStyle = color;
    for (let i = 0; i < 10; i++) {
      c.rotate(Math.PI / 5);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(-13, -r * (0.8 + 0.2 * a));
      c.lineTo(13, -r * (0.8 + 0.2 * a));
      c.fill();
    }
    c.restore();
  },
});
const burst = (x: number, y: number, at: number, color: string, r: number): Effect => ({
  draw: (c, v) => {
    const t = (v - at) / 0.4;
    if (t <= 0 || t >= 1) return;
    c.save();
    c.strokeStyle = color;
    c.lineCap = "round";
    c.lineWidth = 4 * (1 - t);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6 + x;
      const far = r * out(t);
      const near = r * out(t * 0.6 - 0.05);
      const sag = t * t * 14;
      c.beginPath();
      c.moveTo(x + Math.cos(a) * near, y + Math.sin(a) * near + sag);
      c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far + sag);
      c.stroke();
    }
    star(c, x, y, 26 * (1 - t));
    c.restore();
  },
});
const shout = (x: number, y: number, at: number, to: number): Effect => ({
  draw: (c, v) => {
    if (v < at || v > to) return;
    c.save();
    c.strokeStyle = "#fff";
    c.lineWidth = 4;
    c.lineCap = "round";
    const a = c.globalAlpha;
    for (let i = 0; i < 3; i++) {
      const q = ((v - at) * 5 + i / 3) % 1;
      c.globalAlpha = a * (1 - q);
      c.beginPath();
      c.arc(x, y, 16 + 34 * q, -0.65, 0.65);
      c.stroke();
    }
    c.restore();
  },
});
/** A coin flipped high and caught. */
const coinFlip: Effect = {
  draw: (c, v) => {
    const t = (v - 0.1) / 0.7;
    if (t > 0 && t < 1) coin(c, 66, 4 - 440 * t * (1 - t), 9, t * 24);
  },
};
const coinRain: Effect = {
  draw: (c, v) => {
    for (let i = 0; i < 8; i++) {
      const t = (v - 0.12 - i * 0.05) / 0.45;
      if (t > 0 && t < 1) coin(c, (rnd(i * 7) - 0.5) * 130, mix(-115, 82, t * t), 7, t * 11 + i);
    }
  },
};
/** The knife a Skirmisher throws up and catches. */
const knife: Effect = {
  draw: (c, v) => {
    if (v < 0.12 || v > 0.86) return;
    const t = (v - 0.12) / 0.74;
    c.save();
    c.translate(mix(52, 58, t), 8 - 470 * t * (1 - t));
    c.rotate(t * Math.PI * 6);
    c.fillStyle = "#63321f";
    c.fillRect(-3, 2, 6, 13);
    c.fillStyle = "#fbf7ee";
    c.beginPath();
    c.moveTo(-4, 2);
    c.lineTo(4, 2);
    c.lineTo(0, -20);
    c.fill();
    c.restore();
  },
};
/** The ring of light a Warden floats on. */
const floatRing: Effect = {
  draw: (c, v) => {
    const h = hold(v, 0.2, 0.8);
    if (h <= 0.01) return;
    c.save();
    c.globalAlpha *= h;
    c.strokeStyle = "#8fe0ff";
    for (let i = 0; i < 3; i++) {
      c.lineWidth = 4 - i;
      c.beginPath();
      c.ellipse(0, 86 - i * 8 * h, (56 - i * 12) * h, (11 - i * 2) * h, 0, 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();
  },
};
/** The Acolyte's one bubble after the gulp. */
const bubble: Effect = {
  draw: (c, v) => {
    const t = (v - 0.74) / 0.26;
    if (t <= 0 || t >= 1) return;
    c.save();
    c.globalAlpha *= 1 - io((t - 0.5) / 0.5);
    c.strokeStyle = "#ffc4dc";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(40 + 20 * t, -46 - 40 * t, 7 + 7 * t, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  },
};
/** The Tax collector's big tick, drawn in the air. */
const tick: Effect = {
  draw: (c, v) => {
    const t = io((v - 0.22) / 0.26);
    if (t <= 0) return;
    const d = t * 3;
    c.save();
    c.globalAlpha *= 1 - io((v - 0.78) / 0.22);
    c.translate(20, -44);
    c.lineCap = c.lineJoin = "round";
    for (const [w, color] of [[13, "#1a1330"], [8, "#5fdc8c"]] as const) {
      c.strokeStyle = color;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(42, -52);
      c.lineTo(42 + Math.min(1, d) * 14, -52 + Math.min(1, d) * 16);
      if (d > 1) c.lineTo(56 + ((d - 1) / 2) * 30, -36 - ((d - 1) / 2) * 40);
      c.stroke();
    }
    c.restore();
  },
};
const CONFETTI = ["#4aa3ff", "#ffc24a", "#f4ead9", "#ff8fb8", "#63dba6"];
const confetti = toss(
  74, -2, 22, 0.32,
  (c, x, y, i, t) => {
    c.translate(x, y);
    c.rotate(t * 9 + i);
    c.fillStyle = CONFETTI[i % CONFETTI.length];
    c.fillRect(-4, -2.5, 8, 5);
  },
  { w: 120, dx: 20, h: 90, gap: 0.007, life: 0.62 },
);

/** Drum sounds with a move (game/sound.ts `drum`): [seconds in, which, how high]. */
export type VictorySound = [number, "swish" | "step" | "strike" | "slam" | "count" | "heal" | "rise" | "drop" | "stamp" | "roar", number?];

interface VictoryMove {
  track: Track;
  body: BodyMove;
  effects: Effect[];
  sounds: VictorySound[];
}

const MOVES: Record<string, VictoryMove> = {
  // Beats the shield three times.
  guard: {
    track: [[0, "guard", 0], [0.12, "guard", 0.3], [0.26, "guard", 0.1], [0.4, "guard", 0.3], [0.54, "guard", 0.1], [0.68, "guard", 0.32], [0.82, "guard", 0.32], [1, "guard", 0]],
    body: (v) => ({ lean: 0.05 * Math.sin(3 * Math.PI * v) * hold(v, 0.1, 0.9) }),
    effects: [glint(44, -2, 0.1, 26), glint(44, -2, 0.38, 26), glint(44, -2, 0.66, 32)],
    sounds: [[0.12, "strike", 0], [0.44, "strike", 1], [0.76, "strike", 2]],
  },
  // Lifts the hammer high and slams it down.
  bulwark: {
    track: [[0, "attack", 0], [0.3, "attack", 0.2], [0.48, "attack", 0.2], [0.6, "attack", 0.56], [0.8, "attack", 0.6], [1, "attack", 1.1]],
    body: (v) => ({ y: -10 * bump(v, 0.25, 0.58), sy: 1 - 0.09 * bump(v, 0.58, 0.76) }),
    effects: [quake(0.6, 1.2)],
    sounds: [[0.4, "swish"], [0.69, "slam"]],
  },
  // A cartwheel, landed.
  squire: { track: IDLE, body: flip(1, 58), effects: [quake(0.7, 0.6)], sounds: [[0.2, "swish"], [0.8, "step"]] },
  // Stands tall while light turns behind.
  knight: { track: IDLE, body: (v) => ({ y: -7 * hold(v), sy: 1 + 0.03 * hold(v) }), effects: [rays(0, -15, "#ffdf8a"), glint(32, -72, 0.35, 26)], sounds: [[0.05, "rise"]] },
  // Stomps one foot, then the other.
  sentinel: {
    track: IDLE,
    body: (v) => ({ lean: 0.1 * Math.sin(4 * Math.PI * v) * hold(v, 0.08, 0.92), y: -9 * Math.abs(Math.sin(4 * Math.PI * v)), x: 12 * Math.sin(4 * Math.PI * v) * hold(v, 0.08, 0.92) }),
    effects: [quake(0.25, 0.7), quake(0.5, 0.7), quake(0.75, 0.7)],
    sounds: [[0.28, "step"], [0.57, "step"], [0.86, "step"]],
  },
  // Points the blade up and holds.
  striker: { track: raise(0.3), body: (v) => ({ y: -8 * hold(v), lean: -0.06 * hold(v) }), effects: [glint(-16, -84, 0.35, 28)], sounds: [[0.1, "swish"], [0.4, "count", 2]] },
  // Axe up, shaking with a roar.
  berserker: { track: raise(0.18), body: (v) => ({ x: 3 * Math.sin(v * 95) * hold(v, 0.2, 0.8), y: -5 * hold(v), lean: -0.05 * hold(v) }), effects: [shout(38, -42, 0.2, 0.85)], sounds: [[0.15, "roar"]] },
  // Three quick pokes at the air.
  lancer: {
    track: [[0, "attack", 0], [0.1, "attack", 0.28], [0.18, "attack", 0.45], [0.3, "attack", 0.28], [0.4, "attack", 0.45], [0.52, "attack", 0.28], [0.62, "attack", 0.45], [0.78, "attack", 0.62], [1, "attack", 1.1]],
    body: still,
    effects: [],
    sounds: [[0.18, "count", 0], [0.44, "count", 1], [0.7, "count", 2]],
  },
  // Throws a knife up and catches it.
  skirmisher: { track: IDLE, body: hops(1, 5), effects: [knife, glint(45, 8, 0.82, 18)], sounds: [[0.12, "swish"], [0.98, "count", 2]] },
  // Shoots straight up; it bursts overhead.
  archer: {
    track: [[0, "guard", 0], [0.42, "guard", 0.72], [0.56, "guard", 0.95], [0.8, "guard", 1.1], [1, "guard", 1.5]],
    body: still,
    effects: [burst(58, -124, 0.52, "#ffc24a", 42), burst(-46, -112, 0.6, "#8fe0ff", 32)],
    sounds: [[0.5, "swish"], [0.72, "heal", 2]],
  },
  // Blows confetti out of the trumpet.
  herald: { track: [[0, "attack", 0], [0.24, "attack", 0.3], [0.36, "attack", 0.44], [0.72, "attack", 0.6], [1, "attack", 1.1]], body: still, effects: [confetti], sounds: [[0.38, "stamp"], [0.5, "heal", 2]] },
  // Lifts the potion; bubbles rise.
  medic: { track: raise(0.22, "guard"), body: (v) => ({ y: -5 * hold(v) }), effects: [rise(7, 40, 44, -62, (c, x, y, i) => dot(c, x, y, 3 + 4 * rnd(i), "#5fdc8c"))], sounds: [[0.1, "heal", 0], [0.3, "heal", 1], [0.5, "heal", 2]] },
  // Rises off the floor on a ring of light.
  warden: { track: IDLE, body: (v) => ({ y: -34 * hold(v, 0.3, 0.7) + 3 * Math.sin(v * 16) * hold(v) }), effects: [floatRing], sounds: [[0.05, "rise"]] },
  // Leans right back for a big gulp, then one bubble.
  acolyte: { track: raise(0.16, "guard"), body: (v) => ({ lean: -0.3 * hold(v, 0.25, 0.6) + 0.07 * bump(v, 0.74, 0.9) }), effects: [bubble], sounds: [[0.3, "drop"], [0.45, "drop"], [0.6, "drop"], [0.86, "count", 2]] },
  // Small lights drift out of the lantern.
  beacon: {
    track: IDLE,
    body: (v) => ({ y: -3 * hold(v) }),
    effects: [
      rise(12, 20, 150, 10, (c, x, y, i, t) => {
        const r = 3 + 2 * rnd(i);
        const a = c.globalAlpha;
        c.globalAlpha = a * 0.3;
        dot(c, x, y - 20 * t, r * 2.6, "#ffc24a");
        c.globalAlpha = a;
        dot(c, x, y - 20 * t, r, "#fff0b0");
      }, 0.02),
    ],
    sounds: [[0.1, "heal", 0], [0.4, "heal", 2]],
  },
  // Hops, and the pack spills a little.
  merchant: { track: IDLE, body: hops(3, 17), effects: [coins(-52, -22, 6, 0.12, { w: 70, dx: -18, h: 44, gap: 0.1, life: 0.42 })], sounds: [[0.2, "count", 0], [0.55, "count", 1], [0.9, "count", 2]] },
  // Holds the piggy bank high under falling coins.
  hoarder: { track: raise(0.28), body: hops(2, 8), effects: [coinRain], sounds: [[0.2, "count", 0], [0.4, "count", 1], [0.6, "count", 2]] },
  // Flips a coin and catches it.
  bounty: { track: IDLE, body: (v) => ({ lean: -0.04 * hold(v) }), effects: [coinFlip, glint(66, 4, 0.74, 18)], sounds: [[0.1, "count", 2], [0.92, "count", 1]] },
  // Draws a big tick in the air.
  taxman: { track: [[0, "attack", 0], [0.2, "attack", 0.3], [0.5, "attack", 0.45], [0.8, "attack", 0.6], [1, "attack", 1.1]], body: still, effects: [tick], sounds: [[0.25, "swish"], [0.5, "stamp"]] },
  // Jumps, lands, and shakes gold loose.
  golem: { track: IDLE, body: leap(62), effects: [quake(0.52, 1.4), coins(0, 76, 8, 0.53, { w: 300, h: 52, fall: 6, gap: 0.004, life: 0.44 })], sounds: [[0.6, "slam"], [0.68, "count", 2]] },
};

export const victorySounds = (key: string): VictorySound[] => MOVES[key]?.sounds ?? [];

/** The unit's drawing and body at a moment of its move. */
export interface VictoryFrame {
  move: InkMove;
  at: number;
  body: Body;
}

/** `v`: 0..1 through the move. Null for a unit without one. */
export function victoryAt(key: string, v: number): VictoryFrame | null {
  const m = MOVES[key];
  if (!m) return null;
  let i = 0;
  while (i < m.track.length - 1 && v >= m.track[i + 1][0]) i++;
  const a = m.track[i];
  const b = m.track[i + 1];
  return { move: a[1], at: b ? mix(a[2], b[2], io((v - a[0]) / (b[0] - a[0]))) : a[2], body: { ...STILL, ...m.body(v) } };
}

/** Draws the move in art space: floor shadow, body (`blit`, drawn without its own shadow) and, with room, what flies around it. */
export function drawVictory(c: Ctx, key: string, v: number, f: VictoryFrame, flair: boolean, blit: () => void): void {
  const b = f.body;
  const around = (back: boolean) => {
    if (flair) for (const e of MOVES[key].effects) if (!!e.back === back) e.draw(c, v);
  };
  around(true);
  // The shadow stays on the floor, smaller the higher they are, whatever the body does.
  const lift = Math.max(0.45, Math.min(1, 1 + b.y / 150));
  c.fillStyle = `rgba(8, 4, 20, ${0.34 * lift})`;
  c.beginPath();
  c.ellipse(b.x, FEET + 1, 38 * lift, 6 * lift, 0, 0, Math.PI * 2);
  c.fill();
  c.save();
  c.translate(b.x, b.y + FEET);
  c.rotate(b.lean);
  if (b.turn) {
    c.translate(0, -78);
    c.rotate(b.turn);
    c.translate(0, 78);
  }
  c.scale(b.sx, b.sy);
  c.translate(0, -FEET);
  blit();
  c.restore();
  around(false);
}
