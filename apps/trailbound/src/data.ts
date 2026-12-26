// Numbers for creatures, stats, weapons and skills. Tune here.

// ---------- stats ----------
// Every creature you defeat permanently adds its own stats. It also gives XP: levels
// open item slots and skills, and make the hero a little stronger. There is no gold.
// Nothing respawns, so all growth is finite: about 600 creatures and 30 chests. The
// numbers aim for health and damage to double with each tier (see `Zone.tier`) for a
// hero who beats 60% of what they pass, in any order of regions.

export type Stat = "health" | "regen" | "damage" | "speed" | "move" | "armor" | "lifesteal" | "range" | "crit";
export type Stats = Record<Stat, number>;

const signed = (v: number, unit = "") => `${v < 0 ? "−" : "+"}${Math.abs(v)}${unit}`;
const one = (v: number) => String(Math.round(v * 10) / 10);
/** 950, 12.3k, 1.8M: late numbers have to fit on small labels. */
export const short = (v: number) => {
  const n = Math.round(v);
  if (n < 10000) return String(n);
  const [d, unit] = n < 999500 ? [1e3, "k"] : n < 999.5e6 ? [1e6, "M"] : [1e9, "B"];
  return `${n / d < 100 ? Math.round((n / d) * 10) / 10 : Math.round(n / d)}${unit}`;
};

/** Most life steal heals, as a share of full health a second. Without it, late fights are either harmless or deadly. */
export const DRAIN_RATE = 0.05;

/** The weapon in hand: damage per hit and attack pace. */
export interface Arms { mul: number; pace: number }

export interface StatInfo {
  id: Stat;
  name: string;
  color: string;
  /** No stat has a maximum. Past this point each gain counts for less (see `taper`). */
  soft?: number;
  show: (v: number) => string;
  /** What it does, for the Stats screen. */
  about: string;
  /** What it comes to for this hero. */
  now: (s: Stats, a: Arms) => string;
}

export const STATS: StatInfo[] = [
  { id: "health", name: "Health", color: "#ff5b6e", show: short,
    about: "How much damage you can take before you fall. Gaining health also heals you by the same amount.",
    now: (s) => `You can take ${short(s.health / (1 - armorCut(s.armor)))} damage, counting armour.` },
  { id: "regen", name: "Regen / 5 s", color: "#5fd35a", show: short,
    about: "Heals you all the time, even in a fight. You heal faster after 4 s out of combat, and fastest by a lit campfire or at the camp.",
    now: (s) => `Heals ${one(s.regen / 5)} health a second in a fight.` },
  { id: "damage", name: "Damage", color: "#ff9a3b", show: short,
    about: "How hard you hit. Skills and weapon effects are based on it too.",
    now: (s, a) => `Each hit does ${short(s.damage * a.mul * 0.85)} to ${short(s.damage * a.mul * 1.15)}.` },
  { id: "speed", name: "Attack speed", color: "#ffd23f", show: (v) => signed(Math.round(v), "%"),
    about: "How often you swing. More swings also trigger weapon effects sooner.",
    now: (s, a) => `One attack every ${(ATTACK_COOLDOWN / ((1 + s.speed / 100) * a.pace)).toFixed(2)} s with this weapon.` },
  { id: "move", name: "Move speed", color: "#7fe0a0", soft: 50, show: (v) => signed(Math.round(v * 10) / 10, "%"),
    about: "How fast you walk. It makes dodging, chasing and getting around easier.",
    now: (s) => s.move ? `You walk ${one(Math.abs(s.move))}% ${s.move < 0 ? "slower" : "faster"} than at the start.` : "Nothing yet." },
  { id: "armor", name: "Armour", color: "#8fa6c4", show: short,
    about: "Cuts the damage of every hit you take. Each point helps a little less than the last.",
    now: (s) => `Stops ${Math.round(armorCut(s.armor) * 100)}% of every hit.` },
  { id: "lifesteal", name: "Life steal", color: "#d0418c", soft: 15, show: (v) => `${Math.round(v * 10) / 10}%`,
    about: "Heals you for a share of the damage you deal.",
    now: (s) => s.lifesteal ? `Heals about ${one((s.damage * s.lifesteal) / 100)} a hit, up to ${one(s.health * DRAIN_RATE)} a second.` : "Nothing yet." },
  { id: "range", name: "Range", color: "#4cc3d9", soft: 60, show: (v) => `+${Math.round(v)}`,
    about: "How far away you can hit from. You attack by yourself as soon as a creature is this close, so more of it starts fights sooner and lets you keep hitting while you step back. Also widens Whirlwind.",
    now: (s) => `You reach ${Math.round((1 + s.range / ATTACK_REACH) * 100)}% as far as at the start.` },
  { id: "crit", name: "Critical", color: "#b48cff", show: (v) => `${Math.round(v)}%`,
    about: "The chance that a hit does 80% more damage. Past 100%, every hit is critical and the rest makes them hit harder.",
    now: (s, a) => `Critical hits do about ${short(s.damage * a.mul * critMul(s.crit))}.` },
];
export const STAT = Object.fromEntries(STATS.map((s) => [s.id, s])) as Record<Stat, (typeof STATS)[number]>;

export const BASE: Stats = { health: 100, regen: 2, damage: 20, speed: 0, move: 0, armor: 0, lifesteal: 0, range: 0, crit: 5 };

/** What the hero's strength is made of. */
export interface Build {
  kills: Record<string, number>;
  /** Gear broken down, by item id. */
  scrapped: Record<string, number>;
  /** Everything in the item slots, the weapon too. */
  worn: Gear[];
  /** Learned skills and their ranks: some trade one stat for another. */
  skills: Record<string, number>;
  /** Creatures beaten in revenge, by id: each adds REVENGE of its grants on top. */
  revenge?: Record<string, number>;
  /** Their spirit is at the grave. */
  weak?: boolean;
}

// ---------- levels ----------
// XP isn't saved: like the stats, it follows from the kill counts. The two curves put a
// 60% explorer at about level 6 after tier 1, then 6 to 9 more each tier, and a full clear at 47.
export const xpFor = (t: EnemyType) => Math.round(10 * XP_GROWTH ** (t.level - 1) * (t.boss ? 15 : t.mini ? 5 : 1));
const XP_GROWTH = 1.35;
/** XP from one level to the next. */
export const xpNeed = (level: number) => Math.round(28 * level ** 0.6 * 1.112 ** (level - 1));
/** Level, XP into it, and XP it takes. There is no highest level. */
export function levelOf(kills: Record<string, number>): { level: number; have: number; need: number } {
  let have = 0;
  for (const t of Object.values(ENEMIES)) have += (kills[t.id] ?? 0) * xpFor(t);
  let level = 1;
  while (have >= xpNeed(level)) have -= xpNeed(level++);
  return { level, have, need: xpNeed(level) };
}
/** Extra health and damage per level. */
export const LEVEL_BONUS = 0.03;

// ---------- item slots ----------
// One item in each, only of its own kind. Slots open with levels.
export type Slot = "weapon" | "helmet" | "body" | "gloves" | "boots" | "charm";
export interface SlotInfo { id: Slot; name: string; level: number }
export const SLOTS: SlotInfo[] = [
  { id: "weapon", name: "Weapon", level: 1 },
  { id: "body", name: "Body", level: 1 },
  { id: "helmet", name: "Helmet", level: 4 },
  { id: "boots", name: "Boots", level: 8 },
  { id: "gloves", name: "Gloves", level: 13 },
  { id: "charm", name: "Charm", level: 18 },
];
export const SLOT = Object.fromEntries(SLOTS.map((s) => [s.id, s])) as Record<Slot, SlotInfo>;
/** Level at which a slot opens. */
export const slotLevel = (slot: Slot) => SLOT[slot].level;

// ---------- dying ----------
// Nothing permanent is ever lost. The spirit stays at a grave where the hero fell,
// and the killer is marked for revenge.
/** Share of health and damage missing until the spirit is back. */
export const SPIRIT_LOSS = 0.1;
/** Seconds until it comes back by itself. */
export const SPIRIT_TIME = 180;
/** Extra share of a marked killer's grants. */
export const REVENGE = 0.5;
/** Seconds of protection on waking. */
export const WAKE_SAFE = 3;

/** Past its soft point a stat keeps growing, but slower: twice the points give 1.7 times the effect. */
export const taper = (s: StatInfo, v: number) => (s.soft && v > s.soft ? s.soft * (1 + Math.log(v / s.soft)) : v);
/** How much harder a critical hits: chance beyond 100% adds to it. */
export const critMul = (crit: number) => 1.8 + Math.max(0, crit - 100) / 100;

/** The hero's stats: the base, every kill's grant, broken-down gear, and what they wear. */
export function statsFrom(b: Build): Stats {
  const out = { ...BASE };
  const add = (g: Partial<Stats>, n: number) => {
    for (const [k, v] of Object.entries(g)) out[k as Stat] += v * n;
  };
  for (const t of Object.values(ENEMIES)) add(t.grants, (b.kills[t.id] ?? 0) + REVENGE * (b.revenge?.[t.id] ?? 0));
  for (const i of GEAR) add(i.scrap, b.scrapped[i.id] ?? 0);
  for (const g of b.worn) add(g.mods, 1);
  // Some charms take away.
  out.health = Math.max(20, out.health);
  out.regen = Math.max(0, out.regen);
  out.armor = Math.max(0, out.armor);
  const up = 1 + LEVEL_BONUS * (levelOf(b.kills).level - 1);
  out.health *= up;
  out.damage *= up;
  for (const s of STATS) out[s.id] = taper(s, out[s.id]);
  for (const k of SKILLS) {
    const trade = k.trade?.[(b.skills[k.id] ?? 0) - 1];
    if (!trade) continue;
    for (const [id, v] of Object.entries(trade) as [Stat, number][]) {
      if (PLAIN.includes(id)) out[id] = Math.max(0, out[id] + v);
      // Speeds are stored as the percentage on top of the start, so the whole rate is scaled.
      else if (id === "speed" || id === "move") out[id] = (100 + out[id]) * (1 + v) - 100;
      else out[id] *= 1 + v;
    }
  }
  if (b.weak) {
    out.health *= 1 - SPIRIT_LOSS;
    out.damage *= 1 - SPIRIT_LOSS;
  }
  return out;
}

/** Stats a trade adds to as points, not as a share. */
const PLAIN: Stat[] = ["crit", "lifesteal", "range"];
/** "+35% Attack speed", "−15% Damage". */
export const tradeText = (k: Stat, v: number) => {
  const n = PLAIN.includes(k) ? Math.abs(v) : Math.round(Math.abs(v) * 100);
  return `${v < 0 ? "−" : "+"}${n}${k === "range" ? "" : "%"} ${k === "regen" ? "Regen" : STAT[k].name}`;
};

/** "+5 Health", "+2% Attack speed", "−60 Health". */
export const grantText = (k: Stat, v: number) => `${signed(v)}${k === "speed" || k === "move" || k === "lifesteal" || k === "crit" ? "%" : ""} ${k === "regen" ? "Regen" : STAT[k].name}`;

/** Share of a hit that armour stops: 25 armour 20%, 100 armour 50%. */
export const armorCut = (armor: number) => armor / (armor + 100);

// ---------- creatures ----------

