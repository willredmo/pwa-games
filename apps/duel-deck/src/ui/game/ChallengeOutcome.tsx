import type { ChallengeResult } from "../../game/challenge";
import { levelOf } from "../../engine/units";
import { UnitPortrait } from "../UnitPortrait";
import "./challengeOutcome.css";

// A daily challenge try's result, over the board with the row put back as it
// was committed. Says how close it was (who's left standing, at what health)
// and offers the next move: Try again keeps the row and upgrades, so a retry
// is one change and Battle, not a rebuild (2026-11-12 review).

export interface ChOutcome {
  won: boolean;
  /** Both rows fell together. */
  draw: boolean;
  /** Enemy units still standing at the end. */
  foes: { id: string; key: string; name: string; hp: number; maxHp: number; merges: number }[];
  /** Your units still standing. */
  mine: number;
  /** The day's record after this try. */
  record: ChallengeResult;
}

export interface ChallengeOutcomeProps {
  outcome: ChOutcome;
  /** Close the card: the row and upgrades are still placed. */
  onRetry: () => void;
  onReplay: () => void;
  /** The day again from an empty row. */
  onRestart: () => void;
  onCalendar: () => void;
}

const tries = (n: number) => `${n} ${n === 1 ? "try" : "tries"}`;

export function ChallengeOutcome({ outcome, onRetry, onReplay, onRestart, onCalendar }: ChallengeOutcomeProps) {
  const { won, draw, foes, mine, record } = outcome;
  const firstWin = won && record.wonIn === record.tries;
  const title = won ? "🏆 Challenge complete!" : draw ? "💥 Both rows fell" : "💥 Not this time";
  const tally = won
    ? firstWin
      ? `Beaten in ${tries(record.tries)}`
      : `Beaten again · ${tries(record.tries)} in all`
    : `Try ${record.tries}${record.wonAt ? " · already beaten" : ""}`;
  const summary = won
    ? `${mine} of your units ${mine === 1 ? "is" : "are"} still standing.`
    : draw
      ? "Everyone fell in the same blow: one more hit would have won it."
      : `${foes.length} ${foes.length === 1 ? "enemy" : "enemies"} still standing${foes.length > 1 ? ", front first" : ""}:`;

  return (
    <div className="overlay" onClick={won ? onCalendar : onRetry} onKeyDown={(e) => e.key === "Escape" && (won ? onCalendar() : onRetry())}>
      <div
        className={`panel panel--center ch-outcome ch-outcome--${won ? "won" : "lost"}`}
        role="alertdialog"
        aria-labelledby="ch-outcome-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="ch-outcome-title">{title}</h2>
        <p className="ch-outcome__tally">{tally}</p>
        <p className="ch-outcome__summary">{summary}</p>
        {!won && foes.length > 0 && (
          <ul className="ch-outcome__foes">
            {foes.map((u) => (
              <li key={u.id} className="ch-outcome__foe">
                <UnitPortrait unitKey={u.key} side="enemy" size={30} merges={u.merges} />
                <span className="ch-outcome__name">
                  {u.name} <small>Lv{levelOf(u.merges)}</small>
                </span>
                <span className="ch-outcome__hp">
                  ♥{u.hp}
                  <small>/{u.maxHp}</small>
                </span>
              </li>
            ))}
          </ul>
        )}
        {!won && <p className="panel__hint">Your row and upgrades are kept: change something and Battle again.</p>}
        <div className="ch-outcome__actions">
          {won ? (
            <button className="primary-btn" onClick={onCalendar} autoFocus>
              📅 Calendar
            </button>
          ) : (
            <button className="primary-btn" onClick={onRetry} autoFocus>
              ↻ Try again
            </button>
          )}
          <div className="ch-outcome__more">
            <button className="ghost-btn" onClick={onReplay}>
              ▶ Watch again
            </button>
            {won ? (
              <button className="ghost-btn" onClick={onRetry}>
                Keep playing
              </button>
            ) : (
              <button className="ghost-btn" onClick={onRestart}>
                Start over
              </button>
            )}
            {!won && (
              <button className="ghost-btn" onClick={onCalendar}>
                📅
                <span className="ch-outcome__wide"> Calendar</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
