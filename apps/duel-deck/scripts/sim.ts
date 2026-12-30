// Headless AI-vs-AI balance sim for Duel Deck, mirroring the app's round flow.
// Usage: pnpm sim [matches=5000] [--draw=none|more-damage|both] [--cap=300] [--aug=ai|random] [--hp=N]
//                 [--player=easy|normal|hard|human] [--enemy=…] [--tune-player=level,conc] [--tune-enemy=…]
//
// --player / --enemy set each side's AI difficulty (default normal), so
// `--enemy=hard` reports how often a Normal AI beats a Hard one. "human" plays
// the way real players do (`humanCommit`, from learned.json), with Normal's
// upgrade choices: the nearest thing to testing Hard against people.
//
// --aug=random picks augments uniformly from each offer instead of by the AI's
// score table. Use it for balance work: score-based picking means weak augments
// are almost never taken (tiny samples) and strong ones are mostly taken next to
// other strong ones, so their holder win rates are biased.
import { capacityOf, cloneBoard, sideUnits } from "../src/engine/board";
import { resolveRound } from "../src/engine/combat";
import { earnRound } from "../src/game/economy";
import { synergyOf } from "../src/engine/units";
import type { Side } from "../src/engine/types";
import { startHpOf, newBoard, aiCommit, aiEconomyCommit, humanCommit, HARD_TUNING, drillFor, PICK_COUNT, type Difficulty, aiPickAugment, aiTakeAugment, isAugmentRound, refreshForRound, upgradeTier, augmentOfferCount } from "../src/game/match";
import { COMMANDERS, commandersOn, setCommanders, takeCommander } from "../src/game/commanders";
import { aiEvent, dealEvent, isEventRound, takeEvent } from "../src/game/events";
import { createAugmentState, offerAugments, takeAugment, OFFERED_AUGMENTS as AUGMENTS, aiTarget, applyTarget, newUpgradeSeed, rollRarity } from "../src/game/augments";
import { settleRound, settleTrade } from "../src/game/roundEnd";

// Commanders are switched off in the game; --commanders plays with them on.
if (process.argv.includes("--commanders")) setCommanders(true);

type DrawRule = "none" | "more-damage" | "both";
const args = process.argv.slice(2);
const flag = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.split("=")[1];
const N = Number(args.find((a) => /^\d+$/.test(a)) ?? 5000);
const CAP = Number(flag("cap") ?? 300);
const rule = (flag("draw") ?? "none") as DrawRule;
if (!["none", "more-damage", "both"].includes(rule)) throw new Error(`bad --draw=${rule}`);
const startHp = flag("hp") ? Number(flag("hp")) : null;
const augMode = flag("aug") ?? "ai";
const diff: Record<Side, Difficulty | "human"> = {
  player: (flag("player") ?? "normal") as Difficulty,
  enemy: (flag("enemy") ?? "normal") as Difficulty,
};
// --tune-player=level,conc / --tune-enemy=…: Hard's growth weights per side.
// --hard-player=future:0,climb:0,augSim:0 / --hard-enemy=…: any HARD_TUNING
// field per side (all three 0 is the Hard of 1.10).
const defaults = { ...HARD_TUNING };
const tune = (s: Side) => {
  const t = flag(`tune-${s}`)?.split(",").map(Number);
  const named = Object.fromEntries(
    (args.find((a) => a.startsWith(`--hard-${s}=`))?.slice(`--hard-${s}=`.length).split(",") ?? [])
      .filter(Boolean)
      .map((kv) => [kv.split(":")[0], Number(kv.split(":")[1])]),
  );
  return { ...defaults, level: t?.[0] ?? defaults.level, conc: t?.[1] ?? defaults.conc, ...named };
};
const tunings = { player: tune("player"), enemy: tune("enemy") };
const commit = (b: Parameters<typeof aiCommit>[0], s: Side, opts: Parameters<typeof aiCommit>[3]) => {
  Object.assign(HARD_TUNING, tunings[s]);
  return opts?.difficulty === undefined ? humanCommit(b, s, aug[s]) : aiCommit(b, s, aug[s], opts);
};
let aug: Record<Side, ReturnType<typeof createAugmentState>>;
if (!["ai", "random"].includes(augMode)) throw new Error(`bad --aug=${augMode}`);
// Every match is a gold match since 2026-12-03 (both sides spend as the CPU
// does, aiEconomyCommit); --eco is kept as a no-op for old command lines.
// --no-sinks=player|enemy|both: that side (or both) skips the late buys (upgrade, ban, train,
// heal), to measure what they're worth.
const eco = true;
const noSinks = flag("no-sinks");
/** --no-luck=enemy: that side never buys Luck. */
const noLuck = flag("no-luck");
const pickAug = <T>(opts: T[]): T | null =>
  augMode === "random"
    ? (opts[Math.floor(Math.random() * opts.length)] ?? null)
    : (aiPickAugment(opts as never) as T | null);
