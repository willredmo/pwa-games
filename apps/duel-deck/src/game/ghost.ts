import { cloneBoard, mergeGain, occupants } from "../engine/board";
import { resolveRound } from "../engine/combat";
import type { Board, Side, Unit } from "../engine/types";
import { MAX_LEVEL } from "../engine/units";
import { createAugmentState, newUpgradeSeed, rollRarity, type AugmentState } from "./augments";
import { aiCommander, dealCommanders, takeCommander } from "./commanders";
import { earnRound } from "./economy";
import { aiEvent, dealEvent, isEventRound, takeEvent } from "./events";
import { START_HP, aiEconomyCommit, aiTakeAugment, isAugmentRound, newBoard, refreshForRound, rulesOf, startHpOf, upgradeTier, type Difficulty } from "./match";
import { settleRound, settleTrade } from "./roundEnd";
import { packCommit, unpackCommit, type Commit } from "../online/room";

// Ghost duels (2026-12-17): play a real player's past match. Every finished
// match with standard settings records the player's side round by round, each
// round exactly the `Commit` an online opponent would have received, and shares
// it (unless the player turned that off). A ghost duel feeds those commits in as
// the enemy's rows: the fight is computed here, so the ghost can't react to you.
// When its recording runs out, its last row keeps levelling at its own pace.
//
// Pure rules here; storage and matching in online/ghosts.ts.

export interface Ghost {
  id: string;
  /** A username, "Guest", or "CPU" for one made on this device. */
  name: string;
  cpu?: boolean;
  /** `ghostPower`: what matching compares. */
  power: number;
  rounds: Commit[];
}

/** Recorded only for matches on standard settings, so a ghost duel never needs other rules. */
export function standardRules(board: Board): boolean {
  const r = rulesOf(board);
  return r.startHp === START_HP && (r.levelCap ?? MAX_LEVEL) === MAX_LEVEL && !r.easy && r.synergies !== false && r.upgrades !== false && r.commanders !== false && r.events !== false;
}

/** A recording needs this many rounds to be worth sharing. */
export const MIN_ROUNDS = 6;
/** The round whose total levels a ghost's power is measured at. */
export const POWER_ROUND = 10;

const levelsOf = (c: Commit) => (c.lanes ?? []).flat().reduce((n, w) => n + (w.merges ?? 0) + 1, 0);

/** Total levels on the row at `POWER_ROUND` (or the last round recorded, scaled to it). */
export function ghostPower(rounds: Commit[]): number {
  if (rounds.length === 0) return 0;
  const at = rounds[Math.min(POWER_ROUND, rounds.length) - 1];
  const levels = levelsOf(at);
  return rounds.length >= POWER_ROUND ? levels : Math.round((levels * POWER_ROUND) / rounds.length);
}

/** Levels a recording gained a round, over its last five. */
export function paceOf(rounds: Commit[]): number {
  const n = rounds.length;
  if (n < 2) return 1;
  const from = rounds[Math.max(0, n - 6)];
  return Math.max(0.5, (levelsOf(rounds[n - 1]) - levelsOf(from)) / (n - 1 - Math.max(0, n - 6)));
}

/**
 * The ghost's row and upgrades for `round`: as recorded, or past the end of
 * the recording its last row with `pace` levels a round added, front to back.
 */
export function ghostRow(ghost: Ghost, round: number, laneCount: number, side: Side, idMap: Map<string, string>): { lanes: Unit[][]; aug: AugmentState; extra: number } {
  const last = ghost.rounds[ghost.rounds.length - 1];
  const c = ghost.rounds[round - 1] ?? last;
  const { lanes, aug } = unpackCommit(c, side, laneCount, idMap);
  delete aug.econ?.pool;
  const extra = round > ghost.rounds.length ? Math.floor((round - ghost.rounds.length) * paceOf(ghost.rounds)) : 0;
  const units = lanes.flat();
  for (let i = 0; i < extra && units.length > 0; i++) {
    const u = units[i % units.length];
    const g = mergeGain(u.key === "knight" ? "squire" : u.key, undefined, u.merges);
    u.baseAtk += g.atk;
    u.baseMaxHp += g.hp;
    u.merges++;
  }
  return { lanes, aug, extra };
}

