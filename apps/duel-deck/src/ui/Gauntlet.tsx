import { useMemo, useState, type ReactNode } from "react";
import { UNITS, levelOf } from "../engine/units";
import { getAugment, rarityOf } from "../game/augments";
import { getCommander } from "../game/commanders";
import { ENEMY, PLAYER, UNLOCK_OPTIONS, type MatchRules, type Unlocks } from "../game/match";
import {
  FIGHTS, REWARD_GOLD, REWARD_HEAL, REWARD_LEVELS, RUN_HP, START_ROWS, SWARM_HP, TIERS, TIER_NAME,
  choicesFor, fightLabel, getFoe, healAfter, isBoss, newRun, runCommanders, startFight, takeSpoils, tiersOpen,
  type Foe, type Gauntlet, type KeptUnit, type Reward, type Tier,
} from "../game/gauntlet";
import { getRelic } from "../game/relics";
import type { XpAward } from "../online/progress";
import { Coin } from "./Coin";
import { XpResult } from "./Progress";
import { UnitPortrait } from "./UnitPortrait";

// The Gauntlet between fights (game/gauntlet.ts has the rules): start a run,
// pick a commander, choose an opponent, choose what to keep, and how it ended.
// The fights themselves are played in Game. Every choice is two steps, tap and
// then the button, like an upgrade's.

export interface GauntletScreenProps {
  run: Gauntlet | null;
  /** Best run so far (`runScore`). */
  best: number;
  /** The XP the run just ended earned. */
  xp?: XpAward;
  rules: MatchRules;
  onUnlocks: (u: Unlocks) => void;
  /** The run moved on: save it. Null drops it. */
  onRun: (run: Gauntlet | null) => void;
  /** End the run here: it still earns XP for the fights won. */
  onGiveUp: () => void;
  /** Into the fight `run` holds. */
  onFight: (run: Gauntlet) => void;
  onProgress: () => void;
  onClose: () => void;
}

const scoreText = (best: number) => {
  if (!best) return "No runs yet";
  const tier = Math.ceil(best / FIGHTS) as Tier;
  const fights = best - (tier - 1) * FIGHTS;
  return `Best run: ${TIER_NAME[tier]}, ${fights === FIGHTS ? "all 8 fights won" : `${fights} of ${FIGHTS} won`}`;
};

function rewardInfo(r: Reward): { icon: ReactNode; name: string; text: ReactNode } {
  if (r.kind === "relic") {
    const relic = getRelic(r.relic)!;
    return { icon: relic.icon, name: relic.name, text: relic.description };
  }
  if (r.kind === "gold") return { icon: <Coin />, name: "Gold", text: `${REWARD_GOLD} more gold to start the next fight.` };
  if (r.kind === "level") return { icon: "⬆", name: "Training", text: `${REWARD_LEVELS} levels for the unit you keep.` };
  return { icon: "♥", name: "Rest", text: `Heal ${REWARD_HEAL} more.` };
}

/** The eight fights as a row of pips: won, next, still to come, with the bosses marked. */
function RunMap({ run }: { run: Gauntlet }) {
  return (
    <ol className="run-map" aria-label={`${run.fight} of ${FIGHTS} fights won`}>
      {Array.from({ length: FIGHTS }, (_, i) => (
        <li
          key={i}
          className={`run-map__pip${isBoss(i) ? " run-map__pip--boss" : ""}${i < run.fight ? " run-map__pip--won" : i === run.fight ? (run.won === false ? " run-map__pip--lost" : " run-map__pip--next") : ""}`}
        >
          {i < run.fight ? "✓" : i === run.fight && run.won === false ? "✕" : isBoss(i) ? "👑" : i + 1}
        </li>
      ))}
    </ol>
  );
}

