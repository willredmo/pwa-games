import { CHAPLAIN_SANCTUARY, DRILL_PAST_CAP, GAMBLER_REROLLS, QUARTERMASTER_HAND, STRATEGIST_EVERY, aiUsePower, powerOn } from "./commanders";
import {
  capacityOf,
  createBoard,
  levelCapOf,
  mergeCapFor,
  ensureDepth,
  promoteToKnight,
  firstEmptySpot,
  makeUnit,
  occupants,
  place,
  replaceUnit,
  sideUnits,
  upgradeUnit,
  writeLane,
  cloneBoard,
} from "../engine/board";
import { resolveRound } from "../engine/combat";
import { KNIGHT_AT, MAX_LEVEL, OFFER_KEYS, UNITS, canAbsorb, innateTraits, isMastered, levelOf, synergyOf } from "../engine/units";
import type { Archetype, Board, Side, Unit } from "../engine/types";
import {
  SABOTAGE_ATK,
  applyAugments,
  getAugment,
  hasAugment,
  mergeRatioFor,
  offerAugments,
  rerollAugment,
  applyTarget,
  aiTarget,
  rarityOf,
  sideModsFor,
  takeAugment,
  levelUp,
  unitsAffectedBy,
  type AugmentDef,
  type AugmentState,
  type Rarity,
  hpCostOf,
} from "./augments";
import { cardKey, cardLevel, cardOf, cardStats } from "./cards";
import { ECON, affordable, buyHeal, canBuyUpgrade, econOf, incomeCost, levelCost, luckCost, luckOf, payCard, rollLevel, slotCost, upgradeCost } from "./economy";
import learned from "./learned.json";

// Match configuration and round flow, per the tracker doc's v1 scope.

export const PLAYER: Side = "player";
export const ENEMY: Side = "enemy";

/** Single shared row in v1; the engine is generic so 3-5 lanes is a config bump. */
export const LANES = 1;
/** Queue depth per side. */
export const DEPTH = 5;
/** Most extra slots a side can earn from units at the level cap (a row of 8). */
export const MAX_EARNED_SLOTS = 3;
/**
 * Each player's HP pool. Round damage is the winner's surviving units' attack,
 * so pools drain slowly; 200 gives long matches with several augment picks.
 * Augments that read or spend pool HP (Desperate measures, Bloodpact, Field
 * medic's cap) are scaled to it.
 */
export const START_HP = 200;

/** Each round both players pick 2 from 5 offered units. Picks are free (no economy). */
export const OFFER_COUNT = 5;
export const PICK_COUNT = 2;

/** Augments are a separate track, offered every 3rd round. */
export const AUGMENT_EVERY = 3;
export const AUGMENT_OFFER_COUNT = 3;

/** Cards on an upgrade choice for this side: always 3 (Tactician's 4th card was replaced by rerolls). */
export function augmentOfferCount(_state: AugmentState): number {
  return AUGMENT_OFFER_COUNT;
}

/** Rerolls each upgrade card gets (Tactician gives one more: 2, the user's call 2026-12-03; it was 3). */
export function augmentRerollsFor(state: AugmentState): number {
  return AUGMENT_REROLLS + (hasAugment(state, "tactician") ? 1 : 0);
}

/** Which upgrade choice this is (1 for round 3, 2 for round 6, ...): sets the rarity odds. */
export function upgradeTier(round: number): number {
  return Math.max(1, Math.floor(round / AUGMENT_EVERY));
}

/** Unit-offer rerolls each round (Scout adds one). */
export const UNIT_REROLLS = 1;
/** Rerolls each upgrade card gets (its own button, as in ARAM Mayhem). */
export const AUGMENT_REROLLS = 1;

export function unitRerollsFor(state: AugmentState): number {
  return UNIT_REROLLS + (hasAugment(state, "scout") ? 1 : 0) + (state.commander === "gambler" ? GAMBLER_REROLLS : 0) + (state.relics?.includes("dice") ? 1 : 0);
}

/** Whether this side chooses an upgrade this round: every 3rd, with Strategist's first brought forward. */
export function isAugmentRound(round: number, state?: AugmentState): boolean {
  return round % (state?.commander === "strategist" ? STRATEGIST_EVERY : AUGMENT_EVERY) === 0;
}

/** The next round after this one with an upgrade choice for this side. */
export function nextAugmentRound(round: number, state?: AugmentState): number {
  let r = round + 1;
  while (!isAugmentRound(r, state)) r++;
  return r;
}

/**
 * Whether `side`'s row is complete: every slot filled, every unit at its level
 * cap. Picks can't grow it then (only replace), so unspent ones become Drill.
 */
export function rowMaxed(board: Board, side: Side): boolean {
  const cap = mergeCapFor(board, side);
  if (!Number.isFinite(cap)) return false;
  const units = sideUnits(board, side);
  return units.length > 0 && units.length >= capacityOf(board, side) && units.every((u) => u.merges >= cap);
}

/**
 * Drill for a commit: one attack per unspent pick, for this round only, once
 * the row is maxed. Not permanent stats (that would just remove the cap) and
 * not healing (two maxed rows could stall forever): it ends matches faster.
 */
export function drillFor(board: Board, side: Side, unusedPicks: number): number {
  return rowMaxed(board, side) ? Math.max(0, unusedPicks) : 0;
}

/**
 * A match's settings, chosen before it starts (the title screen for a CPU
 * match, the host for an online duel) and fixed for the whole match.
 */
export interface MatchRules {
  /** Both pools start here (START_HP_OPTIONS). */
  startHp: number;
  /** Easy mode: undo also takes back unit rerolls (and refunds them). */
  easy: boolean;
  /** Full-row class bonuses (Full Assault, Iron Line, Sanctuary). */
  synergies: boolean;
  /** Upgrade choices every AUGMENT_EVERY rounds. */
  upgrades: boolean;
  /** Highest level a unit can reach, where its ability takes its Mastery form (LEVEL_CAP_OPTIONS). */
  levelCap: number;
  /** Gold instead of two free picks (game/economy.ts). CPU matches and hosted duels. */
  economy?: boolean;
  /**
   * Progression locks in a CPU match (2026-12-05, the user's call): "mine"
   * (absent) deals you only what you've unlocked and the CPU everything;
   * "even" holds the CPU to your unlocks too; "all" opens everything to both.
   * Never sent online: a duel always deals each player their own unlocks.
   */
  unlocks?: Unlocks;
  /** Each player picks a commander before round 1 (absent = yes). */
  commanders?: boolean;
  /** Round events, every fourth round (absent = yes). */
  events?: boolean;
}

export type Unlocks = "mine" | "even" | "all";
export const UNLOCK_OPTIONS: { id: Unlocks; icon: string; label: string; hint: string }[] = [
  { id: "mine", icon: "🔒", label: "Yours", hint: "You get what you've unlocked; the CPU gets everything" },
  { id: "even", icon: "⚖️", label: "Even", hint: "You and the CPU both get only what you've unlocked" },
  { id: "all", icon: "🔓", label: "All", hint: "Every upgrade open to both sides" },
];

export const DEFAULT_RULES: MatchRules = { startHp: START_HP, easy: false, synergies: true, upgrades: true, levelCap: MAX_LEVEL, commanders: true, events: true };

/**
 * Level caps a match can be played at. Not below 8: a Squire is knighted at
 * level 7. Higher caps strengthen Knights most (sim: Knight rows 62% at 10,
 * 69% at 12, 72% at 13), so the title screen says so.
 */
export const LEVEL_CAP_OPTIONS = [8, 10, 12, 15] as const;

export function newBoard(rules: Partial<MatchRules> = {}): Board {
  // Every match is a gold match since 2026-12-03: `economy` can't be turned off.
  const r = { ...DEFAULT_RULES, ...rules, economy: true };
  const board = createBoard(LANES, DEPTH, r.startHp);
  if (r.levelCap && r.levelCap !== MAX_LEVEL) board.levelCap = r.levelCap;
  // Only the switches that differ from the defaults are stored.
  const unlocks = r.unlocks === "even" || r.unlocks === "all" ? r.unlocks : null;
  if (r.easy || !r.synergies || !r.upgrades || r.economy || unlocks) {
    board.rules = {
      ...(r.easy ? { easy: true } : {}),
      ...(unlocks ? { unlocks } : {}),
      ...(r.economy ? { economy: true } : {}),
      ...(!r.synergies ? { synergies: false } : {}),
      ...(!r.upgrades ? { upgrades: false } : {}),
      ...(r.commanders === false ? { commanders: false } : {}),
      ...(r.events === false ? { events: false } : {}),
    };
  }
  // A gold match opens on the slots it starts with, before any refresh.
  if (r.economy) board.mods = { player: { capacity: ECON.startSlots }, enemy: { capacity: ECON.startSlots } };
  return board;
}

