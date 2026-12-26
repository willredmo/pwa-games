import type { Gear, Slot, Stat } from "./data";

// One set of 24×24 shapes, used by the canvas (Path2D) and the HUD (<path d>).
// All are filled with the even-odd rule.

export const STAT_PATH: Record<Stat, string> = {
  health: "M12 21C5 15 2 11 2 7.5A5 5 0 0 1 12 6a5 5 0 0 1 10 1.5C22 11 19 15 12 21Z",
  regen: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z",
  damage: "M21 2l1 1-1.5 5.5L12 17l2 2-1.5 1.5-3-3L5.500 21.500 2.500 18.500 6.500 14.500l-3-3L5 10l2 2 8.500-8.500Z",
  speed: "M14 1L4 14h6l-2 9 11-14h-7l2-8Z",
  move: "M7 2h7v9.500l6 3c1.500.800 2 2 2 3.500v3H7ZM1 6h4v2H1ZM0 11h5v2H0ZM1 16h4v2H1Z",
  armor: "M12 2l9 3v7c0 5-4 8-9 10-5-2-9-5-9-10V5Z",
  lifesteal: "M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13Z",
  range: "M1.500 12l6-6v4h9V6l6 6-6 6v-4h-9v4Z",
  crit: "M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z",
};

/** Weapons by `look`. */
export const WEAPON_PATH: Record<string, string> = {
  sword: STAT_PATH.damage,
  club: "M15 2c4 0 7 3 7 7 0 3-3 5-6 6l-3 1-8 7-4-4 7-8 1-3c1-3 3-6 6-6ZM15 5.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3ZM18 9a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3Z",
  axe: "M12 5c3-4 7-4 10-3-1 2-1 4 0 7-3 0-5 1-7 3l-2-2-9.500 11.500L1 19 12.500 9.500 10 7Z",
  blades: "M3 1l8 9-3 3-5-6ZM5 14l2-2 5 5-2 2-1-1-3 4-2-2 3-4ZM21 1l-8 9 3 3 5-6ZM19 14l-2-2-5 5 2 2 1-1 3 4 2-2-3-4Z",
  scythe: "M4 3c8-3 16 0 18 8-4-4-8-5-12-4l1.500 2L5 22l-3-1.500L8.500 8Z",
  maul: "M10 1l12 8-5 7-5-3.500L5 22l-3.500-2.500L8.500 10 5.500 8Z",
  spear: "M22 2l-2 8-3-1.500L5 22l-3-3L15.500 7 14 4Z",
  bow: "M6 1c9 1 16 7 17 17l-2 .5L5.500 3ZM2 22l3-7 1.500 1.500L15 8l1.500 1.500L8 18l1.500 1.500ZM4.800 4.200L19.800 19.200l-1.200 1.200L3.600 5.400Z",
  staff: "M16 2a6 6 0 1 1 0 12 6 6 0 0 1-3.500-1.100L5 22l-3-2.500 8.500-9A6 6 0 0 1 16 2ZM16 5.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5Z",
  boomerang: "M3 3c7-2 14 0 18 6 2 3 2 8 0 12-3 1-4 0-4-3 0-5-3-8-8-8-4 0-6-1-7-4Z",
  fists: "M5 8V5a2 2 0 0 1 4 0V4a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v7c0 5-3 8-8 8H11c-5 0-8-3-8-8v-3c0-2 1-3 2-3ZM5 11v2h8v-2Z",
  tome: "M3 4c3-2 6-2 8 0v17c-2-2-5-2-8 0ZM21 4c-3-2-6-2-8 0v17c2-2 5-2 8 0ZM5 8h4v1.500H5ZM5 12h4v1.500H5ZM15 8h4v1.500h-4ZM15 12h4v1.500h-4Z",
};
export const ARMOUR_PATH = "M8 2l4 2.500L16 2l6 4-2.500 5.500L17 10v12H7V10l-2.500 1.500L2 6Z";
/** One shape per slot: empty slots, and gear without a shape of its own. */
export const SLOT_PATH: Record<Slot, string> = {
  weapon: WEAPON_PATH.sword,
  helmet: "M12 1.500C6 1.500 3 6 3 11v8.500l6.500 3v-7L5.500 14v-3H11v4.500h2V11h5.500v3l-4 1.500v7l6.500-3V11c0-5-3-9.500-9-9.500Z",
  body: ARMOUR_PATH,
  gloves: "M7 14V4.500a2 2 0 0 1 4 0V9h.700V3.500a2 2 0 0 1 4 0V9h.700V4.500a1.900 1.900 0 0 1 3.800 0V14ZM5.800 13.200L2.300 10.300a2 2 0 0 1 2.500-3l1 .8ZM6.500 15.500h14L22 22.500H5Z",
  boots: "M5.500 1.500h10V5h-10ZM6.500 6.500h8V12l5.500 2.300c2 .9 2.500 2.300 2.500 4.200h-16ZM6 20h16.500v2.500H13v-1h-2.500v1H6Z",
  charm: "M3 1h3c0 5.500 2.300 8 6 8s6-2.500 6-8h3c0 7-3.500 11-9 11S3 8 3 1ZM12 13.200l5.500 4.300-5.500 6-5.500-6ZM12 15.500l-2.600 2h5.200Z",
};
/** The icon for one piece of gear. */
export const gearIcon = (g: Gear): string => (g.kind === "weapon" && WEAPON_PATH[g.look]) || SLOT_PATH[g.slot];

