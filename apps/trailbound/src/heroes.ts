import type { Slot } from "./data";
import { FOOT_Y, Rig, SPAN, makeSprite, paint, type Sprite } from "./model3d";

// The five hero looks. Each is a 3D figure with its own pixel resolution, and
// all share one set of animations: idle, walk, swing, hurt, fall.

/** What the figure needs to know about a piece of gear. */
export interface Worn {
  id: string;
  color: string;
  /** Helmets: "cap", "helm", "horned" or "crown". */
  look?: string;
  /** From tier 4 up, helmets, gloves and boots are metal. */
  tier: number;
}

export interface HeroPose {
  /** Map angle the hero faces. */
  yaw: number;
  t: number;
  moving: boolean;
  /** Distance walked. */
  step: number;
  /** 0–1 through a swing, or -1. */
  swing: number;
  hurt: boolean;
  /** 0–1 through falling over. */
  fall: number;
  weapon: string;
  weaponColor: string;
  /** Gear that shows on the figure. */
  worn: Partial<Record<Slot, Worn>>;
  /** Weapon glows this colour: a charged hit is ready. */
  hot?: string;
}

export interface HeroLook {
  id: string;
  name: string;
  /** Buffer size; the figure is a bit under half of it tall. */
  px: number;
  /** Light steps; 0 is smooth. */
  bands: number;
  /** Poses per second: low-resolution looks step like old sprites. */
  fps: number;
  /** Facing directions; 0 turns freely. */
  turns: number;
  skin: string;
  arm: string;
  glove: string;
  leg: string;
  boot: string;
  /** Torso half-width. */
  girth: number;
  torso(r: Rig, p: Motion): void;
  /** `hat` replaces the look's own headgear. */
  head(r: Rig, p: Motion, hat?: Worn): void;
}

/** What the costumes need to sway with. */
interface Motion { t: number; go: number; walk: number; eye: number }

function eyes(r: Rig, p: Motion, y: number, z: number, gap: number, color = "#2b1f2a") {
  const shut = p.t % 3.6 < 0.13;
  for (const s of [-1, 1]) r.ball([s * gap, y, z], [p.eye, shut ? 0.5 : p.eye * 1.45, 1.2], color, { glow: true });
}

