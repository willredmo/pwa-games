import { useEffect, useRef } from "react";
import { canvasDpr } from "../game/graphics";

// The end of a round: each survivor swings, and its stroke flies off the board
// into the loser's health bar and takes a bite out of it (the user's pick,
// 2026-12-30: "One by one", design/battle/end.html). Drawn on its own
// full-screen canvas because the bar sits outside the board's. Game moves the
// health itself, at the same moments (`hit`).

export interface Strike {
  /** Where the stroke leaves the unit, in page pixels. */
  x: number;
  y: number;
  amount: number;
  /** When the stroke flies, and when it lands (ms from the start). */
  go: number;
  hit: number;
  /** Where the loser's health ends as this one lands: 0..1 of the bar. */
  from: number;
}

export interface StrikeRun {
  n: number;
  /** Who is hit. */
  side: "player" | "enemy";
  strikes: Strike[];
  /** When the bar breaks and the numbers give way to the total (ms). */
  end: number;
  /** The battle speed's stretch, for each stroke's own length. */
  pace: number;
}

const RED = "#ff5a4d";
const INK = "#1a1330";
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v));
const out = (v: number) => 1 - (1 - clamp(v)) ** 3;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

type Point = { x: number; y: number };

/** A brush stroke along a curve, from `tail` to `head` (0..1 of the way): thick at the head, dry at the tail. */
function brush(c: CanvasRenderingContext2D, a: Point, m: Point, b: Point, w: number, tail: number, head: number, seed: number): void {
  if (head - tail < 0.01) return;
  const at = (t: number): Point => ({
    x: (1 - t) ** 2 * a.x + 2 * t * (1 - t) * m.x + t * t * b.x,
    y: (1 - t) ** 2 * a.y + 2 * t * (1 - t) * m.y + t * t * b.y,
  });
  const left: Point[] = [];
  const right: Point[] = [];
  const N = 16;
  for (let i = 0; i <= N; i++) {
    const q = i / N;
    const t = mix(tail, head, q);
    const p = at(t);
    const n = at(Math.min(1, t + 0.02));
    const o = at(Math.max(0, t - 0.02));
    const dx = n.x - o.x;
    const dy = n.y - o.y;
    const d = Math.hypot(dx, dy) || 1;
    const h = w * 0.5 * Math.sin(Math.PI * Math.min(1, q * 0.93 + 0.02) ** 1.7) * (0.86 + 0.28 * rnd(seed + i));
    left.push({ x: p.x - (dy / d) * h, y: p.y + (dx / d) * h });
    right.unshift({ x: p.x + (dy / d) * h, y: p.y - (dx / d) * h });
  }
  c.save();
  c.fillStyle = RED;
  c.beginPath();
  for (const p of [...left, ...right]) c.lineTo(p.x, p.y);
  c.closePath();
  c.fill();
  c.globalAlpha *= 0.55;
  c.strokeStyle = "#fff";
  c.lineWidth = Math.max(1, w * 0.09);
  c.lineCap = "round";
  c.beginPath();
  for (let i = 6; i < left.length - 2; i++) c.lineTo(mix(left[i].x, right[N - i].x, 0.32), mix(left[i].y, right[N - i].y, 0.32));
  c.stroke();
  c.restore();
}

/** A splat: one clear blob with drops thrown out, quick in and slow out. */
function splat(c: CanvasRenderingContext2D, x: number, y: number, r: number, t: number, seed: number): void {
  if (t <= 0 || t >= 1) return;
  const g = out(t * 4);
  c.save();
  c.globalAlpha *= 1 - smooth((t - 0.3) / 0.7);
  c.fillStyle = RED;
  c.beginPath();
  for (let i = 0; i <= 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const q = r * g * (0.55 + 0.5 * rnd(seed + (i % 22)) * (i % 2 ? 1 : 0.45));
    c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.8);
  }
  c.fill();
  for (let i = 0; i < 9; i++) {
    const a = rnd(seed * 3 + i) * Math.PI * 2;
    const d = r * (0.7 + 1.2 * rnd(seed * 5 + i)) * out(t * 1.7);
    c.beginPath();
    c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8 + t * t * 16, r * (0.05 + 0.1 * rnd(seed * 7 + i)) * (1 - t * 0.5), 0, Math.PI * 2);
    c.fill();
  }
  if (t < 0.22) {
    c.globalAlpha = 1 - t / 0.22;
    c.fillStyle = "#fff";
    c.beginPath();
    c.arc(x, y, r * 0.42, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function number(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, alpha: number, grow: number): void {
  if (alpha <= 0) return;
  c.save();
  c.globalAlpha = alpha;
  c.translate(x, y);
  c.scale(grow, grow);
  c.font = `900 ${Math.round(size)}px "Avenir Next", Avenir, system-ui, sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.lineWidth = size * 0.24;
  c.strokeStyle = INK;
  c.strokeText(text, 0, 0);
  c.fillStyle = "#ff6a58";
  c.fillText(text, 0, 0);
  c.restore();
}

export function RoundStrikes({ run }: { run: StrikeRun }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    const track = document.querySelector<HTMLElement>(`.hpbar--${run.side} .hpbar__track`);
    if (!canvas || !ctx || !track) return;
    const dpr = canvasDpr();
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    const bar = track.getBoundingClientRect();
    const k = Math.max(0.9, Math.min(1.5, window.innerWidth / 390));
    const mine = run.side === "player";
    const y = bar.top + bar.height / 2;
    const end = (share: number) => (mine ? bar.left + bar.width * share : bar.right - bar.width * share);
    const top = Math.max(...run.strikes.map((s) => s.amount));
    const count = run.strikes.length;
    const start = performance.now();
    let raf = 0;
    const loop = (now: number) => {
      const u = now - start;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      run.strikes.forEach((s, i) => {
        const b = { x: end(s.from), y };
        const a = { x: s.x, y: s.y };
        const m = { x: mix(a.x, b.x, 0.35) + (mine ? -50 : 50) * k, y: mix(a.y, b.y, 0.45) };
        const p = run.pace;
        const big = s.amount / top;
        brush(ctx, a, m, b, (11 + 6 * big) * k, smooth((u - s.go - 70 * p) / (160 * p)), out((u - s.go) / (130 * p)), i + 1);
        splat(ctx, b.x, b.y, (15 + 8 * big) * k, (u - s.hit) / (400 * p), i + 3);
        // Each one's own number under where it bit, gone as the next lands; then the total takes over. One alone is the total.
        if (count > 1) {
          const t = u - s.hit;
          const until = i + 1 < count ? run.strikes[i + 1].hit : run.end;
          const x = Math.max(bar.left + 18 * k, Math.min(bar.right - 18 * k, b.x));
          const alpha = t <= 0 ? 0 : 1 - clamp((u - until + 40 * p) / (80 * p));
          number(ctx, `−${s.amount}`, x, bar.bottom + 24 * k, 26 * k, alpha, mix(1.7, 1, out(t / (110 * p))));
        }
      });
      if (u < run.end + 400 * run.pace) raf = requestAnimationFrame(loop);
      else ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [run]);
  return <canvas ref={ref} className="hpbar-blast" aria-hidden="true" />;
}
