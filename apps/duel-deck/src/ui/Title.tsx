import { useState } from "react";
import { LookSelect } from "./LookSelect";
import { GraphicsSelect } from "./GraphicsSelect";
import type { Graphics } from "../game/graphics";
import type { Look } from "../game/save";
import { DIFFICULTIES, LEVEL_CAP_OPTIONS, UNLOCK_OPTIONS, START_HP_MAX, START_HP_MIN, START_HP_OPTIONS, clampStartHp, type Difficulty, type MatchRules } from "../game/match";
import type { SavedMatch } from "../game/save";
import { DIFFICULTY_INFO } from "./Overlays";
import { TitleDuel } from "./TitleDuel";
import { IS_PREVIEW } from "../channel";
import { LevelChip } from "./Progress";

// The main menu. Everything that used to be decided inside a running match —
// which opponent, whether a save is resumed — is decided here instead, so the
// match itself starts already knowing what it is.
//
// Laid out to fit a 360×640 phone without scrolling: the hero, then the one
// thing you're most likely here to do (Continue, or the tutorial the first
// time), a "vs CPU" card with the opponent as a segmented control and one Play
// button, an online card, and the rest as an icon dock. Match settings aren't
// on the menu itself: Play and Host open a sheet with them and the button that
// actually starts, so they're chosen for the match about to begin. It still scrolls when it can't fit
// (a save, a rejoin and the tutorial all at once on a short phone).

const DIFFICULTY_LABEL: Record<Difficulty, string> = { easy: "Easy", normal: "Normal", hard: "Hard" };

export interface TitleProps {
  saved: SavedMatch | null;
  difficulty: Difficulty;
  onDifficulty: (d: Difficulty) => void;
  /** Settings for a new CPU match, and for a duel you host: set in the sheet Play and Host open. */
  rules: MatchRules;
  onRules: (r: Partial<MatchRules>) => void;
  sound: boolean;
  onSound: (on: boolean) => void;
  music: boolean;
  onMusic: (on: boolean) => void;
  /** Start a CPU match, from the pre-match sheet. */
  onPlay: () => void;
  onResume: () => void;
  /** Pass and play: the names typed for each player, the match in progress, and starting or resuming one. */
  names: [string, string];
  onNames: (names: [string, string]) => void;
  savedHotseat: SavedMatch | null;
  onHotseat: () => void;
  onResumeHotseat: () => void;
  onHelp: () => void;
  onCodex: () => void;
  /** A ghost duel (start or continue), and its line. */
  onGhost: () => void;
  ghostNote: string;
  /** Share your finished matches as ghosts. */
  share: boolean;
  onShare: (on: boolean) => void;
  /** Open the Gauntlet, and where its run stands. */
  onGauntlet: () => void;
  gauntletNote: string;
  /** Open the daily challenge. */
  onChallenge: () => void;
  /** Today's challenge is won on this device. */
  challengeDone: boolean;
  onNotes: () => void;
  /** Patch notes for this version haven't been opened yet: show a dot. */
  newNotes: boolean;
  /** Start the first-match tutorial. */
  onTutorial: () => void;
  /** Lead with the tutorial: nothing saved and it's never been finished or skipped. */
  suggestTutorial: boolean;
  /** An online duel this device can rejoin after a reload. */
  rejoinCode: string | null;
  notice: string | null;
  /** Host a duel, from the pre-match sheet. */
  onHost: () => void;
  onJoin: () => void;
  onRejoin: () => void;
  /** Report a bug or suggest a feature. */
  onFeedback: () => void;
  /** How battles look: cosmetic, so it sits under the match settings rather than in them. */
  look: Look;
  onLook: (look: Look) => void;
  graphics: Graphics;
  onGraphics: (g: Graphics) => void;
  /** The account chip: "Guest · Sign in", the player's name, or "Confirm email". */
  accountLabel: string;
  /** An email account waiting for its link: the chip asks for attention. */
  accountAlert: boolean;
  onAccount: () => void;
  /** Open the progression track. */
  onProgress: () => void;
}

