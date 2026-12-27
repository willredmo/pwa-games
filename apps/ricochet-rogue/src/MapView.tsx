import type { MapNode, RunState } from "./game/run";
import { actName, MOD_INFO, nodeLabel, reachable } from "./game/run";
import { designById } from "./game/designs";

const GLYPH: Record<MapNode["type"], string> = { fight: "✂", elite: "✦", shop: "¢", rest: "⚒︎", event: "?", treasure: "★", boss: "♛", final: "❂" };
const ROW_H = 74;

/** The act map: a folded paper strip, read bottom to top. */
export function MapView({ run, onChoose }: { run: RunState; onChoose: (id: number) => void }) {
  const can = reachable(run);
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
              style={{ left: `${p.x}%`, top: p.y }} disabled={!open} onClick={() => onChoose(n.id)}
              aria-label={`${nodeLabel[n.type]}${n.type === "fight" || n.type === "elite" ? ": " + title : ""}${n.mods?.length ? ", " + n.mods.map((m) => MOD_INFO[m].name).join(", ") : ""}${open ? "" : done ? ", visited" : ", not reachable yet"}`}>
              <span className="node-glyph">{GLYPH[n.type]}</span>
              <span className="node-label">{n.type === "fight" ? title : nodeLabel[n.type]}{n.mods?.length ? <small>{n.mods.map((m) => MOD_INFO[m].name).join(" · ")}</small> : null}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
