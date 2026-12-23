import { useEffect, useReducer, useRef, useState } from "react";
import { Board } from "./Board";
import { type Kind, applyReward } from "./game/content";
import type { Brick } from "./game/engine";
import { sfx } from "./game/audio";
import { fmt } from "./game/render";
import {
  type ClearResult, type RunState, type StageInfo, advance, bossTurn, buildStage, currentPlan, healPrice, rerollPrice,
  rerollRewards, saveProgress, shotsFor, stageCleared, stageFailed, volley,
} from "./game/run";
import { recordBest, saveRun } from "./storage";
import { Coin, Diamond, Heart, Hud, RewardCard, Sheet, Tray } from "./ui";
import { PauseSheet } from "./PauseSheet";

type Banner = { kind: "fail"; over: boolean } | null;

export function RunGame({ initial, onExit, onNewRun }: { initial: RunState; onExit: () => void; onNewRun: () => void }) {
  const run = useRef(initial).current;
  const [, force] = useReducer((x: number) => x + 1, 0);
  const [info, setInfo] = useState<StageInfo | null>(() => (run.phase === "stage" ? buildStage(run) : null));
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const [banner, setBanner] = useState<Banner>(null);
  const [cleared, setCleared] = useState<ClearResult | null>(null);

  const persist = () => saveRun(run.phase === "over" ? null : run);
  useEffect(persist, []);

  const plan = currentPlan(run);
  const shots = shotsFor(run);
  const sim = info?.sim;

  const nextStage = () => {
    setInfo(run.phase === "stage" ? buildStage(run) : null);
    persist();
    force();
  };

  const onFire = (angle: number) => {
    if (!sim || run.shotsUsed >= shots || banner) return;
    sim.fire(angle, volley(run.loadout, run.order));
    run.shotsUsed++;
    persist();
    force();
  };

  const onDone = () => {
    if (!sim || !info) return;
    sim.burnTick();
    run.coins += sim.stats.coins * 3 + Math.floor(sim.stats.broken / 4) * (run.perks.salvage ?? 0);
    run.loadout.basic += sim.stats.plus;
    if (sim.cleared) {
      const res = stageCleared(run, sim, plan.kind);
      sfx.clear();
      setCleared(res);
      recordBest({ floor: run.floor, stages: run.stats.stages });
    } else if (run.shotsUsed >= shots) {
      const r = stageFailed(run);
      sfx.fail();
      setBanner({ kind: "fail", over: r === "over" });
      if (r === "over") recordBest({ floor: run.floor, stages: run.stats.stages });
    } else {
      bossTurn(info.boss);
      saveProgress(run, sim);
    }
    persist();
    force();
  };

  const quit = () => {
    if (sim?.busy) { sim.recall(); onDone(); }
    persist();
    onExit();
  };

  const front = (k: Kind) => {
    run.order = [k, ...run.order.filter((x) => x !== k)];
    persist();
    force();
  };

  const pick = (i: number | null) => {
    if (i == null) run.coins += 5;
    else applyReward(run.rewards[i], run.loadout, run.perks);
    setCleared(null);
    advance(run);
    nextStage();
  };

  const left = shots - run.shotsUsed;
  const label = `Floor ${run.floor} · ${plan.kind === "boss" ? "Boss" : plan.kind === "shop" ? "Shop" : `Fold ${run.stage + 1} of 5`}`;

  return (
    <div className="game">
      <Hud
        label={label}
        title={info?.name ?? (run.phase === "shop" ? "Paper Shop" : "Cleared")}
        onPause={() => setPaused(true)}
        right={
          <>
            <div className="hud-row" aria-label={`${left} shots left`}>
              {Array.from({ length: shots }, (_, i) => <Diamond key={i} color={i < left ? "#e63946" : "#d8cdb9"} size={13} />)}
            </div>
            <div className="hud-row">
              {Array.from({ length: run.maxHearts }, (_, i) => <Heart key={i} on={i < run.hearts} />)}
              <span className="coins">{run.coins} <Coin /></span>
            </div>
          </>
        }
      />
      <div className="board-area">
        {sim && (
          <Board
            sim={sim}
            count={volley(run.loadout, run.order).length}
            sight={run.perks.sight ?? 0}
            canAim={!paused && !banner && !cleared && left > 0}
            speed={paused ? 0 : speed}
            onFire={onFire}
            onDone={onDone}
          />
        )}
        {info?.boss && <BossBar boss={info.boss} />}
        {sim && !sim.busy && run.shotsUsed === 0 && !banner && run.stats.stages === 0 && run.floor === 1 && <div className="hint">Drag back anywhere to aim · let go to fire</div>}
      </div>
      <Tray loadout={run.loadout} order={run.order} perks={run.perks} onFront={front} busy={!!sim?.busy} speed={speed} onSpeed={() => setSpeed(speed > 1 ? 1 : 2)} onRecall={() => sim?.recall()} />

      {run.phase === "reward" && (
        <Sheet
          title={cleared ? "Stage cleared" : "Pick a reward"}
          sub={cleared && <span className="coin-lines">{cleared.parts.map(([t, n]) => <span key={t}>{t} <b>+{n}</b></span>)}</span>}
        >
          <div className="cards">
            {run.rewards.map((r, i) => <RewardCard key={i} r={r} onPick={() => pick(i)} />)}
          </div>
          <div className="row">
            <button className="btn ghost" disabled={run.coins < rerollPrice(run)} onClick={() => { rerollRewards(run); persist(); force(); }}>
              Reroll · {rerollPrice(run)} <Coin />
            </button>
            <button className="btn ghost" onClick={() => pick(null)}>Skip · +5 <Coin /></button>
          </div>
          <p className="sheet-foot">You have {run.coins} coins · next: {nextName(run)}</p>
        </Sheet>
      )}

      {run.phase === "shop" && (
        <Sheet title="Paper Shop" sub={<>Spend coins before the boss. You have <b>{run.coins}</b> <Coin /></>}>
          <div className="cards">
            {run.shop.map((s, i) => (
              <RewardCard key={i} r={s.item} price={s.price} sold={s.sold} disabled={run.coins < s.price} onPick={() => {
                if (run.coins < s.price || s.sold) return;
                run.coins -= s.price; s.sold = true; applyReward(s.item, run.loadout, run.perks); persist(); force();
              }} />
            ))}
          </div>
          <div className="row">
            <button className="btn ghost" disabled={run.hearts >= run.maxHearts || run.coins < healPrice(run)} onClick={() => { run.coins -= healPrice(run); run.hearts++; persist(); force(); }}>
              <Heart on /> Mend a heart · {healPrice(run)} <Coin />
            </button>
            <button className="btn" onClick={() => { advance(run); nextStage(); }}>To the boss</button>
          </div>
        </Sheet>
      )}

      {banner?.kind === "fail" && !banner.over && (
        <Sheet title="Out of shots" sub="You lose a heart. The picture folds back up: try again.">
          <div className="row"><button className="btn" onClick={() => { setBanner(null); nextStage(); }}>Try again</button></div>
        </Sheet>
      )}

      {(run.phase === "over" || banner?.over) && (
        <Sheet title="Run over" sub={`You reached floor ${run.floor}, ${run.stats.stages} stage${run.stats.stages === 1 ? "" : "s"} cleared.`}>
          <ul className="stats">
            <li><span>Bosses beaten</span><b>{run.stats.bosses}</b></li>
            <li><span>Bricks torn</span><b>{fmt(run.stats.broken)}</b></li>
            <li><span>Volley</span><b>{volley(run.loadout, run.order).length} balls</b></li>
          </ul>
          <div className="row">
            <button className="btn ghost" onClick={() => { saveRun(null); onExit(); }}>Menu</button>
            <button className="btn" onClick={() => { saveRun(null); onNewRun(); }}>New run</button>
          </div>
        </Sheet>
      )}

      {paused && (
        <PauseSheet onResume={() => setPaused(false)} onQuit={quit} quitLabel="Save and quit"
          onAbandon={() => { saveRun(null); onExit(); }} />
      )}
    </div>
  );
}

function nextName(run: RunState): string {
  const n = run.plan[run.stage + 1];
  if (!n) return `floor ${run.floor + 1}`;
  return n.kind === "shop" ? "shop" : n.kind === "boss" ? "boss" : "fight";
}

function BossBar({ boss }: { boss: Brick }) {
  const [hp, setHp] = useState(boss.hp);
  useEffect(() => {
    const id = window.setInterval(() => setHp(boss.alive ? boss.hp : 0), 100);
    return () => window.clearInterval(id);
  }, [boss]);
  if (hp <= 0) return null;
  return (
    <div className="boss" aria-label={`Boss ${Math.ceil(hp)} of ${boss.max}`}>
      <span>Boss · heals 8% a shot</span>
      <div className="boss-bar"><div style={{ transform: `scaleX(${hp / boss.max})` }} /></div>
    </div>
  );
}
