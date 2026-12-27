// Run mode: three acts, each a branching map of seven rows ending in a boss,
// then The Folding (a three-phase final boss). Plain functions on a
// serialisable state object, saved after every shot; the UI only calls these.

import { BOARD, type Vec, closestOnPoly, rng } from "./geom";
import {
  CREASES, FOLDS, type Kind, type Loadout, type PerkId, type Perks, type Pool, type Reward, KIND_ORDER, PERKS, applyReward, emptyLoadout, rollRewards,
} from "./content";
import { type BrickType, PAPER, buildDesign } from "./stages";
import { actDesigns, designById } from "./designs";
import { type Brick, type Drift, type Mod, type Pickup, Sim, buildVolley, makeBrick, placeDrift } from "./engine";
import { applyIntent, bossById, envById, guardFor, intentOf } from "./boss";
import { EVENTS, eventById } from "./events";
import { type Diff, dailyPlan } from "./daily";

export type NodeType = "fight" | "elite" | "shop" | "rest" | "event" | "treasure" | "boss" | "final";
export interface MapNode {
  id: number; row: number; x: number; type: NodeType; design?: string; mirror?: boolean; mods?: Mod[]; event?: string; next: number[];
  /** Daily line only: which boss segment (0-based) and the depth used for health. */
  seg?: number; depth?: number; boss?: string;
}
export type StageKind = "fight" | "elite" | "boss" | "final" | "tutorial" | "race";

export interface SavedBrick {
  pts: Vec[]; hp: number; max: number; color: string; type?: BrickType; role?: string; alive: boolean; burn: number; lit: number; tempArm: number;
  immune: boolean; core: boolean; shield?: Vec; ghostOn: boolean; pivot?: Vec; spin?: number; drift?: Drift;
}
export interface StageState {
  kind: StageKind;
  design: string;
  mirror: boolean;
  mods: Mod[];
  boss?: string;
  /** Final boss phase 0–2. */
  phase: number;
  shotsUsed: number;
  /** Extra shots from losing a heart or Second Wind. */
  extra: number;
  secondWind: boolean;
  bricks: SavedBrick[] | null;
  picks: Pickup[] | null;
  launcherX: number;
  intentTurn: number;
  coreIdx: number;
  chests: PerkId[];
  total: number;
}

export interface RunState {
  v: 2;
  seed: number;
  act: number;
  map: MapNode[];
  at: number | null;
  visited: number[];
  hearts: number;
  maxHearts: number;
  coins: number;
  loadout: Loadout;
  order: Kind[];
  perks: Perks;
  upgrades: Kind[];
  fold: string;
  crease: number;
  daily?: string;
  /** Which world (boss.ts ENVS); older saves are The Paper House. */
  env?: string;
  /** Daily Fold: the day's difficulty. */
  diff?: Diff;
  pool: Pool;
  phase: "map" | "stage" | "reward" | "shop" | "rest" | "event" | "treasure" | "over" | "victory";
  stage: StageState | null;
  tutorial: number;
  rewards: Reward[];
  rewardKind: "fight" | "elite" | "boss" | "treasure";
  shop: { item: Reward; price: number; sold: boolean }[];
  shopRemoved: boolean;
  rerolls: number;
  event: { id: string; result: string | null } | null;
  /** +1 shot for the rest of the act (Workshop). */
  actShots: number;
  nextMods: Mod[];
  inkStages: number;
  glueStages: number;
  racePending: boolean;
  lastRace: number | null;
  heartsLostAct: number;
  seenEvents: string[];
  recent: string[];
  stats: { broken: number; stages: number; bosses: number; elites: number; maxChain: number; bought: number; events: number; shards: number };
}

export const BASE_SHOTS = 5;
export const ROWS = 7;
const MODS: Mod[] = ["wind", "glue", "fog", "fold", "regrow", "edges", "rush", "drift"];
export const MOD_INFO: Record<Mod, { name: string; desc: string }> = {
  wind: { name: "Wind", desc: "Gusts push balls sideways. The aim line sways with the wind; fire when the gust suits you." },
  glue: { name: "Glue", desc: "Bricks hold a ball for a moment." },
  fog: { name: "Fog", desc: "The aim guide is short." },
  fold: { name: "Fold", desc: "The picture mirrors after each shot." },
  regrow: { name: "Regrow", desc: "Bricks you don't hit heal a little." },
  edges: { name: "Card edges", desc: "The outer bricks are card stock." },
  rush: { name: "Rush", desc: "One fewer shot, half again the coins." },
  drift: { name: "Drift", desc: "Pieces slide back and forth while your balls are in the air. Lead your shots." },
};

/**
 * Total brick health of a stage: 20 per expected ball, times how much harder
 * each ball hits as relics, upgrades and special balls pile up (`power`). Act I
 * elites and its boss are eased: they meet a small volley. Tuned with
 * `pnpm calibrate --run 0 12 --trials 5` (a bot about as good as a person):
 * fights 3–4 shots, elites 4–5, bosses 4–6 in every act.
 */
