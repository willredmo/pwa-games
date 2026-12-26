import {
  CENTER, HOUSES, PONDS, REGIONS, TRAILS, WORLD_H, WORLD_W, ZONES, coast, inland, regionAt, zoneAt,
  type Obstacle, type Pt, type Zone,
} from "./world";

// The island itself: zone ground baked into chunk canvases as you walk, with trails, ponds,
// tufts and foam drawn over it each frame so they stay sharp. Also the whole island at once,
// for the minimap and the big map.

export const TAU = Math.PI * 2;

export function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

export function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
}

export function hash(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---------- zone shapes ----------

const ORDER = new Map(ZONES.map((z, i) => [z, i]));
const label = (x: number, y: number) => ORDER.get(zoneAt(x, y))!;

/**
 * Add the area where a lattice of values is above `iso` to a path. Crossings are
 * interpolated, so a blurred yes/no field comes out as smooth curves.
 */
function contour(path: Path2D, f: Float32Array, cols: number, rows: number, x0: number, y0: number, step: number, iso: number) {
  for (let j = 0; j < rows - 1; j++) {
    let run = -1;
    const y = y0 + j * step;
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i;
      const last = i === cols - 1;
      const v = last ? null : [f[k], f[k + 1], f[k + 1 + cols], f[k + cols]];
      const above = v ? v.reduce((n, q) => n + (q > iso ? 1 : 0), 0) : 0;
      if (above === 4) {
        if (run < 0) run = i;
        continue;
      }
      // Full cells go in as one long strip.
      if (run >= 0) path.rect(x0 + run * step, y, (i - run) * step, step);
      run = -1;
      if (!v || !above) continue;
      const x = x0 + i * step;
      let first = true;
      const to = (px: number, py: number) => {
        if (first) path.moveTo(px, py);
        else path.lineTo(px, py);
        first = false;
      };
      for (let c = 0; c < 4; c++) {
        const a = v[c], b = v[(c + 1) % 4];
        const ax = c === 1 || c === 2 ? 1 : 0, ay = c > 1 ? 1 : 0;
        const bx = c === 0 || c === 1 ? 1 : 0, by = c === 1 || c === 2 ? 1 : 0;
        if (a > iso) to(x + ax * step, y + ay * step);
        if (a > iso !== b > iso) {
          const q = (iso - a) / (b - a);
          to(x + (ax + (bx - ax) * q) * step, y + (ay + (by - ay) * q) * step);
        }
      }
      path.closePath();
    }
  }
}

/** The shore at an offset (positive is out to sea), as points over a range of directions. */
function shore(path: Path2D | CanvasRenderingContext2D, a0: number, a1: number, off: (a: number) => number, step = 0.004) {
  const n = Math.ceil((a1 - a0) / step);
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    const r = coast(a) + off(a);
    if (i) path.lineTo(CENTER.x + Math.cos(a) * r, CENTER.y + Math.sin(a) * r);
    else path.moveTo(CENTER.x + Math.cos(a) * r, CENTER.y + Math.sin(a) * r);
  }
}

// ---------- chunks ----------

const CHUNK = 512;
/** Canvas pixels per world unit: only soft shapes are baked, so it can be low. */
const PX = 1.25;
/** Chunks lap over each other by 2 px, or seams would show at odd zooms. */
const PAD = 2 / PX;
const SIZE = CHUNK * PX + 4;
/** 12 × 1.65 MB, about 20 MB. iPhones have little room for canvases. */
const CAP = 12;
const STEP = 16;

interface Chunk { cx: number; cy: number; canvas: HTMLCanvasElement; tufts: Map<string, Path2D> }
const chunks = new Map<number, Chunk>();
const chunkKey = (cx: number, cy: number) => cy * 1000 + cx;

