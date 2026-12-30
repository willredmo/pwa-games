import { levelOf } from "../engine/units";
import type { AugmentState } from "./augments";
import { LOAN } from "./commanders";

// The gold economy: every match since 2026-12-03 (the user's call; it was a
// match setting, MatchRules.economy, and pick-2 the default). Each side earns
// gold and spends it: cards, rerolls, slots, income, Luck, levels,
// upgrades, bans, heals. First numbers from `pnpm economy`; see "Gold
// economy" in CLAUDE.md.

export const ECON = {
  income: 4,
  /**
   * Catch-up gold: lost the last round and at least `lossGap` of the starting
   * health behind, this much more with the next round's income. Until
   * 2026-12-17 the round's *winner* got it (feedback 10j0ldki: no way back once
   * someone leads). Paid for every loss, it cancelled small leads so well
   * that most silver upgrades were worth nothing (`pnpm lab`).
   */
  lossGold: 2,
  lossGap: 0.15,
  /** A card, whatever its level. The round's first is free (the user's call, 2026-12-30: always something to do). */
  unit: 2,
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
  /**
   * Luck (the user's call, 2026-12-30; it replaced buying level-2 cards for
   * 10, after which every card cost 1 more): each step deals more level-2 and
   * level-3 cards (`LUCK_ODDS`), at the same price a card. Against a side that
   * never buys it, buying wins 62% (`pnpm sim --no-luck=enemy`); at 6 to 14 with
   * better odds it won 90%, so nobody could skip it.
   */
  luck: [8, 11, 14, 17, 20],
  /**
   * Selling pays this, plus a gold per 2 levels. Was 2 until cards could
   * arrive at level 3: one card must never sell for more than it cost.
   */
  sell: 1,
  // Late-game sinks (2026-12-02, feedback 2026-11-23-82xfbwxi: "more things
  // to do with extra money"): once the slot, income and Luck are bought
  // and the row is maxed, gold had nothing left to buy.
  /**
   * Level up a placed unit by one (as a merge of its own type would), past
   * the level cap too: the only way past it, since merges stop there. Costs
   * `levelBase` + the unit's level, so a card's merge (2🪙) stays the cheap
   * way to grow below the cap. Replaced Train (+1⚔ +2♥, 4🪙) on 2026-12-03.
   */
  levelBase: 3,
  /**
   * Past the level cap each gold level costs this much more per level over
   * it (2026-12-05 balance review: unlimited levels turned Merchant gold into
   * Lv31-50 carries).
   */
  levelOverCap: 2,
  /**
   * An extra upgrade choice, once a round, priced by the round's rarity
   * (feedback 2ihi2nfc, 2026-12-05: was a flat 12). See `upgradeCost`.
   */
  upgrade: { silver: 8, gold: 12, prismatic: 16 } as Record<"silver" | "gold" | "prismatic", number>,
  /** Take a unit type out of your own offers for the rest of the match, up to `maxBans`. */
  ban: 8,
  /** Each ban costs this much more than the last (8, 12, 16, 20). */
  banStep: 4,
  maxBans: 4,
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
  /** Luck bought (0 to `MAX_LUCK`): how often its cards come at level 2 or 3. */
  luck?: number;
  /** This round's free card has been taken. */
  freeUsed?: boolean;
  /** Unit types this side has banned from its own offers (`offerWeight`). */
  bans?: string[];
  /** The only unit types this side is dealt (a daily challenge's), absent: all of them. */
  only?: string[];
  /** The round an extra upgrade was last bought (one a round). */
  upgradeAt?: number;
  /** Paid unit rerolls this round (`rerollAt`): each costs 1 more than the last (feedback x4xzax6u). */
  rerollsBought?: number;
  rerollAt?: number;
  /** Heals bought this round, and the HP they actually restored (sent online: the other device adds it to its view of this pool). */
  heals?: number;
  healed?: number;
  /** Catch-up gold for the last round, paid with the next round's income (`settleRound` sets it, `earnRound` pays and clears it). */
  lossBonus?: number;
  /** Trade units' gold from the last round (Merchants, bounties, the Levy, the Trade Guild), paid with the next income (`settleTrade`). */
  trade?: number;
  /** Gold the enemy's Tax collectors levied: taken off the next income. */
  taxed?: number;
  /** Bargain is held: the first card paid for each round costs 1 less, while `dealReady`. */
  bargain?: boolean;
  dealReady?: boolean;
  /** Training grounds: gold off every gold level. */
  lessons?: number;
  /** Compound interest, Banker: how much further interest goes, and the gold held for each +1 (`interestStep`). */
  interestUp?: number;
  interestPer?: number;
  /** War bonds: rounds still to be paid `BOND_GOLD`. */
  bonds?: number;
  /** A Banker's Loan: rounds still to repay `LOAN.repay`. */
  loan?: number;
  /** Last reserves: gold waiting for the next income, and that it's been used. */
  reserves?: number;
  reservesUsed?: boolean;
  /** Scavenger: units sell for more, and the last round paid `salvaged` for its kills. */
  salvage?: boolean;
  salvaged?: number;
  /** Round events (game/events.ts): Gold mines, extra levels on the next card, and what the next sale is multiplied by. */
  mine?: number;
  /** The Tax Office (a Gauntlet boss): a levy every round, whatever is on its row. */
  office?: number;
  recruit?: number;
  sale?: number;
  /** The last round's row was a Trade Guild: interest goes up to `interestCap` + 1 this payday. */
  guild?: boolean;
  /**
   * Online: this side's own HP pool as it stood at Battle. The other device
   * adopts it, because heals (capped at the start) and Bloodpact's cost
   * (floored at 1) don't commute at those limits, and a bought upgrade can
   * come after a heal on one device and before it on the other.
   */
  pool?: number;
}

