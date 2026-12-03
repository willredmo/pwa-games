// Graphics quality (a setting: High, Medium, Low), for phones that run hot or
// stutter. Local and cosmetic, so like Blood and Kawaii it's a module flag the
// app sets from its settings, read by every canvas as it draws: changing it
// takes effect on the next frame, no remount.
//
// What each level turns down, cheapest wins first:
// - Canvas resolution: iPhones are 3× screens; a canvas at 2× has 44% of the
//   pixels to fill, at 1.5× a quarter. High keeps the device's own ratio.
// - Glows (`shadowBlur`), which Safari draws slowly: High only.
// - Particles in every burst: all on High, 60% on Medium, 30% on Low.
// - Frame rate: animated canvases cap at 60 fps, or 30 on Low.
// - Decorations (the title screen's duel, the result screen's confetti and
//   embers, the HP bar blast): Medium thins them, Low turns them off.
// - Page blur behind panels (`backdrop-filter`): off on Medium and Low
//   (App.css: html[data-graphics]).

export type Graphics = "high" | "medium" | "low";
export const GRAPHICS: Graphics[] = ["high", "medium", "low"];

let level: Graphics = "high";

export function setGraphics(g: Graphics): void {
  level = g;
}

export const graphics = (): Graphics => level;

/** The pixel ratio to size a canvas at. */
export function canvasDpr(): number {
  const d = window.devicePixelRatio || 1;
  return level === "high" ? d : Math.min(d, level === "medium" ? 2 : 1.5);
}

/** A glow's blur radius, or none below High. */
export const glow = (blur: number): number => (level === "high" ? blur : 0);

/** The share of each particle burst that's drawn. */
export const particleScale = (): number => (level === "high" ? 1 : level === "medium" ? 0.6 : 0.3);

/** Most frames a second an animated canvas draws while something moves. */
export const maxFps = (): number => (level === "low" ? 30 : 60);

/** How much decoration to draw (confetti, embers, the title duel): 1, ½ or none. */
export const decorScale = (): number => (level === "high" ? 1 : level === "medium" ? 0.5 : 0);
