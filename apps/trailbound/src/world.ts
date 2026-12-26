// The world: one round island, 7600 units across, generated from a seed so it stays
// put between sessions. The camp is in the middle. A gentle meadow rings it, and past
// that the island splits into three regions: the Valley (south-west), Frostpeak (north)
// and the Emberlands (south-east). Danger rises with distance from the camp, equally in
// every direction (`tier`), so you can set off any way you like and the weak creatures
// are always the ones near home. Nothing blocks the way but the sea.
//
// Imports nothing, so every other module can use it.

export const WORLD_W = 7600;
export const WORLD_H = 7600;
export const CENTER: Pt = { x: 3800, y: 3800 };
/** Bump when camps or chests move: saves then match the dead by count instead of by place. */
export const LAYOUT = 2;

export interface Rect { x: number; y: number; w: number; h: number }
export interface Pt { x: number; y: number }

export type ObstacleKind = "tree" | "pine" | "rock" | "pillar" | "bush" | "snowpine" | "crystal" | "deadtree" | "spire";
export interface Obstacle { x: number; y: number; r: number; kind: ObstacleKind; tint: number }

export type RegionId = "valley" | "frost" | "ember";
export interface Theme {
  /** Trail edge and trail. */
  path: [string, string];
  /** Pond rim, body, highlight. */
  pond: [string, string, string];
  /** Boulders thrown by bosses: body, highlight. */
  rock: [string, string];
  /** Trees on the map. */
  wood: string;
  weather?: "snow" | "ash";
}
export interface Region { id: RegionId; name: string; boss: string; theme: Theme }
export const REGIONS: Record<RegionId, Region> = {
  valley: { id: "valley", name: "The Valley", boss: "golem", theme: { rock: ["#8f8d9b", "#a7a5b3"], path: ["#a9875a", "#c9a46c"], pond: ["#c9b27a", "#3d8fd1", "#4fa2e0"], wood: "#245a2c" } },
  frost: { id: "frost", name: "Frostpeak", boss: "wyrm", theme: { rock: ["#a5c0d8", "#dcecf8"], path: ["#a9b6c6", "#c6d0dc"], pond: ["#e9f4fb", "#8fcbe8", "#b5e2f5"], wood: "#4d7f86", weather: "snow" } },
  ember: { id: "ember", name: "The Emberlands", boss: "dragon", theme: { rock: ["#5a4a5e", "#7d6a80"], path: ["#5a4238", "#7d5f4d"], pond: ["#3a2420", "#f0641e", "#ffb03a"], wood: "#4a3432", weather: "ash" } },
};

