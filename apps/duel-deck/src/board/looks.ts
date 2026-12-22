import type { Side } from "../engine/types";
import type { Look } from "../game/save";

// Each side's Style (Normal, Kawaii, Bloody). A style dresses only its owner's
// units (the user's call, 2026-12-22): yours follow your setting, and the
// opponent's follow theirs, which online arrives with their commit (a CPU,
// a ghost or the other player of pass and play shows Normal). Purely
// cosmetic and local, so module flags the drawing code reads, set by the app.

let mine: Look = "normal";
let foe: Look = "normal";

export function setMyLook(look: Look): void {
  mine = look;
}

export function setFoeLook(look: Look | undefined): void {
  foe = look ?? "normal";
}

export const myLook = () => mine;
export const lookOf = (side: Side | undefined): Look => (side === "enemy" ? foe : side === "player" ? mine : "normal");
/** This side's units are drawn Kawaii (pink, cat or bunny ears, nobody dies). */
export const cuteSide = (side: Side | undefined) => lookOf(side) === "kawaii";
/** This side's units bleed (battle-worn, wounds, blood on hits, gory deaths). */
export const bloodySide = (side: Side | undefined) => lookOf(side) === "bloody";
