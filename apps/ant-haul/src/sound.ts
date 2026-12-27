// A soft "plip" when an ant drops a block in the hole. Synthesised, no files.
// iOS unlocks audio only at the end of a tap, so unlock() runs on click, and the
// context is resumed whenever it isn't running (calls and backgrounding
// interrupt it).

let ctx: AudioContext | null = null;
let enabled = true;
let last = 0;

export function setSound(on: boolean): void {
  enabled = on;
}

export function unlock(): void {
  if (!enabled) return;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  }
  if (ctx.state !== "running") void ctx.resume().catch(() => {});
}

function tone(freq: number, dur: number, vol: number, type: OscillatorType = "sine", slide = 0.6): void {
  if (!enabled || !ctx || ctx.state !== "running") return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export function plip(): void {
  const now = performance.now();
  if (now - last < 40) return;
  last = now;
  tone(520 + Math.random() * 160, 0.09, 0.05);
}

export function pick(): void {
  tone(330, 0.12, 0.08, "triangle", 1.5);
}

export function bump(): void {
  tone(150, 0.15, 0.08, "square", 0.7);
}

/** A colony finished: a springy hop, then a pop. Brighter when its colour is all gone. */
export function done(last: boolean): void {
  tone(300, 0.16, 0.06, "triangle", 2);
  window.setTimeout(() => tone(last ? 880 : 660, 0.16, 0.07, "triangle", 1.12), 330);
  if (last) window.setTimeout(() => tone(1175, 0.26, 0.06, "triangle", 1.05), 430);
}

export function win(): void {
  [523, 659, 784, 1047].forEach((f, i) => window.setTimeout(() => tone(f, 0.22, 0.07, "triangle", 1), i * 110));
}
