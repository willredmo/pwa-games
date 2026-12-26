// Headless balance tool: bots fight one real camp of each creature with the real
// simulation. The hero is a typical explorer arriving at that tier: 60% of everything
// weaker is beaten, a bit of the tier itself, and the best gear of the tiers below is
// worn. "stand" never dodges; "dodge" leaves 85% of danger areas after a 0.3 s reaction.
//
//   pnpm duels [type ...]             one line per creature (all of them by default)
//   pnpm duels calibrate [type ...]   solve hpMul and dmgMul: prints [type,hpMul,dmgMul]
//   share=0.6 n=20                    may be added to either
import { ENEMIES, GEAR, PLAYER_RADIUS, PLAYER_SPEED, SKILL, SLOTS, isBig, levelOf, pointsAt, rowNeeds, spentOn, type Gear, type Weapon } from "../src/data";
import { LAYOUT, PONDS, buildWorld, inland, tierOf, zoneAt, type Camp } from "../src/world";
import { heading, heroDps, maxHp, newState, newWalk, reach, update, type Action, type GameState } from "../src/sim";

type Bot = "stand" | "dodge";
const TICK = 1 / 60;
const LIMIT = 180;

const args = process.argv.slice(2);
const option = (name: string, or: number) => Number(args.find((a) => a.startsWith(`${name}=`))?.split("=")[1] ?? or);
const SHARE = option("share", 0.6);
const RUNS = option("n", 20);
const calibrating = args.includes("calibrate");
const named = args.filter((a) => a !== "calibrate" && !a.includes("="));
const unknown = named.filter((id) => !ENEMIES[id]);
if (unknown.length) throw new Error(`no such creature: ${unknown.join(", ")}`);

const world = buildWorld();
const campsOf = (type: string) => world.camps.filter((c) => c.type === type);
const countOf = (type: string) => campsOf(type).reduce((n, c) => n + c.count, 0);

// Two sensible builds, in the order they are learned: each skill to rank 3 before the next.
const BUILDS = [
  // Fury, with the rest in Guard.
  ["whirl", "heavy", "rend", "rage", "execute", "blood", "twin", "bargain", "streak", "thorns", "payback", "thick", "ward", "shock", "titan", "wind"],
  // Storm, with the rest in Hunt.
  ["bolt", "orbit", "frost", "meteor", "mine", "over", "storm", "tempest", "well", "quick", "ambush", "riposte", "rush", "step", "keen", "focus"],
];

function learned(build: string[], points: number) {
  const out: Record<string, number> = {};
  for (const id of build) {
    if (spentOn(out, SKILL[id].path) < rowNeeds[SKILL[id].row]) throw new Error(`${id} is learned too early`);
    const n = Math.min(3, points);
    if (!n) break;
    out[id] = n;
    points -= n;
  }
  return out;
}

/** The explorer's save. `k` alternates loadouts: skills, and a weapon to swing or to shoot. */
function explorer(type: string, k: number) {
  const tier = tierOf(type);
  const own = isBig(ENEMIES[type]) ? 0.7 : 0.25;
  const kills: Record<string, number> = {};
  for (const t of Object.values(ENEMIES)) {
    const its = tierOf(t.id);
    // Rivals of the same tier with a lair of their own are left out: nobody has to do them first.
    const share = its < tier ? SHARE : its === tier && !isBig(t) ? own : 0;
    const n = Math.round(countOf(t.id) * share);
    if (n) kills[t.id] = n;
  }
  const level = levelOf(kills).level;
  const worn: Gear[] = [];
  for (const slot of SLOTS) {
    if (level < slot.level) continue;
    let fits = GEAR.filter((g) => g.slot === slot.id && g.tier < tier);
    // Shooting or swinging, if one of either is at hand and not hopelessly old.
    if (slot.id === "weapon") {
      const top = Math.max(0, ...fits.map((g) => g.tier));
      const style = fits.filter((g) => !!(g as Weapon).shoot === (k % 2 === 1) && g.tier >= top - 1);
      if (style.length) fits = style;
    }
    const top = Math.max(...fits.map((g) => g.tier));
    const best = fits.filter((g) => g.tier === top);
    if (best.length) worn.push(best[(k >> 1) % best.length]);
  }
  const skills = learned(BUILDS[k % 2], pointsAt(level));
  return { kills, level, worn: worn.map((g) => g.id), items: Object.fromEntries(worn.map((g) => [g.id, 1])), skills };
}

