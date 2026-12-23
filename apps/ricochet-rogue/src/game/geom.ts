// Shapes and collision. Every brick is a polygon (curves are polygons with
// enough points to look round), so one circle-vs-polygon test handles all of
// them. Board space is 369 × 598 units, origin top-left (see BOARD).

export type Vec = [number, number];

export const BOARD = { w: 369, h: 598 };

export function rng(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

export const polar = (c: Vec, r: number, a: number): Vec => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
export const mid = (a: Vec, b: Vec): Vec => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

export function rotPts(pts: Vec[], o: Vec, a: number): Vec[] {
  if (!a) return pts;
  const c = Math.cos(a), s = Math.sin(a);
  return pts.map(([x, y]) => [o[0] + (x - o[0]) * c - (y - o[1]) * s, o[1] + (x - o[0]) * s + (y - o[1]) * c]);
}
export const rectPts = (x: number, y: number, w: number, h: number, rot = 0): Vec[] =>
  rotPts([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], [x + w / 2, y + h / 2], rot);
export function ngon(cx: number, cy: number, r: number, n: number, rot = 0): Vec[] {
  const p: Vec[] = [];
  for (let i = 0; i < n; i++) p.push(polar([cx, cy], r, rot + (i * 2 * Math.PI) / n));
  return p;
}
export const circlePts = (cx: number, cy: number, r: number) => ngon(cx, cy, r, Math.max(16, Math.round(r * 1.6)));
export function arcPts(cx: number, cy: number, r1: number, r2: number, a0: number, a1: number): Vec[] {
  const n = Math.max(3, Math.ceil((Math.abs(a1 - a0) * r2) / 6)), p: Vec[] = [];
  for (let i = 0; i <= n; i++) p.push(polar([cx, cy], r2, a0 + ((a1 - a0) * i) / n));
  for (let i = n; i >= 0; i--) p.push(polar([cx, cy], r1, a0 + ((a1 - a0) * i) / n));
  return p;
}
export function petalPts(bx: number, by: number, len: number, wid: number, ang: number, t0 = 0, t1 = 1): Vec[] {
  const n = 10, L: Vec[] = [], R: Vec[] = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((t1 - t0) * i) / n, w = (wid / 2) * Math.pow(Math.sin(Math.PI * t), 0.7);
    L.push([t * len, -w]);
    R.push([t * len, w]);
  }
  const c = Math.cos(ang), s = Math.sin(ang);
  return [...L, ...R.reverse()].map(([x, y]) => [bx + x * c - y * s, by + x * s + y * c]);
}
export function centroid(p: Vec[]): Vec {
  let a = 0, x = 0, y = 0;
  for (let i = 0; i < p.length; i++) {
    const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % p.length], f = x0 * y1 - x1 * y0;
    a += f; x += (x0 + x1) * f; y += (y0 + y1) * f;
  }
  if (Math.abs(a) < 1e-6) return p.reduce<Vec>((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]);
  return [x / (3 * a), y / (3 * a)];
}
export function shrink(pts: Vec[], d: number): Vec[] {
  const c = centroid(pts);
  const avg = pts.reduce((s, p) => s + Math.hypot(p[0] - c[0], p[1] - c[1]), 0) / pts.length;
  const k = Math.max(0.2, 1 - d / avg);
  return pts.map((p) => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]);
}
/** n×n small triangles filling triangle abc. */
export function subdiv(a: Vec, b: Vec, c: Vec, n: number): Vec[][] {
  const P = (i: number, j: number): Vec => [a[0] + ((b[0] - a[0]) * i) / n + ((c[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * i) / n + ((c[1] - a[1]) * j) / n];
  const out: Vec[][] = [];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n - i; j++) {
      out.push([P(i, j), P(i + 1, j), P(i, j + 1)]);
      if (i + j < n - 1) out.push([P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]);
    }
  return out;
}
/** Splits a triangle in two across its longest edge. */
export function split2(a: Vec, b: Vec, c: Vec): Vec[][] {
  const len = (e: Vec[]) => Math.hypot(e[0][0] - e[1][0], e[0][1] - e[1][1]);
  const e = [[a, b, c], [b, c, a], [c, a, b]].sort((x, y) => len(y) - len(x))[0];
  const m = mid(e[0], e[1]);
  return [[e[0], m, e[2]], [m, e[1], e[2]]];
}
export function gothicArch(x0: number, x1: number, ySpring: number): Vec[] {
  const w = x1 - x0, pts: Vec[] = [];
  for (let i = 0; i <= 8; i++) { const a = Math.PI - ((i / 8) * Math.PI) / 3; pts.push([x1 + w * Math.cos(a), ySpring - w * Math.sin(a)]); }
  for (let i = 1; i <= 8; i++) { const a = Math.PI / 3 - ((i / 8) * Math.PI) / 3; pts.push([x0 + w * Math.cos(a), ySpring - w * Math.sin(a)]); }
  return pts;
}
export function starPts(x: number, y: number, r: number, inner = 0.45, rot = 0, n = 5): Vec[] {
  return Array.from({ length: n * 2 }, (_, i) => polar([x, y], i % 2 ? r * inner : r, -Math.PI / 2 + rot + (i * Math.PI) / n));
}

export function bboxOf(p: Vec[]): [number, number, number, number] {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of p) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  return [x0, y0, x1, y1];
}
export function inPoly(x: number, y: number, p: Vec[]): boolean {
  let ins = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i], [xj, yj] = p[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}

/** Closest point on the polygon outline to (x, y). */
export function closestOnPoly(x: number, y: number, p: Vec[]): { cx: number; cy: number; d2: number } {
  let best = Infinity, bx = 0, by = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const ax = p[j][0], ay = p[j][1], dx = p[i][0] - ax, dy = p[i][1] - ay, l = dx * dx + dy * dy;
    const t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0;
    const qx = ax + t * dx, qy = ay + t * dy, d2 = (x - qx) ** 2 + (y - qy) ** 2;
    if (d2 < best) { best = d2; bx = qx; by = qy; }
  }
  return { cx: bx, cy: by, d2: best };
}

/** Circle vs polygon: the push-out normal and depth, or null. */
export function circlePoly(x: number, y: number, r: number, p: Vec[]): { nx: number; ny: number; depth: number } | null {
  const { cx, cy, d2 } = closestOnPoly(x, y, p);
  const inside = inPoly(x, y, p);
  if (!inside && d2 >= r * r) return null;
  const d = Math.sqrt(d2) || 1e-6;
  let nx = (x - cx) / d, ny = (y - cy) / d;
  if (inside) { nx = -nx; ny = -ny; }
  return { nx, ny, depth: inside ? r + d : r - d };
}
