// Upgrade check. Usage: pnpm upgrades
//
// Every offered upgrade gets a small scenario run through the real engine
// (refreshForRound, resolveRound, settleRound) and an assertion that it does
// what its description says. Not a balance test (that's `pnpm sim`): this is
// "does Banner of hope give the health it promises", one upgrade at a time.
// Also checks the level cap survives the round's board clone, and fails if
// an offered upgrade has no check here.

import { canMerge, capacityOf, cloneBoard, insertUnit, levelCapOf, mergeCapFor, makeUnit, mergeGain, occupants, sideUnits, upgradeUnit } from "../src/engine/board";
import { resolveRound } from "../src/engine/combat";
import { readFileSync } from "node:fs";
import { CHALLENGE_UPGRADES, CH_PICKS, POOL_UNITS, POOL_UPGRADES, dailyChallenge, foeOf, pastDays, startChallenge } from "../src/game/challenge";
import { KNIGHT_AT, OFFER_KEYS, UNITS, isMastered, synergyOf } from "../src/engine/units";
import { commandersOn, setCommanders, BANKER_PER, CAPTAIN, CHAPLAIN_ATTACK, CHAPLAIN_BONUS, CHAPLAIN_RELAY, COMMANDERS, DRILL_PAST_CAP, POWER_COOLDOWN, POWER_FROM, QUARTERMASTER_HAND, DOUBLE_TIME, dealCommanders, getCommander, powerReady, takeCommander, usePower } from "../src/game/commanders";
import { abilityText } from "../src/game/describe";
import type { UnitTraits, AttackEvent, BattleEvent, Board, BuffEvent, HealEvent, RoundResult, Side, Unit } from "../src/engine/types";
import {
  OFFERED_AUGMENTS,
  applyTarget,
  createAugmentState,
  getAugment,
  offerAugments,
  rarityOf,
  rerollAugment,
  rollRarity,
  mergeRatioFor,
  takeAugment,
  levelUp,
  transferGrant,
  type AugmentState,
  FEAST,
  upgradeText,
} from "../src/game/augments";
import {
  ENEMY,
  PLAYER,
  UNIT_REROLLS,
  augmentOfferCount,
  augmentRerollsFor,
  chargeNewUpgrades,
  knightAt,
  newBoard,
  aiEconomyCommit,
  aiTakeAugment,
  rulesOf,
  isAugmentRound,
  nextAugmentRound,
  refreshForRound,
  unitRerollsFor,
  type MatchRules,
  rollOffer,
} from "../src/game/match";
import { settleRound, settleTrade } from "../src/game/roundEnd";
import { addCardLevels } from "../src/game/match";
import { cardKey, cardLevel, cardStats } from "../src/game/cards";
import { ECON, LUCK_ODDS, MAX_LUCK, luckCost, affordable, cardPrice, payCard, earnRound, earnings, econOf, incomeCost, interestOf, levelCost, slotCost, sellValue, LEVY_CAP, TRADE_GOLD_CAP, merchantGold } from "../src/game/economy";
import { EVENTS, EVENT_BOOST, EVENT_GOLD, EVENT_PROMOTE, dealEvent, eventTaken, isEventRound, nextEventRound, takeEvent, type EventDeal } from "../src/game/events";
import { joinRows, mirrorBoard, mirrorFight } from "../src/game/hotseat";
import { BOSSES, FIGHTS, FOES, MAX_SCORE, REWARD_LEVELS, RUN_HP, SPOILS_CARDS, TIERS, canKeep, choicesFor, endFight, getFoe, isBoss, newRun, runScore, runXp, spoilsFor, startFight, takeSpoils, tiersOpen } from "../src/game/gauntlet";
import { BUCKLER_HP, PLUME, PURSE_GOLD, RELICS, WHETTED_ATK } from "../src/game/relics";
import { MIN_ROUNDS, RATING_MIN, START_RATING, cpuGhost, ghostPower, ghostRow, rated, standardRules } from "../src/game/ghost";
import { MAX_GHOST_CHARS } from "../src/online/ghosts";
import { qrMatrix } from "../src/ui/qr";
import { packCommit, unpackCommit } from "../src/online/room";
import { MAX_LEVEL as PROGRESSION_MAX, MAX_MATCH_XP, STARTER, TRACK, levelOf, matchXp, unlockedAt, xpToNext } from "../src/game/progression";

// --- Harness ---------------------------------------------------------------

const failures: string[] = [];
const covered = new Set<string>();
let checks = 0;

/** Record one assertion for `id` (an upgrade id, or a topic like "level-cap"). */
function check(id: string, what: string, ok: boolean, got?: unknown): void {
  covered.add(id);
  checks++;
  if (!ok) failures.push(`${id}: ${what}${got !== undefined ? ` (got ${JSON.stringify(got)})` : ""}`);
}

interface Spec {
  key: string;
  merges?: number;
  atk?: number;
  hp?: number;
}
type U = string | Spec;

function mk(u: U, side: Side): Unit {
  const s = typeof u === "string" ? { key: u } : u;
  const unit = makeUnit(s.key, side);
  if (s.merges) unit.merges = s.merges;
  if (s.atk !== undefined) unit.baseAtk = s.atk;
  if (s.hp !== undefined) unit.baseMaxHp = s.hp;
  return unit;
}

interface Setup {
  board: Board;
  p: Unit[];
  e: Unit[];
  pAug: AugmentState;
  eAug: AugmentState;
}

/**
 * A refreshed board: `mine` and `theirs` front-first, each side holding the
 * listed upgrades (taken through `takeAugment`, so onPick runs).
 */
function setup(
  mine: U[],
  theirs: U[],
  ups: string[] = [],
  opts: { enemyUps?: string[]; rules?: Partial<MatchRules>; hp?: number; aug?: Partial<AugmentState> } = {},
): Setup {
  const board = newBoard(opts.rules ?? {});
  if (opts.hp !== undefined) board.hp.player = opts.hp;
  // Every board is a gold board (4 slots to start): give each side the 5
  // slots these checks were written for, or as many as its row needs.
  const slots = { player: Math.max(5, mine.length), enemy: Math.max(5, theirs.length) };
  board.mods = { player: { capacity: slots.player }, enemy: { capacity: slots.enemy } };
  mine.forEach((u, i) => insertUnit(board, PLAYER, 0, i, mk(u, PLAYER)));
  theirs.forEach((u, i) => insertUnit(board, ENEMY, 0, i, mk(u, ENEMY)));
  const pAug = { ...createAugmentState(), ...opts.aug };
  const eAug = createAugmentState();
  econOf(pAug).slots = Math.max(econOf(pAug).slots, slots.player);
  econOf(eAug).slots = slots.enemy;
  for (const id of ups) takeAugment(pAug, id, occupants(board, PLAYER, 0));
  for (const id of opts.enemyUps ?? []) takeAugment(eAug, id, occupants(board, ENEMY, 0));
  refreshForRound(board, pAug, eAug);
  return { board, p: occupants(board, PLAYER, 0), e: occupants(board, ENEMY, 0), pAug, eAug };
}

/** A unit's stats with and without the upgrades, same row otherwise. */
function delta(mine: U[], theirs: U[], ups: string[], i: number, opts: Parameters<typeof setup>[3] = {}) {
  const a = setup(mine, theirs, [], opts).p[i];
  const b = setup(mine, theirs, ups, opts).p[i];
  return { atk: b.atk - a.atk, hp: b.maxHp - a.maxHp, unit: b, base: a };
}

const events = (r: RoundResult): BattleEvent[] => [...(r.opening ?? []), ...r.ticks.flatMap((t) => t.events)];
const attacks = (r: RoundResult) => events(r).filter((e): e is AttackEvent => e.type === "attack");
const buffs = (r: RoundResult) => events(r).filter((e): e is BuffEvent => e.type === "buff");
const heals = (r: RoundResult) => events(r).filter((e): e is HealEvent => e.type === "heal");

const base = (key: string) => UNITS[key];

// --- Archer's Volley (2026-12-21) --------------------------------------------
{
  const wall: U = { key: "guard", atk: 0, hp: 99 };
  const vol = (mine: U[], theirs: U[] = [wall]) => attacks(resolveRound(setup(mine, theirs).board)).filter((a) => a.tag === "volley");
  const second = vol([wall, "archer"]);
  check("archer", "second in line, it shoots the enemy front for 75% of its attack (3 → 2) each exchange", second.length > 3 && second.every((a) => a.damage === 2), second.slice(0, 3));
  check("archer", "leading the row, it doesn't shoot", vol(["archer", wall]).length === 0);
  check("archer", "third in line it doesn't shoot (not mastered)", vol([wall, wall, "archer"]).length === 0);
  check("archer", "mastered, it shoots from third", vol([wall, wall, { key: "archer", merges: 9 }]).length > 0);
  check("archer", "it shoots for its attack as it stands (8 → 6)", vol([wall, { key: "archer", atk: 8 }])[0]?.damage === 6);
  // Arrows don't spend or get stopped by a dodge.
  const dodge = attacks(resolveRound(setup([wall, "archer"], [{ key: "skirmisher", atk: 0, hp: 99 }]).board));
  check("archer", "Evasion doesn't stop an arrow", dodge.some((a) => a.tag === "volley" && a.damage > 0), dodge.slice(0, 4));
  // A Sentinel answers each arrow with Retaliate on the Archer.
  const sen = setup([wall, { key: "archer", atk: 8, hp: 99 }], [{ key: "sentinel", atk: 0, hp: 99, merges: 9 }]);
  const archerId = sen.p[1].id;
  const back = attacks(resolveRound(sen.board)).filter((a) => a.tag === "thorns" && a.target === archerId);
  check("archer", "Retaliate answers an arrow, on the Archer (6 → 3)", back.length > 0 && back[0].damage === 3, back.slice(0, 2));
  // Side-symmetric: a mirrored fight gives the same result from either side.
  const a = resolveRound(setup(["guard", "archer", "archer"], ["berserker", "archer", "medic"]).board);
  const b = resolveRound(setup(["berserker", "archer", "medic"], ["guard", "archer", "archer"]).board);
  check("archer", "mirrored rows give the mirrored result", (a.roundWinner === PLAYER) === (b.roundWinner === ENEMY) && a.board.hp.player === b.board.hp.enemy, [a.roundWinner, b.roundWinner]);
}

// --- The Archer's upgrades (2026-12-21) --------------------------------------
{
  const wall: U = { key: "guard", atk: 0, hp: 99 };
  const arrows = (mine: U[], theirs: U[], ups: string[]) => {
    const st = setup(mine, theirs, ups);
    return { st, a: attacks(resolveRound(st.board)).filter((x) => x.tag === "volley") };
  };
  // Fletching: 3 attack +1 = 4, at 100% → 4 an arrow.
  const f = arrows([wall, "archer"], [wall], ["fletching"]);
  check("fletching", "Archers +1 attack, Volley at 100% (3+1 → 4)", f.st.p[1].atk === 4 && f.a[0]?.damage === 4, f.a[0]);
  check("fletching", "other units untouched", f.st.p[0].atk === 0);
  // Broadhead: an armoured Knight-like target (armour 2) takes the arrow in full.
  const armoured: U = { key: "knight", atk: 0, hp: 99, merges: 9 };
  const plain = arrows([wall, { key: "archer", atk: 8 }], [armoured], []);
  const broad = arrows([wall, { key: "archer", atk: 8 }], [armoured], ["broadhead-arrows"]);
  check("broadhead-arrows", "arrows ignore 2 armour and Volley +50% (8: 6−2 → 10)", plain.a[0]?.damage === 4 && broad.a[0]?.damage === 10, [plain.a[0]?.damage, broad.a[0]?.damage]);
  const sh = setup([wall, { key: "archer", atk: 4 }], [wall], ["broadhead-arrows"]);
  sh.e[0].traits = { ...(sh.e[0].traits ?? {}), shield: 10 };
  const shot = attacks(resolveRound(sh.board)).find((x) => x.tag === "volley");
  check("broadhead-arrows", "an arrow takes two shield a point (5 → 10 shield)", shot?.shieldLeft === 0 && shot.damage === 0, shot);
  // Rain of arrows: 150% of 4 = 6 at the front, half of that (3) on the unit behind.
  const r = arrows([wall, { key: "archer", atk: 4 }], [wall, wall], ["rain-of-arrows"]);
  const first = r.a.slice(0, 2);
  check("rain-of-arrows", "Volley 150% (4 → 6) and the unit behind takes half (3)", first.length === 2 && first[0].damage === 6 && first[1].damage === 3 && first[1].target === r.st.e[1].id, first);
  const lone = arrows([wall, { key: "archer", atk: 4 }], [wall], ["rain-of-arrows"]);
  check("rain-of-arrows", "nobody behind the front: one arrow", lone.a.filter((x) => x.target !== lone.st.e[0].id).length === 0);
  const m1 = resolveRound(setup(["guard", "archer", "archer"], ["berserker", "archer", "medic"], ["rain-of-arrows"]).board);
  const m2 = resolveRound(setup(["berserker", "archer", "medic"], ["guard", "archer", "archer"], [], { enemyUps: ["rain-of-arrows"] }).board);
  check("rain-of-arrows", "mirrored rows give the mirrored result", m1.board.hp.player === m2.board.hp.enemy && m1.board.hp.enemy === m2.board.hp.player, [m1.roundWinner, m2.roundWinner]);
}

// --- Gold economy prices (2026-12-03) ---------------------------------------
{
  const e = { gold: 0, slots: ECON.startSlots, incomes: 0 };
  const slots: (number | null)[] = [];
  for (let n = ECON.startSlots; n <= ECON.maxSlots; n++) slots.push(slotCost({ ...e, slots: n }));
  check("economy", "slots 5-8 cost 3, 5, 7, 9; none past 8", slots.join() === "3,5,7,9,", slots);
  const income = [0, 1, 2, 3, 4].map((n) => incomeCost({ ...e, incomes: n }));
  check("economy", "income costs 5, 8, 12, 17, 23, no limit", income.join() === "5,8,12,17,23", income);
  check("economy", "a gold level costs 3 + the level (Lv1 4, Lv10 13)", levelCost(0) === 4 && levelCost(9) === 13);
  check("economy", "a card's merge is cheaper than a gold level", ECON.unit < levelCost(0));
  // The free card and Luck (2026-12-30).
  const poor = createAugmentState();
  const pe = econOf(poor);
  const can0 = affordable(pe);
  payCard(pe);
  const can1 = affordable(pe);
  earnRound(poor);
  check("economy", "with no gold, one card a round is still free, once", can0 === 1 && can1 === 0 && pe.gold === ECON.income && affordable(pe) === 1 + ECON.income / ECON.unit, [can0, can1, pe.gold]);
  check("luck", "every row of odds adds up to 100, and each step deals more levels", LUCK_ODDS.every((o) => o[0] + o[1] + o[2] === 100) && LUCK_ODDS.every((o, i) => !i || o[1] + 2 * o[2] > LUCK_ODDS[i - 1][1] + 2 * LUCK_ODDS[i - 1][2]) && ECON.luck.length === MAX_LUCK && luckCost({ ...e, luck: MAX_LUCK }) === null);
  const levels = (luck: number) => rollOffer(4000, { ...createAugmentState(), econ: { ...e, luck } }).map(cardLevel);
  check("luck", "none: every card is level 1", levels(0).every((l) => l === 1));
  const top = levels(MAX_LUCK);
  const share = (l: number) => (100 * top.filter((x) => x === l).length) / top.length;
  check("luck", "the most: cards come at the stated odds", LUCK_ODDS[MAX_LUCK].every((p, i) => Math.abs(share(i + 1) - p) < 4), [share(1), share(2), share(3)]);
  const lk = setup(["guard", { key: "guard", merges: 8 }], ["guard"]);
  addCardLevels(lk.board, PLAYER, 0, 0, "guard:3");
  addCardLevels(lk.board, PLAYER, 0, 1, "guard:3");
  const [l3, capped] = lk.board.slots.player[0];
  check("luck", "a level-3 card lands at level 3 with the stats it shows, and stops at the cap", cardKey("guard:3") === "guard" && l3!.merges === 2 && l3!.baseAtk === cardStats("guard:3").atk && l3!.baseMaxHp === cardStats("guard:3").hp && capped!.merges === 9, [l3!.merges, capped!.merges]);
  check("luck", "one card never sells for more than it cost", [0, 1, 2].every((m) => sellValue(m) <= ECON.unit), [0, 1, 2].map((m) => sellValue(m)));
  // Catch-up gold (2026-12-17): a lost round pays, but only from well behind.
  const pay = (mine: U[], theirs: U[], myHp: number) => {
    const m = setup(mine, theirs, [], { hp: myHp });
    econOf(m.pAug);
    econOf(m.eAug);
    const res = resolveRound(m.board);
    settleRound(res, ENEMY, m.eAug, m.board);
    settleRound(res, PLAYER, m.pAug, m.board);
    return { won: res.roundWinner === PLAYER, lead: res.lead, me: econOf(m.pAug), foe: econOf(m.eAug), aug: m.pAug };
  };
  const strong: U[] = [{ key: "berserker", atk: 8, hp: 99 }];
  const behind = pay(["guard"], strong, 150);
  check("economy", `a round lost while 30+ behind pays +${ECON.lossGold}, the winner nothing`, !behind.won && behind.me.lossBonus === ECON.lossGold && !behind.foe.lossBonus, [behind.lead, behind.me.lossBonus]);
  const even = pay(["guard"], strong, 200);
  check("economy", "a round lost from level health pays nothing", !even.won && (even.lead ?? 99) < 30 && even.me.lossBonus === 0, [even.lead, even.me.lossBonus]);
  const upset = pay(strong, ["guard"], 100);
  check("economy", "a round won pays nothing, however far behind", upset.won && upset.me.lossBonus === 0 && !upset.foe.lossBonus, [upset.lead, upset.me.lossBonus]);
  const goldBefore = behind.me.gold;
  const firstPay = (earnRound(behind.aug), econOf(behind.aug).gold - goldBefore);
  const goldMid = econOf(behind.aug).gold;
  const held = interestOf(goldMid);
  check("economy", "and only once", firstPay === ECON.income + ECON.lossGold && (earnRound(behind.aug), econOf(behind.aug).gold - goldMid) === ECON.income + held, firstPay);
  const big = { gold: 500, slots: 4, incomes: 0 };
  check("economy", "no limit on gold held", (earnRound({ ...createAugmentState(), econ: big }), big.gold) > 500, big.gold);
  // Gold levels go past the cap; merges don't.
  const s = setup([{ key: "striker", merges: 9 }], ["guard"]);
  const u = s.p[0];
  const given = levelUp(u, 1, { state: s.pAug, board: s.board, side: PLAYER, id: "gold" });
  check("economy", "a gold level takes a maxed unit past the cap", given === 1 && u.merges === 10, u.merges);
  check("economy", "but a card still can't merge into it", !upgradeUnit(s.board, PLAYER, 0, 0, "striker"));
}

