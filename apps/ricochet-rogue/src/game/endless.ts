// Endless mode: the classic descent on a 7-wide grid. After every shot the
// bricks drop one row and a new row arrives; numbers grow with the turn. A
// brick reaching the last row ends the game. Every 10 turns: a reward (every
// 50: a boss relic). Every 25 turns: a gold boss row. From turn 30, special
// bricks join. Styles (Workshop unlocks): classic, triangles, hex, speed.

import { BOARD, type Vec, ngon, rng } from "./geom";
import { type Kind, type Loadout, type Perks, type Pool, type Reward, KIND_ORDER, emptyLoadout, rollRewards } from "./content";
import { type BrickType, PAPER } from "./stages";
import { type Brick, Sim, buildVolley, makeBrick } from "./engine";
import { SPECIAL_COLORS } from "./run";

export const COLS = 7;
export const ROWS = 11;
export const CELL = BOARD.w / COLS;
const TOP = 4;
const INSET = 2.6;

type Shape = "sq" | "t0" | "t1" | "t2" | "t3" | "hex" | "wide";
export type Style = "classic" | "tri" | "hex" | "speed";
interface SavedBrick { row: number; col: number; hp: number; max: number; shape: Shape; burn: number; type?: BrickType; lit?: number; ghostOn?: boolean }
interface SavedPick { row: number; col: number; kind: "plus" | "coin" }

export interface EndlessState {
  v: 2;
  seed: number;
  style: Style;
  turn: number;
  coins: number;
  loadout: Loadout;
  order: Kind[];
  perks: Perks;
  upgrades: Kind[];
  pool: Pool;
  bricks: SavedBrick[];
  picks: SavedPick[];
  launcherX: number;
  rewards: Reward[];
  bossReward: boolean;
  over: boolean;
  stats: { broken: number; maxChain: number; bossRows: number };
}

const ROW_COLORS = [PAPER.red, PAPER.orange, PAPER.gold, PAPER.teal, PAPER.blue, PAPER.plum, PAPER.pink];

export function newEndless(pool: Pool, style: Style = "classic", seed = (Math.random() * 2 ** 31) | 0): EndlessState {
  const loadout = emptyLoadout();
  loadout.basic = 1;
  const s: EndlessState = {
    v: 2, seed, style, turn: 1, coins: 0, loadout, order: KIND_ORDER.slice(), perks: {}, upgrades: [], pool, bricks: [], picks: [], launcherX: BOARD.w / 2,
    rewards: [], bossReward: false, over: false, stats: { broken: 0, maxChain: 0, bossRows: 0 },
  };
  addRow(s);
  return s;
}

const hexRow = (s: EndlessState, row: number) => s.style === "hex" && row % 2 === 1;
const colsIn = (s: EndlessState, row: number) => (hexRow(s, row) ? COLS - 1 : COLS);
function cellXY(s: EndlessState, row: number, col: number): Vec {
  return [col * CELL + (hexRow(s, row) ? CELL / 2 : 0), TOP + row * CELL];
}

function shapePts(s: EndlessState, row: number, col: number, shape: Shape): Vec[] {
  const [x, y] = cellXY(s, row, col), a = INSET, b = CELL - INSET;
  if (shape === "hex") return ngon(x + CELL / 2, y + CELL / 2, CELL / 2 - 1.5, 6, Math.PI / 6);
  if (shape === "wide") return [[x + a, y + a], [x + CELL * 3 - a, y + a], [x + CELL * 3 - a, y + b], [x + a, y + b]];
  const c: Vec[] = [[x + a, y + a], [x + b, y + a], [x + b, y + b], [x + a, y + b]];
  if (shape === "sq") return c;
  const drop = +shape[1];
  return c.filter((_, i) => i !== drop);
}

function colorFor(hp: number, turn: number): string {
  const t = Math.min(0.999, hp / Math.max(1, turn * 2));
  return ROW_COLORS[Math.floor(t * ROW_COLORS.length)];
}

const END_SPECIALS: BrickType[] = ["arm", "tnt", "regen", "foil", "ghost", "mirror"];

function addRow(s: EndlessState): void {
  const R = rng(s.seed + s.turn * 7349);
  const n = colsIn(s, 0);
  if (s.turn % 25 === 0) {
    const col = Math.floor(R() * (COLS - 2));
    const hp = s.turn * 5;
    s.bricks.push({ row: 0, col, hp, max: hp, shape: "wide", burn: 0, type: "gold" });
    return;
  }
  const want = Math.min(n - 1, 2 + Math.floor(R() * 3) + (s.turn > 15 ? 1 : 0) + (s.turn > 40 ? 1 : 0));
  const cols = Array.from({ length: n }, (_, i) => i).sort(() => R() - 0.5);
  for (const col of cols.slice(0, want)) {
    const hp = s.turn >= 8 && R() < 0.25 ? s.turn * 2 : s.turn;
    const triP = s.style === "tri" ? 0.7 : s.turn > 4 ? 0.14 : 0;
    const shape: Shape = s.style === "hex" ? "hex" : R() < triP ? (["t0", "t1", "t2", "t3"] as Shape[])[Math.floor(R() * 4)] : "sq";
    const type = s.turn >= 30 && R() < Math.min(0.35, 0.1 + (s.turn - 30) * 0.004) ? END_SPECIALS[Math.floor(R() * END_SPECIALS.length)] : undefined;
    s.bricks.push({ row: 0, col, hp, max: hp, shape, burn: 0, type, ghostOn: true });
  }
  const free = cols.slice(want);
  if (free.length) s.picks.push({ row: 0, col: free[0], kind: "plus" });
  if (free.length > 1 && R() < 0.35) s.picks.push({ row: 0, col: free[1], kind: "coin" });
}

