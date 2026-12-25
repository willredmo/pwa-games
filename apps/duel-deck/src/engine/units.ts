import type { Archetype, UnitStats, UnitTraits } from "./types";

// Unit pool — v1 first pass, straight from the tracker doc.
// Melee/front-line only in v1; the Archer (2026-12-21) is the one ranged unit.
//
// `shape` drives the abstract/geometric theming (flat shapes, color encodes
// ownership). `classes` are the tags augments target ("+2 attack to all
// Strikers and Berserkers").

export const UNITS: Record<string, UnitStats> = {
  // Stats were scaled down ~⅓ across the board: merges and augments compound,
  // and the old numbers climbed into the 30s and 40s by mid-match.
  guard: {
    name: "Guard",
    atk: 3,
    maxHp: 6,
    shape: "square",
    classes: ["guard", "tank"],
    archetype: "defense",
    role: "Tanky, absorbs hits, low output",
    ability: { name: "Bodyguard", trigger: "On death", text: "When it falls, the unit behind gains +2♥ for the round.", scaling: "+1♥ every 2 levels" },
    mastery: "All your units gain it.",
  },
  striker: {
    name: "Striker",
    atk: 4,
    maxHp: 4,
    shape: "triangle",
    classes: ["striker", "aggro"],
    archetype: "attack",
    role: "Glass cannon",
    ability: { name: "Charge", trigger: "First attack", text: "Its first attack each round deals +3.", scaling: "+1 damage per level" },
    mastery: "Charges each new enemy.",
  },
  skirmisher: {
    name: "Skirmisher",
    atk: 3,
    maxHp: 2,
    shape: "diamond",
    classes: ["skirmisher"],
    archetype: "attack",
    role: "Balanced all-rounder",
    ability: { name: "Evasion", trigger: "Start of round", text: "Dodges the first attack each round.", scaling: "Strikes back after a dodge: +1 every 2 levels" },
    mastery: "Dodges the first two attacks.",
  },
  bulwark: {
    name: "Bulwark",
    atk: 1,
    maxHp: 11,
    shape: "hexagon",
    classes: ["bulwark", "tank"],
    archetype: "defense",
    role: "Max tank, meant to stall",
    ability: { name: "Fortify", trigger: "End of round", text: "Gains +1♥ for good each round it survives.", scaling: "+1♥ every 2 levels" },
    mastery: "+1⚔ each time too.",
  },
  berserker: {
    name: "Berserker",
    atk: 5,
    maxHp: 3,
    shape: "circle",
    classes: ["berserker", "aggro"],
    archetype: "attack",
    role: "Highest attack, very fragile",
    ability: { name: "Overflow", trigger: "On kill", text: "Half the damage beyond a kill, up to 3, hits the next enemy.", scaling: "Limit +1 per level" },
    mastery: "Carries on again if that kills.",
  },
  // The first unit that wants to stand at the back: it never fights well, but
  // from behind the front it lifts whoever is fighting.
  herald: {
    name: "Herald",
    atk: 1,
    maxHp: 5,
    shape: "star",
    classes: ["herald", "support"],
    archetype: "support",
    role: "Support: lifts the unit in front of it",
    ability: { name: "Rally", trigger: "Start of round", text: "The unit in front gains +3⚔ for the round.", scaling: "+1⚔ every 2 levels" },
    mastery: "Gives as much ♥ too.",
  },
  // Reaches past the front: every blow it lands also stabs the unit behind.
  lancer: {
    name: "Lancer",
    atk: 3,
    maxHp: 5,
    shape: "kite",
    classes: ["lancer"],
    archetype: "attack",
    role: "Reach: hits the front and the unit behind it",
    ability: { name: "Impale", trigger: "On hit", text: "Its blows also hit the unit behind the enemy's front for 1.", scaling: "+1 damage every 2 levels" },
    mastery: "Hits two units behind the front.",
  },
  // The one ranged unit (2026-12-21, the user's call): it fights from second
  // in line, shooting over the front unit at the enemy's.
  archer: {
    name: "Archer",
    atk: 3,
    maxHp: 3,
    shape: "arrow",
    classes: ["archer"],
    archetype: "attack",
    role: "Ranged: shoots from behind the front",
    ability: {
      name: "Volley",
      trigger: "Each exchange",
      text: "From second in line, shoots the enemy front for 75% of its ⚔ every exchange.",
      scaling: "Grows with its ⚔",
    },
    mastery: "Shoots from anywhere behind the front.",
  },
  // Back-row sustain: keeps the front standing from behind.
  medic: {
    name: "Medic",
    atk: 1,
    maxHp: 6,
    shape: "cross",
    classes: ["medic", "support"],
    archetype: "support",
    role: "Support: heals the unit in front of it",
    ability: { name: "Mend", trigger: "After each exchange", text: "Heals the unit in front 3♥ after each exchange, 3 times a round.", scaling: "+1♥ every 2 levels" },
    mastery: "5 times a round.",
  },
  // Burst protection from behind: soaks the first hits the front takes, but
  // never grows the front's health, so it can't stall a round the way
  // uncapped healing did.
  warden: {
    name: "Warden",
    atk: 1,
    maxHp: 6,
    shape: "octagon",
    classes: ["warden", "support"],
    archetype: "support",
    role: "Support: shields the unit in front of it",
    ability: { name: "Barrier", trigger: "Start of round", text: "The unit in front starts the round with a 4 shield.", scaling: "+1 shield per level" },
    mastery: "The unit ahead of that one gets it too.",
  },
  // Gives itself away: half its health moves to the front each round. Big
  // health, no other use, so it wants the back of the row.
  acolyte: {
    name: "Acolyte",
    atk: 1,
    maxHp: 8,
    shape: "drop",
    classes: ["acolyte", "support"],
    archetype: "support",
    role: "Support: gives half its health to the unit in front of it",
    ability: { name: "Lifebond", trigger: "Start of round", text: "Gives half its ♥ to the unit in front for the round.", scaling: "Grows with its ♥" },
    mastery: "Gives +2⚔ too.",
  },
  // The answer to a runaway hitter: the harder it's struck, the harder it
  // strikes back, so a unit stacked with attack hurts itself on it.
  sentinel: {
    name: "Sentinel",
    atk: 2,
    maxHp: 8,
    shape: "pillar",
    classes: ["sentinel"],
    archetype: "defense",
    role: "Counter: punishes big hitters",
    ability: {
      name: "Retaliate",
      trigger: "When hit",
      text: "Sends 20% of every blow back at the attacker.",
      scaling: "+2.5% per level",
    },
    mastery: "Sends back 50%.",
  },
  // Carries other supports forward: whatever reaches it goes on to the unit
  // ahead, stronger. Useless alone; the point is a chain from the back.
  beacon: {
    name: "Beacon",
    atk: 1,
    maxHp: 6,
    shape: "lantern",
    classes: ["beacon", "support"],
    archetype: "support",
    role: "Support: boosts the support behind it and bounces it forward",
    ability: {
      name: "Relay",
      trigger: "When a support ability lands on it",
      text: "Passes on the Rally, Mend, Barrier or Lifebond it gets to the unit in front, ×1.5 stronger.",
      scaling: "+×0.1 per level; Beacons in a row add up, to ×3",
    },
    mastery: "Passes it on ×3 stronger.",
  },
  // The late-game unit: the weakest body in the pool, but its merges escalate
  // (see SQUIRE_STEP) and at KNIGHT_AT merges it is promoted to a Knight.
  squire: {
    name: "Squire",
    atk: 1,
    maxHp: 3,
    shape: "shield",
    classes: ["squire"],
    archetype: "defense",
    role: "Weak now, grows faster every level, and becomes a Knight at level 7",
    ability: { name: "Pass the torch", trigger: "On death", text: "When it falls, the unit behind gains +1⚔ for the round.", scaling: "+1⚔ every 2 levels" },
  },
  knight: {
    name: "Knight",
    atk: 0,
    maxHp: 0,
    shape: "shield",
    classes: ["knight"],
    archetype: "defense",
    role: "Promoted Squire: armoured, and still growing with every level",
    ability: { name: "Armour · Last rally", trigger: "Always · On death", text: "Takes 1 less per hit. When it falls, all your units gain +1⚔ for the round.", scaling: "+1⚔ every 2 levels as a Knight" },
    mastery: "Takes 2 less per hit.",
    offered: false,
  },
  // --- Trade (2026-12-03, the user's call): units that earn, hold or bend
  // gold. Weak bodies, so gold costs fighting power. Their gold is worked out
  // at round end (`settleTrade` in game/roundEnd.ts) and paid with the next
  // round's income; the Hoarder's stats in `applyAugments`, the Golem's in `levelUp`.
  merchant: {
    name: "Merchant",
    atk: 1,
    maxHp: 6,
    shape: "pouch",
    classes: ["merchant", "trade"],
    archetype: "trade",
    role: "Trade: earns gold every round",
    ability: { name: "Trade", trigger: "Round end", text: "Earns 1 gold a round, 2 if still standing.", scaling: "+1 gold every 4 levels" },
    mastery: "Earns 2 more.",
  },
  hoarder: {
    name: "Hoarder",
    atk: 2,
    maxHp: 5,
    shape: "chest",
    classes: ["hoarder", "trade"],
    archetype: "trade",
    role: "Trade: grows with the gold you save",
    ability: { name: "Hoard", trigger: "Always", text: "+1⚔ +2♥ for every 4 gold you hold, up to +5⚔.", scaling: "Limit +1⚔ every 2 levels" },
    mastery: "For every 3 gold.",
  },
  bounty: {
    name: "Bounty hunter",
    atk: 4,
    maxHp: 4,
    shape: "badge",
    classes: ["bounty", "trade"],
    archetype: "trade",
    role: "Trade: a fighter whose kills pay gold",
    ability: { name: "Bounty", trigger: "On kill", text: "Each kill pays 1 gold, up to 3 kills a round.", scaling: "+1 kill every 3 levels" },
    mastery: "2 gold a kill.",
  },
  taxman: {
    name: "Tax collector",
    atk: 2,
    maxHp: 7,
    shape: "ledger",
    classes: ["taxman", "trade"],
    archetype: "trade",
    role: "Trade: earns gold while it stands",
    ability: { name: "Collect", trigger: "Round end", text: "Earns 2 gold if still standing. Your other Tax collectors earn 1 each.", scaling: "+1 gold every 4 levels, up to 4" },
    mastery: "Earns 1 more.",
  },
  golem: {
    name: "Golden golem",
    atk: 3,
    maxHp: 8,
    shape: "golem",
    classes: ["golem", "trade"],
    archetype: "trade",
    role: "Trade: gets the most from gold levels",
    ability: { name: "Gilded", trigger: "Gold level-up", text: "A level bought with gold gives ×2 stats.", scaling: "Merges grow it as usual" },
    mastery: "×3 stats.",
  },
};


