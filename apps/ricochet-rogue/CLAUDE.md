# Ricochet Rogue

Portrait brick-breaker roguelike for iPhone, installed as a PWA. You fire a
volley of balls from the floor; numbered bricks lose 1 per hit and tear away
at 0. Turn-based: nothing moves until you fire. Fully client-side, saves in
localStorage. Look: **Origami** (folded paper), chosen by the user from 30
mockups in `design/` (gallery: `design/screens/index.html`; plan:
`design/PLAN.md`).

**The plan to 1.0 is `GAME_DESIGN.md`** (acts and map, bosses with intents,
bricks, balls, relics, meta, roadmap 0.2–1.0, open questions). Read it before
adding features.

## Modes
- **Run:** 3 acts (The Desk, The Garden, The Temple), each a branching map
  of 7 rows (`run.ts` `genMap`): fights, elites (+1 modifier), shops,
  Workshops (mend / upgrade a ball / +1 shot for the act), events
  (`events.ts`), treasure, then the act boss (`boss.ts`, intents shown before
  each shot). Then The Folding: three boss phases. 5 shots per stage, 3
  hearts; out of shots costs a heart and gives 2 more shots, damage stays
  (the user's open question, decided by recommendation 2026-12-25).
- **Endless:** 7-wide grid that drops a row each shot; gold boss row every 25
  turns, special bricks from turn 30, reward every 10 (boss relic every 50).
  Styles: classic, triangles, hex, speed (Workshop unlocks).
- **Meta** (`meta.ts`): shards from bosses buy balls, relic packs, starting
  folds and Endless styles in the Workshop; Creases 0–10 unlock by winning;
  Album, 30 achievements.
- **Daily Fold** (`daily.ts`, `DailyCalendar.tsx`): one line of stages per
  date, same for everyone, no choices (one fixed gift per stage), base pool.
  Each date is easy (2 bosses), medium (3) or hard (3 + The Folding), about
  42/32/26 in 100 days. Own save slot `rr.dailyRun`; past days playable from
  the calendar. Health follows the balls you carry (everyone has the same
  gifts) × `PLANS[diff].hp`; first boss ×0.75, Folding ×0.7; a beaten boss
  mends a heart. Bot (`--daily`, 2026-12-26): easy ~95%, medium ~65%, hard
  ~25% wins on average; single days vary a lot.
- **Worlds** (`boss.ts` `ENVS`): The Paper House (matriarch, koi, dragon →
  The Folding), The Paper Sea (crab, moonjelly, whale → The Undertow), The
  Paper Sky (owl, storm, moth → The Eclipse). Picked on New run; dailies pick
  one by date. Own fight pictures (`designs4.ts` sea, `designs5.ts` sky,
  six per act; `Design.env`, `actDesigns(act, env)`); own act names, bosses, final, desk
  colour and sheet scenery per act (`render.ts` `drawScene`, kept pale so
  bricks and balls read). New boss art in `designs3.ts`. Bot 2026-12-27: house 31%, sea 25%,
  sky 38% wins; bosses ~5–6 shots.
- **Moving pieces** (`Brick.drift`): slide or circle while balls fly, never
  between shots. Drift mod (fights from row 2, elites) sways the picture and
  adds ⇆ drifters; designs can declare `drifts` (jelly tentacles, moth stars).
  A drifting brick sits in the grid over its whole path; `moveBrick`/`rotBrick`
  move its path. Wind is gusty: strength locked at fire, aim guide bends.
- Brick guide (`BrickGuide.tsx`) from the menu and pause, drawn by the renderer.
- A stage ends the moment its last brick tears (balls in flight are dropped,
  loose pickups collected).
- First run starts with a 3-stage tutorial (tut1–3 in `designs2.ts`).

## Decisions
- Launcher moves to where the first ball lands.
- Aim is a slingshot: touch anywhere, drag back; under 12 px cancels; past a
  long pull the angle moves at a fraction of the finger (fine aim).
- 3 acts, fully offline, name kept, music off by default (recommendations
  taken when the user said "do it all", 2026-12-25).

## Code
- `src/game/geom.ts` shapes + circle-vs-polygon collision. Board space is
  369 × 598 units; the canvas scales it to fit.
- `src/game/engine.ts` the simulation: fixed 240 Hz steps, seeded, spatial
  grid, events for effects/sound. Damage, TNT, Chain Reaction, seeds, keys go
  through one queue. `afterShot()` runs burning, regrow, ghosts, spinners,
  Fold. Brick `ver` bumps when shape/type changes (renderer re-caches).
- `src/game/stages.ts` (first 12 designs) + `designs2.ts` (24 more, bosses,
  tutorial, boat race) → `designs.ts` (`DESIGNS`, `designById`).
- `src/game/run.ts` acts/map/stages/shop/rest/events, `endless.ts`,
  `boss.ts`, `events.ts`, `meta.ts`, `content.ts` (12 balls with upgrades,
  40 relics in 4 rarities, folds, creases). Plain functions on serialisable
  state, saved after every shot (full brick snapshots, since bricks move).
- `src/game/render.ts` the origami renderer (cached brick sprites).
  No `ctx.filter`/`roundRect`.
- `src/game/audio.ts` synth sounds, `music.ts` generated loop; both unlock on
  tap end (iOS). `src/settings.ts` player settings.
- `src/PatchNotes.tsx` draft/release notes (draft shows on preview only).
- Saves: `rr.run` (v2; v1 runs are dropped), `rr.endless` (v2), `rr.meta`.

## Balance
- Stage health = 20 × expected balls (10 + 2d + 0.12d²) × power (relics and
  upgrades, ramps from Act II) × per-act `TUNE` (fight/elite/boss) × design
  `hp` × crease, d = depth = (act − 1) × 7 + map row (`run.ts` `stageTotal`).
  One +1 square per stage after Act I (two in Act I). Every act map has at
  least one event and one elite.
- Tuned 2026-12-26 with the human-like bot (`--trials 5`): fights ~3.5–3.8
  shots in every act, bosses ~5–6, about a third of runs won at Crease 0.
  Dailies vary by seed (one went 1 in 12, the next 10 in 12).
- `pnpm calibrate [depth] [balls]` per design; `pnpm calibrate --run [crease] [runs]` bot
  plays whole runs (`--trials 5` ≈ a person, `--daily [date]` plays a Daily). `pnpm test` runs the logic tests.

## Deploy and updates
- Hosting target `ricochet-rogue`, site `ricochet-rogue-game`:
  https://ricochet-rogue-game.web.app (live since 0.1.0, 2026-12-23; 0.2.0
  2026-12-26; 0.2.1 and 0.2.2 2026-12-27).
  Phone preview channel: https://ricochet-rogue-game--phone-llx6pa5b.web.app
- `pnpm run phone` → preview channel first; `pnpm run release` → live.
- Service worker uses `registerType: "prompt"`; a new build shows an Update
  toast instead of reloading mid-shot.
