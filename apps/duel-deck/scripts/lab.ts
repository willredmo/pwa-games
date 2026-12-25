// What one upgrade is worth, measured on its own. `pnpm sim`'s holder win rates
// can't say: whoever leads on gold buys more upgrades, so every holder looks
// strong. Here one side is given an upgrade at its first choice and the other
// side gets nothing for that choice; everything after is equal, so the win rate
// is the upgrade's own (50% = worth nothing).
//
//   pnpm lab                              every upgrade, by rarityOf(s), against its band
//   pnpm lab apotheosis,legion [--n=2000] just these
//   pnpm lab --rarity=gold [--hp=1000] [--at=9]
//   pnpm lab --commanders [--n=4000]      each commander against a random other
//   pnpm lab --events [--at=8]            each round event against none
//   pnpm lab --health=100,200,1000        match length and lopsidedness instead
//
// An upgrade built around a unit (`units`, or SEED below) is tested with one of
// that unit on both rows, or most rows would never field it. The CPU plays both
// sides and doesn't plan around an upgrade, so gold and reroll upgrades
// (UNJUDGED) read low here: judge those in real play.

import { spawn } from "node:child_process";
import { cpus } from "node:os";
import { cloneBoard, insertUnit, makeUnit, sideUnits, upgradeUnit } from "../src/engine/board";
import { resolveRound } from "../src/engine/combat";
import type { Side } from "../src/engine/types";
import { OFFERED_AUGMENTS, aiTarget, applyTarget, createAugmentState, newUpgradeSeed, offerAugments, rarityOf, rollRarity, takeAugment } from "../src/game/augments";
import { COMMANDERS, setCommanders, takeCommander } from "../src/game/commanders";
import { EVENTS, dealEvent, giftFor, takeEvent } from "../src/game/events";
import { earnRound } from "../src/game/economy";
import { aiEconomyCommit, augmentOfferCount, isAugmentRound, newBoard, refreshForRound, upgradeTier } from "../src/game/match";
import { settleRound, settleTrade } from "../src/game/roundEnd";

// Commanders are switched off in the game; --commanders plays with them on.
if (process.argv.includes("--commanders")) setCommanders(true);

/** Where each rarity should land, at the default health and round 3 (with catch-up gold, which softens every lead). */
const BANDS = { silver: [53, 64], gold: [58, 76], prismatic: [67, 90] } as const;
/** Unit upgrades without `units`, and the unit to test them with. */
const SEED: Record<string, string> = {
  "iron-will": "bulwark", adrenaline: "berserker", "precision-strikes": "striker", "reinforced-plating": "guard",
  "first-strike": "striker", "sharpened-edge": "berserker", devotion: "acolyte", "long-reach": "lancer", fletching: "archer", "broadhead-arrows": "archer",
  "thick-barrier": "warden", duelist: "skirmisher", triage: "medic", "war-horn": "herald", vengeance: "sentinel",
  lifesteal: "skirmisher", cleave: "berserker", "signal-fire": "beacon", thorns: "guard", bloodthirst: "berserker",
  blessing: "acolyte", "twin-fangs": "berserker", stimulant: "medic", aegis: "warden", skewer: "lancer", choir: "acolyte",
};
/** The CPU can't show what these are worth. */
const UNJUDGED = new Set(["scout", "tactician", "dragons-hoard", "iron-ledger", "midas-core", "bargain", "training-grounds", "compound-interest", "piggy-bank", "market-stall", "armour-breaker", "trade-route", "dead-or-alive", "grievous-wounds", "fusion", "early-knighthood", "squires-drill", "order-of-the-realm"]);

const args = process.argv.slice(2);
const flag = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.split("=")[1];
const SIDES: Side[] = ["player", "enemy"];
const CAP = 300;

interface Opts { hp: number; grant?: string; at?: number; seed?: string; cmd?: string; save?: boolean; event?: string }

