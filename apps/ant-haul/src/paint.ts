// A tiny vector painter for level pictures. Shapes are given in block units
// and sampled at each block's centre, so curves come out as clean pixel art at
// any size, and there are no image files to load. Later shapes cover earlier
// ones; `on` limits painting to blocks that already have certain colours,
// which is how shading and markings stay inside a body.

export interface Picture {
  w: number;
  h: number;
  /** Hex colours; cells index into this. */
  colors: string[];
  /** Colour index per cell, -1 for no block. */
  cells: number[];
}

/** A picture to draw: its grid, its colours by name, and how. */
export interface Def {
  name: string;
  w: number;
  h: number;
  palette: Record<string, string>;
  draw: (p: Painter) => void;
}

type Pts = number[]; // x0, y0, x1, y1, …

export class Painter {
  readonly cells: (string | null)[];
  private mask: string[] | null = null;
  constructor(readonly w: number, readonly h: number) {
    this.cells = new Array(w * h).fill(null);
  }

  private put(c: string | null, inside: (x: number, y: number) => boolean) {
    for (let i = 0; i < this.cells.length; i++) {
      if (this.mask && !this.mask.includes(this.cells[i] ?? "")) continue;
      if (inside((i % this.w) + 0.5, Math.floor(i / this.w) + 0.5)) this.cells[i] = c;
    }
  }

  /** Paint only over blocks of these colours while `draw` runs ("" = empty). */
  on(colors: string[], draw: () => void) {
    const before = this.mask;
    this.mask = colors;
    draw();
    this.mask = before;
  }
  fill(c: string) {
    this.put(c, () => true);
  }
  ell(c: string, cx: number, cy: number, rx: number, ry = rx, deg = 0) {
    const a = (deg * Math.PI) / 180, co = Math.cos(a), si = Math.sin(a);
    this.put(c, (x, y) => {
      const dx = x - cx, dy = y - cy;
      return ((dx * co + dy * si) / rx) ** 2 + ((dy * co - dx * si) / ry) ** 2 <= 1;
    });
  }
  rect(c: string, x0: number, y0: number, w: number, h: number, r = 0) {
    this.put(c, (x, y) => {
      const qx = Math.abs(x - x0 - w / 2) - w / 2 + r, qy = Math.abs(y - y0 - h / 2) - h / 2 + r;
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) <= r;
    });
  }
  poly(c: string, p: Pts) {
    this.put(c, (x, y) => {
      let inside = false;
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
        if (p[i + 1] > y !== p[j + 1] > y && x < ((p[j] - p[i]) * (y - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) inside = !inside;
      }
      return inside;
    });
  }
  /** Closed smooth shape through the points. */
  blob(c: string, p: Pts) {
    this.poly(c, smooth(p, true));
  }
  /** Line `t` blocks thick; `curve` smooths it through the points. */
  line(c: string, t: number, p: Pts) {
    this.put(c, (x, y) => {
      for (let i = 0; i + 3 < p.length; i += 2) {
        const ax = p[i], ay = p[i + 1], bx = p[i + 2] - ax, by = p[i + 3] - ay;
        const k = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1)));
        if (Math.hypot(x - ax - bx * k, y - ay - by * k) <= t / 2) return true;
      }
      return false;
    });
  }
  curve(c: string, t: number, p: Pts) {
    this.line(c, t, smooth(p, false));
  }
  /** Lower half of a disc: a slice of fruit. */
  slice(c: string, cx: number, top: number, r: number) {
    this.put(c, (x, y) => y >= top && Math.hypot(x - cx, (y - top) * 0.92) <= r);
  }
  /** Tilted elliptical ring between two ellipses, where `where` allows. */
  ring(c: string, cx: number, cy: number, rx: number, ry: number, ix: number, iy: number, deg: number, where: (x: number, y: number) => boolean) {
    const a = (deg * Math.PI) / 180, co = Math.cos(a), si = Math.sin(a);
    this.put(c, (x, y) => {
      const u = (x - cx) * co + (y - cy) * si, v = (y - cy) * co - (x - cx) * si;
      return (u / rx) ** 2 + (v / ry) ** 2 <= 1 && (u / ix) ** 2 + (v / iy) ** 2 > 1 && where(x, y);
    });
  }
  /** Every colour on the picture so far, for `on`. */
  all(): string[] {
    return [...new Set(this.cells.map((c) => c ?? ""))];
  }
  /** Single blocks. */
  dots(c: string, p: Pts) {
    for (let i = 0; i < p.length; i += 2) this.rect(c, p[i], p[i + 1], 1, 1);
  }

  build(palette: Record<string, string>): Picture {
    const used = Object.keys(palette).filter((k) => this.cells.includes(k));
    return {
      w: this.w,
      h: this.h,
      colors: used.map((k) => palette[k]),
      cells: this.cells.map((k) => (k === null ? -1 : used.indexOf(k))),
    };
  }
}

/** Catmull-Rom through the points, as short segments. */
function smooth(p: Pts, closed: boolean): Pts {
  const n = p.length / 2;
  const at = (i: number): [number, number] => {
    const k = closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i));
    return [p[k * 2], p[k * 2 + 1]];
  };
  const out: Pts = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let s = 0; s < 8; s++) {
      const t = s / 8;
      for (const k of [0, 1]) {
        out.push(0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3));
      }
    }
  }
  if (!closed) out.push(...at(n - 1));
  return out;
}
