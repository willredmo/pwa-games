// Projectiles, perks (relics) and the rewards built from them.

import { PAPER } from "./stages";

export type Kind = "basic" | "heavy" | "split" | "bomb" | "pierce" | "ember";

export interface KindDef { name: string; color: string; desc: string; r: number; dmg: number; speed: number }
export const KINDS: Record<Kind, KindDef> = {
  basic: { name: "Basic", color: PAPER.red, desc: "1 damage per hit.", r: 5, dmg: 1, speed: 1 },
  heavy: { name: "Heavy", color: PAPER.gold, desc: "Big and slow: 3 damage per hit.", r: 7.5, dmg: 3, speed: 0.82 },
  split: { name: "Splitter", color: PAPER.teal, desc: "Splits into 3 balls on its first hit.", r: 5.5, dmg: 1, speed: 1 },
  bomb: { name: "Bomb", color: PAPER.black, desc: "Bursts on its first hit: 4 damage to everything close by.", r: 6, dmg: 1, speed: 0.95 },
  pierce: { name: "Piercer", color: PAPER.blue, desc: "Cuts through the first 3 bricks it touches.", r: 5, dmg: 1, speed: 1.1 },
  ember: { name: "Ember", color: PAPER.orange, desc: "Sets bricks alight: 2 damage after each of the next 3 shots.", r: 5.5, dmg: 1, speed: 1 },
};
export const KIND_ORDER: Kind[] = ["basic", "heavy", "split", "bomb", "pierce", "ember"];

export type PerkId = "charge" | "sight" | "crit" | "chain" | "first" | "thrift" | "salvage" | "magnet" | "tempo";
export interface PerkDef { name: string; desc: string; color: string; max: number; glyph: string; endless?: boolean; run?: boolean }
export const PERKS: Record<PerkId, PerkDef> = {
  charge: { name: "Ricochet Charge", desc: "+1 damage for each wall bounce, up to +3.", color: PAPER.orange, max: 2, glyph: "⟲" },
  sight: { name: "Long Sight", desc: "The aim guide shows one more bounce.", color: PAPER.sky, max: 2, glyph: "◇" },
  crit: { name: "Sharp Crease", desc: "Each hit has a 12% chance to deal triple damage.", color: PAPER.red, max: 2, glyph: "✦" },
  chain: { name: "Chain Reaction", desc: "A broken brick deals 2 damage to bricks touching it.", color: PAPER.gold, max: 2, glyph: "✸" },
  first: { name: "First Strike", desc: "The first projectile of each volley deals ×3.", color: PAPER.plum, max: 1, glyph: "①" },
  thrift: { name: "Thrift", desc: "+1 shot per stage.", color: PAPER.teal, max: 2, glyph: "+", run: true },
  salvage: { name: "Salvage", desc: "+1 coin for every 4 bricks broken.", color: PAPER.kraft, max: 2, glyph: "¢" },
  magnet: { name: "Magnet", desc: "Pick-ups pull toward passing balls.", color: PAPER.mint, max: 1, glyph: "∪" },
  tempo: { name: "Tempo", desc: "Volleys fire twice as fast.", color: PAPER.pink, max: 1, glyph: "»" },
};

export type Loadout = Record<Kind, number>;
export const emptyLoadout = (): Loadout => ({ basic: 0, heavy: 0, split: 0, bomb: 0, pierce: 0, ember: 0 });
export type Perks = Partial<Record<PerkId, number>>;

export type Reward =
  | { kind: "ball"; k: Kind; n: number }
  | { kind: "perk"; id: PerkId };

export function rewardTitle(r: Reward): string {
  return r.kind === "ball" ? `+${r.n} ${KINDS[r.k].name}` : PERKS[r.id].name;
}
export function rewardDesc(r: Reward): string {
  return r.kind === "ball" ? KINDS[r.k].desc : PERKS[r.id].desc;
}
export function rewardColor(r: Reward): string {
  return r.kind === "ball" ? KINDS[r.k].color : PERKS[r.id].color;
}

const BALL_REWARDS: Reward[] = [
  { kind: "ball", k: "basic", n: 4 },
  { kind: "ball", k: "heavy", n: 2 },
  { kind: "ball", k: "split", n: 2 },
  { kind: "ball", k: "bomb", n: 1 },
  { kind: "ball", k: "pierce", n: 2 },
  { kind: "ball", k: "ember", n: 2 },
];

/** Three different rewards the player could still take. */
export function rollRewards(perks: Perks, rand: () => number, mode: "run" | "endless", count = 3): Reward[] {
  const pool: Reward[] = [];
  const scale = mode === "endless" ? 0.5 : 1;
  for (const r of BALL_REWARDS) if (r.kind === "ball") pool.push({ ...r, n: Math.max(1, Math.round(r.n * scale)) });
  for (const id of Object.keys(PERKS) as PerkId[]) {
    const d = PERKS[id];
    if ((perks[id] ?? 0) >= d.max) continue;
    if (mode === "endless" && d.run) continue;
    pool.push({ kind: "perk", id });
  }
  const out: Reward[] = [];
  while (out.length < count && pool.length) out.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  return out;
}

export function applyReward(r: Reward, loadout: Loadout, perks: Perks): void {
  if (r.kind === "ball") loadout[r.k] += r.n;
  else perks[r.id] = (perks[r.id] ?? 0) + 1;
}
