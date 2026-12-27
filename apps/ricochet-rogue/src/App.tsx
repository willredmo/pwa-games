import { useEffect, useReducer, useState } from "react";
import { RunGame } from "./RunGame";
import { EndlessGame } from "./EndlessGame";
import { newRun, actName, type RunState } from "./game/run";
import { newEndless, type EndlessState, type Style } from "./game/endless";
import { BASE_KINDS } from "./game/content";
import { dailySeed, poolOf, today, workshopItems } from "./game/meta";
import { setMusicAct } from "./game/music";
import { hadOldRun, loadBest, loadDailyRun, loadEndless, loadMeta, loadRun, saveEndless, saveMeta, saveRun } from "./storage";
import { DailyCalendar } from "./DailyCalendar";
import { BrickGuide } from "./BrickGuide";
import { DIFF_COLOR, PLANS, dailyPlan } from "./game/daily";
import { getSettings, onSettings, reducedMotion, type Settings } from "./settings";
import { Help, Sheet, Toasts } from "./ui";
import { UpdatePrompt } from "./UpdatePrompt";
import { PatchNotes, hasUnseenNotes } from "./PatchNotes";
import { AlbumPage, NewRunSheet, SettingsPage, Shard, StyleSheet, WorkshopPage } from "./Menus";
import { DevStages, showDevStages } from "./DevStages";
import "./menus.css";

type Screen =
  | { at: "menu" }
  | { at: "workshop" }
  | { at: "album" }
  | { at: "settings" }
  | { at: "calendar" }
  | { at: "run"; run: RunState; key: number }
  | { at: "endless"; st: EndlessState; key: number };

type Popup = null | "help" | "guide" | "notes" | "newRun" | "style" | "oldRun";

/** Root classes for settings that change layout or motion. */
function applyRoot(s: Settings) {
  const c = document.documentElement.classList;
  c.toggle("left", s.leftHanded);
  c.toggle("reduce-motion", reducedMotion());
}

export default function App() {
  if (showDevStages()) return <DevStages />;
  return <Game />;
}

function Game() {
  const [screen, setScreen] = useState<Screen>({ at: "menu" });
  // hadOldRun has to be read before loadRun drops the old save
  const [popup, setPopup] = useState<Popup>(() => (hadOldRun() ? "oldRun" : null));
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const meta = loadMeta();

  useEffect(() => {
    applyRoot(getSettings());
    const off = onSettings(applyRoot);
    const mq = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
    const onMq = () => applyRoot(getSettings());
    mq?.addEventListener?.("change", onMq);
    return () => { off(); mq?.removeEventListener?.("change", onMq); };
  }, []);
  useEffect(() => { if (screen.at !== "run") setMusicAct(0); }, [screen.at]);

  const menu = () => { setScreen({ at: "menu" }); bump(); };
  const close = () => setPopup(null);

  const startRun = (fold: string, crease: number, env: string) => {
    const tutorial = !meta.tutorialDone;
    const run = newRun({ fold, crease, env, pool: poolOf(meta), tutorial });
    if (tutorial) { meta.tutorialDone = true; saveMeta(); }
    saveRun(run);
    setPopup(null);
    setScreen({ at: "run", run, key: Date.now() });
  };
  const startDaily = (date: string) => {
    const cur = loadDailyRun();
    const run = cur?.daily === date ? cur : newRun({ seed: dailySeed(date), fold: "classic", crease: 0, daily: date, pool: { kinds: BASE_KINDS.slice(), packs: ["base"] } });
    saveRun(run);
    setPopup(null);
    setScreen({ at: "run", run, key: Date.now() });
  };
  const startEndless = (style: Style) => {
    const st = newEndless(poolOf(meta), style);
    saveEndless(st);
    setPopup(null);
    setScreen({ at: "endless", st, key: Date.now() });
  };
  const newEndlessGame = () => {
    if (meta.styles.length > 1) { setScreen({ at: "menu" }); setPopup("style"); }
    else startEndless("classic");
  };

  return (
    <>
      {screen.at === "menu" && (
        <Menu
          onContinue={(run) => setScreen({ at: "run", run, key: Date.now() })}
          onNewRun={() => setPopup("newRun")}
          onDaily={() => setScreen({ at: "calendar" })}
          onEndless={(st) => (st ? setScreen({ at: "endless", st, key: Date.now() }) : newEndlessGame())}
          onNewEndless={newEndlessGame}
          go={(at) => setScreen({ at })}
          onPopup={setPopup}
        />
      )}
      {screen.at === "workshop" && <WorkshopPage meta={meta} onBack={menu} onChange={bump} />}
      {screen.at === "album" && <AlbumPage meta={meta} onBack={menu} />}
      {screen.at === "settings" && <SettingsPage onBack={menu} onReset={bump} />}
      {screen.at === "calendar" && <DailyCalendar meta={meta} current={loadDailyRun()} onPlay={startDaily} onBack={menu} />}
      {screen.at === "run" && <RunGame key={screen.key} initial={screen.run} onExit={() => (screen.run.daily ? setScreen({ at: "calendar" }) : menu())} onNewRun={() => { menu(); setPopup("newRun"); }} onCalendar={() => setScreen({ at: "calendar" })} />}
      {screen.at === "endless" && <EndlessGame key={screen.key} initial={screen.st} onExit={menu} onNew={newEndlessGame} />}

      {popup === "help" && (
        <Sheet title="How to play" onClose={close}>
          <Help />
          <div className="row"><button className="btn" onClick={close}>Got it</button></div>
        </Sheet>
      )}
      {popup === "guide" && <BrickGuide onClose={close} />}
      {popup === "notes" && <PatchNotes onClose={() => { close(); bump(); }} />}
      {popup === "newRun" && <NewRunSheet meta={meta} onStart={startRun} onClose={close} />}
      {popup === "style" && <StyleSheet meta={meta} onStart={startEndless} onClose={close} />}
      {popup === "oldRun" && (
        <Sheet title="Runs have changed" onClose={close}>
          <p className="sheet-text">Runs now have three acts, so the run you had going in 0.1 couldn't carry over. Your bests are kept. Sorry about that!</p>
          <div className="row"><button className="btn" onClick={close}>OK</button></div>
        </Sheet>
      )}
      <Toasts />
      <UpdatePrompt />
    </>
  );
}