// --- Level cap ---------------------------------------------------------------

for (const cap of [8, 10, 12, 15]) {
  const s = setup([{ key: "striker", merges: cap - 1 }, { key: "striker", merges: cap - 2 }], ["guard"], [], { rules: { levelCap: cap } });
  check("level-cap", `cap ${cap}: a unit at level ${cap} is mastered`, !!s.p[0].traits?.chargeEach);
  check("level-cap", `cap ${cap}: a unit at level ${cap - 1} isn't`, !s.p[1].traits?.chargeEach);
  // The board is cloned every round (the respawn snapshot, resolveRound).
  const next = cloneBoard(s.board);
  check("level-cap", `cap ${cap} survives cloneBoard`, levelCapOf(next) === cap, levelCapOf(next));
  check("level-cap", `cap ${cap} survives resolveRound`, levelCapOf(resolveRound(s.board).board) === cap);
  refreshForRound(next, s.pAug, s.eAug);
  const lead = occupants(next, PLAYER, 0)[0];
  check("level-cap", `cap ${cap}: still mastered next round`, !!lead.traits?.chargeEach);
  check("level-cap", `cap ${cap}: merge cap is ${cap - 1} merges`, !upgradeUnit(next, PLAYER, 0, 0, "striker"));
  // Gold matches buy every slot: reaching the cap earns none (2026-12-03).
  check("level-cap", `cap ${cap}: no earned slot at the cap`, !next.earnedSlots?.player && occupants(next, PLAYER, 0).length === 2 && next.mods?.player?.capacity === s.pAug.econ?.slots, [next.earnedSlots, next.mods?.player?.capacity]);
}
{
  const s = setup([{ key: "guard", merges: 9 }], ["guard"], [], { rules: { levelCap: 15 } });
  check("level-cap", "cap 15: level 10 isn't mastered", !isMastered(s.p[0].merges, levelCapOf(s.board)) && s.p[0].traits?.deathBuff?.target === "behind");
}

// --- Class-targeted ----------------------------------------------------------

{
  const row = ["guard", "bulwark", "striker"];
  const g = delta(row, ["guard"], ["reinforced-plating"], 0);
  const b = delta(row, ["guard"], ["reinforced-plating"], 1);
  const s = delta(row, ["guard"], ["reinforced-plating"], 2);
  check("reinforced-plating", "+3 health to Guards and Bulwarks only", g.hp === 3 && b.hp === 3 && s.hp === 0, [g.hp, b.hp, s.hp]);
}
{
  const row = ["striker", "berserker", "guard"];
  const d = [0, 1, 2].map((i) => delta(row, ["guard"], ["sharpened-edge"], i).atk);
  check("sharpened-edge", "+2 attack to Strikers and Berserkers only", d.join() === "2,2,0", d);
  const h = [0, 1, 2].map((i) => delta(row, ["guard"], ["sharpened-edge"], i).hp);
  check("sharpened-edge", "and +1 health", h.join() === "1,1,0", h);
}
{
  const row = ["berserker", "striker"];
  const d = [0, 1].map((i) => delta(row, ["guard"], ["adrenaline"], i).atk);
  check("adrenaline", "+3 attack to Berserkers only", d.join() === "3,0", d);
  const h = [0, 1].map((i) => delta(row, ["guard"], ["adrenaline"], i).hp);
  check("adrenaline", "and +2 health", h.join() === "2,0", h);
}
{
  const b = delta(["bulwark", "guard"], ["guard"], ["iron-will"], 0);
  const g = delta(["bulwark", "guard"], ["guard"], ["iron-will"], 1);
  check("iron-will", "+1/+4 to Bulwarks only", b.atk === 1 && b.hp === 4 && g.atk === 0 && g.hp === 0, [b.atk, b.hp, g.atk, g.hp]);
}
{
  const s = delta(["striker", "berserker"], ["guard"], ["precision-strikes"], 0);
  const b = delta(["striker", "berserker"], ["guard"], ["precision-strikes"], 1);
  check("precision-strikes", "+2/+3 to Strikers only", s.atk === 2 && s.hp === 3 && b.atk === 0, [s.atk, s.hp, b.atk]);
}

// --- Global ------------------------------------------------------------------

{
  const row = ["guard", "medic", "beacon"];
  const d = [0, 1, 2].map((i) => delta(row, ["guard"], ["battle-fury"], i).atk);
  check("battle-fury", "+1 attack to every unit", d.join() === "1,1,1", d);
}
{
  const s = setup(["guard", "striker"], ["guard"], ["last-stand"]);
  check("last-stand", "the front unit gains +5 health", s.p[0].maxHp === base("guard").maxHp + 5 && s.p[1].maxHp === base("striker").maxHp, [s.p[0].maxHp, s.p[1].maxHp]);
  const next = cloneBoard(s.board);
  refreshForRound(next, s.pAug, s.eAug);
  check("last-stand", "permanently (still there next round)", occupants(next, PLAYER, 0)[0].maxHp === base("guard").maxHp + 5);
  transferGrant(s.pAug, s.p[0].id, s.p[1].id);
  refreshForRound(s.board, s.pAug, s.eAug);
  check("last-stand", "a merge carries it to the unit merged into", s.p[1].maxHp === base("striker").maxHp + 5);
}
{
  const d = delta(["guard"], ["guard"], ["momentum"], 0, { aug: { momentum: 7 } });
  check("momentum", "+1 attack per 3 rounds won (7 wins: +2)", d.atk === 2, d.atk);
  const s = setup([{ key: "berserker", atk: 50, hp: 999 }], ["guard"], ["momentum"]);
  const r = resolveRound(s.board);
  settleRound(r, PLAYER, s.pAug, s.board);
  check("momentum", "a round won counts", r.roundWinner === PLAYER && s.pAug.momentum === 1, s.pAug.momentum);
}
{
  const at = (hp: number) => delta(["guard"], ["guard"], ["desperate-measures"], 0, { hp }).atk;
  const got = [200, 161, 160, 120, 80, 40, 1].map(at);
  check("desperate-measures", "+1 attack per fifth of the starting HP lost, up to +4", got.join() === "0,0,1,2,3,4,4", got);
  const big = delta(["guard"], ["guard"], ["desperate-measures"], 0, { hp: 180, rules: { startHp: 300 } });
  check("desperate-measures", "fifths of a custom starting HP (180 of 300: +2)", big.atk === 2, big.atk);
}
{
  const d4 = delta(["guard", "guard", "guard", "guard"], ["guard"], ["united-front"], 3);
  const d5 = delta(["guard", "guard", "guard", "guard", "guard"], ["guard"], ["united-front"], 0);
  check("united-front", "+1/+1 per 4 units (4 and 5: +1/+1)", d4.hp === 1 && d5.hp === 1 && d4.atk === 1 && d5.atk === 1, [d4.atk, d4.hp, d5.atk, d5.hp]);
}
{
  const d = delta(["guard"], ["guard"], ["overwhelm"], 0, { aug: { kills: 6 } });
  check("overwhelm", "+1 attack per 2 kills last round (6: +3)", d.atk === 3, d.atk);
  const s = setup([{ key: "berserker", atk: 99, hp: 999 }], ["guard", "guard", "guard"], ["overwhelm"]);
  const r = resolveRound(s.board);
  settleRound(r, PLAYER, s.pAug, s.board);
  check("overwhelm", "kills are counted at round end", s.pAug.kills === 3, s.pAug.kills);
}
{
  const st = createAugmentState();
  const cost = takeAugment(st, "bloodpact", [], 200);
  const cost300 = takeAugment(createAugmentState(), "bloodpact", [], 300);
  check("bloodpact", "costs 25% of the starting HP", cost === 50 && cost300 === 75, [cost, cost300]);
  const d = [0, 1].map((i) => delta(["guard", "medic"], ["guard"], ["bloodpact"], i).atk);
  check("bloodpact", "+2 attack to every unit", d.join() === "2,2", d);
  // Online: the opponent's device charges it too when their commit shows it.
  const b = newBoard();
  chargeNewUpgrades(b, ENEMY, [], ["bloodpact"]);
  chargeNewUpgrades(b, ENEMY, ["bloodpact"], ["bloodpact"]);
  check("bloodpact", "online: charged once on the other device", b.hp.enemy === 150, b.hp.enemy);
}

// --- Synergy -----------------------------------------------------------------

{
  const f = delta(["guard", "striker"], ["guard"], ["vanguards-edge"], 0);
  const b = delta(["guard", "striker"], ["guard"], ["vanguards-edge"], 1);
  check("vanguards-edge", "+2/+2 to the front unit only", f.atk === 2 && f.hp === 2 && b.atk === 0 && b.hp === 0, [f, b].map((x) => [x.atk, x.hp]));
}
{
  const five = delta(["guard", "striker", "medic", "bulwark", "lancer"], ["guard"], ["mixed-formation"], 4);
  const four = delta(["guard", "striker", "medic", "bulwark", "guard"], ["guard"], ["mixed-formation"], 0);
  check("mixed-formation", "+2/+2 with 5 unit types, nothing with 4", five.atk === 2 && five.hp === 2 && four.atk === 0, [five.atk, five.hp, four.atk]);
}
{
  const d3 = delta(["guard"], ["guard"], ["berserkers-rally"], 0, { aug: { rally: 3 } });
  const d99 = delta(["guard"], ["guard"], ["berserkers-rally"], 0, { aug: { rally: 99 } });
  check("berserkers-rally", "+1 attack per 3 Berserker deaths, up to +2", d3.atk === 1 && d99.atk === 2, [d3.atk, d99.atk]);
  const s = setup(["berserker", "berserker"], [{ key: "bulwark", atk: 99, hp: 99 }], ["berserkers-rally"]);
  const r = resolveRound(s.board);
  settleRound(r, PLAYER, s.pAug, s.board);
  check("berserkers-rally", "Berserker deaths are counted", s.pAug.rally === 2, s.pAug.rally);
}
{
  const s = setup(["striker", "striker", "berserker", "guard"], ["guard"], ["twin-fangs"]);
  const d = s.p.map((u, i) => u.atk - setup(["striker", "striker", "berserker", "guard"], ["guard"]).p[i].atk);
  check("twin-fangs", "+1 attack per other Striker/Berserker (3 of them: +2 each, Guard 0)", d.join() === "2,2,2,0", d);
  const h = s.p.map((u, i) => u.maxHp - setup(["striker", "striker", "berserker", "guard"], ["guard"]).p[i].maxHp);
  check("twin-fangs", "and +2 health per other", h.join() === "4,4,4,0", h);
  const five = delta(["striker", "striker", "berserker", "berserker", "striker"], ["guard"], ["twin-fangs"], 0);
  check("twin-fangs", "up to +3", five.atk === 3, five.atk);
  const one = delta(["striker", "guard"], ["guard"], ["twin-fangs"], 0);
  check("twin-fangs", "nothing for a lone one", one.atk === 0, one.atk);
}

// --- Combat keywords ---------------------------------------------------------

