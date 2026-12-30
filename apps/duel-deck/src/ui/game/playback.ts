// Battle playback: the round's beats (ui/game/frames.ts) played one after
// another on the board, with every effect, pose, label and sound in step.
// Game owns the stage it plays on (the canvas, the fx layer, the shown board)
// and what happens at the end of the round; this owns the beats in between.
//
// Frames are chained, one timeout per beat, rather than scheduled up front, so
// a speed change mid-battle applies from the next beat (`stage.scaled` reads
// the current speed). Everything is cleared by the returned teardown.

import type { InkPuddle } from "../../board/ink";
import { cloneBoard, findUnitCell, levelCapOf } from "../../engine/board";
import { isMastered } from "../../engine/units";
import { bountyGold } from "../../game/economy";
import { RELAY_CAP } from "../../engine/combat";
import type { Archetype, AttackEvent, BattleEvent, Board, BuffEvent, Side, Unit } from "../../engine/types";
import type { AugmentState } from "../../game/augments";
import { getAugment } from "../../game/augments";
import { sfx } from "../../game/sound";
import { POSE_MS, prefersReducedMotion, type Pose } from "../../board/anim";
import { CLASS_LOOK } from "../../board/class-marks";
import type { FxKind, FxLayer } from "../../board/fx";
import { RELAY_HOP, type InkFxName, type InkFxOpts, type MoveName } from "../../board/inkfx";
import { cuteSide } from "../../board/looks";
import { unitBox, type Cell } from "../../board/render";
import {
  ABILITY_HOLD_MS,
  BIG_HIT,
  ENDURE_AUGMENTS,
  ENDURE_DELAY_MS,
  EXTRA_GAP_MS,
  EXTRA_STEP_MS,
  HIT_STOP_MS,
  KILL_FREEZE_MS,
  OVERFLOW_TRAVEL_MS,
  REVEAL_MS,
  WINDUP_MS,
  ampText,
  applyEvent,
  fallText,
  statText,
  type Frame,
} from "./frames";

/** A piece of a battle-feed line: plain text, or a unit name coloured by its side. */
export type FeedPart = string | { text: string; side: Side };
export type FeedTone = "hit" | "death" | "ability" | "dodge";

/** What an effect at a cell can carry (a number, a label, a folded-in block or heal). */
export interface FxExtra {
  amount?: number;
  lethal?: boolean;
  text?: string;
  blocked?: number;
  healed?: number;
  ux?: number;
  uy?: number;
  ink?: InkPuddle;
  after?: number;
  chip?: boolean;
}

/** Schedule `fn` `ms` from now, at battle speed. */
type Later = (ms: number, fn: () => void) => void;

/** Everything playback draws through, provided by Game. */
export interface PlaybackStage {
  /** A duration at the current battle speed (halved under reduced motion). */
  scaled(ms: number): number;
  /** Show this board: a beat's, or one with a delayed change applied. */
  showBoard(b: Board): void;
  setPose(id: string, pose: Pose, ms: number): void;
  /** An effect at a board cell. */
  fxAt(b: Board, cell: Cell, kind: FxKind, extra?: FxExtra): void;
  /** A brush-drawn animation between these cells (board/inkfx.ts). */
  ink(b: Board, name: InkFxName, cells: Cell[], o?: InkFxOpts): void;
  /** A move of the unit's own (a dash, a leap); `pace` stretches it, `n` is its old spot for "leap". */
  move(b: Board, id: string, name: MoveName, cells: Cell[], pace?: number, n?: number): void;
  /** Where a side's gold goes, and where its upgrades come from (canvas px). */
  purse(side: Side): { x: number; y: number };
  upgradesAt(side: Side): { x: number; y: number };
  auraIcon(id: string): string;
  /** Name an ability over the unit that used it (and on the feed). */
  abilityLabel(b: Board, cell: Cell, name: string): void;
  pushFeed(tone: FeedTone, parts: FeedPart[]): void;
  nameOf(u: Unit): FeedPart;
  /** A side's upgrades, to name the one behind an Endure. */
  augmentsOf(side: Side): AugmentState;
  fx: FxLayer;
  canvas(): HTMLCanvasElement | null;
  /** Gold is in play: Bounty hunters' kills pop their gold. */
  gold?: boolean;
}

/** For the round's end: `after` is the one wait that leads on (it replaces the beat timer), `later` an effect. */
export interface PlaybackTimers {
  after(fn: () => void, ms: number): void;
  later: Later;
}

/** Seconds of an effect as playback's milliseconds. */
const MS = 1000;
/** When each gift reaches the unit it's for (ms into its effect). */
const LANDS = { bodyguard: 420, torch: 420, "last-rally": 200, rally: 440, barrier: 440, lifebond: 430, stimulant: 410, mend: 420, wisps: 480, feint: 340 };

