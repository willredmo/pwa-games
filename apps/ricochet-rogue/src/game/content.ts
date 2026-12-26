// Projectiles, relics, starting folds, difficulty creases, and the rewards
// built from them. Everything is a data table keyed by id; what a run can roll
// is limited to what the player has unlocked in the Workshop (meta.ts).

import { PAPER } from "./stages";

export type Kind = "basic" | "heavy" | "split" | "bomb" | "pierce" | "ember" | "plane" | "pin" | "boomerang" | "echo" | "magnet" | "lantern";

export interface KindDef { name: string; color: string; desc: string; up: string; r: number; dmg: number; speed: number; cost: number }
export const KINDS: Record<Kind, KindDef> = {
  basic: { name: "Basic", color: PAPER.red, desc: "1 damage per hit.", up: "", r: 5, dmg: 1, speed: 1, cost: 0 },
  heavy: { name: "Heavy", color: PAPER.gold, desc: "Big and slow: 3 damage per hit.", up: "5 damage per hit.", r: 7.5, dmg: 3, speed: 0.82, cost: 0 },
  split: { name: "Splitter", color: PAPER.teal, desc: "Splits into 3 balls on its first hit.", up: "Splits into 5.", r: 5.5, dmg: 1, speed: 1, cost: 0 },
  bomb: { name: "Bomb", color: PAPER.black, desc: "Bursts on its first hit, damaging everything close by.", up: "Bursts on its first two hits.", r: 6, dmg: 1, speed: 0.95, cost: 0 },
  pierce: { name: "Piercer", color: PAPER.blue, desc: "Cuts through the first 3 bricks it touches.", up: "Cuts through 6.", r: 5, dmg: 1, speed: 1.1, cost: 0 },
  ember: { name: "Ember", color: PAPER.orange, desc: "Sets bricks alight: damage after each of the next 3 shots.", up: "Burning spreads to a neighbour.", r: 5.5, dmg: 1, speed: 1, cost: 0 },
  plane: { name: "Paper Plane", color: PAPER.sky, desc: "Glides toward the nearest brick.", up: "Glides toward the toughest brick.", r: 5, dmg: 1, speed: 0.95, cost: 4 },
  pin: { name: "Pin", color: "#9aa1a6", desc: "Very fast and thin; full damage to card stock.", up: "Also cuts through 3 bricks.", r: 3.5, dmg: 1, speed: 1.45, cost: 4 },
  boomerang: { name: "Boomerang", color: PAPER.plum, desc: "Flies back up once when it would land.", up: "Flies back up twice.", r: 5.5, dmg: 1, speed: 1, cost: 6 },
  echo: { name: "Echo", color: PAPER.pink, desc: "Becomes a copy of the ball fired before it.", up: "Becomes two copies.", r: 5, dmg: 1, speed: 1, cost: 6 },
  magnet: { name: "Magnet", color: PAPER.mint, desc: "Pulls in pick-ups it passes.", up: "Pulls from twice as far.", r: 5.5, dmg: 1, speed: 1, cost: 5 },
  lantern: { name: "Lantern", color: "#f6c453", desc: "Lights bricks it hits: lit bricks take +1 from every hit this shot and next.", up: "Light lasts two more shots.", r: 6, dmg: 1, speed: 0.95, cost: 8 },
};
export const KIND_ORDER: Kind[] = ["basic", "heavy", "split", "bomb", "pierce", "ember", "plane", "pin", "boomerang", "echo", "magnet", "lantern"];
export const BASE_KINDS: Kind[] = ["basic", "heavy", "split", "bomb", "pierce", "ember"];

export type Rarity = "common" | "uncommon" | "rare" | "boss";
export type PerkId =
  | "charge" | "sight" | "thrift" | "salvage" | "heavyPaper" | "wideMouth" | "thickStock" | "steadyHand" | "puffed" | "spareSheet" | "paperWeight" | "kindling"
  | "crit" | "chain" | "first" | "magnet" | "tempo" | "lastWord" | "cornerPocket" | "paperCut" | "recycler" | "blast" | "splitMore" | "sharpEdge"
  | "origamiHeart" | "foldHalf" | "thousandCranes" | "goldenRatio" | "inkMaster" | "echoChamber" | "luckyCoin" | "bigBang" | "momentum" | "secondWind"
  | "dragonBreath" | "paperArmy" | "bonsai" | "craneWings" | "koiScale" | "lanternLight";

