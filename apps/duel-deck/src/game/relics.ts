// Relics (2026-12-17): small passives won in a Gauntlet run (game/gauntlet.ts)
// and kept to its end. Held as `AugmentState.relics`. The ones about stats are
// read in `applyAugments`, the reroll in `unitRerollsFor`, and the gold ones
// are set on the purse as each fight is built. No imports: the engine side
// reads these numbers.

export interface Relic {
  id: string;
  name: string;
  icon: string;
  description: string;
}

export const WHETTED_ATK = 1;
export const BUCKLER_HP = 3;
export const PLUME = { atk: 2, hp: 3 };
export const PURSE_GOLD = 4;
export const MANUAL_LEVELS = 2;
export const KIT_HEAL = 10;

export const RELICS: Relic[] = [
  { id: "blade", name: "Whetted blade", icon: "🗡️", description: `Your units have +${WHETTED_ATK} attack.` },
  { id: "buckler", name: "Old buckler", icon: "🛡️", description: `Your units have +${BUCKLER_HP} health.` },
  { id: "plume", name: "Red plume", icon: "🪶", description: `Your front unit has +${PLUME.atk} attack and +${PLUME.hp} health.` },
  { id: "purse", name: "Deep purse", icon: "👛", description: `Start every fight with ${PURSE_GOLD} more gold.` },
  { id: "tithe", name: "Tithe box", icon: "📿", description: "1 more gold every round." },
  { id: "tent", name: "Camp tent", icon: "🏕️", description: "Start every fight with one more slot." },
  { id: "dice", name: "Bone dice", icon: "🎲", description: "1 more free reroll each round." },
  { id: "manual", name: "Drill manual", icon: "📘", description: `The first card you buy each fight brings ${MANUAL_LEVELS} extra levels.` },
  { id: "kit", name: "Field kit", icon: "🧰", description: `Heal ${KIT_HEAL} more after every fight.` },
];
export const getRelic = (id?: string) => RELICS.find((r) => r.id === id);
