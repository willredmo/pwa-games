// Menu pages: Workshop, Album, Settings, the new-run and endless-style
// pickers, and the design drawing shared with the dev stage viewer.

import { ENVS } from "./game/boss";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { CREASES, FOLDS, KINDS } from "./game/content";
import { ACHIEVEMENTS, award, buyItem, type Meta, STYLES, type ShopItem, workshopItems, PACKS } from "./game/meta";
import { buildDesign, PAPER, type Design } from "./game/stages";
import { ALL_BOSS_DESIGNS, DESIGNS } from "./game/designs";
import { BOSSES } from "./game/boss";
import { SPECIAL_COLORS } from "./game/run";
import type { Style } from "./game/endless";
import { getSettings, onSettings, setSettings, type Settings } from "./settings";
import { resetProgress, saveMeta } from "./storage";
import { Diamond, Sheet, toast } from "./ui";

// ---------- shared bits ----------

export function Shard({ size = 14 }: { size?: number }) {
  return <Diamond color="#457b9d" size={size} />;
}

export function useSettings(): Settings {
  const [s, set] = useState(getSettings);
  useEffect(() => {
    const off = onSettings(set);
    return () => { off(); };
  }, []);
  return s;
}

/** A full-screen page with a back button. */
export function Page({ title, onBack, children, right }: { title: string; onBack: () => void; children: ReactNode; right?: ReactNode }) {
  return (
    <main className="page" aria-label={title}>
      <header className="page-head">
        <button className="page-back" onClick={onBack} aria-label="Back to menu">
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M12 2 L4 9 L12 16" fill="none" stroke="currentColor" strokeWidth="2.4" /></svg>
        </button>
        <h1>{title}</h1>
        {right && <div className="page-right">{right}</div>}
      </header>
      <div className="page-body">{children}</div>
    </main>
  );
}

// ---------- drawing a design ----------

const WALL = "#b9b2a5";
const SILHOUETTE = "#cbbfa8";

function bbox(pts: [number, number][][]) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of pts) for (const [x, y] of p) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x0, y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) };
}

export function brickColor(d: Design, b: { v: number | null; role: string; type?: string }): string {
  const wall = b.v == null || b.type === "wall";
  return (b.type && SPECIAL_COLORS[b.type as keyof typeof SPECIAL_COLORS]) ?? (wall ? WALL : d.colors[b.role] ?? PAPER.red);
}

/** Draws a design flat, fitted to the canvas. `numbers` gives each brick's health (null = none). */
export function DesignCanvas({ d, width, height, silhouette, numbers, label, mirror = false }: { d: Design; width: number; height?: number; silhouette?: boolean; numbers?: (number | null)[]; label: string; mirror?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const bricks = buildDesign(d, mirror);
  const box = bbox(bricks.map((b) => b.pts));
  const h = height ?? Math.round(Math.min(width * 1.6, Math.max(width * 0.5, (width * box.h) / box.w)));
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = Math.round(width * dpr);
    cv.height = Math.round(h * dpr);
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, h);
    const pad = numbers ? 6 : 4;
    const s = Math.min((width - pad * 2) / box.w, (h - pad * 2) / box.h);
    const ox = (width - box.w * s) / 2 - box.x0 * s, oy = (h - box.h * s) / 2 - box.y0 * s;
    ctx.lineJoin = "round";
    ctx.lineWidth = numbers ? 1.4 : 0.9;
    ctx.strokeStyle = "#f1e9da";
    for (const b of bricks) {
      ctx.beginPath();
      b.pts.forEach(([x, y], i) => (i ? ctx.lineTo(ox + x * s, oy + y * s) : ctx.moveTo(ox + x * s, oy + y * s)));
      ctx.closePath();
      ctx.fillStyle = silhouette ? SILHOUETTE : brickColor(d, b);
      ctx.fill();
      ctx.stroke();
    }
    if (numbers) {
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(43,39,36,0.85)";
      ctx.fillStyle = "#fffaf0";
      bricks.forEach((b, i) => {
        const n = numbers[i];
        if (n == null) return;
        const bb = bbox([b.pts]);
        const size = Math.max(8, Math.min(15, Math.min(bb.w, bb.h) * s * 0.5));
        ctx.font = `600 ${size}px Futura, "Avenir Next", sans-serif`;
        const cx = ox + (bb.x0 + bb.w / 2) * s, cy = oy + (bb.y0 + bb.h / 2) * s;
        ctx.strokeText(String(n), cx, cy);
        ctx.fillText(String(n), cx, cy);
      });
    }
  }, [d, width, h, silhouette, numbers]);
  return <canvas ref={ref} role="img" aria-label={label} style={{ width, height: h }} className="design-canvas" />;
}

