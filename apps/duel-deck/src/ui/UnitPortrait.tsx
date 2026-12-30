import { onChibiReady } from "../board/chibi";
import { inkSide, portraitFit } from "../board/ink";
import { useEffect, useRef } from "react";
import type { Side } from "../engine/types";
import { Detail, detailFor, drawCharacter } from "../board/characters";
import { MAX_MERGES } from "../engine/units";
import { prefersReducedMotion, type Pose } from "../board/anim";
import { overlayOpen } from "./overlayOpen";
import { graphics, idleMotion, maxFps } from "../game/graphics";

// Small idle-animated character, for offer cards and the drag ghost.

/**
 * Every portrait on screen shares one animation loop. Each used to run its
 * own rAF at the display's rate (120 Hz on ProMotion iPhones), and a long
 * match's result screen lists dozens of units, most of them scrolled out of
 * view, as the Codex does. Now a portrait draws only while it's in view
 * (IntersectionObserver), not while it sits under an overlay it isn't part of
 * (offer cards behind ☰), and idle ones at 30 fps: the bob is slow.
 */
const IDLE_FPS = 30;
const POSE_FPS = 60;

interface Live {
  canvas: HTMLCanvasElement;
  draw: (now: number) => void;
  interval: number;
  last: number;
  /** In view, by the observer; true where there's no IntersectionObserver. */
  seen: boolean;
  /** Inside an overlay (the result screen, the Codex), so one being open doesn't hide it. */
  inOverlay: boolean;
}

const live = new Map<Element, Live>();
let loop = 0;
let observer: IntersectionObserver | null | undefined;

function watcher(): IntersectionObserver | null {
  if (observer === undefined) {
    observer =
      typeof IntersectionObserver === "function"
        ? new IntersectionObserver((entries) => {
            for (const e of entries) {
              const p = live.get(e.target);
              if (p) p.seen = e.isIntersecting;
            }
          })
        : null;
  }
  return observer;
}

function tick(now: number) {
  loop = live.size > 0 ? requestAnimationFrame(tick) : 0;
  const covered = overlayOpen();
  for (const p of live.values()) {
    if (!p.seen || (covered && !p.inOverlay)) continue;
    // A little under the interval, so a 60 Hz screen doesn't skip every other frame.
    if (now - p.last < Math.max(p.interval, 1000 / maxFps()) - 4) continue;
    p.last = now;
    p.draw(now);
  }
}

/** Keep `canvas` animated by the shared loop until the returned cleanup runs. */
function animate(canvas: HTMLCanvasElement, draw: (now: number) => void, fps: number): () => void {
  const io = watcher();
  const p: Live = { canvas, draw, interval: 1000 / fps, last: performance.now(), seen: !io, inOverlay: !!canvas.closest(".overlay") };
  live.set(canvas, p);
  io?.observe(canvas);
  if (!loop) loop = requestAnimationFrame(tick);
  return () => {
    io?.unobserve(canvas);
    live.delete(canvas);
    if (live.size === 0 && loop) {
      cancelAnimationFrame(loop);
      loop = 0;
    }
  };
}

export interface UnitPortraitProps {
  unitKey: string;
  side: Side;
  /** Square size in CSS px. */
  size: number;
  /** Merges, for the character's tier trim (crown, pips). Defaults to none. */
  merges?: number;
  /** A looping pose: idle by default; `dance` and `sad` for the result screen. */
  pose?: Extract<Pose, "idle" | "dance" | "sad">;
  /**
   * Extra canvas (px) on every side beyond the layout box, so a big pose (the
   * MVP's dance: hops, leans, a waved weapon) isn't cut off at the box's edge.
   * Pulled back with negative margins, so the layout size stays `size`.
   */
  bleed?: number;
  /** The character's size as a share of `size` (default 0.43, room for weapons). */
  fill?: number;
  /** Frozen in ice: it stops mid-pose, and carries on from there once thawed. */
  frozen?: boolean;
}

/** How long the wave of ice takes to reach the unit (App.css `ice-wave`). */
const ICE_REACHES_MS = 260;

export function UnitPortrait({ unitKey, side, size, merges = 0, pose = "idle", bleed = 0, fill = 0.43, frozen = false }: UnitPortraitProps) {
  const full = size + bleed * 2;
  const ref = useRef<HTMLCanvasElement>(null);
  // When it freezes (a time in the future as the ice spreads; 0 = already frozen when it appeared), or null.
  // Read by the loop rather than an effect dependency: re-running the drawing effect would blank the canvas.
  const iceAt = useRef<number | null>(frozen ? 0 : null);
  useEffect(() => {
    if (!frozen) iceAt.current = null;
    else if (iceAt.current === null) iceAt.current = performance.now() + ICE_REACHES_MS;
  }, [frozen]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(full * dpr);
    canvas.height = Math.round(full * dpr);
    const seed = Math.random() * 1000;
    const draw = (time: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, full, full);
      // Ink units are taller (hats, plumes): fitted so nothing is cut off at the top.
      const fit = inkSide(side) ? portraitFit(size, fill) : { size: size * fill, down: 0 };
      drawCharacter(ctx, {
        key: unitKey,
        side,
        cx: full / 2,
        cy: full / 2 + fit.down,
        // Weapons reach ~1.1x the box past the body; keep them inside the canvas
        // (`fill` trades that margin for a bigger character, e.g. offer cards).
        size: fit.size,
        time,
        pose,
        t: 0,
        seed,
        merges,
        // By its size on screen; Low graphics stops at Card.
        detail: Math.min(detailFor(size), graphics() === "low" ? Detail.Card : Detail.Portrait) as Detail,
        mastered: merges >= MAX_MERGES,
      });
    };
    // Reduced motion stills idle portraits. The MVP's dance still plays (the
    // result screen's one celebration, and it's asked for), at half strength:
    // drawCharacter tones the dance down under the same setting.
    // Below High graphics they stand still too (no idle motion).
    if ((prefersReducedMotion() || !idleMotion()) && pose === "idle") {
      draw(0);
      // A still portrait drawn before the chibi art loaded draws again once it has.
      return onChibiReady(() => draw(0));
    }
    // The unit's own clock, which stands still while it's frozen.
    let clock = performance.now();
    let last = clock;
    draw(clock);
    const step = (now: number) => {
      const held = iceAt.current !== null && now >= iceAt.current;
      if (!held) draw((clock += now - last));
      last = now;
    };
    const stop = animate(canvas, step, pose === "idle" ? IDLE_FPS : POSE_FPS);
    // Frozen before the chibi art loaded (Kawaii, Bloody): it still needs drawing once.
    const off = onChibiReady(() => draw(clock));
    return () => {
      stop();
      off?.();
    };
  }, [unitKey, side, size, merges, pose, full, fill]);

  return (
    <canvas
      ref={ref}
      style={{
        width: full,
        height: full,
        display: "block",
        // Bleed spills over the neighbours without moving them, and never
        // steals their clicks.
        margin: bleed ? -bleed : undefined,
        position: bleed ? "relative" : undefined,
        zIndex: bleed ? 1 : undefined,
        pointerEvents: bleed ? "none" : undefined,
      }}
      aria-hidden="true"
    />
  );
}
