// Small synthesised paper sounds (no audio files). iOS unlocks audio only at
// the end of a tap, and can leave the context "interrupted" after a call or
// backgrounding, so every tap end resumes it when it isn't running.

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
let muted = false;
let lastHit = 0;
let hitsThisFrame = 0;

try { muted = localStorage.getItem("rr.muted") === "1"; } catch { /* private mode */ }

function ensure(): AudioContext | null {
  if (ctx) return ctx;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}

export function unlockAudio(): void {
  const c = ensure();
  if (c && c.state !== "running") void c.resume().catch(() => {});
}
for (const t of ["touchend", "click", "keydown"]) window.addEventListener(t, unlockAudio, { passive: true });

export function isMuted(): boolean { return muted; }
export function setMuted(m: boolean): void {
  muted = m;
  try { localStorage.setItem("rr.muted", m ? "1" : "0"); } catch { /* ignore */ }
  if (master) master.gain.value = m ? 0 : 0.5;
}

function ready(): AudioContext | null {
  if (muted || !ctx || ctx.state !== "running" || !master) return null;
  return ctx;
}

function tone(freq: number, dur: number, type: OscillatorType, vol: number, slide = 0): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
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
  hit(crit: boolean): void {
    const now = performance.now();
    if (hitsThisFrame >= 2 || now - lastHit < 28) return;
    hitsThisFrame++;
    lastHit = now;
    if (crit) tone(1400, 0.08, "triangle", 0.18, 1.4);
    else tone(520 + Math.random() * 380, 0.045, "triangle", 0.11);
  },
  tear(): void { burst(0.09, 2200 + Math.random() * 1200, 0.35, 0.8); },
  boom(): void { burst(0.28, 300, 0.6, 0.6); tone(120, 0.25, "sine", 0.3, 0.5); },
  pick(plus: boolean): void { tone(plus ? 880 : 1175, 0.07, "sine", 0.2); tone(plus ? 1320 : 1568, 0.1, "sine", 0.16); },
  fire(): void {
    const now = performance.now();
    if (now - lastHit < 20) return;
    burst(0.03, 1200, 0.06, 2);
  },
  clear(): void { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.18, "triangle", 0.18), i * 90)); },
  fail(): void { tone(330, 0.25, "triangle", 0.2, 0.6); },
};
