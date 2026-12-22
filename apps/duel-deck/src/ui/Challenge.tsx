import { useMemo, useState } from "react";
import { getAugment, rarityOf } from "../game/augments";
import {
  CH_PICKS,
  LEVEL_LABEL,
  PAST_DAYS,
  type ChallengeEnd,
  dailyChallenge,
  dayKey,
  difficultyOf,
  foeOf,
  loadFight,
  loadResults,
  pastDays,
} from "../game/challenge";
import { getCommander } from "../game/commanders";
import { unitAt } from "../game/gauntlet";
import { ENEMY } from "../game/match";
import { UNITS } from "../engine/units";
import { UnitPortrait } from "./UnitPortrait";

// The daily challenge screen: a calendar of the playable days (the last
// PAST_DAYS, today included), each marked with its difficulty and a ✓ once
// beaten on this device, then the chosen day's opponent, your units, and the
// day's upgrades to choose from before Fight. A fight is a saved match that
// Game plays like a Gauntlet fight (game/challenge.ts has the rules); App comes
// back here with how it went.

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

const monthOf = (day: string) => day.slice(0, 7);

function longDate(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
}

/** The month's days as calendar weeks (Monday first), null for padding. */
function weeksOf(month: string): (string | null)[][] {
  const [y, m] = month.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7;
  const cells: (string | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`),
  ];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}

export interface ChallengeScreenProps {
  day: string;
  /** How the fight just played went, to show as the screen comes back. */
  last?: ChallengeEnd;
  onDay: (day: string) => void;
  /** Fight the day: a new fight holding `picks`, or the one left part-way. */
  onPlay: (day: string, picks: string[]) => void;
  onClose: () => void;
}

export function ChallengeScreen({ day, last, onDay, onPlay, onClose }: ChallengeScreenProps) {
  const today = dayKey();
  const playable = useMemo(() => new Set(pastDays(today, PAST_DAYS)), [today]);
  const months = useMemo(() => [...new Set([...playable].map(monthOf))].sort(), [playable]);
  const [month, setMonth] = useState(() => monthOf(day));
  const results = useMemo(loadResults, [day, last]);
  const won = [...playable].filter((d) => results[d]?.wonAt).length;
  const at = months.indexOf(month);

  return (
    <div className="overlay overlay--feedback" onClick={onClose}>
      <div className="panel challenge" role="dialog" aria-labelledby="challenge-title" onClick={(e) => e.stopPropagation()}>
        <div className="panel__head">
          <h2 id="challenge-title">📅 Daily challenge</h2>
          <button className="close-btn" onClick={onClose} aria-label="Close" autoFocus>
            ✕
          </button>
        </div>
        <p className="panel__hint">
          A new fight every day, the same for everyone: one opponent, round after round until one of you runs out of
          health, with the day's units and upgrades. {won > 0 && <b>{won} won.</b>}
        </p>

        <div className="cal">
          <div className="cal__head">
            <button className="cal__nav" onClick={() => setMonth(months[at - 1])} disabled={at <= 0} aria-label="Previous month">
              ‹
            </button>
            <span className="cal__month">
              {new Date(`${month}-15T12:00:00Z`).toLocaleDateString(undefined, { month: "long", year: "numeric", timeZone: "UTC" })}
            </span>
            <button className="cal__nav" onClick={() => setMonth(months[at + 1])} disabled={at >= months.length - 1} aria-label="Next month">
              ›
            </button>
          </div>
          <div className="cal__grid" role="grid">
            {WEEKDAYS.map((w, i) => (
              <span key={i} className="cal__wd" aria-hidden="true">
                {w}
              </span>
            ))}
            {weeksOf(month)
              .flat()
              .map((d, i) => {
                if (!d) return <span key={i} />;
                const open = playable.has(d);
                const done = !!results[d]?.wonAt;
                const tried = !!results[d] && !done;
                const level = open ? difficultyOf(d) : null;
                return (
                  <button
                    key={d}
                    className={
                      `cal__day${open ? ` cal__day--${level}` : ""}${done ? " cal__day--done" : ""}` +
                      `${tried ? " cal__day--tried" : ""}${d === day ? " cal__day--on" : ""}${d === today ? " cal__day--today" : ""}`
                    }
                    disabled={!open}
                    aria-pressed={d === day}
                    aria-label={`${longDate(d)}${open ? `, ${LEVEL_LABEL[level!]}` : ""}${done ? ", won" : tried ? ", tried" : ""}`}
                    onClick={() => onDay(d)}
                  >
                    <span className="cal__num">{Number(d.slice(8))}</span>
                    <span className="cal__mark" aria-hidden="true">
                      {done ? "✓" : open ? "•" : ""}
                    </span>
                  </button>
                );
              })}
          </div>
          <p className="cal__legend">
            <span className="cal__key cal__key--easy">• Easy</span>
            <span className="cal__key cal__key--medium">• Medium</span>
            <span className="cal__key cal__key--hard">• Hard</span>
            <span className="cal__key cal__key--done">✓ Won</span>
          </p>
        </div>

        <DayPanel key={day} day={day} today={today} last={last} onPlay={onPlay} />
      </div>
    </div>
  );
}

/** How a day has gone on this device, in a few words. */
function statusOf(r: ReturnType<typeof loadResults>[string] | undefined): string {
  if (!r) return "Not tried yet";
  const fights = `${r.tries} ${r.tries === 1 ? "fight" : "fights"}`;
  if (r.best) return `✓ Best: ♥${r.best.hp} left in ${r.best.rounds} rounds · ${fights}`;
  if (r.wonAt) return `✓ Won · ${fights}`;
  return r.closest !== undefined ? `${fights} · closest: its ♥${r.closest} left` : fights;
}

/** The chosen day: the opponent, your units, the upgrades to choose, and Fight. */
function DayPanel({ day, today, last, onPlay }: { day: string; today: string; last?: ChallengeEnd; onPlay: (day: string, picks: string[]) => void }) {
  // About a millisecond: no need to defer it past the first paint any more.
  const ch = useMemo(() => dailyChallenge(day), [day]);
  const foe = foeOf(ch);
  const result = loadResults()[day];
  const fight = loadFight();
  const resuming = fight?.day === day ? fight : null;
  const [picks, setPicks] = useState<string[]>(() => resuming?.picks ?? result?.picks?.filter((id) => ch.upgrades.includes(id)) ?? []);
  const toggle = (id: string) =>
    setPicks((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < CH_PICKS ? [...p, id] : [...p.slice(1), id]));
  const ready = !!resuming || picks.length === Math.min(CH_PICKS, ch.upgrades.length);
  const row = useMemo(() => ch.row.map((u) => unitAt(u.key, u.level, ENEMY)), [ch]);
  const commander = ch.commander ? getCommander(foe.commander) : undefined;
  const isBest = last?.won && result?.best && result.best.hp === Math.max(0, last.hp) && result.best.rounds === last.rounds;

  return (
    <div className="challenge__pick">
      <div className="challenge__day">
        <strong>{dayTitle(day, today)}</strong>
        <span className={`challenge__level challenge__level--${ch.difficulty}`}>{LEVEL_LABEL[ch.difficulty]}</span>
        <span className={`challenge__status${result?.wonAt ? " challenge__status--done" : ""}`}>{statusOf(result)}</span>
      </div>
      {last && (
        <p className={`challenge__last challenge__last--${last.won ? "won" : "lost"}`} role="status">
          {last.won
            ? `🏆 ${foe.name} beaten with ♥${Math.max(0, last.hp)} left, in ${last.rounds} rounds.${isBest && (result?.tries ?? 0) > 1 ? " A new best!" : ""}`
            : `💥 Beaten by ${foe.name} in round ${last.rounds}. It had ♥${Math.max(0, last.foeHp)} left.`}
        </p>
      )}

      <div className="challenge__foe-card">
        <span className="challenge__foe-icon" aria-hidden="true">{foe.icon}</span>
        <span className="challenge__foe-text">
          <strong>{foe.name}</strong>
          <small>{foe.blurb}{commander ? ` With its ${commander.icon} ${commander.name}.` : ""}</small>
        </span>
        <span className="challenge__hp" aria-label={`Its health ${ch.foeHp}, yours ${ch.hp}`}>
          <span className="stat--hp">♥{ch.foeHp}</span>
          <small>you ♥{ch.hp}</small>
        </span>
      </div>
      {/* Stats written out, not in a tooltip: a phone has no hover. */}
      <div className="challenge__enemy" aria-label="Its starting row, front first">
        {row.map((u) => (
          <span key={u.id} className="challenge__foe" aria-label={`${u.name} level ${u.merges + 1}: attack ${u.atk}, health ${u.maxHp}`}>
            <UnitPortrait unitKey={u.key} side="enemy" size={30} merges={u.merges} />
            <small>Lv{u.merges + 1}</small>
            <small className="challenge__foe-stats">
              <span className="stat--atk">⚔{u.baseAtk}</span> <span className="stat--hp">♥{u.baseMaxHp}</span>
            </small>
          </span>
        ))}
        {ch.foeUpgrades.map((id) => {
          const a = getAugment(id);
          return a ? (
            <span key={id} className={`result-upgrade result-upgrade--${rarityOf(a)}`}>
              {a.icon} {a.name}
            </span>
          ) : null;
        })}
      </div>

      <span className="match-settings__label">Your cards: only these {ch.units.length} are dealt</span>
      <div className="challenge__units">
        {ch.units.map((k) => (
          <span key={k} className="challenge__unit" title={UNITS[k].name}>
            <UnitPortrait unitKey={k} side="player" size={30} />
            <small>{UNITS[k].name}</small>
          </span>
        ))}
      </div>

      <span className="match-settings__label">
        {resuming ? "Your upgrades for this fight" : `Choose ${CH_PICKS} upgrades: you hold them all fight`}
      </span>
      <div className="run-options" role="group" aria-label="Upgrades">
        {ch.upgrades.map((id) => {
          const a = getAugment(id);
          if (!a) return null;
          const on = picks.includes(id);
          return (
            <button
              key={id}
              className={`run-option run-option--wide${on ? " run-option--on" : ""}`}
              aria-pressed={on}
              disabled={!!resuming && !on}
              onClick={() => !resuming && toggle(id)}
            >
              <span className="run-option__icon" aria-hidden="true">{on ? "✓" : a.icon}</span>
              <span>
                <strong className={`run-rarity--${rarityOf(a)}`}>{a.name}</strong>
                <small>{a.description}</small>
              </span>
            </button>
          );
        })}
      </div>

      {fight && !resuming && <p className="run-note">Starting this drops your unfinished fight ({dayTitle(fight.day, today)}).</p>}
      <button className="primary-btn challenge__play run-go" onClick={() => onPlay(day, picks)} disabled={!ready}>
        {resuming
          ? `▶ Continue · round ${resuming.match.round}`
          : ready
            ? `⚔ Fight ${foe.name}`
            : `Choose ${CH_PICKS - picks.length} more upgrade${CH_PICKS - picks.length === 1 ? "" : "s"}`}
      </button>
    </div>
  );
}

/** "Today", "Yesterday" or the date. */
function dayTitle(day: string, today: string): string {
  if (day === today) return "Today";
  if (day === pastDays(today, 2)[1]) return "Yesterday";
  return longDate(day);
}
