// What a unit's ability and an upgrade do *right now*: the texts the cards
// show in a match, built from the same traits, purse and row the engine reads,
// so a number on a card is the number the fight will use. The fixed texts
// (`UNITS[key].ability.text`, `AugmentDef.description`) are the level 1 / no
// match forms: `pnpm upgrades` checks a level 1 unit reads the same both ways.
import { capacityOf, mergeGain, sideUnits } from "../engine/board";
import type { Board, Side, Unit, UnitTraits } from "../engine/types";
import { MAX_LEVEL, UNITS, UNIT_KEYS, innateTraits, isMastered } from "../engine/units";
import { hasAugment, mergeRatioFor, unitsAffectedBy, type AugmentContext, type AugmentDef, type AugmentState } from "./augments";
import { LEVY_CAP, PIGGY_GOLD, golemGoldMultiplier, hoardOf, interestOf, interestStep, levyOf, merchantGold } from "./economy";
import { startHpOf } from "./match";

/** One side of a match as its cards need it. */
export interface Live {
  state: AugmentState;
  units: Unit[];
  hp: number;
  startHp: number;
  capacity: number;
}

export const liveOf = (board: Board, side: Side, state: AugmentState): Live => ({
  state,
  units: sideUnits(board, side),
  hp: Math.max(0, board.hp[side]),
  startHp: startHpOf(board, side),
  capacity: capacityOf(board, side),
});

const gain = (atk = 0, hp = 0) => [atk ? `+${atk}⚔` : "", hp ? `+${hp}♥` : ""].filter(Boolean).join(" ");
const times = (percent: number) => `×${Math.round(percent) / 100}`;
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

interface AbilityOptions {
  merges?: number;
  cap?: number;
  /** The unit on the board: its finished traits (upgrades included) and stats. */
  unit?: Unit;
  live?: Live;
}

