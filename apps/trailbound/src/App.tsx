import { useEffect, useState } from "react";
import { levelOf } from "./data";
import { Game } from "./Game";
import { HeroPicker } from "./HeroPicker";
import { UpdatePrompt } from "./UpdatePrompt";
import { clearSave, loadSave, loadSettings, saveSettings, type Save } from "./storage";

/** A hero from before the one big island (1.4). Left alone, only mentioned. */
const hasOldSave = () => {
  try {
    return localStorage.getItem("trailbound.save.v1") !== null;
  } catch {
    return false;
  }
};

export default function App() {
  const [playing, setPlaying] = useState<{ save: Save | null } | null>(null);
  const [save, setSave] = useState(loadSave);
  const [settings, setSettings] = useState(loadSettings);

  useEffect(() => saveSettings(settings), [settings]);

  return (
    <>
      {playing ? (
        <Game
          save={playing.save}
          settings={settings}
          onSettings={setSettings}
          onQuit={() => {
            setSave(loadSave());
            setPlaying(null);
          }}
        />
      ) : (
        <main className="title">
          <div className="title__art" aria-hidden>
            <span className="title__sun" />
            <span className="title__hill title__hill--back" />
            <span className="title__hill" />
            <span className="title__tree" style={{ left: "14%" }} />
            <span className="title__tree" style={{ left: "72%", transform: "scale(1.3)" }} />
            <span className="title__tree" style={{ left: "84%" }} />
          </div>
          <h1 className="title__name">Trailbound</h1>
          <p className="title__tag">Grow stronger with every fight. Explore one wild island.</p>
          <h2 className="title__pick">Choose your hero</h2>
          <HeroPicker value={settings.look} onPick={(look) => setSettings((x) => ({ ...x, look }))} />
          {!save && hasOldSave() && <p className="title__old">It's a whole new island, so every hero starts fresh.</p>}
          <div className="title__actions">
            {save && (
              <button className="btn btn--primary btn--big" onClick={() => setPlaying({ save: loadSave() })}>
                Continue · Level {levelOf(save.kills).level}
              </button>
            )}
            <button
              className={`btn ${save ? "btn--ghost" : "btn--primary btn--big"}`}
              onClick={() => {
                if (save && !window.confirm("Start over? Every stat your hero earned will be lost.")) return;
                clearSave();
                setSave(null);
                setPlaying({ save: null });
              }}
            >
              New adventure
            </button>
          </div>
          <details className="how">
            <summary>How to play</summary>
            <p>Touch anywhere and drag to walk. Your hero attacks on their own as soon as a creature is in range. More range starts the fight from further away.</p>
            <p>Go in any direction. Creatures are weak near the camp and get stronger towards the coast, the same on every side.</p>
            <p>Every creature you defeat makes you stronger for good. The icon beside its health shows what it gives. The icon's disc shows the danger: white is fair, orange is tough, red is deadly.</p>
            <p>Creatures don't come back. When a place is empty, try another side of the island.</p>
            <p>Red areas show where an attack is about to land. Step out in time and many creatures are left dizzy, taking 50% more damage.</p>
            <p>There are six gear slots: weapon, body, helmet, boots, gloves and charm. You start with two, and levels open the rest. Levels also bring skills.</p>
            <p>Minibosses and hidden chests hold gear. Chests are off the trails. Break down spare gear for permanent stats.</p>
            <p>Walk up to a campfire to light it. You can travel between lit campfires from the map.</p>
            <p>If you fall, you keep your stats and gear. Your spirit waits where you fell: walk back to it to shake off the 10% weakness. Beat whoever beat you for extra stats.</p>
            <p>Three great bosses live by the coast. Beat them all to free the island.</p>
          </details>
          <p className="version">v{__APP_VERSION__}</p>
        </main>
      )}
      <UpdatePrompt />
    </>
  );
}
