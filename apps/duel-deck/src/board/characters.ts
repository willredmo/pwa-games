import { cuteSide } from "./looks";
import type { Side } from "../engine/types";
import {
  clamp01,
  easeInCubic,
  easeInOutSine,
  easeOutBack,
  easeOutCubic,
  prefersReducedMotion,
  pulse,
  type Pose,
} from "./anim";
import { drawChibi } from "./chibi";
import { drawInk } from "./ink";
import { Detail, behind, detailFor, greaves, item, onBody, topAt, type Paint, type Part } from "./detail";

export { Detail, detailFor };

// Procedural unit characters: flat vector shapes with eyes, a weapon and a
// pose-driven animation. Pure function of its options — no internal state.
//
// Local space: origin at the unit centre, up is -y. Both sides are drawn upright
// (enemies used to be flipped, which read as upside down once units had legs);
// only the forward lunge offset points toward the opponent.

export interface CharacterOpts {
  /** Unit type: "guard" | "striker" | "skirmisher" | "bulwark" | "berserker". */
  key: string;
  /** Colour and facing: player units face up (toward the enemy), enemy down. */
  side: Side;
  /** Centre of the character in CSS px. */
  cx: number;
  cy: number;
  /** Half the box the character must fit in (CSS px). */
  size: number;
  /** Continuous clock (ms) for idle motion: breathing, blinking, bobbing. */
  time: number;
  /** Current pose and its 0..1 progress (see board/anim.ts). */
  pose: Pose;
  t: number;
  /** Stable per-unit number so idle loops of identical units don't sync up. */
  seed: number;
  /** Merges absorbed — higher tiers can look grander. */
  merges: number;
  /** Blood setting: share of health lost (0..1), drawn as wounds. Absent = none. */
  wounds?: number;
  /** How much to draw (board/detail.ts). Absent: from the size, `detailFor(size / 0.43)`. */
  detail?: Detail;
  /** At the level cap: a gold trim from Card level up. */
  mastered?: boolean;
  /** At the level cap, for chibi art only: its mastered look (the board's shapes stay plain). */
  masteredArt?: boolean;
  /**
   * The opponent stands beside it, not above or below (the battle's shared
   * middle row): lunges go right for the player, left for the enemy.
   */
  sideways?: boolean;
  /** Ink units: the most height they may take, and where their feet stand (board/ink.ts). */
  tall?: number;
  feet?: number;
  /** Ink units: a colour laid over the drawing (board/ink.ts). */
  tint?: [string, number];
}

type RGB = readonly [number, number, number];

interface Palette {
  fill: RGB;
  edge: RGB;
  dark: RGB;
}

const PLAYER: Palette = { fill: [0x3a, 0x86, 0xd6], edge: [0x9e, 0xcb, 0xf5], dark: [0x22, 0x55, 0x92] };
/** Kawaii mode (a hidden setting): your units in pink. */
const KAWAII_PLAYER: Palette = { fill: [0xff, 0x8f, 0xc8], edge: [0xff, 0xd6, 0xec], dark: [0xd9, 0x5a, 0xa0] };
const BLUSH: RGB = [0xff, 0x5c, 0x9d];

/** Wound colours (Blood setting): clotted, blood, fresh. */
const BLOOD_RGB = ["#4a0509", "#8a0d16", "#c8242c"] as const;
const ENEMY: Palette = { fill: [0xd1, 0x48, 0x3a], edge: [0xf2, 0xa2, 0x94], dark: [0x8c, 0x27, 0x20] };
const STEEL: RGB = [0xe2, 0xe7, 0xef];
const STEEL_D: RGB = [0x8e, 0x98, 0xaa];
const WOOD: RGB = [0x8a, 0x62, 0x3c];
const GOLD: RGB = [0xf5, 0xc8, 0x42];
const INK: RGB = [0x16, 0x14, 0x22];
const WHITE: RGB = [0xff, 0xff, 0xff];

