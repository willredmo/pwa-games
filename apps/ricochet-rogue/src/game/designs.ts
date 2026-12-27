// Every stage design, by act. The run draws fights from DESIGNS by act; bosses,
// the tutorial and the boat race are separate lists.

import { BASE_DESIGNS, type Design } from "./stages";
import { BOSS_DESIGNS, MORE_DESIGNS, TUTORIAL_DESIGNS } from "./designs2";
import { SEA_BOSS_DESIGNS, SKY_BOSS_DESIGNS } from "./designs3";

export const DESIGNS: Design[] = [...BASE_DESIGNS, ...MORE_DESIGNS];
export const ALL_DESIGNS: Design[] = [...DESIGNS, ...BOSS_DESIGNS, ...SEA_BOSS_DESIGNS, ...SKY_BOSS_DESIGNS, ...TUTORIAL_DESIGNS];
export const designById = (id: string): Design => ALL_DESIGNS.find((d) => d.id === id) ?? DESIGNS[0];
export const actDesigns = (act: number) => DESIGNS.filter((d) => d.act === act);
export { BOSS_DESIGNS, TUTORIAL_DESIGNS };