const SIDES: Side[] = ["player", "enemy"];
const other = (s: Side): Side => (s === "player" ? "enemy" : "player");

const rounds: number[] = [];
const sideWins: Record<Side, number> = { player: 0, enemy: 0 };
let capHits = 0, totRounds = 0, totDraws = 0, zeroDmg = 0, drillRounds = 0;
const MAXR = 10; // rounds >= MAXR bucketed together
const byRound = Array.from({ length: MAXR + 1 }, () => ({ n: 0, draws: 0, dmg: 0 }));
const augWin: Record<string, [number, number]> = {};
// Full-row synergies: rounds they fired, and [won, n] for sides holding one in the final round.
const synRounds: Record<string, number> = { attack: 0, defense: 0, support: 0, trade: 0 };
const synWin: Record<string, [number, number]> = { attack: [0, 0], defense: [0, 0], support: [0, 0], trade: [0, 0] };
// Unit levels (merges + 1) on each row at match end, and each row's highest.
const endLevels: number[] = [];
// Per unit type: [matches won, matches] for sides fielding it at match end.
const unitWin: Record<string, [number, number]> = {};
const topLevels: number[] = [];
for (const a of AUGMENTS) augWin[a.id] = [0, 0];
// Grievous wounds is a counter: its holders split by whether the other side
// healed (a lifesteal upgrade or a Medic in its final row).
const HEALERS = ["lifesteal", "bloodthirst", "bloodbond", "spiked-line", "triage", "stimulant"];
const woundWin = { heal: [0, 0], none: [0, 0] };
// Unit upgrades (an AugmentDef with `units`): holders split by whether they
// field one of those units at match end, since the CPU doesn't build around them.
const fieldWin: Record<string, [number, number]> = {};
/** Commanders, dealt at random to both sides. `pnpm lab --commanders` measures them properly. */
const cmdWin: Record<string, [number, number]> = {};
/** Round events: how often each is taken, and how often by the side that won. */
const evWin: Record<string, [number, number]> = {};

