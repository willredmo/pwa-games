// Headless balance check: plays each design at floor 1 with the starting
// volley, choosing the best of a dozen aims per shot (a decent player), and
// reports shots to clear. Run: pnpm calibrate
import { DESIGNS } from "../src/game/stages";
import { newRun, buildStage, volley, stageTotal } from "../src/game/run";

const floor = Number(process.argv[2] ?? 1);
const balls = Number(process.argv[3] ?? 10);
const rows: string[] = [];
for (const d of DESIGNS) {
  const run = newRun(42);
  run.floor = floor;
  run.loadout.basic = balls;
  run.plan = [{ kind: "fight", design: d.id, mirror: false }];
  run.stage = 0;
  let shots = 0;
  const { sim } = buildStage(run);
  const v = volley(run.loadout, run.order);
  while (!sim.cleared && shots < 20) {
    // try candidate angles on clones of the hp state, keep the best
    const hp0 = sim.bricks.map((b) => [b.hp, b.alive] as const), lx = sim.launcherX;
    let best = -1, bestA = -Math.PI / 2;
    for (let i = 0; i < 12; i++) {
      const a = -Math.PI + 0.15 + (i / 11) * (Math.PI - 0.3);
      sim.fire(a, v);
      while (sim.phase === "fire") sim.update(0.05, 4);
      const dmg = sim.bricks.reduce((s, b, k) => s + (b.type === "wall" ? 0 : hp0[k][0] - (b.alive ? b.hp : 0)), 0);
      if (dmg > best) { best = dmg; bestA = a; }
      sim.bricks.forEach((b, k) => { b.hp = hp0[k][0]; b.alive = hp0[k][1]; });
      sim.launcherX = lx;
      sim.events = [];
    }
    sim.fire(bestA, v);
    while (sim.phase === "fire") sim.update(0.05, 4);
    sim.events = [];
    shots++;
  }
  rows.push(`${d.id.padEnd(12)} tier ${d.tier}  hp ${Math.round(stageTotal(floor, 0, "fight") * (d.hp ?? 1))}  shots ${shots}`);
}
console.log(`floor ${floor}, ${balls} basic balls`);
console.log(rows.join("\n"));