function play({ hp, grant, at = 3, seed, cmd, save, event }: Opts) {
  let board = newBoard({ startHp: hp });
  if (seed) for (const s of SIDES) {
    // A Beacon does nothing without a support behind it.
    if (seed === "beacon") insertUnit(board, s, 0, 0, makeUnit("acolyte", s));
    insertUnit(board, s, 0, 0, makeUnit(seed, s));
    // Squires start most of the way to a Knight.
    if (seed === "squire") for (let i = 0; i < 3; i++) upgradeUnit(board, s, 0, 0, seed);
  }
  const aug = { player: createAugmentState(), enemy: createAugmentState() };
  if (cmd) {
    takeCommander(aug.player, cmd);
    const rest = COMMANDERS.filter((c) => c.id !== cmd);
    takeCommander(aug.enemy, rest[Math.floor(Math.random() * rest.length)].id);
  }
  const raritySeed = newUpgradeSeed();
  for (let round = 1; round <= CAP; round++) {
    const c = cloneBoard(board);
    const rarityOf = (side: Side) => rollRarity(raritySeed, upgradeTier(round), aug[side]);
    for (const s of SIDES) {
      if (!isAugmentRound(round, aug[s])) continue;
      const only = grant && round === at;
      if (only && s === "enemy") continue;
      const cards = only ? [] : offerAugments(aug[s], augmentOfferCount(aug[s]), rarityOf(s), { board: c, side: s });
      const id = only ? grant : cards[Math.floor(Math.random() * cards.length)]?.id;
      if (!id) continue;
      c.hp[s] = Math.max(1, c.hp[s] - takeAugment(aug[s], id, sideUnits(c, s), hp));
      const t = aiTarget(id, c, s);
      if (t) applyTarget(aug[s], id, c, s, t.id);
    }
    const scout = cloneBoard(c);
    for (const s of SIDES) earnRound(aug[s]);
    // One event for the player at round `at`, nothing for the enemy: what the event itself is worth.
    if (event && round === at) {
      const deal = dealEvent(raritySeed, round, c, aug.player, aug.enemy, hp);
      const gift = deal.gift ?? giftFor(raritySeed, round, aug.player, aug.enemy);
      if (event !== "none") takeEvent(event, { ...deal, gift }, c, "player", aug.player, hp);
      refreshForRound(c, aug.player, aug.enemy);
    }
    // `save`: the player keeps back what earns the most interest, as a saver would.
    const purse = aug.player.econ!;
    const kept = save && round >= 4 ? Math.min(12, Math.max(0, purse.gold - 4)) : 0;
    purse.gold -= kept;
    aiEconomyCommit(c, "player", aug.player, round, { difficulty: "normal", oppAug: aug.enemy, scout }, rarityOf("player"));
    aiEconomyCommit(c, "enemy", aug.enemy, round, { difficulty: "normal", oppAug: aug.player, scout }, rarityOf("enemy"));
    purse.gold += kept;
    refreshForRound(c, aug.player, aug.enemy);
    const res = resolveRound(c);
    for (const s of SIDES) settleRound(res, s, aug[s], c);
    settleTrade(res, c, aug.player, aug.enemy);
    if (res.matchWinner) return { winner: res.matchWinner, rounds: round, left: res.board.hp[res.matchWinner] / hp };
    board = cloneBoard(c);
    board.hp = { ...res.board.hp };
  }
  return { winner: null, rounds: CAP, left: 0 };
}

const defOf = (id: string) => OFFERED_AUGMENTS.find((a) => a.id === id)!;
const seedOf = (id: string) => {
  const u = SEED[id] ?? defOf(id).units?.[0];
  return u === "knight" ? "squire" : u;
};

type Job = { cmd?: string; event?: string; save?: boolean | undefined; seed?: string | undefined; grant?: string; hp: number; at: number; n: number };
type Out = Job & { wins: number; rounds: number[]; left: number[] };

if (flag("job")) {
  // A worker: run its jobs, print the results.
  const out: Out[] = (JSON.parse(Buffer.from(flag("job")!, "base64").toString()) as Job[]).map((j) => {
    const r: Out = { ...j, wins: 0, rounds: [], left: [] };
    for (let i = 0; i < j.n; i++) {
      const m = play({ hp: j.hp, grant: j.grant, at: j.at, seed: j.seed ?? (j.grant ? seedOf(j.grant) : undefined), cmd: j.cmd, save: j.save, event: j.event });
      if (m.winner === "player") r.wins++;
      r.rounds.push(m.rounds);
      r.left.push(m.left);
    }
    return r;
  });
  process.stdout.write(JSON.stringify(out));
} else void main();

async function run(jobs: Job[]): Promise<Out[]> {
  const lanes = Math.max(1, cpus().length - 1);
  const split = Array.from({ length: lanes }, (_, i) => jobs.filter((_j, k) => k % lanes === i)).filter((l) => l.length);
  const outs = await Promise.all(split.map((lane) => new Promise<Out[]>((ok, fail) => {
    const p = spawn(process.execPath, [process.argv[1], `--job=${Buffer.from(JSON.stringify(lane)).toString("base64")}`], { stdio: ["ignore", "pipe", "inherit"] });
    let text = "";
    p.stdout.on("data", (d: Buffer) => (text += d.toString()));
    p.on("close", (code) => (code ? fail(new Error(`worker failed (${code})`)) : ok(JSON.parse(text) as Out[])));
  })));
  return outs.flat();
}