/** The settings a match is played under, read off its board. */
export function rulesOf(board: Board): MatchRules {
  return {
    startHp: startHpOf(board),
    easy: board.rules?.easy === true,
    synergies: board.rules?.synergies !== false,
    upgrades: board.rules?.upgrades !== false,
    levelCap: levelCapOf(board),
    economy: board.rules?.economy === true,
    unlocks: board.rules?.unlocks ?? "mine",
    commanders: board.rules?.commanders !== false,
    events: board.rules?.events !== false,
  };
}

/** The settings that differ from the defaults, as short labels ("♥100", "Easy mode"). */
export function rulesSummary(r: MatchRules): string[] {
  return [
    ...(r.startHp !== START_HP ? [`♥${r.startHp} start`] : []),
    ...(r.easy ? ["Easy mode"] : []),
    ...(!r.synergies ? ["No class bonuses"] : []),
    ...(!r.upgrades ? ["No upgrades"] : []),
    ...(r.commanders === false ? ["No commanders"] : []),
    ...(r.events === false ? ["No events"] : []),
    ...(r.levelCap && r.levelCap !== MAX_LEVEL ? [`Level cap ${r.levelCap}`] : []),
    ...(r.unlocks === "even" ? ["⚖️ Even unlocks"] : r.unlocks === "all" ? ["🔓 All unlocked"] : []),
  ];
}

/** Starting health presets on the title screen (both players start equal). */
export const START_HP_OPTIONS = [100, 200, 300] as const;
/** A custom starting health must be a whole number in this range (the database rules enforce it too). */
export const START_HP_MIN = 20;
export const START_HP_MAX = 2000;
/** A starting health clamped to the allowed range, or null if it isn't a number. */
export function clampStartHp(n: number): number | null {
  return Number.isFinite(n) ? Math.min(START_HP_MAX, Math.max(START_HP_MIN, Math.round(n))) : null;
}

/** The pool this match started with, or one side's full health, which can differ in the Gauntlet (saves from before the setting read as 200). */
export function startHpOf(board: Board, side?: Side): number {
  if (side === ENEMY && board.foeHp) return board.foeHp;
  return board.startHp ?? START_HP;
}

/**
 * Roll this round's unit offer. Drawn WITH replacement from the flat pool —
 * with only five unit types, sampling without replacement would offer the whole
 * pool every round and make the pick meaningless. `keys` narrows the pool to
 * the unit types the player has unlocked (progression); the CPU draws from all.
 * Each card also draws its level from the side's Luck (cards.ts reads one).
 */
export function rollOffer(count = OFFER_COUNT, state?: AugmentState, keys: readonly string[] = OFFER_KEYS): string[] {
  // Quartermaster: a smaller hand, except a Resupply's, which is all types already on the row.
  const supply = state?.supply?.filter((k) => keys.includes(k) || OFFER_KEYS.includes(k));
  if (state?.commander === "quartermaster" && !supply?.length) count = Math.min(count, QUARTERMASTER_HAND);
  let pool = supply?.length ? supply : keys.length > 0 ? keys : OFFER_KEYS;
  let weights = pool.map((k) => offerWeight(k, state));
  if (weights.every((w) => w <= 0)) {
    pool = keys.length > 0 ? keys : OFFER_KEYS;
    weights = pool.map((k) => offerWeight(k, state));
  }
  const total = weights.reduce((a, b) => a + b, 0);
  const luck = luckOf(state?.econ);
  return Array.from({ length: count }, () => {
    let r = Math.random() * total;
    let key = pool[pool.length - 1];
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r < 0) {
        key = pool[i];
        break;
      }
    }
    return cardOf(key, rollLevel(luck));
  });
}

/** The levels a card brings past its first, onto the unit it just became or merged into (up to the cap). */
export function addCardLevels(board: Board, side: Side, lane: number, spot: number, card: string, ratio?: number): void {
  for (let n = 1; n < cardLevel(card); n++) if (!upgradeUnit(board, side, lane, spot, cardKey(card), ratio)) return;
}

/**
 * Squires are dealt more often than other units. A Squire only pays off once
 * six more have been merged into it, so its share of the offer decides whether
 * knighthood is reachable at all. Each new unit type thinned it (with nine
 * offered types it fell to 1 card in 9 and Squires won 36%); 1.6 restores the
 * 1-in-6 share it had among six. Holding a Squire upgrade (Squire's drill,
 * Early knighthood, Knight's oath) adds SQUIRE_AUGMENT_WEIGHT, so taking one
 * actually finds you the Squires it's built around.
 */
export const SQUIRE_WEIGHT = 1.3;
export const SQUIRE_AUGMENT_WEIGHT = 0.2;
export function offerWeight(key: string, state?: AugmentState): number {
  // This side banned it (gold economy): never dealt to it again.
  if (state?.econ?.bans?.includes(key)) return 0;
  // Held to a fixed set of types (a daily challenge).
  if (state?.econ?.only && !state.econ.only.includes(key)) return 0;
  if (key !== "squire") return 1;
  const backed = !!state && SQUIRE_AUGMENTS.some((id) => hasAugment(state, id));
  return SQUIRE_WEIGHT + (backed ? SQUIRE_AUGMENT_WEIGHT : 0);
}

/**
 * Add a unit for the AI: place at the back while there's room; once full, merge
 * into a matching unit (front-most first); failing that, swap out the weakest
 * unit — but only when the newcomer's raw stats beat it.
 */
/** Replace-score per point of `augmentFit`, so a unit the side's upgrades need isn't swapped out. */
const KEEP_FIT = 6;

export function deployToBack(
  board: Board,
  side: Side,
  card: string,
  state?: AugmentState,
): boolean {
  const key = cardKey(card);
  const ratio = state ? mergeRatioFor(state) : undefined;
  // Fill the row first, then merge. Merging while slots stood empty left the AI
  // fielding two or three bodies against a full row — survivors score the
  // round, so empty slots are lost damage.
  const spot = firstEmptySpot(board, side);
  if (spot) {
    place(board, side, spot.lane, spot.spot, makeUnit(key, side));
    addCardLevels(board, side, spot.lane, spot.spot, card, ratio);
    return true;
  }
  for (let lane = 0; lane < board.lanes; lane++) {
    for (let s = 0; s < board.depth; s++) {
      if (upgradeUnit(board, side, lane, s, key, ratio)) {
        addCardLevels(board, side, lane, s, card, ratio);
        return true;
      }
    }
  }
  if (!UNITS[key]) return false;
  const incoming = cardStats(card, ratio);
  let worst: { lane: number; spot: number; score: number } | null = null;
  // A unit its own upgrades are built around is worth keeping: by raw stats a
  // 3/3 Archer was always the first thrown out, Fletching or not (2026-12-21).
  const fit = augmentFit(state);
  for (let lane = 0; lane < board.lanes; lane++) {
    for (let s = 0; s < board.depth; s++) {
      const u = board.slots[side][lane][s];
      if (!u) continue;
      const score = u.baseAtk + u.baseMaxHp + KEEP_FIT * (fit.get(u.key) ?? 0);
      if (!worst || score < worst.score) worst = { lane, spot: s, score };
    }
  }
  if (worst && incoming.atk + incoming.hp > worst.score) {
    if (!replaceUnit(board, side, worst.lane, worst.spot, key)) return false;
    addCardLevels(board, side, worst.lane, worst.spot, card, ratio);
    return true;
  }
  return false;
}

const byAttack = (a: Unit, b: Unit) => b.baseAtk - a.baseAtk || b.baseMaxHp - a.baseMaxHp;

/**
 * Highest-ATK-first (sim: beats random 59.7%; tanks-first loses), with
 * supports placed where they help. A support buffs the unit directly in front
 * of it, so sorted by attack they all sat at the back buffing each other. Now:
 * the strongest fighter, then every Beacon, then a support (so its buff is
 * relayed to the front, amplified); then each further fighter followed by one
 * more support. Supports left over go at the back. An Archer shoots only from
 * second in line (until mastered), so with no Beacons to put there the
 * first one goes second.
 */
export function supportOrder(row: Unit[]): Unit[] {
  const arch = (u: Unit) => UNITS[u.key]?.archetype;
  const fighters = row.filter((u) => arch(u) !== "support").sort(byAttack);
  // Never the only fighter: then it leads and fights like anyone else.
  const archerAt = fighters.findIndex((u) => u.key === "archer");
  const archer = archerAt > 0 || (archerAt === 0 && fighters.length > 1) ? fighters.splice(archerAt, 1)[0] : undefined;
  const beacons = row.filter((u) => (u.traits?.relay ?? innateTraits(u.key, u.merges).relay ?? 0) > 0);
  const supports = row.filter((u) => arch(u) === "support" && !beacons.includes(u)).sort(byAttack);
  if (!fighters.length) return [...supports, ...beacons];
  const out: Unit[] = [];
  fighters.forEach((f, i) => {
    out.push(f);
    if (i === 0 && archer && !beacons.length) out.push(archer);
    if (i === 0) out.push(...beacons);
    const s = supports.shift();
    if (s) out.push(s);
    // Behind a Beacon chain's support, so the chain still reaches the front.
    if (i === 0 && archer && beacons.length) out.push(archer);
  });
  return [...out, ...supports];
}

