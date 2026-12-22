// Plays whole Gauntlet runs, CPU against CPU. Usage:
//   pnpm gauntlet [runs] [--tier=1] [--bot=normal|hard]
// Prints how many runs get through each fight, the health left, the rounds each
// takes, and how often each opponent and boss wins. Real players beat the Hard
// CPU most of the time, so a Hard bot's numbers are a floor for a good player.
import { aiCommander } from "../src/game/commanders";
import { FIGHTS, RUN_HP, choicesFor, endFight, newRun, runCommanders, spoilsFor, startFight, takeSpoils, type Gauntlet, type Tier } from "../src/game/gauntlet";
import { aiAugmentScore, type Difficulty } from "../src/game/match";
import { playMatch } from "./playMatch";

const args = process.argv.slice(2);
const flag = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.split("=")[1];
const N = Number(args.find((a) => /^\d+$/.test(a)) ?? 300);
const tier = Number(flag("tier") ?? 1) as Tier;
const bot = (flag("bot") ?? "hard") as Difficulty;

const fight = (run: Gauntlet) => playMatch(run.match!, bot);

const per = Array.from({ length: FIGHTS }, () => ({ n: 0, won: 0, hp: [] as number[], rounds: [] as number[], held: [] as number[] }));
const foes = new Map<string, [number, number]>();
const totals: number[] = [];
for (let i = 0; i < N; i++) {
  let run = newRun(tier);
  run = { ...run, commander: aiCommander(runCommanders(run)).id, stage: "choose" };
  while (run.stage !== "over") {
    const pick = choicesFor(run)[Math.random() < 0.5 ? 0 : 1];
    const at = per[run.fight];
    at.held.push(run.upgrades.length);
    run = startFight(run, pick.foe, pick.reward);
    const end = fight(run);
    at.n++;
    at.rounds.push(end.rounds);
    const f = foes.get(pick.foe.id) ?? [0, 0];
    f[1]++;
    if (end.won) {
      at.won++;
      at.hp.push(end.hp);
    } else f[0]++;
    foes.set(pick.foe.id, f);
    run = endFight(run, end);
    if (run.stage === "spoils") {
      // The CPU's own upgrade scores, as if choosing in a match.
      const best = spoilsFor(run).sort((a, b) => aiAugmentScore(b, [], run.hp, RUN_HP) - aiAugmentScore(a, [], run.hp, RUN_HP))[0];
      run = takeSpoils(run, best?.id);
    }
  }
  totals.push(run.rounds);
}
const med = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
console.log(`tier ${tier}, ${bot} bot, ${N} runs`);
per.forEach((p, i) => console.log(`  fight ${i + 1}${i === 3 || i === 7 ? "★" : " "} reached ${((100 * p.n) / N).toFixed(0).padStart(3)}%  won ${((100 * p.won) / Math.max(1, p.n)).toFixed(0).padStart(3)}%  ♥ left ${[...p.hp].sort((a, b) => a - b)[Math.floor(p.hp.length / 4)] ?? 0}-${med(p.hp)}  rounds ${med(p.rounds)}  upgrades held ${med(p.held)}`));
console.log(`  finished ${((100 * per[FIGHTS - 1].won) / N).toFixed(1)}% · a finished run's rounds ${med(totals.filter((_, i) => i >= 0).sort((a, b) => b - a).slice(0, Math.max(1, per[FIGHTS - 1].won)))}`);
console.log(`  opponents' wins: ${[...foes].sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]).map(([k, [w, n]]) => `${k} ${((100 * w) / n).toFixed(0)}%`).join(", ")}`);
