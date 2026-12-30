import { memo } from "react";

// The cracks in a frozen card's ice. Grown from a seed, so every card cracks its own way and keeps its
// cracks for as long as it stays frozen.

const W = 72;
const H = 130;

interface Line {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  w: number;
}

function randomFrom(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One crack: short uneven steps that keep roughly to a heading, thinning out, with side cracks splitting off. */
function grow(out: Line[], rnd: () => number, x: number, y: number, heading: number, length: number, w: number, depth: number) {
  let left = length;
  let bend = heading;
  while (left > 0 && out.length < 90) {
    const step = Math.min(left, 3 + rnd() * 10);
    // Mostly small kinks, now and then a sharp one.
    bend = heading + (rnd() - 0.5) * (rnd() < 0.15 ? 1.5 : 0.6);
    const nx = x + Math.cos(bend) * step;
    const ny = y + Math.sin(bend) * step;
    const now = w * (0.3 + 0.7 * (left / length));
    out.push({ x1: x, y1: y, x2: nx, y2: ny, w: now });
    x = nx;
    y = ny;
    left -= step;
    if (x < -2 || x > W + 2 || y < -2 || y > H + 2) return;
    if (depth < 2 && rnd() < 0.34)
      grow(out, rnd, x, y, bend + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.7), left * (0.3 + rnd() * 0.45), now * 0.65, depth + 1);
    heading += (rnd() - 0.5) * 0.25;
  }
}

function cracksFor(seed: string): Line[] {
  const rnd = randomFrom(seed);
  const out: Line[] = [];
  // Ice gives way at its edges: two main cracks from different sides, and sometimes a small third.
  const edges = [
    () => ({ x: rnd() * W * 0.5, y: 0, a: Math.PI / 2 }),
    () => ({ x: 0, y: H * (0.25 + rnd() * 0.6), a: 0 }),
    () => ({ x: W, y: H * (0.35 + rnd() * 0.5), a: Math.PI }),
    () => ({ x: W * (0.2 + rnd() * 0.6), y: H, a: -Math.PI / 2 }),
  ];
  const first = Math.floor(rnd() * 4);
  const count = 2 + (rnd() < 0.5 ? 1 : 0);
  for (let i = 0; i < count; i++) {
    const e = edges[(first + i * (i === 1 ? 2 : 1) + (i === 2 ? 1 : 0)) % 4]();
    grow(out, rnd, e.x, e.y, e.a + (rnd() - 0.5) * 1.1, i === 2 ? 16 + rnd() * 16 : 48 + rnd() * 45, i === 2 ? 0.45 : 0.8, 0);
  }
  return out;
}

export const IceCracks = memo(function IceCracks({ seed }: { seed: string }) {
  const lines = cracksFor(seed);
  const draw = (color: string, opacity: number, by: number, grow = 0) => (
    <g stroke={color} opacity={opacity} strokeLinecap="round" transform={by ? `translate(${by} ${by})` : undefined}>
      {lines.map((l, i) => (
        <line key={i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} strokeWidth={l.w + grow} />
      ))}
    </g>
  );
  return (
    <svg className="card__ice-cracks" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
      {/* Clouded ice round the crack, its dark depth, and the lit edge. */}
      {draw("#e1f5ff", 0.12, 0, 3.5)}
      {draw("#193c73", 0.4, 0.6)}
      {draw("#f0faff", 0.65, 0)}
    </svg>
  );
});
