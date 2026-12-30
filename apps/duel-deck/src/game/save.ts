import { GRAPHICS, type Graphics } from "./graphics";
import type { Ghost } from "./ghost";
import type { Commit } from "../online/room";
import { reserveUnitIds } from "../engine/board";
import type { Board } from "../engine/types";
import type { AugmentState } from "./augments";
import { dropCommander } from "./commanders";
import type { Econ } from "./economy";
import type { Difficulty } from "./match";
import type { MatchStats } from "./stats";
import type { Hotseat } from "./hotseat";
import type { EventDeal } from "./events";

// The saved match, and the settings that outlive it.
//
// Lives here rather than in the match component because the title screen reads
// the save too — it needs the round and difficulty for its Continue button
// without mounting the game. Only matches against the CPU are saved; an online
// match is rejoined through the room instead (online/room.ts), since the
// opponent's row is the server's copy, not ours to restore.

const MATCH_KEY = "duel-deck:match";
/** A pass-and-play match has its own save, so it never ends a CPU match in progress. */
const HOTSEAT_KEY = "duel-deck:hotseat";
export type MatchKind = "cpu" | "hotseat" | "ghost";
const GHOST_KEY = "duel-deck:ghost";
const keyOf = (kind: MatchKind) => (kind === "hotseat" ? HOTSEAT_KEY : kind === "ghost" ? GHOST_KEY : MATCH_KEY);
/** Bump when the saved shape changes — older saves are then ignored. */
export const SAVE_VERSION = 6;

export interface SavedMatch {
  version: number;
  board: Board;
  round: number;
  offer: string[];
  player: AugmentState;
  enemy: AugmentState;
  /**
   * The round opens with an upgrade choice that hasn't been made yet. Saved so
   * a reload lands back on the choice instead of skipping it.
   */
  augmentPending?: boolean;
  /** Enemy AI difficulty, fixed once the first round is committed. */
  difficulty?: Difficulty;
  /** Running tallies for the end-of-match screen. */
  stats?: MatchStats;
  /** Unit-offer slots frozen to carry into the next round. */
  frozen?: number[];
  /** Seeds the upgrade rarities (`rollRarity`); absent in older saves, which get a new one. */
  seed?: string;
  /** This round's event, while either side still has a pick to make (and after, until the next one). */
  event?: EventDeal;
  /** Pass and play: who holds the phone, and the other player's things. */
  hotseat?: Hotseat;
  /** A ghost duel: the ghost being played (game/ghost.ts). */
  ghost?: Ghost;
  /** Your rows so far, to share as a ghost when the match ends. */
  record?: Commit[];
}

export function loadMatch(kind: MatchKind = "cpu"): SavedMatch | null {
  try {
    const raw = localStorage.getItem(keyOf(kind));
    if (!raw) return null;
    const s = JSON.parse(raw) as SavedMatch;
    if (s.version !== SAVE_VERSION || !s.board || !s.player || !s.enemy) return null;
    if (!Number.isInteger(s.round) || !Array.isArray(s.offer)) return null;
    if ((kind === "hotseat") !== !!s.hotseat || (kind === "ghost") !== !!s.ghost) return null;
    for (const st of [s.player, s.enemy]) {
      dropCommander(st);
      // Level-2 cards, bought before 2.1.0: about what two steps of Luck deal.
      const old = st.econ as (Econ & { tier?: number }) | undefined;
      if (old?.tier) {
        if (old.tier > 1) old.luck ??= 2;
        delete old.tier;
      }
    }
    reserveUnitIds(s.board);
    if (s.hotseat?.locked) reserveUnitIds(s.hotseat.locked.board);
    return s;
  } catch {
    return null; // corrupt or storage disabled — start fresh
  }
}

export function saveMatch(s: Omit<SavedMatch, "version">) {
  try {
    localStorage.setItem(keyOf(s.hotseat ? "hotseat" : s.ghost ? "ghost" : "cpu"), JSON.stringify({ ...s, version: SAVE_VERSION }));
  } catch {
    /* not persisting is fine — the match still plays */
  }
}

export function clearMatch(kind: MatchKind = "cpu") {
  try {
    localStorage.removeItem(keyOf(kind));
  } catch {
    /* nothing to clear if storage is unavailable */
  }
}

// --- Settings -------------------------------------------------------------

const SETTINGS_KEY = "duel-deck:settings";

/** Battle playback speeds, cycled by the HUD button in this order. */
export const SPEEDS = [1, 2, 3] as const;
export type Speed = (typeof SPEEDS)[number];