// Per-call white-flash amount; set at the top of drawCharacter.
let FLASH = 0;
/** Tear progress (0..1) for the sad face, or -1 for none. Set per draw like FLASH. */
let TEAR = -1;
/** The detail level of the draw in progress. Set per draw like FLASH. */
let DETAIL: Detail = Detail.Board;
/** The detail layers' colours, from Card level up (null below it). */
let PAINT: Paint | null = null;
/** An item's detail layers, in its current transform (Card level up). */
function layer(key: string, part: Part, R: number, ctx: CanvasRenderingContext2D = CTX!): void {
  if (PAINT) item(ctx, key, part, R, DETAIL, PAINT);
}
let CTX: CanvasRenderingContext2D | null = null;
const GOLD_D: RGB = [0x9a, 0x6f, 0x1c];
const WOOD_D: RGB = [0x4d, 0x2f, 0x17];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** Colours for the detail layers, flashed like everything else. */
function paintOf(P: Palette, side: Side): Paint {
  return {
    fill: m(P.fill), edge: m(P.edge), dark: m(P.dark), mid: m(mix(P.fill, P.dark, 0.45)), light: m(mix(P.fill, P.edge, 0.35)),
    steel: m(STEEL), steelD: m(STEEL_D), wood: m(WOOD), woodD: m(WOOD_D), gold: m(GOLD), goldD: m(GOLD_D), ink: m(INK), white: m(WHITE),
    plume: m(side === "player" ? [0xd8, 0x40, 0x4a] : [0x4a, 0x34, 0x7a]), plumeL: m(side === "player" ? [0xff, 0x8a, 0x8a] : [0x8f, 0x78, 0xc8]), gem: m([0xd8, 0x40, 0x4a]),
  };
}
function m(c: RGB): string {
  const f = FLASH;
  if (f <= 0.004) return `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
  return `rgb(${(c[0] + (255 - c[0]) * f) | 0},${(c[1] + (255 - c[1]) * f) | 0},${(c[2] + (255 - c[2]) * f) | 0})`;
}

/** Top (most forward) extent of each body, in units of R — used for crowns. */
const TOP: Record<string, number> = { archer: 0.95, guard: 0.82, striker: 1, skirmisher: 1, bulwark: 0.87, berserker: 1, squire: 0.66, knight: 0.86, herald: 0.98, lancer: 1, medic: 0.88, warden: 0.88, acolyte: 1, beacon: 1, sentinel: 0.95, merchant: 0.95, hoarder: 0.92, bounty: 0.75, taxman: 0.95, golem: 0.87 };
/** Lowest (rearmost) extent of each body in local space, in R — where legs go. */
const BOTTOM: Record<string, number> = { archer: 0.85, guard: 0.82, striker: 0.8, skirmisher: 1, bulwark: 0.87, berserker: 0.9, squire: 0.78, knight: 0.92, herald: 0.79, lancer: 0.85, medic: 0.88, warden: 0.88, acolyte: 0.86, beacon: 0.78, sentinel: 0.9, merchant: 0.86, hoarder: 0.8, bounty: 0.92, taxman: 0.9, golem: 0.85 };
/** Eye line (local y, in R) and half-spacing. */
const EYE_Y: Record<string, number> = { archer: 0.12, guard: -0.1, striker: 0.16, skirmisher: 0.02, bulwark: -0.04, berserker: -0.06, squire: -0.06, knight: -0.12, herald: 0.02, lancer: 0.02, medic: -0.04, warden: -0.06, acolyte: 0.18, beacon: 0.12, sentinel: -0.12, merchant: 0.12, hoarder: 0.2, bounty: -0.1, taxman: -0.2, golem: -0.05 };
const EYE_X: Record<string, number> = { archer: 0.24, guard: 0.3, striker: 0.24, skirmisher: 0.27, bulwark: 0.25, berserker: 0.32, squire: 0.24, knight: 0.26, herald: 0.17, lancer: 0.24, medic: 0.19, warden: 0.28, acolyte: 0.24, beacon: 0.22, sentinel: 0.26, merchant: 0.26, hoarder: 0.3, bounty: 0.26, taxman: 0.22, golem: 0.3 };

const enum Eye {
  Open,
  Closed,
  Pain,
  Cross,
  Happy,
  /** Droopy and looking down, with a frown and a falling tear (the result screen's losers). */
  Sad,
}

function bodyPath(ctx: CanvasRenderingContext2D, key: string, R: number): void {
  ctx.beginPath();
  switch (key) {
    case "guard": {
      const h = R * 0.82;
      const r = R * 0.22;
      ctx.moveTo(-h + r, -h);
      ctx.arcTo(h, -h, h, h, r);
      ctx.arcTo(h, h, -h, h, r);
      ctx.arcTo(-h, h, -h, -h, r);
      ctx.arcTo(-h, -h, h, -h, r);
      break;
    }
    case "striker":
      ctx.moveTo(0, -R);
      ctx.lineTo(R * 0.92, R * 0.8);
      ctx.lineTo(-R * 0.92, R * 0.8);
      break;
    case "skirmisher":
      ctx.moveTo(0, -R);
      ctx.lineTo(R * 0.88, 0);
      ctx.lineTo(0, R);
      ctx.lineTo(-R * 0.88, 0);
      break;
    case "squire":
    case "knight": {
      // Heater-shield body: flat top, curving to a point. The Squire is the
      // same shape, just smaller — it hasn't grown into it yet.
      const k = key === "squire" ? 0.78 : 0.92;
      const hw = R * 0.8 * k;
      const top = -R * 0.86 * k;
      ctx.moveTo(-hw, top);
      ctx.lineTo(hw, top);
      ctx.lineTo(hw, R * 0.12 * k);
      ctx.quadraticCurveTo(hw * 0.8, R * 0.72 * k, 0, R * k);
      ctx.quadraticCurveTo(-hw * 0.8, R * 0.72 * k, -hw, R * 0.12 * k);
      break;
    }
    case "lancer":
      // Kite: a point forward, broad shoulders, a flat base.
      ctx.moveTo(0, -R);
      ctx.lineTo(R * 0.74, -R * 0.18);
      ctx.lineTo(R * 0.5, R * 0.85);
      ctx.lineTo(-R * 0.5, R * 0.85);
      ctx.lineTo(-R * 0.74, -R * 0.18);
      break;
    case "archer":
      // An arrowhead, point forward, its barbs swept back.
      ctx.moveTo(0, -R);
      ctx.lineTo(R * 0.84, R * 0.32);
      ctx.quadraticCurveTo(R * 0.86, R * 0.85, R * 0.5, R * 0.85);
      ctx.lineTo(-R * 0.5, R * 0.85);
      ctx.quadraticCurveTo(-R * 0.86, R * 0.85, -R * 0.84, R * 0.32);
      break;
    case "medic": {
      // A plump, rounded plus.
      const a = R * 0.4;
      const e = R * 0.88;
      const r = R * 0.16;
      ctx.moveTo(-a + r, -e);
      ctx.arcTo(a, -e, a, -a, r);
      ctx.lineTo(a, -a);
      ctx.arcTo(e, -a, e, a, r);
      ctx.arcTo(e, a, a, a, r);
      ctx.lineTo(a, a);
      ctx.arcTo(a, e, -a, e, r);
      ctx.arcTo(-a, e, -a, a, r);
      ctx.lineTo(-a, a);
      ctx.arcTo(-e, a, -e, -a, r);
      ctx.arcTo(-e, -a, -a, -a, r);
      ctx.lineTo(-a, -a);
      ctx.arcTo(-a, -e, a, -e, r);
      break;
    }
    case "herald":
      // Five-point star, a point forward; rounded joins keep it friendly.
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 === 0 ? R * 0.98 : R * 0.5;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      break;
    case "bulwark":
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const x = Math.cos(a) * R * 0.9;
        const y = Math.sin(a) * R * 0.87;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      break;
    case "warden": {
      // Octagon: a squat, steady block, sturdier-looking than its stats.
      for (let i = 0; i < 8; i++) {
        const a = Math.PI / 8 + (i * Math.PI) / 4;
        const x = Math.cos(a) * R * 0.95;
        const y = Math.sin(a) * R * 0.95;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      break;
    }
    case "sentinel": {
      // Pillar: a tall block with battlements along its forward edge.
      const w = R * 0.72;
      ctx.moveTo(-w, R * 0.9);
      ctx.lineTo(-w, -R * 0.7);
      for (let i = 0; i < 3; i++) {
        const x0 = -w + (i * 2 * w) / 3;
        const x1 = x0 + (2 * w) / 3;
        ctx.lineTo(x0, -R * 0.95);
        ctx.lineTo(x0 + (x1 - x0) * 0.55, -R * 0.95);
        ctx.lineTo(x0 + (x1 - x0) * 0.55, -R * 0.7);
        ctx.lineTo(x1, -R * 0.7);
      }
      ctx.lineTo(w, R * 0.9);
      break;
    }
    case "beacon":
      // Lantern: a narrow body under a pointed roof, the point forward, the
      // way whatever it carries goes.
      ctx.moveTo(0, -R);
      ctx.lineTo(R * 0.64, -R * 0.42);
      ctx.lineTo(R * 0.64, R * 0.58);
      ctx.quadraticCurveTo(R * 0.64, R * 0.78, R * 0.44, R * 0.78);
      ctx.lineTo(-R * 0.44, R * 0.78);
      ctx.quadraticCurveTo(-R * 0.64, R * 0.78, -R * 0.64, R * 0.58);
      ctx.lineTo(-R * 0.64, -R * 0.42);
      break;
    case "acolyte": {
      // Teardrop, point forward: a drop of what it gives away.
      ctx.moveTo(0, -R);
      ctx.bezierCurveTo(R * 0.35, -R * 0.55, R * 0.86, -R * 0.05, R * 0.82, R * 0.32);
      ctx.arc(0, R * 0.32, R * 0.82, 0, Math.PI, false);
      ctx.bezierCurveTo(-R * 0.86, -R * 0.05, -R * 0.35, -R * 0.55, 0, -R);
      break;
    }
    case "merchant": {
      // A money pouch: a round sack, cinched near the top, a tuft above.
      ctx.moveTo(-R * 0.3, -R * 0.62);
      ctx.quadraticCurveTo(-R * 0.42, -R * 0.95, -R * 0.12, -R * 0.82);
      ctx.quadraticCurveTo(0, -R * 1.0, R * 0.12, -R * 0.82);
      ctx.quadraticCurveTo(R * 0.42, -R * 0.95, R * 0.3, -R * 0.62);
      ctx.bezierCurveTo(R * 1.0, -R * 0.4, R * 1.0, R * 0.85, 0, R * 0.86);
      ctx.bezierCurveTo(-R * 1.0, R * 0.85, -R * 1.0, -R * 0.4, -R * 0.3, -R * 0.62);
      break;
    }
    case "hoarder": {
      // A treasure chest: a box under a domed lid.
      const hw = R * 0.86;
      ctx.moveTo(-hw, -R * 0.2);
      ctx.quadraticCurveTo(-hw, -R * 0.92, 0, -R * 0.92);
      ctx.quadraticCurveTo(hw, -R * 0.92, hw, -R * 0.2);
      ctx.lineTo(hw, R * 0.8);
      ctx.lineTo(-hw, R * 0.8);
      break;
    }
    case "bounty": {
      // A sheriff's badge: a rounded pentagon, point down.
      for (let i = 0; i < 5; i++) {
        const a = Math.PI / 2 + (i * 2 * Math.PI) / 5;
        const x = Math.cos(a) * R * 0.95;
        const y = Math.sin(a) * R * 0.92;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      break;
    }
    case "taxman": {
      // A ledger: a tall, upright book with rounded corners.
      const w = R * 0.62;
      const r = R * 0.16;
      ctx.moveTo(-w + r, -R * 0.95);
      ctx.arcTo(w, -R * 0.95, w, R * 0.9, r);
      ctx.arcTo(w, R * 0.9, -w, R * 0.9, r);
      ctx.arcTo(-w, R * 0.9, -w, -R * 0.95, r);
      ctx.arcTo(-w, -R * 0.95, w, -R * 0.95, r);
      break;
    }
    case "golem": {
      // A chunky boulder: a lumpy, uneven many-sided rock.
      const pts = [0.92, 0.8, 0.97, 0.84, 0.95, 0.78, 0.9, 0.86, 0.96];
      pts.forEach((k, i) => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / pts.length;
        const x = Math.cos(a) * R * k;
        const y = Math.sin(a) * R * k * 0.95;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      break;
    }
    default:
      ctx.arc(0, 0, R * 0.9, 0, Math.PI * 2);
  }
  ctx.closePath();
}

/** A gold coin with a rim and a shine, centred at (x, y). */
function coin(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, lw: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = m(GOLD);
  ctx.fill();
  ctx.strokeStyle = m([0xb5, 0x8a, 0x1a]);
  ctx.lineWidth = lw * 0.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.28, 0, Math.PI * 2);
  ctx.fillStyle = m(WHITE);
  ctx.globalAlpha *= 0.6;
  ctx.fill();
  ctx.globalAlpha /= 0.6;
}

function trail(ctx: CanvasRenderingContext2D, px: number, py: number, L: number, ang: number, sgn: number, a: number, lw: number): void {
  if (a < 0.05) return;
  const th = -Math.PI / 2 + ang;
  ctx.save();
  ctx.globalAlpha *= a * 0.6;
  ctx.strokeStyle = m(WHITE);
  ctx.lineWidth = lw * 2.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(px, py, L, th + sgn * 1.1, th, sgn > 0);
  ctx.stroke();
  ctx.restore();
}

function blade(ctx: CanvasRenderingContext2D, len: number, wid: number, lw: number): void {
  ctx.beginPath();
  ctx.moveTo(-wid, 0);
  ctx.lineTo(-wid, -len * 0.82);
  ctx.lineTo(0, -len);
  ctx.lineTo(wid, -len * 0.82);
  ctx.lineTo(wid, 0);
  ctx.closePath();
  ctx.fillStyle = m(STEEL);
  ctx.strokeStyle = m(STEEL_D);
  ctx.lineWidth = lw;
  ctx.fill();
  ctx.stroke();
  // fuller line
  ctx.beginPath();
  ctx.moveTo(0, -len * 0.1);
  ctx.lineTo(0, -len * 0.8);
  ctx.strokeStyle = m(STEEL_D);
  ctx.lineWidth = lw * 0.6;
  ctx.stroke();
}

function weapon(
  ctx: CanvasRenderingContext2D,
  key: string,
  R: number,
  P: Palette,
  w: number,
  sway: number,
  str: number,
  lw: number,
): void {
  ctx.lineJoin = "round";
  switch (key) {
    case "merchant": {
      // Holds up a coin on the right; it bobs higher on an "attack".
      coin(ctx, R * 0.88, R * 0.05 - Math.max(0, w) * R * 0.35 + sway * R * 0.2, R * 0.24, lw);
      break;
    }
    case "hoarder": {
      // A stack of coins at its side, and a lock on the lid.
      for (let i = 0; i < 3; i++) coin(ctx, R * 0.98, R * 0.62 - i * R * 0.16, R * 0.2, lw);
      ctx.fillStyle = m(GOLD);
      ctx.fillRect(-R * 0.1, -R * 0.3, R * 0.2, R * 0.22);
      break;
    }
    case "bounty": {
      // A short knife, right.
      const ang = -w * 1.1 + sway * 0.6 + 0.35;
      trail(ctx, R * 0.82, R * 0.15, R * 0.7, ang, 1, str, lw);
      ctx.save();
      ctx.translate(R * 0.82, R * 0.15);
      ctx.rotate(ang);
      ctx.fillStyle = m(WOOD);
      ctx.fillRect(-R * 0.05, -R * 0.02, R * 0.1, R * 0.26);
      blade(ctx, R * 0.62, R * 0.08, lw * 0.7);
      ctx.restore();
      break;
    }
    case "taxman": {
      // A quill, right: it scratches down on an "attack".
      const ang = 0.5 - w * 0.6 + sway * 0.4;
      ctx.save();
      ctx.translate(R * 0.72, R * 0.25);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, R * 0.1);
      ctx.quadraticCurveTo(R * 0.22, -R * 0.45, 0, -R * 0.95);
      ctx.quadraticCurveTo(-R * 0.12, -R * 0.45, 0, R * 0.1);
      ctx.fillStyle = m(WHITE);
      ctx.strokeStyle = m(STEEL_D);
      ctx.lineWidth = lw * 0.6;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;
    }
    case "golem": {
      // Gold veins across the rock (no weapon: it hits with itself).
      ctx.strokeStyle = m(GOLD);
      ctx.lineWidth = lw * 1.1;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-R * 0.55, R * 0.45);
      ctx.lineTo(-R * 0.2, R * 0.2);
      ctx.lineTo(-R * 0.3, -R * 0.1);
      ctx.moveTo(R * 0.6, R * 0.35);
      ctx.lineTo(R * 0.3, R * 0.5);
      ctx.moveTo(R * 0.15, -R * 0.55);
      ctx.lineTo(R * 0.4, -R * 0.3);
      ctx.stroke();
      break;
    }
    case "archer": {
      // A short bow held out on the right, arching forward, with an arrow
      // nocked; on an "attack" the string comes back and the arrow with it.
      const draw = Math.max(0, w) + str * 0.4;
      ctx.save();
      ctx.translate(R * 1.06, R * 0.12 + sway * R * 0.15);
      ctx.rotate(sway * 0.25);
      const span = R * 0.44;
      const rise = R * 0.34;
      // Limbs.
      ctx.strokeStyle = m(WOOD_D);
      ctx.lineWidth = lw * 1.9;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-span, rise * 0.15);
      ctx.quadraticCurveTo(0, -rise * 1.6, span, rise * 0.15);
      ctx.stroke();
      ctx.strokeStyle = m(WOOD);
      ctx.lineWidth = lw * 1.1;
      ctx.stroke();
      // String, pulled back to the nock.
      const nockY = rise * 0.15 + draw * R * 0.42;
      ctx.strokeStyle = m(WHITE);
      ctx.lineWidth = lw * 0.5;
      ctx.beginPath();
      ctx.moveTo(-span, rise * 0.15);
      ctx.lineTo(0, nockY);
      ctx.lineTo(span, rise * 0.15);
      ctx.stroke();
      // Arrow.
      const tip = nockY - R * 0.9;
      ctx.strokeStyle = m(WOOD_D);
      ctx.lineWidth = lw * 0.8;
      ctx.beginPath();
      ctx.moveTo(0, nockY);
      ctx.lineTo(0, tip + R * 0.12);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, tip);
      ctx.lineTo(R * 0.1, tip + R * 0.18);
      ctx.lineTo(-R * 0.1, tip + R * 0.18);
      ctx.closePath();
      ctx.fillStyle = m(STEEL);
      ctx.strokeStyle = m(STEEL_D);
      ctx.lineWidth = lw * 0.6;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = m(P.edge);
      ctx.beginPath();
      ctx.moveTo(0, nockY - R * 0.04);
      ctx.lineTo(-R * 0.1, nockY + R * 0.06);
      ctx.lineTo(0, nockY - R * 0.16);
      ctx.lineTo(R * 0.1, nockY + R * 0.06);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      break;
    }
    case "lancer": {
      // A long lance couched on the right: it thrusts well past the body on an
      // attack (it reaches the unit behind, after all), with a small pennon.
      const thrust = -Math.max(0, w) * R * 0.7;
      ctx.save();
      ctx.translate(R * 0.62, R * 0.55 + thrust);
      ctx.rotate(sway * 0.3 - 0.06);
      if (str > 0.1) {
        ctx.save();
        ctx.globalAlpha *= str * 0.5;
        ctx.strokeStyle = m(WHITE);
        ctx.lineWidth = lw * 2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(0, -R * 1.3);
        ctx.lineTo(0, -R * 0.6);
        ctx.stroke();
        ctx.restore();
      }
      ctx.strokeStyle = m(WOOD);
      ctx.lineWidth = lw * 1.3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, R * 0.2);
      ctx.lineTo(0, -R * 1.25);
      ctx.stroke();
      // Steel point.
      ctx.beginPath();
      ctx.moveTo(-R * 0.11, -R * 1.2);
      ctx.lineTo(0, -R * 1.72);
      ctx.lineTo(R * 0.11, -R * 1.2);
      ctx.closePath();
      ctx.fillStyle = m(STEEL);
      ctx.strokeStyle = m(STEEL_D);
      ctx.lineWidth = lw * 0.7;
      ctx.fill();
      ctx.stroke();
      // Pennon below the point.
      ctx.beginPath();
      ctx.moveTo(0, -R * 1.18);
      ctx.lineTo(-R * 0.36 - sway * R, -R * 1.08);
      ctx.lineTo(0, -R * 0.96);
      ctx.closePath();
      ctx.fillStyle = m(P.edge);
      ctx.fill();
      ctx.restore();
      break;
    }
    case "warden": {
      // A staff topped with a glowing orb; on an "attack" it raises it and a
      // faint dome of light flickers ahead, the barrier going up.
      const lift = Math.max(0, w) * R * 0.22;
      ctx.save();
      ctx.translate(R * 0.8, R * 0.4 - lift);
      ctx.rotate(sway * 0.5);
      ctx.strokeStyle = m(WOOD);
      ctx.lineWidth = lw * 1.1;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -R * 1.05);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -R * 1.18, R * 0.18, 0, Math.PI * 2);
      ctx.fillStyle = m([0x9e, 0xe6, 0xff]);
      ctx.strokeStyle = m([0x2a, 0x6f, 0xa8]);
      ctx.lineWidth = lw * 0.7;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      const glow = Math.max(0, w) + str * 0.5;
      if (glow > 0.05) {
        ctx.save();
        ctx.globalAlpha *= Math.min(1, glow) * 0.55;
        ctx.strokeStyle = m([0x9e, 0xe6, 0xff]);
        ctx.lineWidth = lw * 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, R * 1.35, -Math.PI * 0.85, -Math.PI * 0.15);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case "sentinel": {
      // A round shield ringed with spikes; when it strikes back the spikes flare.
      ctx.save();
      ctx.translate(R * 0.8, R * 0.15);
      ctx.rotate(sway * 0.3);
      const flare = Math.max(0, w) + str * 0.6;
      ctx.fillStyle = m(STEEL);
      ctx.strokeStyle = m(STEEL_D);
      ctx.lineWidth = lw * 0.7;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const r0 = R * 0.34;
        const r1 = R * (0.5 + 0.08 * Math.min(1, flare));
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - 0.22) * r0, Math.sin(a - 0.22) * r0);
        ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a + 0.22) * r0, Math.sin(a + 0.22) * r0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.12, 0, Math.PI * 2);
      ctx.fillStyle = m(GOLD);
      ctx.fill();
      layer("sentinel", "shield", R);
      ctx.restore();
      break;
    }
    case "beacon": {
      // A lantern on a pole; when it relays (an "attack" pose), it flares and
      // two chevrons flash ahead of it, pointing the way the buff goes.
      const lift = Math.max(0, w) * R * 0.2;
      ctx.save();
      ctx.translate(R * 0.82, R * 0.42 - lift);
      ctx.rotate(sway * 0.45);
      ctx.strokeStyle = m(WOOD);
      ctx.lineWidth = lw * 1.1;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -R * 0.95);
      ctx.stroke();
      ctx.fillStyle = m(GOLD);
      ctx.strokeStyle = m([0x8a, 0x5a, 0x00]);
      ctx.lineWidth = lw * 0.7;
      ctx.beginPath();
      ctx.rect(-R * 0.17, -R * 1.32, R * 0.34, R * 0.34);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-R * 0.22, -R * 1.32);
      ctx.lineTo(0, -R * 1.5);
      ctx.lineTo(R * 0.22, -R * 1.32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      const glow = Math.max(0, w) + str * 0.5;
      if (glow > 0.05) {
        ctx.save();
        ctx.globalAlpha *= Math.min(1, glow) * 0.7;
        ctx.strokeStyle = m(GOLD);
        ctx.lineWidth = lw * 1.3;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (const k of [0, 1]) {
          const y = -R * (1.25 + k * 0.28);
          ctx.beginPath();
          ctx.moveTo(-R * 0.3, y + R * 0.18);
          ctx.lineTo(0, y);
          ctx.lineTo(R * 0.3, y + R * 0.18);
          ctx.stroke();
        }
        ctx.restore();
      }
      break;
    }
    case "acolyte": {
      // A chalice held up in both hands, a little heart glowing above it that
      // swells when it gives.
      const lift = Math.max(0, w) * R * 0.25;
      ctx.save();
      ctx.translate(R * 0.72, R * 0.3 - lift);
      ctx.rotate(sway * 0.4);
      ctx.beginPath();
      ctx.moveTo(-R * 0.22, -R * 0.42);
      ctx.quadraticCurveTo(-R * 0.2, -R * 0.12, 0, -R * 0.1);
      ctx.quadraticCurveTo(R * 0.2, -R * 0.12, R * 0.22, -R * 0.42);
      ctx.closePath();
      ctx.fillStyle = m(GOLD);
      ctx.strokeStyle = m([0x8a, 0x5a, 0x00]);
      ctx.lineWidth = lw * 0.7;
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-R * 0.04, -R * 0.1, R * 0.08, R * 0.22);
      ctx.fillRect(-R * 0.14, R * 0.1, R * 0.28, R * 0.06);
      const hs = R * (0.13 + 0.07 * Math.max(0, w) + 0.15 * sway);
      const hy = -R * 0.62;
      ctx.beginPath();
      ctx.moveTo(0, hy + hs * 0.9);
      ctx.bezierCurveTo(-hs * 1.4, hy - hs * 0.1, -hs * 0.6, hy - hs * 1.1, 0, hy - hs * 0.35);
      ctx.bezierCurveTo(hs * 0.6, hy - hs * 1.1, hs * 1.4, hy - hs * 0.1, 0, hy + hs * 0.9);
      ctx.closePath();
      ctx.fillStyle = m([0xff, 0x6b, 0x8a]);
      ctx.fill();
      ctx.restore();
      break;
    }
    case "medic": {
      // A short staff topped with a heart that swells as it mends.
      const lift = Math.max(0, w) * R * 0.2;
      ctx.save();
      ctx.translate(R * 0.78, R * 0.42 - lift);
      ctx.rotate(sway * 0.5);
      ctx.strokeStyle = m(WOOD);
      ctx.lineWidth = lw * 1.1;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -R * 1.05);
      ctx.stroke();
      const hs = R * (0.22 + 0.06 * Math.max(0, w) + 0.02 * sway * 10);
      const hy = -R * 1.12;
      ctx.beginPath();
      ctx.moveTo(0, hy + hs * 0.9);
      ctx.bezierCurveTo(-hs * 1.4, hy - hs * 0.1, -hs * 0.6, hy - hs * 1.1, 0, hy - hs * 0.35);
      ctx.bezierCurveTo(hs * 0.6, hy - hs * 1.1, hs * 1.4, hy - hs * 0.1, 0, hy + hs * 0.9);
      ctx.closePath();
      ctx.fillStyle = m([0xff, 0x6b, 0x8a]);
      ctx.strokeStyle = m([0x9c, 0x1f, 0x3f]);
      ctx.lineWidth = lw * 0.7;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;
    }
    case "herald": {
      // A banner on a pole, right. It doesn't fight: an "attack" raises it high
      // and the flag snaps forward, cheering the front on.
      const lift = Math.max(0, w) * R * 0.25;
      const px = R * 0.78;
      ctx.save();
      ctx.translate(px, R * 0.45 - lift);
      ctx.rotate(sway * 0.6 - Math.max(0, w) * 0.15);
      ctx.strokeStyle = m(WOOD);
      ctx.lineWidth = lw * 1.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -R * 1.45);
      ctx.stroke();
      // Flag: a swallow-tailed pennant, its tail rippling with the sway.
      const top = -R * 1.42;
      const len = R * 0.75;
      const wave = sway * R * 2.2 + str * R * 0.15;
      ctx.beginPath();
      ctx.moveTo(0, top);
      ctx.quadraticCurveTo(len * 0.5, top - R * 0.08 + wave * 0.4, len, top + wave * 0.6);
      ctx.lineTo(len * 0.72, top + R * 0.2 + wave * 0.5);
      ctx.lineTo(len, top + R * 0.42 + wave * 0.6);
      ctx.quadraticCurveTo(len * 0.5, top + R * 0.34 + wave * 0.4, 0, top + R * 0.42);
      ctx.closePath();
      ctx.fillStyle = m(P.edge);
      ctx.strokeStyle = m(P.dark);
      ctx.lineWidth = lw * 0.8;
      ctx.fill();
      ctx.stroke();
      // Gold finial.
      ctx.beginPath();
      ctx.arc(0, top - R * 0.06, R * 0.08, 0, Math.PI * 2);
      ctx.fillStyle = m(GOLD);
      ctx.fill();
      ctx.restore();
      break;
    }
    case "guard": {
      // Kite shield, left. A token holds only the shield, bigger and further in.
      const token = DETAIL === Detail.Token;
      ctx.save();
      ctx.translate(-R * (token ? 0.67 : 0.82), R * (token ? 0.1 : 0.05) - w * R * 0.06);
      ctx.rotate(sway * 0.4 + w * 0.12);
      if (token) ctx.scale(1.25, 1.25);
      ctx.beginPath();
      ctx.moveTo(-R * 0.3, -R * 0.45);
      ctx.lineTo(R * 0.3, -R * 0.45);
      ctx.lineTo(R * 0.3, R * 0.1);
      ctx.quadraticCurveTo(R * 0.25, R * 0.5, 0, R * 0.62);
      ctx.quadraticCurveTo(-R * 0.25, R * 0.5, -R * 0.3, R * 0.1);
      ctx.closePath();
      ctx.fillStyle = m(P.edge);
      ctx.strokeStyle = m(P.dark);
      ctx.lineWidth = lw;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -R * 0.02, R * 0.12, 0, Math.PI * 2);
      ctx.fillStyle = m(P.dark);
      ctx.fill();
      layer("guard", "shield", R);
      ctx.restore();
      if (token) break;
      // Short sword, right.
      const ang = -w * 1.0 + sway;
      const px = R * 0.8;
      const py = R * 0.15;
      trail(ctx, px, py, R * 0.95, ang, 1, str, lw);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.fillStyle = m(WOOD);
      ctx.fillRect(-R * 0.05, -R * 0.02, R * 0.1, R * 0.28);
      blade(ctx, R * 0.95, R * 0.1, lw * 0.8);
      ctx.fillStyle = m(GOLD);
      ctx.fillRect(-R * 0.2, -R * 0.07, R * 0.4, R * 0.1);
      layer("guard", "sword", R);
      ctx.restore();
      break;
    }
    case "striker": {
      const thrust = -w * R * 0.55;
      const ang = sway * 0.5 + 0.08;
      const px = R * 0.55;
      const py = R * 0.1 + thrust;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      // streak behind the head while thrusting
      if (str > 0.1) {
        ctx.save();
        ctx.globalAlpha *= str * 0.55;
        ctx.strokeStyle = m(WHITE);
        ctx.lineWidth = lw * 1.4;
        ctx.lineCap = "round";
        for (let i = -1; i <= 1; i += 2) {
          ctx.beginPath();
          ctx.moveTo(i * R * 0.18, -R * 1.2);
          ctx.lineTo(i * R * 0.18, -R * 1.2 + R * 0.7 * str);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.fillStyle = m(WOOD);
      ctx.fillRect(-R * 0.045, -R * 1.0, R * 0.09, R * 1.9);
      ctx.beginPath();
      ctx.moveTo(0, -R * 1.55);
      ctx.lineTo(R * 0.13, -R * 1.05);
      ctx.lineTo(0, -R * 1.15);
      ctx.lineTo(-R * 0.13, -R * 1.05);
      ctx.closePath();
      ctx.fillStyle = m(STEEL);
      ctx.strokeStyle = m(STEEL_D);
      ctx.lineWidth = lw * 0.8;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = m(P.edge);
      ctx.fillRect(-R * 0.1, -R * 1.02, R * 0.2, R * 0.1);
      ctx.restore();
      break;
    }
    case "skirmisher": {
      for (let i = -1; i <= 1; i += 2) {
        const ang = i * (0.42 - w * 1.0 + sway * (i > 0 ? 1 : -1));
        const px = i * R * 0.72;
        const py = R * 0.12;
        trail(ctx, px, py, R * 0.8, ang, i, str, lw);
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.fillStyle = m(INK);
        ctx.fillRect(-R * 0.04, -R * 0.02, R * 0.08, R * 0.22);
        blade(ctx, R * 0.78, R * 0.075, lw * 0.7);
        ctx.restore();
      }
      break;
    }
    case "bulwark": {
      // Club stub, right; a token keeps only the tower shield.
      const token = DETAIL === Detail.Token;
      const ang = -w * 0.9 + sway * 0.5;
      if (!token) {
      trail(ctx, R * 0.88, R * 0.2, R * 0.7, ang, 1, str, lw);
      ctx.save();
      ctx.translate(R * 0.88, R * 0.2);
      ctx.rotate(ang);
      ctx.fillStyle = m(WOOD);
      ctx.strokeStyle = m(INK);
      ctx.lineWidth = lw * 0.7;
      ctx.beginPath();
      ctx.moveTo(-R * 0.05, 0);
      ctx.lineTo(-R * 0.09, -R * 0.4);
      ctx.lineTo(-R * 0.2, -R * 0.62);
      ctx.lineTo(R * 0.2, -R * 0.62);
      ctx.lineTo(R * 0.09, -R * 0.4);
      ctx.lineTo(R * 0.05, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      layer("bulwark", "club", R);
      ctx.restore();
      }
      // Huge tower shield, left; bashes forward on attack.
      ctx.save();
      ctx.translate(-R * 0.82 + w * R * 0.3, -R * 0.02 - w * R * 0.5);
      ctx.rotate(w * 0.18 + sway * 0.3);
      const sw = R * 0.34;
      const sh = R * 0.88;
      ctx.beginPath();
      ctx.moveTo(-sw, -sh);
      ctx.lineTo(sw, -sh);
      ctx.lineTo(sw, sh * 0.35);
      ctx.quadraticCurveTo(sw * 0.9, sh * 0.9, 0, sh);
      ctx.quadraticCurveTo(-sw * 0.9, sh * 0.9, -sw, sh * 0.35);
      ctx.closePath();
      ctx.fillStyle = m(P.edge);
      ctx.strokeStyle = m(P.dark);
      ctx.lineWidth = lw * 1.3;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = m(P.dark);
      ctx.fillRect(-sw * 0.18, -sh * 0.85, sw * 0.36, sh * 1.6);
      ctx.fillRect(-sw * 0.8, -sh * 0.12, sw * 1.6, sh * 0.2);
      ctx.beginPath();
      ctx.arc(0, -sh * 0.02, sw * 0.34, 0, Math.PI * 2);
      ctx.fillStyle = m(GOLD);
      ctx.fill();
      layer("bulwark", "shield", R);
      ctx.restore();
      break;
    }
    case "squire": {
      // Dented pot helmet, a size too big.
      ctx.save();
      ctx.translate(0, -R * 0.62);
      ctx.rotate(-0.12 + sway * 0.2);
      ctx.beginPath();
      ctx.ellipse(0, 0, R * 0.62, R * 0.3, 0, Math.PI, 0);
      ctx.lineTo(R * 0.7, R * 0.04);
      ctx.lineTo(-R * 0.7, R * 0.04);
      ctx.closePath();
      ctx.fillStyle = m(STEEL_D);
      ctx.strokeStyle = m(INK);
      ctx.lineWidth = lw * 0.7;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(R * 0.18, -R * 0.14, R * 0.07, 0, Math.PI * 2); // the dent
      ctx.fillStyle = m(INK);
      ctx.fill();
      layer("squire", "helm", R);
      ctx.restore();
      // A token keeps only the pot helmet.
      if (DETAIL === Detail.Token) break;
      // Wooden practice sword, right.
      const ang = -w * 1.1 + sway;
      const px = R * 0.66;
      const py = R * 0.18;
      trail(ctx, px, py, R * 0.8, ang, 1, str, lw);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.fillStyle = m(WOOD);
      ctx.strokeStyle = m(INK);
      ctx.lineWidth = lw * 0.6;
      ctx.beginPath();
      ctx.rect(-R * 0.06, -R * 0.8, R * 0.12, R * 0.8);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-R * 0.17, -R * 0.06, R * 0.34, R * 0.09);
      layer("squire", "sword", R);
      ctx.restore();
      break;
    }
    case "knight": {
      // Crested heater shield, left.
      ctx.save();
      ctx.translate(-R * 0.86 + w * R * 0.12, R * 0.08);
      ctx.rotate(sway * 0.3 + w * 0.1);
      const sw = R * 0.32;
      const sh = R * 0.56;
      ctx.beginPath();
      ctx.moveTo(-sw, -sh);
      ctx.lineTo(sw, -sh);
      ctx.lineTo(sw, sh * 0.1);
      ctx.quadraticCurveTo(sw * 0.8, sh * 0.75, 0, sh);
      ctx.quadraticCurveTo(-sw * 0.8, sh * 0.75, -sw, sh * 0.1);
      ctx.closePath();
      ctx.fillStyle = m(P.edge);
      ctx.strokeStyle = m(GOLD);
      ctx.lineWidth = lw * 1.1;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = m(GOLD);
      ctx.fillRect(-sw * 0.14, -sh * 0.8, sw * 0.28, sh * 1.45);
      ctx.fillRect(-sw * 0.7, -sh * 0.32, sw * 1.4, sh * 0.2);
      layer("knight", "shield", R);
      ctx.restore();
      // Longsword, right (a token keeps the shield and helm).
      if (DETAIL !== Detail.Token) {
      const ang = -w * 1.15 + sway;
      const px = R * 0.84;
      const py = R * 0.14;
      trail(ctx, px, py, R * 1.2, ang, 1, str, lw);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.fillStyle = m(WOOD);
      ctx.fillRect(-R * 0.05, -R * 0.02, R * 0.1, R * 0.32);
      blade(ctx, R * 1.25, R * 0.11, lw * 0.85);
      ctx.fillStyle = m(GOLD);
      ctx.fillRect(-R * 0.26, -R * 0.08, R * 0.52, R * 0.11);
      layer("knight", "sword", R);
      ctx.restore();
      }
      // Great helm with a plume.
      ctx.save();
      ctx.translate(0, -R * 0.8);
      ctx.beginPath();
      ctx.moveTo(-R * 0.5, R * 0.22);
      ctx.lineTo(-R * 0.5, -R * 0.12);
      ctx.quadraticCurveTo(0, -R * 0.42, R * 0.5, -R * 0.12);
      ctx.lineTo(R * 0.5, R * 0.22);
      ctx.closePath();
      ctx.fillStyle = m(STEEL);
      ctx.strokeStyle = m(STEEL_D);
      ctx.lineWidth = lw * 0.8;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = m(INK);
      ctx.fillRect(-R * 0.36, -R * 0.02, R * 0.72, R * 0.07); // visor slit
      layer("knight", "helm", R);
      const plume = Math.sin(sway * 3 + w * 2) * R * 0.08;
      ctx.beginPath();
      ctx.moveTo(0, -R * 0.3);
      ctx.quadraticCurveTo(R * 0.2 + plume, -R * 0.75, -R * 0.38 + plume, -R * 0.62);
      ctx.quadraticCurveTo(-R * 0.08, -R * 0.5, 0, -R * 0.3);
      ctx.fillStyle = m(P.edge);
      ctx.fill();
      ctx.restore();
      break;
    }
    default: {
      // Berserker: big axe, right.
      const ang = -w * 1.55 + sway * 1.3;
      const px = R * 0.82;
      const py = R * 0.28;
      const L = R * 1.5;
      trail(ctx, px, py, L * 0.85, ang, 1, str, lw);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.fillStyle = m(WOOD);
      ctx.fillRect(-R * 0.055, -L * 0.95, R * 0.11, L * 1.12);
      ctx.beginPath();
      ctx.moveTo(0, -L * 1.0);
      ctx.quadraticCurveTo(-R * 1.05, -L * 0.95, -R * 0.85, -L * 0.32);
      ctx.quadraticCurveTo(-R * 0.4, -L * 0.55, 0, -L * 0.42);
      ctx.closePath();
      ctx.fillStyle = m(STEEL);
      ctx.strokeStyle = m(STEEL_D);
      ctx.lineWidth = lw;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
}

/** Kawaii mode: a pink bow on the top-left of the head, clear of the crown. */
function drawBow(ctx: CanvasRenderingContext2D, key: string, R: number, lw: number, sway: number): void {
  const top = topAt(key, DETAIL, TOP[key] ?? 0.9) * R;
  ctx.save();
  ctx.translate(-R * 0.5, -top * 0.78);
  ctx.rotate(-0.35 + sway * 0.5);
  const b = R * 0.26;
  ctx.fillStyle = m([0xff, 0x3d, 0x8b]);
  ctx.strokeStyle = m([0x9e, 0x1a, 0x55]);
  ctx.lineWidth = lw * 0.6;
  ctx.lineJoin = "round";
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(d * b * 0.9, -b * 0.75, d * b * 1.05, 0);
    ctx.quadraticCurveTo(d * b * 0.9, b * 0.75, 0, 0);
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, b * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = m([0xff, 0xb3, 0xd4]);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawEyes(
  ctx: CanvasRenderingContext2D,
  key: string,
  R: number,
  s: number,
  mode: Eye,
  angry: number,
  lw: number,
  /** Kawaii mode: bigger pupils with a sparkle, blush and an ω mouth. */
  cute = false,
): void {
  const ey = (EYE_Y[key] ?? 0) * R;
  const ex = (EYE_X[key] ?? 0.28) * R;
  // A token's eyes are bigger (they're most of what reads at 18 px), and clear of its item.
  const token = DETAIL === Detail.Token;
  const r = R * (key === "bulwark" ? 0.15 : key === "berserker" ? 0.17 : 0.18) * (token ? 1.25 : 1);
  ctx.save();
  if (token) ctx.translate((TOKEN_EYE_SHIFT[key] ?? 0) * R, 0);
  const Y = (y: number) => y * s;
  ctx.lineCap = "round";
  for (let i = -1; i <= 1; i += 2) {
    const x = i * ex;
    switch (mode) {
      case Eye.Open: {
        ctx.beginPath();
        ctx.arc(x, Y(ey), r, 0, Math.PI * 2);
        ctx.fillStyle = m(WHITE);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, Y(ey - r * 0.25), r * (cute ? 0.68 : 0.5 + angry * 0.1), 0, Math.PI * 2);
        ctx.fillStyle = m(INK);
        ctx.fill();
        if (DETAIL >= Detail.Card && !cute) {
          // A catchlight.
          ctx.beginPath();
          ctx.arc(x + r * 0.24, Y(ey - r * 0.6), r * 0.22, 0, Math.PI * 2);
          ctx.fillStyle = m(WHITE);
          ctx.fill();
        }
        if (cute) {
          // Two sparkles in each eye.
          ctx.fillStyle = m(WHITE);
          ctx.beginPath();
          ctx.arc(x + r * 0.22, Y(ey - r * 0.5), r * 0.22, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(x - r * 0.18, Y(ey - r * 0.02), r * 0.1, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case Eye.Closed: {
        ctx.beginPath();
        ctx.moveTo(x - r, Y(ey));
        ctx.lineTo(x + r, Y(ey));
        ctx.strokeStyle = m(INK);
        ctx.lineWidth = lw * 1.1;
        ctx.stroke();
        break;
      }
      case Eye.Pain: {
        // > <
        ctx.beginPath();
        ctx.moveTo(x - i * r, Y(ey - r));
        ctx.lineTo(x + i * r, Y(ey));
        ctx.lineTo(x - i * r, Y(ey + r));
        ctx.strokeStyle = m(INK);
        ctx.lineWidth = lw * 1.2;
        ctx.stroke();
        break;
      }
      case Eye.Cross: {
        ctx.beginPath();
        ctx.moveTo(x - r, Y(ey - r));
        ctx.lineTo(x + r, Y(ey + r));
        ctx.moveTo(x + r, Y(ey - r));
        ctx.lineTo(x - r, Y(ey + r));
        ctx.strokeStyle = m(INK);
        ctx.lineWidth = lw * 1.2;
        ctx.stroke();
        break;
      }
      case Eye.Sad: {
        // Half-lidded, looking down.
        ctx.beginPath();
        ctx.arc(x, Y(ey + r * 0.15), r * 0.85, 0, Math.PI);
        ctx.fillStyle = m(WHITE);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, Y(ey + r * 0.45), r * 0.42, 0, Math.PI * 2);
        ctx.fillStyle = m(INK);
        ctx.fill();
        // Sad brows: the inner ends raised.
        ctx.beginPath();
        ctx.moveTo(x + i * r * 1.2, Y(ey - r * 0.55));
        ctx.lineTo(x - i * r * 0.9, Y(ey - r * 1.05));
        ctx.strokeStyle = m(INK);
        ctx.lineWidth = lw * 1.1;
        ctx.stroke();
        // One tear, under the left eye, sliding down and fading.
        if (i === -1 && TEAR >= 0) {
          const ty = ey + r * 0.9 + TEAR * R * 0.55;
          ctx.save();
          ctx.globalAlpha *= 1 - TEAR * 0.8;
          ctx.beginPath();
          ctx.moveTo(x, Y(ty - r * 0.55));
          ctx.quadraticCurveTo(x + r * 0.42, Y(ty + r * 0.1), x, Y(ty + r * 0.32));
          ctx.quadraticCurveTo(x - r * 0.42, Y(ty + r * 0.1), x, Y(ty - r * 0.55));
          ctx.fillStyle = m([0x8f, 0xd3, 0xff]);
          ctx.fill();
          ctx.restore();
        }
        break;
      }
      default: {
        // ^ ^
        ctx.beginPath();
        ctx.moveTo(x - r, Y(ey + r * 0.4));
        ctx.quadraticCurveTo(x, Y(ey - r * 1.2), x + r, Y(ey + r * 0.4));
        ctx.strokeStyle = m(INK);
        ctx.lineWidth = lw * 1.2;
        ctx.stroke();
      }
    }
    // Brows: always for berserker/bulwark, angled in when angry.
    // A portrait has a face: brows set firm, whatever the unit.
    const brow = key === "berserker" ? 1 : key === "bulwark" ? 0.5 : DETAIL >= Detail.Portrait && !cute ? 0.4 : 0;
    const a = Math.max(brow, angry);
    if (a > 0.05 && mode !== Eye.Cross && mode !== Eye.Happy && mode !== Eye.Sad) {
      const flat = key === "bulwark";
      // A portrait's resting brow sits clear above the eye, thinner, so it reads as a face, not a scowl.
      const rest = brow > 0 && brow < 0.5 && angry < 0.05 && !flat;
      const up = rest ? r * 0.55 : 0;
      ctx.beginPath();
      ctx.moveTo(x + i * r * 1.35, Y(ey - up - r * (flat ? 1.05 : 1.7 * a)));
      ctx.lineTo(x - i * r * 1.1, Y(ey - up - r * (flat ? 1.05 : 0.65 - 0.15 * a)));
      ctx.strokeStyle = m(INK);
      ctx.lineWidth = lw * (flat ? 2.2 : rest ? 1.05 : 1.6);
      ctx.stroke();
    }
  }
  if (cute) {
    // Blush under each eye.
    ctx.save();
    ctx.globalAlpha *= 0.45;
    ctx.fillStyle = m(BLUSH);
    for (const i of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(i * ex * 1.15, Y(ey + r * 1.25), r * 0.75, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  // Mouth
  if (cute && (mode === Eye.Open || mode === Eye.Closed)) {
    // ω
    const my = ey + R * 0.32;
    const mw = R * 0.085;
    ctx.beginPath();
    ctx.arc(-mw, Y(my), mw, 0, Math.PI, s < 0);
    ctx.arc(mw, Y(my), mw, 0, Math.PI, s < 0);
    ctx.strokeStyle = m(INK);
    ctx.lineWidth = lw * 0.9;
    ctx.stroke();
  } else if (mode === Eye.Happy) {
    ctx.beginPath();
    ctx.arc(0, Y(ey + R * 0.3), R * 0.16, Math.PI * 0.1, Math.PI * 0.9, s < 0);
    ctx.strokeStyle = m(INK);
    ctx.lineWidth = lw;
    ctx.stroke();
  } else if (mode === Eye.Sad) {
    // A frown.
    ctx.beginPath();
    ctx.arc(0, Y(ey + R * 0.5), R * 0.14, Math.PI * 1.15, Math.PI * 1.85, s < 0);
    ctx.strokeStyle = m(INK);
    ctx.lineWidth = lw;
    ctx.stroke();
  } else if (mode === Eye.Pain) {
    ctx.beginPath();
    ctx.arc(0, Y(ey + R * 0.36), R * 0.08, 0, Math.PI * 2);
    ctx.fillStyle = m(INK);
    ctx.fill();
  } else if (angry > 0.5 && mode === Eye.Open) {
    ctx.beginPath();
    ctx.moveTo(-R * 0.14, Y(ey + R * 0.36));
    ctx.lineTo(R * 0.14, Y(ey + R * 0.36));
    ctx.strokeStyle = m(INK);
    ctx.lineWidth = lw;
    ctx.stroke();
  } else if (DETAIL >= Detail.Portrait && (mode === Eye.Open || mode === Eye.Closed)) {
    // A set little smile.
    ctx.beginPath();
    ctx.moveTo(-R * 0.12, Y(ey + R * 0.34));
    ctx.quadraticCurveTo(0, Y(ey + R * 0.42), R * 0.12, Y(ey + R * 0.34));
    ctx.strokeStyle = m(INK);
    ctx.lineWidth = lw * 0.8;
    ctx.stroke();
  }
  ctx.restore();
}

/** A token's eyes move off its item (in R): the Guard's shield covers its left side. */
const TOKEN_EYE_SHIFT: Record<string, number> = { guard: 0.12, bulwark: 0.1, knight: 0.08, sentinel: -0.08 };

/**
 * Two stubby legs with round shoes, under the body. Drawn in upright space
 * (feet always toward screen-bottom, like the faces) and before the body, so
 * the hips tuck in behind it whatever its shape.
 *  - stride: -1..1, which foot is lifted (walking / charging)
 *  - tuck: 0..1, both feet drawn up (hopping)
 *  - buckle: 0..1, knees give (taking a hit)
 *  - splay: 0..1, legs kick out (falling)
 */
function drawLegs(
  ctx: CanvasRenderingContext2D,
  key: string,
  R: number,
  P: Palette,
  bottomOf: Record<string, number>,
  lw: number,
  stride: number,
  tuck: number,
  buckle: number,
  splay: number,
  armour = false,
): void {
  const bottom = (bottomOf[key] ?? 0.9) * R;
  const hipY = bottom - R * 0.3;
  const footY = bottom + R * 0.34 * (1 - 0.4 * buckle);
  const legW = Math.max(lw * 1.8, R * 0.17);
  ctx.save();
  ctx.lineCap = "round";
  for (const i of [-1, 1]) {
    const x = i * R * 0.28 * (1 + 0.6 * splay);
    const lift = Math.max(0, i * stride) * R * 0.16 + tuck * R * 0.14;
    const fy = footY - lift;
    ctx.beginPath();
    ctx.moveTo(x * 0.75, hipY);
    ctx.lineTo(x + i * splay * R * 0.12, fy);
    // Outlined in the side's trim so legs read against the dark board.
    ctx.strokeStyle = m(P.edge);
    ctx.lineWidth = legW + lw * 0.9;
    ctx.stroke();
    ctx.strokeStyle = m(P.dark);
    ctx.lineWidth = legW;
    ctx.stroke();
    if (armour) {
      // A greave, two fifths down the shin, square to it.
      const x0 = x * 0.75, x1 = x + i * splay * R * 0.12;
      const gx = x0 + (x1 - x0) * 0.55, gy = hipY + (fy - hipY) * 0.55;
      const ang = Math.atan2(x1 - x0, fy - hipY);
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(-ang);
      ctx.fillStyle = m(STEEL);
      ctx.strokeStyle = m(STEEL_D);
      ctx.lineWidth = lw * 0.4;
      ctx.fillRect(-legW * 0.75, -R * 0.07, legW * 1.5, R * 0.14);
      ctx.strokeRect(-legW * 0.75, -R * 0.07, legW * 1.5, R * 0.14);
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      ctx.fillRect(-legW * 0.4, -R * 0.02, legW * 0.8, R * 0.025);
      ctx.restore();
    }
    // Shoe: a rounded oval, toes pointing slightly out.
    ctx.beginPath();
    ctx.ellipse(x + i * (R * 0.06 + splay * R * 0.12), fy + R * 0.04, R * 0.18, R * 0.11, i * 0.15, 0, Math.PI * 2);
    ctx.fillStyle = m(P.edge);
    ctx.fill();
    ctx.strokeStyle = m(P.dark);
    ctx.lineWidth = lw * 0.7;
    ctx.stroke();
    // A tiny highlight on the toe cap.
    ctx.beginPath();
    ctx.ellipse(x + i * R * 0.12, fy + R * 0.005, R * 0.05, R * 0.028, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Wounds for the Blood setting, drawn inside the body's clip: `w` is the share
 * of health lost (0 at full health draws nothing). Splotches and drips are
 * seeded per unit and added in order, so a unit keeps its wounds and gains
 * more as it weakens; a gash opens past 30%, and past half the body reddens.
 */
function drawWounds(ctx: CanvasRenderingContext2D, R: number, w: number, seed: number): void {
  let k = seed % 233280;
  const rnd = () => ((k = (k * 9301 + 49297) % 233280) / 233280);
  const n = Math.ceil(w * 9);
  for (let i = 0; i < n; i++) {
    const x = (rnd() - 0.5) * R * 1.3;
    const y = (rnd() - 0.6) * R * 1.2;
    const r = R * (0.13 + rnd() * 0.12) * (0.8 + w * 0.7);
    const drip = R * (0.25 + rnd() * 0.5) * (0.4 + w);
    ctx.fillStyle = BLOOD_RGB[1];
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.8, rnd() * 3, 0, Math.PI * 2);
    ctx.fill();
    // A drip running down from it.
    const dw = r * 0.35;
    ctx.beginPath();
    ctx.moveTo(x - dw, y);
    ctx.lineTo(x - dw * 0.6, y + drip);
    ctx.arc(x, y + drip, dw * 0.6, Math.PI, 0, true);
    ctx.lineTo(x + dw, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = BLOOD_RGB[0];
    ctx.beginPath();
    ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    // Spatter around it.
    ctx.fillStyle = BLOOD_RGB[2];
    for (let j = 0; j < 3; j++) {
      const a = rnd() * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r * 1.6, y + Math.sin(a) * r * 1.6, r * (0.12 + rnd() * 0.14), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (w > 0.3) {
    const g = Math.min(1, (w - 0.3) / 0.3);
    const a = (seed % 2 ? 1 : -1) * 0.6;
    ctx.save();
    ctx.rotate(a);
    ctx.lineCap = "round";
    ctx.strokeStyle = BLOOD_RGB[2];
    ctx.lineWidth = R * 0.2 * g;
    ctx.beginPath();
    ctx.moveTo(-R * 0.55 * g, R * 0.05);
    ctx.lineTo(R * 0.55 * g, -R * 0.05);
    ctx.stroke();
    ctx.strokeStyle = BLOOD_RGB[0];
    ctx.lineWidth = R * 0.08 * g;
    ctx.stroke();
    ctx.restore();
  }
  if (w > 0.5) {
    ctx.globalAlpha *= 0.22 * Math.min(1, (w - 0.5) / 0.5);
    ctx.fillStyle = BLOOD_RGB[1];
    ctx.fillRect(-R * 1.5, -R * 1.5, R * 3, R * 3);
  }
}

export function drawCharacter(ctx: CanvasRenderingContext2D, o: CharacterOpts): void {
  // Every unit draws in ink (board/ink.ts), except a side in Kawaii or Bloody: those styles
  // dress up the chibi art (board/chibi.ts), which draws nothing while it loads. The shapes
  // below are for a unit without it, or when it can't load.
  if (drawInk(ctx, { ...o, mastered: o.mastered || o.masteredArt, flair: o.sideways })) return;
  // The other art has no moves of its own for these: a hop, and the usual entrance.
  if (o.pose === "victory" || o.pose === "melt" || o.pose === "rise") o = { ...o, pose: o.pose === "rise" ? "spawn" : "merge" };
  if (drawChibi(ctx, { ...o, mastered: o.mastered || o.masteredArt, paintWounds: (c, w) => drawWounds(c, 30, w, o.seed) })) return;
  const { key, pose, t, time, seed } = o;
  const cute = cuteSide(o.side);
  const P = o.side === "player" ? (cute ? KAWAII_PLAYER : PLAYER) : ENEMY;
  // Which way is forward on screen: up for the player, down for the enemy.
  // Only motion uses it (the lunge offset). Bodies, weapons, faces and legs are
  // drawn upright for both sides: with legs, a flipped enemy read as upside down.
  const s = o.side === "player" ? 1 : -1;
  // Body radius as a share of the box. The rest is headroom for weapons; kept
  // small so the body itself reads large on short rows.
  const detail = o.detail ?? detailFor(o.size / 0.43);
  // A token has no legs to make room for, so its body fills more of the box.
  const R = o.size * (detail === Detail.Token ? 0.92 : 0.72);
  const lw = Math.max(1.4, R * 0.075);
  const phase = seed * 2.399;

  // Defaults: idle loop.
  const breathe = Math.sin(time / 430 + phase);
  let sx = 1 - 0.025 * breathe;
  let sy = 1 + 0.04 * breathe;
  let bob = Math.sin(time / 760 + phase * 0.7) * R * 0.04;
  let tilt = 0;
  let scale = 1;
  let alpha = 1;
  let flash = 0;
  let glow = 0;
  let angry = 0;
  let w = 0; // weapon swing -1 (wound up) .. 1 (struck)
  let str = 0; // strike intensity for trails
  let fwd = 0; // local forward offset (negative = forward)
  let hopX = 0; // sideways travel (Kawaii's hop away)
  const sway = Math.sin(time / 520 + phase) * 0.07;
  let eye: Eye = Eye.Open;
  let tear = -1;
  // Legs: a gentle idle shuffle unless a pose takes them over.
  let stride = 0.35 * Math.sin(time / 300 + phase);
  let tuck = 0;
  let buckle = 0;
  let splay = 0;
  const period = 3000 + (seed % 7) * 450;
  if ((time + seed * 977) % period < 130) eye = Eye.Closed;

  switch (pose) {
    case "attack": {
      let wind = 0;
      let st = 0;
      if (t < 0.28) {
        const p = easeOutCubic(t / 0.28);
        w = -p;
        wind = p;
      } else if (t < 0.5) {
        const p = easeInCubic((t - 0.28) / 0.22);
        w = -1 + 2.15 * p;
        wind = 1 - p;
        st = p;
      } else if (t < 0.62) {
        const p = (t - 0.5) / 0.12;
        w = 1.15 - 0.15 * p;
        st = 1 - p * 0.4;
      } else {
        const p = easeInOutSine((t - 0.62) / 0.38);
        w = 1 - p;
        st = 0.6 * (1 - p);
      }
      str = t >= 0.3 && t < 0.62 ? st : 0;
      sy = 1 - 0.16 * wind + 0.24 * st;
      sx = 1 + 0.1 * wind - 0.14 * st;
      fwd = R * (0.08 * wind - 0.14 * st);
      bob = 0;
      angry = 1;
      // A quick charging scamper.
      stride = Math.sin(t * Math.PI * 6);
      eye = Eye.Open;
      break;
    }
    case "hit": {
      const p = pulse(Math.min(1, t * 1.6));
      flash = (1 - easeOutCubic(t)) * 0.95;
      sy = 1 - 0.22 * p;
      sx = 1 + 0.18 * p;
      tilt = (s > 0 ? 1 : -1) * 0.2 * Math.sin(Math.PI * Math.min(1, t * 1.4)) * (seed % 2 ? 1 : -1);
      bob = 0;
      eye = t < 0.8 ? Eye.Pain : Eye.Closed;
      buckle = p;
      stride = 0;
      break;
    }
    case "dying": {
      // Kawaii mode: nobody dies. The unit hops away happily, bouncing off
      // the side of its row and fading out as it goes (either side's units).
      if (cuteSide(o.side)) {
        const dir = seed % 2 ? 1 : -1;
        const amp = prefersReducedMotion() ? 0.4 : 1;
        const hop = Math.abs(Math.sin(t * Math.PI * 3));
        hopX = dir * R * 2.8 * easeInCubic(t) * amp;
        bob = -hop * R * (0.5 + 0.6 * t) * amp;
        sy = 1 + 0.12 * hop - 0.1 * (1 - hop);
        sx = 1 - 0.06 * hop + 0.08 * (1 - hop);
        tilt = dir * 0.22 * Math.sin(t * Math.PI * 6) * amp;
        scale = 1 - 0.25 * easeInCubic(t);
        alpha = t < 0.55 ? 1 : 1 - (t - 0.55) / 0.45;
        eye = Eye.Happy;
        tuck = hop;
        stride = 0;
        w = 0.6 * Math.sin(t * Math.PI * 6);
        break;
      }
      flash = t < 0.3 ? 1 - t / 0.3 : 0;
      tilt = (seed % 2 ? 1 : -1) * 0.9 * easeOutCubic(t);
      scale = 1 - 0.5 * easeInCubic(t);
      alpha = 1 - t ** 1.5;
      sy = 1 - 0.1 * pulse(t * 2);
      bob = R * 0.25 * t;
      eye = Eye.Cross;
      splay = easeOutCubic(t);
      stride = 0;
      break;
    }
    case "spawn": {
      const p = easeOutBack(clamp01(t));
      scale = Math.max(0.001, p);
      alpha = clamp01(t * 3);
      bob = 0;
      eye = t < 0.6 ? Eye.Closed : Eye.Open;
      break;
    }
    case "ability": // shape art has no ability moves of its own: a glowing pulse
    case "merge": {
      const p = pulse(t);
      scale = 1 + 0.18 * p;
      glow = p;
      sy = 1 + 0.06 * Math.sin(t * Math.PI * 4) * (1 - t);
      sx = 1 - 0.06 * Math.sin(t * Math.PI * 4) * (1 - t);
      flash = 0.35 * p;
      eye = Eye.Happy;
      break;
    }
    case "selected": {
      const ph = (time / 330 + phase) % 1;
      const hop = Math.sin(Math.PI * ph); // 0 at ground, 1 apex
      bob = -hop * R * 0.2;
      const land = 1 - hop;
      sy = 1 + 0.08 * hop - 0.1 * land * land * land;
      sx = 1 - 0.05 * hop + 0.08 * land * land * land;
      glow = 0.25;
      eye = Eye.Happy;
      // Feet tuck up at the top of each hop.
      tuck = hop;
      stride = 0;
      break;
    }
    case "dance": {
      // Victory dance, looping on the clock: hop on every beat, lean left and
      // right on alternate beats, kick the leg on the leaning side, and wave
      // the weapon overhead. Happy eyes throughout.
      const beat = time / 380 + phase;
      const ph = beat - Math.floor(beat);
      const side = Math.floor(beat) % 2 === 0 ? 1 : -1;
      // Half strength when the device asks for reduced motion.
      const amp = prefersReducedMotion() ? 0.5 : 1;
      const hop = Math.sin(Math.PI * ph) * amp;
      const land = 1 - hop;
      bob = -hop * R * 0.28;
      sy = 1 + 0.1 * hop - 0.14 * land * land * land;
      sx = 1 - 0.06 * hop + 0.12 * land * land * land;
      tilt = side * 0.2 * hop;
      w = Math.sin(beat * Math.PI * 2) * 0.9 * amp;
      stride = side * hop;
      tuck = 0.3 * hop;
      // A light glow only: a full one floods the disc and hides the kicking legs.
      glow = 0.08 * hop;
      eye = Eye.Happy;
      break;
    }
    case "sad": {
      // Losing: slumped and squashed down a little, swaying slowly from side
      // to side, weapon lowered, a tear rolling down now and then.
      const amp = prefersReducedMotion() ? 0.5 : 1;
      const beat = time / 1500 + phase;
      const sway = Math.sin(beat * Math.PI * 2);
      bob = R * 0.07;
      sy = 0.9 + 0.025 * Math.sin(time / 650 + phase) * amp;
      sx = 1.05;
      tilt = sway * 0.07 * amp;
      w = -0.35;
      eye = Eye.Sad;
      tear = (time / 1300 + phase) % 1;
      break;
    }
    default:
      break;
  }

  FLASH = flash;
  TEAR = tear;
  DETAIL = detail;
  CTX = ctx;
  PAINT = detail >= Detail.Card ? paintOf(P, o.side) : null;
  const token = detail === Detail.Token;
  ctx.save();
  ctx.globalAlpha *= alpha;
  // Nudged up a touch so the feet stay inside the row (a token has none).
  ctx.translate(o.cx + hopX, o.cy - (token ? 0 : R * 0.12) + bob);
  ctx.rotate(tilt);
  ctx.scale(scale * sx, scale * sy);
  // Forward motion (wind-up, follow-through) heads toward the opponent.
  if (o.sideways) ctx.translate(-fwd * s * 0.4, 0);
  else ctx.translate(0, fwd * s);

  // Tier aura (behind everything).
  // A token keeps only what reads at its size: no aura, pips or crown.
  const tier = token ? 0 : Math.min(Math.max(o.merges, 0), 5);
  if (tier > 0 || glow > 0) {
    const pls = 0.5 + 0.5 * Math.sin(time / 380 + phase);
    ctx.save();
    ctx.globalAlpha *= Math.min(1, 0.22 + tier * 0.06 + glow * 0.5) * (0.7 + 0.3 * pls);
    ctx.beginPath();
    ctx.arc(0, 0, R * (1.08 + tier * 0.04 + glow * 0.18) + pls * R * 0.04, 0, Math.PI * 2);
    ctx.strokeStyle = tier >= 3 || glow > 0 ? m(GOLD) : m(P.edge);
    ctx.lineWidth = lw * (1 + tier * 0.35 + glow * 1.5);
    ctx.stroke();
    if (glow > 0) {
      ctx.globalAlpha *= 0.35;
      ctx.fillStyle = m(GOLD);
      ctx.fill();
    }
    ctx.restore();
  }

  // Shadow and plume, then legs, behind the body.
  if (PAINT) behind(ctx, key, R, detail, PAINT);
  if (!token) drawLegs(ctx, key, R, P, BOTTOM, lw, stride, tuck, buckle, splay, greaves(key, detail));

  // Body.
  bodyPath(ctx, key, R);
  ctx.fillStyle = m(P.fill);
  ctx.fill();
  // Subtle shade on the rear half for depth (clipped to the body).
  ctx.save();
  ctx.clip();
  ctx.fillStyle = m(P.dark);
  ctx.globalAlpha *= 0.35;
  ctx.fillRect(-R, R * 0.28, R * 2, R);
  ctx.restore();
  if ((o.wounds ?? 0) > 0.02) {
    ctx.save();
    bodyPath(ctx, key, R);
    ctx.clip();
    drawWounds(ctx, R, Math.min(1, o.wounds!), seed);
    ctx.restore();
  }
  bodyPath(ctx, key, R);
  ctx.strokeStyle = m(P.edge);
  ctx.lineWidth = lw * (token ? 2.8 : 1.4);
  ctx.lineJoin = "round";
  ctx.stroke();
  if (PAINT) {
    // Mastered: a gold trim just inside the outline.
    if (o.mastered) {
      ctx.save();
      ctx.scale(0.86, 0.86);
      bodyPath(ctx, key, R);
      ctx.strokeStyle = m(GOLD);
      ctx.lineWidth = lw * 0.8;
      ctx.stroke();
      ctx.restore();
    }
    onBody(ctx, key, R, detail, PAINT, !!o.mastered, () => bodyPath(ctx, key, R));
  }

  // Tier pips on the back rim.
  for (let i = 0; i < tier; i++) {
    const a = Math.PI / 2 + (i - (tier - 1) / 2) * 0.38;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * R * 1.12, Math.sin(a) * R * 1.12, R * 0.075, 0, Math.PI * 2);
    ctx.fillStyle = m(GOLD);
    ctx.fill();
  }
  // Crown for tier >= 2. Not on the Squire line: its pips already count toward
  // knighthood, and the Knight wears a plumed helm instead.
  const crowned = !token && key !== "squire" && key !== "knight";
  if (crowned && o.merges >= 2) {
    const ty = -topAt(key, detail, TOP[key] ?? 0.9) * R;
    const cw = R * 0.34;
    ctx.beginPath();
    ctx.moveTo(-cw, ty + R * 0.02);
    ctx.lineTo(-cw, ty - R * 0.2);
    ctx.lineTo(-cw * 0.5, ty - R * 0.08);
    ctx.lineTo(0, ty - R * 0.28);
    ctx.lineTo(cw * 0.5, ty - R * 0.08);
    ctx.lineTo(cw, ty - R * 0.2);
    ctx.lineTo(cw, ty + R * 0.02);
    ctx.closePath();
    ctx.fillStyle = m(GOLD);
    ctx.strokeStyle = m(INK);
    ctx.lineWidth = lw * 0.6;
    ctx.fill();
    ctx.stroke();
  } else if (crowned && o.merges === 1) {
    ctx.beginPath();
    ctx.moveTo(0, -topAt(key, detail, TOP[key] ?? 0.9) * R - R * 0.02);
    ctx.lineTo(R * 0.09, -topAt(key, detail, TOP[key] ?? 0.9) * R - R * 0.12);
    ctx.lineTo(0, -topAt(key, detail, TOP[key] ?? 0.9) * R - R * 0.22);
    ctx.lineTo(-R * 0.09, -topAt(key, detail, TOP[key] ?? 0.9) * R - R * 0.12);
    ctx.closePath();
    ctx.fillStyle = m(GOLD);
    ctx.fill();
  }

  // Weapon, then face.
  weapon(ctx, key, R, P, w, sway, str, lw);
  drawEyes(ctx, key, R, 1, eye, angry, lw, cute);
  if (cute) drawBow(ctx, key, R, lw, sway);

  ctx.restore();
}
