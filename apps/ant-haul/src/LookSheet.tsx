import { useState } from "react";
import { AntPicker } from "./AntPicker";
import { BlockPicker, TilePicker } from "./BlockPickers";
import type { Settings } from "./storage";

const TABS = [
  { id: "block", name: "Blocks" },
  { id: "ant", name: "Ants" },
  { id: "tile", name: "Colonies" },
] as const;

/** Chooser for how the picture's blocks, the ants and the numbered colony tiles look. */
export function LookSheet({ settings, onSettings, onClose }: { settings: Settings; onSettings: (s: Settings) => void; onClose: () => void }) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("block");
  return (
    <div className="overlay">
      <div className="sheet look" role="dialog" aria-label="Change the look">
        <h2>Change the look</h2>
        <div className="tabs" role="group" aria-label="What to change">
          {TABS.map((t) => (
            <button key={t.id} className={`tab ${tab === t.id ? "tab--on" : ""}`} aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>{t.name}</button>
          ))}
        </div>
        <div className="look__list" key={tab}>
          {tab === "block" && <BlockPicker value={settings.block} onChange={(block) => onSettings({ ...settings, block })} />}
          {tab === "ant" && <AntPicker value={settings.ant} onChange={(ant) => onSettings({ ...settings, ant })} />}
          {tab === "tile" && <TilePicker value={settings.tile} onChange={(tile) => onSettings({ ...settings, tile })} />}
        </div>
        <button className="btn btn--primary" onClick={onClose}>Done</button>
      </div>
    </div>
  );
}
