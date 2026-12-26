import {
  ATTACK_COOLDOWN, ATTACK_REACH, BONK_BONUS, CHEST_LOOT, DRAIN_RATE, ENEMIES, ENRAGE_AT, EXPOSED_MUL, MAX_WINDUPS,
  MAX_RANK, PLAYER_RADIUS, PLAYER_SPEED, SKILL, SKILLS, SLOT, SLOTS, SPIRIT_TIME, STAT, WAKE_SAFE, WEAPONS,
  armorCut, armsOf, critMul, enemyDamage, enemyMaxHp, gear, grantText, hitMul, inOrder, isBig, levelOf, pointsAt, rowNeeds, short, spentOn, statsFrom, xpFor,
  type EnemyType, type Gear, type Slot, type Special, type Stat, type Stats, type Weapon,
} from "./data";
import {
  CENTER, FIRES, GRID, HOUSES, LAIRS, LAYOUT, PONDS, REGIONS, SPAWN, WORLD_W,
  buildWorld, gridKey, homeOf, inland, zoneAt, type Fire, type Pt, type Rect, type World,
} from "./world";
import { type Save } from "./storage";

// Simulation: the hero walks where the stick points and swings at the nearest
// creature in reach. Creatures wander their camp and chase when they notice you
// (passive ones only once hit). Once in a fight they stay in it until you are long
// gone, and what falls never comes back.
// Their special attacks show a danger area first: leave it in time and the
// creature is exposed for a moment. Weapon traits and skills fire on their own.

/** What a creature is busy with instead of chasing and biting. */
export interface Action {
  phase: "windup" | "dash" | "exposed";
  special: Special | null;
  /** Seconds into the phase, and how long it lasts. */
  t: number;
  dur: number;
  angle: number;
  /** Lane directions: one, or a fan. */
  lanes: number[];
  /** Lane start (charge, throw). */
  ox: number;
  oy: number;
  /** Danger circles (slam, rocks). */
  spots: Pt[];
  /** The hero stood in the danger area at some point, so leaving it is a dodge. */
  threatened: boolean;
}

export interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  left: number;
  dmg: number;
  /** Thrown by a creature (a knife) or by the hero (a blade wave). */
  from: "enemy" | "hero";
  look: NonNullable<Special["shot"]> | "wave" | NonNullable<Weapon["shoot"]>["look"];
  /** Hero shots: damage multiplier, and the weapon's flight (see Weapon.shoot). */
  mul?: number;
  weapon?: Weapon;
  crit?: boolean;
  pierce?: number;
  boom?: number;
  back?: boolean;
  returning?: boolean;
  threatened: boolean;
  hit: number[];
  /** Who threw it. */
  by?: Enemy;
}

/** Short-lived visuals; they don't affect play. */
export interface Fx {
  kind: "ring" | "bolt" | "spin" | "lance" | "drip" | "shade";
  x: number;
  y: number;
  r: number;
  color: string;
  age: number;
  life: number;
  pts?: Pt[];
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  age: number;
  life: number;
  /** Downward pull, units/s². */
  g: number;
}

/** A stat flying from a defeated creature to the hero. The stat already counts. */
export interface Orb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  stat: Stat;
  amount: number;
  age: number;
}

/** A defeated creature, kept a moment for its death animation. */
export interface Corpse {
  e: Enemy;
  age: number;
}
export const CORPSE_LIFE = 0.5;

/** How a walker is getting round scenery (see `heading`). */
export interface Walk {
  /** Seconds held up. */
  jam: number;
  /** Which way round: 1 or -1. */
  side: number;
  /** While following a wall: distance to the goal where it began (0 = walking straight), and for how long. */
  wall: number;
  t: number;
  /** The goal back then. */
  gx: number;
  gy: number;
  /** Where it was at the last look at whether it gets anywhere, and seconds left pushing through. */
  px: number;
  py: number;
  laps: number;
  tries: number;
  push: number;
  /** The last step asked for, to see how much of it came true. */
  x: number;
  y: number;
  a: number;
  step: number;
}
export const newWalk = (): Walk => ({ jam: 0, side: 1, wall: 0, t: 0, gx: 0, gy: 0, px: 0, py: 0, laps: 0, tries: 0, push: 0, x: 0, y: 0, a: 0, step: 0 });

export interface Enemy {
  id: number;
  /** Lasting id: `${camp}.${place in camp}`. */
  key: string;
  /** Place in `World.camps`. */
  camp: number;
  type: EnemyType;
  home: Pt;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  facing: number;
  cool: number;
  state: "idle" | "chase" | "leash" | "dead";
  wander: Pt | null;
  wanderWait: number;
  /** Seconds left on the hit flash. */
  flash: number;
  /** Seconds left on the attack lunge. */
  lunge: number;
  provoked: boolean;
  action: Action | null;
  /** Seconds until each special is ready. */
  ready: number[];
  /** Damage still to bleed out, over `ticks` more seconds. */
  bleed: { pool: number; ticks: number; tick: number } | null;
  /** Poison stacks (Twin Stingers) and seconds until they fade. */
  venom: number;
  venomLeft: number;
  slow: number;
  /** Seconds left on fire, and until the next burn. */
  burn: number;
  burnTick: number;
  /** Still to be thrown or pulled this far. */
  tugX: number;
  tugY: number;
  /** Distance walked, drives the legs. */
  step: number;
  /** Recoil from the last hit (visual only). */
  kx: number;
  ky: number;
  enraged: boolean;
  /** Seconds the hero has been out of sight during a chase. */
  far: number;
  /** Seconds at home with the hero nowhere near. */
  calm: number;
  /** Heals fully once home: the hero fell. */
  mend: boolean;
  walk: Walk;
}

export interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  age: number;
  big?: boolean;
  /** Said over the hero; these stack instead of overlapping. */
  note?: boolean;
  /** Damage so far: hits on one creature in quick succession share a number. */
  hit?: { e: Enemy; sum: number };
}

export interface Hero {
  /** Share of health life steal may still heal right now; refills at DRAIN_RATE a second. */
  drain: number;
  x: number;
  y: number;
  hp: number;
  facing: number;
  cool: number;
  swing: number;
  target: number | null;
  /** When they last hit or were hit, and when they were last hit. */
  lastHit: number;
  hurtAt: number;
  moving: boolean;
  dead: boolean;
  deadFor: number;
  flash: number;
  /** Hits in a row on `duelId` (Steel Sword). */
  duel: number;
  duelId: number | null;
  /** Seconds since the last swing (Ambush). */
  rested: number;
  /** Hits still sure to be critical (Riposte). */
  sureCrit: number;
  /** Blows taken towards Payback, repeats made by the Shadow Twin, and seconds since the last step. */
  blows: number;
  shade: number;
  still: number;
  shield: number;
  dodgedAt: number;
  step: number;
  /** Seconds left webbed. */
  slow: number;
  /** Seconds of protection left after waking. */
  safe: number;
  /** Seconds left untouchable (Last Stand, Quickstep) and quick (Quickstep). */
  ghost: number;
  quick: number;
  /** Frenzy: defeats counting, and seconds until they lapse. */
  streak: number;
  streakLeft: number;
  /** Seconds until the Spirit Blades cut again. */
  blades: number;
}

export interface Events {
  /** A new level, and whether it opened an item slot. */
  levelUp?: { level: number; slot: boolean };
  loot?: { id: string; first: boolean };
  died?: boolean;
  /** A chest was opened, and whether its item is new. */
  chest?: { id: string; first: boolean };
  /** A campfire was lit: the name of its zone. */
  fireLit?: string;
  /** A boss fell; `left` is how many of the three still stand. */
  bossDown?: { name: string; left: number };
  lastDown?: boolean;
  hurt?: boolean;
  dodged?: boolean;
  /** Name of whoever just got angry. */
  enraged?: string;
}

export interface GameState {
  revenge: Record<string, number>;
  /** True while the spirit is away (feeds statsFrom). */
  weak: boolean;
  grave: NonNullable<Save["grave"]> | null;
  grudge: NonNullable<Save["grudge"]> | null;
  /** Who landed the last blow, for the defeat screen. */
  killer: EnemyType | null;
  world: World;
  hero: Hero;
  /** Everything still alive (and whatever fell this very frame). */
  enemies: Enemy[];
  /** The ones worth simulating: near the hero, fighting, walking home or wounded. */
  near: Enemy[];
  floats: FloatText[];
  shots: Shot[];
  /** Meteors on their way down; `t` is seconds until they land, `at` the creature they are meant for. */
  meteors: { x: number; y: number; t: number; at: number }[];
  /** Trail Mines lying in wait, and Gravity Wells pulling; `t` is seconds left. */
  mines: { x: number; y: number; t: number }[];
  wells: { x: number; y: number; t: number; at: number }[];
  /** Ground left burning by meteors; `t` is seconds left. */
  embers: { x: number; y: number; t: number }[];
  fx: Fx[];
  parts: Particle[];
  orbs: Orb[];
  corpses: Corpse[];
  /** Screen shake, 0–1, fading. */
  shake: number;
  /** Learned skills and their rank, 1 to 3. */
  skills: Record<string, number>;
  /** Seconds until each skill is ready again. */
  skillCd: Record<string, number>;
  /** Gear in the item slots. The weapon slot is never empty. */
  worn: Partial<Record<Slot, Gear>>;
  /** The weapon in hand: `worn.weapon`. */
  weapon: Weapon;
  /** Lit campfires, "camp" among them. */
  fires: string[];
  /** Opened chests. */
  opened: number[];
  /** Explored cells of the map, FOG×FOG, row by row. */
  seen: Uint8Array;
  /** Swings made with each weapon, for every-Nth-hit effects. */
  swung: Record<string, number>;
  items: Record<string, number>;
  /** Gear found but not looked at yet: marked on the sword button and the Hero screen. */
  unseen: string[];
  /** Gear marked to keep: never broken down. */
  kept: string[];
  scrapped: Record<string, number>;
  /** Everything about the hero's strength follows from these. */
  kills: Record<string, number>;
  stats: Stats;
  time: number;
  events: Events;
}

/** The map's fog is this many cells across. */
export const FOG = 40;
const FOG_CELL = WORLD_W / FOG;
const SIGHT = 480;
/** Creatures further off than this stand still, unless they are up to something. */
const ACTIVE = 1100;
/** A chase ends once the hero has been this far off for this many seconds. */
const LOSE_RANGE = 750;
const LOSE_TIME = 4;
/** Wounds close slowly, and only once the hero has been this far away for this long. */
const CALM_RANGE = 900;
const CALM_TIME = 20;
const CALM_HEAL = 0.02;
/** A creature that is hit calls the rest of its camp from this far. */
const CALL_RANGE = 170;
const LIGHT_RANGE = 70;
const WARM_RANGE = 110;
const CHEST_RANGE = 46;

let world: World | null = null;
let nextId = 1;
/** Every creature of the world, minus the ones already defeated. */
function populate(w: World, save: Save | null): Enemy[] {
  const same = save?.layout === LAYOUT;
  const gone = new Set(same ? save?.gone : []);
  // Camps have moved since: take the dead by number instead.
  const owed: Record<string, number> = same ? {} : { ...save?.kills };
  const enemies: Enemy[] = [];
  w.camps.forEach((camp, c) => {
    const type = ENEMIES[camp.type];
    for (let i = 0; i < camp.count; i++) {
      const key = `${c}.${i}`;
      if (gone.has(key) || (owed[camp.type] ?? 0) > 0) {
        if (!same) owed[camp.type]--;
        continue;
      }
      const a = (i / camp.count) * Math.PI * 2;
      const out = 40 * Math.min(1, camp.count - 1);
      const home = { x: camp.x + Math.cos(a) * out, y: camp.y + Math.sin(a) * out };
      const maxHp = enemyMaxHp(type);
      const hp = Math.max(1, maxHp * ((same && save?.hurt?.[key]) || 1));
      enemies.push({
        id: nextId++, key, camp: c, type, home, x: home.x, y: home.y, hp, maxHp, facing: Math.random() * 6, cool: 0,
        state: "idle", wander: null, wanderWait: Math.random() * 3,
        flash: 0, lunge: 0, provoked: false,
        action: null, ready: type.specials.map(() => 0.4 + Math.random()), bleed: null, venom: 0, venomLeft: 0, slow: 0, burn: 0, burnTick: 0, tugX: 0, tugY: 0, step: 0, kx: 0, ky: 0,
        enraged: isBig(type) && hp < maxHp * ENRAGE_AT,
        far: 0, calm: 0, mend: false, walk: newWalk(),
      });
    }
  });
  return enemies;
}

