import { insertUnit, makeUnit, mergeGain, sideUnits } from "../engine/board";
import { OFFER_KEYS, UNITS } from "../engine/units";
import type { Archetype, Board, Side, Unit } from "../engine/types";
import { createAugmentState, getAugment, hash01, newUpgradeSeed, takeAugment, type AugmentState } from "./augments";
import { dealCommanders, takeCommander, type Commander } from "./commanders";
import { earnRound, econOf } from "./economy";
import { ENEMY, OFFER_COUNT, PLAYER, newBoard, refreshForRound, rollOffer, type Difficulty, type Unlocks } from "./match";
import { KIT_HEAL, MANUAL_LEVELS, PURSE_GOLD, RELICS } from "./relics";
import { SAVE_VERSION, type SavedMatch } from "./save";

// The Gauntlet (2026-12-17): a run of eight short fights on one health pool.
// Three fights, a mini-boss, three fights, a boss. Before each you choose
// between two opponents, each with its units and its reward on show. After a
// win you keep one unit and one upgrade from your row, take the reward, and
// heal a little. Lose once and the run is over.
//
// A fight is an ordinary match against the CPU: `startFight` builds it as a
// saved match at round 1, with both starting rows placed, and Game resumes it.
// What each opponent is dealt is held to its units through the purse's bans.

export const FIGHTS = 8;
/** Fights (from 0) against a boss. */
export const BOSS_FIGHTS = [3, 7];
export const RUN_HP = 100;
export const HEAL = 15;
export const BOSS_HEAL = 35;
export const REWARD_HEAL = 30;
export const REWARD_GOLD = 8;
export const REWARD_LEVELS = 2;
export const TIERS = [1, 2, 3] as const;
export type Tier = (typeof TIERS)[number];
export const TIER_NAME: Record<Tier, string> = { 1: "Bronze", 2: "Silver", 3: "Gold" };

export interface Foe {
  id: string;
  name: string;
  icon: string;
  /** How it fights, or the rule a boss breaks. */
  blurb: string;
  /** The only units it's dealt. The first leads its starting row. */
  units: string[];
  commander: string;
  /** Held from the mini-boss on (a boss always has them). */
  upgrades: string[];
  boss?: boolean;
}

export const FOES: Foe[] = [
  { id: "raiders", name: "Raiders", icon: "🪓", blurb: "Hits hard, falls fast.", units: ["berserker", "striker", "skirmisher", "lancer"], commander: "captain", upgrades: ["sharpened-edge"] },
  { id: "shieldwall", name: "Shield wall", icon: "🧱", blurb: "Slow, and hard to break.", units: ["guard", "bulwark", "sentinel"], commander: "captain", upgrades: ["reinforced-plating"] },
  { id: "order", name: "Young order", icon: "⚜️", blurb: "Squires on the way to Knights.", units: ["squire", "guard", "striker"], commander: "drillmaster", upgrades: ["squires-drill"] },
  { id: "temple", name: "Temple", icon: "🕯️", blurb: "A fighter with support behind it.", units: ["striker", "herald", "warden", "guard", "acolyte"], commander: "chaplain", upgrades: ["field-medic"] },
  { id: "caravan", name: "Caravan", icon: "🐪", blurb: "Earns more than you do.", units: ["golem", "merchant", "bounty", "taxman"], commander: "scavenger", upgrades: ["market-stall"] },
  { id: "pikes", name: "Pike line", icon: "🔱", blurb: "Strikes the unit behind your front.", units: ["lancer", "guard", "herald"], commander: "quartermaster", upgrades: ["long-reach"] },
];