export type Shape = "slime" | "sprout" | "beetle" | "boar" | "wolf" | "spider" | "bandit" | "wraith" | "brute" | "golem" | "penguin" | "imp" | "yeti" | "scorpion" | "dragon";

/** A telegraphed attack. The danger area shows for `windup` seconds, then it lands. */
export interface Special {
  /** slam: circle round the creature. charge: dash down a lane. throw: a
   *  projectile down a lane. rocks: circles that fall on and around the hero. */
  kind: "slam" | "charge" | "throw" | "rocks";
  windup: number;
  cooldown: number;
  /** Used when the hero is between these distances. */
  minRange: number;
  range: number;
  /** Circle radius, or half the lane's width. */
  size: number;
  /** Lane length (charge, throw). */
  length?: number;
  /** Dash or projectile speed. */
  speed?: number;
  /** What a throw looks like. Webs and ice also slow the hero. */
  shot?: "seed" | "web" | "knife" | "snow" | "ice" | "fire";
  /** Throws: how many lanes, spread in a fan. */
  fan?: number;
  /** Number of rocks (two more when enraged). */
  count?: number;
  /** Damage as a multiple of a normal hit. */
  mul: number;
  /** Seconds the creature is left exposed when it misses. */
  exposed: number;
}

export interface EnemyType {
  id: string;
  name: string;
  /** Strength on the HP, damage and XP curves; never shown. Follows the zone's tier:
   *  1, 4, 7… 19 for tiers 1 to 7, minibosses one more, bosses two more. */
  level: number;
  shape: Shape;
  color: string;
  /** Second colour: cloaks, hoods, cracks, wings. */
  accent?: string;
  radius: number;
  speed: number;
  /** Passive creatures only fight back once hit. */
  passive: boolean;
  /** Multipliers on the level curve. */
  hpMul: number;
  dmgMul: number;
  cooldown: number;
  specials: Special[];
  /** Added to the hero for good with each kill. Nothing comes back, so each one counts. */
  grants: Partial<Stats>;
  /** One line for the bag's creature list. */
  tip: string;
  boss?: boolean;
  /** A named miniboss with a lair and one item to drop. */
  mini?: boolean;
  /** Item ids. All of them drop: one from a miniboss, two from a boss, as each is met only once. */
  drops?: string[];
}

/** Bosses and minibosses: no staggering, they enrage, and they ignore the windup limit. */
export const isBig = (t: EnemyType) => !!(t.boss || t.mini)

