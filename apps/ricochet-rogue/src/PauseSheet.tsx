import { useState } from "react";
import { BrickGuide } from "./BrickGuide";
import { setSettings } from "./settings";
import { useSettings } from "./Menus";
import { Help, Sheet } from "./ui";

export function PauseSheet(p: { onResume: () => void; onQuit: () => void; quitLabel: string; onAbandon: () => void }) {
  const s = useSettings();
  const [help, setHelp] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [guide, setGuide] = useState(false);
  if (guide) return <BrickGuide onClose={() => setGuide(false)} />;
  return (
    <Sheet title="Paused">
      {help && <Help />}
      <div className="stack">
        <button className="btn" onClick={p.onResume}>Resume</button>
        <div className="row">
          <button className="btn ghost" aria-pressed={s.sound} onClick={() => setSettings({ sound: !s.sound })}>Sound: {s.sound ? "on" : "off"}</button>
          <button className="btn ghost" aria-pressed={s.music} onClick={() => setSettings({ music: !s.music })}>Music: {s.music ? "on" : "off"}</button>
        </div>
        <button className="btn ghost" onClick={() => setGuide(true)}>Brick guide</button>
        <button className="btn ghost" onClick={() => setHelp(!help)}>{help ? "Hide" : "How to play"}</button>
        <button className="btn ghost" onClick={p.onQuit}>{p.quitLabel}</button>
        {confirm ? (
          <button className="btn danger" onClick={p.onAbandon}>Yes, give up this game</button>
        ) : (
          <button className="btn ghost quiet" onClick={() => setConfirm(true)}>Give up</button>
        )}
      </div>
    </Sheet>
  );
}
