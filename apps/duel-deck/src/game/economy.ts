import { levelOf } from "../engine/units";
import type { AugmentState } from "./augments";

// The gold economy: every match since 2026-12-03 (the user's call; it was a
// match setting, MatchRules.economy, and pick-2 the default). Each side earns
// gold and spends it: cards, rerolls, slots, income, level-2 cards, levels,
// upgrades, bans, heals. First numbers from `pnpm economy`; see "Gold
// economy" in CLAUDE.md.

export const ECON = {
  income: 4,
  /** Won the last round: this much more with the next round's income (the user's call, 2026-12-03). */
  winGold: 2,
  /** A card; each card tier above the first adds `tierExtra`. */
  unit: 2,
  tierExtra: 1,
  /** A reroll beyond the round's free one. */
  reroll: 1,
  /** +1 gold a round per this many held, up to `interestCap`. */
  interestPer: 6,
  interestCap: 2,
  /** A row starts with this many slots and can be bought up to `maxSlots` (maxed units no longer earn slots). */
  startSlots: 4,
  maxSlots: 8,
  /** The first bought slot costs this, each after it `slotStep` more (3, 5, 7, 9). */
  slot: 3,
  slotStep: 2,
  /** The first +1 income costs this; each after it costs `incomeStep` more than the last, plus one more each time (5, 8, 12, 17, 23 …), no limit. */
  income1: 5,
  incomeStep: 3,
  tier2: 10,
  /** Selling pays this, plus a gold per 2 levels. */
  sell: 2,
  // Late-game sinks (2026-12-02, feedback 2026-11-23-82xfbwxi: "more things
  // to do with extra money"): once the slot, income and Lv2 cards are bought
  // and the row is maxed, gold had nothing left to buy.
  /**
   * Level up a placed unit by one (as a merge of its own type would), past
   * the level cap too: the only way past it, since merges stop there. Costs
   * `levelBase` + the unit's level, so a card's merge (2🪙) stays the cheap
   * way to grow below the cap. Replaced Train (+1⚔ +2♥, 4🪙) on 2026-12-03.
   */
  levelBase: 3,
  /** An extra upgrade choice, once a round. */
  upgrade: 12,
  /** Take a unit type out of your own offers for the rest of the match, up to `maxBans`. */
  ban: 8,
  maxBans: 2,
  /** Heal the HP pool by `healShare` of the starting health (at least 5), up to `healsPerRound` a round. */
  heal: 3,
  healShare: 0.025,
  healsPerRound: 2,
} as const;

/** One side's purse. Lives on its AugmentState, so it saves with the match. */
export interface Econ {
  gold: number;
  slots: number;
  /** Income upgrades bought. */
  incomes: number;
  /** Level of the cards it's dealt: 1, or 2 once bought. */
  tier: number;
  /** Unit types this side has banned from its own offers (`offerWeight`). */
  bans?: string[];
  /** The round an extra upgrade was last bought (one a round). */
  upgradeAt?: number;
  /** Heals bought this round, and the HP they actually restored (sent online: the other device adds it to its view of this pool). */
  heals?: number;
  healed?: number;
  /** Gold for winning the last round, paid with the next round's income (`settleRound` sets it, `earnRound` pays and clears it). */
  winBonus?: number;
  /**
   * Online: this side's own HP pool as it stood at Battle. The other device
   * adopts it, because heals (capped at the start) and Bloodpact's cost
   * (floored at 1) don't commute at those limits, and a bought upgrade can
   * come after a heal on one device and before it on the other.
   */
  pool?: number;
}

export function econOf(state: AugmentState): Econ {
  return (state.econ ??= { gold: 0, slots: ECON.startSlots, incomes: 0, tier: 1 });
}

export const interestOf = (gold: number) => Math.min(ECON.interestCap, Math.floor(gold / ECON.interestPer));

/** What a side will earn next round, as things stand (a round won since adds `winGold`). */
export const earnings = (e: Econ) => ECON.income + e.incomes + interestOf(e.gold) + (e.winBonus ?? 0);

/** What a round paid, piece by piece (the round stats' Gold tab). */
export interface Earned {
  /** Gold held when it was paid (interest is on this). */
  held: number;
  base: number;
  income: number;
  interest: number;
  win: number;
  total: number;
}

/** A new round's gold, interest on what was kept included. Returns the breakdown. */
export function earnRound(state: AugmentState): Earned {
  const e = econOf(state);
  const paid: Earned = { held: e.gold, base: ECON.income, income: e.incomes, interest: interestOf(e.gold), win: e.winBonus ?? 0, total: earnings(e) };
  // No limit on gold held (the user's call, 2026-12-03; it was 30, then 40).
  // Interest stops at `interestCap`, so saving still tops out.
  e.gold += paid.total;
  e.winBonus = 0;
  e.heals = 0;
  e.healed = 0;
  return paid;
}

/** HP one heal restores, for a match's starting health. */
export const healAmount = (startHp: number) => Math.max(5, Math.round(startHp * ECON.healShare));

/** Whether this purse can buy a heal now (the pool's fullness is the caller's check). */
export const canHeal = (e: Econ) => e.gold >= ECON.heal && (e.heals ?? 0) < ECON.healsPerRound;

/**
 * Buy a heal: pays, restores up to `healAmount` without passing the start, and
 * records what it restored. Returns the HP gained (0: nothing bought).
 */
export function buyHeal(e: Econ, hp: number, startHp: number): number {
  const gain = Math.min(healAmount(startHp), startHp - hp);
  if (gain <= 0 || !canHeal(e)) return 0;
  e.gold -= ECON.heal;
  e.heals = (e.heals ?? 0) + 1;
  e.healed = (e.healed ?? 0) + gain;
  return gain;
}

export const canBan = (e: Econ) => e.gold >= ECON.ban && (e.bans?.length ?? 0) < ECON.maxBans;
export const canBuyUpgrade = (e: Econ, round: number) => e.gold >= ECON.upgrade && e.upgradeAt !== round;

export const cardPrice = (e: Econ) => ECON.unit + (e.tier - 1) * ECON.tierExtra;

/** Cards this purse can buy. */
export const affordable = (e: Econ) => Math.floor(e.gold / cardPrice(e));

/** The next +1 income's price: 5, 8, 12, 17, 23 … (each step one more than the last). */
export function incomeCost(e: Econ): number {
  let cost = ECON.income1;
  for (let i = 0; i < e.incomes; i++) cost += ECON.incomeStep + i;
  return cost;
}

/** The next slot's price (3, 5, 7, 9), or null at `maxSlots`. */
export const slotCost = (e: Econ): number | null =>
  e.slots >= ECON.maxSlots ? null : ECON.slot + (e.slots - ECON.startSlots) * ECON.slotStep;

/** Gold to level up a unit with this many merges by one. */
export const levelCost = (merges: number) => ECON.levelBase + levelOf(merges);

export const sellValue = (merges: number) => ECON.sell + Math.floor(levelOf(merges) / 2);