function sortByAttack(board: Board, side: Side): void {
  for (let lane = 0; lane < board.lanes; lane++) {
    writeLane(board, side, lane, supportOrder(occupants(board, side, lane)));
  }
}

/** How hard the enemy plays. */
export type Difficulty = "easy" | "normal" | "hard";
export const DIFFICULTIES: Difficulty[] = ["easy", "normal", "hard"];

export interface AiOptions {
  difficulty?: Difficulty;
  /** Hard: the opponent's upgrades, to simulate its row as it will fight. */
  oppAug?: AugmentState;
  /**
   * Hard: a board holding the opponent's row as it stood at the start of the
   * round — what a player could see too. Not this round's picks, which would
   * be peeking at a simultaneous commit.
   */
  scout?: Board;
  /** Filled in with what the CPU saw and thought, for telemetry. */
  trace?: AiTrace;
  /** Cards to take, in place of `PICK_COUNT` (Easy and Normal). */
  picks?: number;
  /** Upgrades this side may be dealt (absent = every one): the Unlocks setting. */
  allowed?: ReadonlySet<string>;
  /** Gold economy: false skips the late-game buys (upgrade, ban, train, heal), for the sim's comparisons. */
  sinks?: boolean;
  /** False: never buys Luck, for the sim's comparisons. */
  luck?: boolean;
}

/** The CPU's side of a round, logged beside the player's (`MatchLog.cpu`). */
export interface AiTrace {
  /** The cards it was dealt, as last rerolled. */
  o?: string[];
  /** Unit rerolls spent. */
  rr?: number;
  /** Hard: the row it expected the player to field, "key:level". */
  pred?: string[];
  /** Hard: how its chosen row scored in that fight, above 0 if it expected to win. */
  est?: number;
  /** The upgrade cards it was dealt this round, if any. */
  ao?: string[];
}

const rowTrace = (board: Board, side: Side) => sideUnits(board, side).map((u) => `${u.key}:${levelOf(u.merges)}`);

/** A win count: `n` weighted matches, `won` of them won. Weighted, so fractions: see scripts/learn.ts. */
export interface Tally {
  n: number;
  won: number;
}

/** What `pnpm learn` distilled from real players' telemetry (learned.json). */
export interface Learned {
  /** The last UTC day read. */
  through: string;
  matches: number;
  picks: number;
  /** Picks that merged into a unit rather than adding one. */
  merges: number;
  /** Picks made with a slot free, and how many of those merged anyway. */
  roomPicks: number;
  roomMerges: number;
  /** Per unit: how often players were dealt it, and took it. */
  cards: Record<string, { offered: number; taken: number }>;
  /** Per upgrade: matches players held it, and won. */
  human: Record<string, Tally>;
  /** Per upgrade: matches the CPU held it against players, and won. */
  cpu: Record<string, Tally>;
  humanBase: Tally;
  cpuBase: Tally;
}

export const LEARNED: Learned = learned as Learned;

/** Picks a player merges with a slot free, with no data to say otherwise. */
const HUMAN_ROOM_MERGE_SHARE = 0.15;

/**
 * A pick the way real players make it, from what `pnpm learn` measured: they
 * fill the row first, mostly with the kinds of card players take most, then
 * stack levels on their strongest unit (`roomMerges`: how often they merge
 * with a slot free). Hard predicts the player with this, and `pnpm sim
 * --player=human` plays it.
 */
export function humanCommit(board: Board, side: Side, state: AugmentState): string[] {
  const offer = rollOffer(OFFER_COUNT, state);
  const ratio = mergeRatioFor(state);
  const share = LEARNED.roomPicks > 0 ? LEARNED.roomMerges / LEARNED.roomPicks : HUMAN_ROOM_MERGE_SHARE;
  const appeal = (card: string) => {
    const c = LEARNED.cards[cardKey(card)];
    return c?.offered ? c.taken / c.offered : 0;
  };
  const picked: string[] = [];
  for (let n = 0; n < PICK_COUNT; n++) {
    const merge = () => {
      const cap = mergeCapFor(board, side);
      const targets = sideUnits(board, side).sort((a, b) => b.merges - a.merges);
      for (const u of targets) {
        const i = offer.findIndex((k) => canAbsorb(u.key, u.merges, cardKey(k), 1, cap));
        if (i < 0) continue;
        const at = occupantAt(board, side, u.id);
        if (at && upgradeUnit(board, side, at.lane, at.spot, cardKey(offer[i]), ratio)) {
          addCardLevels(board, side, at.lane, at.spot, offer[i], ratio);
          picked.push(...offer.splice(i, 1).map(cardKey));
          return true;
        }
      }
      return false;
    };
    const add = () => {
      const spot = firstEmptySpot(board, side);
      if (!spot || offer.length === 0) return false;
      const card = [...offer].sort((a, b) => appeal(b) - appeal(a) || cardLevel(b) - cardLevel(a))[0];
      place(board, side, spot.lane, spot.spot, makeUnit(cardKey(card), side));
      addCardLevels(board, side, spot.lane, spot.spot, card, ratio);
      offer.splice(offer.indexOf(card), 1);
      picked.push(cardKey(card));
      return true;
    };
    if (Math.random() < share) merge() || add();
    else add() || merge();
  }
  sortByAttack(board, side);
  return picked;
}

function occupantAt(board: Board, side: Side, id: string): { lane: number; spot: number } | null {
  for (let lane = 0; lane < board.lanes; lane++) {
    const spot = board.slots[side][lane].findIndex((u) => u?.id === id);
    if (spot >= 0) return { lane, spot };
  }
  return null;
}

/** Evidence an upgrade needs before it moves Hard much: this many matches is half weight. */
const LEARN_SHRINK = 20;
/** Most points real results can move an upgrade, on `AUGMENT_SCORE`'s win-rate scale. */
const LEARN_CAP = 8;

/**
 * How much better than usual an upgrade has done in real matches, in win-rate
 * points, for players and the CPU alike: its wins above what holders of any
 * upgrade win, shrunk toward 0 until there's enough of them. Small and capped:
 * good players take good upgrades, so this flatters some, and it's a nudge on
 * top of what the fight shows.
 */
export function learnedEdge(id: string): number {
  const above = (t: Tally | undefined, base: Tally) => (t && base.n ? t.won - (t.n * base.won) / base.n : 0);
  const human = LEARNED.human[id];
  const cpu = LEARNED.cpu[id];
  const n = (human?.n ?? 0) + (cpu?.n ?? 0);
  const edge = (100 * (above(human, LEARNED.humanBase) + above(cpu, LEARNED.cpuBase))) / (n + LEARN_SHRINK);
  return Math.max(-LEARN_CAP, Math.min(LEARN_CAP, edge));
}

/** Easy: two random cards, placed where they land, no rerolls, no arranging. */
function easyCommit(board: Board, side: Side, state?: AugmentState, trace?: AiTrace, picks = PICK_COUNT): string[] {
  const offer = rollOffer(OFFER_COUNT, state);
  if (trace) Object.assign(trace, { o: offer.map(cardKey), rr: 0 });
  const picked: string[] = [];
  const order = offer.map((_, i) => i).sort(() => Math.random() - 0.5);
  for (const i of order) {
    if (picked.length >= picks) break;
    if (deployToBack(board, side, offer[i], state)) picked.push(cardKey(offer[i]));
  }
  return picked;
}

/** Reorder a side's row (front first). */
function arrange(board: Board, side: Side, order: (row: Unit[]) => Unit[]): void {
  for (let lane = 0; lane < board.lanes; lane++) {
    writeLane(board, side, lane, order(occupants(board, side, lane)));
  }
}

/** Formations Hard tries for every pick: hitters first with supports placed, plain hitters first, walls first, as placed. */
const FORMATIONS: ((row: Unit[]) => Unit[])[] = [
  supportOrder,
  (row) => row.sort(byAttack),
  (row) => row.sort((a, b) => b.baseMaxHp - a.baseMaxHp || b.baseAtk - a.baseAtk),
  (row) => row.sort((a, b) => b.baseAtk + b.baseMaxHp - (a.baseAtk + a.baseMaxHp)),
  (row) => row,
];

/**
 * How good a candidate row is: fight it against the scouted opponent row
 * (combat is deterministic) and score the HP swing, with the row's total
 * stats as a tie-break so it still builds for later rounds.
 */