/** Health, and everything carried: commander, unit, upgrade, relics. */
function RunState({ run }: { run: Gauntlet }) {
  const commander = getCommander(run.commander);
  const upgrade = getAugment(run.upgrade ?? "");
  const hp = run.match?.board.hp.player ?? run.hp;
  return (
    <div className="run-state">
      <div className="run-hp" aria-label={`${hp} of ${RUN_HP} health`}>
        <span className="run-hp__fill" style={{ transform: `scaleX(${hp / RUN_HP})` }} />
        <b>♥ {hp} / {RUN_HP}</b>
      </div>
      <div className="run-kept">
        {commander && <span className="run-chip">{commander.icon} {commander.name}</span>}
        {run.unit && <span className="run-chip">{UNITS[run.unit.key].name} Lv {levelOf(run.unit.merges)}</span>}
        {upgrade && <span className="run-chip">{upgrade.icon} {upgrade.name}</span>}
        {run.relics.map((id) => {
          const r = getRelic(id);
          return r && <span key={id} className="run-chip run-chip--relic" title={r.description}>{r.icon} {r.name}</span>;
        })}
      </div>
    </div>
  );
}

function Option({ on, onPick, children, wide }: { on: boolean; onPick: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <button className={`run-option${on ? " run-option--on" : ""}${wide ? " run-option--wide" : ""}`} role="radio" aria-checked={on} onClick={onPick}>
      {children}
    </button>
  );
}

export function GauntletScreen({ run, best, xp, rules, onUnlocks, onRun, onGiveUp, onFight, onProgress, onClose }: GauntletScreenProps) {
  const [quitting, setQuitting] = useState(false);
  return (
    <div className="overlay overlay--feedback" onClick={onClose}>
      <div className="panel gauntlet" role="dialog" aria-labelledby="gauntlet-title" onClick={(e) => e.stopPropagation()}>
        <div className="panel__head">
          <h2 id="gauntlet-title">🏰 Gauntlet{run ? ` · ${TIER_NAME[run.tier]}` : ""}</h2>
          <button className="close-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {run && <RunMap run={run} />}
        {run && run.stage !== "over" && run.stage !== "commander" && <RunState run={run} />}
        {!run && <Start best={best} rules={rules} onUnlocks={onUnlocks} onStart={onRun} />}
        {run?.stage === "commander" && <PickCommander run={run} onRun={onRun} />}
        {run?.stage === "choose" && <ChooseFoe key={run.fight} run={run} onFight={onFight} />}
        {run?.stage === "fight" && <Resume run={run} onFight={onFight} />}
        {run?.stage === "spoils" && <Spoils key={run.fight} run={run} onRun={onRun} />}
        {run?.stage === "over" && <Over run={run} best={best} xp={xp} onProgress={onProgress} onAgain={() => onRun(null)} />}
        {run && run.stage !== "over" && (
          quitting ? (
            <div className="run-quit">
              <span>Give up this run?</span>
              <button className="ghost-btn ghost-btn--sm" onClick={() => setQuitting(false)}>Keep going</button>
              <button className="ghost-btn ghost-btn--sm run-quit__yes" onClick={() => { setQuitting(false); onGiveUp(); }}>Give up</button>
            </div>
          ) : (
            <button className="link-btn" onClick={() => setQuitting(true)}>Give up this run</button>
          )
        )}
      </div>
    </div>
  );
}

