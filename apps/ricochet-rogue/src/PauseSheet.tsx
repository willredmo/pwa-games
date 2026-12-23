import { useState } from "react";
import { isMuted, setMuted } from "./game/audio";
import { Help, Sheet } from "./ui";

export function PauseSheet(p: { onResume: () => void; onQuit: () => void; quitLabel: string; onAbandon: () => void }) {
  const [muted, setM] = useState(isMuted());
  const [help, setHelp] = useState(false);
  const [confirm, setConfirm] = useState(false);
  return (
    <Sheet title="Paused">
      {help && <Help />}
      <div className="stack">
        <button className="btn" onClick={p.onResume}>Resume</button>
        <button className="btn ghost" onClick={() => { setMuted(!muted); setM(!muted); }}>Sound: {muted ? "off" : "on"}</button>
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
