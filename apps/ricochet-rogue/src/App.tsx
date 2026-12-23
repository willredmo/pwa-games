import { useState } from "react";
import { RunGame } from "./RunGame";
import { EndlessGame } from "./EndlessGame";
import { newRun, type RunState } from "./game/run";
import { newEndless, type EndlessState } from "./game/endless";
import { loadBest, loadEndless, loadRun, markHelpSeen, saveEndless, saveRun, seenHelp } from "./storage";
import { Help, Sheet } from "./ui";
import { UpdatePrompt } from "./UpdatePrompt";

type Screen = { at: "menu" } | { at: "run"; run: RunState; key: number } | { at: "endless"; st: EndlessState; key: number };

export default function App() {
  const [screen, setScreen] = useState<Screen>({ at: "menu" });
  const [help, setHelp] = useState(false);
  const menu = () => setScreen({ at: "menu" });
  const startRun = () => {
    const run = newRun();
    saveRun(run);
    setScreen({ at: "run", run, key: Date.now() });
    if (!seenHelp()) { setHelp(true); markHelpSeen(); }
  };
  const startEndless = () => {
    const st = newEndless();
    saveEndless(st);
    setScreen({ at: "endless", st, key: Date.now() });
    if (!seenHelp()) { setHelp(true); markHelpSeen(); }
  };

  return (
    <>
      {screen.at === "menu" && (
        <Menu
          onContinue={(run) => setScreen({ at: "run", run, key: Date.now() })}
          onNewRun={startRun}
          onEndless={() => {
            const st = loadEndless();
            if (st) setScreen({ at: "endless", st, key: Date.now() });
            else startEndless();
          }}
          onNewEndless={startEndless}
          onHelp={() => setHelp(true)}
        />
      )}
      {screen.at === "run" && <RunGame key={screen.key} initial={screen.run} onExit={menu} onNewRun={startRun} />}
      {screen.at === "endless" && <EndlessGame key={screen.key} initial={screen.st} onExit={menu} onNew={startEndless} />}
      {help && (
        <Sheet title="How to play">
          <Help />
          <div className="row"><button className="btn" onClick={() => setHelp(false)}>Got it</button></div>
        </Sheet>
      )}
      <UpdatePrompt />
    </>
  );
}

function Menu(p: { onContinue: (r: RunState) => void; onNewRun: () => void; onEndless: () => void; onNewEndless: () => void; onHelp: () => void }) {
  const [run] = useState(loadRun);
  const [endless] = useState(loadEndless);
  const best = loadBest();
  return (
    <main className="menu">
      <Crane />
      <h1>Ricochet Rogue</h1>
      <p className="tagline">Fold, aim, tear through paper.</p>
      <div className="stack menu-buttons">
        {run && <button className="btn" onClick={() => p.onContinue(run)}>Continue run <small>floor {run.floor}</small></button>}
        <button className={"btn" + (run ? " ghost" : "")} onClick={p.onNewRun}>{run ? "New run" : "Start a run"}</button>
        <button className="btn ghost" onClick={p.onEndless}>{endless ? <>Continue endless <small>turn {endless.turn}</small></> : "Endless"}</button>
        {endless && <button className="btn ghost quiet" onClick={p.onNewEndless}>New endless game</button>}
        <button className="btn ghost quiet" onClick={p.onHelp}>How to play</button>
      </div>
      <dl className="bests">
        <div><dt>Best run</dt><dd>{best.floor ? `floor ${best.floor}` : "—"}</dd></div>
        <div><dt>Best endless</dt><dd>{best.endless ? `${best.endless} turns` : "—"}</dd></div>
      </dl>
      <p className="version">v{__APP_VERSION__}</p>
    </main>
  );
}

function Crane() {
  return (
    <svg className="crane" viewBox="0 10 340 250" aria-hidden="true">
      <g transform="translate(-20,-110)">
        <path d="M140 335 L196 305 L196 362 Z" fill="#e63946" />
        <path d="M196 305 L252 335 L196 362 Z" fill="#c92a3a" />
        <path d="M150 322 L196 305 L98 140 Z" fill="#e63946" />
        <path d="M150 322 L173 313 L124 231 Z" fill="rgba(0,0,0,0.1)" />
        <path d="M196 305 L246 322 L300 128 Z" fill="#c92a3a" />
        <path d="M221 313 L246 322 L273 225 Z" fill="rgba(0,0,0,0.12)" />
        <path d="M142 334 L58 190 L156 322 Z" fill="#e63946" />
        <path d="M58 190 L34 226 L70 204 Z" fill="#2b2724" />
        <path d="M250 322 L352 196 L262 336 Z" fill="#c92a3a" />
      </g>
    </svg>
  );
}