const shades = new Map<string, string>();
/** Darker (k < 1) version of a hex colour. */
function dim(hex: string, k: number) {
  const key = hex + k;
  let c = shades.get(key);
  if (!c) shades.set(key, (c = "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("")));
  return c;
}
/** Shapes for helmets whose data names no `look`; the rest are "helm". */
const HAT: Record<string, string> = { beetlecap: "cap", chitinmask: "cap", stormhelm: "crown", dreadhelm: "horned" };
const isMetal = (g: Worn) => g.tier >= 4;
const trimOf = (g: Worn) => (isMetal(g) ? "#e8b93c" : dim(g.color, 0.55));

/** Curved horn on the side `s` of the head; `k` scales it. */
function horn(r: Rig, s: number, at: [number, number, number], k: number, colors = ["#efe4c8", "#f6eeda", "#fffaf0"]) {
  r.at(at, [0, 0, -s * 1.25], () => {
    r.tube([0, 2.4 * k, 0], [2.9 * k, 3.2 * k, 2.9 * k], colors[0], { taper: 0.82 });
    r.at([0, 5.2 * k, 0], [0, 0, s * 0.8], () => {
      r.tube([0, 2.6 * k, 0], [2.4 * k, 3.2 * k, 2.4 * k], colors[1], { taper: 0.7 });
      r.at([0, 5.4 * k, 0], [0, 0, s * 0.55], () => r.tube([0, 2.4 * k, 0], [1.7 * k, 3 * k, 1.7 * k], colors[2], { taper: 0.1 }));
    });
  });
}

/** How a helmet sits on a head: the dome's centre and half-sizes, and the crown's height and radius. */
interface Fit { y: number; z: number; size: [number, number, number]; crown: [number, number]; horn?: number }

function helmet(r: Rig, p: Motion, g: Worn, f: Fit) {
  const metal = isMetal(g), trim = trimOf(g);
  const [w, h, d] = f.size, { y, z } = f;
  if (g.look === "crown") {
    const [cy, cr] = f.crown;
    r.tube([0, cy, z], [cr, 1.7, cr], g.color, { metal: true, taper: 1.04 });
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2, x = Math.sin(a) * cr * 0.94, q = Math.cos(a) * cr * 0.94;
      r.tube([x, cy + 3.6, z + q], [1.6, k % 2 ? 2 : 3, 1.6], g.color, { metal: true, taper: 0.15 });
      if (!(k % 2)) r.ball([x * 1.07, cy + 0.2, z + q * 1.07], [1.4, 1.4, 1.4], k % 4 ? "#5cc8ff" : "#ff4f6d", { glow: true });
    }
    return;
  }
  if (g.look === "cap") {
    // Soft cap: low dome, rolled band, peak and a button.
    r.ball([0, y + 1.8, z], [w, h * 0.8, d], g.color, { metal });
    r.tube([0, y + 1.4, z], [w * 1.03, 1.5, d * 1.03], trim, { metal });
    r.ball([0, y + 1.6, z + d * 0.84], [w * 0.7, 1.2, 4.2], trim, { metal, rot: [-0.1, 0, 0] });
    r.ball([0, y + h * 0.8 + 2, z], [1.8, 1.5, 1.8], trim, { metal });
    return;
  }
  r.ball([0, y, z], [w, h, d], g.color, { metal });
  r.tube([0, y - 0.6, z], [w * 1.03, 1.5, d * 1.03], trim, { metal });
  if (g.look === "horned") {
    for (const s of [-1, 1]) horn(r, s, [s * w * 0.88, y + 2.2, z], f.horn ?? 1);
    r.ball([0, y + 0.6, z + d], [1.9, 1.9, 1.2], trim, { metal });
    return;
  }
  // Helm: crest over the top, nose guard, cheek and neck plates.
  r.ball([0, y + 2.2, z - 0.4], [Math.max(1.5, p.eye * 0.9), h * 0.98, d * 1.02], trim, { metal });
  r.box([0, y - 3.2, z + d], [1.2, 2.8, 0.9], trim, { metal });
  for (const s of [-1, 1]) r.ball([s * w * 0.88, y - 5.4, z + 0.6], [1.9, 5, 4.4], g.color, { metal });
  r.ball([0, y - 4.6, z - d * 0.72], [w * 0.78, 4.6, 3.4], g.color, { metal });
}

export const HEROES: HeroLook[] = [
  {
    id: "squire", name: "Squire", px: 44, bands: 3, fps: 10, turns: 8,
    skin: "#f4c69c", arm: "#4fae5c", glove: "#f4c69c", leg: "#6b4a8a", boot: "#6b3f22", girth: 7,
    torso(r, p) {
      r.tube([0, 16, 0], [7.5, 6.5, 5.8], "#4fae5c", { taper: 0.8 });
      r.tube([0, 12, 0], [7.8, 1.3, 6.1], "#6b3f22");
      r.ball([0, 22.5, 0], [7.5, 2.8, 6.5], "#e0483c");
      r.at([3, 22, -5], [0.5 + p.go * 0.5 + Math.sin(p.t * 7) * 0.2, 0, 0.2], () => r.box([0, -5, -1], [2.6, 6, 1.2], "#e0483c"));
    },
    head(r, p, hat) {
      r.ball([0, 0, 0], [10.5, 10, 10], "#f4c69c");
      if (hat && hat.look !== "crown") r.ball([0, -0.6, -3], [11, 7.6, 9], "#8a4a22");
      else {
        r.ball([0, 3.8, -3.4], [11.4, 9, 10], "#8a4a22");
        r.ball([4.5, 8.6, 4], [5, 3, 4.2], "#8a4a22");
        r.ball([-4, 8.8, 4], [6, 3, 4.2], "#a35a2c");
      }
      if (hat) helmet(r, p, hat, { y: 4.8, z: -0.8, size: [11.7, 8.6, 11.2], crown: [9.4, 8.6] });
      eyes(r, p, -0.5, 9.6, 4.2);
    },
  },
  {
    id: "ranger", name: "Ranger", px: 68, bands: 3, fps: 14, turns: 16,
    skin: "#e9b184", arm: "#7a5a36", glove: "#4a3220", leg: "#5a4a3a", boot: "#3d2a1c", girth: 6.4,
    torso(r, p) {
      r.tube([0, 16, 0], [7, 7, 5.4], "#93683a", { taper: 0.78 });
      r.tube([0, 12, 0], [7.2, 1.1, 5.7], "#3d2a1c");
      // Cloak and quiver.
      r.at([0, 24, -3.5], [0.16 + p.go * 0.35 + Math.sin(p.t * 5) * 0.06, 0, 0], () => r.tube([0, -9.5, -1.6], [9.5, 10, 2.4], "#2f7a52", { taper: 0.62 }));
      r.at([-3, 19, -8], [0, 0, 0.5], () => {
        r.tube([0, 0, 0], [2.6, 7, 2.6], "#7a4a26");
        for (const x of [-1.2, 1.2]) r.box([x, 9, 0], [0.9, 2.4, 0.9], "#f2ead8");
      });
      r.ball([0, 23.5, 0], [8, 3.4, 6.8], "#2f7a52");
    },
    head(r, p, hat) {
      r.ball([0, -0.5, 1], [8.6, 8.6, 8.4], "#e9b184");
      // Hood: shell set back so the face shows, with a drooping point.
      r.ball([0, 1.6, -2], [10.6, 10.4, 9.8], "#2f7a52");
      if (!hat || hat.look === "crown") r.ball([0, 7.4, 3], [8.8, 4.4, 6.4], "#38905f");
      if (!hat) r.at([0, 8, -7], [-0.9 + Math.sin(p.t * 4) * 0.08, 0, 0], () => r.tube([0, 4, 0], [5, 6, 5], "#2f7a52", { taper: 0.15 }));
      // Under a helmet the hood hangs behind as a cowl.
      else {
        r.ball([0, -4, -7], [8, 5.5, 5], "#38905f");
        helmet(r, p, hat, { y: 5, z: -0.8, size: [11.2, 8.4, 10.6], crown: [9.6, 7.8] });
      }
      r.ball([0, -5.2, 5.4], [5.6, 3.6, 4.2], "#d8a03a");
      eyes(r, p, 0, 8.9, 3.5, "#1d3a2a");
    },
  },
  {
    id: "knight", name: "Knight", px: 104, bands: 4, fps: 20, turns: 24,
    skin: "#f0c09a", arm: "#aab6c6", glove: "#7f8c9e", leg: "#8d9aac", boot: "#69768a", girth: 8,
    torso(r, p) {
      r.tube([0, 16.5, 0], [8, 7, 6.4], "#c3ceda", { taper: 0.95, metal: true });
      r.ball([0, 20, 1], [8, 5, 6.8], "#d5dee8", { metal: true });
      // Tabard and belt.
      r.box([0, 12.5, 6.2], [4, 7.5, 0.8], "#2f62b8");
      r.box([0, 16, 7.1], [0.9, 3, 0.5], "#ffd23f");
      r.box([0, 16.6, 7.1], [2.4, 0.9, 0.5], "#ffd23f");
      r.tube([0, 11, 0], [8.3, 1.2, 6.7], "#7a4a26");
      r.at([0, 23, -6], [0.14 + p.go * 0.32 + Math.sin(p.t * 5) * 0.05, 0, 0], () => r.tube([0, -9.5, -0.8], [8.6, 9.5, 1.5], "#2f62b8", { taper: 0.75 }));
    },
    head(r, p, hat) {
      r.ball([0, 0, 0], [9.6, 10, 9.6], "#c3ceda", { metal: true });
      r.tube([0, -5, 0], [9.9, 2.6, 9.9], "#aab6c6", { taper: 0.97, metal: true });
      // Visor: a dark slot with eyes in it, under a brow ridge.
      r.box([0, 0.6, 7.6], [6.4, 2, 2.4], "#1d1822");
      if (!hat || hat.look === "crown") r.ball([0, 4, 2.2], [10, 2.2, 8.8], "#e2e9f1", { metal: true });
      r.box([0, -1.8, 9], [0.9, 4.6, 1.4], "#e2e9f1", { metal: true });
      for (const s of [-1, 1]) r.ball([s * 3.3, 0.6, 9.8], [1.3, 1.2, 0.6], "#9fe8ff", { glow: true });
      if (hat) helmet(r, p, hat, { y: 5.4, z: -0.2, size: [10.5, 7.6, 10.4], crown: [7, 9] });
      // Plume, unless horns or a crown take its place.
      if (!hat || !/crown|horned|cap/.test(hat.look!)) for (let k = 0; k < 5; k++) r.ball([0, 11.5 + Math.sin(k * 0.9) * 1.8, 4 - k * 4], [2.2, 3.2 - k * 0.2, 3.2], k % 2 ? "#d8433a" : "#ee5a48", { rot: [Math.sin(p.t * 6 - k) * 0.15 * k, 0, 0] });
    },
  },
  {
    id: "viking", name: "Viking", px: 168, bands: 7, fps: 30, turns: 0,
    skin: "#f0b48c", arm: "#f0b48c", glove: "#8a5a35", leg: "#5d5348", boot: "#8a5a35", girth: 9.6,
    torso(r) {
      r.tube([0, 16, 0], [10, 7.2, 7.8], "#7d4a30", { taper: 0.92 });
      r.box([0, 17, 6.9], [1.4, 6, 1.4], "#5a3320");
      r.tube([0, 11.4, 0], [10.4, 1.7, 8.2], "#3f2a1c");
      r.box([0, 11.4, 8.2], [2.6, 2.2, 0.9], "#e8b93c", { metal: true });
      // Fur collar.
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        r.ball([Math.sin(a) * 8.6, 23 - (k % 2) * 0.9, Math.cos(a) * 6.4], [3.7, 3, 3.4], k % 2 ? "#e6dac4" : "#cdbb9c");
      }
      for (const s of [-1, 1]) r.tube([s * 4, 8.4, 0], [4.7, 2.6, 6], "#6a3d28", { taper: 1.1 });
    },
    head(r, p, hat) {
      r.ball([0, 0, 0], [9.6, 9.4, 9.2], "#f0b48c");
      r.ball([0, -1.2, 9.4], [2, 1.8, 1.8], "#e09a78");
      eyes(r, p, 1, 8.7, 3.8, "#2c4a6e");
      for (const s of [-1, 1]) {
        r.box([s * 3.9, 3.8, 8.8], [2.4, 0.8, 0.9], "#b8541e", { rot: [0, s * 0.3, s * 0.14] });
        // Moustache and braids.
        r.ball([s * 3, -3.8, 8.6], [3.2, 1.5, 1.8], "#e07a30", { rot: [0, 0, s * 0.35] });
        for (let k = 0; k < 3; k++) r.ball([s * (9 + k * 0.3), -3 - k * 3.4, 1 + p.walk * s * k * 0.6], [2.2 - k * 0.3, 2.3, 2.2 - k * 0.3], k === 2 ? "#e8b93c" : "#d8692a");
      }
      // Beard.
      r.ball([0, -6, 5.4], [7.4, 5, 4.6], "#d8692a");
      r.ball([0, -10, 6.6], [4.8, 4.6, 3.6], "#e07a30");
      r.ball([0, -13.5, 7], [2.5, 3, 2.3], "#d8692a");
      if (hat) {
        r.ball([0, 1.6, -2.4], [10, 8.6, 8.6], "#d8692a");
        helmet(r, p, hat, { y: 4.8, z: -0.6, size: [10.6, 8, 10.2], crown: [8, 7.6] });
        return;
      }
      // Helmet with horns.
      r.ball([0, 4.6, -0.6], [10.4, 8, 10], "#a7b0bd", { metal: true });
      r.tube([0, 4, -0.4], [10.7, 1.5, 10.3], "#e8b93c", { metal: true });
      r.box([0, 8.5, -0.4], [1.2, 4.6, 9.8], "#e8b93c", { metal: true });
      r.box([0, 1.6, 9.4], [1, 2.6, 0.9], "#e8b93c", { metal: true });
      for (const s of [-1, 1]) horn(r, s, [s * 9.4, 7, -0.5], 1);
    },
  },
  {
    id: "fox", name: "Fox Blade", px: 260, bands: 0, fps: 60, turns: 0,
    skin: "#ee8434", arm: "#1f7d86", glove: "#4a2c22", leg: "#2c3550", boot: "#4a2c22", girth: 6.6,
    torso(r, p) {
      r.tube([0, 16.5, 0], [7.2, 6.8, 5.8], "#23929c", { taper: 0.76 });
      r.ball([0, 20.5, 2.2], [4.2, 4, 4.2], "#fff2de");
      // Coat skirts, sash, clasp.
      for (const s of [-1, 1]) r.at([s * 3.4, 11.5, 0], [p.walk * s * 0.24, 0, s * 0.16], () => r.tube([0, -3.6, 0], [4.9, 4.6, 6.2], "#1f7d86", { taper: 0.74 }));
      r.tube([0, 12.4, 0], [6.9, 1.5, 5.9], "#e8b93c");
      r.ball([0, 12.4, 5.9], [1.9, 1.9, 1], "#fff0b0", { metal: true });
      // Scarf.
      r.ball([0, 23.2, 0], [7, 2.5, 6.2], "#d83c5e");
      r.at([-3.5, 23, -5], [0.55 + p.go * 0.6 + Math.sin(p.t * 6) * 0.12, 0, -0.3], () => {
        r.ball([0, -4, 0], [2.4, 5, 1.2], "#d83c5e");
        r.at([0, -8, 0], [Math.sin(p.t * 6 - 1) * 0.35, 0, 0], () => r.ball([0, -3, 0], [2.7, 4.4, 1.1], "#e8557a"));
      });
      // Tail: a chain of balls that curls and swishes.
      const sway = Math.sin(p.t * 3) * 0.22 + p.walk * 0.3;
      const size = [2.2, 3.2, 4.2, 4.8, 4.6, 3.6, 2.2];
      let a = 1.15 - p.go * 0.2, x = 0, y = 11, z = -5;
      size.forEach((q, k) => {
        r.ball([x, y, z], [q, q, q], k > 4 ? "#fff2de" : "#ee8434");
        a -= 0.26;
        x += Math.sin(sway * (k + 1) * 0.6) * 3;
        y += Math.cos(a) * 3.2;
        z -= Math.max(0.4, Math.sin(a) * 3.6);
      });
    },
    head(r, p, hat) {
      r.ball([0, 0, 0], [10, 9.2, 9], "#ee8434");
      // Cheeks, muzzle, nose.
      for (const s of [-1, 1]) {
        r.ball([s * 5.6, -3, 4], [5, 4.6, 4.6], "#fff2de");
        r.ball([s * 8.6, -4, 1], [3, 2.6, 3], "#fff2de", { rot: [0, 0, s * 0.5] });
      }
      r.ball([0, -3.2, 8.6], [3.6, 2.9, 5], "#fff2de");
      r.ball([0, -1.6, 9], [2.5, 2, 4.2], "#f29a52");
      r.ball([0, -1.6, 13.2], [1.5, 1.2, 1.2], "#2b1f2a");
      eyes(r, p, 1.4, 8, 4.2);
      if (p.t % 3.6 >= 0.13) for (const s of [-1, 1]) r.ball([s * 4.2 + 0.6, 2.4, 9.2], [0.65, 0.8, 0.5], "#ffffff", { glow: true });
      for (const s of [-1, 1]) {
        const flick = Math.sin(p.t * 1.7 + s) > 0.96 ? 0.25 : 0;
        r.at([s * 5.8, 6, -0.5], [-0.12 - p.go * 0.2, 0, -s * (0.32 + flick)], () => {
          r.tube([0, 4.6, 0], [4.1, 5.4, 2.4], "#ee8434", { taper: 0.12 });
          r.tube([0, 4, 1.5], [2.4, 3.9, 1.3], "#ffd9c0", { taper: 0.12 });
          r.ball([0, 9, 0], [1.2, 2, 1.1], "#4a2c22");
        });
      }
      // The ears poke out through any helmet; horns sit lower, a crown between them.
      if (hat) helmet(r, p, hat, { y: 5.4, z: -0.8, size: [10.3, 6.4, 9.6], crown: [9, 5.4], horn: 0.75 });
      else r.ball([0, 8, 4], [2.6, 2.8, 3.4], "#f6a35c", { rot: [0.4, 0, 0.3] });
    },
  },
];
export const heroLook = (id: string) => HEROES.find((h) => h.id === id) ?? HEROES[0];
/** The figure's height in its own pixels, for the picker's label. */
export const heightPx = (h: HeroLook) => Math.round((h.px / SPAN) * 42);

