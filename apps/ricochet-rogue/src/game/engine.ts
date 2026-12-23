// The board simulation: bricks, pick-ups and a volley of balls. Fixed 240 Hz
// steps, independent of frame rate, so a 120 Hz iPhone plays the same as a
// 60 Hz one; seeded, so a shot replays the same. Rendering lives elsewhere and
// reads `events` for effects and sound.

import { BOARD, type Vec, bboxOf, centroid, circlePoly, closestOnPoly, rng } from "./geom";
import { KINDS, type Kind, type Perks } from "./content";
import type { BrickType } from "./stages";

export interface Brick {
  id: number;
  pts: Vec[];
  bb: [number, number, number, number];
  c: Vec;
  hp: number;
  max: number;
  color: string;
  type?: BrickType;
  alive: boolean;
  burn: number;
  /** Seconds since the last hit (for the flash). */
  hitAge: number;
  /** Endless grid cell. */
  row?: number;
  col?: number;
}
export interface Pickup { id: number; x: number; y: number; kind: "plus" | "coin"; taken: boolean; row?: number; col?: number }
interface Ball {
  x: number; y: number; vx: number; vy: number; r: number; kind: Kind; child: boolean;
  speed: number; wall: number; pierce: number; used: boolean; first: boolean; passing: number[];
}

export type SimEvent =
  | { t: "hit"; b: Brick; x: number; y: number; dmg: number; crit: boolean }
  | { t: "break"; b: Brick }
  | { t: "boom"; x: number; y: number; r: number }
  | { t: "pickup"; p: Pickup }
  | { t: "fire" }
  | { t: "land"; x: number };

export const STEP = 1 / 240;
export const BASE_SPEED = 780;
const PICK_R = 11;
const MIN_ANGLE = 0.11;

export function makeBrick(id: number, pts: Vec[], hp: number, color: string, type?: BrickType): Brick {
  return { id, pts, bb: bboxOf(pts), c: centroid(pts), hp, max: hp, color, type, alive: true, burn: 0, hitAge: 9 };
}
export function moveBrick(b: Brick, dx: number, dy: number): void {
  b.pts = b.pts.map(([x, y]) => [x + dx, y + dy] as Vec);
  b.bb = [b.bb[0] + dx, b.bb[1] + dy, b.bb[2] + dx, b.bb[3] + dy];
  b.c = [b.c[0] + dx, b.c[1] + dy];
}

export function clampAngle(a: number): number {
  return Math.max(-Math.PI + MIN_ANGLE, Math.min(-MIN_ANGLE, a));
}

export interface SimOptions { perks: Perks; seed: number; tntDmg: number; bombDmg: number; emberDmg: number }

export class Sim {
  bricks: Brick[] = [];
  pickups: Pickup[] = [];
  balls: Ball[] = [];
  queue: Kind[] = [];
  launcherX = BOARD.w / 2;
  nextX: number | null = null;
  phase: "aim" | "fire" | "done" = "aim";
  events: SimEvent[] = [];
  stats = { broken: 0, plus: 0, coins: 0, fired: 0 };
  private dir: Vec = [0, -1];
  private fireTimer = 0;
  private resolveTime = 0;
  private rand: () => number;
  private acc = 0;

  constructor(public opt: SimOptions) {
    this.rand = rng(opt.seed);
  }

  get busy(): boolean { return this.phase === "fire"; }
  get inFlight(): number { return this.balls.length + this.queue.length; }

  fire(angle: number, volley: Kind[]): void {
    if (this.phase === "fire" || !volley.length) return;
    angle = clampAngle(angle);
    this.dir = [Math.cos(angle), Math.sin(angle)];
    this.queue = volley.slice();
    this.balls = [];
    this.nextX = null;
    this.fireTimer = 0;
    this.resolveTime = 0;
    this.stats = { broken: 0, plus: 0, coins: 0, fired: 0 };
    this.phase = "fire";
  }

  recall(): void {
    if (this.phase !== "fire") return;
    this.queue = [];
    this.balls = [];
    this.finish();
  }

  private finish(): void {
    if (this.nextX != null) this.launcherX = this.nextX;
    this.nextX = null;
    this.phase = "done";
  }

  /** Advance by real seconds (× speed). */
  update(dt: number, speed = 1): void {
    if (this.phase !== "fire") return;
    this.acc += Math.min(dt, 0.1) * speed;
    let n = 0;
    while (this.acc >= STEP && n < 200 && this.phase === "fire") { this.step(); this.acc -= STEP; n++; }
    if (n >= 200) this.acc = 0;
  }

