import type { Board, Shape, Side, Unit } from "../engine/types";
import { capacityOf } from "../engine/board";
import { MAX_LEVEL, UNITS, levelOf } from "../engine/units";
import { drawClassMark } from "./class-marks";
import { levelCapOf } from "../engine/board";
import {
  activePose,
  clamp01,
  easeInOutSine,
  easeOutBack,
  easeOutCubic,
  prefersReducedMotion,
  pulse,
  type Pose,
  type PoseState,
} from "./anim";
import { Detail, drawCharacter } from "./characters";
import { bloodySide, myLook } from "./looks";
import { inkSide, type InkBox } from "./ink";
import { boardDetail, boardDpr, glow, goreDetail, idleMotion } from "../game/graphics";
import type { FxLayer } from "./fx";
import type { Move, Spot } from "./inkfx";

// Imperative Canvas 2D board renderer.
//
// Theming per the doc: abstract/geometric — units are flat shapes, colour
// encodes ownership, shape encodes unit type. Generic over lane count/depth.
// CSS owns the display size; this only sets the backing store for DPR.

const COLORS = {
  /** Rows and the front halves of the shared middle row, by side. */
  row: { player: "#2c3a66", enemy: "#58303f" },
  front: { player: "#34508f", enemy: "#87394a" },
  player: "#3a86d6",
  playerEdge: "#9ecbf5",
  enemy: "#d1483a",
  enemyEdge: "#f2a294",
  name: "#f6efe2",
  muted: "#b7abc9",
  /** Your empty slots: dark wells with a dashed edge, clear of the paving (feedback jjwxxz51). */
  empty: "rgba(18, 12, 34, 0.72)",
  emptyEdge: "rgba(195, 184, 214, 0.55)",
  emptyText: "#d6cce6",
  frontEdge: "#9ecbf5",
  atkText: "#ffc65c",
  hpText: "#7fe0a0",
  hpTrack: "rgba(12, 9, 22, 0.55)",
  /** Warden's shield: its bar and the number beside the stats. */
  shield: "#7fd3ff",
  shieldSpent: "rgba(127, 211, 255, 0.4)",
  hpFill: "#4ad07a",
  target: "#f0b429",
  /** A unit that gained permanent stats since the last fight (`RenderState.gained`). */
  gain: "#5fe08f",
  gainFill: "rgba(28, 74, 46, 0.92)",
  merge: "#5fe08f",
  replace: "#e08a4a",
  invalid: "#e0574a",
  mid: "#4a4368",
  energy: "#8d7bff",
} as const;

const FONT = '"Avenir Next", system-ui, sans-serif';
/** Absolute cap on slot width (CSS px) so wide windows stay readable, not stretched. */
const MAX_LANE_W = 460;
/** The same cap during a battle, when the board takes the screen (battle view). */
const MAX_LANE_W_BATTLE = 560;

/**
 * Battle view: while a battle plays, the rows under the board collapse (App.css
 * `.app--battle`) and the board and its units may grow past their picking-phase
 * caps, so the fight is easy to follow. A module flag rather than a parameter,
 * because `cellCenter` (where effects land) must agree with `draw`; Game sets it
 * as it renders and `draw` from `RenderState.battle` every frame.
 */
let battleTarget = false;
/**
 * How far into battle view the board is drawn, 0 (picking) .. 1 (battle). It
 * eases toward the target over BATTLE_VIEW_MS rather than switching, so the
 * board and its units grow into a battle and shrink back out of it, in step
 * with App.css collapsing the rows under the board. Advanced once per frame by
 * `draw`; `cellCenter` reads the same value, so effects land where units are.
 */
let battleT = 0;
let battleLast = -1;
// Matches Game's BOARD_ZOOM_MS (the board's own move) and App.css's controls-in.
const BATTLE_VIEW_MS = 700;
export function setBattleView(on: boolean): void {
  battleTarget = on;
}
function stepBattleView(now: number): void {
  const first = battleLast < 0;
  const dt = first ? 0 : Math.max(0, now - battleLast);
  battleLast = now;
  if (prefersReducedMotion() || first || dt > 500) {
    battleT = battleTarget ? 1 : 0;
    foldT = foldTarget;
    queue.enemy = queueTarget.enemy;
    queue.player = queueTarget.player;
    return;
  }
  const k = Math.min(1, dt / BATTLE_VIEW_MS);
  battleT = battleTarget ? Math.min(1, battleT + k) : Math.max(0, battleT - k);
  const e = 1 - Math.exp(-dt / (battleTarget ? 260 : 110));
  const ease = (from: number, to: number) => (Math.abs(to - from) < 0.005 ? to : from + (to - from) * e);
  foldT = ease(foldT, foldTarget);
  queue.enemy = ease(queue.enemy, queueTarget.enemy);
  queue.player = ease(queue.player, queueTarget.player);
}
/**
 * Queue rows each side takes up behind its front unit. Only rows in use get
 * height (2026-12-24): the enemy's are its units, yours your slots plus the
 * next one you can buy, and in battle the units still standing, so the rows grow as
 * the fight thins out. Eased, so nothing jumps.
 */
const queue: Record<Side, number> = { enemy: 4, player: 4 };
const queueTarget: Record<Side, number> = { enemy: 4, player: 4 };
/** The enemy's queue folded into the strip over the board's top (`.enemy-strip`), 0..1. */
let foldT = 0;
let foldTarget = 0;
const lastUsed = (board: Board, side: Side) =>
  Math.max(1, ...board.slots[side].map((lane) => lane.reduce((n, u, i) => (u ? i + 1 : n), 0)));
function aimRows(state: RenderState): void {
  const { board } = state;
  const battle = !!state.battle;
  for (const side of ["enemy", "player"] as const) {
    const used = lastUsed(board, side) - 1;
    if (battle) queueTarget[side] = used;
    else queueTarget[side] = side === "enemy" ? used : Math.max(used, capacityOf(board, side) - 1 + (state.nextSlot ? 1 : 0));
  }
  foldTarget = state.folded && !battle ? 1 : 0;
}
/** The eased battle-view amount the caps interpolate by. */
const battleView = () => easeInOutSine(battleT);

export interface Cell {
  side: Side;
  lane: number;
  spot: number;
  /**
   * Which half of the slot the pointer is over, when it came from a pointer.
   * Holding a placed unit over a same-type unit, left (the character) merges
   * and right (the stats) just moves — otherwise twins could never be reordered.
   */
  zone?: "left" | "right";
}

export type TargetKind =
  | "place"
  | "insert"
  | "merge"
  | "replace"
  | "reorder"
  | "merge-or-move"
  | "merge-or-add"
  | "upgrade";

/** Colour and badge text per drop outcome — shared by outlines, badges and labels. */
const KIND_STYLE: Record<TargetKind, { color: string; badge: string }> = {
  place: { color: COLORS.target, badge: "＋ ADD" },
  insert: { color: COLORS.target, badge: "↧ INSERT" },
  merge: { color: COLORS.merge, badge: "⇪ MERGE" },
  replace: { color: COLORS.replace, badge: "⇄ REPLACE" },
  reorder: { color: "#b8b0e0", badge: "↕ MOVE" },
  // A unit an upgrade in hand can go to: an outline alone, so its name and numbers stay readable.
  upgrade: { color: COLORS.merge, badge: "" },
  // A same-type unit while moving one of yours: split slot, see drawDropHints.
  "merge-or-move": { color: COLORS.merge, badge: "⇪ MERGE  |  MOVE ↕" },
  // A same-type unit while holding an offer, with room: left merges, right inserts.
  "merge-or-add": { color: COLORS.merge, badge: "⇪ MERGE  |  INSERT ↧" },
};

export interface CellHit {
  side: Side;
  lane: number;
  spot: number;
  amount: number;
  dying: boolean;
}

export interface RenderState {
  board: Board;
  validTargets: Cell[];
  hits: CellHit[];
  /** Slot currently hovered during a drag, drawn as the insertion point. */
  dropCell?: Cell | null;
  /** What the hovered slot would do, so the colour matches the outcome. */
  /** "reorder" (and an absent kind) fall through to the neutral gold outline. */
  dropKind?: "place" | "merge" | "replace" | "reorder" | "invalid";
  /**
   * What dropping the held unit on each valid target would do, keyed
   * "lane,spot". Lets every option be colour-coded and badged before the
   * pointer reaches it, not just the hovered one.
   */
  targetKinds?: Record<string, TargetKind>;
  /** Outcome text for the hovered slot, e.g. "MERGE ⚔6→9 ♥4→6". */
  dropLabel?: string | null;
  /** Unit type in hand, drawn as a faint preview when it would be added. */
  heldKey?: string | null;
  /** Unit being dragged — drawn faded, since it's "lifted off" the board. */
  draggingId?: string | null;
  /**
   * Unit click-selected and waiting for a destination. Ringed rather than faded
   * (the drag treatment): it's still standing there, and unlike a drag there's
   * no ghost following the pointer to show what's in hand.
   */
  selectedId?: string | null;
  /**
   * Resolves an augment id to its badge glyph. Injected rather than imported so
   * the renderer stays generic over the game layer.
   */
  auraIcon?: (id: string) => string;
  /** A unit's shown name (kawaii mode renames yours); defaults to `unit.name`. */
  unitName?: (unit: Unit) => string;
  /**
   * Merges a unit still needs to promote (a Squire to a Knight), or null if it
   * isn't on such a path. Injected for the same reason: the threshold depends
   * on that side's augments (Early knighthood).
   */
  promoteIn?: (unit: Unit) => number | null;
  /**
   * A battle is playing: light the clash zone, halo each side's front unit
   * (the only one that fights) and dim the queue behind it.
   */
  battle?: boolean;
  /** The enemy's queue is folded into a strip (Game's `.enemy-strip`, FOLD_STRIP tall). */
  folded?: boolean;
  /** The next slot you can buy, drawn as a last row with its price. */
  nextSlot?: { cost: number; can: boolean } | null;
  /**
   * Units that gained permanent stats since the last fight began (Veteran,
   * Fortify, a choose-a-unit upgrade), by id, with what they gained
   * ("+1⚔ +2♥"): drawn with a green glow and a "⬆" tag until the next battle.
   */
  gained?: Record<string, string>;
  /** Animation clock (ms, performance.now). Drawn once per frame by App's rAF loop. */
  time?: number;
  /** Per-unit one-shot poses keyed by unit id, set by App (see board/anim.ts). */
  poses?: Record<string, PoseState>;
  /** Transient effects layer, owned by App, drawn on top of the board. */
  fx?: FxLayer;
}

