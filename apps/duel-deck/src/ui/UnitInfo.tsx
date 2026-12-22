import type { Unit, UnitTraits } from "../engine/types";
import { displayName, kawaiiName } from "../game/kawaii";
import { ARCHETYPES, MAX_LEVEL, SYNERGIES, UNITS, innateTraits, isMastered, levelOf } from "../engine/units";
import { getAugment } from "../game/augments";
import { UnitPortrait } from "./UnitPortrait";

// Hover card for a unit on the board: its numbers now, its numbers before any
// augment, and one line per augment saying exactly what that augment is doing
// to *this* unit this round. Reads `unit.auraDetails`, which applyAugments
// rebuilds with the stats, so the card can't disagree with the board.

/** The unit drawn large at the top of the hover and long-press cards (the user asked, 2026-12-21). */
const PORTRAIT_PX = 104;

/** Plain-language keyword text. Values mirror engine/combat.ts. */
function describeTraits(t: UnitTraits): string[] {
  const out: string[] = [];
  if (t.firstStrike) out.push("its first swing each round lands first");
  if (t.cleave)
    out.push(
      t.cleaveFull
        ? "all its overkill hits the next enemy"
        : `half its overkill (max ${t.cleaveCap ?? 3}) hits the next enemy`,
    );
  if (t.cleave && t.cleaveChain) out.push("an enemy its overkill kills passes the rest on");
  if (t.dodges) out.push(`${t.dodges === 1 ? "dodges the first attack each round" : `dodges the first ${t.dodges} attacks each round`}, and the first Retaliate`);
  if (t.riposte) out.push(`strikes back for ${t.riposte} when it dodges`);
  if (t.openingBonus)
    out.push(`+${t.openingBonus} damage on its first attack ${t.chargeEach ? "against each new enemy" : "each round"}`);
  if (t.deathBuff) {
    const b = t.deathBuff;
    const what = [b.atk ? `+${b.atk}⚔` : "", b.hp ? `+${b.hp}♥` : ""].filter(Boolean).join(" ");
    out.push(`on death: ${b.target === "allies" ? "all allies" : "the unit behind"} gain ${what}`);
  }
  if (t.growOnSurvive) {
    const g = t.growOnSurvive;
    const what = [g.atk ? `${g.atk}⚔` : "", g.hp ? `${g.hp}♥` : ""].filter(Boolean).join(" ");
    out.push(`+${what} permanently each round it survives`);
  }
  if (t.thorns) out.push(`reflects ${t.thorns} damage when hit`);
  if (t.reflect)
    out.push(`when hit, deals ${t.reflect}% of the blow back to the attacker (a 10-damage hit sends ${Math.floor((10 * t.reflect) / 100)} back)`);
  if (t.lifesteal) out.push(`heals ${Math.round(t.lifesteal * 100)}% of damage dealt`);
  if (t.feint) out.push(`+${t.feint}⚔ for the round each time it dodges a blow`);
  if (t.breaker) out.push(`its blows ignore ${t.breaker} armour and do double damage to shields`);
  if (t.damageReduction) out.push(`takes ${t.damageReduction} less damage per hit`);
  if (t.minArmour && !t.damageReduction) out.push(`takes ${t.minArmour} less damage per hit (Unbreakable)`);
  if (t.executioner) out.push(`+${t.executioner} damage vs targets below half health`);
  if (t.lastBreath) out.push("parting blow of 2 if it's your first to fall");
  if (t.pierce)
    out.push(`each blow it lands also hits the ${DEPTH[t.pierceDeeper ?? 0] ?? `${1 + (t.pierceDeeper ?? 0)} units`} behind the front for ${t.pierce}`);
  if (t.volley)
    out.push(`each exchange, from ${t.volleyAny ? "anywhere behind the front" : "second in line"}, shoots the enemy front for ${t.volley === 100 ? "its attack" : `${t.volley}% of its attack`}${t.volleySplash ? `, and the unit behind it for ${t.volleySplash}% of that` : ""}`);
  if (t.mend)
    out.push(
      `heals the unit in front of it ${t.mend}♥ after each exchange (${3 + (t.mendMore ?? 0)} times a round)${t.mendAtk ? `, each time +${t.mendAtk}⚔` : ""}; leading the row, heals itself`,
    );
  if (t.rally) out.push(`start of round: the unit in front of it gets +${t.rally}⚔${t.rallyHp ? ` +${t.rallyHp}♥` : ""}; leading the row, it does`);
  if (t.barrier)
    out.push(
      `start of round: the unit in front of it gets a ${t.barrier}-damage shield${t.barrierReach ? ` (and the ${t.barrierReach === 1 ? "unit" : `${t.barrierReach} units`} ahead of that)` : ""}${t.barrierSelf ? ", and so does the Warden" : "; leading the row, the Warden does"}`,
    );
  if (t.relay) {
    const x = String(Math.round(t.relay) / 100);
    out.push(
      `does nothing on its own; a Rally, Mend, Barrier or Lifebond from the unit directly behind it bounces on to the unit in front of it at ×${x}, and Beacons in a row each add their boost (up to ×3 in all)`,
    );
  }
  if (t.shield) out.push(`shield: the first ${t.shield} damage it takes this round is absorbed`);
  if (t.lifebond)
    out.push(`start of round: gives half its health to the unit in front of it${t.lifebond > 1 ? ` (x${t.lifebond})` : ""}${t.lifebondAtk ? `, plus +${t.lifebondAtk}⚔` : ""}; leading the row, keeps it and gains a shield that size`);
  if (t.wound) out.push(`units it damages heal ${t.wound}% less this round`);
  if (t.endure) out.push("survives the first blow each round that would kill it, on 1♥");
  if (t.barrierSelf && !t.barrier) out.push("shields itself with its Barrier too");
  // Upgrades that only add to an ability (the ability's own line covers them
  // when both come from the same source, as in the totals).
  if (t.pierceDeeper && !t.pierce) out.push(`its Impale reaches ${t.pierceDeeper === 1 ? "one unit" : `${t.pierceDeeper} units`} deeper`);
  if (t.mendMore && !t.mend) out.push(`mends ${t.mendMore} more time${t.mendMore === 1 ? "" : "s"} a round`);
  if (t.mendAtk && !t.mend) out.push(`each Mend also gives +${t.mendAtk}⚔ for the round`);
  if (t.rallyHp && !t.rally) out.push(`its Rally also gives +${t.rallyHp}♥`);
  if (t.lifebondAtk && !t.lifebond) out.push(`its Lifebond also gives +${t.lifebondAtk}⚔`);
  if (t.barrierReach && !t.barrier) out.push(`its Barrier also covers ${t.barrierReach === 1 ? "the unit" : `${t.barrierReach} units`} ahead`);
  return out;
}

