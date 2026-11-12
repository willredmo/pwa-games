// An online duel's room, as seen from one match (Game): staying present, the
// opponent's commit for this round, their connection, whether they left, and
// the rematch handshake. See "Online duel" in the app's CLAUDE.md.

import { useEffect, useRef, useState, type MutableRefObject } from "react";
import type { Board } from "../../engine/types";
import { sfx } from "../../game/sound";
import {
  matchOf,
  otherPlayer,
  setWriteErrorHandler,
  startRematch,
  stayPresent,
  watchMatch,
  watchRematch,
  watchRoom,
  type Commit,
  type Player,
  type Session,
} from "../../online/room";

export interface OnlineRoomHooks {
  /** Our row as committed this round, held until the opponent's arrives (Game sets it). */
  pendingCommit: MutableRefObject<Board | null>;
  /** The round we're on: a commit only counts for it. */
  roundRef: MutableRefObject<number>;
  /** Both rows are in: build the round and play it. */
  resolve: (mine: Board, theirs: Commit) => void;
  /** Both players asked for a rematch and the room moved on to match `match`. */
  onRematch?: (match: number) => void;
}

export function useOnlineRoom(online: Session | undefined, { pendingCommit, roundRef, resolve, onRematch }: OnlineRoomHooks) {
  /** The opponent's connection, for the waiting screen. */
  const [oppPresent, setOppPresent] = useState(true);
  /** Set when the opponent leaves for good — the match can't continue. */
  const [oppLeft, setOppLeft] = useState(false);

  const resolveRef = useRef(resolve);
  resolveRef.current = resolve;

  useEffect(() => (online ? stayPresent(online) : undefined), [online]);

  // A write that the server refuses means the room is gone (host closed it, or
  // it was cleaned up). Nothing can be committed after that, so say so rather
  // than leaving the player waiting on an opponent who can never arrive.
  useEffect(() => {
    if (!online) return;
    setWriteErrorHandler(() => setOppLeft(true));
    return () => setWriteErrorHandler(null);
  }, [online]);

  /**
   * Watch the room for the opponent's commit. Subscribed once per session, so
   * everything inside reads refs: re-subscribing each round would drop and
   * re-add the listener at exactly the moment the commit is due.
   *
   * A commit only counts for the round both sides are on. Each side overwrites
   * its own slot every round, so a stale commit is simply one whose `round`
   * hasn't caught up — no clearing between rounds, and nothing to race.
   */
  useEffect(() => {
    if (!online) return;
    const them = otherPlayer(online.me);
    const offCommits = watchRoom<Partial<Record<Player, Commit>>>(online, "commits", (c) => {
      const theirs = c?.[them];
      const mine = pendingCommit.current;
      if (!theirs || !mine || theirs.round !== roundRef.current) return;
      pendingCommit.current = null;
      resolveRef.current(mine, theirs);
    });
    const offPresence = watchRoom<boolean>(online, `presence/${them}`, (v) => setOppPresent(v === true));
    const offLeft = watchRoom<Player>(online, "left", (v) => {
      if (v && v !== online.me) setOppLeft(true);
    });
    return () => {
      offCommits();
      offPresence();
      offLeft();
    };
  }, [online]);

  // Rematch: both players must ask (see room.ts). Each device starts the next match the
  // moment it sees both requests; the room's `match` rising is what remounts
  // Game, on both devices, whichever one's transaction won.

  const [rematchAsks, setRematchAsks] = useState<Partial<Record<Player, number>>>({});
  const onRematchRef = useRef(onRematch);
  onRematchRef.current = onRematch;
  useEffect(() => {
    if (!online) return;
    const mine = matchOf(online);
    const offAsks = watchRematch(online, setRematchAsks);
    const offMatch = watchMatch(online, (m) => {
      if (m > mine) onRematchRef.current?.(m);
    });
    return () => {
      offAsks();
      offMatch();
    };
  }, [online]);
  const iAskedRematch = !!online && rematchAsks[online.me] === matchOf(online);
  const theyAskedRematch = !!online && rematchAsks[otherPlayer(online.me)] === matchOf(online);
  useEffect(() => {
    if (online && iAskedRematch && theyAskedRematch && !oppLeft) startRematch(online);
  }, [online, iAskedRematch, theyAskedRematch, oppLeft]);
  // A soft ping when the opponent asks, so a player reading the stats notices.
  const theyAskedBefore = useRef(false);
  useEffect(() => {
    if (theyAskedRematch && !theyAskedBefore.current && !iAskedRematch) sfx("emote");
    theyAskedBefore.current = theyAskedRematch;
  }, [theyAskedRematch, iAskedRematch]);

  return { oppPresent, oppLeft, iAskedRematch, theyAskedRematch };
}
