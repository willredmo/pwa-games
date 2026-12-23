// Run mode: floors of five stages (three fights, a shop, a boss). Each stage is
// a design whose brick numbers are set from the floor, so upgrades are real
// power growth. Limited shots per stage; failing costs a heart and resets it.

import { BOARD, closestOnPoly, rng } from "./geom";
import { type Kind, type Loadout, type Perks, type Reward, KIND_ORDER, emptyLoadout, rollRewards } from "./content";
import { DESIGNS, PAPER, buildDesign, designById } from "./stages";
import { type Brick, Sim, makeBrick } from "./engine";

export type StageKind = "fight" | "shop" | "boss";
export interface StagePlan { kind: StageKind; design: string; mirror: boolean }

export interface RunState {
  v: 1;
  seed: number;
  floor: number;
  stage: number;
  plan: StagePlan[];
  hearts: number;
  maxHearts: number;
  coins: number;
  loadout: Loadout;
  order: Kind[];
  perks: Perks;
  phase: "stage" | "reward" | "shop" | "over";
  /** Mid-stage progress, so closing the app doesn't undo shots. */
  shotsUsed: number;
  hp: number[] | null;
  burn: number[] | null;
  taken: boolean[] | null;
  launcherX: number;
  rewards: Reward[];
  shop: { item: Reward; price: number; sold: boolean }[];
  rerolls: number;
  stats: { broken: number; stages: number; bosses: number };
  /** Used designs, so a floor doesn't repeat recent ones. */
  recent: string[];
}

/** Total brick health of a stage at floor 1, fold 1. Tuned with `pnpm calibrate`: a
 *  best-of-12-aims player clears every design in 3–5 shots on floors 1–4. */
export const STAGE_BASE = 200;
export const BASE_SHOTS = 5;

export function stageTotal(floor: number, stage: number, kind: StageKind): number {
  return Math.round(STAGE_BASE * (1 + 0.65 * (floor - 1) + 0.05 * (floor - 1) ** 2) * (1 + 0.1 * stage) * (kind === "boss" ? 1.3 : 1));
}

export function newRun(seed = (Math.random() * 2 ** 31) | 0): RunState {
  const loadout = emptyLoadout();
  loadout.basic = 10;
  const run: RunState = {
    v: 1, seed, floor: 1, stage: 0, plan: [], hearts: 3, maxHearts: 3, coins: 0, loadout, order: KIND_ORDER.slice(), perks: {},
    phase: "stage", shotsUsed: 0, hp: null, burn: null, taken: null, launcherX: BOARD.w / 2, rewards: [], shop: [], rerolls: 0,
    stats: { broken: 0, stages: 0, bosses: 0 }, recent: [],
  };
  run.plan = planFloor(run);
  return run;
}

function planFloor(run: RunState): StagePlan[] {
  const R = rng(run.seed + run.floor * 7919);
  const maxTier = Math.min(3, run.floor + 1);
  const fights = DESIGNS.filter((d) => d.tier <= maxTier && !run.recent.includes(d.id));
  const pick = (pool: typeof DESIGNS) => pool.splice(Math.floor(R() * pool.length), 1)[0] ?? DESIGNS[0];
  // the first floor eases in: its first fight is always an easy design
  const easy = fights.filter((d) => d.tier === 1);
  const a = run.floor === 1 ? pick(easy) : pick(fights);
  const rest = fights.filter((d) => d !== a);
  const b = pick(rest), c = pick(rest.filter((d) => d !== b));
  const bossPool = DESIGNS.filter((d) => d.boss && ![a, b, c].includes(d) && (run.floor > 1 || d.tier <= 2));
  const boss = pick(bossPool.length ? bossPool : DESIGNS.filter((d) => d.boss));
  const plan: StagePlan[] = [a, b, c].map((d) => ({ kind: "fight", design: d.id, mirror: R() < 0.5 }));
  plan.push({ kind: "shop", design: "", mirror: false });
  plan.push({ kind: "boss", design: boss.id, mirror: R() < 0.5 });
  run.recent = [a.id, b.id, c.id, boss.id];
  return plan;
}

export const shotsFor = (run: RunState) => BASE_SHOTS + (run.perks.thrift ?? 0);
export const currentPlan = (run: RunState) => run.plan[run.stage];

export function volley(loadout: Loadout, order: Kind[]): Kind[] {
  const v: Kind[] = [];
  for (const k of order) for (let i = 0; i < loadout[k]; i++) v.push(k);
  return v;
}

export interface StageInfo { sim: Sim; boss: Brick | null; total: number; name: string }

