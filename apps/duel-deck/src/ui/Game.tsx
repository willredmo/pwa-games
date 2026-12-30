import { liveOf } from "../game/describe";
import { Coin } from "./Coin";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  capacityOf,
  cloneBoard,
  levelCapOf,
  emptySpotCount,
  findUnitCell,
  insertUnit,
  makeUnit,
  mergePlaced,
  moveUnit,
  occupants,
  replaceUnit,
  sideUnits,
  upgradeUnit,
  writeLane,
} from "../engine/board";
import { resolveRound } from "../engine/combat";
import { ClassMark } from "./ClassMark";
import { RoundStrikes, type Strike, type StrikeRun } from "./RoundStrikes";
import { victorySounds } from "../board/victory";
import { CLASS_LOOK } from "../board/class-marks";
import { ARCHETYPES, OFFER_KEYS, SYNERGIES, UNITS, isMastered, levelOf, synergyOf } from "../engine/units";
import type { Archetype, Board, RoundResult, Side, Unit } from "../engine/types";
import {
  augmentOfferCount,
  ENEMY,
  OFFER_COUNT,
  PICK_COUNT,
  PLAYER,
  aiCommit,
  aiTakeAugment,
  chargeNewUpgrades,
  drillFor,
  rowMaxed,
  type AiTrace,
  aiEconomyCommit,
  type Difficulty,
  isAugmentRound,
  nextAugmentRound,
  knightAt,
  unitRerollsFor,
  upgradeTier,
  augmentRerollsFor,
  newBoard,
  rulesOf,
  rulesSummary,
  startHpOf,
  type MatchRules,
  refreshForRound,
  addCardLevels,
  rollOffer,
} from "../game/match";
import {
  OFFERED_AUGMENTS as AUGMENTS,
  createAugmentState,
  applyTarget,
  getAugment,
  mergeRatioFor,
  newUpgradeSeed,
  offerAugments,
  rerollAugment,
  rollRarity,
  takeAugment,
  levelUp,
  transferGrant,
  type AugmentDef,
  type AugmentState,
} from "../game/augments";
import { growthSince, permanentStats, settleRound, settleTrade, type Growth, type TradeLine } from "../game/roundEnd";

/** Badge glyph for an augment id — "✦" if an id ever outlives its definition. */
const auraIcon = (id: string) =>
  getAugment(id)?.icon ??
  (id === "evt-feast" ? "🍖" : undefined) ??
  (id.startsWith("rel-") ? getRelic(id.slice(4))?.icon : undefined) ??
  (id.startsWith("cmd-") ? getCommander(id.slice(4))?.icon : undefined) ??
  (id === "herald" ? "📯" : id === "warden" ? "🔰" : id === "acolyte" ? "💞" : id === "drill" ? "🎯" : id === "train" ? "🏋️" : id.startsWith("syn-") ? (SYNERGIES[id.slice(4) as Archetype]?.icon ?? "✦") : "✦");
import { cellCenter, onNextSlot, pixelToCell, spotOf, unitBox, unitCenter, type Cell } from "../board/render";
import type { InkFxName, InkFxOpts, MoveName, Places } from "../board/inkfx";
import { POSE_MS, prefersReducedMotion, type Pose, type PoseState } from "../board/anim";
import { inkSide } from "../board/ink";
import { FxLayer, type FxKind } from "../board/fx";
import { levelLabel, setBattleView } from "../board/render";
import { HpBar, type HpLoss } from "./HpBar";
import { aiCommander, commandersOn, dealCommanders, getCommander, powerReadyAt, powerUsable, takeCommander, usePower } from "../game/commanders";
import { CommanderPortrait } from "./CommanderPortrait";
import { PowerButton, PowerPanel } from "./CommanderPower";
import { Icon } from "./icons";
import "./build.css";
import { EmoteBar } from "./EmoteBar";
import { Tutorial } from "./Tutorial";
import { HP_BAR_BLAST_MS, HpBarBlast } from "./HpBarBlast";
import { blastOn, type Graphics } from "../game/graphics";
import { RoundBanner, type BannerTone } from "./RoundBanner";
import { PatchNotes } from "./PatchNotes";
import { PassCover } from "./PassCover";
import { EVENT_SECONDS, aiEvent, dealEvent, eventCard, eventTaken, isEventRound, nextEventRound, takeEvent, type EventDeal } from "../game/events";
import { emptySeat, joinRows, mirrorBoard, mirrorFight, otherSeat, type Hotseat } from "../game/hotseat";
import { IceCracks } from "./IceCracks";
import { UnitPortrait } from "./UnitPortrait";
import { OfferInfo, UnitInfo, type Dock } from "./UnitInfo";
import {
  AugmentPanel,
  AugmentsView,
  ConfirmPanel,
  GrowthPanel,
  BanPanel,
  MatchInfoPanel,
  type MatchInfoTab,
  HelpPanel,
  RoundStatsPanel,
  ResultPanel,
  CodexView,
} from "./Overlays";
import { emptyStats, mvpOf, recordRound, type MatchStats } from "../game/stats";
import { MatchLog, rowLog, type PickLog } from "../game/telemetry";
import type { Foe } from "../game/gauntlet";
import { ghostRow, recordCommit, standardRules, type Ghost } from "../game/ghost";
import { rateGhostDuel, shareGhost } from "../online/ghosts";
import { getRelic } from "../game/relics";
import { SAVE_VERSION, SPEEDS, clearMatch, saveMatch, type Look, type SavedMatch, type Speed } from "../game/save";
import { drum, sfx } from "../game/sound";
import { setMusic } from "../game/music";
import { myLook, setFoeLook } from "../board/looks";
import { askRematch, matchOf, packCommit, otherPlayer, sendCommit, sendEvent, unpackCommit, watchRoom, type Commit, type EventPick, type Session } from "../online/room";
import { UpdatePrompt } from "./UpdatePrompt";
import { displayName, isKawaii, kawaiiName, uwu, uwuWords } from "../game/kawaii";
import { MenuPanel } from "./MenuPanel";
import { awardMatch, unlockedUpgrades, type XpAward } from "../online/progress";
import { cardKey, cardLevel, cardStats } from "../game/cards";
import { ECON, luckCost, luckOf, oddsText, type Earned, affordable, payCard, banCost, buyHeal, canBan, canBuyUpgrade, payReroll, rerollCost, upgradeCost, canHeal, cardPrice, earnRound, earnings, econOf, healAmount, incomeCost, levelCost, sellValue, slotCost, type Econ } from "../game/economy";
import { SidePanels } from "./SidePanels";
import {
  dropAction,
  dropLabelFor,
  mergeTargetFor as mergeTargetOf,
  offerDropAction,
  shortOptionsHint,
  outcomeHint,
  targetKindsFor,
  unitDropAction,
  validTargetsFor,
  type DropRules,
  type Grab,
  type UnitGrab,
} from "./game/dropRules";
import { BOARD_ZOOM_MS, useBoardLoop, useBoardZoom, type BoardView } from "./game/boardView";
import { useOnlineRoom } from "./game/useOnlineRoom";
import { LongShort } from "./game/LongShort";
import { SynergyMeter, synergyGoalOf } from "./game/SynergyMeter";
import { useTimeouts } from "./game/useTimeouts";
import { RESULT_MS, buildFrames, statText, type Frame } from "./game/frames";
import { playBattle, type FeedPart, type FeedTone, type FxExtra, type PlaybackStage, type PlaybackTimers } from "./game/playback";

/** Matches the phone breakpoint in App.css. */
const COMPACT_QUERY = "(max-width: 44.99rem)";
const DIFFICULTY_LABEL: Record<Difficulty, string> = { easy: "Easy", normal: "Normal", hard: "Hard" };
/** Pointer travel before a press becomes a drag rather than a click. */
const DRAG_THRESHOLD_PX = 4;
/** Lines kept in the battle feed (the oldest fade out as new ones arrive). */
const FEED_MAX = 4;
/**
 * Whether the battle feed has anywhere to show. Since the battle view (1.7.2)
 * the row it sits in collapses during a battle, and the result screen covers
 * it after, so each line was a re-render of the whole match screen that nobody
 * saw: 19 of a 42-render battle. The setting and the feed code stay for when
 * it gets a place again.
 */
const FEED_SHOWN = false;
interface FeedItem {
  id: number;
  tone: FeedTone;
  parts: FeedPart[];
}

/** Touch has no hover: holding this long on a unit or offer card opens its info card. */
const LONG_PRESS_MS = 450;
/**
 * The tutorial's first two offers, so the lesson always has what it needs:
 * round 1 deals Strikers and Guards, round 2 deals both again, so whatever
 * the player took, a merge is on offer when the merge step comes up.
 */
const TUTORIAL_OFFERS: Record<number, string[]> = {
  1: ["striker", "guard", "berserker", "striker", "guard"],
  2: ["striker", "guard", "berserker", "medic", "bulwark"],
};
/** Losing the match: wait for the last fall to read, then the blast plays this long before the result screen. */
const EXPLOSION_DELAY_MS = 350;
const EXPLOSION_MS = 1700;
/** Winning the match: a beat after the last blow, the enemy's HP bar blows up (see HpBarBlast). */
const BAR_BLAST_DELAY_MS = 300;
/** The loser's health bar breaking after a round, at normal speed. */
const LOSS_MS = 1700;
/**
 * The end of a round, one survivor after another (the user's picks, 2026-12-30; design/battle/end.html):
 * each swings, its stroke leaves STROKE_MS in and lands at STRIKE_MS. The next starts STRIKE_GAP_MS later
 * (closer together in a long row, so all are in within STRIKES_MAX_MS), then the bar breaks and they
 * celebrate, and any health regained comes in HEAL_MS after that.
 */
const STROKE_MS = 230;
const STRIKE_MS = 360;
const STRIKE_GAP_MS = 200;
const STRIKES_MAX_MS = 700;
const BREAK_AFTER_MS = 180;
const HEAL_MS = 650;
/** Longer when it's the side whose bar just broke, so the green doesn't land on the red. */
const HEAL_LATER_MS = 1350;
/** Victory moves start this far apart, front to back; so do fallen units rising for the next round. */
const STAGGER_MS = 80;

/**
 * "waiting" is online only: your row is committed and locked, and the round
 * can't resolve until the opponent commits theirs too.
 */
type Phase = "pick" | "augment" | "event" | "battle" | "over" | "waiting";

/** Everything a pick-phase action can change, captured just before it. */
interface UndoEntry {
  board: Board;
  usedOffers: number[];
  /** Taking a frozen card unfreezes it, so undo must put that back. */
  frozen: number[];
  picksLeft: number;
  /** The purse, in a gold match. */
  econ?: Econ;
  /** The round's telemetry picks, so an undone pick isn't logged. */
  picks: PickLog[];
  /**
   * Merges move augment grants (Last Stand) between unit ids by mutating the
   * augment state, so the grants are snapshotted too — restoring only the
   * board would strand a grant on a unit that no longer exists.
   */
  grants: AugmentState["grants"];
  /** The offer and rerolls left, so easy mode's undo can take back a reroll. */
  offer: string[];
  unitRerolls: number;
}




export interface GameProps {
  /**
   * A match to resume, or null to start a fresh one. Read once on mount —
   * App remounts Game (via `key`) to start a different match, so this never
   * has to be watched for changes.
   */
  resume: SavedMatch | null;
  /** Opponent for a fresh match; a resumed one keeps the one it was saved with. */
  difficulty: Difficulty;
  /** Battle playback multiplier, cycled by the HUD button. */
  speed: Speed;
  onSpeed: (speed: Speed) => void;
  sound: boolean;
  onSound: (on: boolean) => void;
  music: boolean;
  onMusic: (on: boolean) => void;
  look: Look;
  onLook: (look: Look) => void;
  graphics: Graphics;
  onGraphics: (g: Graphics) => void;
  battleLog: boolean;
  onBattleLog: (on: boolean) => void;
  /** Back to the title screen (New match, or leaving a finished one). */
  onExit: () => void;
  /**
   * Pass and play: both players on this phone, by name (a resumed match keeps
   * its own). See game/hotseat.ts for how the sides swap.
   */
  hotseat?: [string, string];
  /** Set for an online match: the opponent is a person, not `aiCommit`. */
  online?: Session;
  /** The first-match tutorial: coach card, set first offers, never saved or logged. */
  tutorial?: boolean;
  /** Settings for a fresh CPU match (online uses the room's; the tutorial the defaults). */
  rules?: MatchRules;
  /** Online: both players accepted a rematch, and the room is now on match `match`. */
  onRematch?: (match: number) => void;
  /**
   * A CPU match: start a fresh one straight away against the same opponent
   * under the same rules, without the title screen (absent for the tutorial,
   * a Gauntlet fight, a daily challenge and online, which has the rematch handshake instead).
   */
  onPlayAgain?: (difficulty: Difficulty, rules: MatchRules) => void;
  /** Report a bug or suggest a feature; `context` says where the player was. */
  onFeedback: (context: string) => void;
  /** Open the progression track (from the result screen's XP bar). */
  onProgress?: () => void;
  /** A ghost duel: a real player's recorded match is the enemy (game/ghost.ts). */
  ghost?: Ghost;
  /**
   * A fight against a themed opponent, built as a saved match: one fight of a
   * Gauntlet run (game/gauntlet.ts), or a daily challenge (game/challenge.ts,
   * `daily`). `resume` holds it, App keeps the run or the day.
   */
  gauntlet?: {
    foe: Foe;
    /** "Fight 3", "Mini-boss", "Daily challenge". */
    label: string;
    /** Under the label on the opening banner (default: the opponent's name). */
    sub?: string;
    /** A daily challenge (its menu says where to come back to it). */
    daily?: boolean;
    onSave: (match: SavedMatch) => void;
    /** Decided, before the result shows. */
    onEnd: (end: { won: boolean; hp: number; foeHp: number; rounds: number; board: Board; player: AugmentState }) => void;
  };
}

