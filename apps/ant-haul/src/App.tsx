import { useEffect, useState } from "react";
import { AntPicker } from "./AntPicker";
import { BlockPicker, TilePicker } from "./BlockPickers";
import { Game, PictureThumb } from "./Game";
import { LEVELS } from "./levels";
import { DIFFICULTIES, type Difficulty } from "./sim";
import { UpdatePrompt } from "./UpdatePrompt";
import { setHaptics } from "./haptics";
import { setSound, unlock } from "./sound";
import { loadProgress, loadSettings, saveProgress, saveSettings, type Settings } from "./storage";

/** Pictures open from the start. */
const START_OPEN = 4;

export default function App() {
  const [progress, setProgress] = useState(loadProgress);
  const [settings, setSettings] = useState(loadSettings);
  const [playing, setPlaying] = useState<{ level: number; difficulty: Difficulty } | null>(null);

  useEffect(() => {
    setHaptics(settings.haptics);
    setSound(settings.sound);
    saveSettings(settings);
  }, [settings]);

  const changeSettings = (s: Settings) => setSettings(s);

  const won = (level: number, difficulty: Difficulty) => {
    const name = LEVELS[level].name;
    setProgress((p) => {
      if (p.done[difficulty].includes(name)) return p;
      const next = { ...p, done: { ...p.done, [difficulty]: [...p.done[difficulty], name] } };
      saveProgress(next);
      return next;
    });
  };

  const play = (level: number, difficulty: Difficulty) => {
    unlock();
    setPlaying({ level, difficulty });
  };

  const cleared = (i: number, d: Difficulty) => progress.done[d].includes(LEVELS[i].name);
  // Clearing any picture, on any difficulty, opens one more.
  const opened = Math.max(START_OPEN, progress.reached + 1) + LEVELS.filter((_, i) => DIFFICULTIES.some((d) => cleared(i, d.id))).length;
  /** The next open picture not yet cleared on a difficulty, looking onwards from one. */
  const nextUp = (d: Difficulty, after: number): number | undefined =>
    LEVELS.map((_, k) => (after + 1 + k) % LEVELS.length).find((i) => i < opened && !cleared(i, d));

  const mode = settings.difficulty;
  const upNext = nextUp(mode, -1) ?? 0;
  const ahead = playing ? nextUp(playing.difficulty, playing.level) : undefined;
  const harder = playing ? DIFFICULTIES[DIFFICULTIES.findIndex((d) => d.id === playing.difficulty) + 1] : undefined;

  return (
    <>
      {playing !== null ? (
        <Game
          key={`${playing.level}-${playing.difficulty}`}
          level={playing.level}
          difficulty={playing.difficulty}
          settings={settings}
          onSettings={changeSettings}
          onWin={won}
          onNext={ahead !== undefined && ahead !== playing.level ? () => setPlaying({ ...playing, level: ahead }) : undefined}
          onHarder={harder ? () => setPlaying({ ...playing, difficulty: harder.id }) : undefined}
          onMenu={() => setPlaying(null)}
        />
      ) : (
        <main className="menu">
          <h1 className="menu__title">
            <span className="menu__ant" aria-hidden>🐜</span> Ant Haul
          </h1>
          <p className="muted menu__tag">Send the colonies out. Bring every block home.</p>
          <div className="menu__hero">
            <PictureThumb level={upNext} size={170} />
          </div>
          <div className="modes" role="group" aria-label="Difficulty">
            {DIFFICULTIES.map((d) => (
              <button key={d.id} className={`mode-btn mode--${d.id} ${mode === d.id ? "mode-btn--on" : ""}`} aria-pressed={mode === d.id} onClick={() => changeSettings({ ...settings, difficulty: d.id })}>
                {d.name}
                <small>{progress.done[d.id].length}/{LEVELS.length}</small>
              </button>
            ))}
          </div>
          <button className="btn btn--primary btn--big" onClick={() => play(upNext, mode)}>
            Play {LEVELS[upNext].name}
          </button>
          <h2 className="menu__h2">Pictures</h2>
          <p className="muted menu__note">Dots show the difficulties you've cleared. Each picture you clear opens another.</p>
          <div className="levels">
            {LEVELS.map((l, i) => {
              const open = i < opened;
              return (
                <button key={l.name} className={`level ${cleared(i, mode) ? "level--done" : ""}`} disabled={!open} onClick={() => play(i, mode)}>
                  {open ? <PictureThumb level={i} size={64} /> : <span className="level__lock">🔒</span>}
                  <span className="level__name">{i + 1}. {open ? l.name : "???"}</span>
                  <span className="pips" aria-label={DIFFICULTIES.filter((d) => cleared(i, d.id)).map((d) => d.name).join(", ") || undefined}>
                    {DIFFICULTIES.map((d) => <i key={d.id} className={cleared(i, d.id) ? `pip mode--${d.id}` : "pip"} />)}
                  </span>
                </button>
              );
            })}
          </div>
          <h2 className="menu__h2">Your ants</h2>
          <AntPicker value={settings.ant} onChange={(ant) => changeSettings({ ...settings, ant })} />
          <h2 className="menu__h2">Colony tiles</h2>
          <TilePicker value={settings.tile} onChange={(tile) => changeSettings({ ...settings, tile })} />
          <h2 className="menu__h2">Picture blocks</h2>
          <BlockPicker value={settings.block} onChange={(block) => changeSettings({ ...settings, block })} />
          <details className="how">
            <summary>How to play</summary>
            <p>Tap a colony at the front of the queue to send it to the dock. Its ants fetch blocks of their own colour, but only ones they can walk right up to, so the picture is eaten from the outside in.</p>
            <p>A colony leaves the dock once all its ants have set off. If the dock fills with colonies that can't reach any block, you're stuck.</p>
            <p>Grey colonies hide their colour until they reach the front. Colonies joined by a bar go to the dock together: both must be at the front, with two free slots. They stay joined in the dock, and leave only when both are empty.</p>
            <p>Harder difficulties mean a smaller dock, more hidden and linked colonies, and fronts you won't need until later. Every puzzle can be won.</p>
          </details>
          <p className="version">v{__APP_VERSION__}</p>
        </main>
      )}
      <UpdatePrompt />
    </>
  );
}