/** Aura badges drawn per unit before collapsing the rest into a "+N". */
const MAX_AURA_BADGES = 4;

interface Layout {
  ox: number;
  oy: number;
  laneW: number;
  /** A queue row's height. */
  rowH: number;
  /** Space round a slot's box. */
  pad: number;
  /** The shared middle row the two front units stand in: its top (from `oy`) and height. */
  bandTop: number;
  bandH: number;
}

/**
 * The two front units share one middle row this many queue rows tall (the
 * user's call, 2026-12-21), yours on the left facing right, the enemy's on
 * the right facing left, so they swing at each other the way the art faces.
 * Tall enough that each half fits its unit stacked: name on top, a bigger
 * character, stats under it.
 */
const MID_ROWS = 3.1;
/** Height of the folded enemy strip; matches `--strip` in build.css. */
export const FOLD_STRIP = 46;

function layout(canvas: HTMLCanvasElement, board: Board): Layout | null {
  const cw = canvas.clientWidth;
  const ch = canvas.clientHeight;
  if (cw <= 0 || ch <= 0) return null;
  const v = battleView();
  const strip = FOLD_STRIP * foldT;
  const h = ch - strip;
  const above = queue.enemy * (1 - foldT);
  const rows = above + queue.player;
  // With few units out, rows and the middle stop growing and the board sits centred.
  const rowH = Math.min(h / (rows + MID_ROWS), lerp(58, 96, v));
  const bandH = Math.min(h - rows * rowH, Math.max(MID_ROWS * rowH, lerp(230, 340, v)));
  const laneW = Math.min(cw / board.lanes, lerp(MAX_LANE_W, MAX_LANE_W_BATTLE, v));
  return {
    ox: (cw - laneW * board.lanes) / 2,
    oy: strip + (h - rows * rowH - bandH) / 2,
    laneW,
    rowH,
    pad: Math.max(1.5, Math.min(3, rowH * 0.045)),
    bandTop: above * rowH,
    bandH,
  };
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  /** One of the two halves of the middle row: the unit is drawn stacked. */
  mid: boolean;
  /** The box's opacity: the enemy's queue fades as it folds. */
  fade: number;
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpRect = (a: Omit<Rect, "mid" | "fade">, b: Omit<Rect, "mid" | "fade">, t: number) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) });

/**
 * A slot's box. `spot` may be fractional while a unit slides forward: 0 is the
 * side's half of the middle row, spots behind are rows stacked away from it.
 */
function slotRect(l: Layout, side: Side, lane: number, spot: number): Rect {
  const lx = l.ox + lane * l.laneW;
  const row = (sp: number) =>
    side === "enemy"
      ? { x: lx, y: l.oy + l.bandTop - sp * l.rowH, w: l.laneW, h: l.rowH }
      : { x: lx, y: l.oy + l.bandTop + l.bandH + (sp - 1) * l.rowH, w: l.laneW, h: l.rowH };
  const front = { x: lx + (side === "enemy" ? l.laneW / 2 : 0), y: l.oy + l.bandTop, w: l.laneW / 2, h: l.bandH };
  const behind = side === "enemy" ? 1 - foldT : 1;
  if (spot >= 1) return { ...row(spot), mid: false, fade: behind };
  if (spot <= 0) return { ...front, mid: true, fade: 1 };
  return { ...lerpRect(front, row(1), spot), mid: spot < 0.5, fade: lerp(1, behind, spot) };
}

/** Whether a point is on the "Open slot" row (`RenderState.nextSlot`). */
export function onNextSlot(canvas: HTMLCanvasElement, board: Board, x: number, y: number): boolean {
  const l = layout(canvas, board);
  if (!l) return false;
  const r = slotRect(l, "player", 0, capacityOf(board, "player"));
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

export function pixelToCell(
  canvas: HTMLCanvasElement,
  board: Board,
  x: number,
  y: number,
): Cell | null {
  const l = layout(canvas, board);
  if (!l) return null;
  const lane = Math.floor((x - l.ox) / l.laneW);
  if (lane < 0 || lane >= board.lanes) return null;
  for (const side of ["enemy", "player"] as const) {
    for (let spot = 0; spot < board.depth; spot++) {
      const r = slotRect(l, side, lane, spot);
      if (r.fade < 0.5) continue;
      if (x < r.x || x >= r.x + r.w || y < r.y || y >= r.y + r.h) continue;
      return { side, lane, spot, zone: x - r.x < r.w / 2 ? "left" : "right" };
    }
  }
  return null;
}

/**
 * Centre of a cell in CSS px, plus the cell height — where App anchors effects
 * (damage numbers, slashes, bursts) so they line up with what's drawn.
 */
export function cellCenter(
  canvas: HTMLCanvasElement,
  board: Board,
  cell: Cell,
): { x: number; y: number; size: number } | null {
  const l = layout(canvas, board);
  if (!l) return null;
  const r = slotRect(l, cell.side, cell.lane, cell.spot);
  return {
    x: r.x + r.w / 2,
    // In a middle-row half, a little below centre: effects rise from here and
    // labels sit above it, so both land on the character, not on the name.
    y: r.y + r.h * (r.mid ? 0.62 : 0.5),
    // Effects (damage numbers, labels, bursts) scale with this, so it's capped
    // like the unit itself (UNIT_MAX_H) rather than growing with the row.
    size: l.rowH * contentScale(l.rowH),
  };
}

/**
 * Where a unit's character stands in its slot (left of its name and stats),
 * for effects that belong on the body (a death, blood) rather than the slot's
 * middle. Matches drawUnit's layout: contents scaled by `contentScale` about
 * the slot's left edge, the character CHAR_X across. Ignores lunges.
 */
export function unitCenter(
  canvas: HTMLCanvasElement,
  board: Board,
  cell: Cell,
): { x: number; y: number; size: number } | null {
  const l = layout(canvas, board);
  if (!l) return null;
  const r = slotRect(l, cell.side, cell.lane, cell.spot);
  const pad = l.pad;
  if (r.mid) {
    const m = stackedBox(r, pad);
    return { x: m.cx, y: m.cy, size: m.size };
  }
  const h = r.h - pad * 2;
  return {
    x: r.x + pad + h * CHAR_X * contentScale(h),
    y: r.y + r.h / 2,
    size: l.rowH * contentScale(l.rowH),
  };
}

/** Where a unit stands, for the ink animations (board/inkfx.ts): its middle, half its height, its tile. */
export function spotOf(canvas: HTMLCanvasElement, board: Board, cell: Cell): Spot | null {
  const l = layout(canvas, board);
  const box = l && unitBox(canvas, board, cell);
  if (!l || !box) return null;
  const sr = slotRect(l, cell.side, cell.lane, cell.spot);
  const r = Math.min(box.size * 1.8, box.tall ?? Infinity) / 2;
  const pad = l.pad;
  return {
    x: box.cx,
    y: (box.feet ?? box.cy + box.size * 0.71) - r,
    r,
    side: cell.side,
    front: sr.mid,
    box: { x: sr.x + pad, y: sr.y + pad, w: sr.w - pad * 2, h: sr.h - pad * 2 },
  };
}

/** Put a unit's move (a dash, a swell, a vanishing) on the canvas, about its feet. */
function applyMove(ctx: CanvasRenderingContext2D, mv: Move | null, x: number, feet: number): void {
  if (!mv) return;
  ctx.translate(x + (mv.dx ?? 0), feet + (mv.dy ?? 0));
  if (mv.turn) ctx.rotate(mv.turn);
  ctx.scale(mv.sx ?? 1, mv.sy ?? 1);
  ctx.translate(-x, -feet);
  ctx.globalAlpha *= mv.alpha ?? 1;
}

/** The box a unit's character is drawn in (its centre and `size`), for the puddle it leaves. */
export function unitBox(canvas: HTMLCanvasElement, board: Board, cell: Cell): InkBox | null {
  const l = layout(canvas, board);
  if (!l) return null;
  const r = slotRect(l, cell.side, cell.lane, cell.spot);
  if (r.mid) {
    const m = stackedBox(r, l.pad);
    return { cx: m.cx, cy: m.cy, size: m.size, tall: m.size * STACK_TALL };
  }
  const h = (r.h - l.pad * 2) * contentScale(r.h - l.pad * 2);
  const cy = r.y + r.h / 2;
  return { cx: r.x + l.pad + h * CHAR_X, cy, size: h * CHAR_SIZE, ...rowFit(cy, h) };
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Trace a unit's shape centred at (cx, cy) with radius r. */
export function traceShape(
  ctx: CanvasRenderingContext2D,
  shape: Shape,
  cx: number,
  cy: number,
  r: number,
) {
  ctx.beginPath();
  switch (shape) {
    case "circle":
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      break;
    case "square": {
      const s = r * 0.88;
      ctx.rect(cx - s, cy - s, s * 2, s * 2);
      break;
    }
    case "triangle":
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r * 0.92, cy + r * 0.75);
      ctx.lineTo(cx - r * 0.92, cy + r * 0.75);
      ctx.closePath();
      break;
    case "diamond":
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r, cy);
      ctx.lineTo(cx, cy + r);
      ctx.lineTo(cx - r, cy);
      ctx.closePath();
      break;
    case "shield":
      ctx.moveTo(cx - r * 0.8, cy - r * 0.86);
      ctx.lineTo(cx + r * 0.8, cy - r * 0.86);
      ctx.lineTo(cx + r * 0.8, cy + r * 0.12);
      ctx.quadraticCurveTo(cx + r * 0.64, cy + r * 0.72, cx, cy + r);
      ctx.quadraticCurveTo(cx - r * 0.64, cy + r * 0.72, cx - r * 0.8, cy + r * 0.12);
      ctx.closePath();
      break;
    case "hexagon":
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        const px = cx + r * Math.cos(a);
        const py = cy + r * Math.sin(a);
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.closePath();
      break;
  }
}

