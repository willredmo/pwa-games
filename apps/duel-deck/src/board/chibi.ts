import type { Side } from "../engine/types";
import { textured } from "./texture";
import { cuteSide, bloodySide } from "./looks";
import { idleMotion } from "../game/graphics";
import { drawCuteEars, drawCuteFace, drawDrip, drawPool, drawStump, paintWeaponBlood, paintWorn, type CuteState } from "./chibiStyles";
import { clamp01, easeOutBack, easeOutCubic, prefersReducedMotion, pulse, type Pose } from "./anim";

// Chibi unit art (design/guard, the user's chosen look). The design scripts
// export each unit as parts (back, legs, body, off hand, weapon, front) with
// the shading baked in; `game_export.py` writes them to chibi-art.json, which
// loads lazily. Each part is rasterised once (plus halved copies, so small
// draws don't shimmer) and moved on the canvas every frame the way the design
// page's animations do: arms are drawn live from shoulder to hand so they never
// come off, the weapon arm and off arm swing from the shoulder, legs step.
// Units without exported art keep the shape characters (characters.ts).
//
// Art space: the design's units, x right, y down, origin at the chest, feet on
// the ground at y 57. A unit faces right; enemies are mirrored to face left
// and their side's blue is recoloured red.

type Limb = { arm?: [number, number, number, number, string, string, number, number]; hand?: [number, number, number, string, number] };
type PartSet = Record<string, string> & { _limbs?: Record<string, Limb> };
interface ArtUnit {
  wp: [number, number];
  op: [number, number];
  style: string;
  order: string[] | null;
  base: PartSet;
  mastered?: PartSet;
  /** Its death, keyframes from the design page. */
  die: Moves;
  /** Using its ability (the design page's Ability column). */
  ability: Moves;
}
/** The units, and the attack keyframes by style (both exported from the design page). */
interface Art {
  units: Record<string, ArtUnit>;
  attack: Record<string, Moves>;
}

const ORDER = ["back", "legL", "legR", "body", "off", "weapon", "front"];

/** The side's blues and what the enemy wears instead (the shape art's red). */
const ENEMY_RECOLOUR: [string, string][] = [
  ["#4b9cec", "#ec6b5c"],
  ["#3a86d6", "#d1483a"],
  ["#215a9e", "#8c2720"],
  ["#56a6f0", "#f07c6c"],
  ["#1f5596", "#962b22"],
  ["#1c4a84", "#7a1f1a"],
  ["#8cc4f8", "#f8aa9e"],
  ["#7fc0ff", "#ffa898"],
  ["#2a6fc2", "#c2382a"],
];
/** Units with little of the side's blue get more turned red: the Hoarder's pink onesie and piggy
 *  bank go coral red; the Golden golem turns rose gold, its sapphire gem belly and eyes ruby. */
const ENEMY_EXTRA: Record<string, [string, string][]> = {
  hoarder: [["#ffb3c6", "#ff8f80"], ["#ff9ab4", "#ef6a5c"], ["#ffd3df", "#ffc4ba"], ["#c2577a", "#8c2720"]],
  golem: [["#9fd0ff", "#ffaa9c"], ["#ffe27a", "#ffc29c"], ["#e9a91e", "#e0784c"], ["#a8700c", "#963c20"], ["#d9a441", "#d27650"], ["#c9941e", "#b85a3a"]],
};
/** Kawaii: the player's blues turn pink (the shape art's KAWAII_PLAYER). */
const KAWAII_RECOLOUR: [string, string][] = [
  ["#4b9cec", "#ff8fc8"],
  ["#3a86d6", "#f06aae"],
  ["#215a9e", "#b83a7e"],
  ["#56a6f0", "#ff9fd0"],
  ["#1f5596", "#a8346f"],
  ["#1c4a84", "#8e2a5e"],
  ["#8cc4f8", "#ffc4e2"],
  ["#7fc0ff", "#ffbde0"],
  ["#2a6fc2", "#d4489a"],
];
/** Which colouring a set is drawn in: the player's, the player's in Kawaii, or the enemy's. */
type Look = Side | "cute";
const recolour = (s: string, look: Look, key = "") => {
  if (look === "player") return s;
  const table = look === "cute" ? KAWAII_RECOLOUR : [...(ENEMY_EXTRA[key] ?? []), ...ENEMY_RECOLOUR];
  return table.reduce((t, [a, b]) => t.split(a).join(b), s);
};

/** One rasterised part: full size (300 px for the 200-unit viewBox) and halvings. */
type Mips = HTMLCanvasElement[];
interface Ready {
  parts: Record<string, Mips>;
  limbs: Record<string, Limb>;
}

