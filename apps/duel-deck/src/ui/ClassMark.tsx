import type { Archetype } from "../engine/types";
import { ARCHETYPES } from "../engine/units";
import { CLASS_LOOK } from "../board/class-marks";

/** A class's symbol on a disc of its colour: the same badge the board draws on units. */
export function ClassMark({ cls }: { cls: Archetype }) {
  return (
    <svg className="class-mark" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="12" fill={CLASS_LOOK[cls].color} />
      <path d={CLASS_LOOK[cls].mark} fill={CLASS_LOOK[cls].ink} fillRule="evenodd" />
    </svg>
  );
}

/** The symbol with the class's name, in its colour. */
export function ClassTag({ cls }: { cls: Archetype }) {
  return (
    <span className="class-tag" style={{ color: CLASS_LOOK[cls].color }}>
      <ClassMark cls={cls} /> {ARCHETYPES[cls].name}
    </span>
  );
}
