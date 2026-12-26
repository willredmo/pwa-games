import { useEffect, useRef } from "react";
import { HEROES, HeroFigure, heightPx, type HeroPose, type Worn } from "./heroes";

const SIZE = 112;

const kit = (helmet: string, color: string, tier: number): HeroPose["worn"] => {
  const g = (id: string, look?: string): Worn => ({ id: id + color, color, look, tier });
  return { helmet: g(helmet, helmet), gloves: g("gloves"), boots: g("boots") };
};
/** Sample gear, one kit for each look. */
const KITS = [kit("cap", "#3f7fc4", 2), kit("helm", "#cd8b4a", 4), kit("crown", "#ffd23f", 6), kit("helm", "#6f8fb8", 5), kit("horned", "#8b6fc4", 4)];
/** Seconds of the 8 s loop spent in the kit; the rest shows the look itself. */
const DRESSED = [3.9, 7.6];

/** All five looks, alive: they turn, walk, swing and stand in a loop. */
export function HeroPicker({ value, onPick }: { value: string; onPick: (id: string) => void }) {
  const refs = useRef<(HTMLCanvasElement | null)[]>([]);

  useEffect(() => {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const figures = HEROES.map((h) => new HeroFigure(h));
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const frame = (now: number) => {
      const t = still ? 1 : now / 1000;
      figures.forEach((f, i) => {
        const c = refs.current[i];
        if (!c) return;
        const ctx = c.getContext("2d")!;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, SIZE, SIZE);
        // 8 s loop, staggered: stand, walk in a circle, then three swings.
        const q = still ? 0 : (t + i * 1.3) % 8;
        const walking = q > 2 && q < 5.5;
        const beat = (q - 5.5) / 0.7;
        const part = (beat % 1) / 0.45;
        const pose: HeroPose = {
          t, moving: walking, step: t * 170, yaw: Math.PI / 2 - 0.45 + (walking ? ((q - 2) / 3.5) * Math.PI * 2 : 0),
          swing: q >= 5.5 && beat < 3 && part < 1 ? part : -1, hurt: false, fall: 0, weapon: ["club", "bronze", "iron", "bronze", "mithril"][i], weaponColor: ["#a8743f", "#cd8b4a", "#c6ced8", "#cd8b4a", "#7fc4ff"][i], worn: q > DRESSED[0] && q < DRESSED[1] ? KITS[i] : {},
        };
        ctx.fillStyle = "rgba(0,0,0,0.2)";
        ctx.beginPath();
        ctx.ellipse(SIZE / 2, SIZE * 0.82, 26, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        f.draw(ctx, SIZE / 2, SIZE * 0.82, 1.55, pose);
      });
      if (!still) raf = requestAnimationFrame(frame);
    };
    for (const c of refs.current) if (c) c.width = c.height = SIZE * dpr;
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="looks" role="group" aria-label="Choose your hero">
      {HEROES.map((h, i) => (
        <button key={h.id} className={`look ${value === h.id ? "look--on" : ""}`} aria-pressed={value === h.id} onClick={() => onPick(h.id)}>
          <canvas ref={(c) => { refs.current[i] = c; }} style={{ width: SIZE, height: SIZE }} aria-hidden />
          <span className="look__name">{h.name}</span>
          <span className="look__px">{heightPx(h)} px</span>
        </button>
      ))}
    </div>
  );
}
