// Boss behaviour: each boss shows an intent before every shot, and acts on it
// after that shot if it still stands. Intents change the board between shots
// only (nothing moves while balls fly).

import { BOARD, type Vec, closestOnPoly, ngon, rng, rotPts } from "./geom";
import { type Brick, Sim, makeBrick, moveBrick, setPts } from "./engine";
import { PAPER } from "./stages";

export type IntentId = "heal" | "fold" | "chicks" | "swim" | "ripple" | "splash" | "breathe" | "coil" | "glow";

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
};

export interface BossDef { id: string; name: string; design: string; intents: IntentId[]; desc: string }
export const BOSSES: BossDef[] = [
  { id: "matriarch", name: "Paper Crane Matriarch", design: "matriarch", intents: ["fold", "chicks", "heal"], desc: "Shields her wings and calls in chicks." },
  { id: "koi", name: "Koi Spirit", design: "koi", intents: ["swim", "ripple", "splash"], desc: "Circles the pond and refills its ring." },
  { id: "dragon", name: "Lantern Dragon", design: "dragon", intents: ["breathe", "coil", "glow"], desc: "Breathes firecrackers and hides behind lanterns." },
];
/** The Folding: three phases, each one of the act bosses with more intents. */
export const FINAL_PHASES: BossDef[] = [
  { id: "final1", name: "The Folding · I", design: "matriarch", intents: ["fold", "chicks", "splash", "heal"], desc: "The crane unfolds." },
  { id: "final2", name: "The Folding · II", design: "koi", intents: ["swim", "ripple", "breathe"], desc: "The koi unfolds." },
  { id: "final3", name: "The Folding · III", design: "dragon", intents: ["coil", "glow", "breathe", "heal"], desc: "The dragon unfolds." },
];
export const bossById = (id: string) => [...BOSSES, ...FINAL_PHASES].find((b) => b.id === id) ?? BOSSES[0];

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
      for (const b of sim.bricks) if (b.alive && b !== core) setPts(b, rotPts(b.pts, o, Math.PI / 6));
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
    case "glow": {
      const dead = () => sim.bricks.filter((b) => b.role === "lantern" && !b.alive).length >= 2;
      if (!dead()) { core.immune = true; sim.guardCheck = dead; core.ver++; }
      break;
    }
  }
  sim.markDirty();
}