/** Per act (I, II, III): Act II was the spike for weaker builds. */
export const TUNE = { fight: [0.85, 0.82, 1.12], elite: [1.0, 1.1, 1.4], boss: [0.66, 0.6, 0.72], final: 0.75 };
export function stageTotal(depth: number, kind: StageKind, crease: number, perks: Perks): number {
  const balls = 10 + 2 * depth + 0.12 * depth * depth;
  const late = Math.max(0, depth - 6);
  const power = 1 + 0.015 * depth + 0.05 * late + 0.003 * late * late;
  const act = Math.min(2, Math.floor(depth / ROWS));
  // per-act boss: the Koi's ripple refills its ring, so it needs less
  const mult = { fight: TUNE.fight[act], elite: TUNE.elite[act], boss: TUNE.boss[act], final: TUNE.final, tutorial: 0.35, race: 0.25 }[kind];
  const c = (crease >= 8 ? 1.2 : crease >= 3 ? 1.1 : 1) * (perks.koiScale ? 1.15 : 1);
  return Math.round(20 * balls * power * mult * c);
}

export function newRun(o: { seed?: number; fold?: string; crease?: number; daily?: string; env?: string; pool: Pool; tutorial?: boolean }): RunState {
  const seed = o.seed ?? (Math.random() * 2 ** 31) | 0;
  const fold = FOLDS.find((f) => f.id === o.fold) ?? FOLDS[0];
  const loadout = emptyLoadout();
  for (const [k, n] of Object.entries(fold.balls)) loadout[k as Kind] = n ?? 0;
  const crease = o.crease ?? 0;
  const hearts = crease >= 5 ? 2 : 3;
  const run: RunState = {
    v: 2, seed, act: 1, map: [], at: null, visited: [], hearts, maxHearts: hearts, coins: 0, loadout, order: KIND_ORDER.slice(),
    perks: { ...(fold.perks ?? {}) }, upgrades: [], fold: fold.id, crease, daily: o.daily, pool: o.pool, phase: "map", stage: null, tutorial: 0,
    rewards: [], rewardKind: "fight", shop: [], shopRemoved: false, rerolls: 0, event: null, actShots: 0, nextMods: [], inkStages: 0, glueStages: 0,
    racePending: false, lastRace: null, heartsLostAct: 0, seenEvents: [], recent: [],
    stats: { broken: 0, stages: 0, bosses: 0, elites: 0, maxChain: 0, bought: 0, events: 0, shards: 0 },
  };
  run.env = envById(o.env).id;
  if (o.daily) {
    run.diff = dailyPlan(o.daily).diff;
    run.env = dailyPlan(o.daily).env;
    run.map = genLine(run);
    run.phase = "map";
    chooseNode(run, 0);
    return run;
  }
  run.map = genMap(run);
  if (o.tutorial) { run.tutorial = 1; startStage(run, "tutorial", "tut1", false, []); }
  return run;
}

// ---------- the map ----------

/** Daily Fold: one line of stages, a few fights then a boss, segment after segment. */
function genLine(run: RunState): MapNode[] {
  const plan = dailyPlan(run.daily!), R = rng(run.seed + 4093);
  const nodes: MapNode[] = [];
  const used = new Set<string>();
  plan.bosses.forEach((boss, seg) => {
    const act = Math.min(3, seg + 1);
    if (boss === "final") {
      nodes.push({ id: nodes.length, row: nodes.length, x: 0.5, type: "final", next: [], seg, depth: seg * (plan.fights + 1) + 2, boss: envById(run.env).final[0].id });
      return;
    }
    for (let i = 0; i < plan.fights; i++) {
      const elite = i === plan.elite;
      let pool = actDesigns(act, run.env).filter((d) => !used.has(d.id) && (!elite || d.boss));
      if (!pool.length) pool = actDesigns(act, run.env).filter((d) => !used.has(d.id));
      if (!pool.length) pool = actDesigns(act, run.env);
      const d = pool[Math.floor(R() * pool.length)];
      used.add(d.id);
      nodes.push({
        id: nodes.length, row: nodes.length, x: 0.5, type: elite ? "elite" : "fight", design: d.id, mirror: R() < 0.5, seg, next: [],
        depth: seg * (plan.fights + 1) + i + 1,
        mods: elite ? [MODS[Math.floor(R() * MODS.length)]] : i === 1 && seg > 0 ? ["drift"] : undefined,
      });
    }
    nodes.push({ id: nodes.length, row: nodes.length, x: 0.5, type: "boss", design: bossById(boss).design, boss, next: [], seg, depth: seg * (plan.fights + 1) + plan.fights + 1 });
  });
  nodes.forEach((n, i) => { n.next = i + 1 < nodes.length ? [i + 1] : []; });
  return nodes;
}

