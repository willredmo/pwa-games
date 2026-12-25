// Desync check for online play. Usage: pnpm netcheck [matches=200]
//
// Online, neither device is authoritative: each assembles the round from its
// own row plus the opponent's committed one and runs `resolveRound` itself,
// trusting that both arrive at the same answer. Two things have to hold for
// that, and neither is obvious:
//
//   1. The engine is side-symmetric. Each device is "player" on its own
//      screen, so the two boards are mirror images of each other.
//   2. A commit survives the round trip. The database drops empty arrays,
//      absent keys and undefined, and unit ids are re-minted on arrival
//      (both devices number from zero, so the opponent's would collide), so
//      augment grants have to travel on the units that carry them.
//
// This plays whole matches with two simulated devices exchanging commits
// through a JSON round-trip that strips empty values the way the database
// does, and fails if the two ever disagree about a round.

import { makeUnit, occupants, writeLane } from "../src/engine/board";
import { resolveRound } from "../src/engine/combat";
import type { Side, Unit } from "../src/engine/types";
import { ENEMY, LEVEL_CAP_OPTIONS, PLAYER, chargeNewUpgrades, newBoard, refreshForRound } from "../src/game/match";
import { OFFERED_AUGMENTS as AUGMENTS, aiTarget, applyTarget, createAugmentState, takeAugment, type AugmentState } from "../src/game/augments";
import { settleRound, settleTrade } from "../src/game/roundEnd";
import { buyHeal, earnRound, econOf, slotCost } from "../src/game/economy";
import { COMMANDERS, setCommanders, takeCommander, usePower } from "../src/game/commanders";
import { dealEvent, isEventRound, takeEvent } from "../src/game/events";
import { newUpgradeSeed } from "../src/game/augments";
import { packCommit, unpackCommit, type Commit } from "../src/online/room";

// Commanders are switched off in the game; --commanders plays with them on.
if (process.argv.includes("--commanders")) setCommanders(true);

const MATCHES = Number(process.argv[2]) || 200;
const ROUND_CAP = 14;
const KEYS = ["guard", "striker", "skirmisher", "bulwark", "berserker", "squire", "herald", "lancer", "medic", "warden", "acolyte", "merchant", "hoarder", "bounty", "taxman", "golem"];
const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];
const flip = (s: Side | null) => (s === "player" ? "enemy" : s === "enemy" ? "player" : null);

/** What the database does to a value on the way through: empties disappear. */
const wire = <T,>(v: T): T =>
  JSON.parse(JSON.stringify(v, (_k, x) => (Array.isArray(x) && x.length === 0 ? undefined : x))) as T;

/** One device's view of the round: its own row as `player`, theirs as `enemy`. */
function assemble(mine: Unit[], myAug: AugmentState, theirs: Commit, view: View, cap: number, economy: boolean) {
  const board = newBoard({ levelCap: cap, economy });
  board.hp = { player: view.mine, enemy: view.theirs };
  // Both rows go on a board still at its starting depth, the worst case: a
  // row with a bought 6th-8th slot has to arrive whole (2026-12-17: the app
  // cut the opponent's to 5, and this check cut both alike, so it agreed).
  writeLane(board, PLAYER, 0, mine);
  const { lanes, aug } = unpackCommit(theirs, ENEMY, board.lanes);
  for (let lane = 0; lane < board.lanes; lane++) writeLane(board, ENEMY, lane, lanes[lane]);
  // As in Game's resolveOnline: an upgrade with a pool cost (Bloodpact) is
  // charged here when the opponent's commit first shows it.
  chargeNewUpgrades(board, ENEMY, view.theirUpgrades, aug.active);
  // As in Game's resolveOnline: a gold match adopts the sender's own pool.
  if (aug.econ?.pool !== undefined) board.hp.enemy = aug.econ.pool;
  view.theirUpgrades = [...aug.active];
  view.foe = aug;
  refreshForRound(board, myAug, aug);
  return board;
}

/** One device's idea of both pools, and the opponent's upgrades it has seen. */
interface View {
  mine: number;
  theirs: number;
  theirUpgrades: string[];
  /** The opponent's state as it arrived, then settled and paid here: round events are dealt from it. */
  foe: AugmentState;
}

/**
 * A unit with a random level up to the cap, so Mastery abilities (which only
 * switch on at the match's level cap) are exercised as well as the plain ones.
 */
function grown(key: string, cap: number): Unit {
  const u = makeUnit(key, PLAYER);
  const most = cap - 1;
  u.merges = Math.random() < 0.3 ? most : Math.floor(Math.random() * most);
  u.baseAtk += Math.round(u.merges * u.baseAtk * 0.5);
  u.baseMaxHp += Math.round(u.merges * u.baseMaxHp * 0.5);
  return u;
}