{
  // Both would kill each other in one exchange; with First strike only ours swings.
  const s = setup([{ key: "striker", atk: 20, hp: 5 }], [{ key: "guard", atk: 20, hp: 5 }], ["first-strike"]);
  const r = resolveRound(s.board);
  const first = attacks(r)[0];
  const back = attacks(r).filter((a) => a.attacker === s.e[0].id);
  check("first-strike", "the Striker's blow lands first and kills before one comes back", first?.tag === "first-strike" && back.length === 0 && r.roundWinner === PLAYER, attacks(r));
  const late = setup(["guard", { key: "striker", atk: 20, hp: 5 }], [{ key: "guard", atk: 99, hp: 1 }, { key: "guard", atk: 20, hp: 5 }], ["first-strike"]);
  const r2 = resolveRound(late.board);
  const strikerFirst = attacks(r2).find((a) => a.attacker === late.p[1].id);
  check("first-strike", "also when it steps up later", strikerFirst?.tag === "first-strike", strikerFirst);
}
{
  const run = (ups: string[]) => {
    const s = setup([{ key: "berserker", atk: 30 }], [{ key: "guard", atk: 0, hp: 4 }, { key: "bulwark", atk: 0, hp: 99 }], ups);
    return attacks(resolveRound(s.board)).find((a) => a.tag === "cleave");
  };
  const plain = run([]);
  const full = run(["cleave"]);
  check("cleave", "Overflow carries in full (27, the +1 attack included), not halved and capped", full?.damage === 27 && (plain?.damage ?? 0) < 26, [plain?.damage, full?.damage]);
}
{
  const s = setup(["guard", "bulwark"], [{ key: "striker", hp: 99 }], ["thorns"]);
  check("thorns", "Guards and Bulwarks get thorns 2", s.p[0].traits?.thorns === 2 && s.p[1].traits?.thorns === 2);
  const t = attacks(resolveRound(s.board)).find((a) => a.tag === "thorns" && a.attacker === s.p[0].id);
  check("thorns", "a hit on the Guard sends 2 back", t?.damage === 2, t);
}
{
  const s = setup(["skirmisher"], [{ key: "bulwark", hp: 99 }], ["lifesteal"]);
  check("lifesteal", "Skirmishers heal all the damage they deal", s.p[0].traits?.lifesteal === 1);
  const r = resolveRound(s.board);
  const h = heals(r).find((e) => e.unit === s.p[0].id);
  const lost = attacks(r).find((a) => a.target === s.p[0].id && a.damage > 0)?.damage;
  check("lifesteal", "and it happens in combat (what it lost, back)", !!h && h.amount === lost, [h?.amount, lost]);
}
{
  // Grievous wounds (feedback 2026-10-30: a counter to healing): a unit our
  // blows damage heals half as much this round, Mend and lifesteal alike.
  const healedOn = (r: RoundResult, id: string) => heals(r).filter((e) => e.unit === id).reduce((n, e) => n + e.amount, 0);
  const plain = setup([{ key: "guard", hp: 99 }], [{ key: "skirmisher", hp: 99 }], [], { enemyUps: ["lifesteal"] });
  const cut = setup([{ key: "guard", hp: 99 }], [{ key: "skirmisher", hp: 99 }], ["grievous-wounds"], { enemyUps: ["lifesteal"] });
  check("grievous-wounds", "every unit's blows wound (50%)", cut.p[0].traits?.wound === 50);
  const a = healedOn(resolveRound(plain.board), plain.e[0].id);
  const rb = resolveRound(cut.board);
  const b = healedOn(rb, cut.e[0].id);
  check("grievous-wounds", "a wounded Skirmisher's lifesteal heals about half", a > 0 && b > 0 && b < a && heals(rb).some((e) => e.unit === cut.e[0].id && (e.cut ?? 0) > 0), [a, b]);
  const mendPlain = setup([{ key: "striker", hp: 99 }], [{ key: "guard", hp: 99 }, "medic"]);
  const mendCut = setup([{ key: "striker", hp: 99 }], [{ key: "guard", hp: 99 }, "medic"], ["grievous-wounds"]);
  const m0 = healedOn(resolveRound(mendPlain.board), mendPlain.e[0].id);
  const m1 = healedOn(resolveRound(mendCut.board), mendCut.e[0].id);
  check("grievous-wounds", "a wounded unit gets less from a Medic's Mend", m0 > 0 && m1 < m0, [m0, m1]);
  // Reflected blows don't wound: our Thorns hitting their lifesteal Skirmisher leaves its healing whole.
  const thornsOnly = setup([{ key: "guard", hp: 99, atk: 0 }], [{ key: "skirmisher", hp: 99 }], ["grievous-wounds"], { enemyUps: ["lifesteal"] });
  thornsOnly.p[0].atk = 0;
  thornsOnly.p[0].traits = { ...thornsOnly.p[0].traits, thorns: 3 };
  const rt = resolveRound(thornsOnly.board);
  check("grievous-wounds", "reflected blows (Thorns) don't wound", !heals(rt).some((e) => (e.cut ?? 0) > 0));
}
{
  // Feedback 2026-10-30: lifesteal mustn't heal off damage a shield soaked.
  const s = setup(["skirmisher"], [{ key: "bulwark", hp: 99 }], ["lifesteal"]);
  s.e[0].traits = { ...s.e[0].traits, shield: 999 };
  const r = resolveRound(s.board);
  const healed = heals(r).filter((e) => e.unit === s.p[0].id).reduce((n, e) => n + e.amount, 0);
  check("lifesteal", "no heal from blows a shield soaks", healed === 0, healed);
}
{
  const s = setup(["guard", "bulwark", "guard", "striker"], ["guard"], ["shield-wall"]);
  check("shield-wall", "front takes 1 less, +1 per Guard/Bulwark behind (3)", s.p[0].traits?.damageReduction === 3 && !s.p[1].traits?.damageReduction, s.p.map((u) => u.traits?.damageReduction));
}
{
  // Guard 3 attack into a 14-health Bulwark: 14, 11, 8, then 5 is below half.
  const s = setup(["guard"], [{ key: "bulwark", atk: 0, hp: 14 }], ["executioner"]);
  const ex = attacks(resolveRound(s.board)).find((a) => a.attacker === s.p[0].id && a.tag === "executioner");
  check("executioner", "+4 damage against a target below half health", ex?.damage === base("guard").atk + 4, ex);
}
{
  const s = setup(["guard", "striker"], [{ key: "guard", atk: 6, hp: 99 }], ["unbreakable"]);
  const hit = attacks(resolveRound(s.board)).find((a) => a.target === s.p[0].id);
  check("unbreakable", "every unit takes 1 less per hit", hit?.damage === 5, hit);
  const k = setup([{ key: "knight", merges: KNIGHT_AT }], ["guard"], ["unbreakable", "bastion"]);
  check("unbreakable", "doesn't add to armour a unit already has (Knight + Bastion = 2)", k.p[0].traits?.damageReduction === 2 && k.p[0].traits?.minArmour === 1);
}
{
  const s = setup(["guard", "bulwark", { key: "knight", merges: KNIGHT_AT }, "sentinel", "striker"], ["guard"], ["bastion"]);
  const dr = s.p.map((u, i) => (u.traits?.damageReduction ?? 0) - (setup(["guard", "bulwark", { key: "knight", merges: KNIGHT_AT }, "sentinel", "striker"], ["guard"]).p[i].traits?.damageReduction ?? 0));
  check("bastion", "Guards, Bulwarks, Knights and Sentinels take 1 less", dr.join() === "1,1,1,1,0", dr);
}
{
  const s = setup(["striker", "berserker", "skirmisher"], ["guard"], ["bloodthirst"]);
  check("bloodthirst", "Strikers and Berserkers heal half the damage they deal", s.p[0].traits?.lifesteal === 0.5 && s.p[1].traits?.lifesteal === 0.5 && !s.p[2].traits?.lifesteal);
}
{
  const s = setup(["guard", "striker"], [{ key: "striker", atk: 6, hp: 99 }], ["spearwall"]);
  check("spearwall", "front reflects 3 and takes 1 less; not the second", s.p[0].traits?.thorns === 3 && s.p[0].traits?.damageReduction === 1 && !s.p[1].traits?.thorns);
}
{
  const s = setup(["guard", { key: "guard", hp: 2 }], [{ key: "bulwark", atk: 4, hp: 99 }], ["holdout"]);
  const r = resolveRound(s.board);
  const shared = attacks(r).filter((a) => a.target === s.p[0].id && !a.tag);
  const alone = attacks(r).filter((a) => a.target === s.p[1].id && !a.tag);
  check("holdout", "the last unit standing takes 2 less per hit", shared[0]?.damage === 4 && alone.at(-1)?.damage === 2, [shared[0]?.damage, alone.at(-1)?.damage]);
}
{
  const s = setup(["guard", "striker", "medic"], [{ key: "bulwark", atk: 99, hp: 999 }], ["last-light"]);
  const ll = buffs(resolveRound(s.board)).filter((b) => b.label === "Last light");
  check("last-light", "the last unit gets +2 attack per fallen ally", ll.reduce((n, b) => n + b.atk, 0) === 4 && ll.every((b) => b.unit === s.p[2].id), ll);
}
{
  const f = setup(["guard", "striker", "medic"], ["guard"], ["phalanx"]);
  check("phalanx", "first two units take 1 less, the third doesn't", f.p[0].traits?.damageReduction === 1 && f.p[1].traits?.damageReduction === 1 && !f.p[2].traits?.damageReduction);
}
{
  const s = setup(["guard", "medic"], ["guard"], ["undying"]);
  check("undying", "the back unit endures, the front doesn't", !!s.p[1].traits?.endure && !s.p[0].traits?.endure);
  const solo = setup([{ key: "guard", hp: 5 }], [{ key: "striker", atk: 50, hp: 999 }], ["undying"]);
  const r = resolveRound(solo.board);
  const blows = attacks(r).filter((a) => a.target === solo.p[0].id);
  check("undying", "survives the first lethal blow on 1, not the second", blows[0]?.damage === 4 && blows.length === 2, blows.map((b) => b.damage));
}
{
  const s = setup([{ key: "guard", hp: 25 }, { key: "medic", hp: 6 }], ["guard"], ["iron-curtain"]);
  check("iron-curtain", "shield of a tenth of health, at least 2", s.p[0].traits?.shield === 3 && s.p[1].traits?.shield === 2, [s.p[0].traits?.shield, s.p[1].traits?.shield]);
}

// --- Squire line -------------------------------------------------------------

{
  const sq = delta(["squire", { key: "knight", merges: KNIGHT_AT }], ["guard"], ["squires-drill"], 0);
  const kn = delta(["squire", { key: "knight", merges: KNIGHT_AT }], ["guard"], ["squires-drill"], 1);
  check("squires-drill", "+2 health to Squires, +1/+2 to Knights", sq.hp === 2 && sq.atk === 0 && kn.atk === 1 && kn.hp === 2, [sq.hp, kn.atk, kn.hp]);
}
{
  const st = createAugmentState();
  takeAugment(st, "early-knighthood", []);
  check("early-knighthood", "knighted one level earlier", knightAt(st) === KNIGHT_AT - 1, knightAt(st));
  const s = setup([{ key: "squire", merges: KNIGHT_AT - 1 }], ["guard"], ["early-knighthood"]);
  const plain = setup([{ key: "squire", merges: KNIGHT_AT - 1 }], ["guard"]);
  check("early-knighthood", "a Squire at the new level becomes a Knight", s.p[0].key === "knight" && plain.p[0].key === "squire");
  const k = delta([{ key: "knight", merges: KNIGHT_AT }, "guard"], ["guard"], ["early-knighthood"], 0);
  const g = delta([{ key: "knight", merges: KNIGHT_AT }, "guard"], ["guard"], ["early-knighthood"], 1);
  check("early-knighthood", "Knights +1/+2, others nothing", k.atk === 1 && k.hp === 2 && g.atk === 0 && g.hp === 0, [k.atk, k.hp, g.atk]);
}
{
  const s = setup([{ key: "knight", merges: KNIGHT_AT }, "guard", "medic"], ["guard"], ["knights-oath"]);
  const d = s.p.map((u, i) => u.atk - setup([{ key: "knight", merges: KNIGHT_AT }, "guard", "medic"], ["guard"]).p[i].atk);
  const none = delta(["guard", "medic"], ["guard"], ["knights-oath"], 0);
  check("knights-oath", "with a Knight, every other unit +1 attack; without, nothing", d.join() === "0,1,1" && none.atk === 0, [d, none.atk]);
  const h = s.p.map((u, i) => u.maxHp - setup([{ key: "knight", merges: KNIGHT_AT }, "guard", "medic"], ["guard"]).p[i].maxHp);
  check("knights-oath", "and +2 health", h.join() === "0,2,2", h);
}

// --- Epics -------------------------------------------------------------------

{
  const row = ["striker", "guard", "medic", "sentinel", "berserker"];
  const d = row.map((_, i) => delta(row, ["guard"], ["legion"], i));
  check("legion", "+2 attack to every unit, whatever its class", d.every((x) => x.atk === 2 && x.hp === 0), d.map((x) => [x.atk, x.hp]));
}
{
  const f = delta(["guard", "striker"], ["guard"], ["champion"], 0);
  const b = delta(["guard", "striker"], ["guard"], ["champion"], 1);
  check("champion", "+3/+5 to the front unit only", f.atk === 3 && f.hp === 5 && b.atk === 0, [f.atk, f.hp, b.atk]);
}
{
  const row: U[] = [{ key: "guard", merges: 2 }, { key: "striker", merges: 4 }, { key: "medic", merges: 4 }];
  const d = row.map((_, i) => delta(row, ["guard"], ["colossus"], i));
  check("colossus", "+3/+6 to the highest level, front-most on a tie", d[1].atk === 3 && d[1].hp === 6 && d[0].atk + d[2].atk === 0, d.map((x) => [x.atk, x.hp]));
}
{
  const ids = (n: number) => ["warlord", ...OFFERED_AUGMENTS.filter((a) => !a.effect && !a.traits && !a.mods && !a.hpCostShare && a.id !== "warlord").map((a) => a.id)].slice(0, n);
  const at = (n: number) => delta(["guard"], ["guard"], ids(n), 0).atk;
  check("warlord", "+1 attack per 4 upgrades held, up to +2", at(3) === 0 && at(4) === 1 && at(8) === 2 && at(12) === 2, [at(3), at(4), at(8), at(12)]);
}
{
  const s = setup(["guard"], [{ key: "striker", atk: 9 }], ["sabotage"]);
  const plain = setup(["guard"], [{ key: "striker", atk: 9 }]);
  check("sabotage", "the enemy front loses 6 attack", plain.e[0].atk - s.e[0].atk === 6, [plain.e[0].atk, s.e[0].atk]);
  const weak = setup(["guard"], [{ key: "medic", atk: 1 }], ["sabotage"]);
  check("sabotage", "never below 0", weak.e[0].atk === 0, weak.e[0].atk);
}
{
  const s = setup([{ key: "bulwark", atk: 0, hp: 1 }, "guard"], [{ key: "berserker", atk: 99, hp: 999 }], ["living-fortress"]);
  const before = s.p[0].baseMaxHp;
  const r = resolveRound(s.board);
  settleRound(r, PLAYER, s.pAug, s.board);
  check("living-fortress", "a Bulwark that fell still fortifies", occupants(s.board, PLAYER, 0)[0].baseMaxHp > before, [before, occupants(s.board, PLAYER, 0)[0].baseMaxHp]);
}
{
  // Herald's Rally 3 behind a Guard: doubled to 6, and not again with a full Support row.
  const s = setup(["guard", "herald"], ["guard"], ["sanctum"]);
  const r = buffs(resolveRound(s.board)).find((b) => b.label === "Rally");
  check("sanctum", "support abilities count twice", r?.atk === 6, r);
  const all = setup(["medic", "herald", "warden", "acolyte", "beacon"], ["guard"], ["sanctum"]);
  check("sanctum", "doesn't stack with Sanctuary", all.p[1].traits?.rally === 6, all.p[1].traits?.rally);
}

// --- Strategy ----------------------------------------------------------------

{
  const st = createAugmentState();
  takeAugment(st, "scout", []);
  check("scout", "one extra unit reroll", unitRerollsFor(st) === UNIT_REROLLS + 1);
}
{
  const st = createAugmentState();
  takeAugment(st, "tactician", []);
  check("tactician", "still 3 upgrade cards", augmentOfferCount(st) === 3);
}
{
  const st = createAugmentState();
  takeAugment(st, "fusion", []);
  const merged = (ratio: number) => {
    const b = newBoard();
    insertUnit(b, PLAYER, 0, 0, mk({ key: "bulwark" }, PLAYER));
    upgradeUnit(b, PLAYER, 0, 0, "bulwark", ratio);
    return occupants(b, PLAYER, 0)[0].baseMaxHp - base("bulwark").maxHp;
  };
  check("fusion", "merges give 60% instead of 50%", mergeRatioFor(st) === 0.6 && merged(0.6) > merged(0.5), [merged(0.5), merged(0.6)]);
}
{
  const s = setup([{ key: "berserker", atk: 99, hp: 999 }, "guard"], ["guard"], ["veteran"]);
  const r = resolveRound(s.board);
  settleRound(r, PLAYER, s.pAug, s.board);
  const [front, back] = occupants(s.board, PLAYER, 0);
  check("veteran", "a unit that didn't fight gains +3 health permanently", back.baseMaxHp === base("guard").maxHp + 3 && front.baseMaxHp === 999, [front.baseMaxHp, back.baseMaxHp]);
}
{
  const s = setup([{ key: "berserker", atk: 99, hp: 999 }], ["guard"], ["field-medic"], { hp: 150 });
  const r = resolveRound(s.board);
  const healed = settleRound(r, PLAYER, s.pAug, s.board);
  check("field-medic", "recover 10 HP of 200 after a round", healed === 10 && r.board.hp.player === 160, [healed, r.board.hp.player]);
  const t = setup([{ key: "berserker", atk: 99, hp: 999 }], ["guard"], ["field-medic"], { hp: 195 });
  const r2 = resolveRound(t.board);
  check("field-medic", "not past the starting HP", settleRound(r2, PLAYER, t.pAug, t.board) === 5 && r2.board.hp.player === 200);
  const l = setup(["guard"], [{ key: "berserker", atk: 10, hp: 999 }], ["field-medic"], { hp: 150 });
  const r3 = resolveRound(l.board);
  check("field-medic", "a round lost too", r3.roundWinner === ENEMY && settleRound(r3, PLAYER, l.pAug, l.board) === 10);
}
{
  const s = setup([{ key: "berserker", atk: 10 }], [{ key: "guard", atk: 0, hp: 5 }], ["war-chest"], { hp: 150 });
  const r = resolveRound(s.board);
  check("war-chest", "a round won deals 8% of the starting HP (16) extra", r.bounty === 16 && r.hpLoss === 26, [r.bounty, r.hpLoss]);
  check("war-chest", "and heals 16", settleRound(r, PLAYER, s.pAug, s.board) === 16);
  const long = setup([{ key: "berserker", atk: 10 }], [{ key: "guard", atk: 0, hp: 5 }], ["war-chest"], { hp: 500, rules: { startHp: 1000 } });
  check("war-chest", "scales with the starting health (80 of 1000)", resolveRound(long.board).bounty === 80, resolveRound(long.board).bounty);
}
{
  const full = delta(["guard", "guard", "guard", "guard", "guard"], ["guard"], ["full-ranks"], 0);
  const four = delta(["guard", "guard", "guard", "guard"], ["guard"], ["full-ranks"], 0);
  check("full-ranks", "+1 attack with every slot filled, not with one empty", full.atk === 1 && four.atk === 0, [full.atk, four.atk]);
  // A bought 6th slot left empty: the row isn't full.
  const six = setup(["guard", "guard", "guard", "guard", "guard"], ["guard"], ["full-ranks"], { aug: { econ: { gold: 0, slots: 6, incomes: 0 } } });
  check("full-ranks", "a bought 6th slot left empty doesn't count as full", six.p[1].atk === base("guard").atk, six.p[1].atk);
}

// --- Unit upgrades -----------------------------------------------------------

