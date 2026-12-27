// Boss behaviour: each boss shows an intent before every shot, and acts on it
// after that shot if it still stands. Intents change the board between shots;
// some bosses also have pieces that drift while balls fly (designs3.ts).
// Worlds (ENVS) group three act bosses and a three-phase final.

import { BOARD, type Vec, closestOnPoly, ngon, rng } from "./geom";
import { type Brick, Sim, makeBrick, moveBrick, rotBrick } from "./engine";
import { PAPER } from "./stages";

export type IntentId = "heal" | "fold" | "chicks" | "swim" | "ripple" | "splash" | "breathe" | "coil" | "glow"
  | "shell" | "pinch" | "spout" | "dive" | "sting" | "pulse" | "gust" | "thunder" | "rain" | "eclipse";

export interface BossCtx { sim: Sim; core: Brick; crease: number; turn: number; seed: number }

export const INTENTS: Record<IntentId, { name: string; desc: string }> = {
  heal: { name: "Mend", desc: "The core heals 8%." },
  fold: { name: "Fold wings", desc: "Wing bricks turn to card stock for a shot." },
  chicks: { name: "Call chicks", desc: "Three small cranes appear." },
  swim: { name: "Swim", desc: "The whole pond turns." },
  ripple: { name: "Ripple", desc: "Torn ring bricks fold back." },
  splash: { name: "Splash", desc: "A brick turns to ink: the aim guide shortens." },
  breathe: { name: "Breathe fire", desc: "Firecrackers appear." },
  coil: { name: "Coil", desc: "The dragon's body shifts sideways." },
  glow: { name: "Glow", desc: "The core is shielded until 2 lanterns are torn." },
  shell: { name: "Hide in shell", desc: "Shell bricks turn to card stock for a shot." },
  pinch: { name: "Regrow claws", desc: "Torn claw bricks come back at half strength." },
  spout: { name: "Spout", desc: "Water drops splash down as new bricks." },
  dive: { name: "Dive", desc: "The core is shielded until 2 fins are torn." },
  sting: { name: "Sting", desc: "Torn tentacle bricks grow back at half strength." },
  pulse: { name: "Pulse", desc: "The jelly bobs up or down." },
  gust: { name: "Gust", desc: "Next shot is windy: watch the aim line sway." },
  thunder: { name: "Thunder", desc: "Lightning turns 2 bricks to card stock." },
  rain: { name: "Rain", desc: "Raindrops fall and drift while balls fly." },
  eclipse: { name: "Eclipse", desc: "The core is shielded until 3 circling stars are torn." },
};

export interface BossDef { id: string; name: string; design: string; intents: IntentId[]; desc: string }
export const BOSSES: BossDef[] = [
  { id: "matriarch", name: "Paper Crane Matriarch", design: "matriarch", intents: ["fold", "chicks", "heal"], desc: "Shields her wings and calls in chicks." },
  { id: "koi", name: "Koi Spirit", design: "koi", intents: ["swim", "ripple", "splash"], desc: "Circles the pond and refills its ring." },
  { id: "dragon", name: "Lantern Dragon", design: "dragon", intents: ["breathe", "coil", "glow"], desc: "Breathes firecrackers and hides behind lanterns." },
];
export const SEA_BOSSES: BossDef[] = [
  { id: "crab", name: "Hermit Crab", design: "crab", intents: ["shell", "pinch", "heal"], desc: "Hides in its shell and regrows its claws." },
  { id: "jelly", name: "Moon Jelly", design: "moonjelly", intents: ["sting", "pulse", "splash"], desc: "Its tentacles sway while your balls fly, and grow back." },
  { id: "whale", name: "Paper Whale", design: "whale", intents: ["spout", "dive", "heal"], desc: "Spouts new bricks and dives out of reach." },
];
export const SKY_BOSSES: BossDef[] = [
  { id: "owl", name: "Paper Owl", design: "owl", intents: ["fold", "gust", "heal"], desc: "Folds its wings and calls up gusts." },
  { id: "storm", name: "Storm Cloud", design: "storm", intents: ["thunder", "rain", "heal"], desc: "Lightning stiffens bricks; raindrops drift." },
  { id: "moth", name: "Moon Moth", design: "moth", intents: ["eclipse", "splash", "heal"], desc: "Stars circle it while your balls fly; tear them to reach the core." },
];
/** The Folding: three phases, each one of the act bosses with more intents. */
export const FINAL_PHASES: BossDef[] = [
  { id: "final1", name: "The Folding · I", design: "matriarch", intents: ["fold", "chicks", "splash", "heal"], desc: "The crane unfolds." },
  { id: "final2", name: "The Folding · II", design: "koi", intents: ["swim", "ripple", "breathe"], desc: "The koi unfolds." },
  { id: "final3", name: "The Folding · III", design: "dragon", intents: ["coil", "glow", "breathe", "heal"], desc: "The dragon unfolds." },
];
export const SEA_FINAL: BossDef[] = [
  { id: "undertow1", name: "The Undertow · I", design: "crab", intents: ["shell", "pinch", "splash", "heal"], desc: "The crab rises from the deep." },
  { id: "undertow2", name: "The Undertow · II", design: "moonjelly", intents: ["sting", "pulse", "spout"], desc: "The jelly rises from the deep." },
  { id: "undertow3", name: "The Undertow · III", design: "whale", intents: ["dive", "spout", "pinch", "heal"], desc: "The whale rises from the deep." },
];
export const SKY_FINAL: BossDef[] = [
  { id: "eclipse1", name: "The Eclipse · I", design: "owl", intents: ["fold", "gust", "splash", "heal"], desc: "The owl darkens the sky." },
  { id: "eclipse2", name: "The Eclipse · II", design: "storm", intents: ["thunder", "rain", "gust"], desc: "The storm darkens the sky." },
  { id: "eclipse3", name: "The Eclipse · III", design: "moth", intents: ["eclipse", "rain", "gust", "heal"], desc: "The moth darkens the sky." },
];