function scoreRow(
  cand: Board,
  side: Side,
  state: AugmentState,
  oppAug: AugmentState,
  scout: Board,
): number {
  const opp: Side = side === PLAYER ? ENEMY : PLAYER;
  const test = cloneBoard(cand);
  test.slots[opp] = cloneBoard(scout).slots[opp];
  ensureDepth(test, Math.max(test.depth, test.slots[opp][0]?.length ?? 0));
  if (side === PLAYER) refreshForRound(test, state, oppAug);
  else refreshForRound(test, oppAug, state);
  const res = resolveRound(test);
  let score = 0;
  if (res.roundWinner === side) score += 20 + res.hpLoss;
  else if (res.roundWinner === opp) score -= 20 + res.hpLoss;
  // Survivors' attack also covers a draw-ish wipe: more left standing is better.
  score += (res.survivors?.ids.length ?? 0) * (res.roundWinner === side ? 1 : 0);
  // Weighting this tie-break up (0.4), or adding a bonus per merge, measured
  // worse for Hard (53-55% vs 60% against Normal): the round result is what counts.
  for (const u of sideUnits(cand, side)) score += (u.baseAtk + u.baseMaxHp) * 0.15;
  return score;
}

/**
 * Hard's tuning (the sim sets it per side: `--tune-enemy=level,conc`,
 * `--hard-enemy=field:value,…`). Growth: `level` per level on the row, plus
 * `conc` × `level` × level² / cap per unit, so stacking levels on one unit
 * pays (first tuned 2026-10-23 at 24,1; 36 measured a little better once the
 * rest below arrived). The rest is 1.11.1's "Hard that knows its units",
 * tuned against the 1.10 Hard (600 matches a setting, 2026-11-02):
 * swap-climbing the order alone won 67%, simulated upgrades alone 56%; the
 * projected fight alone *lost* (38% at weight 1: a level on everything flatters
 * whatever scales, and the row still has to win now) but helps a little at
 * 0.25 beside the rest. Climbing every shortlisted row (climb 2) added
 * nothing for 6× the work. Shipped: 74% against the 1.10 Hard.
 */
export const HARD_TUNING = {
  level: 36,
  conc: 1,
  /** Weight of the projected fight (`project`): both rows a few levels on. */
  future: 0.25,
  /** Levels each unit gains in that projection. */
  ahead: 1,
  /** 1: improve the chosen row's order by trying every swap (`climb`); 2: every shortlisted row's. */
  climb: 1,
  /** 1: choose upgrades (and where to land them) by fighting with each one (`hardUpgrade`). */
  augSim: 1,
  /** How much the static win-rate table still counts beside the simulated fight, per point. */
  augStatic: 1,
  /** 1: predict the player from real players' habits, and let real results nudge upgrades (`LEARNED`). */
  learn: 1,
  /**
   * 1: real results nudge upgrades too (`learnedEdge`), with `learn` on. Off
   * since 1.11.5: head to head it won 47.8% (1800 matches) to the prediction
   * alone's 49.1% (1000), and holder rates flatter what strong players take.
   */
  edge: 0,
};
/** Rows Hard tries in every formation, after scoring all of them in one. */
const HARD_SHORTLIST = 6;

/**
 * A row as it might stand a few rounds on: every unit `levels` levels higher,
 * merged with its own kind (a Knight with Squires). Fighting two projected
 * rows is how Hard tells a unit that grows (a Squire nearing knighthood, a
 * Berserker's Overflow, a Beacon's relay) from one that only fights well now:
 * the engine knows each unit's scaling and Mastery, so Hard needn't be told.
 */
function project(board: Board, side: Side, state: AugmentState, levels: number): Board {
  const b = cloneBoard(board);
  const ratio = mergeRatioFor(state);
  for (let n = 0; n < levels; n++) {
    for (let lane = 0; lane < b.lanes; lane++) {
      b.slots[side][lane].forEach((u, s) => {
        if (u) upgradeUnit(b, side, lane, s, u.key === "knight" ? "squire" : u.key, ratio);
      });
    }
  }
  return b;
}

/**
 * Hill-climb a row's order: try every swap of two units, keep any that scores
 * better, until a pass finds none (at most `passes`). The fixed formations
 * can't place a Beacon chain, a Sentinel in front of a big hitter, or a
 * Lancer behind a wall; the fight itself can.
 */
function climb(board: Board, side: Side, score: (b: Board) => number, passes = 2): { board: Board; score: number } {
  let best = board;
  let bestScore = score(board);
  for (let p = 0; p < passes; p++) {
    let improved = false;
    for (let lane = 0; lane < best.lanes; lane++) {
      const n = best.slots[side][lane].length;
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const row = best.slots[side][lane];
          if (!row[i] || !row[j]) continue;
          const b = cloneBoard(best);
          const r = b.slots[side][lane];
          [r[i], r[j]] = [r[j], r[i]];
          const s = score(b);
          if (s > bestScore + 1e-9) {
            [best, bestScore, improved] = [b, s, true];
          }
        }
      }
    }
    if (!improved) break;
  }
  return { board: best, score: bestScore };
}

/** A row's identity for de-duplicating Hard's candidates: its units as a multiset. */
const rowKey = (board: Board, side: Side) =>
  sideUnits(board, side)
    .map((u) => `${u.key}:${u.merges}:${u.baseAtk}:${u.baseMaxHp}`)
    .sort()
    .join(",");

/**
 * Every way Hard could add one card: the next empty slot, merged into any unit
 * that takes it, or, with a full row and nothing to merge into, replacing a
 * unit or leaving the pick unspent.
 */
function addOptions(board: Board, side: Side, card: string, state: AugmentState): Board[] {
  const key = cardKey(card);
  const ratio = mergeRatioFor(state);
  const out: Board[] = [];
  const spot = firstEmptySpot(board, side);
  if (spot) {
    const b = cloneBoard(board);
    place(b, side, spot.lane, spot.spot, makeUnit(key, side));
    addCardLevels(b, side, spot.lane, spot.spot, card, ratio);
    out.push(b);
  }
  const cap = mergeCapFor(board, side);
  let merged = false;
  for (let lane = 0; lane < board.lanes; lane++) {
    board.slots[side][lane].forEach((u, s) => {
      if (!u || !canAbsorb(u.key, u.merges, key, 1, cap)) return;
      const b = cloneBoard(board);
      if (upgradeUnit(b, side, lane, s, key, ratio)) {
        addCardLevels(b, side, lane, s, card, ratio);
        out.push(b);
        merged = true;
      }
    });
  }
  if (!spot && !merged) {
    out.push(board);
    for (let lane = 0; lane < board.lanes; lane++) {
      board.slots[side][lane].forEach((u, s) => {
        if (!u) return;
        const b = cloneBoard(board);
        if (!replaceUnit(b, side, lane, s, key)) return;
        addCardLevels(b, side, lane, s, card, ratio);
        out.push(b);
      });
    }
  }
  return out;
}

/**
 * What a row is worth beyond this round: every level counts (a replaced or
 * unspent pick is a level thrown away), and levels count for more stacked on
 * one unit, which reaches its Mastery and earns a slot sooner.
 */
function growthValue(board: Board, side: Side): number {
  const cap = levelCapOf(board);
  let v = 0;
  for (const u of sideUnits(board, side)) {
    const lv = Math.min(cap, u.merges + 1);
    v += HARD_TUNING.level * lv + (HARD_TUNING.conc * HARD_TUNING.level * lv * lv) / cap;
  }
  return v;
}

/**
 * Hard's fight score for a candidate row: the mean of fighting the scouted
 * row and the predicted one, plus `future` × the same fight projected
 * `ahead` levels on for both sides (`project`).
 */
function hardFight(
  side: Side,
  state: AugmentState,
  oppAug: AugmentState,
  scout: Board,
  predicted: Board,
): (row: Board) => number {
  const opp: Side = side === PLAYER ? ENEMY : PLAYER;
  const { future, ahead } = HARD_TUNING;
  const later = future ? project(predicted, opp, oppAug, ahead) : null;
  return (row) => {
    const now = (scoreRow(row, side, state, oppAug, scout) + scoreRow(row, side, state, oppAug, predicted)) / 2;
    return later ? now + future * scoreRow(project(row, side, state, ahead), side, state, oppAug, later) : now;
  };
}

/** The units a choose-a-unit upgrade could land on (none for any other upgrade). */
function targetsFor(id: string, board: Board, side: Side): (Unit | null)[] {
  const t = getAugment(id)?.target;
  if (!t) return [null];
  const units = sideUnits(board, side).filter((u) => t.can(u, board, side));
  return units.length ? units : [null];
}

/**
 * Hard's upgrade choice: take each card on a copy of the match (landing a
 * choose-a-unit upgrade on each unit it could), rearrange the row for it, and
 * fight it now and projected (`hardFight`), the opponent's upgrades as they
 * stood before this choice. The static table (`aiAugmentScore`) still counts,
 * `augStatic` per point: it carries what a fight can't show, such as pool
 * health, rerolls, and upgrades for units Hard has yet to field.
 */
