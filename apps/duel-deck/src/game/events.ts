import type { Board, Side } from "../engine/types";
import { sideUnits } from "../engine/board";
import { FEAST, getAugment, hash01, hasAugment, levelUp, rarityOf, takeAugment, unitsAffectedBy, type AugmentState } from "./augments";
import { ECON, econOf } from "./economy";
import { STARTER } from "./progression";

// Round events (2026-12-17): as every fourth round opens, both players see the
// same three offers and take one each. Whoever is behind on health picks
// first, and what they take is gone. Dealt from the match's shared seed and
// what both sides hold, so the two devices of a duel deal the same three.
// What was taken rides on the taker's own state, so it saves, travels in their
// commit and swaps with the phone like everything else.

export interface RoundEvent {
  id: string;
  name: string;
  icon: string;
  /** What it's for, in a word or two. */
  tag: string;
  description: string;
}

export const EVENT_GOLD = 6;
export const EVENT_HEAL = 0.2;
export const EVENT_BOOST = 2;
export const EVENT_PROMOTE = 1;
export const EVENT_SALE = 3;
/** Seconds the first player online has before the first offer left is taken for them. */
export const EVENT_SECONDS = 20;

export const EVENTS: RoundEvent[] = [
  { id: "treasure", name: "Buried treasure", icon: "💎", tag: "Gold now", description: `${EVENT_GOLD} gold, right away.` },
  { id: "mine", name: "Gold mine", icon: "⛏️", tag: "Gold later", description: "1 more gold every round, from the next one on." },
  { id: "hospital", name: "Field hospital", icon: "⛺", tag: "Health", description: `Get back ${EVENT_HEAL * 100}% of your starting health.` },
  { id: "land", name: "New ground", icon: "🚩", tag: "Wider row", description: "A free slot for your row." },
  { id: "recruit", name: "Star recruit", icon: "🌠", tag: "Next card", description: `The next card you buy brings ${EVENT_BOOST} extra levels, placed or merged.` },
  { id: "promotion", name: "Promotion", icon: "🏅", tag: "Front unit", description: `Your front unit gains a level.` },
  { id: "gift", name: "Free upgrade", icon: "🎁", tag: "Silver upgrade", description: "" },
  { id: "sale", name: "Fire sale", icon: "🏷️", tag: "Sell one", description: `The next unit you sell pays ${EVENT_SALE} times as much.` },
  { id: "feast", name: "Feast", icon: "🍖", tag: "This round", description: `All your units have +${FEAST.atk} attack and +${FEAST.hp} health this round.` },
];
export const getEvent = (id?: string) => EVENTS.find((e) => e.id === id);

/** Rounds 4, 8, 13, 16, 20, 25…: every fourth, a round later where that's an upgrade round. */
export const isEventRound = (round: number) => (round % 4 === 0 && round % 3 !== 0) || (round > 1 && round % 12 === 1);
export function nextEventRound(round: number): number {
  let r = round + 1;
  while (!isEventRound(r)) r++;
  return r;
}

/** One round's event: saved with the match, since what's dealt depends on both sides before either picks. */
export interface EventDeal {
  round: number;
  ids: string[];
  /** The silver upgrade behind Free upgrade. */
  gift?: string;
  /** The side that picks first. */
  first: Side;
  /** Level on health, so a coin toss decided who picks first. */
  tied?: boolean;
}

/** Silver upgrades anyone can be given: open from level 1, with no unit to choose, held by neither side, and not only for one unit type (a row without it would get nothing). */
export function giftFor(seed: string, round: number, a: AugmentState, b: AugmentState): string | undefined {
  return STARTER.filter((id) => {
    const d = getAugment(id);
    return d && !d.retired && rarityOf(d) === "silver" && !d.target && !d.hpCostShare && unitsAffectedBy(d).length === 0 && !hasAugment(a, id) && !hasAugment(b, id);
  })
    .map((id) => ({ id, at: hash01(`${seed}:gift:${round}:${id}`) }))
    .sort((x, y) => x.at - y.at || (x.id < y.id ? -1 : 1))[0]?.id;
}