/** How each class reads to the player. */
export const ARCHETYPES: Record<Archetype, { icon: string; name: string }> = {
  attack: { icon: "⚔", name: "Attack" },
  defense: { icon: "🛡", name: "Defense" },
  support: { icon: "✚", name: "Support" },
  trade: { icon: "💰", name: "Trade" },
};

/**
 * Class synergies (5 units of one class since 2026-12-03; it was every slot of a side's row: 5, or 6 with
 * Reinforcements) holds one class, the whole row gets that class's bonus for
 * the round, no upgrade needed. Applied in `applyAugments`, so it's recomputed
 * each round, badged, itemised and deterministic online.
 */
export const SYNERGIES: Record<Archetype, { name: string; icon: string; text: string }> = {
  attack: { name: "Full Assault", icon: "🔥", text: "All your units: +2⚔, and half their damage beyond a kill (up to 3) hits the next enemy." },
  defense: { name: "Iron Line", icon: "🧱", text: "All your units start each round with a 5 shield." },
  support: {
    name: "Sanctuary",
    icon: "🕊",
    text: "Rally, Mend, Barrier and Lifebond count twice.",
  },
  trade: { name: "Trade Guild", icon: "🏦", text: "+2 gold a round, and interest pays up to 3, not 2." },
};
/** Smallest row a synergy needs: a single unit (Ascendant) is no "row of one class". */
export const SYNERGY_MIN = 5;