{
  const s = setup(["lancer"], [{ key: "guard", atk: 0, hp: 99 }, { key: "guard", atk: 0, hp: 99 }], ["long-reach"]);
  const imp = attacks(resolveRound(s.board)).find((a) => a.tag === "pierce");
  check("long-reach", "Impale deals +3 (1 + 3)", imp?.damage === 4, imp);
}
{
  const s = setup(["lancer"], [{ key: "guard", atk: 0, hp: 99 }, { key: "guard", atk: 0, hp: 99 }, { key: "guard", atk: 0, hp: 99 }], ["skewer"]);
  const r = resolveRound(s.board);
  const first = r.ticks[0].events.filter((e): e is AttackEvent => e.type === "attack" && e.tag === "pierce");
  check("skewer", "Impale reaches one deeper (two units behind)", first.length === 2 && first[1].target === s.e[2].id, first.map((a) => a.target));
}
{
  const s = setup(["guard", "herald"], ["guard"], ["war-horn"]);
  const r = buffs(resolveRound(s.board)).find((b) => b.label === "Rally");
  check("war-horn", "Rally +4 more attack (3 + 4)", r?.atk === 7, r);
}
{
  const s = setup(["guard", "herald"], ["guard"], ["banner-of-hope"]);
  const r = buffs(resolveRound(s.board)).find((b) => b.label === "Rally");
  check("banner-of-hope", "Rally also gives that much health", r?.atk === 3 && r.hp === 3, r);
  const w = setup(["guard", "herald"], ["guard"], ["war-horn", "banner-of-hope"]);
  const rw = buffs(resolveRound(w.board)).find((b) => b.label === "Rally");
  check("banner-of-hope", "with War horn: the whole Rally (7) as health", rw?.atk === 7 && rw.hp === 7, rw);
  const wr = setup(["guard", "herald"], ["guard"], ["banner-of-hope", "war-horn"]);
  const rr = buffs(resolveRound(wr.board)).find((b) => b.label === "Rally");
  check("banner-of-hope", "whichever was taken first", rr?.hp === 7, rr);
  const capped = setup(["guard", { key: "herald", merges: 7 }], ["guard"], ["banner-of-hope"], { rules: { levelCap: 8 } });
  const rc = buffs(resolveRound(capped.board)).find((b) => b.label === "Rally");
  check("banner-of-hope", "stacks with Mastery at the match's cap (8): 6 attack, 12 health", rc?.atk === 6 && rc.hp === 12, rc);
  check("banner-of-hope", "badged on the Herald", s.p[1].auras.includes("banner-of-hope") && !s.p[0].auras.includes("banner-of-hope"));
}
{
  const s = setup([{ key: "guard", hp: 99 }, "medic"], [{ key: "striker", atk: 9, hp: 999 }], ["triage"]);
  const h = heals(resolveRound(s.board)).filter((e) => e.source === s.p[1].id);
  check("triage", "Mend heals 2 more (5), 4 times a round", h.length === 4 && h.every((e) => e.amount === 5), h.map((e) => e.amount));
}
{
  const s = setup([{ key: "guard", hp: 99 }, "medic"], [{ key: "striker", atk: 9, hp: 999 }], ["stimulant"]);
  const b = buffs(resolveRound(s.board)).filter((e) => e.label === "Stimulant");
  check("stimulant", "each Mend also gives +2 attack", b.length === 3 && b.every((e) => e.atk === 2 && e.unit === s.p[0].id), b);
}
{
  const s = setup(["guard", "warden"], ["guard"], ["thick-barrier"]);
  const b = buffs(resolveRound(s.board)).find((e) => e.label === "Barrier");
  check("thick-barrier", "Barrier shields 6 more (4 + 6)", b?.shield === 10, b);
}
{
  const s = setup(["warden", "guard"], ["guard"], ["aegis"]);
  const b = buffs(resolveRound(s.board)).find((e) => e.label === "Aegis");
  check("aegis", "a Warden at the front shields itself, 4 more (4 + 4)", b?.unit === s.p[0].id && b.shield === 8, b);
}
{
  // Not an upgrade: a supporter leading its row uses its ability on itself.
  const lead = (key: string) => {
    const s = setup([key, "guard"], ["guard"]);
    return buffs(resolveRound(s.board)).filter((e) => e.unit === s.p[0].id);
  };
  const [h, w, a] = [lead("herald"), lead("warden"), lead("acolyte")];
  check("lead-support", "a leading Herald rallies itself (+3)", h.length === 1 && h[0].atk === 3, h);
  check("lead-support", "a leading Warden shields itself (4)", w.length === 1 && w[0].shield === 4, w);
  check("lead-support", "a leading Acolyte keeps its health, shielded for half (4)", a.length === 1 && a[0].shield === 4 && a[0].hp === 0, a);
  const aegis = setup(["warden", "guard"], ["guard"], ["aegis"]);
  const ab = buffs(resolveRound(aegis.board)).filter((e) => e.unit === aegis.p[0].id);
  check("lead-support", "an Aegis Warden isn't shielded twice", ab.length === 1 && ab[0].label === "Aegis", ab);
}
{
  const d = delta(["guard", "acolyte"], ["guard"], ["devotion"], 1);
  check("devotion", "+6 health to Acolytes", d.hp === 6, d.hp);
  const s = setup(["guard", "acolyte"], ["guard"], ["devotion"]);
  const gift = buffs(resolveRound(s.board)).find((e) => e.label === "Lifebond" && e.unit === s.p[0].id);
  check("devotion", "so Lifebond gives more (half of 14)", gift?.hp === 7, gift);
}
{
  const s = setup(["guard", "acolyte"], ["guard"], ["blessing"]);
  const gift = buffs(resolveRound(s.board)).find((e) => e.label === "Lifebond" && e.unit === s.p[0].id);
  check("blessing", "Lifebond also gives +3 attack", gift?.atk === 3, gift);
}
{
  const row = ["herald", "medic", "warden", "acolyte", "striker"];
  const d = [...row.map((_, i) => delta(row, ["guard"], ["choir"], i)), delta(["beacon"], ["guard"], ["choir"], 0)];
  const sup = [0, 1, 2, 3, 5].map((i) => d[i]);
  check("choir", "+1/+3 to every Support unit (Beacon too), not others", sup.every((x) => x.atk === 1 && x.hp === 3) && d[4].atk === 0, d.map((x) => [x.atk, x.hp]));
}
{
  const d = delta(["skirmisher"], ["guard"], ["duelist"], 0);
  check("duelist", "Skirmishers +2/+3 and Riposte +2", d.atk === 2 && d.hp === 3 && d.unit.traits?.riposte === 2, [d.atk, d.hp, d.unit.traits?.riposte]);
}
{
  const s = setup(["guard", "beacon", "herald"], ["guard"], ["signal-fire"]);
  check("signal-fire", "Beacon relays ×2 at level 1", s.p[1].traits?.relay === 200, s.p[1].traits?.relay);
  const r = buffs(resolveRound(s.board)).find((b) => b.label === "Rally");
  check("signal-fire", "so a 3 Rally lands as 6", r?.atk === 6, r);
}
{
  const s = setup(["sentinel"], [{ key: "striker", atk: 10, hp: 999 }], ["vengeance"]);
  check("vengeance", "Sentinels reflect 35% at level 1", s.p[0].traits?.reflect === 35);
  const back = attacks(resolveRound(s.board)).find((a) => a.tag === "thorns" && a.attacker === s.p[0].id);
  // The Striker's first blow is 10 plus its Charge.
  const raw = 10 + (s.e[0].traits?.openingBonus ?? 0);
  check("vengeance", "a hit sends 35% back", back?.damage === Math.floor(raw * 0.35), [raw, back?.damage]);
}
{
  // Side hits land without spending the dodge, so a Skirmisher waiting behind
  // the front still has it for the first real blow (a player's report).
  const s = setup(
    [{ key: "guard", atk: 1, hp: 1 }, { key: "skirmisher", atk: 1, hp: 99 }],
    [{ key: "lancer", atk: 5, hp: 999 }],
  );
  const onSkirm = attacks(resolveRound(s.board, { tickCap: 4 })).filter((a) => a.target === s.p[1].id);
  check("evasion", "a side hit lands and doesn't spend the dodge", onSkirm[0]?.tag === "pierce" && onSkirm[0].damage > 0, onSkirm.slice(0, 3));
  check(
    "evasion",
    "so the first blow aimed at it is still dodged",
    onSkirm.find((a) => a.tag !== "pierce")?.tag === "dodge",
    onSkirm.slice(0, 3).map((a) => [a.tag, a.damage]),
  );
}
{
  // Evasion slips the first Retaliate each round, on top of the dodge it
  // spends on the Sentinel's own blow (a feedback report, 2026-11-02).
  const s = setup([{ key: "skirmisher", atk: 8, hp: 99 }], [{ key: "sentinel", atk: 1, hp: 999 }]);
  const evs = attacks(resolveRound(s.board, { tickCap: 4 }));
  const onSkirm = evs.filter((a) => a.target === s.p[0].id);
  const reflects = onSkirm.filter((a) => a.tag === "thorns");
  check("evasion", "Evasion dodges the Sentinel's first blow", onSkirm[0]?.tag === "dodge", onSkirm.slice(0, 2));
  check(
    "evasion",
    "and its first Retaliate (a second dodge), but not the next",
    onSkirm.filter((a) => a.tag === "dodge").length === 2 && reflects.length > 0 && reflects[0].damage > 0,
    onSkirm.slice(0, 4).map((a) => [a.tag, a.damage]),
  );
}

// --- Beacon chains -------------------------------------------------------------

{
  // Herald Rally 3 behind Beacons. One: ×1.5. Two add: ×2. Three: ×2.5.
  // Three mastered (×3 each) stop at the cap, ×3: they used to multiply (×27).
  const rally = (row: U[]) => buffs(resolveRound(setup(row, ["guard"]).board)).find((b) => b.label === "Rally")?.atk;
  const b = "beacon";
  const m: U = { key: "beacon", merges: 9 };
  const got = [rally(["guard", b, "herald"]), rally(["guard", b, b, "herald"]), rally(["guard", b, b, b, "herald"]), rally(["guard", m, m, m, "herald"])];
  check("relay-chain", "Beacons add up (3 → 5, 6, 8) and stop at ×3 (9)", got.join() === "5,6,8,9", got);
}

// --- 1.8.0 upgrades: choose-a-unit and the new golds and prismatics -----------

/**
 * Take choose-a-unit upgrade `id` and land it on unit `at` of `mine`, then
 * refresh. Returns each unit's stats before and after.
 */
function landOn(mine: U[], id: string, at: number, rules: Partial<MatchRules> = {}) {
  const s = setup(mine, ["guard"], [id], { rules });
  const snap = (us: Unit[]) => us.map((u) => ({ id: u.id, key: u.key, atk: u.atk, hp: u.maxHp, merges: u.merges }));
  const before = snap(s.p);
  const can = getAugment(id)!.target!.can(s.p[at], s.board, PLAYER);
  const ok = applyTarget(s.pAug, id, s.board, PLAYER, s.p[at].id);
  refreshForRound(s.board, s.pAug, s.eAug);
  return { can, ok, before, after: snap(occupants(s.board, PLAYER, 0)), s };
}
const gain = (r: ReturnType<typeof landOn>, i: number) => ({
  atk: r.after[i].atk - r.before[i].atk,
  hp: r.after[i].hp - r.before[i].hp,
  levels: r.after[i].merges - r.before[i].merges,
});

{
  const d = delta(["guard", "striker"], ["guard"], ["golden-age"], 1);
  check("golden-age", "+1 attack, +2 health to every unit", d.atk === 1 && d.hp === 2, [d.atk, d.hp]);
}
{
  const r = landOn(["guard", "striker"], "whetstone", 1);
  check("whetstone", "the chosen unit +2 attack, the other nothing", r.ok && gain(r, 1).atk === 2 && gain(r, 0).atk === 0, [gain(r, 0), gain(r, 1)]);
  const next = cloneBoard(r.s.board);
  refreshForRound(next, r.s.pAug, r.s.eAug);
  check("whetstone", "and it lasts into the next round", occupants(next, PLAYER, 0)[1].atk === r.after[1].atk);
}
{
  const r = landOn(["guard", "striker"], "iron-skin", 0);
  check("iron-skin", "the chosen unit +5 health", r.ok && gain(r, 0).hp === 5 && gain(r, 1).hp === 0, [gain(r, 0), gain(r, 1)]);
}
{
  const r = landOn(["guard", "striker"], "field-promotion", 1);
  check("field-promotion", "2 levels on the chosen unit", r.ok && gain(r, 1).levels === 2 && gain(r, 0).levels === 0, gain(r, 1));
  const before = mk("striker", PLAYER);
  const g = mergeGain("striker", mergeRatioFor(createAugmentState()), 0);
  check("field-promotion", "each level as a merge would give", gain(r, 1).atk >= 2 * g.atk - 1 && gain(r, 1).hp >= 2 * g.hp - 1, [gain(r, 1), g, before.baseAtk]);
  const near = landOn([{ key: "striker", merges: 8 }], "field-promotion", 0);
  check("field-promotion", "goes past the level cap (9 → 11)", near.after[0].merges === 10, near.after[0].merges);
  const maxed = landOn([{ key: "striker", merges: 9 }], "field-promotion", 0);
  check("field-promotion", "lands on a maxed unit, past the cap", maxed.ok && gain(maxed, 0).levels === 2, gain(maxed, 0));
  const past = maxed.s.board.slots.player[0][0];
  check("field-promotion", "a unit past the cap still takes no merges", !!past && !canMerge(maxed.s.board, PLAYER, 0, 0, "striker"));
}
{
  const r = landOn(["guard", "lancer"], "commission", 1);
  check("commission", "3 levels on the chosen unit", r.ok && gain(r, 1).levels === 3, gain(r, 1));
}
{
  const r = landOn(["guard", "striker"], "heros-mark", 0);
  check("heros-mark", "the chosen unit +3/+6", r.ok && gain(r, 0).atk === 3 && gain(r, 0).hp === 6, gain(r, 0));
}
{
  const r = landOn(["guard", { key: "striker", merges: 2 }], "apotheosis", 1);
  check("apotheosis", "4 levels on the chosen unit", r.ok && gain(r, 1).levels === 4, gain(r, 1));
  const near = landOn(["guard", { key: "striker", merges: 6 }], "apotheosis", 1);
  check("apotheosis", "all 4 levels past the cap, Mastery and all", near.after[1].merges === 10 && !!near.s.board.slots.player[0][1]?.traits?.chargeEach, near.after[1].merges);
}
{
  const r = landOn(["guard", { key: "lancer", merges: 4 }], "mirror-image", 1);
  const copy = r.after[2];
  check("mirror-image", "a copy at the same level joins the row", r.ok && r.after.length === 3 && copy?.key === "lancer" && copy.merges === 4 && copy.id !== r.after[1].id, r.after);
  const full = landOn(["guard", "guard", "guard", "guard", "guard"], "mirror-image", 0);
  check("mirror-image", "needs an empty slot", !full.can && !full.ok);
}
{
  const r = landOn(["guard", "striker"], "drill-sergeant", 1);
  const g = gain(r, 1);
  const plain = landOn(["guard", "striker"], "field-promotion", 1);
  check("drill-sergeant", "a level and +2 attack", r.ok && g.levels === 1 && g.atk === gain(plain, 1).atk / 2 + 2, [g, gain(plain, 1)]);
  const maxed = landOn([{ key: "striker", merges: 9 }], "drill-sergeant", 0);
  check("drill-sergeant", "a maxed unit takes the level and the attack", maxed.ok && gain(maxed, 0).levels === 1 && gain(maxed, 0).atk > 2, gain(maxed, 0));
}
{
  const r = landOn(["guard", "striker"], "juggernaut", 1);
  check("juggernaut", "the chosen unit +5/+10", r.ok && gain(r, 1).atk === 5 && gain(r, 1).hp === 10, gain(r, 1));
}
{
  const r = landOn(["guard", "striker", "guard", "medic"], "heroic-legion", 0);
  check("heroic-legion", "both Guards gain 2 levels, the others none", r.ok && gain(r, 0).levels === 2 && gain(r, 2).levels === 2 && gain(r, 1).levels === 0 && gain(r, 3).levels === 0, [0, 1, 2, 3].map((i) => gain(r, i).levels));
}
{
  const s = setup(["guard", "striker"], ["guard"], ["bloodbond"]);
  check("bloodbond", "the lead unit heals a third, the next doesn't", s.p[0].traits?.lifesteal === 1 / 3 && !s.p[1].traits?.lifesteal);
}
{
  const s = setup(["striker", "medic"], ["guard"], ["spiked-line"]);
  check("spiked-line", "every unit reflects 1", s.p.every((u) => u.traits?.thorns === 1), s.p.map((u) => u.traits?.thorns));
}
{
  const a = setup(["guard"], ["guard"]).p[0].traits?.openingBonus ?? 0;
  const b = setup(["guard"], ["guard"], ["opening-salvo"]).p[0].traits?.openingBonus ?? 0;
  check("opening-salvo", "+3 on the first attack", b - a === 3, [a, b]);
  const s = setup([{ key: "guard", atk: 2 }], [{ key: "bulwark", atk: 0, hp: 99 }], ["opening-salvo"]);
  const first = attacks(resolveRound(s.board)).find((e) => e.attacker === s.p[0].id);
  check("opening-salvo", "and it lands in combat", first?.damage === 5, first);
}
{
  const back = delta(["guard", "striker", "lancer"], ["guard"], ["rear-guard"], 2);
  const front = delta(["guard", "striker", "lancer"], ["guard"], ["rear-guard"], 0);
  check("rear-guard", "the back unit +4/+8, the front nothing", back.atk === 4 && back.hp === 8 && front.atk === 0 && front.hp === 0, [back.atk, back.hp, front.atk]);
}
{
  const d1 = delta(["guard", "striker", "lancer"], ["guard"], ["second-line"], 1);
  const d0 = delta(["guard", "striker", "lancer"], ["guard"], ["second-line"], 0);
  check("second-line", "the second unit +3/+6, the first nothing", d1.atk === 3 && d1.hp === 6 && d0.atk === 0, [d1.atk, d1.hp, d0.atk]);
}
{
  const s = setup(["striker", "lancer"], ["guard"], ["vanguards-vow"]);
  check("vanguards-vow", "the lead unit endures and takes 1 less; the next neither", !!s.p[0].traits?.endure && s.p[0].traits?.damageReduction === 1 && !s.p[1].traits?.endure);
  const t = setup([{ key: "striker", atk: 1, hp: 5 }], [{ key: "berserker", atk: 50, hp: 99 }], ["vanguards-vow"]);
  const r = resolveRound(t.board);
  const hits = attacks(r).filter((e) => e.target === t.p[0].id).length;
  check("vanguards-vow", "a killing blow leaves it on 1, so it takes a second", hits >= 2, hits);
}
{
  const s = setup(["guard", "striker"], ["guard"], ["blood-moon"]);
  check("blood-moon", "every unit heals a quarter", s.p.every((u) => u.traits?.lifesteal === 0.25));
}
{
  // Reflected damage isn't the reflector's own: no lifesteal off Retaliate
  // (2026-11-02, a Sentinel with Blood moon healed off every blow it took).
  const s = setup([{ key: "sentinel", atk: 0, hp: 999 }], [{ key: "striker", atk: 20, hp: 999 }], ["blood-moon"]);
  const r = resolveRound(s.board, { tickCap: 4 });
  const reflected = attacks(r).filter((a) => a.tag === "thorns" && a.attacker === s.p[0].id);
  const healed = heals(r).filter((h) => h.unit === s.p[0].id);
  check("blood-moon", "a Sentinel doesn't heal off its Retaliate", reflected.some((a) => a.damage > 0) && healed.length === 0, [reflected.length, healed]);
  // A Riposte is the dodger's own swing, so Lifesteal still counts it.
  const k = setup([{ key: "skirmisher", atk: 0, hp: 99, merges: 4 }], [{ key: "striker", atk: 3, hp: 999 }], ["lifesteal"]);
  k.p[0].hp = 50; // wounded, so a heal has room
  const kr = resolveRound(k.board, { tickCap: 3 });
  const riposte = attacks(kr).find((a) => a.tag === "thorns" && a.attacker === k.p[0].id);
  check("lifesteal", "a Riposte still feeds Lifesteal", !!riposte && heals(kr).some((h) => h.unit === k.p[0].id), [riposte, heals(kr)]);
}
{
  const s = setup(["guard", "striker"], ["guard"], ["avalanche"]);
  check("avalanche", "every unit's overkill carries on", s.p.every((u) => !!u.traits?.cleave));
  const t = setup([{ key: "guard", atk: 20, hp: 99 }], [{ key: "guard", atk: 0, hp: 2 }, { key: "guard", atk: 0, hp: 30 }], ["avalanche"]);
  const carry = attacks(resolveRound(t.board)).find((e) => e.tag === "cleave" && e.attacker === t.p[0].id);
  // 20 into a 2-health Guard: 18 carries on, in full.
  check("avalanche", "and it lands on the next enemy in full", carry?.damage === 18, carry);
}
{
  const s = setup(["striker", "lancer"], ["guard"], ["mirror-shield"]);
  check("mirror-shield", "every unit reflects 2", s.p.every((u) => u.traits?.thorns === 2), s.p.map((u) => u.traits?.thorns));
}
{
  const s = setup(["striker", "lancer", "medic"], ["guard"], ["phoenix"]);
  check("phoenix", "the first two endure, the third doesn't", !!s.p[0].traits?.endure && !!s.p[1].traits?.endure && !s.p[2].traits?.endure);
}
{
  const s = setup([{ key: "striker", hp: 3 }], [{ key: "guard", atk: 9, hp: 99 }], ["phoenix"]);
  const r = resolveRound(s.board);
  const saved = attacks(r).find((a) => a.target === s.p[0].id && a.endured);
  check("phoenix", "a killing blow leaves it on 1, flagged for playback", !!saved && saved.damage === 2, saved);
}
{
  const s = setup(["striker", "lancer"], ["guard"], ["ironclad"]);
  check("ironclad", "every unit takes 1 less", s.p.every((u) => u.traits?.damageReduction === 1));
}
{
  const s = setup([{ key: "berserker", atk: 10 }], [{ key: "guard", atk: 0, hp: 5 }], ["golden-fleece"], { hp: 150 });
  const r = resolveRound(s.board);
  check("golden-fleece", "a round won deals 15% of the starting HP (30) extra", r.bounty === 30 && r.hpLoss === 40, [r.bounty, r.hpLoss]);
  check("golden-fleece", "and heals 20% (40)", settleRound(r, PLAYER, s.pAug, s.board) === 40);
}

