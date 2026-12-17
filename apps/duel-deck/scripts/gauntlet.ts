// Plays whole Gauntlet runs, CPU against CPU. Usage:
//   pnpm gauntlet [runs] [--tier=1] [--bot=normal|hard]
// Prints how many runs get through each fight, the health left, the rounds each
// takes, and how often each opponent and boss wins. Real players beat the Hard
// CPU most of the time, so a Hard bot's numbers are a floor for a good player.
import { cloneBoard, sideUnits } from "../src/engine/board";
import { resolveRound } from "../src/engine/combat";
import { UNITS } from "../src/engine/units";
import type { Side } from "../src/engine/types";
import { rollRarity, type AugmentState } from "../src/game/augments";
import { aiCommander } from "../src/game/commanders";
import { earnRound } from "../src/game/economy";
import { aiEvent, dealEvent, isEventRound, takeEvent } from "../src/game/events";
import { FIGHTS, RUN_HP, choicesFor, endFight, newRun, runCommanders, startFight, takeSpoils, type Gauntlet, type KeptUnit, type Tier } from "../src/game/gauntlet";
import { aiEconomyCommit, aiTakeAugment, isAugmentRound, refreshForRound, startHpOf, upgradeTier, type Difficulty } from "../src/game/match";
import { settleRound, settleTrade } from "../src/game/roundEnd";

const args = process.argv.slice(2);
const flag = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.split("=")[1];
const N = Number(args.find((a) => /^\d+$/.test(a)) ?? 300);
const tier = Number(flag("tier") ?? 1) as Tier;
const bot = (flag("bot") ?? "hard") as Difficulty;
const SIDES: Side[] = ["player", "enemy"];

function fight(run: Gauntlet) {
  const m = run.match!;
  let board = m.board;
  const aug: Record<Side, AugmentState> = { player: m.player, enemy: m.enemy };
  const skill: Record<Side, Difficulty> = { player: bot, enemy: m.difficulty! };
  for (let round = 1; round <= 80; round++) {
    const c = cloneBoard(board);
    const rarity = rollRarity(m.seed!, upgradeTier(round));
    // Round 1's gold is already in both purses.
    if (round > 1) for (const s of SIDES) earnRound(aug[s]);
    if (isEventRound(round)) {
      const deal = dealEvent(m.seed!, round, c, aug.player, aug.enemy, RUN_HP);
      let left = deal.ids;
      for (const s of [deal.first, deal.first === "player" ? "enemy" : "player"] as Side[]) {
        const id = aiEvent(left, c, s, aug[s], round, startHpOf(c, s));
        left = left.filter((x) => x !== id);
        takeEvent(id, deal, c, s, aug[s], startHpOf(c, s));
      }
    }
    const had = { player: structuredClone(aug.player), enemy: structuredClone(aug.enemy) };
    for (const s of SIDES) if (isAugmentRound(round, aug[s])) aiTakeAugment(c, s, aug[s], rarity, skill[s], had[s === "player" ? "enemy" : "player"]);
    refreshForRound(c, aug.player, aug.enemy);
    const scout = cloneBoard(c);
    for (const s of SIDES) aiEconomyCommit(c, s, aug[s], round, { difficulty: skill[s], oppAug: aug[s === "player" ? "enemy" : "player"], scout }, rarity);
    refreshForRound(c, aug.player, aug.enemy);
    const res = resolveRound(c);
    for (const s of SIDES) settleRound(res, s, aug[s], c);
    settleTrade(res, c, aug.player, aug.enemy);
    if (res.matchWinner) return { won: res.matchWinner === "player", hp: res.board.hp.player, rounds: round, board: c, player: aug.player };
    board = cloneBoard(c);
    board.hp = { ...res.board.hp };
  }
  return { won: false, hp: 0, rounds: 80, board, player: aug.player };
}

/** What a sensible player carries on with: the strongest fighter. */
const power = (u: KeptUnit) => (UNITS[u.key].archetype === "support" ? 0.2 : 1) * Math.max(1, u.atk) * u.hp;

const per = Array.from({ length: FIGHTS }, () => ({ n: 0, won: 0, hp: [] as number[], rounds: [] as number[], kept: [] as number[] }));
const foes = new Map<string, [number, number]>();
const totals: number[] = [];
for (let i = 0; i < N; i++) {
  let run = newRun(tier);
  run = { ...run, commander: aiCommander(runCommanders(run)).id, stage: "choose" };
  while (run.stage !== "over") {
    const pick = choicesFor(run)[Math.random() < 0.5 ? 0 : 1];
    const at = per[run.fight];
    at.kept.push((run.unit?.merges ?? -1) + 1);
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
      const best = run.spoils!.units.map((u, k) => ({ k, p: power(u) })).sort((a, b) => b.p - a.p)[0].k;
      run = takeSpoils(run, best, run.spoils!.upgrades[run.spoils!.upgrades.length - 1]);
    }
  }
  totals.push(run.rounds);
}
const med = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
console.log(`tier ${tier}, ${bot} bot, ${N} runs`);
per.forEach((p, i) => console.log(`  fight ${i + 1}${i === 3 || i === 7 ? "★" : " "} reached ${((100 * p.n) / N).toFixed(0).padStart(3)}%  won ${((100 * p.won) / Math.max(1, p.n)).toFixed(0).padStart(3)}%  ♥ left ${[...p.hp].sort((a, b) => a - b)[Math.floor(p.hp.length / 4)] ?? 0}-${med(p.hp)}  rounds ${med(p.rounds)}  kept unit Lv ${med(p.kept)}`));
console.log(`  finished ${((100 * per[FIGHTS - 1].won) / N).toFixed(1)}% · a finished run's rounds ${med(totals.filter((_, i) => i >= 0).sort((a, b) => b - a).slice(0, Math.max(1, per[FIGHTS - 1].won)))}`);
console.log(`  opponents' wins: ${[...foes].sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]).map(([k, [w, n]]) => `${k} ${((100 * w) / n).toFixed(0)}%`).join(", ")}`);
