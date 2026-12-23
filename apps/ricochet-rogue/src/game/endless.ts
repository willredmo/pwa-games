// Endless mode: the classic descent on a 7-wide square grid. After every shot
// the bricks drop one row and a new row arrives; numbers grow with the turn.
// A brick reaching the last row ends the game. Every 10 turns: pick a reward.

import { BOARD, type Vec, rng } from "./geom";
import { type Kind, type Loadout, type Perks, type Reward, KIND_ORDER, emptyLoadout, rollRewards } from "./content";
import { PAPER } from "./stages";
import { type Brick, Sim, makeBrick } from "./engine";

export const COLS = 7;
export const ROWS = 11;
export const CELL = BOARD.w / COLS;
const TOP = 4;
const INSET = 2.6;

type Shape = "sq" | "t0" | "t1" | "t2" | "t3";
interface SavedBrick { row: number; col: number; hp: number; max: number; shape: Shape; burn: number }
interface SavedPick { row: number; col: number; kind: "plus" | "coin" }

export interface EndlessState {
  v: 1;
  seed: number;
  turn: number;
  coins: number;
  loadout: Loadout;
  order: Kind[];
  perks: Perks;
  bricks: SavedBrick[];
  picks: SavedPick[];
  launcherX: number;
  rewards: Reward[];
  over: boolean;
}

const ROW_COLORS = [PAPER.red, PAPER.orange, PAPER.gold, PAPER.teal, PAPER.blue, PAPER.plum, PAPER.pink];

export function newEndless(seed = (Math.random() * 2 ** 31) | 0): EndlessState {
  const loadout = emptyLoadout();
  loadout.basic = 1;
  const s: EndlessState = { v: 1, seed, turn: 1, coins: 0, loadout, order: KIND_ORDER.slice(), perks: {}, bricks: [], picks: [], launcherX: BOARD.w / 2, rewards: [], over: false };
  addRow(s);
  return s;
}

const cellXY = (row: number, col: number): Vec => [col * CELL, TOP + row * CELL];

function shapePts(row: number, col: number, shape: Shape): Vec[] {
  const [x, y] = cellXY(row, col), a = INSET, b = CELL - INSET;
  const c: Vec[] = [[x + a, y + a], [x + b, y + a], [x + b, y + b], [x + a, y + b]];
  if (shape === "sq") return c;
  const drop = +shape[1];
  return c.filter((_, i) => i !== drop);
}

function colorFor(hp: number, turn: number): string {
  const t = Math.min(0.999, hp / Math.max(1, turn * 2));
  return ROW_COLORS[Math.floor(t * ROW_COLORS.length)];
}

function addRow(s: EndlessState): void {
  const R = rng(s.seed + s.turn * 7349);
  const want = Math.min(6, 2 + Math.floor(R() * 3) + (s.turn > 15 ? 1 : 0) + (s.turn > 40 ? 1 : 0));
  const cols = [0, 1, 2, 3, 4, 5, 6].sort(() => R() - 0.5);
  const used = cols.slice(0, want);
  for (const col of used) {
    const hp = s.turn >= 8 && R() < 0.25 ? s.turn * 2 : s.turn;
    const shape: Shape = s.turn > 4 && R() < 0.14 ? (["t0", "t1", "t2", "t3"] as Shape[])[Math.floor(R() * 4)] : "sq";
    s.bricks.push({ row: 0, col, hp, max: hp, shape, burn: 0 });
  }
  const free = cols.slice(want);
  if (free.length) s.picks.push({ row: 0, col: free[0], kind: "plus" });
  if (free.length > 1 && R() < 0.35) s.picks.push({ row: 0, col: free[1], kind: "coin" });
}

export function buildEndless(s: EndlessState): Sim {
  const t = s.turn;
  const sim = new Sim({ perks: s.perks, seed: s.seed + t * 17, tntDmg: t, bombDmg: Math.max(4, Math.ceil(t * 0.5)), emberDmg: Math.max(2, Math.ceil(t * 0.2)) });
  s.bricks.forEach((b, i) => {
    const brick = makeBrick(i, shapePts(b.row, b.col, b.shape), b.max, colorFor(b.max, t));
    brick.hp = b.hp;
    brick.burn = b.burn;
    brick.row = b.row;
    brick.col = b.col;
    sim.bricks.push(brick);
  });
  sim.pickups = s.picks.map((p, i) => {
    const [x, y] = cellXY(p.row, p.col);
    return { id: i, x: x + CELL / 2, y: y + CELL / 2, kind: p.kind, taken: false, row: p.row, col: p.col };
  });
  sim.launcherX = s.launcherX;
  return sim;
}

/** After a shot: drop everything one row, add a new row. Returns the bricks that moved (for animation). */
export function endTurn(s: EndlessState, sim: Sim): { gameOver: boolean; reward: boolean; plus: number; coins: number } {
  sim.burnTick();
  const plus = sim.stats.plus, coins = sim.stats.coins * 2 + Math.floor((sim.stats.broken / 4) * (s.perks.salvage ?? 0));
  s.loadout.basic += plus;
  s.coins += coins;
  s.launcherX = sim.launcherX;
  s.bricks = sim.bricks.filter((b) => b.alive).map((b) => ({ row: b.row! + 1, col: b.col!, hp: b.hp, max: b.max, shape: shapeOf(b), burn: b.burn }));
  s.picks = sim.pickups.filter((p) => !p.taken && p.row! + 1 < ROWS - 1).map((p) => ({ row: p.row! + 1, col: p.col!, kind: p.kind }));
  s.turn++;
  const gameOver = s.bricks.some((b) => b.row >= ROWS - 1);
  if (gameOver) { s.over = true; return { gameOver, reward: false, plus, coins }; }
  addRow(s);
  const reward = (s.turn - 1) % 10 === 0;
  if (reward) s.rewards = rollRewards(s.perks, rng(s.seed + s.turn * 31), "endless");
  return { gameOver, reward, plus, coins };
}

function shapeOf(b: Brick): Shape {
  if (b.pts.length === 4) return "sq";
  // which corner is missing: compare against the cell's corners
  const [x, y] = cellXY(b.row!, b.col!), a = INSET, c = CELL - INSET;
  const corners: Vec[] = [[x + a, y + a], [x + c, y + a], [x + c, y + c], [x + a, y + c]];
  const missing = corners.findIndex(([cx, cy]) => !b.pts.some(([px, py]) => Math.abs(px - cx) < 0.5 && Math.abs(py - cy) < 0.5));
  return `t${Math.max(0, missing)}` as Shape;
}

/** The row a brick in danger sits on (one row before the end). */
export const DANGER_ROW = ROWS - 2;
export const rowY = (row: number) => TOP + row * CELL;