export interface Zone {
  name: string;
  region: RegionId;
  /** Danger, 0 (camp) to 7 (the last lairs). Same tier, same difficulty, whichever way you went. */
  tier: number;
  grass: string;
  grass2: string;
  /** The camp: no fighting, fast healing. */
  safe?: boolean;
  /** Scenery: how much, and of what. */
  n: number;
  kinds: ObstacleKind[];
}
export const ZONES: Zone[] = [
  { name: "Village", region: "valley", tier: 0, grass: "#6dba57", grass2: "#77c461", n: 26, kinds: ["tree", "bush"], safe: true },
  { name: "Meadow", region: "valley", tier: 1, grass: "#5fae4e", grass2: "#69b957", n: 190, kinds: ["tree", "tree", "bush", "rock"] },
  { name: "Pinewood", region: "valley", tier: 2, grass: "#3f7d43", grass2: "#468a4a", n: 200, kinds: ["pine", "pine", "pine", "tree", "rock"] },
  { name: "Old Ruins", region: "valley", tier: 3, grass: "#8fa25a", grass2: "#9cb066", n: 190, kinds: ["pillar", "rock", "rock", "tree", "bush"] },
  { name: "Mistfen", region: "valley", tier: 4, grass: "#55775f", grass2: "#628570", n: 210, kinds: ["deadtree", "bush", "bush", "tree", "rock"] },
  { name: "Stormcrags", region: "valley", tier: 5, grass: "#7f8794", grass2: "#8d95a3", n: 260, kinds: ["rock", "rock", "rock", "pine", "pillar"] },
  { name: "Snowfields", region: "frost", tier: 2, grass: "#dde9f1", grass2: "#c8d9e6", n: 200, kinds: ["snowpine", "snowpine", "rock"] },
  { name: "Frozen Lake", region: "frost", tier: 3, grass: "#c3d9e8", grass2: "#d6e7f2", n: 190, kinds: ["snowpine", "snowpine", "crystal", "rock"] },
  { name: "Ice Caverns", region: "frost", tier: 4, grass: "#8ea9c8", grass2: "#a3bbd6", n: 210, kinds: ["crystal", "crystal", "rock", "pillar"] },
  { name: "Glacier Pass", region: "frost", tier: 5, grass: "#b5d0e2", grass2: "#c6dfee", n: 260, kinds: ["rock", "crystal", "snowpine", "rock"] },
  { name: "Frozen Citadel", region: "frost", tier: 6, grass: "#7f8fb5", grass2: "#92a3c8", n: 300, kinds: ["pillar", "pillar", "crystal", "rock"] },
  { name: "Ash Dunes", region: "ember", tier: 2, grass: "#a58a72", grass2: "#b89c82", n: 200, kinds: ["deadtree", "deadtree", "rock"] },
  { name: "Lava Fields", region: "ember", tier: 3, grass: "#6b3f34", grass2: "#93503a", n: 190, kinds: ["spire", "deadtree", "rock", "rock"] },
  { name: "Obsidian Keep", region: "ember", tier: 4, grass: "#544656", grass2: "#665668", n: 210, kinds: ["pillar", "spire", "spire", "rock"] },
  { name: "Cinder Wastes", region: "ember", tier: 5, grass: "#7a5a4c", grass2: "#8f6c5a", n: 260, kinds: ["deadtree", "spire", "rock", "deadtree"] },
  { name: "Throne of Fire", region: "ember", tier: 6, grass: "#5a2f38", grass2: "#74404a", n: 300, kinds: ["pillar", "pillar", "spire", "rock"] },
  { name: "Warden's Hollow", region: "valley", tier: 6, grass: "#6d7a6a", grass2: "#7a8776", n: 24, kinds: ["rock", "rock", "pillar", "pine"] },
  { name: "Wyrm's Perch", region: "frost", tier: 7, grass: "#9fb4cc", grass2: "#b3c6da", n: 24, kinds: ["crystal", "crystal", "rock"] },
  { name: "Dragon's Roost", region: "ember", tier: 7, grass: "#4e3436", grass2: "#6b3f38", n: 24, kinds: ["spire", "spire", "rock"] },
];
const Z = Object.fromEntries(ZONES.map((z) => [z.name, z])) as Record<string, Zone>;

/** A point at `deg` degrees (0 east, 90 south) and `r` from the camp. */
const polar = (deg: number, r: number): Pt => ({ x: CENTER.x + Math.cos((deg * Math.PI) / 180) * r, y: CENTER.y + Math.sin((deg * Math.PI) / 180) * r });

/** Outer edge of each tier's ring. Tier 6 (tier 5 in the Valley) runs on to the sea. */
const RINGS = [360, 1050, 1600, 2130, 2620, 3080];
const LAIR_R = 330;
const HOLLOWS: [string, Pt][] = [["Warden's Hollow", polar(150, 3180)], ["Wyrm's Perch", polar(-92, 3200)], ["Dragon's Roost", polar(30, 3200)]];
const BY_TIER: Record<RegionId, string[]> = {
  valley: ["Pinewood", "Old Ruins", "Mistfen", "Stormcrags", "Stormcrags"],
  frost: ["Snowfields", "Frozen Lake", "Ice Caverns", "Glacier Pass", "Frozen Citadel"],
  ember: ["Ash Dunes", "Lava Fields", "Obsidian Keep", "Cinder Wastes", "Throne of Fire"],
};

