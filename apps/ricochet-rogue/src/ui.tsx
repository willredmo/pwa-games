import { type ReactNode, type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import { reducedMotion } from "./settings";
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

/**
 * FLIP: when the children of `ref` (each with a data-key) change order, slide
 * each one from where it was to where it is now. Transform only (iOS-friendly);
 * with reduced motion they just snap. `lifted` gets a small rise as it moves.
 */
export function useFlip(ref: RefObject<HTMLElement | null>, dep: string, lifted?: string | null) {
  const prev = useRef(new Map<string, { left: number; top: number }>());
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // positions relative to the list, so a sheet sliding in doesn't count as a move
    const box = el.getBoundingClientRect();
    const next = new Map<string, { left: number; top: number }>();
    const kids = Array.from(el.children) as HTMLElement[];
    for (const c of kids) {
      const k = c.dataset.key;
      if (!k) continue;
      c.getAnimations?.().forEach((a) => a.cancel());
      const r = c.getBoundingClientRect();
      next.set(k, { left: r.left - box.left + el.scrollLeft, top: r.top - box.top + el.scrollTop });
    }
    if (!reducedMotion()) for (const c of kids) {
      const k = c.dataset.key, was = k ? prev.current.get(k) : null, now = k ? next.get(k) : null;
      if (!was || !now || typeof c.animate !== "function") continue;
      const dx = was.left - now.left, dy = was.top - now.top;
      if (!dx && !dy) continue;
      const lift = k === lifted;
      c.style.transformOrigin = "50% 50%";
      c.animate(
        lift
          ? [{ transform: `translate(${dx}px, ${dy}px) scale(1)` }, { transform: `translate(${dx / 2}px, ${dy / 2}px) scale(1.04)`, offset: 0.5 }, { transform: "translate(0, 0) scale(1)" }]
          : [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }],
        { duration: lift ? 320 : 260, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
      );
      if (lift) c.style.zIndex = "1", setTimeout(() => (c.style.zIndex = ""), 330);
    }
    prev.current = next;
  }, [dep]);
}

/** Moves a ball type one place earlier (-1) or later (+1) among the owned types. */
export function moveKind(order: Kind[], loadout: Loadout, k: Kind, dir: -1 | 1 | "first"): Kind[] {
  const owned = order.filter((x) => loadout[x] > 0), rest = order.filter((x) => loadout[x] <= 0);
  const i = owned.indexOf(k);
  if (i < 0) return order;
  if (dir === "first") return [k, ...owned.filter((x) => x !== k), ...rest];
  const j = i + dir;
  if (j < 0 || j >= owned.length) return order;
  [owned[i], owned[j]] = [owned[j], owned[i]];
  return [...owned, ...rest];
}

export function Tray(p: {
  loadout: Loadout;
  order: Kind[];
  perks: Perks;
  upgrades?: Kind[];
  /** The balls of one shot in firing order (for the Bag's strip). */
  volley?: Kind[];
  onOrder: (order: Kind[]) => void;
  busy: boolean;
  speed: number;
  onSpeed: () => void;
  onRecall: () => void;
}) {
  const [tip, setTip] = useState<{ t: string; d: string } | null>(null);
  const [bag, setBag] = useState(false);
  const kinds = p.order.filter((k) => p.loadout[k] > 0);
  const perks = (Object.keys(p.perks) as PerkId[]).filter((id) => (p.perks[id] ?? 0) > 0);
  const chipsRef = useRef<HTMLDivElement>(null);
  useFlip(chipsRef, kinds.join(","));
  return (
    <footer className="tray">
      {p.busy && (
        <div className="shot-float">
          <button className={"pill" + (p.speed > 1 ? " on" : "")} onClick={p.onSpeed}>{p.speed > 1 ? "2× speed" : "1× speed"}</button>
          <button className="pill" onClick={p.onRecall}>Recall</button>
        </div>
      )}
      <div className="tray-sheet">
        <div className="chips-row">
          <div className="chips" role="list" aria-label="Volley, in firing order" ref={chipsRef}>
            {kinds.map((k, i) => {
              const up = p.upgrades?.includes(k);
              return (
                <button key={k} data-key={k} className={"chip" + (i === 0 ? " first" : "")} role="listitem" onClick={() => setBag(true)}
                  aria-label={`${i + 1}. ${p.loadout[k]} ${KINDS[k].name}${up ? " upgraded" : ""}. Open the bag to change the order`}>
                  <span className="chip-order">{i + 1}</span>
                  <Diamond color={KINDS[k].color} size={18} />
                  <span className="chip-n">×{p.loadout[k]}</span>
                  <span className="chip-name">{KINDS[k].name}{up ? "+" : ""}</span>
                </button>
              );
            })}
          </div>
          <button className="bag-btn" onClick={() => setBag(true)} aria-label="Open your bag: ball order and relics">Bag<span aria-hidden="true">▸</span></button>
        </div>
        <div className="relics">
          <span className="relics-label">Relics</span>
          {perks.length === 0 && <span className="relics-none">none yet</span>}
          <div className="relic-list">
            {perks.map((id) => (
              <button key={id} className="relic" style={{ background: RARITY_COLOR[PERKS[id].rarity] }} onClick={() => setTip(tip?.t === PERKS[id].name ? null : { t: PERKS[id].name, d: PERKS[id].desc })} aria-label={`${PERKS[id].name}: ${PERKS[id].desc}`}>
                {PERKS[id].glyph}
                {(p.perks[id] ?? 0) > 1 && <sub>{p.perks[id]}</sub>}
              </button>
            ))}
          </div>
        </div>
        {tip && (
          <div className="relic-tip" onClick={() => setTip(null)}>
            <b>{tip.t}</b> {tip.d}
          </div>
        )}
      </div>
      {bag && <BagSheet {...p} onClose={() => setBag(false)} />}
    </footer>
  );
}