const packFog = (seen: Uint8Array) => {
  let out = "";
  for (let i = 0; i < seen.length; i += 4) out += (seen[i] | (seen[i + 1] << 1) | (seen[i + 2] << 2) | (seen[i + 3] << 3)).toString(16);
  return out;
};
const unpackFog = (hex = "") => {
  const seen = new Uint8Array(FOG * FOG);
  for (let i = 0; i < seen.length; i++) seen[i] = ((parseInt(hex[i >> 2] ?? "0", 16) || 0) >> (i & 3)) & 1;
  return seen;
};

/** Lift the fog around the hero. */
function look(s: GameState) {
  const { x, y } = s.hero;
  const at = (v: number) => Math.max(0, Math.min(FOG - 1, Math.floor(v / FOG_CELL)));
  for (let cy = at(y - SIGHT); cy <= at(y + SIGHT); cy++) {
    for (let cx = at(x - SIGHT); cx <= at(x + SIGHT); cx++) {
      const dx = (cx + 0.5) * FOG_CELL - x, dy = (cy + 0.5) * FOG_CELL - y;
      if (dx * dx + dy * dy < SIGHT * SIGHT) s.seen[cy * FOG + cx] = 1;
    }
  }
}

const listWorn = (worn: GameState["worn"]) => SLOTS.map((x) => worn[x.id]).filter((g): g is Gear => !!g);

export function newState(save: Save | null): GameState {
  const kills = { ...save?.kills };
  const w = (world ??= buildWorld());
  const same = save?.layout === LAYOUT;
  const items: Record<string, number> = save?.items ? { ...save.items } : { club: 1, cloth: 1 };
  const scrapped = { ...save?.scrapped };
  const level = levelOf(kills).level;
  const worn: GameState["worn"] = {};
  for (const id of save?.worn ?? ["club", "cloth"]) {
    const g = gear(id);
    if (g && items[id] && level >= SLOT[g.slot].level) worn[g.slot] = g;
  }
  const weapon = (worn.weapon as Weapon | undefined) ?? WEAPONS.find((x) => items[x.id]) ?? WEAPONS[0];
  worn.weapon = weapon;
  items[weapon.id] ??= 1;
  const skills = fitSkills(save?.skills ?? {}, level);
  const revenge = { ...save?.revenge };
  const grave = save?.grave ? { ...save.grave } : null;
  const stats = statsFrom({ kills, scrapped, worn: listWorn(worn), skills, revenge, weak: !!grave });
  const pos = save?.x !== undefined && save.y !== undefined ? { x: save.x, y: save.y } : { ...SPAWN };
  const s: GameState = {
    revenge,
    weak: !!grave,
    grave,
    grudge: (same && save?.grudge) || null,
    killer: null,
    world: w,
    hero: { drain: DRAIN_RATE,
      x: pos.x, y: pos.y, hp: Math.min(stats.health, save?.hp ?? stats.health), facing: Math.PI / 2, cool: 0, swing: 0, target: null, lastHit: -99, hurtAt: -99,
      moving: false, dead: false, deadFor: 0, flash: 0, duel: 0, duelId: null, rested: 0, sureCrit: 0, blows: 0, shade: 0, still: 0, shield: 0, dodgedAt: -99, step: 0, slow: 0, safe: 0,
      ghost: 0, quick: 0, streak: 0, streakLeft: 0, blades: 0,
    },
    enemies: populate(w, save),
    near: [],
    floats: [],
    shots: [],
    meteors: [],
    mines: [],
    wells: [],
    embers: [],
    fx: [],
    parts: [],
    orbs: [],
    corpses: [],
    shake: 0,
    skills,
    skillCd: {},
    worn,
    weapon,
    fires: FIRES.filter((f) => f.id === "camp" || save?.fires?.includes(f.id)).map((f) => f.id),
    opened: (save?.opened ?? []).filter((id) => w.chests[id]),
    seen: unpackFog(save?.seen),
    swung: {},
    items,
    unseen: (save?.unseen ?? []).filter((id) => items[id]),
    kept: (save?.kept ?? []).filter((id) => items[id]),
    scrapped,
    kills,
    stats,
    time: 0,
    events: {},
  };
  collide(s, s.hero, PLAYER_RADIUS);
  look(s);
  return s;
}

/** Keep the items `keep` says yes to, without making a new list. It may add to the list. */
function prune<T>(list: T[], keep: (x: T) => boolean): void {
  let n = 0;
  for (let i = 0; i < list.length; i++) {
    const x = list[i];
    if (keep(x)) list[n++] = x;
  }
  list.length = n;
}

export const maxHp = (s: GameState) => s.stats.health;
export const damage = (s: GameState) => s.stats.damage;
/** How far past the hero's edge the weapon in hand strikes. */
export const reach = (s: GameState) => ATTACK_REACH + s.stats.range + (s.weapon.shoot?.range ?? 0);
/** Everything worn, in the order of `SLOTS`. */
export const wornList = (s: GameState): Gear[] => listWorn(s.worn);
export const slotOpen = (s: GameState, slot: Slot) => levelOf(s.kills).level >= SLOT[slot].level;
export const inVillage = (s: GameState) => !!zoneAt(s.hero.x, s.hero.y).safe;
const chased = (s: GameState) => s.near.some((e) => e.state === "chase");

/** Living creatures of a kind, and of a zone. */
export const alive = (s: GameState, type: string) => s.enemies.reduce((n, e) => n + (e.state !== "dead" && e.type.id === type ? 1 : 0), 0);
export const leftIn = (s: GameState, zone: string) => s.enemies.reduce((n, e) => n + (e.state !== "dead" && homeOf(e.type.id).name === zone ? 1 : 0), 0);
/** The creature that last beat the hero. */
export const isGrudge = (s: GameState, e: Enemy) => s.grudge?.key === e.key;
/** Bosses and minibosses beaten, of all in the world. */
export const champions = (s: GameState) => ({ have: LAIRS.filter((l) => s.kills[l.type]).length, all: LAIRS.length });
export const heroDps = (s: GameState) => {
  const arms = armsOf(s.weapon);
  return (s.stats.damage * arms.mul * (1 + Math.min(1, s.stats.crit / 100) * (critMul(s.stats.crit) - 1)) * (1 + s.stats.speed / 100) * arms.pace) / ATTACK_COOLDOWN;
};
/** Share of the hero's health a plain trade of blows with this creature costs. */
export const threat = (s: GameState, t: EnemyType) =>
  ((enemyMaxHp(t) / heroDps(s)) * enemyDamage(t) * (1 - armorCut(s.stats.armor))) / t.cooldown / s.stats.health;

// ---------- learning skills ----------

/** Rank of a skill, 0 if it isn't learned. */
export const rank = (s: GameState, id: string) => s.skills[id] ?? 0;
const has = (s: GameState, id: string) => rank(s, id) > 0;
/** Its twist is learned. */
const mastered = (s: GameState, id: string) => rank(s, id) === MAX_RANK;
/** A number of a skill at its present rank; 0 if it isn't learned. */
const num = (s: GameState, id: string, key = "mul") => (has(s, id) ? SKILL[id].n[key][rank(s, id) - 1] : 0);
export const wardMax = (s: GameState) => Math.round(maxHp(s) * num(s, "ward"));

const spent = (skills: Record<string, number>) => Object.values(skills).reduce((a, b) => a + b, 0);
export const pointsLeft = (s: GameState) => pointsAt(levelOf(s.kills).level) - spent(s.skills);
/** Points can be taken back while no creature is after you. */
export const canRefund = (s: GameState) => !s.hero.dead && !chased(s);
export const canLearn = (s: GameState, id: string) =>
  !!SKILL[id] && rank(s, id) < MAX_RANK && pointsLeft(s) > 0 && spentOn(s.skills, SKILL[id].path) >= rowNeeds[SKILL[id].row];
/** Taking a rank back must not strand a skill in a higher row. */
export const canUnlearn = (s: GameState, id: string) => canRefund(s) && has(s, id) && inOrder({ ...s.skills, [id]: rank(s, id) - 1 });

/** Saved skills, minus whatever this level can't have learned. */
function fitSkills(saved: Record<string, number>, level: number): Record<string, number> {
  const out: Record<string, number> = {};
  let left = pointsAt(level);
  // Lower rows first, as they were learned.
  for (const k of [...SKILLS].sort((a, b) => a.row - b.row)) {
    const n = Math.min(left, MAX_RANK, Math.max(0, Math.floor(Number(saved[k.id]) || 0)));
    if (!n || spentOn(out, k.path, k.row) < rowNeeds[k.row]) continue;
    out[k.id] = n;
    left -= n;
  }
  return out;
}

function setSkills(s: GameState, skills: Record<string, number>) {
  const full = wardMax(s);
  s.skills = Object.fromEntries(Object.entries(skills).filter(([, n]) => n > 0));
  restat(s, false);
  // A worn shield keeps its wear, so points moved back and forth never mend it.
  if (!has(s, "ward")) {
    if (full && s.hero.shield < full) s.skillCd.ward = Math.max(s.skillCd.ward ?? 0, SKILL.ward.cooldown);
    s.hero.shield = 0;
  } else if (full) s.hero.shield *= wardMax(s) / full;
}

/** Spend a point on a skill's next rank. */
export function learn(s: GameState, id: string): boolean {
  if (!canLearn(s, id)) return false;
  const fresh = !has(s, id);
  setSkills(s, { ...s.skills, [id]: rank(s, id) + 1 });
  // Learned mid-fight it has to charge first, so pausing can't save a losing fight.
  if (fresh && SKILL[id].cooldown && chased(s)) s.skillCd[id] = Math.max(s.skillCd[id] ?? 0, SKILL[id].cooldown);
  return true;
}

/** Take one rank back. Waits run on, so learning it again doesn't skip them. */
export function unlearn(s: GameState, id: string): boolean {
  if (!canUnlearn(s, id)) return false;
  setSkills(s, { ...s.skills, [id]: rank(s, id) - 1 });
  return true;
}

export function resetSkills(s: GameState): boolean {
  if (!canRefund(s)) return false;
  setSkills(s, {});
  return true;
}

// ---------- collision ----------

function pushOutOfRect(p: Pt, r: number, rect: Rect): void {
  const cx = Math.max(rect.x, Math.min(p.x, rect.x + rect.w));
  const cy = Math.max(rect.y, Math.min(p.y, rect.y + rect.h));
  const dx = p.x - cx, dy = p.y - cy;
  const d = Math.hypot(dx, dy);
  if (d >= r) return;
  if (d > 0.001) {
    p.x = cx + (dx / d) * r;
    p.y = cy + (dy / d) * r;
  } else {
    // Centre inside the rect: leave by the nearest side.
    const left = p.x - rect.x, right = rect.x + rect.w - p.x, top = p.y - rect.y, bottom = rect.y + rect.h - p.y;
    const m = Math.min(left, right, top, bottom);
    if (m === left) p.x = rect.x - r;
    else if (m === right) p.x = rect.x + rect.w + r;
    else if (m === top) p.y = rect.y - r;
    else p.y = rect.y + rect.h + r;
  }
}

