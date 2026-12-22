import { insertUnit, makeUnit, mergeGain, sideUnits } from "../engine/board";
import type { Side, Unit } from "../engine/types";
import { OFFER_KEYS, UNITS } from "../engine/units";
import { OFFERED_AUGMENTS, createAugmentState, getAugment, rarityOf, takeAugment } from "./augments";
import { takeCommander } from "./commanders";
import { earnRound, econOf } from "./economy";
import { BOSSES, FOES, bossRules, canKeep, getFoe, unitAt, type Foe } from "./gauntlet";
import { ENEMY, OFFER_COUNT, PLAYER, newBoard, refreshForRound, rollOffer, type Difficulty } from "./match";
import { SAVE_VERSION, type SavedMatch } from "./save";

// The daily challenge: the same fight for everyone on a given UTC day.
//
// Since 1.30.0 (the user's call, 2026-12-21: "like one of the gauntlet fights
// with multiple rounds") it's a whole match against a themed CPU opponent, as
// a Gauntlet fight is: both sides start with their own health, play rounds of
// shop and battle until one runs out, and the opponent is only dealt its own
// units. What makes it the day's: everyone gets the same opponent, its
// starting row and upgrades, the same seven unit types to be dealt (`units`,
// held through `Econ.only`), the same four upgrades to choose two from before
// the fight (held all match; fights deal no upgrades, as in the Gauntlet), and
// the same round events. The shop's draws are still random.
//
// Everything comes from a seed made from the date. Units and upgrades ignore
// progression: a challenge can use anything. Difficulty (easy, medium, hard:
// the seed's first draw) sets the opponent's health, starting row and skill
// (`SPEC`); hard days are boss days. Until 1.30.0 a challenge was one round
// against a fixed row, measured by sampling answers; see CLAUDE.md.

export type ChallengeLevel = "easy" | "medium" | "hard";
export const LEVEL_LABEL: Record<ChallengeLevel, string> = { easy: "Easy", medium: "Medium", hard: "Hard" };

export interface ChallengeUnit {
  key: string;
  level: number;
}

export interface Challenge {
  /** UTC date, "YYYY-MM-DD". */
  day: string;
  difficulty: ChallengeLevel;
  /** The opponent (a `Foe` id from game/gauntlet.ts). */
  foe: string;
  /** The only unit types you're dealt. */
  units: string[];
  /** Upgrades on offer before the fight: choose `CH_PICKS`. */
  upgrades: string[];
  /** Your health, and the opponent's. */
  hp: number;
  foeHp: number;
  /** The opponent's starting row, front first, its upgrades, and the unit types it's dealt. */
  row: ChallengeUnit[];
  foeUpgrades: string[];
  foeUnits: string[];
  /** Whether it fights with its commander. */
  commander: boolean;
  skill: Difficulty;
}

export const POOL_UNITS = 7;
export const POOL_UPGRADES = 4;
export const CH_PICKS = 2;
/** Your health in a challenge. */
export const CH_HP = 60;
/** How many past days can be played (today included). */
export const PAST_DAYS = 90;

/**
 * The opponent by difficulty: its health, its lead unit's level, how many
 * more units stand behind it and at what level, other types mixed into its
 * cards (fewer types merge faster), and its skill. Tuned with `pnpm daily`.
 */
export const SPEC: Record<ChallengeLevel, { hp: number; lead: number; more: number; level: number; extra: number; skill: Difficulty; commander: boolean; upgrades: boolean }> = {
  easy: { hp: 45, lead: 2, more: 0, level: 1, extra: 5, skill: "normal", commander: false, upgrades: false },
  medium: { hp: 50, lead: 2, more: 1, level: 1, extra: 3, skill: "normal", commander: true, upgrades: true },
  hard: { hp: 60, lead: 2, more: 1, level: 1, extra: 2, skill: "normal", commander: true, upgrades: true },
};
/** The Swarm's share of that health: eight slots are worth a lot (as in the Gauntlet). */
const SWARM_HP = 0.45;

/** Today's day key (UTC). */
export function dayKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

/** The `n` days before `day`, newest first, `day` included. */
export function pastDays(day = dayKey(), n = PAST_DAYS): string[] {
  const t = Date.parse(`${day}T00:00:00Z`);
  return Array.from({ length: n }, (_, i) => dayKey(new Date(t - i * 86_400_000)));
}

