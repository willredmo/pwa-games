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
// - Frame rate: 60 fps at every level while anything moves (feedback
//   rkmdlvf3: Low used to cap at 30 and felt choppy). The levels differ in
//   how much is drawn, not how often.
// - Idle motion (breathing, bobbing, blinking): High only; below it units
//   stand still between actions, so a still board redraws less.
// - Decorations (the campfire's flames and sparks, the result screen's shower of
//   confetti or embers): off below High. Medium keeps the fire's flicker. The HP bar blast stays on Medium.
// - Low also drops screen shake, blood splats and wounds.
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
  return level === "high" ? d : Math.min(d, 2);
}

/** Sharpest the board is drawn once this device has shown it can't keep up (`easeBoard`). */
let boardMax = Infinity;
/** The board's pixel ratio: 2 at most in a battle, where everything moves (a 3x phone draws under half the pixels). */
export const boardDpr = (battle: boolean): number => Math.min(canvasDpr(), battle ? 2 : Infinity, boardMax);
/** The board is running slow: draw it less sharply from here on. False when it's as low as it goes. */
export function easeBoard(battle: boolean): boolean {
  const next = boardDpr(battle) > 2 ? 2 : 1.5;
  if (next >= boardDpr(battle)) return false;
  boardMax = next;
  return true;
}

/** A glow's blur radius, or none below High. */
export const glow = (blur: number): number => (level === "high" ? blur : 0);

/** The share of each particle burst that's drawn. */
export const particleScale = (): number => (level === "high" ? 1 : level === "medium" ? 0.5 : 0.2);

/** Most frames a second an animated canvas draws while something moves. */
export const maxFps = (): number => 60;

/** Most frames a second while only idle things change: 30 with idle motion, 15 without. */
export const stillFps = (): number => (level === "low" ? 15 : 30);

/** Units breathe, bob and blink while idle: not on Low. (Cheap since 2.1.2: saved pictures, see `idleAt` in board/ink.ts.) */
export const idleMotion = (): boolean => level !== "low";

/** Screen shake on big hits: not on Low. */
export const shakeOn = (): boolean => level !== "low";

/** Blood splats on the floor and wounds on bodies (Bloody style): not on Low. */
export const goreDetail = (): boolean => level !== "low";

/** The slow-motion HP bar blast when you win: not on Low. */
export const blastOn = (): boolean => level !== "low";

/** How much decoration to draw (confetti, embers, the title duel): 1, ½ or none. */
export const decorScale = (): number => (level === "high" ? 1 : 0);

/** How much detail the board's rows draw (board/detail.ts levels). High draws them at Card
 *  level (armour, belts, crests), the user's call 2026-12-18; the others keep the plain
 *  Board drawing, so a battle costs the same as before. */
export const boardDetail = (): number => (level === "high" ? 2 : 1);
