/** The moves each ink unit can draw: "guard" is its ability. */
export type InkMove = "idle" | "attack" | "guard" | "death";
/** Draws one frame at the origin: 200 × 200 units, feet at y 85, facing right. `t` is in seconds; `foe` wears red. */
export type InkDraw = (ctx: CanvasRenderingContext2D, move: InkMove, t: number, foe: 0 | 1) => void;
/** Whether units draw their own floor shadow (off while one flips or turns in the air). */
export const INK_FLOOR: { shadow: boolean };
export const INK_UNITS: Record<string, InkDraw>;
