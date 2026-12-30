import type { Archetype } from "../engine/types";

// Each class's colour and symbol, used the same way on cards, info cards and
// the board. Symbols are SVG paths in a 24-unit box, on a disc of the colour.

export const CLASS_LOOK: Record<Archetype, { color: string; ink: string; mark: string }> = {
  // A sword, point up to the right.
  attack: { color: "#ff7a45", ink: "#2b0d02", mark: "M18.6 5.4 18 9.2 11.6 15.6 13 17 11.7 18.3 9.4 16 7.2 18.2 5.8 16.8 8 14.6 5.7 12.3 7 11 8.4 12.4 14.8 6Z" },
  // A shield.
  defense: { color: "#6fb2ff", ink: "#04203f", mark: "M12 4.6 18 6.8V11.6C18 15.4 15.6 18.1 12 19.6 8.4 18.1 6 15.4 6 11.6V6.8Z" },
  // A cross.
  support: { color: "#7bd88f", ink: "#06290f", mark: "M10 5.5H14V10H18.5V14H14V18.5H10V14H5.5V10H10Z" },
  // A coin with a square hole.
  trade: { color: "#ffc24a", ink: "#3a2300", mark: "M12 5.2A6.8 6.8 0 1 1 12 18.8 6.8 6.8 0 1 1 12 5.2ZM10 10V14H14V10Z" },
};

const paths = new Map<Archetype, Path2D>();

/** Draws a class's badge centred on (cx, cy), `r` its radius. */
export function drawClassMark(ctx: CanvasRenderingContext2D, cls: Archetype, cx: number, cy: number, r: number): void {
  const look = CLASS_LOOK[cls];
  let path = paths.get(cls);
  if (!path) paths.set(cls, (path = new Path2D(look.mark)));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.14, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(18, 12, 34, 0.85)";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = look.color;
  ctx.fill();
  ctx.scale(r / 12, r / 12);
  ctx.translate(-12, -12);
  ctx.fillStyle = look.ink;
  ctx.fill(path, "evenodd");
  ctx.restore();
}
