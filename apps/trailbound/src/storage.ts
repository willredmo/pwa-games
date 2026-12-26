// The hero's progress lives in localStorage on this device; there is no backend.

// Stats aren't stored: they follow from `kills`, `scrapped` and worn gear. The one-island
// game (2.0) starts fresh under its own key; the old game's save is left where it is.

export interface Save {
  /** World layout (`LAYOUT`) that `gone`, `hurt` and `grudge` point into. */
  layout?: number;
  kills: Record<string, number>;
  /** Creatures defeated, by `Enemy.key`. They never come back. */
  gone?: string[];
  /** Share of health left, for creatures hurt but still standing. */
  hurt?: Record<string, number>;
  /** Item ids worn; each knows its slot. */
  worn?: string[];
  /** Gear owned, by item id. */
  items?: Record<string, number>;
  /** Gear broken down into permanent stats. */
  scrapped?: Record<string, number>;
  /** Gear found but not looked at yet. */
  unseen?: string[];
  /** Gear the player wants to keep: never broken down. */
  kept?: string[];
  /** Learned skills and their ranks. */
  skills?: Record<string, number>;
  revenge?: Record<string, number>;
  /** Where the spirit waits, and for how much longer. */
  grave?: { x: number; y: number; left: number } | null;
  /** The creature that last beat the hero. */
  grudge?: { key: string } | null;
  /** Lit campfires, by id. */
  fires?: string[];
  /** Opened chests, by id. */
  opened?: number[];
  /** Explored map cells, a bit each, as hex. */
  seen?: string;
  x?: number;
  y?: number;
  hp?: number;
}

export const totalKills = (kills: Record<string, number>) => Object.values(kills).reduce((a, b) => a + b, 0);

export interface Settings {
  haptics: boolean;
  /** Hero look id (heroes.ts). */
  look: string;
}

const SAVE_KEY = "trailbound.save.v2";
const SETTINGS_KEY = "trailbound.settings.v1";

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage blocked: progress just isn't kept */
  }
}

export const loadSave = () => read<Save>(SAVE_KEY);
export const writeSave = (s: Save) => write(SAVE_KEY, s);
export const clearSave = () => localStorage.removeItem(SAVE_KEY);
export const loadSettings = (): Settings => ({ haptics: true, look: "squire", ...read<Partial<Settings>>(SETTINGS_KEY) });
export const saveSettings = (s: Settings) => write(SETTINGS_KEY, s);
