import { useState, type ReactNode } from "react";
import "./home.css";
import { LookSelect } from "./LookSelect";
import { GraphicsSelect } from "./GraphicsSelect";
import type { Graphics } from "../game/graphics";
import type { Look } from "../game/save";
import { commandersOn } from "../game/commanders";
import { DIFFICULTIES, LEVEL_CAP_OPTIONS, UNLOCK_OPTIONS, START_HP_MAX, START_HP_MIN, START_HP_OPTIONS, clampStartHp, type Difficulty, type MatchRules } from "../game/match";
import type { SavedMatch } from "../game/save";
import { CampScene } from "./CampScene";
import { Icon, type IconName } from "./icons";
import { UnitPortrait } from "./UnitPortrait";
import { IS_PREVIEW } from "../channel";
import { LevelChip } from "./Progress";

// The home screen (2.0.0, direction A of design/menu): a camp at dusk, one big
// button for the thing you're most likely here to do, four ways to play, and
// four tabs along the bottom. Every new match (CPU, online, one phone) is set up
// in the same sheet, so what's decided there is decided before the match starts.
// The styles are in home.css.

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
  /** Today's opponent and how it stands: a fight in progress, today won, or how hard it is. */
  challengeNote: string;
  /** The unit that stands for today's opponent. */
  challengeUnit: string;
  /** The best Gauntlet run, in words. */
  gauntletBest: string;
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

type Tab = "play" | "run" | "collection" | "profile";
const TABS: { id: Tab; icon: IconName; label: string }[] = [
  { id: "play", icon: "sword", label: "Play" },
  { id: "run", icon: "castle", label: "Run" },
  { id: "collection", icon: "book", label: "Collection" },
  { id: "profile", icon: "user", label: "Profile" },
];

type Mode = "cpu" | "online" | "hotseat";
const MODES: { id: Mode; label: string }[] = [
  { id: "cpu", label: "CPU" },
  { id: "online", label: "Online" },
  { id: "hotseat", label: "One phone" },
];

const OPPONENTS: Record<Difficulty, { unit: string; merges: number; blurb: string }> = {
  easy: { unit: "squire", merges: 0, blurb: "Plays at random" },
  normal: { unit: "knight", merges: 0, blurb: "Builds sensibly" },
  hard: { unit: "berserker", merges: 9, blurb: "Plans ahead" },
};

/** "Round 6 vs Normal, you lead 200 to 171" */
function savedLine(saved: SavedMatch): string {
  const { player, enemy } = saved.board.hp;
  const lead = player === enemy ? `level at ${player}` : `you ${player > enemy ? "lead" : "trail"} ${player} to ${enemy}`;
  return `Round ${saved.round}${saved.difficulty ? ` vs ${DIFFICULTY_LABEL[saved.difficulty]}` : ""}, ${lead}`;
}

export function Title(props: TitleProps) {
  const [tab, setTab] = useState<Tab>("play");
  /** The new-match sheet: which kind of match it's about to start, or closed. */
  const [setup, setSetup] = useState<Mode | null>(null);

  return (
    <div className="home">
      <div className="home__column">
        {tab === "play" ? (
          <PlayTab {...props} onSetup={setSetup} />
        ) : (
          <main className="home__page">
            {tab === "run" && (
              <>
                <h1>Gauntlet</h1>
                <p className="home__lead">Eight fights on one life. Pick each opponent, and keep every upgrade you win.</p>
                <button className="go-btn" onClick={props.onGauntlet}>
                  <Icon name="castle" />
                  <span>
                    <b>{props.gauntletNote.startsWith("In progress") ? "Continue run" : "Start a run"}</b>
                    <small>{props.gauntletNote}</small>
                  </span>
                </button>
                <p className="home__note">{props.gauntletBest}</p>
                <div className="home__parade" aria-hidden="true">
                  {["bulwark", "berserker", "taxman"].map((u) => (
                    <UnitPortrait key={u} unitKey={u} side="enemy" size={118} />
                  ))}
                </div>
              </>
            )}
            {tab === "collection" && (
              <>
                <h1>Collection</h1>
                <ModeCard wide title="Codex" text="Every unit and upgrade" unit="warden" onClick={props.onCodex} />
                <ModeCard wide title="Progression" text="Levels, unlocks and styles" unit="merchant" onClick={props.onProgress} />
              </>
            )}
            {tab === "profile" && <ProfileTab {...props} />}
          </main>
        )}
      </div>

      <nav className="home__tabs" aria-label="Main">
        {TABS.map((t) => (
          <button key={t.id} className="home__tab" aria-current={t.id === tab ? "page" : undefined} onClick={() => setTab(t.id)}>
            <Icon name={t.icon} />
            {t.label}
            {t.id === "profile" && props.accountAlert && <span className="home__dot"><span className="sr-only">Confirm your email</span></span>}
          </button>
        ))}
      </nav>

      {setup && <SetupSheet {...props} mode={setup} onMode={setSetup} onClose={() => setSetup(null)} />}
    </div>
  );
}