/** A small seeded PRNG (mulberry32), seeded by FNV-1a over the text. */
function rng(text: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T,>(r: () => number, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];

function sample<T>(r: () => number, xs: readonly T[], n: number): T[] {
  const pool = [...xs];
  const out: T[] = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return out;
}

/** A unit grown to `level` by merges of its own type. */
export function grownUnit(u: ChallengeUnit, side: Side): Unit {
  const unit = makeUnit(u.key, side);
  for (let m = 0; m < u.level - 1; m++) {
    const g = mergeGain(u.key, 0.5, unit.merges);
    unit.baseAtk += g.atk;
    unit.baseMaxHp += g.hp;
    unit.merges += 1;
  }
  return unit;
}

/**
 * Upgrades a challenge can offer: ones a Gauntlet run could carry (`canKeep`:
 * they act for as long as they're held, no choose-a-unit, no health cost),
 * and nothing that needs upgrade choices to come, since a challenge deals none.
 */
const NOT_OFFERED = new Set(["warlord"]);
export const CHALLENGE_UPGRADES = OFFERED_AUGMENTS.filter((a) => canKeep(a.id) && !NOT_OFFERED.has(a.id)).map((a) => a.id);

/**
 * What an upgrade does to a row of these units, before any fight: how many
 * units' numbers or keywords it changes, and whether it changes the side's
 * mods. 0 units and no mods: it can't matter for this pool (a Lancer upgrade
 * with no Lancers).
 */
function touches(keys: string[], id: string): { units: number; of: number; mods: boolean } {
  const rows = keys.length <= 5 ? [keys] : [keys.slice(0, 5), keys.slice(-5)];
  let changed = 0;
  let of = 0;
  let mods = false;
  const look = (ups: string[], row: string[]) => {
    const board = newBoard();
    board.mods = { player: { capacity: 5 }, enemy: { capacity: 5 } };
    const placed = row.map((k) => makeUnit(k, PLAYER));
    placed.forEach((u, i) => insertUnit(board, PLAYER, 0, i, u));
    const st = createAugmentState();
    econOf(st).slots = 5;
    for (const up of ups) takeAugment(st, up, placed);
    refreshForRound(board, st, createAugmentState());
    return {
      units: sideUnits(board, PLAYER).map((u) => JSON.stringify([u.atk, u.maxHp, u.traits ?? {}])),
      mods: JSON.stringify(board.mods?.[PLAYER] ?? {}),
    };
  };
  for (const row of rows) {
    const before = look([], row);
    const after = look([id], row);
    of += before.units.length;
    changed += before.units.filter((u, i) => u !== after.units[i]).length;
    if (before.mods !== after.mods) mods = true;
  }
  return { units: changed, of, mods };
}

/**
 * The day's upgrades: gold ones (the middle rarity, so no card is plainly the
 * best), each doing something for the day's units, at most one that boosts
 * every unit alike, and none ruling out another. Short of gold ones, silver
 * then prismatic fill in.
 */
function drawUpgrades(r: () => number, units: string[]): string[] {
  const out: string[] = [];
  let broadTaken = false;
  for (const rarity of ["gold", "silver", "prismatic"] as const) {
    const pool = CHALLENGE_UPGRADES.filter((id) => rarityOf(getAugment(id)!) === rarity);
    for (const id of sample(r, pool, pool.length)) {
      if (out.length >= POOL_UPGRADES) return out;
      const clash = out.some((o) => getAugment(o)?.excludes?.includes(id) || getAugment(id)?.excludes?.includes(o));
      if (clash) continue;
      const t = touches(units, id);
      if (t.units === 0 && !t.mods) continue;
      const isBroad = t.units === t.of;
      if (isBroad && broadTaken) continue;
      broadTaken ||= isBroad;
      out.push(id);
    }
  }
  return out;
}

const LEVELS = ["easy", "medium", "hard"] as const;
const seedOf = (day: string) => `duel-deck:challenge:${day}`;

/** A day's difficulty without building it (the seed's first draw), for the calendar. */
export const difficultyOf = (day: string): ChallengeLevel => pick(rng(seedOf(day)), LEVELS);

const cache = new Map<string, Challenge>();

/** The challenge for a day. Deterministic: every device gets the same one. */
export function dailyChallenge(day: string): Challenge {
  const hit = cache.get(day);
  if (hit) return hit;
  const r = rng(seedOf(day));
  const difficulty = pick(r, LEVELS);
  const spec = SPEC[difficulty];
  // Hard days are boss days (not the Mirror: it copies a run you don't have).
  const foe = pick(r, difficulty === "hard" ? BOSSES.filter((b) => b.id !== "mirror") : FOES);
  // Your seven types, with something to stand at the front.
  let units = sample(r, OFFER_KEYS, POOL_UNITS);
  for (let t = 0; t < 20 && !units.some((k) => UNITS[k].archetype === "defense"); t++) units = sample(r, OFFER_KEYS, POOL_UNITS);
  const upgrades = drawUpgrades(r, units);
  const others = sample(r, OFFER_KEYS.filter((k) => !foe.units.includes(k)), spec.extra);
  const behind = sample(r, foe.units, foe.units.length);
  const row: ChallengeUnit[] = [
    { key: foe.units[0], level: spec.lead },
    ...Array.from({ length: spec.more }, (_, i) => ({ key: behind[i % behind.length], level: spec.level })),
  ];
  const ch: Challenge = {
    day,
    difficulty,
    foe: foe.id,
    units,
    upgrades,
    hp: CH_HP,
    foeHp: Math.round(spec.hp * (foe.id === "swarm" ? SWARM_HP : 1)),
    row,
    foeUpgrades: foe.boss || spec.upgrades ? foe.upgrades : [],
    foeUnits: [...foe.units, ...others],
    commander: foe.boss || spec.commander,
    skill: spec.skill,
  };
  cache.set(day, ch);
  return ch;
}

export const foeOf = (ch: Challenge): Foe => getFoe(ch.foe)!;

/**
 * The fight, as a saved match at round 1: both sides' health, the opponent's
 * row placed with its upgrades and commander, your `picks` held, and your
 * cards held to the day's units. Game resumes it, as it does a Gauntlet fight.
 */
export function startChallenge(ch: Challenge, picks: string[]): SavedMatch {
  const foe = foeOf(ch);
  const board = newBoard({ startHp: ch.hp, upgrades: false, unlocks: "all" });
  board.foeHp = ch.foeHp;
  board.hp = { player: ch.hp, enemy: ch.foeHp };
  const player = createAugmentState();
  const enemy = createAugmentState();
  const purse = econOf(player);
  purse.only = [...ch.units];

  const theirs = econOf(enemy);
  if (ch.commander) takeCommander(enemy, foe.commander);
  bossRules(foe, enemy);
  theirs.bans = OFFER_KEYS.filter((k) => !ch.foeUnits.includes(k));
  const row = ch.row.map((u) => unitAt(u.key, u.level, ENEMY));
  theirs.slots = Math.max(theirs.slots, row.length);

  board.mods = { player: { capacity: purse.slots }, enemy: { capacity: theirs.slots } };
  refreshForRound(board, player, enemy);
  row.forEach((u, i) => insertUnit(board, ENEMY, 0, i, u));
  for (const id of picks) takeAugment(player, id, [], ch.hp);
  for (const id of ch.foeUpgrades) takeAugment(enemy, id, row, ch.hp);
  earnRound(player);
  earnRound(enemy);
  refreshForRound(board, player, enemy);
  return {
    version: SAVE_VERSION,
    board,
    round: 1,
    offer: rollOffer(OFFER_COUNT, player),
    player,
    enemy,
    difficulty: ch.skill,
    seed: `duel-deck:daily:${ch.day}`,
  };
}

// --- The fight in progress (one at a time) ------------------------------------

const FIGHT_KEY = "duel-deck:daily";

export interface ChallengeFight {
  day: string;
  picks: string[];
  match: SavedMatch;
}

export function loadFight(): ChallengeFight | null {
  try {
    const f = JSON.parse(localStorage.getItem(FIGHT_KEY) ?? "null") as ChallengeFight | null;
    return f && f.match?.version === SAVE_VERSION ? f : null;
  } catch {
    return null;
  }
}

export function saveFight(f: ChallengeFight | null): void {
  try {
    if (f) localStorage.setItem(FIGHT_KEY, JSON.stringify(f));
    else localStorage.removeItem(FIGHT_KEY);
  } catch {
    /* the fight just won't outlive the page */
  }
}

// --- This device's results --------------------------------------------------------

const RESULTS_KEY = "duel-deck:challenges";

export interface ChallengeResult {
  tries: number;
  /** When it was first won (ms), if it has been. */
  wonAt?: number;
  /** Tries it took to win. */
  wonIn?: number;
  /** The best win: your health left, then the fewest rounds (since 1.30.0). */
  best?: { hp: number; rounds: number };
  /** The closest loss: the opponent's health left. */
  closest?: number;
  /** The upgrades chosen last time, chosen again for the next fight. */
  picks?: string[];
}

/** How a fight ended. */
export interface ChallengeEnd {
  won: boolean;
  /** Your health left, and the opponent's. */
  hp: number;
  foeHp: number;
  rounds: number;
}

/** Whether `a` beats the best win so far. */
export const betterWin = (a: { hp: number; rounds: number }, b?: { hp: number; rounds: number }) =>
  !b || a.hp > b.hp || (a.hp === b.hp && a.rounds < b.rounds);

export function loadResults(): Record<string, ChallengeResult> {
  try {
    return JSON.parse(localStorage.getItem(RESULTS_KEY) ?? "{}") ?? {};
  } catch {
    return {};
  }
}

/** Record one fight of a day's challenge. Returns the updated results. */
export function recordTry(day: string, end: ChallengeEnd, picks?: string[]): Record<string, ChallengeResult> {
  const all = loadResults();
  const cur = all[day] ?? { tries: 0 };
  const tries = cur.tries + 1;
  const next: ChallengeResult = { ...cur, tries, ...(picks ? { picks } : {}) };
  if (end.won) {
    if (!cur.wonAt) Object.assign(next, { wonAt: Date.now(), wonIn: tries });
    const win = { hp: Math.max(0, end.hp), rounds: end.rounds };
    if (betterWin(win, cur.best)) next.best = win;
  } else if (cur.closest === undefined || end.foeHp < cur.closest) next.closest = Math.max(0, end.foeHp);
  all[day] = next;
  // Keep only the playable window.
  const keep = new Set(pastDays());
  for (const d of Object.keys(all)) if (!keep.has(d)) delete all[d];
  try {
    localStorage.setItem(RESULTS_KEY, JSON.stringify(all));
  } catch {
    // Private mode: results last for the page.
  }
  return all;
}
