import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Side } from "../engine/types";
import { prefersReducedMotion } from "../board/anim";

// Player HP pool bar: eased fill, lingering ghost chunk, hit flash, counting number.
export interface HpBarProps {
  side: Side;
  label: string;
  hp: number;
  max: number;
  /** Blown up (the win's slow-motion blast): the bar and number vanish in the flash. */
  blown?: boolean;
  /** Health just lost to a round: that piece of the bar cracks off and falls. `n` tells one loss from the next. */
  loss?: HpLoss | null;
  /** Blows are landing one after another: what they've taken stays marked in red until the piece breaks off. */
  biting?: boolean;
}

export interface HpLoss {
  n: number;
  amount: number;
  /** How long it plays (it follows the battle speed). */
  ms: number;
}

/** The pieces the lost part breaks into: how far each drifts sideways, how far it turns, and how late it goes. */
const SHARDS = [
  { x: -7, turn: -38, wait: 0.05 },
  { x: 5, turn: 26, wait: 0 },
  { x: -3, turn: -18, wait: 0.09 },
  { x: 10, turn: 44, wait: 0.03 },
];

/** How long regained health shows in green (App.css's hp-gain matches). */
const GAIN_MS = 1500;

export function HpBar({ side, label, hp, max, blown, loss, biting }: HpBarProps) {
  const target = Math.max(0, hp);
  const pct = Math.max(0, Math.min(100, (target / max) * 100));
  const [shown, setShown] = useState(target);
  const [ghostPct, setGhostPct] = useState(pct);
  const [hitKey, setHitKey] = useState(0);
  /** Health just gained: that part of the bar is green for a moment, with the amount. */
  const [gain, setGain] = useState<{ n: number; from: number; amount: number } | null>(null);
  const prev = useRef(target);
  const shownRef = useRef(target);

  // Count the number toward the target.
  useEffect(() => {
    const from = shownRef.current;
    if (from === target) return;
    if (prefersReducedMotion()) {
      shownRef.current = target;
      setShown(target);
      return;
    }
    const dur = 500;
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      const v = Math.round(from + (target - from) * (1 - (1 - k) ** 3));
      shownRef.current = v;
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  // Ghost chunk: lingers, then drains. Heals snap it up immediately.
  useEffect(() => {
    if (target < prev.current) {
      setHitKey((k) => k + 1);
      setGain(null);
      prev.current = target;
      if (biting) return;
      const id = window.setTimeout(() => setGhostPct(pct), 400);
      return () => window.clearTimeout(id);
    }
    if (target > prev.current) {
      const from = prev.current;
      setGain((g) => ({ n: (g?.n ?? 0) + 1, from: Math.min(100, (from / max) * 100), amount: target - from }));
    }
    prev.current = target;
    if (!biting) setGhostPct(pct);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, pct, biting]);

  useEffect(() => {
    if (!gain) return;
    const id = window.setTimeout(() => setGain(null), GAIN_MS);
    return () => window.clearTimeout(id);
  }, [gain]);

  // The lost piece, from where the health ends now to where it ended before.
  const lost = loss ? Math.min(100 - pct, (loss.amount / max) * 100) : 0;
  const edge = side === "player" ? "left" : "right";
  const low = pct < 30 && target > 0;
  return (
    <div className={`hpbar hpbar--${side}${low ? " hpbar--low" : ""}${blown ? " hpbar--blown" : ""}${loss ? " hpbar--loss" : ""}${biting ? " hpbar--biting" : ""}`} style={loss ? ({ "--loss-t": `${loss.ms}ms` } as CSSProperties) : undefined}>
      <span className="hpbar__label">{label}</span>
      <div key={hitKey} className={`hpbar__track${hitKey > 0 ? " hpbar__track--hit" : ""}`}>
        <div className="hpbar__ghost" style={{ transform: `scaleX(${ghostPct / 100})` }} />
        <div className={`hpbar__fill hpbar__fill--${side}`} style={{ transform: `scaleX(${pct / 100})` }} />
        {gain && <div key={gain.n} className="hpbar__gain" style={{ [edge]: `${gain.from}%`, width: `${Math.max(0, pct - gain.from)}%` }} />}
      </div>
      {gain && (
        <div key={`gain${gain.n}`} className="hpbar__break">
          <b className="hpbar__lost hpbar__gained" role="status" style={{ [edge]: `${Math.max(12, Math.min(84, (gain.from + pct) / 2))}%` }}>
            +{gain.amount}
          </b>
        </div>
      )}
      {loss && (
        <div key={loss.n} className="hpbar__break">
          <div className="hpbar__piece" style={{ [edge]: `${pct}%`, width: `${lost}%` }}>
            {SHARDS.map((s, i) => (
              <i key={i} style={{ "--x": `${s.x}px`, "--turn": `${s.turn}deg`, "--wait": s.wait } as CSSProperties} />
            ))}
          </div>
          <b className="hpbar__lost" role="status" style={{ [edge]: `${Math.max(12, Math.min(84, pct + lost / 2))}%` }}>
            −{loss.amount}
          </b>
        </div>
      )}
      <span className="hpbar__hp">{shown}</span>
    </div>
  );
}
