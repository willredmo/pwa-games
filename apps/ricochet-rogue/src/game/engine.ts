// The board simulation: bricks, pick-ups and a volley of balls. Fixed 240 Hz
// steps, independent of frame rate (a 120 Hz iPhone plays like a 60 Hz one);
// seeded, so a shot replays the same. Rendering lives elsewhere and reads
// `events` for effects and sound. A spatial grid keeps big pictures cheap.

import { BOARD, type Vec, bboxOf, centroid, circlePoly, circlePts, closestOnPoly, rng, rotPts } from "./geom";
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
  role?: string;
  alive: boolean;
  burn: number;
  /** Seconds since the last hit (for the flash). */
  hitAge: number;
  /** Bumped when the shape moves, so cached art is redrawn. */
  ver: number;
  hitThisShot: boolean;
  /** Lit by a Lantern: +1 damage from every hit while > 0 (shots). */
  lit: number;
  /** Boss intent: behaves as card stock for this many shots. */
  tempArm: number;
  /** Boss core shielded: hits do nothing. */
  immune: boolean;
  core: boolean;
  /** Foil: the outward normal of the side that blocks damage. */
  shield?: Vec;
  /** Ghost paper: solid only when on. */
  ghostOn: boolean;
  mirrorUsed: boolean;
  /** Spinner: rotates about this point by this angle after each shot. */
  pivot?: Vec;
  spin?: number;
  /** Moves while balls are in the air: slides along (ax, ay) by up to amp, w rad/s; t is its clock. */
  drift?: Drift;
  row?: number;
  col?: number;
  spawn?: number;
}
export interface Drift { ax: number; ay: number; amp: number; w: number; t: number; base: Vec[]; /** Circle instead of a line (orbits). */ circ?: boolean }
export type PickKind = "plus" | "coin" | "chest";
export interface Pickup { id: number; x: number; y: number; kind: PickKind; taken: boolean; locked?: boolean; row?: number; col?: number }
interface QItem { k: Kind; rec?: boolean }
interface Ball {
  x: number; y: number; vx: number; vy: number; r: number; kind: Kind; child: boolean;
  speed: number; wall: number; pierce: number; bursts: number; split: boolean; first: boolean; last: boolean; passing: number[];
  hits: number; corner: number; boom: number; floor: number; stuck: number; glued: number; rec: boolean;
}
export type Mod = "wind" | "glue" | "fog" | "fold" | "regrow" | "edges" | "rush" | "drift";

export type SimEvent =
  | { t: "hit"; b: Brick; x: number; y: number; dmg: number; crit: boolean; blocked?: boolean }
  | { t: "break"; b: Brick }
  | { t: "boom"; x: number; y: number; r: number }
  | { t: "pickup"; p: Pickup }
  | { t: "fire" }
  | { t: "land"; x: number }
  | { t: "clear" };

export const STEP = 1 / 240;
/** Board units per second (the board is 598 tall): ~1.2 s floor to ceiling. */
export const BASE_SPEED = 500;
const PICK_R = 11;
const MIN_ANGLE = 0.11;
const CELL = 40;

