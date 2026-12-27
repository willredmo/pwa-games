import { useEffect, useReducer, useRef, useState } from "react";
import { Board } from "./Board";
import { MapView } from "./MapView";
import { CREASES, KINDS, KIND_ORDER, PERKS, type Kind, type PerkId } from "./game/content";
import type { Brick } from "./game/engine";
import { sfx } from "./game/audio";
import { setMusicAct } from "./game/music";
import { fmt } from "./game/render";
import { INTENTS, bossById, envById, intentOf } from "./game/boss";
import { eventById } from "./game/events";
import { BOSSES } from "./game/boss";
import { award, recordTorn, today } from "./game/meta";
import { PLANS } from "./game/daily";
import {
  actName, MOD_INFO, type RunState, type ShotResult, type StageInfo, buildStage, buyShop, canMend, chooseEvent, chooseNode, gain, healPrice,
  leaveNode, removeKind, removePrice, rerollPrice, rerollRewards, rest, shotDone, shotsFor, takeReward, upgradable, volley,
} from "./game/run";
import { loadMeta, recordBest, saveMeta, saveRun } from "./storage";
import { Coin, Diamond, Heart, Hud, RewardCard, Sheet, Tray, toast } from "./ui";
import { PauseSheet } from "./PauseSheet";
import { getSettings } from "./settings";

const ROMAN = ["", "I", "II", "III", "IV"];
const BRICK_TIPS: Record<string, string> = {
  arm: "Card stock: always 1 damage per hit (Heavy and Bomb 2).", tnt: "Firecracker: explodes when torn.", purse: "Coin purse: drops coins when torn.",
  regen: "Folded paper: heals after a shot that misses it.", foil: "Foil: the shiny edge blocks hits from that side.", ink: "Ink: while it stands, your aim guide is short.",
  seed: "Seed packet: sprouts three small bricks when torn.", ghost: "Ghost paper: only solid every other shot.", mirror: "Mirror: the first ball to hit it each shot splits.",
  key: "Key: tear it to unlock the chest, then hit the chest for a relic.", gold: "Gold core: the heart of an elite or boss.",
};

