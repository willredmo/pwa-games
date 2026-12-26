import { drawEnemy, drawGrave, drawHero, drawIcon, drawStat } from "./characters";
import { DEADLY, PLAYER_RADIUS, STAT, isBig, short, type EnemyType, type Stat } from "./data";
import { TAU, circle, drawGround, drawIsland, drawPonds, drawTrails, ellipse, hash, islandImage } from "./ground";
import { SKILL_PATH } from "./icons";
import { EMBER_TIME, FOG, MINE_R, WELL_R, WELL_TIME, METEOR_FALL, METEOR_R, executable, isGrudge, leftIn, maxHp, reach, threat, type Enemy, type GameState } from "./sim";
import {
  CENTER, FIRES, GRID, HOUSES, REGIONS, STALL, WORLD_H, WORLD_W, ZONES, gridKey, homeOf, inland, isLair, regionAt, zoneAt,
  type Chest, type Fire, type Obstacle, type Pt, type RegionId,
} from "./world";

// Canvas 2D, top-down, flat shapes. No ctx.filter / roundRect (Safari); all
// motion from game time.

export interface Stick {
  active: boolean;
  ox: number;
  oy: number;
  x: number;
  y: number;
}

export interface View {
  cam: Pt;
  scale: number;
}

function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const still = window.matchMedia("(prefers-reduced-motion: reduce)");

// ---------- places ----------

const WELL: Pt = { x: 3800, y: 3990 };

function drawVillage(ctx: CanvasRenderingContext2D, t: number) {
  // Trodden ground where the trails meet.
  const [edge, dirt] = REGIONS.valley.theme.path;
  ellipse(ctx, CENTER.x, CENTER.y + 14, 127, 97, edge);
  ellipse(ctx, CENTER.x, CENTER.y + 14, 120, 90, dirt);
  for (const h of HOUSES) {
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(h.x + 8, h.y + 10, h.w, h.h);
    ctx.fillStyle = "#e8d7b5";
    ctx.fillRect(h.x, h.y + h.h * 0.55, h.w, h.h * 0.45);
    ctx.fillStyle = "#6b4a2b";
    ctx.fillRect(h.x + h.w / 2 - 9, h.y + h.h - 22, 18, 22);
    ctx.fillStyle = h.roof;
    ctx.beginPath();
    ctx.moveTo(h.x - 8, h.y + h.h * 0.6);
    ctx.lineTo(h.x + h.w / 2, h.y - 6);
    ctx.lineTo(h.x + h.w + 8, h.y + h.h * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.beginPath();
    ctx.moveTo(h.x - 8, h.y + h.h * 0.6);
    ctx.lineTo(h.x + h.w / 2, h.y - 6);
    ctx.lineTo(h.x + h.w / 2, h.y + h.h * 0.6);
    ctx.closePath();
    ctx.fill();
  }
  // well
  circle(ctx, WELL.x, WELL.y, 26, "#8f8d9b");
  circle(ctx, WELL.x, WELL.y, 17, "#2c5f8f");
  // shop stall with striped awning
  const sx = STALL.x - 50, sy = STALL.y - 40;
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fillRect(sx + 6, sy + 10, 100, 70);
  ctx.fillStyle = "#8a5a35";
  ctx.fillRect(sx + 6, sy + 30, 88, 46);
  ctx.fillStyle = "#c9a46c";
  ctx.fillRect(sx + 10, sy + 34, 80, 16);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? "#ffffff" : "#3fa34d";
    ctx.fillRect(sx + i * 20, sy, 20, 34);
  }
  ctx.fillStyle = "#2f7d3a";
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(sx + i * 20 + 10, sy + 34, 10, 0, Math.PI);
    ctx.fill();
  }
  // crossed swords over the smith's stall
  const bob = Math.sin(t * 3) * 3;
  drawStat(ctx, "damage", STALL.x, sy - 22 + bob, 28, "#ffd23f");
}

/** Flame colours by land: outer, middle, heart. */
const FLAME: Record<RegionId, [string, string, string]> = {
  valley: ["#ff7a24", "#ffb93b", "#fff0ad"],
  frost: ["#3f9df0", "#8fdcff", "#f4fdff"],
  ember: ["#d92e1c", "#ff7f26", "#ffd766"],
};

function flamePath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, lean: number) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.bezierCurveTo(x - w * 1.2, y - h * 0.05, x - w * 0.9, y - h * 0.5, x + lean, y - h);
  ctx.bezierCurveTo(x + w * 0.5, y - h * 0.6, x + w * 1.3, y - h * 0.15, x, y);
  ctx.fill();
}

/** Light on the ground round a lit fire, under everything that stands. */
function drawGlow(ctx: CanvasRenderingContext2D, f: Fire, t: number) {
  const r = 150 + Math.sin(t * 7 + f.x) * 4 + Math.sin(t * 11) * 3;
  const g = ctx.createRadialGradient(f.x, f.y, 10, f.x, f.y, r);
  const cold = regionAt(f.x, f.y).id === "frost";
  g.addColorStop(0, cold ? "rgba(140,215,255,0.5)" : "rgba(255,190,80,0.5)");
  g.addColorStop(1, cold ? "rgba(140,215,255,0)" : "rgba(255,170,60,0)");
  ctx.fillStyle = g;
  ctx.fillRect(f.x - r, f.y - r, r * 2, r * 2);
}

function drawFire(ctx: CanvasRenderingContext2D, f: Fire, lit: boolean, t: number) {
  const { x, y } = f;
  const region = regionAt(x, y);
  ellipse(ctx, x + 4, y + 6, 31, 19, "rgba(0,0,0,0.22)");
  ellipse(ctx, x, y + 2, 25, 15, lit ? "#3a2a26" : "#5b5552");
  const stones = (from: number, to: number) => {
    for (let i = from; i < to; i++) {
      const a = (i / 9) * TAU;
      circle(ctx, x + Math.cos(a) * 25, y + 2 + Math.sin(a) * 15, 7, "#4b4552");
      circle(ctx, x + Math.cos(a) * 25 - 0.7, y + 1 + Math.sin(a) * 15, 5.2, region.theme.rock[i % 2]);
    }
  };
  stones(5, 9);
  ctx.lineCap = "round";
  for (const [x1, y1, x2, y2] of [[-15, 5, 13, -6], [15, 5, -13, -6], [-17, 0, 17, 1]]) {
    ctx.strokeStyle = "#33211a";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(x + x1, y + y1);
    ctx.lineTo(x + x2, y + y2);
    ctx.stroke();
    ctx.strokeStyle = lit ? "#8a4f28" : "#77675c";
    ctx.lineWidth = 5.5;
    ctx.stroke();
  }
  if (lit) {
    FLAME[region.id].forEach((col, i) => {
      const k = 1 - i * 0.3;
      ctx.fillStyle = col;
      const h = (46 + Math.sin(t * 9 + i * 2 + x) * 5 + Math.sin(t * 15 + i) * 3) * k;
      if (!i) {
        flamePath(ctx, x - 10, y + 4, 9, h * 0.6, Math.sin(t * 8) * 3 - 3);
        flamePath(ctx, x + 11, y + 4, 9, h * 0.68, Math.sin(t * 7 + 2) * 3 + 3);
      }
      flamePath(ctx, x, y + 6, 16 * k, h, Math.sin(t * 6 + i) * 4);
    });
    for (let i = 0; i < 4; i++) {
      const k = (t * 0.6 + i / 4) % 1;
      ctx.globalAlpha = 1 - k;
      circle(ctx, x + Math.sin(i * 4 + k * 5) * 14, y - 22 - k * 48, 2.4 * (1 - k) + 0.6, FLAME[region.id][1]);
    }
    ctx.globalAlpha = 1;
  }
  stones(0, 5);
  if (lit) return;
  // Cold, but something still waits in the ash.
  const k = (t * 0.45 + x * 0.01) % 1;
  ctx.globalAlpha = 0.5 * (1 - k);
  ctx.strokeStyle = "#ffd98a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 28 + k * 26, 17 + k * 16, 0, 0, TAU);
  ctx.stroke();
  ctx.globalAlpha = 1;
  glint(ctx, x + 5, y - 8, 8 * Math.max(0, Math.sin(t * 2 + x)), "#ffe7a8");
}

