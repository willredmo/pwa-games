import { hash01, levelUp, type AugmentState } from "./augments";
import { sideUnits } from "../engine/board";
import type { Board, Side, Unit } from "../engine/types";
import { econOf } from "./economy";

// Commanders (2026-12-17): before round 1 each player picks one of three, a
// small perk for the whole match that points at a plan. Held as
// `AugmentState.commander`, so it saves, travels in an online commit and swaps
// with the phone in pass and play like any upgrade. Perks about gold are set on
// the purse as it's taken, where every price and payday already reads them.

/**
 * Commanders are switched off (2.0.0, the user's call: the game is simpler
 * without them, but keep the code). This is the one switch: while it's off no
 * side can take a commander, and every rule, power, button and text about them
 * reads "none". Set it to true to bring them back (and bump `PROTOCOL`).
 * `pnpm upgrades` switches it on to check the parked code still works.
 */
let on = false;
export const commandersOn = () => on;
export const setCommanders = (v: boolean) => void (on = v);

export interface Commander {
  id: string;
  name: string;
  /** A small mark for tight spots (chips, the codex index); the portrait is drawn art (ui/CommanderPortrait). */
  icon: string;
  /** The rule it bends, all match. */
  description: string;
  /** Its power: fired from round `POWER_FROM`, then again `POWER_COOLDOWN` rounds after each use. */
  power: Power;
  /** The plan it suits, in a word or two. */
  tag: string;
  /** The CPU plays this one well enough to pick it (it doesn't save gold or sell). */
  cpu: boolean;
}

export interface Power {
  name: string;
  icon: string;
  description: string;
  /** "now": it happens as it's fired (gold, levels, cards); "round": it changes the coming round's fight. */
  when: "now" | "round";
}

// Commanders, 2.0 (2026-12-22, the user's call: "they are just upgrades ... the
// commander should have an ability and special rule change"). Each bends a rule
// for the whole match (applied where that rule lives: applyAugments,
// refreshForRound, the purse, the offer) and has a power the player fires from
// the build screen, on a cooldown.
export const POWER_FROM = 3;
export const POWER_COOLDOWN = 5;

export const CAPTAIN = { atk: 2, hp: 4, rear: 1 };
export const CHAPLAIN_BONUS = 2;
/** Beacons relay at ×0.1 more per point (they work in percent). */
export const CHAPLAIN_RELAY = CHAPLAIN_BONUS * 10;
export const CHAPLAIN_ATTACK = 1;
/** Support units a Chaplain's row needs for Sanctuary. */
export const CHAPLAIN_SANCTUARY = 4;
/** Miracle: a fallen unit stands back up with this share of its health. */
export const MIRACLE_SHARE = 1 / 3;
export const BANKER_PER = 5;
export const LOAN = { gold: 10, repay: 2, rounds: 5 };
/** Levels past the match's cap a Drillmaster's units may merge to. */
export const DRILL_PAST_CAP = 2;
export const DOUBLE_TIME = 1;
export const GAMBLER_REROLLS = 1;
export const LOOT_GOLD = 1;
/** Most enemies a Loot pays for. */
export const LOOT_MAX = 2;
export const SALVAGE_GOLD = 1;
/** Quartermaster's hand. */
export const QUARTERMASTER_HAND = 4;
/** Strategist: upgrade choices every this many rounds. */
export const STRATEGIST_EVERY = 4;

export const COMMANDERS: Commander[] = [
  {
    id: "captain", name: "Captain", icon: "⚓", tag: "Strong front", cpu: true,
    description: `Lead from the front: your front unit has +${CAPTAIN.atk} attack and +${CAPTAIN.hp} health, but your back unit has ${CAPTAIN.rear} less attack.`,
    power: { name: "Broadside", icon: "💥", when: "round", description: "This round your front unit strikes first, and its first blow hits twice as hard." },
  },
  {
    id: "quartermaster", name: "Quartermaster", icon: "📦", tag: "Wide row", cpu: true,
    description: `Extra stores: you start with a 5th slot, but your hand has ${QUARTERMASTER_HAND} cards, not 5.`,
    power: { name: "Resupply", icon: "📦", when: "now", description: "A new hand of 5 cards, all unit types already in your row, and the first card you take is free." },
  },
  {
    id: "banker", name: "Banker", icon: "🏦", tag: "Save gold", cpu: false,
    description: `Compound interest: +1 for every ${BANKER_PER} gold you hold (not 6), up to +3 (not +2), but you never get catch-up gold.`,
    power: { name: "Loan", icon: "💰", when: "now", description: `+${LOAN.gold} gold now, then ${LOAN.repay} less income for the next ${LOAN.rounds} rounds.` },
  },
  {
    id: "drillmaster", name: "Drillmaster", icon: "🥁", tag: "Merge", cpu: true,
    description: `Overdrill: your units can merge up to ${DRILL_PAST_CAP} levels past the level cap.`,
    power: { name: "Double time", icon: "🥁", when: "now", description: `Your lowest-level unit gains ${DOUBLE_TIME} levels.` },
  },
  {
    id: "chaplain", name: "Chaplain", icon: "⛪", tag: "Support", cpu: true,
    description: `Devotion: Support abilities are ${CHAPLAIN_BONUS} stronger and Sanctuary needs ${CHAPLAIN_SANCTUARY} Support units, not 5, but your Attack units have ${CHAPLAIN_ATTACK} less attack.`,
    power: { name: "Miracle", icon: "✨", when: "round", description: "This round, each of your units that falls stands back up once, with a third of its health." },
  },
  {
    id: "scavenger", name: "Scavenger", icon: "🦝", tag: "Win fights, sell", cpu: true,
    description: `Salvage: selling a unit pays its level plus 1, and a lost round pays ${SALVAGE_GOLD} gold.`,
    power: { name: "Loot", icon: "🦝", when: "round", description: `This round, each enemy you defeat pays you ${LOOT_GOLD} gold, up to ${LOOT_MAX}.` },
  },
  {
    id: "gambler", name: "Gambler", icon: "🎰", tag: "Choose your cards", cpu: false,
    description: "House rules: 2 free rerolls each round, not 1, but you can't freeze cards.",
    power: { name: "All in", icon: "🎲", when: "round", description: "This round the loser takes double damage, whether that's you or them." },
  },
  {
    id: "strategist", name: "Strategist", icon: "♟️", tag: "Better upgrades", cpu: true,
    description: `Long game: your upgrade choices are one rarity higher, but come every ${STRATEGIST_EVERY} rounds, not 3.`,
    power: { name: "Ambush", icon: "♟️", when: "round", description: "This round the enemy's class bonus is off, and its upgrades do nothing for its front unit." },
  },
];

