import { OFFERED_AUGMENTS, getAugment } from "./augments";
import { START_HP } from "./match";
import type { Look } from "./save";

// The progression track: an account levels up by playing, and each level
// unlocks one thing: an upgrade, or one of the two battle styles. Every unit
// and the `STARTER` upgrades are open from the start (units were on the track
// too until 2026-11-12, when the user opened them all); the rest come one a
// level up to `MAX_LEVEL`, prismatics mostly late.
//
// Pure: no storage, no account. online/progress.ts keeps the XP and decides
// whose unlocks apply (a guest only ever plays with the starters).
//
// Only the player's own offers are gated. The CPU draws from every unit and
// upgrade, and online each device rolls its own offers, so two players with
// different unlocks need nothing synced: only what's taken travels.

/** The last level; XP past it still counts, but there's nothing left to unlock. */
export const MAX_LEVEL = 67;

/** Upgrades everyone has, level 1, signed in or not. */
export const STARTER: readonly string[] = [
  // silver
  "reinforced-plating", "sharpened-edge", "adrenaline", "iron-will", "precision-strikes", "last-stand",
  "executioner", "squires-drill", "knights-oath", "scout", "fusion", "veteran",
  "field-medic", "whetstone", "iron-skin",
  // One for each Trade unit (2026-12-17).
  "market-stall", "piggy-bank", "wanted-poster", "armed-escort", "gilded-core",
  // gold
  "battle-fury", "momentum", "desperate-measures", "thorns", "bastion", "bloodthirst", "war-chest",
  "full-ranks", "choir", "phalanx", "rear-guard", "heros-mark", "vanguards-edge", "bargain",
  // prismatic
  "united-front", "overwhelm", "legion", "champion", "unbreakable", "sabotage", "golden-age", "juggernaut",
  // A prismatic for every unit (2026-12-03): open from the start.
  "unyielding", "blitz", "phantom", "rampage", "war-hymn", "piercing-line", "miracle", "lightwall", "martyr",
  "reckoning", "lighthouse", "order-of-the-realm",
  // The Archer's three (2026-12-21), open from the start like the other unit sets.
  "fletching", "broadhead-arrows", "rain-of-arrows",
];

/** A level's reward. */
export type Reward = { kind: "upgrade"; id: string } | { kind: "style"; id: Look };

const up = (id: string): Reward => ({ kind: "upgrade", id });
const style = (id: Look): Reward => ({ kind: "style", id });

/**
 * What each level unlocks (2 to `MAX_LEVEL`, one each). Every offered upgrade
 * is a starter or on here once, and both styles are on here.
 */
export const TRACK: Readonly<Record<number, Reward>> = {
  2: up("first-strike"),
  3: up("lifesteal"),
  4: up("spearwall"),
  5: up("warlord"),
  6: up("holdout"),
  7: up("shield-wall"),
  8: up("twin-fangs"),
  9: up("duelist"),
  10: up("bloodpact"),
  11: up("long-reach"),
  12: up("last-light"),
  13: up("mantis-shrimp"),
  14: up("opening-salvo"),
  15: up("triage"),
  16: up("mixed-formation"),
  17: up("second-line"),
  18: up("drill-sergeant"),
  19: up("cleave"),
  20: up("iron-curtain"),
  21: up("thick-barrier"),
  22: up("berserkers-rally"),
  23: up("bloodbond"),
  24: up("war-horn"),
  25: up("colossus"),
  26: up("undying"),
  27: style("kawaii"),
  28: up("banner-of-hope"),
  29: up("stimulant"),
  30: up("skewer"),
  31: up("signal-fire"),
  32: up("grievous-wounds"), // was Hawk eye, removed 2026-12-02
  33: up("aegis"),
  34: up("early-knighthood"),
  35: up("avalanche"),
  36: up("field-promotion"),
  37: up("living-fortress"),
  38: up("spiked-line"),
  39: up("commission"),
  40: up("devotion"),
  41: up("blessing"),
  42: up("sanctum"),
  43: style("bloody"),
  44: up("tactician"),
  45: up("blood-moon"),
  46: up("mirror-shield"),
  47: up("heroic-legion"),
  48: up("vengeance"),
  49: up("ironclad"),
  50: up("vanguards-vow"),
  51: up("golden-fleece"),
  52: up("phoenix"),
  53: up("mirror-image"),
  54: up("apotheosis"),
  // The Trade units' prismatics (2026-12-05): five more levels past the old top.
  55: up("trade-route"),
  56: up("dead-or-alive"),
  57: up("dragons-hoard"),
  58: up("iron-ledger"),
  59: up("midas-core"),
  // The gaps (2026-12-17): economy, comebacks, armour, the Skirmisher.
  60: up("underdog"),
  61: up("training-grounds"),
  62: up("guild-charter"),
  63: up("war-bonds"),
  64: up("feint"),
  65: up("compound-interest"),
  66: up("armour-breaker"),
  67: up("last-reserves"),
};


