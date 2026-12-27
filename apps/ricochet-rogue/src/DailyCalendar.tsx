import { useState } from "react";
import { Page } from "./Menus";
import type { Meta } from "./game/meta";
import { today } from "./game/meta";
import { DIFF_COLOR, PLANS, dailyPlan, stageCount } from "./game/daily";
import { bossById, envById } from "./game/boss";
import type { RunState } from "./game/run";

const FIRST_MONTH = "2026-12"; // the Daily Fold's first month
const WEEK = ["M", "T", "W", "T", "F", "S", "S"];
const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

/** The Daily Fold calendar: every day has its own run, easy, medium or hard. */
export function DailyCalendar({ meta, current, onPlay, onBack }: { meta: Meta; current: RunState | null; onPlay: (date: string) => void; onBack: () => void }) {
  const now = today();
  const start = current?.daily ?? now;
  const [ym, setYm] = useState(start.slice(0, 7));
  const [sel, setSel] = useState(start);
  const [confirm, setConfirm] = useState(false);
  const [y, m] = ym.split("-").map(Number);
  const first = new Date(y, m - 1, 1), days = new Date(y, m, 0).getDate();
  const lead = (first.getDay() + 6) % 7; // Monday first
  const shift = (d: number) => { const t = new Date(y, m - 1 + d, 1); setYm(`${t.getFullYear()}-${pad(t.getMonth() + 1)}`); setConfirm(false); };

  const plan = dailyPlan(sel), res = meta.daily[sel];
  const inProgress = current?.daily === sel;
  const otherInProgress = current && current.daily !== sel ? current.daily : null;
  const world = envById(plan.env);
  const bosses = plan.bosses.map((b) => (b === "final" ? world.acts[4] : bossById(b).name.replace("Paper Crane ", "Crane ")));
  const longDate = new Date(sel + "T12:00:00").toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });

  return (
    <Page title="Daily Fold" onBack={onBack}>
      <p className="page-lead">One line of stages, no choices: the same run for everyone that day, with a gift after every stage. Each day is easy, medium or hard.</p>
      <div className="cal">
        <div className="cal-head">
          <button className="cal-nav" onClick={() => shift(-1)} disabled={ym <= FIRST_MONTH} aria-label="Previous month">‹</button>
          <span className="cal-month">{first.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</span>
          <button className="cal-nav" onClick={() => shift(1)} disabled={ym >= now.slice(0, 7)} aria-label="Next month">›</button>
        </div>
        <div className="cal-grid" role="grid">
          {WEEK.map((w, i) => <span key={i} className="cal-wd" aria-hidden="true">{w}</span>)}
          {Array.from({ length: lead }, (_, i) => <span key={"l" + i} />)}
          {Array.from({ length: days }, (_, i) => {
            const date = ymd(y, m - 1, i + 1), future = date > now, p = dailyPlan(date), r = meta.daily[date];
            return (
              <button key={date} className={`cal-day${date === now ? " today" : ""}${date === sel ? " sel" : ""}${r?.won ? " won" : ""}`}
                disabled={future} onClick={() => { setSel(date); setConfirm(false); }}
                aria-label={`${date}${future ? ", not yet" : `, ${PLANS[p.diff].label}${r ? (r.won ? ", folded" : `, best ${r.best} stages`) : ""}`}`}>
                <span className="cal-n">{i + 1}</span>
                {!future && <span className="cal-diff" style={{ background: DIFF_COLOR[p.diff] }} />}
                {r?.won ? <span className="cal-mark">✓</span> : r ? <span className="cal-best">{r.best}/{stageCount(p)}</span> : null}
              </button>
            );
          })}
        </div>
        <div className="cal-legend">
          {(["easy", "medium", "hard"] as const).map((d) => <span key={d}><i style={{ background: DIFF_COLOR[d] }} />{PLANS[d].label}</span>)}
          <span><b>✓</b> folded</span>
        </div>
      </div>

      <div className="cal-card">
        <div className="cal-card-top">
          <b>{sel === now ? "Today" : longDate}</b>
          <span className="diff-pill" style={{ background: DIFF_COLOR[plan.diff], color: plan.diff === "medium" ? "#3d3328" : "#fffaf0" }}>{PLANS[plan.diff].label}</span>
        </div>
        {sel === now && <span className="cal-sub">{longDate}</span>}
        <p className="cal-line"><b>{world.name}</b> · {stageCount(plan)} stages · bosses: {bosses.join(", ")}</p>
        <div className="cal-path" aria-hidden="true">
          {plan.bosses.flatMap((b, s) => [
            ...(b === "final" ? [] : Array.from({ length: plan.fights }, (_, i) => <span key={`${s}f${i}`} className={"pdot" + (i === plan.elite ? " pelite" : "")} />)),
            <span key={`${s}b`} className={"pdot pboss" + (b === "final" ? " pfinal" : "")}>{b === "final" ? "❂" : "♛"}</span>,
          ])}
        </div>
        <p className="cal-res">{res ? (res.won ? `Folded${res.tries && res.tries > 1 ? ` (in ${res.tries} tries)` : ""}.` : `Best: ${res.best} of ${stageCount(plan)} stages${res.tries ? ` · ${res.tries} ${res.tries === 1 ? "try" : "tries"}` : ""}.`) : "Not played yet."}</p>
        {confirm && otherInProgress ? (
          <div className="stack">
            <p className="sheet-note">You have the {otherInProgress} daily going. Starting this one ends it.</p>
            <button className="btn" onClick={() => onPlay(sel)}>End it and play {sel === now ? "today" : sel}</button>
            <button className="btn ghost" onClick={() => setConfirm(false)}>Keep it</button>
          </div>
        ) : (
          <button className="btn" onClick={() => (inProgress || !otherInProgress ? onPlay(sel) : setConfirm(true))}>
            {inProgress ? `Continue · stage ${(current!.at ?? 0) + 1}` : res ? "Play again" : "Play"}
          </button>
        )}
      </div>
    </Page>
  );
}