/** `trees` false: through scenery, but not through water or houses. */
function collide(s: GameState, p: Pt, r: number, trees = true): void {
  const w = s.world;
  const cx = Math.floor(p.x / GRID), cy = Math.floor(p.y / GRID);
  if (trees) for (let gx = cx - 1; gx <= cx + 1; gx++) {
    for (let gy = cy - 1; gy <= cy + 1; gy++) {
      const list = w.grid.get(gridKey(gx, gy));
      if (!list) continue;
      for (const o of list) {
        const rr = o.r * 0.7 + r;
        const dx = p.x - o.x, dy = p.y - o.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < rr * rr) {
          const d = Math.sqrt(d2) || 0.01;
          p.x = o.x + (dx / d) * rr;
          p.y = o.y + (dy / d) * rr;
        }
      }
    }
  }
  for (const h of HOUSES) pushOutOfRect(p, r, h);
  // Ponds (ellipses): push out along the scaled normal.
  for (const o of PONDS) {
    const ex = (p.x - o.x) / (o.rx + r), ey = (p.y - o.y) / (o.ry + r);
    const e2 = ex * ex + ey * ey;
    if (e2 >= 1 || e2 < 1e-6) continue;
    const e = Math.sqrt(e2);
    p.x = o.x + (ex / e) * (o.rx + r);
    p.y = o.y + (ey / e) * (o.ry + r);
  }
  // The sea: back towards the camp, which slides you along the shore.
  const dx = p.x - CENTER.x, dy = p.y - CENTER.y;
  const out = dx * dx + dy * dy;
  if (out < SHORE * SHORE) return;
  const wet = r + 6 - inland(p.x, p.y);
  if (wet > 0) {
    const d = Math.sqrt(out);
    p.x -= (dx / d) * wet;
    p.y -= (dy / d) * wet;
  }
}
/** Nobody touches the sea closer to the camp than this. */
const SHORE = 3400;

function moveToward(s: GameState, e: Enemy, target: Pt, dist: number, r: number): number {
  const dx = target.x - e.x, dy = target.y - e.y;
  const d = Math.hypot(dx, dy);
  if (d < 0.5) return 0;
  const step = Math.min(dist, d);
  e.x += (dx / d) * step;
  e.y += (dy / d) * step;
  e.step += step;
  collide(s, e, r);
  return Math.atan2(dy, dx);
}

const probe: Pt = { x: 0, y: 0 };
/** Is there room to stand this far off in a direction? */
function free(s: GameState, p: Pt, r: number, a: number, far: number): boolean {
  const x = p.x + Math.cos(a) * far, y = p.y + Math.sin(a) * far;
  probe.x = x;
  probe.y = y;
  collide(s, probe, r);
  return Math.abs(probe.x - x) + Math.abs(probe.y - y) < 0.5;
}

/** Collide after a step from (bx, by). A gap too narrow to stand in stays shut, or a walker
 *  could be squeezed through it into a pocket between trees and not find a way out. */
function settle(s: GameState, p: Pt, r: number, bx: number, by: number): void {
  collide(s, p, r);
  if (free(s, p, r, 0, 0)) return;
  const x = p.x, y = p.y;
  p.x = bx;
  p.y = by;
  if (free(s, p, r, 0, 0)) return;
  p.x = x;
  p.y = y;
}

/** Which way to walk to reach `to`. Straight there, sliding off whatever is in the way.
 *  When that gets nowhere, along the edge of the obstacle, always with the same hand on
 *  the wall, until the way is open from closer by than where it began. */
export function heading(s: GameState, w: Walk, p: Pt, r: number, to: Pt, step: number, dt: number): number {
  const at = Math.atan2(to.y - p.y, to.x - p.x);
  const d = Math.hypot(to.x - p.x, to.y - p.y);
  const open = (q: number) => free(s, p, r, q, step) && free(s, p, r, q, 8);
  let a = at;
  // The goal has moved on: the detour may be pointless now.
  if (w.wall && Math.hypot(to.x - w.gx, to.y - w.gy) > 90) w.wall = 0;
  if (!w.wall) {
    const mx = p.x - w.x, my = p.y - w.y;
    const cos = Math.cos(w.a), sin = Math.sin(w.a);
    const held = mx * cos + my * sin < w.step * 0.35;
    w.jam = held ? w.jam + dt : Math.max(0, w.jam - dt);
    w.tries = Math.max(0, w.tries - dt * 0.15);
    if (w.jam > 0.12 && !open(at)) {
      // Sliding one way already: go on that way. Else the way not tried last.
      const slip = my * cos - mx * sin;
      w.side = Math.abs(slip) > w.step * 0.15 ? Math.sign(slip) : -w.side;
      w.wall = d;
      w.gx = to.x;
      w.gy = to.y;
      w.a = at + w.side * 1.6;
      w.jam = w.t = w.laps = 0;
      w.px = p.x;
      w.py = p.y;
    }
  } else if ((w.t += dt) > 1.5) {
    // Walked in a small circle, away, or along walls for long: hemmed in by trees.
    // Sooner and longer each time it wasn't enough.
    if (Math.hypot(p.x - w.px, p.y - w.py) < 45 || d > w.wall + 150 || ++w.laps > 4 - 2 * w.tries) {
      w.push = 0.8 + 0.8 * w.tries;
      w.tries = Math.min(3, w.tries + 1);
      w.laps = 0;
    }
    w.t = 0;
    w.px = p.x;
    w.py = p.y;
  } else if (d < w.wall - 4 && open(at)) w.wall = 0;
  if (w.wall) {
    a = Math.atan2(Math.sin(w.a), Math.cos(w.a)) - w.side * 1.6;
    let i = 0;
    for (; i < 21 && !open(a); i++) a += w.side * 0.3;
    // No room anywhere: lean on it.
    if (i === 21) a = at;
  }
  w.x = p.x;
  w.y = p.y;
  w.a = a;
  w.step = step;
  return a;
}

/** Go for the hero. Big ones brush past scenery, so they can follow wherever the hero fits. */
function pursue(s: GameState, e: Enemy, dist: number, dt: number): void {
  const r = Math.min(e.type.radius, PLAYER_RADIUS + 4);
  const w = e.walk;
  // Pushing its way out from between trees: straight on.
  const push = w.push > 0;
  if (push) {
    w.push = Math.max(0, w.push - dt);
    // Not in the middle of a tree, or it would be thrown back out.
    if (w.push <= 0 && !free(s, e, r, 0, 0)) w.push = dt;
    w.wall = w.jam = 0;
  }
  const a = push ? Math.atan2(s.hero.y - e.y, s.hero.x - e.x) : heading(s, w, e, r, s.hero, dist, dt);
  const bx = e.x, by = e.y;
  e.x += Math.cos(a) * dist;
  e.y += Math.sin(a) * dist;
  e.step += dist;
  e.facing = a;
  if (push) collide(s, e, r, false);
  else settle(s, e, r, bx, by);
}

/** Into the fight, with the rest of its camp that is close by. */
function provoke(s: GameState, e: Enemy) {
  engage(e);
  for (const o of s.near) {
    if (o.camp === e.camp && (o.state === "idle" || o.state === "leash") && Math.hypot(o.x - e.x, o.y - e.y) < CALL_RANGE) engage(o);
  }
}
function engage(e: Enemy) {
  if (e.state === "dead") return;
  if (e.state !== "chase") {
    e.state = "chase";
    e.far = e.walk.jam = e.walk.wall = 0;
  }
  e.provoked = true;
  e.mend = false;
  e.wander = null;
  e.calm = 0;
}
/** Out of the fight, wounds and all. */
function giveUp(e: Enemy) {
  e.state = "leash";
  e.provoked = false;
  e.action = null;
  // Or it would be stung back into the fight.
  e.bleed = null;
}

function float(s: GameState, x: number, y: number, text: string, color: string, big = false) {
  s.floats.push({ x, y, text, color, age: 0, big });
}

function burst(s: GameState, x: number, y: number, n: number, color: string, speed: number, size = 4, g = 260) {
  for (let i = 0; i < n && s.parts.length < 220; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.6);
    s.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.3, size: size * (0.6 + Math.random() * 0.7), color, age: 0, life: 0.3 + Math.random() * 0.3, g });
  }
}

/** Sparks thrown along a direction. */
function sparks(s: GameState, x: number, y: number, angle: number, n: number, color: string) {
  for (let i = 0; i < n && s.parts.length < 220; i++) {
    const a = angle + (Math.random() - 0.5) * 1.5;
    const v = 120 + Math.random() * 200;
    s.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, size: 2 + Math.random() * 3, color, age: 0, life: 0.18 + Math.random() * 0.18, g: 0 });
  }
}

const shake = (s: GameState, k: number) => { s.shake = Math.max(s.shake, k); };

/** Recompute stats after a change. Health you gain for good arrives full. */
function restat(s: GameState, heal = true) {
  const was = maxHp(s);
  s.stats = statsFrom({ kills: s.kills, scrapped: s.scrapped, worn: wornList(s), skills: s.skills, revenge: s.revenge, weak: s.weak });
  s.hero.hp = Math.min(maxHp(s), s.hero.hp + (heal ? Math.max(0, maxHp(s) - was) : 0));
}

/** Take an item found in the world. Into an empty slot it goes at once. */
function find(s: GameState, id: string): boolean {
  const g = gear(id);
  const first = !s.items[id];
  s.items[id] = (s.items[id] ?? 0) + 1;
  if (first && !s.unseen.includes(id)) s.unseen.push(id);
  if (g && !s.worn[g.slot] && slotOpen(s, g.slot)) {
    s.worn[g.slot] = g;
    restat(s);
  }
  return first;
}

function killEnemy(s: GameState, e: Enemy) {
  const wounds = e.bleed?.pool ?? 0;
  e.state = "dead";
  e.action = null;
  e.bleed = null;
  s.corpses.push({ e: { ...e }, age: 0 });
  burst(s, e.x, e.y, isBig(e.type) ? 40 : 12, e.type.color, isBig(e.type) ? 260 : 150, isBig(e.type) ? 8 : 5);
  if (isBig(e.type)) shake(s, 1);

  const was = levelOf(s.kills).level;
  s.kills[e.type.id] = (s.kills[e.type.id] ?? 0) + 1;
  const level = levelOf(s.kills).level;
  float(s, e.x, e.y + 6, `+${short(xpFor(e.type))} XP`, "#8fd0ff");
  if (isGrudge(s, e)) {
    s.revenge[e.type.id] = (s.revenge[e.type.id] ?? 0) + 1;
    s.grudge = null;
    note(s, "Revenge! +50%", "#ff8a7a");
    ring(s, e.x, e.y, 90, "#ff5b5b", 0.6);
  }
  if (mastered(s, "ambush")) s.hero.rested = AMBUSH_REST;
  if (mastered(s, "over")) for (const k of SKILLS) if (k.path === "storm" && s.skillCd[k.id]) s.skillCd[k.id] = Math.max(0, s.skillCd[k.id] - 1);
  if (has(s, "streak")) {
    if (mastered(s, "streak")) s.skillCd.whirl = 0;
    s.hero.streak = Math.min(STREAK_MAX, s.hero.streak + 1);
    s.hero.streakLeft = STREAK_TIME;
  }
  restat(s);
  if (e.type.drops) {
    // Everything it carries: it falls only once. The news is about the first new one.
    for (const id of e.type.drops) {
      const first = find(s, id);
      if (!s.events.loot || (first && !s.events.loot.first)) s.events.loot = { id, first };
    }
    ring(s, e.x, e.y, 110, "#ffd23f", 0.8);
    burst(s, e.x, e.y, 24, "#ffd23f", 220, 5);
  }
  for (const [k, v] of Object.entries(e.type.grants) as [Stat, number][]) {
    const a = Math.random() * Math.PI * 2;
    s.orbs.push({ x: e.x, y: e.y - 6, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130 - 60, stat: k, amount: v, age: 0 });
  }
  if (level > was) {
    s.events.levelUp = { level, slot: SLOTS.some((x) => x.level > was && x.level <= level) };
    if (!s.hero.dead) s.hero.hp = maxHp(s);
    ring(s, s.hero.x, s.hero.y, 120, "#ffe14d", 0.8);
    burst(s, s.hero.x, s.hero.y, 26, "#ffe14d", 210, 5, -80);
  }
  if (e.type.boss) {
    const left = Object.values(REGIONS).filter((r) => !s.kills[r.boss]).length;
    s.events.bossDown = { name: e.type.name, left };
    if (!left) s.events.lastDown = true;
  }
  if (s.hero.target === e.id) s.hero.target = null;
  const w = s.weapon, h = s.hero;
  if (w.reap && !h.dead) h.hp = Math.min(maxHp(s), h.hp + maxHp(s) * w.reap);
  // Last, because these can defeat others and set them off in turn.
  if (wounds && mastered(s, "rend")) {
    const heir = nearest(s, e, 160);
    if (heir) {
      bleed(heir, wounds);
      s.fx.push({ kind: "drip", x: e.x, y: e.y, r: 0, color: "#ff5b5b", age: 0, life: 0.35, pts: [{ x: e.x, y: e.y }, { x: heir.x, y: heir.y }] });
    }
  }
  if (e.slow > 0 && mastered(s, "frost") && !h.dead) {
    ring(s, e.x, e.y, 90, "#cdf3ff", 0.35);
    burst(s, e.x, e.y, 14, "#dff6ff", 210, 5);
    for (const o of s.near) if (o !== e && o.state === "chase" && Math.hypot(o.x - e.x, o.y - e.y) < 90 + o.type.radius) spell(s, o, SHATTER, "#cdf3ff");
  }
  if (w.blast && !h.dead) {
    ring(s, e.x, e.y, 105, "#ff8a3b", 0.45);
    burst(s, e.x, e.y, 16, "#ffb05b", 230, 6);
    for (const o of s.near) if (o.state === "chase" && Math.hypot(o.x - e.x, o.y - e.y) < 105 + o.type.radius) strike(s, o, w.blast, false, "#ffb05b");
  }
}