function genMap(run: RunState): MapNode[] {
  const R = rng(run.seed + run.act * 7919);
  if (run.act === 4) return [{ id: 0, row: 0, x: 0.5, type: "final", next: [] }];
  const eliteP = run.crease >= 1 ? 0.22 : 0.12;
  const pool = actDesigns(run.act, run.env).filter((d) => !run.recent.includes(d.id));
  const used = new Set<string>();
  const pickDesign = (elite: boolean) => {
    let p = pool.filter((d) => !used.has(d.id) && (!elite || d.boss));
    if (!p.length) p = pool.filter((d) => !used.has(d.id));
    if (!p.length) p = actDesigns(run.act, run.env);
    const d = p[Math.floor(R() * p.length)];
    used.add(d.id);
    return d.id;
  };
  const nodes: MapNode[] = [];
  const rows: MapNode[][] = [];
  let shops = 0;
  for (let row = 0; row < ROWS; row++) {
    const w = row === 0 ? 3 : row === ROWS - 1 ? 1 : 2 + Math.floor(R() * 3);
    const list: MapNode[] = [];
    const treasureAt = row === 3 ? Math.floor(R() * w) : -1;
    for (let i = 0; i < w; i++) {
      let type: NodeType;
      const q = R();
      if (row === 0) type = "fight";
      else if (row === ROWS - 1) type = "boss";
      else if (i === treasureAt) type = "treasure";
      else if (row === ROWS - 2) type = i === 0 ? "rest" : shops === 0 || q < 0.4 ? "shop" : "rest";
      else if (row === 1) type = q < 0.72 ? "fight" : "event";
      else type = q < eliteP && row >= 2 ? "elite" : q < 0.62 ? "fight" : q < 0.84 ? "event" : shops < 2 ? "shop" : "fight";
      if (type === "shop") shops++;
      const node: MapNode = { id: nodes.length, row, x: (i + 0.5) / w + (w > 1 ? (R() - 0.5) * 0.08 : 0), type, next: [] };
      if (type === "fight" || type === "elite") { node.design = pickDesign(type === "elite"); node.mirror = R() < 0.5; }
      if (type === "elite") node.mods = [MODS[Math.floor(R() * MODS.length)]];
      else if (type === "fight" && row >= 2 && R() < [0.15, 0.25, 0.35][run.act - 1]) node.mods = ["drift"];
      if (type === "boss") node.design = envById(run.env).bosses[run.act - 1].design;
      nodes.push(node);
      list.push(node);
    }
    rows.push(list);
  }
  // every act has at least one event and one elite somewhere in rows 1–4, so no
  // map is a wall of plain fights (a 2026-12-25 daily was, and starved the run)
  const ensure = (type: NodeType, minRow: number) => {
    if (nodes.some((n) => n.type === type)) return;
    const pool = nodes.filter((n) => n.type === "fight" && n.row >= minRow && n.row <= ROWS - 3);
    const n = pool[Math.floor(R() * pool.length)];
    if (!n) return;
    n.type = type;
    if (type === "event") { delete n.design; delete n.mirror; }
    else { n.design = pickDesign(true); n.mods = [MODS[Math.floor(R() * MODS.length)]]; }
  };
  ensure("event", 1);
  ensure("elite", 2);
  for (let row = 0; row < ROWS - 1; row++) {
    const a = rows[row], b = rows[row + 1];
    a.forEach((n, i) => {
      const j = Math.round((i * (b.length - 1)) / Math.max(1, a.length - 1));
      n.next.push(b[j].id);
      const k = j + (R() < 0.5 ? -1 : 1);
      if (k >= 0 && k < b.length && R() < 0.45) n.next.push(b[k].id);
    });
    for (const m of b) if (!a.some((n) => n.next.includes(m.id))) {
      const near = a.reduce((best, n) => (Math.abs(n.x - m.x) < Math.abs(best.x - m.x) ? n : best), a[0]);
      near.next.push(m.id);
    }
  }
  run.recent = [...used];
  return nodes;
}

export function reachable(run: RunState): number[] {
  if (run.phase !== "map") return [];
  if (run.at == null) return run.map.filter((n) => n.row === 0).map((n) => n.id);
  return run.map[run.at]?.next ?? [];
}

export function depthOf(run: RunState): number {
  if (run.daily && run.at != null && run.map[run.at]?.depth != null) return run.map[run.at].depth!;
  if (run.act === 4) return 21;
  const row = run.at != null ? run.map[run.at].row : 0;
  return (run.act - 1) * ROWS + row;
}

export function chooseNode(run: RunState, id: number): void {
  if (!reachable(run).includes(id)) return;
  const n = run.map[id];
  run.at = id;
  run.visited.push(id);
  if (run.daily) run.act = n.type === "final" ? 4 : Math.min(3, (n.seg ?? 0) + 1);
  switch (n.type) {
    case "fight": case "elite":
      startStage(run, n.type, n.design!, !!n.mirror, n.mods ?? []);
      break;
    case "boss": {
      const def = n.boss ? bossById(n.boss) : envById(run.env).bosses[run.act - 1];
      startStage(run, "boss", def.design, false, [], def.id);
      break;
    }
    case "final":
      startStage(run, "final", envById(run.env).final[0].design, false, [], envById(run.env).final[0].id);
      break;
    case "shop": openShop(run); break;
    case "rest": run.phase = "rest"; break;
    case "event": {
      const R = rng(run.seed + id * 131 + run.act * 17);
      const left = EVENTS.filter((e) => !run.seenEvents.includes(e.id));
      const e = (left.length ? left : EVENTS)[Math.floor(R() * (left.length || EVENTS.length))];
      run.seenEvents.push(e.id);
      run.event = { id: e.id, result: null };
      run.stats.events++;
      run.phase = "event";
      break;
    }
    case "treasure":
      run.rewards = rollRewards(run.perks, rng(run.seed + id * 59), run.pool, { mode: "run", count: 1, noBalls: true, minRarity: "uncommon" });
      run.rewardKind = "treasure";
      run.phase = "treasure";
      break;
  }
}

// ---------- stages ----------

