// Logic tests for the DOM-free game code (src/game). Bundled with esbuild and
// run by node's built-in test runner. Run: pnpm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { type Vec, circlePoly, closestOnPoly, inPoly, rectPts } from "../src/game/geom";
import { type Brick, Sim, buildVolley, makeBrick, placeDrift } from "../src/game/engine";
import { BASE_KINDS, KIND_ORDER, emptyLoadout, type Perks, type Pool } from "../src/game/content";
import {
  type RunState, ROWS, buildStage, chooseNode, chooseEvent, leaveNode, newRun, reachable, saveProgress, shotDone, shotsFor, volley,
} from "../src/game/run";
import { ROWS as E_ROWS, buildEndless, endTurn, newEndless } from "../src/game/endless";
import { EVENTS } from "../src/game/events";
import { ENVS, INTENTS, type IntentId, applyIntent, guardFor } from "../src/game/boss";
import { dailyDifficulty, dailyPlan, stageCount } from "../src/game/daily";

const POOL: Pool = { kinds: BASE_KINDS, packs: ["base"] };
const UP = -Math.PI / 2;

// ---------- helpers ----------

function sim(perks: Perks = {}, seed = 1, extra: Partial<ConstructorParameters<typeof Sim>[0]> = {}): Sim {
  return new Sim({ perks, seed, tntDmg: 10, bombDmg: 5, emberDmg: 2, ...extra });
}
function brick(s: Sim, pts: Vec[], hp: number, type?: Brick["type"]): Brick {
  const b = makeBrick(s.bricks.length, pts, hp, "#000", type);
  s.bricks.push(b);
  s.markDirty();
  return b;
}
/** Steps a fired shot to the end; returns the number of update calls (each ≤ 384 steps). */
function settle(s: Sim, max = 2000): number {
  let n = 0;
  while (s.busy && n < max) { s.update(0.1, 16); n++; }
  return n;
}
function shoot(s: Sim, angle: number, v: Parameters<Sim["fire"]>[1]): number {
  s.fire(angle, v);
  return settle(s);
}

// ---------- geometry ----------

test("geom: inPoly", () => {
  const sq = rectPts(0, 0, 10, 10);
  assert.equal(inPoly(5, 5, sq), true);
  assert.equal(inPoly(15, 5, sq), false);
  assert.equal(inPoly(-1, -1, sq), false);
  const tri: Vec[] = [[0, 0], [10, 0], [0, 10]];
  assert.equal(inPoly(2, 2, tri), true);
  assert.equal(inPoly(8, 8, tri), false);
});

test("geom: closestOnPoly", () => {
  const sq = rectPts(0, 0, 10, 10);
  const a = closestOnPoly(5, -3, sq);
  assert.ok(Math.abs(a.cx - 5) < 1e-9 && Math.abs(a.cy) < 1e-9);
  assert.ok(Math.abs(a.d2 - 9) < 1e-9);
  const c = closestOnPoly(13, 14, sq); // nearest is the corner
  assert.ok(Math.abs(c.cx - 10) < 1e-9 && Math.abs(c.cy - 10) < 1e-9);
  assert.ok(Math.abs(c.d2 - 25) < 1e-9);
  const inside = closestOnPoly(5, 2, sq);
  assert.ok(Math.abs(inside.d2 - 4) < 1e-9);
});

test("geom: circlePoly normals and depth", () => {
  const sq = rectPts(0, 0, 10, 10);
  assert.equal(circlePoly(5, -6, 5, sq), null);
  const below = circlePoly(5, 13, 5, sq)!; // touching the bottom edge from below
  assert.ok(below);
  assert.ok(Math.abs(below.nx) < 1e-9 && Math.abs(below.ny - 1) < 1e-9);
  assert.ok(Math.abs(below.depth - 2) < 1e-9);
  const left = circlePoly(-2, 5, 3, sq)!;
  assert.ok(Math.abs(left.nx + 1) < 1e-9 && Math.abs(left.depth - 1) < 1e-9);
  // centre inside: pushed out through the nearest edge (top, 2 away)
  const inside = circlePoly(5, 2, 3, sq)!;
  assert.ok(Math.abs(inside.ny + 1) < 1e-9 && Math.abs(inside.depth - 5) < 1e-9);
});

