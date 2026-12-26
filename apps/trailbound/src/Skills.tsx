import { useState } from "react";
import { MAX_RANK, PATHS, SKILL, rowNeeds, spentOn, tradeText, type Path, type Skill, type Stat } from "./data";
import { SKILL_PATH } from "./icons";
import { canLearn, canRefund, canUnlearn, learn, pointsLeft, rank, resetSkills, unlearn, type GameState } from "./sim";
import { Icon, Sheet } from "./ui";

// The skill sheet (four paths of nine skills) and the short offer after a level-up.

const PATH = Object.fromEntries(PATHS.map((p) => [p.id, p]));

/** What a rank does: words, and for trades the numbers too. */
function RankText({ k, n }: { k: Skill; n: number }) {
  const trade = k.trade?.[n - 1];
  return (
    <>
      <span>{k.ranks[n - 1]}{k.cooldown ? ` Every ${k.cooldown}\u00a0s.` : ""}</span>
      {trade && (
        <span className="trade">
          {(Object.entries(trade) as [Stat, number][]).map(([id, v]) => <b key={id} className={v > 0 ? "up" : "down"}>{v > 0 ? "▲" : "▼"} {tradeText(id, v)}</b>)}
        </span>
      )}
    </>
  );
}

const Pips = ({ n }: { n: number }) => (
  <span className="pips" aria-hidden>{Array.from({ length: MAX_RANK }, (_, i) => <i key={i} className={i < n ? "pips--on" : ""} />)}</span>
);

/** The path most points went to; the first one before any did. */
const mainPath = (s: GameState): Path => PATHS.reduce((a, p) => (spentOn(s.skills, p.id) > spentOn(s.skills, a.id) ? p : a), PATHS[0]);

/** Three to choose from: next steps on the main path, and one from elsewhere. */
export function suggest(s: GameState): Skill[] {
  const open = (p: Path) => p.skills.filter((k) => canLearn(s, k.id));
  const spent = PATHS.some((p) => spentOn(s.skills, p.id));
  // A fresh hero gets a taste of three paths.
  if (!spent) return ["whirl", "bolt", "quick"].map((id) => SKILL[id]).filter((k) => canLearn(s, k.id));
  const main = mainPath(s);
  // Finish what is begun, then the highest row.
  const own = open(main).sort((a, b) => rank(s, b.id) - rank(s, a.id) || b.row - a.row);
  // At least one that is new, if there is any.
  const fresh = own.find((k) => !rank(s, k.id));
  const two = fresh && own.indexOf(fresh) > 1 ? [own[0], fresh] : own.slice(0, 2);
  const rest = PATHS.filter((p) => p !== main).sort((a, b) => spentOn(s.skills, b.id) - spentOn(s.skills, a.id)).flatMap(open);
  return [...two, ...rest.slice(0, 3 - two.length)];
}

export function Prompt({ s, onChange, onAll, onLater }: { s: GameState; onChange: () => void; onAll: () => void; onLater: () => void }) {
  const left = pointsLeft(s);
  return (
    <Sheet title={`${left} skill point${left === 1 ? "" : "s"}`} onClose={onLater}>
      <div className="offers">
        {suggest(s).map((k) => {
          const n = rank(s, k.id) + 1;
          return (
            <button key={k.id} className="pick" onClick={() => { if (learn(s, k.id)) onChange(); }}>
              <span className="chip chip--big" style={{ background: k.color }}><Icon d={SKILL_PATH[k.id]} size={24} /></span>
              <span className="pick__main">
                <span className="pick__name">{k.name} <small className="muted">{PATH[k.path].name}, {n === 1 ? "new" : `rank ${n}`}</small></span>
                <RankText k={k} n={n} />
              </span>
            </button>
          );
        })}
      </div>
      <div className="prompt__acts">
        <button className="btn btn--ghost" onClick={onAll}>All skills</button>
        <button className="btn btn--ghost" onClick={onLater}>Later</button>
      </div>
    </Sheet>
  );
}

