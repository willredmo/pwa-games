// Battle playback as data: a round's ticks turned into the beats Game plays
// one after another (wind-up, clash, ability, settle), the pacing of each, and
// the board each beat shows. Pure: no React, no canvas, so a script can build
// and time a round's frames without a browser.

import { cloneBoard, findUnitCell } from "../../engine/board";
import type { AttackEvent, BattleEvent, Board, Tick } from "../../engine/types";
import { POSE_MS } from "../../board/anim";
import { isKawaii } from "../../game/kawaii";

// Battle playback pacing. Each tick is three beats: wind-up (lunge toward the
// clash), clash (impact, damage, hold), settle (survivors step forward).
// The waits were cut by about a third in 2.1.2 (the user: "a little slow in between attacks"); swings keep their speed.
export const REVEAL_MS = 450;
/** Wind-up ends at this fraction of the attack pose — where the lunge connects. */
export const CLASH_AT = 0.55;
export const WINDUP_MS = POSE_MS.attack * CLASH_AT;
export const HOLD_MS = 330;
export const HOLD_KILL_MS = 520;
/** The killing blow: the unit is held, white and thrown back, this long before it falls. */
export const KILL_FREEZE_MS = 240;
export const SETTLE_MS = 360;
/**
 * The settle after a tick where nobody fell: nobody steps up, so there's
 * nothing to watch but the HP bars finishing their drain. It was the full
 * SETTLE_MS, about an eighth of every round's playback (scripts/pacing.ts).
 */
export const SETTLE_STILL_MS = 60;
/** Extra freeze on a big blow (ms, before speed scaling). */
export const HIT_STOP_MS = 70;
export const BIG_HIT = 7;
/**
 * An ability beat: playback pauses on death buffs and Charge so the beam,
 * the name and the numbers can be read before the battle moves on.
 */
export const ABILITY_MS = 850;
/** The Striker leaning back before it charges, its label up. */
export const CHARGE_MS = 430;
/** One supporting unit's start-of-round buff (each gets its own beat). */
export const OPENING_BEAT_MS = 650;

/** A Beacon chain's multiplier for labels: "1.5", "2", "3". */
export const ampText = (amp: number) => String(Math.round(amp * 100) / 100);
/** After the main blows, before the first side hit (Overflow, Thorns…) plays. */
export const EXTRA_GAP_MS = 330;
/** The axe's way to the next unit in an Overflow: its damage lands on the second target on arrival. */
export const OVERFLOW_TRAVEL_MS = 260;
/** Between consecutive side hits. */
export const EXTRA_STEP_MS = 300;
/** Extra hold on a clash with an in-swing ability (dodge, Overflow, Riposte). */
export const ABILITY_HOLD_MS = 450;

/** Endure's rebirth plays this long after the blow, once its damage number is up. */
export const ENDURE_DELAY_MS = 280;
/** Upgrades that grant `endure`, in the order a label names them when several are held. */
export const ENDURE_AUGMENTS = ["phoenix", "vanguards-vow", "undying"];
/** Pause on the round-result banner before the next round deals. */
export const RESULT_MS = 1500;

export interface Frame {
  kind: "windup" | "clash" | "settle" | "ability";
  /** Board to show during the beat (pre-blow for windup/clash, snapshot for settle). */
  board: Board;
  events: BattleEvent[];
  duration: number;
}

/**
 * The board after some of a tick's events, before the dead are removed: hits
 * take health off, heals and death buffs add it. Mirrors what combat.ts did,
 * so each beat can show its own changes instead of waiting for the tick's
 * end snapshot — damage lands before any ability fires.
 */
export function applyEvents(board: Board, events: BattleEvent[]): Board {
  const next = cloneBoard(board);
  for (const ev of events) applyEvent(next, ev);
  return next;
}

/** Apply one event's stat change to `board` in place. */
export function applyEvent(board: Board, ev: BattleEvent): void {
  const id = ev.type === "attack" ? ev.target : ev.type === "heal" || ev.type === "buff" ? ev.unit : null;
  const cell = id ? findUnitCell(board, id) : null;
  const u = cell ? board.slots[cell.side][cell.lane][cell.spot] : null;
  if (!u) return;
  if (ev.type === "attack") {
    u.hp -= ev.damage;
    if (ev.shieldLeft !== undefined) u.shieldLeft = ev.shieldLeft;
  }
  else if (ev.type === "heal") u.hp += ev.amount;
  else if (ev.type === "buff") {
    u.atk += ev.atk;
    u.maxHp += ev.hp;
    u.hp += ev.hp;
    // A fresh traits object: cloneBoard shares it with the board it copied.
    if (ev.shield) u.traits = { ...u.traits, shield: (u.traits?.shield ?? 0) + ev.shield };
  }
}

