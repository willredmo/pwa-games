import { clientId, readAt, writeAt } from "@pwa-games/backend-client";
import { MIN_ROUNDS, START_RATING, cpuGhost, ghostPower, rated, type Ghost } from "../game/ghost";
import { PROTOCOL, type Commit } from "./room";
import { accountUid, currentUsername } from "./account";

// Ghost duels in the database (game/ghost.ts has the rules). Two paths per
// protocol, so an old build's recordings are never served to a new one:
//   ghosts/duel-deck/p<PROTOCOL>/index/<id> = { r: power, n: name, at, k: rounds, o }
//   ghosts/duel-deck/p<PROTOCOL>/data/<id>  = { c: the rounds as one JSON string }
// Both create-only. The index is small and read whole to choose a ghost; a
// recording is read by its id. `o` is a hash of the device id, only so a player
// isn't served their own ghost: a device id is never shown or stored as is.
// Ids start with the UTC day, so pruning can go by date (`pnpm telemetry`).

const ROOT = `ghosts/duel-deck/p${PROTOCOL}`;
/** Recordings bigger than this aren't shared (the database rules cap them too). */
export const MAX_GHOST_CHARS = 120000;
const SHARE_KEY = "duel-deck:ghost-share";
const RATING_KEY = "duel-deck:ghost-rating";

export interface GhostEntry {
  r: number;
  n: string;
  at: number;
  k: number;
  o: string;
}

/** A short hash, so the index never holds a device id itself. */
function owner(): string {
  let h = 0x811c9dc5;
  for (const ch of `ghost:${clientId()}`) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  return h.toString(36);
}

export const sharingOn = (): boolean => {
  try {
    return localStorage.getItem(SHARE_KEY) !== "off";
  } catch {
    return true;
  }
};
export function setSharing(on: boolean): void {
  try {
    localStorage.setItem(SHARE_KEY, on ? "on" : "off");
  } catch {
    /* stays on for this page */
  }
}

// --- Rating: this device's, and the account's when there is one -------------

export function ghostRating(): number {
  try {
    const n = Number(localStorage.getItem(RATING_KEY));
    return Number.isFinite(n) && n > 0 ? n : START_RATING;
  } catch {
    return START_RATING;
  }
}

/** Load the account's rating, if it has one, in place of this device's. */
export async function syncRating(): Promise<number> {
  const uid = accountUid();
  if (uid) {
    const v = await readAt<number>(`users/${uid}/duel-deck/ghost`).catch(() => null);
    if (typeof v === "number") store(v);
  }
  return ghostRating();
}

function store(n: number) {
  try {
    localStorage.setItem(RATING_KEY, String(n));
  } catch {
    /* kept for this page only */
  }
}

/** A ghost duel ended: move the rating, here and on the account. */
export function rateGhostDuel(won: boolean): { from: number; to: number } {
  const from = ghostRating();
  const to = rated(from, won);
  store(to);
  const uid = accountUid();
  if (uid) writeAt(`users/${uid}/duel-deck/ghost`, to).catch(() => {});
  return { from, to };
}

// --- Sharing and finding -------------------------------------------------------

/** Share a finished match's recording, if sharing is on. Never throws. */
export async function shareGhost(rounds: Commit[]): Promise<void> {
  if (!sharingOn() || rounds.length < MIN_ROUNDS) return;
  const c = JSON.stringify(rounds);
  if (c.length > MAX_GHOST_CHARS) return;
  const id = `${new Date().toISOString().slice(0, 10)}-${Math.random().toString(36).slice(2, 10)}`;
  const entry: GhostEntry = { r: ghostPower(rounds), n: currentUsername() ?? "Guest", at: Date.now(), k: rounds.length, o: owner() };
  try {
    // The recording first: the rules only take an index entry whose recording exists.
    await writeAt(`${ROOT}/data/${id}`, { c });
    await writeAt(`${ROOT}/index/${id}`, entry);
  } catch {
    /* offline or refused: this one just isn't shared */
  }
}

/** How far from the rating a real ghost may be (in levels at round 10). */
const NEAR = 6;

/**
 * A ghost for this rating: a real player's near it, chosen at random from the
 * closest few, or a CPU one made here when there are none (or offline).
 */
export async function findGhost(rating: number, skip?: string): Promise<Ghost> {
  try {
    const index = (await readAt<Record<string, GhostEntry>>(`${ROOT}/index`)) ?? {};
    const me = owner();
    const near = Object.entries(index)
      .filter(([id, g]) => g && g.o !== me && id !== skip && Math.abs(g.r - rating) <= NEAR)
      .sort((a, b) => Math.abs(a[1].r - rating) - Math.abs(b[1].r - rating))
      .slice(0, 6);
    // With only one or two players near, mix in CPU ones so it isn't the same ghost every time.
    if (near.length > 0 && (near.length >= 3 || Math.random() < 0.6)) {
      const [id, g] = near[Math.floor(Math.random() * near.length)];
      const data = await readAt<{ c: string }>(`${ROOT}/data/${id}`);
      const rounds = data?.c ? (JSON.parse(data.c) as Commit[]) : [];
      if (rounds.length >= MIN_ROUNDS) return { id, name: g.n || "Guest", power: g.r, rounds };
    }
  } catch {
    /* offline: a CPU ghost */
  }
  return cpuGhost(rating);
}