export const shotsFor = (run: RunState): number => {
  const s = run.stage;
  if (s?.kind === "race") return 1;
  const p = run.perks, fold = FOLDS.find((f) => f.id === run.fold);
  let n = BASE_SHOTS + (p.thrift ?? 0) - (p.foldHalf ?? 0) - (p.dragonBreath ?? 0) + (p.koiScale ?? 0) + (fold?.shots ?? 0) - (run.crease >= 10 ? 1 : 0) + run.actShots;
  if (run.glueStages > 0) n--;
  if (s?.mods.includes("rush")) n--;
  if (p.steadyHand && s && (s.kind === "elite" || s.kind === "boss" || s.kind === "final")) n++;
  return Math.max(2, n) + (s?.extra ?? 0);
};

function startStage(run: RunState, kind: StageKind, design: string, mirror: boolean, mods: Mod[], boss?: string): void {
  const allMods = [...mods, ...(kind === "fight" || kind === "elite" ? run.nextMods : [])];
  if (kind === "fight" || kind === "elite") run.nextMods = [];
  run.stage = {
    kind, design, mirror, mods: [...new Set(allMods)], boss, phase: 0, shotsUsed: 0, extra: 0, secondWind: false, bricks: null, picks: null,
    launcherX: BOARD.w / 2, intentTurn: 0, coreIdx: -1, chests: [], total: 0,
  };
  run.phase = "stage";
}

export function volley(run: { loadout: Loadout; order: Kind[]; perks: Perks; upgrades?: Kind[] }): Kind[] {
  return buildVolley(run.loadout, run.order, run.perks, run.upgrades ?? [], { heavy: run.perks.heavyPaper ?? 0 });
}

export interface StageInfo { sim: Sim; core: Brick | null; total: number; name: string; bossName: string | null }

const SPECIALS: BrickType[][] = [["tnt", "purse", "arm"], ["tnt", "purse", "arm", "regen", "foil", "seed", "ink"], ["tnt", "arm", "regen", "foil", "seed", "ghost", "mirror", "key"]];
export const SPECIAL_COLORS: Partial<Record<BrickType, string>> = {
  arm: "#9aa1a6", tnt: PAPER.black, purse: "#d9a93f", foil: "#c3c9cf", ink: "#3a3f58", seed: PAPER.olive, mirror: "#cfe3ea", key: PAPER.gold,
};

function simFor(run: RunState, st: StageState, avg: number, seedExtra: number): Sim {
  return new Sim({
    perks: run.perks, seed: run.seed + seedExtra, upgrades: run.upgrades, mods: st.mods, fixedLauncher: !!run.perks.lanternLight,
    tntDmg: Math.max(4, Math.round(avg * 0.8)), bombDmg: Math.max(4, Math.round(avg * 0.45)), emberDmg: Math.max(2, Math.round(avg * 0.15)),
  });
}