/** A world: three acts with a boss each, then a three-phase final. */
export interface Env { id: string; name: string; blurb: string; acts: string[]; bosses: BossDef[]; final: BossDef[]; desk: string }
export const ENVS: Env[] = [
  { id: "house", name: "The Paper House", blurb: "Desk, garden and temple.", acts: ["", "The Desk", "The Garden", "The Temple", "The Folding"], bosses: BOSSES, final: FINAL_PHASES, desk: "#e4d9c6" },
  { id: "sea", name: "The Paper Sea", blurb: "Harbour, reef and the deep. Tentacles sway as you shoot.", acts: ["", "The Harbour", "The Reef", "The Deep", "The Undertow"], bosses: SEA_BOSSES, final: SEA_FINAL, desk: "#cfdcdc" },
  { id: "sky", name: "The Paper Sky", blurb: "Rooftops, clouds and stars. Gusts and circling stars.", acts: ["", "The Rooftops", "The Clouds", "The Stars", "The Eclipse"], bosses: SKY_BOSSES, final: SKY_FINAL, desk: "#dcdbe8" },
];
export const envById = (id?: string): Env => ENVS.find((e) => e.id === id) ?? ENVS[0];

const ALL_BOSSES = ENVS.flatMap((e) => [...e.bosses, ...e.final]);
export const bossById = (id: string) => ALL_BOSSES.find((b) => b.id === id) ?? BOSSES[0];

/** What a shielded core waits for, from the guard bricks on the board (lanterns, fins or stars). */
export function guardFor(sim: Sim): (() => boolean) | undefined {
  const dead = (pre: string) => sim.bricks.filter((b) => b.role?.startsWith(pre) && !b.alive).length;
  if (sim.bricks.some((b) => b.role === "lantern")) return () => dead("lantern") >= 2;
  if (sim.bricks.some((b) => b.role === "fin")) return () => dead("fin") >= 2;
  if (sim.bricks.some((b) => b.role?.startsWith("star"))) return () => dead("star") >= 3;
  return undefined;
}

export const intentOf = (def: BossDef, turn: number): IntentId => def.intents[turn % def.intents.length];

/** Free spots in the upper board for new bricks. */
function freeSpots(sim: Sim, n: number, r: number, R: () => number): Vec[] {
  const out: Vec[] = [];
  for (let tries = 0; tries < 300 && out.length < n; tries++) {
    const x = r + 8 + R() * (BOARD.w - 2 * r - 16), y = 20 + R() * 380;
    if (sim.bricks.some((b) => b.alive && x + r + 4 > b.bb[0] && x - r - 4 < b.bb[2] && y + r + 4 > b.bb[1] && y - r - 4 < b.bb[3] && closestOnPoly(x, y, b.pts).d2 < (r + 4) ** 2)) continue;
    if (out.some((p) => Math.hypot(p[0] - x, p[1] - y) < r * 2.4)) continue;
    out.push([x, y]);
  }
  return out;
}