// ---------- engine ----------

test("engine: a ball fired straight up damages the brick above", () => {
  const s = sim();
  const b = brick(s, rectPts(160, 200, 50, 20), 10);
  shoot(s, UP, ["basic"]);
  assert.equal(s.busy, false);
  assert.ok(b.hp < 10, `hp ${b.hp}`);
  assert.ok(s.events.some((e) => e.t === "hit"));
});

test("engine: a shot always ends", () => {
  // a box of walls round the launcher column makes long rallies; late gravity must still end it
  const s = sim({}, 7);
  brick(s, rectPts(0, 0, 369, 8), Infinity, "wall");
  for (let i = 0; i < 6; i++) brick(s, rectPts(30 + i * 55, 120 + (i % 2) * 40, 40, 14), 1e6);
  s.fire(-1.2, Array(40).fill("basic"));
  const n = settle(s, 400);
  assert.equal(s.busy, false, `still busy after ${n} updates`);
  assert.ok(s.resolveTime < 40, `resolve ${s.resolveTime}s`);
});

test("engine: determinism (same seed, same result)", () => {
  const make = () => {
    const s = sim({ crit: 2, chain: 1 }, 1234);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) brick(s, rectPts(20 + c * 56, 60 + r * 30, 50, 24), 6, r === 1 && c === 2 ? "tnt" : undefined);
    shoot(s, -1.1, buildVolley({ ...emptyLoadout(), basic: 10, split: 2, bomb: 1 }, KIND_ORDER, {}));
    return { hp: s.bricks.map((b) => b.hp), x: s.launcherX, t: s.resolveTime };
  };
  assert.deepEqual(make(), make());
});

test("damage queue: TNT damages neighbours", () => {
  const s = sim({}, 1, { tntDmg: 7 });
  const t = brick(s, rectPts(100, 100, 20, 20), 1, "tnt");
  const near = brick(s, rectPts(125, 100, 20, 20), 20);
  const far = brick(s, rectPts(300, 400, 20, 20), 20);
  s.damage(t, 1, 110, 110);
  assert.equal(t.alive, false);
  assert.equal(near.hp, 13);
  assert.equal(far.hp, 20);
  assert.ok(s.events.some((e) => e.t === "boom"));
});

test("damage queue: TNT chain reaction", () => {
  const s = sim({}, 1, { tntDmg: 5 });
  const a = brick(s, rectPts(20, 100, 20, 20), 1, "tnt");
  const b = brick(s, rectPts(70, 100, 20, 20), 3, "tnt"); // within a's blast
  const c = brick(s, rectPts(120, 100, 20, 20), 9); // only within b's blast
  s.damage(a, 1, 30, 110);
  assert.equal(b.alive, false);
  assert.equal(c.hp, 4);
  assert.equal(s.events.filter((e) => e.t === "boom").length, 2);
  assert.equal(s.stats.broken, 2);
});

test("damage queue: Chain Reaction perk hits touching bricks", () => {
  const s = sim({ chain: 1 });
  const a = brick(s, rectPts(100, 100, 20, 20), 1);
  const b = brick(s, rectPts(120, 100, 20, 20), 10); // shares an edge
  const c = brick(s, rectPts(200, 100, 20, 20), 10);
  s.damage(a, 1, 110, 110);
  assert.equal(b.hp, 8);
  assert.equal(c.hp, 10);
});

