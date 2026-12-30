import { Coin, coins } from "./Coin";
import { useEffect, useRef, useState } from "react";
import "./overlays.css";
import { isKawaii, kawaiiName } from "../game/kawaii";
import type { AugmentDef, AugmentState } from "../game/augments";
import { unlockLevel } from "../game/progression";
import { useProgress, type XpAward } from "../online/progress";
import { XpResult } from "./Progress";
import { OFFERED_AUGMENTS as AUGMENTS, RALLY_CAP, RARITIES, RARITY_ODDS, getAugment, rarityOf, stacked, unitsAffectedBy, upgradeText, type Rarity } from "../game/augments";
import { ARCHETYPES, KNIGHT_LEVEL, MAX_LEVEL, SYNERGIES, SYNERGY_MIN, UNITS, UNIT_KEYS, levelOf } from "../engine/units";
import { SynergyMeter, type SynergyGoal } from "./game/SynergyMeter";
import { levelLabel, levelTier } from "../board/render";
import type { Unit } from "../engine/types";
import { AUGMENT_EVERY } from "../game/match";
import { getRelic } from "../game/relics";
import { COMMANDERS, commandersOn, getCommander } from "../game/commanders";
import { CommanderPortrait } from "./CommanderPortrait";
import { nowIsIdle, upgradeNow, type Live } from "../game/describe";
import { ECON, MAX_LUCK, luckCost, luckOf, oddsText, banCost, cardPrice, earnings, incomeCost, interestOf, levelCost, slotCost, healAmount, type Earned, type Econ, catchUpGap, upgradeGold, interestStep } from "../game/economy";
import { mvpOf, roundsPlayed, turningRound, type MatchStats, type UnitTally } from "../game/stats";
import { resultTip } from "../game/resultTip";
import { Icon } from "./icons";
import { prefersReducedMotion } from "../board/anim";
import { UNIT_LORE } from "../game/lore";
import { UnitPortrait } from "./UnitPortrait";
import { ResultBackdrop } from "./ResultBackdrop";
import type { Growth, TradeLine } from "../game/roundEnd";

// Overlays: the augment offer track, the match-over panel, and help.
// Presentational — match state is owned by App.

interface AugmentPanelProps {
  round: number;
  /** Replaces the round/rarity line and the rarity title (a daily challenge's choices mix rarities). */
  hint?: string;
  offers: AugmentDef[];
  /** Take an upgrade; a choose-a-unit one comes with the unit it lands on. */
  onPick: (id: string, unitId?: string) => void;
  /**
   * Showing the board through the panel. The panel stays mounted and in place
   * (just faded out), so the toggle button never moves under the pointer.
   */
  peeking: boolean;
  /** Toggle `peeking`. */
  onPeek: () => void;
  /** Rerolls left on each card, by position, and the action that spends one. */
  rerollsLeft: number[];
  onReroll: (index: number) => void;
  /** Your row, for choose-a-unit upgrades. */
  units: Unit[];
  /** Whether choose-a-unit upgrade `id` can land on `unit`. */
  canTarget: (id: string, unit: Unit) => boolean;
  /** A way out without taking a card (the daily challenge, back to its units). */
  onBack?: () => void;
  /** Just to read: the cards can't be taken or rerolled, and `onBack` closes it. */
  preview?: boolean;
  /** A bought upgrade (gold economy): close without taking one, and without paying. */
  onCancel?: () => void;
  /** No reroll buttons (a challenge's cards can't be rerolled). */
  hideRerolls?: boolean;
  /** Round events: their own title, and each card's tag (instead of an upgrade's category). */
  title?: string;
  tags?: Record<string, string>;
  /** Commanders: a portrait in place of the icon, and a line after the description (the power). */
  art?: Record<string, React.ReactNode>;
  extra?: Record<string, React.ReactNode>;
  /** The button before a card is tapped, or (`busy`) what's being waited for, when nothing can be taken yet. */
  prompt?: string;
  busy?: string;
  /** A round event: a parchment notice board with one note per line, so it never looks like an upgrade choice. */
  event?: boolean;
  /** Your side of the match: the cards then say what each upgrade would do now. */
  live?: Live;
  /** Round events: offers already gone, and who took each. */
  taken?: Record<string, string>;
}

/**
 * Taps on the upgrade cards are ignored this long after they're dealt (the
 * panel opening, or a reroll). The panel opens right as a battle ends, so a
 * tap meant for the board could otherwise land on a card still dealing in.
 */
const AUGMENT_ARM_MS = 600;

const RARITY_LABEL: Record<Rarity, string> = { silver: "Silver", gold: "Gold", prismatic: "Prismatic" };

/** Rarity chip; silvers get one too so the tiers read as a scale. */
function RarityTag({ rarity }: { rarity: Rarity }) {
  return <span className={`rarity rarity--${rarity}`}>{RARITY_LABEL[rarity]}</span>;
}

const CATEGORY_LABEL: Record<string, string> = {
  class: "Class",
  global: "Global",
  synergy: "Synergy",
  combat: "Combat",
  strategy: "Strategy",
};

/**
 * The upgrade choice, laid out like League's ARAM Mayhem: tall cards of one
 * rarity, each with its own reroll under it. Taking one is two steps (tap a
 * card, then "Take"), and a choose-a-unit upgrade adds a third: which unit.
 */