/** Treasure chest with a lock. */
export const CHEST_PATH = "M6 3h12a4 4 0 0 1 4 4v4h-7V9H9v2H2V7a4 4 0 0 1 4-4ZM10.500 10.500h3v5h-3ZM2 12.500h7V17h6v-4.500h7V21H2Z";
/** Campfire: a flame over a log. */
export const FIRE_PATH = "M12.500 0c.5 4.500 6 6.500 6 12a6.500 6.500 0 0 1-13 0c0-2.700 1.300-4.300 2.700-5.700.3 1.600.8 2.500 1.700 3C9.700 5.500 10.500 2.700 12.500 0ZM12 10.500c-1.600 1.900-2.400 2.800-2.400 4.100a2.400 2.400 0 0 0 4.800 0c0-1.300-.8-2.200-2.400-4.100ZM3.500 20h17a1.700 1.700 0 0 1 0 3.400h-17a1.700 1.700 0 0 1 0-3.400Z";
export const BAG_PATH = "M8 6V5a4 4 0 0 1 8 0v1h2.500A2.500 2.500 0 0 1 21 8.500V19a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8.500A2.500 2.500 0 0 1 5.500 6ZM10 6h4V5a2 2 0 0 0-4 0ZM3 12v2h6v2.500h6V14h6v-2Z";
export const STAR_PATH = "M12 1l3.300 7 7.700 1-5.600 5.300L18.800 22 12 18.300 5.200 22l1.400-7.700L1 9l7.700-1Z";

/** Bar chart, for the Stats button. */
export const CHART_PATH = "M3 13h4.500v8H3ZM9.750 8h4.500v13h-4.500ZM16.500 3H21v18h-4.500Z";

/** Folded map, for the Levels button. */
export const MAP_PATH = "M2 5l6-2.500v16.500l-6 2.500ZM9.500 2.500l5 2.500v16.500l-5-2.500ZM16 5l6-2.500v16.500l-6 2.500Z";