test("engine: walls never break", () => {
  const s = sim({ chain: 2 }, 1, { tntDmg: 1e9 });
  const w = brick(s, rectPts(160, 200, 50, 20), Infinity, "wall");
  s.damage(w, 1e9, 0, 0);
  assert.equal(w.alive, true);
  const t = brick(s, rectPts(160, 225, 50, 20), 1, "tnt");
  s.damage(t, 1, 0, 0);
  s.boom(185, 210, 100, 1e9);
  shoot(s, UP, Array(10).fill("heavy"));
  assert.equal(w.alive, true);
  assert.equal(w.hp, Infinity);
  assert.equal(s.cleared, true, "a board of only walls counts as cleared");
});

test("engine: foil blocks hits from its shielded side", () => {
  const s = sim();
  const f = brick(s, rectPts(160, 200, 50, 20), 10, "foil");
  f.shield = [0, 1]; // shiny side faces the floor
  shoot(s, UP, ["basic", "basic", "basic"]);
  assert.equal(f.hp, 10);
  assert.ok(s.events.some((e) => e.t === "hit" && e.blocked));
  // the other sides take damage
  const sh = (s as unknown as { shielded(b: Brick, nx: number, ny: number): boolean }).shielded.bind(s);
  assert.equal(sh(f, 0, 1), true);
  assert.equal(sh(f, 0, -1), false);
  assert.equal(sh(f, 1, 0), false);
  // from above: a ball that comes down onto it
  const s2 = sim();
  const g = brick(s2, rectPts(160, 300, 50, 20), 10, "foil");
  g.shield = [0, 1];
  s2.launcherX = 30;
  shoot(s2, -1.25, ["basic"]); // up the left side, off the ceiling, down onto the foil
  const fromTop = s2.events.some((e) => e.t === "hit" && !e.blocked && e.b === g);
  if (fromTop) assert.ok(g.hp < 10);
});

test("buildVolley: order, Echo, Golden Ratio, Fold in Half", () => {
  const lo = { ...emptyLoadout(), basic: 2, heavy: 1, echo: 1 };
  assert.deepEqual(buildVolley(lo, KIND_ORDER, {}), ["basic", "basic", "heavy", "heavy"]);
  assert.deepEqual(buildVolley(lo, KIND_ORDER, {}, ["echo"]), ["basic", "basic", "heavy", "heavy", "heavy"]);
  assert.deepEqual(buildVolley(lo, KIND_ORDER, { echoChamber: 1 }), ["basic", "basic", "heavy", "heavy", "heavy"]);
  // echo first copies a basic
  assert.deepEqual(buildVolley({ ...emptyLoadout(), echo: 1 }, ["echo", ...KIND_ORDER.filter((k) => k !== "echo")], {}), ["basic"]);
  const gr = buildVolley({ ...emptyLoadout(), basic: 17 }, KIND_ORDER, { goldenRatio: 1 });
  assert.equal(gr.length, 17);
  gr.forEach((k, i) => assert.equal(k, i % 8 === 7 ? "heavy" : "basic", `ball ${i}`));
  const fh = buildVolley({ ...emptyLoadout(), basic: 2, split: 1 }, KIND_ORDER, { foldHalf: 1 });
  assert.deepEqual(fh, ["basic", "basic", "split", "basic", "basic", "split"]);
  assert.deepEqual(buildVolley({ ...emptyLoadout(), basic: 1 }, KIND_ORDER, {}, [], { heavy: 2 }), ["basic", "heavy", "heavy"]);
});

// ---------- run ----------