function weapon(r: Rig, id: string, color: string) {
  // Blade runs down -y from the hand.
  switch (id) {
    case "club":
      r.tube([0, -10, 0], [3.8, 11, 3.8], color, { taper: 0.42 });
      for (const [x, y, z] of [[3, -17, 0], [-3, -15, 1], [0, -18, 3], [0, -14, -3]]) r.ball([x, y, z], [1.3, 1.3, 1.3], "#d8dde4", { metal: true });
      break;
    case "magmaaxe":
    case "bronze":
      r.tube([0, -9, 0], [1.3, 12, 1.3], "#7a5230");
      r.box([0, -17, 3.4], [1.1, 3.6, 3.8], color, { metal: true });
      r.tube([0, -17, 7.4], [1.1, 5.4, 1.6], color, { metal: true });
      break;
    case "spear":
      r.tube([0, -8, 0], [1.1, 19, 1.1], "#5f7f9e");
      r.ball([0, -26, 0], [1.8, 1.8, 1.8], "#e8b93c", { metal: true });
      r.tube([0, -32, 0], [0.2, 6, 0.2], color, { metal: true, taper: 13 });
      break;
    case "frostmaul":
      r.tube([0, -9, 0], [1.4, 13, 1.4], "#5a4a6a");
      r.box([0, -21, 0], [4.2, 4.2, 7], color, { metal: true });
      for (const k of [-1, 1]) r.box([0, -21, k * 6], [4.7, 4.7, 1.2], "#e9faff");
      break;
    case "reedbow":
      // Two limbs curving away from the grip, and the string.
      r.tube([0, 0, 0], [1.4, 3, 1.4], "#6b3a1d");
      for (const k of [-1, 1]) {
        r.tube([0, k * 6, -1.2], [1, 4.4, 1], color, { rot: [-k * 0.35, 0, 0] });
        r.tube([0, k * 12.5, -4.4], [0.8, 3.8, 0.8], color, { rot: [-k * 0.7, 0, 0] });
      }
      r.tube([0, 0, -7], [0.35, 15, 0.35], "#f4ecd8");
      break;
    case "stormstaff":
      r.tube([0, -8, 0], [1.2, 18, 1.2], "#4c4a78");
      for (const k of [-1, 1]) r.tube([0, -27, k * 2.6], [0.8, 3.6, 0.8], "#e8b93c", { metal: true, rot: [k * 0.3, 0, 0] });
      r.ball([0, -28, 0], [2.8, 2.8, 2.8], color, { glow: true });
      break;
    case "boomerang":
      r.box([0, -5, 1.4], [0.9, 5.6, 1.9], color, { rot: [0.35, 0, 0] });
      r.box([0, -11.6, 5.8], [0.9, 1.9, 5], color, { rot: [0.35, 0, 0] });
      r.ball([0, -10, 2.6], [1.3, 1.5, 1.5], "#e9fbff", { glow: true });
      break;
    case "fists":
      r.ball([0, -1.5, 0.6], [4.8, 4.6, 4.8], color, { metal: true });
      for (const k of [-1, 0, 1]) r.tube([k * 2.6, -6.6, 1.6], [1.1, 1.9, 1.1], "#f2fcff", { taper: 0.2, glow: true });
      break;
    case "volcano":
      r.tube([0, -9, 0], [1.6, 14, 1.6], "#3a2a30");
      r.box([0, -22, 0], [5.2, 5, 8], "#3f2c34");
      for (const k of [-1, 1]) r.box([0, -22, k * 6.4], [5.6, 3, 1], color, { glow: true });
      r.ball([0, -27, 0], [2.4, 1.6, 3.4], "#ffb03a", { glow: true });
      break;
    case "tome":
      r.box([0, -5, 1], [1.3, 5, 4], "#5a2048");
      r.box([0, -5, 1.5], [1.5, 4.4, 3.6], "#fff0cf");
      r.ball([0, -13, 2], [2.4, 3, 2.4], color, { glow: true });
      break;
    case "stinger":
    case "fangs":
      r.tube([0, 0.5, 0], [1.2, 2.8, 1.2], "#4a2a4a");
      r.box([0, -2.8, 0], [1.3, 0.8, 3], "#9a3f6b");
      // A curved fang from two pieces.
      r.box([0, -7, 0.4], [0.9, 4.4, 1.7], color, { metal: true, rot: [0.1, 0, 0] });
      r.tube([0, -13, -0.6], [0.35, 3.4, 0.5], color, { metal: true, taper: 3, rot: [-0.3, 0, 0] });
      break;
    case "frostscythe":
    case "scythe":
      r.tube([0, -9, 0], [1.1, 17, 1.1], "#4a3a5e");
      r.ball([0, -25, 0], [2, 2, 2], "#e8b93c", { metal: true });
      for (let k = 0; k < 4; k++) r.box([0, -25 + k * k * 0.9, 3.5 + k * 4], [0.8, 2.6 - k * 0.5, 2.8], color, { metal: true, rot: [0.15 + k * 0.28, 0, 0] });
      break;
    default: {
      const long = id === "sunblade" ? 15 : id === "mithril" ? 13.5 : id === "steel" ? 12.5 : 11;
      r.box([0, -4 - long, 0], [0.9, long, id === "iron" ? 2.4 : 1.9], color, { metal: true, glow: false });
      r.tube([0, -5.5 - long * 2, 0], [0.16, 1.8, id === "iron" ? 0.44 : 0.35], color, { metal: true, taper: 5.5 });
      r.box([0, -3.2, 0], [1.6, 1, 4.6], id === "iron" ? "#8a613a" : "#e8b93c", { metal: true });
      r.tube([0, 1, 0], [1.1, 3.4, 1.1], "#6b3a1d");
      if (id === "mithril" || id === "sunblade") r.box([0, -4 - long, 0], [1.1, long * 0.85, 0.5], id === "mithril" ? "#eaffff" : "#fff8d0", { glow: true });
    }
  }
}