export const SKILL_PATH: Record<string, string> = {
  whirl: "M12 3a9 9 0 1 1-9 9h4a5 5 0 1 0 5-5v4L6 5.500 12 0Z",
  ambush: "M2 12c5-8 15-8 20 0-5 8-15 8-20 0Zm10-3.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7Z",
  rend: "M3 2c4 5 5 11 3 20-1-7-2-13-3-20ZM10 1c4 6 5 13 3 22-1-8-2-15-3-22ZM17 2c4 5 5 11 3 20-1-7-2-13-3-20Z",
  payback: "M9 2v5h5a7.500 7.500 0 0 1 0 15H5v-4h9a3.500 3.500 0 0 0 0-7H9v5L1 9Z",
  wind: STAT_PATH.health,
  riposte: WEAPON_PATH.blades,
  bolt: STAT_PATH.speed,
  frost: "M11 2h2v20h-2ZM2.800 7.900l1-1.800 17.400 10-1 1.800ZM20.200 6.100l1 1.800-17.400 10-1-1.800Z",
  execute: "M12 2a8 8 0 0 0-5 14v5h10v-5a8 8 0 0 0-5-14ZM8 10h3v3.500H8Zm5 0h3v3.500h-3Z",
  ward: STAT_PATH.armor,
  meteor: "M9 23a7 7 0 1 1 4-12.700L22 2l-5 10.500A7 7 0 0 1 9 23ZM9 13a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  orbit: "M12 1l3.500 8h-7ZM2 22l2.500-8.500 5 4.500ZM22 22l-7.500-4 5-4.500ZM12 11a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5Z",
  thorns: "M12 0l2.700 5.500 5.800-2-2 5.800 5.500 2.700-5.500 2.700 2 5.800-5.800-2-2.700 5.500-2.700-5.500-5.800 2 2-5.800-5.500-2.700 5.500-2.700-2-5.800 5.800 2ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  step: STAT_PATH.move,
  rage: "M12 1c1 5 7 7 7 13a7 7 0 0 1-14 0c0-3 1.500-4.500 3-6 .500 2 1 3 2 3.500C10 8 10 4 12 1Z",
  streak: "M12 2l9 9h-5l-4-4-4 4H3ZM12 12l9 9h-5l-4-4-4 4H3Z",
  last: "M5 2h14v3l-5 7 5 7v3H5v-3l5-7-5-7Z",
  quick: WEAPON_PATH.fists,
  tempest: "M2 5h13a2 2 0 1 0-2-2h-3a5 5 0 1 1 5 5H2ZM2 10h17a4 4 0 1 1-4 4h3a1 1 0 1 0 1-1H2ZM2 15h9a4 4 0 1 1-4 4h3a1 1 0 1 0 1-1H2Z",
  heavy: WEAPON_PATH.maul,
  bargain: STAT_PATH.damage,
  thick: ARMOUR_PATH,
  titan: "M12 1l6.500 6.500H15V12H9V7.500H5.500ZM1 22.500l7-9 4 4 4-4 7 9Z",
  stone: "M2 4h9v6H2ZM13 4h9v6h-9ZM2 12h5v7H2ZM9 12h7v7H9ZM18 12h4v7h-4Z",
  keen: STAT_PATH.crit,
  blood: STAT_PATH.lifesteal,
  arm: STAT_PATH.range,
  feet: "M2 21C2 9 9 3 22 2c0 4.500-2 7.500-5 9h3c-2 4-5 5-8 5h3c-3 3-7 3.500-10 2.500l-1.500 3Z",
  mine: "M11 1h2v4a7.500 7.500 0 0 1 3.700 1.500L19.500 3.700l1.400 1.400-2.800 2.800A7.500 7.500 0 1 1 11 5ZM12 9a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7Z",
  shock: "M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22ZM12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10ZM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z",
  over: "M12 0l2.500 8.500L23 12l-8.500 3.500L12 24l-2.500-8.500L1 12l8.500-3.500ZM13 7l-4 6h3l-1 4 4-6h-3Z",
  well: "M12 2a10 10 0 0 1 10 10h-4a6 6 0 0 0-6-6ZM22 14a10 10 0 0 1-10 8v-4a6 6 0 0 0 5.700-4ZM10 22A10 10 0 0 1 2 12h4a6 6 0 0 0 4 5.700ZM2 10a10 10 0 0 1 8-8v4.300A6 6 0 0 0 6.300 10ZM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5Z",
  focus: "M11 1h2v5h-2ZM11 18h2v5h-2ZM1 11h5v2H1ZM18 11h5v2h-5ZM12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z",
  rush: "M2 4h5l7 8-7 8H2l7-8ZM11 4h5l7 8-7 8h-5l7-8Z",
  storm: "M7 12a5 5 0 1 1 1.500-9.800A6 6 0 0 1 19 5a3.600 3.600 0 0 1 0 7h-4l-2 4h3l-6 7 1.500-5.500H9L11.500 12Z",
  twin: "M8 2a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM1 22c0-7 3-10 7-10s7 3 7 10ZM17 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM17 22h6c0-6-2-9-6-9-.700 0-1.300.100-2 .400 1.400 2 2 5 2 8.600Z",
};
