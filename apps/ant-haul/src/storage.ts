import { ANT_DESIGNS, type AntDesign } from "./ants";
import { BLOCK_STYLES, TILE_STYLES, type BlockStyle, type TileStyle } from "./blocks3d";

// Progress and settings live in localStorage on this device; there is no backend.

export interface Progress {
  /** Names of the pictures cleared. */
  done: string[];
  /** Levels reached before there were difficulties (1.0): they stay open. */
  reached: number;
}

export interface Settings {
  haptics: boolean;
  sound: boolean;
  fast: boolean;
  /** How ants look. */
  ant: AntDesign;
  /** How the numbered colony tiles look. */
  tile: TileStyle;
  /** How the picture's blocks look. */
  block: BlockStyle;
}

const PROGRESS_KEY = "anthaul.progress.v3";
/** 1.1 had every picture on four difficulties, 1.0 just a level number. */
const V2_KEY = "anthaul.progress.v2";
const V1_KEY = "anthaul.progress.v1";
const SETTINGS_KEY = "anthaul.settings.v1";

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

export const loadProgress = (): Progress => {
  const p = read<Progress>(PROGRESS_KEY);
  if (p) return { done: p.done ?? [], reached: p.reached ?? 0 };
  const v2 = read<{ done?: Record<string, string[]>; reached?: number }>(V2_KEY);
  return {
    done: [...new Set(Object.values(v2?.done ?? {}).flat())],
    reached: v2?.reached ?? read<{ level: number }>(V1_KEY)?.level ?? 0,
  };
};
export const saveProgress = (p: Progress) => write(PROGRESS_KEY, p);
export const loadSettings = (): Settings => {
  const s: Settings = { haptics: true, sound: true, fast: false, ant: "classic", tile: "classic", block: "classic", ...read<Partial<Settings>>(SETTINGS_KEY) };
  if (!ANT_DESIGNS.some((d) => d.id === s.ant)) s.ant = "classic";
  if (!TILE_STYLES.some((d) => d.id === s.tile)) s.tile = "classic";
  if (!BLOCK_STYLES.some((d) => d.id === s.block)) s.block = "classic";
  return s;
};
export const saveSettings = (s: Settings) => write(SETTINGS_KEY, s);
