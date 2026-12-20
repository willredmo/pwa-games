// Little buzzes when ants drop their blocks in the hole.
//
// Android Chrome has navigator.vibrate. iOS Safari doesn't, but since iOS 18 a
// native <input type="checkbox" switch> gives a system haptic tick when it is
// toggled, including by a label click, so we keep a hidden one and click it.
// Older iPhones get nothing (no web API exists there), and iOS 26.5 is reported
// to ignore these scripted clicks. A switch the player's own finger toggles
// always buzzes, so on iPhones the queue lays real, invisible ones over its
// front tiles (`usesSwitches`).

const MIN_GAP_MS = 55;
let last = 0;
let lastTap = 0;
let label: HTMLLabelElement | null = null;
let enabled = true;

function iosSwitch(): HTMLLabelElement | null {
  if (label) return label;
  if (typeof document === "undefined") return null;
  const input = document.createElement("input");
  input.type = "checkbox";
  input.setAttribute("switch", "");
  input.id = "haptic-switch";
  input.tabIndex = -1;
  input.setAttribute("aria-hidden", "true");
  label = document.createElement("label");
  label.htmlFor = input.id;
  label.setAttribute("aria-hidden", "true");
  label.style.cssText = "position:fixed;left:-100px;top:-100px;width:1px;height:1px;opacity:0;pointer-events:none;";
  label.appendChild(input);
  document.body.appendChild(label);
  return label;
}

/** iPhones: no vibrate(), but native switches that buzz when tapped. */
export const usesSwitches = (): boolean =>
  typeof navigator !== "undefined" && typeof navigator.vibrate !== "function" && "switch" in HTMLInputElement.prototype;

export function setHaptics(on: boolean): void {
  enabled = on;
}

/** A short tick. Throttled, so a stream of ants feels like a patter. */
export function tick(strength: "light" | "strong" = "light"): void {
  if (!enabled) return;
  const now = performance.now();
  // A tap always gets its buzz; ants only fill the gaps around it. (They used
  // to share one throttle, so busy ants swallowed most taps.)
  if (strength === "strong") lastTap = now;
  else if (now - last < MIN_GAP_MS || now - lastTap < 120) return;
  last = now;
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    navigator.vibrate(strength === "strong" ? 30 : 12);
    return;
  }
  // On iPhones only a tap's own buzz works here; ants are timed from taps (`armFromTap`).
  if (strength === "strong") iosSwitch()?.click();
}

// iPhones only buzz inside a tap, but WebKit lets a timer started during a
// tap buzz for about a second after it (the user's tests on iOS 18.7,
// 2026-12-20: 0.3 s and 0.7 s felt, 1.5 s not; timers started by those timers
// get nothing). So each tap asks the game when its ants will land
// (`setArrivals`) and sets one timer per ant due within WINDOW_MS. Ants that
// land with no tap in the last ~second can't buzz on an iPhone.

const WINDOW_MS = 950;
let predict: (() => number[]) | null = null;
let timers: number[] = [];

/** The game says when its ants will land, in milliseconds from now. */
export function setArrivals(fn: (() => number[]) | null): void {
  predict = fn;
}

/** Call inside a tap or click handler: a buzz timer for each ant landing soon. */
export function armFromTap(): void {
  if (!enabled || !usesSwitches()) return;
  iosSwitch();
  timers.forEach((t) => window.clearTimeout(t));
  timers = [];
  let lastAt = -Infinity;
  for (const ms of (predict?.() ?? []).sort((a, b) => a - b)) {
    if (ms > WINDOW_MS) break;
    if (ms - lastAt < MIN_GAP_MS) continue;
    lastAt = ms;
    timers.push(window.setTimeout(() => iosSwitch()?.click(), Math.max(0, ms)));
  }
}

/** Every tap anywhere arms the timers. */
export function armOnEveryTap(): void {
  if (typeof document === "undefined") return;
  for (const type of ["touchend", "click"]) document.addEventListener(type, armFromTap, { capture: true, passive: true });
}

/** For the test screen: `count` buzzes, `every` ms apart, each timer set during the tap. */
export function testChain(every: number, count: number, done: () => void): void {
  for (let n = 1; n <= count; n++) window.setTimeout(() => { iosSwitch()?.click(); if (n === count) done(); }, n * every);
}

/** The player just toggled a real switch, which buzzed by itself: keep ants quiet. */
export function tapped(): void {
  lastTap = performance.now();
}

/** A few ticks in a row, for a win. */
export function celebrate(): void {
  if (!enabled) return;
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    navigator.vibrate([30, 60, 30, 60, 60]);
    return;
  }
  [0, 110, 220].forEach((ms) => window.setTimeout(() => iosSwitch()?.click(), ms));
}

// For the vibration test screen: each way of buzzing on its own, ignoring the
// setting and the throttle, plus what this phone supports.

export const canVibrate = (): boolean => typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
export const hasSwitch = (): boolean => typeof HTMLInputElement !== "undefined" && "switch" in HTMLInputElement.prototype;

/** Click the hidden switch, as ant ticks do on iPhones. */
export function testSwitchClick(): void {
  iosSwitch()?.click();
}

export function testVibrate(ms: number | number[]): boolean {
  return canVibrate() && navigator.vibrate(ms);
}

export function deviceFacts(): string[] {
  const ua = navigator.userAgent;
  const ios = /OS (\d+)[._](\d+)/.exec(ua);
  const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
  return [
    ios && /iPhone|iPad/.test(ua) ? `iOS ${ios[1]}.${ios[2]}` : /Android/.test(ua) ? "Android" : "Not a phone",
    standalone ? "Opened from the Home Screen" : "Opened in the browser",
    `navigator.vibrate: ${canVibrate() ? "yes" : "no"}`,
    `Switch haptics: ${hasSwitch() ? "yes" : "no"}`,
  ];
}