/** Builds the current stage's board, from saved progress if there is any. */
export function buildStage(run: RunState): StageInfo {
  const st = run.stage!;
  const d = designById(st.design);
  const bossDef = st.boss ? bossById(st.boss) : null;
  const seedX = depthOf(run) * 101 + st.phase * 977 + st.shotsUsed * 13;
  if (st.bricks) {
    const avg = st.total / Math.max(1, st.bricks.length);
    const sim = simFor(run, st, avg, seedX);
    st.bricks.forEach((s, i) => {
      const b = makeBrick(i, s.pts, s.hp < 0 ? Infinity : s.hp, s.color, s.type);
      Object.assign(b, { max: s.max < 0 ? Infinity : s.max, role: s.role, alive: s.alive, burn: s.burn, lit: s.lit, tempArm: s.tempArm, immune: s.immune, core: s.core, shield: s.shield, ghostOn: s.ghostOn, pivot: s.pivot, spin: s.spin, drift: s.drift ? { ...s.drift } : undefined });
      sim.bricks.push(b);
    });
    sim.pickups = (st.picks ?? []).map((p) => ({ ...p }));
    sim.launcherX = st.launcherX;
    const core = st.coreIdx >= 0 ? sim.bricks[st.coreIdx] : null;
    if (core?.immune) sim.guardCheck = guardFor(sim);
    return { sim, core, total: st.total, name: bossDef?.name ?? d.name, bossName: bossDef?.name ?? null };
  }
  const raw = buildDesign(d, st.mirror);
  const depth = st.kind === "tutorial" || st.kind === "race" ? 0 : depthOf(run);
  // the daily line: the day's difficulty, then the first boss (fewest balls) and The Folding (3 phases) eased
  const node = run.daily && run.at != null ? run.map[run.at] : null;
  // Everyone gets the same gifts on a daily, so health follows the balls you
  // actually carry (no gift luck); relic power still counts through stageTotal.
  const expect = 10 + 2 * depth + 0.12 * depth * depth;
  const carry = run.daily ? Math.max(0.6, Math.min(1.8, volley(run).length / expect)) : 1;
  const daily = run.daily ? carry * dailyPlan(run.daily).hp * (node?.type === "final" ? 0.7 : node?.type === "boss" && node.seg === 0 ? 0.75 : 1) : 1;
  const total = Math.round(stageTotal(depth, st.kind, run.crease, run.perks) * (d.hp ?? 1) * daily);
  st.total = total;
  const sumV = raw.reduce((s, b) => s + (b.v ?? 0), 0) || 1;
  const avg = total / Math.max(1, raw.filter((b) => b.v != null).length);
  const sim = simFor(run, st, avg, seedX);
  const R = rng(run.seed + seedX + 5);
  raw.forEach((b, i) => {
    const wall = b.v == null || b.type === "wall";
    const hp = wall ? Infinity : Math.max(1, Math.round((b.v! * total) / sumV));
    const color = (b.type && SPECIAL_COLORS[b.type]) ?? (wall ? "#b9b2a5" : d.colors[b.role] ?? PAPER.red);
    const brick = makeBrick(i, b.pts, hp, color, wall ? "wall" : b.type);
    brick.role = b.role;
    if (b.pivot) { brick.pivot = b.pivot; brick.spin = b.spin; }
    const dr = d.drifts?.find((x) => x.roles.includes(b.role));
    if (dr) {
      brick.drift = { ax: st.mirror ? -dr.ax : dr.ax, ay: dr.ay, amp: dr.amp, w: dr.w, t: dr.t0 ?? 0, base: b.pts, circ: dr.circ };
      placeDrift(brick);
    }
    sim.bricks.push(brick);
  });
  // the core: the biggest gold brick
  let core: Brick | null = null;
  if (st.kind !== "fight" && st.kind !== "race") {
    for (const b of sim.bricks) if (b.type === "gold" && (!core || b.max > core.max)) core = b;
    if (core) {
      const m = st.kind === "boss" || st.kind === "final" ? 2.2 : st.kind === "elite" ? 1.6 : 1;
      core.hp = core.max = Math.round(core.max * m);
      st.coreIdx = sim.bricks.indexOf(core);
    }
  }
  for (const b of sim.bricks) if (b !== core && b.type === "gold") b.core = false;
  // special bricks, more of them deeper in the run
  let wantKey = false;
  if (st.kind === "fight" || st.kind === "elite") {
    const pool = SPECIALS[Math.min(2, run.act - 1)];
    const n = Math.min(7, Math.floor(depth / 2) + (st.kind === "elite" ? 2 : 0));
    const plain = sim.bricks.filter((b) => !b.type && b.alive);
    let ink = 0;
    for (let i = 0; i < n && plain.length; i++) {
      const b = plain.splice(Math.floor(R() * plain.length), 1)[0];
      let t = pool[Math.floor(R() * pool.length)];
      if (t === "ink" && ink++ > 0) t = "tnt";
      if (t === "key") { if (wantKey) t = "arm"; else wantKey = true; }
      setType(b, t);
    }
    if (run.inkStages > 0 && plain.length) { setType(plain.splice(Math.floor(R() * plain.length), 1)[0], "ink"); run.inkStages--; }
    if (run.glueStages > 0) run.glueStages--;
  }
  if (st.mods.includes("edges")) {
    const cx = sim.bricks.reduce((s, b) => s + b.c[0], 0) / sim.bricks.length, cy = sim.bricks.reduce((s, b) => s + b.c[1], 0) / sim.bricks.length;
    const ds = sim.bricks.filter((b) => !b.type).map((b) => Math.hypot(b.c[0] - cx, b.c[1] - cy)).sort((a, b) => a - b);
    const cut = ds[Math.floor(ds.length * 0.75)] ?? Infinity;
    for (const b of sim.bricks) if (!b.type && Math.hypot(b.c[0] - cx, b.c[1] - cy) >= cut) setType(b, "arm");
  }
  if (st.mods.includes("drift")) {
    if (!st.mods.includes("fold")) addDrift(sim, avg, R);
    // a picture with no room to move (or spinners of its own) just loses the tag
    if (!sim.bricks.some((b) => b.drift)) st.mods = st.mods.filter((m) => m !== "drift");
  }
  // two +1 squares in Act I, one after (the volley snowballed); Crease 6 takes one away
  const plus = st.kind === "tutorial" && st.design === "tut3" ? 5 : st.kind === "race" ? 0 : Math.max(run.act === 1 ? 1 : 0, (run.act === 1 ? 2 : 1) - (run.crease >= 6 ? 1 : 0));
  sim.pickups = placePickups(sim.bricks, rng(run.seed + seedX + 31), plus, st.kind === "race" || st.kind === "tutorial" ? 0 : 2);
  if (wantKey) {
    const spot = placePickups(sim.bricks, rng(run.seed + seedX + 77), 1, 0, sim.pickups)[0];
    if (spot) sim.pickups.push({ ...spot, id: sim.pickups.length, kind: "chest", locked: true });
  }
  sim.launcherX = BOARD.w / 2;
  if (bossDef && core) run.stage!.intentTurn = 0;
  return { sim, core, total, name: bossDef?.name ?? d.name, bossName: bossDef?.name ?? null };
}

function setType(b: Brick, t: BrickType): void {
  b.type = t;
  if (SPECIAL_COLORS[t]) b.color = SPECIAL_COLORS[t]!;
  if (t === "foil") b.shield = [0, 1];
  if (t === "purse") { b.hp = b.max = Math.max(1, Math.round(b.max * 0.6)); }
  b.ver++;
}

/**
 * The Drift modifier: the picture sways sideways if there's room, and two
 * small drifters slide across a band below (or above) it, all while balls fly.
 */