function hardUpgrade(
  board: Board,
  side: Side,
  state: AugmentState,
  offer: AugmentDef[],
  oppAug: AugmentState,
): { def: AugmentDef; target: Unit | null } | null {
  const opp: Side = side === PLAYER ? ENEMY : PLAYER;
  const units = sideUnits(board, side);
  const startHp = startHpOf(board, side);
  const scout = cloneBoard(board);
  const predicted = cloneBoard(board);
  predictPicks(predicted, opp, oppAug);
  let best: { def: AugmentDef; target: Unit | null; score: number } | null = null;
  for (const def of offer) {
    const prior =
      HARD_TUNING.augStatic * (aiAugmentScore(def, units, board.hp[side], startHp) + (HARD_TUNING.learn && HARD_TUNING.edge ? learnedEdge(def.id) : 0));
    for (const target of targetsFor(def.id, board, side)) {
      const s = structuredClone(state);
      const b = cloneBoard(board);
      takeAugment(s, def.id, sideUnits(b, side), startHp);
      if (target) applyTarget(s, def.id, b, side, target.id);
      // Ascendant and the like reshape the row at the round's refresh.
      refreshForRound(b, side === PLAYER ? s : oppAug, side === PLAYER ? oppAug : s);
      const fightOf = hardFight(side, s, oppAug, scout, predicted);
      let fight = -Infinity;
      for (const formation of FORMATIONS) {
        const arranged = cloneBoard(b);
        arrange(arranged, side, formation);
        fight = Math.max(fight, fightOf(arranged));
      }
      const score = fight + prior;
      if (!best || score > best.score) best = { def, target, score };
    }
  }
  return best;
}

/**
 * Hard: every pair of offer cards, each added every way it can be (any merge
 * target, an empty slot, a replacement), in several formations; each row is
 * fought against the opponent's scouted row and a prediction of its picks,
 * and valued for growth as well as the fight. Rerolls (same allowance as the
 * player) when the best line still loses.
 */
/** The opponent's picks this round as Hard expects them, on a copy of its row. */
function predictPicks(board: Board, side: Side, state: AugmentState): void {
  if (HARD_TUNING.learn) humanCommit(board, side, state);
  else aiCommit(board, side, state, { difficulty: "normal" });
}

function hardCommit(
  board: Board,
  side: Side,
  state: AugmentState,
  oppAug: AugmentState,
  scout: Board,
  trace?: AiTrace,
): string[] {
  const opp: Side = side === PLAYER ? ENEMY : PLAYER;
  const predicted = cloneBoard(scout);
  predictPicks(predicted, opp, oppAug);
  const fightOf = hardFight(side, state, oppAug, scout, predicted);
  const search = (offer: string[]) => {
    // Every distinct row the picks can make, scored in the default formation;
    // the best few are then tried in every formation.
    const rows: { score: number; cand: Board; growth: number; picked: string[] }[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < offer.length; i++) {
      for (let j = 0; j < offer.length; j++) {
        if (i === j) continue;
        for (const first of addOptions(board, side, offer[i], state)) {
          for (const cand of addOptions(first, side, offer[j], state)) {
            const k = rowKey(cand, side);
            if (seen.has(k)) continue;
            seen.add(k);
            const picked = [first !== board ? offer[i] : null, cand !== first ? offer[j] : null].filter(
              (x): x is string => !!x,
            ).map(cardKey);
            const growth = growthValue(cand, side);
            const arranged = cloneBoard(cand);
            arrange(arranged, side, FORMATIONS[0]);
            rows.push({ score: fightOf(arranged) + growth, cand, growth, picked });
          }
        }
      }
    }
    rows.sort((a, b) => b.score - a.score);
    let best: { score: number; fight: number; board: Board; picked: string[]; growth: number } | null = null;
    for (const r of rows.slice(0, HARD_SHORTLIST)) {
      let mine: { fight: number; board: Board } | null = null;
      for (const formation of FORMATIONS) {
        const arranged = cloneBoard(r.cand);
        arrange(arranged, side, formation);
        const fight = fightOf(arranged);
        if (!mine || fight > mine.fight) mine = { fight, board: arranged };
      }
      // climb 2: every shortlisted row gets its best order before they're compared.
      if (HARD_TUNING.climb >= 2) {
        const c = climb(mine!.board, side, fightOf);
        mine = { fight: c.score, board: c.board };
      }
      const score = mine!.fight + r.growth;
      if (!best || score > best.score) best = { score, fight: mine!.fight, board: mine!.board, picked: r.picked, growth: r.growth };
    }
    return best;
  };
  let dealt = rollOffer(OFFER_COUNT, state);
  let best = search(dealt);
  let rerolls = 0;
  for (let left = unitRerollsFor(state); left > 0 && best && best.fight < 0; left--) {
    const offer = rollOffer(OFFER_COUNT, state);
    const next = search(offer);
    rerolls++;
    if (next && next.score > best.score) [best, dealt] = [next, offer];
  }
  if (trace) {
    Object.assign(trace, { o: dealt.map(cardKey), rr: rerolls, pred: rowTrace(predicted, opp) });
    if (best) trace.est = Math.round(best.fight);
  }
  if (!best) return [];
  if (HARD_TUNING.climb === 1) best = { ...best, board: climb(best.board, side, fightOf).board };
  board.slots[side] = best.board.slots[side];
  ensureDepth(board, best.board.depth);
  return best.picked;
}

/**
 * AI commit — takes PICK_COUNT *distinct* offers (each of the five is
 * single-use, as for the player). Fills the row with the best-valued units,
 * then prefers offers it can merge; finishes by sorting the row
 * highest-ATK-first.
 */
export function aiCommit(
  board: Board,
  side: Side,
  state?: AugmentState,
  opts: AiOptions = {},
): string[] {
  const difficulty = opts.difficulty ?? "normal";
  if (difficulty === "easy") return easyCommit(board, side, state, opts.trace, opts.picks);
  if (difficulty === "hard" && state && opts.oppAug) {
    return hardCommit(board, side, state, opts.oppAug, opts.scout ?? board, opts.trace);
  }
  let offer = rollOffer(OFFER_COUNT, state);
  // Same rerolls as the player: spend them on an offer that's useless to a full
  // row (nothing it can merge into).
  let rerolls = 0;
  for (let left = state ? unitRerollsFor(state) : UNIT_REROLLS; left > 0; left--) {
    const cap = mergeCapFor(board, side);
    const usable = offer.some((k) => sideUnits(board, side).some((u) => canAbsorb(u.key, u.merges, cardKey(k), 1, cap)));
    if (usable || firstEmptySpot(board, side)) break;
    offer = rollOffer(OFFER_COUNT, state);
    rerolls++;
  }
  if (opts.trace) Object.assign(opts.trace, { o: offer.map(cardKey), rr: rerolls });
  const available = offer.map((_, i) => i);
  const picked: string[] = [];
  while (picked.length < (opts.picks ?? PICK_COUNT) && available.length > 0) {
    // Units it could still merge into: same type, under the level cap.
    const cap = mergeCapFor(board, side);
    const mine = sideUnits(board, side);
    // A Squire's printed ATK (2) undersells it, so every AI values it as a
    // mid-tier pick; Squire augments only nudge that. (A big nudge made holding
    // one switch the AI to an all-in merge plan, which the sim then credited to
    // the augment rather than the play style.)
    const squireBuild =
      !!state && SQUIRE_AUGMENTS.some((id) => hasAugment(state, id));
    const fit = augmentFit(state);
    const lean = classLean(board, side);
    const value = (i: number) => {
      const key = cardKey(offer[i]);
      // Owning a type only matters once the row is full and picks merge.
      const owns = !firstEmptySpot(board, side) && mine.some((u) => canAbsorb(u.key, u.merges, key, 1, cap));
      // Survivors deal the round's damage, so a unit's health matters as well
      // as its attack — an attack-only score over-picked glass cannons.
      const base =
        key === "squire"
          ? SQUIRE_PICK_VALUE + (squireBuild ? NUDGE : 0)
          : (AI_UNIT_VALUE[key] ?? 5);
      return (
        (owns ? 100 : 0) +
        base +
        (cardLevel(offer[i]) - 1) * AI_CARD_LEVEL +
        (key === "squire" ? 0 : (fit.get(key) ?? 0)) +
        (lean && UNITS[key]?.archetype === lean ? SYNERGY_NUDGE : 0)
      );
    };
    available.sort((a, b) => value(b) - value(a));
    // Best-valued offer that can actually be used, so a full row doesn't waste picks.
    for (let n = 0; n < available.length; n++) {
      const card = offer[available[n]];
      if (deployToBack(board, side, card, state)) {
        picked.push(cardKey(card));
        available.splice(n, 1);
        break;
      }
      if (n === available.length - 1) available.length = 0;
    }
  }
  sortByAttack(board, side);
  return picked;
}