for (let i = 0; i < N; i++) {
  let board = newBoard({ economy: eco, ...(startHp ? { startHp } : {}) });
  aug = { player: createAugmentState(), enemy: createAugmentState() };
  const seed = newUpgradeSeed();
  const took: Record<Side, string[]> = { player: [], enemy: [] };
  for (const s of SIDES) takeCommander(aug[s], COMMANDERS[Math.floor(Math.random() * COMMANDERS.length)].id);
  let winner: Side | null = null, r = 0;
  const lastSyn: Record<Side, string | null> = { player: null, enemy: null };
  while (r < CAP) {
    r++;
    const c = cloneBoard(board);
    // Upgrade rounds open with the upgrade, before unit picks — as in the app.
    // --aug=ai plays the app's AI upgrade turn (rarityOf(s), fit, rerolls); random
    // mode picks blind, for unbiased per-augment win rates.
    // Both sides are dealt the same rarityOf(s), as in the app.
    const rarityOf = (side: Side) => rollRarity(seed, upgradeTier(r), aug[side]);
    // Both choose against the other's upgrades as they were (simultaneous).
    const had = { player: structuredClone(aug.player), enemy: structuredClone(aug.enemy) };
    for (const s of SIDES) {
      if (!isAugmentRound(r, aug[s])) continue;
      if (augMode === "ai") {
        Object.assign(HARD_TUNING, tunings[s]);
        const d = diff[s];
        aiTakeAugment(c, s, aug[s], rarityOf(s), d === "human" ? "normal" : d, had[other(s)]);
        continue;
      }
      const ch = pickAug(offerAugments(aug[s], augmentOfferCount(aug[s]), rarityOf(s), { board: c, side: s }));
      if (ch) {
        const k = takeAugment(aug[s], ch.id, sideUnits(c, s), startHp ?? undefined);
        if (k) c.hp[s] = Math.max(1, c.hp[s] - k);
        const t = aiTarget(ch.id, c, s);
        if (t) applyTarget(aug[s], ch.id, c, s, t.id);
      }
    }
    // Hard scouts the rows as they stood before either side picked.
    const scout = cloneBoard(c);
    const level = (s: Side) => { const d = diff[s]; return d === "human" ? undefined : d; };
    if (eco) {
      for (const s of SIDES) earnRound(aug[s]);
      if (isEventRound(r)) {
        const start = startHpOf(c);
        const deal = dealEvent(seed, r, c, aug.player, aug.enemy, start);
        let left = deal.ids;
        for (const s of [deal.first, other(deal.first)]) {
          const id = aiEvent(left, c, s, aug[s], r, start, augMode !== "ai");
          left = left.filter((x) => x !== id);
          takeEvent(id, deal, c, s, aug[s], start);
          took[s].push(id);
        }
        refreshForRound(c, aug.player, aug.enemy);
      }
      for (const s of SIDES) {
        const d = level(s) ?? "normal";
        aiEconomyCommit(c, s, aug[s], r, { difficulty: d, oppAug: aug[other(s)], scout, sinks: noSinks !== s && noSinks !== "both", luck: noLuck !== s && noLuck !== "both" }, rarityOf(s));
        aug[s].drill = 0;
      }
    } else {
    const pp = commit(c, "player", { difficulty: level("player"), oppAug: aug.enemy, scout });
    const ep = commit(c, "enemy", { difficulty: level("enemy"), oppAug: aug.player, scout });
    // Drill: a maxed row's unspent picks, this round only (as in the app).
    aug.player.drill = drillFor(c, "player", PICK_COUNT - pp.length);
    aug.enemy.drill = drillFor(c, "enemy", PICK_COUNT - ep.length);
    }
    if (aug.player.drill || aug.enemy.drill) drillRounds++;
    refreshForRound(c, aug.player, aug.enemy);
    for (const s of SIDES) {
      const a = synergyOf(sideUnits(c, s), capacityOf(c, s));
      lastSyn[s] = a;
      if (a) synRounds[a]++;
    }
    const res = resolveRound(c);
    // Same round-end bookkeeping as the app (Momentum, Rally, kills, Veteran,
    // Field medic) — before reading HP, since Field medic heals the result.
    for (const s of SIDES) settleRound(res, s, aug[s], c);
    settleTrade(res, c, aug.player, aug.enemy);
    const hp = { ...res.board.hp };
    let applied = res.hpLoss, isDraw = !res.roundWinner, mw = res.matchWinner;
    if (isDraw && rule !== "none") {
      const dp = res.damageDealt.player, de = res.damageDealt.enemy;
      if (rule === "more-damage" && dp !== de) {
        const w = dp > de ? "player" : "enemy";
        hp[other(w)] -= res.damageDealt[w]; applied = res.damageDealt[w]; isDraw = false;
      } else if (rule === "both") {
        hp.enemy -= dp; hp.player -= de; applied = dp + de; isDraw = false;
      }
      if (!isDraw || applied > 0) {
        if (hp.player <= 0 || hp.enemy <= 0) mw = hp.player === hp.enemy ? (Math.random() < 0.5 ? "player" : "enemy") : hp.player > hp.enemy ? "player" : "enemy";
      }
    }
    const b = byRound[Math.min(r, MAXR)];
    b.n++; b.dmg += applied; if (isDraw) { b.draws++; totDraws++; }
    if (applied === 0) zeroDmg++;
    if (mw) { winner = mw; break; }
    board = cloneBoard(c); board.hp = hp;
  }
  for (const s of SIDES) {
    const a = lastSyn[s];
    if (a) { synWin[a][1]++; if (winner === s) synWin[a][0]++; }
  }
  for (const s of SIDES) {
    for (const k of new Set(sideUnits(board, s).map((u) => u.key))) {
      const t = (unitWin[k] ??= [0, 0]);
      t[1]++;
      if (winner === s) t[0]++;
    }
    const lv = sideUnits(board, s).map((u) => u.merges + 1);
    endLevels.push(...lv);
    if (lv.length) topLevels.push(Math.max(...lv));
  }
  rounds.push(r); totRounds += r;
  if (winner) sideWins[winner]++;
  if (winner) for (const s of SIDES) for (const id of took[s]) {
    const t = (evWin[id] ??= [0, 0]);
    t[1]++;
    if (winner === s) t[0]++;
  }
  if (winner) for (const s of SIDES) {
    if (!aug[s].commander) continue;
    const t = (cmdWin[aug[s].commander!] ??= [0, 0]);
    t[1]++;
    if (winner === s) t[0]++;
  }
  if (!winner) capHits++;
  else for (const s of SIDES) for (const id of aug[s].active) { augWin[id][1]++; if (winner === s) augWin[id][0]++; }
  if (winner) for (const s of SIDES) {
    const keys = new Set(sideUnits(board, s).map((u) => u.key));
    for (const id of aug[s].active) {
      const units = AUGMENTS.find((a) => a.id === id)?.units;
      if (!units?.some((k) => keys.has(k))) continue;
      const b = (fieldWin[id] ??= [0, 0]);
      b[1]++;
      if (winner === s) b[0]++;
    }
  }
  if (winner) for (const s of SIDES) {
    if (!aug[s].active.includes("grievous-wounds")) continue;
    const o = other(s);
    const heals = aug[o].active.some((id) => HEALERS.includes(id)) || sideUnits(board, o).some((u) => u.key === "medic");
    const b = heals ? woundWin.heal : woundWin.none;
    b[1]++;
    if (winner === s) b[0]++;
  }
}

