import { DEALS } from "./deals";
import { pictureFor, type Picture } from "./levels";

// Rules and simulation. Everything is in "world" units: a fixed 400 × 540 field
// that the renderer scales to the screen, so ants keep their place on resize.
//
// The picture is a grid of blocks. Colonies (tiles) wait in a queue of columns;
// tapping the front tile of a column moves it to a free dock slot. A docked
// colony sends its ants out one at a time, each to a block of its colour that is
// within reach (it can walk right up to it), so pictures are eaten
// from the outside in. An ant carries its block back to the hole. A colony
// leaves the dock once every ant has set off (linked ones leave together). If
// the dock is full and no docked colony can reach a block of its colour, the
// player is stuck.

export const WORLD_W = 400;
export const WORLD_H = 540;
export const COLUMNS = 4;
const ANT_SPEED = 120; // world units per second
const RELEASE_GAP = 0.26; // seconds between ants leaving one colony
const BOARD_TOP = 22;
const BOARD_MAX_W = 352;
const BOARD_MAX_H = 330;

export interface Tile {
  id: number;
  color: number;
  count: number;
  /** Id of the colony this one is linked to: both are picked together. */
  link?: number;
  /** Colour stays hidden (grey) until the tile reaches the front row. */
  hidden?: boolean;
}

export const DIFFICULTIES = [
  { id: "easy", name: "Easy" },
  { id: "medium", name: "Medium" },
  { id: "hard", name: "Hard" },
  { id: "expert", name: "Expert" },
] as const;
export type Difficulty = (typeof DIFFICULTIES)[number]["id"];

export interface Slot {
  tile: Tile;
  /** Ants still to send. */
  left: number;
  cool: number;
  /** Game time it docked, for the pop-in. */
  born: number;
  /** Game time its last ant set off. */
  lastOut: number;
  /** How far its doors are open, 0–1. */
  door: number;
}

export interface Pt {
  x: number;
  y: number;
}

export interface Ant {
  color: number;
  x: number;
  y: number;
  /** Direction it faces; it turns in place at corners. */
  heading: number;
  path: Pt[];
  /** Cell it is fetching; -1 once it carries the block. */
  cell: number;
  carrying: boolean;
  /** Seconds left standing at its block while picking it up. */
  wait: number;
  back: Pt[];
  /** Random phase for leg wiggle. */
  seed: number;
  /** Own pace, around 1. */
  pace: number;
  /** How far it's wandering off the line, 0–1: none at doors, blocks and the hole. */
  stray: number;
}

export interface Layout {
  cell: number;
  bx: number;
  by: number;
  bw: number;
  bh: number;
  hole: Pt;
  dockY: number;
  slotSize: number;
  slotX: number[];
}

export type Phase = "playing" | "won" | "stuck";

export interface Game {
  levelIndex: number;
  difficulty: Difficulty;
  pic: Picture;
  cells: Int16Array;
  reserved: Uint8Array;
  /** See `openCells`. */
  open: Uint8Array;
  remaining: number;
  columns: Tile[][];
  slots: (Slot | null)[];
  ants: Ant[];
  phase: Phase;
  time: number;
  layout: Layout;
  /** Ants that reached the hole since the renderer last looked (for haptics). */
  homeEvents: number;
  /** Game time the last cube dropped in the hole. */
  lastHome: number;
}

export function layoutFor(pic: Picture, slotCount: number): Layout {
  const cell = Math.min(BOARD_MAX_W / pic.w, BOARD_MAX_H / pic.h, 24);
  const bw = cell * pic.w;
  const bh = cell * pic.h;
  const bx = (WORLD_W - bw) / 2;
  const by = BOARD_TOP + (BOARD_MAX_H - bh) / 2;
  const boardBottom = BOARD_TOP + BOARD_MAX_H;
  const hole = { x: WORLD_W / 2, y: boardBottom + 62 };
  const gap = slotCount > 5 ? 8 : 10;
  const slotSize = Math.min(60, (WORLD_W - 40 - gap * (slotCount - 1)) / slotCount);
  const total = slotSize * slotCount + gap * (slotCount - 1);
  const x0 = (WORLD_W - total) / 2;
  const slotX = Array.from({ length: slotCount }, (_, i) => x0 + i * (slotSize + gap));
  return { cell, bx, by, bw, bh, hole, dockY: WORLD_H - slotSize - 14, slotSize, slotX };
}