export function econOf(state: AugmentState): Econ {
  return (state.econ ??= { gold: 0, slots: ECON.startSlots, incomes: 0 });
}

type Interest = Pick<Econ, "interestUp" | "interestPer">;
export const COMPOUND_PER = 4;
/** Gold held for each +1 of interest. (A save from before `interestPer` only has `interestUp` from Compound interest.) */
export const interestStep = (e: Interest = {}) => e.interestPer ?? (e.interestUp ? COMPOUND_PER : ECON.interestPer);
/** Interest on `gold`: `guild` and the purse's own perks raise how far it goes. */
export const interestOf = (gold: number, guild = false, e: Interest = {}) =>
  Math.min(ECON.interestCap + (guild ? 1 : 0) + (e.interestUp ?? 0), Math.floor(gold / interestStep(e)));

// --- Economy upgrades (2026-12-17). Each sets its perk on the purse when taken,
// so every price and payday reads it from there, on both devices. ---
/** War bonds: paid when taken, and at the start of each of the next `BOND_ROUNDS` rounds. */
export const BOND_GOLD = 3;
export const BOND_ROUNDS = 2;
/** Last reserves: this much gold, once, after a round that leaves you under this share of your starting health. */
export const RESERVES_GOLD = 16;
export const RESERVES_BELOW = 0.5;
/** Piggy bank: Hoarders count this much more gold than you hold. */
export const PIGGY_GOLD = 8;

/** Health behind the enemy from which a lost round pays `lossGold` (30 of 200). */
export const catchUpGap = (startHp: number) => Math.round(startHp * ECON.lossGap);

/** What a side will earn next round, as things stand (a round lost while well behind adds `lossGold`; Trade gold and levies too). Never below 0. */
export const earnings = (e: Econ) =>
  Math.max(0, ECON.income + e.incomes + interestOf(e.gold, e.guild, e) + (e.lossBonus ?? 0) + upgradeGold(e) + (e.trade ?? 0) - (e.taxed ?? 0) - loanDue(e));

/** What a Banker's Loan takes from this payday. */
export const loanDue = (e: Econ) => ((e.loan ?? 0) > 0 ? LOAN.repay : 0);

/** What War bonds, Last reserves, the Scavenger and Gold mines pay next round. */
export const upgradeGold = (e: Econ) => ((e.bonds ?? 0) > 0 ? BOND_GOLD : 0) + (e.reserves ?? 0) + (e.salvaged ?? 0) + (e.mine ?? 0);

// --- Trade units (2026-12-03) ---------------------------------------------
/** The Trade Guild (5 Trade units on the row): this much gold a round, and interest up to one more. */
export const GUILD_GOLD = 2;
const lv = (merges: number) => merges + 1;
/**
 * Most Trade gold (units and the Guild together) a side earns in a round, and
 * the most one side's levy takes (2026-12-05 balance review: stacked levies
 * zeroed Hard's income and multiplied Merchant gold ran past 100 a round).
 */