export const BOSSES: Foe[] = [
  { id: "mirror", name: "The Mirror", icon: "🪞", blurb: "Starts with your unit, your commander and your upgrade.", units: [...OFFER_KEYS], commander: "", upgrades: [], boss: true },
  { id: "office", name: "The Tax Office", icon: "🏛️", blurb: "Takes 1 gold from your income every round.", units: ["taxman", "golem", "bounty", "guard"], commander: "scavenger", upgrades: ["armed-escort"], boss: true },
  { id: "wall", name: "The Wall", icon: "🏯", blurb: "Iron Line from round 1: every unit starts each round with a 5 shield.", units: ["bulwark", "guard", "sentinel"], commander: "captain", upgrades: ["reinforced-plating"], boss: true },
  { id: "swarm", name: "The Swarm", icon: "🐝", blurb: "All 8 slots open from the start, but less health.", units: ["skirmisher", "berserker", "striker", "lancer"], commander: "drillmaster", upgrades: ["sharpened-edge"], boss: true },
];
export const getFoe = (id?: string) => [...FOES, ...BOSSES].find((f) => f.id === id);

export type Reward = { kind: "relic"; relic: string } | { kind: "gold" | "level" | "heal" };

/** A unit carried between fights: no id, so it's made afresh each time. */
export interface KeptUnit {
  key: string;
  atk: number;
  hp: number;
  merges: number;
}

/** What a won fight leaves to choose from. */
export interface Spoils {
  units: KeptUnit[];
  upgrades: string[];
}

export interface Gauntlet {
  version: number;
  seed: string;
  tier: Tier;
  unlocks?: Unlocks;
  easy?: boolean;
  /** Fights won, so also the one coming up (from 0). */
  fight: number;
  hp: number;
  commander?: string;
  relics: string[];
  unit?: KeptUnit;
  upgrade?: string;
  /** Gold for the next fight only. */
  gold?: number;
  /** commander → choose → fight → spoils → choose … → over. */
  stage: "commander" | "choose" | "fight" | "spoils" | "over";
  /** The opponent being fought, or just beaten, and its reward. */
  foe?: string;
  reward?: Reward;
  match?: SavedMatch;
  spoils?: Spoils;
  won?: boolean;
  /** Rounds fought in all. */
  rounds: number;
}

/** Bump when a saved run's shape changes: older runs are then dropped. */
const RUN_VERSION = 1;

export const newRun = (tier: Tier, opts: { unlocks?: Unlocks; easy?: boolean } = {}): Gauntlet => ({
  version: RUN_VERSION, seed: newUpgradeSeed(), tier, ...opts, fight: 0, hp: RUN_HP, relics: [], stage: "commander", rounds: 0,
});

export const isBoss = (fight: number) => BOSS_FIGHTS.includes(fight);
export const fightLabel = (fight: number) => (fight === FIGHTS - 1 ? "Final boss" : isBoss(fight) ? "Mini-boss" : `Fight ${fight + 1}`);

const shuffled = <T,>(list: readonly T[], seed: string, name: (x: T) => string): T[] =>
  list.map((x) => ({ x, at: hash01(`${seed}:${name(x)}`) })).sort((a, b) => a.at - b.at).map((o) => o.x);

export const runCommanders = (run: Gauntlet): Commander[] => dealCommanders(run.seed, "gauntlet");

/** The two opponents on offer for the next fight, with their rewards. From the seed, so a reload shows the same. */
export function choicesFor(run: Gauntlet): { foe: Foe; reward: Reward }[] {
  const at = `${run.seed}:fight:${run.fight}`;
  let foes: Foe[];
  if (isBoss(run.fight)) {
    // All four bosses turn up over a run: two here, the other two at the end.
    const order = shuffled(BOSSES, `${run.seed}:boss`, (f) => f.id);
    foes = run.fight === BOSS_FIGHTS[0] ? order.slice(0, 2) : order.slice(2);
  } else {
    foes = shuffled(FOES.filter((f) => f.id !== run.foe), at, (f) => f.id).slice(0, 2);
  }
  const relics = shuffled(RELICS.filter((r) => !run.relics.includes(r.id)), at, (r) => r.id);
  // One of the two always gives a relic; the other something else, or a second relic from a boss.
  const other = (["gold", "level", "heal"] as const)[Math.floor(hash01(`${at}:other`) * 3)];
  const rewards: Reward[] = [
    relics[0] ? { kind: "relic", relic: relics[0].id } : { kind: "gold" },
    isBoss(run.fight) && relics[1] ? { kind: "relic", relic: relics[1].id } : { kind: other },
  ];
  if (hash01(`${at}:swap`) < 0.5) rewards.reverse();
  return foes.map((foe, i) => ({ foe, reward: rewards[i] }));
}