/**
 * A support ability relayed by Beacons: its number flies from the source to the first Beacon, comes out
 * bigger, and so on to the unit it lands on. `hops` is source, Beacons (nearest first), target; `at(mult)`
 * writes the number for the chain's total so far (Beacons add, up to RELAY_CAP, as in combat's
 * `supportTarget`), and `final` is what lands. Returns how long it takes to arrive.
 */
function relayHops(stage: PlaybackStage, later: Later, b: Board, hops: Cell[], start: number, at: (mult: number) => string, final: string): number {
  const texts = [at(1)];
  let total = 1;
  hops.slice(1, -1).forEach((to, k) => {
    const beacon = b.slots[to.side][to.lane][to.spot];
    total = Math.min(RELAY_CAP, total + (beacon?.traits?.relay ?? 150) / 100 - 1);
    texts.push(at(total));
    later(start + (k + 1) * RELAY_HOP * MS, () => {
      sfx("relay");
      if (beacon) stage.setPose(beacon.id, "ability", POSE_MS.ability);
    });
  });
  texts[texts.length - 1] = final;
  later(start, () => stage.ink(b, "relay", hops, { texts }));
  return (hops.length - 1) * RELAY_HOP * MS;
}

/** The unit (and its cell) with this id on a board, if it's there. */
function unitAt(b: Board, id: string) {
  const cell = findUnitCell(b, id);
  return cell ? { cell, unit: b.slots[cell.side][cell.lane][cell.spot]! } : null;
}

/** The animation for a gift, by the ability it comes from ("pale": an Acolyte's own health leaving it). */
function giftOf(ev: BuffEvent, key: string): keyof typeof LANDS | "pale" | null {
  switch (ev.label) {
    case "Feint": return "feint";
    case "Last light": return "wisps";
    case "Stimulant": return "stimulant";
    case "Rally": return "rally";
    case "Barrier":
    case "Aegis": return "barrier";
    case "Lifebond": return ev.hp < 0 ? "pale" : ev.source === ev.unit ? "barrier" : "lifebond";
  }
  return ev.label ? null : key === "guard" ? "bodyguard" : key === "squire" ? "torch" : key === "knight" ? "last-rally" : null;
}

/** Upgrade icons flying in at the start, at most, for each side. */
const MAX_FLYING = 6;
/** When the next unit lands at the front (the "leap" move). */
const LEAP_MS = 340;

/**
 * Play `frames` on `stage`, then hand over to `finish` for the round's end.
 * Returns the teardown, which stops playback wherever it is.
 */
