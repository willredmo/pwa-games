import { useEffect, useRef } from "react";
import { BOARD } from "./game/geom";
import type { Sim } from "./game/engine";
import { Renderer, type View } from "./game/render";
import { sfx } from "./game/audio";
import { getSettings, reducedMotion } from "./settings";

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
  /** The desk colour behind the sheet (the world's). */
  desk?: string;
  /** The world and act, for the sheet's art. */
  theme?: { env: string; act: number };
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
  /** Touch start and current finger (CSS px), and the angle they give (null = no shot). */
  const aim = useRef<{ x0: number; y0: number; x: number; y: number; angle: number | null } | null>(null);
  const lastAngle = useRef<number | null>(null);
  const lastStop = useRef(0);
  const drop = useRef<{ from: number; t0: number } | null>(null);
  const lastSim = useRef<Sim | null>(null);
  /** The last finished shot we reported (Recall can end a shot between frames). */
  const handled = useRef(0);

  useEffect(() => {
    if (p.theme) renderer.current?.setTheme(p.theme, p.desk ?? "#e4d9c6");
  }, [p.theme?.env, p.theme?.act, p.desk]);

  useEffect(() => {
    const c = canvas.current!, w = wrap.current!;
    const r = new Renderer(c);
    if (props.current.desk) r.desk = props.current.desk;
    if (props.current.theme) r.theme = props.current.theme;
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
        handled.current = sim.finishedNo;
      }
      // long shots speed themselves up (setting), up to 4×
      const st = getSettings();
      const auto = st.autoSpeed && sim.busy ? (sim.resolveTime > 18 ? 4 : sim.resolveTime > 9 ? 2 : 1) : 1;
      if (!sim.busy) sim.windClock += dt;
      sim.update(dt, q.speed ? Math.min(4, Math.max(q.speed, auto)) : 0);
      sfx.frame();
      const got = r.consume(sim);
      // a tiny hit-stop on breaks, at most every 120 ms
      if (got.breaks && !reducedMotion() && now - lastStop.current > 120 && sim.busy) { sim.freeze(0.02); lastStop.current = now; }
      if (sim.finishedNo > handled.current) { handled.current = sim.finishedNo; q.onDone(); }
      let off = 0;
      if (drop.current) {
        const t = Math.min(1, (now - drop.current.t0) / 280);
        off = drop.current.from * (1 - t) * (1 - t);
        if (t >= 1) drop.current = null;
      }
      const a = aim.current;
      const view: View = {
        aim: a && a.angle != null && q.canAim ? sim.cast(a.angle, 1 + q.sight) : null,
        ghost: lastAngle.current != null && q.canAim && !sim.busy ? sim.cast(lastAngle.current, 0).slice(0, 2) : null,
        pull: a && q.canAim && getSettings().aim === "pull" ? { from: r.toBoard(a.x0 - wrapX.current, a.y0 - wrapY.current), to: r.toBoard(a.x - wrapX.current, a.y - wrapY.current), ok: a.angle != null } : null,
        wind: sim.busy ? sim.windDir * 0.6 : sim.windNow,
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

  /**
   * Two aim styles (Settings):
   * - pull (default, as in Ballz): drag down from anywhere; the shot goes the
   *   opposite way. Only the drag's direction matters, so the angle follows the
   *   finger exactly; a short drag (< 24 px) or a drag upward means no shot.
   * - point: the shot goes from the launcher toward the finger; sliding to the
   *   bottom edge cancels.
   */
  const update = (cx: number, cy: number) => {
    const a = aim.current, r = renderer.current;
    if (!a || !r) return;
    a.x = cx; a.y = cy;
    if (getSettings().aim === "point") {
      const rect = wrap.current!.getBoundingClientRect();
      const [bx, by] = r.toBoard(cx - rect.left, cy - rect.top);
      const sim = props.current.sim, oy = BOARD.h - 6;
      a.angle = by > BOARD.h - 26 ? null : Math.atan2(Math.min(by - oy, -1), bx - sim.launcherX);
      return;
    }
    const dx = a.x0 - cx, dy = a.y0 - cy;
    // dy < 0: the finger went down, so the shot goes up
    a.angle = Math.hypot(dx, dy) < 24 || dy > -6 ? null : Math.atan2(dy, dx);
  };
  const wrapX = useRef(0), wrapY = useRef(0);

  return (
    <div
      ref={wrap}
      className="board"
      onPointerDown={(e) => {
        if (!props.current.canAim || props.current.sim.phase === "fire") return;
        try { (e.currentTarget as Element).setPointerCapture(e.pointerId); } catch { /* not capturable: fine */ }
        const rect = wrap.current!.getBoundingClientRect();
        wrapX.current = rect.left; wrapY.current = rect.top;
        aim.current = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, angle: null };
        if (getSettings().aim === "point") update(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => update(e.clientX, e.clientY)}
      onPointerUp={() => {
        // fire on the last aimed angle: a finger shifts a little as it lifts
        const a = aim.current;
        aim.current = null;
        if (a && a.angle != null && props.current.canAim) { lastAngle.current = a.angle; props.current.onFire(a.angle); }
      }}
      onPointerCancel={() => (aim.current = null)}
    >
      <canvas ref={canvas} aria-label="Game board" />
    </div>
  );
}

export const BOARD_ASPECT = BOARD.w / BOARD.h;
