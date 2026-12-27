import { useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { arrivals, DIFFICULTIES, newGame, pickColumn, pickPlan, update, WORLD_H, WORLD_W, type Game as GameState, type Tile } from "./sim";
import { describe, snapshot, type Where } from "./feedback";
import { FeedbackSheet } from "./FeedbackSheet";
import { LEVELS, pictureFor } from "./levels";
import { LookSheet } from "./LookSheet";
import { VibrationSheet } from "./VibrationSheet";
import { drawPicture, render } from "./render";
import { drawLitPicture } from "./lit";
import { shades } from "./color";
import { no3D } from "./raymarch";
import { awaitingTile, tileArt, type TileStyle } from "./blocks3d";
import { celebrate, setArrivals, tapped, tick, usesSwitches } from "./haptics";
import * as sound from "./sound";
import type { Settings } from "./storage";

const VISIBLE_ROWS = 3;
/** How long a picked tile takes to fly from the queue into the dock. */
const FLY_MS = 280;

const prefersReducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

interface Props {
  level: number;
  settings: Settings;
  onSettings: (s: Settings) => void;
  onWin: (level: number) => void;
  /** Missing when there's nothing left to play. */
  onNext?: () => void;
  onMenu: () => void;
}

/** Sharpest the board is drawn, for the rest of the visit: 2 once a phone proves too slow for 3. */
let maxDpr = 3;

export function Game({ level, settings, onSettings, onWin, onNext, onMenu }: Props) {
  const gameRef = useRef<GameState>(null as unknown as GameState);
  if (!gameRef.current) gameRef.current = newGame(level);
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;
  const [shake, setShake] = useState(0);
  const g = gameRef.current;
  // Dev only: the live game, for testing from the console.
  if (import.meta.env.DEV) (window as unknown as { __ah: typeof gameRef }).__ah = gameRef;

  // Main loop: simulate on frame time, draw, and buzz for ants reaching home.
  useEffect(() => {
    const canvas = canvasRef.current!;
    const wrap = wrapRef.current!;
    const ctx = canvas.getContext("2d")!;
    let raf = 0;
    let last = performance.now();
    let w = 0, h = 0, dpr = 1;
    let lastSlot = -1;
    const reduced = prefersReducedMotion();
    let slow = 0, timed = 0;
    let said = gameRef.current.finished.length; // colonies whose finish has been heard
    const resize = () => {
      const r = wrap.getBoundingClientRect();
      // Every pixel the screen has (3x on iPhone Pros): blocks are tiny, so it
      // shows. `maxDpr` comes down if the phone can't keep up.
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      // Keep the world's aspect so nothing is cropped.
      const scale = Math.min(r.width / WORLD_W, r.height / WORLD_H);
      w = WORLD_W * scale;
      h = WORLD_H * scale;
      // Setting a canvas's size clears it, so only do it when it changes.
      const cw = Math.round(w * dpr);
      const ch = Math.round(h * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
        // Resizing blanked it: draw now, not next frame, or the board flashes.
        render(ctx, gameRef.current, w, h, dpr, reduced, settingsRef.current);
      }
      // Queue tiles match the dock's blocks: same size and spacing on screen.
      // The queue's height feeds back into the stage's, so ignore sub-pixel
      // changes or the two keep resizing each other every frame.
      const L = gameRef.current.layout;
      const slot = L.slotSize * scale;
      if (Math.abs(slot - lastSlot) >= 0.5) {
        lastSlot = slot;
        const root = wrap.parentElement!;
        root.style.setProperty("--slot", `${slot}px`);
        root.style.setProperty("--slot-gap", `${(L.slotX[1] - L.slotX[0] - L.slotSize) * scale}px`);
      }
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      // Run at 60 fps. ProMotion iPhones fire rAF at 120 Hz, which doubled the
      // work for motion nobody can tell apart; skip every other one there.
      if (now - last < 1000 / 60 - 3) return;
      const gap = now - last;
      const dt = Math.min(0.05, gap / 1000);
      last = now;
      // Judge two seconds at a time, leaving out gaps from pauses and app switches.
      if (dpr > 2 && gap < 100) {
        timed++;
        if (gap > 22) slow++;
        if (timed >= 120) {
          if (slow > 40) {
            maxDpr = 2;
            resize();
          }
          timed = slow = 0;
        }
      }
      const game = gameRef.current;
      if (!pausedRef.current) {
        const speed = settingsRef.current.fast ? 2 : 1;
        const before = game.phase;
        const changed = update(game, dt * speed);
        if (game.homeEvents > 0) {
          game.homeEvents = 0;
          if (settingsRef.current.haptics) tick();
          sound.plip();
        }
        if (game.finished.length < said) said = 0; // restarted
        if (game.finished.length > said) sound.done(game.finished.slice(said).some((f) => f.last));
        said = game.finished.length;
        if (game.phase === "won" && before !== "won") {
          if (settingsRef.current.haptics) celebrate();
          sound.win();
          onWin(game.levelIndex);
        }
        if (game.phase === "stuck" && before !== "stuck") sound.bump();
        if (changed) rerender();
      }
      render(ctx, game, w, h, dpr, reduced, settingsRef.current);
    };
    raf = requestAnimationFrame(frame);
    // iPhones: each tap times buzzes for ants about to land (haptics.ts).
    setArrivals(() => (pausedRef.current ? [] : arrivals(gameRef.current).map((s) => (s * 1000) / (settingsRef.current.fast ? 2 : 1))));
    return () => {
      setArrivals(null);
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
    // onWin is stable enough for one level; the game resets via key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pick = (col: number, el: HTMLElement, buzzed = false) => {
    sound.unlock();
    const reduced = prefersReducedMotion();
    const speed = settings.fast ? 2 : 1;
    // A linked tile takes its partner with it; measure both before they move.
    const plan = pickPlan(g, col) ?? [];
    const root = el.closest(".queue");
    const els = plan.map(({ tile }) => (tile.id === Number(el.dataset.id) ? el : root?.querySelector<HTMLElement>(`[data-id="${tile.id}"]`) ?? null));
    const froms = els.map((e) => e?.getBoundingClientRect() ?? null);
    const slots = pickColumn(g, col, reduced ? 0 : (FLY_MS / 1000) * speed);
    if (slots.length) {
      sound.pick();
      if (settings.haptics && !buzzed) tick("strong");
      if (!reduced) slots.forEach((slot, k) => { const e = els[k], f = froms[k]; if (e && f) flyToDock(e, f, slot); });
    } else {
      sound.bump();
      setShake((n) => n + 1);
    }
    rerender();
  };

  /** Fly a copy of the tapped tile down into its dock slot on the canvas. */
  const flyToDock = (el: HTMLElement, from: DOMRect, slot: number) => {
    const canvas = canvasRef.current;
    if (!canvas || typeof el.animate !== "function") return;
    const c = canvas.getBoundingClientRect();
    const k = c.width / WORLD_W;
    const L = g.layout;
    const to = { x: c.left + L.slotX[slot] * k, y: c.top + L.dockY * k, size: L.slotSize * k };
    const ghost = el.cloneNode(true) as HTMLElement;
    const cs = getComputedStyle(el);
    Object.assign(ghost.style, {
      position: "fixed",
      left: `${from.left}px`,
      top: `${from.top}px`,
      width: `${from.width}px`,
      height: `${from.height}px`,
      margin: "0",
      fontSize: cs.fontSize,
      borderRadius: cs.borderRadius,
      opacity: "1",
      zIndex: "5",
      pointerEvents: "none",
      transformOrigin: "0 0",
    });
    ghost.removeAttribute("data-id");
    document.body.appendChild(ghost);
    const dx = to.x - from.left;
    const dy = to.y - from.top;
    const sc = to.size / from.width;
    const anim = ghost.animate(
      [
        { transform: "translate(0, 0) scale(1)" },
        { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 30}px) scale(${(1 + sc) / 2 + 0.08})`, offset: 0.55 },
        { transform: `translate(${dx}px, ${dy}px) scale(${sc})` },
      ],
      { duration: FLY_MS, easing: "cubic-bezier(.3,.7,.4,1)" },
    );
    anim.onfinish = () => ghost.remove();
    anim.oncancel = () => ghost.remove();
  };

  const [feedback, setFeedback] = useState<Where | null>(null);
  const [look, setLook] = useState(false);
  const [vibe, setVibe] = useState(false);
  // The win sheet waits a moment, so the last block and the confetti are seen.
  const [cheered, setCheered] = useState(false);
  const isWon = g.phase === "won";
  useEffect(() => {
    if (!isWon) return setCheered(false);
    const id = window.setTimeout(() => setCheered(true), prefersReducedMotion() ? 0 : 900);
    return () => window.clearTimeout(id);
  }, [isWon]);
  // Turned sideways: the cover hides the board, so pause (see main.tsx).
  useEffect(() => {
    const side = matchMedia("(orientation: landscape) and (max-height: 540px) and (pointer: coarse)");
    const check = () => { if (side.matches) setPaused(true); };
    check();
    side.addEventListener("change", check);
    return () => side.removeEventListener("change", check);
  }, []);
  const openFeedback = () =>
    setFeedback({
      ctx: describe(gameRef.current, `Level ${level + 1} ${LEVELS[level].name}`, `${settings.ant}/${settings.tile}/${settings.block}${settings.fast ? " 2x" : ""}`),
      shot: snapshot(canvasRef.current),
    });
  const feedbackButton = <button className="btn btn--ghost btn--sm" onClick={openFeedback}>Send feedback</button>;

  const restart = () => {
    gameRef.current = newGame(level);
    rerender();
  };

  const def = LEVELS[level];
  const mode = DIFFICULTIES.find((d) => d.id === def.difficulty)!;

  return (
    <div className="game">
      <header className="hud">
        <button className="icon-btn" aria-label="Pause" onClick={() => setPaused(true)}>
          <span className="pause-glyph" />
        </button>
        <div className="hud__title">
          <div className="hud__level">Level {level + 1}</div>
          <div className="hud__name">{def.name} · <b className={`mode mode--${mode.id}`}>{mode.name}</b></div>
        </div>
        <button
          className={`speed-btn ${settings.fast ? "speed-btn--on" : ""}`}
          aria-pressed={settings.fast}
          onClick={() => onSettings({ ...settings, fast: !settings.fast })}
        >
          ▶▶ 2x
        </button>
      </header>

      <div className="stage" ref={wrapRef}>
        <canvas ref={canvasRef} />
      </div>

      <Queue columns={g.columns} colors={g.pic.colors} onPick={pick} shake={shake} look={settings.tile} switches={settings.haptics && usesSwitches()} />

      {isWon && cheered && (
        <Overlay>
          <h2>Picture cleared!</h2>
          <div className="prize"><PictureThumb level={level} size={220} /></div>
          <p className="muted">{def.name} is safely underground.</p>
          {onNext && <button className="btn btn--primary" onClick={onNext}>Next picture</button>}
          <button className="btn btn--ghost" onClick={onMenu}>Menu</button>
          {feedbackButton}
        </Overlay>
      )}
      {g.phase === "stuck" && (
        <Overlay>
          <h2>Out of room</h2>
          <p className="muted">Every colony in the dock is waiting for blocks it can't reach. It's the same puzzle each time, and it can be solved.</p>
          <button className="btn btn--primary" onClick={restart}>Try again</button>
          <button className="btn btn--ghost" onClick={onMenu}>Menu</button>
          {feedbackButton}
        </Overlay>
      )}
      {paused && g.phase === "playing" && (
        <Overlay>
          <h2>Paused</h2>
          <button className="btn btn--primary" onClick={() => setPaused(false)}>Resume</button>
          <div className="toggles">
          <label className="toggle">
            {/* A native switch on iPhones: it buzzes when toggled, if the phone can. */}
            <input type="checkbox" {...{ switch: "" }} checked={settings.haptics} onChange={(e) => onSettings({ ...settings, haptics: e.target.checked })} />
            Vibration
          </label>
          <label className="toggle">
            <input type="checkbox" checked={settings.sound} onChange={(e) => onSettings({ ...settings, sound: e.target.checked })} />
            Sound
          </label>
          </div>
          <button className="btn btn--soft" onClick={() => setLook(true)}>Change the look</button>
          <button className="btn btn--ghost" onClick={() => setVibe(true)}>Test vibration</button>
          <button className="btn btn--ghost" onClick={() => { setPaused(false); restart(); }}>Restart level</button>
          <button className="btn btn--ghost" onClick={onMenu}>Menu</button>
          {feedbackButton}
        </Overlay>
      )}
      {look && <LookSheet settings={settings} onSettings={onSettings} onClose={() => setLook(false)} />}
      {vibe && <VibrationSheet haptics={settings.haptics} onClose={() => setVibe(false)} />}
      {feedback && <FeedbackSheet where={feedback} onClose={() => setFeedback(null)} />}
    </div>
  );
}

function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <div className="overlay">
      <div className="sheet">{children}</div>
    </div>
  );
}

export function PictureThumb({ level, size }: { level: number; size: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    c.width = size * dpr;
    c.height = size * dpr;
    const ctx = c.getContext("2d")!;
    // Flat at once, then properly lit as soon as the shader can.
    ctx.scale(dpr, dpr);
    drawPicture(ctx, pictureFor(level), 0, 0, size, size);
    // (Menu cards stay flat: under ~10 pixels a block, light only muddies the colours.)
    if (size < 150) return;
    let tries = 0, timer = 0;
    const light = () => {
      if (!drawLitPicture(ctx, pictureFor(level), Math.round(size * dpr)) && ++tries < 80 && !no3D()) timer = window.setTimeout(light, 60);
    };
    timer = window.setTimeout(light);
    return () => clearTimeout(timer);
  }, [level, size]);
  return <canvas ref={ref} style={{ width: size, height: size }} className="thumb" />;
}

/** Queue of colonies; only the front row can be tapped. Moves animate with FLIP. */
function Queue({ columns, colors, onPick, shake, look, switches }: { columns: Tile[][]; colors: string[]; onPick: (c: number, el: HTMLElement, buzzed?: boolean) => void; shake: number; look: TileStyle; switches: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const prev = useRef(new Map<number, DOMRect>());
  const linkRef = useRef<SVGSVGElement>(null);
  const [, redraw] = useReducer((n: number) => n + 1, 0);

  // Tiles change size with the stage (--slot), after React has laid them out:
  // place the link bars again when they do.
  useEffect(() => {
    const ro = new ResizeObserver(() => redraw());
    ro.observe(ref.current!);
    return () => ro.disconnect();
  }, []);

  // 3D tiles show as Classic until their sprites are ready.
  const waiting = awaitingTile(tileArt(look, colors[0]));
  useEffect(() => {
    if (!waiting) return;
    const id = setInterval(redraw, 60);
    return () => clearInterval(id);
  }, [waiting]);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    // Bars between linked tiles, drawn from where the tiles end up.
    const svg = linkRef.current;
    if (svg) {
      // Laid-out positions, not getBoundingClientRect: tiles may be mid-slide
      // (FLIP) or pressed, and the bars belong where they'll come to rest.
      const at = (el: HTMLElement) => {
        let x = el.offsetWidth / 2, y = el.offsetHeight / 2;
        for (let n: HTMLElement | null = el; n && n !== root; n = n.offsetParent as HTMLElement | null) {
          x += n.offsetLeft;
          y += n.offsetTop;
        }
        return { x, y };
      };
      const lines: string[] = [];
      const seen = new Set<number>();
      root.querySelectorAll<HTMLElement>("[data-link]").forEach((el) => {
        const id = Number(el.dataset.id);
        const other = Number(el.dataset.link);
        if (seen.has(other)) return;
        seen.add(id);
        const o = root.querySelector<HTMLElement>(`[data-id="${other}"]`);
        if (!o) return;
        const { x: ax, y: ay } = at(el);
        const { x: bx, y: by } = at(o);
        // Edge to edge across the gap: the bar's round ends overlap each tile
        // enough to read as a clamp without reaching the numbers.
        const len = Math.hypot(bx - ax, by - ay) || 1;
        const inset = Math.min(el.offsetWidth * 0.47, len / 2 - 2);
        const ux = (bx - ax) / len, uy = (by - ay) / len;
        const x1 = ax + ux * inset, y1 = ay + uy * inset, x2 = bx - ux * inset, y2 = by - uy * inset;
        const seg = `x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"`;
        lines.push(`<line class="links__edge" ${seg} /><line class="links__bar" ${seg} />`);
      });
      svg.innerHTML = lines.join("");
    }
    const next = new Map<number, DOMRect>();
    const reduced = prefersReducedMotion();
    root.querySelectorAll<HTMLElement>("[data-id]").forEach((el) => {
      const id = Number(el.dataset.id);
      const box = el.getBoundingClientRect();
      next.set(id, box);
      const old = prev.current.get(id);
      if (old && !reduced && typeof el.animate === "function") {
        const dx = old.left - box.left;
        const dy = old.top - box.top;
        if (dx || dy) {
          el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }], {
            duration: 220,
            easing: "cubic-bezier(.2,.8,.3,1)",
          });
        }
      }
    });
    prev.current = next;
  });

  return (
    <div className={`queue ${shake ? `queue--shake${shake % 2}` : ""}`} ref={ref}>
      <svg className="links" ref={linkRef} aria-hidden="true" />
      {columns.map((col, c) => {
        const deck = Math.min(4, Math.max(0, col.length - VISIBLE_ROWS));
        return (
          <div className="qcol" key={c}>
            {switches && col.length > 0 && (
              <input
                type="checkbox"
                {...{ switch: "" }}
                className="qcol__switch"
                tabIndex={-1}
                aria-hidden="true"
                onClick={(e) => {
                  const tile = e.currentTarget.parentElement!.querySelector<HTMLElement>(".tile--front");
                  sound.unlock();
                  tapped();
                  // After the switch has toggled (and buzzed), not during.
                  setTimeout(() => tile && onPick(c, tile, true));
                }}
              />
            )}
            {Array.from({ length: VISIBLE_ROWS }, (_, r) => {
              const t = col[r];
              if (!t) return <div key={`empty-${r}`} className={`tile tile--r${r} tile--empty`} />;
              // Some colonies behind the front row keep their colour secret.
              const hidden = !!t.hidden && r > 0;
              const hex = hidden ? "#c8b8a8" : colors[t.color];
              const sh = shades(hex);
              const art = tileArt(look, hex);
              const linked = t.link !== undefined;
              // A partner out of view (in the deck) gets a chain mark instead of a bar.
              const far = linked && !columns.some((cc) => cc.slice(0, VISIBLE_ROWS).some((x) => x.id === t.link));
              return (
                <button
                  key={t.id}
                  data-id={t.id}
                  data-link={linked && !far ? t.link : undefined}
                  className={`tile tile--r${r} ${r === 0 ? "tile--front" : "tile--back"}${hidden ? " tile--hidden" : ""}${far ? " tile--far" : ""}${art ? ` tile--3d tile--${look}` : ""}`}
                  style={art ? undefined : { background: `linear-gradient(${sh.light}, ${hex} 38%)`, boxShadow: `inset 0 -7px 0 ${sh.dark}, 0 3px 4px rgba(70, 35, 10, 0.28)` }}
                  disabled={r !== 0}
                  onClick={(e) => onPick(c, e.currentTarget)}
                  aria-label={`${t.count} ants${hidden ? ", colour hidden" : ""}${linked ? ", linked" : ""}`}
                >
                  {art && <i className="tile__art" style={{ backgroundImage: `url(${art.url})` }} />}
                  <span>{t.count}</span>
                </button>
              );
            })}
            {/* Colonies further back show as a stack of cards, not a number. */}
            <div className="deck" aria-label={deck ? `${col.length - VISIBLE_ROWS} more colonies` : undefined}>
              {Array.from({ length: deck }, (_, k) => (
                <span key={k} className="deck__card" style={{ width: `${74 - k * 9}%` }} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
