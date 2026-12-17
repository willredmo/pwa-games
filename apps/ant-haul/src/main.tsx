import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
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

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