/**
 * The class with at least SYNERGY_MIN units on the row, or null. Since
 * 2026-12-03 (the user's call) the rest of the row can be anything: it used to
 * need every unit to share the class. A row holds at most 8, so only one class
 * can reach 5. A row with room for fewer than SYNERGY_MIN (Ascendant's one)
 * never qualifies.
 */
export function synergyOf(units: { key: string }[], capacity: number): Archetype | null {
  if (capacity < SYNERGY_MIN || units.length < SYNERGY_MIN) return null;
  const counts = new Map<Archetype, number>();
  for (const u of units) {
    const a = UNITS[u.key]?.archetype;
    if (a) counts.set(a, (counts.get(a) ?? 0) + 1);
  }
  for (const [a, n] of counts) if (n >= SYNERGY_MIN) return a;
  return null;
}
/** Every unit type, including ones that are earned rather than offered. */
export const UNIT_KEYS = Object.keys(UNITS);
/** Unit types that can appear in the round's offer. */
export const OFFER_KEYS = UNIT_KEYS.filter((k) => UNITS[k].offered !== false);

/**
 * Squire merges escalate instead of granting a share of the absorbed unit:
 * the n-th merge into a Squire (or the Knight it becomes) adds n × this.
 */
export const SQUIRE_STEP = { atk: 0.45, hp: 0.65 };
/** Merges at which a Squire is knighted (Early knighthood lowers it). */
export const KNIGHT_AT = 6;