/** The shore's distance from the camp in a direction (radians). */
export const coast = (a: number) => 3600 + Math.sin(a * 5 + 1) * 45 + Math.sin(a * 11) * 28 + Math.sin(a * 23 + 2) * 12;
/** How far inland a point is; negative in the sea. */
export const inland = (x: number, y: number) => coast(Math.atan2(y - CENTER.y, x - CENTER.x)) - Math.hypot(x - CENTER.x, y - CENTER.y);

/** The region of a point; the camp and meadow count as the Valley. Borders wander. */
export function zoneAt(x: number, y: number): Zone {
  const dx = x - CENTER.x, dy = y - CENTER.y;
  const a = Math.atan2(dy, dx);
  const raw = Math.hypot(dx, dy);
  const r = raw + Math.sin(a * 9 + 1) * 34 + Math.sin(a * 23) * 16;
  if (r < RINGS[0]) return Z.Village;
  if (r < RINGS[1]) return Z.Meadow;
  for (const [name, p] of HOLLOWS) if (Math.hypot(x - p.x, y - p.y) < LAIR_R + Math.sin(a * 60) * 14) return Z[name];
  // Frost is centred on north, ember on south-east, valley on south-west.
  const deg = (((a + Math.sin(raw / 230) * 0.06 + Math.sin(raw / 97) * 0.025) * 180) / Math.PI + 510) % 360; // 0 at -150
  const region: RegionId = deg < 120 ? "frost" : deg < 240 ? "ember" : "valley";
  let ring = 0;
  while (ring < 4 && r >= RINGS[ring + 2]) ring++;
  return Z[BY_TIER[region][ring]];
}
export const regionAt = (x: number, y: number): Region => REGIONS[zoneAt(x, y).region];

/** Trails: a spoke from the camp to each region's boss, and two ring roads joining them. */
export const TRAILS: Pt[][] = [
  ...[-92, 30, 150].map((deg, k) => Array.from({ length: 27 }, (_, i) => polar(deg + (i < 2 || i > 24 ? 0 : Math.sin(i * 0.75 + k * 2) * (170 / (3 + i))), i * 121))),
  ...[1120, 2180].map((r, k) => Array.from({ length: 61 }, (_, i) => polar(i * 6, r + Math.sin(((i % 60) / 60) * Math.PI * 14 + k) * 45))),
];

export interface Pond { x: number; y: number; rx: number; ry: number; region: RegionId }
export const PONDS: Pond[] = ([
  [90, 720, 130, 80, "valley"], [128, 1610, 170, 100, "valley"], [178, 2440, 210, 110, "valley"],
  [-62, 1830, 250, 130, "frost"], [-118, 2470, 170, 100, "frost"], [78, 1840, 200, 90, "ember"], [-6, 2450, 220, 100, "ember"],
] as [number, number, number, number, RegionId][]).map(([deg, r, rx, ry, region]) => ({ ...polar(deg, r), rx, ry, region }));

/** Campfires by the trails: walking up to one lights it for good. Lit fires are places to
 *  heal, to get up after a defeat, and to travel between. The camp's own is always lit. */
export interface Fire { id: string; name: string; x: number; y: number; tier: number }
export const FIRES: Fire[] = [
  { id: "camp", name: "Camp", x: 3800, y: 3830, tier: 0 },
  ...([-92, 30, 150].flatMap((_deg, k) => [11, 15, 19, 23].map((i) => {
    const p = TRAILS[k][i], q = TRAILS[k][i + 1];
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    const at = { x: p.x - ((q.y - p.y) / d) * 78, y: p.y + ((q.x - p.x) / d) * 78 };
    const zone = zoneAt(at.x, at.y);
    return { id: `f${k}-${i}`, name: zone.name, ...at, tier: zone.tier };
  }))),
];