const DEPTH = ["unit", "two units", "three units", "four units"];

const signed = (n: number, glyph: string) => (n ? `${n > 0 ? "+" : ""}${n}${glyph}` : "");

/**
 * Where a docked card goes (a click-selection, where it must stay clear of the
 * board the player is about to tap): centred on `x`, its bottom edge `bottom`
 * px above the window's, and never taller than `maxHeight` (the room under
 * the board, where the two share a column; Game's `dockFor`).
 */
export interface Dock {
  x: number;
  bottom: number;
  maxWidth: number;
  maxHeight: number;
}

const dockedStyle = (d: Dock) =>
  ({
    left: d.x,
    top: "auto",
    bottom: d.bottom,
    transform: "translateX(-50%)",
    maxWidth: `min(${Math.round(d.maxWidth)}px, calc(100vw - 16px))`,
    maxHeight: Math.round(d.maxHeight),
  }) as const;

/** An aura's icon: the upgrade's, or a synergy/Drill label's leading emoji. */
function detailIcon(d: { id: string; label?: string }): string {
  const defs = d.id.split("+").map(getAugment).filter((a) => !!a);
  return defs.length ? defs.map((a) => a!.icon).join("") : (d.label?.split(" ")[0] ?? "");
}

export function UnitInfo({
  unit,
  x = 0,
  y = 0,
  pinned = false,
  dock,
  toKnight, cap = MAX_LEVEL }: {
  unit: Unit;
  x?: number;
  y?: number;
  pinned?: boolean;
  /** Picked up: docked clear of the board, and compact (`dockFor` in Game). */
  dock?: Dock;
  /** Merges this Squire still needs to be knighted (null/undefined if not a Squire). */
  toKnight?: number | null;
  /** The match's level cap (a match setting). */
  cap?: number;
}) {
  // Grown by merges: what the ability does for *this* unit right now.
  const innateRaw = innateTraits(unit.key, unit.merges, cap);
  const innate = Object.keys(innateRaw).length > 0 ? innateRaw : undefined;
  const details = unit.auraDetails ?? [];
  // Keep the card on screen: right of the pointer, else left of it, else (a
  // narrow window) centred on it and clamped to the edges. CARD_W is the
  // card's max-width (15rem) plus a little.
  const CARD_W = 250;
  const vw = window.innerWidth;
  const hoverLeft =
    x + 14 + CARD_W <= vw - 8 ? x + 14 : x - 14 - CARD_W >= 8 ? x - 14 - CARD_W : Math.max(8, Math.min(vw - CARD_W - 8, x - CARD_W / 2));
  // Pinned (touch): a finger covers whatever is under it and a phone is too
  // narrow to sit beside it, so centre the card and open it away from the
  // finger, on whichever side of the screen has more room.
  const above = y > window.innerHeight / 2;
  if (dock) return <UnitInfoCompact unit={unit} dock={dock} toKnight={toKnight} cap={cap} />;
  const style = pinned
    ? {
        left: "50%",
        top: above ? y - 28 : y + 28,
        transform: `translate(-50%, ${above ? "-100%" : "0"})`,
      }
    : {
        left: hoverLeft,
        // Opens away from the bottom edge, like a pinned card: with its portrait
        // the card is too tall to hang below a unit in the lower half.
        top: above ? Math.max(8, y - 14) : y + 14,
        transform: above ? "translateY(-100%)" : undefined,
      };
  return (
    <div className={`unit-info${pinned ? " unit-info--pinned" : ""}`} style={style} role="tooltip">
      <div className={`unit-info__portrait unit-info__portrait--${unit.side}`}>
        <UnitPortrait unitKey={unit.key} side={unit.side} size={PORTRAIT_PX} merges={unit.merges} />
      </div>
      <div className="unit-info__head">
        <strong>
          {unit.side === "enemy" ? "Enemy " : ""}
          {displayName(unit)}
        </strong>
        <span className="unit-info__stats">
          <span className="stat stat--atk">⚔{unit.atk}</span>
          <span className="stat stat--hp">♥{unit.maxHp}</span>
        </span>
      </div>
      <div className="unit-info__base">
        Level {levelOf(unit.merges)}
        {levelOf(unit.merges) === cap ? " (max)" : ""} · Base ⚔{unit.baseAtk} ♥{unit.baseMaxHp}
        {UNITS[unit.key] && ` · ${ARCHETYPES[UNITS[unit.key].archetype].icon} ${ARCHETYPES[UNITS[unit.key].archetype].name}`}
      </div>
      {UNITS[unit.key]?.mastery && (
        <div className={`unit-info__mastery${isMastered(unit.merges, cap) ? " unit-info__mastery--on" : ""}`}>
          ★ {isMastered(unit.merges, cap) ? "Mastery" : `At level ${cap}`}: {UNITS[unit.key].mastery}
        </div>
      )}
      {toKnight != null && toKnight > 0 && (
        <div className="unit-info__knight">
          ⚜ {toKnight} more merge{toKnight === 1 ? "" : "s"} to Knight (level {levelOf(unit.merges + toKnight)})
        </div>
      )}
      {innate && (
        <div className="unit-info__line">
          <span className="unit-info__src">
            ✦ {UNITS[unit.key]?.ability?.name ?? unit.name} (innate)
          </span>
          <span className="unit-info__fx">{describeTraits(innate).join("; ")}</span>
        </div>
      )}
      {/* Abilities with no combat traits (the Trade units' gold) still say
          what they do (feedback yospkxrj: a Tax collector's card showed none). */}
      {!innate && UNITS[unit.key]?.ability && (
        <div className="unit-info__line">
          <span className="unit-info__src">✦ {UNITS[unit.key].ability!.name} (innate)</span>
          <span className="unit-info__fx">{UNITS[unit.key].ability!.text}</span>
        </div>
      )}
      {details.map((d, i) => {
        // Grants (Last stand) carry their source ids joined with "+".
        // Gold economy training ("train") has no upgrade of its own.
        const names = d.id.split("+").map((id) => {
          const a = getAugment(id);
          return a ? `${a.icon} ${a.name}` : id === "train" ? "🏋️ Training" : null;
        }).filter((n) => !!n);
        const label = d.label ?? (names.length ? names.join(", ") : "Bonus");
        const fx = [signed(d.atk, "⚔"), signed(d.hp, "♥"), ...(d.traits ? describeTraits(d.traits) : [])]
          .filter(Boolean)
          .join(" · ");
        return (
          <div className="unit-info__line" key={`${d.id}-${i}`}>
            <span className="unit-info__src">{label}</span>
            <span className="unit-info__fx">{fx}</span>
          </div>
        );
      })}
      {details.length === 0 && !innate && !UNITS[unit.key]?.ability && <div className="unit-info__none">No upgrades affecting it.</div>}
    </div>
  );
}