/** A unit of `key` grown to `level`, as merges of its own type would. */
function unitAt(key: string, level: number, side: Side): Unit {
  const u = makeUnit(key, side);
  while (u.merges < level - 1) {
    const g = mergeGain(key, undefined, u.merges);
    u.baseAtk += g.atk;
    u.baseMaxHp += g.hp;
    u.merges++;
  }
  return u;
}

const revive = (k: KeptUnit, side: Side): Unit => {
  const u = makeUnit(k.key, side);
  u.baseAtk = k.atk;
  u.baseMaxHp = k.hp;
  u.merges = k.merges;
  return u;
};

/**
 * The enemy by fight: its health, its lead unit's level (0: it starts with an
 * empty row, as you do), how many more units stand behind it, and at what
 * level. An opponent is only dealt its own few units, so it merges far faster
 * than a normal CPU: hence the low health early on. Tuned with `pnpm gauntlet`.
 */
export const START_ROWS: { hp: number; lead: number; more: number; level: number }[] = [
  { hp: 25, lead: 0, more: 0, level: 0 },
  { hp: 35, lead: 1, more: 0, level: 0 },
  { hp: 45, lead: 2, more: 0, level: 0 },
  { hp: 55, lead: 3, more: 0, level: 0 },
  { hp: 70, lead: 3, more: 1, level: 1 },
  { hp: 80, lead: 4, more: 1, level: 1 },
  { hp: 90, lead: 4, more: 1, level: 2 },
  { hp: 100, lead: 5, more: 1, level: 2 },
];
/** The Swarm's share of that health: eight slots are worth a lot. */
export const SWARM_HP = 0.45;
/** Other unit types mixed into an opponent's cards, by fight. */
export const EXTRA_TYPES = [6, 5, 4, 0, 3, 2, 1, 0];
/** Levels added to every starting enemy unit, by tier. */
export const TIER_LEVELS: Record<Tier, number> = { 1: 0, 2: 1, 3: 1 };
/**
 * The CPU's skill: Normal, and Hard for Gold's bosses. Never Easy: with only a
 * few types to buy, Easy is the stronger one, since it spends everything on
 * cards and nearly every card merges.
 */
export const skillFor = (tier: Tier, fight: number): Difficulty =>
  tier === 3 && BOSS_FIGHTS.includes(fight) ? "hard" : "normal";
/** On Bronze the first three opponents fight without their commander. */
export const hasCommander = (tier: Tier, fight: number) => tier > 1 || fight >= BOSS_FIGHTS[0];