/** Orbs pop out, then home in on the hero. */
function stepOrbs(s: GameState, dt: number) {
  const h = s.hero;
  prune(s.orbs, (o) => {
    o.age += dt;
    const dx = h.x - o.x, dy = h.y - 6 - o.y;
    const d = Math.hypot(dx, dy) || 1;
    if (o.age > 0.35) {
      const pull = 300 + (o.age - 0.35) * 1400;
      o.vx = (dx / d) * pull;
      o.vy = (dy / d) * pull;
      if (d < 18 + pull * dt) {
        note(s, grantText(o.stat, o.amount), STAT[o.stat].color);
        burst(s, h.x, h.y - 8, 6, STAT[o.stat].color, 90, 3, -60);
        return false;
      }
    } else {
      o.vx *= 1 - 5 * dt;
      o.vy *= 1 - 5 * dt;
    }
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    return o.age < 4;
  });
}

// ---------- combat ----------

function useSkill(s: GameState, id: string): boolean {
  if (!has(s, id) || (s.skillCd[id] ?? 0) > 0) return false;
  s.skillCd[id] = SKILL[id].cooldown;
  return true;
}

/** A line over the hero, above any others still showing. */
function note(s: GameState, text: string, color: string) {
  let y = s.hero.y - 74;
  for (const f of s.floats) if (f.note && f.age < 1.2) y = Math.min(y, f.y - 24);
  s.floats.push({ x: s.hero.x, y, text, color, age: 0, big: true, note: true });
}

/** How a skill stands right now, for the HUD and the cues on the hero. */
export function skillState(s: GameState, id: string): { ready: boolean; /** Share still to wait, 0–1. */ wait: number; /** Seconds left, if it's on a timer. */ left: number } {
  const h = s.hero;
  const left = s.skillCd[id] ?? 0;
  const cd = SKILL[id].cooldown;
  switch (id) {
    case "ambush": return { ready: h.rested >= AMBUSH_REST, wait: Math.max(0, 1 - h.rested / AMBUSH_REST), left: 0 };
    case "riposte": return { ready: h.sureCrit > 0, wait: h.sureCrit ? 0 : 1, left: 0 };
    case "payback": return { ready: h.blows >= BLOWS, wait: Math.max(0, 1 - h.blows / BLOWS), left: 0 };
    case "execute": {
      const prey = s.near.some((e) => e.state === "chase" && executable(s, e));
      return { ready: prey, wait: prey ? 0 : 1, left: 0 };
    }
    case "step": return { ready: h.quick > 0, wait: h.quick > 0 ? 0 : 1, left: 0 };
    case "focus": return { ready: !h.moving, wait: h.moving ? 1 : 0, left: 0 };
    case "rush": return { ready: rushing(s), wait: rushing(s) ? 0 : 1, left: 0 };
    case "rage": return { ready: h.hp < maxHp(s) * 0.5, wait: Math.min(1, h.hp / maxHp(s)), left: 0 };
    case "streak": return { ready: h.streak > 0, wait: h.streak > 0 ? 1 - h.streakLeft / STREAK_TIME : 1, left: 0 };
    case "ward": return { ready: h.shield > 0, wait: h.shield > 0 ? 0 : left / cd, left };
    default: return { ready: left <= 0, wait: cd ? left / cd : 0, left };
  }
}
/** Seconds without swinging before Ambush is ready. */
const AMBUSH_REST = 2;
/** Seconds a Frenzy lasts after the latest defeat, and how many defeats count. */
const STREAK_TIME = 6;
const STREAK_MAX = 5;
/** Spirit Blades: how far out they circle. */
export const ORBIT_R = 58;
/** Meteor: seconds in the air, and the size of its blast. */
export const METEOR_FALL = 0.7;
export const METEOR_R = 80;
/** Seconds the ground burns after it (rank 3). */
export const EMBER_TIME = 4;
/** Berserk: share of extra damage at the hero's current health. */
export const rage = (s: GameState) => num(s, "rage") * (1 - Math.max(0, s.hero.hp) / maxHp(s));
/** Executioner's extra damage applies. */
export const executable = (s: GameState, e: Enemy) => has(s, "execute") && e.hp < e.maxHp * (e.bleed ? 0.45 : 0.3);
/** Charge applies. */
const rushing = (s: GameState) => s.hero.moving || (mastered(s, "rush") && s.hero.still < 1);
/** Blows taken before Payback is ready. */
const BLOWS = 3;
/** Share of a hit that fire does each second. */
const BURN = 0.08;
/** Rank 3: a slowed creature's burst, a broken Ward's, the Shockwave's, Last Stand's, and the twin's round cut. */
const SHATTER = 0.4, WARD_BURST = 0.8, SHOCK_HIT = 0.5, LAST_BLOW = 3, TWIN_CUT = 0.4;
/** Effects that make other skills hit half as hard again. */
const HELPED = 1.5;
const dizzy = (e: Enemy) => e.action?.phase === "exposed";

/** A skill's own hit. It counts the weapon, attack speed and critical chance of an average
 *  swing, so skills keep their worth beside any weapon and at any level. */
const cast = (s: GameState, e: Enemy, mul: number, color: string) => strike(s, e, mul * power(s), false, color);
const power = (s: GameState) => (heroDps(s) * ATTACK_COOLDOWN) / s.stats.damage;
const overcharge = (s: GameState) => 1 + num(s, "over");
/** A hit by a skill of the Storm path. */
const spell = (s: GameState, e: Enemy, mul: number, color: string) => cast(s, e, mul * overcharge(s), color);

/** Hit every living creature round a point; only those in the fight, so camps aren't woken. */
function around(s: GameState, p: Pt, r: number, f: (e: Enemy) => void) {
  for (const e of s.near) if (e.state === "chase" && Math.hypot(e.x - p.x, e.y - p.y) < r + e.type.radius) f(e);
}
/** The closest creature in the fight, other than `from`. */
function nearest(s: GameState, from: Enemy, r: number): Enemy | null {
  let best: Enemy | null = null;
  for (const e of s.near) {
    if (e === from || e.state !== "chase") continue;
    const d = Math.hypot(e.x - from.x, e.y - from.y) - e.type.radius;
    if (d < r) {
      r = d;
      best = e;
    }
  }
  return best;
}
/** Add damage to bleed out over 3 s. */
function bleed(e: Enemy, pool: number) {
  if (e.hp > 0) e.bleed = { pool: (e.bleed?.pool ?? 0) + pool, ticks: 3, tick: e.bleed?.tick ?? 1 };
}
const ignite = (e: Enemy, secs: number) => { e.burn = Math.max(e.burn, secs); };
const chill = (e: Enemy, secs: number) => { e.slow = Math.max(e.slow, secs); };
/** Throw a creature away from a point, or pull it in (`by` below 0). Bosses stand firm. */
function tug(e: Enemy, p: Pt, by: number) {
  if (isBig(e.type)) return;
  const d = Math.hypot(e.x - p.x, e.y - p.y) || 1;
  if (by < 0) by = Math.max(by, -d);
  e.tugX = ((e.x - p.x) / d) * by;
  e.tugY = ((e.y - p.y) / d) * by;
}

/** Name a skill over the hero as it fires. */
function call(s: GameState, id: string) {
  note(s, `${SKILL[id].name}!`, SKILL_TEXT[id] ?? "#ffffff");
}
const SKILL_TEXT: Record<string, string> = { whirl: "#ffc46b", ambush: "#ff8a5b", wind: "#7dff8a", riposte: "#8fe3ff", bolt: "#cfc4ff", frost: "#9fe0ff", meteor: "#ffb05b", step: "#9fd0ff", last: "#ffe38a", shock: "#9fd0ff", well: "#c3a5ff", ward: "#ffe38a", payback: "#ff9a5b" };
/** Mine blast size, and how long a Gravity Well pulls. */
export const MINE_R = 85;
export const WELL_TIME = 0.7;
export const WELL_R = 210;

function ring(s: GameState, x: number, y: number, r: number, color: string, life = 0.35) {
  s.fx.push({ kind: "ring", x, y, r, color, age: 0, life });
}

function expose(e: Enemy, seconds: number) {
  e.action = { phase: "exposed", special: null, t: 0, dur: seconds, angle: e.facing, lanes: [], ox: e.x, oy: e.y, spots: [], threatened: false };
}

/** Damage one creature: `mul` scales the hero's normal hit. Returns what it took. */
function strike(s: GameState, e: Enemy, mul: number, crit = false, color = "#ffffff"): number {
  if (e.state === "dead") return 0;
  let m = mul * (0.85 + Math.random() * 0.3) * (crit ? critMul(s.stats.crit) : 1);
  if (dizzy(e)) m *= EXPOSED_MUL;
  const finish = executable(s, e);
  if (finish) m *= 1 + num(s, "execute");
  if (!s.hero.moving) m *= 1 + num(s, "focus");
  if (rushing(s)) m *= 1 + num(s, "rush");
  m *= (1 + rage(s)) * (1 + 0.04 * e.venom);
  const dmg = Math.max(1, Math.round(damage(s) * m));
  const h = s.hero;
  if (s.stats.lifesteal > 0 && !h.dead) {
    const heal = Math.min(h.drain * maxHp(s), (dmg * s.stats.lifesteal) / 100);
    h.drain -= heal / maxHp(s);
    h.hp = Math.min(maxHp(s), h.hp + heal);
  }
  const a = Math.atan2(e.y - h.y, e.x - h.x);
  const push = (crit ? 12 : 7) * (isBig(e.type) ? 0.3 : 1);
  e.kx = Math.cos(a) * push;
  e.ky = Math.sin(a) * push;
  sparks(s, e.x - Math.cos(a) * e.type.radius * 0.5, e.y - Math.sin(a) * e.type.radius * 0.5, a, crit ? 10 : 5, crit ? "#ffd23f" : "#fff4dd");
  if (crit) shake(s, 0.25);
  hurtEnemy(s, e, dmg, crit ? "#ffb02e" : color, crit);
  if (finish && e.hp <= 0 && mastered(s, "execute") && !h.dead) {
    h.hp = Math.min(maxHp(s), h.hp + maxHp(s) * 0.04);
    burst(s, h.x, h.y - 8, 8, "#7dff8a", 90, 3, -60);
  }
  return dmg;
}