// ---- per-unit visual state (module-level so it survives across frames) ----

interface UnitVis {
  spot: number; // displayed queue spot (float, sliding forward)
  hp: number; // eased hp
  ghost: number; // lingering damage chunk
  ghostHold: number; // ms before ghost drains
  flash: number; // 0..1 bar flash after a hit
  lastHp: number;
  seed: number;
  pose: Pose;
  t: number;
  /** What an ability or upgrade is doing to it now (board/inkfx.ts). */
  move: Move | null;
  stamp: number;
}

const vis = new Map<string, UnitVis>();
let frameStamp = 0;
let lastTime = -1;
let lastDt = 16;
let energy = 0;

const DASH_TARGET = [5, 4];
const DASH_MID = [12, 9];
const NO_DASH: number[] = [];
/**
 * Character box as a share of the slot height. Body plus legs span about
 * 2.3 body radii (R = 0.72 x size), so 0.58 keeps them inside the row; at the
 * old 0.78 the feet and heads spilled into the neighbouring rows.
 */
const CHAR_SIZE = 0.74;
/** Ink units in a row (height `h`, middle `cy`): feet near its bottom edge, hats a little over the top, so
 *  neighbours don't stand on each other's heads. */
const rowFit = (cy: number, h: number) => ({ feet: cy + h * 0.485, tall: h * 1.14 });
/** The tallest an ink unit stands in its half of the middle row, in box sizes: clear of its name. */
const STACK_TALL = 1.86;
/**
 * Tallest a unit is drawn, in CSS px. Rows grow with the window (rowH reached
 * 84 on a 768×1024 tablet), and everything in a slot scaled with them, so big
 * screens showed huge characters and stats. Past this the slot still grows but
 * its contents stay this size, centred vertically; phones (rowH ~42) are below
 * it and unchanged. This is a project rule (CLAUDE.md, "Layout"): anything a
 * unit draws must respect it.
 */
const UNIT_MAX_H = 52;
/**
 * The cap in battle view: the user asked for a board that's easy to watch, and
 * during a battle nothing else competes for the screen. Picking keeps 52, so
 * the rule above still holds where the board shares the screen with controls.
 */
const UNIT_MAX_H_BATTLE = 96;
/** Scale for a slot's contents: 1 up to the unit cap, smaller past it. */
const contentScale = (h: number) => Math.min(1, (UNIT_MAX_H + (UNIT_MAX_H_BATTLE - UNIT_MAX_H) * battleView()) / h);
/** Character centre and text column, from the slot's left edge, in slot heights. */
const CHAR_X = 0.8;
const TEXT_X = 1.55;

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return (h >>> 0) % 100000;
}

/** Text widths, measured once each: a board measured over a hundred a frame. */
const widths = new Map<string, number>();
function textW(ctx: CanvasRenderingContext2D, text: string): number {
  const key = `${ctx.font}|${text}`;
  let w = widths.get(key);
  if (w === undefined) {
    if (widths.size > 1500) widths.clear();
    widths.set(key, (w = ctx.measureText(text).width));
  }
  return w;
}

function updateVis(
  board: Board,
  state: RenderState,
  time: number,
  dt: number,
  animated: boolean,
  reduce: boolean,
): void {
  frameStamp++;
  let activity = 0;
  const slideK = 1 - Math.exp(-dt / (battleTarget ? 260 : 110));
  const hpK = 1 - Math.exp(-dt / 120);
  const drainK = 1 - Math.exp(-dt / 220);
  for (const side of ["enemy", "player"] as const) {
    const lanes = board.slots[side];
    for (let lane = 0; lane < lanes.length; lane++) {
      const col = lanes[lane];
      for (let spot = 0; spot < col.length; spot++) {
        const u = col[spot];
        if (!u) continue;
        const target = spot;
        let v = vis.get(u.id);
        if (!v) {
          v = {
            spot: target, hp: u.hp, ghost: u.hp, ghostHold: 0, flash: 0, lastHp: u.hp,
            seed: hashId(u.id), pose: "idle", t: 0, move: null, stamp: 0,
          };
          vis.set(u.id, v);
        }
        v.stamp = frameStamp;
        // Slide toward the target row.
        if (!animated || reduce) v.spot = target;
        else {
          v.spot += (target - v.spot) * slideK;
          if (Math.abs(target - v.spot) < 0.002) v.spot = target;
        }
        v.move = (animated && state.fx?.ink.moveOf(u.id, time)) || null;
        if (v.move?.spot !== undefined) v.spot = v.move.spot;
        // HP easing + ghost chunk.
        if (!animated) {
          v.hp = v.ghost = u.hp;
          v.flash = 0;
        } else {
          if (u.hp < v.lastHp) {
            v.flash = 1;
            v.ghost = Math.max(v.ghost, v.hp, v.lastHp);
            v.ghostHold = 380;
          }
          v.lastHp = u.hp;
          v.hp = reduce ? u.hp : v.hp + (u.hp - v.hp) * hpK;
          if (Math.abs(u.hp - v.hp) < 0.01) v.hp = u.hp;
          if (v.ghostHold > 0) v.ghostHold -= dt;
          else v.ghost += (v.hp - v.ghost) * drainK;
          if (v.ghost < v.hp) v.ghost = v.hp;
          v.flash = Math.max(0, v.flash - dt / 260);
        }
        const ap = animated ? activePose(state.poses?.[u.id], time) : { pose: "idle" as Pose, t: 0 };
        v.pose = ap.pose;
        v.t = ap.t;
        if (ap.pose === "attack") activity = Math.max(activity, pulse(ap.t));
        else if (ap.pose === "hit") activity = Math.max(activity, 0.8 * (1 - ap.t));
      }
    }
  }
  if (vis.size > 0) for (const [id, v] of vis) if (v.stamp !== frameStamp) vis.delete(id);
  energy += (activity - energy) * (1 - Math.exp(-dt / (activity > energy ? 50 : 220)));
}

/** A heart centred on (x, y), `r` about half its width (Kawaii board decor). */
function heartPath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y + r * 1.1);
  ctx.bezierCurveTo(x - r * 1.6, y, x - r * 1.1, y - r * 1.3, x, y - r * 0.45);
  ctx.bezierCurveTo(x + r * 1.1, y - r * 1.3, x + r * 1.6, y, x, y + r * 1.1);
}

/**
 * Kawaii board decor, inside the arena: soft hearts drifting up and sparkles
 * twinkling, faint enough to sit behind the slots. Seeded positions, moved by
 * the clock (time, not frames) and still under reduced motion.
 */
