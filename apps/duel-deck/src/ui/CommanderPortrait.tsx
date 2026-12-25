import "./commanders.css";
import { useEffect, useState } from "react";

// A commander's drawn portrait (design/guard/commanders.py → commander_export.py →
// commander-art.json). The art loads as its own chunk the first time any portrait
// shows; until then the commander's icon stands in.

type Art = Record<string, { mine: string; foe: string }>;
let art: Art | null = null;
let loading: Promise<Art> | null = null;
const load = () =>
  (loading ??= import("./commander-art.json").then((m) => {
    const raw = (m.default ?? m) as Art;
    // Data URIs, once: each portrait is an <img>, so its SVG ids can't clash with another's.
    art = Object.fromEntries(
      Object.entries(raw).map(([id, a]) => [id, { mine: uri(a.mine), foe: uri(a.foe) }]),
    );
    return art;
  }));
const uri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

export function CommanderPortrait({ id, icon, foe, size, className }: { id: string; icon?: string; foe?: boolean; size: number; className?: string }) {
  const [, setReady] = useState(!!art);
  useEffect(() => {
    if (!art) load().then(() => setReady(true));
  }, []);
  const src = art?.[id]?.[foe ? "foe" : "mine"];
  const box = { width: size, height: Math.round(size * 1.22) };
  if (!src) {
    return (
      <span className={`cmd-portrait cmd-portrait--icon ${className ?? ""}`} style={{ ...box, fontSize: size * 0.5 }} aria-hidden="true">
        {icon}
      </span>
    );
  }
  return <img className={`cmd-portrait ${className ?? ""}`} src={src} style={box} alt="" draggable={false} />;
}