// ---------- new run ----------

export function NewRunSheet({ meta, onStart, onClose }: { meta: Meta; onStart: (fold: string, crease: number, env: string) => void; onClose: () => void }) {
  const folds = FOLDS.filter((f) => meta.folds.includes(f.id));
  const [env, setEnv] = useState(ENVS[0].id);
  const [fold, setFold] = useState(folds[0]?.id ?? "classic");
  const [crease, setCrease] = useState(meta.crease);
  return (
    <Sheet title="New run" sub="Pick a world, a starting fold and how hard." onClose={onClose}>
      <h3 className="sheet-h">World</h3>
      <div className="cards picks" role="radiogroup" aria-label="World">
        {ENVS.map((e) => (
          <button key={e.id} className={"card pick" + (env === e.id ? " on" : "")} role="radio" aria-checked={env === e.id} onClick={() => setEnv(e.id)}>
            <span className="card-icon env-swatch" style={{ background: e.desk }}><Diamond color={env === e.id ? PAPER.red : "#b9a989"} size={20} /></span>
            <span className="card-body">
              <span className="card-title">{e.name}</span>
              <span className="card-desc">{e.blurb} Bosses: {e.bosses.map((b) => b.name).join(", ")}.</span>
            </span>
          </button>
        ))}
      </div>
      <h3 className="sheet-h">Starting fold</h3>
      <div className="cards picks" role="radiogroup" aria-label="Starting fold">
        {folds.map((f) => (
          <button key={f.id} className={"card pick" + (fold === f.id ? " on" : "")} role="radio" aria-checked={fold === f.id} onClick={() => setFold(f.id)}>
            <span className="card-icon"><Diamond color={fold === f.id ? PAPER.red : "#b9a989"} size={26} /></span>
            <span className="card-body">
              <span className="card-title">{f.name}</span>
              <span className="card-desc">{f.desc}</span>
            </span>
          </button>
        ))}
      </div>
      {folds.length < FOLDS.length && <p className="sheet-hint">More folds in the Workshop.</p>}
      <h3 className="sheet-h">Crease</h3>
      {meta.crease === 0 ? (
        <p className="crease-rule"><b>Standard.</b> Win a run to unlock Crease 1.</p>
      ) : (
        <div className="crease">
          <button className="btn ghost step" onClick={() => setCrease((c) => Math.max(0, c - 1))} disabled={crease <= 0} aria-label="Easier">−</button>
          <div className="crease-mid" aria-live="polite">
            <b>{crease === 0 ? "Standard" : `Crease ${crease}`}</b>
            <span>{CREASES[crease]}{crease > 1 ? " Plus every crease below." : ""}</span>
          </div>
          <button className="btn ghost step" onClick={() => setCrease((c) => Math.min(meta.crease, c + 1))} disabled={crease >= meta.crease} aria-label="Harder">+</button>
        </div>
      )}
      <div className="row">
        <button className="btn" onClick={() => onStart(fold, crease, env)}>Start run</button>
      </div>
    </Sheet>
  );
}

// ---------- endless style ----------

export function StyleSheet({ meta, onStart, onClose }: { meta: Meta; onStart: (s: Style) => void; onClose: () => void }) {
  const styles = STYLES.filter((s) => meta.styles.includes(s.id));
  return (
    <Sheet title="New endless game" sub="Pick a style." onClose={onClose}>
      <div className="cards">
        {styles.map((s) => (
          <button key={s.id} className="card" onClick={() => onStart(s.id as Style)}>
            <span className="card-icon"><Diamond color={PAPER.teal} size={26} /></span>
            <span className="card-body">
              <span className="card-title">{s.name}</span>
              <span className="card-desc">{s.desc}</span>
            </span>
          </button>
        ))}
      </div>
      {styles.length < STYLES.length && <p className="sheet-hint">More styles in the Workshop.</p>}
    </Sheet>
  );
}

// ---------- workshop ----------

const ITEM_COLOR: Record<ShopItem["kind"], string> = { ball: PAPER.red, pack: PAPER.plum, fold: PAPER.orange, style: PAPER.teal };