export interface PerkDef { name: string; desc: string; rarity: Rarity; max: number; glyph: string; pack: string; run?: boolean }
const C = "common", U = "uncommon", R = "rare", B = "boss";
export const PERKS: Record<PerkId, PerkDef> = {
  charge: { name: "Ricochet Charge", desc: "+1 damage for each wall bounce, up to +3.", rarity: C, max: 2, glyph: "⟲", pack: "base" },
  sight: { name: "Long Sight", desc: "The aim guide shows one more bounce.", rarity: C, max: 2, glyph: "◇", pack: "base" },
  thrift: { name: "Thrift", desc: "+1 shot per stage.", rarity: C, max: 2, glyph: "+", pack: "base", run: true },
  salvage: { name: "Salvage", desc: "+1 coin for every 4 bricks torn.", rarity: C, max: 2, glyph: "¢", pack: "base" },
  heavyPaper: { name: "Heavy Paper", desc: "Each stage starts with +1 Heavy for that stage.", rarity: C, max: 2, glyph: "▲", pack: "base", run: true },
  wideMouth: { name: "Wide Mouth", desc: "+1 squares give 2 balls.", rarity: C, max: 1, glyph: "⊔", pack: "base" },
  thickStock: { name: "Thick Stock", desc: "+3 coins for every stage cleared.", rarity: C, max: 2, glyph: "▤", pack: "base", run: true },
  steadyHand: { name: "Steady Hand", desc: "+1 shot against elites and bosses.", rarity: C, max: 1, glyph: "✋", pack: "base", run: true },
  puffed: { name: "Puffed Paper", desc: "Every ball is 20% bigger.", rarity: C, max: 1, glyph: "◯", pack: "A" },
  spareSheet: { name: "Spare Sheets", desc: "Take 6 Basic balls now.", rarity: C, max: 3, glyph: "❐", pack: "A" },
  paperWeight: { name: "Paper Weight", desc: "Heavy balls deal +2.", rarity: C, max: 2, glyph: "■", pack: "A" },
  kindling: { name: "Kindling", desc: "Burning bricks take +2 more each shot.", rarity: C, max: 2, glyph: "♨", pack: "A" },
  crit: { name: "Sharp Crease", desc: "Each hit has a 12% chance to deal triple damage.", rarity: U, max: 2, glyph: "✦", pack: "base" },
  chain: { name: "Chain Reaction", desc: "A torn brick deals 2 damage to bricks touching it.", rarity: U, max: 2, glyph: "✸", pack: "base" },
  first: { name: "First Strike", desc: "The first ball of each volley deals ×3.", rarity: U, max: 1, glyph: "①", pack: "base" },
  magnet: { name: "Magnet", desc: "Pick-ups pull toward passing balls.", rarity: U, max: 1, glyph: "∪", pack: "base" },
  tempo: { name: "Tempo", desc: "Volleys fire twice as fast.", rarity: U, max: 1, glyph: "»", pack: "base" },
  lastWord: { name: "Last Word", desc: "The last ball of each volley deals ×5.", rarity: U, max: 1, glyph: "⑩", pack: "A" },
  cornerPocket: { name: "Corner Pocket", desc: "A ball that hits a top corner deals +3 on its next hit.", rarity: U, max: 2, glyph: "◸", pack: "B" },
  paperCut: { name: "Paper Cut", desc: "A brick under 20% of its number tears at the next hit (not cores).", rarity: U, max: 1, glyph: "✂", pack: "B" },
  recycler: { name: "Recycler", desc: "A ball that lands has a 10% chance to fire again.", rarity: U, max: 2, glyph: "♻", pack: "B" },
  blast: { name: "Blast Radius", desc: "Bombs and firecrackers reach 50% farther.", rarity: U, max: 1, glyph: "◎", pack: "B" },
  splitMore: { name: "More Pieces", desc: "Splitters make 2 more balls.", rarity: U, max: 1, glyph: "⁂", pack: "B" },
  sharpEdge: { name: "Sharp Edge", desc: "Every hit on card stock deals 2.", rarity: U, max: 1, glyph: "⟋", pack: "C" },
  origamiHeart: { name: "Origami Heart", desc: "+1 heart, and mend one now.", rarity: R, max: 2, glyph: "♥", pack: "base", run: true },
  foldHalf: { name: "Fold in Half", desc: "Each shot fires your volley twice; −1 shot per stage.", rarity: R, max: 1, glyph: "⧉", pack: "base", run: true },
  thousandCranes: { name: "Thousand Cranes", desc: "Each torn brick has a 2% chance to add a Basic ball for the run.", rarity: R, max: 1, glyph: "❦", pack: "base" },
  goldenRatio: { name: "Golden Ratio", desc: "Every 8th ball is a Heavy.", rarity: R, max: 1, glyph: "φ", pack: "C" },
  inkMaster: { name: "Ink Master", desc: "The aim guide shows three more bounces.", rarity: R, max: 1, glyph: "✒", pack: "C" },
  echoChamber: { name: "Echo Chamber", desc: "Echo balls become two copies.", rarity: R, max: 1, glyph: "≋", pack: "C" },
  luckyCoin: { name: "Lucky Coin", desc: "Rare rewards turn up more and coin pick-ups are worth double.", rarity: R, max: 1, glyph: "✪", pack: "C" },
  bigBang: { name: "Big Bang", desc: "Firecracker bricks deal triple damage.", rarity: R, max: 1, glyph: "✺", pack: "D" },
  momentum: { name: "Momentum", desc: "A ball gains +1 damage for every 3 bricks it hits (up to +4).", rarity: R, max: 1, glyph: "➚", pack: "D" },
  secondWind: { name: "Second Wind", desc: "Once per stage, a free extra shot instead of losing a heart.", rarity: R, max: 1, glyph: "⤴", pack: "D", run: true },
  dragonBreath: { name: "Dragon's Breath", desc: "Every ball sets bricks alight. −1 shot per stage.", rarity: B, max: 1, glyph: "🜂", pack: "boss", run: true },
  paperArmy: { name: "Paper Army", desc: "+20 Basic balls. No more special-ball rewards.", rarity: B, max: 1, glyph: "⚑", pack: "boss" },
  bonsai: { name: "Bonsai", desc: "Double coins from everything. Shop prices ×1.5.", rarity: B, max: 1, glyph: "♣", pack: "boss", run: true },
  craneWings: { name: "Crane Wings", desc: "Balls bounce off the floor once. −1 heart.", rarity: B, max: 1, glyph: "⋀", pack: "boss" },
  koiScale: { name: "Koi Scale", desc: "+1 shot per stage. Bricks have 15% more.", rarity: B, max: 1, glyph: "◈", pack: "boss", run: true },
  lanternLight: { name: "Lantern Light", desc: "Every hit lights the brick (+1 from all hits). The launcher stays in the middle.", rarity: B, max: 1, glyph: "☀", pack: "boss" },
};
export const RARITY_COLOR: Record<Rarity, string> = { common: "#b9a989", uncommon: PAPER.teal, rare: PAPER.plum, boss: PAPER.red };