/** The row a side committed this round, ready to record. */
export const recordCommit = (board: Board, side: Side, round: number, aug: AugmentState): Commit =>
  packCommit(round, Array.from({ length: board.lanes }, (_, l) => occupants(board, side, l)), structuredClone(aug));

// --- Rating -------------------------------------------------------------------

/** Where a new player starts: about a Normal CPU's row at round 10 (14 in `cpuGhost` runs). */
export const START_RATING = 15;
export const RATING_STEP = 2;
export const RATING_MIN = 4;
export const RATING_MAX = 200;
/** A CPU ghost plays Hard above this rating (slower to make: up to ~2 s on a desktop). */
export const HARD_GHOST_FROM = 21;
export const rated = (rating: number, won: boolean) =>
  Math.max(RATING_MIN, Math.min(RATING_MAX, rating + (won ? RATING_STEP : -RATING_STEP)));

// --- CPU ghosts ---------------------------------------------------------------

/**
 * A whole CPU match, recording one side: the pool's filler while few real
 * players have shared one. Hard for a strong player, Normal otherwise.
 */
export function cpuGhost(rating: number): Ghost {
  const skill: Record<Side, Difficulty> = { player: rating >= HARD_GHOST_FROM ? "hard" : "normal", enemy: "normal" };
  const seed = newUpgradeSeed();
  let board = newBoard({});
  const aug: Record<Side, AugmentState> = { player: createAugmentState(), enemy: createAugmentState() };
  for (const s of ["player", "enemy"] as Side[]) takeCommander(aug[s], aiCommander(dealCommanders(seed, s)).id);
  const rounds: Commit[] = [];
  for (let round = 1; round <= 60; round++) {
    const c = cloneBoard(board);
    for (const s of ["player", "enemy"] as Side[]) earnRound(aug[s]);
    if (isEventRound(round)) {
      const deal = dealEvent(seed, round, c, aug.player, aug.enemy, startHpOf(c));
      let left = deal.ids;
      for (const s of [deal.first, deal.first === "player" ? "enemy" : "player"] as Side[]) {
        const id = aiEvent(left, c, s, aug[s], round, startHpOf(c, s));
        left = left.filter((x) => x !== id);
        takeEvent(id, deal, c, s, aug[s], startHpOf(c, s));
      }
    }
    const rarityOf = (s: Side) => rollRarity(seed, upgradeTier(round), aug[s]);
    const had = { player: structuredClone(aug.player), enemy: structuredClone(aug.enemy) };
    for (const s of ["player", "enemy"] as Side[]) if (isAugmentRound(round, aug[s])) aiTakeAugment(c, s, aug[s], rarityOf(s), skill[s], had[s === "player" ? "enemy" : "player"]);
    refreshForRound(c, aug.player, aug.enemy);
    const scout = cloneBoard(c);
    for (const s of ["player", "enemy"] as Side[]) aiEconomyCommit(c, s, aug[s], round, { difficulty: skill[s], oppAug: aug[s === "player" ? "enemy" : "player"], scout }, rarityOf(s));
    refreshForRound(c, aug.player, aug.enemy);
    rounds.push(recordCommit(c, "player", round, aug.player));
    const res = resolveRound(c);
    for (const s of ["player", "enemy"] as Side[]) settleRound(res, s, aug[s], c);
    settleTrade(res, c, aug.player, aug.enemy);
    if (res.matchWinner) break;
    board = cloneBoard(c);
    board.hp = { ...res.board.hp };
  }
  return { id: `cpu-${seed}`, name: "CPU", cpu: true, power: ghostPower(rounds), rounds };
}