/**
 * A unit's level as the player sees it: every unit starts at level 1 and each
 * body merged in adds one, so merging two placed units adds their levels. The
 * engine keeps counting `merges`; this is the only conversion.
 */
export const levelOf = (merges: number) => merges + 1;
/** The level at which a Squire is knighted (7 by default). */
export const KNIGHT_LEVEL = levelOf(KNIGHT_AT);
/**
 * Units stop levelling here, and reaching it unlocks their Mastery. Without a
 * cap the dominant plan was to pour every pick into one unit; capped, a row
 * needs several strong units. Ascendant (an upgrade) lifts it for a side that
 * fields a single unit.
 */
export const MAX_LEVEL = 10;
export const MAX_MERGES = MAX_LEVEL - 1;
/** Whether a unit with this many merges has reached its Mastery. */
/** At the level cap, which is a match setting (`levelCapOf`); MAX_LEVEL is the default. */
export const isMastered = (merges: number, cap = MAX_LEVEL) => levelOf(merges) >= cap;

/**
 * Whether odies more bodies of type incoming can be folded into a unit of
 * type 	arget that has merges already: like with like, and within the cap
 * (cap = most merges allowed; Infinity once uncapped).
 */
export function canAbsorb(target: string, merges: number, incoming: string, bodies = 1, cap = MAX_MERGES): boolean {
  // An uncapped side (Ascendant) holds one unit, and it absorbs any type.
  if (cap === Infinity) return true;
  return mergesInto(target, incoming) && merges + bodies <= cap;
}
/** One-off stats a Squire gains on being knighted, on top of its merges. */
export const KNIGHTING_BONUS = { atk: 1, hp: 2 };

/**
 * A Squire's stats the moment it's knighted, before augments: its printed
 * stats, each escalating merge (rounded per merge, as in board.ts), and the
 * knighting bonus. Derived so the Knight's listed stats can't drift from the
 * rules that produce it.
 */
export function knightedStats(at = KNIGHT_AT): { atk: number; hp: number } {
  let atk = UNITS.squire.atk;
  let hp = UNITS.squire.maxHp;
  for (let k = 1; k <= at; k++) {
    atk += Math.round(k * SQUIRE_STEP.atk);
    hp += Math.round(k * SQUIRE_STEP.hp);
  }
  return { atk: atk + KNIGHTING_BONUS.atk, hp: hp + KNIGHTING_BONUS.hp };
}
{
  const ks = knightedStats();
  UNITS.knight.atk = ks.atk;
  UNITS.knight.maxHp = ks.hp;
}

/**
 * Whether an incoming unit of type `incoming` merges into a unit of type
 * `target`. Like merges with like, and a Squire also merges into a Knight —
 * knighthood is where Squires keep growing, not where they stop.
 */
export function mergesInto(target: string, incoming: string): boolean {
  return target === incoming || (target === "knight" && incoming === "squire");
}

/** Mends a mastered Medic gets each round (combat's default is 3). */
export const MASTER_MEND_MORE = 2;
/**
 * An Archer's Volley, in percent of its attack. One-round tests (a random row
 * with the unit second, against random rows; 2026-12-21): a flat 2 +1 every 2
 * levels faded from 53% at level 2 to 35% at 10 while others' attack grew;
 * 100% of 3 attack read 58-65%; 75% at 3/3 reads 52-58%, beside the Lancer.
 */
