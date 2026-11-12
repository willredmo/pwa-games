// Whether a modal overlay is open. Every `.overlay` (menus, panels, sheets, the
// result screen) dims what's under it to about a fifth and blurs it with a
// backdrop-filter, so a canvas loop underneath can stop drawing frames nobody
// can make out: each one it draws makes the browser redo that blur, which is
// what costs on a phone. Peeking at the board mid-upgrade (`overlay--peek`)
// makes the overlay transparent, so it doesn't count.
//
// A DOM query rather than React state, because the overlays belong to
// different components (Game's own, App's over a match or the title) and the
// loops that ask are plain rAF callbacks. It's one selector on a small page,
// asked at most once a frame.

export const ANY_OVERLAY = ".overlay:not(.overlay--peek)";

export function overlayOpen(selector = ANY_OVERLAY): boolean {
  return typeof document !== "undefined" && document.querySelector(selector) !== null;
}
