# Ricochet Rogue

Portrait brick-breaker roguelike for iPhone, installed as a PWA. You fire a
volley of balls from the floor; numbered bricks lose 1 per hit and tear away
at 0. Turn-based: nothing moves until you fire. Fully client-side, saves in
localStorage. Look: **Origami** (folded paper), chosen by the user from 30
mockups in `design/` (gallery: `design/screens/index.html`; plan:
`design/PLAN.md`).

## Modes
- **Run:** floors of 5 stages: 3 fights, a shop, a boss. Each stage is a
  picture built from shaped bricks (`src/game/stages.ts`). 5 shots per stage
  (+Thrift), 3 hearts; out of shots costs a heart and resets the stage. After
  each stage pick 1 of 3 rewards (reroll for coins, or skip for 5). Bosses:
  the design's gold core gets ×2.2 health and heals 8% after each shot.
- **Endless:** 7-wide square grid; after each shot bricks drop a row and a new
  row arrives (numbers = turn). Game over when a brick reaches the last row.
  Reward every 10 turns. Starts with 1 ball; +1 squares add balls.

## Decisions (from the plan's open questions)
- Launcher moves to where the first ball lands.
- Run starts with 10 basic balls.
- Aim is a slingshot: touch anywhere, drag back; under 12 px cancels.

## Code
- `src/game/geom.ts` shapes + circle-vs-polygon collision. Board space is
  369 × 598 units; the canvas scales it to fit.
- `src/game/engine.ts` the simulation: fixed 240 Hz steps, seeded, events for
  effects/sound. Damage, TNT, Chain Reaction go through one queue.
- `src/game/run.ts`, `src/game/endless.ts` the two modes (plain functions on
  a serialisable state object, saved after every shot).
- `src/game/render.ts` the origami renderer. Each brick's paper is cached in
  its own offscreen canvas (shadows are expensive); frames draw those plus
  numbers. No `ctx.filter`/`roundRect`.
- `src/game/content.ts` projectiles, perks (relics), reward rolls.
- `src/game/audio.ts` synthesised paper sounds; unlocks on tap end (iOS).

## Balance
- Stage health = `STAGE_BASE` × floor curve × per-design `hp` (in `DESIGNS`),
  split across bricks by each brick's design weight `v`.
- `pnpm calibrate [floor] [balls]` plays every design headless with a
  best-of-12-aims player and prints shots to clear. Target 3–5 at the
  expected volley (~10 + 8 per floor). Re-run after changing designs or
  damage.

## Deploy and updates
- Hosting target `ricochet-rogue`, site `ricochet-rogue-game`:
  https://ricochet-rogue-game.web.app (live since 0.1.0, 2026-12-23).
  Phone preview channel: https://ricochet-rogue-game--phone-llx6pa5b.web.app
- `pnpm run phone` → preview channel first; `pnpm run release` → live.
- Service worker uses `registerType: "prompt"`; a new build shows an Update
  toast instead of reloading mid-shot.