export const ENEMIES: Record<string, EnemyType> = {
  slime: {
    id: "slime", name: "Slime", level: 1, shape: "slime", color: "#7fd36b", radius: 16, speed: 70, passive: true, hpMul: 1.33, dmgMul: 1.65, cooldown: 1.3,
    grants: { health: 4 },
    tip: "Hops on the spot. Step out of the circle.",
    specials: [{ kind: "slam", windup: 1, cooldown: 3.5, minRange: 0, range: 60, size: 70, mul: 2, exposed: 1.4 }],
  },
  beetle: {
    id: "beetle", name: "Beetle", level: 1, shape: "beetle", color: "#5b8de0", radius: 15, speed: 90, passive: true, hpMul: 1.36, dmgMul: 1.27, cooldown: 1.1,
    grants: { damage: 1 },
    tip: "Just bites, and bites often.", specials: [],
  },
  sprout: {
    id: "sprout", name: "Sprout", level: 1, shape: "sprout", color: "#e86fa0", radius: 15, speed: 45, passive: true, hpMul: 1.32, dmgMul: 1.57, cooldown: 1.5,
    grants: { regen: 1 },
    tip: "Spits seeds in a straight line.",
    specials: [{ kind: "throw", windup: 0.8, cooldown: 2.6, minRange: 0, range: 210, size: 10, length: 280, speed: 300, shot: "seed", mul: 1.6, exposed: 0 }],
  },
  boar: {
    id: "boar", name: "Boar", level: 4, shape: "boar", color: "#a0673f", radius: 20, speed: 120, passive: false, hpMul: 1.12, dmgMul: 2, cooldown: 1.3,
    grants: { armor: 1, move: 0.5 },
    tip: "Charges in a line. Lure it into a tree to daze it for longer.",
    specials: [{ kind: "charge", windup: 0.85, cooldown: 4, minRange: 0, range: 210, size: 24, length: 270, speed: 520, mul: 2.2, exposed: 1.4 }],
  },
  wolf: {
    id: "wolf", name: "Wolf", level: 4, shape: "wolf", color: "#8e98a6", radius: 18, speed: 150, passive: false, hpMul: 0.884, dmgMul: 1.29, cooldown: 1,
    grants: { damage: 1, speed: 1 },
    tip: "Pounces quickly, over a short distance.",
    specials: [{ kind: "charge", windup: 0.55, cooldown: 3.5, minRange: 40, range: 150, size: 20, length: 170, speed: 640, mul: 1.7, exposed: 0.9 }],
  },
  spider: {
    id: "spider", name: "Web Spider", level: 4, shape: "spider", color: "#6b5a94", radius: 18, speed: 115, passive: false, hpMul: 0.926, dmgMul: 2.23, cooldown: 1.2,
    grants: { range: 3 },
    tip: "Its webs slow you. Dodge them before a pack closes in.",
    specials: [{ kind: "throw", windup: 0.65, cooldown: 3.6, minRange: 50, range: 230, size: 16, length: 310, speed: 360, shot: "web", mul: 1.2, exposed: 0 }],
  },
  bandit: {
    id: "bandit", name: "Bandit", level: 7, shape: "bandit", color: "#c98a4b", radius: 17, speed: 135, passive: false, hpMul: 2.36, dmgMul: 2.76, cooldown: 1.15,
    grants: { crit: 1, damage: 2 },
    tip: "Throws knives. Trees and pillars block them.",
    specials: [{ kind: "throw", windup: 0.6, cooldown: 2.8, minRange: 70, range: 230, size: 12, length: 330, speed: 430, shot: "knife", mul: 1.6, exposed: 0 }],
  },
  wraith: {
    id: "wraith", name: "Wraith", level: 7, shape: "wraith", color: "#5fc9b8", radius: 18, speed: 95, passive: false, hpMul: 2.24, dmgMul: 1.67, cooldown: 1.3,
    grants: { lifesteal: 0.3, regen: 3 },
    tip: "Burns the ground where you stand. Keep moving.",
    specials: [{ kind: "rocks", windup: 0.85, cooldown: 3.2, minRange: 0, range: 250, size: 58, count: 1, mul: 2.6, exposed: 0.8 }],
  },
  brute: {
    id: "brute", name: "Brute", level: 7, shape: "brute", color: "#b0563f", radius: 24, speed: 105, passive: false, hpMul: 3.61, dmgMul: 4.68, cooldown: 1.5,
    grants: { health: 9, damage: 2 },
    tip: "Slow, heavy slam. Back off, then punish the miss.",
    specials: [{ kind: "slam", windup: 1, cooldown: 4, minRange: 0, range: 85, size: 112, mul: 2.6, exposed: 1.8 }],
  },
  // Minibosses of the Meadow, Pinewood and the Old Ruins.
  kingslime: {
    id: "kingslime", name: "King Slime", level: 2, shape: "slime", color: "#4fc3a1", radius: 36, speed: 60, passive: true, hpMul: 9.35, dmgMul: 1.33, cooldown: 1.5, mini: true,
    grants: { health: 20, regen: 3 }, drops: ["jelly"],
    tip: "A huge hop, then goo rains down.",
    specials: [
      { kind: "slam", windup: 1.1, cooldown: 4.5, minRange: 0, range: 100, size: 125, mul: 2.4, exposed: 1.6 },
      { kind: "rocks", windup: 1.1, cooldown: 6, minRange: 0, range: 260, size: 48, count: 3, mul: 1.6, exposed: 0 },
    ],
  },
  hornlord: {
    id: "hornlord", name: "Hornlord", level: 2, shape: "beetle", color: "#d8a02c", radius: 30, speed: 85, passive: true, hpMul: 8.75, dmgMul: 2.75, cooldown: 1.2, mini: true,
    grants: { damage: 3, armor: 2 }, drops: ["bronze"],
    tip: "Charges horn first. Sidestep, then strike.",
    specials: [{ kind: "charge", windup: 0.9, cooldown: 3.6, minRange: 0, range: 260, size: 32, length: 320, speed: 500, mul: 2.4, exposed: 1.8 }],
  },
  greyfang: {
    id: "greyfang", name: "Greyfang", level: 5, shape: "wolf", color: "#4f5a70", radius: 30, speed: 155, passive: false, hpMul: 16.9, dmgMul: 1.82, cooldown: 1.1, mini: true,
    grants: { damage: 4, speed: 5, move: 2 }, drops: ["iron"],
    tip: "Pounces again and again. Never stand still.",
    specials: [{ kind: "charge", windup: 0.6, cooldown: 2.4, minRange: 0, range: 220, size: 28, length: 260, speed: 640, mul: 1.9, exposed: 0.9 }],
  },
  tusker: {
    id: "tusker", name: "Old Tusker", level: 5, shape: "boar", color: "#8d4a3a", radius: 34, speed: 110, passive: false, hpMul: 17.1, dmgMul: 2.15, cooldown: 1.4, mini: true,
    grants: { health: 30, armor: 4 }, drops: ["tuskhide"],
    tip: "Long charges and a stomp. Trees daze it.",
    specials: [
      { kind: "charge", windup: 0.9, cooldown: 4, minRange: 60, range: 340, size: 36, length: 420, speed: 560, mul: 2.4, exposed: 1.8 },
      { kind: "slam", windup: 0.95, cooldown: 5, minRange: 0, range: 90, size: 120, mul: 2, exposed: 1.2 },
    ],
  },
  broodmother: {
    id: "broodmother", name: "Broodmother", level: 5, shape: "spider", color: "#9a3f6b", radius: 34, speed: 95, passive: false, hpMul: 17.2, dmgMul: 1.1, cooldown: 1.2, mini: true,
    grants: { range: 6, speed: 3 }, drops: ["fangs"],
    tip: "Throws webs in a fan, then lunges at whoever is stuck.",
    specials: [
      { kind: "throw", windup: 0.8, cooldown: 4.2, minRange: 0, range: 280, size: 17, length: 330, speed: 340, shot: "web", fan: 3, mul: 1.1, exposed: 0 },
      { kind: "charge", windup: 0.75, cooldown: 4.5, minRange: 50, range: 240, size: 32, length: 260, speed: 560, mul: 2.2, exposed: 1.5 },
    ],
  },
  captain: {
    id: "captain", name: "Bandit Captain", level: 8, shape: "bandit", color: "#3f4f86", radius: 26, speed: 135, passive: false, hpMul: 17.3, dmgMul: 1.6, cooldown: 1.1, mini: true,
    grants: { crit: 4, damage: 8 }, drops: ["steel"],
    tip: "Fans of knives. Stand between them or behind a tree.",
    specials: [
      { kind: "throw", windup: 0.7, cooldown: 3, minRange: 0, range: 300, size: 12, length: 360, speed: 440, shot: "knife", fan: 5, mul: 1.6, exposed: 0.8 },
      { kind: "charge", windup: 0.6, cooldown: 5, minRange: 80, range: 260, size: 26, length: 280, speed: 640, mul: 2, exposed: 1.4 },
    ],
  },
  gravecaller: {
    id: "gravecaller", name: "Gravecaller", level: 8, shape: "wraith", color: "#b48cff", radius: 30, speed: 90, passive: false, hpMul: 15.5, dmgMul: 2.72, cooldown: 1.5, mini: true,
    grants: { lifesteal: 1, regen: 10 }, drops: ["scythe"],
    tip: "Soul fire everywhere. Look for the gaps.",
    specials: [
      { kind: "rocks", windup: 1, cooldown: 3.4, minRange: 0, range: 320, size: 56, count: 5, mul: 1.9, exposed: 1 },
      { kind: "slam", windup: 1, cooldown: 6, minRange: 0, range: 100, size: 130, mul: 2.2, exposed: 1.4 },
    ],
  },
  warchief: {
    id: "warchief", name: "Warchief", level: 8, shape: "brute", color: "#7d3450", radius: 36, speed: 100, passive: false, hpMul: 17.3, dmgMul: 5.58, cooldown: 1.6, mini: true,
    grants: { health: 60, damage: 5 }, drops: ["warplate"],
    tip: "A wide slam and a bull rush.",
    specials: [
      { kind: "slam", windup: 1.05, cooldown: 4, minRange: 0, range: 110, size: 145, mul: 2.6, exposed: 1.8 },
      { kind: "charge", windup: 0.85, cooldown: 5.5, minRange: 100, range: 300, size: 38, length: 340, speed: 540, mul: 2.2, exposed: 1.6 },
    ],
  },
  // The outer Valley: Mistfen, the Stormcrags and the Warden's Hollow.
  bogslime: {
    id: "bogslime", name: "Bog Slime", level: 10, shape: "slime", color: "#7d8f3a", radius: 21, speed: 80, passive: false, hpMul: 2.76, dmgMul: 3.67, cooldown: 1.3,
    grants: { health: 10, regen: 3 },
    tip: "Heavier than it looks. Step out of the splash.",
    specials: [{ kind: "slam", windup: 1, cooldown: 4, minRange: 0, range: 69, size: 92, mul: 2.6, exposed: 1.8 }],
  },
  fenscorpion: {
    id: "fenscorpion", name: "Fen Scorpion", level: 10, shape: "scorpion", color: "#5f8a6a", accent: "#33513f", radius: 20, speed: 125, passive: false, hpMul: 2.68, dmgMul: 2.62, cooldown: 1.1,
    grants: { damage: 3, speed: 1 },
    tip: "Spits, then closes in.",
    specials: [{ kind: "throw", windup: 0.68, cooldown: 3.1, minRange: 30, range: 247, size: 12, length: 330, speed: 420, shot: "seed", mul: 1.6, exposed: 0 }],
  },
  mossback: {
    id: "mossback", name: "Mossback", level: 11, shape: "golem", color: "#7c8a6a", radius: 38, speed: 80, passive: false, hpMul: 23.9, dmgMul: 3.6, cooldown: 1.5, mini: true,
    grants: { health: 80, armor: 5 }, drops: ["mosscharm"],
    tip: "An old stone giant under the moss. Slow, so make it miss.",
    specials: [{ kind: "slam", windup: 1.1, cooldown: 4, minRange: 0, range: 114, size: 150, mul: 2.6, exposed: 1.8 }, { kind: "rocks", windup: 1.05, cooldown: 4.6, minRange: 0, range: 320, size: 52, count: 3, mul: 1.7, exposed: 0.8 }],
  },
  ram: {
    id: "ram", name: "Crag Ram", level: 13, shape: "boar", color: "#a7a3ad", radius: 22, speed: 135, passive: false, hpMul: 4.04, dmgMul: 3.04, cooldown: 1.2,
    grants: { health: 11, armor: 1 },
    tip: "Charges twice as far as a boar.",
    specials: [{ kind: "charge", windup: 0.85, cooldown: 4, minRange: 0, range: 288, size: 26, length: 360, speed: 600, mul: 2.2, exposed: 1.4 }],
  },
  gargoyle: {
    id: "gargoyle", name: "Gargoyle", level: 13, shape: "imp", color: "#7f8aa0", accent: "#c9d2e0", radius: 18, speed: 130, passive: false, hpMul: 4.48, dmgMul: 1.61, cooldown: 1.1,
    grants: { damage: 3, move: 0.2 },
    tip: "Flings stones in pairs.",
    specials: [{ kind: "throw", windup: 0.68, cooldown: 3.1, minRange: 30, range: 247, size: 13, length: 330, speed: 420, shot: "snow", fan: 2, mul: 1.6, exposed: 0 }],
  },
  stormcaller: {
    id: "stormcaller", name: "Stormcaller", level: 14, shape: "wraith", color: "#a8b4ff", accent: "#39407a", radius: 32, speed: 105, passive: false, hpMul: 32, dmgMul: 2.02, cooldown: 1.4, mini: true,
    grants: { damage: 25, speed: 8 }, drops: ["stormstaff"],
    tip: "Lightning falls in fours. Keep walking.",
    specials: [{ kind: "rocks", windup: 1.05, cooldown: 4.6, minRange: 0, range: 320, size: 52, count: 4, mul: 1.7, exposed: 0.8 }, { kind: "throw", windup: 0.68, cooldown: 3.1, minRange: 30, range: 270, size: 14, length: 360, speed: 460, shot: "ice", fan: 3, mul: 1.6, exposed: 0.8 }],
  },
  golem: {
    id: "golem", name: "Stone Warden", level: 18, shape: "golem", color: "#8c8a9a", radius: 46, speed: 85, passive: false, hpMul: 35, dmgMul: 2.69, cooldown: 1.6, boss: true,
    grants: { health: 350, damage: 40, armor: 6, lifesteal: 1.5 }, drops: ["mithril", "stoneplate"],
    tip: "Slams, charges and calls down rocks. Enraged below half health.",
    specials: [
      { kind: "slam", windup: 1.15, cooldown: 6, minRange: 0, range: 110, size: 155, mul: 2.4, exposed: 1.8 },
      { kind: "rocks", windup: 1.2, cooldown: 7, minRange: 0, range: 320, size: 62, count: 3, mul: 1.6, exposed: 0 },
      { kind: "charge", windup: 1, cooldown: 8, minRange: 120, range: 330, size: 48, length: 380, speed: 520, mul: 2.2, exposed: 2.2 },
    ],
  },
  // Frostpeak
  penguin: {
    id: "penguin", name: "Snow Waddler", level: 4, shape: "penguin", color: "#3d4f73", radius: 17, speed: 105, passive: false, hpMul: 0.731, dmgMul: 2.79, cooldown: 1.2,
    grants: { health: 6, move: 0.5 },
    tip: "Slides at you on its belly.",
    specials: [{ kind: "charge", windup: 0.8, cooldown: 4, minRange: 30, range: 208, size: 19, length: 260, speed: 580, mul: 2, exposed: 1.3 }],
  },
  frostling: {
    id: "frostling", name: "Frostling", level: 4, shape: "imp", color: "#6fc3ea", accent: "#dff4ff", radius: 16, speed: 110, passive: false, hpMul: 1.04, dmgMul: 1.7, cooldown: 1.2,
    grants: { damage: 1, range: 1 },
    tip: "Throws snowballs from a distance.",
    specials: [{ kind: "throw", windup: 0.65, cooldown: 3, minRange: 40, range: 248, size: 13, length: 330, speed: 420, shot: "snow", mul: 1.6, exposed: 0 }],
  },
  snowwolf: {
    id: "snowwolf", name: "Snow Wolf", level: 4, shape: "wolf", color: "#dfe8f2", radius: 19, speed: 160, passive: false, hpMul: 1.1, dmgMul: 1.72, cooldown: 1,
    grants: { speed: 1, move: 0.5 },
    tip: "Pounces like its cousins, only faster.",
    specials: [{ kind: "charge", windup: 0.5, cooldown: 3.2, minRange: 30, range: 152, size: 21, length: 190, speed: 680, mul: 1.8, exposed: 0.9 }],
  },
  yeti: {
    id: "yeti", name: "Yeti", level: 7, shape: "yeti", color: "#eef4fa", accent: "#7d9cc4", radius: 29, speed: 100, passive: false, hpMul: 3.59, dmgMul: 4.9, cooldown: 1.5,
    grants: { health: 12, armor: 1 },
    tip: "Pounds the ice in a wide circle.",
    specials: [{ kind: "slam", windup: 1.05, cooldown: 4, minRange: 0, range: 94, size: 125, mul: 2.6, exposed: 1.6 }],
  },
  iceslime: {
    id: "iceslime", name: "Ice Slime", level: 7, shape: "slime", color: "#8fdcf2", radius: 19, speed: 85, passive: false, hpMul: 1.83, dmgMul: 2.23, cooldown: 1.2,
    grants: { health: 5, regen: 2 },
    tip: "Hops, and shards fall around you.",
    specials: [{ kind: "slam", windup: 0.9, cooldown: 4, minRange: 0, range: 62, size: 82, mul: 2, exposed: 1.6 }, { kind: "rocks", windup: 0.95, cooldown: 3.6, minRange: 0, range: 270, size: 44, count: 2, mul: 1.5, exposed: 0.8 }],
  },
  weaver: {
    id: "weaver", name: "Frost Weaver", level: 7, shape: "spider", color: "#5d86c9", radius: 20, speed: 120, passive: false, hpMul: 1.84, dmgMul: 2.31, cooldown: 1.2,
    grants: { damage: 2 },
    tip: "Its icy webs slow you down.",
    specials: [{ kind: "throw", windup: 0.65, cooldown: 3, minRange: 40, range: 240, size: 16, length: 320, speed: 380, shot: "ice", mul: 1.5, exposed: 0 }],
  },
  banshee: {
    id: "banshee", name: "Banshee", level: 10, shape: "wraith", color: "#a9e8ff", accent: "#3d4c82", radius: 19, speed: 105, passive: false, hpMul: 3.2, dmgMul: 3.07, cooldown: 1.3,
    grants: { lifesteal: 0.2, regen: 6 },
    tip: "Cold fire in threes.",
    specials: [{ kind: "rocks", windup: 0.95, cooldown: 3.6, minRange: 0, range: 270, size: 50, count: 3, mul: 1.9, exposed: 0.8 }],
  },
  icegolem: {
    id: "icegolem", name: "Ice Golem", level: 10, shape: "golem", color: "#86b7dc", accent: "#7fe9ff", radius: 30, speed: 85, passive: false, hpMul: 2.97, dmgMul: 4.81, cooldown: 1.6,
    grants: { health: 18, armor: 1 },
    tip: "Slow and solid. Punish every miss.",
    specials: [{ kind: "slam", windup: 1.1, cooldown: 4, minRange: 0, range: 98, size: 130, mul: 2.6, exposed: 2 }],
  },
  raider: {
    id: "raider", name: "Frost Raider", level: 10, shape: "bandit", color: "#6d86a8", accent: "#34507d", radius: 18, speed: 145, passive: false, hpMul: 3.13, dmgMul: 3.48, cooldown: 1.1,
    grants: { damage: 3, crit: 1 },
    tip: "Three axes at a time.",
    specials: [{ kind: "throw", windup: 0.65, cooldown: 3.2, minRange: 60, range: 248, size: 13, length: 330, speed: 420, shot: "knife", fan: 3, mul: 1.6, exposed: 0 }],
  },
  emperor: {
    id: "emperor", name: "Emperor Waddle", level: 5, shape: "penguin", color: "#2b3557", radius: 33, speed: 115, passive: false, hpMul: 16.3, dmgMul: 2.55, cooldown: 1.3, mini: true,
    grants: { health: 40, armor: 3, move: 3 }, drops: ["emperorcoat"],
    tip: "Slides the length of the field, over and over.",
    specials: [{ kind: "charge", windup: 0.8, cooldown: 2.8, minRange: 30, range: 344, size: 34, length: 430, speed: 620, mul: 2.2, exposed: 1.4 }, { kind: "slam", windup: 1, cooldown: 5, minRange: 0, range: 90, size: 120, mul: 2, exposed: 1.6 }],
  },
  snowmane: {
    id: "snowmane", name: "Snowmane", level: 8, shape: "yeti", color: "#cfe0f2", accent: "#4f74a8", radius: 40, speed: 105, passive: false, hpMul: 16, dmgMul: 3.28, cooldown: 1.5, mini: true,
    grants: { damage: 8, health: 40 }, drops: ["frostmaul"],
    tip: "Huge slams, then boulders of ice.",
    specials: [{ kind: "slam", windup: 1.1, cooldown: 4, minRange: 0, range: 120, size: 160, mul: 2.6, exposed: 1.6 }, { kind: "rocks", windup: 1.1, cooldown: 5, minRange: 0, range: 320, size: 54, count: 4, mul: 1.7, exposed: 0.8 }],
  },
  icequeen: {
    id: "icequeen", name: "Ice Queen", level: 11, shape: "wraith", color: "#e6f8ff", accent: "#4c5fb0", radius: 32, speed: 100, passive: false, hpMul: 24.3, dmgMul: 1.86, cooldown: 1.4, mini: true,
    grants: { crit: 4, damage: 14, range: 8 }, drops: ["spear"],
    tip: "Fans of icicles, then frost underfoot.",
    specials: [{ kind: "throw", windup: 0.75, cooldown: 3.4, minRange: 0, range: 285, size: 15, length: 380, speed: 430, shot: "ice", fan: 5, mul: 1.7, exposed: 0.8 }, { kind: "rocks", windup: 1, cooldown: 5, minRange: 0, range: 330, size: 54, count: 5, mul: 1.8, exposed: 0.8 }],
  },
  // Glacier Pass and the Frozen Citadel.
  tundraboar: {
    id: "tundraboar", name: "Tundra Boar", level: 13, shape: "boar", color: "#c9d8e6", radius: 24, speed: 140, passive: false, hpMul: 4.73, dmgMul: 4.77, cooldown: 1.2,
    grants: { health: 16, armor: 1 },
    tip: "Long charges over the ice.",
    specials: [{ kind: "charge", windup: 0.85, cooldown: 4, minRange: 0, range: 304, size: 28, length: 380, speed: 620, mul: 2.2, exposed: 1.4 }],
  },
  rimescorpion: {
    id: "rimescorpion", name: "Rime Scorpion", level: 13, shape: "scorpion", color: "#86c3dc", accent: "#3d6f92", radius: 21, speed: 130, passive: false, hpMul: 4.23, dmgMul: 1.37, cooldown: 1.1,
    grants: { damage: 4, speed: 1 },
    tip: "Two stingfuls of ice at once.",
    specials: [{ kind: "throw", windup: 0.68, cooldown: 3.1, minRange: 30, range: 247, size: 13, length: 330, speed: 420, shot: "ice", fan: 2, mul: 1.6, exposed: 0 }],
  },
  rimehorn: {
    id: "rimehorn", name: "Old Rimehorn", level: 14, shape: "boar", color: "#a6c6e0", radius: 40, speed: 130, passive: false, hpMul: 29.1, dmgMul: 5.06, cooldown: 1.3, mini: true,
    grants: { health: 160, damage: 15 }, drops: ["glacierplate"],
    tip: "Charges, stamps, and charges again.",
    specials: [{ kind: "charge", windup: 0.9, cooldown: 4, minRange: 0, range: 368, size: 44, length: 460, speed: 640, mul: 2.2, exposed: 1.4 }, { kind: "slam", windup: 1, cooldown: 4, minRange: 0, range: 114, size: 150, mul: 2.6, exposed: 1.8 }],
  },
  frostguard: {
    id: "frostguard", name: "Frost Guard", level: 16, shape: "brute", color: "#5f86b8", radius: 27, speed: 115, passive: false, hpMul: 5.13, dmgMul: 3.55, cooldown: 1.5,
    grants: { health: 60, damage: 6 },
    tip: "Never misses a chance to slam.",
    specials: [{ kind: "slam", windup: 0.95, cooldown: 3.6, minRange: 0, range: 94, size: 124, mul: 2.6, exposed: 1.8 }],
  },
  sorcerer: {
    id: "sorcerer", name: "Ice Sorcerer", level: 16, shape: "wraith", color: "#b8dcff", accent: "#34407f", radius: 20, speed: 105, passive: false, hpMul: 4.8, dmgMul: 2.26, cooldown: 1.3,
    grants: { damage: 9, regen: 12 },
    tip: "Frost falls where you stand.",
    specials: [{ kind: "rocks", windup: 1.05, cooldown: 4.6, minRange: 0, range: 320, size: 52, count: 3, mul: 1.7, exposed: 0.8 }],
  },
  marshal: {
    id: "marshal", name: "Frost Marshal", level: 17, shape: "bandit", color: "#4a6ea8", accent: "#22365f", radius: 34, speed: 145, passive: false, hpMul: 29.2, dmgMul: 2.48, cooldown: 1.1, mini: true,
    grants: { damage: 60, crit: 4 }, drops: ["fists"],
    tip: "Fans of knives, then a leap at you.",
    specials: [{ kind: "throw", windup: 0.68, cooldown: 3.1, minRange: 30, range: 285, size: 13, length: 380, speed: 480, shot: "knife", fan: 5, mul: 1.6, exposed: 0.8 }, { kind: "charge", windup: 0.8, cooldown: 4, minRange: 0, range: 288, size: 34, length: 360, speed: 680, mul: 2.2, exposed: 1.4 }],
  },
  wyrm: {
    id: "wyrm", name: "Frost Wyrm", level: 21, shape: "dragon", color: "#6fb4e6", accent: "#dff4ff", radius: 52, speed: 95, passive: false, hpMul: 19.7, dmgMul: 1.01, cooldown: 1.6, boss: true,
    grants: { health: 500, damage: 80, armor: 6, lifesteal: 1 }, drops: ["frostscythe", "wyrmheart"],
    tip: "Breath, tail slam, dive and falling ice.",
    specials: [{ kind: "throw", windup: 1, cooldown: 6, minRange: 0, range: 360, size: 18, length: 480, speed: 430, shot: "ice", fan: 7, mul: 1.6, exposed: 1.2 }, { kind: "slam", windup: 1.15, cooldown: 6.5, minRange: 0, range: 125, size: 170, mul: 2.4, exposed: 1.8 }, { kind: "rocks", windup: 1.2, cooldown: 7, minRange: 0, range: 340, size: 62, count: 5, mul: 1.7, exposed: 0 }, { kind: "charge", windup: 1, cooldown: 8, minRange: 130, range: 336, size: 52, length: 420, speed: 560, mul: 2.2, exposed: 2.2 }],
  },
  // The Emberlands
  scorpion: {
    id: "scorpion", name: "Scorpion", level: 4, shape: "scorpion", color: "#c98a3a", accent: "#7d4a1c", radius: 20, speed: 120, passive: false, hpMul: 1.62, dmgMul: 2.04, cooldown: 1.1,
    grants: { damage: 2 },
    tip: "Its sting shoots straight ahead.",
    specials: [{ kind: "throw", windup: 0.6, cooldown: 2.8, minRange: 40, range: 225, size: 12, length: 300, speed: 460, shot: "seed", mul: 1.7, exposed: 0 }],
  },
  imp: {
    id: "imp", name: "Fire Imp", level: 4, shape: "imp", color: "#e8552e", accent: "#ffd23f", radius: 16, speed: 125, passive: false, hpMul: 0.865, dmgMul: 1.18, cooldown: 1.1,
    grants: { speed: 1, regen: 1 },
    tip: "Lobs fireballs and giggles.",
    specials: [{ kind: "throw", windup: 0.65, cooldown: 3, minRange: 40, range: 248, size: 13, length: 330, speed: 420, shot: "fire", mul: 1.6, exposed: 0 }],
  },
  emberslime: {
    id: "emberslime", name: "Ember Slime", level: 4, shape: "slime", color: "#f08a2c", radius: 20, speed: 90, passive: false, hpMul: 0.823, dmgMul: 1.69, cooldown: 1.2,
    grants: { health: 7 },
    tip: "Bursts into flame where you stand.",
    specials: [{ kind: "slam", windup: 0.9, cooldown: 4, minRange: 0, range: 68, size: 90, mul: 2, exposed: 1.6 }, { kind: "rocks", windup: 0.95, cooldown: 3.6, minRange: 0, range: 270, size: 46, count: 2, mul: 1.6, exposed: 0.8 }],
  },
  hound: {
    id: "hound", name: "Lava Hound", level: 7, shape: "wolf", color: "#5a3030", radius: 21, speed: 170, passive: false, hpMul: 1.84, dmgMul: 2.05, cooldown: 1,
    grants: { damage: 1, speed: 1, move: 0.5 },
    tip: "A fast pack. Keep them in front of you.",
    specials: [{ kind: "charge", windup: 0.5, cooldown: 3, minRange: 30, range: 176, size: 22, length: 220, speed: 720, mul: 1.8, exposed: 0.9 }],
  },
  magmagolem: {
    id: "magmagolem", name: "Magma Golem", level: 7, shape: "golem", color: "#5c4a52", accent: "#ff6a22", radius: 31, speed: 85, passive: false, hpMul: 2.25, dmgMul: 2.96, cooldown: 1.6,
    grants: { health: 14, armor: 1 },
    tip: "Slams, then the ground erupts.",
    specials: [{ kind: "slam", windup: 1.05, cooldown: 4.5, minRange: 0, range: 101, size: 135, mul: 2.5, exposed: 1.8 }, { kind: "rocks", windup: 1, cooldown: 5.5, minRange: 0, range: 270, size: 48, count: 3, mul: 1.6, exposed: 0.8 }],
  },
  cinderbeetle: {
    id: "cinderbeetle", name: "Cinder Beetle", level: 7, shape: "beetle", color: "#b03a2c", radius: 21, speed: 120, passive: false, hpMul: 1.54, dmgMul: 2.94, cooldown: 1.1,
    grants: { armor: 1, regen: 2 },
    tip: "Charges with a burning horn.",
    specials: [{ kind: "charge", windup: 0.75, cooldown: 3.6, minRange: 30, range: 240, size: 24, length: 300, speed: 580, mul: 2.1, exposed: 1.3 }],
  },
  hellguard: {
    id: "hellguard", name: "Hellguard", level: 10, shape: "brute", color: "#8a2f2a", radius: 28, speed: 115, passive: false, hpMul: 3.12, dmgMul: 3.79, cooldown: 1.5,
    grants: { health: 14, damage: 2 },
    tip: "A heavy maul and no patience.",
    specials: [{ kind: "slam", windup: 0.95, cooldown: 3.6, minRange: 0, range: 101, size: 135, mul: 2.6, exposed: 1.7 }],
  },
  cultist: {
    id: "cultist", name: "Ash Cultist", level: 10, shape: "wraith", color: "#ff9a4b", accent: "#4a2030", radius: 19, speed: 105, passive: false, hpMul: 2.65, dmgMul: 2.26, cooldown: 1.4,
    grants: { lifesteal: 0.4, damage: 5 },
    tip: "Calls fire down in threes.",
    specials: [{ kind: "rocks", windup: 0.9, cooldown: 3.2, minRange: 0, range: 270, size: 54, count: 3, mul: 1.9, exposed: 0.8 }],
  },
  ashblade: {
    id: "ashblade", name: "Ash Blade", level: 10, shape: "bandit", color: "#4a3f4a", accent: "#b03a2c", radius: 19, speed: 155, passive: false, hpMul: 3.14, dmgMul: 3.5, cooldown: 1,
    grants: { damage: 3, crit: 1 },
    tip: "Darts in, then throws a fan of knives.",
    specials: [{ kind: "charge", windup: 0.55, cooldown: 4.5, minRange: 70, range: 184, size: 22, length: 230, speed: 700, mul: 1.7, exposed: 0.9 }, { kind: "throw", windup: 0.6, cooldown: 3.4, minRange: 60, range: 248, size: 13, length: 330, speed: 420, shot: "knife", fan: 3, mul: 1.5, exposed: 0 }],
  },
  scorpionking: {
    id: "scorpionking", name: "Scorpion King", level: 5, shape: "scorpion", color: "#a83a5e", accent: "#5a1f36", radius: 36, speed: 115, passive: false, hpMul: 17.9, dmgMul: 1.05, cooldown: 1.2, mini: true,
    grants: { damage: 5, speed: 5 }, drops: ["stinger"],
    tip: "Stings in a fan, then rushes.",
    specials: [{ kind: "throw", windup: 0.7, cooldown: 3.2, minRange: 0, range: 285, size: 14, length: 380, speed: 480, shot: "seed", fan: 5, mul: 1.6, exposed: 0.8 }, { kind: "charge", windup: 0.8, cooldown: 4.5, minRange: 60, range: 256, size: 36, length: 320, speed: 600, mul: 2.2, exposed: 1.5 }],
  },
  cinderhound: {
    id: "cinderhound", name: "Cinder Hound", level: 8, shape: "wolf", color: "#8a2a1c", radius: 34, speed: 170, passive: false, hpMul: 16.4, dmgMul: 2.74, cooldown: 1.1, mini: true,
    grants: { health: 50, armor: 4, move: 3 }, drops: ["salamander"],
    tip: "Never stops pouncing.",
    specials: [{ kind: "charge", windup: 0.55, cooldown: 2.2, minRange: 0, range: 240, size: 30, length: 300, speed: 700, mul: 1.9, exposed: 0.9 }, { kind: "rocks", windup: 0.95, cooldown: 6, minRange: 0, range: 300, size: 50, count: 3, mul: 1.6, exposed: 0.8 }],
  },
  pitlord: {
    id: "pitlord", name: "Pit Lord", level: 11, shape: "brute", color: "#6a1f3a", radius: 40, speed: 110, passive: false, hpMul: 25, dmgMul: 4.18, cooldown: 1.6, mini: true,
    grants: { health: 90, damage: 12 }, drops: ["magmaaxe"],
    tip: "A quake, a rush and a rain of fire.",
    specials: [{ kind: "slam", windup: 1.05, cooldown: 4.2, minRange: 0, range: 124, size: 165, mul: 2.6, exposed: 1.8 }, { kind: "charge", windup: 0.85, cooldown: 5.5, minRange: 100, range: 288, size: 42, length: 360, speed: 580, mul: 2.2, exposed: 1.6 }, { kind: "rocks", windup: 1, cooldown: 7, minRange: 0, range: 320, size: 54, count: 4, mul: 1.7, exposed: 0 }],
  },
  // The Cinder Wastes and the Throne of Fire.
  cinderape: {
    id: "cinderape", name: "Cinder Ape", level: 13, shape: "yeti", color: "#6b4038", accent: "#ff9a4b", radius: 30, speed: 115, passive: false, hpMul: 3.74, dmgMul: 3.09, cooldown: 1.5,
    grants: { health: 25, regen: 6 },
    tip: "Pounds the ground. Let it miss.",
    specials: [{ kind: "slam", windup: 1, cooldown: 4, minRange: 0, range: 101, size: 134, mul: 2.6, exposed: 1.8 }],
  },
  drakeling: {
    id: "drakeling", name: "Drakeling", level: 13, shape: "dragon", color: "#d8643a", accent: "#ffd23f", radius: 26, speed: 130, passive: false, hpMul: 4.02, dmgMul: 1.44, cooldown: 1.2,
    grants: { damage: 5, speed: 1 },
    tip: "A small dragon is still a dragon.",
    specials: [{ kind: "throw", windup: 0.68, cooldown: 3.1, minRange: 30, range: 247, size: 14, length: 330, speed: 420, shot: "fire", fan: 3, mul: 1.6, exposed: 0 }],
  },
  cinderback: {
    id: "cinderback", name: "Old Cinderback", level: 14, shape: "yeti", color: "#4a2a28", accent: "#ff6a22", radius: 44, speed: 115, passive: false, hpMul: 28.5, dmgMul: 3.79, cooldown: 1.5, mini: true,
    grants: { health: 150, damage: 20 }, drops: ["volcano"],
    tip: "Wide slams, then falling rock.",
    specials: [{ kind: "slam", windup: 1.05, cooldown: 3.8, minRange: 0, range: 129, size: 170, mul: 2.6, exposed: 1.6 }, { kind: "rocks", windup: 1.05, cooldown: 4.6, minRange: 0, range: 320, size: 56, count: 5, mul: 1.7, exposed: 0.8 }],
  },
  dreadknight: {
    id: "dreadknight", name: "Dread Knight", level: 16, shape: "brute", color: "#3a2f4a", radius: 29, speed: 125, passive: false, hpMul: 4.65, dmgMul: 3, cooldown: 1.4,
    grants: { health: 65, damage: 7 },
    tip: "Slams, or runs you down.",
    specials: [{ kind: "slam", windup: 0.95, cooldown: 4, minRange: 0, range: 97, size: 128, mul: 2.6, exposed: 1.8 }, { kind: "charge", windup: 0.85, cooldown: 4, minRange: 0, range: 256, size: 30, length: 320, speed: 620, mul: 2.2, exposed: 1.4 }],
  },
  flameweaver: {
    id: "flameweaver", name: "Flame Weaver", level: 16, shape: "spider", color: "#b0402a", radius: 22, speed: 130, passive: false, hpMul: 5.03, dmgMul: 1.79, cooldown: 1.2,
    grants: { damage: 7, range: 2 },
    tip: "Webs of fire, two at a time.",
    specials: [{ kind: "throw", windup: 0.68, cooldown: 3.1, minRange: 30, range: 247, size: 15, length: 330, speed: 420, shot: "fire", fan: 2, mul: 1.6, exposed: 0 }],
  },
  warlock: {
    id: "warlock", name: "The Warlock", level: 17, shape: "wraith", color: "#ffb04b", accent: "#3a1230", radius: 35, speed: 110, passive: false, hpMul: 29.3, dmgMul: 1.93, cooldown: 1.4, mini: true,
    grants: { damage: 65, crit: 4, range: 8 }, drops: ["tome"],
    tip: "Seven fires at once, then the sky.",
    specials: [{ kind: "throw", windup: 0.68, cooldown: 3.8, minRange: 30, range: 315, size: 15, length: 420, speed: 440, shot: "fire", fan: 7, mul: 1.6, exposed: 0.9 }, { kind: "rocks", windup: 1.05, cooldown: 4.6, minRange: 0, range: 320, size: 56, count: 6, mul: 1.7, exposed: 0.8 }],
  },
  dragon: {
    id: "dragon", name: "Ember Dragon", level: 21, shape: "dragon", color: "#c93a2a", accent: "#ffb03a", radius: 58, speed: 105, passive: false, hpMul: 20.3, dmgMul: 0.883, cooldown: 1.5, boss: true,
    grants: { health: 600, damage: 100, armor: 8, lifesteal: 1 }, drops: ["sunblade", "dragonplate"],
    tip: "Everything burns. Watch the ground.",
    specials: [{ kind: "throw", windup: 0.95, cooldown: 5.5, minRange: 0, range: 390, size: 20, length: 520, speed: 460, shot: "fire", fan: 9, mul: 1.6, exposed: 1.2 }, { kind: "slam", windup: 1.1, cooldown: 6, minRange: 0, range: 135, size: 185, mul: 2.4, exposed: 1.8 }, { kind: "rocks", windup: 1.15, cooldown: 6.5, minRange: 0, range: 360, size: 60, count: 7, mul: 1.7, exposed: 0 }, { kind: "charge", windup: 0.95, cooldown: 7.5, minRange: 130, range: 368, size: 56, length: 460, speed: 600, mul: 2.2, exposed: 2.2 }],
  },
};