/** A unit's ability in one or two short sentences, with the numbers it has now. */
export function abilityText(key: string, { unit, live, cap = MAX_LEVEL, merges = unit?.merges ?? 0 }: AbilityOptions = {}): string {
  const u = UNITS[key];
  if (!u?.ability) return "";
  const t: UnitTraits = unit?.traits ?? innateTraits(key, merges, cap);
  const master = isMastered(merges, cap);
  const has = (id: string) => !!live && hasAugment(live.state, id);
  // Support abilities name the unit they'll land on, once there is one.
  const at = unit && live ? live.units.findIndex((x) => x.id === unit.id) : -1;
  const ahead = at > 0 ? live!.units[at - 1] : undefined;
  const target = at === 0 ? "itself" : ahead ? `the ${ahead.name} in front` : "the unit in front";
  const Target = target[0].toUpperCase() + target.slice(1);

  switch (key) {
    case "guard":
    case "squire": {
      const what = gain(t.deathBuff?.atk, t.deathBuff?.hp);
      return t.deathBuff?.target === "allies" ? `When it falls, all your units gain ${what} for the round.` : `When it falls, the unit behind gains ${what} for the round.`;
    }
    case "knight":
      return `Takes ${t.damageReduction ?? 0} less per hit. When it falls, all your units gain ${gain(t.deathBuff?.atk, t.deathBuff?.hp)} for the round.`;
    case "striker":
      return `Its first attack ${t.chargeEach ? "on each new enemy" : "each round"} deals +${t.openingBonus}.`;
    case "skirmisher":
      return `Dodges the first ${(t.dodges ?? 1) === 1 ? "attack" : `${t.dodges} attacks`} each round${t.riposte ? ` and strikes back for ${t.riposte}` : ""}${t.feint ? `, gaining +${t.feint}⚔` : ""}.`;
    case "bulwark": {
      const g = t.growOnSurvive ?? {};
      const fortress = has("living-fortress");
      return `Gains ${gain(g.atk, (g.hp ?? 0) + (fortress ? 2 : 0))} for good each round${fortress ? ", even if it falls" : " it survives"}.`;
    }
    case "berserker":
      return `${t.cleaveFull ? "All damage beyond a kill" : `Half the damage beyond a kill, up to ${t.cleaveCap ?? 3},`} hits the next enemy${t.cleaveChain ? ", and carries on if that kills" : ""}.`;
    case "lancer": {
      const deep = 1 + (t.pierceDeeper ?? 0);
      const who = deep === 1 ? "the unit" : deep >= 7 ? "every unit" : `${deep} units`;
      return `Its blows also hit ${who} behind the enemy's front for ${t.pierce}.`;
    }
    case "archer": {
      const shot = unit ? `${Math.max(1, Math.floor((unit.atk * (t.volley ?? 0)) / 100))} (${t.volley}% of its ⚔)` : `${t.volley}% of its ⚔`;
      return `From ${t.volleyAny ? "anywhere behind your front" : "second in line"}, shoots the enemy front for ${shot} every exchange${t.volleySplash ? ", and the unit behind it for half" : ""}.`;
    }
    case "medic":
      return `Heals ${target} ${t.mend}♥${t.mendAtk ? ` and gives +${t.mendAtk}⚔` : ""} after each exchange, ${3 + (t.mendMore ?? 0)} times a round.`;
    case "herald":
      return `${Target} gains ${gain(t.rally, t.rallyHp)} for the round.`;
    case "warden": {
      const more = t.barrierReach ?? 0;
      const also = at !== 0 && [more ? (more === 1 ? "the unit ahead of that" : `the ${more} units ahead of that`) : "", t.barrierSelf ? "the Warden" : ""].filter(Boolean).join(" and ");
      return `${Target} starts the round with a ${t.barrier} shield.${also ? ` So ${more > 1 || (more && t.barrierSelf) ? "do" : "does"} ${also}.` : ""}`;
    }
    case "acolyte": {
      const gift = unit ? Math.floor(unit.maxHp / 2) * (t.lifebond ?? 1) : 0;
      if (at === 0) return `Starts the round with a ${gift} shield. Behind another unit, it gives that unit half its ♥.`;
      const what = unit ? `+${gift}♥` : "half its ♥";
      return `Gives ${what}${t.lifebondAtk ? ` and +${t.lifebondAtk}⚔` : ""} to ${target} for the round${unit ? ", half its own ♥" : ""}${unit && (t.lifebond ?? 1) > 1 ? ` ×${t.lifebond}` : ""}.`;
    }
    case "sentinel":
      return `Sends ${t.reflect}% of every blow back at the attacker.`;
    case "beacon":
      return at === 0
        ? "Does nothing at the front. Behind another unit, it passes support abilities on to it."
        : `Passes on the Rally, Mend, Barrier or Lifebond it gets to ${target}, ${times(t.relay ?? 100)} stronger.`;
    case "merchant": {
      const [away, standing] = [false, true].map((s) => merchantGold(merges, s, master, has("trade-route"), has("market-stall")));
      return `Earns ${away} gold a round, ${standing} if still standing.`;
    }
    case "hoarder": {
      const boost = has("dragons-hoard");
      const per = (master ? 3 : 4) - (boost ? 1 : 0);
      const most = hoardOf(merges, 1e6, master, boost).atk;
      const gold = live?.state.econ?.gold;
      const now = gold === undefined ? null : hoardOf(merges, gold + (has("piggy-bank") ? PIGGY_GOLD : 0), master, boost);
      return `+1⚔ +2♥ for every ${per} gold you hold, up to +${most}⚔.${now ? ` Now ${now.atk ? gain(now.atk, now.hp) : "nothing"}.` : ""}`;
    }
    case "bounty": {
      const each = (master ? 2 : 1) + (has("dead-or-alive") ? 1 : 0);
      return `Each kill pays ${each} gold${has("dead-or-alive") ? "" : `, up to ${count(3 + Math.floor(merges / 3), "kill")} a round`}.`;
    }
    case "taxman":
      return `Earns ${Math.min(LEVY_CAP, levyOf(merges, master)) * (has("iron-ledger") ? 2 : 1)} gold if still standing. Your other Tax collectors earn 1 each.`;
    case "golem": {
      const k = golemGoldMultiplier(master, has("midas-core"));
      if (!unit || !live) return `A level bought with gold gives ×${k} stats.`;
      const g = mergeGain("golem", mergeRatioFor(live.state), merges);
      return `A level bought with gold gives ${gain(g.atk * k, g.hp * k)} (×${k}).`;
    }
    default:
      return u.ability.text;
  }
}

