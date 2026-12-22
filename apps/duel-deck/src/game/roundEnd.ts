import { LOOT_GOLD, LOOT_MAX, SALVAGE_GOLD, powerOn } from "./commanders";
import type { Board, RoundResult, Side, Unit } from "../engine/types";
import { countBerserkerDeaths, getAugment, hasAugment, type AugmentState } from "./augments";
import { startHpOf } from "./match";
import { ECON, EXTRA_TAX, GUILD_GOLD, RESERVES_BELOW, RESERVES_GOLD, LEVY_CAP, TRADE_GOLD_CAP, bountyGold, catchUpGap, levyOf, merchantGold } from "./economy";
import { capacityOf, levelCapOf, sideUnits } from "../engine/board";
import { isMastered, synergyOf } from "../engine/units";

// Round-end bookkeeping for one side's augments (Momentum stacks, Rally deaths,
// Overwhelm kills, Veteran growth). Shared by App and the balance sim so the two
// can't drift.


/**
 * A permanent stat gain one unit got between rounds, and why, for the
 * "units upgraded" step the next round opens with.
 */
export interface Growth {
  unit: string;
  atk: number;
  hp: number;
  /** Levels gained (choose-a-unit upgrades). */
  levels?: number;
  /** What caused it, e.g. "Veteran" or "Fortify", and its badge. */
  source: string;
  icon: string;
}

/**
 * Extra health Living fortress adds to each Fortify. Without it the upgrade won
 * 56% against no upgrade at all; +1 attack instead, 98% (`pnpm lab`, 2026-12-17).
 */
const FORTRESS_HP = 2;
/** Permanent health a Veteran unit gains for each round it sat out. */
const VETERAN_HP = 3;
/**
 * Update `state` after a round, and apply permanent growth to `committed` (the
 * pre-combat roster the next round is rebuilt from). Mutates both arguments,
 * and `result.board.hp` for Field medic. Returns the pool HP healed; the
 * permanent gains it makes are pushed onto `grew` when given.
 *  - Momentum: +1 if `side` won the round and holds Momentum.
 *  - Berserker's rally: add this side's Berserker deaths if held.
 *  - kills: enemies `side` killed this round (read by Overwhelm next round).
 *  - Veteran: units of `side` in `committed` that never appear as attacker or
 *    target in any attack event gain VETERAN_HP baseMaxHp.
 */