function checkMap(run: RunState, act: number) {
  const m = run.map;
  const rows = Array.from({ length: ROWS }, (_, r) => m.filter((n) => n.row === r));
  assert.equal(Math.max(...m.map((n) => n.row)) + 1, 7, `act ${act}: 7 rows`);
  assert.equal(rows[0].length, 3, `act ${act}: row 0 has 3 nodes`);
  assert.ok(rows[0].every((n) => n.type === "fight"), `act ${act}: row 0 all fights`);
  assert.equal(rows[6].length, 1);
  assert.equal(rows[6][0].type, "boss");
  m.forEach((n, i) => assert.equal(n.id, i));
  for (const n of m) {
    if (n.type === "boss") { assert.equal(n.next.length, 0); continue; }
    assert.ok(n.next.length > 0, `act ${act}: node ${n.id} (${n.type}, row ${n.row}) has a next`);
    for (const j of n.next) assert.equal(m[j].row, n.row + 1);
    if (n.type === "fight" || n.type === "elite") assert.ok(n.design, `node ${n.id} has a design`);
  }
  const seen = new Set(rows[0].map((n) => n.id));
  for (const n of m) if (seen.has(n.id)) n.next.forEach((j) => seen.add(j));
  for (const n of m) assert.ok(seen.has(n.id), `act ${act}: node ${n.id} reachable`);
}

test("run: newRun makes 3 acts of 7-row maps, then the final", () => {
  for (const seed of [1, 2, 3, 42, 999, 123456]) {
    const run = newRun({ seed, pool: POOL });
    assert.equal(run.hearts, 3);
    assert.equal(run.loadout.basic, 10);
    for (let act = 1; act <= 3; act++) {
      assert.equal(run.act, act);
      checkMap(run, act);
      run.at = run.map.find((n) => n.type === "boss")!.id;
      leaveNode(run);
    }
    assert.equal(run.act, 4);
    assert.equal(run.map.length, 1);
    assert.equal(run.map[0].type, "final");
  }
});

test("run: chooseNode → buildStage builds a sim with bricks", () => {
  const run = newRun({ seed: 5, pool: POOL });
  const ids = reachable(run);
  assert.equal(ids.length, 3);
  chooseNode(run, ids[0]);
  assert.equal(run.phase, "stage");
  const info = buildStage(run);
  assert.ok(info.sim.bricks.length > 0);
  assert.ok(info.total > 0);
  assert.ok(info.sim.bricks.some((b) => b.alive && b.type !== "wall"));
  assert.equal(shotsFor(run), 5);
  assert.deepEqual(reachable(run), [], "nothing reachable mid-stage");
});

test("run: saveProgress + buildStage restore the same board", () => {
  const run = newRun({ seed: 6, pool: POOL });
  chooseNode(run, reachable(run)[1]);
  const info = buildStage(run);
  info.sim.fire(-1.3, volley(run));
  run.stage!.shotsUsed++;
  settle(info.sim);
  const res = shotDone(run, info);
  assert.equal(res.outcome, "continue");
  const hp = info.sim.bricks.map((b) => [b.hp, b.alive]);
  const again = buildStage(run);
  assert.deepEqual(again.sim.bricks.map((b) => [b.hp, b.alive]), hp);
  assert.equal(again.sim.launcherX, info.sim.launcherX);
  assert.equal(again.total, info.total);
});

test("run: out of shots costs a heart and gives 2 more shots, damage stays", () => {
  const run = newRun({ seed: 8, pool: POOL });
  chooseNode(run, reachable(run)[0]);
  const info = buildStage(run);
  const st = run.stage!;
  const shots = shotsFor(run);
  st.shotsUsed = shots;
  const b = info.sim.bricks.find((x) => x.alive && x.type !== "wall" && x.hp > 1)!;
  b.hp -= 1;
  const res = shotDone(run, info);
  assert.equal(res.outcome, "failed");
  assert.equal(run.hearts, 2);
  assert.equal(st.extra, 2);
  assert.equal(shotsFor(run), shots + 2);
  assert.equal(run.phase, "stage");
  const again = buildStage(run);
  assert.equal(again.sim.bricks[b.id].hp, b.hp, "damage kept");
  // last heart ends the run
  run.hearts = 1;
  st.shotsUsed = shotsFor(run);
  assert.equal(shotDone(run, buildStage(run)).outcome, "over");
  assert.equal(run.phase, "over");
});