/** Gold Hard keeps back, for interest, once its opening is done (`hardKeep`). */
const HARD_GOLD_FLOOR = 6;
/** Hard spends freely through this round, and for as long as a starting slot is empty. */
const HARD_OPENING = 6;
/**
 * What Hard won't spend this round. Nothing is held back in the opening: the
 * floor is more than the first rounds earn, so Hard used to buy no units at
 * all in rounds 1-4 (every logged Hard match from 1.15.0 to 1.22.0).
 */
const hardKeep = (board: Board, side: Side, round: number) =>
  round <= HARD_OPENING || sideUnits(board, side).length < ECON.startSlots ? 0 : HARD_GOLD_FLOOR;
/** The CPU buys its first income upgrade by this round, or not at all: later it can't pay back. */
const AI_INCOME_BY = 6;

/**
 * The CPU's turn in a gold match: invest, then spend what's left on cards.
 * Easy just buys cards. From `pnpm economy`, where one income upgrade and a
 * filled row did well. Hard buys extra cards the Normal way first, since its
 * search takes two and arranges the row last. Both buy Luck (`AI_LUCK`).
 */
/** The CPU heals below this share of its starting health. */
const AI_HEAL_BELOW = 0.4;
/** Most gold level-ups the CPU buys a round. */
const AI_LEVEL_UPS = 3;
/** What each level past the first is worth in Normal's pick values (a unit type is 4-9). */
const AI_CARD_LEVEL = 4;
/** When the CPU buys Luck: from this round, one step a round, up to this much (the sim turns a side's off). */
export const AI_LUCK = { from: 3, max: 5 };
/** +1 incomes the CPU buys (the first by `AI_INCOME_BY`, each next 4 rounds later). */
const AI_INCOMES = 2;

// No bans: a ban takes a type out of the side's own offers, and the CPU
// banning its weakest unused types cost it ~7 points of win rate against the
// same CPU without (sim --eco, 2026-12-02): the 8 gold does more as training.

export function aiEconomyCommit(
  board: Board,
  side: Side,
  state: AugmentState,
  round: number,
  opts: AiOptions,
  /** The rarity of a bought upgrade this round (the round's own); absent, none is bought. */
  upgradeRarity?: Rarity,
): string[] {
  // Its commander's power first: a Resupply decides the cards it's dealt.
  aiUsePower(state, board, side, round);
  const e = econOf(state);
  const difficulty = opts.difficulty ?? "normal";
  const startHp = startHpOf(board, side);
  const sinks = difficulty !== "easy" && opts.sinks !== false;
  if (sinks) {
    // Low on health: heal first, it's what keeps the match going.
    while (board.hp[side] < startHp * AI_HEAL_BELOW) {
      const gain = buyHeal(e, board.hp[side], startHp);
      if (!gain) break;
      board.hp[side] += gain;
    }
  }
  if (difficulty !== "easy") {
    // Income: the first by round 6, a second by round 10 (each dearer).
    // Hard fields a few units first (income ate its whole opening).
    const income = incomeCost(e);
    const ready = difficulty !== "hard" || sideUnits(board, side).length >= 3;
    if (ready && e.incomes < AI_INCOMES && round <= AI_INCOME_BY + e.incomes * 4 && e.gold >= income) {
      e.gold -= income;
      e.incomes++;
    }
    // Luck: better cards for every round left, so early, but after its first units.
    const luck = luckCost(e);
    if (opts.luck !== false && luck !== null && ready && round >= AI_LUCK.from && luckOf(e) < AI_LUCK.max && e.gold >= luck) {
      e.gold -= luck;
      e.luck = luckOf(e) + 1;
    }
    // A slot whenever the row is full and it can pay (3, 5, 7, 9).
    const slot = slotCost(e);
    if (slot !== null && e.gold >= slot && !firstEmptySpot(board, side)) {
      e.gold -= slot;
      e.slots++;
      const mods = board.mods?.[side];
      if (mods) mods.capacity = (mods.capacity ?? ECON.startSlots) + 1;
    }
  }
  // Normal holds a card back on round 1, or it could never afford income.
  const keep = difficulty === "hard" ? hardKeep(board, side, round) : difficulty === "normal" && round === 1 ? ECON.unit : 0;
  // A maxed row only swaps cards in, so one card a round is plenty: the rest
  // of the gold goes on upgrades, bans and training below.
  const maxed = rowMaxed(board, side);
  const picks = Math.min(maxed ? 1 : OFFER_COUNT, affordable(e, e.gold - keep));
  let picked: string[];
  if (difficulty === "hard" && picks >= PICK_COUNT && opts.oppAug) {
    const extra = aiCommit(board, side, state, { difficulty: "normal", picks: picks - PICK_COUNT });
    picked = [...extra, ...aiCommit(board, side, state, opts)];
  } else {
    picked = aiCommit(board, side, state, { ...opts, difficulty: difficulty === "hard" ? "normal" : difficulty, picks });
  }
  for (let i = 0; i < picked.length; i++) payCard(e);
  // Star recruit: its levels land with a card, on whichever unit the card was.
  if (e.recruit && picked.length > 0) {
    const row = sideUnits(board, side);
    const u = row.find((x) => x.key === picked[picked.length - 1]) ?? row[0];
    if (u) levelUp(u, e.recruit, { state, board, side, id: "recruit" });
    e.recruit = 0;
  }
  if (sinks) aiSpendRest(board, side, state, round, opts, keep, upgradeRarity);
  return picked;
}

/** After cards: an extra upgrade, then gold level-ups with what's left above `keep`. */
function aiSpendRest(board: Board, side: Side, state: AugmentState, round: number, opts: AiOptions, keep: number, upgradeRarity?: Rarity): void {
  const e = econOf(state);
  if (upgradeRarity && board.rules?.upgrades !== false && canBuyUpgrade(e, round, upgradeRarity) && e.gold - upgradeCost(upgradeRarity) >= keep) {
    const took = aiTakeAugment(board, side, state, upgradeRarity, opts.difficulty, opts.oppAug, opts.trace, opts.allowed);
    if (took) {
      e.gold -= upgradeCost(upgradeRarity);
      e.upgradeAt = round;
    }
  }
  // Gold levels only for units merges can't grow (at the cap) or once the
  // row is maxed: below the cap a card's merge is the cheaper level.
  const cap = mergeCapFor(board, side);
  const maxed = rowMaxed(board, side);
  for (let i = 0; i < AI_LEVEL_UPS; i++) {
    const fighters = sideUnits(board, side)
      .filter((u) => UNITS[u.key]?.archetype !== "support" && (maxed || u.merges >= cap))
      .sort((a, b) => Math.max(1, b.baseAtk) * b.baseMaxHp - Math.max(1, a.baseAtk) * a.baseMaxHp);
    const u = fighters[0];
    if (!u) return;
    const lc = levelCost(u.merges, levelCapOf(board), e);
    if (e.gold - lc < keep) return;
    e.gold -= lc;
    levelUp(u, 1, { state, board, side, id: "gold" });
  }
}

/**
 * Static augment scores — holder win rates (%) from `pnpm sim --aug=random`
 * after the balance pass. Re-measure after balance changes. Unlisted scores 45.
 */
