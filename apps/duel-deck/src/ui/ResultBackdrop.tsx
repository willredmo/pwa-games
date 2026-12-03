import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "../board/anim";
import { canvasDpr, decorScale } from "../game/graphics";
import { overlayOpen } from "./overlayOpen";

// The result screen's continuous backdrop: a slowly turning sunburst, a
// breathing glow and confetti rain for a win; a red glow and rising embers for
// a loss. Drawn on a canvas, not in CSS: iOS Safari dropped the CSS version
// (a 160vmax masked conic-gradient layer, and keyframes reading per-piece
// custom properties), while the canvas explosions already ran everywhere.
// Particles move by frame time, so 120 Hz screens don't run it fast. Reduced
// motion keeps it, slower and sparser, with the rays still.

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
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    // Low graphics: one still frame (sunburst and glow, no confetti or
    // embers), redrawn only after a resize. Medium: half the pieces.
    const still = decorScale() === 0;
    let drawn = false;
    const calm = prefersReducedMotion() || still;
    const pace = calm ? 0.45 : 1;
    let w = 0;
    let h = 0;
    // Built once per size rather than every frame: the sunburst's fade, the
    // glow (drawn scaled as it breathes) and each ember colour's glow, which
    // was a shadowBlur per ember per frame, the costly part on a phone.
    let rayFade: CanvasGradient | null = null;
    let glow: CanvasGradient | null = null;
    let glowR = 0;
    let embers = new Map<string, HTMLCanvasElement>();
    const fit = () => {
      const dpr = Math.min(canvasDpr(), 2);
      drawn = false;
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cx = w / 2;
      const cy = h * 0.22;
      rayFade = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(w, h) * 0.55);
      rayFade.addColorStop(0, "rgba(240, 180, 41, 0.14)");
      rayFade.addColorStop(1, "rgba(240, 180, 41, 0)");
      glowR = Math.min(w, h) * 0.3;
      glow = ctx.createRadialGradient(0, 0, 0, 0, 0, glowR);
      glow.addColorStop(0, won ? "rgba(255, 214, 102, 0.35)" : "rgba(200, 40, 40, 0.28)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      embers = new Map(EMBER_COLORS.map((c) => [c, emberSprite(c, dpr)]));
    };
    fit();

    const spawn = (anywhere: boolean): Bit => {
      const size = 0.6 + Math.random() * 0.8;
      return won
        ? {
            x: Math.random() * w,
            y: anywhere ? Math.random() * h : -20,
            vx: (Math.random() - 0.5) * 40,
            vy: (h / (3.2 + Math.random() * 3)) * pace,
            spin: (Math.random() - 0.5) * 8 * pace,
            angle: Math.random() * Math.PI * 2,
            size,
            color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
            phase: Math.random() * Math.PI * 2,
          }
        : {
            x: Math.random() * w,
            y: anywhere ? Math.random() * h : h + 12,
            vx: (Math.random() - 0.5) * 30,
            vy: -(h / (6 + Math.random() * 3)) * pace,
            spin: 0,
            angle: 0,
            size,
            color: EMBER_COLORS[Math.floor(Math.random() * EMBER_COLORS.length)],
            phase: Math.random() * Math.PI * 2,
          };
    };
    const count = Math.round((won ? 46 : 34) * (prefersReducedMotion() ? 0.5 : 1) * decorScale());
    const bits = Array.from({ length: count }, () => spawn(true));

    // Its own clock, at most 60 frames a second, standing still while a panel
    // opened from the result screen (feedback, the progress track) covers it.
    let raf = 0;
    let last = performance.now();
    let t = 0;
    let lastDraw = -Infinity;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const step = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (overlayOpen(".overlay--feedback") || (still && drawn)) return;
      drawn = true;
      t += step;
      if (t - lastDraw < FRAME_S) return;
      const dt = Math.min(0.05, t - lastDraw);
      lastDraw = t;
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h * 0.22;

      // Sunburst: alternating wedges fading out from the centre, one turn per 40 s.
      if (won) {
        const r = Math.hypot(w, h);
        const turn = calm ? 0 : (t / 40) * Math.PI * 2;
        ctx.fillStyle = rayFade!;
        const wedge = ((Math.PI * 2) / RAYS) * 0.4;
        for (let i = 0; i < RAYS; i++) {
          const a = turn + (i / RAYS) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.arc(cx, cy, r, a, a + wedge);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Glow, breathing every 3.2 s.
      const breathe = calm ? 1 : 0.85 + 0.27 * (0.5 - 0.5 * Math.cos((t / 3.2) * Math.PI * 2));
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(breathe, breathe);
      ctx.fillStyle = glow!;
      ctx.fillRect(-glowR, -glowR, glowR * 2, glowR * 2);
      ctx.restore();

      for (let i = 0; i < bits.length; i++) {
        const b = bits[i];
        b.x += (b.vx + Math.sin(t * 2 + b.phase) * 25) * dt;
        b.y += b.vy * dt;
        b.angle += b.spin * dt;
        if (won ? b.y > h + 20 : b.y < -20) {
          bits[i] = spawn(false);
          continue;
        }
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
          const life = Math.max(0.3, b.y / h);
          ctx.globalAlpha = Math.min(0.9, life);
          const k = (3 * b.size * life) / EMBER_R;
          const half = EMBER_HALF * k;
          ctx.drawImage(embers.get(b.color)!, -half, -half, half * 2, half * 2);
        }
        ctx.restore();
      }
    };
    raf = requestAnimationFrame(loop);
    window.addEventListener("resize", fit);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", fit);
    };
  }, [won]);

  return <canvas ref={ref} className="result-fx" aria-hidden="true" />;
}
