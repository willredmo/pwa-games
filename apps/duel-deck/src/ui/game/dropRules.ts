// What a drop (or a click-then-click) on your row would do, and how the board
// and the hint line say so. One source of truth for the drop handler, the
// highlight colours, the badges, the label on the hovered slot and the hint,
// so what the player is told is always exactly what happens. Pure: everything
// comes in as arguments (see "Click and drag are the same code path" in the
// app's CLAUDE.md).

import { capacityOf, emptySpotCount, levelCapOf, mergeCapFor, mergeGain, occupants, sideUnits, unitMergeGain } from "../../engine/board";
import { KNIGHTING_BONUS, UNITS, canAbsorb, levelOf, mergesInto } from "../../engine/units";
import type { Board, Unit } from "../../engine/types";
import { PLAYER, knightAt } from "../../game/match";
import { mergeRatioFor, type AugmentState } from "../../game/augments";
import type { Cell, TargetKind } from "../../board/render";

/**
 * Something the player has "in hand": either a new unit from the offer, or one
 * already placed. The same payload drives both input styles — dragging it, or
 * click-selecting it and clicking a destination — so every gesture available to
 * one is available to the other.
 */
export type Grab =
  | { kind: "offer"; index: number; key: string }
  | { kind: "unit"; unitId: string; key: string; lane: number; from: number };

export type UnitGrab = Extract<Grab, { kind: "unit" }>;

export type DropAction = "place" | "merge" | "replace" | "reorder" | "invalid";

/** The row and the rules a drop is judged by. */
export interface DropRules {
  board: Board;
  /** Your upgrades: merge ratio, Early knighthood. */
  aug: AugmentState;
  /** A daily challenge: its cards come at set levels, so they only ever place. */
  challenge: boolean;
}

const rowFull = (board: Board) => emptySpotCount(board, PLAYER) === 0;
/** Ascendant: one unit, no cap, and every card merges into it whatever its type. */
const isAscendant = (board: Board) => mergeCapFor(board, PLAYER) === Infinity;

/** What dropping offer card `key` on a slot would do. */
export function offerDropAction({ board, challenge }: DropRules, cell: Cell | null, key: string | null): DropAction {
  if (!cell || !key || cell.side !== PLAYER) return "invalid";
  const boardFull = rowFull(board);
  const unit = board.slots.player[cell.lane][cell.spot];
  // A challenge's cards come at set levels: place them, never fold one in
  // (a merge adds a level-1 card's share) or throw a unit away for one.
  if (challenge && unit) return boardFull ? "invalid" : "place";
  if (!unit) {
    // Queue stays contiguous, so only the append position is a real slot.
    // Reinforcements/capacity can cap the row below the board depth.
    return cell.spot >= occupants(board, PLAYER, cell.lane).length &&
      cell.spot < capacityOf(board, PLAYER)
      ? "place"
      : "invalid";
  }
  // With room in the row, landing on a unit inserts the new one there and
  // pushes the rest back (a twin's right half too — its left half merges).
  // Without room, a twin merges and anything else is replaced. Every click
  // on your row therefore does something, rather than silently switching
  // the selection to the unit that was clicked.
  if (mergesInto(unit.key, key) || isAscendant(board)) {
    // A twin at its level cap can't take more: with room the card inserts
    // beside it; with the row full there's nothing to do here (replacing a
    // maxed unit with its own type would only throw its levels away).
    if (!canAbsorb(unit.key, unit.merges, key, 1, mergeCapFor(board, PLAYER))) return boardFull ? "invalid" : "place";
    return !boardFull && cell.zone === "right" ? "place" : "merge";
  }
  return boardFull ? "replace" : "place";
}

/**
 * What dropping a unit that's *already placed* onto a slot would do. Same
 * like-with-like rule as the offer: landing on a unit of your own type merges
 * the two, anything else is a reorder. (Two units of the same type are
 * interchangeable in the queue, so nothing useful is lost by spending that
 * gesture on the merge.)
 */
export function unitDropAction({ board }: DropRules, cell: Cell | null, d: UnitGrab): DropAction {
  if (!cell || cell.side !== PLAYER || cell.lane !== d.lane) return "invalid";
  const target = board.slots.player[cell.lane][cell.spot];
  if (!target || target.id === d.unitId) return "invalid";
  // Twins: the left half (the character) merges, the right half just moves.
  if (mergesInto(target.key, d.key) || isAscendant(board)) {
    const source = board.slots.player[d.lane][d.from];
    const fits = !!source && canAbsorb(target.key, target.merges, source.key, source.merges + 1, mergeCapFor(board, PLAYER));
    return fits && cell.zone !== "right" ? "merge" : "reorder";
  }
  return "reorder";
}

