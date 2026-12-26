import { useEffect, useRef, useState } from "react";
import { BASE, ENEMIES, GEAR, RANKS, SLOT, SLOTS, STAT, STATS, armsOf, chestsWith, dropper, gear, grantText, isBig, itemLevel, rankOf, type Gear, type Slot, type Stat, type Stats } from "./data";
import { HeroPicker } from "./HeroPicker";
import { HeroFigure, heroLook } from "./heroes";
import { SLOT_PATH, STAR_PATH, STAT_PATH, gearIcon } from "./icons";
import { FOG, alive, equip, extras, keep, scrap, slotOpen, spares, takeOff, wornList, type GameState } from "./sim";
import type { Settings } from "./storage";
import { Grants, Icon, Sheet } from "./ui";
import { REGIONS, WORLD_W, homeOf, regionAt, regionTypes, zoneAt } from "./world";

// The bag: the hero with a slot for each kind of gear, one piece open in detail, and
// everything found as a grid. The other tabs are the hero and the creatures met so far.

type Tab = "items" | "hero" | "creatures";
type Sort = "best" | "newest";

const LOOK_NAME: Record<string, string> = {
  club: "Club", axe: "Axe", sword: "Sword", blades: "Twin blades", scythe: "Scythe", maul: "Maul", spear: "Spear",
  bow: "Bow", staff: "Staff", boomerang: "Boomerang", fists: "Fists", tome: "Tome",
};
const LEFT: Slot[] = ["helmet", "body", "gloves"];
const RIGHT: Slot[] = ["boots", "charm", "weapon"];
const ORDER = [...LEFT, ...RIGHT];