/** Damage bonus against an exposed creature. */
export const EXPOSED_MUL = 1.5;
/** Extra seconds exposed after charging into something solid. */
export const BONK_BONUS = 1;
/** Boss below this share of its HP winds up and recovers faster. */
export const ENRAGE_AT = 0.5;
/** At most this many creatures wind up at once, so packs stay readable. */
export const MAX_WINDUPS = 2;

// The curves follow a hero who beat about 60% of all lower tiers: a creature with both
// multipliers at 1 takes them about 4 s, and its plain hit costs them about 6% of their health.
const HP_BASE = 115, HP_GROWTH = 1.39;
const DMG_BASE = 6, DMG_GROWTH = 1.35;
export const enemyMaxHp = (t: EnemyType) => Math.round(HP_BASE * HP_GROWTH ** (t.level - 1) * t.hpMul);
export const enemyDamage = (t: EnemyType) => Math.max(1, Math.round(DMG_BASE * DMG_GROWTH ** (t.level - 1) * t.dmgMul));
// ---------- gear ----------
// Minibosses and bosses drop gear, and chests hold the rest (CHEST_LOOT). Each goes in the
// slot of its own kind. `mods` count while it's worn; spares can be broken down for
// `scrap`, which is permanent.

export interface Item {
  id: string;
  name: string;
  color: string;
  mods: Partial<Stats>;
  scrap: Partial<Stats>;
  slot: Slot;
  /** Tier of the zone it comes from; 0 for what you start with. */
  tier: number;
}

