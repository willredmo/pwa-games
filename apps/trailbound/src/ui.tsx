import type { ReactNode } from "react";
import { STAT, grantText, type Stat, type Stats } from "./data";
import { STAT_PATH } from "./icons";

// Small pieces shared by the game screen and its sheets.

export function Icon({ d, size = 20, color = "#fff" }: { d: string; size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d={d} fill={color} fillRule="evenodd" />
    </svg>
  );
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet__head">
          <h2>{title}</h2>
          <button className="sheet__close" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="sheet__body">{children}</div>
      </div>
    </div>
  );
}

/** Coloured "+5 Health" chips. */
export function Grants({ of }: { of: Partial<Stats> }) {
  return (
    <div className="kills__grants">
      {(Object.entries(of) as [Stat, number][]).map(([k, v]) => (
        <span key={k}><Icon d={STAT_PATH[k]} size={13} color={STAT[k].color} /> {grantText(k, Math.round(v * 10) / 10)}</span>
      ))}
    </div>
  );
}