function hurtEnemy(s: GameState, e: Enemy, dmg: number, color: string, big = false) {
  e.hp -= dmg;
  e.flash = 0.12;
  provoke(s, e);
  const last = s.floats.find((f) => f.hit?.e === e && f.age < 0.25);
  if (last) {
    last.hit!.sum += dmg;
    last.big ||= big;
    last.text = `${short(last.hit!.sum)}${last.big ? "!" : ""}`;
    if (big) last.color = color;
  } else s.floats.push({ x: e.x + (Math.random() - 0.5) * 20, y: e.y - e.type.radius - 8, text: big ? `${short(dmg)}!` : short(dmg), color, age: 0, big, hit: { e, sum: dmg } });
  if (e.hp <= 0) killEnemy(s, e);
  else if (isBig(e.type) && !e.enraged && e.hp < e.maxHp * ENRAGE_AT) {
    e.enraged = true;
    s.events.enraged = e.type.name;
    ring(s, e.x, e.y, 200, "#ff5b3b", 0.6);
  }
}

function hurtHero(s: GameState, dmg: number, by: Enemy | undefined, big = false) {
  const h = s.hero;
  if (h.dead || h.safe > 0 || h.ghost > 0 || inVillage(s)) return;
  h.lastHit = h.hurtAt = s.time;
  if (mastered(s, "focus") && !h.moving) dmg *= 0.85;
  dmg = Math.max(1, Math.round(dmg * (1 - armorCut(s.stats.armor))));
  if (has(s, "payback")) h.blows = Math.min(BLOWS, h.blows + 1);
  if (big) shake(s, 0.5);
  if (h.shield > 0) {
    const soak = Math.min(h.shield, dmg);
    h.shield -= soak;
    dmg -= soak;
    float(s, h.x + 18, h.y - 48, short(soak), "#ffe38a");
    if (h.shield <= 0) {
      s.skillCd.ward = SKILL.ward.cooldown;
      if (mastered(s, "ward")) {
        call(s, "ward");
        ring(s, h.x, h.y, 130, "#ffe38a", 0.45);
        burst(s, h.x, h.y, 20, "#ffe38a", 260, 5);
        shake(s, 0.35);
        around(s, h, 130, (e) => cast(s, e, WARD_BURST, "#ffe9a8"));
      }
    }
  }
  if (dmg > 0) {
    h.hp -= dmg;
    h.flash = 0.15;
    s.events.hurt = true;
    float(s, h.x + (Math.random() - 0.5) * 16, h.y - 34, `-${short(dmg)}`, "#ff5b5b", big);
  }
  if (h.hp <= 0 && useSkill(s, "last")) {
    const up = mastered(s, "last");
    h.hp = up ? maxHp(s) * 0.25 : 1;
    h.ghost = num(s, "last", "secs");
    call(s, "last");
    shake(s, 0.6);
    ring(s, h.x, h.y, 110, "#ffe38a", 0.7);
    burst(s, h.x, h.y, 18, "#ffe38a", 190, 5);
    if (up) {
      ring(s, h.x, h.y, 160, "#fff6d0", 0.5);
      around(s, h, 150, (e) => cast(s, e, LAST_BLOW, "#ffe9a8"));
    }
  }
  if (h.hp <= 0) {
    h.hp = 0;
    h.dead = true;
    h.deadFor = 0;
    s.killer = by?.type ?? null;
    // It may have fallen to a skill in the same breath.
    if (by && by.state !== "dead") s.grudge = { key: by.key };
    s.events.died = true;
    shake(s, 0.8);
    return;
  }
  if (h.hp < maxHp(s) * 0.35 && useSkill(s, "wind")) {
    call(s, "wind");
    const heal = Math.round(maxHp(s) * num(s, "wind"));
    h.hp += heal;
    if (mastered(s, "wind")) {
      ring(s, h.x, h.y, 160, "#c9ffd0", 0.55);
      around(s, h, 160, (e) => chill(e, 3));
    }
    ring(s, h.x, h.y, 60, "#7dff8a", 0.5);
    float(s, h.x, h.y - 50, `+${short(heal)}`, "#7dff8a", true);
  }
  if (by && by.state !== "dead" && has(s, "thorns") && Math.hypot(by.x - h.x, by.y - h.y) < by.type.radius + PLAYER_RADIUS + 40) {
    ring(s, h.x, h.y, 46, "#a5d86b", 0.25);
    const dealt = cast(s, by, num(s, "thorns"), "#c4ee8f");
    if (mastered(s, "thorns")) bleed(by, dealt * 0.4);
  }
  if (useSkill(s, "shock")) {
    call(s, "shock");
    ring(s, h.x, h.y, 150, "#9fd0ff", 0.45);
    shake(s, 0.4);
    around(s, h, 150, (e) => {
      if (!isBig(e.type)) {
        tug(e, h, 70);
        expose(e, num(s, "shock", "secs"));
      }
      if (mastered(s, "shock")) cast(s, e, SHOCK_HIT, "#bfe0ff");
    });
  }
}

function dodged(s: GameState) {
  const h = s.hero;
  if (h.dead || s.time - h.dodgedAt < 0.4) return;
  h.dodgedAt = s.time;
  s.events.dodged = true;
  float(s, h.x, h.y - 50, "Dodge!", "#b7f0ff");
  if (has(s, "riposte")) {
    h.sureCrit = mastered(s, "riposte") ? 3 : 1;
    h.hp = Math.min(maxHp(s), h.hp + maxHp(s) * num(s, "riposte"));
  }
  if (has(s, "step")) {
    h.quick = num(s, "step", "secs");
    h.ghost = Math.max(h.ghost, h.quick);
    call(s, "step");
  }
}

/** Is the point in the lane that starts at (ox, oy)? */
function inLane(ox: number, oy: number, angle: number, length: number, half: number, p: Pt): boolean {
  const dx = p.x - ox, dy = p.y - oy;
  const along = dx * Math.cos(angle) + dy * Math.sin(angle);
  const across = Math.abs(dy * Math.cos(angle) - dx * Math.sin(angle));
  return along > 0 && along < length && across < half;
}

function inDanger(a: Action, p: Pt): boolean {
  const sp = a.special!;
  if (sp.kind === "charge" || sp.kind === "throw") return a.lanes.some((q) => inLane(a.ox, a.oy, q, sp.length! + PLAYER_RADIUS, sp.size + PLAYER_RADIUS * 0.7, p));
  return a.spots.some((c) => Math.hypot(p.x - c.x, p.y - c.y) < sp.size);
}

const specialDamage = (e: Enemy, sp: Special) => Math.round(enemyDamage(e.type) * sp.mul * (0.92 + Math.random() * 0.16));

/** Start a special if one is ready and the hero is at the right distance. */
function tryWindup(s: GameState, e: Enemy, dHero: number): boolean {
  const i = e.type.specials.findIndex((sp, k) => e.ready[k] <= 0 && dHero >= sp.minRange && dHero <= sp.range);
  if (i < 0) return false;
  if (!isBig(e.type)) {
    let busy = 0;
    for (const o of s.near) if (o.action?.phase === "windup") busy++;
    if (busy >= MAX_WINDUPS) return false;
  }
  const sp = e.type.specials[i];
  const h = s.hero;
  const rush = e.enraged ? 0.8 : 1;
  e.ready[i] = sp.cooldown * (e.enraged ? 0.7 : 1) * (0.9 + Math.random() * 0.3);
  // Never chain two specials back to back.
  e.ready = e.ready.map((r) => Math.max(r, sp.windup + 1.6));
  const spots: Pt[] = [];
  if (sp.kind === "slam") spots.push({ x: e.x, y: e.y });
  if (sp.kind === "rocks") {
    spots.push({ x: h.x, y: h.y });
    const n = sp.count! + (e.enraged ? 2 : 0);
    const turn = Math.random() * Math.PI * 2;
    for (let k = 1; k < n; k++) {
      const a = turn + (k / (n - 1)) * Math.PI * 2;
      const d = 95 + Math.random() * 60;
      spots.push({ x: h.x + Math.cos(a) * d, y: h.y + Math.sin(a) * d });
    }
  }
  const angle = Math.atan2(h.y - e.y, h.x - e.x);
  e.facing = angle;
  const fan = (sp.fan ?? 1) + (sp.fan && e.enraged ? 2 : 0);
  const lanes = Array.from({ length: fan }, (_, k) => angle + (k - (fan - 1) / 2) * 0.36);
  e.action = { phase: "windup", special: sp, t: 0, dur: sp.windup * rush, angle, lanes, ox: e.x, oy: e.y, spots, threatened: false };
  return true;
}

/** Advance a creature's windup, dash or exposed spell. */
function stepAction(s: GameState, e: Enemy, dt: number) {
  const a = e.action!;
  const h = s.hero;
  a.t += dt;
  if (a.phase === "exposed") {
    if (a.t >= a.dur) e.action = null;
    return;
  }
  const sp = a.special!;
  if (a.phase === "windup") {
    const danger = inDanger(a, h);
    if (danger) a.threatened = true;
    if (a.t < a.dur) return;
    if (sp.kind === "charge") {
      e.action = { ...a, phase: "dash", t: 0, dur: sp.length! / sp.speed! };
      return;
    }
    e.action = null;
    if (sp.kind === "throw") {
      // A fan counts as one dodge, so only the first shot carries it.
      a.lanes.forEach((q, k) => {
        s.shots.push({ look: sp.shot!, x: e.x, y: e.y, vx: Math.cos(q) * sp.speed!, vy: Math.sin(q) * sp.speed!, r: sp.size, left: sp.length! / sp.speed!, dmg: specialDamage(e, sp), from: "enemy", by: e, threatened: k === 0 && a.threatened, hit: [] });
      });
      if (sp.exposed) expose(e, sp.exposed);
      return;
    }
    const dust = e.type.shape === "wraith" ? "#8ff5e2" : sp.kind === "slam" ? "#ffe0b0" : "#c9c4d6";
    for (const c of a.spots) {
      ring(s, c.x, c.y, sp.size, dust);
      burst(s, c.x, c.y, 9, dust, sp.size * 2, 5);
    }
    if (isBig(e.type) || e.type.shape === "brute") shake(s, 0.45);
    if (danger) {
      hurtHero(s, specialDamage(e, sp), e, true);
    } else {
      if (a.threatened) dodged(s);
      if (sp.exposed) expose(e, sp.exposed);
    }
    return;
  }
  // Dash down the lane until it hits the hero, something solid, or the end.
  const step = sp.speed! * dt;
  const bx = e.x, by = e.y;
  e.x += Math.cos(a.angle) * step;
  e.y += Math.sin(a.angle) * step;
  e.step += step;
  if (Math.random() < dt * 40) burst(s, e.x, e.y + e.type.radius * 0.6, 1, "#d8c49a", 40, 6, -20);
  collide(s, e, e.type.radius);
  if (Math.hypot(h.x - e.x, h.y - e.y) < e.type.radius + PLAYER_RADIUS + 2) {
    e.action = null;
    e.cool = e.type.cooldown;
    hurtHero(s, specialDamage(e, sp), e, true);
    return;
  }
  const made = (e.x - bx) * Math.cos(a.angle) + (e.y - by) * Math.sin(a.angle);
  const bonk = made < step * 0.4;
  if (bonk || a.t >= a.dur) {
    if (a.threatened) dodged(s);
    expose(e, sp.exposed + (bonk ? BONK_BONUS : 0));
    if (bonk) {
      ring(s, e.x, e.y, e.type.radius + 24, "#ffe14d");
      float(s, e.x, e.y - e.type.radius - 14, "Dazed!", "#ffe14d");
    }
  }
}

/** Trees and pillars stop knives. */
function blocked(s: GameState, p: Pt): boolean {
  const cx = Math.floor(p.x / GRID), cy = Math.floor(p.y / GRID);
  for (let gx = cx - 1; gx <= cx + 1; gx++) {
    for (let gy = cy - 1; gy <= cy + 1; gy++) {
      for (const o of s.world.grid.get(gridKey(gx, gy)) ?? []) {
        if (o.kind !== "bush" && Math.hypot(p.x - o.x, p.y - o.y) < o.r * 0.7) return true;
      }
    }
  }
  return false;
}

