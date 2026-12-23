import { useEffect, useRef } from "react";
import { BOARD } from "./game/geom";
import type { Sim } from "./game/engine";
import { Renderer, type View } from "./game/render";
import { sfx } from "./game/audio";

export interface BoardProps {
  sim: Sim;
  /** Balls in the volley, for the launcher label. */
  count: number;
  /** Extra reflections the aim guide shows. */
  sight: number;
  canAim: boolean;
  speed: number;
  onFire: (angle: number) => void;
  /** Called once when the volley has come home. */
  onDone: () => void;
  /** Endless: slide-in offset start (board units) for a new row, and the danger band. */
  dropFrom?: number;
  danger?: { y0: number; y1: number } | null;
}

/**
 * The canvas board. Aim by touching anywhere and dragging back, like a
 * slingshot, so your thumb never covers the bricks. Drag back to the start
 * to cancel.
 */
export function Board(p: BoardProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const props = useRef(p);
  props.current = p;
  const renderer = useRef<Renderer | null>(null);
  const aim = useRef<{ x0: number; y0: number; angle: number | null } | null>(null);
  const drop = useRef<{ from: number; t0: number } | null>(null);
  const lastSim = useRef<Sim | null>(null);
  /** Was the volley in flight last frame? (Recall ends it between frames.) */
  const wasBusy = useRef(false);

  useEffect(() => {
    const c = canvas.current!, w = wrap.current!;
    const r = new Renderer(c);
    renderer.current = r;
    const fit = () => {
      const rect = w.getBoundingClientRect();
      r.resize(rect.width, rect.height, window.devicePixelRatio || 1);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(w);

    let raf = 0, last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const q = props.current, sim = q.sim;
      if (sim !== lastSim.current) {
        lastSim.current = sim;
        r.reset();
        drop.current = q.dropFrom ? { from: q.dropFrom, t0: now } : null;
        wasBusy.current = sim.busy;
      }
      sim.update(dt, q.speed);
      sfx.frame();
      r.consume(sim);
      if (wasBusy.current && !sim.busy) q.onDone();
      wasBusy.current = sim.busy;
      let off = 0;
      if (drop.current) {
        const t = Math.min(1, (now - drop.current.t0) / 280);
        off = drop.current.from * (1 - t) * (1 - t);
        if (t >= 1) drop.current = null;
      }
      const a = aim.current;
      const view: View = {
        aim: a && a.angle != null && q.canAim ? sim.cast(a.angle, 1 + q.sight) : null,
        count: q.count,
        speed: q.speed,
        drop: off,
        dangerRow: q.danger ?? null,
        now: now / 1000,
      };
      r.draw(sim, view, dt);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  const pull = (e: React.PointerEvent) => {
    const a = aim.current;
    if (!a) return;
    const dx = a.x0 - e.clientX, dy = a.y0 - e.clientY;
    // under 12 px is "cancel"; pulling upward mirrors to the matching upward shot
    a.angle = Math.hypot(dx, dy) < 12 ? null : dy < 0 ? Math.atan2(dy, dx) : Math.atan2(-Math.abs(dy) - 1, dx);
  };

  return (
    <div
      ref={wrap}
      className="board"
      onPointerDown={(e) => {
        if (!props.current.canAim || props.current.sim.phase === "fire") return;
        try { (e.currentTarget as Element).setPointerCapture(e.pointerId); } catch { /* not capturable: fine */ }
        aim.current = { x0: e.clientX, y0: e.clientY, angle: null };
      }}
      onPointerMove={pull}
      onPointerUp={(e) => {
        pull(e);
        const a = aim.current;
        aim.current = null;
        if (a && a.angle != null && props.current.canAim) props.current.onFire(a.angle);
      }}
      onPointerCancel={() => (aim.current = null)}
    >
      <canvas ref={canvas} aria-label="Game board" />
    </div>
  );
}

export const BOARD_ASPECT = BOARD.w / BOARD.h;
