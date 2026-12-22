// Kawaii and Bloody looks on the chibi art (the user's picks, 2026-12-22, from
// design/guard/style_looks.py): drawn live in art units, on every unit alike.
// - Kawaii: cat ears, whiskers and an ω mouth, or long bunny ears on the
//   supports, the Archer and the Hoarder; blush, sparkly eyes, a bell or a bow.
//   The ears twitch now and then, flatten when hit, and the blush deepens.
// - Bloody: battle-worn all the time (a forehead drip, spatter, gashes,
//   stitches, a blood-soaked hem), a drop falling from the chin, and a pool
//   under the feet. The health-based wounds (characters.ts) come on top.
// Art space: x right, y down, origin at the chest, eyes near y -13, the head's
// top near y -40, feet at y 57.

const INK = "#1b1630";
const BLOOD = "#b3121f";
const DARK = "#5c0710";
const FRESH = "#d8262f";

/** Half the units have long bunny ears, half cat ears (the user's call: a mix). */
const BUNNY = new Set(["herald", "medic", "acolyte", "beacon", "archer", "hoarder", "taxman", "skirmisher", "merchant", "lancer"]);
export const isBunny = (key: string) => BUNNY.has(key);

/** Where a unit's ears sit, in art units: their roots' spread from the middle, height and size.
 *  Most heads top out near y -51 at x ±16 (measured from the parts); hats and helmets that are
 *  wide or tall move them: the Squire's ears hide behind his kettle helmet's dome, the Tax
 *  collector's bunny ears come out of his top hat, the Warden's sit on his wizard's hat. */
const EARS: Record<string, { x: number; y: number; k: number }> = {
  squire: { x: 10, y: -38, k: 0.8 },
  golem: { x: 13, y: -49, k: 0.78 },
  taxman: { x: 6, y: -64, k: 0.78 },
  warden: { x: 9, y: -58, k: 0.72 },
  archer: { x: 11, y: -46, k: 1 },
};
const earsOf = (key: string, bunny: boolean) => EARS[key] ?? (bunny ? { x: 10, y: -42, k: 1 } : { x: 15, y: -43, k: 1 });

export interface CuteState {
  time: number;
  seed: number;
  /** 0..1, how hard it was just hit: ears flatten, blush deepens. */
  hurt: number;
  /** 0..1, how happy right now (attacking, dancing): ears perk up. */
  joy: number;
}

const rad = (d: number) => (d * Math.PI) / 180;

/** Now and then an ear flicks: 0 most of the time, a quick 0→1→0 for 160 ms every few seconds. */
function twitch(time: number, seed: number, which: number): number {
  const period = 2600 + ((seed * 37 + which * 911) % 1700);
  const ph = (time + seed * 131 + which * 400) % period;
  return ph < 160 ? Math.sin((ph / 160) * Math.PI) : 0;
}

function heart(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.beginPath();
  c.moveTo(x, y + r * 0.9);
  c.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.9, y - r * 1.2, x, y - r * 0.45);
  c.bezierCurveTo(x + r * 0.9, y - r * 1.2, x + r * 1.4, y - r * 0.1, x, y + r * 0.9);
  c.closePath();
}

function sparkle(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.beginPath();
  c.moveTo(x, y - r);
  c.quadraticCurveTo(x + r * 0.18, y - r * 0.18, x + r, y);
  c.quadraticCurveTo(x + r * 0.18, y + r * 0.18, x, y + r);
  c.quadraticCurveTo(x - r * 0.18, y + r * 0.18, x - r, y);
  c.quadraticCurveTo(x - r * 0.18, y - r * 0.18, x, y - r);
  c.closePath();
  c.fill();
}

function bow(c: CanvasRenderingContext2D, x: number, y: number, rot: number, k: number) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(k, k);
  c.lineJoin = "round";
  c.lineWidth = 1.4;
  c.fillStyle = "#ff3d8b";
  c.strokeStyle = INK;
  for (const d of [-1, 1]) {
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(d * 8, -7, d * 10, 0);
    c.quadraticCurveTo(d * 8, 7, 0, 0);
    c.fill();
    c.stroke();
  }
  c.fillStyle = "#ffb3d4";
  c.beginPath();
  c.arc(0, 0, 2.6, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.restore();
}

