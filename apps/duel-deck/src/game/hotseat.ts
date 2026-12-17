import { cloneBoard, occupants, writeLane } from "../engine/board";
import { resolveRound } from "../engine/combat";
import type { Board, RoundResult, Side, Unit } from "../engine/types";
import type { AugmentState } from "./augments";
import { emptyStats, type MatchStats } from "./stats";

// Pass and play: two players, one phone. Whoever holds the phone is always
// "player" (the bottom row), so a match is the normal one with its two sides
// swapped when the phone changes hands.
//
// The second builder of a round works from the board as the round began, never
// from what the first one just did, so nothing the first builder bought can
// show. Their finished row waits in `locked` until both are in. The second
// builder goes first next round, so the phone changes hands once a round.

export type Seat = 0 | 1;

/** What the player without the phone keeps between turns. */
export interface SeatState {
  /** Their last cards, for the ones they froze. */
  offer: string[];
  frozen: number[];
  stats: MatchStats;
}

/** A pass-and-play match's extra state, saved with it. */
export interface Hotseat {
  names: [string, string];
  /** Who holds the phone. */
  seat: Seat;
  /** Building first or second this round. */
  turn: 1 | 2;
  /** The round as it began, with this round's first builder at the bottom. */
  start: { board: Board; aug: AugmentState };
  /** The first builder's finished row and upgrades, while the second builds. */
  locked?: { board: Board; aug: AugmentState };
  other: SeatState;
}

export const emptySeat = (): SeatState => ({ offer: [], frozen: [], stats: emptyStats() });

const NAME_MAX = 12;
/** Names as played: trimmed, and never blank. */
export const seatNames = (names: readonly string[]): [string, string] => [
  names[0]?.trim().slice(0, NAME_MAX) || "Player 1",
  names[1]?.trim().slice(0, NAME_MAX) || "Player 2",
];

export const otherSeat = (s: Seat): Seat => (s === 0 ? 1 : 0);

const turned = (u: Unit, side: Side): Unit => ({ ...u, side });

/** The same board from the other side of the table. Unit ids are kept. */
export function mirrorBoard(board: Board): Board {
  const b = cloneBoard(board);
  const flip = (grid: (Unit | null)[][], side: Side) => grid.map((lane) => lane.map((u) => u && turned(u, side)));
  return {
    ...b,
    slots: { player: flip(b.slots.enemy, "player"), enemy: flip(b.slots.player, "enemy") },
    hp: { player: b.hp.enemy, enemy: b.hp.player },
    ...(b.earnedSlots ? { earnedSlots: { player: b.earnedSlots.enemy, enemy: b.earnedSlots.player } } : {}),
    ...(b.mods ? { mods: { player: b.mods.enemy, enemy: b.mods.player } } : {}),
  };
}

/** Both rows on one board: the second builder's, with the first's locked row and health across from it. */
export function joinRows(mine: Board, locked: Board): Board {
  const b = cloneBoard(mine);
  const theirs = mirrorBoard(locked);
  for (let lane = 0; lane < b.lanes; lane++) writeLane(b, "enemy", lane, occupants(theirs, "enemy", lane));
  b.hp.enemy = theirs.hp.enemy;
  return b;
}

/** A round already fought, as the other player saw it (the engine treats both sides alike). */
export function mirrorFight<T extends { committed: Board; result: RoundResult }>(fight: T): T {
  const committed = mirrorBoard(fight.committed);
  return { ...fight, committed, result: resolveRound(committed) };
}
