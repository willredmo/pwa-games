// How long battle playback takes, and where the time goes. Usage:
//   esbuild scripts/pacing.ts --bundle --platform=node --format=cjs --outfile=node_modules/.cache/pacing.cjs && node node_modules/.cache/pacing.cjs [matches=200]
//
// Plays Normal vs Normal matches through the real engine, builds each round's
// playback beats with the app's own `buildFrames` (ui/game/frames.ts) and adds
// up their base durations at 1× (the clash's in-swing extras, which Game adds
// as it plays, aren't counted). Beats where nothing moves are reported apart:
// a settle after a tick where nobody fell (nobody steps up), a wind-up with
// nobody lunging. Use it before and after a pacing change.

import { cloneBoard } from "../src/engine/board";
import { resolveRound } from "../src/engine/combat";
import type { Board } from "../src/engine/types";
import { aiCommit, aiTakeAugment, isAugmentRound, newBoard, refreshForRound, upgradeTier } from "../src/game/match";
import { createAugmentState, newUpgradeSeed, rollRarity } from "../src/game/augments";
import { settleRound } from "../src/game/roundEnd";
import { REVEAL_MS, buildFrames, type Frame } from "../src/ui/game/frames";

const N = Number(process.argv[2]) || 200;
const LUNGE_TAGS = new Set(["cleave", "thorns", "last-breath", "pierce"]);
const lunges = (f: Frame) => f.events.some((e) => e.type === "attack" && !LUNGE_TAGS.has(e.tag ?? ""));

const totals = { rounds: 0, ms: 0, idleSettle: 0, idleWindup: 0, empty: 0, beats: 0 };
const byKind: Record<string, { n: number; ms: number }> = {};
const roundMs: number[] = [];

for (let m = 0; m < N; m++) {
  let board: Board = newBoard();
  const aug = { player: createAugmentState(), enemy: createAugmentState() };
  const seed = newUpgradeSeed();
  for (let r = 1; r <= 60; r++) {
    const c = cloneBoard(board);
    if (isAugmentRound(r)) {
      const rarity = rollRarity(seed, upgradeTier(r));
      const had = { player: structuredClone(aug.player), enemy: structuredClone(aug.enemy) };
      aiTakeAugment(c, "player", aug.player, rarity, "normal", had.enemy);
      aiTakeAugment(c, "enemy", aug.enemy, rarity, "normal", had.player);
    }
    const scout = cloneBoard(c);
    aiCommit(c, "player", aug.player, { difficulty: "normal", oppAug: aug.enemy, scout });
    aiCommit(c, "enemy", aug.enemy, { difficulty: "normal", oppAug: aug.player, scout });
    refreshForRound(c, aug.player, aug.enemy);
    const res = resolveRound(c);
    const frames = buildFrames(c, res.ticks, res.opening);
    let ms = REVEAL_MS;
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      ms += f.duration;
      totals.beats++;
      (byKind[f.kind] ??= { n: 0, ms: 0 }).n++;
      byKind[f.kind].ms += f.duration;
      if (f.kind === "windup" && !lunges(f)) totals.idleWindup += f.duration;
      // A beat with nothing to show: an ability beat whose buffs change nothing,
      // a clash with no blow in it.
      const nothing =
        (f.kind === "ability" && f.events.every((e) => e.type === "buff" && !e.atk && !e.hp && !e.shield)) ||
        (f.kind === "clash" && !f.events.some((e) => e.type === "attack"));
      if (nothing) totals.empty += f.duration;
      if (f.kind === "settle") {
        // The clash before it holds the tick's events, deaths included.
        const clash = frames.slice(0, i).reverse().find((x) => x.kind === "clash");
        if (!clash?.events.some((e) => e.type === "death")) totals.idleSettle += f.duration;
      }
    }
    totals.rounds++;
    totals.ms += ms;
    roundMs.push(ms);
    for (const s of ["player", "enemy"] as const) settleRound(res, s, aug[s], c);
    if (res.matchWinner) break;
    board = cloneBoard(c);
    board.hp = { ...res.board.hp };
  }
}

roundMs.sort((a, b) => a - b);
const q = (p: number) => (roundMs[Math.floor(p * (roundMs.length - 1))] / 1000).toFixed(1);
const pct = (x: number) => `${((100 * x) / totals.ms).toFixed(1)}%`;
console.log(`${N} matches, ${totals.rounds} rounds, ${totals.beats} beats (base durations at 1×)`);
console.log(`round playback: median ${q(0.5)} s, p90 ${q(0.9)} s, mean ${(totals.ms / totals.rounds / 1000).toFixed(1)} s`);
for (const [k, v] of Object.entries(byKind)) console.log(`  ${k.padEnd(8)} ${String(v.n).padStart(7)} beats  ${pct(v.ms)} of the time`);
console.log(`idle: settle with nobody fallen ${pct(totals.idleSettle)}, wind-up with nobody lunging ${pct(totals.idleWindup)}, beats with nothing in them ${pct(totals.empty)}`);
