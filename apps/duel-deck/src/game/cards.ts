import { mergeGain } from "../engine/board";
import { UNITS } from "../engine/units";

// A card in the hand (2026-12-30): a unit type and the level it arrives at,
// which Luck decides (economy.ts `LUCK_ODDS`). Kept as one string, "guard" or
// "guard:2", so hands save, freeze, undo and change seats as they always did.
// Read one through these, never as a unit key.

/** The unit type on a card. */
export const cardKey = (card: string): string => card.split(":")[0];
/** The level it arrives at (1 unless Luck made it better). */
export const cardLevel = (card: string): number => Number(card.split(":")[1]) || 1;
export const cardOf = (key: string, level = 1): string => (level > 1 ? `${key}:${level}` : key);

/** The attack and health a card's unit arrives with: its levels count as merges of its own type. */
export function cardStats(card: string, ratio?: number): { atk: number; hp: number } {
  const key = cardKey(card);
  const u = UNITS[key];
  if (!u) return { atk: 0, hp: 0 };
  let atk = u.atk;
  let hp = u.maxHp;
  for (let m = 0; m < cardLevel(card) - 1; m++) {
    const gain = mergeGain(key, ratio, m);
    atk += gain.atk;
    hp += gain.hp;
  }
  return { atk, hp };
}