let ART: Art | null = null;
let loading: Promise<void> | null = null;
/** Each unit's parts, being made, or impossible to make (then the old shapes stand in). */
const READY = new Map<string, Ready | "pending" | "failed">();
/** The art file itself couldn't load. */
let failed = false;
const listeners = new Set<() => void>();

/**
 * Start loading the art (once). Call early, so it's there by the first draw.
 * Each unit's parts are only rasterised the first time that unit (side, look)
 * is drawn: all twenty units on both sides would hold hundreds of MB of
 * canvases on a phone.
 */
export function preloadChibi(): Promise<void> {
  loading ??= import("./chibi-art.json").then((m) => {
    ART = (m.default ?? m) as unknown as Art;
    listeners.forEach((fn) => fn());
  }).catch(() => {
    failed = true;
    listeners.forEach((fn) => fn());
  });
  return loading;
}

/** Called once each set of parts is ready to draw (portraits that drew shapes redraw). */
export function onChibiReady(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Whether a unit type has chibi art (whether or not it has loaded yet). */
export function hasChibi(key: string): boolean {
  return CHIBI_KEYS.has(key);
}
/** Kept in step with game_export.py's GAME table, so callers know before the file loads. */
const CHIBI_KEYS = new Set([
  "guard", "bulwark", "squire", "knight", "sentinel",
  "striker", "berserker", "lancer", "skirmisher", "archer",
  "herald", "medic", "warden", "acolyte", "beacon",
  "merchant", "hoarder", "bounty", "taxman", "golem",
]);

function rasterise(svg: string): Promise<Mips> {
  return new Promise((ok, fail) => {
    const im = new Image();
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    im.onload = () => {
      URL.revokeObjectURL(url);
      const mips: Mips = [];
      let src: CanvasImageSource = im;
      for (let px = 300; px >= 38; px /= 2) {
        const c = document.createElement("canvas");
        c.width = c.height = px;
        const g = c.getContext("2d")!;
        g.imageSmoothingQuality = "high";
        g.drawImage(src, 0, 0, px, px);
        mips.push(c);
        src = c;
      }
      ok(mips);
    };
    im.onerror = () => fail(new Error("chibi part failed to load"));
    im.src = url;
  });
}

const setId = (key: string, side: Look, mastered: boolean) => `${key}:${side}:${mastered ? "m" : "b"}`;

function prepare(key: string, side: Look, mastered: boolean): void {
  const id = setId(key, side, mastered);
  const unit = ART?.units[key];
  const set = unit && (mastered ? unit.mastered : unit.base);
  if (!set || READY.has(id)) return;
  READY.set(id, "pending");
  const names = Object.keys(set).filter((k) => k !== "_limbs");
  Promise.all(names.map((k) => rasterise(recolour(textured(set[k]), side, key))))
    .then((mips) => {
      const limbs = JSON.parse(recolour(JSON.stringify(set._limbs ?? {}), side, key)) as Record<string, Limb>;
      READY.set(id, { parts: Object.fromEntries(names.map((k, i) => [k, mips[i]])), limbs });
      listeners.forEach((fn) => fn());
    })
    .catch(() => {
      READY.set(id, "failed");
      listeners.forEach((fn) => fn());
    });
}

// --- Motion: the design page's keyframe tracks ---------------------------------
type Track = [number, number][];
type Moves = Partial<Record<"W" | "O" | "WX" | "WY" | "X" | "Y" | "R" | "S" | "SX" | "SY" | "A" | "LR" | "LL" | "LY" | "J" | "GX" | "GY" | "GR" | "GA" | "OGX" | "OGY" | "OGR", Track>> & {
  /** The pivot the body turns and scales about (feet by default). */
  C?: number;
  /** The weapon arm's shoulder for this move, when it isn't the usual one. */
  P?: [number, number];
};

const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
/** A track's value at loop time `t` (0..1), eased between keys, back to `rest` after the last. */
function at(track: Track | undefined, t: number, rest = 0): number {
  if (!track) return rest;
  let prev: [number, number] = [0, track[0][0] === 0 ? track[0][1] : rest];
  for (const k of track) {
    if (t <= k[0]) {
      const span = k[0] - prev[0];
      return span <= 0 ? k[1] : prev[1] + (k[1] - prev[1]) * ease((t - prev[0]) / span);
    }
    prev = k;
  }
  return prev[1] + (rest - prev[1]) * ease(Math.min(1, (t - prev[0]) / Math.max(0.001, 1 - prev[0])));
}

/** Where each attack style's blow lands, so the game's beat (t ≈ 0.45) lines up with it. */
const ATTACK_SPAN: Record<string, [number, number]> = {
  sweep: [0.26, 0.74], swing: [0.28, 0.74], slam: [0.26, 0.78], thrust: [0.24, 0.76],
  bash: [0.28, 0.74], shoot: [0.24, 0.72], dual: [0.24, 0.68],
};
const LEVEL: Moves = { Y: [[0.2, 0], [0.28, 3], [0.4, -18], [0.52, 0]], SX: [[0.2, 1], [0.28, 1.08], [0.4, 0.95], [0.52, 1.06], [0.6, 1]], SY: [[0.2, 1], [0.28, 0.9], [0.4, 1.06], [0.52, 0.94], [0.6, 1]], W: [[0.28, 0], [0.4, -10], [0.58, -10], [0.68, 0]], WY: [[0.28, 0], [0.4, -16], [0.58, -16], [0.68, 0]], O: [[0.28, 0], [0.4, 30], [0.58, 30], [0.68, 0]], LY: [[0.3, 0], [0.4, -4], [0.5, 0]] };
/** The share of each death track the game's 680 ms dying pose covers. */
const DIE_SPAN: Record<string, [number, number]> = { guard: [0.12, 0.88], archer: [0.12, 0.92] };
/** How far an attack lunges toward the opponent (up for the player, down for the enemy), in art units. */
const LUNGE = 12;

interface Rig {
  W: number; O: number; WX: number; WY: number; LR: number; LL: number; LY: number;
  wpiv: [number, number]; op: [number, number];
  /** Dropped gear: x, y, turn, and optionally its opacity (gear that breaks). */
  gear: [number, number, number, number?]; ogear: [number, number, number];
}
const rad = (d: number) => (d * Math.PI) / 180;

function limbAt(k: string, P: Rig, x: number, y: number): [number, number] {
  const piv = k === "weapon" ? P.wpiv : P.op;
  const a = rad(k === "weapon" ? P.W : P.O);
  const dx = x - piv[0], dy = y - piv[1], c = Math.cos(a), s = Math.sin(a);
  return [piv[0] + dx * c - dy * s + (k === "weapon" ? P.WX : 0), piv[1] + dx * s + dy * c + (k === "weapon" ? P.WY : 0)];
}
function drawArm(ctx: CanvasRenderingContext2D, L: Limb | undefined, k: string, P: Rig): void {
  if (!L?.arm) return;
  const [sx, sy, hx, hy, col, ink, w1, w2] = L.arm;
  const h = limbAt(k, P, hx, hy);
  ctx.lineCap = "round";
  for (const [c, w] of [[ink, w1], [col, w2]] as [string, number][]) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(h[0], h[1]);
    ctx.stroke();
  }
}
function drawHand(ctx: CanvasRenderingContext2D, L: Limb | undefined, k: string, P: Rig): void {
  if (!L?.hand) return;
  const [x, y, r, fill] = L.hand;
  const h = limbAt(k, P, x, y);
  ctx.fillStyle = fill;
  ctx.strokeStyle = "#1b1630";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(h[0], h[1], r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,.4)";
  ctx.beginPath();
  ctx.arc(h[0] - 1.6, h[1] - 1.8, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

/** The parts in order, each moved by the rig; `limbsToo` false for a flash pass. */
interface PartHooks {
  afterBody?: (mips: Mips) => void;
  beforeBody?: () => void;
  onWeapon?: (mips: Mips) => void;
  /** Parts not drawn at all (Bloody: a lost arm or leg). */
  hide?: Set<string>;
  /** Bloody's falling apart: each part's own offset and turn (about its own middle), or none. */
  apart?: (k: string) => [number, number, number] | null;
}

function drawParts(ctx: CanvasRenderingContext2D, R: Ready, order: string[], P: Rig, mip: number, limbsToo: boolean, h: PartHooks = {}): void {
  const { afterBody, beforeBody, onWeapon, hide, apart } = h;
  for (const k of order) {
    if (k === "body" && beforeBody) beforeBody();
    if (hide?.has(k)) continue;
    const mips = R.parts[k];
    const L = R.limbs[k];
    const arm = k === "weapon" || k === "off";
    const off = apart?.(k);
    if (off) {
      ctx.save();
      ctx.translate(off[0], off[1]);
      ctx.rotate(rad(off[2]));
    }
    if (arm && limbsToo) {
      drawArm(ctx, L, k, P);
      if (L?.hand && !L.hand[4]) drawHand(ctx, L, k, P);
    }
    if (mips) {
      ctx.save();
      if (arm) {
        const piv = k === "weapon" ? P.wpiv : P.op;
        if (k === "weapon") ctx.translate(P.WX, P.WY);
        ctx.translate(piv[0], piv[1]);
        ctx.rotate(rad(k === "weapon" ? P.W : P.O));
        ctx.translate(-piv[0], -piv[1]);
        // Dropped gear falls away from the hand, which stays on the arm.
        const g = k === "weapon" ? P.gear : P.ogear;
        const hp = L?.hand ?? [0, 0];
        if (g[0] || g[1] || g[2]) {
          ctx.translate(hp[0] + g[0], hp[1] + g[1]);
          ctx.rotate(rad(g[2]));
          ctx.translate(-hp[0], -hp[1]);
        }
        if (k === "weapon" && P.gear[3] !== undefined && P.gear[3] < 1) ctx.globalAlpha *= P.gear[3];
      }
      if (k === "legL") ctx.translate(P.LL, P.LY);
      if (k === "legR") ctx.translate(P.LR, P.LY);
      ctx.drawImage(mips[Math.min(mip, mips.length - 1)], -100, -110, 200, 200);
      if (k === "weapon" && onWeapon) onWeapon(mips);
      ctx.restore();
    }
    if (arm && limbsToo && L?.hand && L.hand[4]) drawHand(ctx, L, k, P);
    if (k === "body" && mips && afterBody) afterBody(mips);
    if (off) ctx.restore();
  }
}

/** Units whose attack leaves a slash trail behind the blade tip (anim.html's drawTrail). */
const TRAIL_UNITS = new Set(["guard", "squire", "knight", "striker", "berserker", "bounty"]);
/** Each trail unit's blade tip at rest, in art units: the weapon part's opaque pixel farthest
 *  from the shoulder, found once from its rasterised part (null: can't read it, no trail). */
const TIPS = new Map<string, [number, number] | null>();

function tipOf(key: string, weapon: Mips | undefined, piv: [number, number]): [number, number] | null {
  if (TIPS.has(key)) return TIPS.get(key)!;
  let tip: [number, number] | null = null;
  const im = weapon?.[0];
  try {
    const c = im?.getContext("2d");
    if (im && c) {
      const w = im.width;
      const d = c.getImageData(0, 0, w, w).data;
      const sc = 200 / w;
      let best = -1;
      for (let y = 0; y < w; y += 2) {
        for (let x = 0; x < w; x += 2) {
          if (d[(y * w + x) * 4 + 3] < 140) continue;
          const ax = x * sc - 100, ay = y * sc - 110;
          const dist = (ax - piv[0]) ** 2 + (ay - piv[1]) ** 2;
          if (dist > best) { best = dist; tip = [ax, ay]; }
        }
      }
    }
  } catch {
    tip = null;   // a canvas that can't be read back draws no trail
  }
  TIPS.set(key, tip);
  return tip;
}

/** The slash trail: the blade tip's path over the last few hundredths of the swing, fading. */
function drawTrail(ctx: CanvasRenderingContext2D, m: Moves, u: number, piv: [number, number], tip: [number, number]) {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 10; i++) {
    const v = u - i * 0.0055;
    const a = rad(at(m.W, v)), c = Math.cos(a), sn = Math.sin(a);
    const dx = tip[0] - piv[0], dy = tip[1] - piv[1];
    pts.push([piv[0] + dx * c - dy * sn + at(m.WX, v), piv[1] + dx * sn + dy * c + at(m.WY, v)]);
  }
  ctx.save();
  ctx.lineCap = "round";
  const a0 = ctx.globalAlpha;
  for (let i = 0; i < 10; i++) {
    const [p, q] = [pts[i], pts[i + 1]];
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.2) continue;
    ctx.globalAlpha = a0 * 0.9 * (1 - i / 10);
    ctx.strokeStyle = i < 3 ? "#ffffff" : "#bfe3ff";
    ctx.lineWidth = 7 * (1 - i / 11);
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]);
    ctx.lineTo(q[0], q[1]);
    ctx.stroke();
  }
  ctx.restore();
}