/** Choose an opponent: builds the fight, at round 1 with both starting rows placed. */
export function startFight(run: Gauntlet, foe: Foe, reward: Reward): Gauntlet {
  const board = newBoard({ startHp: RUN_HP, ...(run.unlocks ? { unlocks: run.unlocks } : {}), ...(run.easy ? { easy: true } : {}) });
  board.foeHp = Math.round(START_ROWS[run.fight].hp * (foe.id === "swarm" ? SWARM_HP : 1));
  board.hp = { player: run.hp, enemy: board.foeHp };
  const player = createAugmentState();
  const enemy = createAugmentState();

  // You: commander, relics, the kept unit and upgrade.
  const purse = econOf(player);
  if (run.commander) takeCommander(player, run.commander);
  player.relics = [...run.relics];
  if (run.relics.includes("purse")) purse.gold += PURSE_GOLD;
  if (run.relics.includes("tithe")) purse.mine = (purse.mine ?? 0) + 1;
  if (run.relics.includes("tent")) purse.slots++;
  if (run.relics.includes("manual")) purse.recruit = MANUAL_LEVELS;
  purse.gold += run.gold ?? 0;

  // Them.
  const theirs = econOf(enemy);
  const rowSpec = START_ROWS[run.fight];
  const up = TIER_LEVELS[run.tier];
  const mirror = foe.id === "mirror";
  if (hasCommander(run.tier, run.fight)) takeCommander(enemy, mirror ? (run.commander ?? "captain") : foe.commander);
  if (foe.id === "office") theirs.office = 1;
  if (foe.id === "wall") enemy.forced = "defense" satisfies Archetype;
  if (foe.id === "swarm") theirs.slots = 8;
  // Banned from everything else, so it's dealt its own units, plus a few others
  // in the early fights: the fewer types it buys, the faster it merges.
  // The Mirror is dealt your unit's type and a few more.
  const own = mirror ? [run.unit?.key === "knight" ? "squire" : (run.unit?.key ?? "striker"), "herald", "guard", "striker"] : foe.units;
  const others = shuffled(OFFER_KEYS.filter((k) => !own.includes(k)), `${run.seed}:mix:${run.fight}`, (k) => k);
  theirs.bans = others.slice(EXTRA_TYPES[run.fight] ?? 0);
  const behind = shuffled(own, `${run.seed}:row:${run.fight}`, (k) => k);
  const row: Unit[] = !rowSpec.lead ? [] : [
    mirror && run.unit ? revive(run.unit, ENEMY) : unitAt(own[0], rowSpec.lead + up, ENEMY),
    ...Array.from({ length: rowSpec.more }, (_, i) => unitAt(behind[i % behind.length], rowSpec.level + up, ENEMY)),
  ];
  theirs.slots = Math.max(theirs.slots, row.length);

  board.mods = { player: { capacity: purse.slots }, enemy: { capacity: theirs.slots } };
  if (run.unit) insertUnit(board, PLAYER, 0, 0, revive(run.unit, PLAYER));
  refreshForRound(board, player, enemy);
  row.forEach((u, i) => insertUnit(board, ENEMY, 0, i, u));
  if (run.upgrade) takeAugment(player, run.upgrade, sideUnits(board, PLAYER), RUN_HP);
  const held = mirror ? (run.upgrade ? [run.upgrade] : []) : foe.boss || run.fight >= BOSS_FIGHTS[0] ? foe.upgrades : [];
  for (const id of held) takeAugment(enemy, id, row, RUN_HP);
  earnRound(player);
  earnRound(enemy);
  refreshForRound(board, player, enemy);

  const match: SavedMatch = {
    version: SAVE_VERSION,
    board,
    round: 1,
    offer: rollOffer(OFFER_COUNT, player),
    player,
    enemy,
    difficulty: skillFor(run.tier, run.fight),
    seed: `${run.seed}:${run.fight}`,
  };
  return { ...run, stage: "fight", foe: foe.id, reward, match, gold: undefined };
}

/** Upgrades worth carrying: the ones that act for as long as they're held (a level given to a unit is already on it). */
export const canKeep = (id: string) => {
  const d = getAugment(id);
  return !!d && !d.target && !d.retired;
};

/**
 * What a unit carries on: half its levels, and that share of what it has grown.
 * Whole, it decided the next fight alone, in two rounds.
 */
export function halved(u: KeptUnit): KeptUnit {
  const merges = Math.ceil((u.merges + 1) / 2) - 1;
  const share = u.merges ? merges / u.merges : 1;
  const printed = UNITS[u.key];
  const keep = (now: number, start: number) => (now <= start ? now : Math.round(start + (now - start) * share));
  return { key: u.key, merges, atk: keep(u.atk, printed.atk), hp: keep(u.hp, printed.maxHp) };
}