export function makeBrick(id: number, pts: Vec[], hp: number, color: string, type?: BrickType): Brick {
  return {
    id, pts, bb: bboxOf(pts), c: centroid(pts), hp, max: hp, color, type, alive: true, burn: 0, hitAge: 9, ver: 0,
    hitThisShot: false, lit: 0, tempArm: 0, immune: false, core: type === "gold", ghostOn: true, mirrorUsed: false,
  };
}
export function setPts(b: Brick, pts: Vec[]): void {
  b.pts = pts;
  b.bb = bboxOf(pts);
  b.c = centroid(pts);
  b.ver++;
}
/** Puts a drifting brick where its clock says (no art re-cache: the renderer follows the box). */
export function placeDrift(b: Brick): void {
  const d = b.drift!, ox = d.ax * d.amp * Math.sin(d.w * d.t), oy = d.ay * d.amp * (d.circ ? Math.cos(d.w * d.t) : Math.sin(d.w * d.t));
  b.pts = d.base.map(([x, y]) => [x + ox, y + oy] as Vec);
  b.bb = bboxOf(b.pts);
  b.c = centroid(b.pts);
}
export function moveBrick(b: Brick, dx: number, dy: number): void {
  if (b.drift) { b.drift.base = b.drift.base.map(([x, y]) => [x + dx, y + dy] as Vec); placeDrift(b); b.ver++; return; }
  setPts(b, b.pts.map(([x, y]) => [x + dx, y + dy] as Vec));
}
/** Turns a brick about o (a drifting brick turns its whole path). */
export function rotBrick(b: Brick, o: Vec, a: number): void {
  if (b.drift) { b.drift.base = rotPts(b.drift.base, o, a); if (!b.drift.circ) { const c = Math.cos(a), s2 = Math.sin(a); [b.drift.ax, b.drift.ay] = [b.drift.ax * c - b.drift.ay * s2, b.drift.ax * s2 + b.drift.ay * c]; } placeDrift(b); b.ver++; return; }
  setPts(b, rotPts(b.pts, o, a));
}

export function clampAngle(a: number): number {
  return Math.max(-Math.PI + MIN_ANGLE, Math.min(-MIN_ANGLE, a));
}

export interface SimOptions {
  perks: Perks;
  seed: number;
  tntDmg: number;
  bombDmg: number;
  emberDmg: number;
  upgrades?: Kind[];
  mods?: Mod[];
  /** Launcher stays in the middle (Lantern Light). */
  fixedLauncher?: boolean;
}

export class Sim {
  bricks: Brick[] = [];
  pickups: Pickup[] = [];
  balls: Ball[] = [];
  queue: QItem[] = [];
  launcherX = BOARD.w / 2;
  nextX: number | null = null;
  phase: "aim" | "fire" | "done" = "aim";
  /** Shots fired / shots finished, so the UI can't miss a shot that ends between two frames. */
  shotNo = 0;
  finishedNo = 0;
  events: SimEvent[] = [];
  stats = { broken: 0, plus: 0, coins: 0, fired: 0, chests: 0 };
  private dir: Vec = [0, -1];
  private fireTimer = 0;
  resolveTime = 0;
  private rand: () => number;
  private acc = 0;
  private hold = 0;
  private total = 0;
  private grid = new Map<number, Brick[]>();
  private gridDirty = true;
  private stamp = 0;
  private seen = new Map<number, number>();
  private wind: number;
  /** Wind gusts: real seconds since the stage opened (Board advances it while aiming). */
  windClock = 0;
  /** The gust strength locked in when the shot was fired. */
  private shotWind = 0;
  /** Boss shield: the core stays immune until this returns true. */
  guardCheck?: () => boolean;

  constructor(public opt: SimOptions) {
    this.rand = rng(opt.seed);
    this.wind = opt.mods?.includes("wind") ? (rng(opt.seed + 9)() < 0.5 ? -1 : 1) : 0;
  }