/** Builds the current stage's board, applying saved mid-stage progress. */
export function buildStage(run: RunState): StageInfo {
  const plan = currentPlan(run);
  const d = designById(plan.design);
  const raw = buildDesign(d, plan.mirror);
  const total = Math.round(stageTotal(run.floor, run.stage, plan.kind) * (d.hp ?? 1));
  const sumV = raw.reduce((s, b) => s + (b.v ?? 0), 0) || 1;
  const avg = total / Math.max(1, raw.filter((b) => b.v != null).length);
  const sim = new Sim({
    perks: run.perks, seed: run.seed + run.floor * 101 + run.stage * 13 + run.shotsUsed,
    tntDmg: Math.max(4, Math.round(avg * 0.8)), bombDmg: Math.max(4, Math.round(avg * 0.45)), emberDmg: Math.max(2, Math.round(avg * 0.15)),
  });
  let boss: Brick | null = null;
  let bossV = -1;
  raw.forEach((b, i) => {
    const wall = b.v == null || b.type === "wall";
    const hp = wall ? Infinity : Math.max(1, Math.round((b.v! * total) / sumV));
    const color = b.type === "arm" ? "#9aa1a6" : b.type === "tnt" ? PAPER.black : d.colors[b.role] ?? PAPER.red;
    const brick = makeBrick(i, b.pts, hp, wall ? "#b9b2a5" : color, wall ? "wall" : b.type);
    if (plan.kind === "boss" && b.type === "gold" && (b.v ?? 0) > bossV) { boss = brick; bossV = b.v ?? 0; }
    sim.bricks.push(brick);
  });
  if (boss) {
    const bb = boss as Brick;
    bb.hp = bb.max = Math.round(bb.max * 2.2);
  }
  sim.pickups = placePickups(sim.bricks, rng(run.seed + run.floor * 31 + run.stage), 2, 2);
  if (run.hp) sim.bricks.forEach((b, i) => { if (b.type !== "wall") { b.hp = run.hp![i] ?? b.hp; b.alive = b.hp > 0; } });
  if (run.burn) sim.bricks.forEach((b, i) => { b.burn = run.burn![i] ?? 0; });
  if (run.taken) sim.pickups.forEach((p, i) => { p.taken = run.taken![i] ?? false; });
  sim.launcherX = run.launcherX;
  return { sim, boss, total, name: d.name };
}

export function placePickups(bricks: Brick[], R: () => number, plus: number, coins: number) {
  const out: { id: number; x: number; y: number; kind: "plus" | "coin"; taken: boolean }[] = [];
  const clear = (x: number, y: number) =>
    bricks.every((b) => x + 20 < b.bb[0] || x - 20 > b.bb[2] || y + 20 < b.bb[1] || y - 20 > b.bb[3] || closestOnPoly(x, y, b.pts).d2 > 18 * 18) &&
    out.every((p) => Math.hypot(p.x - x, p.y - y) > 50);
  for (let n = 0; n < 400 && out.length < plus + coins; n++) {
    const x = 24 + R() * (BOARD.w - 48), y = 30 + R() * 440;
    if (!clear(x, y)) continue;
    out.push({ id: out.length, x, y, kind: out.length < plus ? "plus" : "coin", taken: false });
  }
  return out;
}

export function saveProgress(run: RunState, sim: Sim): void {
  run.hp = sim.bricks.map((b) => (b.type === "wall" ? 1 : b.alive ? b.hp : 0));
  run.burn = sim.bricks.map((b) => b.burn);
  run.taken = sim.pickups.map((p) => p.taken);
  run.launcherX = sim.launcherX;
}

function clearStageProgress(run: RunState): void {
  run.hp = run.burn = run.taken = null;
  run.shotsUsed = 0;
  run.launcherX = BOARD.w / 2;
}

/** Boss heals between shots while it stands. */
export function bossTurn(boss: Brick | null): number {
  if (!boss || !boss.alive) return 0;
  const heal = Math.min(boss.max - boss.hp, Math.round(boss.max * 0.08));
  boss.hp += heal;
  return heal;
}

export interface ClearResult { coins: number; parts: [string, number][] }

export function stageCleared(run: RunState, sim: Sim, kind: StageKind): ClearResult {
  const left = shotsFor(run) - run.shotsUsed;
  const parts: [string, number][] = [["Cleared", 4 + run.floor]];
  if (left > 0) parts.push([`${left} shot${left > 1 ? "s" : ""} to spare`, left * 3]);
  if (kind === "boss") parts.push(["Boss", 10 + run.floor * 2]);
  const coins = parts.reduce((s, [, n]) => s + n, 0);
  run.coins += coins;
  run.stats.stages++;
  if (kind === "boss") run.stats.bosses++;
  run.stats.broken += sim.stats.broken;
  clearStageProgress(run);
  run.phase = "reward";
  run.rerolls = 0;
  run.rewards = rollRewards(run.perks, rng(run.seed + run.floor * 977 + run.stage * 37), "run");
  return { coins, parts };
}

/** Out of shots: lose a heart and restart the stage, or end the run. */
export function stageFailed(run: RunState): "retry" | "over" {
  run.hearts--;
  clearStageProgress(run);
  if (run.hearts <= 0) { run.phase = "over"; return "over"; }
  return "retry";
}

/** Moves on after the reward (or shop): next stage, shop, or next floor. */
export function advance(run: RunState): void {
  run.stage++;
  if (run.stage >= run.plan.length) {
    run.floor++;
    run.stage = 0;
    run.plan = planFloor(run);
  }
  clearStageProgress(run);
  const p = currentPlan(run);
  if (p.kind === "shop") {
    run.phase = "shop";
    const R = rng(run.seed + run.floor * 4241);
    run.shop = rollRewards(run.perks, R, "run", 4).map((item) => ({ item, price: (item.kind === "ball" ? 9 : 15) + run.floor * 3 + Math.floor(R() * 4), sold: false }));
  } else run.phase = "stage";
}

export const healPrice = (run: RunState) => 10 + run.floor * 2;
export const rerollPrice = (run: RunState) => 3 + run.rerolls * 3;

export function rerollRewards(run: RunState): boolean {
  const price = rerollPrice(run);
  if (run.coins < price) return false;
  run.coins -= price;
  run.rerolls++;
  run.rewards = rollRewards(run.perks, rng(run.seed + run.floor * 977 + run.stage * 37 + run.rerolls * 7), "run");
  return true;
}