export interface Weapon extends Item {
  kind: "weapon";
  slot: "weapon";
  /** Effects, described in `text`. */
  text: string;
  /** Every Nth swing staggers. */
  stagger?: number;
  /** Share of each hit that bleeds out over 3 s. */
  bleed?: number;
  /** Others in reach take `mul` of the hit: in front, or all around. */
  sweep?: { around: boolean; mul: number };
  /** +8% per hit on the same target, up to +40%. */
  duel?: boolean;
  /** Every Nth swing sends out a blade wave. */
  wave?: number;
  /** Seconds each hit slows for. */
  chill?: number;
  /** What it is: picks the icon and how it's held. */
  look: "club" | "axe" | "sword" | "blades" | "scythe" | "maul" | "spear" | "bow" | "staff" | "boomerang" | "fists" | "tome";
  /** Attack speed multiplier, and damage multiplier for every hit. */
  pace?: number;
  heft?: number;
  /** Shoots instead of swinging: extra reach, how many it passes through, and a blast or a flight back. */
  shoot?: { look: "arrow" | "boomerang" | "orb"; range: number; speed: number; r: number; pierce: number; mul: number; boom?: number; back?: boolean };
  /** Each hit shakes the ground: others within `r` take `mul`. */
  quake?: { r: number; mul: number };
  /** Hits everything in a line this much longer than its reach. */
  lance?: { extra: number; mul: number };
  /** Lightning jumps from each hit to this many others. */
  arc?: { n: number; mul: number };
  /** Every Nth hit strikes everything close for `mul`. */
  combo?: { every: number; mul: number };
  /** Each hit makes the target take 4% more damage, up to 40%. */
  venom?: boolean;
  /** Creatures it defeats explode for this share of a hit. */
  blast?: number;
  /** Share of max health healed by each defeat. */
  reap?: number;
}
/** One hit of this weapon against the hero's damage stat. */
export const hitMul = (w: Weapon) => (w.heft ?? 1) * (w.shoot?.mul ?? 1);
/** Everything worn that isn't a weapon, charms too. */
export interface Armour extends Item {
  kind: "armour";
  slot: Exclude<Slot, "weapon">;
  /** A special look for the icon and model, if it has one. */
  look?: string;
  /** A line about it. */
  text?: string;
}
export type Gear = Weapon | Armour;