export function AugmentPanel({
  round,
  offers,
  onPick,
  peeking,
  onPeek,
  rerollsLeft,
  onReroll,
  units,
  canTarget,
  hint,
  onBack,
  onCancel,
  hideRerolls,
  preview,
  title,
  tags,
  prompt,
  busy,
  event,
  taken,
  live,
  art,
  extra,
}: AugmentPanelProps) {
  // Two steps, so one stray tap can't lock in an upgrade for the whole match:
  // tapping a card only selects it, and "Take" commits the selection.
  const [selected, setSelected] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  /** A choose-a-unit upgrade taken, waiting for its unit. */
  const [targeting, setTargeting] = useState<AugmentDef | null>(null);
  const [targetId, setTargetId] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const armedAt = useRef(0);
  // Re-arm whenever the cards change (opening, a reroll), and drop a selection
  // that was rerolled away.
  const offerKey = offers.map((a) => a.id).join();
  useEffect(() => {
    armedAt.current = performance.now() + AUGMENT_ARM_MS;
    setSelected((s) => (s && offers.some((a) => a.id === s) ? s : null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offerKey]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const select = (id: string) => {
    if (preview || busy || taken?.[id] || picked || peeking || performance.now() < armedAt.current) return;
    setSelected(id);
  };
  const selectedDef = busy || (selected && taken?.[selected]) ? undefined : offers.find((a) => a.id === selected);
  const choose = (id: string, unitId?: string) => {
    if (picked || peeking) return;
    if (prefersReducedMotion()) return onPick(id, unitId);
    setPicked(id);
    timer.current = window.setTimeout(() => onPick(id, unitId), 450);
  };
  const take = (def: AugmentDef) => {
    if (def.target) {
      setTargeting(def);
      setTargetId(null);
    } else choose(def.id);
  };
  // The cards' rarity (they share one; a pool that ran dry can mix them).
  const rarity = offers[0] ? rarityOf(offers[0]) : "silver";
  const targetUnit = units.find((u) => u.id === targetId);
  return (
    <div className={`overlay overlay--augment${peeking ? " overlay--peek" : ""}`}>
      <div className={`panel panel--wide aug-panel aug-panel--${rarity}${event ? " event-panel" : ""}${peeking ? " panel--peek" : ""}`}>
        {event && (
          <div className="event-panel__ribbon">
            <span>📜 Round event</span>
          </div>
        )}
        <div className="panel__head">
          <h2 className="aug-panel__title">
            {title ? (
              title
            ) : hint ? (
              preview ? "Today's upgrades" : "Choose an upgrade"
            ) : (
              <>
                <span className={`aug-panel__rarity aug-panel__rarity--${rarity}`}>{RARITY_LABEL[rarity]}</span> upgrade
              </>
            )}
          </h2>
          {/* Several upgrades scale off your board, so let the player check it. */}
          {!preview && (
            <button className="ghost-btn ghost-btn--sm peek-toggle" onClick={onPeek}>
              {peeking ? (title ? "← Back to choosing" : "← Back to upgrades") : "View board"}
            </button>
          )}
        </div>
        <div className="panel__hint">
          {coins(hint) ?? `Round ${round} · lasts this match only · both players draw ${RARITY_LABEL[rarity].toLowerCase()}`}
        </div>
        {targeting ? (
          <div className="aug-target">
            <div className="aug-target__head">
              <span className="aug-target__icon">{targeting.icon}</span>
              <span>
                <strong>{targeting.name}</strong>: choose the unit that {targeting.target?.verb}.
              </span>
            </div>
            <div className="aug-target__units">
              {units.map((u) => {
                const ok = canTarget(targeting.id, u);
                return (
                  <button
                    key={u.id}
                    className={`aug-unit${targetId === u.id ? " aug-unit--on" : ""}`}
                    disabled={!ok || !!picked || peeking}
                    onClick={() => setTargetId(u.id)}
                    aria-pressed={targetId === u.id}
                  >
                    <UnitPortrait unitKey={u.key} side="player" size={40} merges={u.merges} />
                    <span className="aug-unit__name">{UNITS[u.key]?.name ?? u.key}</span>
                    <span className="aug-unit__lv">
                      Lv {u.merges + 1} · ⚔{u.atk} ♥{u.maxHp}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="aug-target__actions">
              <button className="ghost-btn" onClick={() => setTargeting(null)} disabled={!!picked || peeking}>
                ← Other upgrades
              </button>
              <button
                className="primary-btn take-btn"
                disabled={!targetUnit || !!picked || peeking}
                onClick={() => targetUnit && choose(targeting.id, targetUnit.id)}
              >
                {targetUnit ? `${targeting.icon} ${UNITS[targetUnit.key]?.name ?? targetUnit.key}` : "Tap a unit"}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div
              className={`aug-cards${offers.length > 3 ? " aug-cards--many" : ""}${picked ? " aug-cards--picked" : ""}`}
              style={{ "--n": offers.length } as React.CSSProperties}
            >
              {offers.map((a, i) => (
                <div className="aug-col" key={`${i}:${a.id}`}>
                  <button
                    className={`aug-card aug-card--${rarityOf(a)}${
                      picked ? (picked === a.id ? " aug-card--chosen" : " aug-card--away") : ""
                    }${selected === a.id && !picked ? " aug-card--selected" : ""}${taken?.[a.id] ? " aug-card--taken" : ""}`}
                    style={{ "--i": i } as React.CSSProperties}
                    onClick={() => select(a.id)}
                    aria-pressed={selected === a.id}
                    aria-disabled={!!taken?.[a.id] || undefined}
                    tabIndex={peeking ? -1 : undefined}
                  >
                    <span className="aug-card__bg" aria-hidden="true" />
                    <span className="aug-card__inner">
                      <span className={art?.[a.id] ? "aug-card__art" : "aug-card__icon"} aria-hidden="true">
                        {art?.[a.id] ?? a.icon}
                      </span>
                      <span className="aug-card__name">{a.name}</span>
                      <span className="aug-card__tag">{taken?.[a.id] ?? tags?.[a.id] ?? (a.target ? "Choose a unit" : CATEGORY_LABEL[a.category])}</span>
                      {a.repeatable && !onBack && <span className="aug-card__again">🔁 Can pick again</span>}
                      <span className="aug-card__desc">{upgradeText(a, live?.startHp)}</span>
                      {extra?.[a.id]}
                      {live && <NowLine a={a} live={live} />}
                    </span>
                    {selected === a.id && !picked && (
                      <span className="aug-card__check" aria-hidden="true">
                        ✓
                      </span>
                    )}
                  </button>
                  {!onBack && !hideRerolls && (
                    <button
                      className="aug-reroll"
                      onClick={() => onReroll(i)}
                      disabled={(rerollsLeft[i] ?? 0) <= 0 || peeking || !!picked}
                      aria-label={`Reroll ${a.name}: ${rerollsLeft[i] ?? 0} left`}
                      title={(rerollsLeft[i] ?? 0) > 0 ? `Reroll this card (${rerollsLeft[i]} left)` : "No rerolls left"}
                    >
                      ↻
                      {(rerollsLeft[i] ?? 0) > 0 && <span className="aug-reroll__n">{rerollsLeft[i]}</span>}
                    </button>
                  )}
                </div>
              ))}
            </div>
            {!preview && (
              <button
                className="primary-btn primary-btn--wide take-btn"
                onClick={() => selectedDef && take(selectedDef)}
                disabled={!selectedDef || !!picked || peeking}
                tabIndex={peeking ? -1 : undefined}
              >
                {selectedDef ? (
                  <>
                    Take {selectedDef.icon} {selectedDef.name}
                  </>
                ) : (
                  (busy ?? prompt ?? "Tap an upgrade to choose it")
                )}
              </button>
            )}
            {onBack && (
              <button className="ghost-btn aug-back" onClick={onBack} disabled={!!picked || peeking} tabIndex={peeking ? -1 : undefined}>
                ← Back to your units
              </button>
            )}
            {onCancel && (
              <button className="ghost-btn aug-back" onClick={onCancel} disabled={!!picked || peeking} tabIndex={peeking ? -1 : undefined}>
                Cancel · keep your gold
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** What an upgrade does (or would do) for this side right now, when that isn't already said. */
export function NowLine({ a, live }: { a: AugmentDef; live: Live }) {
  const now = upgradeNow(a, live);
  return now ? <span className={`now-line ${nowIsIdle(now) ? "now-line--idle" : ""}`}>Now: {now}</span> : null;
}

function AugmentList({ ids, empty, live }: { ids: string[]; empty: string; live?: Live }) {
  const defs = stacked(ids).flatMap(([id, n]) => {
    const a = getAugment(id);
    return a ? [{ a, n }] : [];
  });
  if (defs.length === 0) return <p className="panel__hint">{empty}</p>;
  return (
    <div className="cards">
      {defs.map(({ a, n }, i) => (
        <div key={a.id} className="card-row card-row--static" style={{ "--i": i } as React.CSSProperties}>
          <span className="card-row__head">
            <span className="card-row__name">
              <span className="aura-icon">{a.icon}</span> {a.name}
              {n > 1 && <b className="upgrade-count"> ×{n}</b>}
            </span>
            <span className="tags">
              <RarityTag rarity={rarityOf(a)} />
              <span className={`tag tag--${a.category}`}>{CATEGORY_LABEL[a.category]}</span>
            </span>
          </span>
          <span className="card-row__desc">{upgradeText(a, live?.startHp)}</span>
          {live && <NowLine a={a} live={live} />}
        </div>
      ))}
    </div>
  );
}

const CATEGORY_ORDER = ["class", "global", "synergy", "combat", "strategy"];

/** Which unit types each augment affects; computed once, it never changes. */
const AFFECTS = new Map(AUGMENTS.map((a) => [a.id, unitsAffectedBy(a)]));
/** Touches every type, or none (strategy picks): not specific to any unit. */
const isGeneral = (id: string) => {
  const n = AFFECTS.get(id)?.length ?? 0;
  return n === 0 || n === UNIT_KEYS.length;
};

/** Every upgrade in the game, grouped by category, marked with who holds it. */
function AllAugments({ player, enemy }: { player: AugmentState; enemy: AugmentState }) {
  /** "all", "general", or a unit key: only upgrades specific to that unit. */
  const [filter, setFilter] = useState<string>("all");
  const shown = (id: string) =>
    filter === "all"
      ? true
      : filter === "general"
        ? isGeneral(id)
        : !isGeneral(id) && (AFFECTS.get(id) ?? []).includes(filter);
  const chips = ["all", ...UNIT_KEYS, "general"];
  const label = (c: string) => (c === "all" ? "All" : c === "general" ? "Any unit" : UNITS[c].name);
  return (
    <>
      <p className="panel__hint">
        Every upgrade that can be offered. Each can be taken once per match, except those marked 🔁 Can pick again.
      </p>
      <div className="unit-filter" role="group" aria-label="Filter by unit">
        {chips.map((c) => (
          <button
            key={c}
            className={`unit-chip${filter === c ? " unit-chip--on" : ""}`}
            aria-pressed={filter === c}
            onClick={() => setFilter(c)}
          >
            {label(c)}
          </button>
        ))}
      </div>
      {CATEGORY_ORDER.map((cat) => {
        const defs = AUGMENTS.filter((a) => a.category === cat && shown(a.id));
        if (defs.length === 0) return null;
        return (
          <section key={cat}>
            <h3>{CATEGORY_LABEL[cat]}</h3>
            <div className="cards">
              {defs.map((a, i) => {
                const mineN = player.active.filter((id) => id === a.id).length;
                const theirsN = enemy.active.filter((id) => id === a.id).length;
                const mine = mineN > 0;
                const theirs = theirsN > 0;
                return (
                  <div
                    key={a.id}
                    className={`card-row card-row--static card-row--${a.category}`}
                    style={{ "--i": i } as React.CSSProperties}
                  >
                    <span className="card-row__head">
                      <span className="card-row__name">
                        <span className="aura-icon">{a.icon}</span> {a.name}
                      </span>
                      <span className="owned-tags">
                        <RarityTag rarity={rarityOf(a)} />
                        {a.repeatable && (
                          <span className="tag tag--stacks" title="Can be selected more than once in a match; each copy adds again">
                            🔁 Can pick again
                          </span>
                        )}
                        {mine && <span className="owned owned--you">You{mineN > 1 ? ` ×${mineN}` : ""}</span>}
                        {theirs && <span className="owned owned--enemy">Enemy{theirsN > 1 ? ` ×${theirsN}` : ""}</span>}
                      </span>
                    </span>
                    <span className="card-row__desc">{a.description}</span>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}

interface AugmentsViewProps {
  player: AugmentState;
  enemy: AugmentState;
  /** Each side as it stands, for what its upgrades are doing now. */
  live?: { player: Live; enemy: Live };
  onClose: () => void;
}

/** Side-by-side view of both players' active upgrades. */
export function AugmentsView({ player, enemy, live, onClose }: AugmentsViewProps) {
  const [tab, setTab] = useState<"you" | "enemy" | "all">("you");
  const current = tab === "enemy" ? enemy : player;
  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel panel--wide panel--scroll" onClick={(e) => e.stopPropagation()}>
        <div className="panel__head panel__head--sticky">
          <div className="tabs">
            <button
              className={`tab${tab === "you" ? " tab--on" : ""}`}
              onClick={() => setTab("you")}
            >
              You ({player.active.length})
            </button>
            <button
              className={`tab${tab === "enemy" ? " tab--on" : ""}`}
              onClick={() => setTab("enemy")}
            >
              Enemy ({enemy.active.length})
            </button>
            <button
              className={`tab${tab === "all" ? " tab--on" : ""}`}
              onClick={() => setTab("all")}
            >
              All ({AUGMENTS.length})
            </button>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>

        {tab !== "all" && <CommanderCard id={current.commander} foe={tab === "enemy"} power={current.powerOn ? "on this round" : undefined} />}
        {tab !== "all" && current.relics?.map(getRelic).map((r) => r && (
          <div key={r.id} className="relic-card">
            <span className="relic-card__icon" aria-hidden="true">{r.icon}</span>
            <span><strong>{r.name}</strong> <small>Relic</small><span className="relic-card__text">{r.description}</span></span>
          </div>
        ))}
        {tab === "all" ? (
          <AllAugments player={player} enemy={enemy} />
        ) : (
        <AugmentList
          ids={current.active}
          live={tab === "enemy" ? live?.enemy : live?.player}
          empty={
            tab === "you"
              ? "No upgrades yet. You're offered one every 3rd round."
              : "The enemy has no upgrades yet."
          }
        />
        )}

        {tab !== "all" && (current.momentum > 0 || current.rally > 0) && (
          <>
            <h3>Stacks</h3>
            {/* Mirrors the effect fns in game/augments.ts (1 per 3 wins; 1 per 4 deaths, capped). */}
            <ul className="rules">
              {current.momentum > 0 && (
                <li>
                  Momentum: {current.momentum} rounds won → +{Math.floor(current.momentum / 3)} attack
                </li>
              )}
              {current.rally > 0 && (
                <li>
                  Berserker's rally: {current.rally} Berserkers fallen → +{Math.min(RALLY_CAP, Math.floor(current.rally / 4))} attack
                </li>
              )}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

interface ResultPanelProps {
  /** Pass and play: the winner's name and the loser's; the panel is then the winner's. */
  seats?: [string, string];
  winner: "player" | "enemy";
  round: number;
  stats: MatchStats;
  /** Both pools at the end. */
  hp: { player: number; enemy: number };
  /** What both pools started at. */
  startHp: number;
  /** What the enemy's started at, when it differs (the Gauntlet, the daily fight). */
  foeStartHp?: number;
  /** The enemy's name, as in the header. */
  foeName?: string;
  /** Your upgrades, in pick order. */
  upgrades: string[];
  /** Your commander, if any. */
  commander?: string;
  /** Who it was against, e.g. "Normal AI" or "online duel". */
  opponent: string;
  onNewMatch: () => void;
  /** The New match button's label (online it leaves the duel). */
  newMatchLabel?: string;
  /** Watch the final fight again (absent when there's none to show). */
  onReplay?: () => void;
  /** Online only: the rematch handshake (both players must ask). */
  rematch?: RematchState;
  /** A CPU match: start a fresh one with the same opponent and rules. */
  onPlayAgain?: () => void;
  /** Report a bug or suggest a feature. */
  onFeedback?: () => void;
  /** The match's level cap, for the level chips. */
  levelCap?: number;
  /** Progression XP this match earned (none for the tutorial). */
  xp?: XpAward;
  /** Open the progression track. */
  onProgress?: () => void;
}

export interface RematchState {
  /** This player has asked for a rematch. */
  asked: boolean;
  /** The opponent has asked for one. */
  offered: boolean;
  /** Why a rematch can't happen (the opponent left), if it can't. */
  unavailable?: string;
  /** The opponent is disconnected right now (they may come back). */
  away: boolean;
  onAsk: () => void;
  onCancel: () => void;
}

/** The rematch line on an online result screen: ask, accept, wait or take it back. */
function RematchBlock({ r }: { r: RematchState }) {
  if (r.unavailable) return <p className="result-rematch result-rematch--off">{r.unavailable}</p>;
  if (r.asked && r.offered) {
    return (
      <p className="result-rematch result-rematch--go" role="status">
        <span className="lobby__spinner" aria-hidden="true" /> Both ready — starting the rematch…
      </p>
    );
  }
  if (r.asked) {
    return (
      <div className="result-rematch" role="status">
        <span>
          <span className="lobby__spinner" aria-hidden="true" />{" "}
          {r.away ? "Rematch asked — your opponent is offline right now…" : "Rematch asked — waiting for your opponent to accept…"}
        </span>
        <button className="ghost-btn ghost-btn--sm" onClick={r.onCancel}>Take it back</button>
      </div>
    );
  }
  if (r.offered) {
    return (
      <div className="result-rematch result-rematch--offer" role="status">
        <span>🔁 Your opponent wants a rematch!</span>
        <button className="primary-btn" onClick={r.onAsk} autoFocus>
          Accept<span className="hud__long"> rematch</span>
        </button>
      </div>
    );
  }
  return (
    <div className="result-rematch result-rematch--ask">
      <button className="primary-btn" onClick={r.onAsk}>🔁 Rematch</button>
      <small>{r.away ? "Your opponent is offline right now." : "Starts when your opponent accepts too. Same settings."}</small>
    </div>
  );
}

/** Count a number up from 0 once, eased; instant under reduced motion. */
function useCountUp(target: number, delay: number): number {
  const [v, setV] = useState(() => (prefersReducedMotion() ? target : 0));
  useEffect(() => {
    if (prefersReducedMotion()) {
      setV(target);
      return;
    }
    let raf = 0;
    const t0 = performance.now() + delay;
    const dur = 900;
    const step = (now: number) => {
      const k = Math.max(0, Math.min(1, (now - t0) / dur));
      setV(Math.round(target * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, delay]);
  return v;
}

function Stat({ label, value, i, suffix = "", sub }: { label: string; value: number; i: number; suffix?: string; sub?: string }) {
  const n = useCountUp(value, 500 + i * 90);
  return (
    <div className="result-stat" style={{ "--i": i } as React.CSSProperties}>
      <span className="result-stat__value">
        {n}
        {suffix}
      </span>
      <span className="result-stat__label">{label}</span>
      {sub && <span className="result-stat__sub">{sub}</span>}
    </div>
  );
}

/** Shared with the title screen, which offers the same choice. */
export const DIFFICULTY_INFO: Record<string, { icon: string; blurb: string }> = {
  easy: { icon: "🌱", blurb: "Picks cards at random and never arranges its row. Good for learning the units." },
  normal: { icon: "⚔️", blurb: "Builds sensibly: fills its row, merges, and takes upgrades that suit it." },
  hard: { icon: "🔥", blurb: "Fights out every pick, row order and upgrade against your row before choosing, and builds toward maxed units." },
};

/**
 * Start screen: pick the opponent before round 1. Shown for a fresh match and
 * after New match; the choice is fixed for the match.
 */
export function DifficultyPanel<D extends string>({
  options,
  labels,
  current,
  onChoose,
}: {
  options: readonly D[];
  labels: Record<D, string>;
  /** Last match's choice, marked so a repeat pick is one tap. */
  current: D;
  onChoose: (d: D) => void;
}) {
  return (
    <div className="overlay overlay--full overlay--start">
      <div className="panel panel--center start-panel">
        <div className="start-panel__emblem" aria-hidden="true">⚔</div>
        <h2>Duel Deck</h2>
        <p className="start-panel__sub">Choose your opponent</p>
        <div className="start-panel__options">
          {options.map((d, i) => {
            const info = DIFFICULTY_INFO[d] ?? { icon: "🤖", blurb: "" };
            return (
              <button
                key={d}
                className={`start-option start-option--${d}${d === current ? " start-option--last" : ""}`}
                style={{ "--i": i } as React.CSSProperties}
                onClick={() => onChoose(d)}
              >
                <span className="start-option__icon" aria-hidden="true">{info.icon}</span>
                <span className="start-option__text">
                  <strong>
                    {labels[d]}
                    {d === current && <em>last pick</em>}
                  </strong>
                  <span>{info.blurb}</span>
                </span>
              </button>
            );
          })}
        </div>
        <p className="start-panel__note">Fixed for the match. Start a new match from ☰ to change it.</p>
      </div>
    </div>
  );
}

/** A level chip in the board's tier colours. */
function LevelChip({ merges, cap = MAX_LEVEL }: { merges: number; cap?: number }) {
  const lv = levelOf(merges);
  const tier = levelTier(lv, cap);
  return (
    <span className="result-mvp__level" style={{ background: tier.fill, color: tier.ink }}>
      {levelLabel(lv, cap)}
    </span>
  );
}

/**
 * Every unit that fought this match, per side: damage dealt and taken, kills,
 * falls. Units that left the row (merged into another, or replaced) stay
 * listed, faded, so the totals add up.
 */
function UnitLedger({ stats, winner, cap, round, seats }: { seats?: [string, string]; stats: MatchStats; winner: "player" | "enemy" | null; cap?: number; round?: boolean }) {
  const [tab, setTab] = useState<"player" | "enemy">("player");
  const total = roundsPlayed(stats);
  const bookFor = (s: "player" | "enemy") => (s === "player" ? stats.units : (stats.foes ?? {}));
  const rows = Object.entries(bookFor(tab)).sort(
    ([, a], [, b]) => b.damage - a.damage || (b.taken ?? 0) - (a.taken ?? 0),
  );
  const sum = (k: (t: UnitTally) => number) => rows.reduce((n, [, t]) => n + k(t), 0);
  // A gold column once either side's units have earned any (Trade units).
  const hasGold = [stats.units, stats.foes ?? {}].some((b) => Object.values(b).some((t) => (t.gold ?? 0) > 0));
  const kill = isKawaii() ? "💖" : "☠";
  return (
    <section className="ledger">
      <div className="ledger__tabs" role="tablist">
        {(["player", "enemy"] as const).map((s) => (
          <button
            key={s}
            role="tab"
            aria-selected={tab === s}
            className={`ledger__tab ledger__tab--${s}${tab === s ? " ledger__tab--on" : ""}`}
            onClick={() => setTab(s)}
          >
            {seats ? seats[s === "player" ? 0 : 1] : s === "player" ? "Your units" : "Enemy units"} ({Object.keys(bookFor(s)).length})
          </button>
        ))}
      </div>
      {rows.length === 0 ? (
        <p className="ledger__empty">No units recorded for this side.</p>
      ) : (
        <table className="ledger__table">
          <thead>
            <tr>
              <th className="ledger__unit">Unit</th>
              <th title="Damage dealt">⚔<span className="ledger__word"> Dealt</span></th>
              <th title="Damage taken">💢<span className="ledger__word"> Taken</span></th>
              <th title="Damage blocked by armour, shields and dodges">🛡<span className="ledger__word"> Blocked</span></th>
              <th title="Health restored (Mend, lifesteal)">✚<span className="ledger__word"> Healed</span></th>
              <th title="Kills">{kill}<span className="ledger__word"> Kills</span></th>
              <th title="Times it fell">↓<span className="ledger__word"> Fell</span></th>
              {hasGold && <th title="Gold earned (Trade units)"><Coin /><span className="ledger__word"> Gold</span></th>}
            </tr>
          </thead>
          <tbody>
            {rows.map(([id, t]) => {
              const gone = (t.last ?? total) < total;
              return (
                <tr key={id} className={gone ? "ledger__row--gone" : undefined} title={gone ? "Left the row (merged or replaced)" : undefined}>
                  <td className="ledger__unit">
                    {/* The winners dance, the losers mope. */}
                    <UnitPortrait unitKey={t.key} side={tab} size={30} merges={t.merges ?? 0} pose={!winner ? "idle" : tab === winner ? "dance" : "sad"} bleed={8} />
                    <span className="ledger__name">
                      <span>
                        {tab === "player" ? kawaiiName(t.key, t.name) : t.name} <LevelChip merges={t.merges ?? 0} cap={cap} />
                      </span>
                      {t.rounds && !round ? (
                        <small>
                          {t.rounds} round{t.rounds === 1 ? "" : "s"}
                          {gone ? " · left the row" : ""}
                        </small>
                      ) : null}
                    </span>
                  </td>
                  <td>{t.damage}</td>
                  <td>{t.taken ?? 0}</td>
                  <td>{t.blocked ?? 0}</td>
                  <td>{t.healing ?? 0}</td>
                  <td>{t.kills}</td>
                  <td>{t.falls ?? 0}</td>
                  {hasGold && <td>{t.gold ?? 0}</td>}
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <td className="ledger__unit">Total</td>
              <td>{sum((t) => t.damage)}</td>
              <td>{sum((t) => t.taken ?? 0)}</td>
              <td>{sum((t) => t.blocked ?? 0)}</td>
              <td>{sum((t) => t.healing ?? 0)}</td>
              <td>{sum((t) => t.kills)}</td>
              <td>{sum((t) => t.falls ?? 0)}</td>
              {hasGold && <td>{sum((t) => t.gold ?? 0)}</td>}
            </tr>
          </tfoot>
        </table>
      )}
      {/* What each column means (feedback x6h6azs1): phones show icons only. */}
      {rows.length > 0 && (
        <p className="ledger__key">
          ⚔ damage dealt · 💢 taken · 🛡 blocked (armour, shields, dodges) · ✚ healed · {kill} kills · ↓ times it fell
          {hasGold && <> · <Coin /> gold earned</>}
        </p>
      )}
    </section>
  );
}

/** Both sides' health after each round, with the round that turned the match marked. */
function HealthLines({ pools, start, won, names }: { pools: [number, number][]; start: [number, number]; won: boolean; names: [string, string] }) {
  const W = 320;
  const H = 92;
  const full: [number, number][] = [start, ...pools];
  const x = (i: number) => 6 + (i / (full.length - 1)) * (W - 12);
  const y = (s: 0 | 1, v: number) => H - 8 - Math.min(1, v / start[s]) * (H - 18);
  const line = (s: 0 | 1) => full.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(s, p[s]).toFixed(1)}`).join("");
  const turn = turningRound(pools, start, won);
  const side = won ? 0 : 1;
  const gained = turn ? full[turn.round - 1][won ? 1 : 0] - full[turn.round][won ? 1 : 0] : 0;
  const who = names[side];
  return (
    <figure className="result-lines">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Health after each round: ${names[0]} ended on ${full[full.length - 1][0]}, ${names[1]} on ${full[full.length - 1][1]}`}>
        <path d={`M6 ${H - 8}H${W - 6}`} stroke="#4a3d72" strokeWidth="1.5" />
        {turn && <path d={`M${x(turn.round)} 6V${H - 8}`} stroke="#ffc24a" strokeWidth="1.5" strokeDasharray="3 4" />}
        <path d={line(1)} fill="none" stroke="#ee6a5a" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        <path d={line(0)} fill="none" stroke="#5aa2ee" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        {turn && ([0, 1] as const).map((s) => <circle key={s} cx={x(turn.round)} cy={y(s, full[turn.round][s])} r="4.5" fill={s ? "#ee6a5a" : "#5aa2ee"} stroke="#2a2242" strokeWidth="2" />)}
      </svg>
      {turn && (
        <figcaption>
          <b>Round {turn.round} {turn.kind === "lead" ? "turned it" : "was the biggest"}.</b>{" "}
          {turn.kind === "lead" ? `${who} went ahead and stayed ahead.` : `${who} took ${gained}♥, the most in any round.`}
        </figcaption>
      )}
    </figure>
  );
}

export function ResultPanel({ seats, winner, round, stats, hp, startHp, foeStartHp = startHp, foeName, upgrades, commander, opponent, onNewMatch, newMatchLabel, onReplay, rematch, onPlayAgain, onFeedback, levelCap, xp, onProgress }: ResultPanelProps) {
  const won = winner === "player";
  const mvp = mvpOf(stats);
  const names: [string, string] = seats ?? ["You", foeName ?? "Enemy"];
  const tip = won || seats ? null : resultTip(stats, names[1]);
  return (
    <div className={`overlay overlay--result ${won ? "overlay--victory" : "overlay--defeat"}`}>
      <ResultBackdrop won={won} />
      <div className={`panel panel--center panel--result ${won ? "panel--victory" : "panel--defeat"}`}>
        <h2>{seats ? `${seats[0]} wins!` : won ? "Victory" : "Defeat"}</h2>
        <p className="result-sub">
          Round {round} · {opponent}
        </p>

        <div className="result-hp">
          {([["player", names[0], hp.player, startHp], ["enemy", names[1], hp.enemy, foeStartHp]] as const).map(([side, name, left, start]) => (
            <div key={side} className={`result-hp__side result-hp__side--${side}`}>
              <span>{name}</span> <b>{Math.max(0, left)}</b>
              <div className="result-hp__track"><div className="result-hp__bar" style={{ transform: `scaleX(${Math.max(0, Math.min(1, left / start))})` }}><div className="result-hp__fill" /></div></div>
            </div>
          ))}
        </div>
        {(stats.pools?.length ?? 0) > 1 && <HealthLines pools={stats.pools!} start={[startHp, foeStartHp]} won={won} names={names} />}

        {mvp && (
          <div className="result-mvp">
            <UnitPortrait unitKey={mvp.key} side="player" size={84} merges={mvp.merges ?? 0} pose={won ? "dance" : "sad"} bleed={40} />
            <div>
              <span className="result-mvp__tag">Best unit</span>
              <strong>
                {kawaiiName(mvp.key, mvp.name)} <LevelChip merges={mvp.merges ?? 0} cap={levelCap} />
              </strong>
              <span>
                {mvp.damage} damage · {mvp.kills} kill{mvp.kills === 1 ? "" : "s"}
              </span>
            </div>
          </div>
        )}
        {tip && <p className="result-tip"><b>Next time:</b> {tip}</p>}

        {xp && <XpResult award={xp} onOpen={onProgress} />}

        <div className="result-stats">
          <Stat i={0} label="Rounds won" value={stats.won} sub={`${stats.lost} lost${stats.drawn ? `, ${stats.drawn} drawn` : ""}`} />
          <Stat i={1} label="Enemies beaten" value={stats.kills} sub={`${stats.losses} of yours fell`} />
          <Stat i={2} label="Biggest hit" value={stats.biggestHit?.amount ?? 0} sub={stats.biggestHit ? `by a ${stats.biggestHit.name}` : undefined} />
          <Stat i={3} label="Best streak" value={stats.bestStreak} sub="rounds in a row" />
        </div>

        <details className="result-more">
          <summary>Every unit and number</summary>
          <div className="result-stats">
            <Stat i={0} label="Damage to enemy health" value={stats.poolDealt} />
            <Stat i={0} label="Damage to your health" value={stats.poolTaken} sub={stats.healed > 0 ? `${stats.healed} healed` : undefined} />
            <Stat i={0} label="Unit damage" value={stats.unitDamage} sub={`${stats.unitDamageTaken} taken · ${stats.unitBlocked ?? 0} blocked`} />
            <Stat i={0} label="Abilities used" value={stats.abilities} sub={stats.unitHealing ? `${stats.unitHealing} healed` : undefined} />
          </div>
          <UnitLedger stats={stats} winner={winner} cap={levelCap} seats={seats} />
        {(upgrades.length > 0 || getCommander(commander)) && (
            <div className="result-upgrades">
              {getCommander(commander) && (
                <span className="result-upgrade result-upgrade--gold" title={getCommander(commander)!.description}>
                  {getCommander(commander)!.icon} {getCommander(commander)!.name}
                </span>
              )}
              {stacked(upgrades).map(([id, n], i) => {
                const def = getAugment(id);
                if (!def) return null;
                return (
                  <span key={id} className={`result-upgrade result-upgrade--${rarityOf(def)}`} style={{ "--i": i } as React.CSSProperties} title={`${def.name}: ${def.description}`}>
                    {def.icon} {def.name}
                    {n > 1 && ` ×${n}`}
                  </span>
                );
              })}
            </div>
          )}
        </details>

        {/* Pinned to the bottom of the screen while the stats scroll under
            it, so Rematch / New match never sit a phone-screen away. */}
        <div className="result-footer">
        {rematch && <RematchBlock r={rematch} />}

        <div className="result-actions">
          {onReplay && (
            <button className="ghost-btn" onClick={onReplay}>
              <Icon name="undo" /> Replay
            </button>
          )}
          <button className={rematch || onPlayAgain ? "ghost-btn" : "primary-btn"} onClick={onNewMatch}>{newMatchLabel ?? "New match"}</button>
          {onPlayAgain && (
            <button className="primary-btn" onClick={onPlayAgain}>Play again</button>
          )}
        </div>
        {onFeedback && (
          <button className="link-btn result-feedback" onClick={onFeedback}>🐞 Report a bug or suggest a feature</button>
        )}
        </div>
      </div>
    </div>
  );
}

type CodexTab = "units" | "upgrades" | "commanders";
const CLASS_ORDER = ["attack", "defense", "support", "trade"] as const;
const unitAnchor = (key: string) => `codex-unit-${key}`;
const augAnchor = (id: string) => `codex-aug-${id}`;
/** The upgrades built around a unit (not the ones that touch every unit). */
const upgradesFor = (key: string) => AUGMENTS.filter((a) => !isGeneral(a.id) && (AFFECTS.get(a.id) ?? []).includes(key));

/**
 * The codex: every unit (by class, with its ability, story and upgrades) and
 * every upgrade (with the units it's built around), cross-linked both ways.
 */
/** One commander: yours or the enemy's in the upgrades panel, all of them in the Codex. */
function CommanderCard({ id, tag, foe, power }: { id?: string; tag?: boolean; foe?: boolean; power?: string }) {
  const c = getCommander(id);
  if (!c) return null;
  return (
    <div className="commander-card">
      <CommanderPortrait id={c.id} icon={c.icon} foe={foe} size={46} className="commander-card__face" />
      <span>
        <strong>{c.name}</strong> <small>{tag ? c.tag : "Commander"}</small>
        <span className="commander-card__text">{c.description}</span>
        <span className="commander-card__text commander-card__power">
          <b>
            {c.power.icon} {c.power.name}
          </b>{" "}
          {c.power.description}
          {power ? <em> · {power}</em> : null}
        </span>
      </span>
    </div>
  );
}

export function CodexView({ onClose, initialTab = "units" }: { onClose: () => void; initialTab?: CodexTab }) {
  const [tab, setTab] = useState<CodexTab>(initialTab);
  /** The entry to scroll to and flash once the tab it lives on has rendered. */
  const [focus, setFocus] = useState<{ id: string; n: number } | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!focus) {
      scroller.current?.scrollTo({ top: 0 });
      return;
    }
    const el = document.getElementById(focus.id);
    if (!el) return;
    el.scrollIntoView({ block: "start", behavior: prefersReducedMotion() ? "auto" : "smooth" });
    el.classList.remove("codex-flash");
    void el.offsetWidth; // restart the flash when it's the same entry again
    el.classList.add("codex-flash");
  }, [focus, tab]);

  const go = (t: CodexTab, id: string) => {
    setTab(t);
    setFocus((f) => ({ id, n: (f?.n ?? 0) + 1 }));
  };
  const switchTab = (t: CodexTab) => {
    setTab(t);
    setFocus(null);
  };

  return (
    // Full-window, not inside the board like the other overlays: the stories
    // need reading width.
    <div className="overlay overlay--full" onClick={onClose}>
      <div ref={scroller} className="panel panel--wide panel--scroll panel--codex" onClick={(e) => e.stopPropagation()}>
        <div className="panel__head panel__head--sticky">
          <h2>Codex</h2>
          <div className={`tabs${commandersOn() ? " tabs--three" : ""}`} role="tablist">
            {(commandersOn() ? (["units", "upgrades", "commanders"] as const) : (["units", "upgrades"] as const)).map((t) => (
              <button key={t} role="tab" aria-selected={tab === t} className={`tab${tab === t ? " tab--on" : ""}`} onClick={() => switchTab(t)}>
                {t === "units" ? "Units" : t === "upgrades" ? "Upgrades" : "Commanders"}
              </button>
            ))}
          </div>
          <button className="close-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {tab === "units" ? (
          <CodexUnits onUnit={(k) => go("units", unitAnchor(k))} onAug={(id) => go("upgrades", augAnchor(id))} />
        ) : tab === "commanders" ? (
          <>
            <p className="panel__hint">Before round 1, each player picks 1 of 3 commanders. Each bends a rule for the whole match and has a power you fire from round 3, then again 5 rounds after each use.</p>
            {COMMANDERS.map((c) => <CommanderCard key={c.id} id={c.id} tag />)}
          </>
        ) : (
          <CodexUpgrades onUnit={(k) => go("units", unitAnchor(k))} />
        )}
      </div>
    </div>
  );
}

function CodexUnits({ onUnit, onAug }: { onUnit: (key: string) => void; onAug: (id: string) => void }) {
  let n = 0;
  return (
    <>
      {/* Classes first: they decide which units belong together. */}
      <section className="class-guide" aria-label="Classes">
        <p className="class-guide__intro">
          Every unit has a class. Field <strong>5 units of one class</strong> (the rest of the row can be anything), and the whole row gets
          that class's bonus each round. Tap a unit to jump to it.
        </p>
        <div className="class-guide__list">
          {CLASS_ORDER.map((a) => (
            <div key={a} className={`class-card class-card--${a}`}>
              <div className="class-card__head">
                <span className="class-card__icon" aria-hidden="true">{ARCHETYPES[a].icon}</span>
                <h3>{ARCHETYPES[a].name}</h3>
              </div>
              <div className="class-card__units">
                {UNIT_KEYS.filter((k) => UNITS[k].archetype === a).map((k) => (
                  <button key={k} className="class-card__unit" onClick={() => onUnit(k)}>
                    <UnitPortrait unitKey={k} side="player" size={28} />
                    {UNITS[k].name}
                  </button>
                ))}
              </div>
              <p className="class-card__bonus">
                <strong>
                  {SYNERGIES[a].icon} {SYNERGIES[a].name}:
                </strong>{" "}
                {SYNERGIES[a].text}
              </p>
            </div>
          ))}
        </div>
      </section>
      {CLASS_ORDER.map((a) => (
        <section key={a} className="unit-codex" aria-label={ARCHETYPES[a].name}>
          <h3 className={`codex-class codex-class--${a}`}>
            {ARCHETYPES[a].icon} {ARCHETYPES[a].name}
          </h3>
          {UNIT_KEYS.filter((k) => UNITS[k].archetype === a).map((key) => {
            const u = UNITS[key];
            const lore = UNIT_LORE[key];
            const related = upgradesFor(key);
            return (
              <article key={key} id={unitAnchor(key)} className="unit-entry codex-anchor" style={{ "--i": n++ } as React.CSSProperties}>
                <div className="unit-entry__portrait">
                  <UnitPortrait unitKey={key} side="player" size={72} />
                </div>
                <div className="unit-entry__body">
                  <header className="unit-entry__head">
                    <h3>{u.name}</h3>
                    <span className="unit-entry__stats">
                      <span className="stat stat--atk">⚔{u.atk}</span>
                      <span className="stat stat--hp">♥{u.maxHp}</span>
                    </span>
                  </header>
                  {lore && <p className="unit-entry__title">{lore.title}</p>}
                  <p className="unit-entry__role">
                    {u.role} · {ARCHETYPES[u.archetype].icon} {ARCHETYPES[u.archetype].name}
                  </p>
                  {u.ability && (
                    <p className="unit-entry__ability">
                      <span className="unit-entry__ability-name">✦ {u.ability.name}</span>
                      <span className="unit-entry__ability-trigger">{u.ability.trigger}</span>
                      <span className="unit-entry__ability-text">{u.ability.text}</span>
                      {u.ability.scaling && <span className="unit-entry__ability-scaling">↑ {u.ability.scaling}</span>}
                      {u.mastery && (
                        <span className="unit-entry__ability-scaling">
                          ★ Level {MAX_LEVEL}: {u.mastery}
                        </span>
                      )}
                    </p>
                  )}
                  {u.offered === false && (
                    <p className="unit-entry__earned">
                      Never offered: a Squire is knighted when it reaches level {KNIGHT_LEVEL}. Stats shown are at the
                      moment of knighting, before upgrades.
                    </p>
                  )}
                  {lore && <p className="unit-entry__story">{lore.story}</p>}
                  {related.length > 0 && (
                    <p className="unit-entry__augs">
                      <span className="unit-entry__augs-label">Upgrades:</span>
                      {related.map((a) => (
                        <button key={a.id} className="unit-entry__aug" title={a.description} onClick={() => onAug(a.id)}>
                          {a.icon} {a.name}
                        </button>
                      ))}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      ))}
    </>
  );
}

function CodexUpgrades({ onUnit }: { onUnit: (key: string) => void }) {
  const progress = useProgress();
  return (
    <>
      <p className="panel__hint">
        Every upgrade that can be offered. You pick one every {AUGMENT_EVERY} rounds and each can be taken once per
        match, except those marked 🔁 Can pick again: plain stat upgrades you can select again, each copy adding more. Each choice deals three cards of one rarity, the same for both players: silver, gold or prismatic,
        at 50%, 35% and 15% every time. Each card can be rerolled once. Upgrades marked 🔒 unlock as you level up, and
        are claimed on the progression track (⭐ on the title screen); the CPU can draw any of them.
      </p>
      {/* Grouped by rarity, since that's how they're dealt; by category within each. */}
      {RARITIES.map((rarity, r) => {
        const defs = AUGMENTS.filter((a) => rarityOf(a) === rarity).sort(
          (a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category),
        );
        if (defs.length === 0) return null;
        return (
          <section key={rarity}>
            <h3 className="codex-rarity">
              <RarityTag rarity={rarity} />
              <span className="codex-rarity__meta">
                {defs.length} upgrades · {Math.round(RARITY_ODDS[r] * 100)}% of choices
              </span>
            </h3>
            <div className="cards">
              {defs.map((a, i) => {
                const units = isGeneral(a.id) ? [] : (AFFECTS.get(a.id) ?? []);
                return (
                  <div
                    key={a.id}
                    id={augAnchor(a.id)}
                    className={`card-row card-row--static card-row--${a.category} codex-anchor${unlockLevel(a.id) > progress.unlockedLevel ? " card-row--locked" : ""}`}
                    style={{ "--i": i } as React.CSSProperties}
                  >
                    <span className="card-row__head">
                      <span className="card-row__name">
                        <span className="aura-icon">{a.icon}</span> {a.name}
                      </span>
                      <span className="tags">
                        {unlockLevel(a.id) > progress.unlockedLevel && (
                          <span className="codex-lock" title={`Unlocks at progression level ${unlockLevel(a.id)}`}>
                            {unlockLevel(a.id) <= progress.level ? "⭐ Claim" : `🔒 Lv ${unlockLevel(a.id)}`}
                          </span>
                        )}
                        <span className={`tag tag--${a.category}`}>{a.target ? "Choose a unit" : CATEGORY_LABEL[a.category]}</span>
                        {a.repeatable && (
                          <span className="tag tag--stacks" title="Can be selected more than once in a match; each copy adds again">
                            🔁 Can pick again
                          </span>
                        )}
                      </span>
                    </span>
                    <span className="card-row__desc">{a.description}</span>
                    {units.length > 0 && (
                      <span className="unit-entry__augs">
                        <span className="unit-entry__augs-label">Units:</span>
                        {units.map((k) => (
                          <button key={k} className="unit-entry__aug codex-unit-chip" onClick={() => onUnit(k)}>
                            <UnitPortrait unitKey={k} side="player" size={18} />
                            {UNITS[k].name}
                          </button>
                        ))}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}

interface ConfirmPanelProps {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** A small yes/no prompt over the board. Escape or a backdrop click cancels. */
export function ConfirmPanel(p: ConfirmPanelProps) {
  return (
    <div
      className="overlay"
      onClick={p.onCancel}
      onKeyDown={(e) => e.key === "Escape" && p.onCancel()}
    >
      <div
        className="panel panel--center panel--confirm"
        role="alertdialog"
        aria-labelledby="confirm-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-title">{p.title}</h2>
        <p className="panel__hint">{p.message}</p>
        <div className="confirm-actions">
          {/* Cancel is focused first: Enter on a stray keypress keeps picking. */}
          <button className="ghost-btn" onClick={p.onCancel} autoFocus>
            {p.cancelLabel}
          </button>
          <button className="primary-btn" onClick={p.onConfirm}>
            {p.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * The last round, unit by unit (opened from the log row between rounds): who
 * dealt, took, blocked and healed what. `stats` holds that round alone.
 */
export function RoundStatsPanel({ round, stats, winner, cap, earned, gold, growth, trade, onClose }: {
  round: number;
  stats: MatchStats;
  winner: "player" | "enemy" | null;
  cap?: number;
  /** A gold match: what the round paid, piece by piece, and the gold held now. */
  earned?: Earned;
  gold?: number;
  /** Your units' permanent gains since the fight began (as ⬆ Gains lists them). */
  growth?: { unit: Unit; gains: Growth[] }[];
  /** Your Trade units' gold, unit by unit (shown when it adds up to what was paid). */
  trade?: TradeLine[];
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"fight" | "gold" | "gains">("fight");
  const tradeLines = earned && trade?.length && trade.reduce((n, l) => n + l.gold, 0) === earned.trade ? trade : null;
  const tabs = [
    ["fight", "Fight"],
    ...(earned ? [["gold", `Gold +${earned.total}`]] : []),
    ["gains", `Gains${growth?.length ? ` (${growth.length})` : ""}`],
  ] as ["fight" | "gold" | "gains", string][];
  const verdict = winner === "player" ? "You held the row" : winner === "enemy" ? "The enemy held the row" : "Both rows fell";
  const foes = Object.values(stats.foes ?? {});
  const foeSum = (k: (t: UnitTally) => number) => foes.reduce((n, t) => n + k(t), 0);
  const rows: [string, number, number][] = [
    ["⚔ Damage dealt", stats.unitDamage, stats.unitDamageTaken],
    ["🛡 Blocked", stats.unitBlocked ?? 0, foeSum((t) => t.blocked ?? 0)],
    ["✚ Healed", stats.unitHealing ?? 0, foeSum((t) => t.healing ?? 0)],
    [`${isKawaii() ? "💖" : "☠"} Kills`, stats.kills, stats.losses],
  ];
  return (
    <div className="overlay" onClick={onClose} onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <div
        className="panel panel--center panel--round-stats"
        role="dialog"
        aria-labelledby="round-stats-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="round-stats-title">Round {round}</h2>
        <p className="panel__hint">{verdict}</p>
        <div className="tabs" role="tablist">
          {tabs.map(([t, label]) => (
            <button key={t} role="tab" aria-selected={tab === t} className={`tab${tab === t ? " tab--on" : ""}`} onClick={() => setTab(t)}>
              {label}
            </button>
          ))}
        </div>
        {tab === "gold" && earned && (
          <ul className="gold-panel__list round-stats__gold">
            {[
              ["Every round", earned.base, undefined],
              ["Income bought", earned.income, undefined],
              ["Interest", earned.interest, `on the ${earned.held}🪙 you held: +1 per ${earned.per}, up to +${earned.most}`],
              ...(earned.upgrades ? [["Upgrades and events", earned.upgrades, "War bonds, Last reserves, Scavenger, Gold mine"]] : []),
              ["Catch-up", earned.lost, earned.lost ? "you lost the round before, well behind on health" : `+${ECON.lossGold} after a lost round, once you're well behind on health`],
              ...(tradeLines
                ? tradeLines.map((l) => [
                    l.kind === "guild" ? "🏦 Trade Guild" : `${kawaiiName(l.key, UNITS[l.key].name)} Lv${l.merges + 1}`,
                    l.gold,
                    l.kind === "merchant" ? "on your row" : l.kind === "bounty" ? `${l.kills} kill${l.kills === 1 ? "" : "s"}` : l.kind === "levy" ? "collected" : "five Trade units",
                  ])
                : earned.trade ? [["💰 Trade units", earned.trade, "Merchants, bounties, levies and the Trade Guild"]] : []),
              ...(earned.taxed ? [["Taken by the Tax Office", -earned.taxed, "the boss"]] : []),
            ].map(([label, n, note], i) => (
              <li key={i} className="gold-panel__row">
                <span>
                  {label}
                  {note && <small>{coins(note)}</small>}
                </span>
                <b>{(n as number) < 0 ? "−" : "+"}{Math.abs(n as number)}<Coin /></b>
              </li>
            ))}
            <li className="gold-panel__row gold-panel__row--total">
              <span>This round</span>
              <b>+{earned.total}<Coin /></b>
            </li>
            {gold !== undefined && (
              <li className="gold-panel__row">
                <span>You have now</span>
                <b>{gold}<Coin /></b>
              </li>
            )}
          </ul>
        )}
        {tab === "gains" &&
          (growth?.length ? (
            <GrowthList rows={growth} />
          ) : (
            <p className="panel__hint">No unit gained permanent stats since this fight began.</p>
          ))}
        {tab === "fight" && (<>
        <table className="round-stats__vs">
          <thead>
            <tr>
              <th />
              <th className="round-stats__you">You</th>
              <th className="round-stats__foe">Enemy</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, you, foe]) => (
              <tr key={label}>
                <td>{label}</td>
                <td className={you > foe ? "round-stats__more" : undefined}>{you}</td>
                <td className={foe > you ? "round-stats__more" : undefined}>{foe}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <UnitLedger stats={stats} winner={winner} cap={cap} round />
        </>)}
        <div className="confirm-actions">
          <button className="primary-btn" onClick={onClose} autoFocus>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

/** Your units' permanent gains, one row a unit, each with where it came from. */
function GrowthList({ rows }: { rows: { unit: Unit; gains: Growth[] }[] }) {
  return (
    <ul className="growth-list">
      {rows.map(({ unit, gains }, i) => (
        <li key={unit.id} className="growth-row" style={{ "--i": i } as React.CSSProperties}>
          <UnitPortrait unitKey={unit.key} side="player" size={36} merges={unit.merges} pose="dance" bleed={8} />
          <span className="growth-row__name">
            {kawaiiName(unit.key, unit.name)} <LevelChip merges={unit.merges} />
          </span>
          <span className="growth-row__gains">
            {gains.map((g, j) => (
              <span key={j} className="growth-gain">
                <span className="growth-gain__stats">
                  {g.levels ? <b className="growth-gain__lv">+{g.levels} Lv</b> : null}
                  {g.atk > 0 ? <b className="stat stat--atk">+{g.atk}⚔</b> : null}
                  {g.hp > 0 ? <b className="stat stat--hp">+{g.hp}♥</b> : null}
                </span>
                <small>
                  <span aria-hidden="true">{g.icon}</span> {g.source}
                </small>
              </span>
            ))}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** The ⬆ Gains button's list: everything your units gained since the last fight began. */
export function GrowthPanel({ rows, onClose }: { rows: { unit: Unit; gains: Growth[] }[]; onClose: () => void }) {
  return (
    <div className="overlay" onClick={onClose} onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <div
        className="panel panel--center panel--gains"
        role="dialog"
        aria-labelledby="gains-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="panel__head">
          <h2 id="gains-title">⬆ Units upgraded</h2>
          <button className="close-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <p className="panel__hint">Permanent, for the rest of the match.</p>
        <GrowthList rows={rows} />
      </div>
    </div>
  );
}

/**
 * Gold economy: pick a unit type to stop being offered for the rest of the
 * match, so the types you want come up more often. Types already banned
 * aren't listed; ones on your row are marked (banning them stops their merges).
 */
export function BanPanel({ keys, held, price, onBan, onClose }: { keys: string[]; held: Set<string>; price: number; onBan: (key: string) => void; onClose: () => void }) {
  return (
    <div className="overlay" onClick={onClose} onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <div className="panel panel--center panel--ban" role="dialog" aria-labelledby="ban-title" onClick={(e) => e.stopPropagation()}>
        <div className="panel__head">
          <h2 id="ban-title">🚫 Ban a unit type · {price}<Coin /></h2>
          <button className="close-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <p className="panel__hint">You won't be offered it again this match, so the cards you want come up more often. Units you already have stay.</p>
        <div className="ban-grid">
          {keys.map((k) => (
            <button key={k} className="ban-opt" onClick={() => onBan(k)}>
              <UnitPortrait unitKey={k} side="player" size={34} />
              <span>{kawaiiName(k, UNITS[k].name)}</span>
              {held.has(k) && <small className="ban-opt__held">On your row</small>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Gold economy: what this purse earns next round, piece by piece, and what
 * everything costs right now (opened by tapping the gold in a match).
 */
function GoldInfo({ purse, startHp, upgradeBought }: { purse: Econ; startHp: number; upgradeBought: boolean }) {
  const most = ECON.interestCap + (purse.interestUp ?? 0);
  const interest = Math.min(most, interestOf(purse.gold, false, purse));
  const toNext = interest >= most ? null : interestStep(purse) * (interest + 1) - purse.gold;
  const slot = slotCost(purse);
  const row = (label: string, value: string, note?: string) => (
    <li className="gold-panel__row">
      <span>
        {label}
        {note && <small>{coins(note)}</small>}
      </span>
      <b>{coins(value)}</b>
    </li>
  );
  return (
    <>
        <h3 className="gold-panel__h">
          Next round you earn +{earnings(purse)}
        </h3>
        <ul className="gold-panel__list">
          {row("Every round", `+${ECON.income}`)}
          {row("Income bought", `+${purse.incomes}`, purse.incomes ? undefined : `buy +1 for ${incomeCost(purse)}🪙`)}
          {row("Catch-up", `+${ECON.lossGold}`, `if you lose this round and are ${catchUpGap(startHp)}♥ or more behind`)}
          {upgradeGold(purse) > 0 && row("Upgrades and events", `+${upgradeGold(purse)}`, "War bonds, Last reserves, Scavenger, Gold mine")}
          {row(
            "Interest",
            `+${interest}`,
            toNext === null ? `the most: +1 per ${interestStep(purse)}🪙 held, up to +${most}` : `+1 per ${interestStep(purse)}🪙 held: ${toNext}🪙 more for +${interest + 1}`,
          )}
        </ul>
        <p className="panel__hint">Gold you don't spend carries over, with no limit.</p>
        <h3 className="gold-panel__h">Prices now</h3>
        <ul className="gold-panel__list">
          {row("Card", `${cardPrice(purse)}🪙`, purse.freeUsed ? "your free card is taken" : `the round's first is free, then ${ECON.unit}🪙 each, at any level`)}
          {row("Extra unit reroll", `${ECON.reroll}🪙+`, "once the free one is used; each costs 1 more that round")}
          {slot !== null ? row(`Slot ${purse.slots + 1}`, `${slot}🪙`, `you have ${purse.slots} of ${ECON.maxSlots}; each costs more`) : row("Slots", "all 8", undefined)}
          {row("+1 income", `${incomeCost(purse)}🪙`, "each costs more, no limit")}
          {row(luckCost(purse) === null ? "Luck" : `Luck ${luckOf(purse) + 1}`, luckCost(purse) === null ? "the most" : `${luckCost(purse)}🪙`, `your cards now: ${oddsText(luckOf(purse))}`)}
          {row("Level up a unit", `${levelCost(0, Infinity, purse)}🪙+`, `${Math.max(1, ECON.levelBase - (purse.lessons ?? 0))} + its level; past the cap too, +${ECON.levelOverCap} more per level over it`)}
          {row("Extra upgrade", `${ECON.upgrade.silver}/${ECON.upgrade.gold}/${ECON.upgrade.prismatic}🪙`, upgradeBought ? "bought this round" : "silver / gold / prismatic round; once a round")}
          {(purse.bans?.length ?? 0) < ECON.maxBans
            ? row("Ban a unit type", `${banCost(purse)}🪙`, `${purse.bans?.length ?? 0} of ${ECON.maxBans} used; each costs ${ECON.banStep} more`)
            : row("Ban a unit type", "all used", `${ECON.maxBans} of ${ECON.maxBans}`)}
          {row("Heal", `${ECON.heal}🪙`, `+${healAmount(startHp)}♥, up to ${ECON.healsPerRound} a round`)}
          {row("Sell a unit", `+${ECON.sell}🪙+`, "+1 for every 2 levels")}
        </ul>
        <p className="panel__hint">Merging a card is the cheaper level; merges stop at the level cap, and only gold levels go past it.</p>
    </>
  );
}

export type MatchInfoTab = "round" | "gold" | "row";

/**
 * Everything about the match that isn't the board (feedback wx1592tf: the
 * rows under the board took too much room): the last round (summary, gains,
 * stats, replay), gold (earnings and prices), and your row (class bonus,
 * bans, upgrades). Opened from the gold in the gold bar or its class meter.
 */
export function MatchInfoPanel({
  tab: startTab, purse, foe, startHp, upgradeBought, round, gains, onGains, onStats, onReplay, synergy, upgrades, nextEvent, onUpgrades, onClose,
}: {
  tab: MatchInfoTab;
  purse: Econ;
  /** The opponent's purse and last round's Trade gold (feedback svbpzphj). */
  foe?: { purse: Econ; trade: TradeLine[] };
  startHp: number;
  upgradeBought: boolean;
  /** The last round's summary (absent before the first fight). */
  round?: { n: number; text: string };
  gains: number;
  onGains: () => void;
  onStats?: () => void;
  onReplay?: () => void;
  synergy: SynergyGoal | null;
  upgrades: [number, number];
  /** The round the next event comes in, when the match has them. */
  nextEvent?: number;
  onUpgrades: () => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<MatchInfoTab>(startTab);
  const tabs: [MatchInfoTab, string][] = [
    ["round", round ? `Round ${round.n}` : "Round"],
    ["gold", `🪙 ${purse.gold}`],
    ["row", "Your row"],
  ];
  const syn = synergy && SYNERGIES[synergy.cls];
  return (
    <div className="overlay" onClick={onClose} onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <div className="panel panel--center panel--gold panel--scroll" role="dialog" aria-labelledby="info-title" onClick={(e) => e.stopPropagation()}>
        <div className="panel__head panel__head--sticky match-info__head">
          <h2 id="info-title">Match info</h2>
          <button className="close-btn" onClick={onClose} aria-label="Close">✕</button>
          <div className="tabs match-info__tabs" role="tablist">
            {tabs.map(([t, label]) => (
              <button key={t} role="tab" aria-selected={tab === t} className={`tab${tab === t ? " tab--on" : ""}`} onClick={() => setTab(t)}>
                {coins(label)}
              </button>
            ))}
          </div>
        </div>
        {tab === "round" &&
          (round ? (
            <>
              <p className="match-info__summary">{round.text}</p>
              {nextEvent && <p className="panel__hint">Next event: round {nextEvent}</p>}
              <div className="match-info__actions">
                {gains > 0 && (
                  <button className="ghost-btn gains-btn" onClick={onGains}>⬆ Gains ({gains})</button>
                )}
                {onStats && <button className="ghost-btn" onClick={onStats}>📊 Stats</button>}
                {onReplay && <button className="ghost-btn" onClick={onReplay}>↻ Replay</button>}
              </div>
              <p className="panel__hint">Stats has the round unit by unit, with the gold it paid.</p>
            </>
          ) : (
            <p className="panel__hint">No fight yet: build your row and press ⚔ Battle.</p>
          ))}
        {tab === "gold" && <GoldInfo purse={purse} startHp={startHp} upgradeBought={upgradeBought} />}
        {tab === "gold" && foe && (
          <>
            <h3 className="gold-panel__h gold-panel__h--foe">
              Enemy: {foe.purse.gold}<Coin />, next round +{earnings(foe.purse)}
            </h3>
            <ul className="gold-panel__list">
              <li className="gold-panel__row"><span>Every round</span><b>+{ECON.income}</b></li>
              <li className="gold-panel__row"><span>Income bought</span><b>+{foe.purse.incomes}</b></li>
              <li className="gold-panel__row"><span>Interest<small>on the {foe.purse.gold}<Coin /> they hold</small></span><b>+{interestOf(foe.purse.gold, foe.purse.guild, foe.purse)}</b></li>
              {(foe.purse.lossBonus ?? 0) > 0 && <li className="gold-panel__row"><span>Catch-up<small>lost the round, well behind</small></span><b>+{foe.purse.lossBonus}</b></li>}
              {(foe.purse.taxed ?? 0) > 0 && <li className="gold-panel__row"><span>Taken by the Tax Office<small>the boss</small></span><b>−{foe.purse.taxed}</b></li>}
              {foe.trade.map((l, i) => (
                <li key={i} className="gold-panel__row">
                  <span>
                    {l.kind === "guild" ? "🏦 Trade Guild" : `${UNITS[l.key]?.name ?? l.key} Lv${l.merges + 1}`}
                    <small>
                      last round ·{" "}
                      {l.kind === "merchant" ? "on their row" : l.kind === "bounty" ? `${l.kills} kill${l.kills === 1 ? "" : "s"}` : l.kind === "levy" ? "collected" : "five Trade units"}
                    </small>
                  </span>
                  <b>+{l.gold}</b>
                </li>
              ))}
              {foe.trade.length === 0 && (
                <li className="gold-panel__row"><span>Trade units<small>none paid last round</small></span><b>0</b></li>
              )}
            </ul>
          </>
        )}
        {tab === "row" && (
          <>
            <h3 className="gold-panel__h">Class bonus</h3>
            {synergy && syn ? (
              <ul className="gold-panel__list">
                <li className="gold-panel__row">
                  <span>
                    <SynergyMeter goal={synergy} />
                    <small>{syn.text}</small>
                  </span>
                  <b>{synergy.have}/{synergy.cap}</b>
                </li>
              </ul>
            ) : (
              <p className="panel__hint">Field {SYNERGY_MIN} units of one class for its bonus.</p>
            )}
            <h3 className="gold-panel__h">Banned from your offers</h3>
            {purse.bans?.length ? (
              <div className="match-info__bans">
                {purse.bans.map((k) => <span key={k} className="econ-ban econ-ban--mine">🚫 {kawaiiName(k, UNITS[k].name)}</span>)}
              </div>
            ) : (
              <p className="panel__hint">None yet. A ban costs {banCost(purse)}<Coin />, up to {ECON.maxBans}.</p>
            )}
            <h3 className="gold-panel__h">Upgrades</h3>
            <ul className="gold-panel__list">
              <li className="gold-panel__row">
                <span>Yours / the enemy's</span>
                <b>{upgrades[0]} / {upgrades[1]}</b>
              </li>
            </ul>
            <div className="match-info__actions">
              <button className="ghost-btn" onClick={onUpgrades}>See upgrades</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

interface HelpPanelProps {
  onClose: () => void;
}

export function HelpPanel({ onClose }: HelpPanelProps) {
  // Short on purpose: the tutorial teaches by playing, the info cards (press
  // and hold a unit) and the Units screen hold the details.
  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel panel--wide panel--scroll" onClick={(e) => e.stopPropagation()}>
        <div className="panel__head panel__head--sticky">
          <h2>How to play</h2>
          <button className="close-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <h3>The goal</h3>
        <ul className="rules">
          {commandersOn() && <li>Before round 1 you pick a <strong>commander</strong>: a rule for the whole match, and a power you fire from round 3 (again 5 rounds after each use).</li>}
          <li>Build a row of up to 5 units. Bring the enemy's HP to 0 before they do the same to you.</li>
        </ul>

        <h3>Each round</h3>
        <ul className="rules">
          <li>Spend <strong>gold <Coin /></strong> on cards ({ECON.unit}<Coin /> each): drop one on an empty slot to add it, or on a unit of the <strong>same type</strong> to merge. More on gold below.</li>
          <li>Press <strong>⚔ Battle</strong>. Only the two <strong>front</strong> units fight; when one falls, the next steps up.</li>
          <li>The side still standing wins the round. Each of its survivors hits the loser's HP for its attack.</li>
          <li>Fallen units come back next round at full health. Your row only grows.</li>
        </ul>

        <h3>Gold <Coin /></h3>
        <ul className="rules">
          <li>
            <strong>Earning:</strong> {ECON.income}<Coin /> every round, +1 for each income you've bought, +{ECON.lossGold} to catch up after a round you
            lose while at least {Math.round(ECON.lossGap * 100)}% of the starting health behind ({catchUpGap(200)} of 200), and <strong>interest</strong>: +1 for every {ECON.interestPer}<Coin /> you hold at the round's start, up to +{ECON.interestCap}. There's no limit on what you can save. Tap
            your gold in a match to see this round's numbers.
          </li>
          <li>
            <strong>Spending:</strong> the first card each round is free, then {ECON.unit}<Coin /> each, whatever its level; an extra unit reroll {ECON.reroll}<Coin /> (1 more for each after it that round) once the free one is
            used; slots {ECON.slot}, {ECON.slot + ECON.slotStep}, {ECON.slot + 2 * ECON.slotStep}, {ECON.slot + 3 * ECON.slotStep}<Coin /> (from {ECON.startSlots} up to {ECON.maxSlots}); +1 income
            {" "}{ECON.income1}, {ECON.income1 + ECON.incomeStep}, {ECON.income1 + 2 * ECON.incomeStep + 1}<Coin /> and up, with no limit; <strong>Luck</strong> {ECON.luck.join(", ")}<Coin />, which deals you more level-2 and level-3 cards ({oddsText(MAX_LUCK)} at the most);
            an extra upgrade {ECON.upgrade.silver}, {ECON.upgrade.gold} or {ECON.upgrade.prismatic}<Coin /> by the round's rarity, once a round; a ban {ECON.ban}, {ECON.ban + ECON.banStep}, {ECON.ban + 2 * ECON.banStep}… <Coin /> (a unit type you stop being dealt, up to {ECON.maxBans}); a heal {ECON.heal}<Coin />
            (up to {ECON.healsPerRound} a round).
          </li>
          <li>
            <strong>Your units:</strong> tap one to <strong>level it up</strong> ({ECON.levelBase}<Coin /> + its level) or <strong>sell</strong> it ({ECON.sell}<Coin /> + 1 for
            every 2 levels). Merging a card is the cheaper level, but merges stop at the level cap and only gold takes a unit past it.
          </li>
        </ul>

        <h3>Getting stronger</h3>
        <ul className="rules">
          <li><strong>🏰 Gauntlet</strong>: eight short fights on one life. Your health carries over, and after each win you keep one unit and one upgrade.</li>
          <li>About every 4th round there's an <strong>event</strong>: the same 3 offers for both players, one each, and whoever is behind on health picks first.</li>
          <li><strong>Merging</strong> adds half the card's stats and a level, the cheap way to grow. At the level cap (MAX, {MAX_LEVEL} unless the match settings change it) a unit's ability gets stronger, merging stops, and only gold levels take it further.</li>
          <li><strong>Upgrades</strong>: every {AUGMENT_EVERY} rounds, pick one that lasts the whole match.</li>
          <li>
            <strong>Classes</strong>: field 5 units of one class (any others beside them) for a bonus each round:{" "}
            {(["attack", "defense", "support", "trade"] as const).map((a, i) => (
              <span key={a}>
                {i ? ", " : ""}
                {ARCHETYPES[a].icon} {SYNERGIES[a].name}
              </span>
            ))}
            .
          </li>
        </ul>

        <h3>Handy</h3>
        <ul className="rules">
          <li>Press and hold (or hover) any unit or card to see what it does.</li>
          <li>Tap instead of dragging: tap a card or unit, then tap where it goes. Drag placed units to reorder.</li>
          <li>🎲 Reroll swaps untaken cards. ❄ keeps a card (or up to 2 upgrades) for next time. ↶ Undo takes a move back.</li>
          <li>With a full row, dropping on a different unit <strong>replaces</strong> it (outlined orange).</li>
        </ul>
      </div>
    </div>
  );
}