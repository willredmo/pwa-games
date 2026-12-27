import { useState } from "react";
import type { MapNode, RunState } from "./game/run";
import { actName, MOD_INFO, nodeLabel, reachable } from "./game/run";
import { designById } from "./game/designs";
import { INTENTS, envById } from "./game/boss";
import { DesignCanvas } from "./Menus";
import { Sheet } from "./ui";

const ABOUT: Partial<Record<MapNode["type"], string>> = {
  shop: "Spend coins on balls, relics and upgrades.",
  rest: "Mend a heart, upgrade a ball, or take an extra shot for the rest of the act.",
  event: "Something unexpected, with a choice to make.",
  treasure: "A free relic.",
};

const GLYPH: Record<MapNode["type"], string> = { fight: "✂", elite: "✦", shop: "¢", rest: "⚒︎", event: "?", treasure: "★", boss: "♛", final: "❂" };
const ROW_H = 74;

/** The act map: a folded paper strip, read bottom to top. */
export function MapView({ run, onChoose }: { run: RunState; onChoose: (id: number) => void }) {
  const can = reachable(run);
  const [peek, setPeek] = useState<number | null>(null);
  const label = (n: MapNode) => (n.type === "final" ? actName(run, 4) : nodeLabel[n.type]);
  const rows = Math.max(...run.map.map((n) => n.row)) + 1;
  const h = rows * ROW_H + 30;
  const pos = (n: MapNode) => ({ x: 8 + n.x * 84, y: h - 40 - n.row * ROW_H });
  return (
    <div className="map-wrap">
      <div className="map-head">
        <span className="map-act">Act {run.act === 4 ? "IV" : ["", "I", "II", "III"][run.act]}</span>
        <span className="map-name">{actName(run, run.act)}</span>
        <span className="map-hint">{can.length ? "Choose where to go next" : ""}</span>
      </div>
      <div className="map" style={{ height: h }}>
        <svg className="map-lines" viewBox={`0 0 100 ${h}`} preserveAspectRatio="none" aria-hidden="true">
          {run.map.flatMap((n) => n.next.map((m) => {
            const a = pos(n), b = pos(run.map[m]);
            const walked = run.visited.includes(n.id) && run.visited.includes(m);
            return <line key={n.id + "-" + m} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={walked ? "walked" : ""} vectorEffect="non-scaling-stroke" />;
          }))}
        </svg>
        {run.map.map((n) => {
          const p = pos(n), open = can.includes(n.id), done = run.visited.includes(n.id), here = run.at === n.id;
          const title = n.design && n.type !== "boss" ? designById(n.design).name : nodeLabel[n.type];
          return (
            <button key={n.id} className={`node n-${n.type}${open ? " open" : ""}${done ? " done" : ""}${here ? " here" : ""}`}
              style={{ left: `${p.x}%`, top: p.y }} disabled={!open} onClick={() => setPeek(n.id)}
              aria-label={`${nodeLabel[n.type]}${n.type === "fight" || n.type === "elite" ? ": " + title : ""}${n.mods?.length ? ", " + n.mods.map((m) => MOD_INFO[m].name).join(", ") : ""}${open ? "" : done ? ", visited" : ", not reachable yet"}`}>
              <span className="node-glyph">{GLYPH[n.type]}</span>
              <span className="node-label">{n.type === "fight" ? title : label(n)}{n.mods?.length ? <small>{n.mods.map((m) => MOD_INFO[m].name).join(" · ")}</small> : null}</span>
            </button>
          );
        })}
      </div>
      {peek != null && <Preview run={run} n={run.map[peek]} label={label(run.map[peek])} onGo={() => { const id = peek; setPeek(null); onChoose(id); }} onClose={() => setPeek(null)} />}
    </div>
  );
}

/** What's at a stop before you commit to it: the stage's picture, its modifiers, or the boss and its moves. */
function Preview({ run, n, label, onGo, onClose }: { run: RunState; n: MapNode; label: string; onGo: () => void; onClose: () => void }) {
  const env = envById(run.env);
  const boss = n.type === "boss" ? env.bosses[run.act - 1] : n.type === "final" ? env.final[0] : null;
  const designId = boss?.design ?? n.design;
  const d = designId ? designById(designId) : null;
  const title = boss ? boss.name : d && (n.type === "fight" || n.type === "elite") ? d.name : label;
  const kind = n.type === "elite" ? "Elite · tougher, with a gold core and a modifier" : n.type === "fight" ? "Fight" : n.type === "boss" ? "Boss" : n.type === "final" ? "Final boss · three phases" : label;
  return (
    <Sheet title={title} sub={kind} onClose={onClose}>
      {d && (
        <div className="peek-pic">
          <DesignCanvas d={d} width={260} height={200} mirror={!!n.mirror && !boss} label={`Picture: ${title}`} />
        </div>
      )}
      {!d && ABOUT[n.type] && <p className="sheet-note">{ABOUT[n.type]}</p>}
      {boss && (
        <>
          <p className="sheet-note">{boss.desc}</p>
          <ul className="peek-list">
            {boss.intents.map((i) => <li key={i}><b>{INTENTS[i].name}</b> {INTENTS[i].desc}</li>)}
          </ul>
        </>
      )}
      {!!n.mods?.length && (
        <ul className="peek-list">
          {n.mods.map((m) => <li key={m} className="mod"><b>{MOD_INFO[m].name}</b> {MOD_INFO[m].desc}</li>)}
        </ul>
      )}
      {(n.type === "fight" || n.type === "elite") && <p className="sheet-note">Special bricks are folded in when the stage starts.</p>}
      <div className="row">
        <button className="btn ghost" onClick={onClose}>Back</button>
        <button className="btn" onClick={onGo}>{n.type === "fight" || n.type === "elite" || boss ? "Play" : "Go"}</button>
      </div>
    </Sheet>
  );
}