/**
 * A picked-up unit's card: just enough to recognise it while the next tap
 * goes to the board (name, numbers, level, class, ability, the upgrades on
 * it as icons). Hover or long-press still opens the full card. Short so it
 * fits under the board on any screen; `dock.maxHeight` is the hard limit.
 */
function UnitInfoCompact({ unit, dock, toKnight, cap }: { unit: Unit; dock: Dock; toKnight?: number | null; cap: number }) {
  const st = UNITS[unit.key];
  const level = levelOf(unit.merges);
  const icons = (unit.auraDetails ?? []).map(detailIcon).filter(Boolean).join(" ");
  return (
    <div className="unit-info unit-info--docked" style={dockedStyle(dock)} role="tooltip">
      <div className="unit-info__head">
        <strong>{displayName(unit)}</strong>
        <span className="unit-info__stats">
          <span className="stat stat--atk">⚔{unit.atk}</span>
          <span className="stat stat--hp">♥{unit.maxHp}</span>
        </span>
      </div>
      <div className="unit-info__base">
        {level === cap ? "★ MAX" : level > cap ? `★ Lv${level}` : `Lv${level}`}
        {st && ` · ${ARCHETYPES[st.archetype].icon} ${ARCHETYPES[st.archetype].name}`}
        {st?.ability && ` · ✦ ${st.ability.name}`}
        {toKnight != null && toKnight > 0 && ` · ⚜ ${toKnight} to Knight`}
      </div>
      {st?.ability && <div className="unit-info__ability-text">{st.ability.text}</div>}
      {icons && <div className="unit-info__icons">{icons}</div>}
    </div>
  );
}