const AUGMENT_SCORE: Record<string, number> = {
  // 1.8.0, measured against the same rarity (`pnpm sim 12000 --aug=random`).
  "mirror-image": 60,
  apotheosis: 60,
  "golden-age": 59,
  commission: 59,
  "field-promotion": 58,
  bloodbond: 57,
  "mirror-shield": 56,
  juggernaut: 56,
  "drill-sergeant": 56,
  "heros-mark": 56,
  "blood-moon": 55,
  "opening-salvo": 54,
  "iron-skin": 54,
  "spiked-line": 54,
  phoenix: 53,
  "rear-guard": 52,
  whetstone: 51,
  "second-line": 51,
  "heroic-legion": 50,
  avalanche: 50,
  "vanguards-vow": 50,
  ironclad: 47,
  "golden-fleece": 42,
  "mantis-shrimp": 58,
  legion: 57,
  "mixed-formation": 56,
  champion: 49,
  bastion: 50,
  bloodthirst: 50,
  "war-chest": 50,
  unbreakable: 47,
  spearwall: 46,
  "knights-oath": 56,
  "squires-drill": 55,
  "early-knighthood": 54,
  "field-medic": 50,
  "first-strike": 44,
  bloodpact: 55,
  "last-stand": 54,
  "united-front": 54,
  overwhelm: 53,
  reinforcements: 53,
  "desperate-measures": 52,
  "steady-footing": 52,
  "battle-fury": 52,
  fusion: 51,
  cleave: 51,
  "sharpened-edge": 50,
  thorns: 50,
  "last-breath": 50,
  lifesteal: 50,
  "reinforced-plating": 49,
  "berserkers-rally": 49,
  "glass-cannon-pact": 49,
  "vanguards-edge": 49,
  momentum: 49,
  bounty: 48,
  executioner: 48,
  "precision-strikes": 48,
  veteran: 48,
  "tank-wall": 48,
  adrenaline: 48,
  "iron-will": 47,
  scout: 46,
  "shield-wall": 46,
  // Second wave (sim 2026-10-07, 20k matches, --aug=random). Tactician can't be
  // measured with random picks (a 4th card adds nothing), so it's a placeholder.
  "living-fortress": 56,
  "full-ranks": 53,
  sabotage: 51,
  "last-light": 50,
  holdout: 46,
  tactician: 48,
  // Sim 2026-10-13 (12k, --aug=random): 47%.
  ascendant: 47,
  // Third wave (sim 2026-10-14, 12k, --aug=random): 45-49%. The AI rarely fields
  // supports, so these under-read like the other unit upgrades.
  "long-reach": 49,
  fletching: 49,
  "broadhead-arrows": 48,
  "rain-of-arrows": 52,
  skewer: 48,
  "war-horn": 46,
  "banner-of-hope": 47,
  triage: 46,
  stimulant: 46,
  "thick-barrier": 45,
  aegis: 48,
  devotion: 47,
  blessing: 49,
  counterstrike: 47,
  choir: 48,
  // The gaps (2026-12-17), placed by `pnpm lab`. Training grounds, Compound
  // interest and Piggy bank need gold saved or spent on levels, which the CPU
  // barely does, so it leaves them.
  bargain: 56,
  "war-bonds": 56,
  "guild-charter": 52,
  "armed-escort": 51,
  underdog: 51,
  "wanted-poster": 50,
  "gilded-core": 50,
  "market-stall": 46,
  "armour-breaker": 47,
  "last-reserves": 48,
  feint: 46,
  "piggy-bank": 42,
  "training-grounds": 38,
  "compound-interest": 38,
};

/**
 * Rarity premium for the AI. Augments are balanced so a rare's holder win rate
 * sits near a common's, which left the AI's win-rate table indifferent to
 * rarity — it kept taking commons a point "better". Rarer picks are the point
 * of the later upgrade rounds, so it should reach for them.
 */
const RARITY_BONUS: Record<Rarity, number> = { silver: 0, gold: 6, prismatic: 12 };
/** A card scoring below this (plus its rarity's premium) gets rerolled. */
const AI_REROLL_BELOW = 52;
/** HP the AI keeps in reserve when an augment costs pool HP. */
const AI_HP_FLOOR = 70;

/**
 * How much the AI wants an augment given its row: the base win-rate score, the
 * rarity premium, and fit — unit-specific augments are worth more when it
 * fields those units and close to nothing when it fields none.
 */
/** Ascendant's AI fit: the champion's share of the row's power where it breaks even, and how much a share point moves the score. */
const ASCENDANT_SHARE = 0.35;
const ASCENDANT_SHARE_WEIGHT = 40;

export function aiAugmentScore(def: AugmentDef, units: Unit[] = [], ownHp = START_HP, startHp = START_HP): number {
  let score = (AUGMENT_SCORE[def.id] ?? 45) + RARITY_BONUS[rarityOf(def)];
  // An HP cost (Bloodpact) is only worth paying with health to spare: taken
  // low, it left the AI on 1 HP, one round from losing.
  const cost = hpCostOf(def, startHp);
  if (cost && ownHp - cost < AI_HP_FLOOR) score -= 100;
  // Ascendant throws away every unit but the champion, so it's only worth it
  // when the champion is a real fighter carrying a big share of the row.
  // Without this the AI took it whenever offered (it's an epic) and could be
  // left with a lone support unit.
  if (def.id === "ascendant" && units.length > 0) {
    const champ = championOf(units)!;
    if (UNITS[champ.key]?.archetype === "support") return score - 100;
    const share = fighterPower(champ) / units.reduce((sum, u) => sum + fighterPower(u), 0);
    score += Math.round((share - ASCENDANT_SHARE) * ASCENDANT_SHARE_WEIGHT);
  }
  const affects = unitsAffectedBy(def);
  const specific = affects.length > 0 && affects.length < Object.keys(UNITS).length;
  if (specific && units.length > 0) {
    const share = units.filter((u) => affects.includes(u.key)).length / units.length;
    score += share > 0 ? 4 + 8 * share : -15;
  }
  return score;
}

/** Highest-scoring augment for the AI. Options may be defs or bare ids. */
export function aiPickAugment<T extends { id: string } | string>(
  options: T[],
  units: Unit[] = [],
  ownHp = START_HP,
  startHp = START_HP,
): T | null {
  let best: T | null = null;
  let bestScore = -Infinity;
  for (const o of options) {
    const id = typeof o === "string" ? o : o.id;
    const def = typeof o === "string" ? null : (o as AugmentDef);
    const score = def ? aiAugmentScore(def, units, ownHp, startHp) : (AUGMENT_SCORE[id] ?? 45);
    if (score > bestScore) {
      best = o;
      bestScore = score;
    }
  }
  return best;
}

/**
 * The AI's whole upgrade turn, shared by the app and the sim: deal this
 * choice's cards (`rarity`, the same as the player's), reroll each poor fit
 * once (Hard holds out for a little more), take the best, apply its pool cost
 * and, for a choose-a-unit upgrade, land it (`aiTarget`). Returns the id taken.
 * Hard, given `oppAug` (the opponent's upgrades before this choice), chooses
 * the card and its target by fighting with each (`hardUpgrade`).
 */
export function aiTakeAugment(
  board: Board,
  side: Side,
  state: AugmentState,
  rarity: Rarity,
  difficulty: Difficulty = "normal",
  oppAug?: AugmentState,
  trace?: AiTrace,
  allowed?: ReadonlySet<string>,
): string | null {
  const units = sideUnits(board, side);
  const startHp = startHpOf(board, side);
  const ctx = { board, side, allowed };
  const offer = offerAugments(state, augmentOfferCount(state), rarity, ctx);
  if (difficulty !== "easy") {
    const bar = AI_REROLL_BELOW + RARITY_BONUS[rarity] + (difficulty === "hard" ? 4 : 0);
    const seen = offer.map((a) => a.id);
    offer.forEach((card, i) => {
      if (aiAugmentScore(card, units, board.hp[side], startHp) >= bar) return;
      const next = rerollAugment(state, card, seen, ctx);
      if (!next) return;
      offer[i] = next;
      seen.push(next.id);
    });
  }
  if (trace) trace.ao = offer.map((a) => a.id);
  const simmed = difficulty === "hard" && oppAug && HARD_TUNING.augSim ? hardUpgrade(board, side, state, offer, oppAug) : null;
  // Easy takes a card at random.
  const choice = simmed
    ? simmed.def
    : difficulty === "easy"
      ? offer[Math.floor(Math.random() * offer.length)]
      : aiPickAugment(offer, units, board.hp[side], startHp);
  if (!choice) return null;
  const cost = takeAugment(state, choice.id, units, startHp);
  if (cost) board.hp[side] = Math.max(1, board.hp[side] - cost);
  const target = simmed ? simmed.target : aiTarget(choice.id, board, side);
  if (target) applyTarget(state, choice.id, board, side, target.id);
  return choice.id;
}

/**
 * Online: charge `side`'s pool for upgrades it holds now but didn't before
 * (Bloodpact). The opponent pays on their own device as they take it; this is
 * the same charge on ours, made when their commit shows the new upgrade, or
 * the two devices would disagree about their health from then on.
 */
export function chargeNewUpgrades(board: Board, side: Side, before: string[], now: string[]): void {
  for (const id of now) {
    if (before.includes(id)) continue;
    const def = getAugment(id);
    const cost = def ? hpCostOf(def, startHpOf(board)) : 0;
    if (cost) board.hp[side] = Math.max(1, board.hp[side] - cost);
  }
}

/**
 * Refresh both sides for the coming round: recompute augment-modified stats and
 * heal survivors to full. Player augments only affect the player's units; the
 * enemy gets its own state.
 */
/**
 * How much the AI wants each unit as a fresh pick. Stats alone misjudge them
 * now that each has an ability (Evasion is worth far more than its health
 * suggests), so these are set from the "always take X" sim rather than derived.
 */
const AI_UNIT_VALUE: Record<string, number> = {
  herald: 5.4,
  lancer: 5.6,
  // New (2026-12-21); placed second in line by supportOrder.
  archer: 5.5,
  medic: 5.3,
  // New, not yet measured with the "always take X" sim; on a par with Medic.
  warden: 5.3,
  acolyte: 5.2,
  guard: 6,
  berserker: 5.8,
  bulwark: 5.5,
  skirmisher: 5.3,
  striker: 5.2,
};