const ROMAN = ["", "I", "II", "III", "IV"];

function Menu(p: {
  onContinue: (r: RunState) => void;
  onNewRun: () => void;
  onDaily: () => void;
  onEndless: (st: EndlessState | null) => void;
  onNewEndless: () => void;
  go: (at: "workshop" | "album" | "settings") => void;
  onPopup: (p: Popup) => void;
}) {
  const [run] = useState(loadRun);
  const [endless] = useState(loadEndless);
  const meta = loadMeta();
  const best = loadBest();
  const [dailyRun] = useState(loadDailyRun);
  const daily = meta.daily[today()];
  const todayPlan = dailyPlan(today());
  const dailyInProgress = dailyRun?.daily === today();
  const unseen = hasUnseenNotes();
  const canBuy = workshopItems(meta).some((it) => it.cost <= meta.shards);
  return (
    <main className="menu">
      <div className="menu-shards" aria-label={`${meta.shards} shards`}><Shard size={16} /> {meta.shards}</div>
      <Crane />
      <h1>Ricochet Rogue</h1>
      <p className="tagline">Fold, aim, tear through paper.</p>
      <div className="stack menu-buttons">
        {run && !run.daily && (
          <button className="btn" onClick={() => p.onContinue(run)}>
            Continue run <small>act {ROMAN[run.act] ?? run.act}{actName(run, run.act) ? ` · ${actName(run, run.act)}` : ""}</small>
          </button>
        )}
        <button className={"btn" + (run && !run.daily ? " ghost" : "")} onClick={p.onNewRun}>{run ? "New run" : "Start a run"}</button>
        <button className="btn ghost daily-btn" onClick={p.onDaily}>
          <span>{dailyInProgress ? "Continue daily" : "Daily Fold"} <i className="diff-tag" style={{ background: DIFF_COLOR[todayPlan.diff] }}>{PLANS[todayPlan.diff].label}</i></span>
          <small>{dailyInProgress ? `today · stage ${(dailyRun!.at ?? 0) + 1}` : daily ? (daily.won ? "today: folded ✓ · calendar" : `today: best ${daily.best} stages · calendar`) : "a new run every day · calendar"}</small>
        </button>
        <button className="btn ghost" onClick={() => p.onEndless(endless)}>{endless ? <>Continue endless <small>turn {endless.turn}</small></> : "Endless"}</button>
        {endless && <button className="btn ghost quiet" onClick={p.onNewEndless}>New endless game</button>}
        <div className="menu-trio">
          <button className="btn ghost" onClick={() => p.go("workshop")}>Workshop{canBuy && <span className="dot" aria-label="(something to buy)" />}</button>
          <button className="btn ghost" onClick={() => p.go("album")}>Album</button>
          <button className="btn ghost" onClick={() => p.go("settings")}>Settings</button>
        </div>
        <div className="menu-duo">
          <button className="btn ghost quiet" onClick={() => p.onPopup("help")}>How to play</button>
          <button className="btn ghost quiet" onClick={() => p.onPopup("guide")}>Brick guide</button>
          <button className="btn ghost quiet" onClick={() => p.onPopup("notes")}>What's new{unseen && <span className="dot" aria-label="(new)" />}</button>
        </div>
      </div>
      <dl className="bests">
        <div><dt>Best run</dt><dd>{meta.stats.wins ? `${meta.stats.wins} win${meta.stats.wins === 1 ? "" : "s"}` : best.floor ? `floor ${best.floor}` : "—"}</dd></div>
        <div><dt>Best endless</dt><dd>{Math.max(best.endless, meta.stats.bestTurn) ? `${Math.max(best.endless, meta.stats.bestTurn)} turns` : "—"}</dd></div>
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
