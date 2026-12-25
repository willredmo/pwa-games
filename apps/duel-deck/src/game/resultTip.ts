// One thing to try next, on the result screen after a loss: read from the
// match's own numbers, the clearest gap first.

import { levelOf } from "../engine/units";
import { roundsPlayed, type MatchStats, type UnitTally } from "./stats";

export function resultTip(stats: MatchStats, foe: string): string | null {
  const last = roundsPlayed(stats);
  const atEnd = (book: Record<string, UnitTally>) => Object.values(book).filter((t) => t.last === last);
  const mine = atEnd(stats.units);
  const theirs = atEnd(stats.foes ?? {});
  if (mine.length === 0 || theirs.length === 0) return null;

  const top = (list: UnitTally[]) => list.reduce((a, b) => ((b.merges ?? 0) > (a.merges ?? 0) ? b : a));
  const lv = (t: UnitTally) => levelOf(t.merges ?? 0);
  const [m, t] = [top(mine), top(theirs)];
  if (theirs.length >= mine.length + 2) return `${foe} had ${theirs.length} units out to your ${mine.length}. Try buying slots sooner, and filling them.`;
  if (lv(t) >= lv(m) + 3) return `Their ${t.name} reached level ${lv(t)}; your best unit was level ${lv(m)}. Try merging more cards into one unit.`;

  const all = Object.values(stats.foes ?? {});
  const dealt = all.reduce((n, u) => n + u.damage, 0);
  const worst = all.reduce((a, b) => (b.damage > a.damage ? b : a));
  const share = dealt > 0 ? Math.round((worst.damage / dealt) * 100) : 0;
  if (share >= 45) return `Their ${worst.name} did ${share}% of the damage. A Sentinel sends part of every blow back, and a Skirmisher dodges the first.`;
  if (theirs.length > mine.length) return `They had one more unit out than you. Try buying the next slot before a reroll.`;
  const levels = (list: UnitTally[]) => list.reduce((n, u) => n + lv(u), 0);
  if (levels(theirs) > levels(mine)) return `Their row had ${levels(theirs)} levels in all to your ${levels(mine)}. Spend gold you're not earning interest on.`;
  return `Your rows were level for level. Try a different unit in front: only the front one takes the blows.`;
}
