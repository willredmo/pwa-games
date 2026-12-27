// Everything lives in localStorage on the device: the run in progress, the
// endless game in progress, best results and progress between runs (meta).
// Saves carry a version; older saves are converted or dropped safely.

import type { RunState } from "./game/run";
import type { EndlessState } from "./game/endless";
import { type Meta, newMeta } from "./game/meta";

const KEYS = { run: "rr.run", daily: "rr.dailyRun", endless: "rr.endless", best: "rr.best", seen: "rr.seenHelp", meta: "rr.meta" };

export interface Best { floor: number; stages: number; endless: number }

function read<T>(key: string): T | null {
  try {
    const s = localStorage.getItem(key);
    return s ? (JSON.parse(s) as T) : null;
  } catch {
    return null;
  }
}
function write(key: string, v: unknown): void {
  try {
    if (v == null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(v));
  } catch { /* storage full or private mode: play on without saving */ }
}

/** 0.1 runs (floors of five stages) can't map onto acts: they end, with a note. */
export const hadOldRun = (): boolean => {
  const r = read<{ v: number }>(KEYS.run);
  return !!r && r.v === 1;
};
export const loadRun = (): RunState | null => {
  const r = read<RunState>(KEYS.run);
  if (r && (r as { v: number }).v === 1) { write(KEYS.run, null); return null; }
  // early 0.2 dailies lived in this slot as map runs: drop them
  if (r?.daily) { write(KEYS.run, null); return null; }
  return r && r.v === 2 && r.phase !== "over" && r.phase !== "victory" ? r : null;
};
/** The Daily Fold in progress has its own slot, so it never replaces a normal run. */
export const loadDailyRun = (): RunState | null => {
  const r = read<RunState>(KEYS.daily);
  return r && r.v === 2 && r.daily && r.diff && r.phase !== "over" && r.phase !== "victory" ? r : null;
};
/** Saves a run to its slot (normal or daily); null clears that slot. */
export const saveRun = (r: RunState | null, daily = false) => write(r ? (r.daily ? KEYS.daily : KEYS.run) : daily ? KEYS.daily : KEYS.run, r);
export const loadEndless = (): EndlessState | null => {
  const e = read<EndlessState>(KEYS.endless);
  return e && e.v === 2 && !e.over ? e : null;
};
export const saveEndless = (e: EndlessState | null) => write(KEYS.endless, e);

export const loadBest = (): Best => ({ floor: 0, stages: 0, endless: 0, ...(read<Best>(KEYS.best) ?? {}) });
export function recordBest(p: Partial<Best>): Best {
  const b = loadBest();
  const next: Best = {
    floor: Math.max(b.floor, p.floor ?? 0),
    stages: Math.max(b.stages, p.stages ?? 0),
    endless: Math.max(b.endless, p.endless ?? 0),
  };
  write(KEYS.best, next);
  return next;
}

let meta: Meta | null = null;
export function loadMeta(): Meta {
  if (meta) return meta;
  const m = read<Meta>(KEYS.meta);
  meta = m && m.v === 1 ? { ...newMeta(), ...m, stats: { ...newMeta().stats, ...m.stats } } : newMeta();
  // players from 0.1 already know how to aim
  if (!m && read<boolean>(KEYS.seen)) meta.tutorialDone = true;
  const best = loadBest();
  meta.stats.bestTurn = Math.max(meta.stats.bestTurn, best.endless);
  return meta;
}
export const saveMeta = () => { if (meta) write(KEYS.meta, meta); };
export function resetProgress(): void {
  for (const k of Object.values(KEYS)) write(k, null);
  meta = null;
}

export const seenHelp = () => read<boolean>(KEYS.seen) === true;
export const markHelpSeen = () => write(KEYS.seen, true);