async function main() {
  const hp = Number(flag("hp") ?? 200);
  const at = Number(flag("at") ?? 3);
  if (flag("health")) {
    const n = Number(flag("n") ?? 2000);
    const hps = flag("health")!.split(",").map(Number);
    const PARTS = 5;
    const outs = await run(hps.flatMap((h) => Array.from({ length: PARTS }, () => ({ hp: h, at, n: Math.ceil(n / PARTS) }))));
    for (const h of hps) {
      const rs = outs.filter((o) => o.hp === h);
      const rounds = rs.flatMap((o) => o.rounds).sort((a, b) => a - b);
      const left = rs.flatMap((o) => o.left);
      const q = (p: number) => rounds[Math.floor(p * (rounds.length - 1))];
      console.log(`♥${String(h).padEnd(5)} rounds median ${q(0.5)} (p10 ${q(0.1)}, p90 ${q(0.9)}, max ${q(1)}) · winner keeps 95%+ health in ${((100 * left.filter((x) => x >= 0.95).length) / left.length).toFixed(0)}%`);
    }
    return;
  }
  const n = Number(flag("n") ?? 1500);
  if (args.includes("--events")) {
    // Each event taken by one side at a few rounds, against a side that gets none.
    const PARTS = 4;
    const ats = flag("at") ? [at] : [4, 8, 16];
    const ids = ["none", ...EVENTS.map((e) => e.id)];
    const outs = await run(ids.flatMap((event) => ats.flatMap((r) => Array.from({ length: PARTS }, () => ({ event, at: r, hp, n: Math.ceil(n / PARTS) })))));
    console.log(`one event against none · ♥${hp} · ${n} matches each (±${(98 / Math.sqrt(n)).toFixed(1)}) · at rounds ${ats.join(", ")}`);
    for (const id of ids) {
      const win = ats.map((r) => {
        const o = outs.filter((x) => x.event === id && x.at === r);
        return ((100 * o.reduce((a, x) => a + x.wins, 0)) / o.reduce((a, x) => a + x.n, 0)).toFixed(1).padStart(6);
      });
      console.log(`  ${win.join("")}  ${id}${id === "sale" ? "  (the CPU never sells)" : ""}`);
    }
    return;
  }
  if (args.includes("--commanders")) {
    // Each against a random other one, the target 47-53%. Split into parts to share the cores.
    const PARTS = 4;
    const rows = [
      ...COMMANDERS.map((c) => ({ cmd: c.id, label: c.id })),
      { cmd: "none", label: "(no commander: what doing nothing scores)" },
      // What a plan adds: a support on both rows, and a side that saves its gold.
      { cmd: "chaplain", seed: "herald", label: "chaplain, a Herald on both rows" },
      { cmd: "chaplain", seed: "warden", label: "chaplain, a Warden on both rows" },
      { cmd: "banker", save: true, label: "banker, saving 12 gold" },
      { cmd: "gambler", save: true, label: "(gambler, saving 12 gold, to compare)" },
    ];
    const outs = await run(rows.flatMap((r) => Array.from({ length: PARTS }, () => ({ cmd: r.cmd, seed: r.seed, save: r.save, hp, at, n: Math.ceil(n / PARTS) }))));
    console.log(`commanders, each against a random other · ♥${hp} · ${n} matches each (±${(98 / Math.sqrt(n)).toFixed(1)})`);
    for (const r of rows) {
      const mine = outs.filter((o) => o.cmd === r.cmd && o.seed === r.seed && o.save === r.save);
      console.log(`  ${((100 * mine.reduce((a, o) => a + o.wins, 0)) / mine.reduce((a, o) => a + o.n, 0)).toFixed(1).padStart(5)}%  ${r.label}`);
    }
    return;
  }
  const asked = args.find((a) => !a.startsWith("--"))?.split(",");
  for (const id of asked ?? []) if (!defOf(id)) throw new Error(`no offered upgrade "${id}"`);
  const ids = asked ?? OFFERED_AUGMENTS.filter((a) => !flag("rarity") || rarityOf(a) === flag("rarity")).map((a) => a.id);
  const outs = await run(ids.map((grant) => ({ grant, hp, at, n })));
  console.log(`one upgrade at round ${at} against none · ♥${hp} · ${n} matches each (±${(98 / Math.sqrt(n)).toFixed(1)})`);
  for (const r of ["silver", "gold", "prismatic"] as const) {
    const rows = outs.filter((o) => rarityOf(defOf(o.grant!)) === r).map((o) => ({ id: o.grant!, win: (100 * o.wins) / o.n })).sort((a, b) => b.win - a.win);
    if (!rows.length) continue;
    const [lo, hi] = BANDS[r];
    console.log(`\n${r} (band ${lo}-${hi}%)`);
    for (const { id, win } of rows)
      console.log(`  ${win.toFixed(1).padStart(5)}%  ${id}${UNJUDGED.has(id) ? "  (the CPU can't show this one)" : win > hi ? "  ▲ strong" : win < lo ? "  ▼ weak" : ""}`);
  }
}