function stepShots(s: GameState, dt: number) {
  const h = s.hero;
  prune(s.shots, (b) => {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.left -= dt;
    if (b.from === "hero") {
      for (const e of s.near) {
        if (e.state === "dead" || b.hit.includes(e.id) || Math.hypot(e.x - b.x, e.y - b.y) > b.r + e.type.radius) continue;
        b.hit.push(e.id);
        const mul = b.mul ?? 1;
        const dealt = strike(s, e, mul, b.crit, b.look === "wave" ? "#bfe4ff" : undefined);
        if (b.weapon) landed(s, e, dealt, mul, b.weapon);
        if (b.boom) {
          ring(s, b.x, b.y, b.boom, "#ff9a4b", 0.4);
          burst(s, b.x, b.y, 14, "#ff8a3b", 210, 5);
          for (const o of s.near) {
            if (o === e || o.state === "dead" || Math.hypot(o.x - b.x, o.y - b.y) > b.boom + o.type.radius) continue;
            const part = strike(s, o, mul * 0.7, false, "#ffb05b");
            if (b.weapon) wound(s, o, part, b.weapon);
          }
        }
        if (b.pierce !== undefined && b.pierce-- <= 0) return false;
      }
      if (b.back) {
        // Out, then home to the hand, hitting everyone again.
        if (!b.returning && b.left <= 0) Object.assign(b, { returning: true, left: 3, hit: [] });
        if (b.returning) {
          const d = Math.hypot(h.x - b.x, h.y - b.y);
          if (d < 22) return false;
          const v = Math.hypot(b.vx, b.vy);
          b.vx = ((h.x - b.x) / d) * v;
          b.vy = ((h.y - b.y) / d) * v;
        }
      }
      return b.left > 0;
    }
    if (Math.hypot(h.x - b.x, h.y - b.y) < b.r + PLAYER_RADIUS * 0.8) {
      if (!inVillage(s)) {
        hurtHero(s, b.dmg, b.by, true);
        if (b.look === "web" || b.look === "ice") h.slow = 1.5;
      }
      return false;
    }
    if (b.left > 0 && !blocked(s, b)) return true;
    if (b.threatened) dodged(s);
    return false;
  });
}

/** What sticks to a creature the weapon has hit. */
function wound(s: GameState, e: Enemy, dealt: number, w: Weapon) {
  if (e.hp <= 0) return;
  const open = (w.bleed ?? 0) + num(s, "rend");
  if (open) bleed(e, dealt * open);
  if (w.chill) chill(e, w.chill);
  if (w.venom) {
    e.venom = Math.min(10, e.venom + 1);
    e.venomLeft = 4;
  }
}

/** Everything that follows a main hit, swung or shot. */
function landed(s: GameState, e: Enemy, dealt: number, mul: number, w: Weapon) {
  wound(s, e, dealt, w);
  const others = (r: number) => s.near.filter((o) => o !== e && o.state !== "dead" && Math.hypot(o.x - e.x, o.y - e.y) < r + o.type.radius);
  if (has(s, "twin")) {
    const cut = (o: Enemy, k: number) => strike(s, o, mul * k * (o.bleed ? HELPED : 1), false, "#c3a5ff");
    cut(e, num(s, "twin"));
    if (mastered(s, "twin") && ++s.hero.shade % 4 === 0) {
      s.fx.push({ kind: "shade", x: e.x, y: e.y, r: 100, color: "#8a5fd6", age: 0, life: 0.35 });
      for (const o of others(100)) cut(o, TWIN_CUT);
    }
  }
  if (w.quake) {
    ring(s, e.x, e.y, w.quake.r, w.chill ? "#bfeaff" : "#ff8a3b", 0.4);
    burst(s, e.x, e.y + e.type.radius * 0.5, 10, w.chill ? "#dff6ff" : "#ff8a3b", 170, 5);
    shake(s, 0.3);
    for (const o of others(w.quake.r)) wound(s, o, strike(s, o, mul * w.quake.mul), w);
  }
  if (w.arc) {
    const near = others(150).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y)).slice(0, w.arc.n);
    const pts: Pt[] = [{ x: e.x, y: e.y }];
    for (const o of near) {
      pts.push({ x: o.x, y: o.y });
      strike(s, o, mul * w.arc.mul, false, "#cfd6ff");
    }
    if (near.length) s.fx.push({ kind: "bolt", x: e.x, y: e.y, r: 0, color: "#cfd6ff", age: 0, life: 0.22, pts });
  }
}

/** The hero's swing: weapon trait, then skills that ride on it. */
function swing(s: GameState, target: Enemy) {
  const h = s.hero;
  const nth = (s.swung[s.weapon.id] = (s.swung[s.weapon.id] ?? 0) + 1);
  const haste = (1 + h.streak * num(s, "streak")) * (mastered(s, "rage") && h.hp < maxHp(s) / 2 ? 1.15 : 1) * (mastered(s, "step") && h.quick > 0 ? 1.3 : 1);
  h.cool = ATTACK_COOLDOWN / ((1 + s.stats.speed / 100) * haste * (s.weapon.pace ?? 1));
  h.swing = 0.22;
  h.lastHit = s.time;
  h.facing = Math.atan2(target.y - h.y, target.x - h.x);
  const w = s.weapon;
  let mul = hitMul(w);
  if (has(s, "ambush") && h.rested >= AMBUSH_REST) {
    mul *= 1 + num(s, "ambush") * (target.slow > 0 || dizzy(target) ? HELPED : 1);
    call(s, "ambush");
    ring(s, target.x, target.y, target.type.radius + 20, "#ff8a5b");
  }
  h.rested = 0;
  if (h.duelId !== target.id) {
    h.duelId = target.id;
    h.duel = 0;
  }
  if (w.duel) mul *= 1 + 0.08 * Math.min(5, h.duel);
  h.duel++;
  const crit = h.sureCrit > 0 || Math.random() < s.stats.crit / 100;
  if (h.sureCrit) call(s, "riposte");
  h.sureCrit = Math.max(0, h.sureCrit - 1);
  if (w.shoot) {
    const { look, speed, r, pierce, boom, back } = w.shoot;
    // Flies a little past the weapon's reach.
    const far = reach(s) + (back ? 40 : 90);
    s.shots.push({ look, x: h.x, y: h.y, vx: Math.cos(h.facing) * speed, vy: Math.sin(h.facing) * speed, r, left: far / speed, dmg: 0, from: "hero", threatened: false, hit: [], weapon: w, mul, crit, pierce, boom, back });
  } else {
    landed(s, target, strike(s, target, mul, crit), mul, w);
  }
  if (has(s, "payback") && h.blows >= BLOWS) {
    h.blows = 0;
    call(s, "payback");
    const hit = (e: Enemy, k: number) => cast(s, e, num(s, "payback") * k * (dizzy(e) ? HELPED : 1), "#ffb48a");
    ring(s, target.x, target.y, mastered(s, "payback") ? 110 : target.type.radius + 24, "#ff9a5b", 0.4);
    burst(s, target.x, target.y, 12, "#ff9a5b", 210, 5);
    shake(s, 0.35);
    const { x, y } = target;
    hit(target, 1);
    if (mastered(s, "payback")) around(s, { x, y }, 110, (e) => { if (e !== target) hit(e, 0.5); });
  }

  if (w.stagger && nth % w.stagger === 0 && target.hp > 0 && !isBig(target.type)) {
    expose(target, 0.8);
    float(s, target.x, target.y - target.type.radius - 26, "Stagger", "#ffe14d");
  }
  if (w.sweep) {
    for (const e of s.near) {
      if (e === target || e.state === "dead") continue;
      const dx = e.x - h.x, dy = e.y - h.y;
      if (Math.hypot(dx, dy) > PLAYER_RADIUS + e.type.radius + reach(s) + 6) continue;
      if (w.sweep.around || Math.cos(Math.atan2(dy, dx) - h.facing) > 0.15) wound(s, e, strike(s, e, mul * w.sweep.mul), w);
    }
  }
  if (w.lance) {
    const long = PLAYER_RADIUS + reach(s) + w.lance.extra;
    s.fx.push({ kind: "lance", x: h.x, y: h.y, r: long, color: w.color, age: 0, life: 0.22, pts: [{ x: h.x + Math.cos(h.facing) * long, y: h.y + Math.sin(h.facing) * long }] });
    for (const e of s.near) {
      if (e !== target && e.state !== "dead" && inLane(h.x, h.y, h.facing, long, 16 + e.type.radius, e)) wound(s, e, strike(s, e, mul * w.lance.mul), w);
    }
  }
  if (w.combo && nth % w.combo.every === 0) {
    ring(s, h.x, h.y, 100, "#dff6ff", 0.35);
    burst(s, h.x, h.y, 14, "#dff6ff", 220, 5);
    shake(s, 0.3);
    for (const e of s.near) if (e.state !== "dead" && Math.hypot(e.x - h.x, e.y - h.y) < 100 + e.type.radius) strike(s, e, mul * w.combo.mul, false, "#dff6ff");
  }
  if (w.wave && nth % w.wave === 0) {
    s.shots.push({ look: "wave", x: h.x, y: h.y, vx: Math.cos(h.facing) * 480, vy: Math.sin(h.facing) * 480, r: 26, left: 0.5, dmg: 0, from: "hero", threatened: false, hit: [target.id] });
  }

  const near = s.near.filter((e) => e.state !== "dead" && Math.hypot(e.x - h.x, e.y - h.y) < 78 + s.stats.range + e.type.radius);
  if ((near.length >= 2 || (isBig(target.type) && near.includes(target))) && useSkill(s, "whirl")) {
    call(s, "whirl");
    const pull = mastered(s, "whirl");
    const wide = (78 + s.stats.range) * (pull ? 1.4 : 1);
    s.fx.push({ kind: "spin", x: h.x, y: h.y, r: wide, color: "#ffd28a", age: 0, life: 0.35 });
    // Rank 3 reaches further out and drags what it hits up close.
    for (const e of pull ? s.near.filter((o) => near.includes(o) || (o.state === "chase" && Math.hypot(o.x - h.x, o.y - h.y) < wide + o.type.radius)) : near) {
      if (pull) tug(e, h, -(Math.hypot(e.x - h.x, e.y - h.y) - 50));
      cast(s, e, num(s, "whirl") * (e.bleed ? HELPED : 1), "#ffd28a");
    }
  }
  // Counted round the target, where the well opens, so it works from bow range too.
  if ((isBig(target.type) || s.near.filter((e) => e.state === "chase" && Math.hypot(e.x - target.x, e.y - target.y) < WELL_R).length >= 2) && target.hp > 0 && useSkill(s, "well")) {
    call(s, "well");
    s.wells.push({ x: target.x, y: target.y, t: WELL_TIME, at: target.id });
  }
  if (useSkill(s, "meteor")) {
    call(s, "meteor");
    s.meteors.push({ x: target.x, y: target.y, t: METEOR_FALL, at: target.id });
  }
  if (has(s, "bolt") && !(s.skillCd.bolt > 0)) {
    const pts: Pt[] = [{ x: h.x, y: h.y }];
    const struck = new Set<number>();
    for (let k = 0; k < num(s, "bolt", "jumps"); k++) {
      const from = pts[pts.length - 1];
      let next: Enemy | null = null;
      let best = k === 0 ? Math.max(120, PLAYER_RADIUS + reach(s)) : 170;
      for (const e of s.near) {
        // Only creatures already in the fight, so it never wakes a camp.
        if (e.state !== "chase" || struck.has(e.id)) continue;
        const d = Math.hypot(e.x - from.x, e.y - from.y) - e.type.radius;
        if (d < best) {
          best = d;
          next = e;
        }
      }
      if (!next) break;
      struck.add(next.id);
      pts.push({ x: next.x, y: next.y });
      spell(s, next, num(s, "bolt") * 0.7 ** k * (next.slow > 0 ? HELPED : 1), "#c9bcff");
    }
    if (struck.size) {
      useSkill(s, "bolt");
      call(s, "bolt");
      s.fx.push({ kind: "bolt", x: h.x, y: h.y, r: 0, color: "#cfc4ff", age: 0, life: 0.3, pts });
    }
  }
}

