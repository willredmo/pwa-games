import { insertUnit, makeUnit, mergeGain, sideUnits } from "../engine/board";
import { resolveRound } from "../engine/combat";
import type { Board, Side, Unit } from "../engine/types";
import { OFFER_KEYS } from "../engine/units";
import { OFFERED_AUGMENTS, createAugmentState, takeAugment, type AugmentState } from "./augments";
import { econOf, levelCost } from "./economy";
import { ENEMY, PLAYER, newBoard, refreshForRound } from "./match";

// The daily challenge (2026-11-02, a player's idea): one round, the same for
// everyone on a given UTC day. Since 2026-12-03 it's gold-driven (the user's
// call): the day's units are all level 1 and free to place, the row starts
// with `CH_START_SLOTS` slots, and a gold budget buys levels (as in a match,
// 3 + the level), the day's upgrades (`CH_UPGRADE` each, any of them) and
// more slots (3, 5, 7). Then fight one fixed enemy row. Retry as often as you like.
//
// Everything comes from a seed made from the date, and the engine has no
// randomness, so every device builds the same challenge and the same fights.
// Units and upgrades ignore progression: a challenge can use anything.
//
// Difficulty is easy, medium or hard (from the seed), and measured rather than
// guessed: `dailyChallenge` samples random answers through the real engine and
// keeps the first enemy row whose share of winning answers lands in the band.

export type ChallengeLevel = "easy" | "medium" | "hard";

export interface ChallengeUnit {
  key: string;
  level: number;
}

export interface Challenge {
  /** UTC date, "YYYY-MM-DD". */
  day: string;
  difficulty: ChallengeLevel;
  /** Units to choose from, all level 1, free to place. */
  units: ChallengeUnit[];
  /** Upgrades on offer: buy any of them, `CH_UPGRADE` gold each. */
  upgrades: string[];
  /** Gold to spend on levels, upgrades and slots. */
  gold: number;
  /** Slots the row starts with; more cost `chSlotCost`, up to `CH_MAX_SLOTS`. */
  slots: number;
  /** The enemy's row, front first, and its upgrades. */
  enemy: { row: ChallengeUnit[]; upgrades: string[] };
  /** Share of random answers that win (how hard it measured). */
  winShare: number;
}

/**
 * Your answer: indices into `units` (front first), gold levels bought for each
 * (beyond level 1, by row position), upgrades bought and slots in the row.
 */
export interface ChallengeAnswer {
  row: number[];
  levels?: number[];
  upgrades: string[];
  slots?: number;
}

export const POOL_UNITS = 7;
export const POOL_UPGRADES = 4;
/** The enemy's row size, and the most a row of yours can hold. */
export const SLOTS = 5;
export const CH_START_SLOTS = 3;
export const CH_MAX_SLOTS = 6;
export const CH_GOLD = 30;
export const CH_UPGRADE = 8;
/** The enemy's row: four units, so a 3-slot start with gold to spend can match it. */
export const ENEMY_ROW = 4;

/** The next slot's price in a challenge (3, 5, 7), or null at the most. */
export const chSlotCost = (slots: number): number | null =>
  slots >= CH_MAX_SLOTS ? null : 3 + (slots - CH_START_SLOTS) * 2;

/** What an answer costs: its slots, upgrades and levels. */
export function answerCost(ch: Challenge, a: ChallengeAnswer): number {
  let cost = a.upgrades.length * CH_UPGRADE;
  for (let s = ch.slots; s < (a.slots ?? ch.slots); s++) cost += chSlotCost(s) ?? 0;
  for (const extra of a.levels ?? []) for (let m = 0; m < extra; m++) cost += levelCost(m);
  return cost;
}
/** How many past days can be played (today included). */
export const PAST_DAYS = 90;

/**
 * Share of full-row answers that should win, per difficulty. Measured on full
 * rows since 2026-11-12: a player always fills the row, and the old sample
 * (3–5 units) counted rows nobody plays, so "easy" days had 72–100% of full
 * rows winning.
 */
const BANDS: Record<ChallengeLevel, [number, number]> = {
  easy: [0.4, 0.6],
  medium: [0.15, 0.3],
  hard: [0.03, 0.1],
};
const SAMPLES = 120;
const TRIES = 24;
/** Fresh draws of the day's upgrades when the choice turns out not to matter. */
const UPGRADE_DRAWS = 4;
/** Rows each upgrade pair is fought on, to see whether the choice matters. */
const PAIR_ROWS = 40;

