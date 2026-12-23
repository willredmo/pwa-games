import { useEffect, useState } from "react";
import { registerSW } from "virtual:pwa-register";

// Service-worker updates. The cached build opens instantly offline; a new
// deploy installs in the background and waits for the player to tap Update, so
// the page never reloads mid-stage. Checked on launch, on return to the
// foreground and hourly (an iOS home-screen app is rarely fully closed).

let needRefresh = false;
let applyUpdate: ((reload?: boolean) => Promise<void>) | null = null;
let registration: ServiceWorkerRegistration | undefined;
const listeners = new Set<() => void>();

let started = false;
function start(): void {
  if (started || !("serviceWorker" in navigator)) return;
  started = true;
  applyUpdate = registerSW({
    onNeedRefresh: () => {
      needRefresh = true;
      listeners.forEach((l) => l());
    },
    onRegisteredSW: (_url, r) => {
      registration = r;
    },
  });
  const check = () => {
    if (registration && navigator.onLine) registration.update().catch(() => {});
  };
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") check();
  });
  window.setInterval(check, 60 * 60 * 1000);
}

export function update(): void {
  if (needRefresh && applyUpdate) void applyUpdate(true);
  else window.location.reload();
}

export function usePwaUpdate(): boolean {
  const [ready, setReady] = useState(needRefresh);
  useEffect(() => {
    start();
    const l = () => setReady(needRefresh);
    listeners.add(l);
    l();
    return () => {
      listeners.delete(l);
    };
  }, []);
  return ready;
}