export const VOLLEY_SHARE = 75;
/** A mastered Beacon's Relay, in percent. */
export const BEACON_MASTER_RELAY = 300;

export function unitsOfClass(units: { classes: string[] }[], cls: string): number {
  return units.filter((u) => u.classes.includes(cls)).length;
}

/**
 * A unit's innate ability as mechanics, grown by its merges — the one source
 * for combat (seeded into `unit.traits` each round), the hover breakdown and
 * the Units screen, so they can't disagree. `merges` counts every body folded
 * in, so a Knight's includes the Squires that made it.
 */
export function innateTraits(key: string, merges = 0, cap = MAX_LEVEL): UnitTraits {
  const m = Math.max(0, merges);
  const master = isMastered(m, cap);
  switch (key) {
    // At MAX_LEVEL each ability takes its Mastery form (UNITS[key].mastery).
    case "guard":
      return { deathBuff: { target: master ? "allies" : "behind", hp: 2 + Math.floor(m / 2) } };
    case "striker":
      return master ? { openingBonus: 3 + m, chargeEach: true } : { openingBonus: 3 + m };
    case "skirmisher":
      // One dodge below Mastery: a second made a merged Skirmisher near-
      // untouchable (63-84% in the round-robin). Merges sharpen the counter.
      return { dodges: master ? 2 : 1, riposte: Math.floor(m / 2) };
    case "bulwark":
      return { growOnSurvive: master ? { atk: 1, hp: 1 + Math.floor(m / 2) } : { hp: 1 + Math.floor(m / 2) } };
    case "berserker":
      return master ? { cleave: true, cleaveCap: 3 + m, cleaveChain: true } : { cleave: true, cleaveCap: 3 + m };
    case "lancer":
      return master ? { pierce: 1 + Math.floor(m / 2), pierceDeeper: 1 } : { pierce: 1 + Math.floor(m / 2) };
    case "archer":
      // Read by combat (volleys): from second in line, or anywhere behind the front mastered.
      return master ? { volley: VOLLEY_SHARE, volleyAny: true } : { volley: VOLLEY_SHARE };
    case "medic":
      // Read by combat (mendHeals): heals the unit directly ahead.
      return master ? { mend: 3 + Math.floor(m / 2), mendMore: MASTER_MEND_MORE } : { mend: 3 + Math.floor(m / 2) };
    case "herald": {
      // Read by combat (openingBuffs): lands on the unit directly ahead.
      const rally = 3 + Math.floor(m / 2);
      return master ? { rally, rallyHp: rally } : { rally };
    }
    case "warden": {
      // Read by combat (openingBuffs): lands on the unit directly ahead.
      // 3 + 1 every 2 levels measured 41% (sim, --aug=random); 4 + 1 a level 52%.
      const barrier = 4 + m;
      return master ? { barrier, barrierReach: 1 } : { barrier };
    }
    case "sentinel":
      // Percent of each blow: 20% at level 1, 42.5% at 10, 50% mastered.
      // Halved 2026-11-02 (feedback): 40% +5%, 100% mastered, fronting a
      // Beacon/Acolyte row won 65/75/91% of rounds at levels 5/8/10 against
      // random rows (a Guard there 48/50/66%); halved 46/62/77%.
      return { reflect: master ? 50 : 20 + 2.5 * m };
    case "beacon":
      // Percent: ×1.5 at level 1, ×2.4 at 10, ×3 mastered. In a chain each adds
      // its bonus over ×1, up to RELAY_CAP (combat.ts).
      return { relay: master ? BEACON_MASTER_RELAY : 150 + 10 * m };
    case "acolyte":
      // `lifebond` multiplies the gift (Sanctuary doubles it); the Acolyte
      // always loses half its own health. Read by combat (openingBuffs).
      return master ? { lifebond: 1, lifebondAtk: 2 } : { lifebond: 1 };
    case "squire":
      return { deathBuff: { target: "behind", atk: 1 + Math.floor(m / 2) } };
    case "knight": {
      const past = Math.max(0, m - KNIGHT_AT);
      return { damageReduction: master ? 2 : 1, deathBuff: { target: "allies", atk: 1 + Math.floor(past / 2) } };
    }
    default:
      return {};
  }
}