/** The commander with this id; none while they're switched off. */
export const getCommander = (id?: string) => (on ? COMMANDERS.find((c) => c.id === id) : undefined);

/** While they're switched off: forget one held by a match, ghost or run from before 2.0.0. */
export function dropCommander(state: AugmentState): void {
  if (on) return;
  delete state.commander;
  delete state.powerAt;
  delete state.powerOn;
  delete state.supply;
  if (state.econ) {
    delete state.econ.salvage;
    delete state.econ.salvaged;
    delete state.econ.loan;
  }
}

/**
 * The three dealt to `who` in this match. From the match's seed, not chance, so
 * a reload can't deal three more. Strategist needs upgrades to be on.
 */
export function dealCommanders(seed: string, who: string, upgrades = true): Commander[] {
  // Order is part of the deal: keep "strategist" as the id even though its look changed.
  return COMMANDERS.filter((c) => upgrades || c.id !== "strategist")
    .map((c) => ({ c, at: hash01(`${seed}:commander:${who}:${c.id}`) }))
    .sort((a, b) => a.at - b.at)
    .slice(0, 3)
    .map((x) => x.c);
}

/** Take a commander: round 1, once. Does nothing while they're switched off. */
export function takeCommander(state: AugmentState, id: string): void {
  if (!on) return;
  state.commander = id;
  const e = econOf(state);
  if (id === "quartermaster") e.slots++;
  if (id === "banker") {
    e.interestUp = (e.interestUp ?? 0) + 1;
    e.interestPer = BANKER_PER;
  }
  if (id === "scavenger") e.salvage = true;
}

/** The CPU's pick: any of its three that it knows how to use. */
export function aiCommander(dealt: Commander[]): Commander {
  const able = dealt.filter((c) => c.cpu);
  const pool = able.length > 0 ? able : dealt;
  return pool[Math.floor(Math.random() * pool.length)];
}

// --- Powers ----------------------------------------------------------------

/** The round `state`'s power is next ready (it can't be fired before `POWER_FROM`). */
export const powerReadyAt = (state: AugmentState) => (state.powerAt ? state.powerAt + POWER_COOLDOWN : POWER_FROM);

/** Whether `state`'s commander can fire its power in `round` (and hasn't this round). */
export const powerReady = (state: AugmentState, round: number) => !!getCommander(state.commander) && round >= powerReadyAt(state);

/** Whether `state` fired a round-long power for the coming fight (cleared by `settleRound`). */
export const powerOn = (state: AugmentState | undefined, id: string) => !!state?.powerOn && state.commander === id;

/** The lowest-level unit (front-most on a tie): Double time's. */
export function drillTarget(board: Board, side: Side): Unit | undefined {
  return sideUnits(board, side).reduce<Unit | undefined>((a, u) => (!a || u.merges < a.merges ? u : a), undefined);
}

/** Whether the power would do anything now (Double time and Resupply need a unit on the row). */
export function powerUsable(state: AugmentState, board: Board, side: Side, round: number): boolean {
  if (!powerReady(state, round)) return false;
  if (state.commander === "drillmaster" || state.commander === "quartermaster") return sideUnits(board, side).length > 0;
  return true;
}

/**
 * Fire `state`'s power in `round`. "now" powers happen here (gold, levels; a
 * Resupply sets `supply`, and the caller deals the new hand from it); a round
 * power sets `powerOn`, which the fight reads. Both travel online on the
 * augment state, the levels on the units. Returns whether it fired.
 */
export function usePower(state: AugmentState, board: Board, side: Side, round: number): boolean {
  if (!powerUsable(state, board, side, round)) return false;
  state.powerAt = round;
  const e = econOf(state);
  switch (state.commander) {
    case "banker":
      e.gold += LOAN.gold;
      e.loan = (e.loan ?? 0) + LOAN.rounds;
      break;
    case "drillmaster": {
      const u = drillTarget(board, side);
      if (u) levelUp(u, DOUBLE_TIME, { state, board, side, id: "double-time" });
      break;
    }
    case "quartermaster":
      state.supply = [...new Set(sideUnits(board, side).map((u) => (u.key === "knight" ? "squire" : u.key)))];
      e.dealReady = true;
      break;
    default:
      state.powerOn = true;
  }
  return true;
}

/** The CPU fires its power as soon as it's ready (and would do something). */
export function aiUsePower(state: AugmentState, board: Board, side: Side, round: number): boolean {
  if (!state.commander || !powerUsable(state, board, side, round)) return false;
  // A loan the CPU can't plan around: only while it has little gold.
  if (state.commander === "banker" && econOf(state).gold > 8) return false;
  // All in only while ahead on health, when doubling helps it finish.
  if (state.commander === "gambler" && board.hp[side] < board.hp[side === "player" ? "enemy" : "player"]) return false;
  return usePower(state, board, side, round);
}
