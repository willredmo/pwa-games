import { useCallback, useEffect, useRef } from "react";

/**
 * `setTimeout` that's cleared when the component unmounts, for one-off
 * effects (a sound just after a blow, a delayed burst) that mustn't fire into
 * a match the player has already left. Returns a stable `later(fn, ms)`.
 */
export function useTimeouts(): (fn: () => void, ms: number) => void {
  const ids = useRef(new Set<number>());
  useEffect(() => {
    const live = ids.current;
    return () => {
      live.forEach((id) => window.clearTimeout(id));
      live.clear();
    };
  }, []);
  return useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      ids.current.delete(id);
      fn();
    }, ms);
    ids.current.add(id);
  }, []);
}