  get busy(): boolean { return this.phase === "fire"; }
  get inFlight(): number { return this.balls.length + this.queue.length; }
  /** A boss's gust: wind for the next shot only (-1, 0, 1). */
  gust = 0;
  get windDir(): number { return this.wind || this.gust; }
  /** Wind right now: a gust that rises and falls (0.25–1 of full strength, signed). */
  get windNow(): number {
    const dir = this.wind || this.gust;
    if (!dir) return 0;
    const t = this.windClock;
    return dir * (0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 1.7) * Math.cos(t * 0.6)));
  }
  has(m: Mod): boolean { return !!this.opt.mods?.includes(m); }
  up(k: Kind): boolean { return !!this.opt.upgrades?.includes(k); }
  markDirty(): void { this.gridDirty = true; }

  fire(angle: number, volley: Kind[]): void {
    if (this.phase === "fire" || !volley.length) return;
    angle = clampAngle(angle);
    this.dir = [Math.cos(angle), Math.sin(angle)];
    this.queue = volley.map((k) => ({ k }));
    this.total = volley.length;
    this.balls = [];
    this.nextX = null;
    this.fireTimer = 0;
    this.resolveTime = 0;
    this.stats = { broken: 0, plus: 0, coins: 0, fired: 0, chests: 0 };
    for (const b of this.bricks) { b.hitThisShot = false; b.mirrorUsed = false; }
    this.gridDirty = true;
    this.shotNo++;
    this.shotWind = this.windNow;
    this.phase = "fire";
  }

  recall(): void {
    if (this.phase !== "fire") return;
    this.queue = [];
    this.balls = [];
    this.finish();
  }

  private finish(): void {
    if (this.nextX != null && !this.opt.fixedLauncher) this.launcherX = this.nextX;
    if (this.opt.fixedLauncher) this.launcherX = BOARD.w / 2;
    this.nextX = null;
    this.phase = "done";
    this.finishedNo = this.shotNo;
  }

  /** Brief freeze on a big moment (hit-stop), in real seconds. */
  freeze(s: number): void { this.hold = Math.max(this.hold, s); }

  /** Advance by real seconds (× speed). */
  update(dt: number, speed = 1): void {
    if (this.phase !== "fire") return;
    dt = Math.min(dt, 0.1);
    if (this.hold > 0) { this.hold -= dt; return; }
    this.acc += dt * speed;
    let n = 0;
    while (this.acc >= STEP && n < 400 && this.phase === "fire") { this.step(); this.acc -= STEP; n++; }
    if (n >= 400) this.acc = 0;
  }

  private rebuildGrid(): void {
    this.grid.clear();
    for (const b of this.bricks) {
      if (!b.alive) continue;
      // a drifting brick sits in every cell of its whole path, so moving never dirties the grid
      let [x0, y0, x1, y1] = b.bb;
      if (b.drift) {
        const bb = bboxOf(b.drift.base), d = b.drift;
        x0 = bb[0] - Math.abs(d.ax) * d.amp; x1 = bb[2] + Math.abs(d.ax) * d.amp;
        y0 = bb[1] - Math.abs(d.ay) * d.amp; y1 = bb[3] + Math.abs(d.ay) * d.amp;
      }
      for (let gy = Math.floor(y0 / CELL); gy <= Math.floor(y1 / CELL); gy++)
        for (let gx = Math.floor(x0 / CELL); gx <= Math.floor(x1 / CELL); gx++) {
          const k = gy * 1000 + gx;
          let a = this.grid.get(k);
          if (!a) this.grid.set(k, (a = []));
          a.push(b);
        }
    }
    this.gridDirty = false;
  }

  private nearBricks(x: number, y: number, r: number, cb: (b: Brick) => void): void {
    if (this.gridDirty) this.rebuildGrid();
    const s = ++this.stamp;
    for (let gy = Math.floor((y - r) / CELL); gy <= Math.floor((y + r) / CELL); gy++)
      for (let gx = Math.floor((x - r) / CELL); gx <= Math.floor((x + r) / CELL); gx++) {
        const a = this.grid.get(gy * 1000 + gx);
        if (!a) continue;
        for (const b of a) {
          if (this.seen.get(b.id) === s) continue;
          this.seen.set(b.id, s);
          if (b.alive) cb(b);
        }
      }
  }

  private spawnBall(it: QItem, i: number): void {
    const p = this.opt.perks, d = KINDS[it.k], sp = BASE_SPEED * d.speed, r = d.r * (p.puffed ? 1.2 : 1);
    const pierce = it.k === "pierce" ? (this.up("pierce") ? 6 : 3) : it.k === "pin" && this.up("pin") ? 3 : 0;
    this.balls.push({
      x: this.launcherX, y: BOARD.h - r - 0.5, vx: this.dir[0] * sp, vy: this.dir[1] * sp, r, kind: it.k, child: false,
      speed: sp, wall: 0, pierce, bursts: it.k === "bomb" ? (this.up("bomb") ? 2 : 1) : 0, split: false,
      first: i === 0, last: i === this.total - 1 && !it.rec, passing: [], hits: 0, corner: 0,
      boom: it.k === "boomerang" ? (this.up("boomerang") ? 2 : 1) : 0, floor: p.craneWings ? 1 : 0, stuck: 0, glued: 0, rec: !!it.rec,
    });
  }

  private step(): void {
    const interval = this.opt.perks.tempo ? 0.04 : 0.075;
    this.resolveTime += STEP;
    for (const b of this.bricks) if (b.drift && b.alive) { b.drift.t += STEP; placeDrift(b); }
    if (this.queue.length) {
      this.fireTimer -= STEP;
      if (this.fireTimer <= 0) {
        const it = this.queue.shift()!;
        this.spawnBall(it, this.stats.fired);
        this.stats.fired++;
        this.events.push({ t: "fire" });
        this.fireTimer += interval;
      }
    }
    for (const b of this.bricks) if (b.hitAge < 9) b.hitAge += STEP;
    const late = this.resolveTime > 20;
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const ball = this.balls[i];
      if (ball.stuck > 0) { ball.stuck -= STEP; continue; }
      if (late) ball.vy += 260 * STEP * Math.min(4, this.resolveTime - 19);
      if (this.shotWind) ball.vx += this.shotWind * 110 * STEP;
      if (ball.kind === "plane" && !ball.child) this.steer(ball, this.target(ball), 2.4);
      if (ball.kind === "magnet" && !ball.child) {
        const p = this.nearestPick(ball, this.up("magnet") ? 200 : 120);
        if (p) this.steer(ball, [p.x, p.y], 1.6);
      }
      ball.x += ball.vx * STEP;
      ball.y += ball.vy * STEP;
      this.walls(ball);
      if (ball.y + ball.r >= BOARD.h && ball.vy > 0) {
        if (ball.boom > 0 || ball.floor > 0) {
          if (ball.boom > 0) ball.boom--; else ball.floor--;
          ball.y = BOARD.h - ball.r;
          ball.vy = -Math.abs(ball.vy);
        } else {
          if (this.nextX == null) this.nextX = Math.max(12, Math.min(BOARD.w - 12, ball.x));
          this.events.push({ t: "land", x: ball.x });
          if (!ball.child && !ball.rec && this.opt.perks.recycler && this.rand() < 0.1 * this.opt.perks.recycler) this.queue.push({ k: ball.kind, rec: true });
          this.balls.splice(i, 1);
          continue;
        }
      }
      this.collide(ball);
      this.collide(ball);
      this.pick(ball);
      const minVy = ball.speed * 0.1;
      if (Math.abs(ball.vy) < minVy) {
        ball.vy = (ball.vy < 0 ? -1 : 1) * minVy;
        const s = Math.sqrt(Math.max(0, ball.speed ** 2 - minVy ** 2));
        ball.vx = (ball.vx < 0 ? -1 : 1) * s;
      }
      // keep speed constant after wind and steering
      const sp = Math.hypot(ball.vx, ball.vy) || 1;
      ball.vx *= ball.speed / sp; ball.vy *= ball.speed / sp;
    }
    // nothing left to tear: end the shot now instead of waiting for balls in flight,
    // and sweep up whatever pickups were still on the board
    if (this.phase === "fire" && this.cleared) {
      for (const p of this.pickups) {
        if (p.taken || p.locked) continue;
        p.taken = true;
        if (p.kind === "plus") this.stats.plus++;
        else if (p.kind === "coin") this.stats.coins++;
        else this.stats.chests++;
        this.events.push({ t: "pickup", p });
      }
      this.queue = [];
      this.balls = [];
    }
    if (!this.queue.length && !this.balls.length) this.finish();
  }

  private target(ball: Ball): Vec | null {
    let best: Brick | null = null, bv = -Infinity;
    const strong = this.up("plane");
    for (const b of this.bricks) {
      if (!b.alive || b.type === "wall" || !b.ghostOn) continue;
      const v = strong ? b.hp : -((b.c[0] - ball.x) ** 2 + (b.c[1] - ball.y) ** 2);
      if (v > bv) { bv = v; best = b; }
    }
    return best ? best.c : null;
  }

  private nearestPick(ball: Ball, range: number): Pickup | null {
    let best: Pickup | null = null, bd = range * range;
    for (const p of this.pickups) {
      if (p.taken || p.locked) continue;
      const d = (p.x - ball.x) ** 2 + (p.y - ball.y) ** 2;
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  private steer(ball: Ball, t: Vec | null, rate: number): void {
    if (!t) return;
    const a = Math.atan2(ball.vy, ball.vx), want = Math.atan2(t[1] - ball.y, t[0] - ball.x);
    let d = want - a;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    const na = a + Math.max(-rate * STEP, Math.min(rate * STEP, d));
    ball.vx = Math.cos(na) * ball.speed;
    ball.vy = Math.sin(na) * ball.speed;
  }

  private walls(b: Ball): void {
    const cp = this.opt.perks.cornerPocket;
    if (b.x < b.r) { b.x = b.r; if (b.vx < 0) { b.vx = -b.vx; b.wall++; if (cp && b.y < 30) b.corner = 3 * cp; } }
    else if (b.x > BOARD.w - b.r) { b.x = BOARD.w - b.r; if (b.vx > 0) { b.vx = -b.vx; b.wall++; if (cp && b.y < 30) b.corner = 3 * cp; } }
    if (b.y < b.r) { b.y = b.r; if (b.vy < 0) { b.vy = -b.vy; b.wall++; if (cp && (b.x < 30 || b.x > BOARD.w - 30)) b.corner = 3 * cp; } }
  }

  private collide(ball: Ball): void {
    let best: { b: Brick; nx: number; ny: number; depth: number } | null = null;
    const still: number[] = [];
    const r = ball.r;
    this.nearBricks(ball.x, ball.y, r, (br) => {
      if (!br.ghostOn) return;
      const bb = br.bb;
      if (ball.x + r < bb[0] || ball.x - r > bb[2] || ball.y + r < bb[1] || ball.y - r > bb[3]) return;
      const h = circlePoly(ball.x, ball.y, r, br.pts);
      if (!h) return;
      if (ball.passing.includes(br.id)) { still.push(br.id); return; }
      if (ball.pierce > 0 && br.type !== "wall" && !this.shielded(br, h.nx, h.ny)) {
        ball.pierce--;
        still.push(br.id);
        this.hit(ball, br, h.nx, h.ny);
        return;
      }
      if (!best || h.depth > best.depth) best = { b: br, ...h };
    });
    ball.passing = still;
    if (!best) return;
    const { b, nx, ny, depth } = best as { b: Brick; nx: number; ny: number; depth: number };
    ball.x += nx * (depth + 0.05);
    ball.y += ny * (depth + 0.05);
    const dot = ball.vx * nx + ball.vy * ny;
    if (dot < 0) { ball.vx -= 2 * dot * nx; ball.vy -= 2 * dot * ny; }
    this.hit(ball, b, nx, ny);
  }

  /** Foil blocks hits on its shiny side. n points from the brick to the ball. */
  private shielded(b: Brick, nx: number, ny: number): boolean {
    return !!b.shield && nx * b.shield[0] + ny * b.shield[1] > 0.55;
  }

  private hit(ball: Ball, br: Brick, nx: number, ny: number): void {
    if (br.type === "wall") return;
    br.hitThisShot = true;
    if (this.has("glue") && ball.glued < 3) { ball.stuck = 0.22; ball.glued++; }
    if (this.shielded(br, nx, ny)) { br.hitAge = 0; this.events.push({ t: "hit", b: br, x: ball.x, y: ball.y, dmg: 0, crit: false, blocked: true }); return; }
    const p = this.opt.perks;
    ball.hits++;
    let dmg = ball.child ? 1 : KINDS[ball.kind].dmg;
    if (ball.kind === "heavy" && !ball.child) dmg = (this.up("heavy") ? 5 : 3) + 2 * (p.paperWeight ?? 0);
    if (p.charge) dmg += Math.min(ball.wall, 3) * p.charge;
    if (p.momentum) dmg += Math.min(4, Math.floor((ball.hits - 1) / 3));
    if (ball.corner) { dmg += ball.corner; ball.corner = 0; }
    if (br.lit > 0) dmg += 1;
    if (ball.first && p.first) dmg *= 3;
    if (ball.last && p.lastWord) dmg *= 5;
    let crit = false;
    if (p.crit && this.rand() < 0.12 * p.crit) { dmg *= 3; crit = true; }
    if (br.type === "arm" || br.tempArm > 0) {
      if (ball.kind !== "pin") dmg = (ball.kind === "heavy" || ball.kind === "bomb" ? 2 : 1) + (p.sharpEdge ? 1 : 0);
    }
    if (p.paperCut && !br.core && br.hp <= br.max * 0.2) dmg = Math.max(dmg, br.hp);
    if ((ball.kind === "ember" && !ball.child) || p.dragonBreath) br.burn = 3;
    if ((ball.kind === "lantern" && !ball.child) || p.lanternLight) br.lit = Math.max(br.lit, ball.kind === "lantern" ? (this.up("lantern") ? 4 : 2) : 1);
    if (br.type === "mirror" && !br.mirrorUsed) {
      br.mirrorUsed = true;
      const a = Math.atan2(ball.vy, ball.vx) + 0.6;
      this.balls.push({ ...ball, child: true, r: Math.min(ball.r, 5), vx: Math.cos(a) * ball.speed, vy: Math.sin(a) * ball.speed, first: false, last: false, passing: [br.id], boom: 0, floor: 0, pierce: 0, bursts: 0 });
    }
    this.damage(br, dmg, ball.x, ball.y, crit);
    if (ball.child) return;
    if (ball.kind === "split" && !ball.split) {
      ball.split = true;
      const n = (this.up("split") ? 4 : 2) + (p.splitMore ? 2 : 0), a = Math.atan2(ball.vy, ball.vx);
      for (let k = 0; k < n; k++) {
        const s = (k - (n - 1) / 2) * (0.76 / Math.max(1, n - 1)) + (k >= n / 2 ? 0.2 : -0.2);
        this.balls.push({ ...ball, r: 4, child: true, vx: Math.cos(a + s) * ball.speed, vy: Math.sin(a + s) * ball.speed, first: false, last: false, passing: [...ball.passing, br.id] });
      }
    } else if (ball.kind === "bomb" && ball.bursts > 0) {
      ball.bursts--;
      this.boom(ball.x, ball.y, 46 * (p.blast ? 1.5 : 1), this.opt.bombDmg);
    }
  }

  /** Damage with knock-on effects (firecrackers, Chain Reaction, seeds, keys), as a queue. */
  damage(first: Brick, amount: number, x: number, y: number, crit = false): void {
    const q: [Brick, number, number, number, boolean][] = [[first, amount, x, y, crit]];
    let guard = 0;
    const p = this.opt.perks;
    while (q.length && guard++ < 500) {
      const [b, dmg, hx, hy, c] = q.shift()!;
      if (!b.alive || b.type === "wall") continue;
      if (b.immune && this.guardCheck?.()) b.immune = false;
      if (b.immune) { b.hitAge = 0; this.events.push({ t: "hit", b, x: hx, y: hy, dmg: 0, crit: false, blocked: true }); continue; }
      b.hp -= dmg;
      b.hitAge = 0;
      this.events.push({ t: "hit", b, x: hx, y: hy, dmg, crit: c });
      if (b.hp > 0) continue;
      b.hp = 0;
      b.alive = false;
      this.gridDirty = true;
      this.stats.broken++;
      this.events.push({ t: "break", b });
      if (p.thousandCranes && this.rand() < 0.02) this.stats.plus++;
      if (b.type === "purse") this.stats.coins++;
      if (b.type === "key") for (const pk of this.pickups) if (pk.kind === "chest") pk.locked = false;
      if (b.type === "seed") this.sprout(b);
      if (b.type === "tnt") {
        const R = 58 * (p.blast ? 1.5 : 1), d = this.opt.tntDmg * (p.bigBang ? 3 : 1);
        this.events.push({ t: "boom", x: b.c[0], y: b.c[1], r: R });
        for (const o of this.near(b.c[0], b.c[1], R)) q.push([o, d, o.c[0], o.c[1], false]);
      }
      if (p.chain) for (const o of this.touching(b)) q.push([o, 2 * p.chain, o.c[0], o.c[1], false]);
    }
    if (this.cleared && this.phase === "fire") this.events.push({ t: "clear" });
  }

  private sprout(b: Brick): void {
    const R = rng(b.id * 31 + 7);
    let made = 0;
    for (let n = 0; n < 20 && made < 3; n++) {
      const a = R() * Math.PI * 2, d = 14 + R() * 18, x = b.c[0] + Math.cos(a) * d, y = b.c[1] + Math.sin(a) * d;
      if (x < 10 || x > BOARD.w - 10 || y < 10 || y > BOARD.h - 60) continue;
      if (this.bricks.some((o) => o.alive && o !== b && closestOnPoly(x, y, o.pts).d2 < 64)) continue;
      const s = makeBrick(this.bricks.length, circlePts(x, y, 6.5), Math.max(1, Math.ceil(b.max * 0.3)), b.color);
      s.role = "seedling";
      this.bricks.push(s);
      made++;
    }
    this.gridDirty = true;
  }

  boom(x: number, y: number, r: number, dmg: number): void {
    this.events.push({ t: "boom", x, y, r });
    for (const o of this.near(x, y, r)) this.damage(o, dmg, o.c[0], o.c[1]);
  }

  private near(x: number, y: number, r: number): Brick[] {
    const out: Brick[] = [];
    this.nearBricks(x, y, r, (b) => { if (b.type !== "wall" && closestOnPoly(x, y, b.pts).d2 < r * r) out.push(b); });
    return out;
  }

  touching(b: Brick): Brick[] {
    const pad = 5, out: Brick[] = [];
    const cx = (b.bb[0] + b.bb[2]) / 2, cy = (b.bb[1] + b.bb[3]) / 2, rr = Math.hypot(b.bb[2] - b.bb[0], b.bb[3] - b.bb[1]) / 2 + pad;
    this.nearBricks(cx, cy, rr, (o) => {
      if (o === b || o.type === "wall") return;
      if (o.bb[0] > b.bb[2] + pad || o.bb[2] < b.bb[0] - pad || o.bb[1] > b.bb[3] + pad || o.bb[3] < b.bb[1] - pad) return;
      if (b.pts.some(([x, y]) => closestOnPoly(x, y, o.pts).d2 < pad * pad)) out.push(o);
    });
    return out;
  }

  private pick(ball: Ball): void {
    let reach = PICK_R + ball.r + (this.opt.perks.magnet ? 16 : 0);
    if (ball.kind === "magnet" && !ball.child) reach += this.up("magnet") ? 80 : 40;
    for (const p of this.pickups) {
      if (p.taken || p.locked) continue;
      if ((ball.x - p.x) ** 2 + (ball.y - p.y) ** 2 < reach * reach) {
        p.taken = true;
        if (p.kind === "plus") this.stats.plus++;
        else if (p.kind === "coin") this.stats.coins++;
        else this.stats.chests++;
        this.events.push({ t: "pickup", p });
      }
    }
  }

  /**
   * Between shots: burning, healing, light fading, ghosts flipping, spinners
   * turning, a folding picture mirroring.
   */
  afterShot(): void {
    const p = this.opt.perks, regrow = this.has("regrow");
    const burnDmg = this.opt.emberDmg + 2 * (p.kindling ?? 0);
    const burning = this.bricks.filter((b) => b.alive && b.burn > 0);
    for (const b of burning) {
      b.burn--;
      this.damage(b, burnDmg, b.c[0], b.c[1]);
      if (this.up("ember") && b.burn > 0) {
        const n = this.touching(b).find((o) => o.burn <= 0);
        if (n) n.burn = 2;
      }
    }
    for (const b of this.bricks) {
      if (!b.alive) continue;
      if ((b.type === "regen" || (regrow && !b.core)) && !b.hitThisShot && b.hp < b.max) b.hp = Math.min(b.max, b.hp + Math.max(1, Math.round(b.max * 0.1)));
      if (b.lit > 0) b.lit--;
      if (b.tempArm > 0) b.tempArm--;
      if (b.type === "ghost") b.ghostOn = !b.ghostOn;
      if (b.pivot && b.spin) setPts(b, rotPts(b.pts, b.pivot, b.spin));
      b.hitThisShot = false;
      b.mirrorUsed = false;
    }
    if (this.has("fold")) for (const b of this.bricks) {
      setPts(b, b.pts.map(([x, y]) => [BOARD.w - x, y] as Vec).reverse());
      if (b.pivot) { b.pivot = [BOARD.w - b.pivot[0], b.pivot[1]]; b.spin = -(b.spin ?? 0); }
    }
    this.gridDirty = true;
  }

  get cleared(): boolean {
    return !this.bricks.some((b) => b.alive && b.type !== "wall");
  }
  get inkAlive(): boolean {
    return this.bricks.some((b) => b.alive && b.type === "ink");
  }

  ballList(): readonly { x: number; y: number; vx: number; vy: number; r: number; kind: Kind; child: boolean }[] {
    return this.balls;
  }

  /** The aim guide: the path a ball would take, up to `bounces` reflections. */
  cast(angle: number, bounces: number, r = 5): Vec[] {
    angle = clampAngle(angle);
    let x = this.launcherX, y = BOARD.h - r - 0.5, dx = Math.cos(angle), dy = Math.sin(angle);
    const pts: Vec[] = [[x, y]];
    let left = bounces + 1, dist = 0;
    const maxDist = this.has("fog") || this.inkAlive ? 240 : 1800;
    const stepLen = 2;
    // with wind the guide bends the way the current gust would push the ball
    const push = this.windNow * 110 * (stepLen / BASE_SPEED) / BASE_SPEED;
    while (left > 0 && dist < maxDist) {
      if (push) { dx += push; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; if (Math.abs(dy) < 0.1) { dy = (dy < 0 ? -1 : 1) * 0.1; const s2 = Math.sqrt(0.99); dx = (dx < 0 ? -1 : 1) * s2; } }
      x += dx * stepLen; y += dy * stepLen; dist += stepLen;
      let hit = false;
      if (x < r) { x = r; dx = -dx; hit = true; }
      else if (x > BOARD.w - r) { x = BOARD.w - r; dx = -dx; hit = true; }
      if (y < r) { y = r; dy = -dy; hit = true; }
      if (y > BOARD.h - r && dy > 0) { pts.push([x, y]); return pts; }
      if (!hit) {
        this.nearBricks(x, y, r, (b) => {
          if (hit || !b.ghostOn) return;
          const h = circlePoly(x, y, r, b.pts);
          if (!h) return;
          x += h.nx * h.depth; y += h.ny * h.depth;
          const d = dx * h.nx + dy * h.ny;
          if (d < 0) { dx -= 2 * d * h.nx; dy -= 2 * d * h.ny; }
          hit = true;
        });
      }
      if (hit) { pts.push([x, y]); left--; }
    }
    if (left > 0) pts.push([x, y]);
    return pts;
  }
}

/** The balls of one shot in firing order, with Echo, Golden Ratio and Fold in Half applied. */
export function buildVolley(loadout: Record<Kind, number>, order: Kind[], perks: Perks, upgrades: Kind[] = [], extra: Partial<Record<Kind, number>> = {}): Kind[] {
  const v: Kind[] = [];
  const echoN = upgrades.includes("echo") || perks.echoChamber ? 2 : 1;
  let prev: Kind = "basic";
  for (const k of order) {
    const n = loadout[k] + (extra[k] ?? 0);
    for (let i = 0; i < n; i++) {
      if (k === "echo") for (let e = 0; e < echoN; e++) v.push(prev);
      else { v.push(k); prev = k; }
    }
  }
  if (perks.goldenRatio) for (let i = 7; i < v.length; i += 8) v[i] = "heavy";
  return perks.foldHalf ? [...v, ...v] : v;
}
