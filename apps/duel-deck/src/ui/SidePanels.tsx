import { getAugment, rarityOf, stacked, upgradeText, type AugmentState } from "../game/augments";
import type { Live } from "../game/describe";
import { getCommander } from "../game/commanders";
import { nextAugmentRound } from "../game/match";
import type { MatchStats } from "../game/stats";
import { NowLine } from "./Overlays";

// Wide desktop screens only (CSS hides these below 1100px): the space either
// side of the board holds what otherwise sits behind the Upgrades button and
// the end screen — each side's upgrades, and your running match tallies.

function CommanderLine({ state }: { state: AugmentState }) {
  const c = getCommander(state.commander);
  if (!c) return null;
  return (
    <>
      <h3 className="side-panel__heading">Commander</h3>
      <div className="side-upgrade side-upgrade--gold">
        <span className="side-upgrade__head"><span aria-hidden="true">{c.icon}</span> {c.name}</span>
        <span className="side-upgrade__desc">{c.description}</span>
        <span className="side-upgrade__desc">
          <b>{c.power.icon} {c.power.name}</b> {c.power.description}{state.powerOn ? " (on this round)" : ""}
        </span>
      </div>
    </>
  );
}

function UpgradeList({ state, live, empty }: { state: AugmentState; live: Live; empty: string }) {
  if (state.active.length === 0) return <p className="side-panel__empty">{empty}</p>;
  return (
    <ul className="side-panel__upgrades">
      {stacked(state.active).map(([id, n]) => {
        const def = getAugment(id);
        if (!def) return null;
        return (
          <li key={id} className={`side-upgrade side-upgrade--${rarityOf(def)}`}>
            <span className="side-upgrade__head">
              <span aria-hidden="true">{def.icon}</span> {def.name}
              {n > 1 && <b className="upgrade-count"> ×{n}</b>}
            </span>
            <span className="side-upgrade__desc">{upgradeText(def, live.startHp)}</span>
            <NowLine a={def} live={live} />
          </li>
        );
      })}
    </ul>
  );
}

export function SidePanels({
  player,
  enemy,
  live,
  stats,
  difficulty,
}: {
  player: AugmentState;
  enemy: AugmentState;
  live: { player: Live; enemy: Live };
  stats: MatchStats;
  difficulty: string;
}) {
  const rows: [string, string | number][] = [
    ["Rounds won · lost", `${stats.won} · ${stats.lost}${stats.drawn ? ` · ${stats.drawn} drawn` : ""}`],
    ["HP dealt · taken", `${stats.poolDealt} · ${stats.poolTaken}`],
    ["Kills · losses", `${stats.kills} · ${stats.losses}`],
    ["Blocked · healed", `${stats.unitBlocked ?? 0} · ${stats.unitHealing ?? 0}`],
    ["Biggest hit", stats.biggestHit ? `${stats.biggestHit.amount} (${stats.biggestHit.name})` : "—"],
    ["Win streak", `${stats.streak} (best ${stats.bestStreak})`],
  ];
  return (
    <>
      <aside className="side-panel side-panel--player" aria-label="Your upgrades and match stats">
        <h2 className="side-panel__title">You</h2>
        <h3 className="side-panel__heading">Upgrades</h3>
        <CommanderLine state={player} />
        <UpgradeList state={player} live={live.player} empty={`None yet. The first comes in round ${nextAugmentRound(1, player)}.`} />
        <h3 className="side-panel__heading">This match</h3>
        <dl className="side-panel__stats">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </aside>
      <aside className="side-panel side-panel--enemy" aria-label="Enemy upgrades">
        <h2 className="side-panel__title">Enemy · {difficulty}</h2>
        <h3 className="side-panel__heading">Upgrades</h3>
        <CommanderLine state={enemy} />
        <UpgradeList state={enemy} live={live.enemy} empty="None yet." />
      </aside>
    </>
  );
}