/** Four-pointed sparkle. */
function glint(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  if (r < 0.5) return;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

function drawChest(ctx: CanvasRenderingContext2D, c: Chest, open: boolean, t: number) {
  const { x, y } = c;
  const dark = "#2b1f2a", gold = open ? "#b99a4e" : "#ffcf4a";
  ellipse(ctx, x + 5, y + 13, 27, 12, "rgba(0,0,0,0.24)");
  const box = (bx: number, by: number, w: number, h: number, r: number, fill: string) => {
    ctx.fillStyle = dark;
    rrect(ctx, bx - 2.5, by - 2.5, w + 5, h + 5, r + 2);
    ctx.fill();
    ctx.fillStyle = fill;
    rrect(ctx, bx, by, w, h, r);
    ctx.fill();
  };
  if (open) {
    // Lid thrown back, nothing left inside.
    box(x - 20, y - 23, 40, 15, 5, "#6f4a2e");
    box(x - 20, y - 8, 40, 22, 3, "#8a5c36");
    ctx.fillStyle = "#241822";
    ctx.fillRect(x - 17, y - 8, 34, 8);
  } else {
    box(x - 20, y - 6, 40, 20, 3, "#a9682f");
    box(x - 20, y - 19, 40, 16, 7, "#c98440");
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.fillRect(x - 15, y - 17, 30, 3);
  }
  ctx.fillStyle = gold;
  for (const dx of [-15, 10]) ctx.fillRect(x + dx, open ? y : y - 18, 5, open ? 13 : 31);
  if (open) return;
  box(x - 4, y - 6, 8, 9, 2, gold);
  const k = (t * 0.4 + c.id * 0.37) % 1;
  if (k < 0.3) glint(ctx, x - 13 + k * 60, y - 17, 11 * Math.sin((k / 0.3) * Math.PI), "#fffbe0");
}

/** White text with a dark rim. */
function tag(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color = "#fff") {
  ctx.font = `800 ${size}px -apple-system, system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = size * 0.3;
  ctx.strokeStyle = "rgba(20,16,24,0.85)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

let ringGlow = 0;
/** How far your weapon reaches; brighter with a creature inside. */
function drawReach(ctx: CanvasRenderingContext2D, s: GameState, near: Enemy[], dt: number) {
  const h = s.hero;
  if (h.dead) return;
  const r = reach(s) + PLAYER_RADIUS;
  const hit = near.some((e) => Math.hypot(e.x - h.x, e.y - h.y) <= r + e.type.radius);
  ringGlow += ((hit ? 1 : 0) - ringGlow) * (1 - Math.exp(-dt * 10));
  ctx.beginPath();
  ctx.arc(h.x, h.y, r, 0, TAU);
  ctx.fillStyle = `rgba(255,255,255,${0.025 + ringGlow * 0.03})`;
  ctx.fill();
  // A whole number of dashes, so there is no seam. The dark one shows up on snow.
  const dash = (r * TAU) / Math.max(12, Math.round((r * TAU) / 22));
  ctx.setLineDash([dash * 0.55, dash * 0.45]);
  ctx.lineDashOffset = still.matches ? 0 : -s.time * 5;
  ctx.lineCap = "butt";
  ctx.lineWidth = 4;
  ctx.strokeStyle = `rgba(30,24,40,${0.16 + ringGlow * 0.12})`;
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = `rgba(255,${255 - ringGlow * 20},${255 - ringGlow * 90},${0.45 + ringGlow * 0.35})`;
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawObstacle(ctx: CanvasRenderingContext2D, o: Obstacle) {
  const { x, y, r } = o;
  ellipse(ctx, x + r * 0.25, y + r * 0.45, r * 0.95, r * 0.55, "rgba(0,0,0,0.22)");
  switch (o.kind) {
    case "tree": {
      const g = o.tint > 0.8 ? ["#c98b2c", "#e0a640", "#f2c35e"] : ["#2f7a35", "#3f9444", "#5bb05a"];
      circle(ctx, x, y - r * 0.2, r, g[0]);
      circle(ctx, x - r * 0.25, y - r * 0.4, r * 0.7, g[1]);
      circle(ctx, x - r * 0.4, y - r * 0.6, r * 0.32, g[2]);
      break;
    }
    case "snowpine":
    case "pine": {
      const layers = o.kind === "pine" ? ([["#24603a", 1], ["#2f7647", 0.72], ["#3d8d55", 0.45]] as const) : ([["#3f7480", 1], ["#a9cbd8", 0.74], ["#f4fafd", 0.48]] as const);
      for (const [col, k] of layers) {
        ctx.fillStyle = col;
        ctx.beginPath();
        const n = 9;
        for (let i = 0; i <= n * 2; i++) {
          const a = (i / (n * 2)) * TAU + o.tint;
          const rr = (i % 2 ? r * 0.72 : r) * k;
          const px = x + Math.cos(a) * rr;
          const py = y - r * 0.3 + Math.sin(a) * rr;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.fill();
      }
      break;
    }
    case "crystal":
      for (const [dx, h, w, col] of [[-0.45, 1.1, 0.34, "#7fb9e0"], [0.5, 0.9, 0.3, "#93cbee"], [0.02, 1.75, 0.46, "#a9dcf8"]] as const) {
        const bx = x + dx * r, by = y + r * 0.35, hh = h * r, ww = w * r;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(bx - ww, by);
        ctx.lineTo(bx - ww * 0.8, by - hh * 0.65);
        ctx.lineTo(bx, by - hh);
        ctx.lineTo(bx + ww * 0.8, by - hh * 0.65);
        ctx.lineTo(bx + ww, by);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.beginPath();
        ctx.moveTo(bx - ww * 0.8, by - hh * 0.65);
        ctx.lineTo(bx, by - hh);
        ctx.lineTo(bx - ww * 0.1, by - 2);
        ctx.lineTo(bx - ww * 0.8, by);
        ctx.closePath();
        ctx.fill();
      }
      break;
    case "spire":
      // Obsidian with a hot seam.
      ctx.fillStyle = "#2a2030";
      ctx.beginPath();
      ctx.moveTo(x - r * 0.9, y + r * 0.45);
      ctx.lineTo(x - r * 0.55, y - r * 0.7);
      ctx.lineTo(x - r * 0.05, y - r * (1.3 + o.tint * 0.5));
      ctx.lineTo(x + r * 0.5, y - r * 0.5);
      ctx.lineTo(x + r * 0.95, y + r * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#54425c";
      ctx.beginPath();
      ctx.moveTo(x - r * 0.55, y - r * 0.7);
      ctx.lineTo(x - r * 0.05, y - r * (1.3 + o.tint * 0.5));
      ctx.lineTo(x - r * 0.15, y + r * 0.3);
      ctx.lineTo(x - r * 0.7, y + r * 0.3);
      ctx.closePath();
      ctx.fill();
      if (o.tint > 0.45) {
        ctx.strokeStyle = "#ff7a2c";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x + r * 0.1, y - r * 0.8);
        ctx.lineTo(x + r * 0.25, y - r * 0.3);
        ctx.lineTo(x + r * 0.1, y + r * 0.3);
        ctx.stroke();
      }
      break;
    case "deadtree":
      ctx.strokeStyle = "#3b2a2a";
      ctx.lineCap = "round";
      for (const [x1, y1, x2, y2, w] of [[0, 0.4, 0.05, -0.9, 0.34], [0, -0.3, -0.75, -1.1, 0.2], [0.03, -0.5, 0.7, -1.2, 0.18], [0.05, -0.8, -0.2, -1.6, 0.16], [-0.45, -0.8, -0.5, -1.45, 0.1], [0.45, -0.95, 0.95, -0.95, 0.1]]) {
        ctx.lineWidth = w * r;
        ctx.beginPath();
        ctx.moveTo(x + x1 * r, y + y1 * r);
        ctx.lineTo(x + x2 * r, y + y2 * r);
        ctx.stroke();
      }
      break;
    case "rock": {
      ctx.fillStyle = "#77757f";
      ctx.beginPath();
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU + o.tint * 2;
        const rr = r * (0.8 + hash(i, Math.floor(o.tint * 1000)) * 0.3);
        if (i === 0) ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8);
        else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8);
      }
      ctx.closePath();
      ctx.fill();
      ellipse(ctx, x - r * 0.2, y - r * 0.25, r * 0.5, r * 0.3, "#9a98a4");
      break;
    }
    case "pillar":
      circle(ctx, x, y, r, "#a29e92");
      circle(ctx, x, y, r * 0.75, "#c2bdae");
      circle(ctx, x - r * 0.2, y - r * 0.2, r * 0.3, "#d8d3c4");
      break;
    case "bush":
      circle(ctx, x - r * 0.4, y, r * 0.7, "#3b8a3d");
      circle(ctx, x + r * 0.4, y, r * 0.7, "#3b8a3d");
      circle(ctx, x, y - r * 0.35, r * 0.75, "#4aa14a");
      if (o.tint > 0.6) {
        circle(ctx, x - r * 0.3, y - r * 0.4, 3, "#ff5b6e");
        circle(ctx, x + r * 0.35, y - r * 0.1, 3, "#ff5b6e");
      }
      break;
  }
}

// ---------- danger and effects ----------

/** Where attacks are about to land: an outline that fills up as time runs out. */
function drawDanger(ctx: CanvasRenderingContext2D, e: Enemy) {
  const a = e.action;
  if (!a?.special || a.phase === "exposed") return;
  const sp = a.special;
  const k = a.phase === "dash" ? 1 : Math.min(1, a.t / a.dur);
  const late = k > 0.8;
  ctx.strokeStyle = late ? "rgba(255,240,220,0.95)" : "rgba(255,70,50,0.9)";
  ctx.lineWidth = 3;
  if (sp.length) {
    for (const lane of sp.kind === "charge" || a.phase === "windup" ? a.lanes : []) {
      ctx.strokeStyle = late ? "rgba(255,240,220,0.95)" : "rgba(255,70,50,0.9)";
      ctx.lineWidth = 3;
      ctx.save();
      ctx.translate(a.ox, a.oy);
      ctx.rotate(lane);
      ctx.fillStyle = "rgba(255,70,50,0.2)";
      rrect(ctx, 0, -sp.size, sp.length, sp.size * 2, sp.size * 0.8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(255,70,50,0.34)";
      rrect(ctx, 0, -sp.size, Math.max(4, sp.length * k), sp.size * 2, sp.size * 0.8);
      ctx.fill();
      // Chevrons show which way it goes.
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.lineWidth = 4;
      const c = sp.size * 0.45;
      ctx.beginPath();
      for (let x = 50; x < sp.length - 10; x += 55) {
        ctx.moveTo(x - c, -c);
        ctx.lineTo(x, 0);
        ctx.lineTo(x - c, c);
      }
      ctx.stroke();
      ctx.restore();
    }
    return;
  }
  for (const c of a.spots) {
    circle(ctx, c.x, c.y, sp.size, "rgba(255,70,50,0.2)");
    ctx.stroke();
    circle(ctx, c.x, c.y, sp.size * k, "rgba(255,70,50,0.34)");
  }
}

/** Boulders on their way down (the Warden's rocks). */
function drawFalling(ctx: CanvasRenderingContext2D, e: Enemy) {
  const a = e.action;
  if (a?.phase !== "windup" || a.special!.kind !== "rocks") return;
  const k = a.t / a.dur;
  if (k < 0.55) return;
  const q = (k - 0.55) / 0.45;
  const land = homeOf(e.type.id).region;
  for (const c of a.spots) {
    const y = c.y - (1 - q * q) * 420;
    if (e.type.boss) {
      circle(ctx, c.x, y, 25, "#2b1f2a");
      circle(ctx, c.x, y, 22, REGIONS[land].theme.rock[0]);
      ellipse(ctx, c.x - 6, y - 8, 10, 6, REGIONS[land].theme.rock[1]);
    } else {
      const flame = land === "ember" ? "rgba(255,140,50,0.9)" : land === "frost" ? "rgba(190,238,255,0.95)" : e.type.shape === "slime" ? "rgba(79,195,161,0.85)" : e.type.mini ? "rgba(200,168,255,0.85)" : "rgba(143,245,226,0.8)";
      // Soul fire rises out of the ground instead.
      for (let i = 0; i < 5; i++) {
        const an = (i / 5) * TAU + a.t * 6;
        circle(ctx, c.x + Math.cos(an) * 30 * (1 - q * 0.5), c.y + Math.sin(an) * 16 - q * 22, 3 + q * 5, flame);
      }
    }
  }
}

function drawShots(ctx: CanvasRenderingContext2D, s: GameState) {
  for (const b of s.shots) {
    ctx.save();
    ctx.translate(b.x, b.y);
    const ang = Math.atan2(b.vy, b.vx);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#2b1f2a";
    if (b.look === "wave") {
      ctx.rotate(ang);
      ctx.globalAlpha = Math.min(1, b.left * 4);
      ctx.fillStyle = "#bfe4ff";
      ctx.beginPath();
      ctx.arc(-10, 0, 34, -1.1, 1.1);
      ctx.arc(-24, 0, 36, 0.85, -0.85, true);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();
    } else if (b.look === "arrow") {
      ctx.rotate(ang);
      ctx.strokeStyle = "#2b1f2a";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
      ctx.strokeStyle = "#e9d3a0";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = b.weapon?.color ?? "#ffffff";
      ctx.strokeStyle = "#2b1f2a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(10, -5.5);
      ctx.lineTo(10, 5.5);
      ctx.closePath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(-22, -6);
      ctx.lineTo(-18, 0);
      ctx.lineTo(-22, 6);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
    } else if (b.look === "boomerang") {
      ctx.rotate(s.time * 18);
      ctx.fillStyle = b.weapon?.color ?? "#ffffff";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(-6, -6);
      ctx.quadraticCurveTo(4, -22, 22, -20);
      ctx.quadraticCurveTo(10, -12, 8, 2);
      ctx.quadraticCurveTo(-4, 6, -12, 22);
      ctx.quadraticCurveTo(-18, 6, -6, -6);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
    } else if (b.look === "orb") {
      for (let i = 3; i > 0; i--) circle(ctx, -Math.cos(ang) * i * 9, -Math.sin(ang) * i * 9, b.r * (0.85 - i * 0.18), "rgba(255,190,90,0.5)");
      circle(ctx, 0, 0, b.r, "#8a3ad0");
      circle(ctx, 0, 0, b.r * 0.72, "#ffb04b");
      circle(ctx, 0, 0, b.r * 0.36, "#fff3c0");
    } else if (b.look === "web") {
      ctx.rotate(s.time * 5);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.fillStyle = "rgba(255,255,255,0.3)";
      ctx.beginPath();
      ctx.arc(0, 0, b.r, 0, TAU);
      ctx.fill();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI;
        ctx.moveTo(Math.cos(a) * b.r, Math.sin(a) * b.r);
        ctx.lineTo(-Math.cos(a) * b.r, -Math.sin(a) * b.r);
      }
      ctx.moveTo(b.r * 0.55, 0);
      ctx.arc(0, 0, b.r * 0.55, 0, TAU);
      ctx.stroke();
    } else if (b.look === "fire") {
      const k = 1 + Math.sin(s.time * 30 + b.x) * 0.15;
      for (let i = 3; i > 0; i--) circle(ctx, -Math.cos(ang) * i * 8, -Math.sin(ang) * i * 8, b.r * (0.8 - i * 0.18), "rgba(255,120,40,0.5)");
      circle(ctx, 0, 0, b.r * k, "#e8421e");
      circle(ctx, 0, 0, b.r * 0.7 * k, "#ffa02c");
      circle(ctx, 0, 0, b.r * 0.35, "#fff0b0");
    } else if (b.look === "ice") {
      ctx.rotate(ang);
      ctx.fillStyle = "#c9f1ff";
      ctx.strokeStyle = "#3f7fb0";
      ctx.beginPath();
      ctx.moveTo(b.r * 1.5, 0);
      ctx.lineTo(0, -b.r * 0.55);
      ctx.lineTo(-b.r * 1.1, 0);
      ctx.lineTo(0, b.r * 0.55);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
    } else if (b.look === "snow") {
      circle(ctx, 0, 0, b.r * 0.9, "#6f9cc0");
      circle(ctx, 0, 0, b.r * 0.9 - 2, "#ffffff");
      circle(ctx, 2, 2, b.r * 0.45, "#d6e6f2");
    } else if (b.look === "knife") {
      ctx.rotate(s.time * 22);
      ctx.fillStyle = "#e6edf5";
      ctx.beginPath();
      ctx.moveTo(-2, -3);
      ctx.lineTo(12, -2);
      ctx.lineTo(15, 1);
      ctx.lineTo(-2, 3);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
      ctx.fillStyle = "#5a3a22";
      ctx.fillRect(-10, -2.5, 8, 5);
    } else {
      circle(ctx, 0, 0, b.r * 0.8, "#2b1f2a");
      circle(ctx, 0, 0, b.r * 0.8 - 2, "#a5713a");
      circle(ctx, -2, -2, b.r * 0.25, "#e0b27a");
    }
    ctx.restore();
  }
}

function drawFx(ctx: CanvasRenderingContext2D, s: GameState) {
  for (const q of s.parts) {
    const k = 1 - q.age / q.life;
    ctx.globalAlpha = Math.min(1, k * 1.6);
    circle(ctx, q.x, q.y, q.size * k + 0.5, q.color);
  }
  for (const f of s.fx) {
    const k = f.age / f.life;
    ctx.globalAlpha = 1 - k;
    ctx.strokeStyle = f.color;
    if (f.kind === "bolt") {
      // Jagged line, re-rolled a few times a second.
      const flick = Math.floor(f.age * 30);
      for (const [w, col] of [[8, "rgba(140,110,255,0.5)"], [3, "#ffffff"]] as const) {
        ctx.lineWidth = w;
        ctx.strokeStyle = col;
        ctx.beginPath();
        f.pts!.forEach((p, i) => {
          if (!i) return ctx.moveTo(p.x, p.y - 8);
          const o = f.pts![i - 1];
          for (let j = 1; j < 5; j++) {
            const m = j / 5;
            ctx.lineTo(o.x + (p.x - o.x) * m + (hash(i * 7 + j, flick) - 0.5) * 22, o.y - 8 + (p.y - o.y) * m + (hash(j, flick + i) - 0.5) * 22);
          }
          ctx.lineTo(p.x, p.y - 8);
        });
        ctx.stroke();
      }
    } else if (f.kind === "lance") {
      const p = f.pts![0];
      ctx.lineCap = "round";
      for (const [w, col] of [[24 * (1 - k), f.color], [8 * (1 - k), "#ffffff"]] as const) {
        ctx.lineWidth = w;
        ctx.strokeStyle = col;
        ctx.beginPath();
        ctx.moveTo(f.x + (p.x - f.x) * 0.2, f.y + (p.y - f.y) * 0.2);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
    } else if (f.kind === "drip") {
      // Wounds passing on: drops along an arc.
      const [a, b] = f.pts!;
      for (let i = 0; i < 4; i++) {
        const q = Math.min(1, Math.max(0, k * 1.5 - i * 0.12));
        circle(ctx, a.x + (b.x - a.x) * q, a.y + (b.y - a.y) * q - Math.sin(q * Math.PI) * 26, 5 - i, f.color);
      }
    } else if (f.kind === "shade") {
      // Shadow Twin's round cut: two dark crescents.
      ctx.lineCap = "round";
      for (const o of [0, Math.PI]) {
        ctx.lineWidth = 13 * (1 - k);
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * (0.55 + 0.45 * k), k * 5 + o, k * 5 + o + 2.2);
        ctx.stroke();
      }
    } else if (f.kind === "spin") {
      const turn = k * 9;
      ctx.lineCap = "round";
      for (const o of [0, Math.PI]) {
        ctx.lineWidth = 16 * (1 - k);
        ctx.beginPath();
        ctx.arc(s.hero.x, s.hero.y, f.r * (0.7 + k * 0.3), turn + o, turn + o + 2);
        ctx.stroke();
      }
    } else {
      ctx.lineWidth = 7 * (1 - k) + 1;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * (0.4 + 0.6 * Math.sqrt(k)), 0, TAU);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  // Your own meteors: gold, so they never look like a danger area.
  for (const m of s.meteors) {
    const k = 1 - m.t / METEOR_FALL;
    ctx.strokeStyle = "rgba(255,200,90,0.9)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(m.x, m.y, METEOR_R * (1.15 - 0.15 * k), 0, TAU);
    ctx.stroke();
    const x = m.x + 130 * (1 - k), y = m.y - 420 * (1 - k);
    for (let i = 4; i > 0; i--) circle(ctx, x + i * 7, y - i * 20, 17 - i * 3, `rgba(255,${100 + i * 20},40,${0.6 - i * 0.1})`);
    circle(ctx, x, y, 19, "#6b3020");
    circle(ctx, x, y, 15, "#ff8a2c");
    circle(ctx, x - 3, y + 4, 8, "#ffe08a");
  }
  for (const o of s.orbs) {
    const c = STAT[o.stat].color;
    ctx.globalAlpha = 0.35;
    circle(ctx, o.x, o.y, 15 + Math.sin(s.time * 12) * 2, c);
    ctx.globalAlpha = 1;
    drawStat(ctx, o.stat, o.x, o.y, 18 * Math.min(1, o.age * 8), c);
  }
}

const threats = new Map<EnemyType, string>();
let threatAt = 0;
/** Colour by how much a plain fight would cost the hero. Worked out anew twice a second. */
function threatColor(s: GameState, e: Enemy): string {
  if (Math.abs(s.time - threatAt) > 0.5) {
    threats.clear();
    threatAt = s.time;
  }
  let c = threats.get(e.type);
  if (!c) {
    const k = threat(s, e.type);
    threats.set(e.type, (c = k > DEADLY ? "#ff4b4b" : k > 0.2 ? "#ffab3b" : k > 0.03 ? "#ffffff" : "#b5b5b5"));
  }
  return c;
}

function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, frac: number, fill: string, label?: string) {
  const h = 12;
  ctx.fillStyle = "rgba(20,16,24,0.85)";
  rrect(ctx, x - w / 2 - 2, y - 2, w + 4, h + 4, 5);
  ctx.fill();
  ctx.fillStyle = "#3a2f36";
  rrect(ctx, x - w / 2, y, w, h, 4);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = fill;
    rrect(ctx, x - w / 2, y, Math.max(6, w * frac), h, 4);
    ctx.fill();
  }
  if (label) {
    ctx.font = "800 11px -apple-system, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(20,16,24,0.9)";
    ctx.strokeText(label, x, y + h / 2 + 0.5);
    ctx.fillStyle = "#fff";
    ctx.fillText(label, x, y + h / 2 + 0.5);
  }
}

/** How much of each is in the air: fades as you cross from land to land. */
const weather = { snow: 0, ash: 0 };

/** Snow falls, embers rise. Flakes slide with the camera so they feel part of the world. */
function drawWeather(ctx: CanvasRenderingContext2D, t: number, cam: Pt, scale: number, w: number, h: number, kind: "snow" | "ash", much: number) {
  const wrap = (v: number, n: number) => ((v % n) + n) % n;
  ctx.fillStyle = kind === "snow" ? "#ffffff" : "#ffa04a";
  for (let i = 0; i < 46; i++) {
    const a = hash(i, 7), b = hash(i, 19), depth = 0.6 + a * 0.8;
    const x = wrap(a * w * 3 + Math.sin(t * (0.6 + b) + i) * 22 - cam.x * scale * depth, w + 20) - 10;
    const y = wrap(b * h * 3 + t * (kind === "snow" ? 46 : -34) * depth - cam.y * scale * depth, h + 20) - 10;
    ctx.globalAlpha = much * (kind === "snow" ? 0.85 : 0.35 + 0.45 * Math.abs(Math.sin(t * 2 + i)));
    ctx.beginPath();
    ctx.arc(x, y, (kind === "snow" ? 2.2 : 1.6) * depth, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---------- maps ----------

const seenAt = (s: GameState, p: Pt) => {
  const cx = Math.floor((p.x / WORLD_W) * FOG), cy = Math.floor((p.y / WORLD_H) * FOG);
  return cx >= 0 && cy >= 0 && cx < FOG && cy < FOG && !!s.seen[cy * FOG + cx];
};

/** Bosses show on the maps once you have seen their lair, or are close to it. */
const known = (s: GameState, e: Enemy) => seenAt(s, e.home) || Math.hypot(e.x - s.hero.x, e.y - s.hero.y) < 1300;

const FOG_PX = 160;
let fogCanvas: HTMLCanvasElement | null = null;
let fogOf: Uint8Array | null = null;
let fogCount = -1;
/** Parchment over what you haven't seen, with a soft, darker rim. Redrawn when more is seen. */
function fogImage(s: GameState): HTMLCanvasElement {
  let count = 0;
  for (let i = 0; i < s.seen.length; i++) count += s.seen[i];
  if (fogCanvas && fogOf === s.seen && fogCount === count) return fogCanvas;
  fogOf = s.seen;
  fogCount = count;
  if (!fogCanvas) {
    fogCanvas = document.createElement("canvas");
    fogCanvas.width = fogCanvas.height = FOG_PX;
  }
  const ctx = fogCanvas.getContext("2d")!;
  const img = ctx.createImageData(FOG_PX, FOG_PX);
  // Smooth (quadratic spline) weights of the three cells round each pixel.
  const at: number[] = [], w: [number, number, number][] = [];
  for (let i = 0; i < FOG_PX; i++) {
    const u = ((i + 0.5) / FOG_PX) * FOG, c = Math.floor(u), q = u - c;
    at.push(c);
    w.push([0.5 * (1 - q) ** 2, 0.5 + q * (1 - q), 0.5 * q * q]);
  }
  const cell = (x: number, y: number) => s.seen[Math.max(0, Math.min(FOG - 1, y)) * FOG + Math.max(0, Math.min(FOG - 1, x))];
  for (let y = 0; y < FOG_PX; y++) {
    for (let x = 0; x < FOG_PX; x++) {
      let v = 0;
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) v += w[y][j] * w[x][i] * cell(at[x] + i - 1, at[y] + j - 1);
      v += (hash(x, y) - 0.5) * 0.05;
      const k = Math.max(0, Math.min(1, (v - 0.25) / 0.4));
      const a = 1 - k * k * (3 - 2 * k);
      const rim = Math.max(0, Math.min(1, v * 3.2));
      const o = (y * FOG_PX + x) * 4;
      img.data[o] = 233 - rim * 40;
      img.data[o + 1] = 220 - rim * 50;
      img.data[o + 2] = 192 - rim * 64;
      img.data[o + 3] = a * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return fogCanvas;
}

/** Small map signs, about `r` from middle to edge. */
function fireSign(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, f: Fire, lit: boolean) {
  circle(ctx, x, y, r * 1.15, "#2b2433");
  circle(ctx, x, y, r * 0.95, lit ? "#5a3324" : "#8b8590");
  const [outer, mid] = lit ? FLAME[regionAt(f.x, f.y).id] : ["#5b5560", "#6d6773"];
  ctx.fillStyle = outer;
  flamePath(ctx, x, y + r * 0.7, r * 0.62, r * 1.45, 0);
  ctx.fillStyle = mid;
  flamePath(ctx, x, y + r * 0.65, r * 0.34, r * 0.85, 0);
}

function chestSign(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, open: boolean) {
  ctx.fillStyle = "#2b2433";
  ctx.fillRect(x - r * 1.2, y - r, r * 2.4, r * 2);
  ctx.fillStyle = open ? "#8d8378" : "#e0943c";
  ctx.fillRect(x - r * 0.9, y - r * 0.7, r * 1.8, r * 1.4);
  ctx.fillStyle = open ? "#5d554e" : "#ffe07a";
  ctx.fillRect(x - r * 0.9, y - r * 0.2, r * 1.8, r * 0.3);
  if (!open) ctx.fillRect(x - r * 0.25, y - r * 0.4, r * 0.5, r * 0.8);
}

function crownSign(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  [[-1, 0.7], [-1.1, -0.6], [-0.45, 0], [0, -0.95], [0.45, 0], [1.1, -0.6], [1, 0.7]].forEach(([a, b], i) => (i ? ctx.lineTo(x + a * r, y + b * r) : ctx.moveTo(x + a * r, y + b * r)));
  ctx.closePath();
  ctx.lineJoin = "round";
  ctx.lineWidth = r * 0.7;
  ctx.strokeStyle = "#2b2433";
  ctx.stroke();
  ctx.fillStyle = "#ffd23f";
  ctx.fill();
}

function heroSign(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, facing: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(facing);
  ctx.scale(r / 8, r / 8);
  ctx.fillStyle = "#ffd23f";
  ctx.strokeStyle = "#5a3a10";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(-6, -6);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-6, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

const grudgeFoe = (s: GameState) => (s.grudge ? s.enemies.find((e) => e.state !== "dead" && isGrudge(s, e)) : undefined);

/** A green tick: nothing left to beat here. */
function tickSign(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  circle(ctx, x, y, r, "#2b2433");
  circle(ctx, x, y, r * 0.8, "#3fa34d");
  ctx.beginPath();
  ctx.moveTo(x - r * 0.4, y + r * 0.02);
  ctx.lineTo(x - r * 0.1, y + r * 0.34);
  ctx.lineTo(x + r * 0.42, y - r * 0.32);
  ctx.lineWidth = r * 0.26;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();
}

const WASH = 190;
/** Cleared zones: a pale gold wash with a gold edge, and the points each one covers. */
function clearedWash(cleared: Set<string>) {
  const c = document.createElement("canvas");
  c.width = c.height = WASH;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(WASH, WASH);
  const cell = WORLD_W / WASH;
  const names: (string | null)[] = [];
  const spots = new Map<string, Pt[]>();
  for (let i = 0; i < WASH * WASH; i++) {
    const x = ((i % WASH) + 0.5) * cell, y = (Math.floor(i / WASH) + 0.5) * cell;
    const name = inland(x, y) > 0 ? zoneAt(x, y).name : "";
    names.push(cleared.has(name) ? name : null);
    if (!cleared.has(name)) continue;
    const list = spots.get(name);
    if (list) list.push({ x, y });
    else spots.set(name, [{ x, y }]);
  }
  for (let i = 0; i < names.length; i++) {
    if (!names[i]) continue;
    const edge = [1, -1, WASH, -WASH].some((d) => names[i + d] !== names[i]);
    img.data.set(edge ? [255, 205, 60, 255] : [255, 236, 150, 105], i * 4);
  }
  ctx.putImageData(img, 0, 0);
  return { image: c, spots };
}

/** Where a cleared zone's tick goes: near its middle (south of the camp for the meadow's ring), off other signs. */
function tickSpot(s: GameState, spots: Pt[], signs: Pt[], k: number, gap: number): Pt | null {
  let dx = 0, dy = 0, r = 0;
  for (const p of spots) {
    const d = Math.hypot(p.x - CENTER.x, p.y - CENTER.y) || 1;
    dx += (p.x - CENTER.x) / d;
    dy += (p.y - CENTER.y) / d;
    r += d / spots.length;
  }
  const n = Math.hypot(dx, dy);
  const [ux, uy] = n > spots.length * 0.2 ? [dx / n, dy / n] : [0, 1];
  const mid = { x: CENTER.x + ux * r, y: CENTER.y + uy * r };
  let best: Pt | null = null, low = Infinity;
  for (const p of spots) {
    if (!seenAt(s, p)) continue;
    const near = signs.filter((q) => Math.hypot(q.x - p.x * k, q.y - p.y * k) < gap).length;
    const cost = Math.hypot(p.x - mid.x, p.y - mid.y) + near * 900;
    if (cost < low) {
      low = cost;
      best = p;
    }
  }
  return best;
}

/** The big map: all you have explored, on a square of `size` CSS pixels. */
export function drawWorldMap(ctx: CanvasRenderingContext2D, s: GameState, size: number, dpr: number, focus?: Pt) {
  const k = size / WORLD_W;
  ctx.save();
  ctx.setTransform(dpr * k, 0, 0, dpr * k, 0, 0);
  drawIsland(ctx, s.world.obstacles);
  ctx.imageSmoothingEnabled = true;
  const cleared = new Set(ZONES.filter((z) => !z.safe && !leftIn(s, z.name)).map((z) => z.name));
  const wash = cleared.size ? clearedWash(cleared) : null;
  if (wash) ctx.drawImage(wash.image, 0, 0, WORLD_W, WORLD_H);
  ctx.drawImage(fogImage(s), 0, 0, WORLD_W, WORLD_H);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const u = Math.max(0.8, Math.min(1.5, size / 360));
  const signs: Pt[] = [];
  const sign = (p: Pt) => {
    signs.push({ x: p.x * k, y: p.y * k });
    return signs[signs.length - 1];
  };
  // Camps: a red dot while anything lives there, a green one once it's beaten. A cleared zone needs none.
  const lived = new Set(s.enemies.filter((e) => e.state !== "dead").map((e) => e.camp));
  s.world.camps.forEach((c, i) => {
    if (isLair(c.type) || !seenAt(s, c) || cleared.has(homeOf(c.type).name)) return;
    circle(ctx, c.x * k, c.y * k, 3.1 * u, "#2b2433");
    circle(ctx, c.x * k, c.y * k, 2.2 * u, lived.has(i) ? "#ff5a4b" : "#5fd66f");
  });
  for (const c of s.world.chests) {
    if (!seenAt(s, c)) continue;
    const p = sign(c);
    chestSign(ctx, p.x, p.y, 3.6 * u, s.opened.includes(c.id));
  }
  for (const f of FIRES) {
    const lit = s.fires.includes(f.id);
    if (!lit && !seenAt(s, f)) continue;
    const p = sign(f);
    fireSign(ctx, p.x, p.y, 7 * u, f, lit);
  }
  for (const e of s.enemies) {
    if (!isBig(e.type) || e.state === "dead" || !seenAt(s, e.home)) continue;
    const p = sign(e);
    if (e.type.boss) drawIcon(ctx, SKILL_PATH.execute, p.x, p.y, 21 * u, "#ff4b4b");
    else crownSign(ctx, p.x, p.y, 5.5 * u);
  }
  const pin = (p: Pt, color: string) => {
    circle(ctx, p.x * k, p.y * k, 6.5 * u, "#2b2433");
    circle(ctx, p.x * k, p.y * k, 4.5 * u, color);
  };
  const foe = grudgeFoe(s);
  if (foe) pin(foe, "#ff3b3b");
  if (s.grave) pin(s.grave, "#9fe8ff");
  for (const spots of wash?.spots.values() ?? []) {
    const at = tickSpot(s, spots, signs, k, 17 * u);
    if (!at) continue;
    const p = sign(at);
    tickSign(ctx, p.x, p.y, 9 * u);
  }
  // Each land's name, in the middle of what you have seen of it.
  const mid: Record<RegionId, [number, number, number]> = { valley: [0, 0, 0], frost: [0, 0, 0], ember: [0, 0, 0] };
  const cell = WORLD_W / FOG;
  for (let i = 0; i < s.seen.length; i++) {
    if (!s.seen[i]) continue;
    const x = ((i % FOG) + 0.5) * cell, y = (Math.floor(i / FOG) + 0.5) * cell;
    const d = Math.hypot(x - CENTER.x, y - CENTER.y);
    if (d < 1150 || d > 3500) continue;
    const m = mid[regionAt(x, y).id];
    m[0] += x;
    m[1] += y;
    m[2]++;
  }
  for (const id of Object.keys(mid) as RegionId[]) {
    const [x, y, n] = mid[id];
    if (n < 10) continue;
    const text = REGIONS[id].name;
    ctx.font = `800 ${15 * u}px -apple-system, system-ui, sans-serif`;
    const half = ctx.measureText(text).width / 2 + 6;
    // The clearest spot near the middle: signs matter more than names.
    let at: Pt | null = null, best = Infinity;
    for (let i = -6; i <= 6; i++) {
      for (let j = -2; j <= 2; j++) {
        const p = { x: Math.max(half, Math.min(size - half, (x / n) * k + j * 16 * u)), y: (y / n) * k + i * 9 * u };
        if (!seenAt(s, { x: p.x / k, y: p.y / k })) continue;
        const hits = signs.filter((q) => Math.abs(q.x - p.x) < half + 6 * u && Math.abs(q.y - p.y) < 16 * u).length;
        const cost = hits * 40 + Math.abs(i) * 4 + Math.abs(j) * 5;
        if (cost < best) {
          best = cost;
          at = p;
        }
      }
    }
    if (at) tag(ctx, text, at.x, at.y, 15 * u, "#fff4d6");
  }

  if (focus) {
    for (const [w, color] of [[6, "#2b2433"], [3, "#ffe27a"]] as const) {
      ctx.lineWidth = w * u;
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.arc(focus.x * k, focus.y * k, 14 * u, 0, TAU);
      ctx.stroke();
    }
  }
  circle(ctx, s.hero.x * k, s.hero.y * k, 12 * u, "rgba(255,255,255,0.4)");
  heroSign(ctx, s.hero.x * k, s.hero.y * k, 11 * u, s.hero.facing);
  ctx.restore();
}

/** Outlined arrowhead pointing along +x, centred at x. */
function pointer(ctx: CanvasRenderingContext2D, x: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.strokeStyle = "#2b2433";
  ctx.lineWidth = 2.5;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x + r, 0);
  ctx.lineTo(x - r * 0.7, -r);
  ctx.lineTo(x - r * 0.3, 0);
  ctx.lineTo(x - r * 0.7, r);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
}

/** An arrow by the hero to the nearest living boss, while it's off screen. */
function drawBossArrow(ctx: CanvasRenderingContext2D, s: GameState, onScreen: (e: Enemy) => boolean) {
  const h = s.hero;
  if (h.dead) return;
  let near: Enemy | null = null;
  let best = 1300;
  for (const e of s.enemies) {
    if (!isBig(e.type) || e.state === "dead") continue;
    // Only one that is close: the maps show the rest.
    const d = Math.hypot(e.x - h.x, e.y - h.y);
    if (d < best) {
      best = d;
      near = e;
    }
  }
  if (!near || onScreen(near)) return;
  const a = Math.atan2(near.y - h.y, near.x - h.x);
  const color = near.type.boss ? "#ff6b6b" : "#ffd23f";
  ctx.save();
  // Steps back while you're fighting.
  ctx.globalAlpha = s.enemies.some((e) => e.state === "chase") ? 0.35 : 0.95;
  ctx.translate(h.x, h.y - 8);
  ctx.save();
  ctx.rotate(a);
  pointer(ctx, 88 + (still.matches ? 0 : Math.sin(s.time * 4) * 3), 12, color);
  ctx.restore();
  ctx.font = "800 12px -apple-system, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 3.5;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(20,16,24,0.85)";
  ctx.fillStyle = "#fff";
  const x = Math.cos(a) * 92, y = Math.sin(a) * 92 + 22;
  ctx.strokeText(near.type.name, x, y);
  ctx.fillText(near.type.name, x, y);
  ctx.restore();
}

function drawMinimap(ctx: CanvasRenderingContext2D, s: GameState, cx: number, cy: number, R: number) {
  const span = 750; // world radius shown
  const k = R / span;
  const h = s.hero;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.fillStyle = "#e9dcc0";
  ctx.fill();
  ctx.clip();
  const img = islandImage(s.world.obstacles);
  ctx.imageSmoothingEnabled = true;
  if (img) {
    ctx.drawImage(img, cx - h.x * k, cy - h.y * k, WORLD_W * k, WORLD_H * k);
    const fog = fogImage(s), left = cx - h.x * k, top = cy - h.y * k, W = WORLD_W * k, H = WORLD_H * k;
    ctx.drawImage(fog, left, top, W, H);
    // Past the edge of the world: more sea, its fog drawn out from the edge.
    const beyond = (sx: number, sy: number, sw: number, sh: number, x: number, y: number, w: number, hh: number) => {
      ctx.fillStyle = "#3f97c4";
      ctx.fillRect(x, y, w, hh);
      ctx.drawImage(fog, sx, sy, sw, sh, x, y, w, hh);
    };
    if (top > cy - R) beyond(0, 0, FOG_PX, 1, left, cy - R, W, top - cy + R + 0.5);
    if (top + H < cy + R) beyond(0, FOG_PX - 1, FOG_PX, 1, left, top + H - 0.5, W, cy + R - top - H + 0.5);
    if (left > cx - R) beyond(0, 0, 1, FOG_PX, cx - R, top, left - cx + R + 0.5, H);
    if (left + W < cx + R) beyond(FOG_PX - 1, 0, 1, FOG_PX, left + W - 0.5, top, cx + R - left - W + 0.5, H);
  }
  const toMini = (p: Pt) => ({ x: cx + (p.x - h.x) * k, y: cy + (p.y - h.y) * k });
  const close = (p: Pt) => Math.hypot(p.x - h.x, p.y - h.y) < span + 60;
  for (const c of s.world.chests) {
    if (!close(c) || s.opened.includes(c.id) || !seenAt(s, c)) continue;
    const p = toMini(c);
    chestSign(ctx, p.x, p.y, 3.4, false);
  }
  for (const f of FIRES) {
    const lit = s.fires.includes(f.id);
    if (!close(f) || !(lit || seenAt(s, f))) continue;
    const p = toMini(f);
    fireSign(ctx, p.x, p.y, 5.5, f, lit);
  }
  for (const e of s.enemies) {
    if (e.state === "dead" || !close(e) || !(isBig(e.type) ? known(s, e) : seenAt(s, e))) continue;
    const p = toMini(e);
    if (e.type.boss) {
      circle(ctx, p.x, p.y, 6, "#2b2433");
      circle(ctx, p.x, p.y, 4, "#ff4b4b");
    } else if (e.type.mini) {
      circle(ctx, p.x, p.y, 5.5, "#2b2433");
      circle(ctx, p.x, p.y, 4, "#ffd23f");
    } else {
      // The dark rim swells on those that are after you.
      circle(ctx, p.x, p.y, e.state === "chase" ? 4.4 : 3.2, "#2b2433");
      circle(ctx, p.x, p.y, e.state === "chase" ? 3 : 2.3, threatColor(s, e));
    }
  }
  // Your grave and the creature that put you there, held at the rim when far off.
  const pin = (p: Pt, color: string) => {
    const m = toMini(p);
    const d = Math.hypot(m.x - cx, m.y - cy);
    const c = d > R - 8 ? (R - 8) / d : 1;
    circle(ctx, cx + (m.x - cx) * c, cy + (m.y - cy) * c, 6.5, "#2b2433");
    circle(ctx, cx + (m.x - cx) * c, cy + (m.y - cy) * c, 4.5, color);
  };
  const foe = grudgeFoe(s);
  if (foe) pin(foe, "#ff3b3b");
  if (s.grave) pin(s.grave, "#9fe8ff");
  ctx.restore();
  // ring
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.stroke();
  // Living bosses beyond the edge, if you know of them: pointers on the rim.
  // Of the minibosses only the three nearest, or a well explored map fills the rim.
  const off = (e: Enemy) => Math.hypot(e.x - h.x, e.y - h.y);
  const far = s.enemies.filter((e) => isBig(e.type) && e.state !== "dead" && off(e) * k > R && known(s, e));
  const minis = far.filter((e) => !e.type.boss).sort((a, b) => off(a) - off(b)).slice(0, 3);
  for (const e of [...far.filter((x) => x.type.boss), ...minis]) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.atan2(e.y - h.y, e.x - h.x));
    pointer(ctx, R + 1, 6.5, e.type.boss ? "#ff4b4b" : "#ffd23f");
    ctx.restore();
  }
  heroSign(ctx, cx, cy, 8, h.facing);
}

// ---------- frame ----------

export function viewFor(cssW: number, cssH: number, s: GameState, prev: View | null, dt: number): View {
  const scale = Math.max(cssW / 470, cssH / 920);
  const target = { x: s.hero.x, y: s.hero.y - 30 / scale };
  const halfW = cssW / scale / 2, halfH = cssH / scale / 2;
  const clampCam = (p: Pt) => ({
    x: Math.max(halfW, Math.min(WORLD_W - halfW, p.x)),
    y: Math.max(halfH, Math.min(WORLD_H - halfH, p.y)),
  });
  if (!prev) return { cam: clampCam(target), scale };
  const k = 1 - Math.exp(-dt * 8);
  return { cam: clampCam({ x: prev.cam.x + (target.x - prev.cam.x) * k, y: prev.cam.y + (target.y - prev.cam.y) * k }), scale };
}

let lastTime = 0;

export function render(
  ctx: CanvasRenderingContext2D, s: GameState, view: View, cssW: number, cssH: number, dpr: number,
  stick: Stick, minimap: { x: number; y: number; r: number }, heroLook: string,
) {
  const { scale } = view;
  // Shake moves the camera a few units; off with Reduce Motion.
  const j = still.matches ? 0 : s.shake * s.shake * 9;
  const cam = { x: view.cam.x + Math.sin(s.time * 83) * j, y: view.cam.y + Math.cos(s.time * 71) * j };
  const halfW = cssW / scale / 2, halfH = cssH / scale / 2;
  const x0 = cam.x - halfW, y0 = cam.y - halfH, x1 = cam.x + halfW, y1 = cam.y + halfH;
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * (cssW / 2 - cam.x * scale), dpr * (cssH / 2 - cam.y * scale));
  const t = s.time;

  // Game time since the last frame; none while paused, and a new game starts over.
  const dt = Math.max(0, Math.min(0.1, t - lastTime));
  lastTime = t;
  // Water and flames hold still with Reduce Motion.
  const calm = still.matches ? 0.8 : t;

  drawGround(ctx, x0, y0, x1, y1, calm);
  drawTrails(ctx, x0, y0, x1, y1);
  drawPonds(ctx, x0, y0, x1, y1, calm);
  if (Math.abs(cam.x - CENTER.x) < halfW + 480 && Math.abs(cam.y - CENTER.y) < halfH + 300) drawVillage(ctx, still.matches ? 0 : t);
  const fires = FIRES.filter((f) => f.x > x0 - 160 && f.x < x1 + 160 && f.y > y0 - 160 && f.y < y1 + 160);
  for (const f of fires) if (s.fires.includes(f.id)) drawGlow(ctx, f, calm);

  const m = 60;
  const visible = s.enemies.filter((e) => e.state !== "dead" && e.x > x0 - m && e.x < x1 + m && e.y > y0 - m && e.y < y1 + m);
  drawReach(ctx, s, visible, dt);
  const busy = s.enemies.filter((e) => e.action && e.state !== "dead");
  for (const e of busy) drawDanger(ctx, e);
  // Ground a meteor left burning: gold and orange, like the hero's other areas.
  for (const m of s.embers) {
    const k = Math.min(1, m.t * 2, (EMBER_TIME - m.t) * 5);
    ctx.globalAlpha = 0.3 * k;
    circle(ctx, m.x, m.y, METEOR_R, "#e8641e");
    ctx.globalAlpha = 0.3 * k;
    circle(ctx, m.x, m.y, METEOR_R * 0.6, "#ffb03a");
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, d = METEOR_R * (0.25 + (i / 9) * 0.65), q = (calm * 1.4 + i * 0.31) % 1;
      ctx.globalAlpha = k * (1 - q);
      circle(ctx, m.x + Math.cos(a) * d, m.y + Math.sin(a) * d - q * 22, 6 - q * 4, i % 2 ? "#ffd05a" : "#ff7a2b");
    }
    ctx.globalAlpha = 1;
  }
  for (const m of s.mines) {
    // Gold like the hero's other areas; it blinks faster as it runs out.
    ctx.globalAlpha = 0.25;
    circle(ctx, m.x, m.y, MINE_R, "#ffd27a");
    ctx.globalAlpha = 1;
    circle(ctx, m.x, m.y, 11, "#2b2433");
    circle(ctx, m.x, m.y, 8, "#8a5a24");
    circle(ctx, m.x, m.y, 3.5, Math.sin(s.time * (m.t < 3 ? 22 : 9)) > 0 ? "#fff0a0" : "#d8741c");
  }
  for (const w of s.wells) {
    const k = w.t / WELL_TIME;
    ctx.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = `rgba(150,110,255,${0.8 - i * 0.2})`;
      ctx.lineWidth = 6 - i;
      ctx.beginPath();
      ctx.arc(w.x, w.y, WELL_R * (0.25 + i * 0.3) * k + 8, s.time * (12 - i * 3), s.time * (12 - i * 3) + 4);
      ctx.stroke();
    }
  }

  // Depth-sorted things.
  type D = { y: number; draw: () => void };
  const items: D[] = [];
  for (let cy = Math.floor((y0 - m) / GRID); cy <= (y1 + m) / GRID; cy++) {
    for (let cx = Math.floor((x0 - m) / GRID); cx <= (x1 + m) / GRID; cx++) {
      for (const o of s.world.grid.get(gridKey(cx, cy)) ?? []) items.push({ y: o.y, draw: () => drawObstacle(ctx, o) });
    }
  }
  for (const f of fires) items.push({ y: f.y, draw: () => drawFire(ctx, f, s.fires.includes(f.id), calm) });
  for (const c of s.world.chests) {
    if (c.x < x0 - m || c.x > x1 + m || c.y < y0 - m || c.y > y1 + m) continue;
    items.push({ y: c.y, draw: () => drawChest(ctx, c, s.opened.includes(c.id), calm) });
  }
  for (const e of visible) items.push({ y: e.y, draw: () => drawEnemy(ctx, e, t) });
  for (const c of s.corpses) items.push({ y: c.e.y, draw: () => drawEnemy(ctx, c.e, t, c) });
  const grave = s.grave;
  if (grave) items.push({ y: grave.y, draw: () => drawGrave(ctx, grave.x, grave.y, t) });
  items.push({ y: s.hero.y, draw: () => drawHero(ctx, s, heroLook) });
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.draw();
  for (const e of busy) drawFalling(ctx, e);
  drawShots(ctx, s);
  drawFx(ctx, s);
  drawBossArrow(ctx, s, (e) => e.x > x0 && e.x < x1 && e.y > y0 && e.y < y1);

  for (const f of fires) {
    const d = Math.hypot(f.x - s.hero.x, f.y - s.hero.y);
    if (d > 170 || !s.fires.includes(f.id)) continue;
    ctx.globalAlpha = Math.min(1, (170 - d) / 40);
    // Below it instead when the hero stands where the name would go.
    const under = s.hero.y < f.y - 20 && Math.abs(s.hero.x - f.x) < 70;
    tag(ctx, f.name, f.x, f.y + (under ? 42 : -72) + Math.sin(calm * 2) * 2, 15, "#ffe9b0");
    ctx.globalAlpha = 1;
  }

  // Bars on top of everything.
  for (const e of visible) {
    const w = isBig(e.type) ? 110 : 42;
    const y = e.y - e.type.radius * (isBig(e.type) ? 1.6 : 2) - (e.type.mini ? 30 : 18);
    bar(ctx, e.x + 8, y, w, e.hp / e.maxHp, e.action?.phase === "exposed" ? "#ffd23f" : "#e8443a", short(Math.ceil(e.hp)));
    // The one that beat you: a red skull over its head.
    if (isGrudge(s, e)) drawIcon(ctx, SKILL_PATH.execute, e.x + 8, y - (isBig(e.type) ? 34 : 16) + Math.sin(t * 4) * 3, 26, "#ff4b4b");
    // Executioner: a skull marks creatures it will finish.
    if (executable(s, e)) drawIcon(ctx, SKILL_PATH.execute, e.x + 8 + w / 2 + 12, y + 6 + Math.sin(t * 8) * 1.5, 20, "#ff6b7d");
    // What it gives, on a disc coloured by how dangerous it is.
    const bx = e.x + 8 - w / 2 - 11;
    circle(ctx, bx, y + 6, 11, "#2b1f2a");
    circle(ctx, bx, y + 6, 9.5, threatColor(s, e));
    const main = Object.keys(e.type.grants)[0] as Stat;
    drawStat(ctx, main, bx, y + 6, 12, STAT[main].color);
    ctx.textBaseline = "middle";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(20,16,24,0.9)";
    if (isBig(e.type)) {
      ctx.textAlign = "center";
      ctx.font = "900 14px -apple-system, system-ui, sans-serif";
      ctx.strokeText(e.type.name, e.x + 10, y - 12);
      ctx.fillStyle = e.type.mini ? "#ffe38a" : "#ffd6d6";
      ctx.fillText(e.type.name, e.x + 10, y - 12);
    }
  }
  if (!s.hero.dead) {
    const mhp = maxHp(s);
    bar(ctx, s.hero.x, s.hero.y - 60, 64, s.hero.hp / mhp, "#5fd35a", short(Math.ceil(s.hero.hp)));
  }

  // Floating numbers.
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const f of s.floats) {
    const life = f.big ? 1.6 : 1;
    const k = f.age / life;
    ctx.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
    const pop = f.age < 0.12 ? 0.6 + (f.age / 0.12) * 0.6 : 1.2 - Math.min(0.2, (f.age - 0.12) * 0.5);
    ctx.font = `900 ${Math.round((f.big ? 22 : 16) * pop)}px -apple-system, system-ui, sans-serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(20,16,24,0.85)";
    const y = f.y - k * 34;
    ctx.strokeText(f.text, f.x, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, y);
  }
  ctx.globalAlpha = 1;

  // Screen space: weather, minimap and joystick.
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const sky = regionAt(s.hero.x, s.hero.y).theme.weather;
  for (const kind of ["snow", "ash"] as const) {
    weather[kind] += ((kind === sky ? 1 : 0) - weather[kind]) * (1 - Math.exp(-dt * 1.2));
    if (weather[kind] > 0.02 && !still.matches) drawWeather(ctx, t, cam, scale, cssW, cssH, kind, weather[kind]);
  }
  drawMinimap(ctx, s, minimap.x, minimap.y, minimap.r);

  const baseX = stick.active ? stick.ox : cssW / 2;
  const baseY = stick.active ? stick.oy : cssH - 120;
  const R = 62;
  ctx.globalAlpha = stick.active ? 0.9 : 0.45;
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(baseX, baseY, R, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fill();
  let kx = 0, ky = 0;
  if (stick.active) {
    const dx = stick.x - stick.ox, dy = stick.y - stick.oy;
    const d = Math.hypot(dx, dy);
    const c = d > R ? R / d : 1;
    kx = dx * c;
    ky = dy * c;
  }
  circle(ctx, baseX + kx, baseY + ky, 26, "rgba(255,255,255,0.55)");
  ctx.globalAlpha = 1;
}
