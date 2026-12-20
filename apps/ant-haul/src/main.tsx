import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { armOnEveryTap } from "./haptics";
import "./index.css";

// No pinch zoom: iOS Safari ignores `user-scalable=no`, so block its gesture
// events and multi-finger moves. Double-tap zoom is off via touch-action.
const block = (e: Event) => e.preventDefault();
for (const type of ["gesturestart", "gesturechange", "gestureend"]) {
  document.addEventListener(type, block, { passive: false });
}
document.addEventListener(
  "touchmove",
  (e) => {
    if (e.touches.length > 1) e.preventDefault();
  },
  { passive: false },
);
// (Text fields keep theirs, for pasting.)
document.addEventListener("contextmenu", (e) => {
  if (!(e.target as Element).closest?.("input, textarea")) e.preventDefault();
});

// Portrait only (the user, 2026-12-20). The manifest asks for it, but iPhones
// ignore that and can't lock rotation from the web, so a sideways phone gets a
// "turn it upright" cover (index.css, .upright) and the game pauses (Game.tsx).
// Where locking works (some installed Android apps), lock.
(screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> })?.lock?.("portrait").catch(() => {});
const upright = document.createElement("div");
upright.className = "upright";
upright.setAttribute("role", "alert");
upright.innerHTML = '<span class="upright__phone" aria-hidden="true">📱</span><strong>Turn your phone upright</strong><span>Ant Haul plays in portrait.</span>';
document.body.appendChild(upright);

armOnEveryTap();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
