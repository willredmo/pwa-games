// Headless balance check. A bot aims each shot by trying a dozen angles on a
// rebuilt copy of the board and keeping the one that does the most damage (a
// decent player; a real one needs about one shot more).
//
//   pnpm calibrate [depth] [balls]        every design at one depth, shots to clear
//                                         (balls defaults to 10 + 2.25 × depth)
//   pnpm calibrate --run [crease] [runs]  whole runs through run.ts; win rate,
//                                         acts reached, shots per stage per act
//   add --trials N to change the number of aims tried per shot (default 12)
//   add --env sea|sky to play another world; add --daily [YYYY-MM-DD] to play that day's Daily Fold every run (today by
//   default); each run shifts its aims a little so the runs differ
//
// Targets (GAME_DESIGN.md §4.4): fights 3–4 shots, elites 4–5, bosses 4–6.
import { DESIGNS, BOSS_DESIGNS } from "../src/game/designs";
import { BASE_KINDS, type Pool } from "../src/game/content";
import { BOSSES } from "../src/game/boss";
import {
  type RunState, type StageInfo, type StageKind, buildStage, buyShop, canMend, chooseEvent, chooseNode, gain, leaveNode, newRun,
  reachable, rest, saveProgress, shotDone, takeReward, upgradable, volley,
} from "../src/game/run";
import { eventById } from "../src/game/events";
import { dailySeed, today } from "../src/game/meta";