{
  const s = setup(["guard", "striker"], ["guard"], ["mantis-shrimp"]);
  const plain = setup(["guard", "striker"], ["guard"]).p[0].traits?.openingBonus ?? 0;
  check("mantis-shrimp", "the lead unit strikes first, +3 on that blow; the next neither", !!s.p[0].traits?.firstStrike && (s.p[0].traits?.openingBonus ?? 0) - plain === 3 && !s.p[1].traits?.firstStrike);
  // A 5-health enemy front dies to the first blow, so nothing comes back.
  const t = setup([{ key: "guard", atk: 2, hp: 5 }], [{ key: "berserker", atk: 9, hp: 5 }, "guard"], ["mantis-shrimp"]);
  const first = attacks(resolveRound(t.board))[0];
  check("mantis-shrimp", "and lands first (2 + 3 kills a 5-health front)", first?.attacker === t.p[0].id && first.damage === 5, first);
}

// --- Offers: one rarity a choice, the same for both players --------------------

{
  const seeds = Array.from({ length: 400 }, (_, i) => `s${i}`);
  check("offers", "the rarity roll is the same on both devices", seeds.every((sd) => rollRarity(sd, 3) === rollRarity(sd, 3)));
  // 50/35/15 at every choice: over 4000 rolls each share lands within 3 points.
  for (const tier of [1, 6]) {
    const rolls = Array.from({ length: 4000 }, (_, i) => rollRarity(`m${i}`, tier));
    const share = (r: string) => rolls.filter((x) => x === r).length / rolls.length;
    const got = [share("silver"), share("gold"), share("prismatic")];
    check("offers", `choice ${tier} deals 50/35/15`, Math.abs(got[0] - 0.5) < 0.03 && Math.abs(got[1] - 0.35) < 0.03 && Math.abs(got[2] - 0.15) < 0.03, got);
  }
  // Each choice in a match rolls afresh: FNV alone gave 91% of matches one
  // rarity at every choice. Independent rolls: 0.8% (0.5^7 + 0.35^7 + 0.15^7).
  const runs = Array.from({ length: 2000 }, (_, i) => new Set(Array.from({ length: 7 }, (_, t) => rollRarity(`run${i}`, t + 1))).size);
  const stuck = runs.filter((n) => n === 1).length / runs.length;
  check("offers", "a match's choices don't all share a rarity (under 3%)", stuck < 0.03, stuck);
  const st = createAugmentState();
  const b = newBoard();
  insertUnit(b, PLAYER, 0, 0, mk("guard", PLAYER));
  for (const r of ["silver", "gold", "prismatic"] as const) {
    const o = offerAugments(st, 3, r, { board: b, side: PLAYER });
    check("offers", `three ${r} cards`, o.length === 3 && o.every((a) => rarityOf(a) === r), o.map((a) => a.id));
    const seen = o.map((a) => a.id);
    const next = rerollAugment(st, o[0], seen, { board: b, side: PLAYER });
    check("offers", `a ${r} reroll is ${r} and new`, !!next && rarityOf(next) === r && !seen.includes(next.id), next?.id);
  }
  // A full row can't take a Mirror image, so it isn't dealt.
  const full = newBoard();
  for (let i = 0; i < 5; i++) insertUnit(full, PLAYER, 0, i, mk("guard", PLAYER));
  const dealt = new Set<string>();
  for (let i = 0; i < 300; i++) for (const a of offerAugments(st, 3, "prismatic", { board: full, side: PLAYER })) dealt.add(a.id);
  check("offers", "a full row isn't dealt Mirror image", !dealt.has("mirror-image"));
}

// --- Progression: the unlock track ---------------------------------------------

{
  const rewards = Object.values(TRACK);
  const placed = [...STARTER, ...rewards.filter((r) => r.kind === "upgrade").map((r) => r.id)];
  const offered = new Set(OFFERED_AUGMENTS.map((a) => a.id));
  check("progression", "every track entry is an offered upgrade", placed.every((id) => offered.has(id)), placed.filter((id) => !offered.has(id)));
  check("progression", "no upgrade is on the track twice", new Set(placed).size === placed.length);
  const missing = [...offered].filter((id) => !placed.includes(id));
  check("progression", "every offered upgrade is a starter or on the track", missing.length === 0, missing);
  const levels = Array.from({ length: PROGRESSION_MAX - 1 }, (_, i) => i + 2);
  check("progression", "every level from 2 to the top unlocks one thing", levels.every((lv) => !!TRACK[lv]) && Object.keys(TRACK).length === levels.length);
  check("progression", "Kawaii and Bloody styles are on the track", ["kawaii", "bloody"].every((id) => rewards.some((r) => r.kind === "style" && r.id === id)));
  check("progression", "every other level is one upgrade", rewards.filter((r) => r.kind === "upgrade").length === rewards.length - 2);
  const rulesCap = /newData\.val\(\) <= (\d+) && \(!data\.exists\(\) \|\| newData\.val\(\) > data\.val\(\)\)/.exec(readFileSync("../../database.rules.json", "utf8"));
  check("progression", "the database rules' claim cap is the top level", Number(rulesCap?.[1]) === PROGRESSION_MAX, rulesCap?.[1]);
  for (const r of ["silver", "gold", "prismatic"] as const) {
    const starters = STARTER.filter((id) => rarityOf(getAugment(id)!) === r).length;
    check("progression", `enough ${r} starters for a full hand (${starters})`, starters >= 4);
  }
  // A starter-only player is never dealt a locked upgrade, at any rarity, nor on a reroll.
  const st = createAugmentState();
  const b = newBoard();
  insertUnit(b, PLAYER, 0, 0, mk("guard", PLAYER));
  const allowed = unlockedAt(1);
  const ctx = { board: b, side: PLAYER, allowed };
  let leaked = "";
  for (let i = 0; i < 300 && !leaked; i++)
    for (const r of ["silver", "gold", "prismatic"] as const) {
      const o = offerAugments(st, 3, r, ctx);
      const re = o[0] ? rerollAugment(st, o[0], o.map((a) => a.id), ctx) : null;
      for (const a of [...o, ...(re ? [re] : [])]) if (!allowed.has(a.id)) leaked = a.id;
    }
  check("progression", "a starter-only player is never dealt a locked upgrade", !leaked, leaked);
  // Unlocks setting (2026-12-05): kept on the board, and an Even CPU takes only what it's allowed.
  check("unlocks", "Even and All ride on the board; Yours is the default", rulesOf(newBoard({ unlocks: "even" })).unlocks === "even" && rulesOf(newBoard({ unlocks: "all" })).unlocks === "all" && rulesOf(newBoard()).unlocks === "mine" && !newBoard({ unlocks: "mine" }).rules?.unlocks);
  let cpuLeak = "";
  for (let i = 0; i < 200 && !cpuLeak; i++) {
    const cb = newBoard();
    insertUnit(cb, ENEMY, 0, 0, mk("guard", ENEMY));
    for (const r of ["silver", "gold", "prismatic"] as const) {
      const took = aiTakeAugment(cb, ENEMY, createAugmentState(), r, "normal", undefined, undefined, allowed);
      if (took && !allowed.has(took)) cpuLeak = took;
    }
  }
  check("unlocks", "an Even CPU only takes your unlocks", !cpuLeak, cpuLeak);
  check("progression", "the top level unlocks every offered upgrade", unlockedAt(PROGRESSION_MAX).size === offered.size);
  const xpStep = /newData\.val\(\) <= data\.val\(\) \+ (\d+)/.exec(readFileSync("../../database.rules.json", "utf8"));
  check("progression", "the database rules' XP step is the per-match cap", Number(xpStep?.[1]) === MAX_MATCH_XP, xpStep?.[1]);
  check("progression", "XP: a win earns more than a loss", matchXp(true, 200) > matchXp(false, 200));
  check("progression", "XP: more starting health earns more", matchXp(true, 300) > matchXp(true, 200) && matchXp(false, 100) < matchXp(false, 200));
  check("progression", "XP: never above the per-match cap the rules allow", matchXp(true, 999) <= MAX_MATCH_XP);
  const top = Array.from({ length: PROGRESSION_MAX - 1 }, (_, i) => xpToNext(i + 1)).reduce((x, y) => x + y, 0);
  // database.rules.json checks a claim with this closed form of the XP to reach level n.
  const reach = (n: number) => 150 * (n - 1) + (15 * (n - 1) * (n - 2)) / 2;
  let sum = 0;
  let same = true;
  for (let n = 2; n <= PROGRESSION_MAX; n++) {
    sum += xpToNext(n - 1);
    if (sum !== reach(n)) same = false;
  }
  check("progression", "the claim rule's XP formula matches the track (change both together)", same);
  check("progression", "levels: the XP to the top lands on the top level", levelOf(top).level === PROGRESSION_MAX && levelOf(top - 1).level === PROGRESSION_MAX - 1);
}

// --- Repeatable upgrades -------------------------------------------------------

{
  // A repeatable stat upgrade stacks and stays on offer; a unique one doesn't.
  const once = delta(["guard", "striker"], ["guard"], ["battle-fury"], 1).atk;
  const twice = delta(["guard", "striker"], ["guard"], ["battle-fury", "battle-fury"], 1).atk;
  check("repeatable", "Battle fury taken twice gives +2", once === 1 && twice === 2, [once, twice]);
  const st = createAugmentState();
  takeAugment(st, "battle-fury", []);
  takeAugment(st, "thorns", []);
  takeAugment(st, "thorns", []);
  check("repeatable", "a unique upgrade can't be taken twice", st.active.filter((id) => id === "thorns").length === 1, st.active);
  const b = newBoard();
  insertUnit(b, PLAYER, 0, 0, mk("guard", PLAYER));
  const gold = new Set<string>();
  for (let i = 0; i < 400; i++) for (const a of offerAugments(st, 3, "gold", { board: b, side: PLAYER })) gold.add(a.id);
  check("repeatable", "a held repeatable is still dealt; a held unique isn't", gold.has("battle-fury") && !gold.has("thorns"));
  const s = setup(["guard"], ["guard"], ["battle-fury", "battle-fury"]);
  const badges = s.p[0].auras.filter((id) => id === "battle-fury").length;
  const line = s.p[0].auraDetails?.filter((d) => d.id === "battle-fury") ?? [];
  check("repeatable", "one badge and one +2 line for two copies", badges === 1 && line.length === 1 && line[0].atk === 2, [badges, line]);
  check("repeatable", "every repeatable upgrade only changes stats", OFFERED_AUGMENTS.filter((a) => a.repeatable).every((a) => !a.traits && !a.mods && !a.hpCostShare && !a.healOnWin));
}
{
  const st = createAugmentState();
  takeAugment(st, "tactician", []);
  check("tactician", "3 cards, each rerolled twice", augmentOfferCount(st) === 3 && augmentRerollsFor(st) === 2, [augmentOfferCount(st), augmentRerollsFor(st)]);
}

// --- Daily challenge -----------------------------------------------------------

{
  // A fight against a themed opponent since 1.31.0. The same day always builds
  // the same challenge (every player gets it).
  const days = pastDays("2026-12-21", 30);
  const a = days.map((d) => JSON.stringify(dailyChallenge(d)));
  const shape = days.every((d) => {
    const c = dailyChallenge(d);
    const foe = foeOf(c);
    return (
      new Set(c.units).size === POOL_UNITS && c.units.some((k) => UNITS[k].archetype === "defense") &&
      c.upgrades.length === POOL_UPGRADES && c.upgrades.every((id) => CHALLENGE_UPGRADES.includes(id)) &&
      c.upgrades.every((id) => !c.upgrades.some((o) => getAugment(o)?.excludes?.includes(id))) &&
      !!foe && foe.id !== "mirror" && (c.difficulty === "hard") === !!foe.boss && c.foeHp > 0 && c.row.length > 0
    );
  });
  check("challenge", "30 days: 7 types with a front-liner, 4 upgrades that don't rule each other out, an opponent (bosses on hard days)", shape);
  check("challenge", "a day builds the same every time", a.join() === days.map((d) => JSON.stringify(dailyChallenge(d))).join());
  check("challenge", "every challenge upgrade is a carried kind: none choose-a-unit", CHALLENGE_UPGRADES.every((id) => !!getAugment(id) && !getAugment(id)!.target));
  const c0 = dailyChallenge(days[0]);
  const m = startChallenge(c0, c0.upgrades.slice(0, CH_PICKS));
  const offers = Array.from({ length: 40 }, () => rollOffer(5, m.player)).flat();
  check(
    "challenge",
    "a fight: round 1, both healths, its row placed, your picks held, only the day's units dealt, no upgrade rounds",
    m.round === 1 && m.board.hp.player === c0.hp && m.board.hp.enemy === c0.foeHp && sideUnits(m.board, "enemy").length === c0.row.length &&
      c0.upgrades.slice(0, CH_PICKS).every((id) => m.player.active.includes(id)) && offers.every((k) => c0.units.includes(k)) && m.board.rules?.upgrades === false,
    { offers: [...new Set(offers)], units: c0.units },
  );
}