function Start({ best, rules, onUnlocks, onStart }: { best: number; rules: MatchRules; onUnlocks: (u: Unlocks) => void; onStart: (run: Gauntlet) => void }) {
  const open = tiersOpen(best);
  const [tier, setTier] = useState<Tier>(open);
  const unlocks = rules.unlocks ?? "mine";
  return (
    <>
      <p className="panel__hint">
        Eight short fights on one life. Health carries over. Choose each opponent, and after a win keep one unit and one upgrade.
      </p>
      <div className="segmented" role="radiogroup" aria-label="Tier">
        {TIERS.map((t) => (
          <button key={t} role="radio" aria-checked={t === tier} disabled={t > open} className={`segmented__opt${t === tier ? " segmented__opt--on" : ""}`} onClick={() => setTier(t)}>
            {t > open ? "🔒 " : ""}{TIER_NAME[t]}
          </button>
        ))}
      </div>
      <p className="run-note">
        {open < TIERS.length && `Win all eight on ${TIER_NAME[open]} to open ${TIER_NAME[(open + 1) as Tier]}. `}
        {scoreText(best)}.
      </p>
      <span className="match-settings__label">Upgrades you can be offered</span>
      <div className="segmented" role="radiogroup" aria-label="Unlocks">
        {UNLOCK_OPTIONS.map((o) => (
          <button key={o.id} role="radio" aria-checked={o.id === unlocks} className={`segmented__opt${o.id === unlocks ? " segmented__opt--on" : ""}`} onClick={() => onUnlocks(o.id)}>
            {o.label}
          </button>
        ))}
      </div>
      <p className="run-note">{UNLOCK_OPTIONS.find((o) => o.id === unlocks)?.hint}.</p>
      <button className="primary-btn primary-btn--wide" onClick={() => onStart(newRun(tier, { unlocks: rules.unlocks, easy: rules.easy }))}>
        Start the run
      </button>
    </>
  );
}

function PickCommander({ run, onRun }: { run: Gauntlet; onRun: (run: Gauntlet) => void }) {
  const offers = useMemo(() => runCommanders(run), [run]);
  const [id, setId] = useState<string | null>(null);
  const chosen = getCommander(id ?? undefined);
  return (
    <>
      <h3 className="run-title">Choose a commander for the whole run</h3>
      <div className="run-options" role="radiogroup" aria-label="Commander">
        {offers.map((c) => (
          <Option key={c.id} wide on={c.id === id} onPick={() => setId(c.id)}>
            <span className="run-option__icon" aria-hidden="true">{c.icon}</span>
            <span><strong>{c.name}</strong><small>{c.description}</small></span>
          </Option>
        ))}
      </div>
      <button className="primary-btn primary-btn--wide" disabled={!chosen} onClick={() => chosen && onRun({ ...run, commander: chosen.id, stage: "choose" })}>
        {chosen ? `Take ${chosen.icon} ${chosen.name}` : "Tap a commander"}
      </button>
    </>
  );
}

const foeHealth = (foe: Foe, fight: number) => Math.round(START_ROWS[fight].hp * (foe.id === "swarm" ? SWARM_HP : 1));

function ChooseFoe({ run, onFight }: { run: Gauntlet; onFight: (run: Gauntlet) => void }) {
  const choices = useMemo(() => choicesFor(run), [run]);
  const [at, setAt] = useState<number | null>(null);
  const picked = at === null ? null : choices[at];
  return (
    <>
      <h3 className="run-title">{fightLabel(run.fight)}: choose your opponent</h3>
      {!!run.gold && <p className="run-note">You start this fight with {run.gold} more <Coin />.</p>}
      <div className="run-options run-options--two" role="radiogroup" aria-label="Opponent">
        {choices.map(({ foe, reward }, i) => {
          const r = rewardInfo(reward);
          return (
            <Option key={foe.id} on={i === at} onPick={() => setAt(i)}>
              <strong className="run-foe__name">{foe.icon} {foe.name}</strong>
              <span className="run-foe__units" aria-hidden="true">
                {foe.id === "mirror"
                  ? run.unit && <UnitPortrait unitKey={run.unit.key} side={ENEMY} size={34} merges={run.unit.merges} />
                  : foe.units.slice(0, 4).map((k) => <UnitPortrait key={k} unitKey={k} side={ENEMY} size={26} />)}
              </span>
              <small>{foe.blurb}</small>
              <small>♥ {foeHealth(foe, run.fight)}</small>
              {run.fight < FIGHTS - 1 && (
                <span className="run-reward">
                  <b>{r.icon} {r.name}</b>
                  <small>{r.text}</small>
                </span>
              )}
            </Option>
          );
        })}
      </div>
      <button className="primary-btn primary-btn--wide" disabled={!picked} onClick={() => picked && onFight(startFight(run, picked.foe, picked.reward))}>
        {picked ? `⚔ Fight ${picked.foe.name}` : "Tap an opponent"}
      </button>
    </>
  );
}

