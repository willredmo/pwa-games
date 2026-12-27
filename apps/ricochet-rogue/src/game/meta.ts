// Progress between runs: shards, Workshop unlocks, creases, the album,
// achievements and the daily fold. Unlocks widen what runs can roll; they
// never make a run stronger by themselves.

import { BASE_KINDS, FOLDS, KINDS, type Kind, type Pool } from "./content";

export interface Meta {
  v: 1;
  shards: number;
  kinds: Kind[];
  packs: string[];
  folds: string[];
  styles: string[];
  /** Highest crease unlocked (0 = only standard). */
  crease: number;
  album: Record<string, { torn: number; best: number }>;
  trophies: string[];
  ach: string[];
  seenBricks: string[];
  tutorialDone: boolean;
  /** Daily Fold results by date: best stages cleared, won, tries. */
  daily: Record<string, { best: number; won: boolean; tries?: number }>;
  stats: { runs: number; wins: number; bricks: number; bestTurn: number; maxChain: number; endlessBricks: number; bestDepth: number };
}

export const newMeta = (): Meta => ({
  v: 1, shards: 0, kinds: BASE_KINDS.slice(), packs: ["base"], folds: ["classic"], styles: ["classic"], crease: 0, album: {}, trophies: [], ach: [],
  seenBricks: [], tutorialDone: false, daily: {}, stats: { runs: 0, wins: 0, bricks: 0, bestTurn: 0, maxChain: 0, endlessBricks: 0, bestDepth: 0 },
});

export const poolOf = (m: Meta): Pool => ({ kinds: m.kinds, packs: m.packs });

export interface ShopItem { id: string; kind: "ball" | "pack" | "fold" | "style"; name: string; desc: string; cost: number }
export const PACKS: { id: string; name: string; desc: string; cost: number }[] = [
  { id: "A", name: "Relic pack: Stationery", desc: "Puffed Paper, Spare Sheets, Paper Weight, Kindling, Last Word.", cost: 6 },
  { id: "B", name: "Relic pack: Geometry", desc: "Corner Pocket, Paper Cut, Recycler, Blast Radius, More Pieces.", cost: 8 },
  { id: "C", name: "Relic pack: Calligraphy", desc: "Sharp Edge, Golden Ratio, Ink Master, Echo Chamber, Lucky Coin.", cost: 10 },
  { id: "D", name: "Relic pack: Fireworks", desc: "Big Bang, Momentum, Second Wind.", cost: 12 },
];
export const STYLES: { id: string; name: string; desc: string; cost: number }[] = [
  { id: "classic", name: "Classic", desc: "Squares, the way it started.", cost: 0 },
  { id: "tri", name: "Triangles", desc: "Half-cell triangles everywhere: odd angles, wild bounces.", cost: 4 },
  { id: "hex", name: "Hex", desc: "A honeycomb grid.", cost: 6 },
  { id: "speed", name: "Speed", desc: "Rows also drop every 8 seconds while you aim.", cost: 6 },
];

export function workshopItems(m: Meta): ShopItem[] {
  const out: ShopItem[] = [];
  for (const k of Object.keys(KINDS) as Kind[]) if (KINDS[k].cost > 0 && !m.kinds.includes(k)) out.push({ id: k, kind: "ball", name: KINDS[k].name, desc: KINDS[k].desc, cost: KINDS[k].cost });
  for (const p of PACKS) if (!m.packs.includes(p.id)) out.push({ id: p.id, kind: "pack", name: p.name, desc: p.desc, cost: p.cost });
  for (const f of FOLDS) if (f.cost > 0 && !m.folds.includes(f.id)) out.push({ id: f.id, kind: "fold", name: `Starting fold: ${f.name}`, desc: f.desc, cost: f.cost });
  for (const s of STYLES) if (s.cost > 0 && !m.styles.includes(s.id)) out.push({ id: s.id, kind: "style", name: `Endless style: ${s.name}`, desc: s.desc, cost: s.cost });
  return out.sort((a, b) => a.cost - b.cost);
}