/** A scratch canvas for wounds clipped to the body (reused; at most 300 px). */
let scratch: HTMLCanvasElement | null = null;

/** Bloody: wounds painted on the body part only (its own alpha is the mask), the body part's
 *  size and place. `paint` draws in art units. */
function woundsOnBody(ctx: CanvasRenderingContext2D, body: Mips, mip: number, paint: (c: CanvasRenderingContext2D) => void) {
  const im = body[Math.min(mip, body.length - 1)];
  const w = im.width;
  scratch ??= document.createElement("canvas");
  // Both sides: a new canvas is 300 × 150, so checking the width alone left a 300 px one half height.
  if (scratch.width !== w || scratch.height !== w) scratch.width = scratch.height = w;
  const c = scratch.getContext("2d");
  if (!c) return;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = "source-over";
  c.globalAlpha = 1;
  c.clearRect(0, 0, w, w);
  c.setTransform(w / 200, 0, 0, w / 200, w / 2, (w * 110) / 200);
  c.save();
  paint(c);
  c.restore();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = "destination-in";
  c.drawImage(im, 0, 0, w, w);
  ctx.drawImage(scratch, -100, -110, 200, 200);
}

/** The Herald's trumpet: its bell at rest, the way it points, and when its three notes sound (abilities.py). */
const BELL: [number, number] = [60.2, -14.3];
const BELL_ANGLE = -38;
const NOTES = [0.32, 0.44, 0.56];