/**
 * Upgrades a one-round fight can show: no choose-a-unit ones, nothing that
 * reads earlier rounds or the HP pools, nothing that only pays over a match.
 * Warlord counts upgrades held (+1 per 4) and a challenge holds two, so it
 * could never do anything.
 */
const ONE_ROUND = new Set(["momentum", "overwhelm", "desperate-measures", "berserkers-rally", "bloodpact", "living-fortress", "warlord"]);
export const CHALLENGE_UPGRADES = OFFERED_AUGMENTS.filter(
  (a) => !a.target && a.category !== "strategy" && !ONE_ROUND.has(a.id),
).map((a) => a.id);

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

/** The round an answer makes, ready to fight: both rows placed, upgrades applied. */
export function challengeRound(ch: Challenge, answer: ChallengeAnswer): { board: Board; player: AugmentState; enemy: AugmentState } {
  const board = newBoard();
  const mine = answer.row.map((i, at) => grownUnit({ key: ch.units[i].key, level: ch.units[i].level + (answer.levels?.[at] ?? 0) }, PLAYER));
  const theirs = ch.enemy.row.map((u) => grownUnit(u, ENEMY));
  // Every board is a gold board: the row holds what the answer paid for, the enemy's its row.
  const slots = Math.max(answer.slots ?? ch.slots, mine.length);
  board.mods = { player: { capacity: slots }, enemy: { capacity: theirs.length } };
  mine.forEach((u, i) => insertUnit(board, PLAYER, 0, i, u));
  theirs.forEach((u, i) => insertUnit(board, ENEMY, 0, i, u));
  const player = createAugmentState();
  const enemy = createAugmentState();
  econOf(player).slots = slots;
  econOf(enemy).slots = theirs.length;
  for (const id of answer.upgrades) takeAugment(player, id, mine);
  for (const id of ch.enemy.upgrades) takeAugment(enemy, id, theirs);
  refreshForRound(board, player, enemy);
  return { board, player, enemy };
}

/** Whether an answer wins (the player holds the row). */
export const answerWins = (ch: Challenge, answer: ChallengeAnswer): boolean =>
  resolveRound(challengeRound(ch, answer).board).roundWinner === PLAYER;

/**
 * A random answer that spends the budget: maybe a slot or more, a full row of
 * the day's units in a random order, then random purchases (a level on a
 * random unit, or an upgrade not yet bought) until nothing more is affordable.
 */
function randomAnswer(r: () => number, ch: Challenge): ChallengeAnswer {
  let gold = ch.gold;
  let slots = ch.slots;
  const extraSlots = Math.floor(r() * (CH_MAX_SLOTS - ch.slots + 1));
  for (let i = 0; i < extraSlots; i++) {
    const c = chSlotCost(slots);
    if (c === null || c > gold) break;
    gold -= c;
    slots++;
  }
  const row = sample(r, ch.units.map((_, i) => i), Math.min(slots, ch.units.length));
  const levels = row.map(() => 0);
  const upgrades: string[] = [];
  for (let guard = 0; guard < 40; guard++) {
    const opts: (() => void)[] = [];
    const at = Math.floor(r() * row.length);
    const lc = levelCost(ch.units[row[at]].level - 1 + levels[at]);
    if (lc <= gold) opts.push(() => { gold -= lc; levels[at]++; });
    const left = ch.upgrades.filter((u) => !upgrades.includes(u));
    if (left.length && CH_UPGRADE <= gold) opts.push(() => { gold -= CH_UPGRADE; upgrades.push(pick(r, left)); });
    if (!opts.length) break;
    pick(r, opts)();
  }
  return { row, levels, upgrades, slots };
}

/**
 * Share of random full rows that win. Stops early, at each `CHECK_EVERY`
 * samples, once the share is clearly outside `band` (`CLEAR` past its
 * edge): most tries are far off, and fights are the generator's whole cost.
 */
function winShareOf(ch: Challenge, seed: string, band: [number, number]): number {
  const r = rng(seed);
  let won = 0;
  for (let i = 1; i <= SAMPLES; i++) {
    if (answerWins(ch, randomAnswer(r, ch))) won++;
    if (i % CHECK_EVERY === 0 && i < SAMPLES && (won / i > band[1] + CLEAR || won / i < band[0] - CLEAR)) return won / i;
  }
  return won / SAMPLES;
}
const CHECK_EVERY = 30;
const CLEAR = 0.12;