export function Bag({ s, settings, onSettings, onChange, onClose }: { s: GameState; settings: Settings; onSettings: (x: Settings) => void; onChange: () => void; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>("items");
  const tabs: [Tab, string, number][] = [["items", "Items", s.unseen.length], ["hero", "Hero", 0], ["creatures", "Foes", 0]];
  return (
    <Sheet title="Bag" onClose={onClose}>
      <div className="tabs" role="tablist">
        {tabs.map(([id, name, n]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={`tabs__b ${tab === id ? "tabs__b--on" : ""}`} onClick={() => setTab(id)}>
            {name}{n > 0 && <span className="tabs__n">{n}</span>}
          </button>
        ))}
      </div>
      {tab === "items" && <Items s={s} look={settings.look} onChange={onChange} />}
      {tab === "hero" && (
        <>
          <div className="stats">
            {STATS.map((x) => (
              <div key={x.id} className="stat">
                <Icon d={STAT_PATH[x.id]} size={22} color={x.color} />
                <div className={`stat__v ${s.stats[x.id] > BASE[x.id] ? "" : "muted"}`}>{x.show(s.stats[x.id])}</div>
                <div className="stat__l">{x.name}</div>
              </div>
            ))}
          </div>
          <h3>Look</h3>
          <HeroPicker value={settings.look} onPick={(look) => onSettings({ ...settings, look })} />
        </>
      )}
      {tab === "creatures" && <Foes s={s} />}
    </Sheet>
  );
}

// ---------- creatures ----------

function Foes({ s }: { s: GameState }) {
  // Met: beaten one, or been where one lives.
  const [met] = useState(() => {
    const cell = WORLD_W / FOG;
    const ids = new Set(Object.keys(s.kills).filter((id) => s.kills[id]));
    for (const e of s.enemies) if (s.seen[Math.floor(e.home.y / cell) * FOG + Math.floor(e.home.x / cell)]) ids.add(e.type.id);
    return ids;
  });
  const total = (id: string) => s.world.camps.reduce((n, c) => n + (c.type === id ? c.count : 0), 0);
  const here = regionAt(s.hero.x, s.hero.y).id;
  const regions = Object.values(REGIONS).sort((a, b) => +(b.id === here) - +(a.id === here));
  return (
    <>
      <p className="note">Creatures don't come back once beaten, so every one counts.</p>
      {regions.map((r) => {
        const all = regionTypes(r.id);
        const known = all.filter((id) => met.has(id)).map((id) => ENEMIES[id]);
        const hidden = all.length - known.length;
        return (
          <section key={r.id}>
            <h3>{r.name}</h3>
            <div className="kills">
              {known.map((e) => {
                const left = alive(s, e.id);
                return (
                  <div key={e.id} className="kills__row">
                    <div>
                      <div className="kills__name">{e.name}{isBig(e) && <span className="tag">{e.boss ? "Boss" : "Miniboss"}</span>}</div>
                      <Grants of={e.grants} />
                      <div className="muted">{homeOf(e.id).name}. {e.tip}</div>
                    </div>
                    <b className={left ? "" : "up"}>{isBig(e) ? (left ? "Alive" : "Beaten") : left ? `${left} left of ${total(e.id)}` : `All ${total(e.id)} beaten`}</b>
                  </div>
                );
              })}
              {hidden > 0 && <p className="note">{known.length ? `${hidden} more ${hidden === 1 ? "kind" : "kinds"} to find.` : "You haven't been here yet."}</p>}
            </div>
          </section>
        );
      })}
    </>
  );
}

// ---------- items ----------

const DOLL_W = 150, DOLL_H = 190;

/** The hero as they look now, gear and all, swaying from side to side. */
function Doll({ s, look }: { s: GameState; look: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    c.width = DOLL_W * dpr;
    c.height = DOLL_H * dpr;
    const figure = new HeroFigure(heroLook(look));
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const frame = (now: number) => {
      const t = now / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, DOLL_W, DOLL_H);
      ctx.fillStyle = "rgba(0,0,0,0.16)";
      ctx.beginPath();
      ctx.ellipse(DOLL_W / 2, DOLL_H * 0.84, 42, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      figure.draw(ctx, DOLL_W / 2, DOLL_H * 0.84, 2.1, {
        yaw: Math.PI / 2 - (still ? 0.4 : Math.sin(t * 0.7) * 0.7), t: still ? 1 : t, moving: false, step: 0, swing: -1, hurt: false, fall: 0,
        weapon: s.weapon.id, weaponColor: s.weapon.color, worn: s.worn,
      });
      // Keeps going even when still, at a trickle, so a change of gear shows.
      if (still) timer = window.setTimeout(() => frame(now), 300);
      else raf = requestAnimationFrame(frame);
    };
    let timer = 0;
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [s, look]);
  return <canvas ref={ref} className="doll__hero" style={{ width: DOLL_W, height: DOLL_H }} aria-hidden />;
}

/** Roughly how much stronger a piece makes this hero: each bonus as a share of what they have. */
function worth(s: GameState, g: Gear): number {
  const share: Record<Stat, number> = {
    health: s.stats.health, damage: s.stats.damage, regen: s.stats.health / 5, armor: 100 + s.stats.armor,
    speed: 100 + s.stats.speed, move: 200, crit: 125, lifesteal: 25, range: 150,
  };
  let n = 0;
  for (const [k, v] of Object.entries(g.mods) as [Stat, number][]) n += v / share[k];
  if (g.kind === "weapon") {
    const a = armsOf(g);
    n += Math.log(a.mul * a.pace);
  }
  return n;
}
/** Clearly better than what's worn in its slot, and can be put on now. */
function better(s: GameState, g: Gear): boolean {
  if (!s.items[g.id] || !slotOpen(s, g.slot) || s.worn[g.slot] === g) return false;
  const worn = s.worn[g.slot];
  return !worn || (g.tier >= worn.tier && worth(s, g) > worth(s, worn) + 0.03);
}

function Items({ s, look, onChange }: { s: GameState; look: string; onChange: () => void }) {
  // Opens on whatever is new.
  const [pick, setPick] = useState<Gear | null>(() => gear(s.unseen[s.unseen.length - 1] ?? "") ?? s.weapon);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [sort, setSort] = useState<Sort>("best");
  const [sure, setSure] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const best = (a: Gear, b: Gear) => b.tier - a.tier || worth(s, b) - worth(s, a);

  const choose = (g: Gear | null) => { setPick(g); setSure(false); };
  const open = (id: Slot | null) => {
    setSlot(id);
    // An empty slot opens on the best piece that would go in it.
    if (id) choose(s.worn[id] ?? GEAR.filter((g) => g.slot === id && s.items[g.id]).sort(best)[0] ?? null);
    else choose(pick ?? s.weapon);
  };

  const found = Object.keys(s.items).filter((id) => s.items[id]);
  const all = GEAR.filter((g) => !slot || g.slot === slot);
  const owned = all.filter((g) => s.items[g.id]).sort((a, b) => (sort === "best" ? best(a, b) : found.indexOf(b.id) - found.indexOf(a.id)));
  // What's still out there would swamp the full list, so it shows one slot at a time.
  const missing = slot ? all.filter((g) => !s.items[g.id]).sort((a, b) => a.tier - b.tier) : [];
  const piles = GEAR.filter((g) => extras(s, g) > 0);
  const count = piles.reduce((n, g) => n + extras(s, g), 0);
  const total: Partial<Stats> = {};
  for (const g of piles) for (const [k, v] of Object.entries(g.scrap) as [Stat, number][]) total[k] = (total[k] ?? 0) + v * extras(s, g);

  const slotButton = (id: Slot) => {
    const g = s.worn[id];
    const shut = !slotOpen(s, id);
    const waiting = !shut && GEAR.some((x) => x.slot === id && better(s, x));
    return (
      <button
        key={id}
        className={`slot ${slot === id ? "slot--pick" : ""} ${g ? "" : shut ? "slot--shut" : "slot--free"}`}
        aria-pressed={slot === id}
        aria-label={`${SLOT[id].name}: ${g ? `${g.name}, level ${itemLevel(g)}` : shut ? `opens at level ${SLOT[id].level}` : "empty"}${waiting ? ", better piece in the bag" : ""}`}
        onClick={() => open(id)}
      >
        <span className="slot__box">
          <Icon d={g ? gearIcon(g) : SLOT_PATH[id]} size={30} color={g ? g.color : shut ? "#b9ab90" : "#a8946a"} />
          {g && <span className="slot__lv" style={{ background: rankOf(g).color }}>{itemLevel(g)}</span>}
          {waiting && <span className="tile__up" aria-hidden>▲</span>}
        </span>
        <span className="slot__name">{shut ? `Level ${SLOT[id].level}` : SLOT[id].name}</span>
      </button>
    );
  };

  return (
    <>
      <div className="doll" role="group" aria-label={`Worn gear, ${wornList(s).length} of ${SLOTS.length} slots filled`}>
        <div className="doll__side">{LEFT.map(slotButton)}</div>
        <Doll s={s} look={look} />
        <div className="doll__side">{RIGHT.map(slotButton)}</div>
      </div>

      <div ref={card} className="cardwrap">
        {pick ? <Detail key={pick.id} g={pick} s={s} onChange={onChange} /> : slot && (
          <div className="detail">
            <div className="gear__name">{SLOT[slot].name}</div>
            <p className="muted">{slotOpen(s, slot) ? "Nothing to put here yet. Look for chests and minibosses." : `This slot opens at level ${SLOT[slot].level}.`}</p>
          </div>
        )}
      </div>

      <div className="filters" role="group" aria-label="Show">
        <button className={slot ? "" : "filters--on"} aria-pressed={!slot} onClick={() => open(null)}>All</button>
        {ORDER.map((id) => (
          <button key={id} className={slot === id ? "filters--on" : ""} aria-pressed={slot === id} aria-label={SLOT[id].name} onClick={() => open(id)}>
            <Icon d={SLOT_PATH[id]} size={20} color={slot === id ? "#2a1d12" : "#8a7a60"} />
          </button>
        ))}
      </div>
      <div className="bagbar">
        <span>{slot ? `${SLOT[slot].name}: ` : ""}{owned.length} of {all.length} found</span>
        <button className="sort" onClick={() => setSort(sort === "best" ? "newest" : "best")} aria-label={`Sorted by ${sort}. Change order`}>{sort === "best" ? "Best first" : "Newest first"}</button>
      </div>
      <div className="tiles">
        {[...owned, ...missing].map((g) => {
          const n = s.items[g.id] ?? 0;
          const worn = s.worn[g.slot] === g, isNew = s.unseen.includes(g.id), up = better(s, g);
          return (
            <button
              key={g.id}
              className={`tile ${g === pick ? "tile--pick" : ""} ${n ? "" : "tile--none"}`}
              aria-pressed={g === pick}
              aria-label={[g.name, `level ${itemLevel(g)}, ${rankOf(g).name}`, worn ? "in use" : "", isNew ? "new" : "", up ? "better than what you wear" : "", n ? (n > 1 ? `${n} copies` : "") : "not found yet"].filter(Boolean).join(", ")}
              onClick={() => {
                choose(g);
                // The card may be scrolled away above the grid.
                card.current?.scrollIntoView({ block: "nearest" });
              }}
            >
              <Icon d={gearIcon(g)} size={34} color={n ? g.color : "#b9ab90"} />
              <span className="tile__lv" style={{ background: rankOf(g).color }}>Lv {itemLevel(g)}{worn && " · In use"}</span>
              {up && <span className="tile__up" aria-hidden>▲</span>}
              {n > 1 && <span className="tile__n">×{n}</span>}
              {isNew && <span className="tile__new">New</span>}
              {s.kept.includes(g.id) && <span className="tile__keep"><Icon d={STAR_PATH} size={14} color="#e0a020" /></span>}
            </button>
          );
        })}
      </div>
      <p className="note">Item levels run from 1 ({RANKS[0].name}) to {RANKS.length} ({RANKS[RANKS.length - 1].name}). Higher levels lie further from camp.</p>
      {count > 0 && (
        <button
          className={`scrap ${sure ? "scrap--sure" : ""}`}
          onClick={() => {
            if (!sure) return setSure(true);
            for (const g of piles) for (let n = extras(s, g); n > 0; n--) scrap(s, g);
            setSure(false);
            onChange();
          }}
          onBlur={() => setSure(false)}
        >
          <span>{sure ? "Tap again to break them for good" : `Break down all spares (${count})`}</span>
          <Grants of={total} />
        </button>
      )}
    </>
  );
}

/** Where a piece you don't have can be found. */
function whereFrom(s: GameState, g: Gear): string {
  if (s.scrapped[g.id]) return "You broke it down.";
  const from = dropper(g.id);
  if (from) return `Dropped by ${from.name} in ${homeOf(from.id).name}.`;
  const chest = s.world.chests[chestsWith(g.id)[0]];
  return chest ? `In a chest hidden in ${zoneAt(chest.x, chest.y).name}.` : "Not found yet.";
}

/** One piece, open: what it does, how it compares with the one worn in its slot, and what you can do with it. */
function Detail({ g, s, onChange }: { g: Gear; s: GameState; onChange: () => void }) {
  const [sure, setSure] = useState(false);
  const own = s.items[g.id] ?? 0;
  const worn = s.worn[g.slot];
  const on = worn === g;
  const out = on ? undefined : worn;
  const shut = !slotOpen(s, g.slot);
  const kept = s.kept.includes(g.id);
  const keys = STATS.map((x) => x.id).filter((k) => g.mods[k] || out?.mods[k]);
  return (
    <div className="detail">
      <div className="detail__head">
        <span className="detail__art"><Icon d={gearIcon(g)} size={40} color={own ? g.color : "#b9ab90"} /></span>
        <div className="gear__info">
          <div className="gear__name">{g.name}</div>
          <div className="gear__lv" style={{ background: rankOf(g).color }}>Level {itemLevel(g)} · {rankOf(g).name}</div>
          <div className="muted">{SLOT[g.slot].name}{g.kind === "weapon" ? ` · ${LOOK_NAME[g.look] ?? g.look}` : ""}{own > 1 ? ` · ${own} copies` : ""}</div>
        </div>
        {own > 0 && (
          <button className={`keep ${kept ? "keep--on" : ""}`} aria-pressed={kept} onClick={() => { keep(s, g); onChange(); }}>
            <Icon d={STAR_PATH} size={18} color={kept ? "#e0a020" : "#c9bb9f"} /> {kept ? "Kept" : "Keep"}
          </button>
        )}
      </div>
      {g.text && <p>{g.text}</p>}
      {keys.length > 0 && (
        <ul className="diff">
          {keys.map((k) => {
            const v = g.mods[k] ?? 0;
            const d = Math.round((v - (out?.mods[k] ?? 0)) * 10) / 10;
            return (
              <li key={k}>
                <span><Icon d={STAT_PATH[k]} size={14} color={STAT[k].color} /> {v ? grantText(k, v) : `No ${STAT[k].name.toLowerCase()}`}</span>
                {out && <b className={d > 0 ? "up" : d < 0 ? "down" : "muted"}>{d > 0 ? `▲ ${d}` : d < 0 ? `▼ ${-d}` : "same"}</b>}
              </li>
            );
          })}
        </ul>
      )}
      {out && <p className="muted">Compared with {out.name} (level {itemLevel(out)}), which you're {g.slot === "weapon" ? "using" : "wearing"}.</p>}
      {own > 0 ? (
        <div className="detail__acts">
          {on ? (
            g.slot === "weapon"
              ? <button className="btn btn--sm" disabled>In use. Pick another weapon to swap.</button>
              : <button className="btn btn--sm" onClick={() => { takeOff(s, g); onChange(); }}>Take off</button>
          ) : (
            <button className="btn btn--sm btn--gold" disabled={shut} onClick={() => { equip(s, g); onChange(); }}>{shut ? `Opens at level ${SLOT[g.slot].level}` : out ? `Swap for ${out.name}` : "Equip"}</button>
          )}
          {spares(s, g) > 0 && !kept && (
            <button
              className={`scrap ${sure ? "scrap--sure" : ""}`}
              onClick={() => {
                if (!sure) return setSure(true);
                scrap(s, g);
                setSure(false);
                onChange();
              }}
              onBlur={() => setSure(false)}
            >
              <span>{sure ? "Tap again to break it for good" : own > 1 ? "Break one down" : "Break down"}</span>
              <Grants of={g.scrap} />
            </button>
          )}
        </div>
      ) : (
        <p className="detail__from">{whereFrom(s, g)}</p>
      )}
    </div>
  );
}