// One weapon is in hand at a time. Those of a tier are about as strong as each other but
// fight differently: shooters trade power for distance, quick blades and duelling swords
// are for single creatures, sweeps for packs.
export const WEAPONS: Weapon[] = [
  { kind: "weapon", look: "club", id: "club", name: "Wooden Club", color: "#a8743f", slot: "weapon", tier: 0, mods: {}, scrap: { damage: 1 }, stagger: 4, text: "Every 4th hit staggers." },
  { kind: "weapon", look: "axe", id: "bronze", name: "Bronze Hatchet", color: "#cd8b4a", slot: "weapon", tier: 1, mods: { damage: 6 }, scrap: { damage: 1 }, bleed: 0.4, text: "Hits bleed for 40% more over 3 s." },
  { kind: "weapon", look: "sword", id: "iron", name: "Greyfang Sword", color: "#b9c0c8", slot: "weapon", tier: 2, mods: { damage: 16 }, scrap: { damage: 3 }, sweep: { around: false, mul: 0.6 }, text: "Hits everything in front for 60%." },
  { kind: "weapon", look: "blades", id: "fangs", name: "Brood Fangs", color: "#b6e05a", slot: "weapon", tier: 2, mods: { damage: 11, move: 5 }, scrap: { damage: 2, range: 2 }, pace: 1.4, heft: 0.72, bleed: 0.4, text: "Fast twin blades. Hits bleed for 40% more over 3 s." },
  { kind: "weapon", look: "bow", id: "reedbow", name: "Reed Bow", color: "#9fc65a", slot: "weapon", tier: 2, mods: { damage: 15, crit: 5 }, scrap: { damage: 3, range: 1 }, shoot: { look: "arrow", range: 130, speed: 640, r: 11, pierce: 2, mul: 0.85 }, text: "Shoots from far away. Arrows pass through two creatures." },
  { kind: "weapon", look: "boomerang", id: "boomerang", name: "Rime Boomerang", color: "#7fe0f0", slot: "weapon", tier: 2, mods: { damage: 12, move: 4 }, scrap: { damage: 3, move: 0.5 }, chill: 1, shoot: { look: "boomerang", range: 100, speed: 470, r: 20, pierce: 99, mul: 0.55, back: true }, text: "Flies out and back, hitting everything on the way both times. Slows." },
  { kind: "weapon", look: "blades", id: "stinger", name: "Twin Stingers", color: "#ff8fb0", slot: "weapon", tier: 2, mods: { damage: 9, speed: 5 }, scrap: { damage: 2, speed: 1 }, pace: 1.4, heft: 0.72, venom: true, text: "Fast twin blades. Each hit poisons: the target takes 4% more damage, up to 40%." },
  { kind: "weapon", look: "sword", id: "steel", name: "Duelist's Blade", color: "#e6edf5", slot: "weapon", tier: 3, mods: { damage: 38, crit: 8 }, scrap: { damage: 7 }, duel: true, text: "+8% per hit on one target, up to +40%." },
  { kind: "weapon", look: "scythe", id: "scythe", name: "Soul Scythe", color: "#c7a8ff", slot: "weapon", tier: 3, mods: { damage: 34, range: 10, lifesteal: 2 }, scrap: { damage: 6, lifesteal: 0.2 }, sweep: { around: true, mul: 0.7 }, reap: 0.04, text: "Hits everything around you for 70%. Each defeat heals 4%." },
  { kind: "weapon", look: "maul", id: "frostmaul", name: "Frost Maul", color: "#9fd4f2", slot: "weapon", tier: 3, mods: { damage: 38, health: 60 }, scrap: { damage: 7 }, pace: 0.62, heft: 1.6, stagger: 3, chill: 1.5, quake: { r: 90, mul: 0.5 }, text: "Slow and heavy: 160% hits that shake the ground around them for half. Slows, and every 3rd hit staggers." },
  { kind: "weapon", look: "spear", id: "spear", name: "Icicle Spear", color: "#d6f4ff", slot: "weapon", tier: 4, mods: { damage: 95, range: 15, crit: 5 }, scrap: { damage: 13 }, chill: 1.5, lance: { extra: 80, mul: 0.9 }, text: "Long reach. Runs through everything in a line for 90%, and slows." },
  { kind: "weapon", look: "axe", id: "magmaaxe", name: "Magma Axe", color: "#ff7a2c", slot: "weapon", tier: 4, mods: { damage: 95, health: 130 }, scrap: { damage: 12, health: 20 }, blast: 1.5, sweep: { around: false, mul: 0.6 }, text: "Hits everything in front for 60%. Whatever it defeats explodes for 150%." },
  { kind: "weapon", look: "staff", id: "stormstaff", name: "Storm Staff", color: "#8f9bff", slot: "weapon", tier: 5, mods: { damage: 190, range: 20 }, scrap: { damage: 25 }, arc: { n: 3, mul: 0.5 }, text: "Lightning jumps from each hit to three others for 50%." },
  { kind: "weapon", look: "maul", id: "volcano", name: "Volcano Maul", color: "#e0482a", slot: "weapon", tier: 5, mods: { damage: 160, health: 260 }, scrap: { damage: 22, health: 40 }, pace: 0.5, heft: 2, bleed: 0.3, quake: { r: 125, mul: 0.6 }, text: "The slowest and hardest: 200% hits that erupt around them for 60%, and burn for 30% more." },
  { kind: "weapon", look: "sword", id: "mithril", name: "Mithril Blade", color: "#7fc4ff", slot: "weapon", tier: 6, mods: { damage: 370, crit: 8 }, scrap: { damage: 50 }, wave: 3, bleed: 0.2, text: "Every 3rd swing sends out a blade wave. Hits bleed for 20% more." },
  { kind: "weapon", look: "fists", id: "fists", name: "Avalanche Fists", color: "#bfe6ff", slot: "weapon", tier: 6, mods: { damage: 390, armor: 10 }, scrap: { damage: 50, speed: 1 }, pace: 1.8, heft: 0.55, combo: { every: 5, mul: 2.5 }, text: "A flurry of light punches. Every 5th one hits everything close for 250%." },
  { kind: "weapon", look: "tome", id: "tome", name: "Warlock's Tome", color: "#ff9a4b", slot: "weapon", tier: 6, mods: { damage: 370, crit: 8 }, scrap: { damage: 45, crit: 1 }, shoot: { look: "orb", range: 115, speed: 430, r: 15, pierce: 0, mul: 0.9, boom: 85 }, bleed: 0.3, text: "Throws fire that explodes on everything near the target, and burns for 30% more." },
  { kind: "weapon", look: "scythe", id: "frostscythe", name: "Winter's Scythe", color: "#8fb8ff", slot: "weapon", tier: 7, mods: { damage: 760, lifesteal: 2, range: 10 }, scrap: { damage: 80 }, chill: 1, reap: 0.06, sweep: { around: true, mul: 0.8 }, text: "Hits everything around you for 80% and slows it. Each defeat heals 6%." },
  { kind: "weapon", look: "sword", id: "sunblade", name: "Sunblade", color: "#ffe14d", slot: "weapon", tier: 7, mods: { damage: 540, crit: 8, speed: 10 }, scrap: { damage: 90 }, wave: 2, bleed: 0.3, text: "Every 2nd swing sends out a blade wave. Burns for 30% more over 3 s." },
];