/** Small marks on the ground: grass, pebbles, drifts or cracks. */
type Mark = "grass" | "pebble" | "drift" | "crack";
const MARKS: Record<string, [Mark, Mark, string?]> = {
  "Village": ["grass", "grass"], "Meadow": ["grass", "grass"], "Pinewood": ["grass", "grass"],
  "Old Ruins": ["grass", "pebble"], "Mistfen": ["grass", "grass"], "Stormcrags": ["pebble", "grass"], "Warden's Hollow": ["pebble", "grass"],
  "Snowfields": ["drift", "drift"], "Frozen Lake": ["crack", "drift", "#9fc2da"], "Ice Caverns": ["crack", "pebble", "#b9d3ea"],
  "Glacier Pass": ["drift", "crack"], "Frozen Citadel": ["crack", "pebble"], "Wyrm's Perch": ["drift", "crack"],
  "Ash Dunes": ["drift", "pebble"], "Lava Fields": ["crack", "pebble", "#e8662a"], "Obsidian Keep": ["pebble", "crack"],
  "Cinder Wastes": ["pebble", "drift"], "Throne of Fire": ["crack", "pebble", "#d9482a"], "Dragon's Roost": ["crack", "pebble", "#e8662a"],
};

function mark(p: Path2D, kind: Mark, x: number, y: number, r: number) {
  if (kind === "grass") {
    p.rect(x, y, 3, 8);
    p.rect(x + 5, y + 2, 3, 6);
    p.rect(x - 5, y + 3, 3, 5);
  } else if (kind === "pebble") {
    p.moveTo(x + 5, y);
    p.ellipse(x, y, 5, 3.5, 0, 0, TAU);
    p.moveTo(x + 13, y + 4);
    p.ellipse(x + 10, y + 4, 3, 2.2, 0, 0, TAU);
  } else if (kind === "drift") {
    const w = 14 + r * 16;
    p.moveTo(x - w, y);
    p.quadraticCurveTo(x, y - 9, x + w, y);
    p.quadraticCurveTo(x, y - 4, x - w, y);
  } else {
    const d = r > 0.7 ? -1 : 1;
    p.moveTo(x - 16 * d, y - 5);
    p.lineTo(x - 3 * d, y - 1);
    p.lineTo(x + 5 * d, y - 6);
    p.lineTo(x + 18 * d, y + 3);
    p.lineTo(x + 5 * d, y - 2.5);
    p.lineTo(x - 2 * d, y + 3);
    p.closePath();
  }
}

