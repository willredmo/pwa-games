// Every stage design, by act. The run draws fights from DESIGNS by act; bosses,
// the tutorial and the boat race are separate lists.

import { BASE_DESIGNS, type Design } from "./stages";
import { BOSS_DESIGNS, MORE_DESIGNS, TUTORIAL_DESIGNS } from "./designs2";
import { SEA_BOSS_DESIGNS, SKY_BOSS_DESIGNS } from "./designs3";
import { SEA_DESIGNS } from "./designs4";
import { SKY_DESIGNS } from "./designs5";

/** Every fight picture, all worlds. */
export const DESIGNS: Design[] = [...BASE_DESIGNS, ...MORE_DESIGNS, ...SEA_DESIGNS, ...SKY_DESIGNS];
export const ALL_DESIGNS: Design[] = [...DESIGNS, ...BOSS_DESIGNS, ...SEA_BOSS_DESIGNS, ...SKY_BOSS_DESIGNS, ...TUTORIAL_DESIGNS];
export const designById = (id: string): Design => ALL_DESIGNS.find((d) => d.id === id) ?? DESIGNS[0];
/** The fight pictures for an act of a world. */
export const actDesigns = (act: number, env = "house") => DESIGNS.filter((d) => d.act === act && (d.env ?? "house") === env);
/** Every boss picture, all worlds. */
export const ALL_BOSS_DESIGNS: Design[] = [...BOSS_DESIGNS, ...SEA_BOSS_DESIGNS, ...SKY_BOSS_DESIGNS];
export { BOSS_DESIGNS, TUTORIAL_DESIGNS };