/** What the AI treats a fresh Squire as worth, on the same scale as AI_UNIT_VALUE. */
const SQUIRE_PICK_VALUE = 5.6;
/**
 * Extra pick value for a Squire while holding a Squire upgrade. 1 had the AI's
 * Squire upgrades winning 63-65% (50-51% when picked at random); 0.5, with
 * SQUIRE_AUGMENT_WEIGHT 0.2, brings them to 55-58%.
 */
const NUDGE = 0.5;

/**
 * How much each unit type is worth extra to a side, given the augments it
 * holds: FIT_BONUS per held augment built around that type (Adrenaline for
 * Berserkers, Steady footing for Skirmishers). Augments that touch every unit,
 * or none, don't tilt picks. Without this the AI took unit-specific augments
 * and then never fielded the units, so they measured as dead cards.
 */
const FIT_BONUS = 1;
const ALL_TYPES = Object.keys(UNITS).length;
function augmentFit(state?: AugmentState): Map<string, number> {
  const fit = new Map<string, number>();
  if (!state) return fit;
  for (const id of state.active) {
    const def = getAugment(id);
    if (!def) continue;
    const affects = unitsAffectedBy(def);
    if (affects.length === 0 || affects.length >= ALL_TYPES) continue;
    for (const k of affects) fit.set(k, (fit.get(k) ?? 0) + FIT_BONUS);
  }
  return fit;
}

/**
 * Normal's pull toward a full-row synergy: once SYNERGY_LEAN_AT units share a
 * class, offers of that class score this much more (same idea as FIT_BONUS).
 * Hard needs no nudge: its search scores rows with the synergy applied.
 */
const SYNERGY_NUDGE = 1.5;
const SYNERGY_LEAN_AT = 3;
function classLean(board: Board, side: Side): Archetype | null {
  const counts = new Map<Archetype, number>();
  for (const u of sideUnits(board, side)) {
    const a = UNITS[u.key]?.archetype;
    if (a) counts.set(a, (counts.get(a) ?? 0) + 1);
  }
  let best: Archetype | null = null;
  let n = 0;
  for (const [a, k] of counts) if (k > n) [best, n] = [a, k];
  return n >= SYNERGY_LEAN_AT ? best : null;
}

/** Augments that make Squires worth starting (the AI leans in when it has one). */
const SQUIRE_AUGMENTS = ["squires-drill", "early-knighthood", "knights-oath"];

/** Merges a side's Squires need to be knighted. */
export function knightAt(state: AugmentState): number {
  return hasAugment(state, "early-knighthood") ? KNIGHT_AT - 1 : KNIGHT_AT;
}

/** Knight every Squire on `side` that has reached its merge threshold. */
function promoteSquires(board: Board, side: Side, state: AugmentState): void {
  const at = knightAt(state);
  for (const u of sideUnits(board, side)) {
    if (u.key === "squire" && u.merges >= at) promoteToKnight(u);
  }
}

export function refreshForRound(
  board: Board,
  playerAug: AugmentState,
  enemyAug: AugmentState,
): void {
  // Capacity is always explicit: once one side's Reinforcements grows the board,
  // `capacityOf`'s fallback (the board depth) would hand the other side the
  // extra slot too.
  // Knighting first: a Knight reaching the cap earns a slot like anyone.
  promoteSquires(board, PLAYER, playerAug);
  promoteSquires(board, ENEMY, enemyAug);
  // Earned slots (a unit at the level cap opened a slot) only for a pick-2
  // match saved before 2026-12-03: in a gold match every slot is bought.
  const earned = (side: Side) => {
    if (board.rules?.economy) return 0;
    const now = Math.min(MAX_EARNED_SLOTS, sideUnits(board, side).filter((u) => isMastered(u.merges, levelCapOf(board))).length);
    return Math.max(board.earnedSlots?.[side] ?? 0, now);
  };
  board.earnedSlots = { player: earned(PLAYER), enemy: earned(ENEMY) };
  const withCapacity = (state: AugmentState, side: Side) => {
    const mods = sideModsFor(state);
    // War chest and Golden fleece are shares of the starting health (they
    // faded to nothing in a 1000-health match as flat numbers).
    if (mods.bounty) mods.bounty = Math.round(mods.bounty * startHpOf(board));
    // Ascendant's single slot stays single.
    if (mods.uncapped) return { ...mods, capacity: mods.capacity ?? 1 };
    // In a gold match the row's size is what's been paid for.
    const base = board.rules?.economy ? econOf(state).slots : DEPTH;
    return {
      ...mods,
      capacity: (mods.capacity ?? base) + (board.earnedSlots![side] ?? 0),
      ...(state.commander === "drillmaster" ? { pastCap: DRILL_PAST_CAP } : {}),
      ...(powerOn(state, "gambler") ? { allIn: true } : {}),
    };
  };
  board.mods = { player: withCapacity(playerAug, PLAYER), enemy: withCapacity(enemyAug, ENEMY) };
  // Ascendant: the row is one unit. Taking it trims the row to its best unit
  // here, where every path (the app, the AI, the sim, online) passes.
  for (const side of [PLAYER, ENEMY]) if (board.mods[side]!.uncapped) keepChampion(board, side);
  // (Knighting, above, happens here because every merge path — offer, placed
  // unit, AI — is followed by a refresh: one place to check, so none can skip it.)
  ensureDepth(board, Math.max(board.mods.player!.capacity!, board.mods.enemy!.capacity!));
  const p = sideUnits(board, PLAYER);
  const e = sideUnits(board, ENEMY);
  const pCap = board.mods.player!.capacity!;
  const eCap = board.mods.enemy!.capacity!;
  const { startHp, synergies } = rulesOf(board);
  // Ambush (a Strategist's power) switches the other side's class bonus off.
  const pAmbushed = powerOn(enemyAug, "strategist");
  const eAmbushed = powerOn(playerAug, "strategist");
  const synFor = (units: Unit[], state: AugmentState, cap: number, ambushed: boolean) =>
    !synergies || ambushed ? null : state.forced ?? synergyOf(units, cap) ?? chaplainSanctuary(units, state);
  applyAugments(p, playerAug, board.hp.player, e.length, pCap, synFor(p, playerAug, pCap, pAmbushed), startHp, levelCapOf(board), pAmbushed);
  applyAugments(e, enemyAug, board.hp.enemy, p.length, eCap, synFor(e, enemyAug, eCap, eAmbushed), startHpOf(board, ENEMY), levelCapOf(board), eAmbushed);
  // Sabotage reaches across: each side's holds the other's front down. After
  // both sides are computed, since it acts on the opponent's finished stats.
  if (hasAugment(playerAug, "sabotage")) sabotage(e[0]);
  if (hasAugment(enemyAug, "sabotage")) sabotage(p[0]);
}

/** A Chaplain's row is a Sanctuary with 4 Support units. */
function chaplainSanctuary(units: Unit[], state: AugmentState): Archetype | null {
  if (state.commander !== "chaplain") return null;
  return units.filter((u) => UNITS[u.key]?.archetype === "support").length >= CHAPLAIN_SANCTUARY ? "support" : null;
}

/** How much a unit is worth fighting alone: attack times health, from its base stats. */
const fighterPower = (u: Unit) => Math.max(1, u.baseAtk) * u.baseMaxHp;

/**
 * Ascendant's champion: the strongest fighter (attack × health), front-most on
 * a tie. A support unit only when there's nothing else: every support ability
 * works from behind the front, so alone it does nothing. It used to be the
 * highest level, which could keep a levelled Acolyte with 1 attack.
 * Deterministic, so both devices of an online match agree.
 */
export function championOf(units: Unit[]): Unit | undefined {
  const fighters = units.filter((u) => UNITS[u.key]?.archetype !== "support");
  const pool = fighters.length > 0 ? fighters : units;
  return pool.reduce<Unit | undefined>((a, b) => (!a || fighterPower(b) > fighterPower(a) ? b : a), undefined);
}

/** Keep only `side`'s champion (`championOf`). */
export function keepChampion(board: Board, side: Side): void {
  const units = sideUnits(board, side);
  if (units.length <= 1) return;
  const best = championOf(units)!;
  for (let lane = 0; lane < board.lanes; lane++) {
    writeLane(board, side, lane, lane === 0 ? [best] : []);
  }
}

/** Sabotage's hit on one front unit, badged and itemised like any augment. */
function sabotage(front: Unit | undefined): void {
  if (!front) return;
  const cut = Math.min(SABOTAGE_ATK, front.atk);
  front.atk -= cut;
  if (!front.auras.includes("sabotage")) front.auras.push("sabotage");
  front.auraDetails = [...(front.auraDetails ?? []), { id: "sabotage", atk: -cut, hp: 0 }];
}
