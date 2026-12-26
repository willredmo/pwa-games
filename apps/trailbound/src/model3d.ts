// A tiny 3D renderer for characters: solids (ellipsoids, boxes, tapered
// cylinders) ray-cast straight into a small pixel buffer with depth, shading and
// an outline. The buffer's size is the art style: few pixels give chunky pixel
// art, many give a smooth figure. No WebGL and no library.
//
// Model space: x = the figure's right, y = up, z = forward, feet at 0, about 46
// units tall. The camera looks down at the same tilt as the map.

type V3 = [number, number, number];
/** Row-major rotation/scale plus translation. */
interface Frame { m: number[]; p: V3 }

const TILT = 0.62;
const ST = Math.sin(TILT), CT = Math.cos(TILT);
/** World units the square buffer spans, and where the feet sit in it. */
export const SPAN = 100;
export const FOOT_Y = 0.7;

const mul = (a: number[], b: number[]) => {
  const o = new Array<number>(9);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
  return o;
};
const apply = (f: Frame, v: V3): V3 => [
  f.m[0] * v[0] + f.m[1] * v[1] + f.m[2] * v[2] + f.p[0],
  f.m[3] * v[0] + f.m[4] * v[1] + f.m[5] * v[2] + f.p[1],
  f.m[6] * v[0] + f.m[7] * v[1] + f.m[8] * v[2] + f.p[2],
];
const rotation = (x: number, y: number, z: number) => {
  const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z);
  return mul(mul([cy, 0, sy, 0, 1, 0, -sy, 0, cy], [1, 0, 0, 0, cx, -sx, 0, sx, cx]), [cz, -sz, 0, sz, cz, 0, 0, 0, 1]);
};

const hexes = new Map<string, V3>();
function rgb(hex: string): V3 {
  let c = hexes.get(hex);
  if (!c) hexes.set(hex, (c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as V3));
  return c;
}

interface Solid { kind: 0 | 1 | 2; f: Frame; size: V3; color: V3; taper: number; metal: boolean; glow: boolean }
interface Extra { rot?: V3; metal?: boolean; glow?: boolean; taper?: number }

/** Collects a figure's solids; `at` nests joints. */
export class Rig {
  solids: Solid[] = [];
  private f: Frame = { m: [1, 0, 0, 0, 1, 0, 0, 0, 1], p: [0, 0, 0] };

  at(p: V3, rot: V3, draw: () => void) {
    const was = this.f;
    this.f = { m: mul(was.m, rotation(...rot)), p: apply(was, p) };
    draw();
    this.f = was;
  }
  /** Tint solids added since `from` towards a colour and make them glow. */
  heat(from: number, color: string, k: number) {
    const c = rgb(color);
    for (const s of this.solids.slice(from)) {
      s.color = s.color.map((v, i) => v + (c[i] - v) * k) as V3;
      s.glow = true;
    }
  }
  private add(kind: 0 | 1 | 2, p: V3, size: V3, color: string, x: Extra = {}) {
    const f = { m: x.rot ? mul(this.f.m, rotation(...x.rot)) : this.f.m, p: apply(this.f, p) };
    this.solids.push({ kind, f, size, color: rgb(color), taper: x.taper ?? 1, metal: !!x.metal, glow: !!x.glow });
  }
  ball(p: V3, size: V3, color: string, x?: Extra) { this.add(0, p, size, color, x); }
  box(p: V3, size: V3, color: string, x?: Extra) { this.add(1, p, size, color, x); }
  /** Half-sizes; `taper` is the top radius over the bottom one. */
  tube(p: V3, size: V3, color: string, x?: Extra) { this.add(2, p, size, color, x); }
}

export interface Sprite { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; img: ImageData; z: Float32Array; n: number }

export function makeSprite(n: number): Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext("2d")!;
  return { canvas, ctx, img: ctx.createImageData(n, n), z: new Float32Array(n * n), n };
}

// Light from the upper left, towards the viewer (view space: x right, y down, z out).
const L: V3 = [-0.48, -0.62, 0.62];
const INK: V3 = [38, 26, 38];

