// Player settings, kept on the device.

export interface Settings {
  sound: boolean;
  music: boolean;
  /** Speed a shot starts at. */
  speed: 1 | 2;
  /** Speed up long shots on their own (2× after 6 s, 4× after 12 s). */
  autoSpeed: boolean;
  /** Swipe back like a slingshot (Ballz-style), or point at where the balls should go. */
  aim: "pull" | "point";
  leftHanded: boolean;
  motion: "system" | "reduced" | "full";
}

const KEY = "rr.settings";
const DEFAULTS: Settings = { sound: true, music: false, speed: 1, autoSpeed: true, aim: "pull", leftHanded: false, motion: "system" };

let current: Settings = { ...DEFAULTS };
try {
  const s = localStorage.getItem(KEY);
  if (s) current = { ...DEFAULTS, ...JSON.parse(s) };
  // 0.2 drafts had steady/normal/quick fine-aim levels
  if (current.aim !== "pull" && current.aim !== "point") current.aim = "pull";
  // older builds kept sound in its own key
  if (localStorage.getItem("rr.muted") === "1") current.sound = false;
} catch { /* private mode */ }

const listeners = new Set<(s: Settings) => void>();
export const getSettings = () => current;
export function setSettings(p: Partial<Settings>): void {
  current = { ...current, ...p };
  try { localStorage.setItem(KEY, JSON.stringify(current)); localStorage.removeItem("rr.muted"); } catch { /* ignore */ }
  for (const l of listeners) l(current);
}
export function onSettings(l: (s: Settings) => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function reducedMotion(): boolean {
  if (current.motion === "reduced") return true;
  if (current.motion === "full") return false;
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}
