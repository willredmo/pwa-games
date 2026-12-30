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
import type { AttackEvent, BattleEvent, Board, Side, Unit } from "../../engine/types";
import type { AugmentState } from "../../game/augments";
import { getAugment } from "../../game/augments";
import { sfx } from "../../game/sound";
import { POSE_MS, prefersReducedMotion, type Pose } from "../../board/anim";
import { ARROW_MS, RELAY_HOP_MS, type FxKind, type FxLayer } from "../../board/fx";
import { cellCenter, type Cell } from "../../board/render";
import {
  ABILITY_HOLD_MS,
  ABILITY_MS,
  BIG_HIT,
  ENDURE_AUGMENTS,
  ENDURE_DELAY_MS,
  EXTRA_GAP_MS,
  EXTRA_STEP_MS,
  HIT_STOP_MS,
  OVERFLOW_TRAVEL_MS,
  REVEAL_MS,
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
  /** An effect travelling from one cell to another (beam, flame, shockwave). */
  fxBetween(b: Board, from: Cell, to: Cell, kind: FxKind): void;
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

/**
 * A support ability relayed by Beacons, made visible: an orb arcs from the
 * source to the first Beacon, bounces off it (squash ring, sparkles, its
 * "×1.5", a boing, the Beacon flaring) and flies on bigger, Beacon by Beacon,
 * to the unit it lands on. `hops` is source, Beacons (nearest first), target.
 * Each Beacon's label is the chain's total so far (Beacons add, up to
 * RELAY_CAP, as in combat's `supportTarget`): ×1.5, ×2, ×2.5.
 */
function relayHops(stage: PlaybackStage, later: Later, b: Board, hops: Cell[], start: number): void {
  let total = 1;
  hops.slice(1).forEach((to, k) => {
    const beacon = k + 1 < hops.length - 1 ? b.slots[to.side][to.lane][to.spot] : null;
    const size = Math.min(2, total);
    if (beacon) total = Math.min(RELAY_CAP, total + (beacon.traits?.relay ?? 150) / 100 - 1);
    const mult = total;
    later(start + k * RELAY_HOP_MS, () => {
      const canvas = stage.canvas();
      const a = canvas && cellCenter(canvas, b, hops[k]);
      const c = canvas && cellCenter(canvas, b, to);
      if (a && c) {
        stage.fx.add(
          { kind: "relay", x: a.x, y: a.y, size: a.size, side: hops[k].side, tx: c.x, ty: c.y, amount: size, ...(beacon ? { text: `×${ampText(mult)} ↑` } : {}) },
          performance.now(),
        );
      }
    });
    if (beacon) {
      later(start + (k + 1) * RELAY_HOP_MS, () => {
        sfx("relay");
        stage.setPose(beacon.id, "ability", POSE_MS.ability);
      });
    }
    // The orb grows at each Beacon (`size`, capped at 2× to stay readable).
  });
}
/** How long a relayed ability takes to arrive (before speed scaling, like `later`). */
const relayTime = (hops: Cell[]) => (hops.length - 1) * RELAY_HOP_MS;

/** The unit (and its cell) with this id on a board, if it's there. */
function unitAt(b: Board, id: string) {
  const cell = findUnitCell(b, id);
  return cell ? { cell, unit: b.slots[cell.side][cell.lane][cell.spot]! } : null;
}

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

  /** Both front units lunge at each other. */
  const windup = (f: Frame) => {
    for (const ev of f.events) {
      if (ev.type !== "attack") continue;
      // Cleave / thorns / last breath are side effects, not lunges.
      if (ev.tag === "cleave" || ev.tag === "thorns" || ev.tag === "last-breath" || ev.tag === "pierce" || ev.tag === "volley") continue;
      stage.setPose(ev.attacker, "attack", POSE_MS.attack);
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
    const apply = liveBoard(f);
    let n = 0;
    let last = 0;
    for (const ev of f.events) {
      if (ev.type === "attack" && (ev.opening ?? 0) > 0) {
        const src = unitAt(f.board, ev.attacker);
        if (!src) continue;
        stage.setPose(src.unit.id, "ability", POSE_MS.ability);
        stage.fxAt(f.board, src.cell, "charge-up");
        // Pulse the glow again so the wind-up reads across the whole beat.
        later(350, () => stage.fxAt(f.board, src.cell, "charge-up"));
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
        if (key === "knight" || ev.label) stage.fxAt(f.board, src.cell, "rally");
        // A living supporter acts it out (Rally, Barrier, Lifebond); a fallen one is mid-fall.
        if (src.unit.hp > 0 && (key === "herald" || key === "warden" || key === "acolyte")) stage.setPose(src.unit.id, "ability", POSE_MS.ability);
        stage.abilityLabel(f.board, src.cell, `${name} ${gain}${scope}${via}`);
      }
      // Allies receive one after another, so a Last rally can be followed.
      const at = 300 + n++ * 140;
      // A self-buff (Last light, an Acolyte giving its health away) has
      // nothing to travel: it lands at once. Others fly from the source.
      const self = ev.source === ev.unit;
      const travels = !self && (key === "guard" || key === "squire" || key === "herald" || key === "acolyte" || key === "warden" || key === "medic");
      // Source → each Beacon it passed (nearest first) → the unit it lands on.
      const hops = [src.cell, ...(ev.via ?? []).flatMap((id) => findUnitCell(f.board, id) ?? []), cell];
      const kind = key === "guard" || key === "acolyte" || key === "warden" ? "bodyguard" : "torch";
      const relayedHops = travels && hops.length > 2;
      if (relayedHops) relayHops(stage, later, f.board, hops, at);
      else if (travels) later(at, () => stage.fxBetween(f.board, src.cell, cell, kind));
      const lands = at + (relayedHops ? relayTime(hops) : travels ? 520 : 0);
      last = Math.max(last, lands);
      later(lands, () => {
        apply(ev);
        if (ev.hp > 0 || ev.shield) stage.fxAt(f.board, cell, "heal");
        if (ev.atk > 0) stage.fxAt(f.board, cell, "merge");
        stage.fxAt(f.board, cell, "stat-gain", { text: statText(ev.atk, ev.hp, ev.shield) });
      });
    }
    // Leave the last gain on screen long enough to read before moving on.
    return Math.max(0, last + 500 - ABILITY_MS);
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
    for (const ev of attacks) {
      if (ev.blocked && ev.blocked > 0) {
        blockedOn.set(ev.target, (blockedOn.get(ev.target) ?? 0) + ev.blocked);
        const at = findUnitCell(f.board, ev.target);
        if (at) stage.fxAt(f.board, at, "block");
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
    const mainKills = new Set(attacks.filter((e) => e.tag !== "dodge" && dying.has(e.target)).map((e) => e.target));
    for (const id of mainKills) {
      const u = unitAt(f.board, id)?.unit;
      if (u) stage.pushFeed("death", fallText(stage.nameOf(u)));
    }
    // Just after the impact, so the fall reads as its consequence.
    if (dying.size > 0) raw(() => sfx("death"), 90);
    for (const ev of attacks) {
      // Evasion: the target sidesteps — afterimages and "DODGE!", no slash,
      // number or flinch for a miss.
      if (ev.tag === "dodge") {
        const at = findUnitCell(f.board, ev.target);
        if (at) stage.fxAt(f.board, at, "dodge");
        stage.setPose(ev.target, "dodge", POSE_MS.dodge);
        abilityFired = true;
        continue;
      }
      if (ev.tag === "first-strike" || ev.tag === "charge") {
        const at = findUnitCell(f.board, ev.attacker);
        if (at) stage.fxAt(f.board, at, "first-strike");
      }
      dmg.set(ev.target, (dmg.get(ev.target) ?? 0) + ev.damage);
      biggest = Math.max(biggest, ev.damage);
      const from = findUnitCell(f.board, ev.attacker);
      const to = findUnitCell(f.board, ev.target);
      const canvas = stage.canvas();
      const a = canvas && from && cellCenter(canvas, f.board, from);
      const b = canvas && to && cellCenter(canvas, f.board, to);
      if (a && b) {
        stage.fx.add(
          { kind: "impact", x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, size: a.size },
          performance.now(),
        );
      }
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
      stage.fxAt(f.board, at, "rebirth");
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
    for (const [id, amount] of dmg) {
      const cell = findUnitCell(f.board, id);
      const lethal = dying.has(id);
      if (cell) {
        stage.fxAt(f.board, cell, "slash");
        stage.fxAt(f.board, cell, "damage", { amount, lethal, blocked: blockedOn.get(id), healed: healedOn.get(id) });
        if (lethal) stage.fxAt(f.board, cell, "death");
      }
      if (lethal) bountyPop(f.board, attacks.filter((e) => e.target === id && e.tag !== "dodge" && e.damage > 0).pop()?.attacker);
      stage.setPose(id, lethal ? "dying" : "hit", lethal ? POSE_MS.dying : POSE_MS.hit);
    }
    // Side hits (Overflow, Thorns, Riposte, Last breath) play one after
    // another once the main blows have registered, so each target's damage is
    // readable on its own: the Overflow shockwave only sets off after the
    // first target's number is up, and its damage lands when it arrives.
    let t = EXTRA_GAP_MS;
    for (const ev of extras) {
      const src = unitAt(f.board, ev.attacker);
      const cell = findUnitCell(f.board, ev.target);
      if (!src || !cell) continue;
      const lethal = dying.has(ev.target);
      const overflow = ev.tag === "cleave" && src.unit.key === "berserker";
      const riposte = ev.tag === "thorns" && src.unit.key === "skirmisher" && (src.unit.traits?.riposte ?? 0) > 0;
      const retaliate = ev.tag === "thorns" && (src.unit.traits?.reflect ?? 0) > 0;
      const volley = ev.tag === "volley";
      if (overflow || riposte || retaliate || volley) abilityFired = true;
      const start = t;
      const lands = overflow ? start + OVERFLOW_TRAVEL_MS : volley ? start + ARROW_MS : start;
      later(start, () => {
        if (overflow) {
          // The shockwave carries on from the unit it just killed.
          const first = attacks.find((a) => a.attacker === ev.attacker)?.target;
          const from = (first && findUnitCell(f.board, first)) || src.cell;
          stage.fxBetween(f.board, from, cell, "overflow");
          stage.abilityLabel(f.board, src.cell, `Overflow ${ev.damage} carries on`);
        } else if (riposte) stage.abilityLabel(f.board, src.cell, `Riposte ${ev.damage} dmg`);
        else if (retaliate) {
          stage.setPose(ev.attacker, "ability", POSE_MS.ability);
          stage.abilityLabel(f.board, src.cell, `Retaliate ${ev.damage} dmg`);
        }
        else if (ev.tag === "pierce") stage.abilityLabel(f.board, src.cell, `Impale ${ev.damage}`);
        else if (volley) {
          // The Archer draws and looses over its own front unit.
          stage.setPose(ev.attacker, "ability", POSE_MS.ability);
          stage.fxBetween(f.board, src.cell, cell, "arrow");
          stage.abilityLabel(f.board, src.cell, `Volley ${ev.damage}`);
        }
      });
      later(lands, () => {
        apply(ev);
        const target = f.board.slots[cell.side][cell.lane][cell.spot];
        if (target) {
          const how = ev.tag === "cleave" ? " carries on into " : ev.tag === "thorns" ? " strikes back at " : ev.tag === "pierce" ? " impales " : ev.tag === "volley" ? " shoots " : " lands a parting blow on ";
          stage.pushFeed("hit", [stage.nameOf(src.unit), how, stage.nameOf(target), ` for ${ev.damage}`]);
          if (lethal && !mainKills.has(ev.target)) stage.pushFeed("death", fallText(stage.nameOf(target)));
        }
        if (volley) sfx("hit");
        if (ev.tag === "pierce" || volley) stage.fxAt(f.board, cell, volley ? "impact" : "slash");
        else {
          const kind = ev.tag as "cleave" | "thorns" | "last-breath";
          stage.fxAt(f.board, kind === "last-breath" ? src.cell : cell, kind);
        }
        if (!dmg.has(ev.target) || overflow) stage.setPose(ev.target, lethal ? "dying" : "hit", lethal ? POSE_MS.dying : POSE_MS.hit);
        if (ev.blocked) stage.fxAt(f.board, cell, "block");
        stage.fxAt(f.board, cell, "damage", { amount: ev.damage, lethal, blocked: ev.blocked });
        if (lethal) stage.fxAt(f.board, cell, "death");
        if (lethal && !mainKills.has(ev.target) && ev.damage > 0) bountyPop(f.board, ev.attacker);
        if (overflow && !prefersReducedMotion()) stage.fx.shake(0.35, performance.now());
        if (ev.endured) rebirth(ev);
      });
      t = lands + EXTRA_STEP_MS;
    }
    let healAt = extras.length > 0 ? t : 160;
    for (const ev of f.events) {
      if (ev.type !== "heal") continue;
      const cell = findUnitCell(f.board, ev.unit);
      if (!cell) continue;
      // A Mend relayed by Beacons travels there first, bouncing off each.
      const healer = ev.source ? findUnitCell(f.board, ev.source) : null;
      if (healer && ev.via?.length) {
        const hops = [healer, ...ev.via.flatMap((id) => findUnitCell(f.board, id) ?? []), cell];
        relayHops(stage, later, f.board, hops, healAt);
        healAt += relayTime(hops);
      }
      // Already shown under this unit's damage number: just apply it.
      if (healedOn.has(ev.unit) && !ev.source) {
        later(healAt, () => apply(ev));
        continue;
      }
      later(healAt, () => {
        apply(ev);
        stage.fxAt(f.board, cell, "heal", { amount: ev.amount });
        // A Medic's Mend: name it on the feed (lifesteal heals carry no source).
        const healer = ev.source ? unitAt(f.board, ev.source)?.unit : undefined;
        const target = f.board.slots[cell.side][cell.lane][cell.spot];
        if (healer && target) {
          if (healer.hp > 0) stage.setPose(healer.id, "ability", POSE_MS.ability);
          stage.fxAt(f.board, findUnitCell(f.board, healer.id) ?? cell, "rally");
          for (const id of ev.via ?? []) {
            const at = findUnitCell(f.board, id);
            if (at) stage.fxAt(f.board, at, "merge");
          }
          const via = ev.via?.length ? ` (Beacon ×${ampText(ev.amp ?? 1)})` : "";
          stage.pushFeed("ability", [stage.nameOf(healer), " mends ", stage.nameOf(target), ` +${ev.amount}♥${via}${ev.cut ? ` (🥀 −${ev.cut})` : ""}`]);
        }
      });
      healAt += 120;
    }
    /** Hold the beat until the last side hit or heal has been on screen a moment. */
    const sequenceHold = Math.max(0, Math.max(t, healAt) + 350 - f.duration);
    const total = [...dmg.values()].reduce((x, y) => x + y, 0);
    if (!prefersReducedMotion() && total > 0) {
      const intensity = Math.min(0.7, 0.1 + total / 60 + (dying.size > 0 ? 0.2 : 0));
      stage.fx.shake(intensity, performance.now());
    }
    const big = biggest >= BIG_HIT || dying.size > 0;
    const stop = big && !prefersReducedMotion() ? HIT_STOP_MS : 0;
    return Math.max(stop + (abilityFired ? ABILITY_HOLD_MS : 0), sequenceHold);
  };

  // Frames are chained rather than all scheduled up front at absolute
  // offsets, so the speed (`stage.scaled`) is re-read at every beat — changing it
  // mid-battle takes effect on the next frame instead of replaying the round.
  const step = () => {
    if (i >= frames.length) return finish(timers);
    const frame = frames[i++];
    stage.showBoard(frame.board);
    let wait = stage.scaled(frame.duration);
    if (frame.kind === "windup") windup(frame);
    else if (frame.kind === "clash") wait += stage.scaled(clash(frame));
    else if (frame.kind === "ability") wait += stage.scaled(ability(frame));
    timer = window.setTimeout(step, wait);
  };

  timer = window.setTimeout(step, stage.scaled(REVEAL_MS));
  return () => {
    clearTimeout(timer);
    fxTimers.forEach(clearTimeout);
  };
}
