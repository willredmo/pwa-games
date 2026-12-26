import { useEffect, useMemo, useRef, useState } from "react";
import { CHEST_PATH, FIRE_PATH, SKILL_PATH, STAT_PATH } from "./icons";
import { drawWorldMap } from "./render";
import { FOG, canTravel, champions, inVillage, leftIn, litFires, type GameState } from "./sim";
import { Icon, Sheet } from "./ui";
import { REGIONS, WORLD_H, WORLD_W, ZONES, homeOf, zoneAt, type Fire } from "./world";

// The island as explored so far, what is left to do, and travel between lit campfires.

/** The miniboss mark, as drawn on the map. */
const CROWN = "M2 20 1 5l6 6 5-9 5 9 6-6-1 15Z";

export const BOSSES = Object.values(REGIONS).map((r) => r.boss);

/** What the hero has done so far, for the map and the victory sheet. */
export function progress(s: GameState) {
  const all = champions(s);
  const bosses = BOSSES.filter((id) => s.kills[id]).length;
  return { bosses, bossesAll: BOSSES.length, minis: all.have - bosses, minisAll: all.all - BOSSES.length, chests: s.opened.length, chestsAll: s.world.chests.length };
}

/** Creatures a zone started with. */
export const zoneTotal = (s: GameState, zone: string) => s.world.camps.reduce((n, c) => n + (homeOf(c.type).name === zone ? c.count : 0), 0);

/** Zones with creatures that the hero has seen some of, or has beaten someone in; safest first. */
function knownZones(s: GameState) {
  const seen = new Set<string>();
  const cell = WORLD_W / FOG;
  s.seen.forEach((v, i) => v && seen.add(zoneAt(((i % FOG) + 0.5) * cell, (Math.floor(i / FOG) + 0.5) * cell).name));
  return ZONES.filter((z) => !z.safe)
    .map((z) => ({ zone: z, left: leftIn(s, z.name), all: zoneTotal(s, z.name) }))
    .filter((a) => seen.has(a.zone.name) || a.left < a.all)
    .sort((a, b) => a.zone.tier - b.zone.tier);
}
const CLEARABLE = ZONES.filter((z) => !z.safe).length;

export function WorldMap({ s, onTravel, onClose }: { s: GameState; onTravel: (f: Fire) => void; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState(0);
  const [pick, setPick] = useState<Fire | null>(null);
  const fires = litFires(s);
  const isHere = (f: Fire) => (f.id === "camp" ? inVillage(s) : Math.hypot(f.x - s.hero.x, f.y - s.hero.y) < 150);
  const zone = zoneAt(s.hero.x, s.hero.y);
  const p = progress(s);
  const free = canTravel(s);
  const areas = useMemo(() => knownZones(s), [s]);

  // Square, as wide as the sheet allows but short enough to leave Travel in view.
  useEffect(() => {
    const fit = () => setSize(Math.floor(Math.min(box.current!.clientWidth, window.innerHeight * 0.46)));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  // The game is paused under the sheet, so the map only changes with the pick.
  useEffect(() => {
    const c = canvas.current;
    if (!c || !size) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    c.width = c.height = Math.round(size * dpr);
    drawWorldMap(c.getContext("2d")!, s, size, dpr, pick ?? undefined);
  }, [s, size, pick]);

  const tap = (e: React.MouseEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * WORLD_W, y = ((e.clientY - r.top) / r.height) * WORLD_H;
    const far = (f: Fire) => Math.hypot(f.x - x, f.y - y);
    const near = [...fires].sort((a, b) => far(a) - far(b))[0];
    // Within a fingertip.
    if (near && far(near) < (26 / r.width) * WORLD_W) setPick(near);
  };

  return (
    <Sheet title="Map" onClose={onClose}>
      <div ref={box} className="map">
        <canvas ref={canvas} style={{ width: size, height: size }} role="img" aria-label={`Map of the island. You are in ${zone.name}.`} onClick={tap} />
      </div>
      <div className="legend" aria-hidden>
        <span><Icon d={FIRE_PATH} size={14} color="#f0701e" /> Campfire</span>
        <span><Icon d={CHEST_PATH} size={14} color="#c98a2c" /> Chest</span>
        <span><Icon d={SKILL_PATH.execute} size={14} color="#d8433a" /> Great boss</span>
        <span><Icon d={CROWN} size={14} color="#d9a010" /> Miniboss</span>
        <span><Icon d={STAT_PATH.lifesteal} size={14} color="#3fa5c8" /> Spirit</span>
        <span><i className="dot dot--foe" /> Creatures</span>
        <span><i className="dot dot--done" /> Beaten</span>
        <span><i className="wash" /> Area cleared</span>
      </div>

      <div className="go">
        <div className="go__to">
          <b>{pick ? pick.name : "Travel"}</b>
          <span className="muted">
            {!free ? "You can't travel in the middle of a fight." : !pick ? "Pick a lit campfire." : isHere(pick) ? "You are here." : pick.tier ? `Danger ${pick.tier}` : "Safe"}
          </span>
        </div>
        <button className="btn btn--sm btn--gold" disabled={!pick || !free || isHere(pick)} onClick={() => pick && onTravel(pick)}>Travel</button>
      </div>

      <dl className="progress">
        <div><dt>Great bosses</dt><dd>{p.bosses}/{p.bossesAll}</dd></div>
        <div><dt>Minibosses</dt><dd>{p.minis}/{p.minisAll}</dd></div>
        <div><dt>Chests</dt><dd>{p.chests}/{p.chestsAll}</dd></div>
      </dl>

      <h3>Areas cleared {areas.filter((a) => !a.left).length}/{CLEARABLE}</h3>
      <ul className="areas">
        {areas.map(({ zone: z, left, all }) => (
          <li key={z.name} className={left ? "area" : "area area--done"}>
            <span className="area__name">{z.name}{z === zone && <small> You are here</small>}</span>
            <span className="muted">{left ? `${left} of ${all} left` : "✓ Cleared"}</span>
            <span className="area__bar" aria-hidden><i style={{ transform: `scaleX(${1 - left / all})` }} /></span>
          </li>
        ))}
      </ul>
      <p className="note">Areas join the list once you've been near them.</p>

      <h3>Lit campfires</h3>
      <div className="fires">
        {fires.map((f) => (
          <button key={f.id} className={`fire ${pick?.id === f.id ? "fire--on" : ""}`} aria-pressed={pick?.id === f.id} onClick={() => setPick(f)}>
            <Icon d={FIRE_PATH} size={20} color="#f0701e" />
            <span className="fire__name">{f.name}</span>
            <span className="muted">{isHere(f) ? "You are here" : f.tier ? `Danger ${f.tier}` : "Safe"}</span>
          </button>
        ))}
      </div>
      <p className="note">Walk up to a campfire to light it. Then you can travel to it from anywhere.</p>
    </Sheet>
  );
}