function Resume({ run, onFight }: { run: Gauntlet; onFight: (run: Gauntlet) => void }) {
  const foe = getFoe(run.foe);
  return (
    <>
      <h3 className="run-title">{fightLabel(run.fight)}: {foe?.icon} {foe?.name}</h3>
      <button className="primary-btn primary-btn--wide" onClick={() => onFight(run)} autoFocus>
        Continue from round {run.match?.round ?? 1}
      </button>
    </>
  );
}

const keptPower = (u: KeptUnit) => Math.max(1, u.atk) * u.hp;

function Spoils({ run, onRun }: { run: Gauntlet; onRun: (run: Gauntlet) => void }) {
  const { units, upgrades } = run.spoils!;
  const [unit, setUnit] = useState<number | null>(units.length === 1 ? 0 : null);
  const [upgrade, setUpgrade] = useState<string | null>(upgrades.length === 1 ? upgrades[0] : null);
  const order = useMemo(() => units.map((_, i) => i).sort((a, b) => keptPower(units[b]) - keptPower(units[a])), [units]);
  const foe = getFoe(run.foe);
  const reward = run.reward && rewardInfo(run.reward);
  const ready = unit !== null && (upgrade !== null || upgrades.length === 0);
  return (
    <>
      <h3 className="run-title">{foe?.icon} {foe?.name} beaten</h3>
      <p className="run-note">
        You heal {healAfter(run)}.{reward && <> Reward: {reward.icon} <b>{reward.name}</b>. {reward.text}</>}
      </p>
      <span className="match-settings__label">Keep one unit (it drops to half its levels, as shown)</span>
      <div className="run-options run-options--units" role="radiogroup" aria-label="Unit to keep">
        {order.map((i) => (
          <Option key={i} on={i === unit} onPick={() => setUnit(i)}>
            <UnitPortrait unitKey={units[i].key} side={PLAYER} size={34} merges={units[i].merges} />
            <strong>{UNITS[units[i].key].name}</strong>
            <small>Lv {levelOf(units[i].merges)} · ⚔{units[i].atk} ♥{units[i].hp}</small>
          </Option>
        ))}
      </div>
      {upgrades.length > 0 && (
        <>
          <span className="match-settings__label">Keep one upgrade</span>
          <div className="run-options" role="radiogroup" aria-label="Upgrade to keep">
            {upgrades.map((id) => {
              const a = getAugment(id)!;
              return (
                <Option key={id} wide on={id === upgrade} onPick={() => setUpgrade(id)}>
                  <span className="run-option__icon" aria-hidden="true">{a.icon}</span>
                  <span><strong className={`run-rarity--${rarityOf(a)}`}>{a.name}</strong><small>{a.description}</small></span>
                </Option>
              );
            })}
          </div>
        </>
      )}
      <button className="primary-btn primary-btn--wide run-go" disabled={!ready} onClick={() => ready && onRun(takeSpoils(run, unit!, upgrade ?? undefined))}>
        {ready ? "Carry on" : unit === null ? "Choose a unit to keep" : "Choose an upgrade to keep"}
      </button>
    </>
  );
}

function Over({ run, best, xp, onProgress, onAgain }: { run: Gauntlet; best: number; xp?: XpAward; onProgress: () => void; onAgain: () => void }) {
  const foe = getFoe(run.foe);
  return (
    <>
      <h3 className="run-title run-title--big">{run.won ? "🏆 Gauntlet complete!" : foe ? `Beaten by ${foe.name}` : "Run over"}</h3>
      <p className="run-note">
        {run.fight} of {FIGHTS} fights won in {run.rounds} {run.rounds === 1 ? "round" : "rounds"}. {scoreText(best)}.
      </p>
      {xp && <XpResult award={xp} onOpen={onProgress} what="run" />}
      <button className="primary-btn primary-btn--wide" onClick={onAgain}>New run</button>
    </>
  );
}

