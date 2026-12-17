import type { Game } from "./sim";

// Player feedback. A report is one PUT to the shared Realtime Database over
// plain HTTPS, so the game needs no Firebase library. The database rules make
// reports create-only, size-capped and unreadable from here. Read them with
// `pnpm feedback` or `pnpm feedback:ui`.
//
// In dev they go to the local database emulator, never to the real one
// (VITE_FEEDBACK_DB picks another emulator's address).
const DATABASE = import.meta.env.DEV ? import.meta.env.VITE_FEEDBACK_DB ?? "http://127.0.0.1:9000" : "https://roguelike-games-default-rtdb.firebaseio.com";
const QUERY = import.meta.env.DEV ? "?ns=roguelike-games-default-rtdb" : "";
/** Reports from a preview channel say so. */
const VERSION = __APP_VERSION__ + (location.hostname.includes("--") ? "-preview" : "");
const SHOT_MAX_CHARS = 900_000; // the rules allow 1,000,000

export type FeedbackKind = "bug" | "idea";
export interface Draft {
  kind: FeedbackKind;
  text: string;
  contact: string;
}
export const emptyDraft = (): Draft => ({ kind: "bug", text: "", contact: "" });

const randomId = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("");

/** This install's random id, under the same key as the repo's other games. It only groups reports. */
let memoryId = "";
function deviceId(): string {
  const KEY = "pwa-games:client-id";
  try {
    const id = localStorage.getItem(KEY) ?? randomId(16);
    localStorage.setItem(KEY, id);
    return id;
  } catch {
    return (memoryId ||= randomId(16));
  }
}

export interface Where {
  /** What the player was looking at, in words. */
  ctx: string;
  /** The board as a JPEG data URL. */
  shot: string | null;
}

/** Where a level stands, for a report. */
export function describe(g: Game, name: string, looks: string): string {
  const dock = g.slots.map((s) => (s ? `${s.left} ${g.pic.colors[s.tile.color]}` : "empty")).join(", ");
  const fronts = g.columns.map((c) => (c[0] ? `${c[0].count} ${g.pic.colors[c[0].color]}${c[0].link ? " linked" : ""}` : "-")).join(", ");
  return `${name}, ${g.phase}, ${g.remaining} blocks left, ${g.ants.length} ants out · dock: ${dock} · fronts: ${fronts} · ${looks}`;
}

/** The board canvas as a picture small enough to send, or null. */
export function snapshot(canvas: HTMLCanvasElement | null): string | null {
  if (!canvas?.width) return null;
  try {
    const k = Math.min(1, 800 / canvas.width);
    const out = document.createElement("canvas");
    out.width = Math.round(canvas.width * k);
    out.height = Math.round(canvas.height * k);
    const ctx = out.getContext("2d")!;
    ctx.fillStyle = "#ffe3c8"; // the page shows through the canvas
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(canvas, 0, 0, out.width, out.height);
    for (const q of [0.75, 0.5, 0.3]) {
      const url = out.toDataURL("image/jpeg", q);
      if (url.length <= SHOT_MAX_CHARS) return url;
    }
  } catch {
    /* no picture, then */
  }
  return null;
}

/** Send a report. Rejects if it didn't get there. */
export async function sendFeedback(d: Draft, where: Where): Promise<void> {
  const at = Date.now();
  const id = `${new Date(at).toISOString().slice(0, 10)}-${randomId(8)}`;
  const screen = `${window.innerWidth}×${window.innerHeight}@${window.devicePixelRatio || 1}x`;
  const contact = d.contact.trim().slice(0, 120);
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 20_000);
  try {
    const res = await fetch(`${DATABASE}/feedback/ant-haul/${id}.json${QUERY}`, {
      method: "PUT",
      signal: stop.signal,
      body: JSON.stringify({
        kind: d.kind,
        text: d.text.trim().slice(0, 2000),
        at,
        v: VERSION.slice(0, 16),
        c: deviceId(),
        ua: navigator.userAgent.slice(0, 400),
        ctx: `${where.ctx.slice(0, 460)} · ${screen}`,
        ...(contact && { contact }),
        ...(where.shot && { shot: where.shot }),
      }),
    });
    if (!res.ok) throw new Error(`refused (${res.status})`);
  } finally {
    clearTimeout(timer);
  }
}
