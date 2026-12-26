import { ATTACK_REACH, SKILL, type Stat } from "./data";
import { HeroFigure, heroLook } from "./heroes";
import { SKILL_PATH, STAT_PATH } from "./icons";
import type { Corpse, Enemy, GameState } from "./sim";
import { CORPSE_LIFE, ORBIT_R, rage, rank, skillState } from "./sim";

// Everyone who walks. The hero is a 3D figure (heroes.ts); creatures are upright
// shapes with dark outlines. Creatures face left or right; faces shift towards where they look. Poses come
// from the state (steps walked, windup, lunge, exposed), never from frame count.

const TAU = Math.PI * 2;
const INK = "#2b1f2a";
type Ctx = CanvasRenderingContext2D;

/** While set, every fill is this colour: the white blink on a hit. */
let blink: string | null = null;

/** Outlined shape. */
function shape(ctx: Ctx, fill: string, path: () => void, outline = 4) {
  ctx.beginPath();
  path();
  if (outline) {
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.lineWidth = outline;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
  ctx.fillStyle = blink ?? fill;
  ctx.fill();
}
const oval = (ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string, outline = 4, turn = 0) =>
  shape(ctx, fill, () => ctx.ellipse(x, y, rx, ry, turn, 0, TAU), outline);
const poly = (ctx: Ctx, fill: string, pts: number[], outline = 4) =>
  shape(ctx, fill, () => {
    ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath();
  }, outline);

/** Mix a hex colour towards black (k < 0) or white (k > 0). */
const shades = new Map<string, string>();
function shade(hex: string, k: number): string {
  const key = hex + k;
  let c = shades.get(key);
  if (!c) {
    const to = k > 0 ? 255 : 0;
    c = `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - Math.abs(k)) + to * Math.abs(k))).join(",")})`;
    shades.set(key, c);
  }
  return c;
}

/** Soft lighter patch, skipped during a blink. */
function shine(ctx: Ctx, x: number, y: number, rx: number, ry: number, color = "rgba(255,255,255,0.32)", turn = 0) {
  if (!blink) oval(ctx, x, y, rx, ry, color, 0, turn);
}

function shadow(ctx: Ctx, y: number, rx: number, k = 1) {
  ctx.fillStyle = `rgba(0,0,0,${0.26 * k})`;
  ctx.beginPath();
  ctx.ellipse(0, y, rx * (0.7 + 0.3 * k), rx * 0.38 * (0.7 + 0.3 * k), 0, 0, TAU);
  ctx.fill();
}

/** Two legs; `swing` is -1 to 1. */
function legs(ctx: Ctx, y: number, gap: number, len: number, w: number, swing: number, boot: string) {
  for (const side of [-1, 1]) {
    const lift = Math.max(0, swing * side) * len * 0.5;
    oval(ctx, side * gap * 0.5 + swing * side * gap * 0.55, y + len * 0.5 - lift, w, len * 0.62, boot, 3.5);
  }
}

interface Look { x: number; y: number }
/** Cartoon eyes. `mood`: angry brows slant in. */
function eyes(ctx: Ctx, x: number, y: number, gap: number, r: number, look: Look, mood: "calm" | "angry" = "calm", iris = INK) {
  for (const side of [-1, 1]) {
    const ex = x + side * gap;
    oval(ctx, ex, y, r, r * 1.2, "#ffffff", 2);
    if (blink) continue;
    oval(ctx, ex + look.x * r * 0.4, y + look.y * r * 0.4, r * 0.55, r * 0.7, iris, 0);
    if (mood === "angry") {
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(2, r * 0.6);
      ctx.beginPath();
      ctx.moveTo(ex - side * r * 1.1, y - r * 0.7);
      ctx.lineTo(ex + side * r * 1.3, y - r * 1.9);
      ctx.stroke();
    }
  }
}

// ---------- hero ----------

/** Filled crescent following the blade. */
function slash(ctx: Ctx, aim: number, p: number, r: number, color: string) {
  const from = aim - 1.5, to = from + 3 * Math.min(1, p * 1.5);
  const tail = Math.max(from, to - 2);
  ctx.globalAlpha = 0.75 * (1 - p * p);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, r, tail, to);
  ctx.arc(-Math.cos(to) * r * 0.06, -Math.sin(to) * r * 0.06, r * 0.66, to, tail, true);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

const MARK: Record<string, string> = { ambush: "#ff7a4b", payback: "#ffb07a", riposte: "#ffe14d" };
let figure: HeroFigure | null = null;

export function drawHero(ctx: Ctx, s: GameState, lookId: string) {
  const h = s.hero;
  // Grows a little as health piles up.
  const size = 1 + Math.min(0.22, (s.stats.health - 100) / 4000);
  const p = h.swing > 0 ? 1 - h.swing / 0.22 : -1;
  if (figure?.look.id !== lookId) figure = new HeroFigure(heroLook(lookId));

  ctx.save();
  ctx.translate(h.x, h.y);
  shadow(ctx, 14, 17 * size);
  const ready = new Set(h.dead ? [] : Object.keys(s.skills).filter((id) => skillState(s, id).ready));
  skillGround(ctx, s, ready, size);
  // Flickers while protected after waking.
  if (h.safe > 0 || h.ghost > 0) ctx.globalAlpha = 0.55 + 0.25 * Math.sin(s.time * 14);
  figure.draw(ctx, 0, 15, size, {
    yaw: h.facing, t: s.time, moving: h.moving && !h.dead, step: h.step, swing: h.dead ? -1 : p, hurt: h.flash > 0.04,
    fall: h.dead ? Math.min(1, h.deadFor * 2.2) : 0, weapon: s.weapon.id, weaponColor: s.weapon.color, worn: s.worn,
    hot: ready.has("riposte") ? "#ffe14d" : ready.has("ambush") ? "#ff5a2b" : ready.has("payback") ? "#ff9a5b" : undefined,
  });
  ctx.globalAlpha = 1;
  if (ready.has("orbit")) blades(ctx, s.time, true, rank(s, "orbit") === 3);
  if (p >= 0 && !h.dead && !s.weapon.shoot && !s.weapon.lance) {
    const r = ATTACK_REACH + 12 + s.stats.range;
    const tint = s.weapon.id === "mithril" ? "#bfe4ff" : s.weapon.chill ? "#bff0ff" : s.weapon.id === "scythe" ? "#d9c4ff" : s.weapon.bleed ? "#ffb3a0" : "#ffffff";
    slash(ctx, h.facing, p, r, tint);
    // Shadow Twin: the same cut again, a beat behind.
    if (ready.has("twin") && p > 0.25) slash(ctx, h.facing + 0.5, (p - 0.25) / 0.75, r * 1.12, "#8a5fd6");
    // All-round weapons draw the other half too.
    if (s.weapon.sweep?.around) slash(ctx, h.facing + Math.PI, p, r, tint);
  }
  if (h.shield > 0 && !h.dead) {
    ctx.strokeStyle = `rgba(255,225,120,${0.55 + Math.sin(s.time * 4) * 0.2})`;
    ctx.fillStyle = "rgba(255,225,120,0.12)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -8, 28 * size, 32 * size, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  // Over the head: what the next hit will do.
  const marks = ["ambush", "payback", "riposte"].filter((id) => ready.has(id));
  marks.forEach((id, i) => {
    const bob = Math.sin(s.time * 6) * 2;
    drawIcon(ctx, SKILL_PATH[id], (i - (marks.length - 1) / 2) * 22, -76 * size + bob, 18, MARK[id]);
  });
  // Last Stand ready: a halo.
  if (ready.has("last")) {
    ctx.strokeStyle = `rgba(255,225,120,${0.75 + Math.sin(s.time * 3) * 0.2})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -56 * size + Math.sin(s.time * 2) * 1.5, 12, 4, 0, 0, TAU);
    ctx.stroke();
  }
  // Meteor ready: embers rise off the hero.
  if (ready.has("meteor")) {
    for (let i = 0; i < 4; i++) {
      const k = (s.time * 0.9 + i / 4) % 1;
      ctx.globalAlpha = 1 - k;
      oval(ctx, Math.sin(i * 2.3 + s.time * 2) * 15, 8 - k * 52, 2.8 - k, 2.8 - k, "#ffa040", 0);
    }
    ctx.globalAlpha = 1;
  }
  // Storm Cloud, over the shoulder.
  if (rank(s, "storm") && !h.dead) {
    const y = -84 * size + Math.sin(s.time * 2) * 3;
    ctx.globalAlpha = 0.9;
    for (const [x, dy, r] of [[-12, 2, 8], [0, -3, 11], [12, 2, 8]]) oval(ctx, x, y + dy, r, r * 0.8, ready.has("storm") ? "#8fa2e8" : "#5a6494", 0);
    ctx.globalAlpha = 1;
  }
  // Chain Bolt ready: sparks crackle round the hands.
  if (ready.has("bolt")) {
    const n = Math.floor(s.time * 8);
    ctx.strokeStyle = "#d9d0ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 2; i++) {
      const a = n * 2.4 + i * 2.6;
      const x = Math.cos(a) * 17, y = -6 + Math.sin(a) * 13;
      ctx.moveTo(x, y);
      ctx.lineTo(x + 5 * Math.cos(a + 1), y + 5 * Math.sin(a + 1));
      ctx.lineTo(x + 9 * Math.cos(a), y + 9 * Math.sin(a));
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Spirit Blades: the near half is drawn over the hero, the far half behind. */
function blades(ctx: Ctx, t: number, near: boolean, hot: boolean) {
  for (let i = 0; i < 3; i++) {
    const a = t * 4.2 + (i / 3) * TAU;
    if (Math.sin(a) >= 0 !== near) continue;
    ctx.save();
    ctx.translate(Math.cos(a) * ORBIT_R, Math.sin(a) * ORBIT_R * 0.8);
    ctx.rotate(a + Math.PI / 2);
    // At rank 3 they burn.
    if (hot) poly(ctx, "rgba(255,130,40,0.6)", [21, 0, -13, -9, -20 - Math.sin(t * 20 + i) * 4, 0, -13, 9], 0);
    poly(ctx, hot ? "#ffe0a0" : "#bff6ff", [16, 0, -8, -5.5, -4, 0, -8, 5.5], 3);
    ctx.restore();
  }
}

/** Cues on the ground round the hero's feet for skills waiting to fire. */
function skillGround(ctx: Ctx, s: GameState, ready: Set<string>, size: number) {
  ctx.lineCap = "round";
  if (ready.has("orbit")) blades(ctx, s.time, false, rank(s, "orbit") === 3);
  // Berserk: a red glow that grows as health runs out.
  const anger = s.hero.dead ? 0 : rage(s) / SKILL.rage.n.mul[Math.max(0, rank(s, "rage") - 1)];
  if (anger > 0.15) {
    const r = (22 + anger * 20 + Math.sin(s.time * 10) * 2) * size;
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, r);
    g.addColorStop(0, `rgba(255,60,40,${0.75 * anger})`);
    g.addColorStop(1, "rgba(255,60,40,0)");
    ctx.fillStyle = g;
    ctx.fillRect(-r, -r, r * 2, r * 2);
  }
  // Shadow Twin: a dark double at the hero's shoulder.
  if (ready.has("twin")) {
    const x = -Math.cos(s.hero.facing) * 13 * size, sway = Math.sin(s.time * 3) * 2;
    ctx.globalAlpha = 0.45;
    oval(ctx, x - 5, -6 + sway, 12 * size, 18 * size, "#4a2f86", 0);
    oval(ctx, x - 5, -28 * size + sway, 10 * size, 10 * size, "#4a2f86", 0);
    ctx.globalAlpha = 1;
  }
  if (ready.has("thorns")) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.2;
      const x = Math.cos(a) * 25 * size, y = 13 + Math.sin(a) * 12 * size;
      poly(ctx, "#7fb04a", [x - 3.5, y + 2, x + Math.cos(a) * 9, y + Math.sin(a) * 5 - 5, x + 3.5, y + 2], 2);
    }
  }
  // Frenzy: one flame for each defeat that still counts.
  for (let i = 0; i < s.hero.streak; i++) {
    const a = s.time * 2.5 + (i / s.hero.streak) * TAU;
    drawIcon(ctx, SKILL_PATH.rage, Math.cos(a) * 30 * size, 9 + Math.sin(a) * 14 * size, 13, "#ffb02e", 4);
  }
  // Steady Stance: sights close round the feet while standing still.
  if (ready.has("focus")) {
    ctx.strokeStyle = "rgba(140,205,255,0.9)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + TAU / 8;
      ctx.moveTo(Math.cos(a) * 24 * size, 13 + Math.sin(a) * 12 * size);
      ctx.lineTo(Math.cos(a) * 34 * size, 13 + Math.sin(a) * 17 * size);
    }
    ctx.stroke();
  }
  // Quickstep and Charge: streaks behind the feet.
  if (ready.has("step") || ready.has("rush")) {
    ctx.strokeStyle = ready.has("step") ? "rgba(170,215,255,0.85)" : "rgba(150,235,160,0.75)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (const o of [-9, 0, 9]) {
      const c = Math.cos(s.hero.facing), q = Math.sin(s.hero.facing);
      ctx.moveTo(-c * 18 - q * o, 6 - q * 18 + c * o);
      ctx.lineTo(-c * 42 - q * o, 6 - q * 42 + c * o);
    }
    ctx.stroke();
  }
  if (ready.has("whirl")) {
    // Two blades of wind circling.
    ctx.strokeStyle = "rgba(255,190,90,0.85)";
    ctx.lineWidth = 3;
    for (const o of [0, Math.PI]) {
      ctx.beginPath();
      ctx.ellipse(0, 13, 27 * size, 13 * size, 0, s.time * 4 + o, s.time * 4 + o + 1.3);
      ctx.stroke();
    }
  }
  // Shockwave ready: a ring breathes out from the feet.
  if (ready.has("shock")) {
    const k = (s.time * 0.7) % 1;
    ctx.strokeStyle = `rgba(159,208,255,${0.7 * (1 - k)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 13, (16 + 24 * k) * size, (8 + 12 * k) * size, 0, 0, TAU);
    ctx.stroke();
  }
  // Gravity Well ready: motes fall in towards the hero.
  if (ready.has("well")) {
    for (let i = 0; i < 5; i++) {
      const k = 1 - ((s.time * 0.6 + i / 5) % 1), a = i * 2.5 + k * 3;
      ctx.globalAlpha = 0.8 * (1 - k * 0.6);
      oval(ctx, Math.cos(a) * 42 * k * size, 13 + Math.sin(a) * 20 * k * size, 2.5, 2.5, "#a98aff", 0);
    }
    ctx.globalAlpha = 1;
  }
  // Trail Mines ready: one at the belt, behind the heel.
  if (ready.has("mine")) {
    const x = -Math.cos(s.hero.facing) * 20 * size, y = 13 - Math.sin(s.hero.facing) * 10 * size;
    oval(ctx, x, y, 5, 4.5, "#8a5a24", 2);
    oval(ctx, x, y - 1, 1.8, 1.8, Math.sin(s.time * 6) > 0 ? "#fff0a0" : "#d8741c", 0);
  }
  // Second Wind ready: two leaves drift round the feet.
  if (ready.has("wind")) {
    for (const o of [0, Math.PI]) {
      const a = s.time * 1.6 + o;
      oval(ctx, Math.cos(a) * 30 * size, 13 + Math.sin(a) * 14 * size, 4.5, 2, "#8fe59a", 0, a);
    }
  }
  if (ready.has("frost")) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU - s.time * 0.8;
      drawIcon(ctx, SKILL_PATH.frost, Math.cos(a) * 34 * size, 13 + Math.sin(a) * 16 * size, 9, "#bdeaff", 0);
    }
  }
  // Ambush still charging: an arc that closes over 2 s.
  if (rank(s, "ambush") && !s.hero.dead) {
    const k = 1 - skillState(s, "ambush").wait;
    ctx.strokeStyle = k >= 1 ? `rgba(255,90,43,${0.65 + Math.sin(s.time * 9) * 0.3})` : "rgba(255,138,91,0.6)";
    ctx.lineWidth = k >= 1 ? 4 : 3;
    ctx.beginPath();
    ctx.ellipse(0, 13, 21 * size, 10 * size, 0, -Math.PI / 2, -Math.PI / 2 + TAU * k);
    ctx.stroke();
  }
}

/** The hero's grave: a stone with their spirit drifting over it. */
export function drawGrave(ctx: Ctx, x: number, y: number, t: number) {
  ctx.save();
  ctx.translate(x, y);
  shadow(ctx, 14, 18);
  shape(ctx, "#9aa0ad", () => {
    ctx.moveTo(-12, 14);
    ctx.lineTo(-12, -8);
    ctx.quadraticCurveTo(-12, -22, 0, -22);
    ctx.quadraticCurveTo(12, -22, 12, -8);
    ctx.lineTo(12, 14);
    ctx.closePath();
  });
  ctx.fillStyle = "#6b7080";
  ctx.fillRect(-2, -15, 4, 16);
  ctx.fillRect(-7, -11, 14, 4);
  for (let i = 0; i < 4; i++) {
    const a = t * 1.6 + (i / 4) * TAU;
    ctx.globalAlpha = 0.45 + 0.35 * Math.sin(t * 4 + i * 2);
    oval(ctx, Math.cos(a) * 22, -8 + Math.sin(a) * 9 - Math.sin(t * 2 + i) * 5, 5, 6, "#bff2ff", 0);
  }
  ctx.restore();
}

// ---------- creatures ----------

interface Pose {
  t: number;
  /** -1 to 1 leg swing. */
  swing: number;
  look: Look;
  angry: boolean;
  /** Fierce faces scowl even at rest, but not while walking home from a fight. */
  scowl: "calm" | "angry";
  /** 0–1 through a windup, else 0. */
  wind: number;
  /** 0–1 through a bite or a swing, else 0. */
  hit: number;
  /** Aim in the figure's own (maybe mirrored) space. */
  aim: number;
  enraged: boolean;
  /** Mid-dash. */
  slide: boolean;
}

/** Rotating weapon arm: raised by a windup, brought down by a hit. */
const armAngle = (p: Pose, rest: number) => (p.hit > 0 ? rest - 1.2 + 2.6 * p.hit : rest - p.wind * 1.5);

const BODY: Record<Enemy["type"]["shape"], (ctx: Ctx, r: number, c: string, p: Pose, e: Enemy) => void> = {
  slime(ctx, r, c, p, e) {
    const j = Math.sin(p.t * 5 + e.id) * 0.06;
    ctx.scale(1 + j, 1 - j);
    shape(ctx, c, () => {
      ctx.moveTo(-r * 1.15, r * 0.75);
      ctx.bezierCurveTo(-r * 1.35, -r * 0.5, -r * 0.6, -r * 1.15, 0, -r * 1.15);
      ctx.bezierCurveTo(r * 0.6, -r * 1.15, r * 1.35, -r * 0.5, r * 1.15, r * 0.75);
      ctx.quadraticCurveTo(0, r * 1.15, -r * 1.15, r * 0.75);
    });
    shine(ctx, 0, r * 0.55, r * 0.95, r * 0.3, "rgba(20,40,60,0.22)");
    shine(ctx, -r * 0.45, -r * 0.6, r * 0.28, r * 0.16, "rgba(255,255,255,0.75)", -0.5);
    for (const [x, y, q] of [[-0.6, 0.2, 0.12], [0.7, 0.35, 0.09], [0.2, -0.75, 0.08]]) shine(ctx, x * r, y * r, q * r, q * r);
    eyes(ctx, r * 0.25, -r * 0.15, r * 0.36, r * 0.22, p.look, p.angry ? "angry" : "calm");
    if (!blink) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (p.angry) ctx.ellipse(r * 0.25, r * 0.42, r * 0.16, r * 0.12, 0, 0, TAU);
      else ctx.arc(r * 0.25, r * 0.2, r * 0.2, 0.3, Math.PI - 0.3);
      ctx.stroke();
    }
  },
  sprout(ctx, r, c, p) {
    const sway = Math.sin(p.t * 2.4) * 0.12;
    legs(ctx, r * 0.5, r * 0.8, r * 0.5, r * 0.28, p.swing, "#3d7a3a");
    shape(ctx, "#6fbf57", () => {
      ctx.moveTo(-r * 0.55, r * 0.7);
      ctx.quadraticCurveTo(-r * 0.8, -r * 0.1, 0, -r * 0.25);
      ctx.quadraticCurveTo(r * 0.8, -r * 0.1, r * 0.55, r * 0.7);
      ctx.closePath();
    });
    for (const side of [-1, 1]) oval(ctx, side * r * 0.85, r * 0.15 + Math.sin(p.t * 3 + side) * 1.5, r * 0.42, r * 0.2, "#4c9a44", 3, side * -0.5);
    ctx.save();
    ctx.translate(0, -r * 0.55);
    ctx.rotate(sway - p.wind * 0.35 + p.hit * 0.5);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + sway;
      oval(ctx, Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.66, r * 0.36, r * 0.36, i % 2 ? c : "#f391ba", 3.5);
    }
    oval(ctx, 0, 0, r * 0.66, r * 0.62, "#ffd866", 3.5);
    eyes(ctx, r * 0.1, -r * 0.1, r * 0.25, r * 0.14, p.look, p.angry ? "angry" : "calm");
    oval(ctx, r * 0.12, r * 0.28, r * (0.12 + p.wind * 0.16), r * (0.08 + p.wind * 0.18), "#8a3a2a", 0);
    ctx.restore();
  },
  beetle(ctx, r, c, p) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (const k of [-1, 0, 1]) {
      const w = p.swing * (k ? 4 : -4);
      ctx.moveTo(k * r * 0.5, r * 0.3);
      ctx.lineTo(k * r * 0.75 + w, r * 0.95);
    }
    ctx.stroke();
    oval(ctx, r * 0.85, -r * 0.05, r * 0.48, r * 0.45, "#34466e");
    // Rhino horn.
    shape(ctx, "#f0e2c0", () => {
      ctx.moveTo(r * 1.05, -r * 0.35);
      ctx.quadraticCurveTo(r * 1.7, -r * 0.5, r * 1.6 + p.hit * 5, -r * 1.15);
      ctx.quadraticCurveTo(r * 1.25, -r * 0.75, r * 0.8, -r * 0.45);
      ctx.closePath();
    }, 3.5);
    shape(ctx, c, () => {
      ctx.moveTo(-r * 1.1, r * 0.4);
      ctx.bezierCurveTo(-r * 1.25, -r * 1.15, r * 0.75, -r * 1.25, r * 0.75, r * 0.4);
      ctx.quadraticCurveTo(-r * 0.2, r * 0.75, -r * 1.1, r * 0.4);
    });
    if (!blink) {
      ctx.strokeStyle = "rgba(20,30,70,0.5)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-r * 0.1, -r * 0.78);
      ctx.quadraticCurveTo(-r * 0.35, 0, -r * 0.15, r * 0.5);
      ctx.stroke();
      for (const [x, y, q] of [[-0.7, -0.1, 0.15], [0.3, 0.05, 0.14], [-0.5, 0.3, 0.1]]) oval(ctx, x * r, y * r, q * r, q * r, "#ffd866", 0);
    }
    shine(ctx, -r * 0.35, -r * 0.6, r * 0.35, r * 0.13, undefined, -0.2);
    eyes(ctx, r * 0.98, -r * 0.08, r * 0.17, r * 0.14, p.look, p.angry ? "angry" : "calm");
  },
  boar(ctx, r, c, p) {
    for (const [x, k] of [[-0.75, 1], [-0.4, -1], [0.35, 1], [0.65, -1]]) oval(ctx, x * r + p.swing * k * 4, r * 0.72 - Math.max(0, p.swing * k) * 3, r * 0.17, r * 0.34, "#5e3a24", 3.5);
    shape(ctx, "#7a4a2c", () => {
      ctx.moveTo(-r * 1.05, -r * 0.1);
      ctx.quadraticCurveTo(-r * 1.6, -r * 0.5, -r * 1.35, -r * 0.75 + Math.sin(p.t * 9) * 3);
      ctx.quadraticCurveTo(-r * 1.3, -r * 0.3, -r * 0.9, -r * 0.3);
    }, 3);
    oval(ctx, -r * 0.1, 0, r * 1.15, r * 0.78, c);
    // Bristles.
    const m = -r * 0.72;
    poly(ctx, "#4f2f1c", [-r * 0.9, m + 8, -r * 0.75, m - 5, -r * 0.5, m + 2, -r * 0.3, m - 8, -r * 0.05, m, r * 0.2, m - 7, r * 0.4, m + 4, r * 0.1, m + 8, -r * 0.4, m + 7], 3);
    shine(ctx, -r * 0.2, r * 0.35, r * 0.75, r * 0.25, "rgba(255,220,180,0.22)");
    ctx.save();
    ctx.translate(r * 0.85, r * 0.05);
    ctx.rotate(p.wind * 0.45 - p.hit * 0.4);
    poly(ctx, "#7a4a2c", [-r * 0.25, -r * 0.4, -r * 0.2, -r * 0.85, r * 0.12, -r * 0.45], 3);
    oval(ctx, 0, 0, r * 0.58, r * 0.52, c);
    oval(ctx, r * 0.5, r * 0.14, r * 0.27, r * 0.24, "#e0a08e", 3.5);
    if (!blink) for (const y of [-0.05, 0.1]) oval(ctx, r * (0.5 + y), r * 0.14, 1.6, 2.4, "#7a3a30", 0);
    shape(ctx, "#fff6df", () => {
      ctx.moveTo(r * 0.2, r * 0.32);
      ctx.quadraticCurveTo(r * 0.5, r * 0.6, r * 0.62, -r * 0.18);
      ctx.quadraticCurveTo(r * 0.38, r * 0.15, r * 0.2, r * 0.12);
      ctx.closePath();
    }, 3);
    eyes(ctx, r * 0.1, -r * 0.14, r * 0.17, r * 0.12, p.look, p.scowl, "#a02018");
    ctx.restore();
    if (p.wind > 0 && !blink) {
      // Steam.
      const k = (p.t * 3) % 1;
      ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - k)})`;
      ctx.beginPath();
      ctx.arc(r * 1.6 + k * 12, r * 0.2 - k * 5, 3 + k * 5, 0, TAU);
      ctx.fill();
    }
  },
  wolf(ctx, r, c, p) {
    const crouch = p.wind * r * 0.25;
    for (const [x, k] of [[-0.8, 1], [-0.5, -1], [0.4, -1], [0.7, 1]]) oval(ctx, x * r + p.swing * k * 6, r * 0.65 - Math.max(0, p.swing * k) * 3, r * 0.14, r * 0.42, "#5d6672", 3.5);
    ctx.translate(0, crouch);
    shape(ctx, "#b4bdc9", () => {
      const w = Math.sin(p.t * 7) * 4;
      ctx.moveTo(-r * 0.9, -r * 0.2);
      ctx.quadraticCurveTo(-r * 1.6, -r * 0.2 + w, -r * 1.95, -r * 0.95 + w);
      ctx.quadraticCurveTo(-r * 1.3, -r * 0.95, -r * 0.8, -r * 0.45);
      ctx.closePath();
    });
    oval(ctx, -r * 0.1, -r * 0.05, r * 1.1, r * 0.58, c);
    shine(ctx, 0, r * 0.25, r * 0.8, r * 0.2, "rgba(255,255,255,0.4)");
    // Ruff.
    poly(ctx, "#b4bdc9", [r * 0.25, -r * 0.6, r * 0.2, r * 0.1, r * 0.45, r * 0.5, r * 0.65, r * 0.2, r * 0.9, r * 0.45, r * 1, -r * 0.3]);
    ctx.save();
    ctx.translate(r * 0.85, -r * 0.5);
    ctx.rotate(p.wind * 0.3 - p.hit * 0.35);
    for (const x of [-0.32, 0.12]) poly(ctx, "#6f7884", [(x - 0.16) * r, -r * 0.25, x * r, -r * 0.95, (x + 0.22) * r, -r * 0.3], 3.5);
    oval(ctx, 0, 0, r * 0.52, r * 0.46, c);
    shape(ctx, "#dfe5ec", () => {
      ctx.moveTo(r * 0.15, -r * 0.08);
      ctx.lineTo(r * 0.85, r * 0.08);
      ctx.quadraticCurveTo(r * 0.85, r * 0.34, r * 0.2, r * 0.36);
      ctx.closePath();
    }, 3.5);
    oval(ctx, r * 0.84, r * 0.08, r * 0.11, r * 0.1, INK, 0);
    if (p.angry && !blink) poly(ctx, "#ffffff", [r * 0.45, r * 0.3, r * 0.52, r * 0.52, r * 0.6, r * 0.3, r * 0.68, r * 0.48, r * 0.74, r * 0.28], 1.5);
    eyes(ctx, r * 0.1, -r * 0.1, r * 0.2, r * 0.12, p.look, p.scowl, "#d89a10");
    ctx.restore();
  },
  spider(ctx, r, c, p) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const pass of [0, 1]) {
      ctx.strokeStyle = pass ? (blink ?? "#4d4070") : INK;
      ctx.lineWidth = pass ? 3 : 6;
      ctx.beginPath();
      for (const side of [-1, 1]) {
        for (let k = 0; k < 4; k++) {
          const w = p.swing * (k % 2 ? 4 : -4) * side;
          const x = side * r * (0.5 + k * 0.12);
          const foot = side * r * (0.75 + k * 0.32);
          ctx.moveTo(x * 0.6, 0);
          ctx.lineTo(foot * 0.8 + w * 0.5, -r * (0.95 - k * 0.22) - (p.wind && k === 0 ? r * 0.4 : 0));
          ctx.lineTo(foot + w, r * (0.35 + k * 0.14) - (p.wind && k === 0 ? r * 0.9 : 0));
        }
      }
      ctx.stroke();
    }
    oval(ctx, -r * 0.35, -r * 0.35, r * 0.85, r * 0.75, c);
    if (!blink) poly(ctx, "#c6f06a", [-r * 0.6, -r * 0.8, -r * 0.2, -r * 0.8, -r * 0.4, -r * 0.42, -r * 0.15, -r * 0.05, -r * 0.65, -r * 0.05, -r * 0.4, -r * 0.42], 0);
    oval(ctx, r * 0.5, r * 0.08, r * 0.5, r * 0.45, "#7d6ba8");
    if (!blink) {
      for (const [x, y, q] of [[0.36, -0.08, 0.15], [0.72, -0.08, 0.15], [0.26, 0.16, 0.08], [0.54, 0.14, 0.09], [0.82, 0.16, 0.08]]) {
        oval(ctx, x * r, y * r, q * r, q * r, "#c6f06a", 2);
        oval(ctx, (x + p.look.x * 0.05) * r, (y + p.look.y * 0.05) * r, q * r * 0.45, q * r * 0.55, INK, 0);
      }
    }
    poly(ctx, "#f2ead8", [r * 0.34, r * 0.4, r * 0.42, r * (0.72 + p.hit * 0.2), r * 0.5, r * 0.42], 2.5);
    poly(ctx, "#f2ead8", [r * 0.58, r * 0.42, r * 0.66, r * (0.72 + p.hit * 0.2), r * 0.74, r * 0.4], 2.5);
  },
  bandit(ctx, r, c, p, e) {
    const cloth = e.type.accent ?? "#7a3030", hood = e.type.accent ? shade(c, -0.35) : "#4b5a45";
    legs(ctx, r * 0.35, r * 0.65, r * 0.6, r * 0.26, p.swing, "#3f3227");
    shape(ctx, cloth, () => {
      ctx.moveTo(-r * 0.4, -r * 0.4);
      ctx.quadraticCurveTo(-r * 1.3, -r * 0.3 + Math.sin(p.t * 6) * 3, -r * 1.25, r * 0.15 + Math.sin(p.t * 6) * 3);
      ctx.quadraticCurveTo(-r * 0.8, 0, -r * 0.3, -r * 0.1);
      ctx.closePath();
    }, 3.5);
    shape(ctx, c, () => {
      ctx.moveTo(-r * 0.5, -r * 0.4);
      ctx.lineTo(r * 0.5, -r * 0.4);
      ctx.lineTo(r * 0.6, r * 0.55);
      ctx.quadraticCurveTo(0, r * 0.75, -r * 0.6, r * 0.55);
      ctx.closePath();
    });
    if (!blink) {
      ctx.strokeStyle = "#5a3a22";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, -r * 0.35);
      ctx.lineTo(r * 0.5, r * 0.45);
      ctx.stroke();
    }
    oval(ctx, 0, -r * 0.95, r * 0.72, r * 0.68, "#e7b98e");
    eyes(ctx, r * 0.18, -r * 1, r * 0.25, r * 0.13, p.look, p.scowl);
    // Mask and hood.
    shape(ctx, cloth, () => {
      ctx.moveTo(-r * 0.68, -r * 0.82);
      ctx.lineTo(r * 0.72, -r * 0.82);
      ctx.quadraticCurveTo(r * 0.6, -r * 0.3, 0, -r * 0.28);
      ctx.quadraticCurveTo(-r * 0.6, -r * 0.3, -r * 0.68, -r * 0.82);
    }, 2.5);
    shape(ctx, hood, () => {
      ctx.moveTo(-r * 0.8, -r * 0.6);
      ctx.quadraticCurveTo(-r * 1.05, -r * 1.85, 0, -r * 1.8);
      ctx.quadraticCurveTo(r * 0.95, -r * 1.75, r * 0.78, -r * 1.1);
      ctx.quadraticCurveTo(r * 0.1, -r * 1.5, -r * 0.4, -r * 1.1);
      ctx.closePath();
    });
    ctx.save();
    ctx.translate(r * 0.6, -r * 0.05);
    ctx.rotate(armAngle(p, -0.2));
    poly(ctx, "#dfe6ee", [r * 0.2, -3, r * 0.95, -2, r * 1.2, 1, r * 0.95, 3, r * 0.2, 3], 3);
    poly(ctx, "#5a3a22", [-r * 0.15, -2.5, r * 0.2, -2.5, r * 0.2, 2.5, -r * 0.15, 2.5], 3);
    oval(ctx, 0, 0, r * 0.24, r * 0.24, "#e7b98e", 3);
    ctx.restore();
  },
  wraith(ctx, r, c, p, e) {
    const float = Math.sin(p.t * 2.6) * 3 - 5;
    ctx.translate(0, float);
    if (!blink) {
      ctx.globalAlpha *= 0.18;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(0, -r * 0.3, r * (1.6 + p.wind * 0.4), 0, TAU);
      ctx.fill();
      ctx.globalAlpha /= 0.18;
    }
    const hem = (i: number) => r * 0.85 + Math.sin(p.t * 6 + i * 1.7) * 3;
    shape(ctx, e.type.accent ?? "#33505c", () => {
      ctx.moveTo(0, -r * 1.5);
      ctx.bezierCurveTo(r * 1.1, -r * 1.4, r * 0.8, -r * 0.2, r * 0.95, hem(0));
      ctx.lineTo(r * 0.5, hem(1) - 6);
      ctx.lineTo(r * 0.2, hem(2) + 2);
      ctx.lineTo(-r * 0.2, hem(3) - 6);
      ctx.lineTo(-r * 0.6, hem(4) + 2);
      ctx.lineTo(-r * 1.1, hem(5) - 3);
      ctx.bezierCurveTo(-r * 0.8, -r * 0.2, -r * 1.1, -r * 1.4, 0, -r * 1.5);
    });
    oval(ctx, r * 0.15, -r * 0.75, r * 0.55, r * 0.55, "#14222b", 3);
    if (!blink) {
      for (const side of [-1, 1]) oval(ctx, r * 0.18 + p.look.x * 2 + side * r * 0.22, -r * 0.75 + p.look.y * 2, r * 0.12, r * (0.16 + p.wind * 0.1), p.angry ? shade(c, 0.55) : c, 0, side * 0.35);
    }
    // Hands lift to cast, with fire in them.
    for (const side of [-1, 1]) {
      const hx = side * r * 0.95, hyy = -r * 0.1 - p.wind * r * 0.9 - p.hit * r * 0.3;
      if (p.wind && !blink) {
        ctx.fillStyle = shade(c, 0.35);
        ctx.beginPath();
        ctx.arc(hx, hyy - 7, 4 + Math.sin(p.t * 30) * 1.5 + p.wind * 3, 0, TAU);
        ctx.fill();
      }
      oval(ctx, hx, hyy, r * 0.22, r * 0.2, c, 3);
    }
  },
  brute(ctx, r, c, p) {
    legs(ctx, r * 0.45, r * 0.8, r * 0.5, r * 0.28, p.swing, "#4a3226");
    shape(ctx, "#5a4636", () => {
      ctx.moveTo(-r * 0.75, r * 0.2);
      ctx.lineTo(r * 0.75, r * 0.2);
      ctx.lineTo(r * 0.6, r * 0.8);
      ctx.lineTo(0, r * 0.65);
      ctx.lineTo(-r * 0.6, r * 0.8);
      ctx.closePath();
    });
    shape(ctx, c, () => {
      ctx.moveTo(-r * 0.95, -r * 0.65);
      ctx.quadraticCurveTo(0, -r * 1.05, r * 0.95, -r * 0.65);
      ctx.quadraticCurveTo(r * 0.95, r * 0.15, r * 0.65, r * 0.4);
      ctx.quadraticCurveTo(0, r * 0.6, -r * 0.65, r * 0.4);
      ctx.quadraticCurveTo(-r * 0.95, r * 0.15, -r * 0.95, -r * 0.65);
    });
    shine(ctx, r * 0.12, r * 0.08, r * 0.45, r * 0.32, "rgba(255,225,190,0.3)");
    oval(ctx, -r * 0.95, -r * 0.4, r * 0.34, r * 0.32, "#8d929c");
    oval(ctx, -r * 1, r * 0.1, r * 0.26, r * 0.28, c);
    ctx.save();
    ctx.translate(r * 0.15, -r * 0.95);
    for (const side of [-1, 1]) {
      shape(ctx, "#f0e6cc", () => {
        ctx.moveTo(side * r * 0.35, -r * 0.2);
        ctx.quadraticCurveTo(side * r * 0.95, -r * 0.25, side * r * 0.85, -r * 0.8);
        ctx.quadraticCurveTo(side * r * 0.6, -r * 0.45, side * r * 0.25, -r * 0.42);
        ctx.closePath();
      }, 3.5);
    }
    oval(ctx, 0, 0, r * 0.5, r * 0.48, c);
    shape(ctx, "#8d929c", () => {
      ctx.moveTo(-r * 0.5, -r * 0.12);
      ctx.quadraticCurveTo(-r * 0.5, -r * 0.58, 0, -r * 0.58);
      ctx.quadraticCurveTo(r * 0.5, -r * 0.58, r * 0.5, -r * 0.12);
      ctx.closePath();
    }, 3.5);
    eyes(ctx, r * 0.08, r * 0.02, r * 0.2, r * 0.1, p.look, p.scowl, "#c03020");
    for (const side of [-1, 1]) poly(ctx, "#fff6df", [r * 0.08 + side * r * 0.22 - 2, r * 0.36, r * 0.08 + side * r * 0.22, r * 0.12, r * 0.08 + side * r * 0.22 + 3, r * 0.36], 2);
    ctx.restore();
    // Maul.
    ctx.save();
    ctx.translate(r * 0.9, -r * 0.15);
    ctx.rotate(armAngle(p, -0.5));
    poly(ctx, "#6b4a2b", [-r * 0.3, -3, r * 1.1, -3, r * 1.1, 3, -r * 0.3, 3], 3.5);
    poly(ctx, "#7c8290", [r * 0.85, -r * 0.42, r * 1.45, -r * 0.42, r * 1.45, r * 0.42, r * 0.85, r * 0.42]);
    if (!blink) {
      ctx.fillStyle = "#a9afbb";
      ctx.fillRect(r * 0.9, -r * 0.36, r * 0.5, r * 0.2);
    }
    oval(ctx, 0, 0, r * 0.28, r * 0.28, c, 3.5);
    ctx.restore();
    oval(ctx, r * 0.92, -r * 0.45, r * 0.32, r * 0.3, "#8d929c");
  },
  golem(ctx, r, c, p, e) {
    const hot = p.enraged ? "#ff4a22" : e.type.accent ?? "#ffb03a";
    const glow = 0.65 + Math.sin(p.t * (p.enraged ? 9 : 3)) * 0.35;
    const dark = shade(c, -0.25), lite = shade(c, 0.25);
    for (const side of [-1, 1]) {
      const lift = Math.max(0, p.swing * side) * r * 0.15;
      poly(ctx, dark, [side * r * 0.2, r * 0.35 - lift, side * r * 0.75, r * 0.35 - lift, side * r * 0.82, r * 0.95 - lift, side * r * 0.15, r * 0.95 - lift]);
    }
    // Far arm, body, near arm.
    const arm = (side: number) => {
      const up = p.wind * r * 0.9 - p.hit * r * 0.3;
      poly(ctx, dark, [side * r * 0.75, -r * 0.65, side * r * 1.2, -r * 0.55 - up * 0.5, side * r * 1.3, r * 0.1 - up, side * r * 0.95, r * 0.15 - up]);
      poly(ctx, lite, [side * r * 0.85, r * 0.02 - up, side * r * 1.4, -r * 0.05 - up, side * r * 1.5, r * 0.45 - up, side * r * 1.2, r * 0.65 - up, side * r * 0.85, r * 0.5 - up]);
    };
    arm(-1);
    poly(ctx, c, [-r * 0.85, -r * 0.75, -r * 0.4, -r * 1, r * 0.5, -r * 0.98, r * 0.9, -r * 0.68, r * 0.75, r * 0.3, r * 0.3, r * 0.55, -r * 0.45, r * 0.52, -r * 0.8, r * 0.2]);
    if (!blink) {
      poly(ctx, lite, [-r * 0.75, -r * 0.7, -r * 0.35, -r * 0.92, r * 0.2, -r * 0.9, -r * 0.1, -r * 0.5, -r * 0.6, -r * 0.4], 0);
      // Cracks and the core.
      ctx.globalAlpha = glow;
      ctx.strokeStyle = hot;
      ctx.lineWidth = p.enraged ? 4.5 : 3;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.1);
      ctx.lineTo(-r * 0.35, r * 0.1);
      ctx.lineTo(-r * 0.4, r * 0.4);
      ctx.moveTo(0, -r * 0.1);
      ctx.lineTo(r * 0.4, -r * 0.3);
      ctx.lineTo(r * 0.6, -r * 0.6);
      ctx.moveTo(0, -r * 0.1);
      ctx.lineTo(r * 0.2, r * 0.35);
      ctx.stroke();
      ctx.globalAlpha = 1;
      oval(ctx, 0, -r * 0.1, r * 0.2, r * 0.2, hot, 3);
      oval(ctx, 0, -r * 0.1, r * 0.1, r * 0.1, "#fff3c0", 0);
      if (!e.type.accent) {
        oval(ctx, -r * 0.55, -r * 0.8, r * 0.28, r * 0.12, "#5d8f4a", 0, -0.4);
        oval(ctx, r * 0.55, -r * 0.82, r * 0.22, r * 0.1, "#6fa558", 0, 0.4);
      }
    }
    // Head.
    poly(ctx, lite, [-r * 0.3, -r * 0.85, -r * 0.36, -r * 1.3, r * 0.02, -r * 1.5, r * 0.45, -r * 1.35, r * 0.48, -r * 0.88, r * 0.1, -r * 0.75]);
    if (!blink) {
      poly(ctx, dark, [-r * 0.36, -r * 1.22, r * 0.47, -r * 1.22, r * 0.47, -r * 1.08, -r * 0.34, -r * 1.08], 0);
      ctx.globalAlpha = glow;
      for (const x of [-0.08, 0.26]) oval(ctx, x * r + p.look.x * 2, -r * 1.12 + p.look.y * 2, r * 0.085, r * 0.075, hot, 0);
      ctx.globalAlpha = 1;
    }
    arm(1);
  },
  penguin(ctx, r, c, p) {
    const slide = p.slide;
    ctx.save();
    if (slide) ctx.rotate(1.2);
    legs(ctx, r * 0.6, r * 0.7, r * 0.35, r * 0.3, slide ? 0 : p.swing, "#f0a03a");
    ctx.rotate(slide ? 0 : p.swing * 0.12);
    oval(ctx, 0, -r * 0.1, r * 0.82, r * 1.02, c);
    oval(ctx, r * 0.18, r * 0.08, r * 0.58, r * 0.78, "#f6f9fc", 0);
    // Flippers flap when it waddles and lift before a slide.
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * r * 0.74, -r * 0.3);
      ctx.rotate(-side * (0.35 + p.wind * 1.4 + (slide ? 1.5 : Math.abs(p.swing) * 0.5)));
      oval(ctx, 0, r * 0.4, r * 0.2, r * 0.5, shade(c, -0.15), 3.5);
      ctx.restore();
    }
    oval(ctx, r * 0.08, -r * 0.95, r * 0.6, r * 0.55, c);
    oval(ctx, r * 0.24, -r * 0.88, r * 0.42, r * 0.38, "#f6f9fc", 0);
    eyes(ctx, r * 0.24, -r * 1, r * 0.19, r * 0.12, p.look, p.angry ? "angry" : "calm");
    poly(ctx, "#f5a838", [r * 0.22, -r * 0.82, r * 0.82 + p.hit * 5, -r * 0.7, r * 0.22, -r * 0.6], 3);
    ctx.restore();
  },
  imp(ctx, r, c, p, e) {
    const pale = e.type.accent ?? "#ffffff";
    legs(ctx, r * 0.45, r * 0.6, r * 0.5, r * 0.2, p.swing, shade(c, -0.35));
    // Tail with a pointed tip.
    ctx.lineCap = "round";
    const w = Math.sin(p.t * 5) * 4;
    for (const [lw, col] of [[7, INK], [3.5, blink ?? c]] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(-r * 0.3, r * 0.3);
      ctx.quadraticCurveTo(-r * 1.3, r * 0.5, -r * 1.2, -r * 0.4 + w);
      ctx.stroke();
    }
    poly(ctx, pale, [-r * 1.2, -r * 0.85 + w, -r * 1.45, -r * 0.35 + w, -r * 0.95, -r * 0.35 + w], 3);
    oval(ctx, 0, r * 0.12, r * 0.55, r * 0.55, c);
    oval(ctx, r * 0.1, r * 0.2, r * 0.34, r * 0.36, pale, 0);
    // Horns, big head, big ears.
    for (const side of [-1, 1]) {
      poly(ctx, shade(c, -0.1), [side * r * 0.6, -r * 0.75, side * r * 1.25, -r * 1.15, side * r * 0.65, -r * 0.4], 3.5);
      shape(ctx, pale, () => {
        ctx.moveTo(side * r * 0.15, -r * 1.2);
        ctx.quadraticCurveTo(side * r * 0.2, -r * 1.75, side * r * 0.65, -r * 1.85);
        ctx.quadraticCurveTo(side * r * 0.5, -r * 1.45, side * r * 0.52, -r * 1.05);
        ctx.closePath();
      }, 3.5);
    }
    oval(ctx, 0, -r * 0.75, r * 0.74, r * 0.62, c);
    shine(ctx, -r * 0.25, -r * 1.05, r * 0.25, r * 0.12, undefined, -0.4);
    eyes(ctx, r * 0.14, -r * 0.8, r * 0.28, r * 0.17, p.look, p.angry ? "angry" : "calm");
    if (!blink) {
      // A grin that opens as it winds up.
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(r * 0.14, -r * 0.42, r * 0.26, r * (0.06 + p.wind * 0.14), 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      for (const k of [-0.1, 0.12]) ctx.fillRect(r * (0.1 + k), -r * 0.47, r * 0.1, r * 0.09);
    }
    // Throwing hand, with the shot in it.
    const lift = p.wind * r * 1.1;
    if (p.wind) oval(ctx, r * 0.7, -r * 0.5 - lift * 0.8, r * 0.3 * p.wind + 2, r * 0.3 * p.wind + 2, e.type.specials[0]?.shot === "fire" ? "#ffb03a" : "#ffffff", 2.5);
    oval(ctx, r * 0.62, r * 0.05 - lift * 0.8, r * 0.2, r * 0.2, c, 3);
    oval(ctx, -r * 0.58, r * 0.15, r * 0.2, r * 0.2, c, 3);
  },
  yeti(ctx, r, c, p, e) {
    const skin = e.type.accent ?? "#7d9cc4";
    legs(ctx, r * 0.45, r * 0.8, r * 0.5, r * 0.32, p.swing, c);
    // Shaggy outline: a ring of tufts.
    const fur = (x: number, y: number, rx: number, ry: number, n: number) => shape(ctx, c, () => {
      for (let i = 0; i <= n * 2; i++) {
        const a = (i / (n * 2)) * TAU;
        const k = i % 2 ? 1.1 : 0.94;
        const px = x + Math.cos(a) * rx * k, py = y + Math.sin(a) * ry * k;
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
    });
    const arm = (side: number) => {
      const up = p.wind * 2.3 - p.hit * 0.9;
      ctx.save();
      ctx.translate(side * r * 0.78, -r * 0.45);
      ctx.rotate(-side * (0.25 + up) + p.swing * 0.25);
      fur(0, r * 0.5, r * 0.3, r * 0.62, 8);
      oval(ctx, 0, r * 1.05, r * 0.26, r * 0.22, skin, 3.5);
      ctx.restore();
    };
    arm(-1);
    fur(0, -r * 0.15, r * 0.92, r * 0.9, 13);
    shine(ctx, 0, r * 0.35, r * 0.65, r * 0.3, "rgba(90,120,170,0.2)");
    fur(r * 0.08, -r * 1.02, r * 0.58, r * 0.5, 10);
    oval(ctx, r * 0.2, -r * 0.96, r * 0.4, r * 0.34, skin, 3);
    eyes(ctx, r * 0.22, -r * 1.06, r * 0.16, r * 0.1, p.look, p.scowl, "#c03020");
    if (!blink) {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(r * 0.22, -r * 0.8, r * 0.2, r * (0.06 + p.wind * 0.1), 0, 0, TAU);
      ctx.fill();
    }
    for (const side of [-1, 1]) poly(ctx, "#ffffff", [r * 0.22 + side * r * 0.12 - 2, -r * 0.74, r * 0.22 + side * r * 0.12, -r * 0.92, r * 0.22 + side * r * 0.12 + 3, -r * 0.74], 2);
    arm(1);
  },
  scorpion(ctx, r, c, p, e) {
    const dark = e.type.accent ?? shade(c, -0.35);
    ctx.lineCap = "round";
    for (const [lw, col] of [[6, INK], [3, blink ?? dark]] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const w = p.swing * (k % 2 ? 4 : -4);
        const x = (-0.55 + k * 0.32) * r;
        ctx.moveTo(x, r * 0.1);
        ctx.lineTo(x - r * 0.12 + w * 0.5, r * 0.5);
        ctx.lineTo(x + w, r * 0.95);
      }
      ctx.stroke();
    }
    // Tail arcs over the back and whips forward on a hit.
    const whip = p.hit * 0.9 - p.wind * 0.45;
    let x = -r * 0.8, y = -r * 0.1, a = 2.5;
    for (let k = 0; k < 6; k++) {
      const q = r * (0.33 - k * 0.025);
      oval(ctx, x, y, q, q, k % 2 ? c : shade(c, 0.12), 3.5);
      x += Math.cos(a) * r * 0.4;
      y -= Math.sin(a) * r * 0.4;
      a -= 0.42 + whip * 0.12;
    }
    poly(ctx, "#f2e2c0", [x - r * 0.15, y - r * 0.2, x + r * 0.5 + p.hit * 6, y + r * 0.2, x - r * 0.05, y + r * 0.2], 3);
    oval(ctx, -r * 0.1, r * 0.1, r * 0.95, r * 0.5, c);
    if (!blink) {
      ctx.strokeStyle = "rgba(0,0,0,0.22)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (const k of [-0.55, -0.2, 0.15]) {
        ctx.moveTo(k * r, -r * 0.3);
        ctx.quadraticCurveTo((k + 0.1) * r, r * 0.1, k * r, r * 0.5);
      }
      ctx.stroke();
    }
    oval(ctx, r * 0.7, r * 0.1, r * 0.42, r * 0.38, c);
    eyes(ctx, r * 0.78, -r * 0.02, r * 0.15, r * 0.11, p.look, p.scowl);
    // Claws snap.
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(r * 1.15, r * 0.15 + side * r * 0.42);
      ctx.rotate(side * 0.2);
      const open = 0.25 + Math.abs(Math.sin(p.t * 3 + side)) * 0.2 + p.wind * 0.3;
      for (const jaw of [-1, 1]) {
        ctx.save();
        ctx.rotate(jaw * open);
        oval(ctx, r * 0.28, jaw * r * 0.08, r * 0.34, r * 0.14, jaw < 0 ? c : shade(c, -0.12), 3.5);
        ctx.restore();
      }
      oval(ctx, 0, 0, r * 0.2, r * 0.2, dark, 3);
      ctx.restore();
    }
  },
  dragon(ctx, r, c, p, e) {
    const trim = e.type.accent ?? "#ffd23f", belly = shade(c, 0.45), dark = shade(c, -0.3);
    const glow = 0.6 + Math.sin(p.t * (p.enraged ? 10 : 4)) * 0.4;
    const flap = Math.sin(p.t * (p.slide ? 14 : 3.2)) * 0.3 + p.wind * 0.45;
    const wing = (far: boolean) => {
      ctx.save();
      ctx.translate(-r * (far ? 0.05 : 0.3), -r * 0.55);
      ctx.rotate(-flap - (far ? -0.2 : 0));
      shape(ctx, far ? shade(trim, -0.35) : trim, () => {
        ctx.moveTo(0, 0);
        ctx.lineTo(-r * 0.55, -r * 1.5);
        ctx.lineTo(-r * 1.1, -r * 1.25);
        ctx.quadraticCurveTo(-r * 1.05, -r * 0.9, -r * 1.75, -r * 0.75);
        ctx.quadraticCurveTo(-r * 1.25, -r * 0.5, -r * 1.6, -r * 0.05);
        ctx.quadraticCurveTo(-r * 0.8, -r * 0.25, 0, r * 0.3);
        ctx.closePath();
      });
      if (!blink) {
        ctx.strokeStyle = "rgba(0,0,0,0.25)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (const [x, y] of [[-1.08, -1.2], [-1.7, -0.73], [-1.55, -0.07]]) {
          ctx.moveTo(-r * 0.1, 0);
          ctx.lineTo(x * r, y * r);
        }
        ctx.stroke();
      }
      ctx.restore();
    };
    wing(true);
    // Tail.
    const sway = Math.sin(p.t * 2) * r * 0.12;
    shape(ctx, c, () => {
      ctx.moveTo(-r * 0.6, -r * 0.2);
      ctx.quadraticCurveTo(-r * 1.4, r * 0.1, -r * 1.95, -r * 0.35 + sway);
      ctx.quadraticCurveTo(-r * 1.5, r * 0.65, -r * 0.5, r * 0.55);
      ctx.closePath();
    });
    poly(ctx, trim, [-r * 1.85, -r * 0.3 + sway, -r * 2.3, -r * 0.65 + sway, -r * 2.15, -r * 0.1 + sway], 3.5);
    for (const [x, k] of [[-0.55, 1], [0.35, -1]]) {
      const lift = Math.max(0, p.swing * k) * r * 0.15;
      oval(ctx, x * r + p.swing * k * 5, r * 0.62 - lift, r * 0.28, r * 0.36, dark);
      for (const q of [-0.14, 0.04, 0.22]) poly(ctx, "#fff6df", [(x + q) * r + p.swing * k * 5, r * 0.86 - lift, (x + q + 0.14) * r + p.swing * k * 5, r * 0.86 - lift, (x + q + 0.12) * r + p.swing * k * 5, r * 1.02 - lift], 2);
    }
    oval(ctx, -r * 0.1, r * 0.05, r * 0.95, r * 0.68, c);
    oval(ctx, r * 0.15, r * 0.28, r * 0.6, r * 0.38, belly, 0);
    // Neck rises, head dips as it breathes.
    const hx = r * (0.95 + p.wind * 0.1 + p.hit * 0.35), hy = -r * (1.05 + p.wind * 0.3 - p.hit * 0.4);
    shape(ctx, c, () => {
      ctx.moveTo(r * 0.2, -r * 0.45);
      ctx.quadraticCurveTo(r * 0.4, hy, hx - r * 0.3, hy - r * 0.15);
      ctx.lineTo(hx, hy + r * 0.3);
      ctx.quadraticCurveTo(r * 0.85, -r * 0.2, r * 0.75, r * 0.15);
      ctx.closePath();
    });
    for (let k = 0; k < 4; k++) poly(ctx, trim, [(-0.65 + k * 0.27) * r, -r * (0.5 + k * 0.05), (-0.6 + k * 0.27) * r, -r * (0.9 + k * 0.04), (-0.4 + k * 0.27) * r, -r * (0.52 + k * 0.05)], 3);
    wing(false);
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(p.hit * 0.3 - p.wind * 0.25);
    for (const k of [0, 1]) shape(ctx, "#fff0d0", () => {
      ctx.moveTo(-r * 0.2 + k * r * 0.2, -r * 0.2);
      ctx.quadraticCurveTo(-r * 0.5 + k * r * 0.2, -r * 0.5, -r * 0.7 + k * r * 0.2, -r * 0.5);
      ctx.quadraticCurveTo(-r * 0.5 + k * r * 0.2, -r * 0.2, -r * 0.3 + k * r * 0.2, -r * 0.02);
      ctx.closePath();
    }, 3.5);
    const jaw = p.wind * 0.4 + p.hit * 0.3;
    ctx.save();
    ctx.rotate(jaw);
    poly(ctx, dark, [0, r * 0.08, r * 0.72, r * 0.12, r * 0.66, r * 0.28, 0, r * 0.3]);
    ctx.restore();
    if (jaw && !blink) oval(ctx, r * 0.5, r * 0.14, r * 0.2 * glow + p.wind * r * 0.1, r * 0.1 + p.wind * r * 0.08, trim, 0);
    shape(ctx, c, () => {
      ctx.moveTo(-r * 0.32, -r * 0.05);
      ctx.quadraticCurveTo(-r * 0.2, -r * 0.38, r * 0.2, -r * 0.28);
      ctx.lineTo(r * 0.8, -r * 0.08);
      ctx.quadraticCurveTo(r * 0.9, r * 0.12, r * 0.7, r * 0.14);
      ctx.lineTo(-r * 0.2, r * 0.2);
      ctx.closePath();
    });
    if (!blink) oval(ctx, r * 0.74, -r * 0.01, 2.5, 2, INK, 0);
    oval(ctx, r * 0.2, -r * 0.12, r * 0.11, r * 0.09, p.enraged ? "#ff5030" : "#ffe14d", 3);
    if (!blink) oval(ctx, r * 0.23, -r * 0.12, r * 0.03, r * 0.08, INK, 0);
    if (!blink && p.scowl === "angry") {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(r * 0.04, -r * 0.28);
      ctx.lineTo(r * 0.36, -r * 0.17);
      ctx.stroke();
    }
    ctx.restore();
  },
};

/** Where a miniboss's crown sits, in radii. */
const CROWN: Partial<Record<Enemy["type"]["shape"], [number, number]>> = {
  slime: [0, -1.1], beetle: [-0.15, -0.85], boar: [0.75, -0.5], wolf: [0.8, -1.05], spider: [0.5, -0.4], bandit: [0.05, -1.7], wraith: [0, -1.42], brute: [0.15, -1.48], penguin: [0.08, -1.42], yeti: [0.08, -1.46], scorpion: [0.68, -0.28],
};

function crown(ctx: Ctx, x: number, y: number, w: number) {
  poly(ctx, "#ffd23f", [-w, 0, -w * 1.15, -w * 1.05, -w * 0.5, -w * 0.5, 0, -w * 1.3, w * 0.5, -w * 0.5, w * 1.15, -w * 1.05, w, 0].map((v, i) => v + (i % 2 ? y : x)), 3.5);
  if (!blink) for (const k of [-0.55, 0, 0.55]) oval(ctx, x + k * w, y - w * 0.24, w * 0.13, w * 0.13, k ? "#5cc8ff" : "#ff5b6e", 0);
}

/** Pose and draw one creature at its feet-and-shadow position. */
export function drawEnemy(ctx: Ctx, e: Enemy, t: number, corpse?: Corpse) {
  const r = e.type.radius;
  const a = e.action;
  const dir = Math.cos(e.facing) >= -0.01 ? 1 : -1;
  const wind = a?.phase === "windup" ? a.t / a.dur : 0;
  const hit = e.lunge > 0 ? 1 - e.lunge / 0.2 : 0;
  const gait = a && a.phase !== "dash" ? 0 : Math.sin(e.step * (0.22 / Math.sqrt(r / 16)));
  const pose: Pose = {
    t: t + e.id * 1.37, swing: gait, look: { x: Math.abs(Math.cos(e.facing)), y: Math.sin(e.facing) },
    angry: e.state === "chase", scowl: e.state === "leash" ? "calm" : "angry", wind, hit, aim: dir > 0 ? e.facing : Math.PI - e.facing, enraged: e.enraged && e.state !== "leash", slide: a?.phase === "dash",
  };

  ctx.save();
  ctx.translate(e.x + e.kx, e.y + e.ky);
  let sx = 1, sy = 1, lift = 0, tilt = 0;
  if (corpse) {
    // Pop up, then flatten and fade.
    const k = corpse.age / CORPSE_LIFE;
    sx = 1 + k * 0.45;
    sy = Math.max(0.05, 1 - k * k * 0.95);
    lift = Math.sin(Math.min(1, k * 1.6) * Math.PI) * 14;
    ctx.globalAlpha = 1 - k * k;
    blink = corpse.age < 0.09 ? "#ffffff" : null;
  } else {
    blink = e.flash > 0.03 ? "#ffffff" : null;
    if (e.flash > 0) { sx += e.flash * 1.3; sy -= e.flash * 1.3; }
    if (wind) {
      // Squash down and tremble; slammers leap at the end.
      const slam = a!.special!.kind === "slam";
      const leap = slam ? Math.max(0, (wind - 0.6) / 0.4) : 0;
      const load = leap ? 0 : wind;
      sx += load * 0.16;
      sy -= load * 0.16;
      ctx.translate(Math.sin(t * 70) * wind * 1.6, 0);
      if (leap) lift = Math.sin(Math.min(1, leap) * Math.PI) * r * 1.3;
    } else if (a?.phase === "dash") {
      sx = 1.18;
      sy = 0.88;
      lift = Math.sin((a.t / a.dur) * Math.PI) * (e.type.shape === "wolf" ? 16 : 3);
    } else if (a?.phase === "exposed") {
      tilt = Math.sin(t * 5) * 0.12;
      sy = 0.92;
    } else if (gait) lift = Math.abs(gait) * 2;
    if (hit) {
      const k = Math.sin(hit * Math.PI) * r * 0.45;
      ctx.translate(Math.cos(e.facing) * k, Math.sin(e.facing) * k);
    }
  }
  shadow(ctx, r * 0.85, r * 1.1, Math.max(0.4, 1 - lift / 50));
  ctx.translate(0, r * 0.85 - lift);
  ctx.rotate(tilt);
  ctx.scale(dir * sx, sy);
  ctx.translate(0, -r * 0.85);
  ctx.save();
  BODY[e.type.shape](ctx, r, e.type.color, pose, e);
  ctx.restore();
  const c = e.type.mini && CROWN[e.type.shape];
  if (c) crown(ctx, c[0] * r, c[1] * r + (e.type.shape === "wraith" ? Math.sin(pose.t * 2.6) * 3 - 5 : 0), r * 0.34);
  blink = null;
  ctx.restore();
  if (corpse) return;

  // Poison: bubbles, more of them the deeper it goes.
  for (let i = 0; i < Math.ceil(e.venom / 2); i++) {
    const k = (t * 0.8 + i * 0.37) % 1;
    ctx.globalAlpha = 1 - k;
    oval(ctx, e.x + Math.sin(i * 2.4) * r * 0.8, e.y - k * r * 1.6, 4 - k * 2, 4 - k * 2, "#b6f04a", 2);
  }
  ctx.globalAlpha = 1;
  // Burning: small flames. Bleeding: drops.
  if (e.burn > 0) {
    for (let i = 0; i < 4; i++) {
      const k = (t * 1.5 + i * 0.27) % 1;
      ctx.globalAlpha = 0.9 * (1 - k);
      oval(ctx, e.x + Math.sin(i * 2.1 + e.id) * r * 0.75, e.y + r * 0.4 - k * r * 1.5, 5 - k * 3.5, 6.5 - k * 4.5, i % 2 ? "#ffd05a" : "#ff7a2b", 0);
    }
  }
  if (e.bleed) {
    for (let i = 0; i < 2; i++) {
      const k = (t * 1.3 + i * 0.5) % 1;
      ctx.globalAlpha = 1 - k;
      oval(ctx, e.x + (i ? -1 : 1) * r * 0.5, e.y + k * r * 0.9, 2.4, 3.4, "#e0303a", 0);
    }
  }
  ctx.globalAlpha = 1;
  if (e.slow > 0) {
    ctx.fillStyle = "rgba(140,215,255,0.35)";
    ctx.beginPath();
    ctx.ellipse(e.x, e.y + r * 0.5, r * 1.3, r * 0.6, 0, 0, TAU);
    ctx.fill();
  }
  if (a?.phase === "exposed") {
    // Dizzy stars.
    for (let i = 0; i < 3; i++) {
      const q = t * 5 + (i / 3) * TAU;
      drawStat(ctx, "crit", e.x + Math.cos(q) * r * 0.9, e.y - r * 1.5 + Math.sin(q) * r * 0.25, 11, "#ffe14d");
    }
  }
}

// ---------- stat icons ----------

const paths = new Map<string, Path2D>();
/** A 24×24 icon path centred on (x, y), `size` units across. */
export function drawIcon(ctx: Ctx, d: string, x: number, y: number, size: number, color: string, outline = 6) {
  let path = paths.get(d);
  if (!path) paths.set(d, (path = new Path2D(d)));
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / 24, size / 24);
  if (outline) {
    ctx.lineWidth = outline;
    ctx.lineJoin = "round";
    ctx.strokeStyle = INK;
    ctx.stroke(path);
  }
  ctx.fillStyle = color;
  ctx.fill(path, "evenodd");
  ctx.restore();
}
export const drawStat = (ctx: Ctx, stat: Stat, x: number, y: number, size: number, color: string) => drawIcon(ctx, STAT_PATH[stat], x, y, size, color);
