import { useCallback, useEffect, useRef, useState } from "react";
import { commandersOn } from "./game/commanders";
import type { Difficulty, MatchRules } from "./game/match";
import { loadMatch, loadSettings, saveSettings, type SavedMatch, type Settings } from "./game/save";
import { audioContext, setSoundEnabled, unlockSound } from "./game/sound";
import { setMusic, setMusicEnabled } from "./game/music";
import { Game } from "./ui/Game";
import { Title } from "./ui/Title";
import { Lobby, type LobbyProps } from "./ui/Lobby";
import { CodexView, HelpPanel } from "./ui/Overlays";
import { UpdatePrompt } from "./ui/UpdatePrompt";
import { tutorialDone } from "./ui/Tutorial";
import { PatchNotes, hasUnseenNotes } from "./ui/PatchNotes";
import { EMPTY_DRAFT, FeedbackPanel, type FeedbackDraft } from "./ui/Feedback";
import { afterPaint, captureScreenshot } from "./game/feedback";
import { leaveRoom, loadSession, readSession, saveSession, type Session } from "./online/room";
import { setKawaii } from "./game/kawaii";
import { setMyLook } from "./board/looks";
import { setGraphics } from "./game/graphics";
import { googleRedirectPending } from "@pwa-games/backend-client";
import { startAccount, useAccount, useUsername } from "./online/account";
import { AccountPanel } from "./ui/Account";
import { ProgressPanel } from "./ui/Progress";
import { ChallengeScreen } from "./ui/Challenge";
import { GauntletScreen, scoreText } from "./ui/Gauntlet";
import type { Ghost } from "./game/ghost";
import { findGhost, setSharing, sharingOn, syncRating } from "./online/ghosts";
import { FIGHTS, endFight, fightLabel, getFoe, loadRun, runScore, runXp, saveRun, type Gauntlet } from "./game/gauntlet";
import { LEVEL_LABEL, dailyChallenge, dayKey, foeOf, loadFight, loadResults, recordTry, saveFight, startChallenge as challengeMatch, type ChallengeEnd } from "./game/challenge";
import { awardRun, recordRun, useProgress, type XpAward } from "./online/progress";
import { seatNames } from "./game/hotseat";
import { styleUnlockLevel } from "./game/progression";
import "./App.css";

// Screens. App owns what outlives a single match — the settings, the saved
// match, the online session, which screen is up — and `Game` owns one match
// from round 1 to the result. Starting a match mounts a fresh Game; leaving
// one unmounts it, so no match state can leak from one run into the next.

type Screen = "title" | "game";

/** A ghost duel's settings: the standard ones, which every shared match was played under. */
const STANDARD: Partial<MatchRules> = { startHp: 200, levelCap: 10, easy: false, synergies: true, upgrades: true, commanders: true, events: true };

/** The title screen's match settings, as the rules a match is built with. */
const rulesFrom = (s: Settings): MatchRules => ({
  startHp: s.startHp,
  easy: s.easy,
  synergies: s.synergies,
  upgrades: s.upgrades,
  commanders: commandersOn() ? s.commanders : true,
  events: s.events,
  levelCap: s.levelCap,
  unlocks: s.unlocks,
  // Every match is a gold match (newBoard forces it); the old switch is ignored.
  economy: true,
});

/** What `Game` was mounted with. `key` forces a remount when this changes. */
interface Run {
  id: number;
  resume: SavedMatch | null;
  difficulty: Difficulty;
  /** Settings for a fresh CPU match. */
  rules?: MatchRules;
  online?: Session;
  /** Pass and play: the two players' names. */
  hotseat?: [string, string];
  /** The first-match tutorial (vs Easy, never saved). */
  tutorial?: boolean;
  /** A daily challenge (its UTC day). */
  challenge?: { day: string };
  /** A fight of the Gauntlet run in progress. */
  gauntlet?: boolean;
  /** A ghost duel: the ghost to play. */
  ghost?: Ghost;
}

