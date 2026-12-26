// Dev-only stage viewer (?dev=stages): every design with its brick numbers
// at the health a fight in the middle of its act would have.

import { ALL_DESIGNS } from "./game/designs";
import { buildDesign } from "./game/stages";
import { stageTotal } from "./game/run";
import { DesignCanvas } from "./Menus";

export const showDevStages = (): boolean =>
  typeof location !== "undefined" &&
  new URLSearchParams(location.search).get("dev") === "stages" &&
  (import.meta.env.DEV || location.hostname.includes("--"));

export function DevStages() {
  return (
    <main className="dev-stages">
      <h1>Stages ({ALL_DESIGNS.length})</h1>
      <p>Health as a fight at depth (act − 1) × 7 + 3, Crease 0, no relics, × design hp. Grey = wall.</p>
      <div className="dev-grid">
        {ALL_DESIGNS.map((d) => {
          const raw = buildDesign(d, false);
          const depth = (d.act - 1) * 7 + 3;
          const total = Math.round(stageTotal(depth, "fight", 0, {}) * (d.hp ?? 1));
          const sumV = raw.reduce((s, b) => s + (b.v ?? 0), 0) || 1;
          const nums = raw.map((b) => (b.v == null || b.type === "wall" ? null : Math.max(1, Math.round((b.v * total) / sumV))));
          const count = nums.filter((n) => n != null).length;
          return (
            <section key={d.id} className="dev-card">
              <DesignCanvas d={d} width={320} numbers={nums} label={d.name} />
              <h2>{d.name} <small>{d.id}</small></h2>
              <p>Act {d.act}{d.boss ? " · gold core" : ""}{d.hp ? ` · hp ×${d.hp}` : ""} · {count} bricks · total {total}</p>
            </section>
          );
        })}
      </div>
    </main>
  );
}