export const ARMOURS: Armour[] = [
  // Bodies
  { kind: "armour", slot: "body", tier: 0, id: "cloth", name: "Travel Clothes", color: "#b9a27c", mods: {}, scrap: { health: 5 } },
  { kind: "armour", slot: "body", tier: 1, id: "jelly", name: "Royal Jelly Coat", color: "#4fc3a1", mods: { health: 30, regen: 6 }, scrap: { health: 8, regen: 1 } },
  { kind: "armour", slot: "body", tier: 2, id: "tuskhide", name: "Tuskhide Vest", color: "#8d5a3a", mods: { armor: 12, health: 40 }, scrap: { armor: 1, health: 12 } },
  { kind: "armour", slot: "body", tier: 2, id: "emperorcoat", name: "Emperor's Coat", color: "#3d4f86", mods: { armor: 6, health: 70, regen: 6 }, scrap: { health: 15, regen: 2 } },
  { kind: "armour", slot: "body", tier: 3, id: "warplate", name: "Warchief's Plate", color: "#b04a5e", mods: { armor: 20, health: 120 }, scrap: { armor: 2, health: 25 } },
  { kind: "armour", slot: "body", tier: 3, id: "salamander", name: "Salamander Scale", color: "#d8552c", mods: { armor: 12, health: 120, speed: 8, move: 3 }, scrap: { health: 30, speed: 1 } },
  { kind: "armour", slot: "body", tier: 5, id: "glacierplate", name: "Glacier Plate", color: "#8fd0f0", mods: { armor: 26, health: 470, regen: 30 }, scrap: { armor: 2, health: 70 } },
  { kind: "armour", slot: "body", tier: 6, id: "stoneplate", name: "Stoneheart Plate", color: "#8f9ab0", mods: { armor: 38, health: 750, regen: 50 }, scrap: { armor: 3, health: 120 } },
  { kind: "armour", slot: "body", tier: 7, id: "dragonplate", name: "Dragonplate", color: "#a8283a", mods: { armor: 36, health: 1300, regen: 90 }, scrap: { armor: 3, health: 200 } },
  // Helmets
  { kind: "armour", slot: "helmet", tier: 1, id: "beetlecap", name: "Beetleshell Cap", color: "#5b8de0", mods: { health: 15, armor: 2 }, scrap: { health: 5 }, text: "Half a beetle, and a good fit." },
  { kind: "armour", slot: "helmet", tier: 2, id: "chitinmask", name: "Chitin Mask", color: "#c98a3a", mods: { health: 20, crit: 4 }, scrap: { health: 7 }, text: "Narrow eyes, sharp aim." },
  { kind: "armour", slot: "helmet", tier: 3, id: "ruinhelm", name: "Sentinel's Helm", color: "#b7a878", mods: { health: 55, armor: 5 }, scrap: { health: 12, armor: 1 }, text: "It guarded the ruins long before the bandits came." },
  { kind: "armour", slot: "helmet", tier: 4, id: "golemhelm", name: "Golemstone Helm", color: "#6f7f9a", mods: { health: 110, armor: 9 }, scrap: { health: 20, armor: 1 }, text: "Carved from a golem that no longer needs it." },
  { kind: "armour", slot: "helmet", tier: 5, id: "stormhelm", name: "Stormcrest", color: "#a8b4ff", mods: { health: 180, crit: 8 }, scrap: { health: 35 }, text: "The crest hums before thunder." },
  { kind: "armour", slot: "helmet", tier: 6, id: "dreadhelm", name: "Dread Helm", color: "#4c3a66", mods: { health: 420, armor: 10, crit: 4 }, scrap: { health: 70, armor: 1 }, text: "Nobody holds its gaze for long." },
  // Gloves
  { kind: "armour", slot: "gloves", tier: 2, id: "wolfgrips", name: "Wolfhide Grips", color: "#8e98a6", mods: { speed: 8, damage: 3 }, scrap: { speed: 1 }, text: "Quick as the pack." },
  { kind: "armour", slot: "gloves", tier: 3, id: "icegrips", name: "Frozen Grips", color: "#a6e4f7", mods: { damage: 16, crit: 2 }, scrap: { damage: 4 }, text: "Whatever they hold stays held." },
  { kind: "armour", slot: "gloves", tier: 3, id: "cindergrips", name: "Cinder Wraps", color: "#ff8a3c", mods: { damage: 8, speed: 8 }, scrap: { damage: 2, speed: 1 }, text: "Still warm." },
  { kind: "armour", slot: "gloves", tier: 4, id: "cutthroat", name: "Cutthroat Gloves", color: "#5f8a6a", mods: { damage: 16, crit: 8 }, scrap: { damage: 4, crit: 0.5 }, text: "Light fingers find the weak spot." },
  { kind: "armour", slot: "gloves", tier: 5, id: "apefists", name: "Ape Knuckles", color: "#8a5848", mods: { damage: 65, armor: 4 }, scrap: { damage: 12 }, text: "For pounding the ground, or anything else." },
  { kind: "armour", slot: "gloves", tier: 6, id: "marshalgauntlets", name: "Marshal's Gauntlets", color: "#3f6fc0", mods: { damage: 85, speed: 10, crit: 4 }, scrap: { damage: 18 }, text: "Drilled into perfect rhythm." },
  // Boots
  { kind: "armour", slot: "boots", tier: 1, id: "trailboots", name: "Trail Boots", color: "#a8743f", mods: { move: 5, regen: 2 }, scrap: { move: 0.5, regen: 1 }, text: "Someone hid their best pair and forgot where." },
  { kind: "armour", slot: "boots", tier: 2, id: "snowshoes", name: "Snowshoes", color: "#dfe8f2", mods: { move: 5, armor: 4 }, scrap: { move: 0.5, armor: 1 }, text: "They work on grass too." },
  { kind: "armour", slot: "boots", tier: 3, id: "houndtreads", name: "Hound Treads", color: "#c23b2a", mods: { move: 9, regen: 8 }, scrap: { move: 1, regen: 2 }, text: "Made for running things down." },
  { kind: "armour", slot: "boots", tier: 4, id: "waders", name: "Fen Waders", color: "#66794a", mods: { regen: 28, armor: 5, move: 3 }, scrap: { regen: 5 }, text: "The mud in them has healing powers. Probably." },
  { kind: "armour", slot: "boots", tier: 5, id: "rimetreads", name: "Rime Treads", color: "#79b8e8", mods: { armor: 12, move: 5, regen: 15 }, scrap: { armor: 1, regen: 4 }, text: "Spiked for the glacier." },
  { kind: "armour", slot: "boots", tier: 6, id: "cindersteps", name: "Cindersteps", color: "#ffb03a", mods: { move: 10, regen: 60, armor: 6 }, scrap: { move: 1, regen: 10 }, text: "Every step leaves a glowing print." },
  // Charms: the odd ones, some with a price
  { kind: "armour", slot: "charm", tier: 3, id: "gravelocket", name: "Grave Locket", color: "#b48cff", mods: { lifesteal: 2.5 }, scrap: { lifesteal: 0.3 }, text: "Something inside is thirsty." },
  { kind: "armour", slot: "charm", tier: 3, id: "icelens", name: "Ice Lens", color: "#4cc3d9", mods: { range: 25 }, scrap: { range: 3 }, text: "Brings far things nearer." },
  { kind: "armour", slot: "charm", tier: 4, id: "mosscharm", name: "Heart of Moss", color: "#6fae45", mods: { regen: 35, health: 60 }, scrap: { regen: 6 }, text: "It beats, slowly." },
  { kind: "armour", slot: "charm", tier: 4, id: "warbrand", name: "War Brand", color: "#e23c2c", mods: { damage: 40, health: -120 }, scrap: { damage: 8 }, text: "Hurts them more than you. Slightly." },
  { kind: "armour", slot: "charm", tier: 5, id: "thunderstone", name: "Thunderstone", color: "#ffe14d", mods: { speed: 22, armor: -10 }, scrap: { speed: 2 }, text: "You move first and think later." },
  { kind: "armour", slot: "charm", tier: 5, id: "drakefang", name: "Drake Fang", color: "#ff6fa0", mods: { crit: 14, regen: -20 }, scrap: { crit: 1 }, text: "A small tooth with a large temper." },
  { kind: "armour", slot: "charm", tier: 7, id: "wyrmheart", name: "Wyrmheart", color: "#bfe8ff", mods: { lifesteal: 2, range: 20, health: 400 }, scrap: { health: 100, lifesteal: 0.3 }, text: "Cold to the touch, and still awake." },
];
export const GEAR: Gear[] = [...WEAPONS, ...ARMOURS];
/** What is in the chests of `buildWorld`, by chest id: two to a zone, in zone order. A
 *  few turn up twice, in different regions, so every slot can be filled whichever way you go. */
export const CHEST_LOOT: string[] = [
  "beetlecap", "trailboots", // Meadow
  "reedbow", "wolfgrips", // Pinewood
  "ruinhelm", "gravelocket", // Old Ruins
  "waders", "cutthroat", // Mistfen
  "stormhelm", "thunderstone", // Stormcrags
  "boomerang", "snowshoes", // Snowfields
  "icegrips", "icelens", // Frozen Lake
  "golemhelm", "cutthroat", // Ice Caverns
  "rimetreads", "thunderstone", // Glacier Pass
  "marshalgauntlets", "dreadhelm", // Frozen Citadel
  "reedbow", "chitinmask", // Ash Dunes
  "houndtreads", "cindergrips", // Lava Fields
  "warbrand", "golemhelm", // Obsidian Keep
  "apefists", "drakefang", // Cinder Wastes
  "cindersteps", "dreadhelm", // Throne of Fire
];
/** What a weapon does to each hit and to the pace of attacks. */
export const armsOf = (w: Weapon): Arms => ({ mul: hitMul(w), pace: w.pace ?? 1 });
/** Item levels, 1 to 8: how far out a piece comes from, so how strong it is. White text sits on `color`. */
export const RANKS = [
  { name: "Basic", color: "#6f675f" }, { name: "Common", color: "#5d7285" }, { name: "Uncommon", color: "#2f7d3f" }, { name: "Rare", color: "#2468b4" },
  { name: "Epic", color: "#7a42b8" }, { name: "Heroic", color: "#b0318a" }, { name: "Legendary", color: "#b35a00" }, { name: "Mythic", color: "#c02f2f" },
];
export const itemLevel = (g: Gear) => g.tier + 1;
export const rankOf = (g: Gear) => RANKS[g.tier];

export const gear = (id: string) => GEAR.find((g) => g.id === id);
/** Who drops an item; nobody if it only comes from chests. */
export const dropper = (id: string) => Object.values(ENEMIES).find((e) => e.drops?.includes(id));
/** Ids of the chests that hold an item. */
export const chestsWith = (id: string) => CHEST_LOOT.flatMap((x, i) => (x === id ? [i] : []));

export const PLAYER_SPEED = 175;
export const PLAYER_RADIUS = 16;
export const ATTACK_REACH = 38;
/** Seconds between swings at +0% attack speed. */
export const ATTACK_COOLDOWN = 0.7;

// ---------- skills ----------
// One point per level, spent on four paths of three rows. Every skill works by itself:
// the hero casts it when its moment comes, so movement stays the only control.
// Skills build on each other through what sticks to a creature: bleeding, slowed,
// burning, dizzy (the sim's "exposed").

export type PathId = "fury" | "storm" | "guard" | "hunt";
type Ranks<T> = [T, T, T];

export interface Skill {
  id: string;
  name: string;
  path: PathId;
  /** 0 to 2, see `rowNeeds`. */
  row: number;
  color: string;
  /** Seconds between casts; 0 for skills that are always on. */
  cooldown: number;
  /** What it does at ranks 1, 2 and 3. */
  ranks: Ranks<string>;
  /** The numbers in those texts, by rank. */
  n: Record<string, Ranks<number>>;
  /** Comes and goes, so it gets a chip on the game screen. */
  live: boolean;
  /** A trade: shares gained and lost (0.35 = 35% more). Crit, life steal and range are plain points. */
  trade?: Ranks<Partial<Stats>>;
}
export interface Path { id: PathId; name: string; color: string; blurb: string; skills: Skill[] }

/** Points a path takes before its rows open. */
export const rowNeeds = [0, 4, 10];
export const MAX_RANK = 3;
/** Skill points earned by a level. */
export const pointsAt = (level: number) => Math.max(0, level - 1);

interface Draft {
  id: string;
  name: string;
  color: string;
  cd?: number;
  live?: boolean;
  n?: Record<string, Ranks<number>>;
  /** Shares come in as whole percentages. `r` is the rank, and `more` what rank 3 adds. */
  text: (n: Record<string, number>) => string;
  more?: string;
  trade?: Ranks<Partial<Stats>>;
}
/** Texts are made from the numbers the sim uses, so they can't drift apart. */
const path = (id: PathId, name: string, color: string, blurb: string, drafts: Draft[]): Path => ({
  id, name, color, blurb,
  skills: drafts.map((d, i): Skill => {
    const n = d.n ?? {};
    const ranks = [0, 1, 2].map((r) => {
      const at = Object.fromEntries(Object.entries(n).map(([k, v]) => [k, PLAIN_N.includes(k) ? v[r] : Math.round(v[r] * 100)]));
      return d.text(at) + (r === 2 && d.more ? ` ${d.more}` : "");
    }) as Ranks<string>;
    return { id: d.id, name: d.name, path: id, row: Math.floor(i / 3), color: d.color, cooldown: d.cd ?? 0, ranks, n, live: d.live ?? !!d.cd, trade: d.trade };
  }),
});
/** Skill numbers that are seconds or counts, not shares. */
const PLAIN_N = ["secs", "jumps"];