let idCounter = 1;

/**
 * Deals are written "<dock slots>;columns|of|tiles", front tile first, each tile as
 * <colour in base 36><count>, then "h" if its colour starts hidden and "L<n>"
 * if it's linked to the other tile with the same n.
 */
export function readDeal(text: string): Tile[][] {
  const links = new Map<string, Tile>();
  return text.slice(2).split("|").map((col) =>
    col.split(",").filter(Boolean).map((t) => {
      const [, color, count, hidden, link] = /^(.)(\d+)(h?)(?:L(\d+))?$/.exec(t)!;
      const tile: Tile = { id: idCounter++, color: parseInt(color, 36), count: Number(count) };
      if (hidden) tile.hidden = true;
      if (link) {
        const other = links.get(link);
        if (other) {
          other.link = tile.id;
          tile.link = other.id;
        } else links.set(link, tile);
      }
      return tile;
    }),
  );
}

/**
 * A level's puzzle. Deals are fixed (src/deals.ts, made by `pnpm deals`): each
 * was built from a full solution, so every one can be won, and trying again
 * gives the same puzzle.
 */
export function newGame(levelIndex: number, difficulty: Difficulty, deal = DEALS[levelIndex][difficulty]): Game {
  const pic = pictureFor(levelIndex);
  const slots = Number(deal[0]);
  return {
    levelIndex,
    difficulty,
    pic,
    cells: Int16Array.from(pic.cells),
    reserved: new Uint8Array(pic.cells.length),
    open: openCells(pic),
    remaining: pic.cells.filter((c) => c >= 0).length,
    columns: readDeal(deal),
    slots: new Array(slots).fill(null),
    ants: [],
    phase: "playing",
    time: 0,
    layout: layoutFor(pic, slots),
    homeEvents: 0,
    lastHome: -1,
  };
}

export function cellCenter(g: Game, i: number): Pt {
  const { cell, bx, by } = g.layout;
  return { x: bx + (i % g.pic.w + 0.5) * cell, y: by + (Math.floor(i / g.pic.w) + 0.5) * cell };
}

// Ants move on the grid only: never diagonally. They walk a ring of cells just
// outside the picture (the board's edge), then in along cleared cells to their
// block, and back out the same way. Pathing is a BFS over an extended grid,
// (w+2)×(h+2), whose outer ring is always walkable and whose inner cells are
// walkable once cleared.

interface Route {
  cell: number;
  /** Waypoints from the slot to the block (corners only). */
  out: Pt[];
  /** Waypoints from the block to the hole. */
  back: Pt[];
}

function extCenter(g: Game, r: number, c: number): Pt {
  const { cell, bx, by } = g.layout;
  return { x: bx + (c + 0.5) * cell, y: by + (r + 0.5) * cell };
}

/** Keep only the points where the direction changes. */
function corners(pts: Pt[]): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = out[out.length - 1];
    const b = pts[i];
    const c = pts[i + 1];
    if (a && c) {
      const straight = (Math.abs(a.x - b.x) < 0.01 && Math.abs(b.x - c.x) < 0.01) || (Math.abs(a.y - b.y) < 0.01 && Math.abs(b.y - c.y) < 0.01);
      if (straight) continue;
    }
    out.push(b);
  }
  return out;
}

/** Half-width ants keep clear of the hole when they set off from below it. */
const HOLE_CLEAR = 42;
/** How far inside its box an ant starts, so it walks out through the doors. */
const INSIDE = 18;
/** Seconds the doors stay open behind an ant. A box leaves once they've shut. */
const DOOR_HOLD = 0.22;
const DOOR_SHUT = 0.2;

/** Where the next ant from slot i heads up the board: its own column, or beside the hole. */
function exitFrom(g: Game, i: number): { fromX: number; upX: number } {
  const { layout } = g;
  const fromX = layout.slotX[i] + layout.slotSize / 2;
  // The middle slot of five sits right below the hole: step aside first,
  // alternating sides.
  const blocked = Math.abs(fromX - layout.hole.x) < HOLE_CLEAR - 8;
  const side = (g.slots[i]?.left ?? 0) % 2 ? 1 : -1;
  return { fromX, upX: blocked ? layout.hole.x + side * HOLE_CLEAR : fromX };
}