/** Bake a chunk's ground: a few milliseconds. */
function bake(cx: number, cy: number, canvas: HTMLCanvasElement): Chunk {
  const ctx = canvas.getContext("2d")!;
  const X = cx * CHUNK, Y = cy * CHUNK;
  ctx.setTransform(PX, 0, 0, PX, (PAD - X) * PX, (PAD - Y) * PX);
  ctx.globalAlpha = 1;

  // Zones on a lattice; every sample depends on its place in the world only, so chunks match.
  const n = CHUNK / STEP + 5, m = n + 2;
  const at = new Uint8Array(m * m);
  const here = new Set<number>();
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) here.add((at[j * m + i] = label(X + (i - 3) * STEP, Y + (j - 3) * STEP)));
  const [base, ...rest] = [...here].sort((a, b) => a - b);
  ctx.fillStyle = ZONES[base].grass;
  ctx.fillRect(X - PAD, Y - PAD, CHUNK + PAD * 2, CHUNK + PAD * 2);
  const f = new Float32Array(n * n);
  for (const z of rest) {
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        let v = 0;
        for (let q = 0; q < 9; q++) {
          const dx = q % 3, dy = (q / 3) | 0;
          if (at[(j + dy) * m + i + dx] >= z) v += (dx === 1 ? 2 : 1) * (dy === 1 ? 2 : 1);
        }
        v /= 16;
        // A little noise keeps the edge from running too smoothly.
        f[j * n + i] = v > 0 && v < 1 ? v + (hash(cx * 32 + i, cy * 32 + j) - 0.5) * 0.34 : v;
      }
    }
    ctx.fillStyle = ZONES[z].grass;
    for (const [iso, alpha] of [[0.14, 0.35], [0.32, 0.45], [0.52, 1]]) {
      const p = new Path2D();
      contour(p, f, n, n, X - 2 * STEP, Y - 2 * STEP, STEP, iso);
      ctx.globalAlpha = alpha;
      ctx.fill(p);
    }
    ctx.globalAlpha = 1;
  }

  // Broad patches of the lighter shade, well inside their own zone.
  const c = 128;
  ctx.globalAlpha = 0.4;
  for (let gy = Math.floor(Y / c) - 1; gy <= (Y + CHUNK) / c; gy++) {
    for (let gx = Math.floor(X / c) - 1; gx <= (X + CHUNK) / c; gx++) {
      const r = hash(gx, gy + 5000);
      if (r < 0.4) continue;
      const x = (gx + hash(gx + 900, gy)) * c, y = (gy + hash(gx, gy + 900)) * c, rx = 26 + r * 44, ry = 15 + r * 20;
      const z = zoneAt(x, y);
      if ([[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => zoneAt(x + dx * (rx + 24), y + dy * (ry + 24)) !== z)) continue;
      ctx.fillStyle = z.grass2;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
      ctx.ellipse(x + rx * 0.7, y + ry * 0.6, rx * 0.6, ry * 0.7, 0, 0, TAU);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // Beach and sea.
  const mx = X + CHUNK / 2 - CENTER.x, my = Y + CHUNK / 2 - CENTER.y;
  if (Math.hypot(mx, my) > 3050) {
    const a = Math.atan2(my, mx);
    const out = (off: number, wob: number, fill: string) => {
      const p = new Path2D();
      shore(p, a - 0.17, a + 0.17, (q) => off + (Math.sin(q * 97) * 5 + Math.sin(q * 41) * 7) * wob);
      p.lineTo(CENTER.x + Math.cos(a + 0.17) * 6000, CENTER.y + Math.sin(a + 0.17) * 6000);
      p.lineTo(CENTER.x + Math.cos(a - 0.17) * 6000, CENTER.y + Math.sin(a - 0.17) * 6000);
      p.closePath();
      ctx.fillStyle = fill;
      ctx.fill(p);
    };
    // See-through sand takes on its land's colour: pale in the frost, dark by the lava.
    out(-66, 1, "rgba(246,226,172,0.4)");
    out(-52, 1, "rgba(246,226,172,0.62)");
    out(-13, 0.3, "rgba(120,92,60,0.28)");
    out(0, 0, "#7accdf");
    out(26, 0.8, "#55b3d6");
    out(75, 1.6, "#409bca");
    out(150, 2, "#3587ba");
  }

  const tufts = new Map<string, Path2D>();
  const add = (color: string) => {
    let p = tufts.get(color);
    if (!p) tufts.set(color, (p = new Path2D()));
    return p;
  };
  for (let gx = X / 64; gx < (X + CHUNK) / 64; gx++) {
    for (let gy = Y / 64; gy < (Y + CHUNK) / 64; gy++) {
      const r = hash(gx, gy);
      if (r < 0.4) continue;
      const x = gx * 64 + r * 50, y = gy * 64 + hash(gy, gx) * 50;
      if (inland(x, y) < 75) continue;
      const z = zoneAt(x, y);
      const [one, two, glow] = MARKS[z.name];
      const kind = hash(gx + 77, gy) < 0.65 ? one : two;
      mark(add(kind === "crack" && glow ? glow : z.grass2), kind, x, y, r);
      if (z.tier < 2 && z.region === "valley" && r > 0.88) {
        const p = add(r > 0.94 ? "#fff6d8" : "#ffd75e");
        for (const [dx, dy] of [[16, 4], [24, 10], [13, 14]]) {
          p.moveTo(x + dx + 2.6, y + dy);
          p.arc(x + dx, y + dy, 2.6, 0, TAU);
        }
      }
    }
  }
  return { cx, cy, canvas, tufts };
}

/** Bake the nearest missing chunk in the box. False when there is none. */
function bakeNext(x0: number, y0: number, x1: number, y1: number, mx: number, my: number): boolean {
  let best: [number, number] | null = null, near = Infinity;
  const away = (cx: number, cy: number) => Math.hypot((cx + 0.5) * CHUNK - mx, (cy + 0.5) * CHUNK - my);
  for (let cy = Math.floor(y0 / CHUNK); cy <= Math.floor(y1 / CHUNK); cy++) {
    for (let cx = Math.floor(x0 / CHUNK); cx <= Math.floor(x1 / CHUNK); cx++) {
      const d = away(cx, cy);
      if (d < near && !chunks.has(chunkKey(cx, cy))) {
        near = d;
        best = [cx, cy];
      }
    }
  }
  if (!best) return false;
  let canvas: HTMLCanvasElement;
  if (chunks.size < CAP) {
    canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIZE;
  } else {
    // Take over the farthest chunk's canvas: Safari is slow to give memory back.
    let far: Chunk | null = null, d = -1;
    for (const c of chunks.values()) {
      const q = away(c.cx, c.cy);
      if (q > d) {
        d = q;
        far = c;
      }
    }
    if (d <= near) return false;
    chunks.delete(chunkKey(far!.cx, far!.cy));
    canvas = far!.canvas;
  }
  chunks.set(chunkKey(best[0], best[1]), bake(best[0], best[1], canvas));
  return true;
}

function drawSea(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, t: number) {
  const mx = (x0 + x1) / 2 - CENTER.x, my = (y0 + y1) / 2 - CENTER.y;
  const half = Math.hypot(x1 - x0, y1 - y0) / 2, far = Math.hypot(mx, my);
  if (far + half < 3480) return;
  const a = Math.atan2(my, mx), w = Math.min(Math.PI, Math.asin(Math.min(1, half / far)) + 0.02);
  const line = (off: (a: number) => number) => {
    ctx.beginPath();
    shore(ctx, a - w, a + w, off, 0.005);
    ctx.stroke();
  };
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#ffffff";
  // Waves roll in and fade as they reach the sand, then one line washes up and down.
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.11 + i / 3) % 1;
    ctx.globalAlpha = Math.sin(k * Math.PI) * 0.4;
    ctx.lineWidth = 2 + k * 2.5;
    line((q) => 92 * (1 - k) + Math.sin(q * 60 + i * 2 + t * 0.3) * 6);
  }
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 4;
  line((q) => Math.sin(t * 0.9 + q * 25) * 4 + Math.sin(q * 160) * 1.5);
  // Little crests further out.
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 3;
  ctx.beginPath();
  const c = 90;
  for (let gx = Math.floor(x0 / c); gx <= x1 / c; gx++) {
    for (let gy = Math.floor(y0 / c); gy <= y1 / c; gy++) {
      const r = hash(gx, gy + 300);
      const x = gx * c + r * 60 + Math.sin(t * 0.7 + r * 20) * 6, y = gy * c + hash(gy, gx) * 60;
      if (r < 0.35 || inland(x, y) > -110) continue;
      ctx.moveTo(x - 11, y);
      ctx.quadraticCurveTo(x - 5, y - 6, x, y);
      ctx.quadraticCurveTo(x + 5, y - 6, x + 11, y);
    }
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}

export function drawGround(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, t: number) {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  // What's on screen first, two at most; otherwise one of those you may walk into next.
  if (!bakeNext(x0, y0, x1, y1, mx, my)) bakeNext(x0 - 180, y0 - 180, x1 + 180, y1 + 180, mx, my);
  else bakeNext(x0, y0, x1, y1, mx, my);
  const seen: Chunk[] = [];
  for (let cy = Math.floor(y0 / CHUNK); cy <= Math.floor(y1 / CHUNK); cy++) {
    for (let cx = Math.floor(x0 / CHUNK); cx <= Math.floor(x1 / CHUNK); cx++) {
      const c = chunks.get(chunkKey(cx, cy));
      if (c) {
        seen.push(c);
        ctx.drawImage(c.canvas, cx * CHUNK - PAD, cy * CHUNK - PAD, SIZE / PX, SIZE / PX);
      } else {
        const x = (cx + 0.5) * CHUNK, y = (cy + 0.5) * CHUNK;
        ctx.fillStyle = inland(x, y) < 0 ? "#409bca" : zoneAt(x, y).grass;
        ctx.fillRect(cx * CHUNK - 1, cy * CHUNK - 1, CHUNK + 2, CHUNK + 2);
      }
    }
  }
  for (const c of seen) {
    for (const [color, p] of c.tufts) {
      ctx.fillStyle = color;
      ctx.fill(p);
    }
  }
  drawSea(ctx, x0, y0, x1, y1, t);
}

// ---------- trails and ponds ----------

interface Run { pts: Pt[]; w: number; edge: string; inner: string; x0: number; y0: number; x1: number; y1: number }

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Trails rounded off and cut into short runs, each in the colours of the land around it. */
let runs: Run[] | null = null;
function trailRuns(): Run[] {
  if (runs) return runs;
  runs = [];
  TRAILS.forEach((line, k) => {
    const pts: Pt[] = [];
    for (let i = 0; i < line.length - 1; i++) {
      const [a, b, c, d] = [line[Math.max(0, i - 1)], line[i], line[i + 1], line[Math.min(line.length - 1, i + 2)]];
      for (let j = 0; j < 5; j++) {
        const q = j / 5;
        const curve = (p0: number, p1: number, p2: number, p3: number) => p1 + 0.5 * q * (p2 - p0 + q * (2 * p0 - 5 * p1 + 4 * p2 - p3 + q * (3 * (p1 - p2) + p3 - p0)));
        pts.push({ x: curve(a.x, b.x, c.x, d.x), y: curve(a.y, b.y, c.y, d.y) });
      }
    }
    pts.push(line[line.length - 1]);
    const cols = pts.map((p) => regionAt(p.x, p.y).theme.path.map(rgb));
    // Averaged over some 280 units, so one land's trail turns into the next one's.
    const mean = (i: number, side: number) => {
      const sum = [0, 0, 0];
      let n = 0;
      for (let j = Math.max(0, i - 6); j <= Math.min(pts.length - 1, i + 6); j++, n++) for (let c = 0; c < 3; c++) sum[c] += cols[j][side][c];
      return sum.map((v) => v / n);
    };
    const blend = (i: number, q: number, side: number) => {
      const a = mean(i, side), b = mean(i + 1, side);
      return `rgb(${a.map((v, c) => Math.round(v + (b[c] - v) * q)).join(",")})`;
    };
    let run: Run | null = null;
    for (let i = 0; i < pts.length - 1; i++) {
      // Where the colour changes, steps small enough not to show.
      const parts = blend(i, 0, 1) === blend(i, 1, 1) ? 1 : 5;
      const p = pts[i], n = pts[i + 1];
      const on = (q: number): Pt => ({ x: p.x + (n.x - p.x) * q, y: p.y + (n.y - p.y) * q });
      for (let j = 0; j < parts; j++) {
        const edge = blend(i, j / parts, 0), inner = blend(i, j / parts, 1);
        if (!run || run.edge !== edge || run.inner !== inner || run.pts.length > 12) {
          run = { pts: [on(j / parts)], w: k < 3 ? 1 : 0.72, edge, inner, x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
          runs!.push(run);
        }
        run.pts.push(on((j + 1) / parts));
      }
    }
  });
  for (const r of runs) {
    for (const p of r.pts) {
      r.x0 = Math.min(r.x0, p.x - 40);
      r.y0 = Math.min(r.y0, p.y - 40);
      r.x1 = Math.max(r.x1, p.x + 40);
      r.y1 = Math.max(r.y1, p.y + 40);
    }
  }
  return runs;
}

/** `wide` thickens them for the maps, where they'd be hairlines. */
export function drawTrails(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, wide = 1) {
  const show = trailRuns().filter((r) => r.x1 > x0 && r.x0 < x1 && r.y1 > y0 && r.y0 < y1);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // All the edges first: crossings then run into each other.
  for (const inner of [false, true]) {
    for (const r of show) {
      ctx.lineWidth = (inner ? 64 : 78) * r.w * wide;
      ctx.strokeStyle = inner ? r.inner : r.edge;
      ctx.beginPath();
      r.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();
    }
  }
}

export function drawPonds(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, t: number) {
  for (const p of PONDS) {
    if (p.x + p.rx + 12 < x0 || p.x - p.rx - 12 > x1 || p.y + p.ry + 12 < y0 || p.y - p.ry - 12 > y1) continue;
    const [rim, body, light] = REGIONS[p.region].theme.pond;
    ellipse(ctx, p.x, p.y, p.rx + 10, p.ry + 10, rim);
    ellipse(ctx, p.x, p.y, p.rx, p.ry, body);
    ellipse(ctx, p.x - p.rx * 0.06, p.y - p.ry * 0.07, p.rx * 0.8, p.ry * 0.7, light);
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.4 + i / 3) % 1;
      ctx.globalAlpha = 1 - k;
      ctx.beginPath();
      ctx.ellipse(p.x + p.rx * (0.25 - i * 0.32), p.y + p.ry * (0.15 - i * 0.18), 12 + k * 26, 5 + k * 10, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

// ---------- the whole island ----------

/** Each zone's shape. Worked out once, then sharp at any size. */
const land: { zone: Zone; path: Path2D }[] = [];
const LAND_STEP = 32;

function* surveyLand(): Generator<void> {
  const n = Math.ceil(WORLD_W / LAND_STEP) + 1;
  const at = new Uint8Array(n * n);
  const box = ZONES.map(() => [n, n, 0, 0]);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const z = (at[j * n + i] = label(i * LAND_STEP, j * LAND_STEP));
      const b = box[z];
      b[0] = Math.min(b[0], i);
      b[1] = Math.min(b[1], j);
      b[2] = Math.max(b[2], i);
      b[3] = Math.max(b[3], j);
    }
    if (j % 12 === 11) yield;
  }
  for (let z = 0; z < ZONES.length; z++) {
    const i0 = Math.max(0, box[z][0] - 2), j0 = Math.max(0, box[z][1] - 2), i1 = Math.min(n - 1, box[z][2] + 2), j1 = Math.min(n - 1, box[z][3] + 2);
    const cols = i1 - i0 + 1, rows = j1 - j0 + 1;
    const f = new Float32Array(cols * rows);
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        let v = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const x = Math.max(0, Math.min(n - 1, i + dx)), y = Math.max(0, Math.min(n - 1, j + dy));
            if (at[y * n + x] === z) v += (dx ? 1 : 2) * (dy ? 1 : 2);
          }
        }
        f[(j - j0) * cols + i - i0] = v / 16;
      }
    }
    const path = new Path2D();
    // Below a half, so neighbours lap over each other and leave no gaps.
    contour(path, f, cols, rows, i0 * LAND_STEP, j0 * LAND_STEP, LAND_STEP, 0.3);
    land.push({ zone: ZONES[z], path });
    yield;
  }
}