// --- A prismatic for every unit (2026-12-03) ---------------------------------
{
  // One unit's traits and stats with and without an upgrade (a Guard beside it, unaffected).
  const pair = (unit: U, id: string) => {
    const off = setup([unit, "guard"], ["guard"]);
    const on = setup([unit, "guard"], ["guard"], [id]);
    const n = (t: UnitTraits | undefined, k: keyof UnitTraits) => Number(t?.[k] ?? 0);
    return { off: off.p[0], on: on.p[0], d: (k: keyof UnitTraits) => n(on.p[0].traits, k) - n(off.p[0].traits, k), guardSame: off.p[1].atk === on.p[1].atk && off.p[1].maxHp === on.p[1].maxHp && JSON.stringify(off.p[1].traits) === JSON.stringify(on.p[1].traits) };
  };
  const g = pair("guard", "unyielding");
  check("unyielding", "Guards take 2 less per hit and gain +6 health", g.d("damageReduction") === 2 && g.on.maxHp - g.off.maxHp === 6);
  const st = pair("striker", "blitz");
  check("blitz", "Strikers charge every new enemy, Charge +7", !!st.on.traits?.chargeEach && st.d("openingBonus") === 7 && st.guardSame);
  const sk = pair("skirmisher", "phantom");
  check("phantom", "Skirmishers dodge once more, Riposte +2", sk.d("dodges") === 1 && sk.d("riposte") === 2 && sk.guardSame);
  const be = pair("berserker", "rampage");
  check("rampage", "Berserkers +5/+4, Overflow in full and chaining", be.on.atk - be.off.atk === 5 && be.on.maxHp - be.off.maxHp === 4 && !!be.on.traits?.cleaveFull && !!be.on.traits?.cleaveChain && be.guardSame);
  const he = pair("herald", "war-hymn");
  check("war-hymn", "Heralds' Rally +5 attack and +5 health", he.d("rally") === 5 && he.d("rallyHp") === 5 && he.guardSame);
  const la = pair("lancer", "piercing-line");
  check("piercing-line", "Lancers' Impale +3 and through the whole row", la.d("pierce") === 3 && la.d("pierceDeeper") >= 4 && la.guardSame);
  // In a fight: a Lancer leading against a row of four impales every unit behind its target.
  const lf = setup([{ key: "lancer", atk: 1, hp: 99 }], [{ key: "bulwark", hp: 99 }, { key: "bulwark", hp: 99 }, { key: "bulwark", hp: 99 }, { key: "bulwark", hp: 99 }], ["piercing-line"]);
  const first = attacks(resolveRound(lf.board)).filter((a) => a.attacker === lf.p[0].id && a.tag === "pierce");
  check("piercing-line", "one blow impales all three behind", new Set(first.map((a) => a.target)).size === 3, first.length);
  const me = pair("medic", "miracle");
  check("miracle", "Medics' Mend +5 and three more a round", me.d("mend") === 5 && me.d("mendMore") === 3 && me.guardSame);
  const wa = pair("warden", "lightwall");
  check("lightwall", "Wardens' Barrier +6 and two more units ahead", wa.d("barrier") === 6 && wa.d("barrierReach") === 2 && wa.guardSame);
  const ac = pair("acolyte", "martyr");
  check("martyr", "Acolytes' Lifebond doubled, +8 health", ac.d("lifebond") === 1 && ac.on.maxHp - ac.off.maxHp === 8 && ac.guardSame);
  const se = pair("sentinel", "reckoning");
  check("reckoning", "Sentinels reflect 40% more and take 1 less per hit", se.d("reflect") === 40 && se.d("damageReduction") === 1 && se.guardSame);
  const bc = pair("beacon", "lighthouse");
  check("lighthouse", "Beacons relay ×1 more, +3 attack, +10 health", bc.d("relay") === 100 && bc.on.atk - bc.off.atk === 3 && bc.on.maxHp - bc.off.maxHp === 10 && bc.guardSame);
  const kn = pair({ key: "knight", merges: KNIGHT_AT }, "order-of-the-realm");
  check("order-of-the-realm", "Knights +6 attack, +12 health, 1 more armour", kn.on.atk - kn.off.atk === 6 && kn.on.maxHp - kn.off.maxHp === 12 && kn.d("damageReduction") === 1 && kn.guardSame);
}

// --- Trade units and class bonuses (2026-12-03) -------------------------------
{
  // Class bonus: 5 of one class, whatever else is on the row.
  check("synergy", "5 Defense units beside 2 others is Iron Line", synergyOf([{ key: "guard" }, { key: "bulwark" }, { key: "guard" }, { key: "striker" }, { key: "sentinel" }, { key: "medic" }, { key: "guard" }], 8) === "defense");
  check("synergy", "4 of a class isn't", synergyOf([{ key: "guard" }, { key: "bulwark" }, { key: "guard" }, { key: "striker" }, { key: "sentinel" }], 8) === null);
  // Hoarder: stats from gold held.
  const rich = setup(["hoarder"], ["guard"], [], { aug: { econ: { gold: 12, slots: 5, incomes: 0 } } });
  const poor = setup(["hoarder"], ["guard"]);
  check("hoarder", "+1 attack and +2 health per 4 gold held (12)", rich.p[0].atk - poor.p[0].atk === 3 && rich.p[0].maxHp - poor.p[0].maxHp === 6, [rich.p[0].atk, poor.p[0].atk]);
  // Golden golem: a gold level gives it twice a level's stats.
  const g = setup(["golem", "guard"], ["guard"]);
  const golemBefore = g.p[0].baseAtk;
  const guardBefore = g.p[1].baseAtk;
  levelUp(g.p[0], 1, { state: g.pAug, board: g.board, side: PLAYER, id: "gold" });
  levelUp(g.p[1], 1, { state: g.pAug, board: g.board, side: PLAYER, id: "gold" });
  const gg = mergeGain("golem", mergeRatioFor(createAugmentState()), 0);
  check("golem", "a gold level gives the Golem twice a level's stats, a Guard once", g.p[0].baseAtk - golemBefore === 2 * gg.atk && g.p[1].baseAtk - guardBefore === mergeGain("guard", mergeRatioFor(createAugmentState()), 0).atk);
  // Round-end gold: Merchants, the Levy, the Trade Guild.
  const trade = (mine: U[], theirs: U[]) => {
    const s = setup(mine, theirs, [], { aug: { econ: { gold: 0, slots: 5, incomes: 0 } } });
    econOf(s.eAug);
    const r = resolveRound(s.board);
    settleTrade(r, s.board, s.pAug, s.eAug);
    return { p: econOf(s.pAug), e: econOf(s.eAug), r };
  };
  const m = trade([{ key: "guard", hp: 99, atk: 20 }, "merchant"], ["guard"]);
  check("merchant", "a standing Merchant earns 2 next round", m.p.trade === 2, m.p.trade);
  const t = trade([{ key: "guard", hp: 99, atk: 20 }, "taxman"], ["guard"]);
  check("taxman", "a standing Tax collector: +2 for you, nothing from them", t.p.trade === 2 && !t.e.taxed, [t.p.trade, t.e.taxed]);
  const before = earnings(t.e);
  check("taxman", "the enemy's next income is untouched", before === ECON.income, before);
  const guild = trade([{ key: "merchant", hp: 99, atk: 20 }, "merchant", "hoarder", "golem", "taxman"], ["guard"]);
  check("guild", "a Trade Guild: +2 gold and interest up to +3", guild.p.guild === true && (guild.p.trade ?? 0) >= 2 + 2 + 1 && interestOf(30, true) === 3 && interestOf(30) === 2, guild.p);
  const b = trade([{ key: "bounty", atk: 30, hp: 99 }], ["guard", "guard", "guard", "guard", "guard"]);
  check("bounty", "kills pay 1 each, up to 3 a round", b.p.trade === 3, b.p.trade);

  // A prismatic for every Trade unit (2026-12-05).
  const tradeWith = (mine: U[], theirs: U[], ups: string[]) => {
    const s = setup(mine, theirs, ups, { aug: { econ: { gold: 0, slots: 5, incomes: 0 } } });
    econOf(s.eAug);
    settleTrade(resolveRound(s.board), s.board, s.pAug, s.eAug);
    return { p: econOf(s.pAug), e: econOf(s.eAug) };
  };
  const tr = tradeWith([{ key: "guard", hp: 99, atk: 20 }, "merchant"], ["guard"], ["trade-route"]);
  check("trade-route", "a standing Merchant earns 4, not 2", tr.p.trade === 4, tr.p.trade);
  const hoard = (ups: string[]) => setup(["hoarder"], ["guard"], ups, { aug: { econ: { gold: 30, slots: 5, incomes: 0 } } }).p[0];
  const plain = hoard([]), dragon = hoard(["dragons-hoard"]);
  check("dragons-hoard", "30 gold: +5 attack plain (capped), +9 with the hoard (per 3, cap 9)", plain.atk - poor.p[0].atk === 5 && dragon.atk - poor.p[0].atk === 9 && dragon.maxHp - poor.p[0].maxHp === 18, [plain.atk, dragon.atk, poor.p[0].atk]);
  const doa = tradeWith([{ key: "bounty", atk: 30, hp: 99 }], ["guard", "guard", "guard", "guard", "guard"], ["dead-or-alive"]);
  check("dead-or-alive", "five kills pay 2 each, no cap", doa.p.trade === 10, doa.p.trade);
  const il = tradeWith([{ key: "guard", hp: 99, atk: 20 }, "taxman"], ["guard"], ["iron-ledger"]);
  check("iron-ledger", "the best collector earns twice (+4), the enemy loses nothing", il.p.trade === 4 && !il.e.taxed, [il.p.trade, il.e.taxed]);
  // Balance review fixes (2026-12-05).
  const two = trade([{ key: "guard", hp: 99, atk: 20 }, "taxman", "taxman"], ["guard"]);
  check("taxman", "a second Tax collector earns you +1 more", !two.e.taxed && two.p.trade === 3, [two.p.trade, two.e.taxed]);
  const big = trade([{ key: "guard", hp: 99, atk: 20 }, { key: "taxman", merges: 20 }], ["guard"]);
  check("taxman", "a collection is never more than LEVY_CAP", big.p.trade === LEVY_CAP && !big.e.taxed, big.p.trade);
  const rich2 = trade([{ key: "guard", hp: 99, atk: 30 }, { key: "merchant", merges: 9 }, { key: "merchant", merges: 9 }, { key: "merchant", merges: 9 }, { key: "merchant", merges: 9 }], ["guard"]);
  check("merchant", "Merchants add (Lv10 standing: 3+1 = 4 each), and Trade gold stops at TRADE_GOLD_CAP", merchantGold(9, true, false) === 4 && merchantGold(9, true, true) === 6 && rich2.p.trade === TRADE_GOLD_CAP, [merchantGold(9, true, true), rich2.p.trade]);
  check("economy", "a gold level past the cap costs 2 more per level over it", levelCost(9, 10) === 13 + 2 && levelCost(19, 10) === 23 + 22 && levelCost(8, 10) === 12, [levelCost(9, 10), levelCost(19, 10)]);
  const mc = setup(["golem", "guard"], ["guard"], ["midas-core"]);
  const mcGolem = mc.p[0].baseAtk, mcGuard = mc.p[1].baseAtk;
  levelUp(mc.p[0], 1, { state: mc.pAug, board: mc.board, side: PLAYER, id: "gold" });
  levelUp(mc.p[1], 1, { state: mc.pAug, board: mc.board, side: PLAYER, id: "gold" });
  check("midas-core", "a gold level gives the Golem 4× a level's stats, a Guard still once", mc.p[0].baseAtk - mcGolem === 4 * gg.atk && mc.p[1].baseAtk - mcGuard === mergeGain("guard", mergeRatioFor(createAugmentState()), 0).atk, [mc.p[0].baseAtk - mcGolem, gg.atk]);
}

// --- Hard's opening (2026-12-17) ------------------------------------------------
{
  // Hard bought nothing for four rounds: its gold floor was more than it earned.
  let worst1 = 9;
  let worst3 = 9;
  for (let i = 0; i < 20; i++) {
    const b = newBoard();
    const me = createAugmentState();
    const opp = createAugmentState();
    for (let round = 1; round <= 3; round++) {
      earnRound(me);
      aiEconomyCommit(b, ENEMY, me, round, { difficulty: "hard", oppAug: opp, scout: b });
      refreshForRound(b, opp, me);
      // Levels, not units: a merge is as good a buy as another body.
      const n = occupants(b, ENEMY, 0).reduce((sum, u) => sum + u.merges + 1, 0);
      if (round === 1) worst1 = Math.min(worst1, n);
      if (round === 3) worst3 = Math.min(worst3, n);
    }
  }
  check("hard", "Hard buys from round 1, and has at least 3 levels on its row by round 3", worst1 >= 1 && worst3 >= 3, [worst1, worst3]);
}

// --- The gaps (2026-12-17): economy, Trade units, armour, comebacks ---------------
{
  const purse = (ups: string[], gold = 0) => {
    const a = createAugmentState();
    econOf(a).gold = gold;
    for (const id of ups) takeAugment(a, id, []);
    return { a, e: econOf(a) };
  };
  const b = purse(["bargain"], 4);
  const free = cardPrice(b.e);
  payCard(b.e);
  const first = cardPrice(b.e);
  const canBuy = affordable(b.e);
  payCard(b.e);
  const second = cardPrice(b.e);
  const left = b.e.gold;
  earnRound(b.a);
  payCard(b.e);
  check("bargain", "after the free card, the first costs 1, the next 2, and it's back next round", free === 0 && first === 1 && second === 2 && canBuy === 2 && left === 3 && cardPrice(b.e) === 1, [free, first, second, canBuy, left]);
  check("bargain", "5 gold takes 4 cards (free, 1 + 2 + 2)", affordable(purse(["bargain"], 5).e) === 4);

  const t = purse(["training-grounds"]);
  check("training-grounds", "gold levels cost 2 less (Lv1 2, Lv10 at the cap 13)", levelCost(0, 10, t.e) === 2 && levelCost(9, 10, t.e) === levelCost(9, 10) - 2, [levelCost(0, 10, t.e), levelCost(9, 10, t.e)]);

  const ud = delta(["guard", "medic"], ["guard"], ["underdog"], 1, { aug: { lost: true } });
  const up = delta(["guard", "medic"], ["guard"], ["underdog"], 1);
  check("underdog", "+1/+2 after a lost round, nothing otherwise", ud.atk === 1 && ud.hp === 2 && up.atk === 0 && up.hp === 0, [ud.atk, ud.hp, up.atk]);
  const l = setup(["guard"], [{ key: "berserker", atk: 10, hp: 99 }], ["underdog"]);
  const lr = resolveRound(l.board);
  settleRound(lr, PLAYER, l.pAug, l.board);
  settleRound(lr, ENEMY, l.eAug, l.board);
  check("underdog", "a lost round sets it, a won one clears it", l.pAug.lost === true && l.eAug.lost === false, [l.pAug.lost, l.eAug.lost]);
  const wire = unpackCommit(JSON.parse(JSON.stringify(packCommit(1, l.board.slots.player.map((x) => x.filter((u): u is Unit => !!u)), l.pAug))), ENEMY, 1);
  check("underdog", "it travels in an online commit", wire.aug.lost === true);

  const ms = setup([{ key: "guard", hp: 99, atk: 20 }, "merchant"], ["guard"], ["market-stall"]);
  settleTrade(resolveRound(ms.board), ms.board, ms.pAug, ms.eAug);
  check("market-stall", "+3 health, and a standing Merchant earns 3", ms.p[1].maxHp === base("merchant").maxHp + 3 && econOf(ms.pAug).trade === 3, [ms.p[1].maxHp, econOf(ms.pAug).trade]);
  const fell = setup(["merchant"], [{ key: "berserker", atk: 50, hp: 99 }], ["market-stall"]);
  settleTrade(resolveRound(fell.board), fell.board, fell.pAug, fell.eAug);
  check("market-stall", "a fallen one earns its usual 1", econOf(fell.pAug).trade === 1, econOf(fell.pAug).trade);

  const pg = delta(["hoarder"], ["guard"], ["piggy-bank"], 0);
  check("piggy-bank", "8 more gold counted: +2/+4 with none held", pg.atk === 2 && pg.hp === 4, [pg.atk, pg.hp]);
  const only = (id: string, key: string, atk: number, hp: number) => {
    const on = delta([key, "guard"], ["guard"], [id], 0);
    const off = delta([key, "guard"], ["guard"], [id], 1);
    check(id, `+${atk}/+${hp} for ${key}, nothing for a Guard`, on.atk === atk && on.hp === hp && off.atk === 0 && off.hp === 0, [on.atk, on.hp, off.atk, off.hp]);
  };
  only("wanted-poster", "bounty", 2, 1);
  only("armed-escort", "taxman", 1, 3);
  only("gilded-core", "golem", 2, 3);
  for (const k of ["merchant", "hoarder", "bounty", "taxman", "golem"]) only("guild-charter", k, 1, 2);

  const ci = purse(["compound-interest"]).e;
  const ints = [3, 4, 12, 20, 99].map((g) => interestOf(g, false, ci));
  check("compound-interest", "+1 per 4 held, up to +5", ints.join() === "0,1,3,5,5", ints);

  const wb = purse(["war-bonds"]);
  const now = wb.e.gold;
  const paid = [1, 2, 3].map(() => {
    wb.e.gold = 0;
    return earnRound(wb.a).upgrades;
  });
  check("war-bonds", "3 gold now, 3 at each of the next two rounds, then none", now === 3 && paid.join() === "3,3,0", [now, paid]);

  // Armour breaker: a Knight's armour, and a shield.
  const hit = (ups: string[], foe: U, foeUps: string[] = []) => {
    const s = setup([{ key: "bulwark", atk: 6, hp: 99 }], [foe], ups, { enemyUps: foeUps });
    const a = attacks(resolveRound(s.board)).find((x) => x.attacker === s.p[0].id)!;
    return { damage: a.damage, shieldLeft: a.shieldLeft };
  };
  const armoured: U = { key: "knight", atk: 0, hp: 99 };
  check("armour-breaker", "a 6 blow does 6 to a Knight's 1 armour, not 5", hit([], armoured).damage === 5 && hit(["armour-breaker"], armoured).damage === 6, [hit([], armoured), hit(["armour-breaker"], armoured)]);
  const wardenFoe: U = { key: "warden", atk: 0, hp: 99 };
  const soaked = hit([], wardenFoe, ["thick-barrier"]);
  const broken = hit(["armour-breaker"], wardenFoe, ["thick-barrier"]);
  check("armour-breaker", "a 10 shield stops 6 of 6; with it, 5 of 6", soaked.damage === 0 && soaked.shieldLeft === 4 && broken.damage === 1 && broken.shieldLeft === 0, [soaked, broken]);

  const res = (hp: number) => {
    const s = setup(["guard"], [{ key: "berserker", atk: 10, hp: 99 }], ["last-reserves"], { hp });
    settleRound(resolveRound(s.board), PLAYER, s.pAug, s.board);
    return s;
  };
  const low = res(105);
  const high = res(200);
  const got = earnRound(low.pAug).upgrades;
  settleRound(resolveRound(low.board), PLAYER, low.pAug, low.board);
  check("last-reserves", "16 gold the first time a round ends below half health, once", got === 16 && earnRound(low.pAug).upgrades === 0 && earnRound(high.pAug).upgrades === 0, got);

  const f = setup([{ key: "skirmisher", atk: 5, hp: 50 }], [{ key: "guard", atk: 3, hp: 40 }], ["feint"]);
  const fr = resolveRound(f.board);
  const swings = attacks(fr).filter((a) => a.attacker === f.p[0].id && !a.tag).map((a) => a.damage);
  check("feint", "+1/+3, and +6 attack after the dodge", f.p[0].atk === 6 && f.p[0].maxHp === 53 && swings[0] === 6 && swings[1] === 12 && buffs(fr).some((x) => x.label === "Feint" && x.atk === 6), swings);
}