export const PATHS: Path[] = [
  path("fury", "Fury", "#d8433a", "Heavy hits and open wounds. Best close to danger.", [
    { id: "whirl", name: "Whirlwind", color: "#f0a43a", cd: 6, n: { mul: [0.5, 0.62, 0.75] },
      text: (n) => `With two creatures close, or a boss, spin and hit them all for ${n.mul}%. +50% to bleeding creatures.`, more: "Pulls them in first." },
    { id: "heavy", name: "Heavy Hands", color: "#b8622a", text: () => "Slower, harder swings.",
      trade: [{ damage: 0.1, speed: -0.06 }, { damage: 0.15, speed: -0.08 }, { damage: 0.16, speed: -0.06 }] },
    { id: "rend", name: "Open Wounds", color: "#c23a3a", n: { mul: [0.05, 0.07, 0.09] },
      text: (n) => `Your hits leave creatures bleeding for ${n.mul}% more over 3 s.`, more: "When one falls, its wounds pass to the nearest creature." },
    { id: "execute", name: "Executioner", color: "#a8324a", live: true, n: { mul: [0.18, 0.26, 0.32] },
      text: (n) => `${n.mul}% more damage to creatures below 30% health, or below 45% if they bleed.`, more: "Finishing one heals you for 4%." },
    { id: "rage", name: "Berserk", color: "#c4362e", live: true, n: { mul: [0.15, 0.23, 0.3] },
      text: (n) => `The less health you have, the harder you hit: up to ${n.mul}% more.`, more: "Below half health you also swing 15% faster." },
    { id: "blood", name: "Blood Pact", color: "#b02f6a", text: () => "Heal by hitting instead of by waiting.",
      trade: [{ lifesteal: 2, regen: -0.3 }, { lifesteal: 4, regen: -0.45 }, { lifesteal: 6, regen: -0.25 }] },
    { id: "twin", name: "Shadow Twin", color: "#6b4aa8", n: { mul: [0.05, 0.08, 0.11] },
      text: (n) => `A shadow repeats each of your hits for ${n.mul}%. +50% to bleeding creatures.`, more: "Every fourth time it cuts all others round your target for 40%." },
    { id: "streak", name: "Frenzy", color: "#d88a1c", live: true, n: { mul: [0.03, 0.05, 0.07] },
      text: (n) => `Each defeat makes you attack ${n.mul}% faster for 6 s, up to 5 times over.`, more: "A defeat also readies Whirlwind." },
    { id: "bargain", name: "Reckless", color: "#a02a4a", text: () => "All attack, no defence.",
      trade: [{ damage: 0.08, armor: -0.2, regen: -0.2 }, { damage: 0.14, armor: -0.3, regen: -0.3 }, { damage: 0.17, armor: -0.2, regen: -0.2 }] },
  ]),
  path("storm", "Storm", "#6a5be0", "Spells that cast themselves while you walk.", [
    { id: "bolt", name: "Chain Bolt", color: "#6a5be0", cd: 5, n: { mul: [0.3, 0.38, 0.45], jumps: [3, 3, 5] },
      text: (n) => `Lightning jumps between up to ${n.jumps} creatures for ${n.mul}%, a little less each time. +50% to slowed creatures.` },
    { id: "orbit", name: "Spirit Blades", color: "#3f9fb0", n: { mul: [0.06, 0.09, 0.12] },
      text: (n) => `Three blades circle you and cut creatures you're fighting for ${n.mul}% a second.`, more: "They set what they cut on fire." },
    { id: "frost", name: "Frost Ring", color: "#4aa8e0", cd: 8, n: { mul: [0.2, 0.3, 0.4], secs: [2, 2.5, 3] },
      text: (n) => `When creatures get close, cold hits all near you for ${n.mul}% and slows them by half for ${n.secs} s.`, more: "Slowed creatures shatter when they fall, for 40% to those around them." },
    { id: "meteor", name: "Meteor", color: "#d9622b", cd: 9, n: { mul: [0.65, 0.85, 1] },
      text: (n) => `A meteor lands on your target for ${n.mul}%, and does half to everything near it.`, more: "It leaves burning ground for 4 s." },
    { id: "mine", name: "Trail Mines", color: "#b5762a", cd: 4, n: { mul: [0.32, 0.45, 0.6] },
      text: (n) => `Walking in a fight leaves a mine behind you. It blows up under the next creature for ${n.mul}%, and does half to those beside it. +50% to burning creatures.`, more: "The blast also slows for 2 s." },
    { id: "over", name: "Overcharge", color: "#7a4fd8", n: { mul: [0.05, 0.09, 0.12] },
      text: (n) => `Your Storm spells do ${n.mul}% more damage.`, more: "Each defeat takes 1 s off their waits." },
    { id: "storm", name: "Storm Cloud", color: "#5f7fe0", cd: 2, n: { mul: [0.1, 0.15, 0.2] },
      text: (n) => `A cloud follows you and strikes a creature for ${n.mul}%. It picks burning ones first, for +50%.`, more: "The strike leaps on to a second creature for half." },
    { id: "well", name: "Gravity Well", color: "#5a3fa8", cd: 11, n: { mul: [0.5, 0.7, 0.85] },
      text: (n) => `Two or more creatures, or a boss, are dragged together and crushed: your target for ${n.mul}%, the rest for half. +50% to burning creatures.`, more: "Leaves all but bosses dizzy for 1 s." },
    { id: "tempest", name: "Tempest", color: "#d89a1c", text: () => "A flurry of light swings. Spells gain from your attack speed too.",
      trade: [{ speed: 0.14, damage: -0.08 }, { speed: 0.23, damage: -0.12 }, { speed: 0.24, damage: -0.08 }] },
  ]),
  path("guard", "Guard", "#3fa34d", "Outlast them, and make every blow cost them.", [
    { id: "thick", name: "Thick Skin", color: "#c94a5e", text: () => "More health, heavier feet.",
      trade: [{ health: 0.1, move: -0.05 }, { health: 0.2, move: -0.08 }, { health: 0.3, move: -0.04 }] },
    { id: "thorns", name: "Thorns", color: "#5c8a3a", n: { mul: [0.15, 0.23, 0.32] },
      text: (n) => `Creatures that hurt you up close take ${n.mul}% back.`, more: "The thorns also leave them bleeding." },
    { id: "payback", name: "Payback", color: "#c2703a", live: true, n: { mul: [0.55, 0.8, 1.05] },
      text: (n) => `After three blows, your next hit does ${n.mul}% on top. +50% to dizzy creatures.`, more: "It hits everything round your target for half." },
    { id: "wind", name: "Second Wind", color: "#3fa34d", cd: 40, n: { mul: [0.15, 0.22, 0.3] },
      text: (n) => `Dropping below 35% health heals you for ${n.mul}%.`, more: "The gust slows everything near you for 3 s." },
    { id: "ward", name: "Ward", color: "#c9a12a", cd: 12, n: { mul: [0.07, 0.11, 0.15] },
      text: (n) => `A shield soaks up to ${n.mul}% of your max health, then recharges.`, more: "It bursts when it breaks, for 80% to all near you." },
    { id: "shock", name: "Shockwave", color: "#4f8fd8", cd: 9, n: { secs: [0.8, 1.2, 1.6] },
      text: (n) => `When you're hit, all near you but bosses are thrown back and left dizzy for ${n.secs} s. Dizzy creatures take 50% more damage.`, more: "It also hits everything, bosses too, for 50%." },
    { id: "stone", name: "Stone Body", color: "#6f86a8", text: () => "Hard to hurt, slower to strike.",
      trade: [{ armor: 0.2, speed: -0.06 }, { armor: 0.35, speed: -0.09 }, { armor: 0.5, speed: -0.04 }] },
    { id: "titan", name: "Titan", color: "#8a6a4a", text: () => "Bigger and stronger, not quicker.",
      trade: [{ health: 0.15, damage: 0.09, speed: -0.04 }, { health: 0.28, damage: 0.17, speed: -0.06 }, { health: 0.4, damage: 0.22, speed: -0.04 }] },
    { id: "last", name: "Last Stand", color: "#b8952a", cd: 90, n: { secs: [1.2, 1.6, 2] },
      text: (n) => `A blow that would defeat you leaves you at 1 health, untouchable for ${n.secs} s.`, more: "You get up at 25% health, and all near you are hit for 300%." },
  ]),
  path("hunt", "Hunt", "#2f9fb5", "Quick feet, sharp eyes and the first hit.", [
    { id: "quick", name: "Quick Hands", color: "#d8a21c", text: () => "Faster, lighter swings.",
      trade: [{ speed: 0.1, damage: -0.05 }, { speed: 0.17, damage: -0.08 }, { speed: 0.18, damage: -0.05 }] },
    { id: "ambush", name: "Ambush", color: "#b5523b", live: true, n: { mul: [0.5, 0.75, 1] },
      text: (n) => `After 2 s without swinging, your next hit does ${n.mul}% more. Half as much again to slowed or dizzy creatures.`, more: "A defeat readies it at once." },
    { id: "feet", name: "Light Feet", color: "#3fa36a", text: () => "Faster on the trail, softer to hit.",
      trade: [{ move: 0.08, armor: -0.1 }, { move: 0.14, armor: -0.14 }, { move: 0.2, armor: -0.08 }] },
    { id: "riposte", name: "Riposte", color: "#2f8fb5", live: true, n: { mul: [0.03, 0.04, 0.05] },
      text: (n) => `Dodging a marked attack heals ${n.mul}% and makes your next hit critical.`, more: "The next three hits, in fact." },
    { id: "step", name: "Quickstep", color: "#3d7fd0", live: true, n: { secs: [0.8, 1.1, 1.4] },
      text: (n) => `Dodging a marked attack makes you 40% faster and untouchable for ${n.secs} s.`, more: "Your swings are 30% faster too." },
    { id: "rush", name: "Charge", color: "#3fa35a", live: true, n: { mul: [0.06, 0.1, 0.14] },
      text: (n) => `On the move, you do ${n.mul}% more damage.`, more: "It lasts 1 s after you stop." },
    { id: "keen", name: "Keen Eye", color: "#8a5fd0", text: () => "Eyes on the weak spot, not on your guard.",
      trade: [{ crit: 6, health: -0.06 }, { crit: 10, health: -0.09 }, { crit: 14, health: -0.05 }] },
    { id: "arm", name: "Long Arm", color: "#2f9fb5", text: () => "Strike from further away.",
      trade: [{ range: 15, damage: -0.05 }, { range: 25, damage: -0.07 }, { range: 35, damage: -0.03 }] },
    { id: "focus", name: "Steady Stance", color: "#3f7fb5", live: true, n: { mul: [0.08, 0.13, 0.18] },
      text: (n) => `Standing still, you do ${n.mul}% more damage.`, more: "You also take 15% less." },
  ]),
];
export const SKILLS: Skill[] = PATHS.flatMap((p) => p.skills);
export const SKILL = Object.fromEntries(SKILLS.map((k) => [k.id, k])) as Record<string, Skill>;

/** Points spent on a path, on the rows below `row` if given. */
export const spentOn = (skills: Record<string, number>, id: PathId, below = 3) =>
  SKILLS.reduce((n, k) => n + (k.path === id && k.row < below ? skills[k.id] ?? 0 : 0), 0);
/** Could these skills have been learned in some order? */
export const inOrder = (skills: Record<string, number>) => SKILLS.every((k) => !skills[k.id] || spentOn(skills, k.path, k.row) >= rowNeeds[k.row]);

/** A `threat` above this shows red, and its zone is called deadly on the way in. */
export const DEADLY = 0.5;