/** Ears, drawn before the body so the head covers their roots. */
export function drawCuteEars(c: CanvasRenderingContext2D, key: string, s: CuteState) {
  const bunny = BUNNY.has(key);
  const at = earsOf(key, bunny);
  c.save();
  c.lineJoin = "round";
  c.strokeStyle = INK;
  const sway = Math.sin(s.time / 900 + s.seed);
  for (const d of [-1, 1]) {
    c.save();
    c.translate(d * at.x, at.y);
    c.scale(at.k, at.k);
    c.lineWidth = 1.6 / at.k;
    if (bunny) {
      // Leaning out and swaying; they droop when hurt, perk up when happy.
      c.rotate(rad(d * (10 + 4 * sway * d) + d * 34 * s.hurt - d * 6 * s.joy - d * 14 * twitch(s.time, s.seed, d)));
      const g = c.createLinearGradient(0, -55, 0, 6);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(1, "#f3e8f6");
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(-6.5, 6);
      c.bezierCurveTo(-11, -22, -8, -50, 0, -55);
      c.bezierCurveTo(8, -50, 11, -22, 6.5, 6);
      c.closePath();
      c.fill();
      c.stroke();
      const p = c.createLinearGradient(0, -47, 0, 2);
      p.addColorStop(0, "#ffd6ea");
      p.addColorStop(1, "#ff9fcc");
      c.fillStyle = p;
      c.beginPath();
      c.moveTo(-3, 2);
      c.bezierCurveTo(-6, -20, -4.4, -42, 0, -47);
      c.bezierCurveTo(4.4, -42, 6, -20, 3, 2);
      c.closePath();
      c.fill();
    } else {
      // Soft, rounded cat ears: a curved outer edge, a slightly hooked tip, a pink inside
      // shading darker toward the root, and a white tuft. They tilt out and flick now and then.
      c.rotate(rad(d * 14 + d * 30 * s.hurt - d * 8 * s.joy + d * 16 * twitch(s.time, s.seed, d)));
      const g = c.createLinearGradient(0, -28, 0, 6);
      g.addColorStop(0, "#ffa6d2");
      g.addColorStop(1, "#f772b4");
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(-11, 6);
      c.bezierCurveTo(-12, -8, -6, -22, -1, -27);
      c.quadraticCurveTo(1.5, -29.5, 3.5, -26.5);
      c.bezierCurveTo(9, -18, 12, -6, 11, 6);
      c.closePath();
      c.fill();
      c.stroke();
      const p = c.createLinearGradient(0, -22, 0, 4);
      p.addColorStop(0, "#ffe3f0");
      p.addColorStop(1, "#ffb6d8");
      c.fillStyle = p;
      c.beginPath();
      c.moveTo(-6.5, 4);
      c.bezierCurveTo(-7, -6, -3.5, -16, 0.5, -21);
      c.bezierCurveTo(5, -14, 7, -5, 6.5, 4);
      c.closePath();
      c.fill();
      c.strokeStyle = "#ffffff";
      c.lineCap = "round";
      c.lineWidth = 1.1 / at.k;
      c.beginPath();
      c.moveTo(-2, 2);
      c.quadraticCurveTo(-1.5, -5, 0.5, -9);
      c.moveTo(1.5, 3);
      c.quadraticCurveTo(2.5, -3, 3.6, -6);
      c.moveTo(-4.5, 3);
      c.quadraticCurveTo(-4.5, -1, -3.5, -4);
      c.stroke();
    }
    c.restore();
  }
  c.restore();
}