// --- Round events ------------------------------------------------------------

{
  const rounds = Array.from({ length: 40 }, (_, i) => i + 1);
  const evs = rounds.filter(isEventRound);
  check("events", "rounds 4, 8, 13, 16, 20, 25…, never an upgrade round", evs.slice(0, 6).join() === "4,8,13,16,20,25" && evs.every((r) => !isAugmentRound(r)) && nextEventRound(8) === 13, evs);

  const deal = (id: string, gift?: string): EventDeal => ({ round: 4, ids: [id], first: PLAYER, ...(gift ? { gift } : {}) });
  const seen = new Set<string>();
  const take = (id: string, gift?: string) => {
    seen.add(id);
    const s = setup(["guard", "striker"], ["guard"], [], { aug: createAugmentState() });
    econOf(s.pAug);
    s.board.hp.player = 100;
    const was = { gold: s.pAug.econ!.gold, slots: s.pAug.econ!.slots, merges: s.p[0].merges, pay: earnings(s.pAug.econ!), atk: s.p.map((u) => u.atk), hp: s.p.map((u) => u.maxHp) };
    takeEvent(id, deal(id, gift), s.board, PLAYER, s.pAug, 200);
    refreshForRound(s.board, s.pAug, s.eAug);
    return { s, e: s.pAug.econ!, was };
  };
  const t = take("treasure");
  check("treasure", "6 gold", t.e.gold - t.was.gold === EVENT_GOLD);
  const mi = take("mine");
  const pays = [earnRound(mi.s.pAug).upgrades, earnRound(mi.s.pAug).upgrades];
  check("mine", "1 gold every round, and income still costs the same", pays.join() === "1,1" && incomeCost(mi.e) === ECON.income1, pays);
  const ho = take("hospital");
  check("hospital", "20% of the start back, never past it", ho.s.board.hp.player === 140 && (takeEvent("hospital", deal("hospital"), Object.assign(ho.s.board, { hp: { player: 195, enemy: 200 } }), PLAYER, ho.s.pAug, 200), ho.s.board.hp.player === 200));
  const la = take("land");
  check("land", "a slot, on the board at once", la.e.slots === la.was.slots + 1 && capacityOf(la.s.board, PLAYER) === la.e.slots);
  const pr = take("promotion");
  check("promotion", "the front unit gains a level", pr.s.p[0].merges === pr.was.merges + EVENT_PROMOTE && pr.s.p[1].merges === 0);
  const gi = take("gift", "whetstone");
  check("gift", "the silver upgrade on the card", gi.s.pAug.active.join() === "whetstone");
  const sa = take("sale");
  check("sale", "the next unit sells for triple", sellValue(4, sa.e) === sellValue(4) * 3);
  const fe = take("feast");
  check("feast", "+4/+8 for every unit", fe.s.p.every((u, i) => u.atk - fe.was.atk[i] === FEAST.atk && u.maxHp - fe.was.hp[i] === FEAST.hp));
  settleRound(resolveRound(fe.s.board), PLAYER, fe.s.pAug, fe.s.board);
  refreshForRound(fe.s.board, fe.s.pAug, fe.s.eAug);
  check("feast", "gone after the round", fe.s.p.every((u, i) => u.atk === fe.was.atk[i]));
  const re = take("recruit");
  re.e.gold = 10;
  aiEconomyCommit(re.s.board, PLAYER, re.s.pAug, 4, { difficulty: "easy" });
  check("recruit", "2 extra levels, once, with a card", !re.e.recruit && Math.max(...sideUnits(re.s.board, PLAYER).map((u) => u.merges)) >= EVENT_BOOST, sideUnits(re.s.board, PLAYER).map((u) => u.merges));

  // Dealing: the same three from either side, the one behind first.
  const a = createAugmentState(), b = createAugmentState();
  takeAugment(a, "whetstone", []);
  const wrong: string[] = [];
  const counts = new Map<string, number>();
  let ties = 0;
  for (let i = 0; i < 2000; i++) {
    const hp = { player: 60 + (i % 5) * 20, enemy: 100 };
    const one = dealEvent(`s${i}`, 8, { ...newBoard(), hp }, a, b, 200, true);
    const two = dealEvent(`s${i}`, 8, { ...newBoard(), hp: { player: hp.enemy, enemy: hp.player } }, b, a, 200, false);
    if (one.ids.join() !== two.ids.join() || one.gift !== two.gift || one.first === two.first || new Set(one.ids).size !== 3 || one.gift === "whetstone") wrong.push(`s${i}`);
    if (hp.player !== 100 && (one.first === PLAYER) !== hp.player < 100) wrong.push(`first ${i}`);
    if (hp.player === 100 && one.first === PLAYER) ties++;
    for (const id of one.ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  check("events", "both devices deal the same three, and whoever is behind picks first (a tie is a coin toss)", wrong.length === 0 && ties > 150 && ties < 250, [wrong.slice(0, 5), ties]);
  check("events", "each is dealt about as often", EVENTS.every((e) => Math.abs((counts.get(e.id) ?? 0) / 2000 - 1 / 3) < 0.06), [...counts]);
  const gifts = new Set(Array.from({ length: 2000 }, (_, i) => dealEvent(`g${i}`, 8, newBoard(), a, b, 200)).flatMap((d) => d.gift ?? []));
  check("events", "free upgrades help any row", gifts.size >= 4 && !["adrenaline", "precision-strikes", "reinforced-plating", "iron-will", "market-stall"].some((id) => gifts.has(id)), [...gifts]);
  const healthy = Array.from({ length: 300 }, (_, i) => dealEvent(`h${i}`, 4, newBoard(), a, b, 200, true, false)).flatMap((d) => d.ids);
  check("events", "no hospital at full health, no free upgrade with upgrades off", !healthy.includes("hospital") && !healthy.includes("gift"));
  const st = createAugmentState();
  takeEvent("feast", deal("feast"), newBoard(), PLAYER, st, 200);
  const sent = unpackCommit(JSON.parse(JSON.stringify(packCommit(4, [[]], st))), ENEMY, 1).aug;
  check("events", "arrives with an online commit", sent.feast === true && eventTaken(sent, 4) === "feast");
  check("events", "the setting survives on the board", rulesOf(cloneBoard(newBoard({ events: false }))).events === false && rulesOf(newBoard()).events === true);
  for (const e of EVENTS) check("events", `${e.id} has a check`, seen.has(e.id));
}

// --- Commanders --------------------------------------------------------------

{
  // Switched off in the game; switched on here so the parked code keeps working.
  setCommanders(true);
  const seen = new Set<string>();
  const led = (id: string) => {
    seen.add(id);
    const s = createAugmentState();
    econOf(s);
    takeCommander(s, id);
    return s;
  };
  const row: U[] = ["guard", "herald", "medic", "warden", "acolyte"];
  const bare = setup(row, ["guard"]);
  const under = (id: string, r = row) => setup(r, ["guard"], [], { aug: led(id) });
  const relay = (s: Setup) => s.p[1].traits?.relay ?? 0;

  const on = (id: string) => ({ ...led(id), powerOn: true });
  const cap = under("captain").p;
  const last = row.length - 1;
  check("captain", "front +2/+4, back unit −2 attack, the rest unchanged", cap[0].atk - bare.p[0].atk === CAPTAIN.atk && cap[0].maxHp - bare.p[0].maxHp === CAPTAIN.hp && cap[last].atk === Math.max(0, bare.p[last].atk - CAPTAIN.rear) && cap.slice(1, last).every((u, i) => u.atk === bare.p[i + 1].atk && u.maxHp === bare.p[i + 1].maxHp));
  const bs = setup(row, ["guard"], [], { aug: on("captain") }).p[0];
  check("captain", "Broadside: front strikes first, its first blow doubled", !!bs.traits?.firstStrike && bs.traits?.openingBonus === bs.atk);

  const three: U[] = ["guard", "herald", "medic", "warden", "striker"];
  const ch = setup(three, ["guard"], [], { aug: led("chaplain") }).p;
  const plain = setup(three, ["guard"]).p;
  const gain = (i: number, k: "rally" | "mend" | "barrier") => (ch[i].traits?.[k] ?? 0) - (plain[i].traits?.[k] ?? 0);
  check("chaplain", "Rally, Mend and Barrier 2 stronger, Beacons ×0.2, Attack units −1", gain(1, "rally") === CHAPLAIN_BONUS && gain(2, "mend") === CHAPLAIN_BONUS && gain(3, "barrier") === CHAPLAIN_BONUS && relay(under("chaplain", ["guard", "beacon"])) - relay(setup(["guard", "beacon"], ["guard"])) === CHAPLAIN_RELAY && ch[4].atk === plain[4].atk - CHAPLAIN_ATTACK && ch[0].atk === plain[0].atk, ch.map((u) => u.traits));
  const sanct = under("chaplain").p;
  check("chaplain", "Sanctuary with 4 Support units", sanct[1].auras.includes("syn-support") && !bare.p[1].auras.includes("syn-support"));
  const mir = setup(["guard"], ["berserker", "berserker", "berserker"], [], { aug: on("chaplain") });
  const mirEv = resolveRound(mir.board).ticks.flatMap((t) => t.events).filter((e): e is AttackEvent => e.type === "attack" && !!e.revived);
  check("chaplain", "Miracle: a fall stands back up once, on a third", mirEv.length === 1 && mirEv[0].revived === Math.ceil(mir.p[0].maxHp / 3), mirEv);

  const qm = led("quartermaster");
  check("quartermaster", "5 slots to start, and the next costs what a 6th does", qm.econ!.slots === ECON.startSlots + 1 && slotCost(qm.econ!) === ECON.slot + ECON.slotStep);
  check("quartermaster", "a hand of 4", rollOffer(5, qm).length === QUARTERMASTER_HAND && rollOffer(5).length === 5);
  const qb = setup(["archer", "golem"], ["guard"], [], { aug: led("quartermaster") });
  const early = usePower(qb.pAug, qb.board, PLAYER, POWER_FROM - 1);
  const fired = usePower(qb.pAug, qb.board, PLAYER, POWER_FROM);
  const hand = rollOffer(5, qb.pAug);
  check("quartermaster", "Resupply: 5 cards of the row's types, the first free, from round 3", !early && fired && hand.length === 5 && hand.every((k) => k === "archer" || k === "golem") && cardPrice(qb.pAug.econ!) === 0, hand);
  check("commanders", "a power is ready again 5 rounds later", !powerReady(qb.pAug, POWER_FROM + POWER_COOLDOWN - 1) && powerReady(qb.pAug, POWER_FROM + POWER_COOLDOWN));

  const bk = led("banker").econ!;
  const ints = [BANKER_PER - 1, BANKER_PER, BANKER_PER * 3, 99].map((g) => interestOf(g, false, bk));
  check("banker", "+1 per 5 gold, up to +3", ints.join() === "0,1,3,3", ints);
  const both = led("banker");
  takeAugment(both, "compound-interest", []);
  check("banker", "adds to Compound interest: per 4, up to +6", interestOf(99, false, both.econ!) === 6 && interestOf(4, false, both.econ!) === 1);
  const loan = led("banker");
  const g0 = loan.econ!.gold;
  usePower(loan, newBoard(), PLAYER, POWER_FROM);
  const pays = Array.from({ length: 6 }, () => earnRound(loan).loan);
  check("banker", "Loan: +10 now, then 2 less for 5 rounds", loan.econ!.gold > g0 && pays.join() === "2,2,2,2,2,0", pays);
  const lostBig = (id?: string) => {
    const s = setup(["guard"], ["berserker", "berserker", "berserker"], [], id ? { aug: led(id) } : {});
    settleRound({ ...resolveRound(s.board), lead: 999 }, PLAYER, s.pAug, s.board);
    return s.pAug.econ!.lossBonus ?? 0;
  };
  check("banker", "no catch-up gold", lostBig("banker") === 0 && lostBig() === ECON.lossGold);

  const dm = setup(["guard", "guard", "striker"], ["guard"], [], { aug: led("drillmaster") });
  check("drillmaster", "merges 2 levels past the cap", mergeCapFor(dm.board, PLAYER) === levelCapOf(dm.board) - 1 + DRILL_PAST_CAP && mergeCapFor(dm.board, ENEMY) === levelCapOf(dm.board) - 1);
  dm.p[0].merges = 3;
  dm.p[1].merges = 1;
  usePower(dm.pAug, dm.board, PLAYER, POWER_FROM);
  check("drillmaster", "Double time: the lowest-level unit, front-most on a tie, gains its levels", dm.p[2].merges === DOUBLE_TIME && dm.p[1].merges === 1 && dm.p[0].merges === 3, dm.p.map((u) => u.merges));

  check("gambler", "one more free reroll", unitRerollsFor(led("gambler")) === UNIT_REROLLS + 1);
  const loss = (aug?: Partial<AugmentState>) => resolveRound(setup(["berserker", "berserker", "berserker"], ["squire"], [], aug ? { aug } : {}).board).hpLoss;
  check("gambler", "All in: the round's loser takes double", loss(on("gambler")) === 2 * loss() && loss() > 0, [loss(), loss(on("gambler"))]);

  const st = led("strategist");
  const when = Array.from({ length: 12 }, (_, i) => i + 1).filter((r) => isAugmentRound(r, st));
  check("strategist", "upgrades every 4 rounds", when.join() === "4,8,12" && nextAugmentRound(1, st) === 4 && nextAugmentRound(1) === 3, when);
  const up = Array.from({ length: 300 }, (_, i) => [rollRarity(`r${i}`, 2), rollRarity(`r${i}`, 2, st)]);
  const rank = (r: string) => ["silver", "gold", "prismatic"].indexOf(r);
  check("strategist", "choices one rarity higher", up.every(([a, b]) => rank(b) === Math.min(2, rank(a) + 1)));
  const amb = (pow: boolean) => {
    const b = newBoard();
    b.mods = { player: { capacity: 5 }, enemy: { capacity: 5 } };
    (["guard", "bulwark", "guard", "bulwark", "guard"] as U[]).forEach((u, i) => insertUnit(b, PLAYER, 0, i, mk(u, PLAYER)));
    insertUnit(b, ENEMY, 0, 0, mk("guard", ENEMY));
    const pAug = createAugmentState();
    econOf(pAug).slots = 5;
    takeAugment(pAug, "champion", []);
    const eAug = { ...led("strategist"), powerOn: pow };
    refreshForRound(b, pAug, eAug);
    return occupants(b, PLAYER, 0);
  };
  const [ambOff, ambOn] = [amb(false), amb(true)];
  check("strategist", "Ambush: the enemy's class bonus off, no upgrades on its front", ambOff[0].auras.includes("champion") && ambOff[1].auras.includes("syn-defense") && !ambOn[0].auras.includes("champion") && !ambOn[1].auras.some((a) => a.startsWith("syn-")), [ambOff[1].auras, ambOn[1].auras]);

  const salvage = (aug: Partial<AugmentState>, kills: number) => {
    const s = setup(["squire", "squire"], ["bulwark", "bulwark", "bulwark"], [], { aug });
    const res = resolveRound(s.board);
    settleRound({ ...res, kills: { player: kills, enemy: 0 } }, PLAYER, s.pAug, s.board);
    return [res.roundWinner, earnRound(s.pAug).upgrades].join();
  };
  check("scavenger", "a lost round pays 1; Loot 1 an enemy defeated", salvage(led("scavenger"), 0) === "enemy,1" && salvage(on("scavenger"), 5) === "enemy,3", [salvage(led("scavenger"), 0), salvage(on("scavenger"), 1)]);
  const sv = led("scavenger").econ!;
  const worst = Array.from({ length: 15 }, (_, m) => sellValue(m, sv) - ECON.unit * (m + 1));
  check("scavenger", "sells for its levels, never more than the cards cost", sellValue(0, sv) === 1 && sellValue(4, sv) === 5 && sellValue(4) === 3 && worst.every((x) => x <= 0), worst);
  const sentPow = unpackCommit(JSON.parse(JSON.stringify(packCommit(3, [[]], { ...on("captain"), powerAt: 3 }))), ENEMY, 1).aug;
  check("commanders", "a power arrives with an online commit, and lasts one round", sentPow.powerOn === true && sentPow.powerAt === 3 && (settleRound(resolveRound(bare.board), PLAYER, sentPow, bare.board), !sentPow.powerOn));

  const a = dealCommanders("seed", "p1");
  check("commanders", "three different, the same after a reload", new Set(a.map((c) => c.id)).size === 3 && dealCommanders("seed", "p1").map((c) => c.id).join() === a.map((c) => c.id).join());
  const counts = new Map<string, number>();
  for (let i = 0; i < 4000; i++) for (const c of dealCommanders(`s${i}`, "player")) counts.set(c.id, (counts.get(c.id) ?? 0) + 1);
  check("commanders", "each is dealt about as often", COMMANDERS.every((c) => Math.abs((counts.get(c.id) ?? 0) / 4000 - 3 / 8) < 0.05), [...counts]);
  check("commanders", "no Strategist in a match without upgrades", Array.from({ length: 200 }, (_, i) => dealCommanders(`s${i}`, "p", false)).flat().every((c) => c.id !== "strategist"));
  const sent = unpackCommit(JSON.parse(JSON.stringify(packCommit(1, [[]], led("captain")))), ENEMY, 1).aug;
  check("commanders", "arrives with an online commit", sent.commander === "captain");
  check("commanders", "the setting survives on the board", rulesOf(cloneBoard(newBoard({ commanders: false }))).commanders === false && rulesOf(newBoard()).commanders === true);
  for (const c of COMMANDERS) check("commanders", `${c.id} has a check`, seen.has(c.id) && getCommander(c.id) === c);
  const held = led("scavenger");
  setCommanders(false);
  const none = createAugmentState();
  takeCommander(none, "captain");
  check("commanders", "switched off: none can be taken or fired", !commandersOn() && none.commander === undefined && !powerReady(held, 9) && getCommander("captain") === undefined);
  const arrived = unpackCommit(JSON.parse(JSON.stringify(packCommit(3, [[]], held))), ENEMY, 1).aug;
  check("commanders", "switched off: one held from before is dropped", arrived.commander === undefined && !arrived.econ?.salvage);
}

// --- Pass and play: the two sides swap when the phone does -----------------------

{
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const PIECES = ["guard", "striker", "skirmisher", "lancer", "warden", "acolyte", "sentinel", "golem", "bulwark"];
  const any = () => Array.from({ length: 3 + Math.floor(Math.random() * 5) }, () => PIECES[Math.floor(Math.random() * PIECES.length)]);
  let twice = true;
  let joined = true;
  let fights = true;
  let pools = true;
  for (let i = 0; i < 60; i++) {
    const s = setup(any(), any(), ["sabotage", "thorns"], { enemyUps: ["feint"] });
    s.board.hp = { player: 90, enemy: 170 };
    const fight = { committed: s.board, result: resolveRound(s.board) };
    const back = mirrorBoard(mirrorBoard(s.board));
    twice &&= same(back.slots, s.board.slots) && same(back.hp, s.board.hp);
    // Each player built on their own copy of the round, across from an old enemy row.
    const alone = (b: Board) => {
      const c = cloneBoard(b);
      c.slots.enemy = c.slots.enemy.map((lane) => lane.map(() => null));
      c.hp.enemy = 1;
      return c;
    };
    const both = joinRows(alone(s.board), alone(mirrorBoard(s.board)));
    refreshForRound(both, s.pAug, s.eAug);
    joined &&= same(both.slots.enemy, s.board.slots.enemy) && same(both.slots.player, s.board.slots.player);
    pools &&= both.hp.player === 90 && both.hp.enemy === 170;
    const seen = mirrorFight(fight).result;
    const other = { player: "enemy", enemy: "player" } as const;
    fights &&=
      seen.roundWinner === (fight.result.roundWinner && other[fight.result.roundWinner]) &&
      seen.hpLoss === fight.result.hpLoss &&
      seen.damageDealt.player === fight.result.damageDealt.enemy;
  }
  check("hotseat", "swapping sides twice changes nothing", twice);
  check("hotseat", "the locked row arrives whole, with its upgrades", joined);
  check("hotseat", "both players' own health is kept", pools);
  check("hotseat", "a fight replays the same from either side", fights);
}

// --- The Gauntlet --------------------------------------------------------------

{
  const known = [...FOES, ...BOSSES].every((f) => f.units.every((k) => OFFER_KEYS.includes(k)) && f.upgrades.every(canKeep));
  check("gauntlet", "every opponent's units and upgrades exist", known);
  const carried = ["sharpened-edge", "reinforced-plating"];
  let pairs = true;
  let bosses = true;
  let same = true;
  let health = true;
  let dealt = true;
  let saves = true;
  for (let i = 0; i < 40; i++) {
    let run = { ...newRun(1), stage: "choose" as const, upgrades: carried };
    const met = new Set<string>();
    for (let fight = 0; fight < FIGHTS; fight++) {
      run = { ...run, fight, hp: 63 };
      const two = choicesFor(run);
      same &&= JSON.stringify(two) === JSON.stringify(choicesFor(JSON.parse(JSON.stringify(run))));
      pairs &&= two.length === 2 && two[0].foe.id !== two[1].foe.id && two.some((c) => c.reward.kind === "relic");
      bosses &&= two.every((c) => !!c.foe.boss === isBoss(fight));
      if (isBoss(fight)) two.forEach((c) => met.add(c.foe.id));
      for (const { foe, reward } of two) {
        const m = startFight(run, foe, reward).match!;
        health &&= m.board.hp.player === 63 && m.board.hp.enemy === m.board.foeHp && m.board.startHp === RUN_HP && cloneBoard(m.board).foeHp === m.board.foeHp;
        dealt &&= !isBoss(fight) || foe.id === "mirror" || rollOffer(60, m.enemy).every((k) => foe.units.includes(k));
        const again = JSON.parse(JSON.stringify(m)) as typeof m;
        refreshForRound(again.board, again.player, again.enemy);
        saves &&= JSON.stringify(sideUnits(again.board, "enemy")) === JSON.stringify(sideUnits(m.board, "enemy"));
      }
    }
    bosses &&= met.size === BOSSES.length;
  }
  check("gauntlet", "two different opponents each fight, one with a relic", pairs);
  check("gauntlet", "bosses only on boss fights, all four in a run", bosses);
  check("gauntlet", "a reload shows the same choices", same);
  check("gauntlet", "health carries in, and the enemy has its own", health);
  check("gauntlet", "a boss is only dealt its own units", dealt);
  check("gauntlet", "a saved fight comes back the same", saves);

  const at = (id: string, relics: string[] = []) => startFight({ ...newRun(1), fight: 3, upgrades: carried, relics }, getFoe(id)!, { kind: "gold" }).match!;
  check("gauntlet", "the Wall starts with Iron Line", sideUnits(at("wall").board, "enemy").every((u) => !!u.traits?.shield));
  check("gauntlet", "the Swarm has 8 slots", capacityOf(at("swarm").board, "enemy") === 8);
  check("gauntlet", "the Mirror holds every upgrade you carry", carried.every((id) => at("mirror").enemy.active.includes(id)));
  const wall = at("wall");
  check("gauntlet", "a fight starts with an empty row and deals no upgrades", sideUnits(wall.board, "player").length === 0 && wall.board.rules?.upgrades === false);
  check("gauntlet", "every upgrade carried is held in the fight", carried.every((id) => wall.player.active.includes(id)));
  const office = at("office");
  office.board.slots.enemy[0] = office.board.slots.enemy[0].map(() => null);
  settleTrade(resolveRound(office.board), office.board, office.player, office.enemy);
  check("gauntlet", "the Tax Office levies with no collector standing", office.player.econ?.taxed === 1, office.player.econ?.taxed);

  const withGuard = (m: ReturnType<typeof at>) => {
    insertUnit(m.board, "player", 0, 0, makeUnit("guard", "player"));
    refreshForRound(m.board, m.player, m.enemy);
    return sideUnits(m.board, "player")[0];
  };
  const bare = withGuard(at("wall"));
  const decked = at("wall", ["blade", "buckler", "plume", "purse", "tent", "dice"]);
  const front = withGuard(decked);
  check("gauntlet", "the stat relics add up", front.atk - bare.atk === WHETTED_ATK + PLUME.atk && front.maxHp - bare.maxHp === BUCKLER_HP + PLUME.hp, [front.atk - bare.atk, front.maxHp - bare.maxHp]);
  check("gauntlet", "Deep purse, Camp tent and Bone dice", econOf(decked.player).gold - econOf(at("wall").player).gold === PURSE_GOLD && capacityOf(decked.board, "player") === ECON.startSlots + 1 && unitRerollsFor(decked.player) === UNIT_REROLLS + 1);
  check("gauntlet", "every relic has an icon of its own", new Set(RELICS.map((r) => r.icon)).size === RELICS.length);

  const m = at("wall");
  const started = startFight({ ...newRun(2), fight: 3, upgrades: carried }, getFoe("wall")!, { kind: "relic", relic: "blade" });
  const beaten = endFight(started, { won: true, hp: 20, rounds: 5, board: m.board, player: m.player });
  const offers = spoilsFor(beaten);
  const next = takeSpoils(beaten, offers[0].id);
  check("gauntlet", "a win moves on, heals, gives the relic and adds the upgrade chosen", beaten.stage === "spoils" && next.stage === "choose" && next.fight === 4 && next.hp > 20 && next.relics.includes("blade") && !next.match && next.upgrades.length === carried.length + 1 && next.upgrades.includes(offers[0].id));
  let spoilsOk = true;
  for (let i = 0; i < 30; i++) {
    const r = { ...newRun(1), upgrades: carried, fight: 1 + (i % 7), stage: "spoils" as const };
    const o = spoilsFor(r);
    spoilsOk &&= o.length === SPOILS_CARDS && new Set(o.map((a) => a.id)).size === o.length && o.every((a) => canKeep(a.id) && (a.repeatable || !carried.includes(a.id)));
    spoilsOk &&= JSON.stringify(o.map((a) => a.id)) === JSON.stringify(spoilsFor(JSON.parse(JSON.stringify(r))).map((a) => a.id));
  }
  check("gauntlet", "after a win: three upgrades that can be carried, not already held, the same on a reload", spoilsOk);
  check("gauntlet", "the mini-boss's spoils are prismatic", spoilsFor({ ...newRun(1), fight: 4 }).every((a) => rarityOf(a) === "prismatic"));
  const starters = new Set(["sharpened-edge", "reinforced-plating", "bargain", "legion"]);
  check("gauntlet", "spoils keep to your unlocks", spoilsFor({ ...newRun(1), fight: 1 }, starters).every((a) => starters.has(a.id)));
  const trained = takeSpoils({ ...beaten, reward: { kind: "level" } });
  const trainedFight = startFight(trained, getFoe("raiders")!, { kind: "gold" }).match!;
  check("gauntlet", "Training: the next fight's first card brings extra levels", trained.recruit === REWARD_LEVELS && (econOf(trainedFight.player).recruit ?? 0) >= REWARD_LEVELS && !startFight({ ...trained, recruit: undefined }, getFoe("raiders")!, { kind: "gold" }).match!.player.econ?.recruit);
  check("gauntlet", "a loss ends the run", endFight(started, { won: false, hp: 0, rounds: 5, board: m.board, player: m.player }).stage === "over");
  check("gauntlet", "a run's XP fits one award", TIERS.every((tier) => runXp({ fight: FIGHTS, tier }) <= MAX_MATCH_XP) && runXp({ fight: 0, tier: 3 }) === 0);
  check("gauntlet", "winning a tier opens the next", tiersOpen(0) === 1 && tiersOpen(7) === 1 && tiersOpen(runScore({ fight: FIGHTS, tier: 1 })) === 2 && tiersOpen(MAX_SCORE) === 3);
  check("gauntlet", "choose-a-unit, health-costing and upgrade-choice upgrades aren't carried", !canKeep("field-promotion") && !canKeep("bloodpact") && !canKeep("tactician") && canKeep("sharpened-edge"));
  const rules = readFileSync("../../database.rules.json", "utf8");
  check("gauntlet", "the database accepts the best run", new RegExp(`"run": \\{[^}]*<= ${MAX_SCORE} `).test(rules));
}

// --- Ghost duels ----------------------------------------------------------------

{
  const g = cpuGhost(START_RATING);
  check("ghost", "a CPU ghost records every round it played", g.rounds.length >= MIN_ROUNDS && g.rounds.every((c, i) => c.round === i + 1), g.rounds.length);
  check("ghost", "a recording fits the database's cap", JSON.stringify(g.rounds).length <= MAX_GHOST_CHARS, JSON.stringify(g.rounds).length);
  const wire = JSON.parse(JSON.stringify({ ...g, rounds: JSON.parse(JSON.stringify(g.rounds)) })) as typeof g;
  const ids = new Map<string, string>();
  let same = true;
  for (let r = 1; r <= g.rounds.length; r++) {
    const { lanes, aug } = ghostRow(wire, r, 1, "enemy", ids);
    const want = g.rounds[r - 1].lanes.flat();
    same &&= lanes[0].length === want.length && lanes[0].every((u, i) => u.key === want[i].key && u.merges === want[i].merges && u.baseAtk === want[i].baseAtk);
  }
  check("ghost", "a ghost's rows come back as recorded", same);
  const n = g.rounds.length;
  const past = ghostRow(wire, n + 4, 1, "enemy", new Map());
  const lastLevels = g.rounds[n - 1].lanes.flat().reduce((t, w) => t + w.merges + 1, 0);
  const pastLevels = past.lanes[0].reduce((t, u) => t + u.merges + 1, 0);
  check("ghost", "past its recording, a ghost keeps levelling", past.extra >= 2 && pastLevels === lastLevels + past.extra, [past.extra, lastLevels, pastLevels]);
  check("ghost", "a ghost's power is its levels at round 10", ghostPower(g.rounds) === g.power && g.power > 0);
  check("ghost", "only standard matches are recorded", standardRules(newBoard({})) && !standardRules(newBoard({ startHp: 300 })) && !standardRules(newBoard({ levelCap: 12 })) && !standardRules(newBoard({ events: false })));
  check("ghost", "the rating moves and stays in range", rated(START_RATING, true) > START_RATING && rated(START_RATING, false) < START_RATING && rated(RATING_MIN, false) === RATING_MIN);
  const rules = readFileSync("../../database.rules.json", "utf8");
  check("ghost", "the database's size cap matches the game's", rules.includes(`newData.val().length <= ${MAX_GHOST_CHARS}`));
}

// --- The invite link's QR code ---------------------------------------------------

{
  // Decoded with Apple's Vision reader on 2026-12-17; any change here needs decoding again.
  const m = qrMatrix("https://duel-deck-game.web.app/?join=K7QXM");
  let h = 0x811c9dc5;
  for (const on of m?.flat() ?? []) h = Math.imul(h ^ (on ? 1 : 2), 0x01000193) >>> 0;
  check("qr", "the invite link's code is the one a phone read", m?.length === 29 && h === 2829011766, [m?.length, h]);
  check("qr", "a preview link still fits", !!qrMatrix("https://duel-deck-game--phone-dacn0ter.web.app/?join=K7QXM"));
}

// --- Texts --------------------------------------------------------------------

for (const key of Object.keys(UNITS)) {
  const merges = key === "knight" ? KNIGHT_AT : 0;
  check("text", `${key}'s fixed ability text matches its live one`, abilityText(key, { merges }) === UNITS[key].ability?.text, [abilityText(key, { merges }), UNITS[key].ability?.text]);
}
for (const a of OFFERED_AUGMENTS) {
  check("text", `${a.id}'s text is filled in and short`, !/[{}]/.test(a.description + upgradeText(a, 200)) && a.description.length <= 110, a.description.length);
}

// --- Coverage ----------------------------------------------------------------

for (const a of OFFERED_AUGMENTS) if (!covered.has(a.id)) failures.push(`${a.id}: no check in scripts/upgrades.ts`);

if (failures.length) {
  console.log(`${failures.length} problem${failures.length === 1 ? "" : "s"} (${checks} checks):`);
  for (const f of failures) console.log(`  ✗ ${f}`);
  process.exit(1);
}
console.log(`All ${OFFERED_AUGMENTS.length} offered upgrades and the level cap check out (${checks} checks).`);