/** A fight is over. Won: on to the spoils. Lost: so is the run. */
export function endFight(run: Gauntlet, end: { won: boolean; hp: number; rounds: number; board: Board; player: AugmentState }): Gauntlet {
  const rounds = run.rounds + end.rounds;
  if (!end.won) return { ...run, stage: "over", won: false, hp: 0, rounds, match: undefined };
  const units = sideUnits(end.board, PLAYER).map((u) => {
    const g = end.player.grants[u.id];
    return halved({ key: u.key, atk: u.baseAtk + (g?.atk ?? 0), hp: u.baseMaxHp + (g?.hp ?? 0), merges: u.merges });
  });
  const fight = run.fight + 1;
  const next = { ...run, fight, hp: Math.max(1, Math.min(RUN_HP, end.hp)), rounds, match: undefined };
  if (fight >= FIGHTS) return { ...next, stage: "over", won: true };
  return { ...next, stage: "spoils", spoils: { units, upgrades: [...new Set(end.player.active)].filter(canKeep) } };
}

/** What you get back after the fight just won, before any heal reward. */
export const healAfter = (run: Gauntlet) => (isBoss(run.fight - 1) ? BOSS_HEAL : HEAL) + (run.relics.includes("kit") ? KIT_HEAL : 0);

/** Choose what to carry on with, and take the reward. */
export function takeSpoils(run: Gauntlet, unit: number, upgrade?: string): Gauntlet {
  const spoils = run.spoils!;
  const r = run.reward;
  const kept = { ...spoils.units[unit] };
  if (r?.kind === "level") {
    for (let i = 0; i < REWARD_LEVELS; i++) {
      const g = mergeGain(kept.key === "knight" ? "squire" : kept.key, undefined, kept.merges);
      kept.atk += g.atk;
      kept.hp += g.hp;
      kept.merges++;
    }
  }
  return {
    ...run,
    stage: "choose",
    unit: kept,
    upgrade,
    relics: r?.kind === "relic" ? [...run.relics, r.relic] : run.relics,
    gold: r?.kind === "gold" ? REWARD_GOLD : undefined,
    hp: Math.min(RUN_HP, run.hp + healAfter(run) + (r?.kind === "heal" ? REWARD_HEAL : 0)),
    spoils: undefined,
    reward: undefined,
  };
}

/** XP for a run: each fight won, bosses double, a finished run extra, and more on a higher tier. */
export function runXp(run: Pick<Gauntlet, "fight" | "tier">): number {
  let xp = 0;
  for (let f = 0; f < run.fight; f++) xp += isBoss(f) ? 120 : 60;
  if (run.fight >= FIGHTS) xp += 200;
  return Math.round(xp * (1 + 0.25 * (run.tier - 1)));
}

/** A run as one number, for the best so far: 8 for each tier below, plus the fights won. Opens the next tier at a full 8. */
export const runScore = (run: Pick<Gauntlet, "fight" | "tier">) => (run.tier - 1) * FIGHTS + run.fight;
export const MAX_SCORE = TIERS.length * FIGHTS;
export const tiersOpen = (best: number): Tier => Math.min(TIERS.length, 1 + Math.floor(best / FIGHTS)) as Tier;

// --- The saved run ------------------------------------------------------------

const RUN_KEY = "duel-deck:gauntlet";

export function loadRun(): Gauntlet | null {
  try {
    const run = JSON.parse(localStorage.getItem(RUN_KEY) ?? "null") as Gauntlet | null;
    if (!run || run.version !== RUN_VERSION || (run.match && run.match.version !== SAVE_VERSION)) return null;
    if (run.stage === "fight" && !run.match) return null;
    return run;
  } catch {
    return null;
  }
}

export function saveRun(run: Gauntlet | null): void {
  try {
    if (run) localStorage.setItem(RUN_KEY, JSON.stringify(run));
    else localStorage.removeItem(RUN_KEY);
  } catch {
    /* the run just won't outlive the page */
  }
}