export function WorkshopPage({ meta, onBack, onChange }: { meta: Meta; onBack: () => void; onChange: () => void }) {
  const items = workshopItems(meta);
  const buy = (it: ShopItem) => {
    if (!buyItem(meta, it)) return;
    award(meta, "workshop");
    saveMeta();
    toast(`Unlocked: ${it.name}`, it.kind === "fold" || it.kind === "style" ? "Pick it when you start." : "It can turn up in rewards now.");
    onChange();
  };
  const owned: { label: string; names: string[] }[] = [
    { label: "Balls", names: meta.kinds.map((k) => KINDS[k]?.name ?? k) },
    { label: "Relic packs", names: meta.packs.map((p) => (p === "base" ? "Base" : PACKS.find((x) => x.id === p)?.name.replace("Relic pack: ", "") ?? p)) },
    { label: "Starting folds", names: meta.folds.map((f) => FOLDS.find((x) => x.id === f)?.name ?? f) },
    { label: "Endless styles", names: meta.styles.map((s) => STYLES.find((x) => x.id === s)?.name ?? s) },
  ];
  return (
    <Page title="Workshop" onBack={onBack} right={<span className="shards" aria-label={`${meta.shards} shards`}><Shard size={16} /> {meta.shards}</span>}>
      <p className="page-lead">Spend shards from runs to add things to what runs can roll. Unlocks never make a run stronger on their own.</p>
      {items.length === 0 ? (
        <p className="page-empty">Everything is unlocked.</p>
      ) : (
        <div className="cards">
          {items.map((it) => {
            const short = meta.shards < it.cost;
            return (
              <button key={it.kind + it.id} className="card" disabled={short} onClick={() => buy(it)}
                aria-label={`Unlock ${it.name}, ${it.cost} shards${short ? ", not enough shards" : ""}`}>
                <span className="card-icon"><Diamond color={it.kind === "ball" ? KINDS[it.id as keyof typeof KINDS]?.color ?? ITEM_COLOR.ball : ITEM_COLOR[it.kind]} size={26} /></span>
                <span className="card-body">
                  <span className="card-title">{it.name}</span>
                  <span className="card-desc">{it.desc}</span>
                </span>
                <span className="card-price">{it.cost} <Shard /></span>
              </button>
            );
          })}
        </div>
      )}
      <h2 className="page-h">Unlocked</h2>
      <dl className="owned">
        {owned.map((o) => (
          <div key={o.label}><dt>{o.label}</dt><dd>{o.names.join(", ")}</dd></div>
        ))}
      </dl>
    </Page>
  );
}

// ---------- album ----------

const FINAL_TROPHY = { id: "final", name: "The Folding", desc: "Beat the final boss." };

export function AlbumPage({ meta, onBack }: { meta: Meta; onBack: () => void }) {
  const designs = [...DESIGNS, ...ALL_BOSS_DESIGNS];
  const got = (d: Design) => !!meta.album[d.id] || meta.trophies.includes(d.id);
  const torn = designs.filter(got).length;
  const trophies = [...BOSSES.map((b) => ({ id: b.id, name: b.name, desc: b.desc })), FINAL_TROPHY];
  const s = meta.stats;
  return (
    <Page title="Album" onBack={onBack}>
      <h2 className="page-h">Pictures <small>{torn} / {designs.length}</small></h2>
      <ul className="album-grid">
        {designs.map((d) => {
          const e = meta.album[d.id];
          const have = got(d);
          return (
            <li key={d.id} className={"album-item" + (have ? "" : " locked")}>
              <DesignCanvas d={d} width={92} height={92} silhouette={!have} label={have ? d.name : "Not torn yet"} />
              <span className="album-name">{have ? d.name : "?"}</span>
              <span className="album-sub">
                {e ? <>torn {e.torn}× · best {e.best} shot{e.best === 1 ? "" : "s"}</> : have ? "beaten" : `act ${d.act}`}
              </span>
            </li>
          );
        })}
      </ul>

      <h2 className="page-h">Boss trophies <small>{trophies.filter((t) => meta.trophies.includes(t.id)).length} / {trophies.length}</small></h2>
      <ul className="trophies">
        {trophies.map((t) => {
          const have = meta.trophies.includes(t.id);
          return (
            <li key={t.id} className={have ? "on" : ""} aria-label={`${t.name}: ${have ? "beaten" : "not beaten yet"}`}>
              <Diamond color={have ? PAPER.gold : SILHOUETTE} size={28} />
              <span><b>{have ? t.name : "???"}</b><small>{have ? t.desc : "Not beaten yet."}</small></span>
            </li>
          );
        })}
      </ul>

      <h2 className="page-h">Achievements <small>{meta.ach.length} / {ACHIEVEMENTS.length}</small></h2>
      <ul className="ach">
        {ACHIEVEMENTS.map((a) => {
          const have = meta.ach.includes(a.id);
          return (
            <li key={a.id} className={have ? "on" : ""}>
              <span className="ach-mark" aria-hidden="true">{have ? "✓" : ""}</span>
              <span><b>{a.name}</b><small>{a.desc}</small></span>
              <span className="sr-only">{have ? "earned" : "not earned"}</span>
            </li>
          );
        })}
      </ul>

      <h2 className="page-h">Stats</h2>
      <ul className="stats">
        <li><span>Runs</span><b>{s.runs}</b></li>
        <li><span>Wins</span><b>{s.wins}</b></li>
        <li><span>Bricks torn in runs</span><b>{s.bricks.toLocaleString()}</b></li>
        <li><span>Deepest stage</span><b>{s.bestDepth || "—"}</b></li>
        <li><span>Longest chain</span><b>{s.maxChain || "—"}</b></li>
        <li><span>Best endless turn</span><b>{s.bestTurn || "—"}</b></li>
        <li><span>Bricks torn in Endless</span><b>{s.endlessBricks.toLocaleString()}</b></li>
        <li><span>Shards</span><b>{meta.shards}</b></li>
      </ul>
    </Page>
  );
}

