import { hash01, type AugmentState } from "./augments";
import { econOf } from "./economy";

// Commanders (2026-12-17): before round 1 each player picks one of three, a
// small perk for the whole match that points at a plan. Held as
// `AugmentState.commander`, so it saves, travels in an online commit and swaps
// with the phone in pass and play like any upgrade. Perks about gold are set on
// the purse as it's taken, where every price and payday already reads them.

export interface Commander {
  id: string;
  name: string;
  icon: string;
  description: string;
  /** The plan it suits, in a word or two. */
  tag: string;
  /** The CPU plays this one well enough to pick it (it doesn't save gold or sell). */
  cpu: boolean;
}

export const CAPTAIN = { atk: 1, hp: 2 };
export const CHAPLAIN_BONUS = 2;
/** Beacons relay at ×0.1 more per point (they work in percent). */
export const CHAPLAIN_RELAY = CHAPLAIN_BONUS * 10;
export const DRILLMASTER_RATIO = 0.08;
export const BANKER_PER = 5;
export const GAMBLER_REROLLS = 1;
export const SCAVENGER_KILLS = 6;
/** Strategist's first upgrade choice, instead of round 3. */
export const STRATEGIST_ROUND = 2;
export const STRATEGIST_GOLD = 2;

export const COMMANDERS: Commander[] = [
  { id: "captain", name: "Captain", icon: "⚓", tag: "Strong front", cpu: true, description: `Your front unit has +${CAPTAIN.atk} attack and +${CAPTAIN.hp} health.` },
  { id: "quartermaster", name: "Quartermaster", icon: "📦", tag: "Wide row", cpu: true, description: "You start with a 5th slot." },
  { id: "banker", name: "Banker", icon: "🏦", tag: "Save gold", cpu: false, description: `Interest pays +1 for every ${BANKER_PER} gold you hold (not 6), up to +3 (not +2).` },
  { id: "drillmaster", name: "Drillmaster", icon: "🥁", tag: "Merge", cpu: true, description: `Merges give ${50 + DRILLMASTER_RATIO * 100}% of the merged unit's stats, not 50%.` },
  { id: "chaplain", name: "Chaplain", icon: "⛪", tag: "Support", cpu: true, description: `Your Support units' abilities are ${CHAPLAIN_BONUS} stronger.` },
  { id: "scavenger", name: "Scavenger", icon: "🦝", tag: "Win fights, sell", cpu: true, description: `Earn 1 gold after a round where you defeat ${SCAVENGER_KILLS} or more enemies. Selling a unit pays its level plus 1.` },
  { id: "gambler", name: "Gambler", icon: "🎰", tag: "Choose your cards", cpu: false, description: "2 free rerolls each round, not 1." },
  { id: "strategist", name: "Strategist", icon: "🗺️", tag: "Early upgrade", cpu: true, description: `Your first upgrade comes in round ${STRATEGIST_ROUND}, not round 3, and you start with ${STRATEGIST_GOLD} more gold.` },
];

export const getCommander = (id?: string) => COMMANDERS.find((c) => c.id === id);

/**
 * The three dealt to `who` in this match. From the match's seed, not chance, so
 * a reload can't deal three more. Strategist needs upgrades to be on.
 */
export function dealCommanders(seed: string, who: string, upgrades = true): Commander[] {
  return COMMANDERS.filter((c) => upgrades || c.id !== "strategist")
    .map((c) => ({ c, at: hash01(`${seed}:commander:${who}:${c.id}`) }))
    .sort((a, b) => a.at - b.at)
    .slice(0, 3)
    .map((x) => x.c);
}

/** Take a commander: round 1, once. */
export function takeCommander(state: AugmentState, id: string): void {
  state.commander = id;
  const e = econOf(state);
  if (id === "quartermaster") e.slots++;
  if (id === "banker") {
    e.interestUp = (e.interestUp ?? 0) + 1;
    e.interestPer = BANKER_PER;
  }
  if (id === "strategist") e.gold += STRATEGIST_GOLD;
  if (id === "scavenger") e.salvage = true;
}

/** The CPU's pick: any of its three that it knows how to use. */
export function aiCommander(dealt: Commander[]): Commander {
  const able = dealt.filter((c) => c.cpu);
  const pool = able.length > 0 ? able : dealt;
  return pool[Math.floor(Math.random() * pool.length)];
}
