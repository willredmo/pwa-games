// Everything lives in localStorage on the device: the run in progress, the
// endless game in progress, and best results.

import type { RunState } from "./game/run";
import type { EndlessState } from "./game/endless";

const KEYS = { run: "rr.run", endless: "rr.endless", best: "rr.best", seen: "rr.seenHelp" };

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

export const loadRun = (): RunState | null => {
  const r = read<RunState>(KEYS.run);
  return r && r.v === 1 && r.phase !== "over" ? r : null;
};
export const saveRun = (r: RunState | null) => write(KEYS.run, r);
export const loadEndless = (): EndlessState | null => {
  const e = read<EndlessState>(KEYS.endless);
  return e && e.v === 1 && !e.over ? e : null;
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

export const seenHelp = () => read<boolean>(KEYS.seen) === true;
export const markHelpSeen = () => write(KEYS.seen, true);