/**
 * Deal a round's event. Everything read here is the same on both devices but
 * for which side is which, so `playerIsA` says whether this device's player is
 * the match's first (the host, the first name, or you against the CPU); it
 * only settles a tie on health.
 */
export function dealEvent(seed: string, round: number, board: Board, player: AugmentState, enemy: AugmentState, startHp: number, playerIsA = true, upgrades = true): EventDeal {
  const states = [player, enemy];
  // As shares of full, since a Gauntlet enemy's pool can be smaller.
  const foe = board.foeHp ? Math.round((board.hp.enemy * startHp) / board.foeHp) : board.hp.enemy;
  const low = Math.min(board.hp.player, foe);
  const gift = upgrades ? giftFor(seed, round, player, enemy) : undefined;
  // Only offers that are some use to whoever is left with them.
  const ok = (id: string) =>
    id === "gift" ? !!gift
    : id === "land" ? states.every((s) => econOf(s).slots < ECON.maxSlots)
    : id === "hospital" ? low <= startHp * (1 - EVENT_HEAL)
    : true;
  const ids = EVENTS.filter((e) => ok(e.id))
    .map((e) => ({ id: e.id, at: hash01(`${seed}:event:${round}:${e.id}`) }))
    .sort((x, y) => x.at - y.at)
    .slice(0, 3)
    .map((x) => x.id);
  const gap = board.hp.player - foe;
  const aFirst = hash01(`${seed}:first:${round}`) < 0.5;
  const first: Side = gap < 0 ? "player" : gap > 0 ? "enemy" : aFirst === playerIsA ? "player" : "enemy";
  return { round, ids, ...(gift && ids.includes("gift") ? { gift } : {}), first, ...(gap === 0 ? { tied: true } : {}) };
}

/** What a side took this round, if it has. */
export const eventTaken = (state: AugmentState, round: number) => (state.event?.r === round ? state.event.id : undefined);

/** An offer as it reads on its card: Free upgrade names the upgrade. */
export function eventCard(id: string, deal: EventDeal): RoundEvent {
  const e = getEvent(id)!;
  const gift = id === "gift" ? getAugment(deal.gift ?? "") : undefined;
  return gift ? { ...e, name: gift.name, icon: gift.icon, tag: "Free upgrade", description: gift.description } : e;
}

/** Take an offer. Changes the state, and the side's units and health on `board`; refresh the board after. */
export function takeEvent(id: string, deal: EventDeal, board: Board, side: Side, state: AugmentState, startHp: number): void {
  state.event = { r: deal.round, id };
  const e = econOf(state);
  if (id === "treasure") e.gold += EVENT_GOLD;
  if (id === "mine") e.mine = (e.mine ?? 0) + 1;
  if (id === "hospital") board.hp[side] = Math.min(startHp, board.hp[side] + Math.round(startHp * EVENT_HEAL));
  if (id === "land") e.slots++;
  if (id === "recruit") e.recruit = (e.recruit ?? 0) + EVENT_BOOST;
  if (id === "sale") e.sale = EVENT_SALE;
  if (id === "feast") state.feast = true;
  const front = sideUnits(board, side)[0];
  if (id === "promotion" && front) levelUp(front, EVENT_PROMOTE, { state, board, side, id: "promotion" });
  if (id === "gift" && deal.gift) takeAugment(state, deal.gift, sideUnits(board, side), startHp);
}

/** The CPU's pick of what's left. It doesn't sell, so never the Fire sale if it can help it. */
export function aiEvent(left: string[], board: Board, side: Side, state: AugmentState, round: number, startHp: number, random = false): string {
  if (random) return left[Math.floor(Math.random() * left.length)];
  const hp = board.hp[side] / startHp;
  const full = sideUnits(board, side).length >= econOf(state).slots;
  const value: Record<string, number> = {
    treasure: 6,
    mine: round < 10 ? 7 : round < 17 ? 5 : 2,
    hospital: hp < 0.35 ? 9 : hp < 0.7 ? 5 : 3,
    land: full ? 7 : 4,
    recruit: 6,
    promotion: 4,
    gift: 3,
    feast: hp < 0.2 ? 8 : 3,
    sale: 0,
  };
  return [...left].sort((a, b) => value[b] - value[a])[0];
}
