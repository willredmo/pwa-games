import { partnerSlot, PICKUP_TIME, WORLD_W, WORLD_H, type Ant, type Game } from "./sim";
import { drawAnt, SIZE_3D, type AntDesign, type AntLook } from "./ants";
import { is3D, prewarm } from "./ants3d";
import { blockSet, tileArt, TILE_SPAN, type BlockSet, type BlockStyle, type TileStyle } from "./blocks3d";
import { shades } from "./color";
import type { Picture } from "./levels";
import { drawLit, litReady } from "./lit";

// Canvas drawing for the board, hole, dock and ants. Plain Canvas 2D, no
// ctx.filter or roundRect (Safari), motion from frame time.

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Space left round each block, as a share of its cell: a little daylight between them (the user, 2026-12-25). */
const GAP = 0.085;

/**
 * One raised 3D block in a cell of size s: a lit top face with a bevel and a
 * glint, and a darker front face below it, with a thin gap between blocks.
 * Tiny cells (thumbnails) get a flat fill, since the detail wouldn't show.
 */
export function drawBlock(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, hex: string, gap = s * GAP) {
  const sh = shades(hex);
  if (s < 5) {
    ctx.fillStyle = hex;
    ctx.fillRect(x, y, s + 0.3, s + 0.3);
    return;
  }
  const bx = x + gap, by = y + gap, iw = s - gap * 2;
  const depth = iw * 0.28;
  // front face
  ctx.fillStyle = sh.dark;
  ctx.fillRect(bx, by + iw - depth, iw, depth);
  ctx.fillStyle = sh.ink;
  ctx.fillRect(bx, by + iw - depth * 0.25, iw, depth * 0.25);
  // top face
  ctx.fillStyle = hex;
  ctx.fillRect(bx, by, iw, iw - depth);
  // bevel: lit top and left edges, shaded right edge
  ctx.fillStyle = sh.light;
  ctx.fillRect(bx, by, iw, iw * 0.13);
  ctx.fillRect(bx, by, iw * 0.11, iw - depth);
  ctx.fillStyle = "rgba(0,0,0,0.10)";
  ctx.fillRect(bx + iw * 0.89, by + iw * 0.13, iw * 0.11, iw - depth - iw * 0.13);
  // glint
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.fillRect(bx + iw * 0.18, by + iw * 0.2, iw * 0.2, iw * 0.11);
}

/** Whole picture into a box (thumbnails, win screen). */
export function drawPicture(ctx: CanvasRenderingContext2D, pic: Picture, x: number, y: number, w: number, h: number) {
  const s = Math.min(w / pic.w, h / pic.h);
  const ox = x + (w - s * pic.w) / 2;
  const oy = y + (h - s * pic.h) / 2;
  for (let i = 0; i < pic.cells.length; i++) {
    const c = pic.cells[i];
    if (c < 0) continue;
    drawBlock(ctx, ox + (i % pic.w) * s, oy + Math.floor(i / pic.w) * s, s, pic.colors[c]);
  }
}

// The board (frame and blocks) lives in its own canvas. It's drawn in full
// once per level and size; after that only the cells around a block an ant
// took are repainted, since redrawing ~1000 blocks every frame was too slow
// on iPhones.
// Mid-toned and recessed, so pale blocks stand out as well as dark ones. Keep it
// flat: cleared cells are repainted with it.
const MAT = "#cbb596";
let board: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; game: Game; key: string; drawn: Int16Array; lit: boolean } | null = null;

/** A sunken tray: shadow along the top and left inside, light on the bottom lip. */
function well(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, deep: number) {
  ctx.fillStyle = "rgba(255,250,235,0.75)";
  roundRect(ctx, x, y + 1.5, w, h, r);
  ctx.fill();
  ctx.fillStyle = "#a48660";
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.fillStyle = fill;
  roundRect(ctx, x + deep * 0.5, y + deep, w - deep * 0.5, h - deep, r - 1);
  ctx.fill();
}