export function settleRound(
  result: RoundResult,
  side: Side,
  state: AugmentState,
  committed: Board,
  grew?: Growth[],
): number {
  if (result.roundWinner === side && hasAugment(state, "momentum")) state.momentum += 1;
  // Catch-up gold: the round's loser, once it's well behind on health. Read from
  // `lead`, not the pools: the winner may already have healed on one device
  // and not yet on the other.
  const lost = !!result.roundWinner && result.roundWinner !== side;
  state.lost = lost; // Underdog
  state.feast = false;
  const looting = powerOn(state, "scavenger");
  // A commander's round-long power lasts the one fight; Resupply's hand one build.
  state.powerOn = false;
  delete state.supply;
  if (state.econ) {
    // A Banker never gets catch-up gold.
    state.econ.lossBonus = lost && state.commander !== "banker" && (result.lead ?? 0) >= catchUpGap(startHpOf(result.board)) ? ECON.lossGold : 0;
    // Last reserves: once, the first round that ends with the pool low.
    if (hasAugment(state, "last-reserves") && !state.econ.reservesUsed && result.board.hp[side] < startHpOf(result.board, side) * RESERVES_BELOW) {
      state.econ.reserves = RESERVES_GOLD;
      state.econ.reservesUsed = true;
    }
  }
  const events = result.ticks.flatMap((t) => t.events);
  if (hasAugment(state, "berserkers-rally")) {
    state.rally += countBerserkerDeaths(events, side);
  }
  state.kills = result.kills?.[side] ?? 0;
  if (state.econ && state.commander === "scavenger") {
    // Salvage: a lost round pays; Loot, each enemy defeated.
    state.econ.salvaged = (lost ? SALVAGE_GOLD : 0) + (looting ? LOOT_GOLD * Math.min(LOOT_MAX, state.kills) : 0);
  }

  if (hasAugment(state, "veteran")) {
    const fought = new Set<string>();
    for (const e of events) {
      if (e.type === "attack") {
        fought.add(e.attacker);
        fought.add(e.target);
      }
    }
    for (const lane of committed.slots[side]) {
      for (const u of lane) {
        if (!u || fought.has(u.id)) continue;
        u.baseMaxHp += VETERAN_HP;
        const def = getAugment("veteran");
        grew?.push({ unit: u.id, atk: 0, hp: VETERAN_HP, source: def?.name ?? "Veteran", icon: def?.icon ?? "🎖️" });
      }
    }
  }

  // Fortify (Bulwark): units that came through the round alive grow
  // permanently — on the committed roster, which the next round is built from.
  // Living fortress: Fortify fires for fallen Bulwarks too, and gives more.
  const fortress = hasAugment(state, "living-fortress");
  const alive = new Set(result.board.slots[side].flat().filter((u) => u).map((u) => u!.id));
  for (const lane of committed.slots[side]) {
    for (const u of lane) {
      const grow = u?.traits?.growOnSurvive;
      if (!u || !grow) continue;
      const isFortress = fortress && u.key === "bulwark";
      if (!alive.has(u.id) && !isFortress) continue;
      const hp = (grow.hp ?? 0) + (isFortress ? FORTRESS_HP : 0);
      u.baseAtk += grow.atk ?? 0;
      u.baseMaxHp += hp;
      grew?.push({ unit: u.id, atk: grow.atk ?? 0, hp, source: "Fortify", icon: "🧱" });
    }
  }

  // Pool healing (War chest and Golden fleece on a win, Field medic every round). Applied to the round result's HP, which is what the next
  // round carries forward.
  let healed = 0;
  const won = result.roundWinner === side;
  const share = state.active.reduce((sum, id) => {
    const def = getAugment(id);
    return sum + (def?.healEachRound ?? 0) + (won ? (def?.healOnWin ?? 0) : 0);
  }, 0);
  const heal = Math.round(share * startHpOf(result.board, side));
  if (heal > 0 && !result.matchWinner) {
    const hp = result.board.hp[side];
    healed = Math.max(0, Math.min(heal, startHpOf(result.board, side) - hp));
    result.board.hp[side] = hp + healed;
  }
  return healed;
}

/** A unit's permanent stats: its base plus any upgrade grant pinned on it. */
export interface Permanent {
  atk: number;
  hp: number;
  merges: number;
}

/** Each unit's permanent stats, by id, to diff with `growthSince`. */
export function permanentStats(units: Unit[], state: AugmentState): Map<string, Permanent> {
  return new Map(
    units.map((u) => {
      const g = state.grants[u.id];
      return [u.id, { atk: u.baseAtk + (g?.atk ?? 0), hp: u.baseMaxHp + (g?.hp ?? 0), merges: u.merges }];
    }),
  );
}

/** What grew between two `permanentStats` snapshots, credited to one source. */
export function growthSince(
  before: Map<string, Permanent>,
  after: Map<string, Permanent>,
  source: string,
  icon: string,
): Growth[] {
  const out: Growth[] = [];
  for (const [id, now] of after) {
    const was = before.get(id);
    if (!was) continue;
    const g: Growth = { unit: id, atk: now.atk - was.atk, hp: now.hp - was.hp, source, icon };
    if (now.merges > was.merges) g.levels = now.merges - was.merges;
    if (g.atk > 0 || g.hp > 0 || g.levels) out.push(g);
  }
  return out;
}

/**
 * Trade units' gold for both sides at once (2026-12-03): Merchants, Bounty
 * hunters' kills, the Tax collector's levy and the Trade Guild. Paid with the
 * next round's income (`earnRound`). Both sides together, from the same
 * result, so every device works out the same numbers in the same order: a
 * levy is a cut to the other side's next income, never gold taken from what
 * it holds (that would depend on which side was settled first).
 */
/** One Trade unit's gold from a round (or the Trade Guild's), for the round stats and the coin pops. */
export interface TradeLine {
  side: Side;
  /** The unit (absent for the Trade Guild). */
  unit?: string;
  key: string;
  merges: number;
  kind: "merchant" | "bounty" | "levy" | "guild";
  gold: number;
  /** Bounty hunter: kills that paid. */
  kills?: number;
}