const LISTED = new Map<string, number>([
  ...STARTER.map((id) => [`upgrade:${id}`, 1] as const),
  ["style:normal", 1] as const,
  ...Object.entries(TRACK).map(([lv, r]) => [`${r.kind}:${r.id}`, Number(lv)] as const),
]);

/** The level that unlocks a battle style. */
export const styleUnlockLevel = (look: Look): number => LISTED.get(`style:${look}`) ?? 1;

/** The level that unlocks an upgrade (1 = from the start). An upgrade on no list is open to all. */
export const unlockLevel = (id: string): number => LISTED.get(`upgrade:${id}`) ?? 1;

/** XP to go from `level` to the next: 150 at level 1, +15 a level. */
export const xpToNext = (level: number): number => 150 + 15 * (level - 1);

/** Where `xp` stands on the track. `into`/`need` are this level's progress (need 0 at the top). */
export function levelOf(xp: number): { level: number; into: number; need: number } {
  let level = 1;
  let left = Math.max(0, Math.floor(xp));
  while (level < MAX_LEVEL && left >= xpToNext(level)) {
    left -= xpToNext(level);
    level++;
  }
  return { level, into: level < MAX_LEVEL ? left : 0, need: level < MAX_LEVEL ? xpToNext(level) : 0 };
}

/** The upgrade ids a player who has claimed up to `level` may be offered. */
export function unlockedAt(level: number): Set<string> {
  return new Set(OFFERED_AUGMENTS.filter((a) => unlockLevel(a.id) <= level).map((a) => a.id));
}

/** A level's rewards (one, or none for level 1 and past the top). */
export const rewardsAt = (level: number): Reward[] => (TRACK[level] ? [TRACK[level]] : []);

const STYLE_INFO: Record<Look, { icon: string; name: string; description: string }> = {
  normal: { icon: "⚔️", name: "Normal style", description: "The standard look." },
  kawaii: {
    icon: "🌸",
    name: "Kawaii style",
    description: "Your units turn pink and cute, the battle goes uwu, and nobody dies: they hop away happy. Pick it in Style.",
  },
  bloody: {
    icon: "🩸",
    name: "Bloody style",
    description: "Hits bleed, wounds show as health falls, and defeated units are torn apart. Pick it in Style.",
  },
};

/** How a reward is shown: icon, name, what it does, and a tone (rarity for upgrades). */
export function rewardInfo(r: Reward): { icon: string; name: string; description: string; tone: string } {
  if (r.kind === "upgrade") {
    const a = getAugment(r.id);
    return { icon: a?.icon ?? "⬆", name: a?.name ?? r.id, description: a?.description ?? "", tone: a?.rarity ?? "silver" };
  }
  return { ...STYLE_INFO[r.id], tone: "style" };
}

/**
 * XP for a finished match, before the starting-health scale. Wins earn more.
 * Raised 2026-11-12 (the user: more XP across the board) from 60 and 150.
 */
export const XP_PLAYED = 100;
export const XP_WON = 250;
/** The most one match can award (999 starting health, a win), which the database rules also cap. */
export const MAX_MATCH_XP = 1250;

/**
 * XP for a finished match: more for a win, scaled by the starting health
 * (a 300-health match runs longer than a 100 one, so it earns more). At least 20.
 */
export function matchXp(won: boolean, startHp: number): number {
  const base = won ? XP_WON : XP_PLAYED;
  return Math.min(MAX_MATCH_XP, Math.max(20, Math.round((base * startHp) / START_HP)));
}
