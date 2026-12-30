// The board's canvas, as Game drives it: the render loop and the zoom between
// the picking layout and the battle view.

import { useEffect, useLayoutEffect, useRef, type RefObject, type MutableRefObject } from "react";
import { prefersReducedMotion, type PoseState } from "../../board/anim";
import type { FxLayer } from "../../board/fx";
import { draw, type RenderState } from "../../board/render";
import { overlayOpen } from "../overlayOpen";
import { easeBoard, maxFps, stillFps } from "../../game/graphics";

/**
 * The board growing into a battle and shrinking back out (the FLIP on
 * `.app__stage`). Matches render.ts's BATTLE_VIEW_MS and App.css's
 * `controls-in`, so the board, its units and the controls move together.
 * 460 felt rushed (user, 2026-10-23).
 */
export const BOARD_ZOOM_MS = 700;
/** Board redraw intervals: while anything moves (60 fps), and while only the idle bob does (30, or 15 with no idle motion). */
const frameMsMoving = () => 1000 / maxFps();
const frameMsStill = () => 1000 / stillFps();

/** Out of this many battle frames, half slower than this (ms) means the device is struggling. */
const SLOW_SAMPLE = 60;
const SLOW_FRAME_MS = 25;

/** What Game renders into each frame: the render state, minus the clock, poses and fx. */
export type BoardView = Omit<RenderState, "time" | "poses" | "fx">;

// Battle view transition (FLIP): when the board's box changes as a battle
// starts or ends, animate it from where it was to where it is now, scaled
// uniformly from its top centre so units don't stretch. The rows around it
// and (on wide screens) the grid change instantly; only the board moves.
// Web Animations rather than CSS transitions, so it doesn't depend on which
// properties a layout happens to change. Reduced motion: a short fade.
// iOS Safari: `getAnimations` arrived in 14 and `animate` in 13.4, so both
// are feature-checked (an older iPhone just snaps), and the transform origin
// goes on the element, not in the keyframes.
export function useBoardZoom(stageRef: RefObject<HTMLDivElement>, battleView: boolean): void {
  const stageRect = useRef<DOMRect | null>(null);
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    // A board animation still running (a very short round) would skew the
    // measurement with its transform: drop it and measure the real box.
    for (const a of el.getAnimations?.() ?? []) a.cancel();
    const last = el.getBoundingClientRect();
    const first = stageRect.current;
    stageRect.current = last;
    if (!first || last.height <= 0 || (first.height === last.height && first.width === last.width && first.left === last.left && first.top === last.top)) return;
    if (typeof el.animate !== "function") return;
    if (prefersReducedMotion()) {
      el.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
      return;
    }
    const s = first.height / last.height;
    const dx = first.left + first.width / 2 - (last.left + last.width / 2);
    const dy = first.top - last.top;
    el.style.transformOrigin = "50% 0";
    el.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${s})` }, { transform: "none" }], {
      duration: BOARD_ZOOM_MS,
      easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
    });
  }, [battleView, stageRef]);

  // Keep the "before" box current between battles (window resizes, rotation).
  useEffect(() => {
    const onResize = () => {
      if (stageRef.current) stageRect.current = stageRef.current.getBoundingClientRect();
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [stageRef]);
}

// Render loop (also covers resizes, since draw sizes the canvas). Capped:
// ProMotion iPhones run rAF at 120 Hz, and drawing the whole board that
// often while only the idle bob moves ran the battery down (feedback
// 2026-10-30). 60 fps while anything moves, 30 while the board is still.
// Under an overlay (☰, the result screen, any panel) the board is dimmed
// and blurred: a still board isn't drawn at all, and a moving one (a battle
// behind the menu) at 30, since every frame also redoes the overlay's blur.
export function useBoardLoop(
  canvasRef: RefObject<HTMLCanvasElement>,
  viewRef: MutableRefObject<BoardView | null>,
  posesRef: MutableRefObject<Record<string, PoseState>>,
  fxRef: MutableRefObject<FxLayer>,
): void {
  useEffect(() => {
    let raf = 0;
    let last = -Infinity;
    // A fight that can't hold about 40 frames a second gets a less sharp board (see `easeBoard`).
    let slow = 0;
    let counted = 0;
    const watch = (gap: number) => {
      // A pause (another tab, a long task) says nothing about drawing.
      if (gap > 250) return;
      counted++;
      if (gap > SLOW_FRAME_MS) slow++;
      if (counted < SLOW_SAMPLE) return;
      if (slow > SLOW_SAMPLE / 2) easeBoard(true);
      slow = counted = 0;
    };
    const anyPoseRunning = (now: number) => {
      const poses = posesRef.current;
      for (const id in poses) if (now < poses[id].start + poses[id].duration) return true;
      return false;
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const canvas = canvasRef.current;
      const view = viewRef.current;
      if (!canvas || !view) return;
      const moving =
        view.battle || !!view.draggingId || !!view.dropCell || anyPoseRunning(now) || fxRef.current.busy(now);
      const covered = overlayOpen();
      if (covered && !moving) return;
      // A little under the interval, so a 60 Hz screen doesn't skip every other frame.
      if (now - last < (moving && !covered ? frameMsMoving() : frameMsStill()) - 4) return;
      if (view.battle && !covered) watch(now - last);
      last = now;
      draw(canvas, { ...view, time: performance.now(), poses: posesRef.current, fx: fxRef.current });
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [canvasRef, viewRef, posesRef, fxRef]);
}