/**
 * What the thing in hand would do at `cell` — the one entry point, so a drag
 * and a click-then-click resolve identically.
 */
export function dropAction(r: DropRules, cell: Cell | null, g: Grab | null): DropAction {
  if (!g) return "invalid";
  return g.kind === "offer" ? offerDropAction(r, cell, g.key) : unitDropAction(r, cell, g);
}

/**
 * Queue positions the player may drop onto. New units may also land at the
 * back of the queue (one past the last unit); reorders may not.
 */
export function validTargetsFor(r: DropRules, g: Grab): Cell[] {
  const cells: Cell[] = [];
  for (let lane = 0; lane < r.board.lanes; lane++) {
    for (let spot = 0; spot < r.board.depth; spot++) {
      const cell: Cell = { side: PLAYER, lane, spot };
      if (dropAction(r, cell, g) !== "invalid") cells.push(cell);
    }
  }
  return cells;
}

/** Whether merging into `target` (absorbing `source`, or one offered unit) knights it. */
export const knightsIt = (aug: AugmentState, target: Unit, source: Unit | null): boolean =>
  target.key === "squire" && target.merges + (source ? source.merges + 1 : 1) >= knightAt(aug);

/** What each valid target would do with the thing in hand, for the badges. */
export function targetKindsFor(r: DropRules, g: Grab, targets: Cell[]): Record<string, TargetKind> {
  const { board } = r;
  const boardFull = rowFull(board);
  const kinds: Record<string, TargetKind> = {};
  for (const c of targets) {
    const k = dropAction(r, c, g);
    if (k === "invalid") continue;
    const occupant = board.slots.player[c.lane][c.spot];
    // A twin only offers the merge while it's under the cap.
    const grabbed = g.kind === "unit" ? board.slots.player[g.lane][g.from] : null;
    const twin =
      !!occupant &&
      canAbsorb(occupant.key, occupant.merges, g.key, grabbed ? grabbed.merges + 1 : 1, mergeCapFor(board, PLAYER));
    kinds[`${c.lane},${c.spot}`] =
      g.kind === "unit"
        ? twin
          ? "merge-or-move"
          : k
        : twin && !boardFull
          ? "merge-or-add"
          : k === "place" && occupant
            ? "insert"
            : k;
  }
  return kinds;
}

/** Short outcome label for the hovered slot, drawn on the board itself. */
export function dropLabelFor(r: DropRules, g: Grab, dropCell: Cell | null): string | null {
  const { board, aug } = r;
  if (!dropCell || dropCell.side !== PLAYER) return null;
  const kind = dropAction(r, dropCell, g);
  const target = board.slots.player[dropCell.lane][dropCell.spot];
  const ratio = mergeRatioFor(aug);
  if (kind === "merge" && target) {
    const source = g.kind === "unit" ? board.slots.player[g.lane][g.from] : null;
    const base = source
      ? unitMergeGain(source, ratio, target.merges)
      : mergeGain(g.key, ratio, target.merges);
    // Knighting adds its one-off bonus on top, so the preview matches the result.
    const knighted = knightsIt(aug, target, source);
    const gain = knighted
      ? { atk: base.atk + KNIGHTING_BONUS.atk, hp: base.hp + KNIGHTING_BONUS.hp }
      : base;
    return `MERGE ⚔${target.atk} ♥${target.maxHp} → ⚔${target.atk + gain.atk} ♥${target.maxHp + gain.hp}${knighted ? " ⚜ KNIGHT!" : ""}`;
  }
  if (kind === "replace" && target) {
    return `REPLACE ${target.name}${target.merges > 0 ? ` (Lv${levelOf(target.merges)} lost)` : ""}`;
  }
  if (kind === "place" && target) return `↧ INSERT ${UNITS[g.key].name} at #${dropCell.spot + 1}`;
  if (kind === "place") return `＋ ADD ${UNITS[g.key].name}`;
  if (kind === "reorder") return `MOVE TO #${dropCell.spot + 1}`;
  if (target && mergesInto(target.key, g.key) && !isAscendant(board)) return `MAX LEVEL ${levelCapOf(board)}`;
  return null;
}

/**
 * What acting on `dropCell` right now would do — the safety net for replace,
 * which discards whatever is standing there. Null when the hovered slot isn't
 * a legal destination, so the caller can fall back to naming the options.
 */