const contextOf = (l: Live, upgrades: number): AugmentContext => ({
  units: l.units,
  ownHp: l.hp,
  enemyUnitCount: 0,
  capacity: l.capacity,
  startHp: l.startHp,
  momentum: l.state.momentum,
  rally: l.state.rally,
  kills: l.state.kills ?? 0,
  lost: !!l.state.lost,
  upgrades,
});

/** Whether an `upgradeNow` line says the upgrade does nothing for this side at the moment (drawn red, not green). */
export const nowIsIdle = (now: string) => /^(nothing yet|none on your row|no Knight|off,|used|all paid|0 gold)/.test(now);

/**
 * What an upgrade is doing for this side right now (or, while it's only on
 * offer, would do), in a few words. Null when its description already says it
 * all, as for a flat bonus to every unit.
 */
export function upgradeNow(a: AugmentDef, l: Live): string | null {
  const held = hasAugment(l.state, a.id);
  const ctx = contextOf(l, l.state.active.length + (held ? 0 : 1));
  const e = l.state.econ;
  const row = l.units.length;
  const all = () => {
    const d = row ? (a.effect?.(l.units[0], 0, ctx) ?? {}) : {};
    return gain(d.atk, d.hp) || "nothing yet";
  };
  switch (a.id) {
    case "momentum": {
      if (!held) return null;
      const left = 3 - (l.state.momentum % 3);
      return `${all()} · ${count(left, "win")} to the next`;
    }
    case "desperate-measures":
      return `${all()} · you've lost ${Math.max(0, l.startHp - l.hp)}♥`;
    case "united-front":
      return `${all()} · ${count(row, "unit")}`;
    case "overwhelm":
      return `${all()} · ${count(ctx.kills, "kill")} last round`;
    case "mixed-formation":
      return `${all()} · ${new Set(l.units.map((u) => u.key)).size} of 5 types`;
    case "berserkers-rally":
      return held ? `${all()} · ${l.state.rally} lost` : null;
    case "full-ranks":
      return `${all()} · ${Math.min(row, l.capacity)} of ${l.capacity} slots`;
    case "warlord":
      return `${all()} · ${count(ctx.upgrades, "upgrade")}${held ? "" : " with this"}`;
    case "underdog":
      return ctx.lost ? `${all()} this round` : "off, you didn't lose last round";
    case "knights-oath":
      return l.units.some((u) => u.key === "knight") ? "on" : "no Knight on your row";
    case "sanctum":
      break;
    case "compound-interest": {
      if (!e) return null;
      const purse = held ? e : { interestUp: (e.interestUp ?? 0) + 3, interestPer: 4 };
      return `${interestOf(e.gold, e.guild, purse)} gold on the ${e.gold} you hold${held ? "" : `, not ${interestOf(e.gold, e.guild, e)}`} (1 per ${interestStep(purse)})`;
    }
    case "war-bonds":
      return !held ? null : e?.bonds ? `${count(e.bonds, "payment")} to come` : "all paid";
    case "bargain":
      return !held ? null : e?.dealReady ? "ready" : "used this round";
    case "last-reserves":
      return !held ? null : e?.reservesUsed ? "used" : `ready, you have ${l.hp}♥`;
  }
  if (a.target || !row) return null;
  // Built around unit types: how many of them you have.
  const keys = unitsAffectedBy(a);
  if (keys.length > 0 && keys.length < UNIT_KEYS.length) {
    const mine = l.units.filter((u) => keys.includes(u.key));
    if (mine.length === 0) return "none on your row";
    const names = [...new Set(mine.map((u) => u.name))];
    return names.length === 1 ? (mine.length === 1 ? `your ${names[0]}` : `your ${mine.length} ${names[0]}s`) : `${mine.length} of your units`;
  }
  // Aimed at a place on the row: who stands there.
  if (["last-stand", "shield-wall", "spearwall", "bloodbond", "mantis-shrimp", "vanguards-vow"].includes(a.id)) return held && a.id === "last-stand" ? null : l.units[0].name;
  if (a.id === "undying") return l.units[row - 1].name;
  const on = l.units.filter((u, i) => {
    const d = a.effect?.(u, i, ctx) ?? {};
    return !!d.atk || !!d.hp || Object.keys(a.traits?.(u, i, ctx) ?? {}).length > 0;
  });
  return on.length > 0 && on.length <= 2 && on.length < row ? on.map((u) => u.name).join(" and ") : null;
}