/** Draw the rig facing `yaw` (map angle). `bands` 0 shades smoothly. */
export function paint(sp: Sprite, rig: Rig, yaw: number, bands: number, white: boolean) {
  const { n, z: zb, img } = sp;
  const px = img.data;
  const d = n / SPAN;
  px.fill(0);
  zb.fill(-1e9);
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  // Model axes in view space (columns: right, up, forward).
  const V = [-sy, 0, cy, cy * ST, -CT, sy * ST, cy * CT, ST, sy * CT];
  let bx0 = n, by0 = n, bx1 = 0, by1 = 0;

  for (const s of rig.solids) {
    const r = mul(V, s.f.m);
    const c = [0, 1, 2].map((k) => (V[k * 3] * s.f.p[0] + V[k * 3 + 1] * s.f.p[1] + V[k * 3 + 2] * s.f.p[2]) * d);
    const ox = c[0] + n / 2, oy = c[1] + n * FOOT_Y, oz = c[2];
    const h = [s.size[0] * d, s.size[1] * d, s.size[2] * d];
    // Rotation is orthonormal, so the inverse is transpose over scale.
    const i = [r[0] / h[0], r[3] / h[0], r[6] / h[0], r[1] / h[1], r[4] / h[1], r[7] / h[1], r[2] / h[2], r[5] / h[2], r[8] / h[2]];
    const ext = (k: number) => s.kind === 0 ? Math.hypot(r[k] * h[0], r[k + 1] * h[1], r[k + 2] * h[2]) : (Math.abs(r[k] * h[0]) + Math.abs(r[k + 1] * h[1]) + Math.abs(r[k + 2] * h[2])) * Math.max(1, s.taper);
    const ex = ext(0), ey = ext(3);
    const x0 = Math.max(1, Math.floor(ox - ex)), x1 = Math.min(n - 2, Math.ceil(ox + ex));
    const y0 = Math.max(1, Math.floor(oy - ey)), y1 = Math.min(n - 2, Math.ceil(oy + ey));
    bx0 = Math.min(bx0, x0); bx1 = Math.max(bx1, x1); by0 = Math.min(by0, y0); by1 = Math.max(by1, y1);
    const Bx = i[2], By = i[5], Bz = i[8];
    const tm = (1 + s.taper) / 2, tn = (s.taper - 1) / 2;

    for (let y = y0; y <= y1; y++) {
      const dy = y + 0.5 - oy;
      for (let x = x0; x <= x1; x++) {
        const dx = x + 0.5 - ox;
        const Ax = i[0] * dx + i[1] * dy, Ay = i[3] * dx + i[4] * dy, Az = i[6] * dx + i[7] * dy;
        let z = -1e9, nx = 0, ny = 0, nz = 0;
        if (s.kind === 0) {
          const a = Bx * Bx + By * By + Bz * Bz, b = Ax * Bx + Ay * By + Az * Bz, q = b * b - a * (Ax * Ax + Ay * Ay + Az * Az - 1);
          if (q < 0) continue;
          z = (-b + Math.sqrt(q)) / a;
          nx = Ax + z * Bx; ny = Ay + z * By; nz = Az + z * Bz;
        } else if (s.kind === 1) {
          let lo = -1e9, hi = 1e9, axis = 0;
          let miss = false;
          for (let k = 0; k < 3; k++) {
            const A = k === 0 ? Ax : k === 1 ? Ay : Az, B = k === 0 ? Bx : k === 1 ? By : Bz;
            if (Math.abs(B) < 1e-6) { if (Math.abs(A) > 1) { miss = true; break; } continue; }
            const a = (-1 - A) / B, b = (1 - A) / B;
            const far = Math.max(a, b);
            lo = Math.max(lo, Math.min(a, b));
            if (far < hi) { hi = far; axis = k; }
          }
          if (miss || lo > hi) continue;
          z = hi;
          if (axis === 0) nx = Math.sign(Bx); else if (axis === 1) ny = Math.sign(By); else nz = Math.sign(Bz);
        } else {
          const a = Bx * Bx + Bz * Bz - tn * tn * By * By;
          const b = Ax * Bx + Az * Bz - tn * (tm + tn * Ay) * By;
          const q = b * b - a * (Ax * Ax + Az * Az - (tm + tn * Ay) ** 2);
          if (q >= 0 && Math.abs(a) > 1e-9) {
            const w = Math.sqrt(q);
            for (const t of [(-b + w) / a, (-b - w) / a]) {
              const u = Ay + t * By;
              if (t > z && Math.abs(u) <= 1) { z = t; nx = Ax + t * Bx; ny = -tn * (tm + tn * u); nz = Az + t * Bz; }
            }
          }
          if (Math.abs(By) > 1e-6) {
            for (const cap of [-1, 1]) {
              const t = (cap - Ay) / By;
              const rr = cap > 0 ? s.taper : 1;
              if (t > z && (Ax + t * Bx) ** 2 + (Az + t * Bz) ** 2 <= rr * rr) { z = t; nx = 0; ny = cap; nz = 0; }
            }
          }
          if (z < -1e8) continue;
        }
        const at = y * n + x;
        z += oz;
        if (z <= zb[at]) continue;
        zb[at] = z;
        // Normal back to view space.
        const vx = i[0] * nx + i[3] * ny + i[6] * nz, vy = i[1] * nx + i[4] * ny + i[7] * nz, vz = i[2] * nx + i[5] * ny + i[8] * nz;
        const len = Math.hypot(vx, vy, vz) || 1;
        const dot = (vx * L[0] + vy * L[1] + vz * L[2]) / len;
        let lit = 0.5 + 0.5 * dot;
        if (bands) lit = Math.min(bands - 1, Math.floor(lit * bands)) / (bands - 1);
        let spec = 0;
        if (s.metal) {
          spec = Math.max(0, dot) ** 9 * 110;
          if (bands) spec = spec > 60 ? 80 : 0;
        }
        // Rim light on edges turned away from the light.
        const rim = bands ? 0 : (1 - Math.min(1, Math.max(0, vz / len))) ** 3 * 46;
        const p4 = at * 4;
        for (let k = 0; k < 3; k++) {
          // Shadows lean purple rather than grey.
          const dark = k === 0 ? 0.48 : k === 1 ? 0.42 : 0.62;
          px[p4 + k] = white ? 255 : s.glow ? s.color[k] : s.color[k] * (dark + (1.1 - dark) * lit) + spec + rim * (k === 2 ? 1.1 : 0.8);
        }
        px[p4 + 3] = 255;
      }
    }
  }

  // Outline: inside wherever the depth jumps, outside around the silhouette.
  const w = Math.max(1, Math.round(d * 0.9));
  const gap = 5.5 * d;
  bx0 = Math.max(1, bx0 - w); by0 = Math.max(1, by0 - w); bx1 = Math.min(n - 2, bx1 + w); by1 = Math.min(n - 2, by1 + w);
  for (let y = by0; y <= by1; y++) {
    for (let x = bx0; x <= bx1; x++) {
      const at = y * n + x, me = zb[at];
      let edge = false;
      for (let k = 1; k <= w && !edge; k++) {
        edge = (x + k < n && zb[at + k] - me > gap) || (x >= k && zb[at - k] - me > gap) || (y + k < n && zb[at + k * n] - me > gap) || (y >= k && zb[at - k * n] - me > gap);
      }
      if (!edge) continue;
      const p4 = at * 4;
      if (me < -1e8) { px[p4] = INK[0]; px[p4 + 1] = INK[1]; px[p4 + 2] = INK[2]; px[p4 + 3] = 255; }
      else if (!white) for (let k = 0; k < 3; k++) px[p4 + k] = px[p4 + k] * 0.45 + INK[k] * 0.3;
    }
  }
  sp.ctx.putImageData(img, 0, 0);
}