export function addDrift(sim: Sim, avg: number, R: () => number): void {
  const live = sim.bricks.filter((b) => b.alive);
  if (!live.length) return;
  const x0 = Math.min(...live.map((b) => b.bb[0])), x1 = Math.max(...live.map((b) => b.bb[2]));
  const margin = Math.min(x0 - 4, BOARD.w - 4 - x1);
  if (margin >= 12 && !live.some((b) => b.pivot)) {
    const amp = Math.min(28, margin);
    for (const b of live) b.drift = { ax: 1, ay: 0, amp, w: 1.3, t: 0, base: b.pts.map((p) => [p[0], p[1]] as Vec) };
  }
  // the lowest clear strip across the board (drifters sweep most of its width)
  let band: number | null = null;
  for (let y = BOARD.h - 170; y >= 30; y -= 6) {
    if (!live.some((b) => b.bb[1] < y + 20 && b.bb[3] > y - 20)) { band = y; break; }
  }
  if (band == null) {
    // no room to slide and no clear strip: the picture bobs up and down instead
    if (!live.some((b) => b.drift)) {
      const top = Math.min(...live.map((b) => b.bb[1])), bottom = Math.max(...live.map((b) => b.bb[3]));
      const amp = Math.min(14, top - 4, BOARD.h - 130 - bottom);
      if (amp >= 6 && !live.some((b) => b.pivot)) for (const b of live) b.drift = { ax: 0, ay: 1, amp, w: 1.6, t: 0, base: b.pts.map((p) => [p[0], p[1]] as Vec) };
    }
    return;
  }
  const hp = Math.max(1, Math.round(avg * 1.2)), w = 1 + R() * 0.3;
  [0.3, 0.7].forEach((fx, i) => {
    const cx = BOARD.w * fx, pts: Vec[] = [[cx, band - 13], [cx + 16, band], [cx, band + 13], [cx - 16, band]];
    const b = makeBrick(sim.bricks.length, pts, hp, PAPER.blue);
    b.role = "drifter";
    const d: Drift = { ax: 1, ay: 0, amp: BOARD.w * 0.22, w, t: i ? Math.PI / w : 0, base: pts };
    b.drift = d;
    sim.bricks.push(b);
  });
}

export function placePickups(bricks: Brick[], R: () => number, plus: number, coins: number, existing: Pickup[] = []): Pickup[] {
  const out: Pickup[] = [];
  const clear = (x: number, y: number) =>
    bricks.every((b) => !b.alive || x + 20 < b.bb[0] || x - 20 > b.bb[2] || y + 20 < b.bb[1] || y - 20 > b.bb[3] || closestOnPoly(x, y, b.pts).d2 > 18 * 18) &&
    [...existing, ...out].every((p) => Math.hypot(p.x - x, p.y - y) > 50);
  for (let n = 0; n < 500 && out.length < plus + coins; n++) {
    const x = 24 + R() * (BOARD.w - 48), y = 30 + R() * 440;
    if (!clear(x, y)) continue;
    out.push({ id: out.length, x, y, kind: out.length < plus ? "plus" : "coin", taken: false });
  }
  return out;
}

export function saveProgress(run: RunState, sim: Sim): void {
  const st = run.stage!;
  st.bricks = sim.bricks.map((b) => ({
    pts: b.pts, hp: b.hp === Infinity ? -1 : b.hp, max: b.max === Infinity ? -1 : b.max, color: b.color, type: b.type, role: b.role, alive: b.alive, burn: b.burn,
    lit: b.lit, tempArm: b.tempArm, immune: b.immune, core: b.core, shield: b.shield, ghostOn: b.ghostOn, pivot: b.pivot, spin: b.spin, drift: b.drift ? { ...b.drift } : undefined,
  }));
  st.picks = sim.pickups.map((p) => ({ ...p }));
  st.launcherX = sim.launcherX;
}

export interface ShotResult {
  outcome: "continue" | "cleared" | "phase" | "failed" | "retry" | "over" | "race";
  coins: number;
  parts: [string, number][];
  shards: number;
  chests: PerkId[];
  plus: number;
  broken: number;
  intent?: string;
}

/** Everything that happens when a volley has come home. */
export function shotDone(run: RunState, info: StageInfo): ShotResult {
  const st = run.stage!, sim = info.sim, p = run.perks;
  sim.afterShot();
  const broken = sim.stats.broken;
  run.stats.broken += broken;
  run.stats.maxChain = Math.max(run.stats.maxChain, broken);
  const coinMult = (p.bonsai ? 2 : 1);
  const coinsGot = (sim.stats.coins * 3 * (p.luckyCoin ? 2 : 1) + Math.floor(broken / 4) * (p.salvage ?? 0)) * coinMult;
  run.coins += coinsGot;
  const plus = sim.stats.plus * (p.wideMouth ? 2 : 1);
  run.loadout.basic += plus;
  const chests: PerkId[] = [];
  for (let i = 0; i < sim.stats.chests; i++) {
    const r = rollRewards(run.perks, rng(run.seed + run.stats.broken + i), run.pool, { mode: "run", count: 1, noBalls: true })[0];
    if (r?.kind === "perk") { applyReward(r, run.loadout, run.perks, run.upgrades); chests.push(r.id); }
  }
  st.chests.push(...chests);
  const res: ShotResult = { outcome: "continue", coins: coinsGot, parts: [], shards: 0, chests, plus, broken };

  if (st.kind === "race") {
    const prize = broken * 3 * coinMult;
    run.coins += prize;
    run.lastRace = prize;
    run.stage = null;
    run.phase = "map";
    res.outcome = "race";
    res.parts = [["Boats torn", prize]];
    return res;
  }
  if (sim.cleared) {
    if (st.kind === "final" && st.phase < 2) {
      st.phase++;
      const next = envById(run.env).final[st.phase];
      Object.assign(st, { design: next.design, boss: next.id, shotsUsed: 0, extra: 0, bricks: null, picks: null, intentTurn: 0, coreIdx: -1, secondWind: false, launcherX: BOARD.w / 2 });
      res.outcome = "phase";
      return res;
    }
    return { ...res, ...stageCleared(run, sim) };
  }
  if (st.shotsUsed >= shotsFor(run)) {
    if (st.kind === "tutorial") { st.extra += 3; saveProgress(run, sim); res.outcome = "retry"; return res; }
    if (p.secondWind && !st.secondWind) { st.secondWind = true; st.extra += 1; saveProgress(run, sim); res.outcome = "retry"; res.parts = [["Second Wind", 0]]; return res; }
    run.hearts--;
    run.heartsLostAct++;
    if (run.hearts <= 0) { run.phase = "over"; res.outcome = "over"; return res; }
    st.extra += 2;
    saveProgress(run, sim);
    res.outcome = "failed";
    return res;
  }
  // the boss acts
  if (info.core?.alive && st.boss) {
    const def = bossById(st.boss), id = intentOf(def, st.intentTurn);
    applyIntent(id, { sim, core: info.core, crease: run.crease, turn: st.intentTurn, seed: run.seed + depthOf(run) });
    st.intentTurn++;
    res.intent = id;
  }
  saveProgress(run, sim);
  return res;
}