interface CampPlan { zone: string; type: string; camps: number; size: [number, number] }
const PLANS: CampPlan[] = [
  { zone: "Meadow", type: "slime", camps: 16, size: [1, 2] },
  { zone: "Meadow", type: "beetle", camps: 10, size: [1, 3] },
  { zone: "Meadow", type: "sprout", camps: 9, size: [1, 2] },
  { zone: "Pinewood", type: "boar", camps: 4, size: [2, 3] },
  { zone: "Pinewood", type: "wolf", camps: 4, size: [2, 4] },
  { zone: "Pinewood", type: "spider", camps: 4, size: [2, 3] },
  { zone: "Old Ruins", type: "bandit", camps: 5, size: [2, 4] },
  { zone: "Old Ruins", type: "brute", camps: 5, size: [1, 2] },
  { zone: "Old Ruins", type: "wraith", camps: 5, size: [1, 3] },
  { zone: "Mistfen", type: "bogslime", camps: 7, size: [2, 4] },
  { zone: "Mistfen", type: "fenscorpion", camps: 7, size: [2, 3] },
  { zone: "Stormcrags", type: "ram", camps: 11, size: [2, 3] },
  { zone: "Stormcrags", type: "gargoyle", camps: 11, size: [2, 4] },
  { zone: "Snowfields", type: "penguin", camps: 4, size: [2, 4] },
  { zone: "Snowfields", type: "frostling", camps: 4, size: [2, 3] },
  { zone: "Snowfields", type: "snowwolf", camps: 4, size: [2, 3] },
  { zone: "Frozen Lake", type: "yeti", camps: 5, size: [1, 2] },
  { zone: "Frozen Lake", type: "iceslime", camps: 5, size: [2, 4] },
  { zone: "Frozen Lake", type: "weaver", camps: 5, size: [2, 3] },
  { zone: "Ice Caverns", type: "banshee", camps: 5, size: [1, 3] },
  { zone: "Ice Caverns", type: "icegolem", camps: 5, size: [1, 2] },
  { zone: "Ice Caverns", type: "raider", camps: 5, size: [2, 4] },
  { zone: "Glacier Pass", type: "tundraboar", camps: 8, size: [2, 3] },
  { zone: "Glacier Pass", type: "rimescorpion", camps: 8, size: [2, 4] },
  { zone: "Frozen Citadel", type: "frostguard", camps: 8, size: [1, 3] },
  { zone: "Frozen Citadel", type: "sorcerer", camps: 8, size: [2, 3] },
  { zone: "Ash Dunes", type: "scorpion", camps: 4, size: [2, 3] },
  { zone: "Ash Dunes", type: "imp", camps: 4, size: [2, 4] },
  { zone: "Ash Dunes", type: "emberslime", camps: 4, size: [2, 4] },
  { zone: "Lava Fields", type: "hound", camps: 5, size: [2, 4] },
  { zone: "Lava Fields", type: "magmagolem", camps: 5, size: [1, 2] },
  { zone: "Lava Fields", type: "cinderbeetle", camps: 5, size: [2, 4] },
  { zone: "Obsidian Keep", type: "hellguard", camps: 5, size: [1, 2] },
  { zone: "Obsidian Keep", type: "cultist", camps: 5, size: [1, 3] },
  { zone: "Obsidian Keep", type: "ashblade", camps: 5, size: [2, 4] },
  { zone: "Cinder Wastes", type: "cinderape", camps: 8, size: [1, 3] },
  { zone: "Cinder Wastes", type: "drakeling", camps: 8, size: [2, 4] },
  { zone: "Throne of Fire", type: "dreadknight", camps: 8, size: [1, 3] },
  { zone: "Throne of Fire", type: "flameweaver", camps: 8, size: [2, 4] },
];
/** Where each miniboss and boss lives. */
export const LAIRS: { type: string; x: number; y: number }[] = ([
  ["kingslime", 205, 800], ["hornlord", -20, 820],
  ["tusker", 105, 1360], ["broodmother", 192, 1380], ["greyfang", 168, 1460], ["captain", 112, 1900], ["gravecaller", 172, 1880], ["warchief", 200, 1950], ["mossback", 125, 2420], ["stormcaller", 188, 2900],
  ["emperor", -55, 1360], ["snowmane", -125, 1880], ["icequeen", -48, 2420], ["rimehorn", -128, 2880], ["marshal", -55, 3350],
  ["scorpionking", 62, 1360], ["cinderhound", -2, 1860], ["pitlord", 66, 2420], ["cinderback", -8, 2900], ["warlock", 66, 3350],
  ["golem", 150, 3180], ["wyrm", -92, 3200], ["dragon", 30, 3200],
] as [string, number, number][]).map(([type, deg, r]) => ({ type, ...polar(deg, r) }));

