// Plays daily challenges, CPU against CPU. Usage:
//   pnpm daily [days] [--tries=3] [--bot=normal|hard] [--from=2026-12-21]
// Each day is played `tries` times by the bot (shop draws differ), taking the
// two upgrades its own scores like best. Prints the win share, health left and
// rounds per difficulty and per opponent. Real players beat the Hard CPU most
// of the time, so a Hard bot's numbers are a floor for a good player.
import { getAugment } from "../src/game/augments";
import { CH_PICKS, dailyChallenge, pastDays, startChallenge, type ChallengeLevel } from "../src/game/challenge";
import { aiAugmentScore, type Difficulty } from "../src/game/match";
import { playMatch } from "./playMatch";

const args = process.argv.slice(2);
const flag = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.split("=")[1];
const N = Number(args.find((a) => /^\d+$/.test(a)) ?? 90);
const tries = Number(flag("tries") ?? 3);
const bot = (flag("bot") ?? "hard") as Difficulty;
const days = pastDays(flag("from") ?? "2026-12-21", N);

type Tally = { n: number; won: number; hp: number[]; rounds: number[]; foeLeft: number[] };
const blank = (): Tally => ({ n: 0, won: 0, hp: [], rounds: [], foeLeft: [] });
const byLevel = new Map<ChallengeLevel, Tally>();
const byFoe = new Map<string, Tally>();
const dayWins: Record<ChallengeLevel, number[]> = { easy: [], medium: [], hard: [] };
const t0 = Date.now();
let built = 0;
for (const day of days) {
  const b0 = Date.now();
  const ch = dailyChallenge(day);
  built += Date.now() - b0;
  const picks = ch.upgrades
    .map((id) => getAugment(id)!)
    .sort((a, b) => aiAugmentScore(b, [], ch.hp, ch.hp) - aiAugmentScore(a, [], ch.hp, ch.hp))
    .slice(0, CH_PICKS)
    .map((a) => a.id);
  let w = 0;
  for (let i = 0; i < tries; i++) {
    const end = playMatch(startChallenge(ch, picks), bot);
    if (!byLevel.has(ch.difficulty)) byLevel.set(ch.difficulty, blank());
    if (!byFoe.has(ch.foe)) byFoe.set(ch.foe, blank());
    for (const t of [byLevel.get(ch.difficulty)!, byFoe.get(ch.foe)!]) {
      t.n++;
      t.rounds.push(end.rounds);
      if (end.won) {
        t.won++;
        t.hp.push(end.hp);
      } else t.foeLeft.push(end.board.hp.enemy);
    }
    if (end.won) w++;
  }
  dayWins[ch.difficulty].push(w / tries);
}
const med = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
const line = (name: string, t: Tally) =>
  `  ${name.padEnd(11)} ${String(t.n).padStart(4)} fights  won ${((100 * t.won) / Math.max(1, t.n)).toFixed(0).padStart(3)}%  ♥ left ${med(t.hp)}  foe ♥ on a loss ${med(t.foeLeft)}  rounds ${med(t.rounds)}`;
console.log(`${N} days × ${tries}, ${bot} bot (${Date.now() - t0} ms; building ${(built / N).toFixed(1)} ms a day)`);
for (const l of ["easy", "medium", "hard"] as const) {
  const t = byLevel.get(l);
  if (t) console.log(`${line(l, t)}  days never won ${dayWins[l].filter((x) => x === 0).length}/${dayWins[l].length}`);
}
for (const [k, t] of [...byFoe].sort()) console.log(line(k, t));
