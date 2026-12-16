import { partnerSlot, WORLD_W, WORLD_H, type Ant, type Game } from "./sim";
import { drawAnt, SIZE_3D, type AntDesign, type AntLook } from "./ants";
import { is3D, prewarm } from "./ants3d";
import { blockSet, tileArt, TILE_SPAN, type BlockSet, type BlockStyle, type TileStyle } from "./blocks3d";
import { shades } from "./color";
import type { Picture } from "./levels";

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

/**
 * One raised 3D block in a cell of size s: a lit top face with a bevel and a
 * glint, and a darker front face below it, with a thin gap between blocks.
 * Tiny cells (thumbnails) get a flat fill, since the detail wouldn't show.
 */
export function drawBlock(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, hex: string) {
  const sh = shades(hex);
  if (s < 5) {
    ctx.fillStyle = hex;
    ctx.fillRect(x, y, s + 0.3, s + 0.3);
    return;
  }
  const gap = s * 0.05;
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

/** Soft shadow a block casts down-right onto the board. */
function blockShadow(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.fillRect(x + s * 0.14, y + s * 0.2, s * 0.92, s * 0.92);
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
const MAT = "#fff6e6";
let board: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; game: Game; key: string; drawn: Int16Array } | null = null;

function drawFrame(ctx: CanvasRenderingContext2D, L: Game["layout"]) {
  const pad = 14;
  ctx.fillStyle = "rgba(150,90,40,0.18)";
  roundRect(ctx, L.bx - pad, L.by - pad + 5, L.bw + pad * 2, L.bh + pad * 2, 18);
  ctx.fill();
  ctx.fillStyle = "#f7e4c8";
  roundRect(ctx, L.bx - pad, L.by - pad, L.bw + pad * 2, L.bh + pad * 2, 18);
  ctx.fill();
  ctx.fillStyle = MAT;
  roundRect(ctx, L.bx - pad + 6, L.by - pad + 6, L.bw + pad * 2 - 12, L.bh + pad * 2 - 12, 13);
  ctx.fill();
}

/**
 * Shadows then blocks for cells in rows r0..r1, columns c0..c1. 3D blocks are
 * drawn top row first, so each row hides the front faces of the one behind.
 */
function drawCells(ctx: CanvasRenderingContext2D, g: Game, r0: number, r1: number, c0: number, c1: number, set: BlockSet | null) {
  const L = g.layout;
  const { w, h, colors } = g.pic;
  const s = L.cell;
  r0 = Math.max(0, r0); c0 = Math.max(0, c0); r1 = Math.min(h - 1, r1); c1 = Math.min(w - 1, c1);
  // Shadows first, so they only show where a neighbour has been cleared.
  ctx.fillStyle = "rgba(110,55,15,0.3)";
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    if (g.cells[r * w + c] < 0) continue;
    if (set) ctx.fillRect(L.bx + (c + 0.1) * s, L.by + (r + 0.45) * s, s * 1.12, s);
    else blockShadow(ctx, L.bx + c * s, L.by + r * s, s);
  }
  if (set) {
    // Sprites go on whole device pixels.
    const m = ctx.getTransform();
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const i = r * w + c;
      if (g.cells[i] >= 0) set.draw(ctx, (L.bx + c * s) * m.a + m.e, (L.by + r * s) * m.d + m.f, colors[g.cells[i]], i);
    }
    ctx.restore();
    return;
  }
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    const col = g.cells[r * w + c];
    if (col >= 0) drawBlock(ctx, L.bx + c * s, L.by + r * s, s, colors[col]);
  }
}

function boardCanvas(g: Game, cssW: number, cssH: number, dpr: number, scale: number, ox: number, oy: number, style: BlockStyle): HTMLCanvasElement {
  const W = Math.round(cssW * dpr), H = Math.round(cssH * dpr);
  const L = g.layout;
  const s = L.cell;
  // Null until the style's sprites are baked: Classic stands in, then the
  // key changes and the board is drawn afresh.
  const set = blockSet(style, g.pic.colors, s * scale * dpr);
  const key = `${W}x${H}|${scale}|${ox}|${oy}|${set ? style : "classic"}`;
  if (!board || board.game !== g || board.key !== key) {
    const canvas = board?.canvas ?? document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ox, dpr * oy);
    drawFrame(ctx, L);
    drawCells(ctx, g, 0, g.pic.h - 1, 0, g.pic.w - 1, set);
    board = { canvas, ctx, game: g, key, drawn: Int16Array.from(g.cells) };
    return canvas;
  }
  const { ctx, drawn } = board;
  const { w } = g.pic;
  for (let i = 0; i < g.cells.length; i++) {
    if (g.cells[i] === drawn[i]) continue;
    drawn[i] = g.cells[i];
    const r = Math.floor(i / w), c = i % w;
    // Repaint this cell and its neighbours (whose shadows fall on it), kept
    // inside the mat so the frame isn't touched.
    // Snapped to whole device pixels: a clip edge mid-pixel blends the old
    // and new paint and leaves faint seams.
    const k = dpr * scale;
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
const SQUASH: Record<TileStyle, number> = { classic: 0, jelly: 0.2, crate: 0.03, cushion: 0.13, tin: 0.04, keycap: 0.08 };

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
  ctx.fillStyle = "rgba(120,70,30,0.25)";
  ctx.beginPath();
  ctx.ellipse(h.x, h.y + 3, 30, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#6b3f22";
  ctx.beginPath();
  ctx.ellipse(h.x, h.y, 27, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3a2010";
  ctx.beginPath();
  ctx.ellipse(h.x, h.y + 2, 22, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // dock slots
  for (let i = 0; i < g.slots.length; i++) {
    const x = L.slotX[i];
    const y = L.dockY;
    const z = L.slotSize;
    ctx.fillStyle = "rgba(150,90,40,0.18)";
    roundRect(ctx, x, y + 4, z, z, 10);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    roundRect(ctx, x, y, z, z, 10);
    ctx.fill();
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
      ctx.fillStyle = hex;
      roundRect(ctx, -z / 2, -z / 2, z, z - 6, 10);
      ctx.fill();
      ctx.fillStyle = sh.light;
      roundRect(ctx, -z / 2 + 6, -z / 2 + 4, z - 12, 5, 3);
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
  if (is3D(design)) prewarm(design, pic.colors, antSize * SIZE_3D, dpr * scale, reduced);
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
}