let survey: Generator<void> | null = null;
let surveyed = false;
/** Carry on with the survey for up to `ms`. True once it's finished. */
function haveLand(ms: number): boolean {
  if (surveyed) return true;
  survey ??= surveyLand();
  const end = performance.now() + ms;
  while (performance.now() < end) if (survey.next().done) return (surveyed = true);
  return false;
}

/** Draw all of the island into a canvas already set to world units. */
export function drawIsland(ctx: CanvasRenderingContext2D, obstacles: Obstacle[]) {
  haveLand(Infinity);
  ctx.fillStyle = "#3f97c4";
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  const edge = (off: number) => {
    const p = new Path2D();
    shore(p, 0, TAU, () => off, 0.012);
    p.closePath();
    return p;
  };
  ctx.fillStyle = "#6fc3dc";
  ctx.fill(edge(60));
  const beach = edge(0);
  ctx.save();
  ctx.clip(beach);
  for (const { zone, path } of land) {
    ctx.fillStyle = zone.grass;
    ctx.fill(path);
  }
  ctx.strokeStyle = "rgba(246,226,172,0.75)";
  ctx.lineWidth = 130;
  ctx.stroke(beach);
  ctx.restore();
  const dots = new Map<string, Path2D>();
  for (const o of obstacles) {
    const color = /rock|pillar|spire|crystal/.test(o.kind) ? "#77757f" : regionAt(o.x, o.y).theme.wood;
    let p = dots.get(color);
    if (!p) dots.set(color, (p = new Path2D()));
    p.moveTo(o.x + o.r * 1.3, o.y);
    p.arc(o.x, o.y, o.r * 1.3, 0, TAU);
  }
  ctx.globalAlpha = 0.45;
  for (const [color, p] of dots) {
    ctx.fillStyle = color;
    ctx.fill(p);
  }
  ctx.globalAlpha = 1;
  drawTrails(ctx, 0, 0, WORLD_W, WORLD_H, 0.8);
  for (const p of PONDS) ellipse(ctx, p.x, p.y, p.rx, p.ry, REGIONS[p.region].theme.pond[1]);
  for (const h of HOUSES) {
    ctx.fillStyle = h.roof;
    ctx.fillRect(h.x, h.y, h.w, h.h);
  }
}

let image: HTMLCanvasElement | null = null;
const IMAGE_SCALE = 0.12;
/** The island as one small picture for the minimap; null for the first moments, while it's worked out. */
export function islandImage(obstacles: Obstacle[]): HTMLCanvasElement | null {
  if (image || !haveLand(2)) return image;
  image = document.createElement("canvas");
  image.width = WORLD_W * IMAGE_SCALE;
  image.height = WORLD_H * IMAGE_SCALE;
  const ctx = image.getContext("2d")!;
  ctx.setTransform(IMAGE_SCALE, 0, 0, IMAGE_SCALE, 0, 0);
  drawIsland(ctx, obstacles);
  return image;
}
