import { useEffect, useReducer, useRef, useState } from "react";
import { Board } from "./Board";
import { type Kind, applyReward, rollRewards } from "./game/content";
import { sfx } from "./game/audio";
import { CELL, DANGER_ROW, type EndlessState, buildEndless, endTurn, rowY } from "./game/endless";
import { rng } from "./game/geom";
import { volley } from "./game/run";
import { loadBest, recordBest, saveEndless } from "./storage";
import { Coin, Diamond, Hud, RewardCard, Sheet, Tray } from "./ui";
import { PauseSheet } from "./PauseSheet";

export function EndlessGame({ initial, onExit, onNew }: { initial: EndlessState; onExit: () => void; onNew: () => void }) {
  const st = useRef(initial).current;
  const [, force] = useReducer((x: number) => x + 1, 0);
  const [sim, setSim] = useState(() => buildEndless(st));
  const [drop, setDrop] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const [best, setBest] = useState(() => loadBest().endless);
  const [rerolls, setRerolls] = useState(0);

  const persist = () => saveEndless(st.over ? null : st);
  useEffect(persist, []);

  const onFire = (angle: number) => {
    if (st.over || st.rewards.length) return;
    sim.fire(angle, volley(st.loadout, st.order));
    force();
  };

  const onDone = () => {
    const r = endTurn(st, sim);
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

  const front = (k: Kind) => {
    st.order = [k, ...st.order.filter((x) => x !== k)];
    persist();
    force();
  };

  const pick = (i: number | null) => {
    if (i == null) st.coins += 5;
    else applyReward(st.rewards[i], st.loadout, st.perks);
    st.rewards = [];
    setRerolls(0);
    persist();
    force();
  };

  const reroll = () => {
    const price = 3 + rerolls * 3;
    if (st.coins < price) return;
    st.coins -= price;
    st.rewards = rollRewards(st.perks, rng(st.seed + st.turn * 31 + (rerolls + 1) * 7), "endless");
    setRerolls(rerolls + 1);
    persist();
    force();
  };

  const danger = sim.bricks.some((b) => b.alive && (b.row ?? 0) >= DANGER_ROW) ? { y0: rowY(DANGER_ROW), y1: rowY(DANGER_ROW + 1) } : null;
  const count = volley(st.loadout, st.order).length;
  const turn = st.over ? st.turn - 1 : st.turn;

  return (
    <div className="game">
      <Hud
        label={`Endless · best ${Math.max(best, st.over ? turn : 0)}`}
        title={`Turn ${turn}`}
        onPause={() => setPaused(true)}
        right={
          <>
            <div className="hud-row"><Diamond color="#e63946" size={13} /> <span className="coins">{count} balls</span></div>
            <div className="hud-row"><span className="coins">{st.coins} <Coin /></span></div>
          </>
        }
      />
      <div className="board-area">
        <Board sim={sim} count={count} sight={st.perks.sight ?? 0} canAim={!paused && !st.over && !st.rewards.length} speed={paused ? 0 : speed} onFire={onFire} onDone={onDone} dropFrom={drop} danger={danger} />
        {danger && !sim.busy && <div className="hint warn">A brick is one row from the bottom</div>}
      </div>
      <Tray loadout={st.loadout} order={st.order} perks={st.perks} onFront={front} busy={sim.busy} speed={speed} onSpeed={() => setSpeed(speed > 1 ? 1 : 2)} onRecall={() => sim.recall()} />

      {st.rewards.length > 0 && !st.over && (
        <Sheet title={`Turn ${st.turn}: pick one`} sub="Every 10 turns you get a reward.">
          <div className="cards">{st.rewards.map((r, i) => <RewardCard key={i} r={r} onPick={() => pick(i)} />)}</div>
          <div className="row">
            <button className="btn ghost" disabled={st.coins < 3 + rerolls * 3} onClick={reroll}>Reroll · {3 + rerolls * 3} <Coin /></button>
            <button className="btn ghost" onClick={() => pick(null)}>Skip · +5 <Coin /></button>
          </div>
        </Sheet>
      )}

      {st.over && (
        <Sheet title="The paper reached the floor" sub={`You lasted ${turn} turns.${turn >= best ? " A new best!" : ` Best: ${best}.`}`}>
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