// ---------- settings ----------

function Seg<T extends string | number | boolean>({ label, value, options, onPick }: { label: string; value: T; options: [T, string][]; onPick: (v: T) => void }) {
  return (
    <div className="set-row">
      <span className="set-label" id={"set-" + label}>{label}</span>
      <div className="seg" role="radiogroup" aria-labelledby={"set-" + label}>
        {options.map(([v, t]) => (
          <button key={String(v)} role="radio" aria-checked={value === v} className={value === v ? "on" : ""} onClick={() => onPick(v)}>{t}</button>
        ))}
      </div>
    </div>
  );
}
const ONOFF: [boolean, string][] = [[true, "On"], [false, "Off"]];

export function SettingsPage({ onBack, onReset }: { onBack: () => void; onReset: () => void }) {
  const s = useSettings();
  const [confirm, setConfirm] = useState(0);
  return (
    <Page title="Settings" onBack={onBack}>
      <section className="settings">
        <Seg label="Sound" value={s.sound} options={ONOFF} onPick={(v) => setSettings({ sound: v })} />
        <Seg label="Music" value={s.music} options={ONOFF} onPick={(v) => setSettings({ music: v })} />
        <Seg label="Starting speed" value={s.speed} options={[[1, "1×"], [2, "2×"]]} onPick={(v) => setSettings({ speed: v })} />
        <Seg label="Speed up long shots" value={s.autoSpeed} options={ONOFF} onPick={(v) => setSettings({ autoSpeed: v })} />
        <Seg label="Aim" value={s.aim} options={[["pull", "Swipe back"], ["point", "Aim at finger"]]} onPick={(v) => setSettings({ aim: v })} />
        <p className="set-note">{s.aim === "pull" ? "Drag down from anywhere: the balls fly the opposite way, so your finger never covers the target." : "Touch where you want the balls to go; slide to adjust. Drag to the bottom edge to cancel."}</p>
        <Seg label="Tray" value={s.leftHanded} options={[[false, "Right-handed"], [true, "Left-handed"]]} onPick={(v) => setSettings({ leftHanded: v })} />
        <Seg label="Motion" value={s.motion} options={[["system", "System"], ["reduced", "Reduced"], ["full", "Full"]]} onPick={(v) => setSettings({ motion: v })} />
        <p className="set-note">System follows your phone's Reduce Motion setting.</p>
      </section>
      <h2 className="page-h">Progress</h2>
      {confirm === 0 && <button className="btn ghost quiet wide" onClick={() => setConfirm(1)}>Reset all progress…</button>}
      {confirm === 1 && (
        <div className="stack">
          <p className="set-note">This deletes your shards, unlocks, album, achievements, bests and any game in progress. Settings stay.</p>
          <button className="btn danger" onClick={() => setConfirm(2)}>Reset everything</button>
          <button className="btn ghost" onClick={() => setConfirm(0)}>Cancel</button>
        </div>
      )}
      {confirm === 2 && (
        <div className="stack">
          <p className="set-note"><b>Are you sure?</b> This can't be undone.</p>
          <button className="btn" onClick={() => { resetProgress(); setConfirm(0); toast("Progress reset", "A fresh sheet of paper."); onReset(); }}>Yes, delete my progress</button>
          <button className="btn ghost" onClick={() => setConfirm(0)}>Keep my progress</button>
        </div>
      )}
    </Page>
  );
}
