import { useEffect, useReducer, useRef, useState } from "react";
import { Board } from "./Board";
import { type Kind, applyReward, rollRewards } from "./game/content";
import { sfx } from "./game/audio";
import { CELL, DANGER_ROW, type EndlessState, type TurnResult, buildEndless, endTurn, endlessVolley, rowY } from "./game/endless";
import { rng } from "./game/geom";
import { award } from "./game/meta";
import { setMusicAct } from "./game/music";
import { getSettings } from "./settings";
import { loadBest, loadMeta, recordBest, saveEndless, saveMeta } from "./storage";
import { Coin, Diamond, Hud, RewardCard, Sheet, Tray } from "./ui";
import { PauseSheet } from "./PauseSheet";

/** Speed style: the rows drop on their own after this long without a shot. */
const SPEED_MS = 8000;

export function EndlessGame({ initial, onExit, onNew }: { initial: EndlessState; onExit: () => void; onNew: () => void }) {
  const st = useRef(initial).current;
  const [, force] = useReducer((x: number) => x + 1, 0);
  const [sim, setSim] = useState(() => buildEndless(st));
  const [drop, setDrop] = useState(0);
  const [speed, setSpeed] = useState<number>(() => getSettings().speed);
  const [paused, setPaused] = useState(false);
  const [best, setBest] = useState(() => loadBest().endless);
  const [rerolls, setRerolls] = useState(0);
  const [left, setLeft] = useState(SPEED_MS);
  const remain = useRef(SPEED_MS);

  const persist = () => saveEndless(st.over ? null : st);
  useEffect(persist, []);
  useEffect(() => setMusicAct(0), []);

  /** Shared by a finished shot and a speed-timer drop. */
  const afterTurn = (r: TurnResult) => {
    const meta = loadMeta();
    if (r.broken) {
      meta.stats.endlessBricks += r.broken;
      meta.stats.bricks += r.broken;
      meta.stats.maxChain = Math.max(meta.stats.maxChain, r.broken);
      if (r.broken >= 50) award(meta, "chain50");
      if (r.broken >= 100) award(meta, "chain100");
      if (meta.stats.bricks >= 1000) award(meta, "bricks1k");
      if (meta.stats.bricks >= 10000) award(meta, "bricks10k");
    }
    if (r.bossRow) award(meta, "bossrow");
    const reached = st.over ? st.turn - 1 : st.turn;
    meta.stats.bestTurn = Math.max(meta.stats.bestTurn, reached);
    if (reached >= 25) award(meta, "end25");
    if (reached >= 50) award(meta, "end50");
    if (reached >= 100) award(meta, "end100");
    saveMeta();

    remain.current = SPEED_MS;
    setLeft(SPEED_MS);
    if (r.gameOver) {
      sfx.fail();
      setBest(recordBest({ endless: st.turn - 1 }).endless);
    } else {
      setDrop(-CELL);
      setSim(buildEndless(st));
    }
    persist();
    force();
  };

  const onFire = (angle: number) => {
    if (st.over || st.rewards.length) return;
    sim.fire(angle, endlessVolley(st));
    remain.current = SPEED_MS;
    setLeft(SPEED_MS);
    force();
  };

  const onDone = () => afterTurn(endTurn(st, sim));

  // Speed style: a real-time countdown while aiming (not rAF, which hidden tabs pause).
  const aiming = st.style === "speed" && !sim.busy && !st.rewards.length && !paused && !st.over;
  const timeUp = useRef(() => {});
  timeUp.current = () => afterTurn(endTurn(st, sim, false));
  useEffect(() => {
    if (!aiming) return;
    let last = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      remain.current -= now - last;
      last = now;
      if (remain.current <= 0) {
        clearInterval(id);
        timeUp.current();
      } else setLeft(remain.current);
    }, 200);
    return () => clearInterval(id);
  }, [aiming, sim]);

  const front = (k: Kind) => {
    st.order = [k, ...st.order.filter((x) => x !== k)];
    persist();
    force();
  };

  const pick = (i: number | null) => {
    if (i == null) st.coins += 5;
    else applyReward(st.rewards[i], st.loadout, st.perks, st.upgrades);
    st.rewards = [];
    st.bossReward = false;
    setRerolls(0);
    persist();
    force();
  };

  const reroll = () => {
    const price = 3 + rerolls * 3;
    if (st.coins < price) return;
    const rand = rng(st.seed + st.turn * 31 + (rerolls + 1) * 7);
    const next = rollRewards(st.perks, rand, st.pool, { mode: "endless", boss: st.bossReward, upgrades: st.upgrades, owned: st.loadout });
    if (!next.length) return;
    st.coins -= price;
    st.rewards = next;
    setRerolls(rerolls + 1);
    persist();
    force();
  };

  const danger = sim.bricks.some((b) => b.alive && (b.row ?? 0) >= DANGER_ROW) ? { y0: rowY(DANGER_ROW), y1: rowY(DANGER_ROW + 1) } : null;
  const count = endlessVolley(st).length;
  const turn = st.over ? st.turn - 1 : st.turn;
  const secs = Math.ceil(left / 1000);

  return (
    <div className="game">
      <Hud
        label={`Endless · best ${Math.max(best, st.over ? turn : 0)}`}
        title={`Turn ${turn}`}
        onPause={() => setPaused(true)}
        right={
          <>
            {st.style === "speed" && !st.over && (
              <div className="hud-row"><span className="coins" style={secs <= 3 ? { color: "var(--red)" } : undefined}>{secs}s</span></div>
            )}
            <div className="hud-row"><Diamond color="#e63946" size={13} /> <span className="coins">{count} balls</span></div>
            <div className="hud-row"><span className="coins">{st.coins} <Coin /></span></div>
          </>
        }
      />
      <div className="board-area">
        <Board sim={sim} count={count} sight={(st.perks.sight ?? 0) + 3 * (st.perks.inkMaster ?? 0)}
          canAim={!paused && !st.over && !st.rewards.length} speed={paused ? 0 : speed} onFire={onFire} onDone={onDone} dropFrom={drop} danger={danger} />
        {danger && !sim.busy && <div className="hint warn">A brick is one row from the bottom</div>}
      </div>
      <Tray loadout={st.loadout} order={st.order} perks={st.perks} upgrades={st.upgrades} onFront={front} busy={sim.busy} speed={speed}
        onSpeed={() => setSpeed(speed > 1 ? 1 : 2)} onRecall={() => sim.recall()} />

      {st.rewards.length > 0 && !st.over && (
        <Sheet title={st.bossReward ? `Turn ${st.turn}: Boss relic` : `Turn ${st.turn}: pick one`}
          sub={st.bossReward ? "Every 50 turns, a boss relic." : "Every 10 turns you get a reward."}>
          <div className="cards">{st.rewards.map((r, i) => <RewardCard key={i} r={r} onPick={() => pick(i)} />)}</div>
          <div className="row">
            <button className="btn ghost" disabled={st.coins < 3 + rerolls * 3} onClick={reroll}>Reroll · {3 + rerolls * 3} <Coin /></button>
            <button className="btn ghost" onClick={() => pick(null)}>Skip · +5 <Coin /></button>
          </div>
        </Sheet>
      )}

      {st.over && (
        <Sheet title="The paper reached the floor" sub={turn >= best ? "A new best!" : undefined}>
          <ul className="stats">
            <li><span>Turn reached</span><b>{turn}</b></li>
            <li><span>Best</span><b>{Math.max(best, turn)}</b></li>
            <li><span>Bricks torn</span><b>{st.stats.broken.toLocaleString()}</b></li>
            <li><span>Best shot</span><b>{st.stats.maxChain} torn</b></li>
            <li><span>Boss rows torn</span><b>{st.stats.bossRows}</b></li>
          </ul>
          <div className="row">
            <button className="btn ghost" onClick={onExit}>Menu</button>
            <button className="btn" onClick={onNew}>Play again</button>
          </div>
        </Sheet>
      )}

      {paused && (
        <PauseSheet onResume={() => setPaused(false)} quitLabel="Save and quit"
          onQuit={() => { if (sim.busy) { sim.recall(); onDone(); } persist(); onExit(); }}
          onAbandon={() => { saveEndless(null); onExit(); }} />
      )}
    </div>
  );
}