/** A fallen unit in the battle log; in Kawaii mode nobody falls, they hop away. */
export const fallText = <T,>(name: T) => (isKawaii() ? ["💖 ", name, " hops away happily"] : ["☠ ", name, " falls"]);

/** A stat change as playback labels it: "+2⚔ +3♥", "+4🔰", or "−4♥" for a loss. */
export const statText = (atk: number, hp: number, shield = 0) =>
  [
    atk ? `${atk > 0 ? "+" : "−"}${Math.abs(atk)}⚔` : "",
    hp ? `${hp > 0 ? "+" : "−"}${Math.abs(hp)}♥` : "",
    shield ? `+${shield}🔰` : "",
  ]
    .filter(Boolean)
    .join(" ");

export function buildFrames(committed: Board, ticks: Tick[], opening: BattleEvent[] = []): Frame[] {
  const frames: Frame[] = [];
  let prev = committed;
  // Start-of-round support (Rally, Lifebond, Barrier) plays before anyone
  // moves, one supporting unit at a time, so each gift is seen landing rather
  // than all at once. A unit's own events (an Acolyte's −N♥ and the front's
  // +N♥, a mastered Warden's two shields) share its beat.
  const bySource: BattleEvent[][] = [];
  for (const ev of opening) {
    const src = ev.type === "buff" ? ev.source : null;
    const last = bySource[bySource.length - 1];
    const lastSrc = last?.[0]?.type === "buff" ? last[0].source : null;
    if (last && src && src === lastSrc) last.push(ev);
    else bySource.push([ev]);
  }
  for (const events of bySource) {
    frames.push({ kind: "ability", board: prev, events, duration: OPENING_BEAT_MS });
    prev = applyEvents(prev, events);
  }
  for (const tick of ticks) {
    // Charge gets its own beat before any lunge — ahead of a first strike too,
    // since a Striker's first swing can be both.
    const charges = tick.events.filter((e) => e.type === "attack" && (e.opening ?? 0) > 0);
    if (charges.length > 0) frames.push({ kind: "ability", board: prev, events: charges, duration: CHARGE_MS });
    // First strikes get their own quick beat ahead of the main clash. Deaths
    // they cause belong to that beat, so the clash doesn't replay them.
    const strikes = tick.events.filter((e): e is AttackEvent => e.type === "attack" && e.tag === "first-strike");
    let events = tick.events;
    if (strikes.length > 0) {
      const struck = new Set(strikes.map((s) => s.target));
      const strikeEvents = tick.events.filter(
        (e) => strikes.includes(e as AttackEvent) || (e.type === "death" && struck.has(e.unit)),
      );
      events = tick.events.filter((e) => !strikeEvents.includes(e));
      frames.push({ kind: "windup", board: prev, events: strikeEvents, duration: WINDUP_MS * 0.7 });
      frames.push({ kind: "clash", board: prev, events: strikeEvents, duration: HOLD_MS * 0.8 });
      prev = applyEvents(prev, strikeEvents);
    }
    // Death buffs get their own beat after the blows, so they aren't lost in the clash.
    const buffs = events.filter((e) => e.type === "buff");
    events = events.filter((e) => e.type !== "buff");
    const killed = events.some((e) => e.type === "death");
    frames.push({ kind: "windup", board: prev, events, duration: WINDUP_MS });
    frames.push({
      kind: "clash",
      board: prev,
      events,
      duration: killed ? HOLD_KILL_MS : HOLD_MS,
    });
    // The ability beat opens on the board with this tick's hits already taken.
    const struck = applyEvents(prev, events);
    if (buffs.length > 0) frames.push({ kind: "ability", board: struck, events: buffs, duration: ABILITY_MS });
    const fell = tick.events.some((e) => e.type === "death");
    frames.push({ kind: "settle", board: tick.snapshot, events: [], duration: fell ? SETTLE_MS : SETTLE_STILL_MS });
    prev = tick.snapshot;
  }
  return frames;
}