export type Loadout = Record<Kind, number>;
export const emptyLoadout = (): Loadout => Object.fromEntries(KIND_ORDER.map((k) => [k, 0])) as Loadout;
export type Perks = Partial<Record<PerkId, number>>;

/** Starting loadouts, picked when starting a run. */
export interface Fold { id: string; name: string; desc: string; balls: Partial<Loadout>; perks?: Perks; shots?: number; cost: number }
export const FOLDS: Fold[] = [
  { id: "classic", name: "Classic", desc: "10 Basic balls.", balls: { basic: 10 }, cost: 0 },
  { id: "heavy", name: "Heavy Hand", desc: "6 Basic and 2 Heavy.", balls: { basic: 6, heavy: 2 }, cost: 5 },
  { id: "spray", name: "Spray", desc: "16 Basic, but one fewer shot per stage.", balls: { basic: 16 }, shots: -1, cost: 5 },
  { id: "fuse", name: "Fuse", desc: "8 Basic, a Bomb and Chain Reaction.", balls: { basic: 8, bomb: 1 }, perks: { chain: 1 }, cost: 8 },
];

/** Difficulty levels; each adds its rule to all below it. */
export const CREASES: string[] = [
  "Standard rules.",
  "Elites turn up more often.",
  "Bosses heal twice as much.",
  "Bricks have 10% more.",
  "Shops cost 25% more.",
  "Start with one fewer heart.",
  "Fewer +1 squares.",
  "Stage rewards offer two choices, not three.",
  "Bricks have 20% more (in total).",
  "Workshops can't mend hearts.",
  "One fewer shot per stage.",
];

export type Reward = { kind: "ball"; k: Kind; n: number } | { kind: "perk"; id: PerkId } | { kind: "upgrade"; k: Kind };