/** Creature ids that live in a zone, its bosses last. */
export const zoneTypes = (zone: string): string[] => [...PLANS.filter((c) => c.zone === zone).map((c) => c.type), ...LAIRS.filter((l) => zoneAt(l.x, l.y).name === zone).map((l) => l.type)];
const HOME = new Map<string, Zone>([...PLANS.map((p) => [p.type, Z[p.zone]] as const), ...LAIRS.map((l) => [l.type, zoneAt(l.x, l.y)] as const)]);
/** The zone a creature lives in. Each kind lives in one zone only. */
export const homeOf = (type: string): Zone => HOME.get(type)!;
export const tierOf = (type: string): number => homeOf(type).tier;
/** Every creature of a region. */
export const regionTypes = (id: RegionId): string[] => ZONES.filter((z) => z.region === id).flatMap((z) => zoneTypes(z.name));

export const VILLAGE_CENTER: Pt = CENTER;
export const SPAWN: Pt = { x: 3800, y: 3750 };
/** The smith's stall, a landmark. */
export const STALL: Pt = { x: 3950, y: 3720 };
export interface House { x: number; y: number; w: number; h: number; roof: string }
export const HOUSES: House[] = [
  { x: 3560, y: 3640, w: 120, h: 90, roof: "#b5523b" },
  { x: 3600, y: 3840, w: 110, h: 80, roof: "#3b6fb5" },
  { x: 3980, y: 3860, w: 130, h: 90, roof: "#b58a3b" },
  { x: 3440, y: 3750, w: 90, h: 70, roof: "#7a4fb5" },
  { x: 4120, y: 3710, w: 100, h: 80, roof: "#b5523b" },
];


/** A camp of creatures. A creature's lasting id is `${camp index}.${place in camp}`. */
export interface Camp { type: string; x: number; y: number; count: number }
/** A treasure chest, tucked away from the trails. `id` is its index in `World.chests`. */
export interface Chest { id: number; x: number; y: number; tier: number }

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function distToSegment(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len)) : 0;
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** Distance to the nearest trail. */
export function distToPaths(p: Pt): number {
  let d = Infinity;
  for (const line of TRAILS) {
    for (let i = 0; i < line.length - 1; i++) {
      // Segments are short, so far ones can be skipped cheaply.
      if (Math.abs(line[i].x - p.x) > d + 260 || Math.abs(line[i].y - p.y) > d + 260) continue;
      d = Math.min(d, distToSegment(p, line[i], line[i + 1]));
    }
  }
  return d;
}

export interface World {
  obstacles: Obstacle[];
  camps: Camp[];
  chests: Chest[];
  /** Spatial hash of obstacles, GRID-unit cells. */
  grid: Map<number, Obstacle[]>;
}

export const GRID = 128;
export const gridKey = (cx: number, cy: number) => cy * 1000 + cx;
export const isLair = (type: string) => LAIRS.some((l) => l.type === type);
const isBoss = (type: string) => type === "golem" || type === "wyrm" || type === "dragon";
const inPond = (x: number, y: number, m: number) => PONDS.some((p) => Math.hypot((x - p.x) / (p.rx + m), (y - p.y) / (p.ry + m)) < 1);