export function playBattle(frames: Frame[], stage: PlaybackStage, finish: (t: PlaybackTimers) => void): () => void {
  let timer = 0;
  let i = 0;
  /** Delayed fx (extra-hit numbers, heals) — cleared if playback is torn down. */
  const fxTimers: number[] = [];
  const later: Later = (ms, fn) => {
    fxTimers.push(window.setTimeout(fn, stage.scaled(ms)));
  };
  /** Not at battle speed: the death sound just after the blow. */
  const raw = (fn: () => void, ms: number) => {
    fxTimers.push(window.setTimeout(fn, ms));
  };
  /** Kills each Bounty hunter has been paid for this round (its pay stops at a cap). */
  const bountyKills = new Map<string, number>();
  /** A kill by a Bounty hunter: "+1🪙" over it, as settleTrade will pay. */
  const bountyPop = (b: Board, killer: string | undefined) => {
    if (!stage.gold || !killer) return;
    const at = unitAt(b, killer);
    if (!at || at.unit.key !== "bounty") return;
    const k = (bountyKills.get(killer) ?? 0) + 1;
    bountyKills.set(killer, k);
    const m = at.unit.merges;
    const mastered = isMastered(m, levelCapOf(b));
    const boost = stage.augmentsOf(at.cell.side).active.includes("dead-or-alive");
    const g = bountyGold(m, k, mastered, boost) - bountyGold(m, k - 1, mastered, boost);
    if (g <= 0) return;
    later(260, () => {
      stage.ink(b, "coins", [at.cell], { point: stage.purse(at.cell.side) });
      stage.fxAt(b, at.cell, "stat-gain", { text: `+${g}🪙` });
      sfx("coin");
    });
    // Once its swing is done, it catches the coin (its ability move).
    later(POSE_MS.attack, () => stage.setPose(killer, "ability", POSE_MS.ability));
  };
  const timers: PlaybackTimers = {
    after: (fn, ms) => {
      timer = window.setTimeout(fn, ms);
    },
    later,
  };

  /** Counts blows, so no two slashes look the same, and takes turns between versions the user picked two of. */
  let blows = 0;
  let retaliates = 0;
  let volleys = 0;

  /**
   * As the board opens up: a class bonus washes along its row, each upgrade at work flies to a unit it
   * helps, Sabotage lands on the front. The numbers are already in. Returns the extra wait for them (ms).
   */
  const reveal = (b: Board): number => {
    let extra = 0;
    for (const side of ["player", "enemy"] as Side[]) {
      const at: { cell: Cell; unit: Unit }[] = [];
      b.slots[side].forEach((lane, l) => lane.forEach((unit, spot) => unit && at.push({ cell: { side, lane: l, spot }, unit })));
      if (at.length === 0) continue;
      const syn = at[0].unit.auras.find((a) => a.startsWith("syn-"))?.slice(4) as Archetype | undefined;
      if (syn) {
        stage.ink(b, "class-wash", at.map((a) => a.cell), { colour: CLASS_LOOK[syn].color });
        extra = Math.max(extra, 250);
      }
      // One icon per upgrade first, then a second unit for those that help several: a few, not a swarm.
      const flying: { cell: Cell; icon: string }[] = [];
      const seen = new Map<string, number>();
      for (const round of [0, 1]) {
        for (const { cell, unit } of at) {
          const id = unit.auras.find((a) => getAugment(a) && a !== "sabotage" && (seen.get(a) ?? 0) === round && !(round && flying.some((f) => f.cell === cell)));
          if (!id || flying.length >= MAX_FLYING) continue;
          seen.set(id, round + 1);
          flying.push({ cell, icon: stage.auraIcon(id) });
        }
      }
      if (flying.length > 0) {
        later(syn ? 260 : 80, () => stage.ink(b, "upgrades", flying.map((f) => f.cell), { texts: flying.map((f) => f.icon), point: stage.upgradesAt(side) }));
        extra = Math.max(extra, 350);
      }
      const hurt = at.find((a) => a.unit.auras.includes("sabotage"));
      if (hurt) {
        const cut = hurt.unit.auraDetails?.find((d) => d.id === "sabotage")?.atk ?? 0;
        later(120, () => stage.ink(b, "sabotage", [hurt.cell], { texts: [statText(cut, 0)] }));
        extra = Math.max(extra, 450);
      }
    }
    return extra;
  };

  /** Whoever is now at the front leaps there from its row. */
  const stepUp = (was: Board, b: Board) => {
    for (const side of ["player", "enemy"] as Side[]) {
      b.slots[side].forEach((lane, l) => {
        const front = lane[0];
        const from = front ? findUnitCell(was, front.id)?.spot ?? 0 : 0;
        if (!front || from <= 0) return;
        const cell: Cell = { side, lane: l, spot: 0 };
        stage.move(b, front.id, "leap", [cell], 1, from);
        later(LEAP_MS, () => {
          stage.ink(b, "land", [cell]);
          if (!prefersReducedMotion()) stage.fx.shake(0.18, performance.now());
        });
      });
    }
  };

  /** Both front units lunge at each other. */
  const windup = (f: Frame) => {
    for (const ev of f.events) {
      if (ev.type !== "attack") continue;
      // Cleave / thorns / last breath are side effects, not lunges.
      if (ev.tag === "cleave" || ev.tag === "thorns" || ev.tag === "last-breath" || ev.tag === "pierce" || ev.tag === "volley") continue;
      stage.setPose(ev.attacker, "attack", POSE_MS.attack);
      const a = findUnitCell(f.board, ev.attacker);
      const t = findUnitCell(f.board, ev.target);
      if (!a || !t) continue;
      const quick = f.duration / WINDUP_MS;
      if ((ev.opening ?? 0) > 0) {
        stage.move(f.board, ev.attacker, "dash", [a, t], quick);
        stage.ink(f.board, "charge", [a, t]);
      }
      // First strike: the slower one can only wait for the blow.
      if (ev.tag === "first-strike") stage.move(f.board, ev.target, "grey", [t]);
    }
  };

  /**
   * A working copy of the beat's board that its delayed changes (a cleave
   * landing, a buff arriving) are applied to as they happen, so each unit's
   * health and attack change exactly when its number appears. A late timer
   * from a beat that has already moved on is ignored — the next beat's board
   * is authoritative.
   */
  const liveBoard = (f: Frame) => {
    const shown = cloneBoard(f.board);
    const beat = i;
    return (ev: BattleEvent) => {
      applyEvent(shown, ev);
      if (i === beat) stage.showBoard(cloneBoard(shown));
    };
  };

  /**
   * An ability beat, with the numbers it applies: Charge winding up, or a
   * fallen unit's death buff travelling to whoever receives it. Returns the
   * extra hold (ms) needed for every gain to land.
   */
  const ability = (f: Frame): number => {
    /** Fallen units whose ability has been named this beat. */
    const named = new Set<string>();
    const rallied = new Set<string>();
    const apply = liveBoard(f);
    let n = 0;
    let last = 0;
    for (const ev of f.events) {
      if (ev.type === "attack" && (ev.opening ?? 0) > 0) {
        const src = unitAt(f.board, ev.attacker);
        if (!src) continue;
        // It leans back until the beat ends, then runs (`windup`).
        later(Math.max(0, f.duration - 300), () => stage.move(f.board, ev.attacker, "lean", [src.cell]));
        stage.abilityLabel(f.board, src.cell, `Charge +${ev.opening} dmg`);
        continue;
      }
      if (ev.type !== "buff") continue;
      const cell = findUnitCell(f.board, ev.unit);
      const src = unitAt(f.board, ev.source);
      if (!cell || !src) continue;
      const key = src.unit.key;
      if (!named.has(ev.source)) {
        named.add(ev.source);
        const gain = statText(ev.atk, ev.hp, ev.shield);
        const name = ev.label ?? (key === "guard" ? "Bodyguard" : key === "squire" ? "Pass the torch" : "Last rally");
        const scope = !ev.label && key === "knight" ? " all" : "";
        const via = ev.via?.length ? ` · Beacon ×${ampText(ev.amp ?? 1)}` : "";
        // A living supporter acts it out (Rally, Barrier, Lifebond); a fallen one is mid-fall.
        if (src.unit.hp > 0 && (key === "herald" || key === "warden" || key === "acolyte")) stage.setPose(src.unit.id, "ability", POSE_MS.ability);
        stage.abilityLabel(f.board, src.cell, `${name} ${gain}${scope}${via}`);
      }
      // Allies receive one after another, so each gift can be followed.
      const at = 80 + n++ * 140;
      const hops = [src.cell, ...(ev.via ?? []).flatMap((id) => findUnitCell(f.board, id) ?? []), cell];
      const self = ev.source === ev.unit;
      let lands = at;
      if (!self && hops.length > 2) {
        const amp = ev.amp ?? 1;
        const share = (v: number, m: number) => Math.round((v / amp) * m);
        lands += relayHops(stage, later, f.board, hops, at, (m) => statText(share(ev.atk, m), share(ev.hp, m), share(ev.shield ?? 0, m)), statText(ev.atk, ev.hp, ev.shield));
      } else {
        const name = giftOf(ev, key);
        if (name === "pale") stage.move(f.board, ev.unit, "pale", [cell]);
        else if (name) {
          lands += LANDS[name];
          // Last rally plays once, over everyone.
          const cells =
            name === "last-rally" ? [src.cell, ...f.events.flatMap((e) => (e.type === "buff" && e.source === ev.source ? findUnitCell(f.board, e.unit) ?? [] : []))]
            : name === "feint" || name === "wisps" ? [cell]
            : [src.cell, cell];
          if (name !== "last-rally" || !rallied.has(ev.source)) later(at, () => stage.ink(f.board, name, cells));
          rallied.add(ev.source);
          if (name === "feint") later(at, () => stage.move(f.board, ev.unit, "coil", [cell]));
        }
      }
      last = Math.max(last, lands);
      later(lands, () => {
        apply(ev);
        stage.fxAt(f.board, cell, "stat-gain", { text: statText(ev.atk, ev.hp, ev.shield) });
      });
    }
    // Leave the last gain on screen long enough to read before moving on.
    return Math.max(0, last + 480 - f.duration);
  };

  /** The blows land: impact, slashes, numbers, hit/death poses, shake. Returns extra hold (ms). */
  const clash = (f: Frame): number => {
    const all = f.events.filter((e): e is AttackEvent => e.type === "attack");
    const isExtra = (e: AttackEvent) =>
      e.tag === "cleave" || e.tag === "thorns" || e.tag === "last-breath" || e.tag === "pierce" || e.tag === "volley";
    const attacks = all.filter((e) => !isExtra(e));
    /** An in-swing ability fired, so hold the beat long enough to read it. */
    let abilityFired = false;
    const extras = all.filter(isExtra);
    const dying = new Set(f.events.flatMap((e) => (e.type === "death" ? [e.unit] : [])));
    const dmg = new Map<string, number>();
    let biggest = 0;
    // Health comes off as the blows land — before any ability beat that follows.
    const apply = liveBoard(f);
    for (const ev of attacks) apply(ev);
    // A main blow's block glints now; its amount rides on the damage number
    // below (a side hit's goes with its own number when it lands).
    const blockedOn = new Map<string, number>();
    /** Whose block was armour alone (its chip flies off the number), not a shield. */
    const armoured = new Set<string>();
    /** What stopped part of a blow: a shield's plates, or armour (cracked, against a breaker). */
    const guardFx = (ev: AttackEvent, at: Cell | null) => {
      const from = unitAt(f.board, ev.attacker)?.unit;
      const target = at && f.board.slots[at.side][at.lane][at.spot];
      if (!at || !target) return;
      if (ev.shieldLeft !== undefined) stage.ink(f.board, "soak", [at]);
      const t = target.traits;
      if ((from?.traits?.breaker ?? 0) > 0 && ((t?.damageReduction ?? 0) > 0 || (t?.minArmour ?? 0) > 0 || (target.shieldLeft ?? t?.shield ?? 0) > 0)) stage.ink(f.board, "plate", [at]);
    };
    /** Blocked by armour alone: not a shield, nor a blow it endured. */
    const byArmour = (ev: AttackEvent) => (ev.blocked ?? 0) > 0 && ev.shieldLeft === undefined && !ev.endured;
    for (const ev of attacks) {
      if (ev.tag === "dodge") continue;
      guardFx(ev, findUnitCell(f.board, ev.target));
      if (ev.blocked && ev.blocked > 0 && !ev.endured) {
        blockedOn.set(ev.target, (blockedOn.get(ev.target) ?? 0) + ev.blocked);
        if (byArmour(ev)) armoured.add(ev.target);
        else armoured.delete(ev.target);
      }
    }
    // Lifesteal on a unit that was also hit this beat: one number, not two.
    const healedOn = new Map<string, number>();
    for (const ev of attacks) {
      const a = unitAt(f.board, ev.attacker)?.unit;
      const d = unitAt(f.board, ev.target)?.unit;
      if (a && d) {
        if (ev.tag === "dodge") stage.pushFeed("dodge", [stage.nameOf(d), " dodges ", stage.nameOf(a)]);
        else stage.pushFeed("hit", [stage.nameOf(a), " hits ", stage.nameOf(d), ` for ${ev.damage}`]);
      }
    }
    // One sound per beat, not per event: both fronts swing at once, and
    // four overlapping clangs read as noise rather than as a bigger hit.
    // The loudest thing that happened picks the sound.
    const landed = attacks.filter((e) => e.tag !== "dodge");
    if (landed.length > 0) {
      const top = Math.max(...landed.map((e) => e.damage));
      sfx(top >= BIG_HIT ? "big-hit" : "hit", Math.min(1, top / (BIG_HIT * 2)));
    } else if (attacks.some((e) => e.tag === "dodge")) {
      sfx("dodge");
    }
    if (all.some((e) => (e.blocked ?? 0) > 0)) sfx("block");
    // Deaths from the main blows now; a side hit's victim is announced when
    // that hit lands, after its own line.
    /** Health left as the blows land, in order: a unit falls to the one that empties it, not to one it endured. */
    const left = new Map<string, number>();
    const takes = (ev: AttackEvent): boolean => {
      const was = left.get(ev.target) ?? unitAt(f.board, ev.target)?.unit.hp ?? 0;
      left.set(ev.target, was - ev.damage);
      return was > 0 && was - ev.damage <= 0 && dying.has(ev.target);
    };
    const mainKills = new Set(attacks.filter((e) => takes(e)).map((e) => e.target));
    for (const id of mainKills) {
      const u = unitAt(f.board, id)?.unit;
      if (u) stage.pushFeed("death", fallText(stage.nameOf(u)));
    }
    // Just after the impact, so the fall reads as its consequence.
    const freeze = mainKills.size > 0 && !prefersReducedMotion() ? KILL_FREEZE_MS : 0;
    if (dying.size > 0) raw(() => sfx("death"), 90 + stage.scaled(freeze));
    for (const ev of attacks) {
      // Evasion: the target is gone in a puff of ink; no slash, number or flinch for a miss.
      if (ev.tag === "dodge") {
        const at = findUnitCell(f.board, ev.target);
        if (at) {
          stage.ink(f.board, "smoke", [at], { texts: ["Dodge!"] });
          stage.move(f.board, ev.target, "gone", [at]);
        }
        abilityFired = true;
        continue;
      }
      dmg.set(ev.target, (dmg.get(ev.target) ?? 0) + ev.damage);
      biggest = Math.max(biggest, ev.damage);
      // Impale: one line through everyone it hits, as the blow lands.
      const through = extras.filter((e) => e.tag === "pierce" && e.attacker === ev.attacker).map((e) => e.target);
      const line = [ev.attacker, ev.target, ...through].flatMap((id) => findUnitCell(f.board, id) ?? []);
      if (through.length > 0 && line.length > 2) stage.ink(f.board, "impale", line);
    }
    /**
     * Endure: a killing blow left the unit on 1 health. Without a beat of its
     * own it just looked like a unit that didn't die (feedback 2026-10-30:
     * "make sure Phoenix is working").
     */
    const rebirth = (ev: AttackEvent) => {
      const at = findUnitCell(f.board, ev.target);
      const u = at && f.board.slots[at.side][at.lane][at.spot];
      if (!at || !u) return;
      const aug = stage.augmentsOf(u.side);
      const source = ENDURE_AUGMENTS.find((id) => aug.active.includes(id));
      const name = source ? getAugment(source)?.name : undefined;
      stage.setPose(ev.target, "melt", POSE_MS.melt);
      stage.ink(f.board, "undying", [at]);
      stage.abilityLabel(f.board, at, `${name ?? "Endure"}: survives on 1♥`);
    };
    const endured = attacks.filter((e) => e.endured);
    if (endured.length > 0) {
      abilityFired = true;
      later(ENDURE_DELAY_MS, () => endured.forEach(rebirth));
    }
    for (const ev of f.events) {
      if (ev.type === "heal" && !ev.source && dmg.has(ev.unit) && !dying.has(ev.unit)) {
        healedOn.set(ev.unit, (healedOn.get(ev.unit) ?? 0) + ev.amount);
      }
    }
    const fallen = [...mainKills].flatMap((id) => findUnitCell(f.board, id) ?? []);
    if (fallen.length > 0) stage.ink(f.board, "dark", fallen);
    for (const [id, amount] of dmg) {
      const cell = findUnitCell(f.board, id);
      const lethal = mainKills.has(id);
      if (cell) {
        const executed = attacks.some((e) => e.target === id && e.tag === "executioner");
        // Hearts, not cuts, on a Kawaii unit.
        if (cuteSide(cell.side)) stage.fxAt(f.board, cell, "slash");
        else stage.ink(f.board, executed ? "cross" : lethal ? "kill" : amount >= BIG_HIT ? "big" : "hit", [cell], { seed: 1 + (blows++ % 7) });
        stage.fxAt(f.board, cell, "damage", { amount, lethal, blocked: blockedOn.get(id), healed: healedOn.get(id), chip: armoured.has(id) });
      }
      if (lethal) bountyPop(f.board, attacks.filter((e) => e.target === id && e.tag !== "dodge" && e.damage > 0).pop()?.attacker);
      if (!lethal) {
        stage.setPose(id, "hit", POSE_MS.hit);
        continue;
      }
      // The killing blow holds it a moment, white and thrown back, then it falls.
      const fall = () => {
        if (cell) stage.fxAt(f.board, cell, "death");
        stage.setPose(id, "dying", POSE_MS.dying);
      };
      if (freeze > 0 && cell) {
        stage.setPose(id, "hit", KILL_FREEZE_MS + 40);
        stage.move(f.board, id, "struck", [cell]);
        later(freeze, fall);
      } else fall();
    }
    // Side hits (Overflow, Thorns, Riposte, Last breath) play one after
    // another once the main blows have registered, so each target's damage is
    // readable on its own: the Overflow shockwave only sets off after the
    // first target's number is up, and its damage lands when it arrives.
    let t = EXTRA_GAP_MS;
    const rains = new Map<string, number>();
    let pierced = 0;
    /** The unit this attacker's main blow hit, for a blow that carries on from it. */
    const firstHit = (id: string) => {
      const first = attacks.find((a) => a.attacker === id)?.target;
      return first ? findUnitCell(f.board, first) : null;
    };
    for (const ev of extras) {
      const src = unitAt(f.board, ev.attacker);
      const cell = findUnitCell(f.board, ev.target);
      if (!src || !cell) continue;
      const lethal = takes(ev);
      const overflow = ev.tag === "cleave" && src.unit.key === "berserker";
      const riposte = ev.tag === "thorns" && src.unit.key === "skirmisher" && (src.unit.traits?.riposte ?? 0) > 0;
      const retaliate = ev.tag === "thorns" && (src.unit.traits?.reflect ?? 0) > 0;
      const volley = ev.tag === "volley";
      if (overflow || riposte || retaliate || volley) abilityFired = true;
      // Rain of arrows falls on both at once; an Impale's blows land with the line, beside the main one.
      const rain = volley && (src.unit.traits?.volleySplash ?? 0) > 0;
      const rained = rain ? rains.get(ev.attacker) : undefined;
      const pierce = ev.tag === "pierce";
      const lofted = volley && !rain && volleys++ % 2 === 0;
      const start = rained ?? (pierce ? 60 + 90 * pierced++ : t);
      if (rain) rains.set(ev.attacker, start);
      const travel = overflow ? OVERFLOW_TRAVEL_MS : rain ? 360 : lofted ? 400 : volley ? 160 : ev.tag === "last-breath" ? 250 : riposte ? 210 : retaliate ? 200 : ev.tag === "cleave" ? 100 : 0;
      const lands = start + travel;
      later(start, () => {
        if (overflow) {
          // The axe carries on from the unit it just killed.
          stage.ink(f.board, "overflow", [firstHit(ev.attacker) ?? src.cell, cell]);
          stage.abilityLabel(f.board, src.cell, ev.damage > 0 ? `Overflow ${ev.damage}` : "Overflow blocked");
        } else if (ev.tag === "cleave") stage.ink(f.board, "cleave", [firstHit(ev.attacker) ?? src.cell, cell]);
        else if (ev.tag === "last-breath") {
          const canvas = stage.canvas();
          const box = canvas && unitBox(canvas, f.board, src.cell);
          const mastered = isMastered(src.unit.merges, levelCapOf(f.board));
          if (box) stage.ink(f.board, "ghost", [src.cell, cell], { ghost: { key: src.unit.key, side: src.cell.side, mastered, box } });
        } else if (riposte) {
          // Gone, a stab from behind its attacker, and home.
          stage.setPose(ev.attacker, "attack", 440);
          stage.move(f.board, ev.attacker, "behind", [src.cell, cell]);
          stage.ink(f.board, "smoke", [src.cell]);
          later(480, () => stage.ink(f.board, "smoke", [src.cell]));
          stage.abilityLabel(f.board, src.cell, ev.damage > 0 ? `Riposte ${ev.damage} dmg` : "Riposte blocked");
        }
        else if (retaliate) {
          stage.setPose(ev.attacker, "ability", POSE_MS.ability);
          stage.ink(f.board, retaliates++ % 2 ? "retaliate-b" : "retaliate-a", [src.cell, cell]);
          stage.abilityLabel(f.board, src.cell, ev.damage > 0 ? `Retaliate ${ev.damage} dmg` : "Retaliate blocked");
        }
        else if (ev.tag === "pierce") stage.abilityLabel(f.board, src.cell, ev.damage > 0 ? `Impale ${ev.damage}` : "Impale blocked");
        else if (volley && rained === undefined) {
          // The Archer draws and looses over its own front unit.
          stage.setPose(ev.attacker, "ability", POSE_MS.ability);
          const second = rain ? extras.find((e) => e !== ev && e.attacker === ev.attacker && e.tag === "volley") : undefined;
          const behind = second && findUnitCell(f.board, second.target);
          stage.ink(f.board, rain ? "rain" : lofted ? "volley-b" : "volley-c", [src.cell, cell, ...(behind ? [behind] : [])]);
          stage.abilityLabel(f.board, src.cell, `Volley ${ev.damage}`);
        }
      });
      later(lands, () => {
        apply(ev);
        const target = f.board.slots[cell.side][cell.lane][cell.spot];
        if (target) {
          const how = ev.tag === "cleave" ? " carries on into " : ev.tag === "thorns" ? " strikes back at " : ev.tag === "pierce" ? " impales " : ev.tag === "volley" ? " shoots " : " lands a parting blow on ";
          stage.pushFeed("hit", [stage.nameOf(src.unit), how, stage.nameOf(target), ` for ${ev.damage}`]);
          if (lethal) stage.pushFeed("death", fallText(stage.nameOf(target)));
        }
        if (volley) sfx("hit");
        if (ev.tag === "thorns" && !riposte && !retaliate) stage.fxAt(f.board, cell, "thorns");
        else if (cuteSide(cell.side)) stage.fxAt(f.board, cell, "slash");
        else if (lethal || pierce || volley) stage.ink(f.board, lethal ? "kill" : "hit", [cell], { seed: 1 + (blows++ % 7) });
        if (lethal || !dmg.has(ev.target) || overflow) stage.setPose(ev.target, lethal ? "dying" : "hit", lethal ? POSE_MS.dying : POSE_MS.hit);
        guardFx(ev, cell);
        stage.fxAt(f.board, cell, "damage", { amount: ev.damage, lethal, blocked: ev.endured ? undefined : ev.blocked, chip: byArmour(ev) });
        if (lethal) stage.fxAt(f.board, cell, "death");
        if (lethal && ev.damage > 0) bountyPop(f.board, ev.attacker);
        if (overflow && !prefersReducedMotion()) stage.fx.shake(0.35, performance.now());
        if (ev.endured) rebirth(ev);
      });
      t = pierce ? Math.max(t, lands + EXTRA_STEP_MS) : lands + EXTRA_STEP_MS;
    }
    let healAt = extras.length > 0 ? t : 160;
    let healEnd = 0;
    for (const ev of f.events) {
      if (ev.type !== "heal") continue;
      const cell = findUnitCell(f.board, ev.unit);
      if (!cell) continue;
      // A Mend relayed by Beacons travels there first, bouncing off each.
      const healer = ev.source ? findUnitCell(f.board, ev.source) : null;
      let lands = healAt;
      const giver = healer && f.board.slots[healer.side][healer.lane][healer.spot];
      if (giver && giver.hp > 0) later(healAt, () => stage.setPose(giver.id, "ability", POSE_MS.ability));
      if (healer && ev.via?.length) {
        const hops = [healer, ...ev.via.flatMap((id) => findUnitCell(f.board, id) ?? []), cell];
        const amp = ev.amp ?? 1;
        lands += relayHops(stage, later, f.board, hops, healAt, (m) => statText(0, Math.max(1, Math.round((ev.amount / amp) * m))), statText(0, ev.amount));
      } else if (healer) {
        later(healAt, () => stage.ink(f.board, "mend", [healer, cell], { cut: ev.cut }));
        lands += LANDS.mend;
      } else {
        // Lifesteal: the life runs back from whoever it hit.
        const hit = [...attacks, ...extras].find((a) => a.attacker === ev.unit && a.damage > 0)?.target;
        const from = hit && findUnitCell(f.board, hit);
        if (from) {
          later(healAt, () => stage.ink(f.board, "steal", [from, cell]));
          lands += 200;
        }
      }
      // Already shown under this unit's damage number: just apply it.
      if (healedOn.has(ev.unit) && !ev.source) {
        later(lands, () => apply(ev));
        continue;
      }
      later(lands, () => {
        apply(ev);
        stage.fxAt(f.board, cell, "heal", { amount: ev.amount });
        // A Medic's Mend: name it on the feed (lifesteal heals carry no source).
        const healer = ev.source ? unitAt(f.board, ev.source)?.unit : undefined;
        const target = f.board.slots[cell.side][cell.lane][cell.spot];
        if (healer && target) {
          const via = ev.via?.length ? ` (Beacon ×${ampText(ev.amp ?? 1)})` : "";
          stage.pushFeed("ability", [stage.nameOf(healer), " mends ", stage.nameOf(target), ` +${ev.amount}♥${via}${ev.cut ? ` (🥀 −${ev.cut})` : ""}`]);
        }
      });
      healEnd = Math.max(healEnd, lands);
      healAt += 120;
    }
    /** Hold the beat until the last side hit or heal has been on screen a moment (nothing to wait for: move on). */
    const sequenceHold = t > EXTRA_GAP_MS || healEnd > 0 ? Math.max(0, Math.max(t, healEnd) + 350 - f.duration) : 0;
    const total = [...dmg.values()].reduce((x, y) => x + y, 0);
    if (!prefersReducedMotion() && total > 0) {
      const intensity = Math.min(0.7, 0.1 + total / 60 + (dying.size > 0 ? 0.2 : 0));
      stage.fx.shake(intensity, performance.now());
    }
    const big = biggest >= BIG_HIT || dying.size > 0;
    const stop = big && !prefersReducedMotion() ? HIT_STOP_MS : 0;
    return freeze + Math.max(stop + (abilityFired ? ABILITY_HOLD_MS : 0), sequenceHold);
  };

  // Frames are chained rather than all scheduled up front at absolute
  // offsets, so the speed (`stage.scaled`) is re-read at every beat — changing it
  // mid-battle takes effect on the next frame instead of replaying the round.
  const step = () => {
    if (i >= frames.length) return finish(timers);
    const frame = frames[i++];
    stage.showBoard(frame.board);
    let wait = stage.scaled(frame.duration);
    if (frame.kind === "settle" && i > 1) stepUp(frames[i - 2].board, frame.board);
    if (frame.kind === "windup") windup(frame);
    else if (frame.kind === "clash") wait += stage.scaled(clash(frame));
    else if (frame.kind === "ability") wait += stage.scaled(ability(frame));
    timer = window.setTimeout(step, wait);
  };

  const opened = frames.length > 0 ? reveal(frames[0].board) : 0;
  timer = window.setTimeout(step, stage.scaled(REVEAL_MS + opened));
  return () => {
    clearTimeout(timer);
    fxTimers.forEach(clearTimeout);
  };
}
