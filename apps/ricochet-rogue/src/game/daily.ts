// The Daily Fold: one run per calendar day, the same for everyone. It is a
// single line of stages (no map, no choices, a fixed gift after each stage)
// with several bosses. Each day is easy, medium or hard, from its date.

import { dailySeed } from "./meta";
import { ENVS } from "./boss";

export type Diff = "easy" | "medium" | "hard";

export interface DailyPlan {
  diff: Diff;
  /** The day's world (boss.ts ENVS). */
  env: string;
  /** Fights before each boss. */
  fights: number;
  /** Boss of each segment, in order ("final" = The Folding). */
  bosses: string[];
  /** Which fight in each segment is an elite (-1 = none). */
  elite: number;
  /** Stage health multiplier. */
  hp: number;
  label: string;
}

/** Bosses here are places in the world's list ("0"–"2") or "final"; dailyPlan names them. */
export const PLANS: Record<Diff, Omit<DailyPlan, "diff" | "env">> = {
  easy: { fights: 3, bosses: ["0", "1"], elite: -1, hp: 0.85, label: "Easy" },
  medium: { fights: 3, bosses: ["0", "1", "2"], elite: 2, hp: 1.3, label: "Medium" },
  hard: { fights: 3, bosses: ["0", "1", "2", "final"], elite: 1, hp: 1.2, label: "Hard" },
};

/** Easy, medium or hard for a date (yyyy-mm-dd): about 40 / 35 / 25 in every hundred days. */
export function dailyDifficulty(date: string): Diff {
  // mix the bits: neighbouring dates hash to neighbouring numbers otherwise
  let h = dailySeed(date + ":diff");
  h ^= h >>> 16; h = Math.imul(h, 0x45d9f3b); h ^= h >>> 16; h = Math.imul(h, 0x45d9f3b); h ^= h >>> 16;
  h = (h >>> 0) % 100;
  return h < 40 ? "easy" : h < 75 ? "medium" : "hard";
}

/** The day's world: the three take turns, shuffled by the date. */
export function dailyEnv(date: string): string {
  let h = dailySeed(date + ":env");
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12;
  return ENVS[(h >>> 0) % ENVS.length].id;
}

export function dailyPlan(date: string): DailyPlan {
  const diff = dailyDifficulty(date), env = dailyEnv(date), e = ENVS.find((x) => x.id === env)!;
  const p = PLANS[diff];
  return { diff, env, ...p, bosses: p.bosses.map((b) => (b === "final" ? "final" : e.bosses[Number(b)].id)) };
}

/** Stages in a day's line (The Folding counts as one stage of three phases). */
export const stageCount = (p: DailyPlan) => p.bosses.reduce((n, b) => n + (b === "final" ? 1 : p.fights + 1), 0);

export const DIFF_COLOR: Record<Diff, string> = { easy: "#2a9d8f", medium: "#e9c46a", hard: "#e63946" };