/** The burrow: an earth mound round a deep pit. `pit` false draws the mound only. */
function drawHole(ctx: CanvasRenderingContext2D, x: number, y: number, pit: boolean) {
  const oval = (dy: number, rx: number, ry: number, fill: string | CanvasGradient) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y + dy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  if (!pit) {
    oval(5, 38, 18, "rgba(90,50,20,0.22)");
    const earth = ctx.createLinearGradient(0, y - 17, 0, y + 17);
    earth.addColorStop(0, "#b98455");
    earth.addColorStop(1, "#7a4a28");
    oval(0, 35, 17, earth);
    // crumbs of earth on the mound
    for (const [a, r, c] of [[0.3, 1.7, "#d3a06d"], [1.1, 1.3, "#5f381d"], [1.9, 1.8, "#c99261"], [2.7, 1.4, "#5f381d"], [3.5, 1.6, "#dcae7e"], [4.2, 1.2, "#8f5c35"], [5, 1.8, "#d3a06d"], [5.8, 1.3, "#8f5c35"]] as const) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 31, y + Math.sin(a) * 14.5, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  oval(0.5, 27, 12.5, "#5a3419");
  oval(2, 24.5, 10.5, "#38200f");
  oval(3.5, 21, 8, "#1d0f07");
}

// ---------- little bursts (drawn from how long ago they began, so no per-frame state) ----------

/** When cubes dropped in the hole, for the crumbs they kick up. */
let drops: number[] = [];
let dropsOf: Game | null = null;
const CRUMB = 0.3; // seconds
const noise = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

function drawCrumbs(ctx: CanvasRenderingContext2D, g: Game) {
  if (dropsOf !== g) { drops = []; dropsOf = g; }
  if (g.lastHome >= 0 && drops[drops.length - 1] !== g.lastHome) drops.push(g.lastHome);
  drops = drops.filter((t) => g.time - t < CRUMB).slice(-6);
  const { x, y } = g.layout.hole;
  ctx.fillStyle = "#8a5a34";
  for (const t of drops) {
    const k = (g.time - t) / CRUMB;
    for (let i = 0; i < 5; i++) {
      const s = 1.5 + noise(t + i);
      const px = x + (noise(t * 3 + i) - 0.5) * 34 * (0.5 + k), py = y - 3 - Math.sin(k * Math.PI) * (8 + noise(t * 7 + i) * 9);
      ctx.globalAlpha = 1 - k * k;
      ctx.fillRect(px - s / 2, py - s / 2, s, s);
    }
  }
  ctx.globalAlpha = 1;
}

/**
 * A finished colony's send-off: its box crouches, leaps with a tick on it, and
 * bursts into cubes of its colour that rain into the hole. When that colour is
 * gone from the picture, a ring of light sweeps out over the board as well.
 */
const CROUCH = 0.12, LEAP = 0.42, RAIN = 0.62; // seconds each
const SEND_OFF = CROUCH + LEAP + RAIN;
/** (Real time: the level may be won, and the game's clock stopped, before it's over.) */
const sendOffs = new WeakMap<object, number>();
const cubes = new Map<string, HTMLCanvasElement>();

/** A little lit cube, seen from the same angle as the blocks. */
function cube(hex: string): HTMLCanvasElement {
  let c = cubes.get(hex);
  if (!c) {
    if (cubes.size > 60) cubes.clear();
    c = document.createElement("canvas");
    c.width = c.height = 48;
    const x = c.getContext("2d")!;
    const sh = shades(hex);
    x.fillStyle = sh.dark;
    roundRect(x, 4, 6, 40, 38, 9);
    x.fill();
    const top = x.createLinearGradient(4, 4, 40, 34);
    top.addColorStop(0, sh.light);
    top.addColorStop(0.55, hex);
    x.fillStyle = top;
    roundRect(x, 4, 4, 40, 28, 9);
    x.fill();
    x.fillStyle = "rgba(255,255,255,0.75)";
    roundRect(x, 10, 8, 14, 5, 2.5);
    x.fill();
    cubes.set(hex, c);
  }
  return c;
}

function drawSendOffs(ctx: CanvasRenderingContext2D, g: Game, tile: TileStyle) {
  const now = performance.now() / 1000;
  const L = g.layout, z = L.slotSize;
  // Only the last few can still be going.
  for (const f of g.finished.slice(-6)) {
    let from = sendOffs.get(f);
    if (from === undefined) sendOffs.set(f, (from = now));
    const t = now - from;
    if (t > SEND_OFF) continue;
    const hex = g.pic.colors[f.color];
    const x = L.slotX[f.slot] + z / 2, foot = L.dockY + z;
    const rise = z * 0.85;
    if (t < CROUCH + LEAP) {
      // Crouch, then spring up, stretching at speed and easing off at the top.
      const c = Math.min(1, t / CROUCH), k = Math.max(0, (t - CROUCH) / LEAP);
      const up = 1 - (1 - k) * (1 - k);
      const squash = k === 0 ? Math.sin(c * Math.PI * 0.5) * 0.2 : 0.2 * (1 - Math.min(1, k * 5)) - 0.16 * Math.sin(Math.min(1, k * 1.5) * Math.PI);
      const swell = k > 0.72 ? 1 + ((k - 0.72) / 0.28) ** 2 * 0.22 : 1; // about to burst
      ctx.fillStyle = `rgba(60,28,8,${0.3 * (1 - up * 0.6)})`;
      ctx.beginPath();
      ctx.ellipse(x + up * 5, foot - 3, z * 0.46 * (1 - up * 0.25), 7 * (1 - up * 0.3), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(x, foot - up * rise);
      ctx.rotate(Math.sin(k * Math.PI) * (f.slot % 2 ? -0.12 : 0.12));
      ctx.scale((1 + squash) * swell, (1 - squash) * swell);
      ctx.translate(0, -z / 2);
      const art = tileArt(tile, hex);
      if (art) ctx.drawImage(art.canvas, (-z * TILE_SPAN) / 2, (-z * TILE_SPAN) / 2, z * TILE_SPAN, z * TILE_SPAN);
      else ctx.drawImage(cube(hex), -z * 0.6, -z * 0.6, z * 1.2, z * 1.2);
      // The tick writes itself on.
      const pen = Math.min(1, t / 0.24), a = z * 0.17;
      ctx.lineCap = ctx.lineJoin = "round";
      for (const [w, col] of [[z * 0.2, "rgba(40,25,30,0.85)"], [z * 0.11, "#fff"]] as const) {
        ctx.lineWidth = w;
        ctx.strokeStyle = col;
        ctx.beginPath();
        ctx.moveTo(-a * 1.2, -a * 0.5);
        const p1 = Math.min(1, pen * 2.5), p2 = Math.max(0, (pen - 0.4) / 0.6);
        ctx.lineTo(-a * 1.2 + a * p1, -a * 0.5 + a * p1);
        if (p2 > 0) ctx.lineTo(-a * 0.2 + a * 1.6 * p2, a * 0.5 - a * 1.9 * p2);
        ctx.stroke();
      }
      ctx.restore();
      continue;
    }
    const k = (t - CROUCH - LEAP) / RAIN;
    const cy = foot - rise - z / 2;
    // The flash and ring of the burst.
    if (k < 0.45) {
      const q = k / 0.45, r = z * (0.45 + 0.75 * (1 - (1 - q) ** 3));
      ctx.lineWidth = 7 * (1 - q) + 0.5;
      ctx.strokeStyle = `rgba(255,250,235,${0.9 * (1 - q)})`;
      ctx.beginPath();
      ctx.arc(x, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      if (q < 0.4) {
        ctx.fillStyle = `rgba(255,250,235,${0.8 * (1 - q / 0.4)})`;
        ctx.beginPath();
        ctx.arc(x, cy, z * 0.6 * (0.7 + q), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (f.last) {
      // Out over the board, from its foot up.
      const cx = WORLD_W / 2, by = L.by + L.bh, r = 30 + k * 430;
      ctx.save();
      roundRect(ctx, L.bx - 5, L.by - 5, L.bw + 10, L.bh + 10, 8);
      ctx.clip();
      ctx.lineWidth = 46;
      for (const [w, a] of [[46, 0.16], [22, 0.22], [7, 0.4]]) {
        ctx.lineWidth = w;
        ctx.strokeStyle = `rgba(255,248,225,${a * (1 - k)})`;
        ctx.beginPath();
        ctx.arc(cx, by + 20, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    // Cubes: thrown outwards, then drawn down into the hole one after another.
    const n = f.last ? 20 : 13, art = cube(hex);
    for (let i = 0; i < n; i++) {
      const late = (i / n) * 0.28, q = (k - late * 0.5) / (1 - 0.28);
      if (q >= 1 || q < 0) continue;
      const a = (i / n) * Math.PI * 2 + noise(i + f.at) * 0.8, far = z * (0.45 + noise(i * 3 + f.at) * 0.75);
      const out = 1 - (1 - Math.min(1, q * 2)) ** 2, pull = q * q * q;
      const sx = x + Math.cos(a) * far * out, sy = cy + Math.sin(a) * far * 0.8 * out + 26 * q * q;
      const px = sx + (L.hole.x - sx) * pull, py = sy + (L.hole.y - 1 - sy) * pull;
      const s = (10 + noise(i * 7 + f.at) * 7) * (1 - 0.45 * pull);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate((noise(i * 5 + f.at) - 0.5) * 9 * q);
      ctx.drawImage(art, -s * 0.6, -s * 0.6, s * 1.2, s * 1.2);
      ctx.restore();
    }
  }
}

/** Confetti in the picture's colours, bursting from the hole as the last block goes in. */
let won: { game: Game; at: number } | null = null;
const CONFETTI = 1.3; // seconds
function drawConfetti(ctx: CanvasRenderingContext2D, g: Game) {
  if (g.phase !== "won") return;
  const now = performance.now() / 1000;
  if (won?.game !== g) won = { game: g, at: now };
  const k = now - won.at;
  if (k > CONFETTI) return;
  const { x, y } = g.layout.hole;
  ctx.save();
  const m = ctx.getTransform();
  for (let i = 0; i < 60; i++) {
    const a = -Math.PI / 2 + (noise(i) - 0.5) * 1.9, v = 260 + noise(i + 50) * 300, s = 4 + noise(i + 90) * 4;
    ctx.setTransform(m);
    ctx.translate(x + Math.cos(a) * v * k, y + Math.sin(a) * v * k + 260 * k * k);
    ctx.rotate(i + k * (noise(i + 130) - 0.5) * 16);
    ctx.scale(1, Math.cos(k * (8 + noise(i + 170) * 8))); // tumbling
    ctx.globalAlpha = Math.min(1, (CONFETTI - k) / 0.4);
    ctx.fillStyle = g.pic.colors[i % g.pic.colors.length];
    ctx.fillRect(-s / 2, -s / 2, s, s * 0.7);
  }
  ctx.restore();
}

function drawFrame(ctx: CanvasRenderingContext2D, L: Game["layout"]) {
  const pad = 14;
  ctx.fillStyle = "rgba(150,90,40,0.18)";
  roundRect(ctx, L.bx - pad, L.by - pad + 5, L.bw + pad * 2, L.bh + pad * 2, 18);
  ctx.fill();
  ctx.fillStyle = "#fffaf0"; // lit top edge of the rim
  roundRect(ctx, L.bx - pad, L.by - pad, L.bw + pad * 2, L.bh + pad * 2, 18);
  ctx.fill();
  ctx.fillStyle = "#f3dfc0";
  roundRect(ctx, L.bx - pad, L.by - pad + 1.5, L.bw + pad * 2, L.bh + pad * 2 - 1.5, 18);
  ctx.fill();
  well(ctx, L.bx - pad + 6, L.by - pad + 6, L.bw + pad * 2 - 12, L.bh + pad * 2 - 12, 13, MAT, 3);
  // The dock's empty slots, sunk into the ground.
  for (const x of L.slotX) well(ctx, x, L.dockY, L.slotSize, L.slotSize, 10, "#c9ad8a", 4);
  drawHole(ctx, L.hole.x, L.hole.y, false);
}

/**
 * Shadows then blocks for cells in rows r0..r1, columns c0..c1. 3D blocks are
 * drawn top row first, so each row hides the front faces of the one behind.
 */
function drawCells(ctx: CanvasRenderingContext2D, g: Game, r0: number, r1: number, c0: number, c1: number, set: BlockSet | null, shadows = true) {
  const L = g.layout;
  const { w, h, colors } = g.pic;
  const s = L.cell;
  r0 = Math.max(0, r0); c0 = Math.max(0, c0); r1 = Math.min(h - 1, r1); c1 = Math.min(w - 1, c1);
  // Shadows first: a wide soft one, then a tight dark one where it touches down.
  if (shadows) for (const [dx, dy, a] of [[0.24, 0.34, 0.14], [0.06, 0.12, 0.34]] as const) {
    ctx.fillStyle = `rgba(60,30,10,${a})`;
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      if (g.cells[r * w + c] < 0) continue;
      ctx.fillRect(L.bx + (c + dx) * s, L.by + (r + dy + (set ? 0.12 : 0)) * s, s * 0.96, s * 0.92);
    }
  }
  if (set) {
    // Sprites go on whole device pixels.
    const m = ctx.getTransform();
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const i = r * w + c;
      if (g.cells[i] >= 0) set.draw(ctx, (L.bx + (c + GAP) * s) * m.a + m.e, (L.by + (r + GAP) * s) * m.d + m.f, colors[g.cells[i]], i);
    }
    ctx.restore();
    return;
  }
  // On whole device pixels, so every gap is crisp and as wide as the next.
  const m = ctx.getTransform();
  const px = Math.floor(s * m.a), gap = Math.max(1, Math.round(px * GAP));
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    const col = g.cells[r * w + c];
    if (col >= 0) drawBlock(ctx, Math.round((L.bx + c * s) * m.a + m.e), Math.round((L.by + r * s) * m.d + m.f), px, colors[col], gap);
  }
  ctx.restore();
}

function boardCanvas(g: Game, cssW: number, cssH: number, dpr: number, scale: number, ox: number, oy: number, style: BlockStyle): HTMLCanvasElement {
  const W = Math.round(cssW * dpr), H = Math.round(cssH * dpr);
  const L = g.layout;
  const s = L.cell;
  // Null until the style's sprites are baked: Classic stands in, then the
  // key changes and the board is drawn afresh.
  const set = blockSet(style, g.pic.colors, s * scale * dpr * (1 - GAP * 2));
  // Real light (lit.ts); the flat drawing below stands in until its shader is
  // ready, and for good where there's no WebGL.
  const lit = litReady();
  const key = `${W}x${H}|${scale}|${ox}|${oy}|${set ? style : "classic"}|${lit}`;
  const k = dpr * scale;
  const light = (ctx: CanvasRenderingContext2D, x: number, y: number, x2: number, y2: number) =>
    drawLit(ctx, { pic: g.pic, cells: g.cells, layout: L, blocks: !set, k, ox: dpr * ox, oy: dpr * oy }, x, y, x2 - x, y2 - y);
  if (!board || board.game !== g || board.key !== key) {
    const canvas = board?.canvas ?? document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ox, dpr * oy);
    if (!lit || !light(ctx, 0, 0, W, H)) drawFrame(ctx, L);
    if (!lit || set) drawCells(ctx, g, 0, g.pic.h - 1, 0, g.pic.w - 1, set, !lit);
    board = { canvas, ctx, game: g, key, drawn: Int16Array.from(g.cells), lit };
    return canvas;
  }
  const { ctx, drawn } = board;
  let patches = 0;
  const { w } = g.pic;
  for (let i = 0; i < g.cells.length; i++) {
    if (g.cells[i] === drawn[i]) continue;
    // Two a frame: with a crowd of ants the rest can wait a few hundredths.
    if (lit && ++patches > 2) break;
    drawn[i] = g.cells[i];
    const r = Math.floor(i / w), c = i % w;
    if (lit) {
      // Everything its shadow, its height or its shade could have touched.
      const px = (v: number) => Math.round(v * k + dpr * ox), py = (v: number) => Math.round(v * k + dpr * oy);
      const x0 = Math.max(0, px(L.bx + (c - 0.8) * s)), x1 = Math.min(W, px(L.bx + (c + 2.3) * s));
      const y0 = Math.max(0, py(L.by + (r - 1.5) * s)), y1 = Math.min(H, py(L.by + (r + 2.7) * s));
      light(ctx, x0, y0, x1, y1);
      if (set) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.beginPath();
        ctx.rect(x0, y0, x1 - x0, y1 - y0);
        ctx.clip();
        ctx.setTransform(k, 0, 0, k, dpr * ox, dpr * oy);
        drawCells(ctx, g, r - 3, r + 4, c - 2, c + 4, set, false);
        ctx.restore();
      }
      continue;
    }
    // Repaint this cell and its neighbours (whose shadows fall on it), kept
    // inside the mat so the frame isn't touched.
    // Snapped to whole device pixels: a clip edge mid-pixel blends the old
    // and new paint and leaves faint seams.
    const snapLo = (v: number, o: number) => (Math.floor((v * k + o * dpr)) - o * dpr) / k;
    const snapHi = (v: number, o: number) => (Math.ceil((v * k + o * dpr)) - o * dpr) / k;
    const x0 = snapLo(Math.max(L.bx - 4, L.bx + (c - 1) * s), ox);
    const y0 = snapLo(Math.max(L.by - 4, L.by + (r - 1) * s), oy);
    const x1 = snapHi(Math.min(L.bx + L.bw + 4, L.bx + (c + 2) * s), ox);
    // (8: front faces of the bottom row hang over the mat's edge.)
    const y1 = snapHi(Math.min(L.by + L.bh + 8, L.by + (r + 2) * s), oy);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, x1 - x0, y1 - y0);
    ctx.clip();
    ctx.fillStyle = MAT;
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    drawCells(ctx, g, r - 2, r + 2, c - 2, c + 2, set);
    ctx.restore();
  }
  return board.canvas;
}

/**
 * Where an ant is drawn: its path is the grid line, but each one keeps its own
 * lane beside it and weaves a little, so a crowd doesn't march in single file.
 * Sideways means across its heading, so it swings wide round corners.
 */
function wander(a: Ant, t: number): AntLook {
  if (a.wait > 0) {
    // A little lunge as it bites, then a tug back to pull the block free.
    const k = 1 - a.wait / PICKUP_TIME;
    const lunge = Math.sin(k * Math.PI * 1.6) * 1.8;
    return { ...a, x: a.x + Math.cos(a.heading) * lunge, y: a.y + Math.sin(a.heading) * lunge };
  }
  if (a.stray <= 0) return a;
  const lane = (((a.seed * 7.31) % 1) - 0.5) * 8;
  const w = t * 2.6 * a.pace + a.seed * 5;
  const off = (lane + Math.sin(w) * 2.2 + Math.sin(w * 0.43) * 1.3) * a.stray;
  const lean = a.wait > 0 ? 0 : Math.cos(w) * 0.1 * a.stray;
  return { x: a.x - Math.sin(a.heading) * off, y: a.y + Math.cos(a.heading) * off, heading: a.heading + lean, carrying: a.carrying, wait: a.wait, seed: a.seed };
}

/** Half-width and depth of the doorway in a docked box's top edge. */
const DOOR_W = 11.5;
const DOOR_D = 10;

/**
 * A doorway cut into a box's top edge (at the origin, centred), with two
 * leaves that swing outwards: `open` 0–1, plus a nudge from each ant that
 * brushes past (`since` seconds after it set off).
 */
function drawDoors(ctx: CanvasRenderingContext2D, hex: string, open: number, since: number) {
  const sh = shades(hex);
  // frame, then the dark inside
  ctx.fillStyle = sh.light;
  roundRect(ctx, -DOOR_W - 2.5, -1.5, DOOR_W * 2 + 5, DOOR_D + 4, 4);
  ctx.fill();
  ctx.fillStyle = "#2a1a12";
  roundRect(ctx, -DOOR_W, -1.5, DOOR_W * 2, DOOR_D + 1.5, 2.5);
  ctx.fill();
  // daylight reaching in as they open
  ctx.fillStyle = `rgba(255,214,150,${0.34 * open})`;
  ctx.beginPath();
  ctx.moveTo(-DOOR_W, -1.5);
  ctx.lineTo(DOOR_W, -1.5);
  ctx.lineTo(DOOR_W * 0.55, DOOR_D * 0.7);
  ctx.lineTo(-DOOR_W * 0.55, DOOR_D * 0.7);
  ctx.closePath();
  ctx.fill();
  const nudge = since >= 0 && since < 0.2 ? Math.sin((since / 0.2) * Math.PI) * 0.16 * open : 0;
  const ease = open * open * (3 - 2 * open);
  const a = ease * 1.95 + nudge;
  // The doors' faces fill the doorway when shut, and foreshorten away as they swing.
  const face = DOOR_D * (1 - ease);
  if (face > 0.4) {
    ctx.fillStyle = sh.dark;
    ctx.fillRect(-DOOR_W, 0, DOOR_W * 2, face);
    ctx.fillStyle = hex;
    for (const side of [-1, 1]) ctx.fillRect(side < 0 ? -DOOR_W + 1.4 : 1.4, 2.6, DOOR_W - 2.8, Math.max(0, face - 4));
    ctx.fillStyle = sh.ink;
    ctx.fillRect(-0.5, 0, 1, face);
  }
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * DOOR_W, 0);
    ctx.scale(-side, 1); // both leaves drawn as the left one: hinge at 0, reaching right
    ctx.rotate(-a);
    // shadow, leaf, lit edge, knob
    ctx.fillStyle = "rgba(70,35,10,0.25)";
    ctx.fillRect(0, 0.5, DOOR_W, 4.5);
    ctx.fillStyle = sh.ink;
    roundRect(ctx, -1.2, -3.2, DOOR_W + 1, 6, 1.5);
    ctx.fill();
    ctx.fillStyle = hex;
    ctx.fillRect(0, -2.2, DOOR_W - 1.2, 4);
    ctx.fillStyle = sh.light;
    ctx.fillRect(0, -2.2, DOOR_W - 1.2, 1.3);
    ctx.fillStyle = "#ffe9b0";
    ctx.beginPath();
    ctx.arc(DOOR_W - 3, 0.2, 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Seconds a 3D tile takes to settle in the dock, and how far each kind gives. */
const LAND = 0.5;
const SQUASH: Record<TileStyle, number> = { classic: 0.1, jelly: 0.2, crate: 0.03, cushion: 0.13, tin: 0.04, keycap: 0.08 };

export interface Looks {
  ant: AntDesign;
  tile: TileStyle;
  block: BlockStyle;
}

export function render(ctx: CanvasRenderingContext2D, g: Game, cssW: number, cssH: number, dpr: number, reduced: boolean, looks: Looks) {
  const design = looks.ant;
  const scale = Math.min(cssW / WORLD_W, cssH / WORLD_H);
  const ox = (cssW - WORLD_W * scale) / 2;
  const oy = (cssH - WORLD_H * scale) / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.drawImage(boardCanvas(g, cssW, cssH, dpr, scale, ox, oy, looks.block), 0, 0);
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ox, dpr * oy);

  const L = g.layout;
  const { pic } = g;
  const t = g.time;

  // hole (gulps when a cube drops in)
  const h = L.hole;
  const since = t - g.lastHome;
  const gulp = reduced || since > 0.25 ? 1 : 1 + Math.sin((since / 0.25) * Math.PI) * 0.12;
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.scale(gulp, gulp);
  ctx.translate(-h.x, -h.y);
  drawHole(ctx, h.x, h.y, true); // the mound is on the board's canvas
  ctx.restore();

  // dock slots
  for (let i = 0; i < g.slots.length; i++) {
    const x = L.slotX[i];
    const y = L.dockY;
    const z = L.slotSize;
    const slot = g.slots[i];
    if (!slot) continue;
    const age = t - slot.born;
    // Still flying in from the queue (a DOM copy is drawn over the canvas).
    if (age < 0) continue;
    const k = 1;
    const pop = reduced ? 1 : 1 + Math.sin(Math.min(1, age / 0.22) * Math.PI) * 0.1;
    const hex = pic.colors[slot.tile.color];
    const sh = shades(hex);
    ctx.save();
    ctx.translate(x + z / 2, y + z / 2);
    const art = tileArt(looks.tile, hex);
    if (art && !reduced && age < LAND) {
      // Lands with a squash that suits what it's made of, about its base.
      const q = Math.sin((age / LAND) * Math.PI * 3) * (1 - age / LAND) * SQUASH[looks.tile];
      ctx.translate(0, z / 2);
      ctx.scale(1 + q, 1 - q);
      ctx.translate(0, -z / 2);
    } else if (!art) ctx.scale(k * pop, k * pop);
    // Empty, but waiting for its linked partner to finish.
    ctx.globalAlpha = slot.left === 0 ? 0.5 : 1;
    if (art) {
      const w = z * TILE_SPAN;
      ctx.drawImage(art.canvas, -w / 2, -w / 2, w, w);
      ctx.translate(0, -z * 0.07); // number on the top face
    } else {
      ctx.fillStyle = sh.dark;
      roundRect(ctx, -z / 2, -z / 2, z, z, 10);
      ctx.fill();
      const face = ctx.createLinearGradient(0, -z / 2, 0, -z / 2 + z * 0.4);
      face.addColorStop(0, sh.light);
      face.addColorStop(1, hex);
      ctx.fillStyle = face;
      roundRect(ctx, -z / 2, -z / 2, z, z - 6, 10);
      ctx.fill();
    }
    ctx.save();
    if (art) ctx.translate(0, z * 0.07);
    ctx.translate(0, -z / 2);
    drawDoors(ctx, hex, slot.door, reduced ? 0 : t - slot.lastOut);
    ctx.restore();
    ctx.font = `800 ${Math.round(z * 0.4)}px -apple-system, "Segoe UI", Roboto, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 4;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(40,25,30,0.85)";
    ctx.strokeText(String(slot.left), 0, -2);
    ctx.fillStyle = "#fff";
    ctx.fillText(String(slot.left), 0, -2);
    ctx.restore();
  }

  // Bars between linked colonies: they stay joined in the dock until both are
  // empty. Neighbours get a short clamp across the gap; a pair split by other
  // tiles gets a bracket running underneath.
  for (let i = 0; i < g.slots.length; i++) {
    const j = partnerSlot(g, i);
    if (j <= i || t < g.slots[i]!.born) continue;
    const z = L.slotSize;
    const a = L.slotX[i], b = L.slotX[j];
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    if (j === i + 1) {
      ctx.moveTo(a + z * 0.97, L.dockY + z / 2);
      ctx.lineTo(b + z * 0.03, L.dockY + z / 2);
    } else {
      const y = L.dockY + z;
      ctx.moveTo(a + z / 2, y - 3);
      ctx.lineTo(a + z / 2, y + 7);
      ctx.lineTo(b + z / 2, y + 7);
      ctx.lineTo(b + z / 2, y - 3);
    }
    const wide = j === i + 1 ? 13 : 8;
    ctx.lineWidth = wide;
    ctx.strokeStyle = "rgb(102,78,61)";
    ctx.stroke();
    ctx.lineWidth = wide * 0.54;
    ctx.strokeStyle = "#fff4e2";
    ctx.stroke();
  }

  // ants on top
  const antSize = 18;
  if (is3D(design)) prewarm(design, pic.colors, antSize * SIZE_3D, dpr, scale, reduced);
  for (const a of g.ants) {
    // Still coming through a door: only what's past the doorway's back wall shows.
    const leaving = !a.carrying && a.y > L.dockY - 18;
    if (leaving) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, WORLD_W, L.dockY - 1);
      ctx.rect(a.x - DOOR_W, L.dockY - 1, DOOR_W * 2, DOOR_D);
      ctx.clip();
    }
    drawAnt(ctx, wander(a, t), pic.colors[a.color], t, antSize, design, reduced);
    if (leaving) ctx.restore();
  }
  if (!reduced) {
    drawCrumbs(ctx, g);
    drawSendOffs(ctx, g, looks.tile);
    drawConfetti(ctx, g);
  }
}