/** The fanfare: each note leaves the bell as two arcs that widen and fade. */
function fanfare(ctx: CanvasRenderingContext2D, u: number, P: Rig) {
  const [x, y] = limbAt("weapon", P, BELL[0], BELL[1]);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rad(BELL_ANGLE + P.W));
  ctx.lineCap = "round";
  const a0 = ctx.globalAlpha;
  NOTES.forEach((at0, i) => {
    const f = (u - at0) / (i === 2 ? 0.2 : 0.14);
    if (f <= 0 || f >= 1) return;
    for (const lag of [0, 0.22]) {
      const g = clamp01((f - lag) / (1 - lag));
      if (g <= 0) continue;
      const r = 9 + 17 * easeOutCubic(g);
      ctx.globalAlpha = a0 * (1 - g);
      for (const [c, w] of [["#1b1630", 5], ["#ffe27a", 2.8]] as [string, number][]) {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.arc(-4, 0, r, -0.75, 0.75);
        ctx.stroke();
      }
    }
  });
  ctx.restore();
}

/** Where the Medic's dropped potion lands, in art units (anim.py's Medic death track). */
const POTION_AT: [number, number] = [46, 50];
const POTION_BREAKS = 0.4;
const SHARDS: [number, number, number][] = [[-20, -16, -220], [-9, -26, 160], [5, -30, -140], [17, -20, 200], [24, -8, -180], [-25, -4, 140]];
const DROPS: [number, number, number][] = [[-14, -12, 2.2], [12, -14, 2], [-4, -18, 1.8], [20, -6, 1.6]];