/** A code from a shared invite link (?join=CODE), taken once at startup. */
function takeJoinCode(): string | undefined {
  try {
    const url = new URL(location.href);
    const code = url.searchParams.get("join") ?? undefined;
    if (code) {
      url.searchParams.delete("join");
      history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
    return code;
  } catch {
    return undefined;
  }
}

/** Read as the page loads, not in a useState initialiser: in dev React runs those twice, and the first run had already used the code up. */
const JOIN_CODE = takeJoinCode();

export default function App() {
  const [screen, setScreen] = useState<Screen>("title");
  const [settings, setSettings] = useState<Settings>(loadSettings);
  /** The save as the title screen last read it, for the Continue button. */
  const [saved, setSaved] = useState<SavedMatch | null>(loadMatch);
  const [savedHotseat, setSavedHotseat] = useState<SavedMatch | null>(() => loadMatch("hotseat"));
  const [savedGhost, setSavedGhost] = useState<SavedMatch | null>(() => loadMatch("ghost"));
  /** Looking for a ghost to play. */
  const [finding, setFinding] = useState(false);
  const [share, setShare] = useState(sharingOn);
  const [run, setRun] = useState<Run | null>(null);
  const [help, setHelp] = useState(false);
  const [units, setUnits] = useState(false);
  const [notes, setNotes] = useState(false);
  const [newNotes, setNewNotes] = useState(hasUnseenNotes);
  /** An online duel this device was in, offered for rejoining after a reload. */
  const [savedOnline, setSavedOnline] = useState<Session | null>(loadSession);
  const [lobby, setLobby] = useState<Pick<LobbyProps, "kind" | "session" | "code"> | null>(() => {
    return JOIN_CODE ? { kind: "join", code: JOIN_CODE } : null;
  });
  const [notice, setNotice] = useState<string | null>(null);
  /** The open feedback form, with the screenshot taken just before it opened. */
  const [feedback, setFeedback] = useState<{ shot: string | null; context: string } | null>(null);
  /** What's typed in the form, kept across a Retake (and a Cancel, until it's sent). */
  const [draft, setDraft] = useState<FeedbackDraft>(EMPTY_DRAFT);
  const runId = useState(() => ({ n: 0 }))[0];
  const account = useAccount();
  const username = useUsername();
  /** The account screen. Opens by itself on the way back from a Google redirect, to show how it went. */
  const [accountOpen, setAccountOpen] = useState(googleRedirectPending);
  const [progressOpen, setProgressOpen] = useState(false);
  /** The daily challenge screen: which day, and how the fight just played went. */
  const [challengeView, setChallengeView] = useState<{ day: string; last?: ChallengeEnd } | null>(null);
  /** The daily fight that just ended, for the screen it goes back to. */
  const challengeLast = useRef<ChallengeEnd | undefined>(undefined);

  /** The Gauntlet run (its own save), its screen, and what it earned once over. */
  const [gauntlet, setGauntlet] = useState<Gauntlet | null>(loadRun);
  const [gauntletOpen, setGauntletOpen] = useState(false);
  const [runAward, setRunAward] = useState<XpAward | undefined>();
  const keepRun = (next: Gauntlet | null) => {
    setGauntlet(next);
    saveRun(next);
    if (next?.stage !== "over") setRunAward(undefined);
  };

  /** A run is over, however it ended: XP for the fights won. */
  const endRun = (over: Gauntlet) => {
    keepRun(over);
    if (over.fight > 0) setRunAward(awardRun(runXp(over)));
  };

  // Follow the account only if this device signed in before; a guest loads nothing.
  useEffect(startAccount, []);

  useEffect(() => saveSettings(settings), [settings]);
  useEffect(() => setSoundEnabled(settings.sound), [settings.sound]);
  // A style is a progression unlock: one this player hasn't claimed (a guest,
  // or a different account) plays as Normal, and the setting is kept for later.
  const progress = useProgress();
  const look = styleUnlockLevel(settings.look) <= progress.unlockedLevel ? settings.look : "normal";
  useEffect(() => {
    // The page's own look (App.css: html[data-look]) follows it too.
    document.documentElement.dataset.look = look;
    setKawaii(look === "kawaii");
    setMyLook(look);
  }, [look]);
  useEffect(() => setMusicEnabled(settings.music), [settings.music]);
  // Graphics: set while rendering, not in an effect, because child effects run
  // first and the title duel and result backdrop read it as they mount.
  // Canvases read it as they draw; App.css (html[data-graphics]) drops the page blur.
  setGraphics(settings.graphics);
  document.documentElement.dataset.graphics = settings.graphics;
  // The menu track on every screen outside a match; a match sets its own
  // track per phase.
  useEffect(() => {
    if (screen !== "game") setMusic("menu");
  }, [screen]);
  // Browsers only start audio from a gesture, and the menu has music now, so
  // the first tap anywhere unlocks it (it used to wait for Play). iOS Safari
  // doesn't count a finger's pointerdown (touchstart) as one, only the end of
  // the tap, so it listens for several and stops once audio is running.
  useEffect(() => {
    if (!settings.sound) return;
    const events = ["pointerdown", "touchend", "click", "keydown"] as const;
    const unlock = () => {
      unlockSound();
      if (audioContext()?.state === "running") for (const e of events) window.removeEventListener(e, unlock);
    };
    for (const e of events) window.addEventListener(e, unlock, { passive: true });
    return () => {
      for (const e of events) window.removeEventListener(e, unlock);
    };
  }, [settings.sound]);

  const start = (difficulty: Difficulty, resume: SavedMatch | null) => {
    // Audio can only start from a gesture, and this click is one.
    if (settings.sound) unlockSound();
    setSettings((s) => ({ ...s, difficulty }));
    setRun({ id: ++runId.n, resume, difficulty, rules: rulesFrom(settings) });
    setScreen("game");
  };

  /** Pass and play: a fresh match, or the one in progress. */
  const startHotseat = (resume: SavedMatch | null) => {
    if (settings.sound) unlockSound();
    setRun({ id: ++runId.n, resume, difficulty: "normal", rules: { ...rulesFrom(settings), ...(settings.unlocks === "even" ? { unlocks: "mine" as const } : {}) }, hotseat: resume?.hotseat?.names ?? seatNames(settings.names) });
    setScreen("game");
  };

  /** Into the Gauntlet fight `g` holds: a new one, or the one left part-way. */
  const startGauntlet = (g: Gauntlet) => {
    if (settings.sound) unlockSound();
    keepRun(g);
    setRun({ id: ++runId.n, resume: g.match!, difficulty: g.match!.difficulty ?? "normal", gauntlet: true });
    setScreen("game");
  };

  /** A ghost duel: the one in progress, or a new ghost near your rating. */
  const startGhost = async (resume: SavedMatch | null, skip?: string) => {
    if (settings.sound) unlockSound();
    if (resume?.ghost) {
      setRun({ id: ++runId.n, resume, difficulty: "normal", ghost: resume.ghost });
      setScreen("game");
      return;
    }
    setFinding(true);
    // Let "Finding" paint first: a CPU ghost is a whole match played out here.
    await new Promise((r) => setTimeout(r, 60));
    const ghost = await findGhost(await syncRating(), skip);
    setFinding(false);
    setRun({ id: ++runId.n, resume: null, difficulty: "normal", ghost, rules: { ...rulesFrom(settings), ...STANDARD } });
    setScreen("game");
  };

  /**
   * Fight a day's challenge: the one left part-way for that day, or a new one
   * holding `picks` (its upgrades). One fight is kept at a time, so starting
   * another day's drops it. Back to the calendar after.
   */
  const startChallenge = (day: string, picks: string[] = []) => {
    if (settings.sound) unlockSound();
    let fight = loadFight();
    if (fight?.day !== day) {
      fight = { day, picks, match: challengeMatch(dailyChallenge(day), picks) };
      saveFight(fight);
    }
    challengeLast.current = undefined;
    setChallengeView({ day });
    setRun({ id: ++runId.n, resume: fight.match, difficulty: fight.match.difficulty ?? "normal", challenge: { day } });
    setScreen("game");
  };

  /** The tutorial: a fresh match against Easy with the coach on. Leaves any save alone. */
  const startTutorial = () => {
    if (settings.sound) unlockSound();
    setRun({ id: ++runId.n, resume: null, difficulty: "easy", tutorial: true });
    setScreen("game");
  };

  const startOnline = useCallback(
    (s: Session) => {
      if (settings.sound) unlockSound();
      saveSession(s);
      setLobby(null);
      setNotice(null);
      setSavedOnline(s);
      setRun({ id: ++runId.n, resume: null, difficulty: settings.difficulty, online: s });
      setScreen("game");
    },
    [settings.sound, settings.difficulty, runId],
  );

  /**
   * Screenshot what's on screen, then open the feedback form. Whatever opened
   * it (☰) has just been closed, so wait for that to paint away first.
   */
  const openFeedback = async (context: string) => {
    setFeedback(null);
    await afterPaint();
    const shot = await captureScreenshot();
    setFeedback({ shot, context });
  };

  const toTitle = () => {
    // Leaving an online duel closes it for the other side too: there's no
    // half-match to come back to once one row stops committing.
    if (run?.online) {
      void leaveRoom(run.online);
      saveSession(null);
      setSavedOnline(null);
    }
    // A Gauntlet fight goes back to its run, a daily challenge to its calendar.
    if (run?.gauntlet) setGauntletOpen(true);
    if (run?.challenge) setChallengeView({ day: run.challenge.day, last: challengeLast.current });
    setRun(null);
    setScreen("title");
    setSaved(loadMatch()); // may have been cleared, or advanced several rounds
    setSavedHotseat(loadMatch("hotseat"));
    setSavedGhost(loadMatch("ghost"));
  };

  /** A daily challenge's fight in Game: saved as it goes, recorded once decided. */
  const challengeProps = (day: string) => {
    const ch = dailyChallenge(day);
    return {
      foe: foeOf(ch),
      label: "Daily challenge",
      sub: `${foeOf(ch).name} · ${LEVEL_LABEL[ch.difficulty]}`,
      daily: true,
      onSave: (match: SavedMatch) => {
        const f = loadFight();
        if (f?.day === day) saveFight({ ...f, match });
      },
      onEnd: (end: ChallengeEnd) => {
        const picks = loadFight()?.picks;
        saveFight(null);
        recordTry(day, end, picks);
        challengeLast.current = { won: end.won, hp: end.hp, foeHp: end.foeHp, rounds: end.rounds };
      },
    };
  };

  const rejoin = async () => {
    if (!savedOnline) return;
    try {
      const room = await readSession(savedOnline);
      if (!room || room.left) {
        saveSession(null);
        setSavedOnline(null);
        setNotice("That duel has ended.");
        return;
      }
      // A host whose guest never arrived goes back to showing the code.
      // A rematch may have started since this device saved the session.
      const session = { ...savedOnline, match: room.match ?? 1 };
      if (session.me === "p1" && !room.guest) setLobby({ kind: "host", session });
      else startOnline(session);
    } catch {
      setNotice("Couldn't reach the server. Check your connection.");
    }
  };

  const fightNow = loadFight();
  const today = dailyChallenge(dayKey());
  return (
    <div className="app-root">
      {screen === "game" && run ? (
        <Game
          key={run.id}
          resume={run.resume}
          difficulty={run.difficulty}
          rules={run.rules}
          online={run.online}
          hotseat={run.hotseat}
          tutorial={run.tutorial}
          ghost={run.ghost}
          gauntlet={
            run.gauntlet && gauntlet
              ? {
                  foe: getFoe(gauntlet.foe)!,
                  label: fightLabel(gauntlet.fight),
                  onSave: (match) => setGauntlet((g) => {
                    if (!g || g.stage !== "fight") return g;
                    const next = { ...g, match };
                    saveRun(next);
                    return next;
                  }),
                  onEnd: (end) => {
                    const next = endFight(gauntlet, end);
                    if (next.fight > 0) recordRun(runScore(next));
                    if (next.stage === "over") endRun(next);
                    else keepRun(next);
                  },
                }
              : run.challenge
                ? challengeProps(run.challenge.day)
                : undefined
          }
          speed={settings.speed}
          onSpeed={(speed) => setSettings((s) => ({ ...s, speed }))}
          sound={settings.sound}
          onSound={(sound) => {
            if (sound) unlockSound();
            setSettings((s) => ({ ...s, sound }));
          }}
          music={settings.music}
          onMusic={(music) => {
            if (music && settings.sound) unlockSound();
            setSettings((s) => ({ ...s, music }));
          }}
          look={look}
          onLook={(look) => setSettings((s) => ({ ...s, look }))}
          graphics={settings.graphics}
          onGraphics={(graphics) => setSettings((s) => ({ ...s, graphics }))}
          battleLog={settings.battleLog}
          onBattleLog={(battleLog) => setSettings((s) => ({ ...s, battleLog }))}
          onExit={toTitle}
          onRematch={(match) => run.online && startOnline({ ...run.online, match })}
          onPlayAgain={
            run.online || run.tutorial || run.challenge || run.gauntlet
              ? undefined
              : run.ghost
                ? () => void startGhost(null, run.ghost?.id)
                : (difficulty, rules) => {
                  if (settings.sound) unlockSound();
                  setRun({ id: ++runId.n, resume: null, difficulty, rules, hotseat: run.hotseat });
                }
          }
          onFeedback={(context) => void openFeedback(context)}
          onProgress={() => setProgressOpen(true)}
        />
      ) : (
        <Title
          saved={saved}
          difficulty={settings.difficulty}
          onDifficulty={(difficulty) => setSettings((s) => ({ ...s, difficulty }))}
          rules={rulesFrom(settings)}
          onRules={(r) => setSettings((s) => ({ ...s, ...r }))}
          sound={settings.sound}
          onSound={(sound) => {
            if (sound) unlockSound();
            setSettings((s) => ({ ...s, sound }));
          }}
          music={settings.music}
          onMusic={(music) => {
            if (music && settings.sound) unlockSound();
            setSettings((s) => ({ ...s, music }));
          }}
          onPlay={() => start(settings.difficulty, null)}
          onResume={() => saved && start(saved.difficulty ?? settings.difficulty, saved)}
          names={settings.names}
          onNames={(names) => setSettings((s) => ({ ...s, names }))}
          savedHotseat={savedHotseat}
          onHotseat={() => startHotseat(null)}
          onResumeHotseat={() => startHotseat(savedHotseat)}
          onHelp={() => setHelp(true)}
          onCodex={() => setUnits(true)}
          onChallenge={() => setChallengeView({ day: dayKey() })}
          onGhost={() => void startGhost(savedGhost)}
          ghostNote={finding ? "Finding an opponent…" : savedGhost ? `Continue, round ${savedGhost.round}` : "A real player's match"}
          share={share}
          onShare={(on) => {
            setSharing(on);
            setShare(on);
          }}
          onGauntlet={() => setGauntletOpen(true)}
          gauntletNote={gauntlet && gauntlet.stage !== "over" ? `In progress, ${gauntlet.fight} of ${FIGHTS} won` : "Eight fights, one life"}
          challengeNote={fightNow ? `In progress, round ${fightNow.match.round}` : loadResults()[dayKey()]?.wonAt ? "Won today" : `${foeOf(today).name}, ${LEVEL_LABEL[today.difficulty].toLowerCase()}`}
          challengeUnit={foeOf(today).units[0]}
          gauntletBest={scoreText(progress.bestRun)}
          onNotes={() => {
            setNotes(true);
            setNewNotes(false);
          }}
          newNotes={newNotes}
          onTutorial={startTutorial}
          suggestTutorial={!saved && !tutorialDone()}
          rejoinCode={savedOnline?.code ?? null}
          notice={notice}
          onHost={() => {
            setNotice(null);
            setLobby({ kind: "host" });
          }}
          onJoin={() => {
            setNotice(null);
            setLobby({ kind: "join" });
          }}
          onRejoin={() => void rejoin()}
          onFeedback={() => void openFeedback("title")}
          look={look}
          onLook={(look) => setSettings((s) => ({ ...s, look }))}
          graphics={settings.graphics}
          onGraphics={(graphics) => setSettings((s) => ({ ...s, graphics }))}
          accountLabel={
            account.status === "signed-in"
              ? account.account.verified
                ? (username && `@${username}`) || account.account.name || account.account.email || "Account"
                : "Confirm email"
              : account.status === "loading"
                ? "…"
                : "Guest · Sign in"
          }
          accountAlert={account.status === "signed-in" && !account.account.verified}
          onAccount={() => setAccountOpen(true)}
          onProgress={() => setProgressOpen(true)}
        />
      )}
      {lobby && (
        <Lobby
          {...lobby}
          rules={rulesFrom(settings)}
          onReady={startOnline}
          onClose={() => {
            setLobby(null);
            setSavedOnline(loadSession());
          }}
        />
      )}
      {challengeView && screen === "title" && (
        <ChallengeScreen
          key={`${challengeView.day}:${challengeView.last}`}
          {...challengeView}
          onDay={(day) => setChallengeView({ day })}
          onPlay={startChallenge}
          onClose={() => setChallengeView(null)}
        />
      )}
      {gauntletOpen && screen === "title" && (
        <GauntletScreen
          run={gauntlet}
          best={progress.bestRun}
          xp={runAward}
          rules={rulesFrom(settings)}
          onUnlocks={(unlocks) => setSettings((s) => ({ ...s, unlocks }))}
          onRun={keepRun}
          onGiveUp={() => gauntlet && (gauntlet.fight > 0 ? endRun({ ...gauntlet, stage: "over", won: false, foe: undefined, match: undefined }) : keepRun(null))}
          onFight={startGauntlet}
          onProgress={() => setProgressOpen(true)}
          onClose={() => {
            setGauntletOpen(false);
            // A finished run has been read: the next visit starts a new one.
            if (gauntlet?.stage === "over") keepRun(null);
          }}
        />
      )}
      {help && <HelpPanel onClose={() => setHelp(false)} />}
      {units && <CodexView onClose={() => setUnits(false)} />}
      {notes && <PatchNotes onClose={() => setNotes(false)} />}
      {accountOpen && <AccountPanel onClose={() => setAccountOpen(false)} />}
      {progressOpen && (
        <ProgressPanel
          onClose={() => setProgressOpen(false)}
          onSignIn={() => {
            setProgressOpen(false);
            setAccountOpen(true);
          }}
        />
      )}
      {feedback && (
        <FeedbackPanel
          shot={feedback.shot}
          context={feedback.context}
          draft={draft}
          onDraft={setDraft}
          onRetake={() => void openFeedback(feedback.context)}
          onClose={(sent) => {
            setFeedback(null);
            if (sent) setDraft(EMPTY_DRAFT);
          }}
        />
      )}
      <UpdatePrompt />
    </div>
  );
}