/** Cleared or empty cells an ant can walk to from outside the picture. */
export function openCells(pic: Picture): Uint8Array {
  const { w, h, cells } = pic;
  const open = new Uint8Array(cells.length);
  for (let i = 0; i < cells.length; i++) {
    const r = Math.floor(i / w), c = i % w;
    if (cells[i] < 0 && (r === 0 || c === 0 || r === h - 1 || c === w - 1)) flood(cells, open, w, h, i);
  }
  return open;
}

function flood(cells: ArrayLike<number>, open: Uint8Array, w: number, h: number, from: number) {
  if (open[from]) return;
  open[from] = 1;
  const todo = [from];
  while (todo.length) {
    const i = todo.pop()!;
    const c = i % w;
    for (const n of [i - w, i + w, c > 0 ? i - 1 : -1, c < w - 1 ? i + 1 : -1]) {
      if (n < 0 || n >= w * h || open[n] || cells[n] >= 0) continue;
      open[n] = 1;
      todo.push(n);
    }
  }
}

/** Take a block away. Any pocket it was closing off becomes walkable too. */
export function clearCell(g: Game, i: number) {
  g.cells[i] = -1;
  g.remaining--;
  if (reachable(g, i)) flood(g.cells, g.open, g.pic.w, g.pic.h, i);
}

/** True if an ant can stand next to cell i. */
function reachable(g: Game, i: number): boolean {
  const { w, h } = g.pic;
  const c = i % w;
  return i < w || i >= w * (h - 1) || c === 0 || c === w - 1 || !!(g.open[i - w] || g.open[i + w] || g.open[i - 1] || g.open[i + 1]);
}

/**
 * The block the next ant from slot i would fetch, or -1: any block of its
 * colour it can walk up to. The outermost layer goes first, so ants walk up
 * the sides and take the corners before digging in; then the nearest.
 */
export function chooseCell(g: Game, i: number): number {
  const { w, h } = g.pic;
  const { cell, bx } = g.layout;
  const { cells, reserved } = g;
  const color = g.slots[i]!.tile.color;
  const start = Math.round((exitFrom(g, i).upX - bx) / cell - 0.5);
  let best = -1, bestScore = Infinity;
  for (let k = 0; k < cells.length; k++) {
    if (cells[k] !== color || reserved[k]) continue;
    const r = Math.floor(k / w), c = k % w;
    const score = Math.min(r, c, h - 1 - r, w - 1 - c) * 1000 + Math.abs(c - start) + h - r;
    if (score < bestScore && reachable(g, k)) {
      bestScore = score;
      best = k;
    }
  }
  return best;
}

/** The walk to slot i's next block and back, shortest way through cleared cells. */
function findRoute(g: Game, i: number): Route | null {
  const best = chooseCell(g, i);
  if (best < 0) return null;
  const { w, h } = g.pic;
  const W = w + 2;
  const H = h + 2;
  const { cell, bx, hole, dockY } = g.layout;
  const { fromX, upX } = exitFrom(g, i);
  const startC = Math.max(-1, Math.min(w, Math.round((upX - bx) / cell - 0.5)));
  const start = (h + 1) * W + (startC + 1);
  const goal = (Math.floor(best / w) + 1) * W + (best % w) + 1;
  const prev = new Int32Array(W * H).fill(-2);
  prev[start] = -1;
  const queue = [start];
  let bestFrom = -1;
  for (let q = 0; q < queue.length && bestFrom < 0; q++) {
    const node = queue[q];
    const er = Math.floor(node / W);
    const ec = node % W;
    for (let k = 0; k < 4; k++) {
      const nr = er + (k === 0 ? -1 : k === 1 ? 1 : 0), nc = ec + (k === 2 ? -1 : k === 3 ? 1 : 0);
      if (nr < 0 || nc < 0 || nr >= H || nc >= W) continue;
      const n = nr * W + nc;
      if (n === goal) {
        bestFrom = node;
        break;
      }
      const open = nr === 0 || nc === 0 || nr === H - 1 || nc === W - 1 || g.cells[(nr - 1) * w + nc - 1] < 0;
      if (!open || prev[n] !== -2) continue;
      prev[n] = node;
      queue.push(n);
    }
  }
  if (bestFrom < 0) return null;
  const chain: Pt[] = [];
  for (let k = bestFrom; k >= 0; k = prev[k]) chain.push(extCenter(g, Math.floor(k / W) - 1, (k % W) - 1));
  chain.reverse();
  const target = extCenter(g, Math.floor(best / w), best % w);
  const ringY = chain[0].y;
  const aside = upX !== fromX ? [{ x: fromX, y: dockY - 20 }, { x: upX, y: dockY - 20 }] : [];
  const out = corners([{ x: fromX, y: dockY + INSIDE }, ...aside, { x: upX, y: ringY }, ...chain, target]).slice(1);
  const back = corners([target, ...chain.slice().reverse(), { x: hole.x, y: ringY }, { ...hole }]).slice(1);
  return { cell: best, out, back };
}

