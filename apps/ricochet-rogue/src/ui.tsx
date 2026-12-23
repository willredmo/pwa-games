import { type ReactNode, useState } from "react";
import { KINDS, PERKS, type Kind, type Loadout, type PerkId, type Perks, type Reward, rewardColor, rewardDesc, rewardTitle } from "./game/content";

/** A folded paper diamond in a colour (projectile icon). */
export function Diamond({ color, size = 14 }: { color: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-10 -10 20 20" aria-hidden="true">
      <path d="M0 -9 L9 0 L0 9 L-9 0 Z" fill={color} />
      <path d="M-9 0 L0 9 L0 -9 Z" fill="rgba(0,0,0,0.16)" />
    </svg>
  );
}

export function Heart({ on }: { on: boolean }) {
  return (
    <svg width="17" height="15" viewBox="0 0 20 18" aria-hidden="true">
      <path d="M10 17 L1.8 8.6 A4.9 4.9 0 0 1 10 3.4 A4.9 4.9 0 0 1 18.2 8.6 Z" fill={on ? "#e63946" : "#d8cdb9"} />
      <path d="M10 17 L10 3.4 A4.9 4.9 0 0 1 18.2 8.6 Z" fill="rgba(0,0,0,0.14)" />
    </svg>
  );
}

export function Coin() {
  return (
    <svg width="14" height="14" viewBox="-9 -9 18 18" aria-hidden="true">
      <path d="M8 0 L5.7 5.7 L0 8 L-5.7 5.7 L-8 0 L-5.7 -5.7 L0 -8 L5.7 -5.7 Z" fill="#e9c46a" />
      <path d="M-8 0 L8 0 L5.7 5.7 L0 8 L-5.7 5.7 Z" fill="rgba(0,0,0,0.1)" />
    </svg>
  );
}

export function PauseIcon() {
  return (
    <svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true">
      <rect x="1" y="0" width="3.5" height="16" fill="currentColor" />
      <rect x="9.5" y="0" width="3.5" height="16" fill="currentColor" />
    </svg>
  );
}

export function Hud(p: { label: string; title: string; onPause: () => void; right: ReactNode }) {
  return (
    <header className="hud">
      <div className="hud-card">
        <button className="pause" onClick={p.onPause} aria-label="Pause">
          <PauseIcon />
        </button>
        <div className="hud-text">
          <div className="hud-label">{p.label}</div>
          <div className="hud-title">{p.title}</div>
        </div>
      </div>
      <div className="hud-right">{p.right}</div>
    </header>
  );
}

export function Tray(p: {
  loadout: Loadout;
  order: Kind[];
  perks: Perks;
  onFront: (k: Kind) => void;
  busy: boolean;
  speed: number;
  onSpeed: () => void;
  onRecall: () => void;
}) {
  const [tip, setTip] = useState<PerkId | null>(null);
  const kinds = p.order.filter((k) => p.loadout[k] > 0);
  const perks = (Object.keys(p.perks) as PerkId[]).filter((id) => (p.perks[id] ?? 0) > 0);
  return (
    <footer className="tray">
      <div className="tray-sheet">
        <div className="chips" role="list" aria-label="Volley, in firing order">
          {kinds.map((k, i) => (
            <button key={k} className={"chip" + (i === 0 ? " first" : "")} role="listitem" disabled={p.busy || i === 0} onClick={() => p.onFront(k)} title={i === 0 ? "Fires first" : "Tap to fire these first"}>
              <Diamond color={KINDS[k].color} size={18} />
              <span className="chip-n">×{p.loadout[k]}</span>
              <span className="chip-name">{KINDS[k].name}</span>
            </button>
          ))}
        </div>
        <div className="relics">
          {p.busy ? (
            <div className="shot-controls">
              <button className={"pill" + (p.speed > 1 ? " on" : "")} onClick={p.onSpeed}>{p.speed > 1 ? "2× speed" : "1× speed"}</button>
              <button className="pill" onClick={p.onRecall}>Recall</button>
            </div>
          ) : (
            <>
              <span className="relics-label">Relics</span>
              {perks.length === 0 && <span className="relics-none">none yet</span>}
              {perks.map((id) => (
                <button key={id} className="relic" style={{ background: PERKS[id].color }} onClick={() => setTip(tip === id ? null : id)} aria-label={PERKS[id].name}>
                  {PERKS[id].glyph}
                  {(p.perks[id] ?? 0) > 1 && <sub>{p.perks[id]}</sub>}
                </button>
              ))}
            </>
          )}
        </div>
        {tip && !p.busy && (
          <div className="relic-tip" onClick={() => setTip(null)}>
            <b>{PERKS[tip].name}</b> {PERKS[tip].desc}
          </div>
        )}
      </div>
    </footer>
  );
}

export function RewardCard({ r, onPick, price, disabled, sold }: { r: Reward; onPick: () => void; price?: number; disabled?: boolean; sold?: boolean }) {
  return (
    <button className={"card" + (sold ? " sold" : "")} onClick={onPick} disabled={disabled || sold}>
      <span className="card-icon">
        {r.kind === "ball" ? <Diamond color={rewardColor(r)} size={30} /> : <span className="card-glyph" style={{ background: rewardColor(r) }}>{PERKS[r.id].glyph}</span>}
      </span>
      <span className="card-body">
        <span className="card-title">{rewardTitle(r)}</span>
        <span className="card-desc">{rewardDesc(r)}</span>
      </span>
      {price != null && (
        <span className="card-price">
          {sold ? "Sold" : <>{price} <Coin /></>}
        </span>
      )}
    </button>
  );
}

export function Sheet({ title, children, sub }: { title: string; sub?: ReactNode; children: ReactNode }) {
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={title}>
      <div className="sheet">
        <h2>{title}</h2>
        {sub && <p className="sheet-sub">{sub}</p>}
        {children}
      </div>
    </div>
  );
}

export function Help() {
  return (
    <div className="help">
      <p><b>Aim:</b> touch anywhere and drag back, like a slingshot. The dashed line shows where your volley goes. Let go to fire; drag back to where you started to cancel.</p>
      <p><b>Bricks</b> lose 1 per hit (more with Heavy and upgrades) and tear away at 0. Grey striped bricks are armoured: always 1 per hit. Black ✸ bricks explode.</p>
      <p><b>The launcher moves</b> to where your first ball lands.</p>
      <p><b>Run:</b> clear each picture in a few shots. Out of shots costs a heart. Pick a reward after each stage; every fifth is a boss that heals between shots.</p>
      <p><b>Endless:</b> bricks drop a row after every shot. Don't let them reach the bottom.</p>
      <p>Touch <b>+1</b> squares for another ball and gold for coins. Tap a ball type in the tray to fire it first.</p>
    </div>
  );
}