export function Title(props: TitleProps) {
  const { saved, difficulty } = props;
  /** The pre-match sheet: which match it's about to start, or closed. */
  const [setup, setSetup] = useState<"cpu" | "host" | "hotseat" | null>(null);
  const closeSetup = () => setSetup(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const info = DIFFICULTY_INFO[difficulty] ?? { icon: "🤖", blurb: "" };
  const savedLabel = saved
    ? `Round ${saved.round}${saved.difficulty ? ` · vs ${DIFFICULTY_LABEL[saved.difficulty]}` : ""}`
    : null;

  return (
    <div className="title">
      <LevelChip onClick={props.onProgress} />
      {/* Accounts are optional: a corner chip, so the title never reads as a sign-in wall. */}
      <button
        className={`title-account${props.accountAlert ? " title-account--alert" : ""}`}
        onClick={props.onAccount}
        aria-label={`Account: ${props.accountLabel}`}
        title={props.accountLabel}
      >
        <span aria-hidden="true">👤</span> <span className="title-account__name">{props.accountLabel}</span>
      </button>
      <header className="title__hero">
        <div className="title__emblem" aria-hidden="true">⚔</div>
        <h1 data-text="Duel Deck">Duel Deck</h1>
        <p className="title__tagline">Build a row. Merge it. Outlast them.</p>
        {IS_PREVIEW && <p className="title__preview">🧪 Preview build · not live yet</p>}
        <div className="title__lineup" aria-hidden="true">
          <TitleDuel />
        </div>
      </header>

      <main className="title__main">
        {saved && (
          <button className="title-cta title-cta--continue" onClick={props.onResume}>
            <span className="title-cta__icon" aria-hidden="true">▶</span>
            <span className="title-cta__text">
              Continue
              <small>{savedLabel}</small>
            </span>
          </button>
        )}

        {props.suggestTutorial && (
          <button className="title-nudge" onClick={props.onTutorial}>
            <span aria-hidden="true">🎓</span>
            <span className="title-nudge__text">
              New here? <strong>Play the tutorial</strong>
              <small>A guided first match, about 3 minutes</small>
            </span>
            <span className="title-nudge__go" aria-hidden="true">›</span>
          </button>
        )}

        <div className="title__row title__row--three">
          <button className="title-btn" onClick={props.onGhost} disabled={props.ghostNote.startsWith("Finding")}>
            👻 Ghost duel <small>{props.ghostNote}</small>
          </button>
          <button className="title-btn" onClick={props.onGauntlet}>
            🏰 Gauntlet <small>{props.gauntletNote}</small>
          </button>
          <button className="title-btn" onClick={props.onChallenge}>
            📅 Daily <small>{props.challengeDone ? "✓ Done today" : "One round a day"}</small>
          </button>
        </div>

        <section className="title-card" aria-labelledby="title-cpu">
          <h2 id="title-cpu" className="title-card__label">
            <span aria-hidden="true">🤖</span> {saved ? "New match vs CPU" : "Play vs CPU"}
          </h2>
          {/* Radios, not buttons that start a match: the opponent is a setting
              you compare, and Play is the single commit point. */}
          <div className="segmented" role="radiogroup" aria-label="Opponent">
            {DIFFICULTIES.map((d) => (
              <button
                key={d}
                role="radio"
                aria-checked={d === difficulty}
                className={`segmented__opt segmented__opt--${d}${d === difficulty ? " segmented__opt--on" : ""}`}
                onClick={() => props.onDifficulty(d)}
              >
                <span aria-hidden="true">{DIFFICULTY_INFO[d]?.icon}</span> {DIFFICULTY_LABEL[d]}
              </button>
            ))}
          </div>
          <p className="title-card__blurb" aria-live="polite">{info.blurb}</p>
          <button className={`title-play${saved ? " title-play--quiet" : ""}`} onClick={() => setSetup("cpu")}>
            {saved ? `New match vs ${DIFFICULTY_LABEL[difficulty]}` : `Play vs ${DIFFICULTY_LABEL[difficulty]}`}
          </button>
          {saved && <p className="title__warn">Ends the match in progress.</p>}
        </section>

        <section className="title-card" aria-labelledby="title-online">
          <h2 id="title-online" className="title-card__label">
            <span aria-hidden="true">👥</span> Play a friend
          </h2>
          {props.rejoinCode && (
            <button className="title-play" onClick={props.onRejoin}>
              Rejoin duel · {props.rejoinCode}
            </button>
          )}
          {props.savedHotseat?.hotseat && (
            <button className="title-play title-play--quiet" onClick={props.onResumeHotseat}>
              Continue {props.savedHotseat.hotseat.names.join(" vs ")} · Round {props.savedHotseat.round}
            </button>
          )}
          <div className="title__row title__row--three">
            <button className="title-btn" onClick={() => setSetup("host")}>
              Host online <small>Your settings</small>
            </button>
            <button className="title-btn" onClick={props.onJoin}>
              Join online <small>With a code</small>
            </button>
            <button className="title-btn" onClick={() => setSetup("hotseat")}>
              Pass &amp; play <small>One phone</small>
            </button>
          </div>
          {props.notice && <p className="title__notice" role="status">{props.notice}</p>}
        </section>

      </main>

      <nav className="title-dock" aria-label="More">
        <DockButton icon="🎓" label="Tutorial" onClick={props.onTutorial} />
        <DockButton icon="❓" label="Rules" onClick={props.onHelp} />
        <DockButton icon="📖" label="Codex" onClick={props.onCodex} />
        <DockButton icon="✨" label="New" onClick={props.onNotes} dot={props.newNotes} />
        <DockButton
          icon={props.sound ? "🔊" : "🔇"}
          label={props.sound ? "Sound" : "Muted"}
          onClick={() => props.onSound(!props.sound)}
          pressed={props.sound}
        />
        <DockButton icon="⚙️" label="Settings" onClick={() => setSettingsOpen(true)} />
        <DockButton icon="🐞" label="Feedback" onClick={props.onFeedback} />
      </nav>

      {/* Device settings (Style and Graphics moved here from the match sheet,
          the user's call 2026-12-04: they're per device, not per match). */}
      {settingsOpen && (
        <div className="overlay overlay--sheet" onClick={() => setSettingsOpen(false)}>
          <div
            className="panel sheet"
            role="dialog"
            aria-labelledby="device-settings-title"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.key === "Escape" && setSettingsOpen(false)}
          >
            <div className="panel__head">
              <h2 id="device-settings-title">⚙️ Settings</h2>
              <button className="close-btn" onClick={() => setSettingsOpen(false)} aria-label="Close">✕</button>
            </div>
            <p className="panel__hint">For this device. Also in ☰ during a match.</p>
            <div className="menu-group">
              <label className="toggle">
                <input type="checkbox" checked={props.sound} onChange={(e) => props.onSound(e.target.checked)} />
                <span className="toggle__switch" aria-hidden="true" />
                <span>
                  {props.sound ? "🔊" : "🔇"} Sound
                  <small>Battle and menu sounds</small>
                </span>
              </label>
              <label className="toggle">
                <input type="checkbox" checked={props.music} onChange={(e) => props.onMusic(e.target.checked)} />
                <span className="toggle__switch" aria-hidden="true" />
                <span>
                  {props.music ? "🎵" : "🔕"} Music
                  <small>{!props.sound ? "Needs Sound on" : props.music ? "Calm while picking, faster in battle" : "Off"}</small>
                </span>
              </label>
              <label className="toggle">
                <input type="checkbox" checked={props.share} onChange={(e) => props.onShare(e.target.checked)} />
                <span className="toggle__switch" aria-hidden="true" />
                <span>
                  👻 Share my matches as ghosts
                  <small>{props.share ? "Others can play your finished matches, under your username or \"Guest\"" : "Your matches aren't shared"}</small>
                </span>
              </label>
              <LookSelect look={props.look} onLook={props.onLook} />
              <GraphicsSelect graphics={props.graphics} onGraphics={props.onGraphics} />
            </div>
            <button className="primary-btn primary-btn--wide sheet__done" onClick={() => setSettingsOpen(false)} autoFocus>
              Done
            </button>
          </div>
        </div>
      )}

      {setup && (
        <div className="overlay overlay--sheet" onClick={closeSetup}>
          <div
            className="panel sheet"
            role="dialog"
            aria-labelledby="settings-title"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.key === "Escape" && closeSetup()}
          >
            <div className="panel__head">
              <h2 id="settings-title">
                {setup === "cpu" ? `${info.icon} vs ${DIFFICULTY_LABEL[difficulty]} CPU` : setup === "host" ? "🌐 Host a duel" : "🤝 Pass and play"}
              </h2>
              <button className="close-btn" onClick={closeSetup} aria-label="Close">✕</button>
            </div>
            <p className="panel__hint">
              {setup === "cpu" ? "Match settings for this match." : setup === "hotseat" ? "Two players, one phone. Build in secret, then watch the battle together." : "Match settings for this duel. Your opponent plays under them too."}
            </p>
            {setup === "hotseat" && (
              <div className="seat-names">
                {([0, 1] as const).map((i) => (
                  <label key={i}>
                    <span className="match-settings__label">Player {i + 1}</span>
                    <input
                      type="text"
                      value={props.names[i]}
                      placeholder={`Player ${i + 1}`}
                      maxLength={12}
                      autoComplete="off"
                      onChange={(e) => props.onNames(i === 0 ? [e.target.value, props.names[1]] : [props.names[0], e.target.value])}
                    />
                  </label>
                ))}
              </div>
            )}
            <MatchSettings rules={props.rules} onRules={props.onRules} twoPlayer={setup === "hotseat"} />
            {((setup === "cpu" && saved) || (setup === "hotseat" && props.savedHotseat)) && <p className="title__warn sheet__warn">Ends the match in progress.</p>}
            <button
              className="primary-btn primary-btn--wide sheet__done"
              onClick={() => {
                closeSetup();
                if (setup === "cpu") props.onPlay();
                else if (setup === "hotseat") props.onHotseat();
                else props.onHost();
              }}
              autoFocus
            >
              {setup === "host" ? "Host duel" : "Start match"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function DockButton(p: { icon: string; label: string; onClick: () => void; dot?: boolean; pressed?: boolean }) {
  return (
    <button className="dock-btn" onClick={p.onClick} aria-pressed={p.pressed}>
      <span className="dock-btn__icon" aria-hidden="true">
        {p.icon}
        {p.dot && <span className="dock-btn__dot" />}
      </span>
      <span className="dock-btn__label">
        {p.label}
        {p.dot && <span className="sr-only"> (new)</span>}
      </span>
    </button>
  );
}

const TOGGLES: { key: "easy" | "synergies" | "upgrades" | "commanders" | "events"; label: string; hint: string }[] = [
  { key: "easy", label: "Easy mode", hint: "Undo also takes back rerolls" },
  { key: "synergies", label: "Class bonuses", hint: "Full-row bonuses for one class" },
  { key: "commanders", label: "Commanders", hint: "Pick 1 of 3 before round 1, for the whole match" },
  { key: "upgrades", label: "Upgrades", hint: `A pick every 3 rounds` },
  { key: "events", label: "Round events", hint: "Every 4 rounds: 3 offers, and whoever's behind picks first" },
];

/**
 * The match settings: starting health and three switches. They apply to a new
 * CPU match and to a duel you host (the guest plays under the host's).
 */
function MatchSettings({ rules, onRules, twoPlayer }: { twoPlayer?: boolean; rules: MatchRules; onRules: (r: Partial<MatchRules>) => void }) {
  const preset = (START_HP_OPTIONS as readonly number[]).includes(rules.startHp);
  /** Custom health: open while picked, holding what's typed until it's a valid number. */
  const [custom, setCustom] = useState(!preset);
  const [draft, setDraft] = useState(String(rules.startHp));
  const commitDraft = () => {
    const hp = clampStartHp(parseInt(draft, 10));
    if (hp === null) return setDraft(String(rules.startHp));
    setDraft(String(hp));
    onRules({ startHp: hp });
  };
  return (
    <div className="match-settings">
      <span className="match-settings__label">Starting health</span>
      <div className="title__hp" role="radiogroup" aria-label="Starting health">
        {START_HP_OPTIONS.map((hp) => (
          <button
            key={hp}
            role="radio"
            aria-checked={!custom && hp === rules.startHp}
            className={`hp-option${!custom && hp === rules.startHp ? " hp-option--on" : ""}`}
            onClick={() => {
              setCustom(false);
              setDraft(String(hp));
              onRules({ startHp: hp });
            }}
          >
            ♥ {hp}
            <small>{hp < 200 ? "Quick" : hp > 200 ? "Long" : "Standard"}</small>
          </button>
        ))}
        <button
          role="radio"
          aria-checked={custom}
          className={`hp-option${custom ? " hp-option--on" : ""}`}
          onClick={() => setCustom(true)}
        >
          ♥ ?
          <small>Custom</small>
        </button>
      </div>
      {custom && (
        <label className="hp-custom">
          Your own starting health
          <input
            type="number"
            inputMode="numeric"
            min={START_HP_MIN}
            max={START_HP_MAX}
            step={10}
            value={draft}
            autoFocus
            onChange={(e) => {
              setDraft(e.target.value);
              const n = parseInt(e.target.value, 10);
              if (n >= START_HP_MIN && n <= START_HP_MAX) onRules({ startHp: n });
            }}
            onBlur={commitDraft}
            onKeyDown={(e) => e.key === "Enter" && commitDraft()}
          />
          <small>
            {START_HP_MIN} to {START_HP_MAX}
          </small>
        </label>
      )}
      <span className="match-settings__label">Level cap</span>
      <div className="title__hp" role="radiogroup" aria-label="Level cap">
        {LEVEL_CAP_OPTIONS.map((cap) => (
          <button
            key={cap}
            role="radio"
            aria-checked={cap === rules.levelCap}
            className={`hp-option${cap === rules.levelCap ? " hp-option--on" : ""}`}
            onClick={() => onRules({ levelCap: cap })}
          >
            Lv {cap}
            <small>{cap < 10 ? "Short" : cap > 10 ? "Long" : "Standard"}</small>
          </button>
        ))}
      </div>
      <small className="match-settings__note">
        Merging stops at the cap, where a unit's ability gets its Mastery form; level-up upgrades can still push it past. Higher caps make Knights stronger.
      </small>
      <span className="match-settings__label">Unlocks</span>
      <div className="title__hp" role="radiogroup" aria-label="Unlocks">
        {UNLOCK_OPTIONS.filter((o) => !twoPlayer || o.id !== "even").map((o) => {
          // With no CPU, Even and Yours are the same thing.
          const on = (rules.unlocks ?? "mine") === o.id || (!!twoPlayer && o.id === "mine" && rules.unlocks === "even");
          return (
            <button key={o.id} role="radio" aria-checked={on} className={`hp-option${on ? " hp-option--on" : ""}`} onClick={() => onRules({ unlocks: o.id })}>
              {o.icon} {o.label}
            </button>
          );
        })}
      </div>
      <small className="match-settings__note">
        {twoPlayer
          ? rules.unlocks === "all"
            ? "Every upgrade open to both players."
            : "Both players get the upgrades unlocked on this phone."
          : `${UNLOCK_OPTIONS.find((o) => o.id === (rules.unlocks ?? "mine"))!.hint}. CPU matches only: online, each player gets their own unlocks.`}
      </small>
      <div className="match-settings__toggles">
        {TOGGLES.map((t) => (
          <label key={t.key} className="toggle">
            <input type="checkbox" checked={!!rules[t.key]} onChange={(e) => onRules({ [t.key]: e.target.checked })} />
            <span className="toggle__switch" aria-hidden="true" />
            <span>
              {t.label}
              <small>{t.hint}</small>
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