/** Place camps, chests and scenery. Always gives the same world. */
export function buildWorld(): World {
  const rnd = mulberry32(20261225);
  /** A random spot in a zone, or null after too many tries. */
  const spot = (z: Zone, ok: (x: number, y: number) => boolean, tries = 400): Pt | null => {
    const lo = z.tier < 2 ? RINGS[z.tier - 1] ?? 0 : RINGS[z.tier - 1] - 60;
    const hi = z.tier >= 5 ? 3650 : RINGS[z.tier] + 60;
    for (let i = 0; i < tries; i++) {
      const p = polar(rnd() * 360, Math.sqrt(lo * lo + rnd() * (hi * hi - lo * lo)));
      if (zoneAt(p.x, p.y) === z && ok(p.x, p.y)) return p;
    }
    return null;
  };

  // Lairs, then camps, so everything after keeps clear of them.
  const camps: Camp[] = LAIRS.map((l) => ({ ...l, count: 1 }));
  for (const plan of PLANS) {
    for (let i = 0; i < plan.camps; i++) {
      const p = spot(Z[plan.zone], (x, y) =>
        inland(x, y) > 110 && Math.hypot(x - CENTER.x, y - CENTER.y) > RINGS[0] + 170 && !inPond(x, y, 60) && distToPaths({ x, y }) > 80
        && !camps.some((c) => Math.hypot(c.x - x, c.y - y) < (isLair(c.type) ? 230 : 180))
        && !FIRES.some((f) => Math.hypot(f.x - x, f.y - y) < 330)
        // The whole camp stands on its own zone's ground.
        && [0, 1, 2, 3].every((k) => zoneAt(x + Math.cos(k * 1.571) * 60, y + Math.sin(k * 1.571) * 60).name === plan.zone));
      const [lo, hi] = plan.size;
      const count = lo + Math.floor(rnd() * (hi - lo + 1));
      if (p) camps.push({ type: plan.type, ...p, count });
    }
  }

  const chests: Chest[] = [];
  for (const z of ZONES) {
    if (!z.tier || HOLLOWS.some(([n]) => n === z.name)) continue;
    for (let i = 0; i < 2; i++) {
      const p = spot(z, (x, y) => inland(x, y) > 60 && !inPond(x, y, 40) && distToPaths({ x, y }) > 170
        && !camps.some((c) => Math.hypot(c.x - x, c.y - y) < 110) && !chests.some((c) => Math.hypot(c.x - x, c.y - y) < 500), 2000);
      if (p) chests.push({ id: chests.length, ...p, tier: z.tier });
    }
  }

  const obstacles: Obstacle[] = [];
  for (const d of ZONES) {
    for (let i = 0; i < d.n; i++) {
      const kind = d.kinds[Math.floor(rnd() * d.kinds.length)];
      const r = kind === "pine" || kind === "snowpine" ? 22 + rnd() * 10 : kind === "tree" || kind === "deadtree" ? 24 + rnd() * 12 : kind === "bush" ? 14 + rnd() * 6 : kind === "pillar" ? 16 : 16 + rnd() * 14;
      const p = spot(d, (x, y) => inland(x, y) > r + 25 && distToPaths({ x, y }) > 58 + r && !inPond(x, y, r)
        && !camps.some((c) => Math.hypot(c.x - x, c.y - y) < (isBoss(c.type) ? 250 : isLair(c.type) ? 170 : 115))
        && !chests.some((c) => Math.hypot(c.x - x, c.y - y) < r + 45)
        && !FIRES.some((f) => Math.hypot(f.x - x, f.y - y) < r + 90)
        && !(d.safe && Math.hypot(x - CENTER.x, y - CENTER.y) < 300)
        && !HOUSES.some((h) => x > h.x - r - 20 && x < h.x + h.w + r + 20 && y > h.y - r - 20 && y < h.y + h.h + r + 20), 30);
      if (p) obstacles.push({ ...p, r, kind, tint: rnd() });
    }
  }
  const grid = new Map<number, Obstacle[]>();
  for (const o of obstacles) {
    const k = gridKey(Math.floor(o.x / GRID), Math.floor(o.y / GRID));
    const list = grid.get(k);
    if (list) list.push(o);
    else grid.set(k, [o]);
  }
  return { obstacles, camps, chests, grid };
}