export interface Settings {
  /** Opponent chosen on the title screen; carried into the next match. */
  difficulty: Difficulty;
  /** Battle playback multiplier. */
  speed: Speed;
  sound: boolean;
  /** Background music; only heard while `sound` is on too. */
  music: boolean;
  /** The running blow-by-blow shown where the offer cards sit during a battle. */
  battleLog: boolean;
  /** Health both players start a match with (START_HP_OPTIONS). */
  startHp: number;
  /** Match settings (MatchRules), used for CPU matches and when hosting a duel. */
  easy: boolean;
  synergies: boolean;
  upgrades: boolean;
  commanders: boolean;
  events: boolean;
  /** Gold economy for a CPU match (MatchRules.economy). */
  economy: boolean;
  /** Level cap (LEVEL_CAP_OPTIONS in match.ts). */
  levelCap: number;
  /** Progression locks in a CPU match (MatchRules.unlocks). */
  unlocks: "mine" | "even" | "all";
  /** How battles look (cosmetic, local): see `Look`. */
  look: Look;
  /** Graphics quality for this device (game/graphics.ts). */
  graphics: Graphics;
  /** Pass and play: the two players' names as typed ("" = Player 1 / Player 2). */
  names: [string, string];
}

/**
 * Normal; Kawaii (your units pink and cute, the battle uwu, units hop away
 * instead of dying); Bloody (hits bleed, deaths splatter, wounds show).
 */
export type Look = "normal" | "kawaii" | "bloody";
export const LOOKS: Look[] = ["normal", "kawaii", "bloody"];

const DEFAULTS: Settings = {
  difficulty: "normal",
  speed: 1,
  sound: true,
  music: true,
  battleLog: true,
  startHp: 200,
  easy: false,
  synergies: true,
  upgrades: true,
  commanders: true,
  events: true,
  economy: false,
  levelCap: 10,
  unlocks: "mine",
  look: "normal",
  graphics: "high",
  names: ["", ""],
};
/** Mirrors LEVEL_CAP_OPTIONS in match.ts, for the same reason as START_HP_RANGE below. */
const LEVEL_CAPS = [8, 10, 12, 15];
/** Mirrors START_HP_MIN/MAX in match.ts (not imported: match.ts would pull the engine into this module's type-only import). */
const START_HP_RANGE = [20, 2000];

/**
 * Read the saved settings, falling back per field so a partial or older blob
 * still yields a usable set. Migrates the two keys these used to live under.
 */
export function loadSettings(): Settings {
  const read = (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  };
  let saved: Partial<Settings> & { fast?: boolean; kawaii?: boolean; blood?: boolean } = {};
  try {
    saved = JSON.parse(read(SETTINGS_KEY) ?? "{}") as Partial<Settings>;
  } catch {
    saved = {};
  }
  // Speed used to be a boolean ("fast", meaning 3×), in this blob and before
  // that in its own key. Both read as the top speed rather than resetting
  // someone who had it on back to 1×.
  const legacyFast = saved.fast ?? read("duel-deck:fast") === "1";
  const speed = SPEEDS.includes(saved.speed as Speed) ? (saved.speed as Speed) : legacyFast ? 3 : DEFAULTS.speed;
  return {
    difficulty: saved.difficulty ?? (read("duel-deck:difficulty") as Difficulty | null) ?? DEFAULTS.difficulty,
    speed,
    sound: saved.sound ?? DEFAULTS.sound,
    music: saved.music ?? DEFAULTS.music,
    battleLog: saved.battleLog ?? DEFAULTS.battleLog,
    startHp:
      Number.isInteger(saved.startHp) && saved.startHp! >= START_HP_RANGE[0] && saved.startHp! <= START_HP_RANGE[1]
        ? saved.startHp!
        : DEFAULTS.startHp,
    easy: saved.easy ?? DEFAULTS.easy,
    synergies: saved.synergies ?? DEFAULTS.synergies,
    upgrades: saved.upgrades ?? DEFAULTS.upgrades,
    commanders: saved.commanders ?? DEFAULTS.commanders,
    events: saved.events ?? DEFAULTS.events,
    economy: saved.economy ?? DEFAULTS.economy,
    levelCap: LEVEL_CAPS.includes(saved.levelCap as number) ? (saved.levelCap as number) : DEFAULTS.levelCap,
    unlocks: saved.unlocks === "even" || saved.unlocks === "all" ? saved.unlocks : DEFAULTS.unlocks,
    // Kawaii and Blood used to be switches of their own.
    look: LOOKS.includes(saved.look as Look) ? saved.look! : saved.kawaii ? "kawaii" : saved.blood ? "bloody" : DEFAULTS.look,
    graphics: GRAPHICS.includes(saved.graphics as Graphics) ? saved.graphics! : DEFAULTS.graphics,
    names: Array.isArray(saved.names) ? [String(saved.names[0] ?? ""), String(saved.names[1] ?? "")] : DEFAULTS.names,
  };
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    /* settings just won't persist */
  }
}