export const TRADE_GOLD_CAP = 10;
export const LEVY_CAP = 4;
/**
 * A Merchant's gold: 1 on the row (+1 every 4 levels), +1 if it was standing
 * at the end, +2 at Mastery, +2 with Trade route,
 * +1 more standing with Market stall. Added, not multiplied.
 */
export const merchantGold = (merges: number, standing: boolean, mastered: boolean, boost = false, stall = false) =>
  1 + Math.floor((lv(merges) - 1) / 4) + (standing ? 1 + (stall ? 1 : 0) : 0) + (mastered ? 2 : 0) + (boost ? 2 : 0);
/**
 * A Hoarder's bonus from gold held: +1 attack (and +2 health) per 4 gold (3
 * mastered), up to 5 + a level every 2. Dragon's hoard: per 3 gold (2
 * mastered), and up to 4 more. (Per 5, up to 4, until 2026-12-17: feedback
 * g6u7jatm, 35-40% in the sim.)
 */
export const hoardOf = (merges: number, gold: number, mastered: boolean, boost = false) => {
  const per = (mastered ? 3 : 4) - (boost ? 1 : 0);
  const atk = Math.min(5 + Math.floor(merges / 2) + (boost ? 4 : 0), Math.floor(gold / per));
  return { atk, hp: atk * 2 };
};
/** A Bounty hunter's gold for its kills: 1 a kill (2 mastered), up to 3 kills a round + 1 every 3 levels. Dead or alive: no cap, and 1 more a kill. */
export const bountyGold = (merges: number, kills: number, mastered: boolean, boost = false) =>
  (boost ? kills : Math.min(kills, 3 + Math.floor(merges / 3))) * ((mastered ? 2 : 1) + (boost ? 1 : 0));
/**
 * What a standing Tax collector collects for you: 2, +1 every 4 levels, +1 at
 * Mastery. Only a side's best one collects that, at most `LEVY_CAP`
 * (settleTrade); Iron ledger doubles it. Every other one standing earns
 * `EXTRA_TAX` (feedback nrtm3myz). Since 1.28.1 (the user's call) it takes
 * nothing from the enemy: it used to cut the enemy's next income by as much.
 */
export const EXTRA_TAX = 1;
export const levyOf = (merges: number, mastered: boolean) => 2 + Math.floor((lv(merges) - 1) / 4) + (mastered ? 1 : 0);
/** How many times a level's stats a gold level gives a Golden golem (2, 3 mastered; 2 more with Midas core). */
export const golemGoldMultiplier = (mastered: boolean, boost = false) => (mastered ? 3 : 2) + (boost ? 2 : 0);

/** What a round paid, piece by piece (the round stats' Gold tab). */
export interface Earned {
  /** Gold held when it was paid (interest is on this). */
  held: number;
  /** Gold held per +1 interest, and the most it pays. */
  per: number;
  most: number;
  base: number;
  income: number;
  interest: number;
  lost: number;
  /** War bonds, Last reserves and the Scavenger. */
  upgrades: number;
  /** Trade units' gold, and what the enemy's levy took. */
  trade: number;
  taxed: number;
  /** A Banker's Loan being repaid. */
  loan: number;
  total: number;
}