function build(h: HeroLook, p: HeroPose): Rig {
  const r = new Rig();
  const go = p.moving ? 1 : 0;
  const walk = p.moving ? Math.sin(p.step * 0.11) : 0;
  const bob = p.moving ? Math.abs(Math.cos(p.step * 0.11)) * 2 : Math.sin(p.t * 2.6) * 0.5;
  const sw = p.swing;
  const cut = sw >= 0 ? 1 - (1 - sw) ** 3 : 0;
  const m: Motion = { t: p.t, go, walk, eye: Math.max(1.7, 104 / h.px) };
  // Fall backwards; lean into a run; flinch when hurt.
  const lean = p.fall ? -1.5 * p.fall * p.fall : p.hurt ? -0.22 : go * 0.1 + (sw >= 0 ? Math.sin(sw * Math.PI) * 0.16 : 0);
  const twist = sw >= 0 ? -0.6 + cut * 1.2 : walk * 0.12;

  const { helmet: top, body, gloves, boots, charm } = p.worn;
  const hat = top && { ...top, look: top.look ?? HAT[top.id] ?? "helm" };
  const armour = body?.id ?? "cloth", armourColor = body?.color ?? "#b9a27c";

  r.at([0, 0, 0], [lean, 0, 0], () => {
    for (const s of [-1, 1]) {
      r.at([s * h.girth * 0.5, 10 + bob * 0.4, 0], [walk * s * 0.75 + (sw >= 0 ? s * 0.3 : 0), 0, 0], () => {
        r.tube([0, -3.6, 0], [3.1, 4.2, 3.1], h.leg, { taper: 1.15 });
        r.ball([0, -8.2, 1.1], boots ? [3.9, 2.9, 5.2] : [3.5, 2.6, 4.6], boots?.color ?? h.boot, { metal: !!boots && isMetal(boots) });
        if (boots) {
          r.tube([0, -5.2, 0], [3.7, 2, 3.7], boots.color, { taper: 1.12, metal: isMetal(boots) });
          r.tube([0, -3, 0], [4.5, 0.9, 4.5], trimOf(boots), { metal: isMetal(boots) });
        }
      });
    }
    r.at([0, bob, 0], [0, twist, 0], () => {
      h.torso(r, m);
      const worn = armour !== "cloth";
      const heavy = /plate|mail/.test(armour);
      if (worn) {
        // Breastplate over the costume, with trim that tells the suits apart.
        const g = h.girth;
        r.ball([0, 18, 0.8], [g + 1.2, 6.4, 7.6], armourColor, { metal: heavy });
        r.tube([0, 11.6, 0], [g + 1.3, 1.3, 7.2], heavy ? "#e8b93c" : "#4a3020", { metal: heavy });
        if (armour === "jelly") for (const [x, y] of [[-3, 20], [3.4, 17.5], [-1, 15]]) r.ball([x, y, 7.6], [1.5, 1.5, 1], "#d6fff0", { glow: true });
        if (armour === "tuskhide") for (const s of [-1, 1]) r.at([s * 3, 20, 8], [0.3, 0, s * 0.5], () => r.tube([0, 0, 0], [1.3, 3, 1.3], "#fff6df", { taper: 0.15 }));
        if (armour === "warplate") r.box([0, 18.5, 8.2], [1.4, 4, 0.8], "#e8b93c", { metal: true });
        if (armour === "emperorcoat") r.ball([0, 17, 3.4], [g * 0.62, 5.6, 6], "#f6f9fc");
        if (armour === "glacierplate") for (const [x, y, a] of [[0, 19, 0], [-3.4, 18, 0.5], [3.4, 18, -0.5]]) r.box([x, y, 7.6], [1.1, 3, 1], "#e9fbff", { rot: [0, 0, a], glow: true });
        if (armour === "salamander") for (let k = 0; k < 6; k++) r.ball([(k % 3 - 1) * 3.6, 20.5 - Math.floor(k / 3) * 3.6, 7], [2, 2, 1.3], k % 2 ? "#ffb03a" : "#f07a3a");
        if (armour === "dragonplate") r.ball([0, 18.5, 8], [2.2, 2.8, 1.3], "#ffd23f", { glow: true });
        if (armour === "stoneplate") r.ball([0, 18.5, 8], [2.4, 2.4, 1.4], "#ffb03a", { glow: true });
      }
      for (const s of [-1, 1]) {
        const x = s * (h.girth + 1.6);
        if (worn) {
          r.ball([x, 22, 0], heavy ? [5, 4, 5] : [4.2, 3.2, 4.4], armourColor, { metal: heavy });
          if (armour === "warplate" || armour === "dragonplate") r.at([x + s * 2, 24.5, 0], [0, 0, -s * 0.5], () => r.tube([0, 2, 0], [1.5, 3.2, 1.5], "#efe4c8", { taper: 0.12 }));
          if (armour === "glacierplate") r.at([x + s, 24.5, 0], [0, 0, -s * 0.35], () => r.tube([0, 2, 0], [2, 4, 2], "#dff8ff", { taper: 0.1 }));
          if (armour === "stoneplate") r.ball([x, 24.8, 0], [3, 1.4, 3], "#6fa558");
        }
        // Right arm (s = 1) holds the weapon and sweeps across during a swing.
        const right = s === 1;
        const rot: [number, number, number] = right && sw >= 0 ? [-1.45, -1.1 + cut * 2.1, 0] : [(right ? -0.45 : 0) - walk * s * 0.6 + (p.hurt ? 0.5 : 0), 0, s * 0.22];
        r.at([x, 20.5, 0], rot, () => {
          r.tube([0, -3.4, 0], [2.4, 4, 2.4], h.arm, { taper: 1.15 });
          const hand = gloves ? 3.4 : 2.9;
          r.ball([0, -8, 0], [hand, hand, hand], gloves?.color ?? h.glove, { metal: !!gloves && isMetal(gloves) });
          if (gloves) {
            r.tube([0, -5, 0], [2.8, 1.9, 2.8], gloves.color, { taper: 1.35, metal: isMetal(gloves) });
            r.tube([0, -3, 0], [4, 0.8, 4], trimOf(gloves), { metal: isMetal(gloves) });
          }
          if (right || /fangs|stinger|fists/.test(p.weapon)) r.at([0, -8, 0], [sw >= 0 ? -0.1 : /scythe|spear|maul|staff|volcano/.test(p.weapon) ? -2.5 : -1.75, 0, 0], () => {
            const from = r.solids.length;
            weapon(r, p.weapon, p.weaponColor);
            if (p.hot) r.heat(from, p.hot, 0.55 + 0.35 * Math.sin(p.t * 9));
          });
        });
      }
      r.at([0, 32.5 + (p.moving ? 0 : Math.sin(p.t * 2.6 - 0.6) * 0.4), 0.6], [p.hurt ? -0.25 : 0, -twist * 0.75, p.moving ? walk * 0.05 : 0], () => h.head(r, m, hat));
      if (charm) {
        // Pendant on the chest, and a spark that circles so it shows from every side.
        r.ball([0, 20.6, 8.6], [m.eye * 0.9, m.eye * 1.1, 1.3], charm.color, { glow: true });
        const a = p.t * 1.8, q = 0.75 + 0.25 * Math.sin(p.t * 5), n = m.eye;
        r.at([Math.cos(a) * (h.girth + 11), 19 + Math.sin(a * 1.3) * 2.5, Math.sin(a) * (h.girth + 11)], [0, 0, 0], () => {
          r.ball([0, 0, 0], [n * 0.6, n * 1.7 * q, n * 0.6], charm.color, { glow: true });
          r.ball([0, 0, 0], [n * 1.2 * q, n * 0.5, n * 1.2 * q], "#fffbe6", { glow: true });
        });
      }
    });
  });
  return r;
}