export function slotCount(g: Game): number {
  return g.slots.length;
}

export interface PickStep {
  col: number;
  tile: Tile;
}

/**
 * What tapping a column's front tile would move: the tile, plus its linked
 * partner (which must also be at the front of its column). Null if it can't
 * go: nothing there, the partner isn't at the front, or the dock lacks room.
 */
export function pickPlan(g: Game, col: number): PickStep[] | null {
  if (g.phase !== "playing") return null;
  const tile = g.columns[col]?.[0];
  if (!tile) return null;
  const free = g.slots.filter((s) => !s).length;
  if (tile.link === undefined) return free >= 1 ? [{ col, tile }] : null;
  const pc = g.columns.findIndex((c) => c[0]?.id === tile.link);
  if (pc < 0 || free < 2) return null;
  return [{ col, tile }, { col: pc, tile: g.columns[pc][0] }];
}

/** Free slots for a plan's tiles. A linked pair goes side by side if it can, in queue order. */
function freeSlots(g: Game, plan: PickStep[]): number[] {
  const free = g.slots.flatMap((s, i) => (s ? [] : [i]));
  if (plan.length < 2) return [free[0]];
  const a = free.find((i) => free.includes(i + 1));
  const pair = a === undefined ? [free[0], free[1]] : [a, a + 1];
  return plan[0].col < plan[1].col ? pair : pair.reverse();
}

/** Slot index of the colony linked to the one in slot i, or -1. */
export function partnerSlot(g: Game, i: number): number {
  const link = g.slots[i]?.tile.link;
  return link === undefined ? -1 : g.slots.findIndex((s) => s?.tile.id === link);
}

/**
 * Tap the front tile of a column. Moves it (and a linked partner) into free
 * dock slots and returns the slot each went to, in `pickPlan` order; empty if
 * it couldn't go. `arriveIn` (game seconds) delays each slot showing its tile
 * and its ants leaving, while the tile flies down from the queue.
 */
export function pickColumn(g: Game, col: number, arriveIn = 0): number[] {
  const plan = pickPlan(g, col);
  if (!plan) return [];
  const into = freeSlots(g, plan);
  plan.forEach(({ col: c, tile }, k) => {
    g.columns[c].shift();
    g.slots[into[k]] = { tile, left: tile.count, cool: arriveIn + 0.15, born: g.time + arriveIn, lastOut: -1, door: 0 };
  });
  return into;
}

/** Seconds an ant stands at its block picking it up. */
export const PICKUP_TIME = 0.3;
const TURN_RATE = 16; // radians per second: a 90° corner takes ~0.1 s

/**
 * Walk the ant along its path for dt seconds. At every corner it stops and
 * rotates in place to face the next leg before walking on (and turns right
 * round after picking up its block).
 */