/** A new round's gold, interest on what was kept included. Returns the breakdown. */
export function earnRound(state: AugmentState): Earned {
  const e = econOf(state);
  const paid: Earned = { held: e.gold, per: interestStep(e), most: ECON.interestCap + (e.guild ? 1 : 0) + (e.interestUp ?? 0), base: ECON.income, income: e.incomes, interest: interestOf(e.gold, e.guild, e), lost: e.lossBonus ?? 0, upgrades: upgradeGold(e), trade: e.trade ?? 0, taxed: e.taxed ?? 0, loan: loanDue(e), total: earnings(e) };
  // No limit on gold held (the user's call, 2026-12-03; it was 30, then 40).
  // Interest stops at `interestCap`, so saving still tops out.
  e.gold += paid.total;
  e.lossBonus = 0;
  if (e.bonds) e.bonds--;
  if (e.loan) e.loan--;
  e.reserves = 0;
  e.salvaged = 0;
  e.freeUsed = false;
  e.dealReady = !!e.bargain;
  e.trade = 0;
  e.taxed = 0;
  e.guild = false;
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

/** The next ban's price: 8, then 4 more each time. */
export const banCost = (e: Econ) => ECON.ban + ECON.banStep * (e.bans?.length ?? 0);
export const canBan = (e: Econ) => (e.bans?.length ?? 0) < ECON.maxBans && e.gold >= banCost(e);
/** The extra upgrade's price at a rarity (absent = silver). */
export const upgradeCost = (rarity?: string) => ECON.upgrade[(rarity as keyof typeof ECON.upgrade) ?? "silver"] ?? ECON.upgrade.silver;
export const canBuyUpgrade = (e: Econ, round: number, rarity?: string) => e.gold >= upgradeCost(rarity) && e.upgradeAt !== round;

/** The next paid unit reroll this round: 1, 2, 3… (back to 1 next round). */
export const rerollCost = (e: Econ, round: number) => ECON.reroll + (e.rerollAt === round ? (e.rerollsBought ?? 0) : 0);
export function payReroll(e: Econ, round: number): void {
  e.gold -= rerollCost(e, round);
  e.rerollsBought = (e.rerollAt === round ? (e.rerollsBought ?? 0) : 0) + 1;
  e.rerollAt = round;
}

/** The next card's price: the round's first is free (Bargain: the first paid one is 1 less). */
export const cardPrice = (e: Econ) => (e.freeUsed ? ECON.unit - (e.dealReady ? 1 : 0) : 0);

/** Buy one card. */
export function payCard(e: Econ): void {
  if (!e.freeUsed) {
    e.freeUsed = true;
    return;
  }
  e.gold -= cardPrice(e);
  e.dealReady = false;
}

/** Cards this purse can take with `gold` of what it holds (all of it by default), the free one included. */
export const affordable = (e: Econ, gold = e.gold) =>
  (e.freeUsed ? 0 : 1) + Math.max(0, Math.floor((gold + (e.dealReady ? 1 : 0)) / ECON.unit));

/** Out of 100 cards, how many come at level 1, 2 and 3, by Luck bought. */
export const LUCK_ODDS: readonly (readonly [number, number, number])[] = [
  [100, 0, 0],
  [80, 20, 0],
  [65, 30, 5],
  [52, 38, 10],
  [40, 43, 17],
  [30, 45, 25],
];
export const MAX_LUCK = LUCK_ODDS.length - 1;
export const luckOf = (e?: Econ) => Math.min(MAX_LUCK, e?.luck ?? 0);
/** The next Luck's price, or null at the most. */
export const luckCost = (e: Econ): number | null => (luckOf(e) >= MAX_LUCK ? null : ECON.luck[luckOf(e)]);
/** A Luck's odds in words: "80% Lv1 · 20% Lv2". */
export const oddsText = (luck: number) =>
  LUCK_ODDS[luck].map((p, i) => (p ? `${p}% Lv${i + 1}` : "")).filter(Boolean).join(" · ");
/** The level one card is dealt at. */
export function rollLevel(luck: number): number {
  const [, two, three] = LUCK_ODDS[luck];
  if (two + three === 0) return 1;
  const r = Math.random() * 100;
  return r < three ? 3 : r < three + two ? 2 : 1;
}

/** The next +1 income's price: 5, 8, 12, 17, 23 … (each step one more than the last). */
export function incomeCost(e: Econ): number {
  let cost = ECON.income1;
  for (let i = 0; i < e.incomes; i++) cost += ECON.incomeStep + i;
  return cost;
}

/** The next slot's price (3, 5, 7, 9), or null at `maxSlots`. */
export const slotCost = (e: Econ): number | null =>
  e.slots >= ECON.maxSlots ? null : ECON.slot + (e.slots - ECON.startSlots) * ECON.slotStep;

/** A gold level-up: `levelBase` + the unit's level, and `levelOverCap` more per level at or past `levelCap`; `e`'s Training grounds take some off. */
export const levelCost = (merges: number, levelCap = Infinity, e?: Econ) =>
  Math.max(1, ECON.levelBase - (e?.lessons ?? 0)) + levelOf(merges) + ECON.levelOverCap * Math.max(0, levelOf(merges) - levelCap + 1);

/** What a unit sells for. A card's unit never sells for more than the card's 2 (level 3 at most), or buying to sell would be free gold: a Fire sale's triple is once. */
export const sellValue = (merges: number, e?: Econ) => (e?.salvage ? levelOf(merges) : ECON.sell + Math.floor(levelOf(merges) / 2)) * (e?.sale ?? 1);
