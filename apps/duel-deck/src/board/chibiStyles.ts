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

/** Long bunny ears: the supports, the Archer (the Huntress) and the Hoarder. Everyone else is a cat. */
const BUNNY = new Set(["herald", "medic", "warden", "acolyte", "beacon", "archer", "hoarder"]);
export const isBunny = (key: string) => BUNNY.has(key);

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
  c.save();
  c.lineJoin = "round";
  c.lineWidth = 1.6;
  c.strokeStyle = INK;
  const sway = Math.sin(s.time / 900 + s.seed);
  if (BUNNY.has(key)) {
    for (const d of [-1, 1]) {
      // Leaning out, the right one flopped at the tip; they droop when hurt.
      const turn = d * (10 + 4 * sway * d) + d * 34 * s.hurt - d * 6 * s.joy - d * 14 * twitch(s.time, s.seed, d);
      c.save();
      c.translate(d * 10, -42);
      c.rotate(rad(turn));
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.moveTo(-6.5, 6);
      c.bezierCurveTo(-11, -22, -8, -50, 0, -55);
      c.bezierCurveTo(8, -50, 11, -22, 6.5, 6);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = "#ffc4e2";
      c.beginPath();
      c.moveTo(-3, 2);
      c.bezierCurveTo(-6, -20, -4.4, -42, 0, -47);
      c.bezierCurveTo(4.4, -42, 6, -20, 3, 2);
      c.closePath();
      c.fill();
      c.restore();
    }
  } else {
    for (const d of [-1, 1]) {
      // Round-tipped cat ears, pink with a pale inside and a tuft.
      const turn = d * 30 * s.hurt - d * 8 * s.joy + d * 16 * twitch(s.time, s.seed, d);
      c.save();
      c.translate(d * 17, -42);
      c.rotate(rad(turn));
      c.fillStyle = "#ff8fc8";
      c.beginPath();
      c.moveTo(-d * 12, 4);
      c.quadraticCurveTo(d * 0, -30, d * 5, -28);
      c.quadraticCurveTo(d * 10, -25, d * 12, 6);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = "#ffd3e8";
      c.beginPath();
      c.moveTo(-d * 6, 1);
      c.quadraticCurveTo(d * 1.5, -21, d * 4.6, -20);
      c.quadraticCurveTo(d * 7.6, -17, d * 8, 2);
      c.closePath();
      c.fill();
      c.strokeStyle = "#ffffff";
      c.lineWidth = 1;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(d * 1, -4);
      c.lineTo(d * 2.8, -12);
      c.moveTo(d * 4, -3);
      c.lineTo(d * 4.8, -10);
      c.stroke();
      c.restore();
    }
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
    bow(c, -14, -44, -0.35, 0.8);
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

/** Battle-worn, painted on the body part (masked by its own alpha, so it never spills off the unit). */
export function paintWorn(c: CanvasRenderingContext2D) {
  c.save();
  // Forehead cut and its drip down the face.
  gash(c, 8, -26, -15, 7);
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
  // Stitches across the other cheek.
  c.strokeStyle = "#7a3a2e";
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(-16, -4);
  c.lineTo(-7, -9);
  c.stroke();
  c.strokeStyle = INK;
  c.lineWidth = 0.8;
  for (const [x, y] of [[-14, -6.4], [-11.4, -7.6], [-8.8, -8.8]]) {
    c.beginPath();
    c.moveTo(x - 0.6, y - 2);
    c.lineTo(x + 0.6, y + 2);
    c.stroke();
  }
  // Gashes on the body, cracks in the gear.
  gash(c, -4, 14, 20, 12);
  gash(c, 12, 24, -30, 8);
  gash(c, -10, 34, 12, 7);
  c.strokeStyle = INK;
  c.globalAlpha *= 0.75;
  c.lineWidth = 1.1;
  c.lineCap = "round";
  for (const d of [[-16, 10, -11, 15, -13, 20], [15, 30, 11, 33, 13, 37]]) {
    c.beginPath();
    c.moveTo(d[0], d[1]);
    c.lineTo(d[2], d[3]);
    c.lineTo(d[4], d[5]);
    c.stroke();
  }
  c.globalAlpha /= 0.75;
  // A big splash across the chest, running down.
  c.fillStyle = BLOOD;
  c.globalAlpha *= 0.85;
  c.beginPath();
  c.ellipse(5, 8, 7, 5, 0.4, 0, Math.PI * 2);
  c.fill();
  for (const [x, y, r] of [[-1, 4, 2.4], [11, 4, 2], [12, 13, 1.8], [0, 13, 1.6]] as const) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  c.lineCap = "round";
  c.strokeStyle = BLOOD;
  for (const [x, len, wd] of [[2, 14, 2.2], [7, 20, 1.8], [10, 10, 1.4]] as const) {
    c.lineWidth = wd;
    c.beginPath();
    c.moveTo(x, 10);
    c.lineTo(x + 0.4, 10 + len);
    c.stroke();
    c.beginPath();
    c.arc(x + 0.4, 10 + len, wd * 0.75, 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha /= 0.85;
  // Spatter, and a blood-soaked, ragged hem.
  c.fillStyle = BLOOD;
  for (const [x, y, r] of SPATTER) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = DARK;
  c.globalAlpha *= 0.85;
  c.beginPath();
  c.moveTo(-24, 38);
  for (let x = -24; x <= 24; x += 6) {
    c.lineTo(x + 3, 46 + ((x * 7) % 4));
    c.lineTo(x + 6, 40);
  }
  c.lineTo(24, 36);
  c.closePath();
  c.fill();
  c.restore();
}

/** A pool under the feet (drawn before the parts); `grow` 0..1 spreads it (a death), else a small one. */
export function drawPool(c: CanvasRenderingContext2D, grow: number) {
  const rx = 17 + 22 * grow, ry = 3.4 + 3.6 * grow;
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

/** A drop gathering at the chin and falling to the pool, every couple of seconds (after the parts). */
export function drawDrip(c: CanvasRenderingContext2D, time: number, seed: number) {
  const period = 2100 + (seed * 53) % 700;
  const u = ((time + seed * 97) % period) / period;
  c.save();
  c.fillStyle = FRESH;
  if (u < 0.6) {
    const r = 0.6 + 1.2 * (u / 0.6);
    c.beginPath();
    c.arc(7.6, -9 + r, r, 0, Math.PI * 2);
    c.fill();
  } else {
    const f = (u - 0.6) / 0.4;
    const y = -7 + 64 * f * f;
    c.beginPath();
    c.ellipse(7.6, y, 1.5, 2.2 + 1.5 * f, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

/** Blood on the weapon: a seeded spatter over the whole part, masked to the weapon by its own alpha. */
export function paintWeaponBlood(c: CanvasRenderingContext2D, seed: number) {
  let k = (seed * 7919) % 233280 || 1;
  const rnd = () => ((k = (k * 9301 + 49297) % 233280) / 233280);
  c.save();
  for (let i = 0; i < 70; i++) {
    const x = -10 + rnd() * 90, y = -90 + rnd() * 120, r = 0.8 + rnd() * 3.2;
    c.fillStyle = rnd() < 0.3 ? DARK : BLOOD;
    c.globalAlpha = 0.6 + rnd() * 0.4;
    c.beginPath();
    c.ellipse(x, y, r, r * (0.6 + rnd() * 0.8), rnd() * 3, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}