/** The boss acts after a shot. Returns a short line for the log. */
export function applyIntent(id: IntentId, c: BossCtx): void {
  const { sim, core } = c, R = rng(c.seed + c.turn * 97);
  const alive = sim.bricks.filter((b) => b.alive && b.type !== "wall");
  core.immune = false;
  sim.guardCheck = undefined;
  sim.gust = 0;
  const regrow = (pre: string) => { for (const b of sim.bricks) if (!b.alive && b.role?.startsWith(pre)) { b.alive = true; b.hp = Math.max(1, Math.ceil(b.max / 2)); b.ver++; } };
  const shield = () => { const g = guardFor(sim); if (g && !g()) { core.immune = true; sim.guardCheck = g; core.ver++; } };
  switch (id) {
    case "heal": {
      const amt = Math.round(core.max * 0.08 * (c.crease >= 2 ? 2 : 1));
      core.hp = Math.min(core.max, core.hp + amt);
      break;
    }
    case "fold":
      for (const b of alive) if (b.role?.startsWith("wing")) { b.tempArm = 1; b.ver++; }
      break;
    case "chicks": {
      for (const [x, y] of freeSpots(sim, 3, 13, R)) {
        const b = makeBrick(sim.bricks.length, ngon(x, y, 13, 3, -Math.PI / 2), Math.max(2, Math.round(core.max * 0.06)), PAPER.pink);
        b.role = "chick";
        sim.bricks.push(b);
      }
      break;
    }
    case "swim": {
      const o = core.c;
      for (const b of sim.bricks) if (b.alive && b !== core) rotBrick(b, o, Math.PI / 6);
      break;
    }
    case "ripple":
      for (const b of sim.bricks) if (!b.alive && b.role === "ring") { b.alive = true; b.hp = Math.max(1, Math.ceil(b.max / 2)); b.ver++; }
      break;
    case "splash": {
      const pool = alive.filter((b) => b !== core && b.type !== "ink");
      const b = pool[Math.floor(R() * pool.length)];
      if (b) { b.type = "ink"; b.color = "#3a3f58"; b.ver++; }
      break;
    }
    case "breathe": {
      const avg = alive.reduce((s, b) => s + b.max, 0) / Math.max(1, alive.length);
      for (const [x, y] of freeSpots(sim, 4, 11, R)) {
        const b = makeBrick(sim.bricks.length, ngon(x, y, 11, 4, Math.PI / 4), Math.max(1, Math.round(avg * 0.4)), PAPER.black, "tnt");
        b.role = "fire";
        sim.bricks.push(b);
      }
      break;
    }
    case "coil": {
      const body = sim.bricks.filter((b) => b.alive && (b.role?.startsWith("body") || b === core || b.role === "whisker"));
      if (!body.length) break;
      const x0 = Math.min(...body.map((b) => b.bb[0])), x1 = Math.max(...body.map((b) => b.bb[2]));
      let dx = c.turn % 2 ? 26 : -26;
      if (x0 + dx < 4) dx = Math.abs(dx);
      if (x1 + dx > BOARD.w - 4) dx = -Math.abs(dx);
      for (const b of body) moveBrick(b, dx, 0);
      break;
    }
    case "glow":
    case "dive":
    case "eclipse":
      shield();
      break;
    case "shell":
      for (const b of alive) if (b.role?.startsWith("shell")) { b.tempArm = 1; b.ver++; }
      break;
    case "pinch":
      regrow("claw");
      break;
    case "sting":
      regrow("tent");
      break;
    case "spout": {
      for (const [x, y] of freeSpots(sim, 4, 11, R)) {
        const b = makeBrick(sim.bricks.length, [[x, y - 13], [x + 9, y + 2], [x, y + 11], [x - 9, y + 2]], Math.max(2, Math.round(core.max * 0.05)), PAPER.sky);
        b.role = "drop";
        sim.bricks.push(b);
      }
      break;
    }
    case "pulse": {
      const body = sim.bricks.filter((b) => b.alive);
      const y0 = Math.min(...body.map((b) => b.bb[1])), y1 = Math.max(...body.map((b) => b.bb[3]));
      let dy = c.turn % 2 ? 24 : -24;
      if (y0 + dy < 8) dy = Math.abs(dy);
      if (y1 + dy > BOARD.h - 120) dy = -Math.abs(dy);
      for (const b of body) moveBrick(b, 0, dy);
      break;
    }
    case "gust":
      sim.gust = R() < 0.5 ? -1 : 1;
      break;
    case "thunder": {
      const pool = alive.filter((b) => b !== core && b.type !== "arm" && b.type !== "gold");
      for (let i = 0; i < 2 && pool.length; i++) {
        const b = pool.splice(Math.floor(R() * pool.length), 1)[0];
        b.type = "arm"; b.color = "#9aa1a6"; b.ver++;
      }
      break;
    }
    case "rain": {
      for (const [x, y] of freeSpots(sim, 5, 9, R).filter(([, y]) => y > 120)) {
        const pts: Vec[] = [[x, y - 11], [x + 7, y + 2], [x, y + 9], [x - 7, y + 2]];
        const b = makeBrick(sim.bricks.length, pts, Math.max(1, Math.round(core.max * 0.04)), PAPER.blue);
        b.role = "drop";
        b.drift = { ax: 1, ay: 0, amp: 22, w: 1.4, t: R() * 4, base: pts };
        sim.bricks.push(b);
      }
      break;
    }
  }
  sim.markDirty();
}
