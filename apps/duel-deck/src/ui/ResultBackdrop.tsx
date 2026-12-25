import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "../board/anim";
import { canvasDpr, decorScale } from "../game/graphics";
import { overlayOpen } from "./overlayOpen";

// The result screen's backdrop: a sunburst, a glow and one shower of confetti
// for a win; a red glow and one flight of embers for a loss. The light is painted
// once on its own canvas and never moves; the shower falls on a second one, and
// when its last piece has left the screen the loop ends, so the screen then costs
// nothing (feedback jxtc9f5d: it rained and turned for as long as the screen was
// open, and lagged an iPhone). Canvas, not CSS: iOS Safari dropped the CSS version.
// Pieces move by frame time, so 120 Hz screens don't run it fast. Medium and Low
// graphics have the light only; reduced motion a slower, sparser shower.

const CONFETTI_COLORS = ["#f0b429", "#ff6b6b", "#4cc9f0", "#7bd88f", "#b26eff", "#fff6c8"];
const EMBER_COLORS = ["#ff7a45", "#ff7a45", "#ffcf6b"];
const RAYS = 20;
/** Draw interval (60 fps), a little under so a 60 Hz screen doesn't skip frames. */
const FRAME_S = 1 / 60 - 0.004;
/** An ember sprite's core radius (the largest ember's) and half its size, glow included. */
const EMBER_R = 4.2;
const EMBER_HALF = EMBER_R + 12;

/** One ember, glow and all, drawn once: scaled down for smaller embers. */
function emberSprite(color: string, dpr: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = Math.ceil(EMBER_HALF * 2 * dpr);
  const g = c.getContext("2d");
  if (!g) return c;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = color;
  g.shadowColor = color;
  g.shadowBlur = 8;
  g.beginPath();
  g.arc(EMBER_HALF, EMBER_HALF, EMBER_R, 0, Math.PI * 2);
  g.fill();
  return c;
}

interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  angle: number;
  size: number;
  color: string;
  /** Sideways wobble phase, so pieces flutter rather than fall straight. */
  phase: number;
}

export function ResultBackdrop({ won }: { won: boolean }) {
  const lightRef = useRef<HTMLCanvasElement>(null);
  const showerRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const light = lightRef.current?.getContext("2d");
    const ctx = showerRef.current?.getContext("2d");
    if (!light || !ctx) return;
    let w = 0;
    let h = 0;
    // Each ember colour with its glow, drawn once: a shadowBlur per ember per
    // frame was the costly part on a phone.
    let embers = new Map<string, HTMLCanvasElement>();

    /** The still part: rays fading out from the centre (a win) and a glow. */
    const paintLight = () => {
      const cx = w / 2;
      const cy = h * 0.22;
      light.clearRect(0, 0, w, h);
      if (won) {
        const r = Math.hypot(w, h);
        const fade = light.createRadialGradient(cx, cy, 0, cx, cy, r * 0.55);
        fade.addColorStop(0, "rgba(240, 180, 41, 0.14)");
        fade.addColorStop(1, "rgba(240, 180, 41, 0)");
        light.fillStyle = fade;
        const wedge = ((Math.PI * 2) / RAYS) * 0.4;
        for (let i = 0; i < RAYS; i++) {
          const a = (i / RAYS) * Math.PI * 2;
          light.beginPath();
          light.moveTo(cx, cy);
          light.arc(cx, cy, r, a, a + wedge);
          light.closePath();
          light.fill();
        }
      }
      const glowR = Math.min(w, h) * 0.3;
      const glow = light.createRadialGradient(cx, cy, 0, cx, cy, glowR);
      glow.addColorStop(0, won ? "rgba(255, 214, 102, 0.35)" : "rgba(200, 40, 40, 0.28)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      light.fillStyle = glow;
      light.fillRect(cx - glowR, cy - glowR, glowR * 2, glowR * 2);
    };

    const fit = () => {
      const dpr = Math.min(canvasDpr(), 2);
      w = window.innerWidth;
      h = window.innerHeight;
      for (const c of [light, ctx]) {
        c.canvas.width = Math.round(w * dpr);
        c.canvas.height = Math.round(h * dpr);
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      if (!won) embers = new Map(EMBER_COLORS.map((c) => [c, emberSprite(c, dpr)]));
      paintLight();
    };
    fit();

    const calm = prefersReducedMotion();
    const pace = calm ? 0.45 : 1;
    // All of them start off screen, spread over half a screen, so they arrive as one shower.
    const spawn = (): Bit => {
      const colors = won ? CONFETTI_COLORS : EMBER_COLORS;
      const ahead = Math.random() * h * 0.5;
      return {
        x: Math.random() * w,
        y: won ? -20 - ahead : h + 12 + ahead,
        vx: (Math.random() - 0.5) * (won ? 40 : 30),
        vy: (won ? h / (2.2 + Math.random() * 1.4) : -h / (3 + Math.random() * 1.5)) * pace,
        spin: won ? (Math.random() - 0.5) * 8 * pace : 0,
        angle: won ? Math.random() * Math.PI * 2 : 0,
        size: 0.6 + Math.random() * 0.8,
        color: colors[Math.floor(Math.random() * colors.length)],
        phase: Math.random() * Math.PI * 2,
      };
    };
    const count = Math.round((won ? 46 : 34) * (calm ? 0.5 : 1) * decorScale());
    let bits = Array.from({ length: count }, spawn);

    // Its own clock, at most 60 frames a second, standing still while a panel
    // opened from the result screen (feedback, the progress track) covers it.
    let raf = 0;
    let last = performance.now();
    let t = 0;
    let lastDraw = -Infinity;
    const loop = (now: number) => {
      const step = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!overlayOpen(".overlay--feedback")) {
        t += step;
        if (t - lastDraw >= FRAME_S) {
          draw(Math.min(0.05, t - lastDraw));
          lastDraw = t;
        }
      }
      if (bits.length) raf = requestAnimationFrame(loop);
    };
    const draw = (dt: number) => {
      ctx.clearRect(0, 0, w, h);
      bits = bits.filter((b) => (won ? b.y <= h + 20 : b.y >= -20));
      for (const b of bits) {
        b.x += (b.vx + Math.sin(t * 2 + b.phase) * 25) * dt;
        b.y += b.vy * dt;
        b.angle += b.spin * dt;
        ctx.save();
        ctx.translate(b.x, b.y);
        if (won) {
          ctx.rotate(b.angle);
          // Tumbling: the piece narrows as it turns edge-on.
          ctx.scale(b.size * Math.cos(t * 3 + b.phase), b.size);
          ctx.fillStyle = b.color;
          ctx.fillRect(-4, -6.5, 8, 13);
        } else {
          // Embers shrink as they rise.
          const life = Math.max(0.3, Math.min(1, b.y / h));
          ctx.globalAlpha = Math.min(0.9, life);
          const k = (3 * b.size * life) / EMBER_R;
          const half = EMBER_HALF * k;
          ctx.drawImage(embers.get(b.color)!, -half, -half, half * 2, half * 2);
        }
        ctx.restore();
      }
    };
    if (bits.length) raf = requestAnimationFrame(loop);
    window.addEventListener("resize", fit);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", fit);
    };
  }, [won]);

  return (
    <>
      <canvas ref={lightRef} className="result-fx" aria-hidden="true" />
      <canvas ref={showerRef} className="result-fx" aria-hidden="true" />
    </>
  );
}
