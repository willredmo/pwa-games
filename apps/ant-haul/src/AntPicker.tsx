import { useEffect, useRef } from "react";
import { ANT_DESIGNS, drawAnt, SIZE_3D, type AntDesign } from "./ants";
import { bakePreview, is3D } from "./ants3d";
import { PICKUP_TIME } from "./sim";

const W = 84;
const H = 78;
const SIZE = 40;
/** Preview loop: walk empty, pick a block up, walk on with it. */
const LOOP = 3.2;
const PICK_AT = 1.3;

/** Cards of live ants; tapping one changes how every ant looks. */
export function AntPicker({ value, onChange }: { value: AntDesign; onChange: (d: AntDesign) => void }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvases = [...root.current!.querySelectorAll("canvas")];
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of canvases) {
      c.width = W * dpr;
      c.height = H * dpr;
    }
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const draw = (time: number) => {
      // 3D sprites bake a couple of frames at a time, so this doesn't stall.
      let canBake = true;
      canvases.forEach((c, i) => {
        const d = ANT_DESIGNS[i];
        const ctx = c.getContext("2d")!;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const at = (time + i * 0.45) % LOOP;
        const wait = at >= PICK_AT && at < PICK_AT + PICKUP_TIME ? PICK_AT + PICKUP_TIME - at : 0;
        const ant = { x: W / 2 - 8, y: H / 2 + 6, heading: 0, carrying: at >= PICK_AT + PICKUP_TIME, wait, seed: i };
        ctx.clearRect(0, 0, W, H);
        drawAnt(ctx, ant, d.swatch, time, SIZE, d.id, reduced, false);
        if (canBake && is3D(d.id) && bakePreview(d.id, d.swatch, SIZE * SIZE_3D, dpr, reduced)) canBake = false;
      });
    };
    let raf = 0;
    let last = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - last < 1000 / 60 - 3) return;
      last = now;
      // Reduce Motion: hold one pose (still drawn, as sprites become ready).
      draw(reduced ? 0.3 : now / 1000);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="ants" ref={root} role="group" aria-label="Ant design">
      {ANT_DESIGNS.map((d) => (
        <button key={d.id} className={`ant-card ${value === d.id ? "ant-card--on" : ""}`} aria-pressed={value === d.id} onClick={() => onChange(d.id)}>
          <canvas aria-hidden="true" style={{ width: W, height: H }} />
          <span>{d.name}</span>
        </button>
      ))}
    </div>
  );
}
