// The synergy meter on the pick label: how close your row is to a full-row
// class bonus (Full Assault, Iron Line, Sanctuary), one pip per slot.

import { capacityOf, sideUnits } from "../../engine/board";
import { ClassMark } from "../ClassMark";
import { ARCHETYPES, SYNERGIES, SYNERGY_MIN, UNITS, synergyOf } from "../../engine/units";
import type { Archetype, Board } from "../../engine/types";
import { PLAYER } from "../../game/match";

export type SynergyPip = "match" | "other" | "empty";
export interface SynergyGoal {
  cls: Archetype;
  done: boolean;
  /** Units of `cls` on the row. */
  have: number;
  cap: number;
  /** Units of another class, which would have to be replaced. */
  swap: number;
  pips: SynergyPip[];
}

/**
 * How close the row is to a full-row synergy: one pip per slot (filled for the
 * class, crossed for another class, hollow for empty) and what's left.
 */
export function SynergyMeter({ goal, compact }: { goal: SynergyGoal; compact?: boolean }) {
  const syn = SYNERGIES[goal.cls];
  const cls = ARCHETYPES[goal.cls].name;
  const need = goal.cap - goal.have;
  const short = goal.done ? `${syn.name}!` : goal.swap > 0 ? `swap ${goal.swap}` : `${need} more`;
  const title = goal.done
    ? `${syn.name} is on: ${syn.text}`
    : `${syn.name}: ${goal.cap} ${cls} units on your row. ${goal.have}/${goal.cap}${
        goal.swap > 0 ? `; replace ${goal.swap} unit${goal.swap > 1 ? "s" : ""} of another class` : `; ${need} more to go`
      }. ${syn.text}`;
  return (
    <span className={`syn-meter syn-meter--${goal.cls}${goal.done ? " syn-meter--done" : ""}`} title={title} aria-label={title}>
      {compact ? <ClassMark cls={goal.cls} /> : <span aria-hidden="true">{syn.icon}</span>}
      {compact && <span className="syn-meter__count" aria-hidden="true">{goal.done ? "✓" : `${goal.have}/${goal.cap}`}</span>}
      {!compact && <span className="syn-meter__pips" aria-hidden="true">
        {goal.pips.map((p, i) => (
          <span key={i} className={`syn-pip syn-pip--${p}`} />
        ))}
      </span>}
      {!compact && <span className="syn-meter__text">{short}</span>}
      {!compact && <span className="syn-meter__sep" aria-hidden="true">·</span>}
    </span>
  );
}

/**
 * Progress toward a full-row synergy, for the meter on the pick label: the
 * class the row is closest to (the one most of it shares; ties go to the
 * front unit's), each slot as a pip, and what's left to do.
 */
export function synergyGoalOf(board: Board): SynergyGoal | null {
  const units = sideUnits(board, PLAYER);
  const cap = capacityOf(board, PLAYER);
  if (cap < SYNERGY_MIN || units.length === 0) return null;
  const done = synergyOf(units, cap);
  const counts = new Map<Archetype, number>();
  for (const u of units) counts.set(UNITS[u.key].archetype, (counts.get(UNITS[u.key].archetype) ?? 0) + 1);
  const front = UNITS[units[0].key].archetype;
  const cls = done ?? [...counts].sort((a, b) => b[1] - a[1] || (a[0] === front ? -1 : b[0] === front ? 1 : 0))[0][0];
  const have = counts.get(cls) ?? 0;
  if (!done && have < 2) return null;
  // Five of the class anywhere in the row (2026-12-03): the pips count toward
  // five; a full row with too few means swapping some out.
  const need = Math.max(0, SYNERGY_MIN - have);
  const room = Math.max(0, cap - units.length);
  const swap = Math.max(0, need - room);
  const pips = Array.from({ length: SYNERGY_MIN }, (_, i): SynergyPip => (i < have ? "match" : i < have + Math.min(need, room) ? "empty" : "other"));
  return { cls, done: !!done, have: Math.min(have, SYNERGY_MIN), cap: SYNERGY_MIN, swap, pips };
}
