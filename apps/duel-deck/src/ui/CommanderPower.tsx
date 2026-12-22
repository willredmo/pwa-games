import { getCommander } from "../game/commanders";
import { CommanderPortrait } from "./CommanderPortrait";

// The commander's power on the build screen (2026-12-22): a button in the HUD
// row (portrait, the power's icon, rounds until it's ready) that opens a sheet
// with the commander's rule and power and a Use button.

export function PowerButton({ id, readyIn, on, onOpen }: { id: string; readyIn: number; on: boolean; onOpen: () => void }) {
  const c = getCommander(id);
  if (!c) return null;
  const ready = readyIn <= 0 && !on;
  return (
    <button
      className={`ghost-btn power-btn${ready ? " power-btn--ready" : ""}${on ? " power-btn--on" : ""}`}
      onClick={onOpen}
      title={on ? `${c.power.name}: on this round` : ready ? `${c.power.name} is ready` : `${c.power.name}: ready in ${readyIn} round${readyIn === 1 ? "" : "s"}`}
    >
      <CommanderPortrait id={id} icon={c.icon} size={20} className="power-btn__face" />
      <span className="power-btn__icon" aria-hidden="true">{c.power.icon}</span>
      <span className="hud__long">{c.power.name}</span>
      {!ready && <span className="power-btn__n">{on ? "ON" : readyIn}</span>}
    </button>
  );
}

export function PowerPanel(p: {
  id: string;
  /** Rounds until it can be fired (0 = now). */
  readyIn: number;
  /** Fired this round already. */
  used: boolean;
  /** It can't do anything right now (an empty row). */
  blocked?: string;
  foe?: boolean;
  onUse?: () => void;
  onClose: () => void;
}) {
  const c = getCommander(p.id);
  if (!c) return null;
  const can = !p.foe && !p.used && p.readyIn <= 0 && !p.blocked && !!p.onUse;
  return (
    <div className="overlay" onClick={p.onClose} onKeyDown={(e) => e.key === "Escape" && p.onClose()}>
      <div className="panel panel--center power-panel" role="dialog" aria-labelledby="power-title" onClick={(e) => e.stopPropagation()}>
        <div className="power-panel__head">
          <CommanderPortrait id={p.id} icon={c.icon} foe={p.foe} size={84} className="power-panel__face" />
          <div>
            <small className="power-panel__who">{p.foe ? "Enemy commander" : "Your commander"}</small>
            <h2 id="power-title">{c.name}</h2>
            <p className="power-panel__rule">{c.description}</p>
          </div>
        </div>
        <div className={`power-panel__power${can ? " power-panel__power--ready" : ""}`}>
          <strong>
            {c.power.icon} {c.power.name}
          </strong>
          <span>{c.power.description}</span>
          <small>Ready from round 3, then 5 rounds after each use.</small>
        </div>
        <div className="confirm-actions">
          <button className="ghost-btn" onClick={p.onClose} autoFocus>
            Close
          </button>
          {!p.foe && (
            <button className="primary-btn" onClick={() => can && p.onUse?.()} disabled={!can}>
              {p.used
                ? c.power.when === "round"
                  ? "On this round"
                  : "Used this round"
                : p.readyIn > 0
                  ? `Ready in ${p.readyIn} round${p.readyIn === 1 ? "" : "s"}`
                  : p.blocked ?? `Use ${c.power.name}`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