/** A real camp of the usual size for its kind. */
function pickCamp(type: string): Camp {
  const camps = campsOf(type);
  if (!camps.length) throw new Error(`no camp of ${type}`);
  const sizes = camps.map((c) => c.count).sort((a, b) => a - b);
  const usual = sizes[sizes.length >> 1];
  const fits = camps.filter((c) => c.count === usual);
  return fits[Math.floor(Math.random() * fits.length)];
}

/** Open ground to walk up from, outside everyone's notice. */
function approach(camp: Camp, far: number) {
  const turn = Math.random() * 7;
  for (let i = 0; i < 24; i++) {
    const a = turn + i * 2.4;
    const x = camp.x + Math.cos(a) * far, y = camp.y + Math.sin(a) * far;
    if (world.obstacles.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + 45)) continue;
    if (inland(x, y) > 60 && !zoneAt(x, y).safe && !PONDS.some((p) => Math.hypot((x - p.x) / (p.rx + 60), (y - p.y) / (p.ry + 60)) < 1)) return { x, y };
  }
  return { x: camp.x, y: camp.y + 60 };
}

interface Result { won: boolean; lost: number; t: number; level: number; health: number; dps: number }

function duel(type: string, bot: Bot, k: number): Result {
  const hero = explorer(type, k);
  const camp = pickCamp(type);
  // `layout` with nobody gone: the kills count, but every camp is still whole.
  const s: GameState = newState({ ...hero, layout: LAYOUT, gone: [] });
  // This camp and nobody else.
  s.enemies = s.enemies.filter((e) => s.world.camps[e.camp].x === camp.x && s.world.camps[e.camp].y === camp.y);
  if (s.enemies.length !== camp.count) throw new Error(`${type}: camp is not whole`);
  const h = s.hero;
  Object.assign(h, approach(camp, Math.max(300, reach(s) + 80)), { hp: maxHp(s) });
  const out = { level: hero.level, health: maxHp(s), dps: heroDps(s) };

  const plan = new WeakMap<Action, boolean>();
  let t = 0, begun = -1;
  // Levels and grants heal at the last kill, so the lowest point is what the fight cost.
  let low = 1;
  const walk = newWalk();
  while (t < LIMIT && !h.dead && s.enemies.some((e) => e.state !== "dead")) {
    let ix = 0, iy = 0;
    if (bot === "dodge") {
      for (const e of s.enemies) {
        const a = e.action;
        if (!a?.special || a.phase === "exposed" || e.state === "dead") continue;
        if (!plan.has(a)) plan.set(a, Math.random() < 0.85);
        if (!plan.get(a) || (a.phase === "windup" && a.t < 0.3)) continue;
        const sp = a.special;
        if (sp.length) for (const q of a.lanes) {
          const across = (h.y - a.oy) * Math.cos(q) - (h.x - a.ox) * Math.sin(q);
          if (Math.abs(across) < sp.size + PLAYER_RADIUS + 6) {
            const way = across >= 0 ? 1 : -1;
            ix += -Math.sin(q) * way;
            iy += Math.cos(q) * way;
          }
        } else for (const c of a.spots) {
          const d = Math.hypot(h.x - c.x, h.y - c.y) || 1;
          if (d < sp.size + 8) {
            ix += (h.x - c.x) / d;
            iy += (h.y - c.y) / d;
          }
        }
      }
    }
    if (!ix && !iy) {
      let e = null, near = Infinity;
      for (const o of s.enemies) {
        if (o.state === "dead") continue;
        const d = Math.hypot(o.x - h.x, o.y - h.y) - o.type.radius;
        if (d < near) { near = d; e = o; }
      }
      // Up to where the weapon reaches, and no closer.
      if (e && near > PLAYER_RADIUS + reach(s) - 8) {
        // The same way round scenery and ponds as the creatures.
        walk.push = 0;
        const a = heading(s, walk, h, PLAYER_RADIUS, e, PLAYER_SPEED * TICK, TICK);
        ix = Math.cos(a);
        iy = Math.sin(a);
      }
    }
    const n = Math.hypot(ix, iy);
    if (n > 1) { ix /= n; iy /= n; }
    update(s, TICK, { x: ix, y: iy });
    s.events = {};
    t += TICK;
    low = Math.min(low, h.hp / maxHp(s));
    if (begun < 0 && (low < 1 || s.enemies.some((e) => e.hp < e.maxHp))) begun = t;
  }
  const won = !h.dead && s.enemies.every((e) => e.state === "dead");
  return { won, lost: 1 - low, t: begun < 0 ? t : t - begun, ...out };
}