/**
 * The day's upgrades that never changed a result: over the same random
 * answers, each fought with and without the card (its cost aside). A dead card
 * is one a player can buy and see nothing come of it.
 */
export function choiceCheck(ch: Challenge, seed: string, rows = PAIR_ROWS): { dead: string[] } {
  const r = rng(seed);
  const answers = Array.from({ length: rows }, () => randomAnswer(r, ch));
  const dead = ch.upgrades.filter((id) =>
    answers.every((a) => {
      const without = a.upgrades.filter((u) => u !== id);
      return answerWins(ch, { ...a, upgrades: without }) === answerWins(ch, { ...a, upgrades: [...without, id] });
    }),
  );
  return { dead };
}

/**
 * What an upgrade does to a row of these units, before any fight: how many
 * units' numbers or keywords it changes, and whether it changes the side's
 * mods. Rows of `SLOTS` taken from the front and the back of the list cover
 * every unit. 0 units and no mods: it can't matter (a Lancer upgrade with no
 * Lancers, Warlord).
 */
function touches(units: ChallengeUnit[], side: Side, id: string): { units: number; of: number; mods: boolean } {
  const rows = units.length <= SLOTS ? [units] : [units.slice(0, SLOTS), units.slice(-SLOTS)];
  let changed = 0;
  let of = 0;
  let mods = false;
  const look = (ups: string[], row: ChallengeUnit[]) => {
    const board = newBoard();
    board.mods = { player: { capacity: SLOTS }, enemy: { capacity: SLOTS } };
    const placed = row.map((u) => grownUnit(u, side));
    placed.forEach((u, i) => insertUnit(board, side, 0, i, u));
    const st = createAugmentState();
    econOf(st).slots = SLOTS;
    for (const up of ups) takeAugment(st, up, placed);
    const none = createAugmentState();
    if (side === PLAYER) refreshForRound(board, st, none);
    else refreshForRound(board, none, st);
    return {
      units: sideUnits(board, side).map((u) => JSON.stringify([u.atk, u.maxHp, u.traits ?? {}])),
      mods: JSON.stringify(board.mods?.[side] ?? {}),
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

const matters = (t: { units: number; mods: boolean }) => t.units > 0 || t.mods;

/**
 * The day's upgrades: four that each do something for the pool, and at most
 * one that boosts every unit, since two of those make an obvious pair
 * (a 2026-11-12 review: Hawk eye plus any other won 72–95%, the rest 0–11%).
 */
function drawUpgrades(r: () => number, usable: Map<string, { units: number; of: number }>): string[] {
  const out: string[] = [];
  let broadTaken = false;
  for (const id of sample(r, [...usable.keys()], usable.size)) {
    if (out.length >= POOL_UPGRADES) break;
    const t = usable.get(id)!;
    const isBroad = t.units === t.of;
    if (isBroad && broadTaken) continue;
    broadTaken ||= isBroad;
    out.push(id);
  }
  return out;
}

/** `n` upgrades for the enemy that each do something for its row, checked one at a time as drawn. */
function enemyUpgrades(r: () => number, row: ChallengeUnit[], n: number): string[] {
  const out: string[] = [];
  for (const id of sample(r, CHALLENGE_UPGRADES, CHALLENGE_UPGRADES.length)) {
    if (out.length >= n) break;
    if (matters(touches(row, ENEMY, id))) out.push(id);
  }
  return out;
}

/** What a card that changed no sampled fight costs a draw. */
const DEAD_COST = 0.1;

const LEVELS = ["easy", "medium", "hard"] as const;
const seedOf = (day: string) => `duel-deck:challenge:${day}`;

/** A day's difficulty without building it (the seed's first draw), for the calendar. */
export const difficultyOf = (day: string): ChallengeLevel => pick(rng(seedOf(day)), LEVELS);

const cache = new Map<string, Challenge>();

/**
 * The challenge for a day. Deterministic: every device gets the same one.
 *
 * Built in two loops. The outer one draws the day's upgrades (only ones that
 * do something for the pool). The inner one deals enemy rows (with upgrades
 * that do something for that row), nudging their levels until the share of
 * random full rows that win is in the difficulty's band. Then the upgrade
 * choice has to matter: the best pair must beat the worst by `SPREAD` and
 * every card must change some sampled fight, or the upgrades are drawn again. The closest day found is kept if none passes.
 */
export function dailyChallenge(day: string): Challenge {
  const hit = cache.get(day);
  if (hit) return hit;
  const r = rng(seedOf(day));
  const difficulty = pick(r, LEVELS);
  // Your units are all level 1 (gold buys their levels); the enemy's are
  // tuned around what a budget of levels makes.
  const base = 2;
  const units: ChallengeUnit[] = Array.from({ length: POOL_UNITS }, () => ({ key: pick(r, OFFER_KEYS), level: 1 }));
  // What each upgrade does for the pool, once: the ones that do nothing are never dealt.
  const usable = new Map(
    CHALLENGE_UPGRADES.map((id) => [id, touches(units, PLAYER, id)] as const).filter(([, t]) => matters(t)),
  );
  const [lo, hi] = BANDS[difficulty];
  let best: Challenge | null = null;
  let bestMiss = Infinity;
  for (let d = 0; d < UPGRADE_DRAWS; d++) {
    const upgrades = drawUpgrades(r, usable);
    let inBand: Challenge | null = null;
    // Each try deals a fresh enemy row, then nudges its levels toward the band:
    // up when too many answers win, down when too few. Full rows win more than
    // the old mixed sample, so the enemy starts a level higher.
    let lift = { easy: 0, medium: 1, hard: 2 }[difficulty];
    for (let t = 0; t < TRIES; t++) {
      const row: ChallengeUnit[] = Array.from({ length: ENEMY_ROW }, () => ({
        key: pick(r, OFFER_KEYS),
        level: Math.max(1, base + lift + Math.floor(r() * 3) - 1),
      }));
      const enemyUps = enemyUpgrades(r, row, difficulty === "easy" ? 1 : 2);
      const ch: Challenge = { day, difficulty, units, upgrades, gold: CH_GOLD, slots: CH_START_SLOTS, enemy: { row, upgrades: enemyUps }, winShare: 0 };
      ch.winShare = winShareOf(ch, `${day}:${d}:${t}`, BANDS[difficulty]);
      const miss = ch.winShare < lo ? lo - ch.winShare : ch.winShare > hi ? ch.winShare - hi : 0;
      // Never a day nobody can win: zero sampled wins isn't proof, so skip it.
      if (ch.winShare > 0 && miss === 0) {
        inBand = ch;
        break;
      }
      // Out of band: still the fallback if nothing better turns up (a dull choice counts as half a band).
      if (ch.winShare > 0 && miss + 0.5 < bestMiss) [best, bestMiss] = [ch, miss + 0.5];
      // A big miss moves two levels: one at a time took ~20 tries on some days.
      const step = miss > 0.25 ? 2 : 1;
      lift += ch.winShare > hi ? step : -step;
    }
    if (!inBand) continue;
    const { dead } = choiceCheck(inBand, `${day}:${d}:pairs`);
    const short = DEAD_COST * dead.length;
    if (short === 0) {
      best = inBand;
      break;
    }
    if (short < bestMiss) [best, bestMiss] = [inBand, short];
  }
  // Every try lost every sample (very unlikely): fall back to the weakest row.
  best ??= { day, difficulty, units, upgrades: [...usable.keys()].slice(0, POOL_UPGRADES), gold: CH_GOLD, slots: CH_START_SLOTS, enemy: { row: units.slice(0, 3).map((u) => ({ ...u, level: 1 })), upgrades: [] }, winShare: 1 };
  cache.set(day, best);
  return best;
}

// --- This device's results --------------------------------------------------------

const RESULTS_KEY = "duel-deck:challenges";

export interface ChallengeResult {
  tries: number;
  /** When it was first won (ms), if it has been. */
  wonAt?: number;
  /** Tries it took to win. */
  wonIn?: number;
}

export function loadResults(): Record<string, ChallengeResult> {
  try {
    return JSON.parse(localStorage.getItem(RESULTS_KEY) ?? "{}") ?? {};
  } catch {
    return {};
  }
}

/** Record one try at a day's challenge. Returns the updated results. */
export function recordTry(day: string, won: boolean): Record<string, ChallengeResult> {
  const all = loadResults();
  const cur = all[day] ?? { tries: 0 };
  const tries = cur.tries + 1;
  all[day] = { tries, ...(cur.wonAt ? { wonAt: cur.wonAt, wonIn: cur.wonIn } : won ? { wonAt: Date.now(), wonIn: tries } : {}) };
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