function stageCleared(run: RunState, sim: Sim): Partial<ShotResult> {
  const st = run.stage!, p = run.perks;
  const left = shotsFor(run) - st.shotsUsed;
  const parts: [string, number][] = [];
  const tut = st.kind === "tutorial";
  if (!tut) {
    parts.push(["Cleared", 5 + run.act]);
    if (left > 0) parts.push([`${left} shot${left > 1 ? "s" : ""} to spare`, left * 3]);
    if (st.kind === "elite") parts.push(["Elite", 8]);
    if (st.kind === "boss" || st.kind === "final") parts.push(["Boss", 10 + 2 * run.act]);
    if (p.thickStock) parts.push(["Thick Stock", 3 * p.thickStock]);
  }
  let coins = parts.reduce((s, [, n]) => s + n, 0);
  if (st.mods.includes("rush")) { parts.push(["Rush", Math.round(coins / 2)]); coins = Math.round(coins * 1.5); }
  if (p.bonsai) { parts.push(["Bonsai", coins]); coins *= 2; }
  run.coins += coins;
  run.stats.stages++;
  let shards = 0;
  if (st.kind === "elite") run.stats.elites++;
  if (st.kind === "boss") {
    run.stats.bosses++;
    shards = run.act + 2 + Math.floor(run.crease / 2);
  }
  if (st.kind === "final") { run.stats.bosses++; shards = 5 + run.crease; }
  run.stats.shards += shards;
  void sim;
  run.rerolls = 0;
  const R = rng(run.seed + depthOf(run) * 977 + run.stats.stages * 37);
  if (st.kind === "final") { run.phase = "victory"; run.stage = null; return { outcome: "cleared", coins, parts, shards }; }
  if (tut && run.tutorial < 3) {
    run.tutorial++;
    startStage(run, "tutorial", `tut${run.tutorial}`, false, []);
    return { outcome: "cleared", coins, parts, shards };
  }
  if (tut) run.tutorial = 0;
  if (run.daily) {
    const node = run.at != null ? run.map[run.at] : null;
    if (!node || node.next.length === 0) { run.phase = "victory"; run.stage = null; return { outcome: "cleared", coins, parts, shards }; }
    // no choices on the daily: one gift, the same for everyone
    const boss = st.kind === "boss" || st.kind === "elite";
    // a beaten boss mends a heart: there are no rests on the daily line
    if (st.kind === "boss") run.hearts = Math.min(run.maxHearts, run.hearts + 1);
    run.rewardKind = st.kind === "boss" ? "boss" : st.kind === "elite" ? "elite" : "fight";
    run.rewards = rollRewards(run.perks, R, run.pool, { mode: "run", count: 1, noBalls: boss, minRarity: boss ? "uncommon" : undefined, upgrades: run.upgrades, owned: run.loadout });
    if (!run.rewards.length) run.rewards = [{ kind: "ball", k: "basic", n: 4 }];
    run.stage = null;
    run.phase = "reward";
    return { outcome: "cleared", coins, parts, shards };
  }
  run.rewardKind = st.kind === "boss" ? "boss" : st.kind === "elite" ? "elite" : "fight";
  run.rewards = rollRewards(run.perks, R, run.pool, {
    mode: "run", count: st.kind === "fight" && run.crease >= 7 ? 2 : 3, minRarity: st.kind === "elite" ? "uncommon" : undefined,
    boss: st.kind === "boss", upgrades: run.upgrades, owned: run.loadout,
  });
  if (!run.rewards.length) run.rewards = rollRewards(run.perks, R, run.pool, { mode: "run", upgrades: run.upgrades, owned: run.loadout });
  run.stage = null;
  run.phase = "reward";
  return { outcome: "cleared", coins, parts, shards };
}

/** Takes a reward (or skips with null) and moves on. */
export function takeReward(run: RunState, i: number | null): void {
  if (i == null) run.coins += 5;
  else gain(run, run.rewards[i]);
  run.rewards = [];
  leaveNode(run);
}

