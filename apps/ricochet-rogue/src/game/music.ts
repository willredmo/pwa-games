// A quiet generated loop per act (pentatonic plucks, koto-like), off by
// default. Notes are scheduled a little ahead on the audio clock; nothing in
// the game waits on it. Vite hot-reloads modules, so a reloaded copy stops the
// old one (dev only).

import { audioContext, onUnlock } from "./audio";
import { getSettings, onSettings } from "../settings";

const SCALES: number[][] = [
  [0, 2, 4, 7, 9, 12, 14, 16],
  [0, 3, 5, 7, 10, 12, 15, 17],
  [0, 1, 5, 7, 8, 12, 13, 17],
  [0, 2, 3, 7, 8, 12, 14, 15],
];
const ROOTS = [220, 196, 174.6, 164.8];

let act = 0;
let timer: number | null = null;
let next = 0;
let step = 0;
let bus: GainNode | null = null;
let seed = 1;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function pluck(c: AudioContext, f: number, t: number, vol: number): void {
  const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain();
  o.type = "triangle";
  o2.type = "sine";
  o.frequency.value = f;
  o2.frequency.value = f * 2.01;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
  o.connect(g); o2.connect(g); g.connect(bus!);
  o.start(t); o2.start(t);
  o.stop(t + 1.7); o2.stop(t + 1.7);
}

function tick(): void {
  const c = audioContext();
  if (!c || !getSettings().music || !getSettings().sound) return;
  if (!bus) { bus = c.createGain(); bus.gain.value = 0.22; bus.connect(c.destination); }
  if (next < c.currentTime) next = c.currentTime + 0.05;
  const scale = SCALES[act % SCALES.length], root = ROOTS[act % ROOTS.length], beat = 0.42;
  while (next < c.currentTime + 0.6) {
    if (step % 8 === 0) pluck(c, root / 2, next, 0.25);
    if (rand() < 0.62) pluck(c, root * Math.pow(2, scale[Math.floor(rand() * scale.length)] / 12), next, 0.12 + rand() * 0.08);
    next += beat * (rand() < 0.2 ? 1.5 : 1);
    step++;
  }
}

function start(): void {
  if (timer != null) return;
  timer = window.setInterval(tick, 200);
}
function stop(): void {
  if (timer != null) window.clearInterval(timer);
  timer = null;
}

/** Which act's loop to play (0 = menu). */
export function setMusicAct(a: number): void { act = a; }

onSettings((s) => (s.music && s.sound ? start() : stop()));
onUnlock(() => { if (getSettings().music) start(); });

if (import.meta.hot) import.meta.hot.dispose(stop);