/** One hero figure with its own buffer; re-renders only when its pose changes. */
export class HeroFigure {
  private sp: Sprite;
  private key = "";
  constructor(readonly look: HeroLook) {
    this.sp = makeSprite(look.px);
  }

  /** Draw with the feet at (x, y); `size` 1 is one map unit per model unit. */
  draw(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, p: HeroPose) {
    const h = this.look;
    const t = Math.floor(p.t * h.fps) / h.fps;
    // Steps and swings are quantised too, so small sprites snap between poses.
    const step = h.fps < 60 ? Math.round(p.step / (900 / h.fps / 5)) * (900 / h.fps / 5) : p.step;
    const swing = p.swing < 0 ? -1 : h.fps < 30 ? Math.round(p.swing * 4) / 4 : p.swing;
    const turn = h.turns ? (Math.PI * 2) / h.turns : 0.02;
    const yaw = Math.round(p.yaw / turn) * turn;
    const w = p.worn;
    const key = [yaw.toFixed(2), t.toFixed(2), p.moving, step.toFixed(1), swing.toFixed(2), p.hurt, p.fall.toFixed(2), p.weapon, w.helmet?.id, w.body?.id, w.gloves?.id, w.boots?.id, w.charm?.id, p.hot].join();
    if (key !== this.key) {
      this.key = key;
      paint(this.sp, build(h, { ...p, t, step, swing }), yaw, h.bands, p.hurt);
    }
    const s = SPAN * size;
    const smooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = h.px > 120;
    ctx.drawImage(this.sp.canvas, x - s / 2, y - s * FOOT_Y, s, s);
    ctx.imageSmoothingEnabled = smooth;
  }
}