function drawKawaiiDecor(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, time: number, still: boolean): void {
  const t = still ? 0 : time;
  for (let i = 0; i < 14; i++) {
    const px = x + ((i * 0.618 + 0.11) % 1) * w;
    const speed = 0.006 + (i % 4) * 0.002;
    const py = y + h - ((((i * 0.37) % 1) * h + t * speed) % (h + 40)) + 20;
    const r = 5 + (i % 3) * 3;
    ctx.globalAlpha = 0.08 + (i % 3) * 0.035;
    ctx.fillStyle = i % 2 ? "#ff8fc8" : "#ffb3d9";
    heartPath(ctx, px + Math.sin(t / 900 + i) * 6, py, r);
    ctx.fill();
  }
  for (let i = 0; i < 18; i++) {
    const px = x + ((i * 0.754 + 0.3) % 1) * w;
    const py = y + ((i * 0.433 + 0.07) % 1) * h;
    const tw = 0.5 + 0.5 * Math.sin(t / 600 + i * 1.7);
    const s = 1.5 + tw * 2;
    ctx.globalAlpha = 0.1 + tw * 0.2;
    ctx.fillStyle = i % 3 ? "#fff" : "#ffe27a";
    ctx.beginPath();
    ctx.moveTo(px, py - s * 1.6);
    ctx.lineTo(px + s * 0.4, py - s * 0.4);
    ctx.lineTo(px + s * 1.6, py);
    ctx.lineTo(px + s * 0.4, py + s * 0.4);
    ctx.lineTo(px, py + s * 1.6);
    ctx.lineTo(px - s * 0.4, py + s * 0.4);
    ctx.lineTo(px - s * 1.6, py);
    ctx.lineTo(px - s * 0.4, py - s * 0.4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

let weaveFill: CanvasPattern | string | undefined;
/** The rows' banner cloth: a fine crossed thread, made once and drawn over their colour. */
function weave(ctx: CanvasRenderingContext2D): CanvasPattern | string {
  if (weaveFill) return weaveFill;
  const k = 3; // drawn at 3x, so it stays sharp on a phone
  const c = document.createElement("canvas");
  c.width = c.height = 6 * k;
  const g = c.getContext("2d")!;
  g.scale(k, k);
  g.fillStyle = "rgba(255, 255, 255, 0.045)";
  g.fillRect(0, 0.5, 3, 1);
  g.fillRect(3, 3.5, 3, 1);
  g.fillStyle = "rgba(8, 4, 20, 0.12)";
  g.fillRect(0, 2, 6, 0.8);
  g.fillRect(0, 5, 6, 0.8);
  g.fillStyle = "rgba(8, 4, 20, 0.08)";
  g.fillRect(2.6, 0, 0.8, 6);
  g.fillRect(5.6, 0, 0.8, 6);
  const p = ctx.createPattern(c, "repeat");
  p?.setTransform(new DOMMatrix([1 / k, 0, 0, 1 / k, 0, 0]));
  return (weaveFill = p ?? "transparent");
}

export function draw(canvas: HTMLCanvasElement, state: RenderState): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { board } = state;
  battleTarget = !!state.battle;
  aimRows(state);
  stepBattleView(state.time ?? performance.now());
  const l = layout(canvas, board);
  if (!l) return;

  const dpr = boardDpr(!!state.battle);
  const cw = canvas.clientWidth;
  const ch = canvas.clientHeight;
  const bw = Math.round(cw * dpr);
  const bh = Math.round(ch * dpr);
  if (canvas.width !== bw || canvas.height !== bh) {
    canvas.width = bw;
    canvas.height = bh;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cw, ch);

  const animated = state.time !== undefined;
  const time = state.time ?? 0;
  const reduce = prefersReducedMotion();
  if (animated && time !== lastTime) {
    lastDt = lastTime < 0 ? 16 : Math.max(0, Math.min(100, time - lastTime));
    lastTime = time;
    updateVis(board, state, time, lastDt, true, reduce);
  } else if (!animated) {
    updateVis(board, state, 0, 16, false, reduce);
  }

  ctx.save();
  if (state.fx && animated && !reduce) {
    const o = state.fx.shakeOffset(time);
    ctx.translate(o.x, o.y);
  }

  const targetSet = new Set(state.validTargets.map((c) => `${c.lane},${c.spot}`));
  const pad = l.pad;
  const bx = l.ox;
  const bwid = l.laneW * board.lanes;
  const bht = canvas.clientHeight;
  // Kawaii mode: a pink-and-lavender arena with drifting hearts.
  const cute = myLook() === "kawaii";

  // The board sits straight on the page; only Kawaii has a panel of its own.
  if (cute) {
    const pp = pad * 1.5;
    roundRect(ctx, bx, 0, bwid, bht, 16);
    const g = ctx.createLinearGradient(0, 0, 0, bht);
    g.addColorStop(0, "#4a2148");
    g.addColorStop(0.5, "#3a2152");
    g.addColorStop(1, "#2d2a5c");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.save();
    ctx.clip();
    drawKawaiiDecor(ctx, bx - pp, -pp, bwid + pp * 2, bht + pp * 2, time, reduce);
    ctx.restore();
  }

  const hasDrop = !!state.dropCell;
  const pulse1 = 0.5 + 0.5 * Math.sin(time / 180);

  // Slots (static layer).
  for (let lane = 0; lane < board.lanes; lane++) {
    for (const side of ["enemy", "player"] as const) {
     const cap = capacityOf(board, side);
     for (let spot = 0; spot < Math.max(board.depth, cap + 1); spot++) {
      const unit = board.slots[side][lane][spot];
      // Only slots that hold a unit or that you can use are drawn (each side's
      // front always is). Empty ones leave as the battle view comes in.
      const next = side === "player" && spot === cap && !!state.nextSlot;
      if (!unit && spot > 0 && !(side === "player" && (spot < cap || next))) continue;
      const sr = slotRect(l, side, lane, spot);
      const show = sr.fade * (unit || spot === 0 ? 1 : 1 - battleView());
      if (show <= 0.01) continue;
      ctx.globalAlpha = show;
      const x = sr.x + pad;
      const y = sr.y + pad;
      const w = sr.w - pad * 2;
      const h = sr.h - pad * 2;
      const isTarget = side === "player" && targetSet.has(`${lane},${spot}`);
      const isDrop =
        hasDrop &&
        state.dropCell!.side === side &&
        state.dropCell!.lane === lane &&
        state.dropCell!.spot === spot;
      const kind = isTarget ? state.targetKinds?.[`${lane},${spot}`] : undefined;
      const dropColor = isDrop
        ? state.dropKind === "merge"
          ? COLORS.merge
          : state.dropKind === "replace"
            ? COLORS.replace
            : state.dropKind === "invalid"
              ? COLORS.invalid
              : COLORS.target
        : kind
          ? KIND_STYLE[kind].color
          : COLORS.target;
      const r = cornerOf(w, h);

      const empty = !unit;
      roundRect(ctx, x, y, w, h, r);
      if (cute) ctx.fillStyle = empty ? "rgba(255, 143, 200, 0.07)" : side === "player" ? "rgba(122, 62, 128, 0.94)" : "rgba(96, 44, 82, 0.94)";
      else ctx.fillStyle = empty ? (side === "player" ? COLORS.empty : "rgba(18, 12, 34, 0.4)") : spot === 0 ? COLORS.front[side] : COLORS.row[side];
      ctx.fill();
      if (!cute && !empty) {
        ctx.fillStyle = weave(ctx);
        ctx.fill();
      }
      if (empty && spot > 0) {
        const k = h * contentScale(h);
        ctx.font = `600 ${Math.round(Math.max(11, Math.min(17, k * 0.34)))}px ${FONT}`;
        ctx.textBaseline = "middle";
        ctx.fillStyle = cute ? "rgba(255, 190, 224, 0.75)" : next ? COLORS.name : COLORS.emptyText;
        ctx.textAlign = "left";
        ctx.fillText(next ? `Open slot ${spot + 1}` : `Slot ${spot + 1}`, x + k * 0.4, y + h / 2);
        if (next) {
          const { cost, can } = state.nextSlot!;
          ctx.globalAlpha = show * (can ? 1 : 0.5);
          ctx.textAlign = "right";
          ctx.font = `800 ${Math.round(Math.max(12, Math.min(18, k * 0.36)))}px ${FONT}`;
          ctx.fillStyle = COLORS.name;
          ctx.fillText(`${cost}`, x + w - k * 0.35, y + h / 2);
          coin(ctx, x + w - k * 0.35 - textW(ctx, `${cost}`) - k * 0.28, y + h / 2, Math.min(9, k * 0.2));
          ctx.globalAlpha = show;
        }
        ctx.textAlign = "left";
      }

      if (isDrop || isTarget) {
        ctx.lineWidth = isDrop ? Math.max(3, h * 0.1) * (0.8 + 0.3 * pulse1) : Math.max(2, h * 0.05);
        ctx.strokeStyle = dropColor;
        if (isDrop) {
          ctx.shadowColor = dropColor;
          ctx.shadowBlur = glow(6 + 10 * pulse1);
        } else {
          ctx.setLineDash(DASH_TARGET);
          ctx.lineDashOffset = -time * 0.02;
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.setLineDash(NO_DASH);
        ctx.lineDashOffset = 0;
      } else if (cute) {
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = "rgba(255, 143, 200, 0.45)";
        ctx.stroke();
      } else if (empty && side === "player") {
        // Inset by half the line, so neighbouring slots' edges stay apart.
        const lw = spot === 0 ? 2.5 : 1.75;
        roundRect(ctx, x + lw / 2, y + lw / 2, w - lw, h - lw, r);
        ctx.lineWidth = lw;
        ctx.strokeStyle = spot === 0 ? COLORS.frontEdge : next ? COLORS.target : COLORS.emptyEdge;
        if (next && !state.nextSlot!.can) ctx.globalAlpha = show * 0.6;
        ctx.setLineDash(DASH_TARGET);
        ctx.stroke();
        ctx.setLineDash(NO_DASH);
        ctx.globalAlpha = show;
      }

      if (isDrop && state.dropKind === "replace") {
        ctx.fillStyle = "rgba(224, 138, 74, 0.22)";
        roundRect(ctx, x, y, w, h, r);
        ctx.fill();
      }
     }
    }
  }
  ctx.globalAlpha = 1;

  // Battle focus: the front unit on each side is the only one that fights.
  // Its index is the first living unit in the lane (the queue is contiguous).
  const frontOf = (side: Side, lane: number) =>
    board.slots[side][lane].findIndex((u) => !!u && u.hp > 0);
  if (state.battle) {
    const e = energy;
    const breathe = 0.5 + 0.5 * Math.sin(time / 260);
    // The middle row: yours glowing from the left, theirs from the right, meeting in the middle.
    ctx.save();
    ctx.globalAlpha = battleView();
    for (let lane = 0; lane < board.lanes; lane++) {
      const lx = l.ox + lane * l.laneW;
      const cxm = lx + l.laneW / 2;
      const top = l.oy + l.bandTop;
      const zl = ctx.createLinearGradient(lx, 0, cxm, 0);
      zl.addColorStop(0, "rgba(58, 134, 214, 0)");
      zl.addColorStop(1, `rgba(58, 134, 214, ${0.16 + 0.22 * e})`);
      ctx.fillStyle = zl;
      ctx.fillRect(lx, top, l.laneW / 2, l.bandH);
      const zr = ctx.createLinearGradient(cxm, 0, lx + l.laneW, 0);
      zr.addColorStop(0, `rgba(209, 72, 58, ${0.16 + 0.22 * e})`);
      zr.addColorStop(1, "rgba(209, 72, 58, 0)");
      ctx.fillStyle = zr;
      ctx.fillRect(cxm, top, l.laneW / 2, l.bandH);
    }
    ctx.restore();
    // Halo behind each front unit, in its side's colour.
    for (let lane = 0; lane < board.lanes; lane++) {
      for (const side of ["enemy", "player"] as const) {
        const spot = frontOf(side, lane);
        if (spot < 0) continue;
        const sr = slotRect(l, side, lane, spot);
        const x = sr.x + pad;
        const y = sr.y + pad;
        const w = sr.w - pad * 2;
        const h = sr.h - pad * 2;
        const col = side === "player" ? "58, 134, 214" : "209, 72, 58";
        ctx.save();
        roundRect(ctx, x, y, w, h, cornerOf(w, h));
        ctx.fillStyle = `rgba(${col}, ${0.08 + 0.05 * breathe + 0.08 * e})`;
        ctx.fill();
        // The glow is three wide, faint outlines: a blurred shadow this size, every frame, is slow on phones.
        const reach = glow(8 + 6 * breathe + 10 * e);
        if (reach > 0) {
          ctx.strokeStyle = `rgba(${col}, 0.13)`;
          for (const f of [1, 0.6, 0.3]) {
            ctx.lineWidth = 2 + reach * f;
            ctx.stroke();
          }
        }
        ctx.lineWidth = 2;
        ctx.strokeStyle = `rgba(${col}, ${0.55 + 0.3 * breathe})`;
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // Energy line standing between the two fighters as they battle.
  const energyLine = (x0: number, y0: number, x1: number, y1: number, fade: number) => {
    if (fade <= 0.01) return;
    const e = energy;
    ctx.save();
    ctx.lineCap = "round";
    const energyCol = cute ? "#ff8fc8" : COLORS.energy;
    ctx.strokeStyle = energyCol;
    ctx.globalAlpha = (0.18 + 0.12 * (0.5 + 0.5 * Math.sin(time / 420)) + 0.5 * e) * fade;
    ctx.lineWidth = 3 + 5 * e;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    // Its glow: wider, fainter lines (see the fronts' halo above).
    const reach = glow(8 + 18 * e);
    if (reach > 0) {
      ctx.globalAlpha *= 0.3;
      for (const f of [1.4, 0.7]) {
        ctx.lineWidth = 3 + 5 * e + reach * f;
        ctx.stroke();
      }
    }
    ctx.globalAlpha = (0.55 + 0.45 * e) * fade;
    ctx.strokeStyle = cute ? (e > 0.2 ? "#ffe0f0" : "#b0609a") : e > 0.2 ? "#d9d2ff" : COLORS.mid;
    ctx.lineWidth = 2;
    ctx.setLineDash(DASH_MID);
    ctx.lineDashOffset = -time * (0.03 + 0.08 * e);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.setLineDash(NO_DASH);
    if (animated) {
      const u = (((time * (0.0003 + 0.0006 * e)) % 1) + 1) % 1;
      const px = x0 + (x1 - x0) * u;
      const py = y0 + (y1 - y0) * u;
      ctx.globalAlpha = (0.5 + 0.5 * e) * fade;
      ctx.fillStyle = cute ? "#ffd6ec" : "#fff";
      if (cute) heartPath(ctx, px, py, 3.5 + 2 * e);
      else {
        ctx.beginPath();
        ctx.arc(px, py, 2 + 2 * e, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.restore();
  };
  for (let lane = 0; lane < board.lanes; lane++) {
    const cxm = l.ox + (lane + 0.5) * l.laneW;
    energyLine(cxm, l.oy + l.bandTop + l.bandH * 0.06, cxm, l.oy + l.bandTop + l.bandH * 0.94, battleView());
  }

  // Blood splats on the floor, under the units.
  if (state.fx && animated) state.fx.drawUnder(ctx, time);

  // Units: idle ones first, attackers last so lunges pass over neighbours.
  for (let passIdx = 0; passIdx < 2; passIdx++) {
    for (let lane = 0; lane < board.lanes; lane++) {
      for (const side of ["enemy", "player"] as const) {
        const col = board.slots[side][lane];
        for (let spot = 0; spot < col.length; spot++) {
          const unit = col[spot];
          if (!unit) continue;
          const v = vis.get(unit.id);
          if (!v) continue;
          if ((v.pose === "attack" ? 1 : 0) !== passIdx) continue;
          // In battle the queue waits in the half-light; dying units keep
          // full strength so their fall still reads.
          // Once the other row has fallen, everyone left lights up: they all strike and celebrate.
          const foes = board.slots[side === "player" ? "enemy" : "player"];
          const waiting = !!state.battle && unit.hp > 0 && spot !== frontOf(side, lane) && foes.some((l) => l.some((u) => u && u.hp > 0));
          drawUnit(ctx, state, unit, side, lane, v, l, pad, time, animated, reduce, waiting);
        }
      }
    }
  }

  drawDropHints(ctx, state, l, pad, time, animated);

  // Battle effects: brief subtle flash on struck cells.
  for (const hit of state.hits) {
    const sr = slotRect(l, hit.side, hit.lane, hit.spot);
    const x = sr.x + pad;
    const y = sr.y + pad;
    const w = sr.w - pad * 2;
    const h = sr.h - pad * 2;
    roundRect(ctx, x, y, w, h, cornerOf(w, h));
    ctx.fillStyle = hit.dying ? "rgba(12,10,18,0.3)" : "rgba(255,70,45,0.16)";
    ctx.fill();
  }

  if (state.fx && animated) state.fx.draw(ctx, time);
  ctx.restore();
}

/**
 * While a unit is in hand: a small action badge on every valid slot, and on the
 * hovered one a larger outcome label (plus a faint preview of the unit when
 * it would be added). Drawn over the units so it reads even on a full row.
 */
function drawDropHints(
  ctx: CanvasRenderingContext2D,
  state: RenderState,
  l: Layout,
  pad: number,
  time: number,
  animated: boolean,
): void {
  const kinds = state.targetKinds;
  if (!kinds || state.validTargets.length === 0) return;
  const { board } = state;
  const drop = state.dropCell && state.dropCell.side === "player" ? state.dropCell : null;

  for (const cell of state.validTargets) {
    const kind = kinds[`${cell.lane},${cell.spot}`];
    if (!kind || kind === "upgrade") continue;
    const sr = slotRect(l, "player", cell.lane, cell.spot);
    const x = sr.x + pad;
    const y = sr.y + pad;
    const w = sr.w - pad * 2;
    const h = sr.h - pad * 2;
    const style = KIND_STYLE[kind];
    const hovered = !!drop && drop.lane === cell.lane && drop.spot === cell.spot;

    // Faint preview of the incoming unit. The queue stays contiguous, so it
    // lands right behind the last unit whichever empty slot is hovered — draw
    // it there, not under the pointer.
    if (hovered && kind === "place" && state.heldKey) {
      const landSpot = board.slots.player[cell.lane].filter((u) => u).length;
      const landY = slotRect(l, "player", cell.lane, landSpot).y + pad;
      ctx.save();
      ctx.globalAlpha = 0.45;
      drawCharacter(ctx, {
        key: state.heldKey,
        side: "player",
        cx: x + h * contentScale(h) * CHAR_X,
        cy: landY + h / 2,
        size: h * contentScale(h) * CHAR_SIZE,
        ...rowFit(landY + h / 2, h * contentScale(h)),
        time,
        pose: "idle",
        t: 0,
        seed: 0,
        merges: 0,
        detail: boardDetail() as Detail,
      });
      ctx.restore();
    }

    // Split slot (a twin of the unit in hand): left half merges, right half
    // inserts/moves. Both halves are always tinted and labelled while a unit is
    // in hand, so the choice is legible the first time, not just once learned.
    const split = kind === "merge-or-move" || kind === "merge-or-add";
    if (split) {
      drawSplitSlot(ctx, x, y, w, h, kind, hovered ? (drop!.zone === "right" ? "right" : "left") : null, state.dropLabel ?? null, time, animated);
      continue;
    }
    const hoverStyle =
      split && hovered && drop!.zone === "right"
        ? kind === "merge-or-move"
          ? KIND_STYLE.reorder
          : KIND_STYLE.insert
        : style;
    const text = hovered && state.dropLabel ? state.dropLabel : style.badge;
    // Label size follows the capped unit size (contentScale), not the raw row height.
    const fs = Math.round(Math.max(10, h * contentScale(h) * (hovered ? 0.34 : 0.22)));
    ctx.font = `800 ${fs}px ${FONT}`;
    const tw = textW(ctx, text);
    const bh = fs * 1.5;
    const bw = tw + fs * 1.1;
    // Hovered: centred in the slot. Otherwise at the right, clear of a queue row's
    // stats, which are what you compare when choosing.
    const stats = !sr.mid && board.slots.player[cell.lane][cell.spot] ? h * contentScale(h) * 2.8 : pad * 2;
    const bx = hovered ? x + (w - bw) / 2 : x + w - bw - stats;
    const by = y + (h - bh) / 2;
    const bob = hovered && animated ? Math.sin(time / 180) * h * 0.03 : 0;

    ctx.save();
    roundRect(ctx, bx, by + bob, bw, bh, bh / 2);
    ctx.globalAlpha = hovered ? 0.96 : 0.82;
    ctx.fillStyle = hoverStyle.color;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#17131f";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, bx + bw / 2, by + bob + bh / 2 + 1);
    ctx.restore();
  }
}

/**
 * One slot split into two labelled halves. `over` is the half under the
 * pointer (null when not hovered): it brightens and shows the full outcome,
 * the other half dims but keeps its label.
 */
function drawSplitSlot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  kind: "merge-or-move" | "merge-or-add",
  over: "left" | "right" | null,
  outcome: string | null,
  time: number,
  animated: boolean,
): void {
  const half = w / 2;
  const right = kind === "merge-or-add" ? KIND_STYLE.insert : KIND_STYLE.reorder;
  const halves = [
    { side: "left" as const, x0: x, color: COLORS.merge, rgb: "95, 224, 143", label: "⇪ MERGE" },
    {
      side: "right" as const,
      x0: x + half,
      color: right.color,
      rgb: kind === "merge-or-add" ? "240, 180, 41" : "184, 176, 224",
      label: kind === "merge-or-add" ? "INSERT ↧" : "MOVE ↕",
    },
  ];
  const r = cornerOf(w, h);
  const pulse = animated ? 0.5 + 0.5 * Math.sin(time / 200) : 1;
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  ctx.clip();
  for (const hf of halves) {
    const active = over === hf.side;
    const dim = over !== null && !active;
    ctx.fillStyle = `rgba(${hf.rgb}, ${active ? 0.3 + 0.08 * pulse : dim ? 0.07 : 0.16})`;
    ctx.fillRect(hf.x0, y, half, h);
    if (active) {
      ctx.strokeStyle = hf.color;
      ctx.lineWidth = Math.max(2.5, h * 0.09);
      ctx.strokeRect(hf.x0 + 1.5, y + 1.5, half - 3, h - 3);
    }
  }
  ctx.restore();

  // Divider.
  ctx.save();
  ctx.strokeStyle = "rgba(240, 236, 255, 0.7)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(x + half, y + h * 0.1);
  ctx.lineTo(x + half, y + h * 0.9);
  ctx.stroke();
  ctx.restore();

  // A label pill centred in each half; the active one carries the outcome.
  for (const hf of halves) {
    const active = over === hf.side;
    const dim = over !== null && !active;
    const text = active && outcome ? outcome : hf.label;
    let fs = Math.round(Math.max(10, h * contentScale(h) * (active ? 0.3 : 0.26)));
    ctx.font = `800 ${fs}px ${FONT}`;
    // Shrink the outcome to fit its half rather than spill into the other.
    while (fs > 9 && textW(ctx, text) + fs * 1.1 > half - 6) {
      fs -= 1;
      ctx.font = `800 ${fs}px ${FONT}`;
    }
    const tw = textW(ctx, text);
    const bh = fs * 1.5;
    const bw = tw + fs * 1.1;
    const bx = hf.x0 + (half - bw) / 2;
    const by = y + (h - bh) / 2;
    ctx.save();
    ctx.globalAlpha = dim ? 0.55 : 0.95;
    roundRect(ctx, bx, by, bw, bh, bh / 2);
    ctx.fillStyle = hf.color;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#17131f";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, bx + bw / 2, by + bh / 2 + 1);
    ctx.restore();
  }
}

/**
 * Level badge colours, rarity-style, under the level cap (MAX_LEVEL): the
 * median unit ends a match around level 7 and most rows have one at 10, so
 * gold is the cap itself (shown as "MAX") and red is past it, which only
 * Ascendant and the level-up upgrades reach.
 */
const TIERS_BELOW_CAP: { from: number; fill: string; ink: string; glow?: string }[] = [
  { from: 1, fill: "rgba(0, 0, 0, 0.22)", ink: "#e4dcf0" },
  { from: 2, fill: "#3fae6a", ink: "#06240f" },
  { from: 5, fill: "#3a86d6", ink: "#04182c" },
  { from: 8, fill: "#9a5cf0", ink: "#fff", glow: "rgba(200, 160, 255, 0.9)" },
];
/** The tiers for a cap: the fixed ones below it, gold at the cap, red past it. */
export const levelTiers = (cap = MAX_LEVEL) => [
  ...TIERS_BELOW_CAP.filter((t) => t.from < cap),
  { from: cap, fill: "#f0b429", ink: "#2a1f05", glow: "rgba(255, 226, 122, 0.95)" },
  { from: cap + 1, fill: "#e5483a", ink: "#fff", glow: "rgba(255, 150, 120, 0.95)" },
];
export const LEVEL_TIERS = levelTiers();
/** A level as its badge reads: "Lv7", "MAX" at the cap, "Lv14" past it. */
export const levelLabel = (level: number, cap = MAX_LEVEL) => (level === cap ? "MAX" : `Lv${level}`);
export const levelTier = (level: number, cap = MAX_LEVEL) => {
  const tiers = levelTiers(cap);
  return [...tiers].reverse().find((t) => level >= t.from) ?? tiers[0];
};

function drawUnit(
  ctx: CanvasRenderingContext2D,
  state: RenderState,
  unit: Board["slots"][Side][number][number] & object,
  side: Side,
  lane: number,
  v: UnitVis,
  l: Layout,
  pad: number,
  time: number,
  animated: boolean,
  reduce: boolean,
  waiting = false,
): void {
  // The slot is `slotW` × `h`; its contents are drawn in a space scaled by
  // `sc` about the slot's left-middle (see UNIT_MAX_H), so they read `w` wide
  // there and fill the real width while capping their height.
  const sr = slotRect(l, side, lane, v.spot);
  if (sr.mid) {
    drawUnitStacked(ctx, state, unit, side, sr, v, pad, time, animated, reduce);
    return;
  }
  const FADE_IN = sr.fade;
  if (FADE_IN <= 0.01) return;
  const slotW = sr.w - pad * 2;
  const h = sr.h - pad * 2;
  const sc = contentScale(h);
  const w = slotW / sc;
  const x = sr.x + pad;
  const y = sr.y + pad;
  const toward = side === "player" ? -1 : 1;
  const t = v.t;

  // Whole-slot motion (entrances, deaths) vs. body-only motion (lunge,
  // knockback): moving the name and stats with a lunge would smear them over
  // the opposing front's text at exactly the moment the player is reading it.
  let dx = 0;
  let dy = 0;
  let bdx = 0;
  let bdy = 0;
  let scale = 1;
  let alpha = FADE_IN;
  switch (v.pose) {
    case "attack": {
      if (reduce) break;
      let f: number;
      if (t < 0.25) f = -0.1 * easeInOutSine(t / 0.25);
      else if (t < 0.45) f = -0.1 + 0.52 * easeOutCubic((t - 0.25) / 0.2);
      else f = 0.42 * (1 - easeInOutSine((t - 0.45) / 0.55));
      bdy = toward * f * l.rowH;
      break;
    }
    case "dodge": {
      // Evasion: a quick sidestep out of the blow and back.
      if (reduce) break;
      bdx = pulse(t) * h * 0.65;
      break;
    }
    case "hit": {
      if (reduce) break;
      bdy = -toward * 0.05 * l.rowH * pulse(t);
      bdx = Math.sin(t * 38) * (1 - t) * h * 0.02;
      break;
    }
    case "dying": {
      alpha *= 1 - t * t;
      // In ink it melts where it stands, into a puddle.
      if (inkSide(side)) break;
      if (!reduce) dy = -toward * 0.25 * l.rowH * easeOutCubic(t);
      scale = 1 - 0.15 * t;
      break;
    }
    case "spawn": {
      if (!reduce) dy = -(1 - easeOutCubic(t)) * l.rowH * 0.8;
      alpha *= clamp01(t * 3);
      scale = 0.6 + 0.4 * easeOutBack(t);
      break;
    }
    case "merge":
      if (!reduce) scale = 1 + 0.18 * pulse(t);
      break;
  }

  const lifted = state.draggingId === unit.id;
  const ccx = x + slotW / 2;
  const ccy = y + h / 2;
  ctx.save();
  ctx.globalAlpha = alpha * (lifted ? 0.3 : 1) * (waiting ? 0.5 : 1);
  ctx.translate(ccx + dx, ccy + dy);
  if (scale !== 1) ctx.scale(scale, scale);
  ctx.translate(-ccx, -ccy);

  // Selection glow.
  if (state.selectedId === unit.id) {
    const p = 0.5 + 0.5 * Math.sin(time / 200);
    roundRect(ctx, x, y, slotW, h, cornerOf(slotW, h));
    ctx.lineWidth = Math.max(3, h * 0.08);
    ctx.strokeStyle = COLORS.target;
    ctx.shadowColor = COLORS.target;
    ctx.shadowBlur = glow(8 + 14 * p);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Gained permanent stats since the last fight: a steady green glow round
  // the slot (the tag on the stats line says what). Static, so an idle board
  // needs no redraws for it.
  const gain = state.gained?.[unit.id];
  if (gain && !lifted) {
    roundRect(ctx, x, y, slotW, h, cornerOf(slotW, h));
    ctx.lineWidth = Math.max(2, h * 0.06);
    ctx.strokeStyle = COLORS.gain;
    ctx.shadowColor = COLORS.gain;
    ctx.shadowBlur = glow(10);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Everything below is the slot's contents, capped in size on big screens.
  if (sc < 1) {
    ctx.translate(x, ccy);
    ctx.scale(sc, sc);
    ctx.translate(-x, -ccy);
  }

  // Character, sized so body and legs fit inside the row (weapons may still
  // reach past it). See CHAR_SIZE.
  const cx = x + h * CHAR_X;
  const cy = y + h / 2;
  ctx.save();
  ctx.translate(bdx, bdy);
  // The name and numbers fade as it falls; the ink itself doesn't, it runs into the puddle.
  if (v.pose === "dying" && inkSide(side)) ctx.globalAlpha = FADE_IN;
  applyMove(ctx, v.move, cx, cy + h * 0.485);
  drawCharacter(ctx, {
    key: unit.key,
    side,
    cx,
    cy,
    size: h * CHAR_SIZE,
    ...rowFit(cy, h),
    // Below High graphics an idle unit holds still (no breathing or bob).
    time: v.pose === "idle" && !idleMotion() ? 0 : time,
    pose: v.pose,
    t,
    seed: v.seed,
    merges: unit.merges,
    // High graphics draws the rows at Card level; Medium and Low at Board.
    detail: boardDetail() as Detail,
    mastered: false,
    masteredArt: unit.key !== "squire" && levelOf(unit.merges) >= levelCapOf(state.board),
    wounds: bloodySide(side) && goreDetail() ? clamp01(1 - v.hp / Math.max(1, unit.maxHp)) : 0,
    tint: v.move?.tint,
  });
  ctx.restore();

  // Its class, on the row's left edge by the feet.
  const cls = UNITS[unit.key]?.archetype;
  const markR = Math.max(6.5, h * 0.17);
  if (cls) drawClassMark(ctx, cls, x + h * 0.06 + markR * 1.14, y + h * 0.95 - markR * 1.14, markR);

  // One line: name, level and badges on the left, attack and health on the right.
  // A row too tall for its width (a phone's, as a fight thins out) has no room for
  // that: its text gets a little smaller, and when that isn't enough, attack and
  // health go on a second line, under the name. The same for every row of a size.
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  let fs = Math.max(11, Math.min(20, h * 0.36));
  let ss = Math.max(14, Math.min(26, h * 0.46));

  const room = (w - h * 1.87) / (ss * 5.45 + fs * 8);
  const twoLines = room < 0.8;
  if (room < 1 && !twoLines) {
    fs *= room;
    ss *= room;
  }
  if (twoLines) {
    fs = Math.min(fs, h * 0.3);
    ss = Math.min(ss, h * 0.36);
  }
  const midLine = twoLines ? cy - h * 0.23 : cy;
  const statLine = twoLines ? cy + h * 0.19 : cy;

  // Stats in two columns, so rows line up; a long number pushes its column out.
  const statFont = `800 ${Math.round(ss)}px ${FONT}`;
  ctx.font = statFont;
  const right = x + w - h * 0.2;
  const colW = (n: number) => Math.max(ss * 2.6, ss * 1.1 + textW(ctx, `${n}`));
  const hp = Math.max(0, unit.hp);
  const atkX = twoLines ? x + h * TEXT_X : right - colW(hp) - ss * 0.25 - colW(unit.atk);
  const hpX = twoLines ? atkX + ss * 0.25 + colW(unit.atk) : right - colW(hp);
  stat(ctx, "atk", unit.atk, atkX, statLine, ss);
  stat(ctx, "hp", hp, hpX, statLine, ss);
  let edge = twoLines ? right : atkX - h * 0.12;
  // What's left of a shield (Barrier, Iron Line), before the stats.
  const shieldMax = unit.traits?.shield ?? 0;
  const shieldNow = Math.max(0, Math.min(shieldMax, unit.shieldLeft ?? shieldMax));
  if (shieldMax > 0) {
    ctx.font = `800 ${Math.round(ss * 0.72)}px ${FONT}`;
    ctx.fillStyle = shieldNow > 0 ? COLORS.shield : COLORS.shieldSpent;
    const label = `🔰${shieldNow}`;
    if (twoLines) ctx.fillText(label, hpX + colW(hp) + ss * 0.25, statLine);
    else {
      edge -= textW(ctx, label);
      ctx.fillText(label, edge, midLine);
      edge -= h * 0.12;
    }
  }

  const cap = levelCapOf(state.board);
  const badge = levelLabel(levelOf(unit.merges), cap);
  const badgeFont = `800 ${Math.round(fs * 0.84)}px ${FONT}`;
  ctx.font = badgeFont;
  const bw = textW(ctx, badge) + fs * 0.8;
  const bh = fs * 1.35;
  const tx = x + h * TEXT_X;
  let name = state.unitName?.(unit) ?? unit.name;
  let nfs = fs;
  ctx.font = `700 ${Math.round(nfs)}px ${FONT}`;
  while (nfs > fs * 0.76 && tx + textW(ctx, name) + fs * 0.4 + bw > edge) {
    nfs -= 1;
    ctx.font = `700 ${Math.round(nfs)}px ${FONT}`;
  }
  while (name.length > 2 && tx + textW(ctx, name) + fs * 0.4 + bw > edge) name = `${name.slice(0, -2)}…`;
  ctx.fillStyle = COLORS.name;
  ctx.fillText(name, tx, midLine + fs * 0.07);
  let at = tx + textW(ctx, name) + fs * 0.4;
  levelChip(ctx, badge, levelOf(unit.merges), cap, at, midLine, bw, bh, badgeFont);
  at += bw + h * 0.14;

  // What it just gained, or a Squire's merges left to knighthood; shortened,
  // then dropped, when there's no room.
  const promote = gain ? null : (state.promoteIn?.(unit) ?? null);
  const note = gain ? [`⬆ ${gain}`, "⬆"] : promote !== null && promote > 0 ? [`⚜ ${promote} to Knight`, `⚜ ${promote}`] : null;
  if (note) {
    ctx.font = `700 ${Math.round(fs * 0.76)}px ${FONT}`;
    const label = note.find((n) => textW(ctx, n) <= edge - at);
    if (label) {
      ctx.fillStyle = gain ? COLORS.gain : COLORS.target;
      ctx.fillText(label, at, midLine);
      at += textW(ctx, label) + h * 0.14;
    }
  }

  // Badges of the upgrades on it, as many as fit; the rest as "+N".
  if (unit.auras.length > 0 && state.auraIcon) {
    const size = fs * 0.8;
    const step = size * 1.35;
    const fits = Math.floor((edge - at) / step);
    const budget = Math.min(unit.auras.length, MAX_AURA_BADGES, Math.max(0, fits));
    const hidden = unit.auras.length - budget;
    const shown = hidden > 0 ? Math.max(0, budget - 1) : budget;
    ctx.font = `${Math.round(size)}px ${FONT}`;
    ctx.fillStyle = COLORS.name;
    for (let k = 0; k < shown; k++) ctx.fillText(state.auraIcon(unit.auras[k]), at + k * step, midLine);
    if (hidden > 0 && budget > 0) {
      ctx.fillStyle = COLORS.muted;
      ctx.font = `800 ${Math.round(size * 0.85)}px ${FONT}`;
      ctx.fillText(`+${unit.auras.length - shown}`, at + shown * step, midLine);
    }
  }

  // Full health needs no bar: the number says it. It shows once a unit is hurt.
  const max = unit.maxHp || 1;
  if (v.ghost < max - 0.01 || v.hp < max - 0.01 || (shieldMax > 0 && !!state.battle)) {
    // HP bar: eased fill, lingering ghost chunk, hit flash, low-HP pulse.
    const barW = right - tx;
    const barH = Math.max(3, h * 0.08);
    // A shielded unit's HP bar moves up to make room for the shield bar below.
    const barY = y + h * (shieldMax > 0 ? 0.83 : 0.9);
    if (shieldMax > 0) {
      // Shield bar: full width is the whole Barrier, the fill what's left.
      const sh = Math.max(2, h * 0.06);
      const sy = y + h * 0.94;
      ctx.fillStyle = COLORS.hpTrack;
      roundRect(ctx, tx, sy, barW, sh, sh / 2);
      ctx.fill();
      if (shieldNow > 0) {
        ctx.fillStyle = COLORS.shield;
        roundRect(ctx, tx, sy, Math.max(sh, (barW * shieldNow) / shieldMax), sh, sh / 2);
        ctx.fill();
      }
    }
    const r = barH / 2;
    const frac = clamp01(v.hp / max);
    const gfrac = clamp01(v.ghost / max);
    ctx.fillStyle = COLORS.hpTrack;
    roundRect(ctx, tx, barY, barW, barH, r);
    ctx.fill();
    if (gfrac > frac + 0.002) {
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      roundRect(ctx, tx, barY, barW * gfrac, barH, r);
      ctx.fill();
    }
    if (frac > 0) {
      ctx.fillStyle = COLORS.hpFill;
      roundRect(ctx, tx, barY, Math.max(barH, barW * frac), barH, r);
      ctx.fill();
      if (frac < 0.3 && animated) {
        ctx.globalAlpha *= 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time / 130));
        ctx.fillStyle = "#ff4a3a";
        roundRect(ctx, tx, barY, Math.max(barH, barW * frac), barH, r);
        ctx.fill();
        ctx.globalAlpha = alpha * (lifted ? 0.3 : 1) * (waiting ? 0.5 : 1);
      }
      if (v.flash > 0.01) {
        ctx.globalAlpha *= v.flash;
        ctx.fillStyle = "#fff";
        roundRect(ctx, tx, barY, Math.max(barH, barW * frac), barH, r);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

/** Corner radius of a slot's box: round, and no rounder on a tall one. */
const cornerOf = (w: number, h: number) => Math.min(16, Math.min(w, h) * 0.25);

/** A gold coin, as `<Coin/>` draws it (never the emoji: it's silver on iPhones). */
function coin(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = "#f2b92c";
  ctx.fill();
  ctx.lineWidth = Math.max(1, r * 0.2);
  ctx.strokeStyle = "#a86f0c";
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.4);
  ctx.lineTo(x, y + r * 0.4);
  ctx.stroke();
}

/** A sword or a heart with its number, from its left edge; returns the right edge. */
function stat(ctx: CanvasRenderingContext2D, kind: "atk" | "hp", n: number, x: number, y: number, fs: number, color: string = kind === "atk" ? COLORS.atkText : COLORS.hpText): number {
  ctx.fillStyle = color;
  if (kind === "hp") {
    heartPath(ctx, x + fs * 0.45, y - fs * 0.02, fs * 0.42);
    ctx.fill();
  } else {
    // The home screen's sword (ui/icons.tsx), 24 units across.
    ctx.save();
    ctx.translate(x, y - fs * 0.47);
    ctx.scale(fs / 25, fs / 25);
    ctx.beginPath();
    ctx.moveTo(20, 3);
    ctx.lineTo(19, 8);
    ctx.lineTo(10.5, 16.5);
    ctx.lineTo(7.5, 13.5);
    ctx.lineTo(16, 5);
    ctx.closePath();
    ctx.fill();
    ctx.moveTo(5, 13);
    ctx.lineTo(11, 19);
    ctx.moveTo(8, 16);
    ctx.lineTo(3.5, 20.5);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.restore();
  }
  ctx.font = `800 ${Math.round(fs)}px ${FONT}`;
  ctx.textAlign = "left";
  ctx.fillText(`${n}`, x + fs * 1.08, y + fs * 0.09);
  return x + fs * 1.08 + textW(ctx, `${n}`);
}

/** A level badge from its left edge, centred on `y`, coloured by tier. */
function levelChip(ctx: CanvasRenderingContext2D, text: string, level: number, cap: number, x: number, y: number, w: number, h: number, font: string): void {
  const tier = levelTier(level, cap);
  roundRect(ctx, x, y - h / 2, w, h, h * 0.35);
  ctx.fillStyle = tier.fill;
  ctx.fill();
  ctx.fillStyle = tier.ink;
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.fillText(text, x + w / 2, y + h * 0.05);
  ctx.textAlign = "left";
}

/**
 * Where things sit in a half of the middle row (stacked: name, a
 * bigger character, stats, health), shared by drawUnitStacked and unitCenter.
 */
function stackedBox(r: Rect, pad: number) {
  const x = r.x + pad;
  const y = r.y + pad;
  const w = r.w - pad * 2;
  const h = r.h - pad * 2;
  const charTop = y + h * 0.19;
  const charH = Math.min(h * 0.58, 170);
  // drawCharacter's art is about 1.5 × size tall, and about as wide.
  const size = Math.min(charH, w * 0.85) / 1.5;
  return { x, y, w, h, cx: x + w / 2, cy: charTop + h * 0.27, size };
}

/** A front unit in its half of the battle's middle row, facing the other half. */
function drawUnitStacked(
  ctx: CanvasRenderingContext2D,
  state: RenderState,
  unit: Board["slots"][Side][number][number] & object,
  side: Side,
  r: Rect,
  v: UnitVis,
  pad: number,
  time: number,
  animated: boolean,
  reduce: boolean,
): void {
  const FADE_IN = r.fade;
  if (FADE_IN <= 0.01) return;
  const m = stackedBox(r, pad);
  const { x, y, w, h } = m;
  // The opponent is beside it now: right for yours, left for the enemy's.
  const facing = side === "player" ? 1 : -1;
  const t = v.t;
  let dx = 0;
  let dy = 0;
  let bdx = 0;
  let bdy = 0;
  let scale = 1;
  let alpha = FADE_IN;
  switch (v.pose) {
    case "attack": {
      if (reduce) break;
      let f: number;
      if (t < 0.25) f = -0.1 * easeInOutSine(t / 0.25);
      else if (t < 0.45) f = -0.1 + 0.52 * easeOutCubic((t - 0.25) / 0.2);
      else f = 0.42 * (1 - easeInOutSine((t - 0.45) / 0.55));
      // The opponent is right beside it: a small step in, not a charge across.
      bdx = facing * f * w * 0.1;
      break;
    }
    case "dodge":
      if (!reduce) {
        bdx = -facing * pulse(t) * w * 0.08;
        bdy = -pulse(t) * h * 0.06;
      }
      break;
    case "hit":
      if (!reduce) {
        bdx = -facing * 0.01 * w * pulse(t);
        bdy = Math.sin(t * 38) * (1 - t) * h * 0.006;
      }
      break;
    case "dying":
      alpha *= 1 - t * t;
      if (inkSide(side)) break;
      if (!reduce) dx = -facing * 0.08 * w * easeOutCubic(t);
      scale = 1 - 0.15 * t;
      break;
    case "spawn":
      if (!reduce) dy = -(1 - easeOutCubic(t)) * h * 0.4;
      alpha *= clamp01(t * 3);
      scale = 0.6 + 0.4 * easeOutBack(t);
      break;
    case "merge":
      if (!reduce) scale = 1 + 0.12 * pulse(t);
      break;
  }
  const lifted = state.draggingId === unit.id;
  const ccx = x + w / 2;
  const ccy = y + h / 2;
  ctx.save();
  ctx.globalAlpha = alpha * (lifted ? 0.3 : 1);
  ctx.translate(ccx + dx, ccy + dy);
  if (scale !== 1) ctx.scale(scale, scale);
  ctx.translate(-ccx, -ccy);

  if (state.selectedId === unit.id) {
    const p = 0.5 + 0.5 * Math.sin(time / 200);
    roundRect(ctx, x, y, w, h, cornerOf(w, h));
    ctx.lineWidth = Math.max(3, h * 0.04);
    ctx.strokeStyle = COLORS.target;
    ctx.shadowColor = COLORS.target;
    ctx.shadowBlur = glow(8 + 14 * p);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  ctx.save();
  ctx.translate(bdx, bdy);
  // The name and numbers fade as it falls; the ink itself doesn't, it runs into the puddle.
  if (v.pose === "dying" && inkSide(side)) ctx.globalAlpha = FADE_IN;
  applyMove(ctx, v.move, m.cx, m.cy + m.size * 0.71);
  drawCharacter(ctx, {
    key: unit.key,
    side,
    cx: m.cx,
    cy: m.cy,
    size: m.size,
    tall: m.size * STACK_TALL,
    time: v.pose === "idle" && !idleMotion() ? 0 : time,
    pose: v.pose,
    t,
    seed: v.seed,
    merges: unit.merges,
    detail: boardDetail() as Detail,
    mastered: false,
    masteredArt: unit.key !== "squire" && levelOf(unit.merges) >= levelCapOf(state.board),
    wounds: bloodySide(side) && goreDetail() ? clamp01(1 - v.hp / Math.max(1, unit.maxHp)) : 0,
    tint: v.move?.tint,
    sideways: true,
  });
  ctx.restore();

  // Top: the name (shrunk to fit), the level badge in the corner.
  const fs = Math.max(11, Math.min(20, h * 0.11));
  const inset = Math.max(6, h * 0.06);
  const cap = levelCapOf(state.board);
  const badge = levelLabel(levelOf(unit.merges), cap);
  const badgeFont = `800 ${Math.round(fs * 0.86)}px ${FONT}`;
  ctx.font = badgeFont;
  ctx.textBaseline = "middle";
  const bw = textW(ctx, badge) + fs * 0.85;
  const bh = fs * 1.35;
  const topY = y + inset * 0.75 + bh / 2;
  const bx = x + w - bw - inset * 0.8;
  levelChip(ctx, badge, levelOf(unit.merges), cap, bx, topY, bw, bh, badgeFont);
  let name = state.unitName?.(unit) ?? unit.name;
  const room = bx - x - inset * 1.4;
  let nfs = fs;
  ctx.font = `700 ${Math.round(nfs)}px ${FONT}`;
  while (textW(ctx, name) > room && nfs > 10) {
    nfs -= 1;
    ctx.font = `700 ${Math.round(nfs)}px ${FONT}`;
  }
  while (textW(ctx, name) > room && name.length > 2) name = `${name.slice(0, -2)}…`;
  ctx.textAlign = "left";
  // A dark copy behind it, not a blurred shadow: those cost the most on phones.
  ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
  ctx.fillText(name, x + inset + 0.5, topY + fs * 0.07 + 1.5);
  ctx.fillStyle = COLORS.name;
  ctx.fillText(name, x + inset, topY + fs * 0.07);
  // Its class, under the name.
  const cls = UNITS[unit.key]?.archetype;
  if (cls) drawClassMark(ctx, cls, x + inset + fs * 0.62, topY + bh * 1.25, fs * 0.62);

  // Gained for good since the last fight: a green rim and what it was, under the badge.
  const gain = state.gained?.[unit.id];
  if (gain && !lifted) {
    roundRect(ctx, x + 1, y + 1, w - 2, h - 2, cornerOf(w, h));
    ctx.lineWidth = 2;
    ctx.strokeStyle = COLORS.gain;
    ctx.stroke();
    ctx.font = `800 ${Math.round(fs * 0.8)}px ${FONT}`;
    ctx.fillStyle = COLORS.gain;
    ctx.textAlign = "right";
    ctx.fillText(`⬆ ${gain}`, x + w - inset, topY + bh * 1.05);
    ctx.textAlign = "left";
  }

  // Bottom: attack, health and any shield, centred, then the bars once it's hurt.
  const shieldMax = unit.traits?.shield ?? 0;
  const shieldNow = Math.max(0, Math.min(shieldMax, unit.shieldLeft ?? shieldMax));
  const hp = Math.max(0, unit.hp);
  let ss = Math.max(15, Math.min(32, h * 0.155));
  const shieldLabel = shieldMax > 0 ? `🔰${shieldNow}` : "";
  const measure = () => {
    ctx.font = `800 ${Math.round(ss)}px ${FONT}`;
    const n = (v: number) => ss * 1.08 + textW(ctx, `${v}`);
    return n(unit.atk) + ss * 0.5 + n(hp) + (shieldLabel ? ss * 0.5 + textW(ctx, shieldLabel) * 0.8 : 0);
  };
  let total = measure();
  while (total > w - inset * 2 && ss > 11) {
    ss -= 1;
    total = measure();
  }
  const barred = !!state.battle || v.hp < unit.maxHp - 0.01;
  const statY = y + h * (barred ? 0.8 : 0.845);
  const statsX = x + (w - total) / 2;
  stat(ctx, "hp", hp, stat(ctx, "atk", unit.atk, statsX + 0.5, statY + 1.5, ss, "rgba(0, 0, 0, 0.45)") + ss * 0.5, statY + 1.5, ss, "rgba(0, 0, 0, 0.45)");
  let sx = stat(ctx, "atk", unit.atk, statsX, statY, ss) + ss * 0.5;
  sx = stat(ctx, "hp", hp, sx, statY, ss) + ss * 0.5;
  if (shieldLabel) {
    ctx.font = `800 ${Math.round(ss * 0.8)}px ${FONT}`;
    ctx.fillStyle = shieldNow > 0 ? COLORS.shield : COLORS.shieldSpent;
    ctx.fillText(shieldLabel, sx, statY);
  }
  if (!barred) {
    ctx.restore();
    return;
  }

  const barX = x + w * 0.08;
  const barW = w * 0.84;
  const barH = Math.max(4, h * 0.04);
  const barY = y + h * (shieldMax > 0 ? 0.885 : 0.91);
  if (shieldMax > 0) {
    const sh = Math.max(3, h * 0.03);
    const shy = y + h * 0.945;
    ctx.fillStyle = COLORS.hpTrack;
    roundRect(ctx, barX, shy, barW, sh, sh / 2);
    ctx.fill();
    if (shieldNow > 0) {
      ctx.fillStyle = COLORS.shield;
      roundRect(ctx, barX, shy, Math.max(sh, (barW * shieldNow) / shieldMax), sh, sh / 2);
      ctx.fill();
    }
  }
  const rr = barH / 2;
  const max = unit.maxHp || 1;
  const frac = clamp01(v.hp / max);
  const gfrac = clamp01(v.ghost / max);
  ctx.fillStyle = COLORS.hpTrack;
  roundRect(ctx, barX, barY, barW, barH, rr);
  ctx.fill();
  if (gfrac > frac + 0.002) {
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    roundRect(ctx, barX, barY, barW * gfrac, barH, rr);
    ctx.fill();
  }
  if (frac > 0) {
    ctx.fillStyle = COLORS.hpFill;
    roundRect(ctx, barX, barY, Math.max(barH, barW * frac), barH, rr);
    ctx.fill();
    if (frac < 0.3 && animated) {
      ctx.globalAlpha *= 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time / 130));
      ctx.fillStyle = "#ff4a3a";
      roundRect(ctx, barX, barY, Math.max(barH, barW * frac), barH, rr);
      ctx.fill();
      ctx.globalAlpha = alpha * (lifted ? 0.3 : 1);
    }
    if (v.flash > 0.01) {
      ctx.globalAlpha *= v.flash;
      ctx.fillStyle = "#fff";
      roundRect(ctx, barX, barY, Math.max(barH, barW * frac), barH, rr);
      ctx.fill();
    }
  }
  ctx.restore();
}
