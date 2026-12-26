import { type ReactNode, useEffect, useState } from "react";
import { onAchievement } from "./game/meta";
import { KINDS, PERKS, RARITY_COLOR, type Kind, type Loadout, type PerkId, type Perks, type Reward, rewardColor, rewardDesc, rewardTitle } from "./game/content";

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
  upgrades?: Kind[];
  onFront: (k: Kind) => void;
  busy: boolean;
  speed: number;
  onSpeed: () => void;
  onRecall: () => void;
}) {
  const [tip, setTip] = useState<{ t: string; d: string } | null>(null);
  const kinds = p.order.filter((k) => p.loadout[k] > 0);
  const perks = (Object.keys(p.perks) as PerkId[]).filter((id) => (p.perks[id] ?? 0) > 0);
  return (
    <footer className="tray">
      <div className="tray-sheet">
        <div className="chips" role="list" aria-label="Volley, in firing order">
          {kinds.map((k, i) => {
            const up = p.upgrades?.includes(k);
            return (
              <button key={k} className={"chip" + (i === 0 ? " first" : "")} role="listitem" disabled={p.busy}
                onClick={() => (i === 0 ? setTip({ t: KINDS[k].name + (up ? "+" : ""), d: up ? KINDS[k].up : KINDS[k].desc }) : p.onFront(k))}
                aria-label={`${p.loadout[k]} ${KINDS[k].name}${up ? " upgraded" : ""}${i === 0 ? ", fires first" : ", tap to fire first"}`}>
                <Diamond color={KINDS[k].color} size={18} />
                <span className="chip-n">×{p.loadout[k]}</span>
                <span className="chip-name">{KINDS[k].name}{up ? "+" : ""}</span>
              </button>
            );
          })}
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
                <button key={id} className="relic" style={{ background: RARITY_COLOR[PERKS[id].rarity] }} onClick={() => setTip(tip?.t === PERKS[id].name ? null : { t: PERKS[id].name, d: PERKS[id].desc })} aria-label={PERKS[id].name}>
                  {PERKS[id].glyph}
                  {(p.perks[id] ?? 0) > 1 && <sub>{p.perks[id]}</sub>}
                </button>
              ))}
            </>
          )}
        </div>
        {tip && !p.busy && (
          <div className="relic-tip" onClick={() => setTip(null)}>
            <b>{tip.t}</b> {tip.d}
          </div>
        )}
      </div>
    </footer>
  );
}

export function RewardCard({ r, onPick, price, disabled, sold }: { r: Reward; onPick: () => void; price?: number; disabled?: boolean; sold?: boolean }) {
  const rarity = r.kind === "perk" ? PERKS[r.id].rarity : null;
  return (
    <button className={"card" + (sold ? " sold" : "") + (rarity ? " r-" + rarity : "")} onClick={onPick} disabled={disabled || sold}>
      <span className="card-icon">
        {r.kind === "perk" ? <span className="card-glyph" style={{ background: rewardColor(r) }}>{PERKS[r.id].glyph}</span>
          : <span className="card-ball"><Diamond color={rewardColor(r)} size={30} />{r.kind === "upgrade" && <b>+</b>}</span>}
      </span>
      <span className="card-body">
        <span className="card-title">{rewardTitle(r)}{rarity && rarity !== "common" && <small className="rarity">{rarity}</small>}</span>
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

export function Sheet({ title, children, sub, onClose, wide }: { title: string; sub?: ReactNode; children: ReactNode; onClose?: () => void; wide?: boolean }) {
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className={"sheet" + (wide ? " wide" : "")} onClick={(e) => e.stopPropagation()}>
        {onClose && <button className="sheet-x" onClick={onClose} aria-label="Close">✕</button>}
        <h2>{title}</h2>
        {sub && <div className="sheet-sub">{sub}</div>}
        {children}
      </div>
    </div>
  );
}

/** A small note that slides in at the top (achievements, chests). */
export function Toasts() {
  const [list, setList] = useState<{ id: number; text: string; sub: string }[]>([]);
  useEffect(() => {
    let n = 0;
    const push = (text: string, sub: string) => {
      const id = ++n;
      setList((l) => [...l, { id, text, sub }]);
      window.setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), 3200);
    };
    toastFn = push;
    onAchievement((a) => push(`Achievement: ${a.name}`, a.desc));
    return () => { toastFn = null; onAchievement(null); };
  }, []);
  return (
    <div className="toasts" aria-live="polite">
      {list.map((t) => <div key={t.id} className="toast"><b>{t.text}</b><span>{t.sub}</span></div>)}
    </div>
  );
}
let toastFn: ((text: string, sub: string) => void) | null = null;
export const toast = (text: string, sub = "") => toastFn?.(text, sub);

export function Help() {
  return (
    <div className="help">
      <p><b>Aim:</b> touch anywhere and drag down, like a slingshot: the balls fly the opposite way. The dashed line shows where they go. Let go to fire; slide back up to where you started to cancel. (Prefer pointing at the target? Settings → Aim → Aim at finger.)</p>
      <p><b>Bricks</b> lose 1 per hit (more with Heavy, relics and upgrades) and tear away at 0. The launcher moves to where your first ball lands.</p>
      <p><b>Special bricks:</b> striped grey card stock takes 1 per hit · ✸ firecrackers explode · ¢ purses drop coins · ↻ folded paper heals if you miss it · a shiny foil edge blocks hits from that side · ● ink shortens your aim · ✿ seed packets sprout · dashed ghost paper is only there every other shot · striped mirrors split a ball · a key opens the chest.</p>
      <p><b>Run:</b> three acts, each a map: pick your path to the boss. Clear each picture in a few shots; out of shots costs a heart and gives you 2 more. Bosses show their next move above the board.</p>
      <p><b>Endless:</b> bricks drop a row after every shot. Don't let them reach the bottom.</p>
      <p>Touch <b>+1</b> squares for another ball and gold for coins. Tap a ball type in the tray to fire it first.</p>
    </div>
  );
}