/** Returns each side's Trade gold, unit by unit (only lines that paid). */
export function settleTrade(result: RoundResult, committed: Board, player: AugmentState, enemy: AugmentState): TradeLine[] {
  const lines: TradeLine[] = [];
  const cap = levelCapOf(committed);
  const events = result.ticks.flatMap((t) => t.events);
  // Who landed the blow that left each unit dead (the last damaging hit on it).
  const lastHit = new Map<string, string>();
  for (const e of events) if (e.type === "attack" && e.damage > 0) lastHit.set(e.target, e.attacker);
  const standing = new Set(
    (["player", "enemy"] as Side[]).flatMap((s) => sideUnits(result.board, s).filter((u) => u.hp > 0).map((u) => u.id)),
  );
  // Fallen units may be gone from the result's lanes: a unit that started the
  // round (the committed rows) and isn't standing at the end fell.
  const dead = new Set(
    (["player", "enemy"] as Side[]).flatMap((s) => sideUnits(committed, s).filter((u) => !standing.has(u.id)).map((u) => u.id)),
  );
  const state = { player, enemy } as const;
  const gain: Record<Side, number> = { player: 0, enemy: 0 };
  const levy: Record<Side, number> = { player: 0, enemy: 0 };
  const guild: Record<Side, boolean> = { player: false, enemy: false };
  for (const side of ["player", "enemy"] as Side[]) {
    if (!state[side].econ) continue;
    const row = sideUnits(committed, side);
    const boost = (id: string) => hasAugment(state[side], id);
    let best: { u: Unit; g: number } | null = null;
    const collectors: Unit[] = [];
    for (const u of row) {
      const mastered = isMastered(u.merges, cap);
      const line = (kind: TradeLine["kind"], gold: number, kills?: number) => {
        if (gold > 0) lines.push({ side, unit: u.id, key: u.key, merges: u.merges, kind, gold, ...(kills ? { kills } : {}) });
      };
      if (u.key === "merchant") {
        const g = merchantGold(u.merges, standing.has(u.id), mastered, boost("trade-route"), boost("market-stall"));
        gain[side] += g;
        line("merchant", g);
      } else if (u.key === "bounty") {
        let kills = 0;
        for (const [target, by] of lastHit) if (by === u.id && dead.has(target)) kills++;
        const g = bountyGold(u.merges, kills, mastered, boost("dead-or-alive"));
        gain[side] += g;
        line("bounty", g, kills);
      } else if (u.key === "taxman" && standing.has(u.id)) {
        // Collections don't stack: only the side's best Tax collector, up to LEVY_CAP.
        const g = Math.min(LEVY_CAP, levyOf(u.merges, mastered));
        if (!best || g > best.g) best = { u, g };
        collectors.push(u);
      }
    }
    if (best) {
      // The rest collect a little more. None of it comes from the enemy.
      for (const u of collectors) {
        if (u === best.u) continue;
        gain[side] += EXTRA_TAX;
        lines.push({ side, unit: u.id, key: u.key, merges: u.merges, kind: "levy", gold: EXTRA_TAX });
      }
      const earn = best.g * (boost("iron-ledger") ? 2 : 1);
      gain[side] += earn;
      lines.push({ side, unit: best.u.id, key: best.u.key, merges: best.u.merges, kind: "levy", gold: earn });
    }
    // The Tax Office (a Gauntlet boss, not a unit) is all that cuts the other side's income.
    levy[side] = state[side].econ?.office ?? 0;
    if (synergyOf(row, capacityOf(committed, side)) === "trade") {
      guild[side] = true;
      gain[side] += GUILD_GOLD;
      lines.push({ side, key: "guild", merges: 0, kind: "guild", gold: GUILD_GOLD });
    }
  }
  for (const side of ["player", "enemy"] as Side[]) {
    const e = state[side].econ;
    if (!e) continue;
    const other: Side = side === "player" ? "enemy" : "player";
    e.trade = Math.min(TRADE_GOLD_CAP, gain[side]);
    e.taxed = state[other].econ ? levy[other] : 0;
    e.guild = guild[side];
  }
  return lines;
}