function PlayTab(props: TitleProps & { onSetup: (m: Mode) => void }) {
  const { saved } = props;
  const hotseat = props.savedHotseat;
  return (
    <>
      <header className="home__scene">
        <CampScene />
        <div className="home__top">
          <LevelChip onClick={props.onProgress} />
          <button className="home__chip" onClick={props.onNotes}>
            What's new
            {props.newNotes && <span className="home__dot"><span className="sr-only">(unread)</span></span>}
          </button>
        </div>
        <h1 className="home__title">Duel Deck</h1>
        {IS_PREVIEW && <p className="title__preview">🧪 Preview build · not live yet</p>}
      </header>
      <main className="home__main">
        {saved ? (
          <button className="go-btn" onClick={props.onResume}>
            <Icon name="play" />
            <span>
              <b>Continue</b>
              <small>{savedLine(saved)}</small>
            </span>
          </button>
        ) : props.suggestTutorial ? (
          <button className="go-btn" onClick={props.onTutorial}>
            <Icon name="play" />
            <span>
              <b>Play the tutorial</b>
              <small>A guided first match, about 3 minutes</small>
            </span>
          </button>
        ) : (
          <button className="go-btn" onClick={() => props.onSetup("cpu")}>
            <Icon name="play" />
            <span>
              <b>New match</b>
              <small>Pick a CPU to fight</small>
            </span>
          </button>
        )}
        {props.rejoinCode && (
          <button className="line-btn" onClick={props.onRejoin}>
            Rejoin your duel <span>{props.rejoinCode}</span>
          </button>
        )}
        {hotseat?.hotseat && (
          <button className="line-btn" onClick={props.onResumeHotseat}>
            {hotseat.hotseat.names.join(" vs ")} <span>Round {hotseat.round}</span>
          </button>
        )}
        {props.notice && <p className="title__notice" role="status">{props.notice}</p>}
        <div className="home__modes">
          {saved || props.suggestTutorial ? (
            <ModeCard title="New match" text="Pick a CPU to fight" unit="guard" side="enemy" onClick={() => props.onSetup("cpu")} />
          ) : (
            <ModeCard title="Gauntlet" text={props.gauntletNote} unit="bulwark" side="enemy" onClick={props.onGauntlet} />
          )}
          <ModeCard title="Play a friend" text="Online or on one phone" unit="herald" onClick={() => props.onSetup("online")} />
          <ModeCard title="Ghost duel" text={props.ghostNote} unit="skirmisher" side="enemy" onClick={props.onGhost} disabled={props.ghostNote.startsWith("Finding")} />
          <ModeCard title="Daily fight" text={props.challengeNote} unit={props.challengeUnit} side="enemy" onClick={props.onChallenge} />
        </div>
      </main>
    </>
  );
}

function ModeCard(p: { title: string; text: string; unit: string; side?: "player" | "enemy"; wide?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button className={`mode-card${p.wide ? " mode-card--wide" : ""}`} onClick={p.onClick} disabled={p.disabled}>
      <b>{p.title}</b>
      <small>{p.text}</small>
      <span className="mode-card__unit">
        <UnitPortrait unitKey={p.unit} side={p.side ?? "player"} size={98} />
      </span>
    </button>
  );
}

function ProfileTab(props: TitleProps) {
  return (
    <>
      <h1>Profile</h1>
      <button className="line-btn line-btn--tall" onClick={props.onAccount}>
        Account <span>{props.accountLabel}</span>
      </button>
      <section className="home__group" aria-label="Settings">
        <Switch on={props.sound} onChange={props.onSound} label="Sound" hint="Battle and menu sounds" />
        <Switch on={props.music} onChange={props.onMusic} label="Music" hint={!props.sound ? "Needs Sound on" : "Calm while picking, faster in battle"} />
        <Switch on={props.share} onChange={props.onShare} label="Share my matches as ghosts" hint={'Under your username or "Guest"'} />
        <LookSelect look={props.look} onLook={props.onLook} />
        <GraphicsSelect graphics={props.graphics} onGraphics={props.onGraphics} />
      </section>
      <div className="home__links">
        <button className="line-btn" onClick={props.onTutorial}>Tutorial</button>
        <button className="line-btn" onClick={props.onHelp}>Rules</button>
        <button className="line-btn" onClick={props.onNotes}>What's new</button>
        <button className="line-btn" onClick={props.onFeedback}>Send feedback</button>
      </div>
    </>
  );
}