/**
 * Land a choose-a-unit upgrade on a row, as its device would (the AI's
 * choice): level-ups and copies change the row, grants travel on the unit.
 */
function land(state: AugmentState, id: string, row: Unit[], cap: number): Unit[] {
  const b = newBoard({ levelCap: cap });
  writeLane(b, PLAYER, 0, row);
  const t = aiTarget(id, b, PLAYER);
  if (t) applyTarget(state, id, b, PLAYER, t.id);
  return occupants(b, PLAYER, 0);
}

let desyncs = 0;
let rounds = 0;
let events = 0;
/** Rounds with a row past the board's starting 5 slots, so the check is known to cover them. */
let bigRows = 0;
let powered = 0;

for (let m = 0; m < MATCHES; m++) {
  const aAug = createAugmentState();
  const bAug = createAugmentState();
  takeCommander(aAug, pick(COMMANDERS).id);
  takeCommander(bAug, pick(COMMANDERS).id);
  let aRow: Unit[] = [];
  let bRow: Unit[] = [];
  // Each device keeps its own view of both pools, as the app does, so an HP
  // change only one of them makes (Bloodpact's cost) shows up as a desync.
  const viewA: View = { mine: 200, theirs: 200, theirUpgrades: [], foe: createAugmentState() };
  const viewB: View = { mine: 200, theirs: 200, theirUpgrades: [], foe: createAugmentState() };
  const seed = newUpgradeSeed();
  const cap = pick(LEVEL_CAP_OPTIONS);
  // Every match is a gold match (2026-12-03): each purse (and the row size it
  // has paid for) travels on the augment state and must arrive intact.
  const economy = true;
  const rowFor = (aug: AugmentState) => (economy ? econOf(aug).slots : 5);
  const spend = (aug: AugmentState, view: View) => {
    const e = econOf(aug);
    // Heals change a pool both devices track: the gain must arrive with the commit.
    if (Math.random() < 0.4) view.mine += buyHeal(e, view.mine, 200);
    const slot = slotCost(e);
    if (slot !== null && e.gold >= slot && Math.random() < 0.3) {
      e.gold -= slot;
      e.slots++;
    }
    e.gold = Math.max(0, e.gold - Math.floor(Math.random() * 5));
  };

  for (let round = 1; round <= ROUND_CAP; round++) {
    // Each side builds its row privately, as a player would.
    if (economy) {
      earnRound(aAug);
      earnRound(bAug);
      earnRound(viewA.foe);
      earnRound(viewB.foe);
      // A round event: each device deals it from its own copy of both sides.
      if (isEventRound(round)) {
        const at = (row: Unit[], v: View) => {
          const b = newBoard({ levelCap: cap });
          b.hp = { player: v.mine, enemy: v.theirs };
          writeLane(b, PLAYER, 0, row);
          return b;
        };
        const onA = at(aRow, viewA);
        const onB = at(bRow, viewB);
        const da = dealEvent(seed, round, onA, aAug, viewA.foe, 200, true);
        const db = dealEvent(seed, round, onB, bAug, viewB.foe, 200, false);
        events++;
        if (da.ids.join() !== db.ids.join() || da.gift !== db.gift || da.first !== flip(db.first)) {
          desyncs++;
          console.log(`match ${m} round ${round} EVENT DESYNC: ${JSON.stringify(da)} against ${JSON.stringify(db)}`);
          break;
        }
        const ia = pick(da.ids);
        const ib = pick(da.ids.filter((id) => id !== ia));
        takeEvent(ia, da, onA, PLAYER, aAug, 200);
        takeEvent(ib, db, onB, PLAYER, bAug, 200);
        viewA.mine = onA.hp.player;
        viewB.mine = onB.hp.player;
        aRow = occupants(onA, PLAYER, 0);
        bRow = occupants(onB, PLAYER, 0);
      }
      spend(aAug, viewA);
      spend(bAug, viewB);
    }
    for (let i = 0; i < 2; i++) {
      if (aRow.length < rowFor(aAug)) aRow.push(grown(pick(KEYS), cap));
      if (bRow.length < rowFor(bAug)) bRow.push(grown(pick(KEYS), cap));
    }
    // Drill now and then, so it's covered by the round trip too.
    aAug.drill = Math.random() < 0.2 ? 1 + Math.floor(Math.random() * 2) : 0;
    bAug.drill = Math.random() < 0.2 ? 1 + Math.floor(Math.random() * 2) : 0;
    if (round % 3 === 0) {
      // Bloodpact more often than chance, so its pool cost is always covered.
      const choose = () => (Math.random() < 0.25 ? "bloodpact" : pick(AUGMENTS).id);
      const ia = choose();
      const ib = choose();
      viewA.mine = Math.max(1, viewA.mine - takeAugment(aAug, ia, aRow));
      viewB.mine = Math.max(1, viewB.mine - takeAugment(bAug, ib, bRow));
      aRow = land(aAug, ia, aRow, cap);
      bRow = land(bAug, ib, bRow, cap);
    }

    // Commander powers, fired now and then (levels land on the row, the rest rides on the state).
    const fire = (aug: AugmentState, row: Unit[], v: View) => {
      if (Math.random() > 0.5) return row;
      const b = newBoard({ levelCap: cap });
      b.hp = { player: v.mine, enemy: v.theirs };
      writeLane(b, PLAYER, 0, row);
      usePower(aug, b, PLAYER, round);
      return occupants(b, PLAYER, 0);
    };
    aRow = fire(aAug, aRow, viewA);
    bRow = fire(bAug, bRow, viewB);
    if (aAug.powerOn || bAug.powerOn) powered++;

    if (economy) {
      econOf(aAug).pool = viewA.mine;
      econOf(bAug).pool = viewB.mine;
    }
    const aCommit = wire(packCommit(round, [aRow.map((u) => ({ ...u }))], aAug));
    const bCommit = wire(packCommit(round, [bRow.map((u) => ({ ...u }))], bAug));
    const aBoard = assemble(aRow.map((u) => ({ ...u })), aAug, bCommit, viewA, cap, economy);
    const bBoard = assemble(bRow.map((u) => ({ ...u })), bAug, aCommit, viewB, cap, economy);

    const whole = [aBoard, bBoard].every((b, i) => {
      const [mine, theirs] = i === 0 ? [aRow, bRow] : [bRow, aRow];
      return occupants(b, PLAYER, 0).length === mine.length && occupants(b, ENEMY, 0).length === theirs.length;
    });
    if (aRow.length > 5 || bRow.length > 5) bigRows++;

    const ra = resolveRound(aBoard);
    const rb = resolveRound(bBoard);
    rounds++;

    const agree =
      whole &&
      ra.hpLoss === rb.hpLoss &&
      ra.roundWinner === flip(rb.roundWinner) &&
      ra.matchWinner === flip(rb.matchWinner) &&
      ra.board.hp.player === rb.board.hp.enemy &&
      ra.board.hp.enemy === rb.board.hp.player &&
      ra.ticks.length === rb.ticks.length;
    if (!agree) {
      desyncs++;
      if (desyncs <= 5) {
        console.log(
          `match ${m} round ${round} DESYNC${whole ? "" : ` (a row was cut short: ${aRow.length} and ${bRow.length} units sent)`}\n` +
            `  A: winner=${ra.roundWinner} loss=${ra.hpLoss} hp=${JSON.stringify(ra.board.hp)} ticks=${ra.ticks.length}\n` +
            `  B: winner=${rb.roundWinner} loss=${rb.hpLoss} hp=${JSON.stringify(rb.board.hp)} ticks=${rb.ticks.length}`,
        );
      }
      break;
    }

    settleRound(ra, PLAYER, aAug, aBoard);
    settleRound(ra, ENEMY, viewA.foe, aBoard);
    settleRound(rb, PLAYER, bAug, bBoard);
    settleRound(rb, ENEMY, viewB.foe, bBoard);
    // After settling, as in the app: pool healing counts.
    viewA.mine = ra.board.hp.player;
    viewA.theirs = ra.board.hp.enemy;
    viewB.mine = rb.board.hp.player;
    viewB.theirs = rb.board.hp.enemy;
    settleTrade(ra, aBoard, aAug, viewA.foe);
    settleTrade(rb, bBoard, bAug, viewB.foe);
    // Fallen units respawn, carrying any Fortify growth, as in the app.
    aRow = occupants(aBoard, PLAYER, 0).map((u) => ({ ...u }));
    bRow = occupants(bBoard, PLAYER, 0).map((u) => ({ ...u }));
    if (ra.matchWinner) break;
  }
}

console.log(`${desyncs} desync${desyncs === 1 ? "" : "s"} across ${rounds} online rounds in ${MATCHES} matches (${bigRows} with 6+ unit rows, ${events} events, ${powered} with a power on)`);
if (desyncs > 0) process.exit(1);