function step(ant: Ant, dt: number): boolean {
  let time = dt;
  while (time > 1e-6 && ant.path.length) {
    const p = ant.path[0];
    const dx = p.x - ant.x;
    const dy = p.y - ant.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.01) {
      ant.path.shift();
      continue;
    }
    const face = Math.atan2(dy, dx);
    const diff = Math.atan2(Math.sin(face - ant.heading), Math.cos(face - ant.heading));
    if (Math.abs(diff) > 0.01) {
      const need = Math.abs(diff) / TURN_RATE;
      if (need > time) {
        ant.heading += Math.sign(diff) * TURN_RATE * time;
        return false;
      }
      time -= need;
    }
    ant.heading = face;
    const speed = ANT_SPEED * ant.pace;
    const reach = d / speed;
    if (reach <= time) {
      ant.x = p.x;
      ant.y = p.y;
      ant.path.shift();
      time -= reach;
    } else {
      ant.x += (dx / d) * speed * time;
      ant.y += (dy / d) * speed * time;
      time = 0;
    }
  }
  return ant.path.length === 0;
}

/** Advance the simulation. Returns true if something the UI shows changed. */
export function update(g: Game, dt: number): boolean {
  if (g.phase !== "playing") return false;
  g.time += dt;
  let changed = false;
  const { layout } = g;

  g.slots.forEach((s, i) => {
    if (!s) return;
    s.cool -= dt;
    while (s.left > 0 && s.cool <= 0) {
      const fromX = layout.slotX[i] + layout.slotSize / 2;
      const route = findRoute(g, i);
      if (!route) {
        s.cool = 0.1;
        break;
      }
      g.reserved[route.cell] = 1;
      g.ants.push({
        color: s.tile.color,
        x: fromX,
        y: layout.dockY + INSIDE,
        heading: -Math.PI / 2,
        path: route.out,
        cell: route.cell,
        carrying: false,
        wait: 0,
        back: route.back,
        seed: Math.random() * 10,
        pace: 0.9 + Math.random() * 0.2,
        stray: 0,
      });
      s.left--;
      s.lastOut = g.time;
      s.cool += RELEASE_GAP;
    }
    const ajar = s.lastOut >= 0 && g.time - s.lastOut < DOOR_HOLD;
    s.door = Math.max(0, Math.min(1, s.door + (ajar ? dt / 0.07 : -dt / DOOR_SHUT)));
  });
  // An empty colony leaves the dock, but a linked one stays (at 0, still
  // taking up its slot) until its partner is empty too; then both go. The
  // doors shut behind the last ant first.
  const done = g.slots.map((s, i) => {
    const p = g.slots[partnerSlot(g, i)];
    return !!s && s.left === 0 && s.door === 0 && (!p || (p.left === 0 && p.door === 0));
  });
  done.forEach((d, i) => {
    if (!d) return;
    g.slots[i] = null;
    changed = true;
  });

  g.ants = g.ants.filter((a) => {
    // Drift back onto the line over the last stretch before a stop.
    const end = a.path.length === 1 ? Math.hypot(a.path[0].x - a.x, a.path[0].y - a.y) / 26 : a.path.length ? 1 : 0;
    const want = Math.min(1, end);
    a.stray += Math.max(-dt * 6, Math.min(dt * 2.5, want - a.stray));
    if (a.wait > 0) {
      // Standing at the block, picking it up.
      a.wait -= dt;
      if (a.wait > 0) return true;
    } else {
      if (!step(a, dt)) return true;
      if (!a.carrying) {
        a.wait = PICKUP_TIME;
        return true;
      }
    }
    if (!a.carrying) {
      clearCell(g, a.cell);
      g.reserved[a.cell] = 0;
      a.carrying = true;
      a.cell = -1;
      a.path = a.back;
      return true;
    }
    g.homeEvents++;
    g.lastHome = g.time;
    return false;
  });

  if (g.remaining === 0 && g.ants.length === 0) {
    g.phase = "won";
    return true;
  }
  if (g.ants.length === 0) {
    // Stuck: nothing out, no docked colony can reach a block, and nothing in
    // the queue can be picked (dock full, or only links without room).
    const canMove =
      g.slots.some((s, i) => s && s.left > 0 && chooseCell(g, i) >= 0) ||
      g.columns.some((_, c) => pickPlan(g, c) !== null);
    if (!canMove) {
      g.phase = "stuck";
      return true;
    }
  }
  return changed;
}
