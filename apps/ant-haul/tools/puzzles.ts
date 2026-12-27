// Makes and rates the puzzles in src/deals.ts. Run with `pnpm deals`.
//
// A puzzle is built backwards from being solved: an imaginary player clears the
// picture one colony at a time, and the colonies they used, in that order, are
// dealt into the four columns so that order can still be played. So there is
// always a way to win. The dock always has 4–5 slots (the user's rule,
// 2026-12-20): what makes it hard is the order of the colonies, how they're
// dealt (front tiles that aren't wanted until much later), how often the
// solution itself must leave a half-finished colony sitting in the dock, and
// hidden and linked tiles. Simulated players rate each deal, and tiles are moved
// between columns until it's near the difficulty's target.

import { LEVELS, pictureFor } from "../src/levels";
import { chooseCell, clearCell, COLUMNS, DIFFICULTIES, newGame, partnerSlot, pickColumn, pickPlan, update, type Difficulty, type Game } from "../src/sim";

type Rng = () => number;
export function rng(seed: number): Rng {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Recipe {
  /** Dock slots to try, roomiest first. */
  slots: number[];
  /** Colony sizes. */
  size: [number, number];
  /** Half-finished colonies the solution may keep in the dock at once. */
  hold: number;
  /** Chance to leave one half-finished when it could. */
  holdRate: number;
  /** Above 1 leans towards smaller colonies, below 1 towards bigger ones. */
  lean: number;
  /** Average run of consecutive solution tiles dealt to one column. */
  run: number;
  hidden: number;
  link: number;
  /** Wanted win rates: a casual player and a careful one. */
  casual: number;
  careful: number;
}

/**
 * The first pictures are small and have few colours: with 4 slots nobody ever
 * got stuck on them until colonies got tiny (3–10), which meant ~200 taps a
 * level. So they get mid-size colonies well out of order, and may come out
 * easier than their target.
 */
const level0 = (k: number) => k < 0.15;
const small = (k: number) => k < 0.25;

/**
 * Colonies run from 10 to 60 ants, with plenty of both (the user, 2026-12-27:
 * "more like 10-60", not 10–20). Only a colour's last scrap may be smaller.
 */
const MIN_ANTS = 10, MAX_ANTS = 60;

/** The dock's size: always 4 or 5. */
const DOCK = [4, 5];

/** `k` is the picture's size, 0–1: each difficulty also gets harder as pictures grow. */
function recipe(d: Difficulty, k: number): Recipe {
  const mix = (a: number, b: number) => a + (b - a) * k;
  switch (d) {
    case "easy": return { slots: small(k) ? [4] : [5, 4], size: [MIN_ANTS, MAX_ANTS], lean: small(k) ? 1.9 : 1.15, hold: small(k) ? 3 : 2, holdRate: small(k) ? 1 : 0.5, run: small(k) ? 6 : mix(2.4, 3), hidden: small(k) ? 0.3 : 0.05, link: small(k) ? 0.12 : 0, casual: mix(0.6, 0.45), careful: 0.85 };
    case "medium": return { slots: small(k) ? [4] : [5, 4], size: [MIN_ANTS, MAX_ANTS], lean: small(k) ? 1.9 : 1.15, hold: small(k) ? 3 : 2, holdRate: small(k) ? 1 : 0.6, run: small(k) ? 10 : mix(3.2, 4), hidden: small(k) ? 0.45 : mix(0.15, 0.3), link: small(k) ? 0.3 : mix(0.05, 0.12), casual: mix(0.35, 0.2), careful: 0.65 };
    case "hard": return { slots: [4, 5], size: [MIN_ANTS, MAX_ANTS], lean: 1.15, hold: 3, holdRate: 0.8, run: mix(4.5, 6), hidden: mix(0.25, 0.45), link: mix(0.06, 0.18), casual: mix(0.15, 0.02), careful: mix(0.42, 0.25) };
    case "expert": return { slots: [4], size: [MIN_ANTS, MAX_ANTS], lean: 1.15, hold: 3, holdRate: 0.95, run: mix(6, 9), hidden: mix(0.35, 0.5), link: mix(0.1, 0.2), casual: 0, careful: mix(0.2, 0.08) };
  }
}

/** Let every docked colony take all it can, at once. No ants, same choices as the real game. */
export function settle(g: Game) {
  for (let any = true; any; ) {
    any = false;
    g.slots.forEach((s, i) => {
      if (!s || s.left === 0) return;
      const c = chooseCell(g, i);
      if (c < 0) return;
      clearCell(g, c);
      s.left--;
      any = true;
    });
    const done = g.slots.map((s, i) => !!s && s.left === 0 && (g.slots[partnerSlot(g, i)]?.left ?? 0) === 0);
    done.forEach((x, i) => { if (x) g.slots[i] = null; });
  }
}

/**
 * How many blocks of a colour one more colony could take right now, up to
 * `cap`: everything of that colour joined to open ground, counting pockets
 * that open up on the way.
 */
function appetite(g: Game, color: number, cap: number): number {
  const { w, h } = g.pic;
  const { cells, open } = g;
  const seen = new Uint8Array(cells.length);
  const todo: number[] = [];
  for (let i = 0; i < cells.length; i++) {
    if (cells[i] !== color) continue;
    const c = i % w;
    if (i < w || i >= w * (h - 1) || c === 0 || c === w - 1 || open[i - w] || open[i + w] || open[i - 1] || open[i + 1]) {
      seen[i] = 1;
      todo.push(i);
    }
  }
  let n = 0;
  while (todo.length && n < cap) {
    const i = todo.pop()!;
    if (cells[i] === color) n++;
    const c = i % w;
    for (const k of [i - w, i + w, c > 0 ? i - 1 : -1, c < w - 1 ? i + 1 : -1]) {
      if (k < 0 || k >= cells.length || seen[k] || open[k] || (cells[k] !== color && cells[k] >= 0)) continue;
      seen[k] = 1;
      todo.push(k);
    }
  }
  return n;
}

interface Move { color: number; count: number }

/** Clear the picture one colony at a time; the colonies used are the solution. */
function solve(level: number, r: Recipe, slots: number, rand: Rng): Move[] | null {
  const g = newGame(level, `${slots};|||`);
  const moves: Move[] = [];
  while (g.remaining > 0) {
    if (moves.length > 400) return null;
    const left = new Map<number, number>();
    for (const c of g.cells) if (c >= 0) left.set(c, (left.get(c) ?? 0) + 1);
    let held = 0;
    for (const s of g.slots) if (s) { held++; left.set(s.tile.color, left.get(s.tile.color)! - s.left); }
    const cap = Math.ceil(r.size[1] * 1.3);
    const options = [...left].filter(([, n]) => n > 0).map(([color, n]) => ({ color, n, eats: Math.min(n, appetite(g, color, cap)) })).filter((o) => o.eats > 0);
    if (!options.length) return null;
    // Prefer colours with enough to do, or no room for scraps; else whatever there is.
    const target = r.size[0] + Math.floor(rand() ** r.lean * (r.size[1] - r.size[0] + 1));
    const score = (o: (typeof options)[number]) => rand() + (o.eats >= r.size[0] || o.eats === o.n ? 1 : 0) + (o.eats >= target ? 0.4 : 0);
    const pick = options.map((o) => ({ o, s: score(o) })).sort((a, b) => b.s - a.s)[0].o;
    let count: number;
    const all = pick.n <= r.size[1] ? pick.n : target;
    if (pick.eats >= all) count = all;
    else if (held < Math.min(r.hold, slots - 1) && rand() < r.holdRate) count = all; // left waiting in the dock
    else count = pick.eats;
    // Too few in reach for a proper colony: send one that must wait for the rest.
    if (count < MIN_ANTS && held < slots - 1) count = Math.min(pick.n, MIN_ANTS + Math.floor(rand() * 12));
    // Don't strand a scrap of the colour for later.
    const rest = pick.n - count;
    if (rest > 0 && rest < MIN_ANTS) count = pick.n <= MAX_ANTS && (pick.n <= pick.eats || held < slots - 1) ? pick.n : Math.max(1, pick.n - MIN_ANTS);
    const slot = g.slots.indexOf(null);
    if (slot < 0) return null;
    g.slots[slot] = { tile: { id: 1000 + moves.length, color: pick.color, count }, left: count, cool: 0, born: 0, lastOut: -1, door: 0 };
    moves.push({ color: pick.color, count });
    settle(g);
  }
  return moves;
}

/** Which column each solution tile goes to, in runs. */
function spread(n: number, run: number, rand: Rng): number[] {
  const fair = Math.ceil(n / COLUMNS) + 2;
  const size = new Array(COLUMNS).fill(0);
  let col = Math.floor(rand() * COLUMNS);
  return Array.from({ length: n }, () => {
    if (rand() < 1 / run || size[col] >= fair) {
      const open = size.map((_, c) => c).filter((c) => c !== col && size[c] < fair);
      if (open.length) col = open[Math.floor(rand() * open.length)];
    }
    size[col]++;
    return col;
  });
}

/**
 * Write the deal as text. Tiles keep the solution's order within each column,
 * so however they're spread the solution still plays. `seed` fixes which tiles
 * are hidden or linked.
 */
function deal(moves: Move[], cols: number[], r: Recipe, slots: number, seed: number): string {
  const rand = rng(seed);
  const columns: string[][] = Array.from({ length: COLUMNS }, () => []);
  const where = moves.map((mv, m) => columns[cols[m]].push(mv.color.toString(36) + mv.count) - 1);
  const linked = new Set<number>();
  let links = 0;
  for (let m = 0; m + 1 < moves.length; m++) {
    const lucky = rand() < r.link * 2;
    if (!lucky || linked.has(m) || Math.abs(cols[m] - cols[m + 1]) !== 1) continue;
    links++;
    for (const k of [m, m + 1]) {
      linked.add(k);
      columns[cols[k]][where[k]] += `L${links}`;
    }
  }
  const hide = moves.map(() => rand() < r.hidden);
  moves.forEach((_, m) => {
    if (where[m] > 0 && hide[m]) columns[cols[m]][where[m]] = columns[cols[m]][where[m]].replace(/^(.\d+)/, "$1h");
  });
  return `${slots};` + columns.map((c) => c.join(",")).join("|");
}

/** Column taps for the solution: always the column holding the next move. */
function solutionTaps(moves: Move[], text: string, level: number): number[] | null {
  // Replay greedily by move index: rebuild the order from the deal itself.
  const g = newGame(level, text);
  const order = new Map<number, number>(); // tile id -> move
  const heads = g.columns.map(() => 0);
  const search = (m: number): boolean => {
    for (; m < moves.length; m++) {
      const c = g.columns.findIndex((col, k) => { const t = col[heads[k]]; return t && t.color === moves[m].color && t.count === moves[m].count; });
      if (c < 0) return false;
      order.set(g.columns[c][heads[c]++].id, m);
    }
    return true;
  };
  if (!search(0)) return null;
  const taps: number[] = [];
  settle(g);
  while (g.remaining > 0) {
    const next = g.columns.map((c, k) => ({ k, m: c.length ? order.get(c[0].id)! : Infinity })).sort((a, b) => a.m - b.m)[0];
    if (next.m === Infinity || !pickColumn(g, next.k).length) return null;
    taps.push(next.k);
    settle(g);
  }
  return taps;
}

/** Play taps in the real game, waiting for the ants each time. */
export function replay(level: number, text: string, taps: number[]): boolean {
  const g = newGame(level, text);
  let k = 0;
  for (let t = 0; t < 400000 && g.phase === "playing"; t++) {
    const quiet = g.ants.length === 0 && g.slots.every((s, i) => !s || (s.door === 0 && (s.left === 0 || chooseCell(g, i) < 0)));
    if (quiet && k < taps.length) {
      if (!pickColumn(g, taps[k]).length) { if (g.slots.every((s) => !s || s.left > 0)) return false; }
      else k++;
    }
    update(g, 1 / 20);
  }
  return g.phase === "won";
}

/**
 * One simulated try. "casual" taps a tile whose colour it can see plenty of;
 * "careful" works out which colony can finish now, and otherwise which comes
 * closest. Neither plans ahead, and both slip up now and then.
 */
export function tryOut(level: number, text: string, who: "casual" | "careful", rand: Rng): boolean {
  const g = newGame(level, text);
  for (;;) {
    settle(g);
    if (g.remaining === 0) return true;
    const open = g.columns.map((_, c) => c).filter((c) => pickPlan(g, c));
    if (!open.length) return false;
    let best = open[0], top = -Infinity;
    const slip = rand() < (who === "casual" ? 0.15 : 0.04);
    for (const c of open) {
      const plan = pickPlan(g, c)!;
      let s = rand() * 0.2;
      if (!slip) for (const { tile } of plan) {
        const eats = appetite(g, tile.color, tile.count);
        s += (who === "casual" ? Math.min(1, eats / 8) : eats >= tile.count ? 2 : eats / tile.count) / plan.length;
      }
      if (s > top) { top = s; best = c; }
    }
    pickColumn(g, best);
  }
}

export interface Made { text: string; casual: number; careful: number; colonies: number }

/** `first` and `room0` start from other seeds and another difficulty, for a stubborn level. */
export function make(level: number, first = 0, room0 = 0): Made {
  const d = LEVELS[level].difficulty;
  // Some starts never get near the target: try afresh, harder if players won
  // too often and easier if they won too rarely (a 5-slot dock, shorter runs).
  let best: (Made & { miss: number }) | null = null;
  const target = recipe(d, 0.5).careful;
  for (let k = first, room = room0; k < first + 8 && (!best || best.miss > 0.17); k++) {
    const t = attempt(level, d, k, room);
    if (t && (!best || t.miss < best.miss)) best = t;
    if (t && t.careful > target + 0.08) room--;
    else if (!t || t.careful < target - 0.12) room++;
  }
  if (!best) throw new Error(`no puzzle for ${LEVELS[level].name} ${d}`);
  return best;
}

function attempt(level: number, d: Difficulty, again: number, room: number): (Made & { miss: number }) | null {
  const blocks = pictureFor(level).cells.filter((c) => c >= 0).length;
  const size = Math.max(0, Math.min(1, (blocks - 560) / 1600));
  const small = level0(size);
  const starts = small ? 24 : 10, steps = small ? 240 : 90;
  // With the dock fixed at 4–5, a retry that came out too easy deals smaller
  // colonies (within 10–60) in longer out-of-order runs; one too hard, shorter runs.
  const r0 = recipe(d, size);
  const r = { ...r0, lean: Math.max(0.7, Math.min(2.6, r0.lean - 0.12 * room)), run: Math.max(1, r0.run * (1 - 0.5 * room)), holdRate: Math.min(1, Math.max(0, r0.holdRate - 0.1 * room)) };
  const seed0 = (parseInt(print(level), 36) % 1e6) + DIFFICULTIES.findIndex((x) => x.id === d) * 104729 + again * 1299709;
  const rand = rng(seed0);
  const rate = (text: string, games: number) => {
    let casual = 0, careful = 0;
    for (let n = 0; n < games; n++) {
      if (tryOut(level, text, "casual", rand)) casual++;
      if (tryOut(level, text, "careful", rand)) careful++;
    }
    return { casual: casual / games, careful: careful / games };
  };
  // A puzzle none of them ever won is solvable on paper, but no fun.
  const missBy = (x: { casual: number; careful: number }) => Math.abs(x.casual - r.casual) + 1.5 * Math.abs(x.careful - r.careful) + (x.careful === 0 ? 0.4 : 0);

  interface Try { moves: Move[]; cols: number[]; slots: number; seed: number; text: string; taps: number[]; miss: number }
  const build = (moves: Move[], cols: number[], slots: number, seed: number, games: number): Try | null => {
    const text = deal(moves, cols, r, slots, seed);
    const taps = solutionTaps(moves, text, level);
    return taps && { moves, cols, slots, seed, text, taps, miss: missBy(rate(text, games)) };
  };

  // Several different solutions, dealt at random; then take the best few and
  // keep moving runs of tiles between columns while that gets closer.
  const pool: Try[] = [];
  for (let k = 0; pool.length < starts && k < starts * 12; k++) {
    const slots = Math.max(DOCK[0], Math.min(DOCK[1], r.slots[k % r.slots.length] + room));
    const moves = solve(level, r, slots, rand);
    if (!moves) continue;
    const t = build(moves, spread(moves.length, Math.max(1, r.run * (0.6 + rand() * 3)), rand), slots, seed0 + k * 17, 14);
    if (t) pool.push(t);
  }
  pool.sort((a, b) => a.miss - b.miss);
  // It must also work with real, walking ants, whose timing differs a little.
  // That's slow, so only finalists are replayed, stepping back through a
  // climb's earlier versions until one works.
  const works = (t: Try) => replay(level, t.text, t.taps);
  const done: Try[] = [];
  for (let best of pool.slice(0, 3)) {
    const trail = [best];
    for (let n = 0; n < steps / 3 && best.miss > 0.08; n++) {
      const cols = best.cols.slice();
      for (let k = 0; k < 2; k++) {
        const from = Math.floor(rand() * cols.length), len = 1 + Math.floor(rand() * 7), to = Math.floor(rand() * COLUMNS);
        for (let m = from; m < Math.min(cols.length, from + len); m++) cols[m] = to;
      }
      const tall = [0, 1, 2, 3].map((c) => cols.filter((x) => x === c).length);
      if (Math.max(...tall) > cols.length / COLUMNS + 6 || Math.min(...tall) < 3) continue;
      const t = build(best.moves, cols, best.slots, best.seed, 16);
      if (t && t.miss <= best.miss) trail.push((best = t));
    }
    const good = trail.reverse().slice(0, 12).find(works);
    if (!good) continue;
    done.push(good);
    if (good.miss <= 0.08) break;
  }
  // Rate the finalists again, properly: the climb favours lucky scores.
  const final = [...done, ...pool].map((t, k) => ({ t, x: k < done.length ? rate(t.text, 60) : null })).map(({ t, x }) => ({ t, x, miss: x ? missBy(x) : 9 + t.miss })).sort((a, b) => a.miss - b.miss);
  if (!final.length) return null;
  // (The climbs are checked already; the pool isn't.)
  const pick = final.find(({ t }) => done.includes(t) || works(t));
  if (!pick) return null;
  const { t, x } = pick;
  const x1 = x ?? rate(t.text, 60);
  return { text: t.text, ...x1, miss: missBy(x1), colonies: t.moves.length };
}

/** Fingerprint of a picture, to notice when its puzzles are out of date. */
export function print(level: number): string {
  const p = pictureFor(level);
  let h = 0;
  for (const c of p.cells) h = (Math.imul(h, 31) + c + 2) | 0;
  return (h >>> 0).toString(36);
}