  private step(): void {
    const interval = this.opt.perks.tempo ? 0.04 : 0.075;
    this.resolveTime += STEP;
    if (this.queue.length) {
      this.fireTimer -= STEP;
      if (this.fireTimer <= 0) {
        const kind = this.queue.shift()!;
        const d = KINDS[kind], sp = BASE_SPEED * d.speed;
        this.balls.push({
          x: this.launcherX, y: BOARD.h - d.r - 0.5, vx: this.dir[0] * sp, vy: this.dir[1] * sp, r: d.r, kind, child: false,
          speed: sp, wall: 0, pierce: kind === "pierce" ? 3 : 0, used: false, first: this.stats.fired === 0, passing: [],
        });
        this.stats.fired++;
        this.events.push({ t: "fire" });
        this.fireTimer += interval;
      }
    }
    for (const b of this.bricks) if (b.hitAge < 9) b.hitAge += STEP;
    const late = this.resolveTime > 14;
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const ball = this.balls[i];
      if (late) ball.vy += 260 * STEP * Math.min(4, this.resolveTime - 13); // bring stragglers home
      ball.x += ball.vx * STEP;
      ball.y += ball.vy * STEP;
      this.walls(ball);
      if (ball.y + ball.r >= BOARD.h && ball.vy > 0) {
        if (this.nextX == null) this.nextX = Math.max(12, Math.min(BOARD.w - 12, ball.x));
        this.events.push({ t: "land", x: ball.x });
        this.balls.splice(i, 1);
        continue;
      }
      this.collide(ball);
      this.collide(ball);
      this.pick(ball);
      // never let a ball crawl sideways forever
      const minVy = ball.speed * 0.1;
      if (Math.abs(ball.vy) < minVy) {
        ball.vy = (ball.vy < 0 ? -1 : 1) * minVy;
        const s = Math.sqrt(Math.max(0, ball.speed ** 2 - minVy ** 2));
        ball.vx = (ball.vx < 0 ? -1 : 1) * s;
      }
    }
    if (!this.queue.length && !this.balls.length) this.finish();
  }

  private walls(b: Ball): void {
    if (b.x < b.r) { b.x = b.r; if (b.vx < 0) { b.vx = -b.vx; b.wall++; } }
    else if (b.x > BOARD.w - b.r) { b.x = BOARD.w - b.r; if (b.vx > 0) { b.vx = -b.vx; b.wall++; } }
    if (b.y < b.r) { b.y = b.r; if (b.vy < 0) { b.vy = -b.vy; b.wall++; } }
  }

  private collide(ball: Ball): void {
    let best: { b: Brick; nx: number; ny: number; depth: number } | null = null;
    const still: number[] = [];
    for (const br of this.bricks) {
      if (!br.alive) continue;
      const bb = br.bb, r = ball.r;
      if (ball.x + r < bb[0] || ball.x - r > bb[2] || ball.y + r < bb[1] || ball.y - r > bb[3]) continue;
      const h = circlePoly(ball.x, ball.y, r, br.pts);
      if (!h) continue;
      if (ball.passing.includes(br.id)) { still.push(br.id); continue; }
      if (ball.pierce > 0 && br.type !== "wall") {
        ball.pierce--;
        still.push(br.id);
        this.hit(ball, br);
        continue;
      }
      if (!best || h.depth > best.depth) best = { b: br, ...h };
    }
    ball.passing = still;
    if (!best) return;
    const { b, nx, ny, depth } = best;
    ball.x += nx * (depth + 0.05);
    ball.y += ny * (depth + 0.05);
    const dot = ball.vx * nx + ball.vy * ny;
    if (dot < 0) { ball.vx -= 2 * dot * nx; ball.vy -= 2 * dot * ny; }
    this.hit(ball, b);
  }

  private hit(ball: Ball, br: Brick): void {
    if (br.type === "wall") return;
    const p = this.opt.perks;
    let dmg = ball.child ? 1 : KINDS[ball.kind].dmg;
    if (p.charge) dmg += Math.min(ball.wall, 3) * p.charge;
    if (ball.first && p.first) dmg *= 3;
    let crit = false;
    if (p.crit && this.rand() < 0.12 * p.crit) { dmg *= 3; crit = true; }
    if (br.type === "arm") dmg = ball.kind === "heavy" || ball.kind === "bomb" ? 2 : 1;
    if (ball.kind === "ember" && !ball.child) br.burn = 3;
    this.damage(br, dmg, ball.x, ball.y, crit);
    if (!ball.used && !ball.child) {
      if (ball.kind === "split") {
        ball.used = true;
        const a = Math.atan2(ball.vy, ball.vx);
        for (const s of [-0.38, 0.38]) {
          const sp = ball.speed;
          this.balls.push({ ...ball, r: 4, child: true, vx: Math.cos(a + s) * sp, vy: Math.sin(a + s) * sp, first: false, passing: [...ball.passing, br.id] });
        }
      } else if (ball.kind === "bomb") {
        ball.used = true;
        this.boom(ball.x, ball.y, 46, this.opt.bombDmg);
      }
    }
  }

  /** Damage with knock-on effects (TNT, Chain Reaction), handled as a queue. */
  damage(first: Brick, amount: number, x: number, y: number, crit = false): void {
    const q: [Brick, number, number, number, boolean][] = [[first, amount, x, y, crit]];
    let guard = 0;
    while (q.length && guard++ < 400) {
      const [b, dmg, hx, hy, c] = q.shift()!;
      if (!b.alive || b.type === "wall") continue;
      b.hp -= dmg;
      b.hitAge = 0;
      this.events.push({ t: "hit", b, x: hx, y: hy, dmg, crit: c });
      if (b.hp > 0) continue;
      b.hp = 0;
      b.alive = false;
      this.stats.broken++;
      this.events.push({ t: "break", b });
      if (b.type === "tnt") {
        this.events.push({ t: "boom", x: b.c[0], y: b.c[1], r: 58 });
        for (const o of this.near(b.c[0], b.c[1], 58)) q.push([o, this.opt.tntDmg, o.c[0], o.c[1], false]);
      }
      const chain = this.opt.perks.chain;
      if (chain) for (const o of this.touching(b)) q.push([o, 2 * chain, o.c[0], o.c[1], false]);
    }
  }

  private boom(x: number, y: number, r: number, dmg: number): void {
    this.events.push({ t: "boom", x, y, r });
    for (const o of this.near(x, y, r)) this.damage(o, dmg, o.c[0], o.c[1]);
  }

  private near(x: number, y: number, r: number): Brick[] {
    return this.bricks.filter((b) => b.alive && b.type !== "wall" && x + r > b.bb[0] && x - r < b.bb[2] && y + r > b.bb[1] && y - r < b.bb[3] && closestOnPoly(x, y, b.pts).d2 < r * r);
  }

  private touching(b: Brick): Brick[] {
    const pad = 5;
    return this.bricks.filter((o) => {
      if (o === b || !o.alive || o.type === "wall") return false;
      if (o.bb[0] > b.bb[2] + pad || o.bb[2] < b.bb[0] - pad || o.bb[1] > b.bb[3] + pad || o.bb[3] < b.bb[1] - pad) return false;
      return b.pts.some(([x, y]) => closestOnPoly(x, y, o.pts).d2 < pad * pad);
    });
  }

  private pick(ball: Ball): void {
    const reach = PICK_R + ball.r + (this.opt.perks.magnet ? 16 : 0);
    for (const p of this.pickups) {
      if (p.taken) continue;
      if ((ball.x - p.x) ** 2 + (ball.y - p.y) ** 2 < reach * reach) {
        p.taken = true;
        if (p.kind === "plus") this.stats.plus++;
        else this.stats.coins++;
        this.events.push({ t: "pickup", p });
      }
    }
  }

  /** Burning bricks take damage once a shot has ended. */
  burnTick(): void {
    for (const b of this.bricks) {
      if (!b.alive || b.burn <= 0) continue;
      b.burn--;
      this.damage(b, this.opt.emberDmg, b.c[0], b.c[1]);
    }
  }

  get cleared(): boolean {
    return !this.bricks.some((b) => b.alive && b.type !== "wall");
  }

  /** Balls drawn this frame. */
  ballList(): readonly { x: number; y: number; r: number; kind: Kind; child: boolean }[] {
    return this.balls;
  }

  /** The aim guide: the path a ball would take, up to `bounces` reflections. */
  cast(angle: number, bounces: number, r = 5): Vec[] {
    angle = clampAngle(angle);
    let x = this.launcherX, y = BOARD.h - r - 0.5, dx = Math.cos(angle), dy = Math.sin(angle);
    const pts: Vec[] = [[x, y]];
    let left = bounces + 1, dist = 0;
    const stepLen = 2;
    while (left > 0 && dist < 1500) {
      x += dx * stepLen; y += dy * stepLen; dist += stepLen;
      let hitN: Vec | null = null;
      if (x < r) { x = r; dx = -dx; hitN = [1, 0]; }
      else if (x > BOARD.w - r) { x = BOARD.w - r; dx = -dx; hitN = [-1, 0]; }
      if (y < r) { y = r; dy = -dy; hitN = [0, 1]; }
      if (y > BOARD.h - r && dy > 0) { pts.push([x, y]); break; }
      if (!hitN) {
        for (const b of this.bricks) {
          if (!b.alive) continue;
          if (x + r < b.bb[0] || x - r > b.bb[2] || y + r < b.bb[1] || y - r > b.bb[3]) continue;
          const h = circlePoly(x, y, r, b.pts);
          if (!h) continue;
          x += h.nx * h.depth; y += h.ny * h.depth;
          const d = dx * h.nx + dy * h.ny;
          if (d < 0) { dx -= 2 * d * h.nx; dy -= 2 * d * h.ny; }
          hitN = [h.nx, h.ny];
          break;
        }
      }
      if (hitN) { pts.push([x, y]); left--; }
    }
    if (left > 0) pts.push([x, y]);
    return pts;
  }
}