function Switch({ on, onChange, label, hint }: { on: boolean; onChange: (on: boolean) => void; label: ReactNode; hint: string }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} />
      <span className="toggle__switch" aria-hidden="true" />
      <span>
        {label}
        <small>{hint}</small>
      </span>
    </label>
  );
}

function Segments<T extends string | number>({ label, options, value, onPick }: { label: string; options: { id: T; label: string }[]; value: T | null; onPick: (id: T) => void }) {
  return (
    <div className="segments" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} role="radio" aria-checked={o.id === value} className="segments__opt" onClick={() => onPick(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** The rules that differ from standard, or what standard means. */
function rulesLine(rules: MatchRules, mode: Mode): { title: string; text: string } {
  const off = TOGGLES.filter((t) => t.key !== "easy" && !rules[t.key]).map((t) => t.label.toLowerCase());
  const unlocks = UNLOCK_OPTIONS.find((o) => o.id === (rules.unlocks ?? "mine"))!;
  const standard = off.length === 0 && !rules.easy && rules.levelCap === 10 && (rules.unlocks ?? "mine") === "mine";
  const text = [
    `Level cap ${rules.levelCap}`,
    ...(mode === "online" ? [] : [unlocks.id === "mine" ? "your unlocks" : `unlocks: ${unlocks.label.toLowerCase()}`]),
    off.length ? `no ${off.join(" or ")}` : "all extras on",
    ...(rules.easy ? ["easy mode"] : []),
  ].join(", ");
  return { title: standard ? "Standard rules" : "Your rules", text };
}

/** Every new match starts here: who you play, how long, and the rest folded into one line. */
function SetupSheet(props: TitleProps & { mode: Mode; onMode: (m: Mode) => void; onClose: () => void }) {
  const { mode, rules, onRules, onClose } = props;
  const [more, setMore] = useState(false);
  const line = rulesLine(rules, mode);
  const replaces = mode === "cpu" ? props.saved : mode === "hotseat" ? props.savedHotseat : null;
  const begin = (start: () => void) => {
    onClose();
    start();
  };
  return (
    <div className="overlay overlay--sheet" onClick={onClose}>
      <div className="setup" role="dialog" aria-modal="true" aria-labelledby="setup-title" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.key === "Escape" && onClose()}>
        <div className="setup__head">
          <h2 id="setup-title">{mode === "cpu" ? "New match" : "Play a friend"}</h2>
          <button className="setup__close" onClick={onClose}>Close</button>
        </div>
        <Segments label="Who you play" options={MODES} value={mode} onPick={props.onMode} />

        {mode === "cpu" && (
          <div className="foes" role="radiogroup" aria-label="Opponent">
            {DIFFICULTIES.map((d) => (
              <button key={d} role="radio" aria-checked={d === props.difficulty} className="foe-card" onClick={() => props.onDifficulty(d)}>
                <UnitPortrait unitKey={OPPONENTS[d].unit} side="enemy" size={112} merges={OPPONENTS[d].merges} />
                <b>{DIFFICULTY_LABEL[d]}</b>
                <small>{OPPONENTS[d].blurb}</small>
              </button>
            ))}
          </div>
        )}
        {mode === "online" && <p className="setup__text">Host a duel and send your friend the code, or join theirs. The host's settings count for both of you.</p>}
        {mode === "hotseat" && (
          <>
            <p className="setup__text">Build in secret, pass the phone, then watch the battle together.</p>
            <div className="seat-names">
              {([0, 1] as const).map((i) => (
                <label key={i}>
                  <span className="setup__label">Player {i + 1}</span>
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
          </>
        )}

        <span className="setup__label">Match length{(START_HP_OPTIONS as readonly number[]).includes(rules.startHp) ? "" : `: ${rules.startHp} health`}</span>
        <Segments
          label="Match length, by starting health"
          options={START_HP_OPTIONS.map((hp) => ({ id: hp as number, label: `${hp < 200 ? "Quick" : hp > 200 ? "Long" : "Standard"}, ${hp}` }))}
          value={rules.startHp}
          onPick={(startHp) => onRules({ startHp })}
        />
        <p className="setup__hint">Longer matches are more one-sided.</p>

        <button className="setup__rules" aria-expanded={more} onClick={() => setMore((m) => !m)}>
          <span>
            <b>{line.title}</b>
            <small>{line.text}</small>
          </span>
          <span className="setup__change">{more ? "Done" : "Change"}</span>
        </button>
        {more && <MatchSettings rules={rules} onRules={onRules} twoPlayer={mode === "hotseat"} online={mode === "online"} />}

        {mode === "online" ? (
          <div className="setup__two">
            <button className="go-btn go-btn--center" onClick={() => begin(props.onHost)}><b>Host duel</b></button>
            <button className="line-btn line-btn--center" onClick={() => begin(props.onJoin)}>Join with a code</button>
          </div>
        ) : (
          <button className="go-btn go-btn--center" onClick={() => begin(mode === "cpu" ? props.onPlay : props.onHotseat)}><b>Start match</b></button>
        )}
        {replaces && <p className="setup__warn">This replaces your round {replaces.round} match.</p>}
      </div>
    </div>
  );
}

const TOGGLES: { key: "easy" | "synergies" | "upgrades" | "commanders" | "events"; label: string; hint: string }[] = [
  { key: "easy", label: "Easy mode", hint: "Undo also takes back rerolls" },
  { key: "synergies", label: "Class bonuses", hint: "For 5 units of one class" },
  ...(commandersOn() ? [{ key: "commanders" as const, label: "Commanders", hint: "Pick 1 of 3 before round 1, for the whole match" }] : []),
  { key: "upgrades", label: "Upgrades", hint: "A pick every 3 rounds" },
  { key: "events", label: "Round events", hint: "Every 4 rounds, the one behind picks first" },
];

/** Everything the sheet folds away: custom health, the level cap, unlocks and the switches. */
function MatchSettings({ rules, onRules, twoPlayer, online }: { twoPlayer?: boolean; online?: boolean; rules: MatchRules; onRules: (r: Partial<MatchRules>) => void }) {
  /** What's typed as custom health, kept until it's a valid number. */
  const [draft, setDraft] = useState<string | null>(null);
  const commitDraft = () => {
    const hp = clampStartHp(parseInt(draft ?? "", 10));
    if (hp !== null) onRules({ startHp: hp });
    setDraft(null);
  };
  return (
    <div className="match-settings">
      <label className="hp-custom">
        Starting health
        <input
          type="number"
          inputMode="numeric"
          min={START_HP_MIN}
          max={START_HP_MAX}
          step={10}
          value={draft ?? String(rules.startHp)}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitDraft}
          onKeyDown={(e) => e.key === "Enter" && commitDraft()}
        />
        <small>
          {START_HP_MIN} to {START_HP_MAX}
        </small>
      </label>
      <span className="setup__label">Level cap</span>
      <Segments label="Level cap" options={LEVEL_CAP_OPTIONS.map((cap) => ({ id: cap as number, label: String(cap) }))} value={rules.levelCap} onPick={(levelCap) => onRules({ levelCap: levelCap as MatchRules["levelCap"] })} />
      <small className="setup__hint">Units stop merging here, and their ability gets its best form.</small>
      {!online && (
        <>
          <span className="setup__label">Upgrades you can be offered</span>
          <Segments
            label="Unlocks"
            // With no CPU, Even and Yours are the same thing.
            options={UNLOCK_OPTIONS.filter((o) => !twoPlayer || o.id !== "even").map((o) => ({ id: o.id, label: o.label }))}
            value={twoPlayer && rules.unlocks === "even" ? "mine" : (rules.unlocks ?? "mine")}
            onPick={(unlocks) => onRules({ unlocks })}
          />
          <small className="setup__hint">
            {twoPlayer
              ? rules.unlocks === "all"
                ? "Every upgrade, for both players."
                : "The ones unlocked on this phone, for both players."
              : `${UNLOCK_OPTIONS.find((o) => o.id === (rules.unlocks ?? "mine"))!.hint}.`}
          </small>
        </>
      )}
      <div className="match-settings__toggles">
        {TOGGLES.map((t) => (
          <Switch key={t.key} on={!!rules[t.key]} onChange={(on) => onRules({ [t.key]: on })} label={t.label} hint={t.hint} />
        ))}
      </div>
    </div>
  );
}