export function buyItem(m: Meta, it: ShopItem): boolean {
  if (m.shards < it.cost) return false;
  m.shards -= it.cost;
  if (it.kind === "ball") m.kinds.push(it.id as Kind);
  else if (it.kind === "pack") m.packs.push(it.id);
  else if (it.kind === "fold") m.folds.push(it.id);
  else m.styles.push(it.id);
  return true;
}

export interface Ach { id: string; name: string; desc: string }
export const ACHIEVEMENTS: Ach[] = [
  { id: "first", name: "First crease", desc: "Clear your first stage." },
  { id: "oneshot", name: "One fold", desc: "Clear a stage in a single shot." },
  { id: "act1", name: "Off the desk", desc: "Beat the Paper Crane Matriarch." },
  { id: "act2", name: "Through the garden", desc: "Beat the Koi Spirit." },
  { id: "act3", name: "Temple keeper", desc: "Beat the Lantern Dragon." },
  { id: "win", name: "Unfolded", desc: "Beat The Folding." },
  { id: "win5", name: "Paper master", desc: "Win at Crease 5 or higher." },
  { id: "win10", name: "Ten creases", desc: "Win at Crease 10." },
  { id: "nospecial", name: "Plain paper", desc: "Win with only Basic balls." },
  { id: "norelic", name: "Bare hands", desc: "Beat an act boss with no relics." },
  { id: "flawless", name: "Not a scratch", desc: "Beat an act without losing a heart." },
  { id: "elite5", name: "Elite folder", desc: "Beat 5 elites in one run." },
  { id: "chain50", name: "Paper storm", desc: "Tear 50 bricks in one shot." },
  { id: "chain100", name: "Confetti", desc: "Tear 100 bricks in one shot." },
  { id: "volley50", name: "Big volley", desc: "Fire 50 balls in one shot." },
  { id: "volley100", name: "Paper army", desc: "Fire 100 balls in one shot." },
  { id: "rich", name: "Pocket money", desc: "Hold 100 coins at once." },
  { id: "relics10", name: "Collector", desc: "Hold 10 relics in one run." },
  { id: "allballs", name: "Mixed bag", desc: "Hold 6 different ball types at once." },
  { id: "bricks1k", name: "A thousand tears", desc: "Tear 1,000 bricks in all." },
  { id: "bricks10k", name: "Paper mill", desc: "Tear 10,000 bricks in all." },
  { id: "end25", name: "Holding on", desc: "Reach turn 25 in Endless." },
  { id: "end50", name: "Deep stack", desc: "Reach turn 50 in Endless." },
  { id: "end100", name: "Bottomless", desc: "Reach turn 100 in Endless." },
  { id: "bossrow", name: "Gold bar", desc: "Tear an Endless boss row." },
  { id: "daily", name: "Daily folder", desc: "Finish a daily fold." },
  { id: "dailywin", name: "Daily winner", desc: "Win a daily fold." },
  { id: "event", name: "Curious", desc: "Visit 10 events (in all)." },
  { id: "shopper", name: "Shopper", desc: "Buy 5 things in one shop visit… or across a run." },
  { id: "workshop", name: "Tinkerer", desc: "Unlock something in the Workshop." },
];
export const achById = (id: string) => ACHIEVEMENTS.find((a) => a.id === id);

type Listener = (a: Ach) => void;
let listener: Listener | null = null;
export const onAchievement = (l: Listener | null) => { listener = l; };

/** Grants an achievement once. Returns true if it is new. */
export function award(m: Meta, id: string): boolean {
  if (m.ach.includes(id)) return false;
  m.ach.push(id);
  const a = achById(id);
  if (a) listener?.(a);
  return true;
}

export function recordTorn(m: Meta, design: string, shots: number): void {
  const e = m.album[design] ?? { torn: 0, best: 99 };
  e.torn++;
  e.best = Math.min(e.best, shots);
  m.album[design] = e;
}

/** Today's date as yyyy-mm-dd, local time. */
export function today(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function dailySeed(date: string): number {
  let h = 2166136261;
  for (const ch of date) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}