export function Game({ resume, difficulty: startDifficulty, speed, onSpeed, sound, onSound, music, onMusic, look, onLook, graphics, onGraphics, battleLog, onBattleLog, onExit, online, tutorial, rules: startRules, onRematch, onPlayAgain, onFeedback, onProgress, hotseat, gauntlet, ghost: ghostProp }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  /** The match being resumed, if any; resuming always lands in the pick phase. */
  const [saved] = useState(() => resume);
  /** A ghost duel's ghost (a resumed one carries its own). */
  const [ghost] = useState(() => saved?.ghost ?? ghostProp);
  /** Your committed rows this match, shared as a ghost when it ends (standard settings only). */
  const record = useRef<Commit[]>(saved?.record ?? []);
  // Online, both devices build the board from the room's settings, so they agree.
  const [board, setBoard] = useState<Board>(
    () => saved?.board ?? newBoard(online ? (online.rules ?? {}) : tutorial ? {} : (startRules ?? {})),
  );
  /** The match's settings, fixed for its whole length (they ride on the board). */
  const rules = rulesOf(board);
  /** What you may be dealt: your unlocks, unless the match opens everything (the Unlocks setting). */
  const playerAllowed = () => (rules.unlocks === "all" && !online ? undefined : unlockedUpgrades());
  /** What the CPU may be dealt: everything, or your unlocks in an Even match. */
  const cpuAllowed = () => (rules.unlocks === "even" ? unlockedUpgrades() : undefined);
  const [round, setRound] = useState(saved?.round ?? 1);
  const [offer, setOffer] = useState<string[]>(
    () =>
      saved?.offer ??
      (tutorial ? TUTORIAL_OFFERS[1].slice() : rollOffer(OFFER_COUNT, saved?.player)),
  );
  // In a gold match, "picks" are the cards this round's gold can still buy.
  const [picksLeft, setPicksLeft] = useState(
    board.rules?.economy
      ? saved
        ? affordable(econOf(saved.player))
        : 1 + Math.floor(ECON.income / ECON.unit)
      : PICK_COUNT,
  );
  /** Bumped when the purse changes on its own, as it isn't React state. */
  const [, setEconTick] = useState(0);
  /** Click-selected and awaiting a destination click. Mirrors `drag`. */
  const [selected, setSelected] = useState<Grab | null>(null);
  /** Offer slots already taken this round — each of the 5 is single-use. */
  const [usedOffers, setUsedOffers] = useState<number[]>([]);
  /**
   * Freeze: offer slots the player has locked. A frozen card survives rerolls
   * and carries into the next round's offer in the same slot, until it's taken
   * (which unfreezes it) or unfrozen. Refs, because startRound is a callback
   * created once and must read the latest.
   */
  const [frozen, setFrozen] = useState<number[]>(() => saved?.frozen ?? []);
  const frozenRef = useRef(frozen);
  frozenRef.current = frozen;
  const offerRef = useRef(offer);
  offerRef.current = offer;
  /** The last save, so a freeze toggle can re-save it with the change. */
  const lastSave = useRef<Omit<SavedMatch, "version"> | null>(null);
  /**
   * Seeds each upgrade choice's rarity (`rollRarity`), so both players are
   * dealt the same one: the room online, saved with the match against the CPU.
   */
  const [upgradeSeed] = useState(() =>
    online ? `${online.code}:${matchOf(online)}` : tutorial ? "tutorial" : (saved?.seed ?? newUpgradeSeed()),
  );
  // Pass `state` while mounting: `playerAug` isn't set up yet there.
  const rarityFor = (r: number, state?: AugmentState) => rollRarity(upgradeSeed, upgradeTier(r), state ?? playerAug.current);
  /** Round events are on (the setting; never in the tutorial). */
  const eventsOn = rules.events !== false && !tutorial;
  /** This round's event, or the last one's (game/events.ts). */
  const eventRef = useRef<EventDeal | null>(saved?.event ?? null);
  const saveKind = hotseat ? ("hotseat" as const) : ghost ? ("ghost" as const) : ("cpu" as const);
  const save = (raw: Omit<SavedMatch, "version">) => {
    const s = { ...raw, seed: upgradeSeed, ...(eventRef.current ? { event: eventRef.current } : {}), ...(hot.current ? { hotseat: hot.current } : {}), ...(ghost ? { ghost } : {}), ...(record.current.length ? { record: record.current } : {}) };
    lastSave.current = s;
    // An online match lives in the room, not in localStorage: half of it is
    // the opponent's, so a local restore would put the two devices out of
    // step. Reloading rejoins through the room instead.
    // The tutorial isn't saved either: it mustn't replace a real match in progress.
    if (gauntlet) gauntlet.onSave({ version: SAVE_VERSION, ...s });
    else if (!online && !tutorial) saveMatch(s);
  };
  /** Balance telemetry for this match (game/telemetry.ts). */
  const [matchLog] = useState(() =>
    tutorial || hotseat || gauntlet || ghost ? MatchLog.none() : online ? MatchLog.online(online.code, online.me, matchOf(online)) : MatchLog.cpu(!!saved, saved?.difficulty ?? startDifficulty),
  );
  // The opponent shows Normal until an online opponent's row arrives with their Style.
  useState(() => setFoeLook(undefined));
  useEffect(() => () => setFoeLook(undefined), []);
  useEffect(() => {
    matchLog.config({ hp: rules.startHp, cap: rules.levelCap, syn: rules.synergies, up: rules.upgrades, easy: rules.easy, ...(rules.economy ? { eco: true } : {}) });
    // Once: a match's rules never change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /**
   * This round's log so far: the cards as dealt, each pick, and rerolls spent.
   * The picks are snapshotted for undo along with the board.
   */
  const roundLog = useRef<{ offer: string[]; picks: PickLog[]; rr: number; augRr: number }>({
    offer: offer.slice(),
    picks: [],
    rr: 0,
    augRr: 0,
  });
  /** The win's slow-motion HP-bar explosion is playing (and the bar stays gone). */
  const [barBlast, setBarBlast] = useState(false);
  /** This match is recorded to share as a ghost: a finished match of your own, on standard settings. */
  const recordable = !tutorial && !hotseat && !gauntlet && standardRules(board);
  /** A ghost duel's rating before and after, once it's over. */
  const ghostRated = useRef<{ from: number; to: number } | null>(null);
  /** Commanders (switched off, see game/commanders.ts): this match has them, chosen in round 1 in the upgrade choice's phase. */
  const withCommanders = commandersOn() && rules.commanders !== false && !tutorial && !gauntlet;
  const commanderDue = (roundNum: number, state?: AugmentState) => withCommanders && roundNum === 1 && !state?.commander;
  /** A resumed round still has an event to pick from (a pass-and-play one can need either player's). */
  const eventPending = !!saved?.event && saved.event.round === saved.round && (!eventTaken(saved.player, saved.round) || (!!hotseat && !eventTaken(saved.enemy, saved.round)));
  const [phase, setPhase] = useState<Phase>(eventPending ? "event" : saved?.augmentPending || commanderDue(saved?.round ?? 1, saved?.player) ? "augment" : "pick");
  /**
   * Everything gained since the last fight began (Veteran and Fortify from it,
   * pick-time gains after it), behind the ⬆ Gains button. A round's gains
   * flash on their units as the next round deals: nothing holds it up.
   */
  const [gains, setGains] = useState<Growth[]>([]);
  /** What the latest round paid you, for the round stats' Gold tab. */
  const lastEarned = useRef<Earned | null>(null);
  /** Your Trade units' gold from the latest round, unit by unit (the Gold tab). */
  const lastTrade = useRef<TradeLine[]>([]);
  const lastFoeTrade = useRef<TradeLine[]>([]);
  /** The class bonus last announced (round banner or picking), so a kept one isn't announced every round. */
  const announcedSyn = useRef<Archetype | null>(null);
  const [showGains, setShowGains] = useState(false);
  /** Gold match, building: the bottom shows the cards or the shop (Cards / Shop tabs). */
  const [buildTab, setBuildTab] = useState<"cards" | "shop">("cards");
  /** The hand's height when the shop opened, so the board doesn't resize. */
  const [handH, setHandH] = useState(0);
  /** The folded enemy row opened by a tap (stays open for the match until folded again). */
  const [enemyOpen, setEnemyOpen] = useState(false);
  // Each round's building starts on the cards.
  useEffect(() => {
    if (phase !== "pick") setBuildTab("cards");
    if (phase !== "augment") setAim(null);
  }, [phase]);
  // Calm music while planning, the driving loop in battle (a replay too), none on the result screen.
  useEffect(() => setMusic(phase === "battle" ? "battle" : phase === "over" ? null : "plan"), [phase]);
  const [result, setResult] = useState<RoundResult | null>(null);
  const [frames, setFrames] = useState<Frame[]>([]);
  /** The health bar breaking of whoever lost the round. */
  /** The survivors' strokes flying to that bar, before it breaks. */
  const [strikes, setStrikes] = useState<StrikeRun | null>(null);
  const [barLoss, setBarLoss] = useState<(HpLoss & { side: Side }) | null>(null);
  const [banner, setBanner] = useState<{ message: string | null; tone: BannerTone; nonce: number; sub?: string | null }>({
    message: null,
    tone: "neutral",
    nonce: 0,
  });
  const [showHelp, setShowHelp] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  /** Phone-width layout: smaller card portraits so five cards fit on one line. */
  const [compact, setCompact] = useState(() => window.matchMedia(COMPACT_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(COMPACT_QUERY);
    const on = () => setCompact(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  const [showUnits, setShowUnits] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  /** Battle was pressed with picks still unspent; waiting on "battle anyway?". */
  const [confirmCommit, setConfirmCommit] = useState(false);
  /** A replace waiting on the player's OK: the offer card and the slot it would land on. */
  const [confirmReplace, setConfirmReplace] = useState<{ offerIndex: number; cell: Cell } | null>(null);
  /** What the CPU saw and thought this round, logged with it (`AiTrace`). */
  const aiTrace = useRef<AiTrace>({});
  const aiPicks = useRef<string[]>([]);
  const [showAugments, setShowAugments] = useState(false);
  /** Augment offer temporarily hidden so the player can inspect the board. */
  const [peeking, setPeeking] = useState(false);
  /** A choose-a-unit upgrade taken, waiting for its unit to be tapped on the board (then confirmed under it). */
  const [aim, setAim] = useState<{ id: string; unitId: string | null } | null>(null);
  /** The commander sheet: yours (with its power) or the enemy's. */
  const [powerOpen, setPowerOpen] = useState<"mine" | "foe" | null>(null);
  /**
   * Enemy AI difficulty: the title screen's choice for a fresh match, or
   * whatever a resumed one was saved with. Fixed for the match either way, so
   * it's read once rather than followed.
   */
  const [difficulty] = useState<Difficulty>(() => saved?.difficulty ?? startDifficulty);
  const difficultyRef = useRef(difficulty);
  /** The progression XP the match earned, once it's over (none for the tutorial). */
  const [xpAward, setXpAward] = useState<XpAward | null>(null);
  const [augOffers, setAugOffers] = useState<AugmentDef[]>(() =>
    saved?.augmentPending
      ? offerAugments(saved.player, augmentOfferCount(saved.player), rarityFor(saved.round, saved.player), { board: saved.board, side: PLAYER, allowed: playerAllowed() })
      : [],
  );
  /** The last round's one-line summary, in full and in a phone-width form. */
  const [lastRound, setLastRound] = useState<{ long: string; short: string } | null>(null);
  /** Unit-offer rerolls left this round (Scout adds one). */
  const [unitRerolls, setUnitRerolls] = useState(() => unitRerollsFor(saved?.player ?? createAugmentState()));
  /** Rerolls left on each upgrade card, by position. */
  const [augRerolls, setAugRerolls] = useState<number[]>(() =>
    augOffers.map(() => augmentRerollsFor(saved?.player ?? createAugmentState())),
  );
  /** Every upgrade shown this choice, so a reroll never deals one back. */
  const augSeen = useRef<string[]>(augOffers.map((a) => a.id));
  /** Part of the offer-card key, so a reroll replays the deal-in. */
  const [rerollN, setRerollN] = useState(0);
  /**
   * Pick-phase states to step back to, newest last. Cleared whenever a round
   * starts, so a committed round can never be undone.
   */
  const [history, setHistory] = useState<UndoEntry[]>([]);

  // Drag state. `drag` is null until the pointer passes the drag threshold, so
  // a tap still behaves as a click.
  const [drag, setDrag] = useState<Grab | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  /**
   * Pointer position over the board while something is click-selected, so the
   * ghost follows the pointer for a click-then-click move exactly as for a drag.
   */
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number } | null>(null);
  /** Offer card under the pointer, for its unit's ability card. */
  const [offerInfo, setOfferInfo] = useState<{ key: string; index: number; x: number; y: number } | null>(null);
  /** Unit under the pointer while nothing is in hand, for the stat breakdown. */
  const [info, setInfo] = useState<{ unit: Unit; x: number; y: number } | null>(null);
  const [dropCell, setDropCell] = useState<Cell | null>(null);
  const pending = useRef<{ drag: Grab; x: number; y: number } | null>(null);

  /**
   * Touch stand-in for hover: an info card opened by a long-press (or a tap
   * that has nothing else to do), held open until the next tap anywhere. A
   * unit is kept by id and looked up on the live board, so the card follows
   * its numbers through merges and battle rather than freezing a snapshot.
   */
  const [pinned, setPinned] = useState<
    { kind: "unit"; id: string; x: number; y: number } | { kind: "offer"; key: string; index: number; x: number; y: number } | null
  >(null);
  /**
   * Battle feed: a running account of the round, shown where the offer cards
   * sit while they're away. Unit names are coloured by side, so "Guard hits
   * Guard" still reads. Cleared as each battle starts; newest last.
   */
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const feedId = useRef(0);
  /**
   * Append a line to the battle feed. Gated here rather than at the render:
   * with the log off this is called several times a beat and every call would
   * be a state update whose result is never shown.
   */
  const logRef = useRef(battleLog);
  logRef.current = battleLog;
  const pushFeed = (tone: FeedItem["tone"], parts: FeedItem["parts"]) => {
    if (!FEED_SHOWN || !logRef.current) return;
    // Kawaii mode: the log goes uwu, unit names included.
    const said = isKawaii()
      ? parts.map((p) => (typeof p === "string" ? uwuWords(p) : { ...p, text: uwuWords(p.text) }))
      : parts;
    setFeed((f) => [...f.slice(-(FEED_MAX - 1)), { id: feedId.current++, tone, parts: said }]);
  };
  const nameOf = (u: Unit): FeedPart => ({ text: displayName(u), side: u.side });

  /** The hint line: a click-selection's details card docks just above it. */
  const hintRef = useRef<HTMLParagraphElement>(null);
  /**
   * Where a picked-up unit's card docks: just above the hint (which carries
   * the replace warning), centred over the hint's column, so on wide screens
   * it sits in the controls column rather than the window's middle. Where the
   * board shares that column (phones), it may only use the room between the
   * board and the hint: it grows upward, and a tall card covered the bottom
   * slots, the very ones the player was choosing between (a bug report).
   */
  const dockFor = (): Dock | null => {
    const hint = hintRef.current?.getBoundingClientRect();
    if (!hint) return null;
    const stage = stageRef.current?.getBoundingClientRect();
    const gap = 6;
    const sharesColumn = !!stage && stage.left < hint.right && stage.right > hint.left;
    const room = sharesColumn ? hint.top - gap - stage!.bottom - gap : hint.top - 2 * gap;
    return { x: hint.left + hint.width / 2, bottom: window.innerHeight - hint.top + gap, maxWidth: hint.width, maxHeight: Math.max(0, room) };
  };
  const pinnedRef = useRef(pinned);
  pinnedRef.current = pinned;
  const longPress = useRef<{ timer: number; x: number; y: number } | null>(null);
  /** Set when a press opened or closed a card, so its trailing click does nothing else. */
  const swallowClick = useRef(false);
  /** React keys of the offer cards, by slot: see `cardKeyFor`. */
  const cardKeys = useRef<{ deal: string; card: string; id: string }[]>([]);
  /**
   * A new key deals a card in afresh, so it only changes for a newly dealt card. Freezing, unfreezing,
   * and a frozen card's next round keep it: a changed key would wipe the unit and draw it again.
   */
  const cardKeyFor = (i: number, card: string, isFrozen: boolean) => {
    const deal = `${round}-${rerollN}`;
    const had = cardKeys.current[i];
    if (had && had.card === card && (had.deal === deal || isFrozen)) had.deal = deal;
    else cardKeys.current[i] = { deal, card, id: `${deal}-${card}-${i}` };
    return cardKeys.current[i].id;
  };
  /** How the last board press was made (a click isn't a PointerEvent in older Safari). */
  const boardPointerType = useRef("mouse");

  /**
   * Read by the playback loop at each frame boundary. A ref, not the state
   * value: the playback effect must not re-run when the speed changes, or the
   * round would restart from the first blow.
   */
  const speedRef = useRef<number>(speed);

  /** Animation state, read every frame by the render loop (never React state). */
  const posesRef = useRef<Record<string, PoseState>>({});
  const fxRef = useRef<FxLayer>(null as unknown as FxLayer);
  if (!fxRef.current) fxRef.current = new FxLayer();
  const viewRef = useRef<BoardView | null>(null);

  const showBanner = useCallback((message: string, tone: BannerTone, sub: string | null = null) => {
    setBanner((b) => ({ message: uwuWords(message), tone, nonce: b.nonce + 1, sub: sub && uwuWords(sub) }));
  }, []);

  /** Scale a duration by playback speed, and halve it under reduced motion. */
  const scaled = (ms: number) => (ms / speedRef.current) * (prefersReducedMotion() ? 0.5 : 1);

  const setPose = (id: string, pose: Pose, ms: number) => {
    // A falling unit stays fallen until the round ends (which resets every pose). Another pose
    // over it (a Sentinel's Retaliate or a Bounty hunter's coin catch in a mutual kill, a second
    // lethal hit restarting the fall) stood it back up on 0 health until the next unit stepped
    // up (feedback 2026-12-22-6qc2nhmp).
    if (posesRef.current[id]?.pose === "dying" && pose !== "spawn") return;
    posesRef.current[id] = { pose, start: performance.now(), duration: scaled(ms) };
  };

  /** Fire an fx at a board cell, resolved to canvas pixels. */
  const fxAt = (
    b: Board,
    cell: Cell,
    kind: FxKind,
    extra: FxExtra = {},
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // A death bursts from the unit's body, not the slot's middle; a hit's
    // number stays mid-slot, but its blood (Bloody style) comes from the body.
    const body = kind === "death" || kind === "damage" ? unitCenter(canvas, b, cell) : null;
    const c = kind === "death" ? body : cellCenter(canvas, b, cell);
    const at: FxExtra = kind === "damage" && body ? { ux: body.x, uy: body.y } : {};
    if (kind === "death" && inkSide(cell.side)) {
      const unit = b.slots[cell.side][cell.lane][cell.spot];
      const box = unitBox(canvas, b, cell);
      if (unit && box) {
        at.ink = { key: unit.key, side: cell.side, mastered: levelOf(unit.merges) >= levelCapOf(b), ...box };
        at.after = scaled(POSE_MS.dying);
      }
    }
    if (c) fxRef.current.add({ kind, x: c.x, y: c.y, size: c.size, side: cell.side, ...at, ...extra }, performance.now());
  };

  /** Where these cells' units stand, asked again each frame: the board may be growing or closing up. */
  const placesOf = (b: Board, cells: Cell[]): Places => () => {
    const canvas = canvasRef.current;
    const spots = canvas ? cells.map((c) => spotOf(canvas, b, c)) : [];
    return spots.length > 0 && spots.every((s) => !!s) ? (spots as NonNullable<(typeof spots)[number]>[]) : null;
  };
  /** A brush-drawn animation between these cells (board/inkfx.ts). */
  const inkAt = (b: Board, name: InkFxName, cells: Cell[], o?: InkFxOpts) =>
    fxRef.current.ink.add(name, placesOf(b, cells), performance.now(), scaled(1000), o);
  const animateUnit = (b: Board, id: string, name: MoveName, cells: Cell[], pace = 1, n = 0) =>
    fxRef.current.ink.move(id, name, placesOf(b, cells), performance.now(), scaled(1000) * pace, n);
  /** A button's middle, in canvas px. Null if it isn't on screen. */
  const buttonAt = (selector: string) => {
    const box = canvasRef.current?.getBoundingClientRect();
    const r = document.querySelector(selector)?.getBoundingClientRect();
    return box && r && r.width > 0 ? { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top } : null;
  };
  /** Your gold goes to your purse (off the bottom of the board while fighting), the enemy's off the top. */
  const purseOf = (side: Side) => {
    const h = canvasRef.current?.clientHeight ?? 0;
    return side === ENEMY ? { x: 30, y: -30 } : (buttonAt(".econ-bar__gold") ?? { x: 30, y: h + 30 });
  };
  /** Your upgrades come from their button, the enemy's from its corner at the top. */
  const upgradesAt = (side: Side) => {
    const w = canvasRef.current?.clientWidth ?? 0;
    return side === ENEMY ? { x: w - 20, y: -20 } : (buttonAt(".hud__ups") ?? { x: 20, y: -20 });
  };

  /** One-off delays (a sound after a blow, a staggered burst), cleared if the match is left. */
  const timeout = useTimeouts();
  /** Each permanent gain flashes on its unit. */
  const flashGrowth = (b: Board, list: Growth[]) => {
    for (const g of list) {
      const cell = findUnitCell(b, g.unit);
      if (!cell) continue;
      fxAt(b, cell, "merge");
      // A Bulwark's Fortify is its ability: it acts it out (other gains just flash).
      if (b.slots[cell.side][cell.lane][cell.spot]?.key === "bulwark") setPose(g.unit, "ability", POSE_MS.ability);
      fxAt(b, cell, "stat-gain", { text: [g.levels ? `+${g.levels} Lv` : "", statText(g.atk, g.hp)].filter(Boolean).join(" ") });
    }
  };

  /**
   * Pick-time gains: they flash, and the units keep a green "⬆" tag and glow
   * (`gainedTags`) until the next battle. No card: the user found one too much.
   */
  const showGrowth = (b: Board, list: Growth[]) => {
    flashGrowth(b, list);
    setGains((cur) => [...cur, ...list]);
  };

  /**
   * The match is lost: every unit on your row bursts, then the whole row goes
   * up in one blast from its middle. Vibrates where the browser allows it
   * (Android; iOS Safari has no vibration API, so it's simply skipped).
   */
  const explodeRow = (b: Board) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const cap = capacityOf(b, PLAYER);
    const first = cellCenter(canvas, b, { side: PLAYER, lane: 0, spot: 0 });
    const last = cellCenter(canvas, b, { side: PLAYER, lane: 0, spot: Math.max(0, cap - 1) });
    if (!first || !last) return;
    const now = performance.now();
    sideUnits(b, PLAYER).forEach((u, i) => {
      const cell = findUnitCell(b, u.id);
      if (cell) timeout(() => fxAt(b, cell, "death"), i * 55);
    });
    fxRef.current.add({ kind: "explosion", x: (first.x + last.x) / 2, y: (first.y + last.y) / 2, size: first.size, side: PLAYER }, now);
    sfx("explode");
    try {
      if (sound) navigator.vibrate?.([60, 40, 140]);
    } catch {
      /* not supported */
    }
  };


  /** Float an ability's name over the unit that used it, so players learn what fired. */
  const abilityLabel = (b: Board, cell: Cell, name: string) => {
    sfx("ability");
    const said = uwu(name);
    fxAt(b, cell, "ability-label", { text: `✦ ${said}` });
    const u = b.slots[cell.side][cell.lane][cell.spot];
    if (u) pushFeed("ability", [nameOf(u), ` ✦ ${said}`]);
  };


  /**
   * Step to the next playback speed, wrapping 1 -> 2 -> 3 -> 1. One button
   * rather than three, because it's pressed mid-battle and the row is already
   * tight on a phone; the label always names the speed in force.
   *
   * The ref is written here rather than in an effect on `speed`: the playback
   * loop reads it at the next frame boundary, and an effect only flushes after
   * paint. App owns the stored preference.
   */
  const cycleSpeed = () => {
    const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    speedRef.current = next;
    onSpeed(next);
  };

  /** A new match's upgrade state, with round 1's gold in a gold match. */
  const startAug = () => {
    const state = createAugmentState();
    if (rules.economy) earnRound(state);
    return state;
  };
  // Built once (useState's initialiser): a `useRef(expr)` re-evaluates expr on every render.
  const [startPlayer] = useState<AugmentState>(() => saved?.player ?? startAug());
  const [startEnemy] = useState<AugmentState>(() => saved?.enemy ?? startAug());
  const playerAug = useRef<AugmentState>(startPlayer);
  const enemyAug = useRef<AugmentState>(startEnemy);
  /** Pass and play: who holds the phone, and the other player's things (null otherwise). */
  const [startHot] = useState<Hotseat | null>(() =>
    !hotseat
      ? null
      : (saved?.hotseat ?? {
          names: hotseat,
          seat: 0,
          turn: 1,
          start: { board: cloneBoard(board), aug: structuredClone(startPlayer) },
          other: emptySeat(),
        }),
  );
  const hot = useRef(startHot);
  /** The other player's view of the last round, shown on their next turn (not saved, as for a CPU match). */
  const otherRound = useRef<{ gains: Growth[]; earned: Earned | null; lastRound: { long: string; short: string } | null; syn: Archetype | null }>({
    gains: [],
    earned: null,
    lastRound: null,
    syn: null,
  });
  /** The phone is changing hands: everything is hidden until the next player says they have it. */
  const [covered, setCovered] = useState(!!hotseat && !eventPending);
  /** Pass and play: the names of the player on this side of the board. */
  const seatName = (side: Side) => (hot.current ? hot.current.names[side === PLAYER ? hot.current.seat : otherSeat(hot.current.seat)] : side === PLAYER ? "You" : ghost ? `👻 ${ghost.name}` : (gauntlet?.foe.name ?? "Enemy"));
  /**
   * The board as committed, before any blows land — every unit alive and in
   * queue order. Fallen units respawn at the end of the round, so this snapshot
   * (not the post-combat board) is what the next round is built from.
   */
  const committedRef = useRef<Board | null>(null);
  /**
   * Your row as it stood when the round began. Hard simulates against this —
   * what a player could see too — not the picks you're committing now.
   */
  const scoutRef = useRef<Board | null>(saved?.board ?? null);
  /** Match tallies for the end screen; saved with the match. */
  const statsRef = useRef<MatchStats>(saved?.stats ?? emptyStats());

  const boardFull = emptySpotCount(board, PLAYER) === 0;

  /** The row and rules every drop is judged by (ui/game/dropRules.ts). */
  const dropRules = useMemo<DropRules>(() => ({ board, aug: playerAug.current }), [board]);
  const dropActionFor = useCallback((cell: Cell | null, key: string | null) => offerDropAction(dropRules, cell, key), [dropRules]);
  const unitDropActionFor = useCallback((cell: Cell | null, g: UnitGrab) => unitDropAction(dropRules, cell, g), [dropRules]);
  const actionFor = useCallback((cell: Cell | null, g: Grab | null) => dropAction(dropRules, cell, g), [dropRules]);

  /**
   * Whatever is in hand right now. A drag wins over a lingering click-selection
   * — it's the more recent intent — and everything downstream (highlights, drop
   * colours, hints) reads this one value, so both input styles look identical.
   */
  const grab: Grab | null = drag ?? selected;
  /** The choose-a-unit upgrade whose unit is being picked on the board. */
  const aiming = phase === "augment" && aim ? getAugment(aim.id) : undefined;
  const aimUnit = aiming ? sideUnits(board, PLAYER).find((u) => u.id === aim?.unitId) : undefined;
  const canAim = (u: Unit) => u.side === PLAYER && !!aiming?.target?.can(u, board, PLAYER);
  const validTargets: Cell[] = useMemo(
    () => (phase === "pick" && grab ? validTargetsFor(dropRules, grab) : []),
    [phase, grab, dropRules],
  );
  /** Units the upgrade can go to, outlined; the chosen one wears the selection ring instead. */
  const aimCells: Cell[] = aiming
    ? board.slots.player.flatMap((row, lane) => row.flatMap((u, spot) => (u && u !== aimUnit && canAim(u) ? [{ side: PLAYER, lane, spot } as Cell] : [])))
    : [];
  /** What each valid target would do with the thing in hand, for the badges. */
  const targetKinds = grab ? targetKindsFor(dropRules, grab, validTargets) : {};
  /** Short outcome label for the hovered slot, drawn on the board itself. */
  const dropLabel = grab ? dropLabelFor(dropRules, grab, dropCell) : null;

  const synergyGoal = rules.synergies ? synergyGoalOf(board) : null;

  const mergeTargetFor = (key: string): Unit | null => mergeTargetOf(board, key);

  /** Merges a Squire still needs to be knighted, by its own side's threshold. */
  const squireToGo = (u: Unit): number | null =>
    u.key === "squire" ? knightAt(u.side === PLAYER ? playerAug.current : enemyAug.current) - u.merges : null;

  // The board grows into a battle and shrinks back out (a FLIP on the stage).
  const stageRef = useRef<HTMLDivElement>(null);
  useBoardZoom(stageRef, phase === "battle");
  // Re-render on resize, so a docked info card (`dockFor`, read while
  // rendering) moves with the layout instead of staying where the old one put it.
  const [, setViewportTick] = useState(0);
  useEffect(() => {
    const onResize = () => setViewportTick((n) => n + 1);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Battle view: set while rendering, so effects placed this tick (`cellCenter`)
  // use the same layout the board will be drawn with.
  setBattleView(phase === "battle");
  // Each unit's permanent gains since the last fight began, summed, as its tag on the board.
  const gainedTags = useMemo(() => {
    const sum = new Map<string, { atk: number; hp: number; levels: number }>();
    for (const g of gains) {
      const t = sum.get(g.unit) ?? { atk: 0, hp: 0, levels: 0 };
      sum.set(g.unit, { atk: t.atk + g.atk, hp: t.hp + g.hp, levels: t.levels + (g.levels ?? 0) });
    }
    const out: Record<string, string> = {};
    for (const [id, t] of sum) out[id] = [t.levels ? `+${t.levels} Lv` : "", statText(t.atk, t.hp)].filter(Boolean).join(" ");
    return out;
  }, [gains]);
  // The enemy fold (see the comment where it renders): defined here because the board reads it.
  // While planning only your own army shows in full (the user's call, 2026-12-30); the strip opens the enemy's.
  const foldable = !tutorial && sideUnits(board, ENEMY).length > 1;
  const folded = foldable && (phase === "pick" || !!aiming) && !enemyOpen;
  const slotPurse = phase === "pick" ? playerAug.current.econ : undefined;
  const slotPrice = slotPurse ? slotCost(slotPurse) : null;
  viewRef.current = {
    board,
    validTargets: aiming ? aimCells : validTargets,
    targetKinds: aiming ? Object.fromEntries(aimCells.map((c) => [`${c.lane},${c.spot}`, "upgrade" as const])) : targetKinds,
    dropLabel,
    heldKey: grab?.kind === "offer" ? grab.key : null,
    hits: [],
    // Nothing in hand means nothing to preview — otherwise the last hovered
    // slot keeps its outline after a click resolves the selection.
    dropCell: grab ? dropCell : null,
    dropKind: grab ? actionFor(dropCell, grab) : undefined,
    draggingId: drag?.kind === "unit" ? drag.unitId : null,
    selectedId: aiming ? (aimUnit?.id ?? null) : !drag && selected?.kind === "unit" ? selected.unitId : null,
    auraIcon,
    unitName: displayName,
    promoteIn: squireToGo,
    battle: phase === "battle",
    folded,
    nextSlot: slotPrice === null ? null : { cost: slotPrice, can: slotPurse!.gold >= slotPrice },
    gained: phase === "pick" || phase === "augment" || phase === "event" ? gainedTags : undefined,
  };

  useBoardLoop(canvasRef, viewRef, posesRef, fxRef);

  // Click-selected unit holds the `selected` pose for as long as it is selected.
  const selectedUnitId = selected?.kind === "unit" ? selected.unitId : null;
  useEffect(() => {
    const poses = posesRef.current;
    for (const id of Object.keys(poses)) if (poses[id].pose === "selected") delete poses[id];
    if (selectedUnitId) poses[selectedUnitId] = { pose: "selected", start: performance.now(), duration: 600 };
  }, [selectedUnitId]);

  // Opening (or resumed) round announcement. The opponent is already chosen on
  // the title screen, so this fires for a fresh match too.
  useEffect(() => {
    if (hot.current) return; // announced when the cover comes off
    if (ghost && round === 1) return showBanner("Ghost duel", "neutral", ghost.cpu ? "A CPU match, round by round" : `${ghost.name}'s match, round by round`);
    if (gauntlet && round === 1) return showBanner(gauntlet.label, "neutral", gauntlet.sub ?? gauntlet.foe.name);
    const changed = gauntlet ? [] : rulesSummary(rules);
    showBanner(`Round ${round}`, "neutral", changed.length > 0 ? changed.join(" · ") : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshed = useCallback((b: Board): Board => {
    const next = cloneBoard(b);
    refreshForRound(next, playerAug.current, enemyAug.current);
    return next;
  }, []);

  // Fresh load with no save: persist the opening pick phase too.
  useEffect(() => {
    const opening = { board, round, offer, player: playerAug.current, enemy: enemyAug.current, difficulty: difficultyRef.current, stats: statsRef.current, frozen, augmentPending: saved?.augmentPending };
    if (!saved) save(opening);
    else lastSave.current = opening;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startRound = useCallback(
    (base: Board, roundNum: number) => {
      // Drill lasts one round.
      playerAug.current.drill = 0;
      enemyAug.current.drill = 0;
      const next = refreshed(base);
      scoutRef.current = next;
      if (rules.economy) {
        lastEarned.current = earnRound(playerAug.current);
        const theirs = earnRound(enemyAug.current);
        otherRound.current.earned = theirs;
      }
      eventRef.current = null;
      if (eventsOn && isEventRound(roundNum)) {
        const deal = dealEvent(upgradeSeed, roundNum, next, playerAug.current, enemyAug.current, startHpOf(next), online ? online.me === "p1" : hot.current ? hot.current.seat === 0 : true, rules.upgrades);
        // A ghost has no say: its recording already holds what it took. You pick freely.
        eventRef.current = ghost ? { ...deal, first: PLAYER } : deal;
        // The CPU, when it's behind, has picked by the time you look.
        if (deal.first === ENEMY && !online && !hot.current && !ghost) cpuEvent(next);
        showTheirEvent();
      }
      // Pass and play: whoever just built second starts the next round.
      if (hot.current) {
        hot.current = { ...hot.current, turn: 1, locked: undefined, start: { board: cloneBoard(next), aug: structuredClone(playerAug.current) } };
      }
      openTurn(next, roundNum);
    },
    [refreshed, showBanner],
  );

  /** Deal a player their round: cards, and the upgrade choice when it's due. */
  const openTurn = useCallback(
    (next: Board, roundNum: number) => {
      // Frozen cards keep their slot; the rest are dealt fresh.
      const keep = frozenRef.current;
      const prevOffer = offerRef.current;
      const dealt = tutorial && TUTORIAL_OFFERS[roundNum] ? TUTORIAL_OFFERS[roundNum].slice() : rollOffer(OFFER_COUNT, playerAug.current);
      const nextOffer = dealt.map((k, i) => (keep.includes(i) && prevOffer[i] ? prevOffer[i] : k));
      // Fallen units respawn with the same ids, so a held `dying` pose (its last
      // frame is fully faded) would leave them invisible: their puddles run back up into them.
      const now = performance.now();
      const poses: Record<string, PoseState> = {};
      const still = prefersReducedMotion();
      let risen = 0;
      for (const side of [PLAYER, ENEMY]) {
        for (const u of sideUnits(next, side)) {
          if (posesRef.current[u.id]?.pose === "dying") {
            // Your front leads, then the row behind it.
            const k = side === PLAYER ? risen++ : 0;
            poses[u.id] = { pose: "rise", start: now + (still ? 0 : k * STAGGER_MS), duration: still ? 1 : POSE_MS.rise };
          }
        }
      }
      if (Object.keys(poses).length > 0 && !still) drum("rise");
      posesRef.current = poses;
      // Upgrade rounds open with the upgrade, so it can shape this round's picks.
      // The pool is never refilled, so an exhausted one just skips the choice.
      const due = rules.upgrades && isAugmentRound(roundNum, playerAug.current);
      // The CPU chooses when you do. When only it has a choice (a Strategist on
      // either side moves the first one), it takes it as the round opens.
      if (rules.upgrades && !due && !online && !hot.current && !ghost && isAugmentRound(roundNum, enemyAug.current)) {
        aiTakeAugment(next, ENEMY, enemyAug.current, rarityFor(roundNum, enemyAug.current), difficultyRef.current, playerAug.current, aiTrace.current, cpuAllowed());
        refreshForRound(next, playerAug.current, enemyAug.current);
      }
      const augs = due
        ? offerAugments(playerAug.current, augmentOfferCount(playerAug.current), rarityFor(roundNum), { board: next, side: PLAYER, allowed: playerAllowed() })
        : [];
      save({
        board: next,
        round: roundNum,
        offer: nextOffer,
        player: playerAug.current,
        enemy: enemyAug.current,
        augmentPending: augs.length > 0,
        difficulty: difficultyRef.current,
        stats: statsRef.current,
        frozen: keep,
      });
      roundLog.current = { offer: nextOffer.slice(), picks: [], rr: 0, augRr: 0 };
      setAugOffers(augs);
      setAugRerolls(augs.map(() => augmentRerollsFor(playerAug.current)));
      augSeen.current = augs.map((a) => a.id);
      setUnitRerolls(unitRerollsFor(playerAug.current));
      setBoard(next);
      setRound(roundNum);
      setOffer(nextOffer);
      setPicksLeft(rules.economy ? affordable(econOf(playerAug.current)) : PICK_COUNT);
      setUsedOffers([]);
      setHistory([]);
      setSelected(null);
      setResult(null);
      setFrames([]);
      setPeeking(false);
      // A full row of one class announces its synergy with the round.
      const syn = synergyOf(sideUnits(next, PLAYER), capacityOf(next, PLAYER));
      // Only when it's newly on: the row keeps its class bonus from round to
      // round, and the banner named it every round (a player's report, 2026-12-03).
      const synNote = syn && syn !== announcedSyn.current ? ` · ${SYNERGIES[syn].icon} ${SYNERGIES[syn].name}!` : "";
      announcedSyn.current = syn;
      const eventDue = !!eventRef.current && eventRef.current.round === roundNum && !eventTaken(playerAug.current, roundNum);
      if (hot.current) {
        // An event comes first, in the open: both players pick, then the phone is covered.
        if (!eventDue) setCovered(true);
      } else showBanner(eventDue ? `Round ${roundNum} · Event!` : augs.length > 0 ? `Round ${roundNum} · Upgrade!${synNote}` : `Round ${roundNum}${synNote}`, "neutral");
      setPhase(eventDue ? "event" : augs.length > 0 || commanderDue(roundNum, playerAug.current) ? "augment" : "pick");
    },
    [showBanner],
  );

  /**
   * Pass and play: the first builder is done. Put their row away and hand the
   * board over as the round began, so nothing they did can be seen.
   */
  const passPhone = (current: Board) => {
    const h = hot.current!;
    const mine = { offer: offerRef.current, frozen: frozenRef.current, stats: statsRef.current };
    const theirs = h.other;
    const was = otherRound.current;
    otherRound.current = { gains: [], earned: lastEarned.current, lastRound, syn: announcedSyn.current };
    hot.current = {
      ...h,
      seat: otherSeat(h.seat),
      turn: 2,
      locked: { board: cloneBoard(current), aug: playerAug.current },
      other: mine,
    };
    playerAug.current = enemyAug.current;
    enemyAug.current = structuredClone(h.start.aug);
    offerRef.current = theirs.offer;
    frozenRef.current = theirs.frozen;
    statsRef.current = theirs.stats;
    setFrozen(theirs.frozen);
    // Their own view of the last round.
    lastEarned.current = was.earned;
    announcedSyn.current = was.syn;
    [lastTrade.current, lastFoeTrade.current] = [lastFoeTrade.current, lastTrade.current];
    if (lastFight.current) lastFight.current = mirrorFight(lastFight.current);
    setGains(was.gains);
    setLastRound(was.lastRound);
    setBuildTab("cards");
    setEnemyOpen(false);
    setRerollN((n) => n + 1);
    boughtUpgrade.current = false;
    openTurn(refreshed(mirrorBoard(h.start.board)), roundRef.current);
  };
  const passPhoneRef = useRef(passPhone);
  passPhoneRef.current = passPhone;

  /** Pass and play: the named player has the phone. */
  const uncover = () => {
    setCovered(false);
    const changed = round === 1 ? rulesSummary(rules) : [];
    showBanner(`Round ${round}${choosingCommander ? "" : phase === "augment" ? " · Upgrade!" : ""}`, "neutral", changed.length > 0 ? changed.join(" · ") : null);
  };

  /**
   * Online: the row as committed, held until the opponent's arrives. A ref,
   * not state, because the room watcher is subscribed once and must read the
   * current value rather than close over the one from its subscribe render.
   */
  const pendingCommit = useRef<Board | null>(null);
  /** The opponent's unit ids → our local ids for them, so each keeps one identity all match. */
  const oppIds = useRef(new Map<string, string>());
  const roundRef = useRef(round);
  roundRef.current = round;

  /**
   * The last round played, for "Replay last fight". resolveRound is pure, so
   * the board as committed plus its result replays exactly, blow for blow.
   */
  const lastFight = useRef<{ committed: Board; result: RoundResult; round: number } | null>(null);
  /** While a replay runs: where to go back to when it ends (the phase and board it interrupted). */
  const replayFrom = useRef<{ phase: Phase; board: Board } | null>(null);
  const [replaying, setReplaying] = useState(false);
  /** The last round's unit-by-unit breakdown is open. */
  const [showRoundStats, setShowRoundStats] = useState(false);

  /** Start playback of a fully-assembled round (both rows final, stats applied). */
  const playRound = useCallback((committed: Board) => {
    // resolveRound clones its input, so `committed` keeps the full roster.
    const res = resolveRound(committed);
    lastFight.current = { committed, result: res, round: roundRef.current };
    committedRef.current = committed;
    setBoard(committed);
    setResult(res);
    setFrames(buildFrames(committed, res.ticks, res.opening));
    setSelected(null);
    setPhase("battle");
    // The other side's commander power, shown as the round it changes begins.
    const foe = enemyAug.current;
    const fc = getCommander(foe.commander);
    if (fc && foe.powerAt === roundRef.current) showBanner(`${fc.power.icon} ${fc.power.name}`, "lose", `Enemy ${fc.name}: ${fc.power.description}`);
  }, [showBanner]);

  /**
   * Both sides have committed: build the round and play it. Each device does
   * this independently and must reach the same board — which is why the
   * opponent's upgrades travel with their row (effective stats depend on both
   * sides') and why nothing here may consult local-only state.
   */
  const resolveOnline = useCallback(
    (mine: Board, theirs: Commit) => {
      const committed = cloneBoard(mine);
      const { lanes, aug } = unpackCommit(theirs, ENEMY, committed.lanes, oppIds.current);
      // Their Style dresses their own units here too.
      setFoeLook(theirs.look);
      for (let lane = 0; lane < committed.lanes; lane++) {
        writeLane(committed, ENEMY, lane, lanes[lane]);
      }
      chargeNewUpgrades(committed, ENEMY, enemyAug.current.active, aug.active);
      // Gold economy: their pool as it stood at their Battle, heals and costs included.
      if (aug.econ?.pool !== undefined) committed.hp.enemy = aug.econ.pool;
      enemyAug.current = aug;
      refreshForRound(committed, playerAug.current, enemyAug.current);
      playRound(committed);
    },
    [playRound],
  );

  const commit = useCallback(
    (current: Board, unusedPicks = 0) => {
      // Drill: a maxed row turns its unspent picks into attack for this round.
      // On the augment state, so it travels with an online commit.
      // A gold match has no Drill: unspent gold stays gold (and gold buys levels past the cap).
      playerAug.current.drill = rules.economy ? 0 : drillFor(current, PLAYER, unusedPicks);
      // Your row as committed, for sharing as a ghost (one entry a round).
      if (recordable) record.current = [...record.current.slice(0, roundRef.current - 1), recordCommit(current, PLAYER, roundRef.current, playerAug.current)];
      if (online) {
        // Lock the row in and publish it. The round can't be built until the
        // opponent's arrives, so there is nothing to show but the wait.
        const mine = cloneBoard(current);
        pendingCommit.current = mine;
        if (rules.economy) econOf(playerAug.current).pool = mine.hp.player;
        const sent = packCommit(
          roundRef.current,
          Array.from({ length: mine.lanes }, (_, lane) => occupants(mine, PLAYER, lane)),
          playerAug.current,
        );
        // Your Style travels with your row, so the other player sees your units in it.
        const look = myLook();
        if (look !== "normal") sent.look = look;
        void sendCommit(online, sent);
        setSelected(null);
        setPhase("waiting");
        return;
      }
      if (hot.current) {
        if (hot.current.turn === 1 || !hot.current.locked) {
          passPhoneRef.current(current);
          return;
        }
        // Both rows are in: the first builder's joins the board for the fight.
        const both = joinRows(current, hot.current.locked.board);
        enemyAug.current = hot.current.locked.aug;
        refreshForRound(both, playerAug.current, enemyAug.current);
        playRound(both);
        return;
      }
      const committed = cloneBoard(current);
      if (ghost) {
        // The ghost's row as it was recorded for this round (or grown past its end).
        const g = ghostRow(ghost, roundRef.current, committed.lanes, ENEMY, oppIds.current);
        for (let lane = 0; lane < committed.lanes; lane++) writeLane(committed, ENEMY, lane, g.lanes[lane]);
        enemyAug.current = g.aug;
        refreshForRound(committed, playerAug.current, enemyAug.current);
        playRound(committed);
        return;
      }
      const aiOpts = {
        difficulty: difficultyRef.current,
        oppAug: playerAug.current,
        scout: scoutRef.current ?? current,
        trace: aiTrace.current,
        allowed: cpuAllowed(),
      };
      const gold = committed.rules?.economy === true;
      const aiPicked = gold
        ? aiEconomyCommit(committed, ENEMY, enemyAug.current, roundRef.current, aiOpts, rules.upgrades ? rarityFor(roundRef.current, enemyAug.current) : undefined)
        : aiCommit(committed, ENEMY, enemyAug.current, aiOpts);
      aiPicks.current = aiPicked;
      enemyAug.current.drill = gold ? 0 : drillFor(committed, ENEMY, PICK_COUNT - aiPicked.length);
      refreshForRound(committed, playerAug.current, enemyAug.current);
      playRound(committed);
    },
    [online, playRound],
  );

  /** Commit the picks. Upgrades are chosen at the start of the round, so this always goes to battle. */
  const finishPicks = (current: Board) => commit(current, picksLeft);

  // --- Online: the room ----------------------------------------------------

  /** The opponent's last event pick, as it came in. */
  const theirEvent = useRef<EventPick | null>(null);
  const showTheirEventRef = useRef<() => void>(() => {});
  useEffect(() => {
    if (!online) return;
    return watchRoom<EventPick>(online, `events/${otherPlayer(online.me)}`, (p) => {
      theirEvent.current = p;
      showTheirEventRef.current();
    });
  }, [online]);

  const { oppPresent, oppLeft, iAskedRematch, theyAskedRematch } = useOnlineRoom(online, {
    pendingCommit,
    roundRef,
    resolve: resolveOnline,
    onRematch,
  });

  // Note: picks never auto-commit. The player stays in the pick phase until
  // they press Battle, so there's always a chance to reorder the queue first.

  /**
   * The current pick-phase state, for the undo stack. Read through a ref:
   * `placeFromOffer` and `applyUnitGrab` are memoised on the board, so a
   * snapshot closed over their render missed a freeze toggled since, and
   * undoing the next move unfroze the card.
   */
  const snapshotRef = useRef<() => UndoEntry>(null as unknown as () => UndoEntry);
  snapshotRef.current = (): UndoEntry => ({
    board,
    usedOffers,
    frozen,
    picksLeft,
    ...(rules.economy ? { econ: { ...econOf(playerAug.current) } } : {}),
    picks: roundLog.current.picks.slice(),
    grants: JSON.parse(JSON.stringify(playerAug.current.grants)),
    offer,
    unitRerolls,
  });
  const pushUndo = () => {
    const entry = snapshotRef.current();
    setHistory((h) => [...h, entry]);
  };

  /** Step back one pick-phase action. Only ever reaches back to this round's start. */
  const undo = () => {
    if (phase !== "pick" || history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory(history.slice(0, -1));
    playerAug.current.grants = prev.grants;
    if (prev.econ) playerAug.current.econ = { ...prev.econ };
    // A gold match can have bought the slot it's undoing.
    setBoard(prev.econ ? refreshed(prev.board) : prev.board);
    setUsedOffers(prev.usedOffers);
    setFrozen(prev.frozen);
    setPicksLeft(prev.picksLeft);
    roundLog.current.picks = prev.picks;
    if (prev.offer !== offer) {
      // Undoing an easy-mode reroll: the old cards come back, and the reroll too.
      setOffer(prev.offer);
      setUnitRerolls(prev.unitRerolls);
      setRerollN((n) => n + 1);
    }
    setSelected(null);
  };

  /** Replay the last round's fight from the pick phase or the result screen. Changes nothing. */
  const startReplay = () => {
    const fight = lastFight.current;
    if (!fight || (phase !== "pick" && phase !== "over")) return;
    replayFrom.current = { phase, board };
    setReplaying(true);
    setSelected(null);
    // Start every unit standing. Poses outlive the fight: a unit that fell
    // keeps its "dying" pose, and online the opponent's units get fresh ids
    // each round, so their fallen poses are never cleared — the replay would
    // open with the other team invisible.
    posesRef.current = {};
    setFeed([]);
    showBanner(`Replay · round ${fight.round}`, "neutral");
    setBoard(fight.committed);
    setResult(fight.result);
    setFrames(buildFrames(fight.committed, fight.result.ticks, fight.result.opening));
    setPhase("battle");
  };
  /** Back to where the replay started; also the Stop button. */
  const endReplay = () => {
    const from = replayFrom.current;
    if (!from) return;
    replayFrom.current = null;
    setReplaying(false);
    // Units that fell in the replay would otherwise stay mid-fall.
    posesRef.current = {};
    setFeed([]);
    setBoard(from.board);
    // The result screen reads the final result; the pick phase has none.
    if (from.phase !== "over") setResult(null);
    setPhase(from.phase);
  };
  const endReplayRef = useRef(endReplay);
  endReplayRef.current = endReplay;

  // Ctrl/⌘+Z. Read through a ref so the listener isn't re-bound every render.
  const undoRef = useRef(undo);
  undoRef.current = undo;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === "z") {
        e.preventDefault();
        undoRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /** A Squire was just knighted: make it an occasion. */
  const announceKnight = (b: Board, cell: Cell) => {
    showBanner("⚜ Squire knighted!", "win");
    fxAt(b, cell, "bounty");
    // Overrides the merge sound that always precedes it: knighting is the
    // payoff for the whole Squire line, so it shouldn't share a sound with
    // the ordinary merge that happened to trigger it.
    sfx("knight");
  };

  // Completing (or breaking) a full row of one class while picking gets its
  // own moment, so a synergy is never reached by accident and missed. Only
  // between pick-phase states: the board also changes as units fall in battle.
  const synergyNow = synergyGoal?.done ? synergyGoal.cls : null;
  const synergySeen = useRef({ phase, syn: synergyNow });
  useEffect(() => {
    const prev = synergySeen.current;
    synergySeen.current = { phase, syn: synergyNow };
    if (phase !== "pick" || prev.phase !== "pick" || prev.syn === synergyNow) return;
    announcedSyn.current = synergyNow;
    if (synergyNow) {
      const syn = SYNERGIES[synergyNow];
      showBanner(`${syn.icon} ${syn.name}!`, "win", syn.text);
      sfx("knight");
      for (const u of sideUnits(board, PLAYER)) {
        const cell = findUnitCell(board, u.id);
        if (cell) fxAt(board, cell, "bounty");
      }
    } else if (prev.syn) {
      showBanner(`${SYNERGIES[prev.syn].icon} ${SYNERGIES[prev.syn].name} lost`, "neutral", "Fewer than 5 of that class on your row now");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, synergyNow]);

  /** A unit just reached the level cap: its ability takes its Mastery form. */
  const announceMastery = (b: Board, cell: Cell, name: string) => {
    showBanner(`★ ${name} mastered!`, "win");
    fxAt(b, cell, "bounty");
    sfx("knight");
  };
  /** Whether a merge carried a unit from below the cap to it (or past it: Ascendant). */
  const justMastered = (before: Unit | null | undefined, after: Unit | null | undefined) =>
    !!before && !!after && !isMastered(before.merges, levelCapOf(board)) && isMastered(after.merges, levelCapOf(board));

  /**
   * Place a new unit from the offer into the queue at `cell`. A replace asks
   * first (it throws the old unit and its levels away), and lands once
   * `confirmed`.
   */
  const placeFromOffer = useCallback(
    (offerIndex: number, cell: Cell, confirmed = false) => {
      if (picksLeft <= 0 || usedOffers.includes(offerIndex)) return;
      const next = cloneBoard(board);
      const card = offer[offerIndex];
      const key = cardKey(card);
      const action = dropActionFor(cell, key);
      if (action === "replace" && !confirmed) {
        setConfirmReplace({ offerIndex, cell });
        return;
      }
      const ok =
        action === "merge"
          ? upgradeUnit(next, PLAYER, cell.lane, cell.spot, key, mergeRatioFor(playerAug.current))
          : action === "replace"
            ? replaceUnit(next, PLAYER, cell.lane, cell.spot, key)
            : action === "place"
              ? insertUnit(next, PLAYER, cell.lane, cell.spot, makeUnit(key, PLAYER))
              : false;
      if (!ok) return;
      pushUndo();
      const purse = rules.economy ? econOf(playerAug.current) : null;
      // A level-2 or level-3 card: its other levels, as merges of its own kind.
      addCardLevels(next, PLAYER, cell.lane, cell.spot, card, mergeRatioFor(playerAug.current));
      if (purse) payCard(purse);
      // Star recruit: its extra levels land with the card.
      const recruited = purse?.recruit ? next.slots.player[cell.lane][cell.spot] : null;
      if (purse && recruited) {
        levelUp(recruited, purse.recruit!, { state: playerAug.current, board: next, side: PLAYER, id: "recruit" });
        purse.recruit = 0;
        abilityLabel(next, cell, "Star recruit");
      }
      refreshForRound(next, playerAug.current, enemyAug.current);
      const landed = next.slots.player[cell.lane][cell.spot];
      if (landed) {
        roundLog.current.picks.push({ k: key, a: action === "merge" ? "m" : action === "replace" ? "r" : "p", l: levelOf(landed.merges) });
        if (action === "merge") {
          setPose(landed.id, "merge", POSE_MS.merge);
          fxAt(next, cell, "merge");
          sfx("merge");
          const before = board.slots.player[cell.lane][cell.spot];
          if (before?.key === "squire" && landed.key === "knight") announceKnight(next, cell);
          else if (justMastered(before, landed)) announceMastery(next, cell, landed.name);
        } else {
          if (action === "replace") fxAt(next, cell, "replace");
          setPose(landed.id, "spawn", POSE_MS.spawn);
          fxAt(next, cell, "spawn");
          sfx("place");
        }
      }
      setBoard(next);
      setSelected(null);
      setUsedOffers((u) => [...u, offerIndex]);
      setFrozen((f) => f.filter((i) => i !== offerIndex));
      setPicksLeft(purse ? affordable(purse) : picksLeft - 1);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [board, offer, picksLeft, usedOffers, dropActionFor],
  );

  /**
   * Move or merge a unit that's already on the board. Shared by the drop
   * handler and the click handler so the two can't drift apart.
   */
  const applyUnitGrab = useCallback(
    (g: UnitGrab, cell: Cell) => {
      const action = unitDropActionFor(cell, g);
      if (action === "invalid") return;
      const next = cloneBoard(board);
      const undo = snapshotRef.current();
      if (action === "merge") {
        // Merging is free — it costs a body, not a pick.
        const targetId = next.slots.player[cell.lane][cell.spot]?.id;
        if (!mergePlaced(next, PLAYER, g.lane, g.from, cell.spot, mergeRatioFor(playerAug.current))) return;
        // Last Stand and friends live on the unit id — carry them to the survivor.
        if (targetId) {
          transferGrant(playerAug.current, g.unitId, targetId);
          const wasSquire = board.slots.player[cell.lane][cell.spot]?.key === "squire";
          const before = board.slots.player[cell.lane][cell.spot];
          refreshForRound(next, playerAug.current, enemyAug.current);
          const at = findUnitCell(next, targetId);
          if (at) {
            setPose(targetId, "merge", POSE_MS.merge);
            fxAt(next, at, "merge");
            sfx("merge");
            const after = next.slots.player[at.lane][at.spot];
            if (wasSquire && after?.key === "knight") {
              announceKnight(next, at);
            } else if (justMastered(before, after)) announceMastery(next, at, after!.name);
          }
        }
      } else {
        moveUnit(next, PLAYER, g.lane, g.from, cell.spot);
        sfx("place", 0.3);
      }
      setHistory((h) => [...h, undo]);
      refreshForRound(next, playerAug.current, enemyAug.current);
      setBoard(next);
      setSelected(null);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [board, unitDropActionFor],
  );

  /** Translate client coords to a player queue slot, or null if off-target. */
  const cellAt = useCallback(
    (clientX: number, clientY: number): Cell | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const cell = pixelToCell(canvas, board, clientX - rect.left, clientY - rect.top);
      return cell && cell.side === PLAYER ? cell : null;
    },
    [board],
  );

  /** The unit under client coords on either side, for the info card. */
  const unitUnder = (clientX: number, clientY: number): Unit | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const cell = pixelToCell(canvas, board, clientX - rect.left, clientY - rect.top);
    return cell ? (board.slots[cell.side][cell.lane]?.[cell.spot] ?? null) : null;
  };

  // --- Touch info cards -----------------------------------------------------

  const cancelLongPress = () => {
    if (longPress.current) window.clearTimeout(longPress.current.timer);
    longPress.current = null;
  };

  /** Arm a long-press (touch and pen only — a mouse has hover). */
  const armLongPress = (e: React.PointerEvent, open: () => void) => {
    cancelLongPress();
    if (e.pointerType === "mouse") return;
    const timer = window.setTimeout(() => {
      longPress.current = null;
      pending.current = null; // a hold is a look, not the start of a drag
      swallowClick.current = true;
      open();
      navigator.vibrate?.(10);
    }, LONG_PRESS_MS);
    longPress.current = { timer, x: e.clientX, y: e.clientY };
  };

  // Any press closes an open card (and that press's click does nothing else);
  // moving or lifting the finger cancels a long-press that hasn't fired yet.
  useEffect(() => {
    const onDown = () => {
      swallowClick.current = !!pinnedRef.current;
      if (pinnedRef.current) setPinned(null);
    };
    const onMove = (e: PointerEvent) => {
      const lp = longPress.current;
      if (lp && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) >= DRAG_THRESHOLD_PX * 2) cancelLongPress();
    };
    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", cancelLongPress);
    window.addEventListener("pointercancel", cancelLongPress);
    return () => {
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", cancelLongPress);
      window.removeEventListener("pointercancel", cancelLongPress);
    };
  }, []);

  /** The pinned unit as it stands on the current board, or null once it's gone. */
  const pinnedUnit = useMemo(() => {
    if (pinned?.kind !== "unit") return null;
    for (const side of [PLAYER, ENEMY] as const)
      for (const lane of board.slots[side]) for (const u of lane) if (u?.id === pinned.id) return u;
    return null;
  }, [pinned, board]);

  // --- Drag lifecycle -------------------------------------------------------

  const beginPress = (d: Grab, e: React.PointerEvent) => {
    if (phase !== "pick") return;
    pending.current = { drag: d, x: e.clientX, y: e.clientY };
  };

  useEffect(() => {
    if (phase !== "pick") return;

    const onMove = (e: PointerEvent) => {
      const p = pending.current;
      if (p && !drag) {
        const moved = Math.hypot(e.clientX - p.x, e.clientY - p.y);
        if (moved < DRAG_THRESHOLD_PX) return;
        setDrag(p.drag); // promote the press into a drag
      }
      if (!pending.current) return;
      setDragPos({ x: e.clientX, y: e.clientY });
      setDropCell(cellAt(e.clientX, e.clientY));
    };

    const onUp = (e: PointerEvent) => {
      const p = pending.current;
      pending.current = null;
      const wasDragging = drag;
      setDrag(null);
      setDragPos(null);
      setDropCell(null);
      if (!p || !wasDragging) return; // a tap, not a drag — let onClick handle it

      const cell = cellAt(e.clientX, e.clientY);
      if (!cell) return; // dropped outside the board: cancel

      if (wasDragging.kind === "offer") placeFromOffer(wasDragging.index, cell);
      else applyUnitGrab(wasDragging, cell);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [phase, drag, cellAt, placeFromOffer, applyUnitGrab]);

  /**
   * Hovering with something click-selected previews the outcome exactly as a
   * drag does — which matters most for replace, whose only warning is that
   * preview. During a drag the window-level handler owns `dropCell`.
   */
  const onBoardPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    // Nothing in hand: hovering a unit (either side) explains its numbers.
    // Mouse only — touch has no hover, and gets the long-press card instead.
    if (e.pointerType === "mouse" && !drag && !pending.current && !selected) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const cell = pixelToCell(canvas, board, e.clientX - rect.left, e.clientY - rect.top);
      const unit = cell ? board.slots[cell.side][cell.lane]?.[cell.spot] : null;
      setInfo(unit ? { unit, x: e.clientX, y: e.clientY } : null);
      return;
    }
    setInfo(null);
    if (phase !== "pick" || drag || pending.current || !selected) return;
    setDropCell(cellAt(e.clientX, e.clientY));
    setHoverPos({ x: e.clientX, y: e.clientY });
  };

  const onBoardPointerLeave = () => {
    if (!drag && !pending.current) setDropCell(null);
    setHoverPos(null);
    setInfo(null);
  };

  // A new selection starts without a ghost until the pointer is over the board.
  useEffect(() => {
    if (!selected) setHoverPos(null);
  }, [selected]);

  /** Press on the board: start dragging one of your placed units. */
  const onBoardPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    boardPointerType.current = e.pointerType;
    const pressed = unitUnder(e.clientX, e.clientY);
    if (pressed) {
      const { clientX: x, clientY: y } = e;
      armLongPress(e, () => setPinned({ kind: "unit", id: pressed.id, x, y }));
    }
    if (phase !== "pick") return;
    const cell = cellAt(e.clientX, e.clientY);
    if (!cell) return;
    const unit = board.slots.player[cell.lane][cell.spot];
    if (!unit) return;
    beginPress(
      { kind: "unit", unitId: unit.id, key: unit.key, lane: cell.lane, from: cell.spot },
      e,
    );
  };

  /**
   * Click equivalent of a drag: with something in hand, a click resolves the
   * same action a drop would; with nothing in hand, clicking your own unit
   * picks it up. Every drag gesture is therefore reachable by tapping, which
   * matters on touch where a precise drag over small slots is fiddly.
   */
  const onBoardClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (swallowClick.current) {
      swallowClick.current = false;
      return;
    }
    // Picking the unit an upgrade goes to: a tap chooses it, the button under the board confirms.
    const under = aiming ? unitUnder(e.clientX, e.clientY) : null;
    if (under && canAim(under)) {
      sfx("place");
      setAim({ id: aim!.id, unitId: under.id });
      return;
    }
    // A touch tap that can't act on anything (an enemy unit, or any unit
    // outside the pick phase) opens the info card instead of doing nothing.
    const touch = boardPointerType.current !== "mouse";
    const tapped = touch ? unitUnder(e.clientX, e.clientY) : null;
    if (tapped && (phase !== "pick" || tapped.side === ENEMY)) {
      setPinned({ kind: "unit", id: tapped.id, x: e.clientX, y: e.clientY });
      return;
    }
    if (phase !== "pick") return;
    // The "Open slot" row buys the slot, unless the tap is putting something down.
    const canvas = canvasRef.current;
    if (canvas && !selected && slotPrice !== null) {
      const r = canvas.getBoundingClientRect();
      if (onNextSlot(canvas, board, e.clientX - r.left, e.clientY - r.top)) {
        buy(slotPrice, (p) => void p.slots++);
        return;
      }
    }
    const cell = cellAt(e.clientX, e.clientY);
    if (!cell) {
      setSelected(null); // clicked off the board — put it back down
      return;
    }
    const unit = board.slots.player[cell.lane][cell.spot];

    if (selected) {
      // Clicking the unit you picked up cancels, rather than being a no-op.
      if (selected.kind === "unit" && unit?.id === selected.unitId) {
        setSelected(null);
        return;
      }
      if (actionFor(cell, selected) !== "invalid") {
        if (selected.kind === "offer") placeFromOffer(selected.index, cell);
        else applyUnitGrab(selected, cell);
        return;
      }
      // Not a legal destination — fall through, so clicking another of your
      // units switches the selection to it instead of doing nothing.
    }
    setSelected(
      unit
        ? { kind: "unit", unitId: unit.id, key: unit.key, lane: cell.lane, from: cell.spot }
        : null,
    );
  };

  // --- Augments & playback --------------------------------------------------

  /**
   * Reroll every offer slot that isn't frozen, taken ones included: their units
   * are already on the board, so the slot just gets a fresh card. Picks already
   * spent stay spent. Undo can't reach back past it (outside easy mode) — the
   * history's offer indices would point at the old cards.
   */
  const rerollOffer = () => {
    // Allowed after both picks too: rerolling then is a look at more cards, to
    // freeze any worth keeping for next round.
    const purse = rules.economy ? econOf(playerAug.current) : null;
    // Out of free rerolls, a gold match can pay for another.
    const paid = !!purse && unitRerolls <= 0;
    if (phase !== "pick" || (unitRerolls <= 0 && !(purse && purse.gold >= rerollCost(purse, round)))) return;
    // Easy mode: the reroll goes on the undo stack like any other action
    // (before paying, so undo gives the gold back).
    if (rules.easy) pushUndo();
    if (paid) {
      payReroll(purse, round);
      setPicksLeft(affordable(purse));
    }
    const fresh = rollOffer(OFFER_COUNT, playerAug.current);
    setOffer(offer.map((k, i) => (frozen.includes(i) ? k : fresh[i])));
    setUsedOffers([]);
    if (!paid) setUnitRerolls(unitRerolls - 1);
    roundLog.current.rr++;
    setRerollN((n) => n + 1);
    if (!rules.easy) setHistory([]);
    setSelected(null);
  };

  /** A gold-match purchase: undoable, like any move, and it may change the row's size. */
  const buy = (cost: number, apply: (e: Econ) => void) => {
    const e = econOf(playerAug.current);
    if (phase !== "pick" || e.gold < cost) return;
    pushUndo();
    e.gold -= cost;
    apply(e);
    sfx("upgrade");
    setBoard(refreshed(board));
    setPicksLeft(affordable(e));
    setEconTick((n) => n + 1);
  };

  /** Sell a placed unit. Never the last one: a row can't be empty. */
  const sellUnit = (g: UnitGrab) => {
    const row = occupants(board, PLAYER, g.lane);
    const unit = row.find((u) => u.id === g.unitId);
    if (phase !== "pick" || !unit || row.length < 2) return;
    pushUndo();
    const e = econOf(playerAug.current);
    e.gold += sellValue(unit.merges, e);
    e.sale = undefined; // a Fire sale is one unit
    const next = cloneBoard(board);
    writeLane(next, PLAYER, g.lane, row.filter((u) => u !== unit));
    refreshForRound(next, playerAug.current, enemyAug.current);
    sfx("pick");
    setBoard(next);
    setSelected(null);
    setPicksLeft(affordable(e));
    setEconTick((n) => n + 1);
  };

  /** Gold: level a placed unit up by one, past the cap too (3 + its level). Undoable. */
  const levelPlaced = (g: UnitGrab) => {
    const e = econOf(playerAug.current);
    const unit = sideUnits(board, PLAYER).find((u) => u.id === g.unitId);
    if (phase !== "pick" || !unit || e.gold < levelCost(unit.merges, rules.levelCap, e)) return;
    pushUndo();
    e.gold -= levelCost(unit.merges, rules.levelCap, e);
    const next = cloneBoard(board);
    const target = sideUnits(next, PLAYER).find((u) => u.id === unit.id)!;
    levelUp(target, 1, { state: playerAug.current, board: next, side: PLAYER, id: "gold" });
    refreshForRound(next, playerAug.current, enemyAug.current);
    // A Golden golem's Gilded (a gold level counts twice) is its ability: it acts it out.
    if (target.key === "golem") setPose(target.id, "ability", POSE_MS.ability);
    sfx("upgrade");
    setBoard(next);
    setPicksLeft(affordable(e));
    setEconTick((n) => n + 1);
  };

  /** Gold: heal the HP pool. Undoable (the board carries the pool). */
  const healPool = () => {
    const e = econOf(playerAug.current);
    if (phase !== "pick") return;
    const before = { ...e };
    const gain = buyHeal(e, board.hp.player, startHpOf(board));
    if (!gain) return;
    // pushUndo snapshots the purse as it is now, so put it back for the snapshot.
    const after = { ...e };
    Object.assign(e, before);
    pushUndo();
    Object.assign(e, after);
    const next = cloneBoard(board);
    next.hp.player += gain;
    sfx("upgrade");
    setBoard(next);
    setPicksLeft(affordable(e));
    setEconTick((n) => n + 1);
  };

  /** Gold: ban a unit type from your own offers for the rest of the match. Undoable until Battle. */
  const [banOpen, setBanOpen] = useState(false);
  /** The gold breakdown (tap the gold in the bar). */
  /** Match info open, on this tab (the gold bar's gold or class meter). */
  const [goldOpen, setGoldOpen] = useState<MatchInfoTab | null>(null);
  const banType = (key: string) => {
    const e = econOf(playerAug.current);
    setBanOpen(false);
    if (phase !== "pick" || !canBan(e) || e.bans?.includes(key)) return;
    pushUndo();
    e.gold -= banCost(e);
    e.bans = [...(e.bans ?? []), key];
    sfx("upgrade");
    setPicksLeft(affordable(e));
    setEconTick((n) => n + 1);
  };

  /**
   * Gold: an extra upgrade choice, once a round. Paid when a card is taken
   * (`onPickAugment`), so backing out or reloading costs nothing; not undoable
   * once taken, like any upgrade.
   */
  const boughtUpgrade = useRef(false);
  const buyUpgrade = () => {
    const e = econOf(playerAug.current);
    if (phase !== "pick" || !rules.upgrades || !canBuyUpgrade(e, round, rarityFor(round))) return;
    const augs = offerAugments(playerAug.current, augmentOfferCount(playerAug.current), rarityFor(round), { board, side: PLAYER, allowed: playerAllowed() });
    if (augs.length === 0) return;
    boughtUpgrade.current = true;
    setAugOffers(augs);
    setAugRerolls(augs.map(() => augmentRerollsFor(playerAug.current)));
    augSeen.current = augs.map((a) => a.id);
    roundLog.current.augRr = 0;
    setSelected(null);
    setPhase("augment");
  };

  /** Fire your commander's power (it can't be undone: the undo history ends here). */
  const firePower = () => {
    const st = playerAug.current;
    const next = cloneBoard(board);
    if (phase !== "pick" || !usePower(st, next, PLAYER, round)) return;
    const c = getCommander(st.commander)!;
    sfx("upgrade");
    setHistory([]);
    setSelected(null);
    if (st.supply) {
      // Resupply: a new hand from the row's types (frozen cards stay).
      const fresh = rollOffer(OFFER_COUNT, st);
      setOffer(fresh.map((k, i) => (frozen.includes(i) && offer[i] ? offer[i] : k)));
      setUsedOffers([]);
    }
    setBoard(refreshed(next));
    setPicksLeft(affordable(econOf(st)));
    setEconTick((n) => n + 1);
    setPowerOpen(null);
    showBanner(`${c.power.icon} ${c.power.name}`, "win", c.power.description);
  };

  /** Freeze or unfreeze an untaken offer card. Saved at once, so a reload keeps it. */
  const toggleFreeze = (i: number) => {
    if (phase !== "pick" || usedOffers.includes(i)) return;
    // A Gambler's house rules: no freezing.
    if (playerAug.current.commander === "gambler" && !frozen.includes(i)) return;
    const next = frozen.includes(i) ? frozen.filter((x) => x !== i) : [...frozen, i];
    setFrozen(next);
    if (lastSave.current) save({ ...lastSave.current, frozen: next });
  };

  /** Reroll one upgrade card: another of the same rarity, never one already shown this choice. */
  const rerollAugmentCard = (i: number) => {
    const card = augOffers[i];
    if (phase !== "augment" || !card || (augRerolls[i] ?? 0) <= 0) return;
    const next = rerollAugment(playerAug.current, card, augSeen.current, { board, side: PLAYER, allowed: playerAllowed() });
    if (!next) return;
    augSeen.current.push(next.id);
    setAugOffers((o) => o.map((a, j) => (j === i ? next : a)));
    setAugRerolls((r) => r.map((n, j) => (j === i ? n - 1 : n)));
    roundLog.current.augRr++;
  };

  /** Take an upgrade; `unitId` is the unit a choose-a-unit upgrade lands on. */
  const onPickAugment = (id: string, unitId?: string) => {
    sfx("upgrade");
    const bought = boughtUpgrade.current;
    boughtUpgrade.current = false;
    const rerollsBefore = unitRerollsFor(playerAug.current);
    if (bought) {
      const e = econOf(playerAug.current);
      e.gold -= upgradeCost(rarityFor(round));
      e.upgradeAt = round;
      // The undo stack would put back a purse from before the purchase.
      setHistory([]);
    }
    const units = sideUnits(board, PLAYER);
    const before = permanentStats(units, playerAug.current);
    // Hard chooses against your upgrades as they were: the two choices are simultaneous.
    const playerHad = structuredClone(playerAug.current);
    const cost = takeAugment(playerAug.current, id, units, startHpOf(board));
    const next = cloneBoard(board);
    if (cost) next.hp.player = Math.max(1, next.hp.player - cost);
    if (unitId) applyTarget(playerAug.current, id, next, PLAYER, unitId);
    const def = getAugment(id);
    const grew = growthSince(before, permanentStats(sideUnits(next, PLAYER), playerAug.current), def?.name ?? id, def?.icon ?? "⬆");
    if (grew.length > 0) showGrowth(next, grew);

    // Against the CPU, it upgrades now too. Online, the opponent is choosing
    // at the same time on their own device; their pick reaches us with their
    // commit, so there's nothing to do here but take ours.
    const enemyHad = enemyAug.current.active.length;
    // A bought upgrade is this side's alone: the CPU buys its own with gold.
    if (!online && !hot.current && !ghost && !bought && isAugmentRound(round, enemyAug.current)) aiTakeAugment(next, ENEMY, enemyAug.current, rarityFor(round, enemyAug.current), difficultyRef.current, playerHad, aiTrace.current, cpuAllowed());
    matchLog.augment(round, {
      o: augOffers.map((a) => a.id),
      t: id,
      rr: roundLog.current.augRr,
      ...(enemyAug.current.active.length > enemyHad ? { e: enemyAug.current.active[enemyAug.current.active.length - 1] } : {}),
    });
    refreshForRound(next, playerAug.current, enemyAug.current);
    // The upgrade is locked in: re-save without the pending flag, so a reload
    // now resumes in this round's picks rather than offering it again.
    save({ board: next, round, offer, player: playerAug.current, enemy: enemyAug.current, difficulty: difficultyRef.current, stats: statsRef.current, frozen });
    setBoard(next);
    setPeeking(false);
    // Scout taken just now applies to this round's picks; a bought upgrade
    // mid-picks only adds what it gives, keeping rerolls already spent.
    if (bought) {
      setUnitRerolls((n) => n + unitRerollsFor(playerAug.current) - rerollsBefore);
    } else setUnitRerolls(unitRerollsFor(playerAug.current));
    // War bonds' gold and Bargain's price count straight away.
    if (rules.economy) {
      setPicksLeft(affordable(econOf(playerAug.current)));
      setEconTick((n) => n + 1);
    }
    setPhase("pick");
  };

  /** The CPU takes one of an event's offers, on `b`. */
  function cpuEvent(b: Board): string {
    const deal = eventRef.current!;
    const left = deal.ids.filter((id) => id !== eventTaken(playerAug.current, deal.round));
    const id = aiEvent(left, b, ENEMY, enemyAug.current, deal.round, startHpOf(b, ENEMY), difficultyRef.current === "easy");
    takeEvent(id, deal, b, ENEMY, enemyAug.current, startHpOf(b, ENEMY));
    refreshForRound(b, playerAug.current, enemyAug.current);
    return id;
  }
  /** Online: mark the opponent's pick once this device is on that round too (it can arrive during our playback). */
  function showTheirEvent() {
    const deal = eventRef.current;
    const pick = theirEvent.current;
    if (!deal || !pick || pick.r !== deal.round || !deal.ids.includes(pick.id) || eventTaken(enemyAug.current, deal.round)) return;
    enemyAug.current.event = { r: pick.r, id: pick.id };
    const c = eventCard(pick.id, deal);
    // Only said when we picked first: otherwise the choice itself shows it.
    if (eventTaken(playerAug.current, deal.round)) showBanner(`Enemy took ${c.icon} ${c.name}`, "neutral");
    setEconTick((n) => n + 1);
  }
  showTheirEventRef.current = showTheirEvent;
  /** Both sides as they stand, for texts that show what's happening now (game/describe.ts). */
  const live = { player: liveOf(board, PLAYER, playerAug.current), enemy: liveOf(board, ENEMY, enemyAug.current) };
  const deal = phase === "event" ? eventRef.current : null;
  const eventSides: Side[] = deal ? (deal.first === PLAYER ? [PLAYER, ENEMY] : [ENEMY, PLAYER]) : [];
  /** Whose pick it is. */
  const eventSide = deal ? eventSides.find((s) => !eventTaken((s === PLAYER ? playerAug : enemyAug).current, deal.round)) : undefined;
  const onPickEvent = (id: string) => {
    if (!deal || !eventSide || (!hot.current && eventSide !== PLAYER)) return;
    const state = (eventSide === PLAYER ? playerAug : enemyAug).current;
    if (eventTaken(state, deal.round) || [playerAug.current, enemyAug.current].some((a) => eventTaken(a, deal.round) === id)) return;
    sfx("upgrade");
    const next = cloneBoard(board);
    const before = permanentStats(sideUnits(next, eventSide), state);
    takeEvent(id, deal, next, eventSide, state, startHpOf(next, eventSide));
    const mine = eventCard(id, deal);
    const grew = growthSince(before, permanentStats(sideUnits(next, eventSide), state), mine.name, mine.icon);
    if (online) sendEvent(online, { r: deal.round, id });
    // The CPU picks second.
    let theirs = eventTaken(enemyAug.current, deal.round);
    if (!online && !hot.current && !ghost && !theirs) {
      theirs = cpuEvent(next);
      const c = eventCard(theirs, deal);
      showBanner(`${mine.icon} ${mine.name}`, "neutral", `The enemy took ${c.icon} ${c.name}`);
    } else if (!hot.current) showBanner(`${mine.icon} ${mine.name}`, "neutral", mine.description);
    refreshForRound(next, playerAug.current, enemyAug.current);
    if (grew.length > 0 && !hot.current) showGrowth(next, grew);
    const done = !hot.current || (!!eventTaken(playerAug.current, deal.round) && !!eventTaken(enemyAug.current, deal.round));
    if (hot.current) {
      // Both builders start from the board with both picks on it.
      hot.current = { ...hot.current, start: { board: cloneBoard(next), aug: structuredClone(playerAug.current) } };
      if (done) setCovered(true);
    }
    matchLog.event(deal.round, { o: deal.ids, t: id, f: deal.first === PLAYER, ...(theirs ? { e: theirs } : {}) });
    scoutRef.current = next;
    save({ board: next, round, offer, player: playerAug.current, enemy: enemyAug.current, difficulty: difficultyRef.current, stats: statsRef.current, frozen });
    setBoard(next);
    setPeeking(false);
    setUnitRerolls(unitRerollsFor(playerAug.current));
    setPicksLeft(affordable(econOf(playerAug.current)));
    setEconTick((n) => n + 1);
    if (done) setPhase("pick");
  };
  // Online, the first to pick has EVENT_SECONDS, so the other isn't left waiting.
  const eventTimed = !!online && !!deal && eventSide === PLAYER && deal.first === PLAYER;
  const [eventLeft, setEventLeft] = useState(EVENT_SECONDS);
  const onPickEventRef = useRef(onPickEvent);
  onPickEventRef.current = onPickEvent;
  useEffect(() => {
    if (!eventTimed) return;
    const end = Date.now() + EVENT_SECONDS * 1000;
    setEventLeft(EVENT_SECONDS);
    const t = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setEventLeft(left);
      if (left > 0) return;
      window.clearInterval(t);
      onPickEventRef.current(eventRef.current!.ids[0]);
    }, 250);
    return () => window.clearInterval(t);
  }, [eventTimed, round]);

  const choosingCommander = phase === "augment" && commanderDue(round, playerAug.current);
  /** Your three: fixed by the match's seed, different for each player. */
  const myCommanders = choosingCommander ? dealCommanders(upgradeSeed, hot.current ? `seat${hot.current.seat}` : online ? online.me : "player", rules.upgrades) : [];
  const onPickCommander = (id: string) => {
    sfx("upgrade");
    takeCommander(playerAug.current, id);
    // The CPU picks at the same moment; another player's shows with their first row.
    if (!online && !hot.current && !ghost) takeCommander(enemyAug.current, aiCommander(dealCommanders(upgradeSeed, "cpu", rules.upgrades)).id);
    matchLog.commander({ p: id, ...(!online ? { e: enemyAug.current.commander } : {}) });
    const next = refreshed(board);
    save({ board: next, round, offer, player: playerAug.current, enemy: enemyAug.current, difficulty: difficultyRef.current, stats: statsRef.current, frozen });
    setBoard(next);
    setUnitRerolls(unitRerollsFor(playerAug.current));
    setPicksLeft(affordable(econOf(playerAug.current)));
    setEconTick((n) => n + 1);
    const c = getCommander(id);
    if (c) showBanner(`${c.icon} ${c.name}`, "neutral", c.tag);
    setPhase("pick");
  };

  /**
   * Rounds until the next upgrade choice: 0 while choosing one, null once the
   * pool is exhausted.
   */
  const upgradeIn =
    !rules.upgrades || AUGMENTS.length - playerAug.current.active.length <= 0
      ? null
      : phase === "augment" && !choosingCommander
        ? 0
        : nextAugmentRound(round, playerAug.current) - round;

  /**
   * The last round's gains and Trade gold, waiting to be shown on the board.
   * Played once the player is back at their row: they used to run (and
   * chime) behind the upgrade or event choice the round opened with, or the
   * pass-and-play cover.
   */
  const roundShow = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (phase !== "pick" || covered) return;
    const show = roundShow.current;
    roundShow.current = null;
    show?.();
  }, [phase, covered]);

  useEffect(() => {
    if (phase !== "battle" || !result) return;
    setFeed([]);

    /** The round has played out: settle it and go on (or, for a replay, back). */
    const finish = (t: PlaybackTimers) => {
      // A replay changes nothing: no HP, stats, log or next round. Hold on the
      // last beat a moment, then go back to where the player was.
      if (replayFrom.current) {
        showBanner("Replay over", "neutral");
        t.after(() => endReplayRef.current(), scaled(RESULT_MS));
        return;
      }
      // Momentum, rally, Veteran etc. — before the respawn snapshot is used.
      const committed = committedRef.current ?? result.board;
      // Fortify: surviving Bulwarks visibly harden before the next round.
      for (const side of [PLAYER, ENEMY]) {
        for (const u of sideUnits(result.board, side)) {
          const grow = u.traits?.growOnSurvive?.hp ?? 0;
          const cell = grow > 0 ? findUnitCell(result.board, u.id) : null;
          if (cell) {
            inkAt(result.board, "fortify", [cell]);
            animateUnit(result.board, u.id, "swell", [cell]);
            abilityLabel(result.board, cell, `Fortify +${grow}♥ for good`);
          }
        }
      }
      // Health as the blows leave it; what settling the round gives back comes in after, in green.
      const struck = { ...result.board.hp };
      const grew: Growth[] = [];
      const healed = settleRound(result, PLAYER, playerAug.current, committed, grew);
      const enemyGrew: Growth[] = [];
      const enemyHealed = settleRound(result, ENEMY, enemyAug.current, committed, enemyGrew);
      // Trade units' gold, both sides at once (paid with the next round's income).
      const trade = settleTrade(result, committed, playerAug.current, enemyAug.current);
      lastTrade.current = trade.filter((l) => l.side === PLAYER);
      lastFoeTrade.current = trade.filter((l) => l.side === ENEMY);
      recordRound(statsRef.current, result, committed, PLAYER, healed, trade);
      if (hot.current) recordRound(hot.current.other.stats, result, committed, ENEMY, enemyHealed, trade);
      const log = roundLog.current;
      matchLog.round(round, {
        offer: log.offer.map(cardKey),
        picks: log.picks,
        rr: log.rr,
        row: rowLog(sideUnits(committed, PLAYER)),
        foe: rowLog(sideUnits(committed, ENEMY)),
        won: result.roundWinner === PLAYER ? 1 : result.roundWinner ? -1 : 0,
        hp: [result.board.hp.player, result.board.hp.enemy],
      });
      if (!online) matchLog.cpu(round, { p: aiPicks.current, ...aiTrace.current });
      aiTrace.current = {};
      if (result.matchWinner) {
        // Progression XP: every finished match, more for a win. Not the tutorial.
        // Nor pass and play: one person could win both sides of it.
        // A Gauntlet run earns its XP at its end.
        const won = result.matchWinner === PLAYER;
        if (recordable) void shareGhost(record.current);
        if (ghost) ghostRated.current = rateGhostDuel(won);
        if (gauntlet) gauntlet.onEnd({ won: result.matchWinner === PLAYER, hp: result.board.hp.player, foeHp: result.board.hp.enemy, rounds: round, board: committed, player: playerAug.current });
        else if (!tutorial && !hot.current) setXpAward(awardMatch(result.matchWinner === PLAYER, startHpOf(result.board)));
        matchLog.end({
          won: result.matchWinner === PLAYER ? 1 : -1,
          rounds: round,
          hp: [result.board.hp.player, result.board.hp.enemy],
          aug: [...playerAug.current.active],
          foeAug: [...enemyAug.current.active],
          ...(mvpOf(statsRef.current) ? { mvp: mvpOf(statsRef.current)!.key } : {}),
        });
      }
      // The HP bars read the shown board, which still holds the pre-round
      // pools — show the hit as the banner lands. (On the final round there is
      // no next round to carry it, so the loser's bar stayed above zero.)
      const showHp = (hp: Board["hp"]) => setBoard((b) => ({ ...b, hp: { ...hp } }));
      const { damageDealt: dealt, roundWinner: winner } = result;
      const bountyAmt = result.bounty ?? 0;
      const bounty = bountyAmt > 0 ? ` · +${bountyAmt} bounty` : "";
      if (bountyAmt > 0) {
        fxAt(committed, { side: PLAYER, lane: 0, spot: 0 }, "bounty", { amount: bountyAmt });
      }
      // Round damage is the winner's survivors' attack, so name the survivors.
      const left = result.survivors?.ids.length ?? 0;
      const standing = `${left} unit${left === 1 ? "" : "s"} left standing`;
      /** The round in a line, as one side saw it. */
      const summaryFor = (me: Side) => {
        const foe = me === PLAYER ? ENEMY : PLAYER;
        const [mineHealed, theirsHealed] = me === PLAYER ? [healed, enemyHealed] : [enemyHealed, healed];
        return {
          short:
            `${winner ? `${winner === me ? "You" : "Enemy"} held · ${left} left` : "Both rows wiped"}` +
            (winner ? ` · ${winner === me ? "Enemy" : "You"} −${result.hpLoss} HP` : "") +
            (mineHealed > 0 ? ` · +${mineHealed} healed` : ""),
          long:
            `${winner ? `${winner === me ? "You" : "Enemy"} held the row with ${standing}` : "Both rows wiped"}` +
            ` · dealt ${dealt[me]} / took ${dealt[foe]}` +
            (winner ? ` · ${winner === me ? "Enemy" : "You"} lost ${result.hpLoss} HP` : " · no HP lost") +
            (mineHealed > 0 ? ` · you healed ${mineHealed} (Field medic)` : "") +
            (theirsHealed > 0 ? ` · enemy healed ${theirsHealed}` : "") +
            (result.ascendantHit ? ` · 🌟 champions struck the pools for ${result.ascendantHit}` : "") +
            (me === PLAYER ? bounty : ""),
        };
      };
      setLastRound(summaryFor(PLAYER));
      if (hot.current) otherRound.current.lastRound = summaryFor(ENEMY);
      // Won or lost, a round shows on the health bars, not as text (the user's call,
      // 2026-12-30): the loser's bar breaks. The match's last blow on the enemy
      // has its own blast. A draw takes no health, so it's the one that says so.
      const blast = result.matchWinner === PLAYER && blastOn();
      const loser: Side = winner === PLAYER ? ENEMY : PLAYER;
      const cheering = !!winner && (winner === PLAYER || !!hot.current);
      const still = prefersReducedMotion();
      /** When the bar breaks (ms at normal speed). */
      let breakAt = 0;
      const holding = winner ? sideUnits(result.board, winner) : [];
      if (!winner) {
        showBanner(`Both rows fall${bounty}`, "draw");
        showHp(struck);
        drum("draw");
      } else {
        const max = startHpOf(result.board, loser);
        const hitters = still || result.hpLoss <= 0 ? [] : holding.filter((u) => u.atk > 0);
        const canvas = canvasRef.current;
        const box = canvas?.getBoundingClientRect();
        const power = hitters.reduce((n, u) => n + u.atk, 0);
        const gap = Math.min(STRIKE_GAP_MS, STRIKES_MAX_MS / Math.max(1, hitters.length - 1));
        const flying: Strike[] = [];
        let sum = 0;
        let taken = 0;
        hitters.forEach((u, i) => {
          // Their attacks add up to the loss; a bounty or All in on top is shared out between them.
          sum += u.atk;
          const amount = Math.round((result.hpLoss * sum) / power) - taken;
          const from = committed.hp[loser] - taken; // not worked back from the end: the last blow can overkill
          taken += amount;
          const left = Math.max(struck[loser], from - amount);
          const cell = findUnitCell(result.board, u.id);
          const at = cell && canvas ? unitCenter(canvas, result.board, cell) : null;
          if (at && box) flying.push({ x: box.left + at.x, y: box.top + at.y, amount, go: scaled(i * gap + STROKE_MS), hit: scaled(i * gap + STRIKE_MS), from: Math.max(0, from) / max });
          t.later(i * gap, () => {
            setPose(u.id, "attack", POSE_MS.attack);
            drum("swish");
          });
          t.later(i * gap + STRIKE_MS, () => {
            showHp({ ...struck, [loser]: left });
            drum("strike", i % 3);
          });
        });
        if (hitters.length > 0) {
          breakAt = (hitters.length - 1) * gap + STRIKE_MS + BREAK_AFTER_MS;
          setStrikes({ n: round, side: loser, strikes: flying, end: scaled(breakAt), pace: scaled(1) });
        }
        t.later(breakAt, () => {
          showHp(struck);
          if (!blast && result.hpLoss > 0) {
            const ms = Math.max(700, scaled(LOSS_MS));
            setBarLoss({ n: round, side: loser, amount: result.hpLoss, ms });
            timeout(() => setBarLoss(null), ms);
          }
          // The round's verdict, on the health bars rather than the last blow.
          sfx(cheering ? "round-win" : "round-loss");
          if (!cheering || still) return;
          // Your survivors celebrate, each its own way. Only the front one is heard.
          holding.forEach((u, i) => t.later(i * STAGGER_MS, () => setPose(u.id, "victory", POSE_MS.victory)));
          for (const [at, sound, i] of victorySounds(holding[0]?.key ?? "")) t.later(at * 1000, () => drum(sound, i));
        });
        timeout(() => setStrikes(null), scaled(breakAt) + 1200);
      }
      const regained = healed > 0 || enemyHealed > 0;
      const healAt = winner && (loser === PLAYER ? healed : enemyHealed) > 0 ? HEAL_LATER_MS : HEAL_MS;
      if (regained)
        t.later(breakAt + healAt, () => {
          showHp(result.board.hp);
          drum("heal", 1);
        });
      // Losing the match blows your row up before the result screen; winning
      // blows up the enemy's HP bar, in slow motion. Neither follows the battle
      // speed: they happen once, at the very end.
      const boom = result.matchWinner === ENEMY;
      // Low graphics has no blast, so no wait for one either.
      if (blast) timeout(() => setBarBlast(true), scaled(breakAt) + BAR_BLAST_DELAY_MS);
      if (boom) t.later(breakAt + EXPLOSION_DELAY_MS, () => explodeRow(committed));
      // Let the result banner land before the next round deals.
      t.after(() => {
        if (result.matchWinner) {
          // Online and tutorial matches were never saved; clearing would drop a real one.
          if (!online && !tutorial && !gauntlet) clearMatch(saveKind);
          sfx(result.matchWinner === PLAYER || hot.current ? "victory" : "defeat");
          setPhase("over");
        } else {
          // Everyone who fell comes back: rebuild from the pre-combat roster,
          // carrying forward only the HP pools that combat changed.
          const respawned = cloneBoard(committedRef.current ?? result.board);
          respawned.hp = { ...result.board.hp };
          startRound(respawned, round + 1);
          // The next round doesn't wait on them: they flash, and ⬆ Gains lists
          // them. Once the board has shrunk back from the battle view: effects
          // are placed in canvas pixels, and placed now they landed where the
          // units stood in the bigger battle layout (far off on a phone).
          setGains(grew);
          otherRound.current.gains = enemyGrew;
          const zoomed = performance.now() + (prefersReducedMotion() ? 100 : Math.max(BOARD_ZOOM_MS, POSE_MS.rise + sideUnits(respawned, PLAYER).length * STAGGER_MS));
          roundShow.current = () => {
            const wait = Math.max(150, zoomed - performance.now());
            if (grew.length > 0) {
              timeout(() => {
                const live = viewRef.current?.board;
                if (live) flashGrowth(live, grew);
              }, wait);
            }
            // Merchants' and Tax collectors' gold pops on each, one after another
            // (Bounty hunters' popped on their kills during the battle).
            lastTrade.current
              .filter((l) => l.unit && l.kind !== "bounty")
              .forEach((l, i) => {
                timeout(() => {
                  const live = viewRef.current?.board;
                  const cell = live && findUnitCell(live, l.unit!);
                  if (!live || !cell) return;
                  inkAt(live, "coins", [cell], { point: purseOf(PLAYER) });
                  fxAt(live, cell, "stat-gain", { text: `+${l.gold}🪙` });
                  setPose(l.unit!, "ability", POSE_MS.ability);
                  sfx("coin");
                }, wait + (grew.length ? 500 : 0) + i * 380);
              });
            // Hoarders count the purse they're now holding (Hoard): their ability move.
            if (econOf(playerAug.current).gold >= 4) {
              timeout(() => {
                const live = viewRef.current?.board;
                if (live) for (const u of sideUnits(live, PLAYER)) if (u.key === "hoarder") setPose(u.id, "ability", POSE_MS.ability);
              }, wait + (grew.length ? 500 : 0) + lastTrade.current.filter((l) => l.unit && l.kind !== "bounty").length * 380);
            }
          };
        }
      }, scaled(breakAt + Math.max(RESULT_MS, cheering ? POSE_MS.victory + (holding.length - 1) * STAGGER_MS + 100 : 0, regained ? healAt + 900 : 0)) + (boom ? scaled(EXPLOSION_DELAY_MS) + EXPLOSION_MS : 0) + (blast ? BAR_BLAST_DELAY_MS + HP_BAR_BLAST_MS : 0));
    };

    const stage: PlaybackStage = {
      scaled,
      showBoard: setBoard,
      setPose,
      fxAt,
      ink: inkAt,
      move: animateUnit,
      purse: purseOf,
      upgradesAt,
      auraIcon,
      abilityLabel,
      pushFeed,
      nameOf,
      augmentsOf: (side) => (side === PLAYER ? playerAug : enemyAug).current,
      fx: fxRef.current,
      gold: rules.economy,
      canvas: () => canvasRef.current,
    };
    return playBattle(frames, stage, finish);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, frames, result, round, startRound, showBanner]);

  /**
   * Abandon this match and go back to the title, where the opponent is picked
   * and a fresh Game is mounted. Resetting in place would mean reproducing
   * every piece of match state here; dropping the component can't miss one.
   */
  /** Where the player is, for a feedback report: mode, round, phase. */
  const feedbackContext = () =>
    [
      online ? `online ${online.me} match ${matchOf(online)} room ${online.code}` : tutorial ? "tutorial" : hot.current ? `pass and play, turn ${hot.current.turn}` : gauntlet ? `${gauntlet.daily ? "daily challenge" : "gauntlet"} vs ${gauntlet.foe.id}` : ghost ? `ghost ${ghost.id}` : `cpu ${difficulty}`,
      `round ${round}`,
      phase,
      `hp ${board.hp.player}/${board.hp.enemy} of ${startHpOf(board)}`,
    ].join(" · ");

  /** One round's tallies alone, from your side, for the round breakdown. */
  const roundStatsOf = (f: { committed: Board; result: RoundResult }) => {
    const s = emptyStats();
    recordRound(s, f.result, f.committed, PLAYER, 0);
    return s;
  };

  /** The player's purse, in a gold match, and the unit a Sell button would sell. */
  const purse = rules.economy ? econOf(playerAug.current) : null;
  /** A gold match's bar holds the round's info and Reroll (feedback wx1592tf): no log row or pick row. */
  const goldBar = !!purse;
  const shopOpen = goldBar && phase === "pick" && buildTab === "shop";
  const openShop = () => {
    const h = document.querySelector<HTMLElement>(".app .hand")?.offsetHeight ?? 0;
    if (h) setHandH(h);
    setBuildTab("shop");
  };
  /** The tapped unit, in a gold match: Train, and Sell unless it's the last one. */
  const sellable = (() => {
    if (!purse || selected?.kind !== "unit") return null;
    const unit = sideUnits(board, PLAYER).find((u) => u.id === selected.unitId);
    return unit ? { grab: selected, name: unit.name, merges: unit.merges, canSell: sideUnits(board, PLAYER).length > 1 } : null;
  })();

  /** Gains grouped by unit, in row order, for the units-upgraded step. */
  const growthRows = (list: Growth[]) =>
    sideUnits(board, PLAYER).flatMap((unit) => {
      const gains = list.filter((g) => g.unit === unit.id);
      return gains.length > 0 ? [{ unit, gains }] : [];
    });


  /** Pass and play, won by the player who isn't on the bottom row: the result screen shows their side. */
  const flipResult = !!hot.current && result?.matchWinner === ENEMY;

  const newMatch = () => {
    if (!online && !tutorial && !gauntlet) clearMatch(saveKind);
    onExit();
  };
  /** Same opponent, same rules, a fresh match: this one's save goes. */
  const playAgain = onPlayAgain
    ? () => {
        clearMatch(saveKind);
        onPlayAgain(difficulty, rules);
      }
    : undefined;
  /** Online: the opponent asked to restart mid-match and this player waved it off. */
  const [restartSeen, setRestartSeen] = useState(false);
  // Asked again after a cancel: show it again.
  useEffect(() => {
    if (!theyAskedRematch) setRestartSeen(false);
  }, [theyAskedRematch]);
  const restart = online
    ? {
        asked: iAskedRematch,
        offered: theyAskedRematch,
        unavailable: oppLeft ? "Your opponent left the duel." : undefined,
        away: !oppPresent,
        onAsk: () => askRematch(online, true),
        onCancel: () => askRematch(online, false),
      }
    : undefined;

  // The pick count lives on the label right above the offer cards (`pickLabel`),
  // where the eye already is when choosing; the header just names the phase.
  /** A side's name in the header: the CPU goes by its level. */
  const sideLabel = (side: Side) =>
    side === ENEMY && !online && !hot.current && !ghost && !gauntlet ? DIFFICULTY_LABEL[difficulty] : seatName(side);
  const phaseLabel =
    phase === "pick"
      ? "Build your row"
        : phase === "event"
        ? "Event"
        : choosingCommander
        ? "Choose a commander"
        : phase === "augment"
        ? "Choose an upgrade"
        : phase === "battle"
          ? "Battle!"
          : phase === "waiting"
            ? "Waiting for your opponent"
            : "Match over";

  /** A health bar starts over when it isn't the same health: the seats change (pass and play), or a replay opens or closes. */
  const barKey = `${hot.current?.seat ?? 0}${replaying ? "r" : ""}`;

  // The ghost follows the pointer for a drag, or over the board for a click-selection.
  const ghostKey = drag ? drag.key : selected && hoverPos ? selected.key : null;
  const ghostPos = drag ? dragPos : hoverPos;
  const ghostUnit = ghostKey ? UNITS[ghostKey] : null;


  return (
    <div className={`app${phase === "battle" ? " app--battle" : " app--build"}${folded ? " app--fold" : ""}${shopOpen ? " app--shop" : ""}`}>
      <UpdatePrompt />
      {covered && hot.current && (
        <PassCover name={seatName(PLAYER)} other={seatName(ENEMY)} round={round} turn={hot.current.turn} onReady={uncover} onMenu={onExit} />
      )}
      <SidePanels
        player={playerAug.current}
        enemy={enemyAug.current}
        live={live}
        stats={statsRef.current}
        difficulty={hot.current ? seatName(ENEMY) : ghost ? seatName(ENEMY) : (gauntlet?.foe.name ?? DIFFICULTY_LABEL[difficulty])}
      />
      <header className="app__header">
        <button className="menu-btn" onClick={() => setShowMenu(true)} aria-label="Menu" title="Menu">
          ☰
        </button>
        <div className="duel-hd">
          <HpBar key={`p${barKey}`} side={PLAYER} label={sideLabel(PLAYER)} hp={Math.max(0, board.hp.player)} max={startHpOf(board)} loss={barLoss?.side === PLAYER ? barLoss : null} biting={strikes?.side === PLAYER && !barLoss} />
          <HpBar key={`e${barKey}`} side={ENEMY} label={sideLabel(ENEMY)} hp={Math.max(0, board.hp.enemy)} max={startHpOf(board, ENEMY)} blown={barBlast} loss={barLoss?.side === ENEMY ? barLoss : null} biting={strikes?.side === ENEMY && !barLoss} />
          <span className="duel-hd__round" title={phaseLabel}>
            Round {round}
            {upgradeIn !== null && upgradeIn > 0 && phase !== "over" && (
              <small className={upgradeIn === 1 ? "duel-hd__soon" : undefined}>⬆ {upgradeIn === 1 ? "next round" : <>in {upgradeIn}<span className="duel-hd__wide"> rounds</span></>}</small>
            )}
          </span>
        </div>
      </header>

      <div className="app__stage" ref={stageRef}>
        {folded && (
          <button className="enemy-strip" onClick={() => setEnemyOpen(true)} title="Show the enemy's queue">
            <span className="enemy-strip__units">
              {sideUnits(board, ENEMY).slice(1).map((u) => (
                <span key={u.id} className="enemy-strip__unit">
                  <UnitPortrait unitKey={u.key} side="enemy" size={window.innerWidth < 390 ? 28 : 36} fill={0.62} merges={u.merges} />
                  <small>{levelLabel(levelOf(u.merges), levelCapOf(board)).replace("Lv", "")}</small>
                </span>
              ))}
            </span>
            <span className="enemy-strip__show">▾</span>
          </button>
        )}
        {foldable && (phase === "pick" || aiming) && enemyOpen && (
          <button className="enemy-fold-btn" onClick={() => setEnemyOpen(false)} title="Fold the enemy's row to make yours bigger">
            ▴ Fold
          </button>
        )}
        {phase === "pick" && grab && <p className="board-toast">{outcomeHint(dropRules, grab, dropCell) ?? shortOptionsHint(dropRules, grab, grab === drag)}</p>}
        {aiming && <p className="board-toast">Tap a unit for {aiming.icon} {aiming.name}</p>}
        <canvas
          ref={canvasRef}
          className={`app__board${drag ? " app__board--dragging" : ""}`}
          onPointerDown={onBoardPointerDown}
          onPointerMove={onBoardPointerMove}
          onPointerLeave={onBoardPointerLeave}
          onClick={onBoardClick}
          onContextMenu={(e) => e.preventDefault()}
        />
        <RoundBanner message={banner.message} tone={banner.tone} nonce={banner.nonce} sub={banner.sub} />
        {online && phase !== "over" && <EmoteBar session={online} />}
        {strikes && <RoundStrikes run={strikes} />}
        {barBlast && <HpBarBlast selector=".hpbar--enemy" side="enemy" />}
        {tutorial && phase !== "over" && (
          <Tutorial
            state={{
              phase,
              round,
              picksLeft,
              units: sideUnits(board, PLAYER).length,
              topLevel: Math.max(0, ...sideUnits(board, PLAYER).map((u) => levelOf(u.merges))),
            }}
          />
        )}
        {deal && eventSide && (
          <AugmentPanel
            key={`event-${deal.round}-${hot.current ? eventSide : ""}`}
            title={
              hot.current ? `${seatName(eventSide)}${eventSide === deal.first ? " picks first" : ", your pick"}` : eventSide === PLAYER ? "Pick one offer" : "The enemy picks first"
            }
            hint={
              hot.current
                ? `Both of you take one${eventSide !== deal.first ? "" : deal.tied ? ". You're level on health, so a coin toss chose who goes first" : ": whoever is behind on health goes first"}.`
                : deal.first === PLAYER
                  ? `Take one. ${deal.tied ? "You won the coin toss" : "You're behind"}, so you pick first. The enemy gets one of the others.`
                  : eventSide === ENEMY
                    ? `${deal.tied ? "The enemy won the coin toss" : "The enemy is behind"}, so it picks first. You're next.`
                    : `${deal.tied ? "The enemy won the coin toss" : "The enemy is behind"}, so it picked first. Take one of the others.`
            }
            event
            prompt={`Tap an offer to choose it${eventTimed ? ` · ${eventLeft}s` : ""}`}
            busy={
              !hot.current && eventSide === ENEMY
                ? oppLeft
                  ? "Your opponent left the match"
                  : oppPresent
                    ? "Your opponent is choosing…"
                    : "Opponent disconnected, waiting…"
                : undefined
            }
            taken={Object.fromEntries(
              eventSides.flatMap((s) => {
                const id = eventTaken((s === PLAYER ? playerAug : enemyAug).current, deal.round);
                return id ? [[id, `${seatName(s)} took it`]] : [];
              }),
            )}
            tags={Object.fromEntries(deal.ids.map((id) => [id, eventCard(id, deal).tag]))}
            hideRerolls
            round={round}
            offers={deal.ids.map((id) => ({ ...eventCard(id, deal), id, category: "strategy" as const, rarity: "gold" as const }))}
            onPick={onPickEvent}
            peeking={peeking}
            onPeek={() => setPeeking((p) => !p)}
            rerollsLeft={[]}
            onReroll={() => {}}
          />
        )}
        {powerOpen && getCommander((powerOpen === "mine" ? playerAug : enemyAug).current.commander) && (
          <PowerPanel
            id={(powerOpen === "mine" ? playerAug : enemyAug).current.commander!}
            foe={powerOpen === "foe"}
            readyIn={powerReadyAt((powerOpen === "mine" ? playerAug : enemyAug).current) - round}
            used={(powerOpen === "mine" ? playerAug : enemyAug).current.powerAt === round}
            blocked={
              phase !== "pick"
                ? "Use it while building"
                : powerOpen === "mine" && !powerUsable(playerAug.current, board, PLAYER, round) && powerReadyAt(playerAug.current) <= round
                  ? "Place a unit first"
                  : undefined
            }
            onUse={firePower}
            onClose={() => setPowerOpen(null)}
          />
        )}
        {choosingCommander && (
          <AugmentPanel
            key="commander"
            title="Choose your commander"
            prompt="Tap a commander to choose it"
            tags={Object.fromEntries(myCommanders.map((c) => [c.id, c.tag]))}
            art={Object.fromEntries(myCommanders.map((c) => [c.id, <CommanderPortrait id={c.id} icon={c.icon} size={92} />]))}
            extra={Object.fromEntries(
              myCommanders.map((c) => [
                c.id,
                <span className="aug-card__power">
                  <b>
                    {c.power.icon} {c.power.name}
                  </b>{" "}
                  {c.power.description}
                </span>,
              ]),
            )}
            hint={`A rule for the whole match, and a power you fire from round 3 (again 5 rounds after each use). ${ghost ? "The ghost brings the one it played with." : online || hot.current ? "Your opponent sees yours when you first battle." : "The computer picks one too."}`}
            hideRerolls
            round={round}
            offers={myCommanders.map((c) => ({ ...c, category: "strategy" as const, rarity: "gold" as const }))}
            onPick={onPickCommander}
            peeking={peeking}
            onPeek={() => setPeeking((p) => !p)}
            rerollsLeft={[]}
            onReroll={() => {}}
          />
        )}
        {phase === "augment" && !choosingCommander && (
          <AugmentPanel
            round={round}
            offers={augOffers}
            onPick={onPickAugment}
            peeking={peeking}
            onPeek={() => setPeeking((p) => !p)}
            onBack={undefined}
            // Backing out of a bought upgrade (gold kept) is Easy mode only
            // (feedback 9xz7ieya: otherwise it's a free look at three cards).
            onCancel={
              boughtUpgrade.current && rules.easy
                ? () => {
                    boughtUpgrade.current = false;
                    setPeeking(false);
                    setPhase("pick");
                  }
                : undefined
            }
            rerollsLeft={augRerolls}
            onReroll={rerollAugmentCard}
            live={live.player}
            onAim={(id) => {
              setPeeking(false);
              setInfo(null);
              setAim({ id, unitId: null });
            }}
            aiming={!!aiming}
          />
        )}
        {phase === "over" && result?.matchWinner && (
          <ResultPanel
            levelCap={levelCapOf(board)}
            onReplay={lastFight.current ? startReplay : undefined}
            // Pass and play celebrates whoever won, with their own numbers.
            winner={hot.current ? PLAYER : result.matchWinner}
            seats={hot.current ? [seatName(result.matchWinner), seatName(result.matchWinner === PLAYER ? ENEMY : PLAYER)] : undefined}
            round={round}
            stats={flipResult ? hot.current!.other.stats : statsRef.current}
            hp={flipResult ? { player: result.board.hp.enemy, enemy: result.board.hp.player } : result.board.hp}
            startHp={startHpOf(result.board)}
            foeStartHp={startHpOf(result.board, ENEMY)}
            foeName={sideLabel(ENEMY)}
            upgrades={(flipResult ? enemyAug : playerAug).current.active}
            commander={(flipResult ? enemyAug : playerAug).current.commander}
            opponent={hot.current ? "pass and play" : online ? "online duel" : ghost ? `${seatName(ENEMY)}${ghostRated.current ? ` · rating ${ghostRated.current.from} → ${ghostRated.current.to}` : ""}` : gauntlet ? gauntlet.foe.name : `${DIFFICULTY_LABEL[difficulty]} AI`}
            onNewMatch={newMatch}
            newMatchLabel={online ? "Leave duel" : gauntlet ? "Continue" : undefined}
            onPlayAgain={playAgain}
            rematch={restart}
            onFeedback={() => onFeedback(feedbackContext())}
            xp={xpAward ?? undefined}
            onProgress={onProgress}
          />
        )}
        {/* Online, mid-match: the opponent asked to start over. The result
            screen has its own rematch line, so not once the match is over. */}
        {restart?.offered && !restart.asked && !restart.unavailable && !restartSeen && phase !== "over" && (
          <div className="restart-offer" role="alert">
            <span>🔁 Your opponent wants to restart the duel.</span>
            <span className="restart-offer__actions">
              <button className="ghost-btn ghost-btn--sm" onClick={() => setRestartSeen(true)}>Keep playing</button>
              <button className="primary-btn primary-btn--sm" onClick={restart.onAsk}>Restart</button>
            </span>
          </div>
        )}
        {goldOpen && purse && phase === "pick" && (
          <MatchInfoPanel
            tab={goldOpen}
            purse={purse}
            foe={{ purse: econOf(enemyAug.current), trade: lastFoeTrade.current }}
            startHp={startHpOf(board)}
            upgradeBought={purse.upgradeAt === round}
            nextEvent={eventsOn ? nextEventRound(round) : undefined}
            round={lastFight.current && lastRound ? { n: lastFight.current.round, text: lastRound.long } : undefined}
            gains={growthRows(gains).length}
            onGains={() => { setGoldOpen(null); setShowGains(true); }}
            onStats={lastFight.current ? () => { setGoldOpen(null); setShowRoundStats(true); } : undefined}
            onReplay={lastFight.current ? () => { setGoldOpen(null); startReplay(); } : undefined}
            synergy={synergyGoal}
            upgrades={[playerAug.current.active.length, enemyAug.current.active.length]}
            onUpgrades={() => { setGoldOpen(null); setShowAugments(true); }}
            onClose={() => setGoldOpen(null)}
          />
        )}
        {banOpen && purse && (
          <BanPanel
            keys={OFFER_KEYS.filter((k) => !purse.bans?.includes(k))}
            held={new Set(sideUnits(board, PLAYER).map((u) => (u.key === "knight" ? "squire" : u.key)))}
            price={banCost(purse)}
            onBan={banType}
            onClose={() => setBanOpen(false)}
          />
        )}
        {showMenu && (
          <MenuPanel
            onClose={() => setShowMenu(false)}
            onCodex={() => {
              setShowMenu(false);
              setShowUnits(true);
            }}
            onNotes={() => {
              setShowMenu(false);
              setShowNotes(true);
            }}
            onHelp={() => {
              setShowMenu(false);
              setShowHelp(true);
            }}
            onFeedback={() => {
              setShowMenu(false);
              onFeedback(feedbackContext());
            }}
            onNewMatch={() => {
              setShowMenu(false);
              newMatch();
            }}
            onPlayAgain={
              playAgain &&
              (() => {
                setShowMenu(false);
                playAgain();
              })
            }
            restart={phase === "over" ? undefined : restart}
            onExit={() => {
              setShowMenu(false);
              onExit();
            }}
            sound={sound}
            onSound={onSound}
            music={music}
            onMusic={onMusic}
            look={look}
            onLook={onLook}
            graphics={graphics}
            onGraphics={onGraphics}
            battleLog={battleLog}
            onBattleLog={onBattleLog}
            difficultyLabel={ghost ? `${seatName(ENEMY)}, ghost duel` : gauntlet ? `${gauntlet.foe.name}, ${gauntlet.daily ? "daily challenge" : "Gauntlet"}` : DIFFICULTY_LABEL[difficulty]}
            gauntlet={gauntlet ? (gauntlet.daily ? "daily" : "gauntlet") : undefined}
            hotseat={hot.current?.names}
            rulesLabel={rulesSummary(rules).join(" · ") || "Standard"}
            online={!!online}
          />
        )}
        {showGains && phase === "pick" && <GrowthPanel rows={growthRows(gains)} onClose={() => setShowGains(false)} />}
        {showRoundStats && lastFight.current && phase === "pick" && (
          <RoundStatsPanel
            round={lastFight.current.round}
            stats={roundStatsOf(lastFight.current)}
            winner={lastFight.current.result.roundWinner}
            cap={levelCapOf(board)}
            earned={rules.economy ? (lastEarned.current ?? undefined) : undefined}
            trade={lastTrade.current}
            gold={rules.economy ? econOf(playerAug.current).gold : undefined}
            growth={growthRows(gains)}
            onClose={() => setShowRoundStats(false)}
          />
        )}
        {showHelp && <HelpPanel onClose={() => setShowHelp(false)} />}
        {showUnits && <CodexView onClose={() => setShowUnits(false)} />}
        {showNotes && <PatchNotes onClose={() => setShowNotes(false)} />}
        {confirmCommit && phase === "pick" && (
          <ConfirmPanel
            title="Battle with picks left?"
            message={`You still have ${picksLeft} pick${picksLeft === 1 ? "" : "s"} left this round. Unused picks are lost.`}
            confirmLabel="Battle anyway"
            cancelLabel="Keep picking"
            onConfirm={() => {
              setConfirmCommit(false);
              finishPicks(board);
            }}
            onCancel={() => setConfirmCommit(false)}
          />
        )}
        {confirmReplace && phase === "pick" && (() => {
          const old = board.slots.player[confirmReplace.cell.lane][confirmReplace.cell.spot];
          const key = cardKey(offer[confirmReplace.offerIndex]);
          if (!old || !UNITS[key]) return null;
          const incoming = { name: displayName({ key, name: UNITS[key].name, side: PLAYER }) };
          const level = levelOf(old.merges);
          return (
            <ConfirmPanel
              title={`Replace ${displayName(old)}?`}
              message={
                `${displayName(old)}${level > 1 ? ` (level ${level})` : ""} leaves your row` +
                `${level > 1 ? " with all its levels" : ""}, and a ${incoming.name} takes its place. You can undo until Battle.`
              }
              confirmLabel={`Replace with ${incoming.name}`}
              cancelLabel="Keep it"
              onConfirm={() => {
                setConfirmReplace(null);
                placeFromOffer(confirmReplace.offerIndex, confirmReplace.cell, true);
              }}
              onCancel={() => setConfirmReplace(null)}
            />
          );
        })()}
        {showAugments && (
          <AugmentsView
            player={playerAug.current}
            enemy={enemyAug.current}
            live={live}
            onClose={() => setShowAugments(false)}
          />
        )}
      </div>

      {/* Always rendered: the board fills the space left over, so rows that came
          and went would resize it between phases. */}
      {(!goldBar || replaying) && <div className="app__log-row">
        <p className="app__log" title={lastRound?.long}>{lastRound && <LongShort long={lastRound.long} short={lastRound.short} />}</p>
        {replaying ? (
          <button className="link-btn replay-btn" onClick={endReplay}>⏹ Stop replay</button>
        ) : (
          lastFight.current &&
          phase === "pick" && (
            <>
              {growthRows(gains).length > 0 && (
                <button className="link-btn replay-btn gains-btn" onClick={() => setShowGains(true)} title="What your units gained for good">
                  ⬆ Gains
                </button>
              )}
              <button className="link-btn replay-btn" onClick={() => setShowRoundStats(true)} title="Last round, unit by unit">
                📊 Stats
              </button>
              <button className="link-btn replay-btn" onClick={startReplay} title="Watch the last fight again">
                ↻ Replay
              </button>
            </>
          )
        )}
      </div>}

      {/* The board's chrome. Wrapped so a wide screen can stand it beside
          the board instead of under it, which is the only way the board
          gets taller — its size is driven by leftover height, never width. */}
      <div className="app__controls">
      <div className="hud">
        {phase === "battle" ? (
          <button
            className={`ghost-btn hud__speed${speed > 1 ? " ghost-btn--on" : ""}`}
            onClick={cycleSpeed}
            title={`Battle speed ${speed}× — click for ${SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]}×`}
          >
            <Icon name="play" /> Speed {speed}×
          </button>
        ) : (
          <button
            className="ghost-btn hud__undo"
            onClick={undo}
            disabled={phase !== "pick" || history.length === 0}
            title="Undo your last move this round (Ctrl/⌘+Z)"
            aria-label="Undo"
          >
            <Icon name="undo" />
          </button>
        )}
        {getCommander(playerAug.current.commander) && (
          <PowerButton
            id={playerAug.current.commander!}
            readyIn={powerReadyAt(playerAug.current) - round}
            on={playerAug.current.powerAt === round}
            onOpen={() => setPowerOpen("mine")}
          />
        )}
        <button className="ghost-btn hud__ups" onClick={() => setShowAugments(true)} title="Upgrades: yours / the enemy's" aria-label={`Upgrades: you ${playerAug.current.active.length}, enemy ${enemyAug.current.active.length}`}>
          <span aria-hidden="true">⬆ </span>
          {playerAug.current.active.length}/{enemyAug.current.active.length}
        </button>
        {phase !== "battle" && (
          <button
            className="primary-btn"
            // Unspent picks are almost always a misclick, not a plan — ask first.
            // (A maxed row's unspent picks aren't a misclick: they're Drill.)
            onClick={() =>
              picksLeft > 0 && !rowMaxed(board, PLAYER) && !rules.economy ? setConfirmCommit(true) : finishPicks(board)
            }
            disabled={phase !== "pick"}
          >
            {phase === "pick" && hot.current?.turn === 1 ? "✓ Done" : <><Icon name="sword" /> Battle</>}
          </button>
        )}
      </div>

      {purse && phase === "pick" && (
        <div className="econ-bar econ-bar--match">
          <button className="econ-bar__gold" onClick={() => setGoldOpen("round")} title="Match info: the last round, gold, your row">
            <Coin /> <b>{purse.gold}</b>
            <small>+{earnings(purse)}<span className="econ-bar__next"> next</span></small>
            {growthRows(gains).length > 0 && <span className="econ-bar__info econ-bar__info--new" aria-hidden="true">●</span>}
          </button>
          {synergyGoal && !sellable && (
            <button className="econ-bar__syn" onClick={() => setGoldOpen("row")} title="Class bonus progress (Match info)">
              <SynergyMeter goal={synergyGoal} compact />
            </button>
          )}
          {sellable ? (
            <>
              <button className="econ-btn econ-bar__unit" disabled={purse.gold < levelCost(sellable.merges, rules.levelCap, purse)} onClick={() => levelPlaced(sellable.grab)} title={`Level ${levelOf(sellable.merges)} → ${levelOf(sellable.merges) + 1}, past the level cap too. Merging a card is cheaper below the cap.`}>
                ⬆Lv{levelOf(sellable.merges) + 1} <b>{levelCost(sellable.merges, rules.levelCap, purse)}<Coin /></b>
              </button>
              {sellable.canSell && (
                <button className="econ-btn econ-btn--sell econ-bar__unit" onClick={() => sellUnit(sellable.grab)} title="Sell this unit">
                  Sell +{sellValue(sellable.merges, purse)}
                </button>
              )}
            </>
          ) : (
            <span className={`econ-bar__tip${purse.freeUsed ? "" : " econ-bar__tip--free"}`} title={`${purse.freeUsed ? "" : "Your first card each round is free. "}Cards cost ${ECON.unit} gold each; you can take ${picksLeft}`}>
              {purse.freeUsed ? <>{cardPrice(purse)}<Coin /> each</> : <><span className="econ-bar__gift">🎁</span> 1 FREE</>}{purse.recruit ? ` · 🌠+${purse.recruit} Lv` : ""}
            </span>
          )}
          <button className={`econ-btn econ-bar__shop-btn${shopOpen ? " econ-bar__shop-btn--on" : ""}`} aria-expanded={shopOpen} onClick={() => (shopOpen ? setBuildTab("cards") : openShop())}>
            {shopOpen ? "Cards" : "Shop"}
          </button>
          <button
            className="econ-btn reroll-btn econ-bar__reroll"
            onClick={rerollOffer}
            disabled={unitRerolls <= 0 && purse.gold < rerollCost(purse, round)}
            title="Swap the cards you haven't taken (or frozen) for new ones"
          >
            🎲{unitRerolls <= 0 ? <> {rerollCost(purse, round)}<Coin /></> : ` ${unitRerolls}`}
          </button>
        </div>
      )}
      {shopOpen && purse && (
        <div className="shop-grid" style={handH ? { height: handH } : undefined}>
            {slotCost(purse) !== null && (
              <button className="econ-btn" disabled={purse.gold < slotCost(purse)!} onClick={() => buy(slotCost(purse)!, (e) => void e.slots++)} title={`Slot ${purse.slots + 1} of ${ECON.maxSlots}: each costs more than the last`}>
                Slot {purse.slots + 1} <b>{slotCost(purse)}<Coin /></b>
              </button>
            )}
            <button className="econ-btn" disabled={purse.gold < incomeCost(purse)} onClick={() => buy(incomeCost(purse), (e) => void e.incomes++)} title="+1 gold every round; each costs more than the last">
              +1 income <b>{incomeCost(purse)}<Coin /></b>
            </button>
            {luckCost(purse) !== null && (
              <button className="econ-btn" disabled={purse.gold < luckCost(purse)!} onClick={() => buy(luckCost(purse)!, (e) => void (e.luck = luckOf(e) + 1))} title={`More level-2 and level-3 cards, at the same price: ${oddsText(luckOf(purse) + 1)}`}>
                <span>🍀 Luck <b>{luckCost(purse)}<Coin /></b></span>
                <small className="shop-grid__odds">{oddsText(luckOf(purse) + 1).split(" · ").slice(1).join(" ")}</small>
              </button>
            )}
            {rules.upgrades && purse.upgradeAt !== round && (
              <button className="econ-btn" disabled={!canBuyUpgrade(purse, round, rarityFor(round))} onClick={buyUpgrade} title="An extra upgrade choice, once a round, priced by this round's rarity">
                ⬆ Upgrade <b>{upgradeCost(rarityFor(round))}<Coin /></b>
              </button>
            )}
            {(purse.bans?.length ?? 0) < ECON.maxBans && (
              <button className="econ-btn" disabled={!canBan(purse)} onClick={() => setBanOpen(true)} title="Stop being offered a unit type, so the ones you want come up more">
                🚫 Ban <b>{banCost(purse)}<Coin /></b>
              </button>
            )}
            {board.hp.player < startHpOf(board) && (purse.heals ?? 0) < ECON.healsPerRound && (
              <button className="econ-btn" disabled={!canHeal(purse)} onClick={healPool} title={`Restore ${healAmount(startHpOf(board))} health, up to ${ECON.healsPerRound} a round`}>
                ♥ Heal +{Math.min(healAmount(startHpOf(board)), startHpOf(board) - board.hp.player)} <b>{ECON.heal}<Coin /></b>
              </button>
            )}
          <p className="shop-grid__tip">Tap a unit on your row to level it up{rowMaxed(board, PLAYER) ? " past the cap" : ""} or sell it.</p>
        </div>
      )}
      {!goldBar && <div className={`pick-row${phase === "pick" ? "" : " pick-row--idle"}`}>
        <p
          key={picksLeft}
          className={`pick-label${picksLeft > 0 ? " pick-label--open" : " pick-label--done"}`}
        >
          {synergyGoal && <SynergyMeter goal={synergyGoal} />}
          {/* Phones get the short form: the label shares one line with Reroll. */}
          {picksLeft > 0 && rowMaxed(board, PLAYER) ? (
            <LongShort long={`Row maxed · unused picks → 🎯 Drill +${picksLeft}⚔`} short={`🎯 Drill +${picksLeft}⚔ if unused`} />
          ) : picksLeft > 0 ? (
            <LongShort long={`Pick ${picksLeft}${boardFull ? " · row full" : ""}`} short={`Pick ${picksLeft}${boardFull ? " · full" : ""}`} />
          ) : unitRerolls > 0 ? (
            <LongShort long="✓ Picks done · ❄ freeze for next round" short="✓ Done · ❄ to keep" />
          ) : (
            <LongShort long="✓ Picks done — arrange your row, then battle" short="✓ Done · arrange, battle" />
          )}
        </p>
        {(picksLeft > 0 || unitRerolls > 0) && (
          <button
            className="ghost-btn ghost-btn--sm reroll-btn"
            onClick={rerollOffer}
            disabled={unitRerolls <= 0}
            title={
              picksLeft > 0
                ? "Swap the cards you haven't taken (or frozen) for new ones"
                : "Picks done: reroll to find cards worth freezing for next round"
            }
          >
            🎲<span className="hud__long"> Reroll</span> {`(${unitRerolls})`}
          </button>
        )}
      </div>}
      {aiming && (
        <div className="aim-bar">
          <p className="aim-bar__what">
            <span className="aim-bar__icon" aria-hidden="true">{aiming.icon}</span>
            <span>
              <b>{aiming.name}</b>
              <small aria-live="polite">{aimUnit ? `${displayName(aimUnit)} ${aiming.target?.verb}` : `The unit you tap ${aiming.target?.verb}`}</small>
            </span>
          </p>
          <div className="aim-bar__btns">
            <button className="ghost-btn" onClick={() => setAim(null)}>← Upgrades</button>
            <button className="primary-btn" disabled={!aimUnit} onClick={() => aimUnit && onPickAugment(aiming.id, aimUnit.id)}>
              {aimUnit ? <><span className="aim-bar__to">Give to </span>{displayName(aimUnit)}</> : "Tap a unit"}
            </button>
          </div>
        </div>
      )}
      {!aiming && <div className={`hand${phase === "pick" && offer.length > OFFER_COUNT ? " hand--many" : ""}${phase === "pick" && purse && cardPrice(purse) === 0 ? " hand--free" : ""}`}>
        {phase === "pick" ? (
          offer.map((card, i) => {
            const key = cardKey(card);
            const level = cardLevel(card);
            const stats = cardStats(card, mergeRatioFor(playerAug.current));
            const u = UNITS[key];
            const isDragging = drag?.kind === "offer" && drag.index === i;
            const isSelected = selected?.kind === "offer" && selected.index === i;
            const taken = usedOffers.includes(i);
            const spent = taken || picksLeft <= 0;
            const isFrozen = frozen.includes(i);
            return (
              // A frozen card keeps its key, so it stays put through a reroll or a
              // new round instead of being dealt in again like the fresh cards.
              <div className="card-wrap" key={cardKeyFor(i, card, isFrozen)}>
              <button
                className={
                  `card${isSelected ? " card--selected" : ""}` +
                  `${isDragging ? " card--dragging" : ""}${taken ? " card--taken" : ""}${isFrozen ? " card--frozen" : ""}${level > 1 ? ` card--lv${level}` : ""}`
                }
                disabled={spent}
                onPointerDown={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  armLongPress(e, () =>
                    setPinned({ kind: "offer", key, index: i, x: r.left + r.width / 2, y: r.top }),
                  );
                  if (!spent) beginPress({ kind: "offer", index: i, key }, e);
                }}
                onPointerEnter={(e) => {
                  if (e.pointerType !== "mouse") return;
                  const r = e.currentTarget.getBoundingClientRect();
                  setOfferInfo({ key, index: i, x: r.left + r.width / 2, y: r.top });
                }}
                onPointerLeave={() => setOfferInfo(null)}
                onContextMenu={(e) => e.preventDefault()}
                onClick={() => {
                  if (swallowClick.current) {
                    swallowClick.current = false;
                    return;
                  }
                  if (!spent) setSelected(isSelected ? null : { kind: "offer", index: i, key });
                }}
              >
                <span
                  className={`card__class card__class--${u.archetype}${synergyGoal && !synergyGoal.done && synergyGoal.cls === u.archetype ? " card__class--goal" : ""}`}
                  title={
                    synergyGoal && !synergyGoal.done && synergyGoal.cls === u.archetype
                      ? `${ARCHETYPES[u.archetype].name} class: counts toward ${SYNERGIES[u.archetype].name}`
                      : `${ARCHETYPES[u.archetype].name} class`
                  }
                >
                  <ClassMark cls={u.archetype} />
                </span>
                <UnitPortrait unitKey={key} side="player" size={window.innerHeight < 700 ? 54 : compact ? 72 : 78} fill={0.62} merges={level - 1} frozen={isFrozen} />
                {level > 1 && <span className="card__lv">Lv{level}</span>}
                {/* What it costs. While the round's free card is waiting, only the gold bar's "1 free" says so. */}
                {purse && !taken && cardPrice(purse) > 0 && (
                  <span className="card__price">
                    {cardPrice(purse)}<Coin />
                  </span>
                )}
                <span className="card__name">{kawaiiName(key, u.name)}</span>
                <span className="card__cls" style={{ color: CLASS_LOOK[u.archetype].color }}>{ARCHETYPES[u.archetype].name}</span>
                {taken ? (
                  <span className="card__stats">taken</span>
                ) : (
                  <span className="card__stats">
                    <span className="stat stat--atk"><Icon name="sword" />{stats.atk}</span>
                    <span className="stat stat--hp"><Icon name="heart" />{stats.hp}</span>
                  </span>
                )}
                {/* Which of your units this card would level up. */}
                {!taken &&
                  (() => {
                    const target = mergeTargetFor(key);
                    if (!target) return null;
                    const lv = levelOf(target.merges);
                    // Merges stop at the cap, so a big card can bring more than fits.
                    const gain = Math.min(level, Math.max(1, rules.levelCap - lv));
                    return (
                      <span className="card__merge" title={`Merges into your ${target.name}: level ${lv} → ${lv + gain}`}>
                        ⬆ Lv{lv}{gain > 1 ? ` +${gain}` : ""}
                      </span>
                    );
                  })()}
                {/* Frozen: the card sealed in a block of ice (pointer-events none, so it still drags). */}
                {isFrozen && !taken && (
                  <span className="card__ice" aria-hidden="true">
                    <span className="card__ice-wave">
                      <span className="card__ice-block">
                        <IceCracks seed={cardKeyFor(i, card, isFrozen)} />
                      </span>
                    </span>
                    <span className="card__ice-crest" />
                  </span>
                )}
              </button>
              {!taken && (
                <button
                  className={`freeze-btn${isFrozen ? " freeze-btn--on" : ""}`}
                  onClick={() => toggleFreeze(i)}
                  aria-pressed={isFrozen}
                  aria-label={`${isFrozen ? "Unfreeze" : "Freeze"} ${u.name}`}
                  title={isFrozen ? "Frozen: kept for next round. Click to unfreeze" : "Freeze: keep this card for next round"}
                >
                  ❄
                </button>
              )}
              </div>
            );
          })
        ) : phase === "waiting" ? (
          // Where the offer cards were: your row is locked in, so the only
          // thing left to report is the other side.
          <div className="waiting" role="status">
            <span className="waiting__spinner" aria-hidden="true" />
            <span className="waiting__text">
              {oppLeft
                ? "Your opponent left the match."
                : oppPresent
                  ? "Row committed — waiting for your opponent to commit theirs…"
                  : "Opponent disconnected — waiting for them to come back…"}
            </span>
          </div>
        ) : (
          phase === "battle" || phase === "over" ? (
            // Hidden by the setting, but the row still reserves its height:
            // collapsing it would resize the board mid-battle, which the whole
            // layout is built to avoid.
            !battleLog ? null : (
            <ol className="feed" aria-live="polite">
              {feed.length === 0 && <li className="feed__line feed__line--idle">⚔ The rows close in…</li>}
              {feed.map((item, k) => (
                <li
                  key={item.id}
                  className={`feed__line feed__line--${item.tone}`}
                  style={{ opacity: 0.4 + 0.6 * ((k + 1) / feed.length) }}
                >
                  {item.parts.map((p, j) =>
                    typeof p === "string" ? (
                      <span key={j}>{p}</span>
                    ) : (
                      <span key={j} className={`feed__name feed__name--${p.side}`}>
                        {p.side === PLAYER ? "Your " : "Enemy "}
                        {p.text}
                      </span>
                    ),
                  )}
                </li>
              ))}
            </ol>
            )
          ) : (
            <p className="hand__empty">{choosingCommander ? "Choose a commander above." : phase === "augment" ? "Choose an upgrade above." : phase === "event" ? "Round event above." : ""}</p>
          )
        )}
      </div>}

      {/* The hint is a pop-up on the board while something is held
          (board-toast); this empty marker keeps the docked card's place. */}
      <p className="app__dock-mark" ref={hintRef} aria-hidden />
      </div>

      {/* A hovered offer card's unit: stats and its innate ability. */}
      {offerInfo && !drag && !selected && phase === "pick" && (
        <OfferInfo unitKey={offerInfo.key} level={cardLevel(offer[offerInfo.index] ?? "")} live={live.player} x={offerInfo.x} y={offerInfo.y} cap={levelCapOf(board)} />
      )}

      {/* What's making a hovered unit's numbers what they are. */}
      {info && !grab && !aiming && <UnitInfo unit={info.unit} live={live[info.unit.side]} x={info.x} y={info.y} toKnight={squireToGo(info.unit)} cap={levelCapOf(board)} />}

      {/* Picked up by a click or tap: its details, docked over the offer row
          and just above the hint (which carries the outcome warnings), so it
          never covers the board slots the next tap is aimed at. */}
      {selected && !drag && phase === "pick" && !pinned && (() => {
        const dock = dockFor();
        if (!dock) return null;
        if (selected.kind === "offer") return <OfferInfo unitKey={selected.key} level={cardLevel(offer[selected.index] ?? "")} live={live.player} dock={dock} />;
        const unit = board.slots.player[selected.lane]?.[selected.from];
        return unit && unit.id === selected.unitId ? <UnitInfo unit={unit} live={live[unit.side]} dock={dock} toKnight={squireToGo(unit)} cap={levelCapOf(board)} /> : null;
      })()}

      {/* Touch: the long-pressed (or tapped) unit or offer, until the next tap. */}
      {pinnedUnit && pinned && <UnitInfo unit={pinnedUnit} live={live[pinnedUnit.side]} x={pinned.x} y={pinned.y} pinned toKnight={squireToGo(pinnedUnit)} cap={levelCapOf(board)} />}
      {pinned?.kind === "offer" && phase === "pick" && (
        <OfferInfo unitKey={pinned.key} level={cardLevel(offer[pinned.index] ?? "")} live={live.player} x={pinned.x} y={pinned.y} cap={levelCapOf(board)} />
      )}

      {/* Ghost of the unit in hand, following the pointer. */}
      {ghostKey && ghostPos && ghostUnit && (
        // Offset to the lower right of the pointer (the CSS centres it on
        // left/top), so it never covers the slot and outcome label being aimed at.
        <div className="ghost" style={{ left: ghostPos.x + 44, top: ghostPos.y + 74 }}>
          <UnitPortrait unitKey={ghostKey} side="player" size={58} />
          <span className="ghost__name">{ghostUnit.name}</span>
          <span className="ghost__stats">⚔{ghostUnit.atk} ♥{ghostUnit.maxHp}</span>
        </div>
      )}
    </div>
  );
}