/** Skills that act between swings: falling meteors and Spirit Blades. Only creatures
 *  already in the fight are hit, so they never wake a camp. */
function stepSkills(s: GameState, dt: number) {
  const h = s.hero;
  h.ghost = Math.max(0, h.ghost - dt);
  h.quick = Math.max(0, h.quick - dt);
  h.streakLeft = Math.max(0, h.streakLeft - dt);
  if (!h.streakLeft) h.streak = 0;
  prune(s.meteors, (m) => {
    m.t -= dt;
    if (m.t > 0) return true;
    ring(s, m.x, m.y, METEOR_R, "#ffb05b", 0.45);
    burst(s, m.x, m.y, 22, "#ff8a3b", 240, 6);
    shake(s, 0.35);
    around(s, m, METEOR_R, (e) => {
      spell(s, e, num(s, "meteor") * (e.id === m.at ? 1 : 0.5), "#ffb05b");
      if (mastered(s, "meteor")) ignite(e, 1);
    });
    if (mastered(s, "meteor")) s.embers.push({ x: m.x, y: m.y, t: EMBER_TIME });
    return false;
  });
  prune(s.embers, (m) => {
    m.t -= dt;
    around(s, m, METEOR_R, (e) => ignite(e, 1));
    return m.t > 0;
  });
  foes.length = 0;
  for (const e of s.near) if (e.state === "chase") foes.push(e);
  if (has(s, "frost") && foes.some((e) => Math.hypot(e.x - h.x, e.y - h.y) < 80 + e.type.radius) && useSkill(s, "frost")) {
    call(s, "frost");
    ring(s, h.x, h.y, 150, "#9fe0ff", 0.5);
    burst(s, h.x, h.y, 14, "#dff6ff", 230, 4);
    around(s, h, 150, (e) => {
      chill(e, num(s, "frost", "secs"));
      spell(s, e, num(s, "frost"), "#bfeaff");
    });
  }
  // "In a fight" reaches as far as the weapon does.
  const fight = Math.max(260, reach(s) + 60);
  if (h.moving && foes.some((e) => Math.hypot(e.x - h.x, e.y - h.y) < fight) && useSkill(s, "mine")) s.mines.push({ x: h.x, y: h.y + 8, t: 12 });
  prune(s.mines, (m) => {
    m.t -= dt;
    const on = foes.find((e) => e.hp > 0 && Math.hypot(e.x - m.x, e.y - m.y) < 22 + e.type.radius);
    if (!on) return m.t > 0;
    ring(s, m.x, m.y, MINE_R, "#ffc04b", 0.4);
    burst(s, m.x, m.y, 18, "#ffb04b", 230, 6);
    if (mastered(s, "mine")) ring(s, m.x, m.y, MINE_R + 16, "#9fe0ff", 0.55);
    for (const e of foes) if (Math.hypot(e.x - m.x, e.y - m.y) < MINE_R + e.type.radius) {
      if (mastered(s, "mine")) chill(e, 2);
      spell(s, e, num(s, "mine") * (e === on ? 1 : 0.5) * (e.burn > 0 ? HELPED : 1), "#ffd27a");
    }
    return false;
  });
  prune(s.wells, (w) => {
    w.t -= dt;
    for (const e of foes) {
      const d = Math.hypot(e.x - w.x, e.y - w.y);
      if (d > WELL_R || d < 12 || isBig(e.type)) continue;
      e.x -= ((e.x - w.x) / d) * Math.min(d, 260 * dt);
      e.y -= ((e.y - w.y) / d) * Math.min(d, 260 * dt);
      collide(s, e, e.type.radius);
    }
    if (w.t > 0) return true;
    ring(s, w.x, w.y, 110, "#c3a5ff", 0.4);
    burst(s, w.x, w.y, 18, "#a98aff", 220, 5);
    for (const e of foes) if (Math.hypot(e.x - w.x, e.y - w.y) < 110 + e.type.radius) {
      spell(s, e, num(s, "well") * (e.id === w.at ? 1 : 0.5) * (e.burn > 0 ? HELPED : 1), "#d2baff");
      if (mastered(s, "well") && e.hp > 0 && !isBig(e.type)) expose(e, 1);
    }
    return false;
  });
  if (has(s, "storm") && !(s.skillCd.storm > 0)) {
    const near = foes.filter((e) => e.hp > 0 && Math.hypot(e.x - h.x, e.y - h.y) < fight);
    if (!near.length) return stepBlades(s, dt);
    useSkill(s, "storm");
    const lit = near.filter((o) => o.burn > 0);
    const from = lit.length ? lit : near;
    const e = from[Math.floor(Math.random() * from.length)];
    const zap = (o: Enemy, k: number) => spell(s, o, num(s, "storm") * k * (o.burn > 0 ? HELPED : 1), "#cfd6ff");
    const next = mastered(s, "storm") ? nearest(s, e, 170) : null;
    s.fx.push({ kind: "bolt", x: e.x, y: e.y, r: 0, color: "#cfd6ff", age: 0, life: 0.25, pts: [{ x: h.x, y: h.y - 78 }, { x: e.x, y: e.y }, ...(next ? [{ x: next.x, y: next.y }] : [])] });
    zap(e, 1);
    if (next) zap(next, 0.5);
  }
  stepBlades(s, dt);
}
const foes: Enemy[] = [];

function stepBlades(s: GameState, dt: number) {
  const h = s.hero;
  h.blades -= dt;
  if (has(s, "orbit") && h.blades <= 0) {
    h.blades = 0.5;
    around(s, h, ORBIT_R + 12, (e) => {
      // Lit before the cut, which may well be its last.
      if (mastered(s, "orbit")) ignite(e, 2);
      spell(s, e, num(s, "orbit") * 0.5, "#9ff0ff");
    });
  }
}

export interface Input {
  x: number;
  y: number;
}

