import { useEffect, useRef, useState } from "react";
import { drawAnt } from "./ants";
import { FeedbackSheet } from "./FeedbackSheet";
import { Game, PictureThumb } from "./Game";
import { LEVELS } from "./levels";
import { LookSheet } from "./LookSheet";
import { DIFFICULTIES } from "./sim";
import { UpdatePrompt } from "./UpdatePrompt";
import { VibrationSheet } from "./VibrationSheet";
import { setHaptics } from "./haptics";
import { setSound, unlock } from "./sound";
import { loadProgress, loadSettings, saveProgress, saveSettings, type Settings } from "./storage";

/** The ant beside the title. */
function TitleAnt() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, dpr = Math.min(window.devicePixelRatio || 1, 3);
    c.width = c.height = 52 * dpr;
    const ctx = c.getContext("2d")!;
    ctx.scale(dpr, dpr);
    drawAnt(ctx, { x: 19, y: 29, heading: -0.35, carrying: true, wait: 0, seed: 1 }, "#d9472f", 0.1, 31, "classic", true);
  }, []);
  return <canvas ref={ref} className="menu__ant" aria-hidden="true" />;
}

const Lock = () => (
  <svg width="30" height="34" viewBox="0 0 30 34" aria-hidden="true">
    <path d="M8 15V10a7 7 0 0 1 14 0v5" fill="none" stroke="#b08c68" strokeWidth="4" />
    <rect x="3" y="14" width="24" height="18" rx="5" fill="#c9a57f" />
    <path d="M3 27h24a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z" fill="#ab8661" />
    <circle cx="15" cy="22" r="2.8" fill="#7d5a3a" />
  </svg>
);

/** Pictures open from the start. */
const START_OPEN = 4;
/**
 * Only the first pictures are playable for now (the user, 2026-12-20): the
 * rest wait for their puzzles to be rebuilt for the bottom-row-first pick
 * order, under which many of the old ones can't be won. Raise as they're done.
 */
const PLAYABLE = 54;

export default function App() {
  const [progress, setProgress] = useState(loadProgress);
  const [settings, setSettings] = useState(loadSettings);
  const [playing, setPlaying] = useState<number | null>(null);

  const [feedback, setFeedback] = useState(false);
  const [look, setLook] = useState(false);
  const [vibe, setVibe] = useState(false);

  useEffect(() => {
    setHaptics(settings.haptics);
    setSound(settings.sound);
    saveSettings(settings);
  }, [settings]);

  const changeSettings = (s: Settings) => setSettings(s);

  const won = (level: number) => {
    const name = LEVELS[level].name;
    setProgress((p) => {
      if (p.done.includes(name)) return p;
      const next = { ...p, done: [...p.done, name] };
      saveProgress(next);
      return next;
    });
  };

  const play = (level: number) => {
    unlock();
    setPlaying(level);
  };

  const cleared = (i: number) => progress.done.includes(LEVELS[i].name);
  const total = LEVELS.filter((_, i) => cleared(i)).length;
  // Clearing a picture opens one more.
  const opened = Math.min(PLAYABLE, Math.max(START_OPEN, progress.reached + 1) + total);
  /** The next open picture not yet cleared, looking onwards from one. */
  const nextUp = (after: number): number | undefined =>
    LEVELS.map((_, k) => (after + 1 + k) % LEVELS.length).find((i) => i < opened && !cleared(i));

  const upNext = nextUp(-1) ?? 0;
  const ahead = playing !== null ? nextUp(playing) : undefined;

  return (
    <>
      {playing !== null ? (
        <Game
          key={playing}
          level={playing}
          settings={settings}
          onSettings={changeSettings}
          onWin={won}
          onNext={ahead !== undefined && ahead !== playing ? () => setPlaying(ahead) : undefined}
          onMenu={() => setPlaying(null)}
        />
      ) : (
        <main className="menu">
          <h1 className="menu__title">
            <TitleAnt /> Ant Haul
          </h1>
          <p className="muted menu__tag">Send the colonies out. Bring every block home.</p>
          <div className="menu__hero">
            <PictureThumb level={upNext} size={236} />
          </div>
          <button className="btn btn--primary btn--big" onClick={() => play(upNext)}>
            Play {LEVELS[upNext].name}
          </button>
          <button className="btn btn--soft" onClick={() => setLook(true)}>
            Change the look <span className="muted">blocks, ants, colonies</span>
          </button>
          <h2 className="menu__h2">Pictures <small className="muted">{total} of {PLAYABLE} cleared</small></h2>
          <p className="muted menu__note">Each picture you clear opens another.</p>
          <div className="levels">
            {LEVELS.slice(0, PLAYABLE).map((l, i) => {
              const open = i < opened;
              return (
                <button key={l.name} className={`level ${cleared(i) ? "level--done" : ""}`} disabled={!open} onClick={() => play(i)}>
                  {open ? <PictureThumb level={i} size={84} /> : <span className="level__lock"><Lock /></span>}
                  <span className="level__name">{i + 1}. {open ? l.name : "???"}</span>
                  <span className={`level__mode mode mode--${l.difficulty}`}>{DIFFICULTIES.find((d) => d.id === l.difficulty)!.name}</span>
                </button>
              );
            })}
          </div>
          {PLAYABLE < LEVELS.length && <p className="more">{LEVELS.length - PLAYABLE} more pictures are on their way</p>}
          <details className="how">
            <summary>How to play</summary>
            <p>Tap a colony at the front of the queue to send it to the dock. Its ants fetch blocks of their own colour, but only ones they can walk right up to, so the picture is eaten from the outside in.</p>
            <p>A colony leaves the dock once all its ants have set off. If the dock fills with colonies that can't reach any block, you're stuck.</p>
            <p>Grey colonies hide their colour until they reach the front. Colonies joined by a bar go to the dock together: both must be at the front, with two free slots. They stay joined in the dock, and leave only when both are empty.</p>
            <p>Every picture has its own difficulty. Harder ones mix up the order: smaller colonies, fronts you won't need until later, and more hidden and linked colonies. The dock always has 4 or 5 slots. Every puzzle can be won.</p>
          </details>
          <button className="btn btn--ghost" onClick={() => setFeedback(true)}>Send feedback</button>
          <button className="btn btn--ghost" onClick={() => setVibe(true)}>Test vibration</button>
          <p className="version">v{__APP_VERSION__}</p>
        </main>
      )}
      {look && <LookSheet settings={settings} onSettings={changeSettings} onClose={() => setLook(false)} />}
      {vibe && <VibrationSheet haptics={settings.haptics} onClose={() => setVibe(false)} />}
      {feedback && <FeedbackSheet where={{ ctx: `Menu, ${total} of ${LEVELS.length} cleared`, shot: null }} onClose={() => setFeedback(false)} />}
      <UpdatePrompt />
    </>
  );
}