const mean = (list: Result[], f: (r: Result) => number) => list.reduce((n, r) => n + f(r), 0) / list.length;
const run = (type: string, bot: Bot, n: number) => Array.from({ length: n }, (_, k) => duel(type, bot, k));

/** What each kind of fight should cost, and how long it should last. */
function goal(type: string) {
  const t = ENEMIES[type];
  if (t.boss) return { bots: ["dodge"] as Bot[], lost: 0.5, t: 40 };
  if (t.mini) return { bots: ["dodge"] as Bot[], lost: 0.45, t: 22 };
  return { bots: ["stand", "dodge"] as Bot[], lost: tierOf(type) === 1 ? 0.32 : 0.5, t: 6 };
}

/** Nudge both multipliers until the bots pay the goal. The steps shrink, so noise averages out. */
function calibrate(type: string) {
  const e = ENEMIES[type];
  const g = goal(type);
  const clamp = (v: number) => Math.max(0.4, Math.min(2.5, v));
  const tail: [number, number][] = [];
  for (let i = 0; i < 24; i++) {
    const rs = g.bots.flatMap((b) => run(type, b, RUNS));
    // A lost fight ended early: it would have cost more and lasted longer. Rate it by what was left standing.
    const lost = mean(rs, (r) => (r.won ? r.lost : 1.4));
    const done = rs.filter((r) => r.won);
    const step = i < 10 ? 0.8 : 0.35;
    if (done.length >= rs.length * 0.25) {
      const secs = mean(done, (r) => r.t);
      e.hpMul *= clamp(g.t / secs) ** step;
    }
    e.dmgMul *= clamp(g.lost / Math.max(0.02, lost)) ** step;
    if (i >= 16) tail.push([e.hpMul, e.dmgMul]);
  }
  const mid = (k: 0 | 1) => Math.exp(tail.reduce((n, x) => n + Math.log(x[k]), 0) / tail.length);
  const round = (v: number) => Number(v.toPrecision(3));
  e.hpMul = round(mid(0));
  e.dmgMul = round(mid(1));
  return [type, e.hpMul, e.dmgMul];
}

const types = (named.length ? named : Object.keys(ENEMIES)).sort((a, b) => tierOf(a) - tierOf(b));
if (calibrating) for (const type of types) console.log(JSON.stringify(calibrate(type)));
else {
  console.log("creature            tier  level   health      dps  | stand: wins  lost  secs | dodge: wins  lost  secs");
  for (const type of types) {
    const rs = { stand: run(type, "stand", RUNS), dodge: run(type, "dodge", RUNS) };
    const part = (b: Bot) => [`${Math.round(mean(rs[b], (r) => +r.won) * 100)}%`.padStart(11), `${Math.round(mean(rs[b], (r) => r.lost) * 100)}%`.padStart(5), mean(rs[b], (r) => r.t).toFixed(1).padStart(5)].join(" ");
    const all = [...rs.stand, ...rs.dodge];
    console.log(`${countOf(type) > 1 ? `${pickCamp(type).count}x ` : ""}${ENEMIES[type].name}`.padEnd(20), String(tierOf(type)).padStart(3), String(rs.stand[0].level).padStart(6), String(Math.round(mean(all, (r) => r.health))).padStart(8), String(Math.round(mean(all, (r) => r.dps))).padStart(8), " |", part("stand"), "|", part("dodge"));
  }
}