export function buildEndless(s: EndlessState): Sim {
  const t = s.turn;
  const sim = new Sim({ perks: s.perks, upgrades: s.upgrades, seed: s.seed + t * 17, tntDmg: t, bombDmg: Math.max(4, Math.ceil(t * 0.5)), emberDmg: Math.max(2, Math.ceil(t * 0.2)) });
  s.bricks.forEach((b, i) => {
    const color = b.type === "gold" ? PAPER.gold : (b.type && SPECIAL_COLORS[b.type]) ?? colorFor(b.max, t);
    const brick = makeBrick(i, shapePts(s, b.row, b.col, b.shape), b.max, color, b.type);
    brick.hp = b.hp;
    brick.burn = b.burn;
    brick.lit = b.lit ?? 0;
    brick.ghostOn = b.ghostOn ?? true;
    brick.row = b.row;
    brick.col = b.col;
    brick.role = b.shape;
    if (b.type === "foil") brick.shield = [0, 1];
    if (b.type === "gold") brick.core = true;
    sim.bricks.push(brick);
  });
  sim.pickups = s.picks.map((p, i) => {
    const [x, y] = cellXY(s, p.row, p.col);
    return { id: i, x: x + CELL / 2, y: y + CELL / 2, kind: p.kind, taken: false, row: p.row, col: p.col };
  });
  sim.launcherX = s.launcherX;
  return sim;
}

export const endlessVolley = (s: EndlessState) => buildVolley(s.loadout, s.order, s.perks, s.upgrades);

export interface TurnResult { gameOver: boolean; reward: boolean; plus: number; coins: number; broken: number; bossRow: boolean }

/** After a shot (or when the speed timer runs out): drop everything a row, add a new row. */
export function endTurn(s: EndlessState, sim: Sim, shot = true): TurnResult {
  let broken = 0, plus = 0, coins = 0, bossRow = false;
  if (shot) {
    sim.afterShot();
    broken = sim.stats.broken;
    bossRow = sim.bricks.some((b) => b.type === "gold" && !b.alive);
    if (bossRow) s.stats.bossRows++;
    plus = sim.stats.plus * (s.perks.wideMouth ? 2 : 1);
    coins = sim.stats.coins * 2 * (s.perks.luckyCoin ? 2 : 1) + Math.floor((broken / 4) * (s.perks.salvage ?? 0));
    s.loadout.basic += plus;
    s.coins += coins;
    s.launcherX = sim.launcherX;
    s.stats.broken += broken;
    s.stats.maxChain = Math.max(s.stats.maxChain, broken);
  }
  const shift = (b: Brick) => (s.style === "hex" ? b.col! : b.col!);
  s.bricks = sim.bricks.filter((b) => b.alive && b.row != null).map((b) => ({
    row: b.row! + 1, col: shift(b), hp: b.hp, max: b.max, shape: (b.role as Shape) ?? "sq", burn: b.burn, type: b.type, lit: b.lit, ghostOn: b.ghostOn,
  }));
  s.picks = sim.pickups.filter((p) => !p.taken && p.row! + 1 < ROWS - 1).map((p) => ({ row: p.row! + 1, col: p.col!, kind: p.kind as "plus" | "coin" }));
  // hex: a row changes parity when it drops, so clamp columns that fall off the short rows
  if (s.style === "hex") for (const b of s.bricks) b.col = Math.min(b.col, colsIn(s, b.row) - 1);
  if (s.style === "hex") for (const p of s.picks) p.col = Math.min(p.col, colsIn(s, p.row) - 1);
  s.turn++;
  const gameOver = s.bricks.some((b) => b.row >= ROWS - 1);
  if (gameOver) { s.over = true; return { gameOver, reward: false, plus, coins, broken, bossRow }; }
  addRow(s);
  const reward = (s.turn - 1) % 10 === 0;
  if (reward) {
    s.bossReward = (s.turn - 1) % 50 === 0;
    s.rewards = rollRewards(s.perks, rng(s.seed + s.turn * 31), s.pool, { mode: "endless", boss: s.bossReward, upgrades: s.upgrades, owned: s.loadout });
    if (!s.rewards.length) s.rewards = rollRewards(s.perks, rng(s.seed + s.turn * 31), s.pool, { mode: "endless" });
  }
  return { gameOver, reward, plus, coins, broken, bossRow };
}

/** The row a brick in danger sits on (one row before the end). */
export const DANGER_ROW = ROWS - 2;
export const rowY = (row: number) => TOP + row * CELL;