/** Everything you carry: the firing order (reorder here) and every relic with what it does. */
export function BagSheet(p: { loadout: Loadout; order: Kind[]; perks: Perks; upgrades?: Kind[]; volley?: Kind[]; onOrder: (o: Kind[]) => void; busy: boolean; onClose: () => void }) {
  const kinds = p.order.filter((k) => p.loadout[k] > 0);
  const perks = (Object.keys(p.perks) as PerkId[]).filter((id) => (p.perks[id] ?? 0) > 0);
  const strip = p.volley ?? kinds.flatMap((k) => Array.from({ length: p.loadout[k] }, () => k));
  const listRef = useRef<HTMLOListElement>(null);
  const [moved, setMoved] = useState<Kind | null>(null);
  useFlip(listRef, kinds.join(","), moved);
  const move = (k: Kind, dir: -1 | 1) => { setMoved(k); p.onOrder(moveKind(p.order, p.loadout, k, dir)); };
  const shown = strip.slice(0, 60);
  return (
    <Sheet title="Your bag" onClose={p.onClose} wide>
      <h3 className="bag-h">Firing order {p.busy && <small>· change it between shots</small>}</h3>
      <div className="volley-strip" aria-label={`${strip.length} balls per shot`}>
        {shown.map((k, i) => <Diamond key={i} color={KINDS[k].color} size={11} />)}
        {strip.length > shown.length && <span className="more">+{strip.length - shown.length}</span>}
        <span className="count">{strip.length} per shot</span>
      </div>
      <ol className="order-list" ref={listRef}>
        {kinds.map((k, i) => {
          const up = p.upgrades?.includes(k);
          return (
            <li key={k} data-key={k} className="order-row">
              <span className="order-n">{i + 1}</span>
              <Diamond color={KINDS[k].color} size={22} />
              <span className="order-body">
                <b>{KINDS[k].name}{up ? "+" : ""} <span className="order-count">×{p.loadout[k]}</span></b>
                <span>{up ? KINDS[k].up : KINDS[k].desc}</span>
              </span>
              <span className="order-btns">
                <button className="order-btn" disabled={p.busy || i === 0} onClick={() => move(k, -1)} aria-label={`Fire ${KINDS[k].name} earlier`}>▲</button>
                <button className="order-btn" disabled={p.busy || i === kinds.length - 1} onClick={() => move(k, 1)} aria-label={`Fire ${KINDS[k].name} later`}>▼</button>
              </span>
            </li>
          );
        })}
      </ol>
      <p className="sheet-note">Balls fire top to bottom. Put big hitters first to open a path, or last to finish off what's left.</p>
      <h3 className="bag-h">Relics {perks.length > 0 && <small>· {perks.length}</small>}</h3>
      {perks.length === 0 ? <p className="sheet-note">None yet. Pick them as rewards, buy them in shops or find them as treasure.</p> : (
        <ul className="relic-rows">
          {perks.map((id) => (
            <li key={id} className="relic-row">
              <span className="relic" style={{ background: RARITY_COLOR[PERKS[id].rarity] }} aria-hidden="true">{PERKS[id].glyph}</span>
              <span className="order-body">
                <b>{PERKS[id].name}{(p.perks[id] ?? 0) > 1 ? ` ×${p.perks[id]}` : ""} <small className="rarity">{PERKS[id].rarity}</small></b>
                <span>{PERKS[id].desc}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="row"><button className="btn" onClick={p.onClose}>Done</button></div>
    </Sheet>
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
      <p><b>Daily Fold:</b> every day has its own run, the same for everyone, marked easy, medium or hard. It is one line of stages with no choices: clear a stage, take the day's gift, go on. Easy days have 2 bosses, medium 3, hard all 3 and The Folding. A beaten boss mends a heart. Workshop unlocks don't count. Play past days from the calendar; your best for each day is kept.</p>
      <p>Touch <b>+1</b> squares for another ball and gold for coins. Tap the tray (or Bag) to see your relics and change the order your balls fire in.</p>
    </div>
  );
}