test("run: clearing a fight gives rewards, taking one returns to the map", () => {
  const run = newRun({ seed: 9, pool: POOL });
  chooseNode(run, reachable(run)[0]);
  const info = buildStage(run);
  run.stage!.shotsUsed = 1;
  for (const b of info.sim.bricks) if (b.type !== "wall") b.alive = false;
  const res = shotDone(run, info);
  assert.equal(res.outcome, "cleared");
  assert.equal(run.phase, "reward");
  assert.ok(run.rewards.length > 0);
  assert.ok(run.coins > 0);
  leaveNode(run);
  assert.equal(run.phase, "map");
  assert.ok(reachable(run).length > 0);
});

// ---------- endless ----------

test("endless: rows drop each turn and the game ends at the bottom", () => {
  const s = newEndless(POOL, "classic", 77);
  assert.ok(s.bricks.length > 0);
  assert.ok(s.bricks.every((b) => b.row === 0));
  let turns = 0, over = false;
  while (!over && turns < 50) {
    const sim = buildEndless(s);
    const maxBefore = Math.max(...s.bricks.map((b) => b.row));
    const r = endTurn(s, sim, false);
    turns++;
    over = r.gameOver;
    if (!over) assert.equal(Math.max(...s.bricks.filter((b) => b.row > 0).map((b) => b.row)), maxBefore + 1);
  }
  assert.equal(over, true);
  assert.equal(s.over, true);
  assert.equal(turns, E_ROWS - 1);
});

test("endless: a shot that clears a row keeps the game going", () => {
  const s = newEndless(POOL, "classic", 3);
  const sim = buildEndless(s);
  sim.fire(UP, ["basic"]);
  settle(sim);
  const r = endTurn(s, sim, true);
  assert.equal(r.gameOver, false);
  assert.equal(s.turn, 2);
});

// ---------- events ----------

test("events: every choice applies without throwing on a fresh run", () => {
  for (const e of EVENTS) {
    e.choices.forEach((c, i) => {
      const run = newRun({ seed: 11, pool: POOL });
      run.coins = 50;
      run.hearts = 2;
      run.perks = { thrift: 1, crit: 1, salvage: 1 };
      run.loadout.heavy = 1;
      run.phase = "event";
      run.event = { id: e.id, result: null };
      const allowed = !c.can || c.can(run);
      assert.doesNotThrow(() => chooseEvent(run, i), `${e.id} / ${c.label}`);
      if (allowed) assert.equal(typeof run.event!.result, "string", `${e.id} / ${c.label} gives a result`);
      assert.doesNotThrow(() => leaveNode(run));
      if ((run.phase as string) === "stage") assert.ok(buildStage(run).sim.bricks.length > 0, "race stage builds");
      assert.ok(run.hearts >= 1);
    });
  }
});

// ---------- bosses ----------

test("bosses: every intent applies on every boss design, in every world", () => {
  const run = newRun({ seed: 13, pool: POOL });
  run.at = run.map.find((n) => n.row === ROWS - 2)!.id;
  const bossNode = run.map.find((n) => n.type === "boss")!;
  run.map[run.at].next = [bossNode.id];
  chooseNode(run, bossNode.id);
  const base = run.stage!;
  assert.equal(base.kind, "boss");
  for (const def of ENVS.flatMap((e) => [...e.bosses, ...e.final])) {
    for (const id of Object.keys(INTENTS) as IntentId[]) {
      run.stage = { ...base, design: def.design, boss: def.id, bricks: null, picks: null, coreIdx: -1 };
      const info = buildStage(run);
      assert.ok(info.core, `${def.id} has a core`);
      const n0 = info.sim.bricks.length;
      info.core!.hp = Math.max(1, info.core!.hp - 50);
      const hp0 = info.core!.hp;
      assert.doesNotThrow(() => applyIntent(id, { sim: info.sim, core: info.core!, crease: 0, turn: 1, seed: 5 }), `${def.id}: ${id}`);
      if (id === "heal") assert.ok(info.core!.hp > hp0);
      if ((id === "glow" || id === "dive" || id === "eclipse") && guardFor(info.sim)) assert.equal(info.core!.immune, true, `${def.id}: ${id} shields`);
      if (id === "chicks" || id === "breathe") assert.ok(info.sim.bricks.length >= n0);
      // the board still saves and rebuilds
      saveProgress(run, info.sim);
      assert.equal(buildStage(run).sim.bricks.length, info.sim.bricks.length);
    }
    // its own intents through shotDone
    run.stage = { ...base, design: def.design, boss: def.id, bricks: null, picks: null, coreIdx: -1, shotsUsed: 0, extra: 0 };
    for (let t = 0; t < def.intents.length; t++) {
      const info = buildStage(run);
      run.stage!.shotsUsed = 1;
      const res = shotDone(run, info);
      assert.equal(res.intent, def.intents[t]);
      run.stage!.shotsUsed = 0;
    }
  }
});