export function RunGame({ initial, onExit, onNewRun, onCalendar }: { initial: RunState; onExit: () => void; onNewRun: () => void; onCalendar?: () => void }) {
  const run = useRef(initial).current;
  const meta = loadMeta();
  const [, force] = useReducer((x: number) => x + 1, 0);
  const [info, setInfo] = useState<StageInfo | null>(() => (run.phase === "stage" ? buildStage(run) : null));
  const [speed, setSpeed] = useState<number>(getSettings().speed);
  const [paused, setPaused] = useState(false);
  const [notice, setNotice] = useState<{ kind: "failed" | "race"; res: ShotResult } | null>(null);
  const [cleared, setCleared] = useState<ShotResult | null>(null);
  const [tip, setTip] = useState<string | null>(null);
  const [restPick, setRestPick] = useState(false);
  const [removing, setRemoving] = useState(false);
  const ended = useRef(false);

  // the page around the board takes the world's desk colour while the run is open
  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty("--desk", envById(run.env).desk);
    return () => { root.removeProperty("--desk"); };
  }, [run.env]);

  const persist = () => { saveRun(run.phase === "over" || run.phase === "victory" ? null : run, !!run.daily); saveMeta(); };
  useEffect(() => { persist(); setMusicAct(run.act); }, []);
  useEffect(() => setMusicAct(run.act), [run.act]);

  const st = run.stage;
  const sim = info?.sim;
  const shots = st ? shotsFor(run) : 0;

  const enterStage = () => {
    const i = run.phase === "stage" ? buildStage(run) : null;
    setInfo(i);
    if (i) {
      const types = [...new Set(i.sim.bricks.filter((b) => b.alive && b.type && b.type !== "wall").map((b) => b.type!))];
      const fresh = types.filter((t) => !meta.seenBricks.includes(t) && BRICK_TIPS[t]);
      if (fresh.length) { setTip(fresh.map((t) => BRICK_TIPS[t]).join(" ") + " All bricks: Pause → Brick guide."); meta.seenBricks.push(...fresh); }
      else setTip(null);
    }
  };
  const refresh = () => { enterStage(); persist(); force(); };

  const onFire = (angle: number) => {
    if (!sim || !st || st.shotsUsed >= shots || notice) return;
    const v = volley(run);
    sim.fire(angle, v);
    st.shotsUsed++;
    if (v.length >= 50) award(meta, "volley50");
    if (v.length >= 100) award(meta, "volley100");
    setTip(null);
    persist();
    force();
  };

  const finishRun = (won: boolean) => {
    if (ended.current) return;
    ended.current = true;
    meta.stats.runs++;
    meta.stats.bricks += run.stats.broken;
    const depth = (run.act - 1) * 7 + (run.at != null ? run.map[run.at]?.row ?? 0 : 0);
    meta.stats.bestDepth = Math.max(meta.stats.bestDepth, depth);
    if (won) {
      meta.stats.wins++;
      award(meta, "win");
      if (run.crease >= 5) award(meta, "win5");
      if (run.crease >= 10) award(meta, "win10");
      if (KIND_ORDER.every((k) => k === "basic" || run.loadout[k] === 0)) award(meta, "nospecial");
      if (run.crease === meta.crease && meta.crease < CREASES.length - 1 && !run.daily) meta.crease++;
    }
    if (run.daily) {
      const d = meta.daily[run.daily] ?? { best: 0, won: false, tries: 0 };
      meta.daily[run.daily] = { best: Math.max(d.best, run.stats.stages), won: d.won || won, tries: (d.tries ?? 0) + 1 };
      award(meta, "daily");
      if (won) award(meta, "dailywin");
    }
    if (meta.stats.bricks >= 1000) award(meta, "bricks1k");
    if (meta.stats.bricks >= 10000) award(meta, "bricks10k");
    recordBest({ floor: run.act, stages: run.stats.stages });
  };

  const checkHold = () => {
    if (run.coins >= 100) award(meta, "rich");
    if (Object.values(run.perks).reduce((s, n) => s + (n ?? 0), 0) >= 10) award(meta, "relics10");
    if (KIND_ORDER.filter((k) => run.loadout[k] > 0).length >= 6) award(meta, "allballs");
    if (run.stats.bought >= 5) award(meta, "shopper");
    if (run.stats.elites >= 5) award(meta, "elite5");
  };

  const onDone = () => {
    if (!sim || !info || !st) return;
    const design = st.design, kind = st.kind, used = st.shotsUsed, bossId = st.boss, perkCount = Object.values(run.perks).reduce((s, n) => s + (n ?? 0), 0);
    const res = shotDone(run, info);
    meta.stats.maxChain = Math.max(meta.stats.maxChain, res.broken);
    if (res.broken >= 50) award(meta, "chain50");
    if (res.broken >= 100) award(meta, "chain100");
    for (const id of res.chests) toast(`Chest: ${PERKS[id].name}`, PERKS[id].desc);
    switch (res.outcome) {
      case "continue":
        if (res.intent) sfx.intent();
        break;
      case "retry":
        toast(kind === "tutorial" ? "Three more shots" : "Second Wind", kind === "tutorial" ? "Take your time." : "One free shot.");
        break;
      case "failed":
        // no sheet to dismiss: say what happened and play straight on
        sfx.fail();
        toast("Lost 1 life", `+2 shots · the damage stays${run.hearts === 1 ? " · last heart!" : ""}`);
        break;
      case "over":
        sfx.fail();
        finishRun(false);
        break;
      case "phase":
        sfx.clear();
        toast(`${actName(run, 4)}: next phase`, bossById(run.stage!.boss!).desc);
        enterStage();
        break;
      case "race":
        sfx.clear();
        setInfo(null);
        setNotice({ kind: "race", res });
        break;
      case "cleared": {
        sfx.clear();
        if (kind !== "tutorial") recordTorn(meta, design, used);
        award(meta, "first");
        if (used === 1 && kind !== "race") award(meta, "oneshot");
        meta.shards += res.shards;
        if (kind === "boss" && bossId) {
          const actNo = BOSSES.findIndex((b) => b.id === bossId) + 1;
          if (!meta.trophies.includes(bossId)) meta.trophies.push(bossId);
          award(meta, "act" + actNo);
          if (perkCount === 0) award(meta, "norelic");
          if (run.heartsLostAct === 0) award(meta, "flawless");
        }
        if (run.phase === "victory") { sfx.victory(); if (!meta.trophies.includes("final")) meta.trophies.push("final"); finishRun(true); setInfo(null); }
        else if (run.phase === "stage") { enterStage(); toast("Well torn", "Next lesson."); }
        else { setInfo(null); setCleared(res); }
        break;
      }
    }
    checkHold();
    persist();
    force();
  };

  const quit = () => {
    if (sim?.busy) { sim.recall(); onDone(); }
    persist();
    onExit();
  };


  const choose = (id: number) => {
    sfx.click();
    chooseNode(run, id);
    refresh();
  };
  const leave = () => { leaveNode(run); setCleared(null); setRestPick(false); setRemoving(false); refresh(); };

  // dev only: lets a test script jump straight to any screen
  if (import.meta.env.DEV) (window as unknown as { __rr: unknown }).__rr = { run, refresh, info, recall: () => sim?.recall() };

  const node = run.at != null ? run.map[run.at] : null;
  const bossDef = st?.boss ? bossById(st.boss) : null;
  const intent = bossDef && info?.core?.alive ? INTENTS[intentOf(bossDef, st!.intentTurn)] : null;
  const left = shots - (st?.shotsUsed ?? 0);
  const dailyLabel = run.daily && run.diff ? `${PLANS[run.diff].label} daily · ${(run.at ?? 0) + 1}/${run.map.length}` : null;
  const label = dailyLabel ?? (run.phase === "stage" && st
    ? st.kind === "tutorial" ? `Tutorial · ${run.tutorial} of 3` : st.kind === "race" ? "Event · boat race" : st.kind === "final" ? `The Folding · phase ${st.phase + 1} of 3` : `Act ${ROMAN[run.act]} · ${st.kind === "boss" ? "Boss" : st.kind === "elite" ? "Elite" : `Row ${(node?.row ?? 0) + 1}`}`
    : `Act ${ROMAN[run.act]} · ${actName(run, run.act)}${run.crease ? ` · Crease ${run.crease}` : ""}`);
  const title = info?.name ?? (run.phase === "shop" ? "Paper Shop" : run.phase === "rest" ? "Workshop" : run.phase === "event" ? "A paper note" : run.phase === "treasure" ? "Treasure" : run.daily ? "Daily Fold" : "Map");

  return (
    <div className="game">
      <Hud
        label={label}
        title={title}
        onPause={() => setPaused(true)}
        right={
          <>
            {st && run.phase === "stage" && (
              <div className={"hud-row" + (left === 1 ? " last-shot-pips" : "")} aria-label={`${left} shots left`}>
                {Array.from({ length: Math.min(shots, 9) }, (_, i) => <Diamond key={i} color={i < left ? "#e63946" : "#d8cdb9"} size={13} />)}
                {shots > 9 && <span className="coins">{left}</span>}
              </div>
            )}
            <div className="hud-row">
              {Array.from({ length: run.maxHearts }, (_, i) => <Heart key={i} on={i < run.hearts} />)}
              <span className="coins">{run.coins} <Coin /></span>
            </div>
          </>
        }
      />
      <div className="board-area">
        {run.phase === "map" && <MapView run={run} onChoose={choose} />}
        {sim && run.phase === "stage" && (
          <Board
            desk={envById(run.env).desk}
            theme={{ env: envById(run.env).id, act: run.act }}
            sim={sim}
            count={volley(run).length}
            sight={(run.perks.sight ?? 0) + 3 * (run.perks.inkMaster ?? 0)}
            canAim={!paused && !notice && !cleared && left > 0}
            speed={paused ? 0 : speed}
            onFire={onFire}
            onDone={onDone}
          />
        )}
        {info?.core && st && st.kind !== "tutorial" && <BossBar boss={info.core} name={info.bossName ?? (st.kind === "elite" ? "Elite core" : "Core")} intent={intent} />}
        {st && run.phase === "stage" && st.mods.length > 0 && !sim?.busy && (
          <div className="mods">{st.mods.map((m) => <span key={m} className="mod" title={MOD_INFO[m].desc}><b>{MOD_INFO[m].name}</b> {MOD_INFO[m].desc}</span>)}</div>
        )}
        {sim && !sim.busy && run.phase === "stage" && st?.kind === "tutorial" && (
          <div className="hint">{["", getSettings().aim === "point" ? "Touch where the balls should go · let go to fire" : "Drag down anywhere to aim · let go to fire", "Bounce off the walls to reach the gold core", "Touch +1 squares for more balls"][run.tutorial]}
            <button className="hint-skip" onClick={() => { run.tutorial = 0; run.stage = null; run.phase = "map"; meta.tutorialDone = true; refresh(); }}>Skip tutorial</button>
          </div>
        )}
        {st && run.phase === "stage" && left === 1 && sim && !sim.busy && !cleared && st.kind !== "tutorial" && st.kind !== "race" && (
          <div className={"last-shot" + (st.boss ? " below-boss" : "")} role="status">
            <b>Last shot</b>
            <span>{run.hearts > 1 ? "miss and you lose a life" : "miss and the run ends"}</span>
          </div>
        )}
        {tip && sim && !sim.busy && st?.kind !== "tutorial" && <div className="hint tip" onClick={() => setTip(null)}><b>New:</b> {tip}</div>}
      </div>
      <Tray loadout={run.loadout} order={run.order} perks={run.perks} upgrades={run.upgrades} volley={volley(run)} onOrder={(o) => { run.order = o; persist(); force(); }} busy={!!sim?.busy && run.phase === "stage"} speed={speed}
        onSpeed={() => setSpeed(speed > 1 ? 1 : 2)} onRecall={() => sim?.recall()} />

      {run.phase === "reward" && run.daily && (
        <Sheet title={run.rewardKind === "boss" ? "Boss beaten" : "Stage cleared"}
          sub={cleared && <span className="coin-lines">{cleared.parts.map(([t, n]) => <span key={t}>{t} <b>+{n}</b></span>)}{cleared.shards > 0 && <span>Shards <b>+{cleared.shards}</b></span>}</span>}>
          <p className="sheet-note">Today's gift (the same for everyone):</p>
          <div className="cards">{run.rewards.map((r, i) => <RewardCard key={i} r={r} onPick={() => { sfx.click(); setCleared(null); takeReward(run, 0); checkHold(); refresh(); }} />)}</div>
          <div className="row"><button className="btn" onClick={() => { sfx.click(); setCleared(null); takeReward(run, 0); checkHold(); refresh(); }}>Take it · next stage</button></div>
        </Sheet>
      )}

      {run.phase === "reward" && !run.daily && (
        <Sheet
          title={run.rewardKind === "boss" ? "Boss relic" : run.rewardKind === "elite" ? "Elite reward" : "Stage cleared"}
          sub={cleared && <span className="coin-lines">{cleared.parts.map(([t, n]) => <span key={t}>{t} <b>+{n}</b></span>)}{cleared.shards > 0 && <span>Shards <b>+{cleared.shards}</b></span>}</span>}
        >
          {run.rewardKind === "boss" && <p className="sheet-note">Boss relics are strong, with a catch.</p>}
          <div className="cards">
            {run.rewards.map((r, i) => <RewardCard key={i} r={r} onPick={() => { sfx.click(); setCleared(null); takeReward(run, i); checkHold(); refresh(); if (run.phase === "map" && run.at == null) toast(`Act ${ROMAN[run.act]}`, actName(run, run.act)); }} />)}
          </div>
          <div className="row">
            <button className="btn ghost" disabled={run.coins < rerollPrice(run)} onClick={() => { rerollRewards(run); persist(); force(); }}>
              Reroll · {rerollPrice(run)} <Coin />
            </button>
            <button className="btn ghost" onClick={() => { setCleared(null); takeReward(run, null); refresh(); }}>Skip · +5 <Coin /></button>
          </div>
        </Sheet>
      )}

      {run.phase === "treasure" && (
        <Sheet title="Treasure" sub="A relic, folded and waiting.">
          <div className="cards">{run.rewards.map((r, i) => <RewardCard key={i} r={r} onPick={() => { gain(run, r); run.rewards = []; leave(); }} />)}</div>
          {!run.rewards.length && <div className="row"><button className="btn" onClick={leave}>Nothing left to find · back to the map</button></div>}
        </Sheet>
      )}

      {run.phase === "shop" && (
        <Sheet title="Paper Shop" sub={<>You have <b>{run.coins}</b> <Coin /></>}>
          <div className="cards">
            {run.shop.map((s, i) => (
              <RewardCard key={i} r={s.item} price={s.price} sold={s.sold} disabled={run.coins < s.price} onPick={() => { if (buyShop(run, i)) { sfx.pick(false); checkHold(); persist(); force(); } }} />
            ))}
          </div>
          {removing ? (
            <div className="choices">
              {KIND_ORDER.filter((k) => run.loadout[k] > 0).map((k) => (
                <button key={k} className="btn ghost" onClick={() => { if (removeKind(run, k)) { setRemoving(false); persist(); force(); } }}><Diamond color={KINDS[k].color} /> Remove all {KINDS[k].name}</button>
              ))}
              <button className="btn ghost quiet" onClick={() => setRemoving(false)}>Keep them</button>
            </div>
          ) : (
            <div className="row wrap">
              <button className="btn ghost" disabled={run.hearts >= run.maxHearts || run.coins < healPrice(run)} onClick={() => { run.coins -= healPrice(run); run.hearts++; persist(); force(); }}>
                <Heart on /> Mend · {healPrice(run)} <Coin />
              </button>
              <button className="btn ghost" disabled={run.shopRemoved || run.coins < removePrice(run) || KIND_ORDER.filter((k) => run.loadout[k] > 0).length < 2} onClick={() => setRemoving(true)}>
                Remove a ball type · {removePrice(run)} <Coin />
              </button>
              <button className="btn" onClick={leave}>Leave</button>
            </div>
          )}
        </Sheet>
      )}

      {run.phase === "rest" && (
        <Sheet title="Workshop" sub="A quiet table. Choose one.">
          {restPick ? (
            <div className="choices">
              {upgradable(run).map((k: Kind) => (
                <button key={k} className="btn ghost choice" onClick={() => { rest(run, "upgrade", k); setRestPick(false); refresh(); }}>
                  <Diamond color={KINDS[k].color} /> <span><b>{KINDS[k].name}+</b> {KINDS[k].up}</span>
                </button>
              ))}
              <button className="btn ghost quiet" onClick={() => setRestPick(false)}>Back</button>
            </div>
          ) : (
            <div className="choices">
              <button className="btn ghost choice" disabled={!canMend(run)} onClick={() => { rest(run, "mend"); refresh(); }}><Heart on /> <span><b>Mend</b> {run.crease >= 9 ? "Not at this crease." : "Get a heart back."}</span></button>
              <button className="btn ghost choice" disabled={!upgradable(run).length} onClick={() => setRestPick(true)}><span className="glyph">+</span> <span><b>Upgrade a ball</b> {upgradable(run).length ? "Make one ball type stronger." : "No special balls to upgrade yet."}</span></button>
              <button className="btn ghost choice" onClick={() => { rest(run, "shot"); refresh(); }}><Diamond color="#e63946" /> <span><b>Sharpen</b> +1 shot per stage for the rest of this act.</span></button>
            </div>
          )}
        </Sheet>
      )}

      {run.phase === "event" && run.event && (() => {
        const e = eventById(run.event.id);
        return (
          <Sheet title={e.title} sub={<i>{e.text}</i>}>
            {run.event.result ? (
              <>
                <p className="event-result">{run.event.result}</p>
                <div className="row"><button className="btn" onClick={leave}>{run.racePending ? "To the race" : "Continue"}</button></div>
              </>
            ) : (
              <div className="choices">
                {e.choices.map((c, i) => (
                  <button key={i} className="btn ghost choice" disabled={c.can ? !c.can(run) : false} onClick={() => { chooseEvent(run, i); if (run.stats.events >= 10) award(meta, "event"); checkHold(); persist(); force(); }}>
                    <span><b>{c.label}</b> {c.desc}</span>
                  </button>
                ))}
              </div>
            )}
          </Sheet>
        );
      })()}

      {notice?.kind === "race" && (
        <Sheet title="Race over" sub={`${notice.res.broken} bricks torn: +${run.lastRace ?? 0} coins.`}>
          <div className="row"><button className="btn" onClick={() => { setNotice(null); refresh(); }}>Back to the map</button></div>
        </Sheet>
      )}

      {(run.phase === "over" || run.phase === "victory") && (
        <Sheet
          title={run.daily ? (run.phase === "victory" ? "Daily folded!" : "Daily over") : run.phase === "victory" ? "Unfolded!" : "Run over"}
          sub={run.daily
            ? `${run.daily} · ${run.diff ? PLANS[run.diff].label : ""}: ${run.phase === "victory" ? "every stage cleared." : `${run.stats.stages} of ${run.map.length} stages cleared.`} ${run.daily === today() ? "Come back tomorrow for a new one." : "Try it again any time from the calendar."}`
            : run.phase === "victory" ? `You beat ${actName(run, 4)}${run.crease ? ` on Crease ${run.crease}` : ""}.` : `You reached act ${ROMAN[run.act]}, ${actName(run, run.act)}.`}>
          <ul className="stats">
            <li><span>Stages cleared</span><b>{run.stats.stages}</b></li>
            <li><span>Bosses beaten</span><b>{run.stats.bosses}</b></li>
            <li><span>Bricks torn</span><b>{fmt(run.stats.broken)}</b></li>
            <li><span>Best shot</span><b>{run.stats.maxChain} torn</b></li>
            <li><span>Volley</span><b>{volley(run).length} balls</b></li>
            <li><span>Shards earned</span><b>{run.stats.shards}</b></li>
          </ul>
          {run.phase === "victory" && !run.daily && meta.crease > run.crease && <p className="sheet-note">Crease {meta.crease} unlocked: {CREASES[meta.crease]}</p>}
          <div className="row">
            <button className="btn ghost" onClick={() => { saveRun(null, !!run.daily); onExit(); }}>Menu</button>
            {run.daily && onCalendar
              ? <button className="btn" onClick={() => { saveRun(null, true); onCalendar(); }}>Calendar</button>
              : <button className="btn" onClick={() => { saveRun(null, !!run.daily); onNewRun(); }}>New run</button>}
          </div>
        </Sheet>
      )}

      {paused && (
        <PauseSheet onResume={() => setPaused(false)} onQuit={quit} quitLabel="Save and quit"
          onAbandon={() => { finishRun(false); saveMeta(); saveRun(null, !!run.daily); onExit(); }} />
      )}
    </div>
  );
}

function BossBar({ boss, name, intent }: { boss: Brick; name: string; intent: { name: string; desc: string } | null }) {
  const [hp, setHp] = useState(boss.hp);
  const [imm, setImm] = useState(boss.immune);
  useEffect(() => {
    const id = window.setInterval(() => { setHp(boss.alive ? boss.hp : 0); setImm(boss.immune); }, 100);
    return () => window.clearInterval(id);
  }, [boss]);
  if (hp <= 0) return null;
  return (
    <div className="boss" aria-label={`${name} ${Math.ceil(hp)} of ${boss.max}`}>
      <span className="boss-name">{name}{imm ? " · shielded" : ""}</span>
      <div className="boss-bar"><div style={{ transform: `scaleX(${hp / boss.max})` }} /></div>
      {intent && <span className="intent">After this shot: <b>{intent.name}</b> · {intent.desc}</span>}
    </div>
  );
}

export type { PerkId };