export function gain(run: RunState, r: Reward): void {
  applyReward(r, run.loadout, run.perks, run.upgrades);
  if (r.kind === "perk") {
    if (r.id === "origamiHeart") { run.maxHearts++; run.hearts = Math.min(run.maxHearts, run.hearts + 1); }
    if (r.id === "craneWings") { run.maxHearts = Math.max(1, run.maxHearts - 1); run.hearts = Math.min(run.hearts, run.maxHearts); }
  }
}

/** Back to the map, or on to the next act after a boss. */
export function leaveNode(run: RunState): void {
  const n = run.at != null ? run.map[run.at] : null;
  run.event = null;
  if (run.racePending) { run.racePending = false; startStage(run, "race", "race", false, []); return; }
  if (run.daily) {
    if (n && n.next.length) { run.phase = "map"; chooseNode(run, n.next[0]); }
    else run.phase = "victory";
    return;
  }
  if (n?.type === "boss") {
    run.act++;
    run.at = null;
    run.visited = [];
    run.actShots = 0;
    run.heartsLostAct = 0;
    run.map = genMap(run);
  }
  run.phase = "map";
}

// ---------- shop, rest, events ----------

const relicPrice = (id: PerkId) => ({ common: 15, uncommon: 22, rare: 30, boss: 40 })[PERKS[id].rarity];
export const priceMult = (run: RunState) => (run.crease >= 4 ? 1.25 : 1) * (run.perks.bonsai ? 1.5 : 1);

function openShop(run: RunState): void {
  const R = rng(run.seed + depthOf(run) * 4241 + run.act);
  const balls = rollRewards(run.perks, R, run.pool, { mode: "run", count: 6, upgrades: run.upgrades, owned: run.loadout }).filter((r) => r.kind !== "perk").slice(0, 3);
  const relics = rollRewards(run.perks, R, run.pool, { mode: "run", count: 2, noBalls: true });
  run.shop = [...balls, ...relics].map((item) => {
    const base = item.kind === "perk" ? relicPrice(item.id) : item.kind === "upgrade" ? 20 : 10 + Math.floor(R() * 5);
    return { item, price: Math.round((base + 2 * run.act) * priceMult(run)), sold: false };
  });
  run.shopRemoved = false;
  run.phase = "shop";
}

export function buyShop(run: RunState, i: number): boolean {
  const s = run.shop[i];
  if (!s || s.sold || run.coins < s.price) return false;
  run.coins -= s.price;
  s.sold = true;
  run.stats.bought++;
  gain(run, s.item);
  return true;
}

export const healPrice = (run: RunState) => Math.round((12 + 2 * run.act) * priceMult(run));
export const removePrice = (run: RunState) => Math.round(15 * priceMult(run));
export const rerollPrice = (run: RunState) => 3 + run.rerolls * 3;

export function removeKind(run: RunState, k: Kind): boolean {
  const kinds = KIND_ORDER.filter((x) => run.loadout[x] > 0);
  if (run.shopRemoved || kinds.length < 2 || run.loadout[k] <= 0 || run.coins < removePrice(run)) return false;
  run.coins -= removePrice(run);
  run.loadout[k] = 0;
  run.shopRemoved = true;
  return true;
}

export function rerollRewards(run: RunState): boolean {
  const price = rerollPrice(run);
  if (run.coins < price) return false;
  run.coins -= price;
  run.rerolls++;
  run.rewards = rollRewards(run.perks, rng(run.seed + depthOf(run) * 977 + run.rerolls * 7 + run.stats.stages), run.pool, {
    mode: "run", count: run.rewards.length || 3, minRarity: run.rewardKind === "elite" ? "uncommon" : undefined, boss: run.rewardKind === "boss", upgrades: run.upgrades, owned: run.loadout,
  });
  return true;
}

export type RestChoice = "mend" | "upgrade" | "shot";
export const canMend = (run: RunState) => run.crease < 9 && run.hearts < run.maxHearts;
export const upgradable = (run: RunState) => KIND_ORDER.filter((k) => k !== "basic" && run.loadout[k] > 0 && !run.upgrades.includes(k));
export function rest(run: RunState, c: RestChoice, k?: Kind): void {
  if (c === "mend" && canMend(run)) run.hearts++;
  else if (c === "upgrade" && k && upgradable(run).includes(k)) run.upgrades.push(k);
  else if (c === "shot") run.actShots++;
  leaveNode(run);
}

export function chooseEvent(run: RunState, i: number): void {
  if (!run.event || run.event.result) return;
  const e = eventById(run.event.id), c = e.choices[i];
  if (!c || (c.can && !c.can(run))) return;
  run.event.result = c.apply(run, rng(run.seed + run.stats.events * 71 + i), run.pool);
}

export const creaseRule = (c: number) => CREASES[c] ?? "";
export const nodeLabel: Record<NodeType, string> = { fight: "Fight", elite: "Elite", shop: "Shop", rest: "Workshop", event: "Event", treasure: "Treasure", boss: "Boss", final: "The Folding" };
export const ACT_NAMES = ["", "The Desk", "The Garden", "The Temple", "The Folding"];
/** The act's name in this run's world. */
export const actName = (run: { env?: string }, act: number) => envById(run.env).acts[act] ?? "";
