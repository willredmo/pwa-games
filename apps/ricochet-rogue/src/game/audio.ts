// Small synthesised paper sounds (no audio files). iOS unlocks audio only at
// the end of a tap, and can leave the context "interrupted" after a call or
// backgrounding, so every tap end resumes it when it isn't running.

import { getSettings, onSettings } from "../settings";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
let lastHit = 0;
let hitsThisFrame = 0;
let combo = 0;

function ensure(): AudioContext | null {
  if (ctx) return ctx;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = getSettings().sound ? 0.5 : 0;
  master.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}

/** The shared context (music uses it too). Null until a tap has unlocked it. */
export function audioContext(): AudioContext | null {
  return ctx && ctx.state === "running" ? ctx : null;
}

const unlockers = new Set<() => void>();
export function onUnlock(f: () => void): () => void { unlockers.add(f); return () => unlockers.delete(f); }
export function unlockAudio(): void {
  const c = ensure();
  if (c && c.state !== "running") void c.resume().then(() => unlockers.forEach((f) => f())).catch(() => {});
  else if (c) unlockers.forEach((f) => f());
}
for (const t of ["touchend", "click", "keydown"]) window.addEventListener(t, unlockAudio, { passive: true });
onSettings((s) => { if (master) master.gain.value = s.sound ? 0.5 : 0; });

function ready(): AudioContext | null {
  if (!getSettings().sound || !ctx || ctx.state !== "running" || !master) return null;
  return ctx;
}

function tone(freq: number, dur: number, type: OscillatorType, vol: number, slide = 0, delay = 0): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master!);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function burst(dur: number, freq: number, vol: number, q = 1): void {
  const c = ready();
  if (!c || !noise) return;
  const t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noise;
  f.type = "bandpass";
  f.frequency.value = freq;
  f.Q.value = q;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(master!);
  s.start(t, Math.random() * 0.1);
  s.stop(t + dur + 0.02);
}

export const sfx = {
  /** Called once per frame, so a 60-ball volley doesn't stack 60 clicks. */
  frame(): void { hitsThisFrame = 0; },
  shotStart(): void { combo = 0; },
  hit(crit: boolean, kind?: "arm" | "blocked"): void {
    const now = performance.now();
    if (hitsThisFrame >= 2 || now - lastHit < 28) return;
    hitsThisFrame++;
    lastHit = now;
    if (kind === "blocked") tone(2100, 0.06, "sine", 0.1, 1.2);
    else if (kind === "arm") tone(180 + Math.random() * 40, 0.06, "square", 0.05);
    else if (crit) tone(1400, 0.08, "triangle", 0.18, 1.4);
    else tone(520 + Math.random() * 380, 0.045, "triangle", 0.11);
  },
  /** Each tear in a shot climbs a little higher. */
  tear(): void {
    combo++;
    burst(0.09, Math.min(5200, 2000 + combo * 40 + Math.random() * 900), 0.35, 0.8);
  },
  boom(): void { burst(0.28, 300, 0.6, 0.6); tone(120, 0.25, "sine", 0.3, 0.5); },
  pick(plus: boolean): void { tone(plus ? 880 : 1175, 0.07, "sine", 0.2); tone(plus ? 1320 : 1568, 0.1, "sine", 0.16); },
  fire(): void {
    const now = performance.now();
    if (now - lastHit < 20) return;
    burst(0.03, 1200, 0.06, 2);
  },
  clear(): void { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, "triangle", 0.18, 0, i * 0.09)); },
  fail(): void { tone(330, 0.25, "triangle", 0.2, 0.6); },
  intent(): void { tone(196, 0.3, "sine", 0.18); tone(147, 0.4, "sine", 0.14, 0, 0.12); },
  victory(): void { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.3, "triangle", 0.16, 0, i * 0.12)); },
  click(): void { tone(900, 0.03, "triangle", 0.06); },
};