export function rewardTitle(r: Reward): string {
  return r.kind === "ball" ? `+${r.n} ${KINDS[r.k].name}` : r.kind === "upgrade" ? `${KINDS[r.k].name}+` : PERKS[r.id].name;
}
export function rewardDesc(r: Reward): string {
  return r.kind === "ball" ? KINDS[r.k].desc : r.kind === "upgrade" ? `Upgrade: ${KINDS[r.k].up}` : PERKS[r.id].desc;
}
export function rewardColor(r: Reward): string {
  return r.kind === "perk" ? RARITY_COLOR[PERKS[r.id].rarity] : KINDS[r.k].color;
}

const BALL_N: Record<Kind, number> = { basic: 4, heavy: 2, split: 2, bomb: 1, pierce: 2, ember: 2, plane: 2, pin: 3, boomerang: 2, echo: 1, magnet: 2, lantern: 1 };

export interface Pool { kinds: Kind[]; packs: string[] }
export interface RollOpts { mode: "run" | "endless"; count?: number; minRarity?: Rarity; boss?: boolean; noBalls?: boolean; upgrades?: Kind[]; owned?: Loadout }

/** Distinct rewards the player could still take. */
export function rollRewards(perks: Perks, rand: () => number, pool: Pool, o: RollOpts): Reward[] {
  const count = o.count ?? 3;
  const ok = (id: PerkId) => {
    const d = PERKS[id];
    if ((perks[id] ?? 0) >= d.max) return false;
    if (o.mode === "endless" && d.run) return false;
    return d.pack === "boss" ? !!o.boss : pool.packs.includes(d.pack);
  };
  if (o.boss) {
    const ids = (Object.keys(PERKS) as PerkId[]).filter((id) => PERKS[id].rarity === "boss" && ok(id));
    return shuffle(ids, rand).slice(0, count).map((id) => ({ kind: "perk", id }));
  }
  const out: Reward[] = [];
  const seen = new Set<string>();
  const key = (r: Reward) => (r.kind === "perk" ? r.id : r.kind + r.k);
  const lucky = perks.luckyCoin ? 0.08 : 0;
  for (let tries = 0; out.length < count && tries < 60; tries++) {
    let r: Reward | null = null;
    const roll = rand();
    const wantPerk = o.noBalls || perks.paperArmy ? true : roll < 0.45;
    if (!wantPerk) {
      const ks = pool.kinds.filter((k) => o.mode === "run" || k !== "echo");
      const upgradable = (o.upgrades ? ks.filter((k) => k !== "basic" && !o.upgrades!.includes(k) && (o.owned?.[k] ?? 0) > 0) : []);
      if (upgradable.length && rand() < 0.25) r = { kind: "upgrade", k: upgradable[Math.floor(rand() * upgradable.length)] };
      else {
        const k = ks[Math.floor(rand() * ks.length)];
        r = { kind: "ball", k, n: Math.max(1, Math.round(BALL_N[k] * (o.mode === "endless" ? 0.5 : 1))) };
      }
    } else {
      const q = rand();
      let rarity: Rarity = q < 0.1 + lucky ? "rare" : q < 0.4 + lucky ? "uncommon" : "common";
      if (o.minRarity === "uncommon" && rarity === "common" && out.length === 0) rarity = rand() < 0.75 ? "uncommon" : "rare";
      const ids = (Object.keys(PERKS) as PerkId[]).filter((id) => PERKS[id].rarity === rarity && ok(id));
      if (ids.length) r = { kind: "perk", id: ids[Math.floor(rand() * ids.length)] };
    }
    if (r && !seen.has(key(r))) { seen.add(key(r)); out.push(r); }
  }
  return out;
}

export function shuffle<T>(a: T[], rand: () => number): T[] {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

/** Applies a reward. Returns hearts to add (Origami Heart) so the run can apply them. */
export function applyReward(r: Reward, loadout: Loadout, perks: Perks, upgrades?: Kind[]): void {
  if (r.kind === "ball") loadout[r.k] += r.n;
  else if (r.kind === "upgrade") { if (upgrades && !upgrades.includes(r.k)) upgrades.push(r.k); }
  else {
    perks[r.id] = (perks[r.id] ?? 0) + 1;
    if (r.id === "spareSheet") loadout.basic += 6;
    if (r.id === "paperArmy") loadout.basic += 20;
  }
}