/**
 * Hover card for an offer: the unit's printed stats, role and innate ability,
 * so its ability is visible before it's picked. Sits above the card, centred.
 */
export function OfferInfo({
  unitKey,
  x = 0,
  y = 0,
  dock,
  cap = MAX_LEVEL,
  grown,
}: {
  unitKey: string;
  x?: number;
  y?: number;
  /** Picked up: docked clear of the board, and compact. */
  dock?: Dock;
  /** The match's level cap, for the Mastery line. */
  cap?: number;
  /**
   * The card comes at a level (a daily challenge's): show its stats and
   * level rather than the type's printed level-1 numbers.
   */
  grown?: Unit;
}) {
  const u = UNITS[unitKey];
  if (!u) return null;
  const atk = grown?.baseAtk ?? u.atk;
  const hp = grown?.baseMaxHp ?? u.maxHp;
  const lv = grown && grown.merges > 0 ? <span className="stat"> Lv{levelOf(grown.merges)}</span> : null;
  if (dock) {
    return (
      <div className="unit-info unit-info--docked" style={dockedStyle(dock)} role="tooltip">
        <div className="unit-info__head">
          <strong>{kawaiiName(unitKey, u.name)}</strong>
          <span className="unit-info__stats">
            <span className="stat stat--atk">⚔{atk}</span>
            <span className="stat stat--hp">♥{hp}</span>
            {lv}
          </span>
        </div>
        <div className="unit-info__base">
          {ARCHETYPES[u.archetype].icon} {ARCHETYPES[u.archetype].name}
          {u.ability && ` · ✦ ${u.ability.name}: ${u.ability.text}`}
        </div>
      </div>
    );
  }
  const half = 136; // half the card's width, to keep it on screen
  const left = Math.min(Math.max(x, half + 8), window.innerWidth - half - 8);
  return (
    <div
      className="unit-info unit-info--offer"
      style={{ left, top: y - 10, transform: "translate(-50%, -100%)" }}
      role="tooltip"
    >
      <div className="unit-info__portrait unit-info__portrait--player">
        <UnitPortrait unitKey={unitKey} side="player" size={PORTRAIT_PX} merges={grown?.merges ?? 0} />
      </div>
      <div className="unit-info__head">
        <strong>{kawaiiName(unitKey, u.name)}</strong>
        <span className="unit-info__stats">
          <span className="stat stat--atk">⚔{atk}</span>
          <span className="stat stat--hp">♥{hp}</span>
          {lv}
        </span>
      </div>
      <div className="unit-info__base">{u.role}</div>
      <div className="unit-info__class">
        {ARCHETYPES[u.archetype].icon} {ARCHETYPES[u.archetype].name} class · 5 of this class on your row get{" "}
        <strong>
          {SYNERGIES[u.archetype].icon} {SYNERGIES[u.archetype].name}
        </strong>
        : {SYNERGIES[u.archetype].text}
      </div>
      {u.ability && (
        <div className="unit-info__ability">
          <div className="unit-info__ability-head">
            <span className="unit-info__ability-name">✦ {u.ability.name}</span>
            <span className="unit-info__ability-trigger">{u.ability.trigger}</span>
          </div>
          <div className="unit-info__ability-text">{u.ability.text}</div>
          {u.ability.scaling && <div className="unit-info__ability-scaling">↑ {u.ability.scaling}</div>}
          {u.mastery && (
            <div className="unit-info__ability-scaling">
              ★ Level {cap} (max): {u.mastery}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