const POOL: Pool = { kinds: BASE_KINDS, packs: ["base"] };
const args = process.argv.slice(2);
const flag = (name: string) => { const i = args.indexOf(name); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const TRIALS = Number(flag("--trials") ?? 12);
let ENV = "house";
const envAt = args.indexOf("--env");
if (envAt >= 0) { ENV = args[envAt + 1]; args.splice(envAt, 2); }
const dailyAt = args.indexOf("--daily");
let DAILY: string | null = null;
if (dailyAt >= 0) { const v = args[dailyAt + 1]; DAILY = v && /^\d{4}-\d\d-\d\d$/.test(v) ? v : today(); args.splice(dailyAt, v === DAILY ? 2 : 1); }
const runMode = args[0] === "--run";
if (runMode) args.shift();

let shift = 0;
const baseAngles = () => Array.from({ length: TRIALS }, (_, i) => -Math.PI + 0.15 + (TRIALS === 1 ? 0.5 : i / (TRIALS - 1)) * (Math.PI - 0.3) + shift);
let ANGLES = baseAngles();

function settle(info: StageInfo): void {
  let n = 0;
  while (info.sim.busy && n++ < 5000) info.sim.update(0.1, 16);
}
/** Health still standing (walls excluded). */
const standing = (info: StageInfo) => info.sim.bricks.reduce((s, b) => s + (b.alive && b.type !== "wall" && b.hp !== Infinity ? b.hp : 0), 0);

/**
 * Plays one shot of the current stage. The board is rebuilt from saved
 * progress for every trial; buildStage seeds from shotsUsed, so the best
 * trial is exactly the shot the player would get, and it is kept.
 */
function playShot(run: RunState): ReturnType<typeof shotDone> {
  const st = run.stage!;
  if (!st.bricks) saveProgress(run, buildStage(run).sim); // fresh build has side effects (ink/glue counters); do it once
  const v = volley(run);
  let best: StageInfo | null = null, bestScore = -Infinity;
  for (const a of ANGLES) {
    const info = buildStage(run);
    const before = standing(info);
    info.sim.fire(a, v);
    settle(info);
    const score = (info.sim.cleared ? 1e9 : 0) + before - standing(info) + info.sim.stats.plus * 0.01;
    if (score > bestScore) { bestScore = score; best = info; }
  }
  st.shotsUsed++;
  return shotDone(run, best!);
}

// ---------- per-design mode ----------

function perDesign(): void {
  const depth = Number(args[0] ?? 0);
  const balls = Number(args[1] ?? Math.round(10 + 2.25 * depth));
  const rows: string[] = [];
  const list: [typeof DESIGNS[number], StageKind][] = [...DESIGNS.map((d) => [d, "fight"] as [typeof d, StageKind]), ...BOSS_DESIGNS.map((d) => [d, "boss"] as [typeof d, StageKind])];
  const all: Record<string, number[]> = {};
  for (const [d, kind] of list) {
    const run = newRun({ seed: 42, pool: POOL });
    run.loadout.basic = balls;
    chooseNode(run, reachable(run)[0]);
    run.act = 1 + Math.floor(depth / 7);
    run.map[run.at!].row = depth % 7;
    const st = run.stage!;
    st.design = d.id;
    st.mirror = false;
    st.mods = [];
    st.kind = kind;
    if (kind === "boss") st.boss = BOSSES.find((b) => b.design === d.id)?.id;
    let shots = 0, total = 0;
    st.extra = 100; // a pure "shots to clear" count: never fail the stage
    while (run.phase === "stage" && shots < 30) {
      playShot(run);
      if (!total) total = st.total;
      shots++;
    }
    (all[kind] ??= []).push(shots);
    rows.push(`${d.id.padEnd(12)} act ${d.act}  ${kind.padEnd(5)}  hp ${String(total).padStart(5)}  shots ${shots}${shots >= 30 ? "+" : ""}`);
  }
  console.log(`depth ${depth} (act ${1 + Math.floor(depth / 7)}, row ${depth % 7}), ${balls} basic balls, best of ${TRIALS} aims`);
  console.log(rows.join("\n"));
  for (const [k, a] of Object.entries(all)) console.log(`${k}: mean ${(a.reduce((s, n) => s + n, 0) / a.length).toFixed(2)} shots over ${a.length} designs`);
}

// ---------- run mode ----------

interface Tally { stages: number; shots: number; fails: number }
function runs(): void {
  const crease = Number(args[0] ?? 0);
  const n = Number(args[1] ?? 20);
  const t0 = Date.now();
  let wins = 0, actSum = 0, stageSum = 0, shotSum = 0, deathAt: Record<string, number> = {};
  const tally: Record<string, Tally> = {};
  const add = (key: string, f: (t: Tally) => void) => f((tally[key] ??= { stages: 0, shots: 0, fails: 0 }));
  const ballsAt: Record<number, number[]> = {};

  for (let i = 0; i < n; i++) {
    if (DAILY) { shift = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.017; ANGLES = baseAngles(); }
    const run = DAILY ? newRun({ seed: dailySeed(DAILY), crease: 0, fold: "classic", daily: DAILY, pool: POOL }) : newRun({ seed: 1000 + i * 7919, crease, env: ENV, pool: POOL });
    let shots = 0, guard = 0;
    while (run.phase !== "over" && run.phase !== "victory" && guard++ < 3000) {
      switch (run.phase) {
        case "map": {
          const ids = reachable(run);
          const pick = ids.find((id) => run.map[id].type === "fight" || run.map[id].type === "elite") ?? ids[0];
          chooseNode(run, pick);
          if (run.stage) (ballsAt[run.act] ??= []).push(volley(run).length);
          break;
        }
        case "stage": {
          const st = run.stage!, kind = st.kind, act = run.act, key = `${act}:${kind}`;
          const res = playShot(run);
          shots++;
          add(key, (t) => t.shots++);
          if (res.outcome === "cleared" || res.outcome === "phase" || res.outcome === "race") add(key, (t) => t.stages++);
          if (res.outcome === "failed" || res.outcome === "over") add(key, (t) => t.fails++);
          if (res.outcome === "over") deathAt[key] = (deathAt[key] ?? 0) + 1;
          break;
        }
        case "reward": takeReward(run, run.rewards.length ? 0 : null); break;
        case "treasure": if (run.rewards[0]) gain(run, run.rewards[0]); run.rewards = []; leaveNode(run); break;
        case "shop": { const j = run.shop.findIndex((s) => !s.sold && s.price <= run.coins); if (j >= 0) buyShop(run, j); leaveNode(run); break; }
        case "rest": { const up = upgradable(run); if (up.length) rest(run, "upgrade", up[0]); else rest(run, canMend(run) ? "mend" : "shot"); break; }
        case "event": {
          const e = eventById(run.event!.id);
          const j = e.choices.findIndex((c) => !c.can || c.can(run));
          chooseEvent(run, j);
          leaveNode(run);
          break;
        }
      }
    }
    if (run.phase === "victory") wins++;
    actSum += run.phase === "victory" ? 4 : run.act;
    stageSum += run.stats.stages;
    shotSum += shots;
  }

  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`${DAILY ? `daily fold ${DAILY} (seed ${dailySeed(DAILY)})` : `${ENV}, crease ${crease}`}, ${n} runs, best of ${TRIALS} aims (${secs}s)`);
  console.log(`win rate ${((100 * wins) / n).toFixed(0)}%  avg act reached ${(actSum / n).toFixed(2)} (4 = The Folding)  avg stages ${(stageSum / n).toFixed(1)}  avg run ${(shotSum / n).toFixed(0)} shots`);
  console.log(`\nact  kind    stages  shots/stage  hearts lost  run ended here   (target: fight 3–4, elite 4–5, boss 4–6)`);
  const order: StageKind[] = ["fight", "elite", "boss", "final", "race"];
  for (const act of [1, 2, 3, 4]) for (const k of order) {
    const t = tally[`${act}:${k}`];
    if (!t) continue;
    const per = t.stages ? (t.shots / t.stages).toFixed(2) : "-";
    console.log(`${String(act).padEnd(4)} ${k.padEnd(7)} ${String(t.stages).padStart(6)}  ${per.padStart(11)}  ${String(t.fails).padStart(11)}  ${String(deathAt[`${act}:${k}`] ?? 0).padStart(15)}`);
  }
  console.log(`\nvolley size entering stages: ` + Object.entries(ballsAt).map(([a, v]) => `act ${a} ${Math.min(...v)}→${Math.max(...v)} (avg ${(v.reduce((s, x) => s + x, 0) / v.length).toFixed(0)})`).join(", "));
}

if (runMode) runs();
else perDesign();