rounds.sort((a, b) => a - b);
const pct = (p: number) => rounds[Math.min(rounds.length - 1, Math.floor(p * rounds.length))];
const f = (x: number, d = 1) => x.toFixed(d);
// --brief (`pnpm quick`): a few lines, only what's out of line. Units and
// upgrades outside BRIEF_BAND with at least BRIEF_N samples, and class bonuses.
if (args.includes("--brief")) {
  const BRIEF_BAND = [40, 62];
  const BRIEF_N = 150;
  const out = (rates: Record<string, [number, number]>) =>
    Object.entries(rates)
      .filter(([, [w, n]]) => n >= BRIEF_N && (100 * w / n < BRIEF_BAND[0] || 100 * w / n > BRIEF_BAND[1]))
      .sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1])
      .map(([k, [w, n]]) => `${k} ${f(100 * w / n, 0)}%`)
      .join(", ") || "none";
  console.log(`sim ${N}: ${diff.player} ${f(100 * sideWins.player / N)}% vs ${diff.enemy} ${f(100 * sideWins.enemy / N)}% · rounds median ${pct(0.5)} p90 ${pct(0.9)} max ${rounds[rounds.length - 1]} · cap hits ${capHits}`);
  console.log(`units outside ${BRIEF_BAND.join("-")}%: ${out(unitWin)}`);
  console.log(`upgrades outside ${BRIEF_BAND.join("-")}%: ${out(augWin)}`);
  console.log(`events: ${Object.entries(evWin).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]).map(([k, [w, n]]) => `${k} ${f(100 * w / n, 0)}%`).join(", ")}`);
  if (commandersOn()) console.log(`commanders: ${Object.entries(cmdWin).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]).map(([k, [w, n]]) => `${k} ${f(100 * w / n, 0)}%`).join(", ")}`);
  console.log(`class bonuses: ${Object.entries(synWin).filter(([, [, n]]) => n).map(([a, [w, n]]) => `${a} ${f(100 * w / n, 0)}% (n=${n})`).join(", ") || "none"}`);
  process.exit(0);
}
console.log(`draw rule: ${rule}   matches: ${N}   cap: ${CAP}`);
console.log(`player (${diff.player}) wins ${f(100 * sideWins.player / N)}%   enemy (${diff.enemy}) wins ${f(100 * sideWins.enemy / N)}%`);
console.log(`rounds/match: p10 ${pct(0.1)} median ${pct(0.5)} p90 ${pct(0.9)} max ${rounds[rounds.length - 1]}   mean ${f(totRounds / N)}`);
console.log(`draw rounds: ${f(100 * totDraws / totRounds)}%   zero-damage rounds: ${f(100 * zeroDmg / totRounds)}%   cap hits: ${capHits}`);
console.log(`rounds with Drill (a maxed row): ${f(100 * drillRounds / totRounds)}%`);
console.log("by round:");
byRound.forEach((b, r) => { if (r && b.n) console.log(`  r${String(r).padEnd(3)}${r === MAXR ? "+" : " "} draws ${f(100 * b.draws / b.n, 0).padStart(3)}%  avg dmg ${f(b.dmg / b.n).padStart(5)}  (n=${b.n})`); });
const q = (xs: number[], p: number) => xs[Math.min(xs.length - 1, Math.floor(p * xs.length))];
endLevels.sort((a, b) => a - b); topLevels.sort((a, b) => a - b);
console.log(`unit level at match end: median ${q(endLevels, 0.5)} p75 ${q(endLevels, 0.75)} p90 ${q(endLevels, 0.9)} p99 ${q(endLevels, 0.99)} max ${endLevels[endLevels.length - 1]}`);
console.log(`row's top level:       median ${q(topLevels, 0.5)} p75 ${q(topLevels, 0.75)} p90 ${q(topLevels, 0.9)} p99 ${q(topLevels, 0.99)} max ${topLevels[topLevels.length - 1]}`);
console.log("full-row synergies (share of rows that had one; win rate of sides holding one in the final round):");
for (const a of Object.keys(synRounds)) {
  const [w, n] = synWin[a];
  console.log(`  ${a.padEnd(10)} ${f((100 * synRounds[a]) / (2 * totRounds))}% of rows   holder won ${n ? f((100 * w) / n) + "%" : "n/a"} (n=${n})`);
}
console.log("unit holder win rate (fielded at match end):");
for (const [k, [w, n]] of Object.entries(unitWin).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]))
  console.log(`  ${k.padEnd(20)} ${f(100 * w / n)}%  (n=${n})`);
console.log(`grievous-wounds vs a healing side ${f(100 * woundWin.heal[0] / (woundWin.heal[1] || 1))}% (n=${woundWin.heal[1]}), vs none ${f(100 * woundWin.none[0] / (woundWin.none[1] || 1))}% (n=${woundWin.none[1]})`);
console.log("unit upgrades, holders fielding the unit:");
for (const [id, [w, n]] of Object.entries(fieldWin).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]))
  if (AUGMENTS.find((a) => a.id === id)?.rarity === "prismatic") console.log(`  ${id.padEnd(20)} ${f(100 * w / n)}%  (n=${n})`);
console.log("augment holder win rate:");
for (const [id, [w, n]] of Object.entries(augWin).sort((a, b) => (b[1][0] / (b[1][1] || 1)) - (a[1][0] / (a[1][1] || 1))))
  console.log(`  ${id.padEnd(20)} ${n ? f(100 * w / n) + "%" : "n/a"}  (n=${n})`);
