import { useEffect, useReducer, useRef, useState } from "react";
import { BASE, DEADLY, ENEMIES, GEAR, LEVEL_BONUS, REVENGE, SKILLS, SLOTS, SPIRIT_LOSS, SPIRIT_TIME, STATS, armsOf, gear, grantText, isBig, itemLevel, levelOf, rankOf, short, taper, tradeText, type StatInfo } from "./data";
import { Bag } from "./Bag";
import { BAG_PATH, CHART_PATH, MAP_PATH, SKILL_PATH, STAR_PATH, STAT_PATH } from "./icons";
import { heroDps, leftIn, maxHp, newState, pointsLeft, rank, respawn, skillState, slotOpen, threat, toSave, travel, update, wakeSpot, wornList, type GameState } from "./sim";
import { Icon, Sheet } from "./ui";
import { Prompt, SkillSheet } from "./Skills";
import { render, viewFor, type Stick, type View } from "./render";
import { totalKills, writeSave, type Save, type Settings } from "./storage";
import { WorldMap, progress, zoneTotal } from "./WorldMap";
import { REGIONS, regionAt, regionTypes, zoneAt, zoneTypes, type RegionId, type Zone } from "./world";

const buzz = (ms: number | number[], on: boolean) => {
  if (on && typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(ms);
};

interface Banner {
  id: number;
  title: string;
  sub?: string;
  /** While it shows, only something at least as important replaces it. */
  rank: number;
}
const BANNER_TIME = 2600;

/** Do this zone's ordinary creatures outclass the hero? Its bosses have their own warnings. */
function tooStrong(s: GameState, zone: Zone): boolean {
  const all = zoneTypes(zone.name).map((id) => ENEMIES[id]);
  const plain = all.filter((e) => !isBig(e));
  return (plain.length ? plain : all).some((e) => threat(s, e) > DEADLY);
}

/** Regions the hero has set foot in. The meadow round the camp doesn't count as one. */
function regionsSeen(s: GameState): Set<RegionId> {
  const ids = Object.values(REGIONS).map((r) => r.id).filter((id) => regionTypes(id).some((t) => s.kills[t] && !zoneTypes("Meadow").includes(t)));
  const at = zoneAt(s.hero.x, s.hero.y);
  return new Set(at.tier > 1 ? [...ids, at.region] : ids);
}

export function Game({ save, settings, onSettings, onQuit }: { save: Save | null; settings: Settings; onSettings: (s: Settings) => void; onQuit: () => void }) {
  // Built once: newState also builds the world, so it must not run per render.
  const [initial] = useState(() => newState(save));
  const stateRef = useRef<GameState>(initial);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stickRef = useRef<Stick & { id: number | null }>({ active: false, ox: 0, oy: 0, x: 0, y: 0, id: null });
  const keys = useRef(new Set<string>());
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const [panel, setPanel] = useState<null | "stats" | "hero" | "skills" | "prompt" | "map" | "menu" | "won">(null);
  /** Level at which the skill prompt was put off; it asks again at the next. */
  const [later, setLater] = useState(0);
  const panelRef = useRef(panel);
  panelRef.current = panel;
  const [banner, setBanner] = useState<Banner | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const s = stateRef.current;
  // Dev only: inspect/drive the state from the console.
  if (import.meta.env.DEV) (window as unknown as { __tb: GameState }).__tb = s;

  const bannerSeq = useRef(0);
  const showBanner = (title: string, sub?: string, rank = 0) => {
    const id = ++bannerSeq.current;
    setBanner((b) => (b && b.rank > rank ? b : { id, title, sub, rank }));
    window.setTimeout(() => setBanner((b) => (b?.id === id ? null : b)), BANNER_TIME);
  };

  // Loop, input, saving.
  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    let w = 0, h = 0, dpr = 1;
    let view: View | null = null;
    let raf = 0;
    let last = performance.now();
    let hudTimer = 0;
    let lastX = stateRef.current.hero.x, lastY = stateRef.current.hero.y;
    let zone = zoneAt(stateRef.current.hero.x, stateRef.current.hero.y);
    /** Seconds spent past the border: walking along one mustn't announce both sides over and over. */
    let crossed = 0;
    const regions = regionsSeen(stateRef.current);
    let level = levelOf(stateRef.current.kills).level;
    /** Seconds until the victory sheet, so the last boss can finish falling. */
    let wonIn = 0;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    };
    resize();
    window.addEventListener("resize", resize);

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = stateRef.current;
      const stick = stickRef.current;
      let ix = 0, iy = 0;
      if (stick.active) {
        const dx = stick.x - stick.ox, dy = stick.y - stick.oy;
        const d = Math.hypot(dx, dy);
        if (d > 6) {
          const m = Math.min(1, d / 62);
          ix = (dx / d) * m;
          iy = (dy / d) * m;
        }
      }
      const k = keys.current;
      const kx = (k.has("ArrowRight") || k.has("d") ? 1 : 0) - (k.has("ArrowLeft") || k.has("a") ? 1 : 0);
      const ky = (k.has("ArrowDown") || k.has("s") ? 1 : 0) - (k.has("ArrowUp") || k.has("w") ? 1 : 0);
      if (kx || ky) {
        const d = Math.hypot(kx, ky);
        ix = kx / d;
        iy = ky / d;
      }
      // Any open sheet pauses the game.
      if (!panelRef.current) update(st, dt, { x: ix, y: iy });

      const ev = st.events;
      st.events = {};
      const hap = settingsRef.current.haptics;
      if (ev.levelUp) buzz([20, 30, 50], hap);
      if (ev.loot || ev.chest) buzz([30, 50, 60], hap);
      if (ev.fireLit) buzz([15, 40, 15], hap);
      if (ev.dodged) buzz(12, hap);
      if (ev.hurt) buzz(8, hap);
      if (ev.died) rerender();
      if (ev.lastDown) wonIn = 1.8;

      // Several things can happen at once: only the most important gets the banner.
      const got = ev.chest ?? ev.loot;
      if (ev.bossDown) {
        const n = ev.bossDown.left;
        showBanner(`${ev.bossDown.name} falls!`, n ? `${n} great ${n === 1 ? "boss" : "bosses"} left.` : "The last of the great bosses.", 5);
      } else if (got) {
        const g = gear(got.id)!;
        const sub = !got.first ? "A spare. Break it down for stats."
          : st.worn[g.slot] === g ? "You put it on."
          : !slotOpen(st, g.slot) ? `Its slot opens at level ${SLOTS.find((x) => x.id === g.slot)!.level}.`
          : "It's in your bag.";
        showBanner(ev.chest ? `Chest: ${g.name}` : g.name, `Level ${itemLevel(g)}, ${rankOf(g).name}. ${sub}`, 4);
      } else if (ev.levelUp) {
        const opened = SLOTS.filter((x) => x.level > level && x.level <= ev.levelUp!.level);
        showBanner(
          `Level ${ev.levelUp.level}!`,
          opened.length ? `Your ${opened.map((x) => x.name.toLowerCase()).join(" and ")} slot is open.` : "Healed, and a skill point to spend.",
          opened.length ? 3 : 2,
        );
      } else if (ev.fireLit) showBanner("Campfire lit", "Travel here from the map.", 2);
      else if (ev.enraged) showBanner(`${ev.enraged} is enraged!`, undefined, 1);
      if (ev.levelUp) level = ev.levelUp.level;

      const at = zoneAt(st.hero.x, st.hero.y);
      crossed = at === zone ? 0 : crossed + dt;
      if (crossed > 0.5 && !st.hero.dead) {
        zone = at;
        crossed = 0;
        const warn = !at.safe && tooStrong(st, at) ? "Deadly for you right now. Grow stronger first." : undefined;
        if (at.tier > 1 && !regions.has(at.region)) {
          regions.add(at.region);
          showBanner(REGIONS[at.region].name, `${at.name}. ${warn ?? `Danger ${at.tier}`}`, 1);
        } else showBanner(at.name, warn ?? (at.safe ? "Safe. You heal fast here." : `Danger ${at.tier}`));
      }
      if (wonIn > 0 && !panelRef.current && !st.hero.dead && (wonIn -= dt) <= 0) setPanel("won");

      // Travel and waking up: jump the camera instead of gliding across the island.
      if (view && Math.hypot(st.hero.x - lastX, st.hero.y - lastY) > 400) view = null;
      lastX = st.hero.x;
      lastY = st.hero.y;
      view = viewFor(w, h, st, view, dt);
      const mmR = Math.min(64, w * 0.16);
      render(ctx, st, view, w, h, dpr, stick, { x: w - mmR - 14, y: mmR + 14 + safeTop(), r: mmR }, settingsRef.current.look);

      hudTimer -= dt;
      if (hudTimer <= 0) {
        hudTimer = 0.15;
        rerender();
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const doSave = () => writeSave(toSave(stateRef.current));
    const saveTimer = window.setInterval(doSave, 5000);
    const onHide = () => {
      if (document.visibilityState === "hidden") doSave();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", doSave);

    const down = (e: KeyboardEvent) => keys.current.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    const blur = () => keys.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);

    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(saveTimer);
      doSave();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", doSave);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Floating joystick: touch anywhere on the field.
  const onPointerDown = (e: React.PointerEvent) => {
    const st = stickRef.current;
    if (st.id !== null) return;
    (e.target as Element).setPointerCapture?.(e.pointerId);
    Object.assign(st, { id: e.pointerId, active: true, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY });
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const st = stickRef.current;
    if (st.id !== e.pointerId) return;
    st.x = e.clientX;
    st.y = e.clientY;
    // Drag the base along so the stick never feels stuck at the rim.
    const dx = st.x - st.ox, dy = st.y - st.oy;
    const d = Math.hypot(dx, dy);
    if (d > 90) {
      st.ox = st.x - (dx / d) * 90;
      st.oy = st.y - (dy / d) * 90;
    }
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const st = stickRef.current;
    if (st.id !== e.pointerId) return;
    Object.assign(st, { id: null, active: false });
  };

  const mhp = maxHp(s);
  const lv = levelOf(s.kills);
  // Something in the bag would fit an empty slot.
  const spare = GEAR.some((g) => s.items[g.id] && !s.worn[g.slot] && slotOpen(s, g.slot));
  const zone = zoneAt(s.hero.x, s.hero.y);
  const done = progress(s);
  // Out in the wild the third bar counts the zone down; at the camp, the great bosses.
  const left = zone.safe ? 0 : leftIn(s, zone.name);
  const all = zone.safe ? 0 : zoneTotal(s, zone.name);
  const points = pointsLeft(s);
  // Only a small badge, and only between fights.
  const offer = points > 0 && later !== lv.level && !panel && !s.hero.dead && !s.near.some((e) => e.state === "chase");
  const fire = s.hero.dead ? wakeSpot(s) : null;
  // Only skills that come and go get a chip, two rows at most.
  const picked = SKILLS.filter((k) => k.live && rank(s, k.id)).slice(0, 14);

  return (
    <div className="game">
      <canvas
        ref={canvasRef}
        className="field"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />

      <div className="hud">
        <button className="hud__panel" onClick={() => setPanel("menu")} aria-label="Menu">
          <div className="hud__lv">
            <span className="hud__lvnum">{lv.level}</span>
            <span className="hud__lvlabel">LEVEL</span>
          </div>
          <div className="hud__bars">
            <div className="meter meter--hp">
              <div style={{ transform: `scaleX(${s.hero.hp / mhp})` }} />
              <span>{short(Math.ceil(s.hero.hp))} / {short(mhp)}</span>
            </div>
            <div className="meter meter--xp" role="img" aria-label={`${lv.have} of ${lv.need} XP`}>
              <div style={{ transform: `scaleX(${lv.have / lv.need})` }} />
              <span>{short(lv.have)} / {short(lv.need)} XP</span>
            </div>
            <div className="meter meter--zone">
              <div style={{ transform: `scaleX(${zone.safe ? done.bosses / done.bossesAll : all ? 1 - left / all : 1})` }} />
              <span>{zone.safe ? `Great bosses ${done.bosses}/${done.bossesAll}` : left ? `${left} of ${all} left` : "Zone cleared"}</span>
            </div>
          </div>
        </button>
        {picked.length > 0 && (
          <div className="hud__skills">
            {picked.map((k) => {
              const st = skillState(s, k.id);
              return (
                <span key={k.id} className={`chip ${st.ready ? "chip--ready" : ""}`} style={{ background: k.color }} role="img" aria-label={`${k.name}: ${st.ready ? "ready" : st.left ? `${Math.ceil(st.left)} s` : "waiting"}`}>
                  <Icon d={SKILL_PATH[k.id]} />
                  <span className="chip__wait" style={{ transform: `scaleY(${st.wait})` }} />
                  {st.left > 0 && !st.ready && <span className="chip__left">{Math.ceil(st.left)}</span>}
                </span>
              );
            })}
          </div>
        )}
        {offer && (
          <div className="offer">
            <button className="offer__go" onClick={() => setPanel("prompt")}>
              <Icon d={STAR_PATH} size={18} color="#ffd23f" /> {points} skill point{points === 1 ? "" : "s"}
            </button>
            <button className="offer__no" onClick={() => setLater(lv.level)} aria-label="Later">✕</button>
          </div>
        )}
        <div className="hud__zone">{zone.name}{zone.tier > 0 && ` · Danger ${zone.tier}`}</div>
        {s.grave && (
          <div className="hud__spirit"><Icon d={STAT_PATH.lifesteal} size={14} color="#9fe8ff" /> Spirit lost {Math.floor(s.grave.left / 60)}:{String(Math.floor(s.grave.left % 60)).padStart(2, "0")}</div>
        )}
        {/* Touches pass through, so it never gets in the way of the joystick. */}
        <ul className="hud__stats" aria-label="Your stats">
          {STATS.map((x) => {
            const v = x.show(s.stats[x.id]);
            return (
              <li key={x.id} aria-label={`${x.name} ${v}`}>
                <Icon d={STAT_PATH[x.id]} size={15} color={x.color} />
                {/* A new key replays the pop when the number changes. */}
                <span key={v}>{v}</span>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="side">
        <button className="side__btn" onClick={() => setPanel("stats")} aria-label="Stats">
          <Icon d={CHART_PATH} size={34} color="#3f8f4d" />
        </button>
        <button className={`side__btn ${s.unseen.length || spare ? "side__btn--glow" : ""}`} onClick={() => setPanel("hero")} aria-label={s.unseen.length ? `Bag, ${s.unseen.length} new` : "Bag"}>
          <Icon d={BAG_PATH} size={34} color="#b5602b" />
          {s.unseen.length > 0 && <span className="side__badge">{s.unseen.length}</span>}
        </button>
        <button className={`side__btn ${points > 0 ? "side__btn--glow" : ""}`} onClick={() => setPanel("skills")} aria-label={points > 0 ? `Skills, ${points} to spend` : "Skills"}>
          <Icon d={STAT_PATH.crit} size={34} color="#e0a020" />
          {points > 0 && <span className="side__badge">{points}</span>}
        </button>
        <button className="side__btn" onClick={() => setPanel("map")} aria-label="Map">
          <Icon d={MAP_PATH} size={34} color="#3b7fb5" />
        </button>
      </div>

      {banner && (
        <div className="banner" key={banner.id}>
          <div className="banner__title">{banner.title}</div>
          {banner.sub && <div className="banner__sub">{banner.sub}</div>}
        </div>
      )}

      {panel === "stats" && (
        <Sheet title="Stats" onClose={() => setPanel(null)}>
          <p className="note">
            Every creature you defeat, and every piece of gear you break down, raises your stats for good. Creatures don't come back, so explore to find more. Right now you do about <b>{Math.round(heroDps(s))} damage a second</b>.
          </p>
          <div className="about">
            {STATS.map((x) => <StatRow key={x.id} x={x} s={s} />)}
          </div>
        </Sheet>
      )}

      {panel === "hero" && (
        <Bag
          s={s}
          settings={settings}
          onSettings={onSettings}
          onChange={rerender}
          onClose={() => {
            // Looked at now, so nothing is new any more.
            s.unseen = [];
            writeSave(toSave(s));
            setPanel(null);
          }}
        />
      )}

      {panel === "skills" && (
        <SkillSheet
          s={s}
          onChange={rerender}
          onClose={() => {
            writeSave(toSave(s));
            setPanel(null);
          }}
        />
      )}

      {panel === "prompt" && (
        <Prompt
          s={s}
          onChange={() => {
            writeSave(toSave(s));
            if (pointsLeft(s) < 1) setPanel(null);
            else rerender();
          }}
          onAll={() => setPanel("skills")}
          onLater={() => {
            setLater(lv.level);
            setPanel(null);
          }}
        />
      )}

      {panel === "map" && (
        <WorldMap
          s={s}
          onClose={() => setPanel(null)}
          onTravel={(f) => {
            if (!travel(s, f.id)) return;
            writeSave(toSave(s));
            setPanel(null);
          }}
        />
      )}

      {panel === "won" && (
        <div className="overlay">
          <div className="sheet sheet--center won" role="dialog" aria-modal aria-label="Victory">
            <div className="won__confetti" aria-hidden>
              {Array.from({ length: 16 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, background: ["#ffd23f", "#5fd35a", "#4cc3d9", "#ff5b6e"][i % 4], animationDelay: `${(i * 0.23) % 1.7}s` }} />)}
            </div>
            <div><Icon d={STAR_PATH} size={56} color="#f0b020" /></div>
            <h2>The island is free!</h2>
            <p className="note">All three great bosses have fallen. Time to celebrate.</p>
            <dl className="progress">
              <div><dt>Level</dt><dd>{lv.level}</dd></div>
              <div><dt>Creatures</dt><dd>{short(totalKills(s.kills))}</dd></div>
              <div><dt>Minibosses</dt><dd>{done.minis}/{done.minisAll}</dd></div>
              <div><dt>Chests</dt><dd>{done.chests}/{done.chestsAll}</dd></div>
            </dl>
            <button className="btn btn--primary" onClick={() => setPanel(null)}>Keep exploring</button>
          </div>
        </div>
      )}

      {panel === "menu" && (
        <Sheet title="Paused" onClose={() => setPanel(null)}>
          <button className="btn btn--primary" onClick={() => setPanel(null)}>Resume</button>
          <label className="toggle">
            <input type="checkbox" checked={settings.haptics} onChange={(e) => onSettings({ ...settings, haptics: e.target.checked })} />
            Vibration (Android)
          </label>
          <button className="btn btn--ghost" onClick={() => { writeSave(toSave(s)); onQuit(); }}>Save &amp; quit to title</button>
          <p className="note">Progress saves on its own every few seconds.</p>
        </Sheet>
      )}

      {s.hero.dead && s.hero.deadFor > 1.1 && (
        <div className="overlay overlay--dead">
          <div className="sheet sheet--center">
            <h2>{s.killer ? `Beaten by ${isBig(s.killer) ? "" : /^[AEIOU]/.test(s.killer.name) ? "an " : "a "}${s.killer.name}` : "Defeated"}</h2>
            {s.killer && <p className="dead__tip">{s.killer.tip}</p>}
            <ul className="dead__list">
              <li><Icon d={STAT_PATH.armor} size={18} color="#3fa34d" /> Your stats and gear are safe.</li>
              <li><Icon d={STAT_PATH.lifesteal} size={18} color="#3fa5c8" /> Your spirit stays where you fell. You're {SPIRIT_LOSS * 100}% weaker until you reach it, or for {SPIRIT_TIME / 60} minutes.</li>
              {s.killer && <li><Icon d={SKILL_PATH.execute} size={18} color="#d8433a" /> Your killer is marked. Beat it for half again its stats.</li>}
            </ul>
            {fire && (
              <button className="btn btn--primary" onClick={() => { respawn(s, "fire"); rerender(); }}>Get up at the {fire.name.replace(/^The /, "")} campfire</button>
            )}
            <button className={`btn ${fire ? "btn--ghost" : "btn--primary"}`} onClick={() => { respawn(s, "camp"); rerender(); }}>Wake at camp</button>
          </div>
        </div>
      )}
    </div>
  );
}

let safeTopPx: number | null = null;
/** env(safe-area-inset-top) in px (read from a probe; CSS env() isn't readable directly). */
function safeTop(): number {
  if (safeTopPx === null) {
    const probe = document.createElement("div");
    probe.style.cssText = "position:fixed;top:0;left:0;visibility:hidden;padding-top:env(safe-area-inset-top)";
    document.body.appendChild(probe);
    safeTopPx = parseFloat(getComputedStyle(probe).paddingTop) || 0;
    probe.remove();
  }
  return safeTopPx;
}

/** One stat: value, what it does, what it comes to, and where it came from. */
function StatRow({ x, s }: { x: StatInfo; s: GameState }) {
  const v = s.stats[x.id];
  const revenge = Object.entries(s.revenge).reduce((n, [id, k]) => n + (ENEMIES[id]?.grants[x.id] ?? 0) * k * REVENGE, 0);
  const worn = wornList(s);
  const broken = GEAR.reduce((n, g) => n + (g.scrap[x.id] ?? 0) * (s.scrapped[g.id] ?? 0), 0);
  const raw = BASE[x.id] + Object.values(ENEMIES).reduce((n, e) => n + (e.grants[x.id] ?? 0) * (s.kills[e.id] ?? 0), 0) + revenge + broken + worn.reduce((n, g) => n + (g.mods[x.id] ?? 0), 0);
  // Levels multiply health and damage.
  const levels = x.id === "health" || x.id === "damage" ? raw * LEVEL_BONUS * (levelOf(s.kills).level - 1) : 0;
  const lost = raw - taper(x, raw);
  // Creatures you've beaten, and any still to find in this region.
  const near = regionTypes(regionAt(s.hero.x, s.hero.y).id);
  const sources = Object.values(ENEMIES).filter((e) => e.grants[x.id] && (s.kills[e.id] || near.includes(e.id)));
  return (
    <section className="about__row">
      <Icon d={STAT_PATH[x.id]} size={30} color={x.color} />
      <div className="about__main">
        <div className="about__head">
          <h3>{x.name}</h3>
          <b>{x.show(v)}</b>
        </div>
        <p>{x.about}</p>
        <p className="about__now">{x.now(s.stats, armsOf(s.weapon))}</p>
        {x.soft !== undefined && <p className="muted">Past {x.show(x.soft)} each gain counts for less, but it never stops.</p>}
        <ul className="about__from">
          {BASE[x.id] > 0 && <li><span>To start</span><span>{x.show(BASE[x.id])}</span></li>}
          {sources.map((e) => {
            const n = s.kills[e.id] ?? 0;
            return (
              <li key={e.id} className={n ? "" : "muted"}>
                <span>{e.name} <small>{grantText(x.id, e.grants[x.id]!).split(" ")[0]} each</small></span>
                <span>{n ? `${n} defeated, +${Math.round(n * e.grants[x.id]! * 10) / 10}` : "None yet"}</span>
              </li>
            );
          })}
          {revenge > 0 && <li><span>Revenge</span><span>+{Math.round(revenge * 10) / 10}</span></li>}
          {s.weak && (x.id === "health" || x.id === "damage") && <li><span>Spirit lost</span><span>−{SPIRIT_LOSS * 100}%</span></li>}
          {broken > 0 && <li><span>Broken-down gear</span><span>+{Math.round(broken * 10) / 10}</span></li>}
          {worn.map((g) => g.mods[x.id] && <li key={g.id}><span>{g.name} <small>worn</small></span><span>{grantText(x.id, g.mods[x.id]!).split(" ")[0]}</span></li>)}
          {levels > 0 && <li><span>Level {levelOf(s.kills).level}</span><span>+{Math.round(levels * 10) / 10}</span></li>}
          {SKILLS.map((k) => {
            const v = k.trade?.[rank(s, k.id) - 1]?.[x.id];
            return v !== undefined && <li key={k.id}><span>{k.name} <small>skill, rank {rank(s, k.id)}</small></span><span>{tradeText(x.id, v).split(" ")[0]}</span></li>;
          })}
          {lost > 0.05 && <li><span>Slower past {x.show(x.soft!)}</span><span>−{Math.round(lost * 10) / 10}</span></li>}
        </ul>
      </div>
    </section>
  );
}