/** The Medic's potion shatters where it lands and spills into a puddle (the design page's
 *  dMe-* effects, drawn here in art space). `u` is the death track's time, 0-1. */
function potionSpill(ctx: CanvasRenderingContext2D, u: number, alpha: number) {
  const since = u - POTION_BREAKS;
  if (since < 0) return;
  const [lx, ly] = POTION_AT;
  const ink = "#1f5e3a";
  ctx.save();
  // The puddle spreads on the ground, then fades with the body.
  const grow = easeOutCubic(clamp01(since / 0.15));
  const fade = 1 - clamp01((u - 0.8) / 0.12);
  if (grow > 0 && fade > 0) {
    ctx.globalAlpha = alpha * 0.85 * fade;
    ctx.fillStyle = "#4fd17a";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(lx, 57, 22 * grow, 5.2 * Math.max(0.4, grow), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#d9ffe4";
    ctx.beginPath();
    ctx.ellipse(lx - 6 * grow, 56, 7.5 * grow, 1.7 * grow, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const x of [-14, 3, 12]) {   // glass left lying in it
      ctx.beginPath();
      ctx.moveTo(lx + x * grow, 57);
      ctx.lineTo(lx + x * grow + 2, 53);
      ctx.lineTo(lx + x * grow + 4, 56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  // A flash on impact.
  if (since < 0.08) {
    const f = since / 0.08;
    ctx.globalAlpha = alpha * 0.9 * (1 - f);
    ctx.fillStyle = "#e9ffe9";
    ctx.beginPath();
    ctx.arc(lx, ly, 6 + 14 * f, 0, Math.PI * 2);
    ctx.fill();
  }
  // Glass shards and green drops thrown out, falling back.
  if (since < 0.18) {
    const f = since / 0.18;
    const out = easeOutCubic(clamp01(f / 0.45));
    ctx.globalAlpha = alpha * (f < 0.45 ? 1 : 1 - (f - 0.45) / 0.55);
    for (const [dx, dy, r] of SHARDS) {
      ctx.save();
      ctx.translate(lx + dx * (out + 0.4 * f), ly + dy * out + 20 * f * f);
      ctx.rotate(rad(r * f));
      ctx.fillStyle = "#d9ffe4";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(3, -6);
      ctx.lineTo(6, -1);
      ctx.lineTo(4, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = "#4fd17a";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.7;
    for (const [dx, dy, rr] of DROPS) {
      ctx.beginPath();
      ctx.arc(lx + dx * (out + 0.3 * f), ly + dy * out + 16 * f * f, rr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Where each part flies as a Bloody unit falls apart: x, y (art units) and a turn, by the end. */
const APART: Record<string, [number, number, number]> = {
  back: [-16, -4, -40], legL: [-16, 6, -80], legR: [16, 6, 80], body: [0, 12, 14],
  off: [-40, -26, -170], weapon: [42, -32, 210], front: [8, -46, 110],
};
function fallApart(t: number, seed: number): (k: string) => [number, number, number] | null {
  const f = easeOutCubic(clamp01(t / 0.75));
  const fall = 46 * t * t;
  const flip = seed % 2 ? 1 : -1;
  return (k) => {
    const v = APART[k];
    if (!v) return null;
    return [v[0] * f, v[1] * f + (k === "body" ? fall * 0.3 : fall), v[2] * f * flip];
  };
}

export interface ChibiOpts {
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
  /** The opponent is beside it (the battle's middle row): lunge sideways, not up or down. */
  sideways?: boolean;
  /** Bloody: share of health lost (0..1). */
  wounds?: number;
  /** Paints wounds in art units (characters.ts owns the look); used with `wounds`. */
  paintWounds?: (ctx: CanvasRenderingContext2D, w: number) => void;
}

/**
 * Draws the unit's chibi art if it has some and it has loaded. Returns false
 * (drawing nothing) otherwise, so the caller draws the shape character.
 */
export function drawChibi(ctx: CanvasRenderingContext2D, o: ChibiOpts): boolean {
  if (!CHIBI_KEYS.has(o.key)) return false;
  if (!loading) void preloadChibi();
  const unit = ART?.units[o.key];
  // Still loading: draw nothing, so the old shapes never flash up first.
  if (!unit) return !failed && !ART;
  const masteredLook = !!o.mastered && !!unit.mastered;
  // A side's Style dresses only its own units: Kawaii in pink (the mastered gold stays gold).
  const cute = cuteSide(o.side);
  const gory = bloodySide(o.side);
  const look: Look = cute ? "cute" : o.side;
  prepare(o.key, look, false);
  if (masteredLook) prepare(o.key, look, true);
  const want = READY.get(setId(o.key, look, masteredLook));
  const made = (r: typeof want) => typeof r === "object";
  const R = made(want) ? want : READY.get(setId(o.key, look, false));
  if (typeof R !== "object") return R !== "failed";

  const { pose, t, time, seed } = o;
  const phase = seed * 2.399;
  const amp = prefersReducedMotion() ? 0.5 : 1;
  // Which way the opponent is on screen: up for the player, down for the enemy.
  const s = o.side === "player" ? 1 : -1;
  let m: Moves = {};
  let u = 0; // loop time into the track
  let X = 0, Y = 0, Rot = 0, S = 1, SX = 1, SY = 1, A = 1;
  let lunge = 0; // toward the opponent, in art units
  let hopX = 0;
  let flash = 0;
  let glow = 0;
  let hurt = 0; // Kawaii: ears flatten, blush deepens
  let joy = 0; // Kawaii: ears perk up
  const P: Rig = { W: 0, O: 0, WX: 0, WY: 0, LR: 0, LL: 0, LY: 0, wpiv: unit.wp, op: unit.op, gear: [0, 0, 0], ogear: [0, 0, 0] };
  // Idle: a gentle bob, the arms swaying with it.
  const idle = (time / 2400 + phase) % 1;
  const breathe = () => {
    Y = -2 * (0.5 - 0.5 * Math.cos(2 * Math.PI * idle));
    P.W = 3 * Math.sin(2 * Math.PI * idle);
    P.O = -2 * Math.sin(2 * Math.PI * idle);
  };

  switch (pose) {
    case "attack": {
      m = ART!.attack[unit.style] ?? ART!.attack.sweep ?? {};
      const [a, b] = ATTACK_SPAN[unit.style] ?? [0.26, 0.74];
      u = a + (b - a) * clamp01(t);
      // The design swings sideways; the opponent is above or below, so the whole
      // unit lunges that way as the blow lands.
      lunge = LUNGE * Math.sin(Math.PI * clamp01((t - 0.2) / 0.6));
      if (cute) {
        // Kawaii: a happy bounce into the blow and a little hop after it.
        const hop = t < 0.3 ? Math.sin(Math.PI * (t / 0.3)) : t > 0.62 ? 0.6 * Math.sin(Math.PI * clamp01((t - 0.62) / 0.3)) : 0;
        Y -= 12 * hop * amp;
        SY *= 1 + 0.08 * hop;
        SX *= 1 - 0.05 * hop;
        joy = 1;
      }
      break;
    }
    case "hit": {
      const p = pulse(Math.min(1, t * 1.6));
      flash = (1 - easeOutCubic(t)) * 0.8;
      SY = 1 - 0.14 * p;
      SX = 1 + 0.1 * p;
      X = -6 * p;
      Rot = -6 * Math.sin(Math.PI * Math.min(1, t * 1.4));
      P.W = -10 * p;
      P.O = 10 * p;
      hurt = 1 - easeOutCubic(t);
      break;
    }
    case "dying": {
      if (cute) {
        // Kawaii: nobody dies. A squish, a spring up into a spin, then a pop into hearts
        // (fx happyPop bursts at 560 ms of the 680 ms pose, t ≈ 0.82).
        const dir = seed % 2 ? 1 : -1;
        if (t < 0.22) {
          const q = Math.sin(Math.PI * (t / 0.22));
          SY = 1 - 0.22 * q;
          SX = 1 + 0.16 * q;
          hurt = 0.6;
        } else if (t < 0.78) {
          const f = (t - 0.22) / 0.56;
          Y = -46 * Math.sin(Math.PI * Math.min(1, f * 0.9)) * amp;
          Rot = dir * 360 * easeOutCubic(f) * amp;
          S = 1 - 0.3 * f;
          joy = 1;
        } else {
          const f = (t - 0.78) / 0.22;
          Y = -40 * amp;
          S = 0.7 * (1 + 0.5 * Math.sin(Math.PI * Math.min(1, f * 1.6)));
          A = f < 0.25 ? 1 : 1 - (f - 0.25) / 0.75;
          joy = 1;
        }
        P.W = -40 * joy;
        P.O = 40 * joy;
        break;
      }
      m = unit.die ?? {};
      const [a, b] = DIE_SPAN[o.key] ?? [0.1, 0.9];
      u = a + (b - a) * clamp01(t);
      flash = t < 0.2 ? 0.6 * (1 - t / 0.2) : 0;
      break;
    }
    case "ability": {
      // The design loops each ability over 2.4 s; the move itself sits in this share of it.
      m = unit.ability ?? {};
      u = 0.1 + 0.82 * clamp01(t);
      glow = 0.35 * pulse(t);
      break;
    }
    case "spawn": {
      S = Math.max(0.001, easeOutBack(clamp01(t)));
      A = clamp01(t * 3);
      break;
    }
    case "merge": {
      m = LEVEL;
      u = 0.18 + 0.52 * clamp01(t);
      glow = pulse(t);
      flash = 0.3 * pulse(t);
      break;
    }
    case "selected": {
      const ph = (time / 330 + phase) % 1;
      const hop = Math.sin(Math.PI * ph);
      const land = 1 - hop;
      Y = -hop * 12;
      SY = 1 + 0.06 * hop - 0.08 * land ** 3;
      SX = 1 - 0.04 * hop + 0.06 * land ** 3;
      P.W = -14 * hop;
      P.O = 14 * hop;
      P.LY = -3 * hop;
      glow = 0.25;
      joy = 1;
      break;
    }
    case "dodge": {
      const p = Math.sin(Math.PI * clamp01(t));
      X = -14 * p;
      Rot = -8 * p;
      P.LL = -3 * p;
      break;
    }
    case "dance": {
      const beat = time / 380 + phase;
      const ph = beat - Math.floor(beat);
      const side = Math.floor(beat) % 2 === 0 ? 1 : -1;
      const hop = Math.sin(Math.PI * ph) * amp;
      const land = 1 - hop;
      Y = -hop * 16;
      SY = 1 + 0.08 * hop - 0.1 * land ** 3;
      SX = 1 - 0.05 * hop + 0.08 * land ** 3;
      Rot = side * 8 * hop;
      P.W = -30 + 40 * Math.sin(beat * Math.PI * 2) * amp;
      P.O = 30 - 40 * Math.sin(beat * Math.PI * 2) * amp;
      if (side > 0) P.LR = -4 * hop;
      else P.LL = -4 * hop;
      joy = 1;
      break;
    }
    case "sad": {
      const sway = Math.sin((time / 1500 + phase) * Math.PI * 2);
      Y = 3;
      SY = 0.93 + 0.02 * Math.sin(time / 650 + phase) * amp;
      SX = 1.03;
      Rot = sway * 3 * amp;
      P.W = 18;
      P.O = -14;
      break;
    }
    default:
      breathe();
  }

  if (m.P) P.wpiv = m.P;
  if (u > 0) {
    X += at(m.X, u); Y += at(m.Y, u); Rot += at(m.R, u);
    S *= at(m.S, u, 1); SX *= at(m.SX, u, 1); SY *= at(m.SY, u, 1); A *= at(m.A, u, 1);
    P.W += at(m.W, u); P.O += at(m.O, u); P.WX += at(m.WX, u); P.WY += at(m.WY, u);
    P.LR += at(m.LR, u); P.LL += at(m.LL, u); P.LY += at(m.LY, u);
    P.gear = [at(m.GX, u), at(m.GY, u), at(m.GR, u), at(m.GA, u, 1)];
    P.ogear = [at(m.OGX, u), at(m.OGY, u), at(m.OGR, u)];
    X += at(m.J, u) * Math.sin((u * 2400) / 18);
  }
  if (A <= 0) return true;

  // Bloody's range, from the health lost (0 at full health, on Low graphics and in portraits):
  // the off arm is gone from half, a leg from four fifths (it leans on the other), and a death
  // falls apart, each part flung its own way.
  const w = o.wounds ?? 0;
  const lostArm = gory && w >= 0.55 && !!unit.base.off;
  const lostLeg = gory && w >= 0.8;
  const hide = lostArm || lostLeg ? new Set([...(lostArm ? ["off"] : []), ...(lostLeg ? ["legL"] : [])]) : undefined;
  if (lostLeg && pose !== "dying") Rot -= 5;
  const apart = gory && pose === "dying" && amp > 0.6 ? fallApart(t, seed) : undefined;

  // Fit the art (about 132 × 128 units, chest to feet 57) in the unit's box:
  // its height ≈ 1.75 × `size`, the same room the shape characters use.
  const k = (o.size * 1.75) / 128;
  const dpr = ctx.getTransform().a || 1;
  // The rasterised copy closest to (but not below) the size drawn.
  const px = 200 * k * dpr;
  const mip = px > 150 ? 0 : px > 75 ? 1 : px > 38 ? 2 : 3;
  const order = unit.order ?? ORDER;

  ctx.save();
  const baseAlpha = ctx.globalAlpha;
  ctx.globalAlpha *= A;
  // Side by side the swing itself reads; only a small step toward the opponent.
  if (o.sideways) ctx.translate(o.cx + hopX + lunge * 0.25 * k * s, o.cy);
  else ctx.translate(o.cx + hopX, o.cy - lunge * k * s);
  if (o.side === "enemy") ctx.scale(-1, 1);
  ctx.scale(k, k);
  // The art's middle (chest to feet) sits on the box's centre.
  ctx.translate(0, -5);
  if (glow > 0) {
    ctx.save();
    ctx.globalAlpha *= Math.min(1, glow) * 0.55;
    const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 78);
    g.addColorStop(0, "rgba(255, 216, 102, 0.9)");
    g.addColorStop(1, "rgba(255, 216, 102, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 78, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (o.pose === "dying" && !cute && o.key === "medic") potionSpill(ctx, u, baseAlpha);
  // Bloody: a pool under the feet, bigger the more it has bled, spreading as it dies (it stays
  // while the body fades).
  if (gory) {
    ctx.save();
    ctx.globalAlpha = baseAlpha;
    drawPool(ctx, w, pose === "dying" ? easeOutCubic(clamp01(t / 0.7)) : 0);
    ctx.restore();
  }
  const C = m.C ?? 55;
  ctx.translate(X, Y);
  ctx.translate(0, C);
  ctx.rotate(rad(Rot));
  ctx.scale(S * SX, S * SY);
  ctx.translate(0, -C);
  const paint = o.paintWounds;
  const wounds = w > 0.02 && paint;
  const cs: CuteState = { time, seed, hurt, joy };
  drawParts(ctx, R, order, P, mip, !apart, {
    afterBody:
      gory || wounds || cute
        ? (body) => {
            if (gory || wounds)
              woundsOnBody(ctx, body, mip, (c) => {
                if (gory) paintWorn(c, w);
                if (wounds) {
                  c.translate(0, 14);   // mostly on the chest, below the face
                  paint(c, Math.min(1, w));
                }
              });
            if (cute) drawCuteFace(ctx, o.key, cs);
          }
        : undefined,
    beforeBody: cute ? () => drawCuteEars(ctx, o.key, cs) : undefined,
    onWeapon: gory && w > 0.25 ? (mips) => woundsOnBody(ctx, mips, mip, (c) => paintWeaponBlood(c, seed, w)) : undefined,
    hide,
    apart,
  });
  if (gory && !apart) {
    const moving = idleMotion() ? time : 0;
    if (lostArm) drawStump(ctx, unit.op[0], unit.op[1], 6, moving);
    if (lostLeg) drawStump(ctx, -9, 45, 5, moving + 190);
    if (pose !== "spawn" && w > 0.15 && idleMotion()) {
      drawDrip(ctx, time, seed, 7.6, -9, w);
      if (lostArm) drawDrip(ctx, time, seed + 3, unit.op[0], unit.op[1] + 4, w);
    }
  }
  if (pose === "ability" && o.key === "herald") fanfare(ctx, u, P);
  if (pose === "attack" && TRAIL_UNITS.has(o.key)) {
    const tip = tipOf(o.key, R.parts.weapon, P.wpiv);
    if (tip) drawTrail(ctx, m, u, P.wpiv, tip);
  }
  if (flash > 0.02) {
    // A hit flash: the parts again, added on top.
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha *= flash;
    drawParts(ctx, R, order, P, mip, false);
  }
  ctx.restore();
  return true;
}