export function SkillSheet({ s, onChange, onClose }: { s: GameState; onChange: () => void; onClose: () => void }) {
  const [path, setPath] = useState(() => mainPath(s));
  const [picked, setPicked] = useState(() => suggest(s).find((k) => k.path === path.id) ?? path.skills[0]);
  const left = pointsLeft(s);
  const spent = spentOn(s.skills, path.id);
  const calm = canRefund(s);
  const any = Object.keys(s.skills).length > 0;
  const n = rank(s, picked.id);
  const short = rowNeeds[picked.row] - spent;

  return (
    <Sheet title="Skills" onClose={onClose}>
      <div className="points">
        <span aria-live="polite"><b>{left}</b> point{left === 1 ? "" : "s"} left</span>
        <button className="btn btn--sm" disabled={!any || !calm} onClick={() => { if (resetSkills(s)) onChange(); }}>Take all back</button>
      </div>
      <div className="tabs tabs--four" role="tablist" aria-label="Paths">
        {PATHS.map((p) => (
          <button
            key={p.id}
            role="tab"
            aria-selected={p === path}
            aria-label={`${p.name}, ${spentOn(s.skills, p.id)} points`}
            className={`tabs__b ${p === path ? "tabs__b--on" : ""}`}
            style={p === path ? { boxShadow: `inset 0 -4px 0 ${p.color}` } : undefined}
            onClick={() => { setPath(p); setPicked(p.skills.find((k) => canLearn(s, k.id)) ?? p.skills[0]); }}
          >
            {p.name}<small>{spentOn(s.skills, p.id)}</small>
          </button>
        ))}
      </div>
      <p className="note">{path.blurb}</p>

      <section className="detail" aria-label={picked.name}>
        <div className="detail__head">
          <span className="chip chip--big" style={{ background: picked.color }}><Icon d={SKILL_PATH[picked.id]} size={24} /></span>
          <div className="gear__info">
            <div className="gear__name">{picked.name}</div>
            <div className="muted">{n ? `Rank ${n} of ${MAX_RANK}` : "Not learned"}</div>
          </div>
        </div>
        {n > 0 && <div className="rank"><h4>Now</h4><RankText k={picked} n={n} /></div>}
        {n < MAX_RANK && <div className="rank"><h4>{n ? `At rank ${n + 1}` : "At rank 1"}</h4><RankText k={picked} n={n + 1} /></div>}
        <div className="detail__acts">
          {n > 0 && <button className="btn btn--sm minus" disabled={!canUnlearn(s, picked.id)} onClick={() => { if (unlearn(s, picked.id)) onChange(); }} aria-label={`Take a point back from ${picked.name}`}>−</button>}
          <button className="btn btn--sm btn--gold" disabled={!canLearn(s, picked.id)} onClick={() => { if (learn(s, picked.id)) onChange(); }}>
            {n >= MAX_RANK ? "Highest rank" : short > 0 ? `Needs ${short} more in ${path.name}` : left < 1 ? "No points left" : n ? "Upgrade" : "Learn"}
          </button>
        </div>
        {n > 0 && !calm ? <p className="muted">Points can't be taken back while a creature is after you.</p>
          : n > 0 && !canUnlearn(s, picked.id) && <p className="muted">A skill in a later row needs this point.</p>}
      </section>

      <div className="tree">
        {rowNeeds.map((need, row) => (
          <div key={row} className="tree">
            {spent < need && <div className="tree__need">{need} points in {path.name}</div>}
            <div className="tree__row">
              {path.skills.filter((k) => k.row === row).map((k) => {
                const r = rank(s, k.id);
                return (
                  <button
                    key={k.id}
                    className={`node ${spent < need ? "node--shut" : ""} ${k === picked ? "node--pick" : ""}`}
                    aria-pressed={k === picked}
                    aria-label={`${k.name}, ${r ? `rank ${r} of ${MAX_RANK}` : "not learned"}${spent < need ? ", locked" : ""}`}
                    onClick={() => setPicked(k)}
                  >
                    <span className="chip" style={{ background: k.color }}><Icon d={SKILL_PATH[k.id]} size={28} /></span>
                    <span className="node__name">{k.name}</span>
                    <Pips n={r} />
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <p className="note">Skills work on their own. Their damage is a share of your average hit, attack speed and critical chance included. You can move points around whenever no creature is after you.</p>
    </Sheet>
  );
}