test("worlds: each has 3 bosses and a 3-phase final whose designs exist, and runs use them", () => {
  for (const e of ENVS) {
    assert.equal(e.bosses.length, 3);
    assert.equal(e.final.length, 3);
    const run = newRun({ seed: 3, env: e.id, pool: POOL });
    assert.equal(run.env, e.id);
    const boss = run.map.find((n) => n.type === "boss")!;
    assert.equal(boss.design, e.bosses[0].design);
  }
});

test("drift: a drifting brick moves while balls fly, never re-dirtying the grid, and saves", () => {
  const s = sim();
  const b = brick(s, rectPts(150, 200, 40, 20), 50);
  b.drift = { ax: 1, ay: 0, amp: 30, w: 2, t: 0, base: b.pts };
  placeDrift(b);
  const x0 = b.bb[0];
  s.fire(UP + 0.4, ["basic"]);
  s.update(0.3, 1);
  assert.notEqual(b.bb[0], x0, "it moved during the shot");
  assert.ok(Math.abs(b.bb[0] - 150) <= 30.001, "within its amplitude");
  settle(s);
  const run = newRun({ seed: 9, pool: POOL });
  run.tutorial = 0;
  chooseNode(run, run.map.find((n) => n.row === 0)!.id);
  run.stage!.mods = ["drift"];
  run.stage!.design = "lanterns";
  const info = buildStage(run);
  const movers = info.sim.bricks.filter((x) => x.drift).length;
  assert.ok(movers > 0, "the Drift mod makes something move");
  saveProgress(run, info.sim);
  assert.equal(buildStage(run).sim.bricks.filter((x) => x.drift).length, movers);
});

test("engine: a shot ends the moment the last brick tears", () => {
  const s = sim();
  brick(s, rectPts(170, 100, 30, 20), 1);
  s.fire(UP, Array(30).fill("basic"));
  let steps = 0;
  while (s.busy && steps++ < 2000) s.update(1 / 60, 1);
  assert.equal(s.cleared, true);
  assert.equal(s.busy, false);
  assert.equal(s.ballList().length, 0);
  assert.ok(s.stats.fired < 30, "most balls never had to fire");
});

test("daily: one line, no choices, bosses by difficulty, ends in victory after the last boss", () => {
  const seen = new Set<string>();
  for (let d = 1; d <= 28; d++) {
    const date = `2027-02-${String(d).padStart(2, "0")}`;
    const plan = dailyPlan(date);
    seen.add(dailyDifficulty(date));
    const run = newRun({ seed: 77 + d, daily: date, pool: POOL });
    assert.equal(run.phase, "stage");
    assert.equal(run.map.length, stageCount(plan));
    assert.ok(run.map.every((n, i) => i === run.map.length - 1 ? n.next.length === 0 : n.next.length === 1 && n.next[0] === i + 1));
    assert.equal(run.map.filter((n) => n.type === "boss" || n.type === "final").length, plan.bosses.length);
    assert.equal(run.env, plan.env);
  }
  assert.equal(seen.size, 3, "easy, medium and hard all turn up in a month");
});