export function outcomeHint(r: DropRules, g: Grab, dropCell: Cell | null): string | null {
  const { board, aug } = r;
  const target = dropCell ? board.slots.player[dropCell.lane][dropCell.spot] : null;

  // A unit that's already on the board: reorder, or fold it into a twin. The
  // merge is destructive (one body becomes stats), so name it.
  if (g.kind === "unit") {
    const action = unitDropAction(r, dropCell, g);
    const source = board.slots.player[g.lane][g.from];
    if (action === "merge" && source && target) {
      const gain = unitMergeGain(source, mergeRatioFor(aug), target.merges);
      const knighted = knightsIt(aug, target, source) ? " — knights it!" : "";
      const lv = `Lv${levelOf(target.merges)} → Lv${levelOf(target.merges + source.merges + 1)}`;
      const after = `${lv}, ⚔${target.atk} ♥${target.maxHp} → ⚔${target.atk + gain.atk} ♥${target.maxHp + gain.hp}`;
      return source.key === target.key
        ? `Merge the two ${source.name}s: ${after} (one fewer body)${knighted}`
        : `Merge ${source.name} into ${target.name}: ${after} (one fewer body)`;
    }
    // moveUnit re-inserts at exactly this index, so the slot number is honest
    // in both directions (position 1 is the front, the only one that fights).
    if (action === "reorder" && dropCell) return `Move to position ${dropCell.spot + 1}`;
    return null;
  }

  const action = offerDropAction(r, dropCell, g.key);
  const gain = mergeGain(g.key, mergeRatioFor(aug), target?.merges ?? 0);
  switch (action) {
    case "merge":
      return target
        ? `Merge into ${target.name}: Lv${levelOf(target.merges)} → Lv${levelOf(target.merges + 1)}, ⚔${target.atk} ♥${target.maxHp} → ⚔${target.atk + gain.atk} ♥${target.maxHp + gain.hp}${knightsIt(aug, target, null) ? " — knights it!" : ""}`
        : null;
    case "replace":
      return `⚠ Replace ${target?.name}${target && target.merges > 0 ? ` (level ${levelOf(target.merges)})` : ""} with ${UNITS[g.key].name}`;
    case "place":
      return target
        ? `Insert ${UNITS[g.key].name} at position ${dropCell!.spot + 1}, pushing the rest back`
        : `Add ${UNITS[g.key].name} to the back of your row`;
    default:
      return null;
  }
}

/**
 * A one-line version of optionsHint for the toast over the board: the slots
 * themselves already show MERGE / MOVE, so this only names the gesture.
 */
export function shortOptionsHint({ board, challenge }: DropRules, g: Grab, dragging: boolean): string {
  const verb = dragging ? "Drop on" : "Tap";
  if (g.kind === "unit") return dragging ? "Drop on a slot to move or merge" : "Tap a slot to move · tap again to cancel";
  if (challenge) return `${verb} a slot to add`;
  return rowFull(board) ? `Row full — ${verb.toLowerCase()} a unit to merge or replace` : `${verb} a slot to add or merge`;
}

/**
 * The options, for when no legal slot is under the pointer. Worded for the
 * gesture in progress: a drag is released, a click-selection is clicked.
 */
export function optionsHint({ board, challenge }: DropRules, g: Grab, dragging: boolean): string {
  const verb = dragging ? "Drop on" : "Click";
  if (g.kind === "unit") {
    const name = board.slots.player[g.lane][g.from]?.name ?? "Unit";
    return dragging
      ? `Drop on a slot to move it. On another ${name}: left half merges, right half just moves`
      : `${name} picked up — click a slot to move it. On another ${name}: left half merges, right half moves. Click it again to cancel`;
  }
  const name = UNITS[g.key].name;
  // A challenge's cards only ever place: no merging one in, no replacing.
  if (challenge)
    return rowFull(board)
      ? "Row full — move a unit off first (Undo), or reorder what's there"
      : `${verb} an empty slot to add, or a unit to insert ahead of it`;
  return rowFull(board)
    ? `Row full — ${verb.toLowerCase()} a ${name} to merge, or another unit to replace it`
    : `${verb} an empty slot to add, a unit to insert ahead of it, or a ${name}'s left half to merge`;
}

/**
 * The unit on your row an offer card would upgrade: the highest-level one it
 * can merge into (same type, or a Squire into a Knight; under the cap), or
 * null. Shown on the card, so you can see which picks level up what you have.
 */
export function mergeTargetFor(board: Board, key: string): Unit | null {
  const cap = mergeCapFor(board, PLAYER);
  let best: Unit | null = null;
  for (const u of sideUnits(board, PLAYER)) {
    if (canAbsorb(u.key, u.merges, key, 1, cap) && (!best || u.merges > best.merges)) best = u;
  }
  return best;
}