/** The face and trinkets, drawn after the body. */
export function drawCuteFace(c: CanvasRenderingContext2D, key: string, s: CuteState) {
  const bunny = BUNNY.has(key);
  c.save();
  // Blush, deeper when hurt.
  c.globalAlpha *= 0.7 + 0.3 * s.hurt;
  c.fillStyle = s.hurt > 0.2 ? "#ff4f8f" : "#ff7aa8";
  for (const d of [-1, 1]) {
    if (bunny) {
      heart(c, d * 12.5, -4.6, 2.8 + s.hurt);
      c.fill();
    } else {
      c.beginPath();
      c.ellipse(d * 12.5, -4.6, 4 + s.hurt, 2.4 + s.hurt * 0.6, 0, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
  c.save();
  // Sparkly eyes: a star in each that twinkles.
  const tw = 0.8 + 0.35 * Math.sin(s.time / 260 + s.seed);
  c.fillStyle = "#ffffff";
  for (const d of [-8, 8]) {
    sparkle(c, d + 1.4, -13, 2.2 * tw);
    c.beginPath();
    c.arc(d - 1.6, -11, 0.9, 0, Math.PI * 2);
    c.fill();
  }
  c.strokeStyle = INK;
  c.lineCap = "round";
  if (!bunny) {
    // Whiskers and an ω mouth.
    c.lineWidth = 0.9;
    for (const d of [-1, 1]) {
      for (const [y, t] of [[-6, -1.5], [-4, 1]] as const) {
        c.beginPath();
        c.moveTo(d * 15, y);
        c.lineTo(d * 24, y + t);
        c.stroke();
      }
    }
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(-2.6, -3.4);
    c.quadraticCurveTo(-1.3, -1.6, 0, -3.4);
    c.quadraticCurveTo(1.3, -1.6, 2.6, -3.4);
    c.stroke();
    // A gold bell on a pink bow at the neck.
    bow(c, 0, 1.5, 0, 0.55);
    c.fillStyle = "#ffd34d";
    c.lineWidth = 1;
    c.beginPath();
    c.arc(0, 6, 2.6, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(0, 6.4);
    c.lineTo(0, 8.4);
    c.stroke();
  } else {
    // A little pink nose and a bow at the root of the left ear.
    c.fillStyle = "#ff6fa8";
    heart(c, 0, -5, 1.3);
    c.fill();
    const at = earsOf(key, true);
    bow(c, -at.x - 4 * at.k, at.y - 2, -0.35, 0.8 * at.k);
  }
  c.restore();
}

// --- Bloody -------------------------------------------------------------------

function gash(c: CanvasRenderingContext2D, x: number, y: number, rot: number, L: number) {
  c.save();
  c.translate(x, y);
  c.rotate(rad(rot));
  c.fillStyle = BLOOD;
  c.strokeStyle = DARK;
  c.lineWidth = 0.8;
  c.beginPath();
  c.moveTo(-L / 2, 0);
  c.quadraticCurveTo(0, -2.4, L / 2, 0);
  c.quadraticCurveTo(0, 1.4, -L / 2, 0);
  c.closePath();
  c.fill();
  c.stroke();
  c.strokeStyle = BLOOD;
  c.lineWidth = 1.4;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(L * 0.1, 0.6);
  c.quadraticCurveTo(L * 0.15, 3.4, L * 0.05, 5.4);
  c.stroke();
  c.restore();
}

const SPATTER: [number, number, number][] = [
  [-15, -8, 1.4], [-17, -11, 0.8], [-13, -3, 0.8], [14, 10, 2.2], [17, 6, 1], [11, 15, 1.2], [-9, 30, 2.1],
  [-12, 27, 0.9], [3, 36, 1.4], [16, 28, 1.6], [-18, 14, 1.3], [20, -16, 1], [-6, -30, 1.1], [12, 40, 1.6],
];

/**
 * Bloody, painted on the body part (masked by its own alpha, so it never spills off the unit),
 * worse the more health is lost (`w`, 0..1; 0 at full health, while picking and in portraits):
 * a scratch and a few drops at first; a split brow bleeding down the face and slashes by a
 * fifth; a chest soaked and running by half; past three quarters, opened up and drenched.
 */
export function paintWorn(c: CanvasRenderingContext2D, w: number) {
  c.save();
  c.lineCap = "round";
  // Always: a cheek scratch and a few drops.
  c.strokeStyle = BLOOD;
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(-15, -6);
  c.lineTo(-9, -9);
  c.stroke();
  const drops = Math.round(4 + 10 * Math.min(1, w * 1.6));
  c.fillStyle = BLOOD;
  for (const [x, y, r] of SPATTER.slice(0, drops)) {
    c.beginPath();
    c.arc(x, y, r * (1 + w * 0.6), 0, Math.PI * 2);
    c.fill();
  }
  if (w > 0.2) {
    // A split brow pouring down the face, and the first slashes.
    gash(c, 8, -26, -15, 7 + 3 * w);
    c.fillStyle = BLOOD;
    c.strokeStyle = DARK;
    c.lineWidth = 0.6;
    c.beginPath();
    c.moveTo(6, -25);
    c.quadraticCurveTo(7, -18, 6.4, -14);
    c.quadraticCurveTo(6, -10, 7.6, -9.4);
    c.quadraticCurveTo(9.2, -10, 8.6, -14);
    c.quadraticCurveTo(8, -18, 9.4, -25);
    c.closePath();
    c.fill();
    c.stroke();
    gash(c, -4, 14, 20, 12);
    gash(c, 12, 24, -30, 8);
  }
  if (w > 0.45) {
    // The chest soaked through and running, a bloody mouth, a soaked, ragged hem.
    c.globalAlpha *= 0.88;
    c.fillStyle = BLOOD;
    c.beginPath();
    c.ellipse(5, 8, 8 + 4 * w, 6 + 3 * w, 0.4, 0, Math.PI * 2);
    c.fill();
    for (const [x, y, r] of [[-1, 4, 2.6], [12, 4, 2.2], [13, 14, 2], [-2, 14, 1.8], [-8, 9, 2.2]] as const) {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }
    c.strokeStyle = BLOOD;
    for (const [x, len, wd] of [[-4, 18, 2], [2, 24, 2.4], [7, 30, 2], [11, 16, 1.6]] as const) {
      c.lineWidth = wd;
      c.beginPath();
      c.moveTo(x, 10);
      c.lineTo(x + 0.4, 10 + len * w);
      c.stroke();
      c.beginPath();
      c.arc(x + 0.4, 10 + len * w, wd * 0.8, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha /= 0.88;
    c.strokeStyle = BLOOD;
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(-3, -2.5);
    c.lineTo(-2.6, 3);
    c.moveTo(3, -2.5);
    c.lineTo(3.2, 1.5);
    c.stroke();
    c.fillStyle = DARK;
    c.globalAlpha *= 0.9;
    c.beginPath();
    c.moveTo(-24, 36);
    for (let x = -24; x <= 24; x += 6) {
      c.lineTo(x + 3, 46 + ((x * 7) % 4));
      c.lineTo(x + 6, 39);
    }
    c.lineTo(24, 34);
    c.closePath();
    c.fill();
    c.globalAlpha /= 0.9;
    gash(c, -10, 34, 12, 8);
  }
  if (w > 0.7) {
    // Opened up: a deep wound across the belly, the lower body drenched, a black eye.
    c.save();
    c.translate(0, 26);
    c.rotate(-0.25);
    c.fillStyle = DARK;
    c.beginPath();
    c.ellipse(0, 0, 13, 4, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#e0485a";
    c.beginPath();
    c.ellipse(0, 0.4, 9.5, 2.2, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#ff8a96";
    for (const x of [-5, 0, 5]) {
      c.beginPath();
      c.arc(x, 0.2, 1.4, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
    const g = c.createLinearGradient(0, 20, 0, 56);
    g.addColorStop(0, "rgba(122,11,18,0)");
    g.addColorStop(1, "rgba(122,11,18,0.75)");
    c.fillStyle = g;
    c.fillRect(-40, 20, 80, 40);
    c.fillStyle = "rgba(60,10,40,0.5)";
    c.beginPath();
    c.ellipse(-8, -12, 6, 5, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = INK;
    c.globalAlpha *= 0.75;
    c.lineWidth = 1.1;
    for (const d of [[-16, 10, -11, 15, -13, 20], [15, 30, 11, 33, 13, 37]]) {
      c.beginPath();
      c.moveTo(d[0], d[1]);
      c.lineTo(d[2], d[3]);
      c.lineTo(d[4], d[5]);
      c.stroke();
    }
  }
  c.restore();
}

/** A pool under the feet (drawn before the parts), bigger the more it has bled; `grow` spreads it (a death). */
export function drawPool(c: CanvasRenderingContext2D, w: number, grow: number) {
  if (w < 0.15 && grow <= 0) return;
  const rx = 8 + 18 * w + 22 * grow, ry = 2 + 3 * w + 3.6 * grow;
  c.save();
  c.fillStyle = BLOOD;
  c.globalAlpha *= 0.75;
  c.beginPath();
  c.ellipse(4, 57, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = DARK;
  c.beginPath();
  c.ellipse(2, 57.6, rx * 0.55, ry * 0.5, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "rgba(255,150,150,0.35)";
  c.beginPath();
  c.ellipse(4 + rx * 0.4, 56.2, rx * 0.16, ry * 0.25, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

/** A drop gathering and falling to the pool from (x, y), every so often (after the parts); faster when worse. */
export function drawDrip(c: CanvasRenderingContext2D, time: number, seed: number, x = 7.6, y = -9, w = 0.5) {
  const period = (2600 - 1600 * w) + (seed * 53) % 500;
  const u = ((time + seed * 97 + x * 31) % period) / period;
  c.save();
  c.fillStyle = FRESH;
  if (u < 0.6) {
    const r = 0.6 + 1.2 * (u / 0.6);
    c.beginPath();
    c.arc(x, y + r, r, 0, Math.PI * 2);
    c.fill();
  } else {
    const f = (u - 0.6) / 0.4;
    c.beginPath();
    c.ellipse(x, y + 2 + (57 - y) * f * f, 1.5, 2.2 + 1.5 * f, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

/** Where a lost limb was: a torn, bleeding stump (after the parts). */
export function drawStump(c: CanvasRenderingContext2D, x: number, y: number, r: number, time: number) {
  c.save();
  c.fillStyle = DARK;
  c.strokeStyle = INK;
  c.lineWidth = 1.2;
  c.beginPath();
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const rr = r * (0.8 + 0.25 * ((i * 7) % 3) / 2);
    if (i === 0) c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    else c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = BLOOD;
  c.beginPath();
  c.arc(x, y, r * 0.62, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#f2e6d8";
  c.beginPath();
  c.arc(x + r * 0.1, y - r * 0.05, r * 0.24, 0, Math.PI * 2);
  c.fill();
  // A pulsing spurt.
  const p = (time / 380) % 1;
  c.globalAlpha *= 1 - p;
  c.fillStyle = FRESH;
  c.beginPath();
  c.arc(x - r * 0.2, y + r * (0.6 + 1.6 * p), r * 0.3 * (1 - p * 0.5), 0, Math.PI * 2);
  c.fill();
  c.restore();
}

/** Blood on the weapon: a seeded spatter over the whole part, masked to the weapon by its own alpha. */
export function paintWeaponBlood(c: CanvasRenderingContext2D, seed: number, w: number) {
  let k = (seed * 7919) % 233280 || 1;
  const rnd = () => ((k = (k * 9301 + 49297) % 233280) / 233280);
  c.save();
  const n = Math.round(10 + 90 * w);
  for (let i = 0; i < n; i++) {
    const x = -10 + rnd() * 90, y = -90 + rnd() * 120, r = 0.8 + rnd() * (2 + 3 * w);
    c.fillStyle = rnd() < 0.3 ? DARK : BLOOD;
    c.globalAlpha = 0.6 + rnd() * 0.4;
    c.beginPath();
    c.ellipse(x, y, r, r * (0.6 + rnd() * 0.8), rnd() * 3, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}