export function update(s: GameState, dt: number, input: Input): void {
  s.time += dt;
  const h = s.hero;
  const mhp = maxHp(s);

  for (const f of s.floats) f.age += dt;
  prune(s.floats, (f) => f.age < (f.big ? 1.6 : 1));
  h.flash = Math.max(0, h.flash - dt);
  h.swing = Math.max(0, h.swing - dt);
  for (const f of s.fx) f.age += dt;
  prune(s.fx, (f) => f.age < f.life);
  for (const q of s.parts) {
    q.age += dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.vy += q.g * dt;
  }
  prune(s.parts, (q) => q.age < q.life);
  for (const c of s.corpses) c.age += dt;
  prune(s.corpses, (c) => c.age < CORPSE_LIFE);
  s.shake = Math.max(0, s.shake - dt * 2.5);
  stepOrbs(s, dt);

  if (h.dead) {
    h.deadFor += dt;
    return;
  }

  // Movement.
  const mag = Math.min(1, Math.hypot(input.x, input.y));
  h.moving = mag > 0.08;
  h.still = h.moving ? 0 : h.still + dt;
  if (h.moving) {
    const a = Math.atan2(input.y, input.x);
    const go = PLAYER_SPEED * (1 + s.stats.move / 100) * mag * dt * (h.slow > 0 ? 0.55 : 1) * (h.quick > 0 ? 1.4 : 1);
    const bx = h.x, by = h.y;
    h.x += Math.cos(a) * go;
    h.y += Math.sin(a) * go;
    h.step += go;
    settle(s, h, PLAYER_RADIUS, bx, by);
    if (h.swing <= 0) h.facing = a;
  }

  // Who matters this frame. The dead drop out for good.
  prune(s.enemies, living);
  s.near.length = 0;
  for (const e of s.enemies) {
    if (e.state !== "idle" || e.hp < e.maxHp || (Math.abs(e.x - h.x) < ACTIVE && Math.abs(e.y - h.y) < ACTIVE)) s.near.push(e);
  }
  const village = inVillage(s);
  look(s);
  for (const f of FIRES) {
    if (s.fires.includes(f.id) || Math.hypot(f.x - h.x, f.y - h.y) > LIGHT_RANGE) continue;
    s.fires.push(f.id);
    s.events.fireLit = f.name;
    ring(s, f.x, f.y, 110, "#ffb04b", 0.8);
    burst(s, f.x, f.y, 22, "#ffb04b", 190, 5, -120);
  }
  for (const c of s.world.chests) {
    if (Math.hypot(c.x - h.x, c.y - h.y) > CHEST_RANGE || s.opened.includes(c.id)) continue;
    s.opened.push(c.id);
    const id = CHEST_LOOT[c.id];
    s.events.chest = { id, first: find(s, id) };
    ring(s, c.x, c.y, 90, "#ffd23f", 0.8);
    burst(s, c.x, c.y, 26, "#ffd23f", 210, 5);
  }

  h.slow = Math.max(0, h.slow - dt);
  h.safe = Math.max(0, h.safe - dt);

  // The spirit comes back at the grave, or by itself after a while.
  if (s.grave) {
    s.grave.left -= dt;
    const there = Math.hypot(s.grave.x - h.x, s.grave.y - h.y) < 46;
    if (there || s.grave.left <= 0) {
      if (there) {
        ring(s, h.x, h.y, 80, "#9fe8ff", 0.7);
        burst(s, h.x, h.y, 16, "#bff2ff", 150, 4, -120);
      }
      s.grave = null;
      s.weak = false;
      restat(s);
      note(s, "Spirit restored", "#9fe8ff");
    }
  }

  // Regen stat always; on top, fast in the village, quick by a lit fire with nobody after you, and slow after 4 s out of combat.
  const regen = village ? 0.25 : !chased(s) && FIRES.some((f) => Math.hypot(f.x - h.x, f.y - h.y) < WARM_RANGE && s.fires.includes(f.id)) ? 0.12 : s.time - h.lastHit > 4 ? 0.03 : 0;
  h.drain = Math.min(DRAIN_RATE, h.drain + DRAIN_RATE * dt);
  h.hp = Math.min(mhp, h.hp + (mhp * regen + s.stats.regen / 5) * dt);

  h.rested += dt;
  // Old blows are forgotten.
  if (s.time - h.lastHit > 10) h.blows = 0;
  for (const id in s.skillCd) s.skillCd[id] = Math.max(0, s.skillCd[id] - dt);
  if (has(s, "ward") && h.shield <= 0 && !(s.skillCd.ward > 0)) h.shield = wardMax(s);
  h.cool -= dt;
  // Strike whatever the weapon reaches, sleeping or not: the same target while it's in
  // reach, then those already fighting, then the nearest. Never from inside the village.
  const far = PLAYER_RADIUS + reach(s);
  let target: Enemy | null = null;
  let best = Infinity;
  if (!village) for (const e of s.near) {
    if (e.state === "dead") continue;
    const d = Math.hypot(e.x - h.x, e.y - h.y);
    if (d > far + e.type.radius) continue;
    const rank = e.id === h.target ? -1 : e.state === "chase" ? d : d + 1e5;
    if (rank < best) {
      best = rank;
      target = e;
    }
  }
  h.target = target?.id ?? null;
  if (target && h.cool <= 0) swing(s, target);
  // Nothing thrown or laid outside goes on fighting for a hero who is safe.
  if (village) s.shots.length = s.meteors.length = s.mines.length = s.wells.length = s.embers.length = 0;
  stepSkills(s, dt);
  stepShots(s, dt);
  if (h.dead) return;

  // Creatures.
  for (const e of s.near) {
    e.flash = Math.max(0, e.flash - dt);
    e.lunge = Math.max(0, e.lunge - dt);
    const fade = Math.exp(-dt * 14);
    e.kx *= fade;
    e.ky *= fade;
    if (e.state === "dead") continue;
    if (e.bleed) {
      e.bleed.tick -= dt;
      if (e.bleed.tick <= 0) {
        e.bleed.tick += 1;
        const part = e.bleed.pool / e.bleed.ticks;
        e.bleed.pool -= part;
        if (--e.bleed.ticks <= 0) e.bleed = null;
        hurtEnemy(s, e, Math.max(1, Math.round(part)), "#ff9a8a");
        if (e.hp <= 0) continue;
      }
    }
    if (e.burn > 0) {
      e.burn = Math.max(0, e.burn - dt);
      e.burnTick -= dt;
      if (e.burnTick <= 0) {
        e.burnTick += 1;
        hurtEnemy(s, e, Math.max(1, Math.round(damage(s) * power(s) * overcharge(s) * BURN)), "#ff9a4b");
        if (e.hp <= 0) continue;
      }
    } else e.burnTick = 0.5;
    if (e.tugX || e.tugY) {
      const k = Math.min(1, dt * 14);
      e.x += e.tugX * k;
      e.y += e.tugY * k;
      e.tugX *= 1 - k;
      e.tugY *= 1 - k;
      if (Math.abs(e.tugX) + Math.abs(e.tugY) < 1) e.tugX = e.tugY = 0;
      collide(s, e, e.type.radius);
    }
    // Slowed creatures do everything at half speed.
    const edt = e.slow > 0 ? dt * 0.5 : dt;
    e.slow = Math.max(0, e.slow - dt);
    e.venomLeft = Math.max(0, e.venomLeft - dt);
    if (!e.venomLeft) e.venom = 0;
    if (e.state === "chase") for (let i = 0; i < e.ready.length; i++) e.ready[i] -= edt;
    if (e.action) {
      // Reaching the village calls everything off.
      if (village) e.action = null;
      else {
        stepAction(s, e, edt);
        if (h.dead) return;
        continue;
      }
    }
    const r = e.type.radius;
    const dHero = Math.hypot(h.x - e.x, h.y - e.y);
    const dHome = Math.hypot(e.x - e.home.x, e.y - e.home.y);
    const aggro = e.type.boss ? 260 : e.type.mini ? 170 : 190;
    // Nobody goes for you in camp, or just after you wake.
    const fair = !village && h.safe <= 0;

    if (e.state === "idle") {
      if (fair && !e.type.passive && dHero < aggro) engage(e);
      else {
        // Wounds close only once the hero is long gone.
        if (e.hp < e.maxHp) {
          e.calm = dHero > CALM_RANGE ? e.calm + dt : 0;
          if (e.calm > CALM_TIME) heal(e, e.maxHp * CALM_HEAL * dt);
        }
        e.wanderWait -= dt;
        // Something is in the way: go somewhere else.
        if (e.wander && e.wanderWait < -8) {
          e.wander = null;
          e.wanderWait = 1;
        }
        if (!e.wander && e.wanderWait <= 0) {
          const a = Math.random() * Math.PI * 2;
          const rr = Math.random() * 70;
          e.wander = { x: e.home.x + Math.cos(a) * rr, y: e.home.y + Math.sin(a) * rr };
        }
        if (e.wander) {
          const f = moveToward(s, e, e.wander, e.type.speed * 0.35 * dt, r);
          if (f) e.facing = f;
          if (Math.hypot(e.wander.x - e.x, e.wander.y - e.y) < 4) {
            e.wander = null;
            e.wanderWait = 1.5 + Math.random() * 3;
          }
        }
      }
    }
    if (e.state === "chase") {
      // Being led away from home is no reason to stop, only losing sight of the hero.
      e.far = dHero > LOSE_RANGE ? e.far + dt : 0;
      if (village || e.far > LOSE_TIME) giveUp(e);
      else if (!tryWindup(s, e, dHero)) {
        const reach = r + PLAYER_RADIUS + 10;
        if (dHero > reach) {
          pursue(s, e, Math.min(dHero, e.type.speed * edt), edt);
        } else {
          e.facing = Math.atan2(h.y - e.y, h.x - e.x);
        }
        e.cool -= edt;
        if (dHero <= reach + 6 && e.cool <= 0) {
          e.cool = e.type.cooldown;
          e.lunge = 0.2;
          const dmg = Math.round(enemyDamage(e.type) * (0.85 + Math.random() * 0.3));
          hurtHero(s, dmg, e);
          if (h.dead) return;
        }
      }
    }
    if (e.state === "leash") {
      if (fair && dHero < aggro) {
        engage(e);
        continue;
      }
      // Straight home, through scenery: walking round it could trap one behind a tree.
      const step = Math.min(dHome, e.type.speed * dt);
      if (dHome > 0.01) {
        e.facing = Math.atan2(e.home.y - e.y, e.home.x - e.x);
        e.x += Math.cos(e.facing) * step;
        e.y += Math.sin(e.facing) * step;
        e.step += step;
      }
      if (dHome < 10) {
        e.state = "idle";
        e.calm = 0;
        if (e.mend) heal(e, e.maxHp);
      }
    }
  }

  // Creatures shouldn't stack: light separation.
  for (let i = 0; i < s.near.length; i++) {
    const a = s.near[i];
    if (a.state === "dead" || a.state === "leash" || Math.abs(a.x - h.x) > 900 || Math.abs(a.y - h.y) > 900) continue;
    // Keep creatures from standing on the hero.
    {
      const dx = a.x - h.x, dy = a.y - h.y;
      const min = a.type.radius + PLAYER_RADIUS;
      const d = Math.hypot(dx, dy);
      if (d < min && d > 0.01) {
        a.x = h.x + (dx / d) * min;
        a.y = h.y + (dy / d) * min;
        collide(s, a, a.type.radius);
      }
    }
    for (let j = i + 1; j < s.near.length; j++) {
      const b = s.near[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const min = a.type.radius + b.type.radius;
      if (dx > min || dx < -min || b.state === "dead" || b.state === "leash") continue;
      const d2 = dx * dx + dy * dy;
      if (d2 < min * min && d2 > 0.01) {
        const d = Math.sqrt(d2);
        const push = (min - d) / 2;
        a.x -= (dx / d) * push;
        a.y -= (dy / d) * push;
        b.x += (dx / d) * push;
        b.y += (dy / d) * push;
      }
    }
  }
}

const living = (e: Enemy) => e.state !== "dead";
function heal(e: Enemy, hp: number) {
  e.hp = Math.min(e.maxHp, e.hp + hp);
  if (e.hp >= e.maxHp * ENRAGE_AT) e.enraged = false;
  if (e.hp >= e.maxHp) e.mend = false;
}

export const litFires = (s: GameState): Fire[] => FIRES.filter((f) => s.fires.includes(f.id));

/** The nearest lit fire out in the world. */
export function wakeSpot(s: GameState): Fire | null {
  const d = (f: Fire) => Math.hypot(f.x - s.hero.x, f.y - s.hero.y);
  return litFires(s).reduce<Fire | null>((a, f) => (f.id !== "camp" && (!a || d(f) < d(a)) ? f : a), null);
}

/** Drop everything in the air and on the ground. */
function clearField(s: GameState) {
  s.shots.length = s.meteors.length = s.mines.length = s.wells.length = s.embers.length = s.orbs.length = 0;
}

/** Stand the hero beside a fire. */
function placeAt(s: GameState, f: Fire) {
  const h = s.hero;
  Object.assign(h, f.id === "camp" ? SPAWN : { x: f.x, y: f.y + 40 });
  Object.assign(h, { target: null, duel: 0, duelId: null, slow: 0, facing: Math.PI / 2 });
  collide(s, h, PLAYER_RADIUS);
  look(s);
}

/** Get up after a defeat, at camp or by the nearest lit fire. */
export function respawn(s: GameState, at: "camp" | "fire"): void {
  const h = s.hero;
  const to = (at === "fire" && wakeSpot(s)) || FIRES[0];
  s.grave = { x: h.x, y: h.y, left: SPIRIT_TIME };
  s.weak = true;
  restat(s, false);
  placeAt(s, to);
  Object.assign(h, {
    hp: maxHp(s), dead: false, deadFor: 0, sureCrit: 0, blows: 0, shield: 0,
    safe: WAKE_SAFE, ghost: 0, quick: 0, streak: 0, streakLeft: 0, lastHit: -99, hurtAt: -99,
  });
  clearField(s);
  s.skillCd = {};
  // They won: all go home, and are whole again once there.
  for (const e of s.enemies) {
    if (e.state === "chase") giveUp(e);
    if (e.state === "leash") e.mend = true;
    else if (e.state === "idle") heal(e, e.maxHp);
  }
}

/** No travelling mid-fight. (Gear has no such lock: its screen pauses the game, so a timer would never run out.) */
export const canTravel = (s: GameState) => !s.hero.dead && s.time - s.hero.hurtAt > 3 && !chased(s);

/** Go to a lit fire. */
export function travel(s: GameState, fireId: string): boolean {
  const to = litFires(s).find((f) => f.id === fireId);
  if (!to || !canTravel(s)) return false;
  placeAt(s, to);
  clearField(s);
  return true;
}

/** Wear an item in its own slot, in place of what is there. */
export function equip(s: GameState, g: Gear): boolean {
  if (!s.items[g.id] || s.worn[g.slot] === g || !slotOpen(s, g.slot)) return false;
  s.worn[g.slot] = g;
  if (g.kind === "weapon") {
    s.weapon = g;
    s.hero.duel = 0;
  }
  restat(s, false);
  return true;
}

/** The weapon can only be swapped, never taken off. */
export function takeOff(s: GameState, g: Gear): boolean {
  if (g.kind === "weapon" || s.worn[g.slot] !== g) return false;
  delete s.worn[g.slot];
  restat(s, false);
  return true;
}

/** Copies that aren't being worn. */
export const spares = (s: GameState, g: Gear) => (s.items[g.id] ?? 0) - (s.worn[g.slot] === g ? 1 : 0);

/** Copies that "break down all spares" takes: everything past the first, unless it's marked to keep. */
export const extras = (s: GameState, g: Gear) => (s.kept.includes(g.id) ? 0 : Math.max(0, (s.items[g.id] ?? 0) - 1));

/** Mark or unmark gear to keep. */
export function keep(s: GameState, g: Gear): void {
  s.kept = s.kept.includes(g.id) ? s.kept.filter((id) => id !== g.id) : [...s.kept, g.id];
}

/** Turn one spare into its permanent stats. */
export function scrap(s: GameState, g: Gear): boolean {
  if (spares(s, g) < 1 || s.kept.includes(g.id)) return false;
  s.items[g.id]--;
  if (!s.items[g.id]) {
    delete s.items[g.id];
    s.unseen = s.unseen.filter((id) => id !== g.id);
  }
  s.scrapped[g.id] = (s.scrapped[g.id] ?? 0) + 1;
  restat(s);
  return true;
}

export function toSave(s: GameState): Save {
  const h = s.hero;
  const up = new Set<string>();
  const hurt: Record<string, number> = {};
  for (const e of s.enemies) {
    if (e.state === "dead") continue;
    up.add(e.key);
    if (e.hp < e.maxHp && !e.mend && !h.dead) hurt[e.key] = Math.round((e.hp / e.maxHp) * 1000) / 1000;
  }
  const gone: string[] = [];
  s.world.camps.forEach((c, k) => {
    for (let i = 0; i < c.count; i++) if (!up.has(`${k}.${i}`)) gone.push(`${k}.${i}`);
  });
  return {
    layout: LAYOUT, kills: s.kills, gone, hurt, worn: wornList(s).map((g) => g.id), items: s.items, unseen: s.unseen, kept: s.kept, scrapped: s.scrapped, skills: { ...s.skills },
    revenge: s.revenge, grave: s.grave, grudge: s.grudge, fires: s.fires, opened: s.opened, seen: packFog(s.seen),
    x: h.dead ? SPAWN.x : h.x, y: h.dead ? SPAWN.y : h.y, hp: h.dead ? undefined : h.hp,
  };
}
