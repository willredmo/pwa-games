> Superseded by `../GAME_DESIGN.md` (the whole-game plan). Kept as the first draft.

# Ricochet Rogue — plan (draft, nothing built yet)

Working title. A portrait, one-thumb brick breaker for iPhone, installed as a
PWA like the other games. You fire a volley of projectiles from the floor; they
bounce off the walls and numbered blocks, and each hit takes damage off a
block's number. A block breaks at 0. Turn-based: nothing moves until you fire,
so there's no time pressure while aiming.

Mockups: `design/mockups.html` (all screens side by side), PNGs in
`design/screens/`. Screens 2–5 show the first square-block idea for Run;
the user chose shaped bricks instead (screens 7–11). Endless (6) stays square.

## Core loop (both modes)
1. **Aim:** touch anywhere and drag *back* (slingshot): the thumb stays at the
   bottom and never covers the board. A dotted guide shows the path up to the
   first block (one wall bounce; an upgrade lengthens it). Drag back to the
   launcher to cancel.
2. **Fire:** release. The volley leaves one projectile at a time in the order of
   the loadout tray (e.g. 9 basic, 2 heavy, 1 splitter).
3. **Resolve:** projectiles bounce until they fall back to the floor. The first
   one to land sets where the launcher sits for the next shot (a skill element).
   Buttons while resolving: **2× speed** and **Recall** (end the shot early).
4. Touching a **+1 ring** adds a basic ball for the rest of the run; **coins**
   are run currency.

## Mode 1 — Run (the roguelike)
- A run is **floors**; a floor is 5 **stages**: 3 fights, 1 elite or shop, 1
  boss. Floor map strip shows what's next.
- Each stage is a hand-made **design** built from small, shaped bricks, not a
  grid of squares: petals, arcs, rings, hexagons, circles, triangles, wall
  bricks (see screens 7–11: Bloom, Orbit, Hive, Fortress, Serpent). Bricks
  don't move. The stage sets the colours; a brick lightens as its number
  drops. Designs are re-numbered by floor and can be mirrored for variety.
- Curves matter for play: rings with gaps reward threading a shot to the core,
  round bricks deflect at angles, chains and walls reward bank shots.
- You get a limited number of **shots** per stage (4–6). Clear the board to
  win; unused shots become coins.
- Fail to clear: lose a **heart** (3 per run), the stage resets. 0 hearts ends
  the run.
- After each stage: **pick 1 of 3 rewards** (new projectile, upgrade, or relic),
  reroll for coins, or skip for coins.
- **Shop** stages: spend coins on projectiles, upgrades, heal a heart.
- **Bosses:** a big multi-cell block with an HP bar and an intent ("next shot:
  summons a row of 20s", "regains 30 HP", "spawns armor"), guarded by
  shield blocks.
- Meta (between runs): **shards** earned per floor unlock new projectiles and
  relics into the reward pool (Armory). No permanent stat boosts in v1, so runs
  stay fair.

## Mode 2 — Endless
- Classic descent: after every shot all blocks move down one row and a new row
  arrives at the top. Block numbers grow with the turn count.
- Game over when a block reaches the bottom row. Blocks one row away glow red,
  with ⚠ markers on the floor.
- Every 10 turns: pick 1 of 3 upgrades (same pool as Run, minus bosses/shop).
  +1 rings and coins appear in new rows.
- Score = turns survived; best score saved.

## Projectiles (the volley is a mix of these)
| Projectile | Effect |
|---|---|
| Basic | 1 damage per hit. |
| Heavy | Bigger and slower, 3 damage. |
| Splitter | Splits into 3 small balls on its first hit. |
| Bomb | Explodes on first hit: damage to the 8 surrounding blocks. |
| Piercer | Passes through the first 3 blocks it hits. |
| Ember | Sets blocks burning: 1 damage per shot for 3 shots. |
| Later ideas | Magnet (curves toward the nearest block), Ghost (ignores armor), Echo (copies the previous projectile). |

## Upgrades and relics (examples)
- **Volley +2:** two more basic balls.
- **Ricochet Charge:** +1 damage per wall bounce (max +5).
- **Long Sight:** aim guide shows one more bounce.
- **Crit:** 10% chance for triple damage.
- **Chain Reaction:** a destroyed block deals 1 damage to its neighbours.
- **First Strike:** the first projectile of each volley deals ×3.
- **Thrift:** +1 shot per stage. **Salvage:** +1 coin per block broken.

## Block types
- **Normal:** colour by number (green low → red high).
- **Armored:** every hit deals exactly 1 (ignores damage bonuses); Heavy and
  Bomb break armor faster.
- **TNT:** explodes when broken, damaging its neighbours.
- **Regen:** heals a little after each shot if it wasn't hit.
- Later: shielded (one side immune), splitter blocks, moving blocks.

## Brick shapes (Run mode)
- Every brick is a convex or simple polygon; curves (arcs, petals, circles) are
  stored as polygons with enough points to look round. One collision routine
  (circle vs. polygon edges) handles every shape.
- Built from a few generators: rect (rotatable), regular polygon (triangle,
  diamond, hexagon), circle, arc segment (ring piece), petal/leaf slice.
- Stages are data: a list of bricks with shape, number and type, written by
  hand in TS (a small editor can come later).
- Endless mode keeps the square grid: rows have to drop and fill evenly.

## Layout (iPhone portrait, 393×852 pt)
- Top: status bar / Dynamic Island space, then HUD (pause, floor/stage,
  shots, hearts, coins).
- Board: free-form in Run; 7 columns × 11 rows of square cells in Endless.
- Floor line with the launcher and volley count.
- Bottom tray: loadout chips (firing order) and owned relics, above the home
  indicator. Safe areas via `env(safe-area-inset-*)`.

## Tech (follows the repo's stack)
- `apps/ricochet-rogue`: Vite + React (menus, HUD, reward cards, tray) + one
  Canvas 2D for the board.
- Physics: fixed-step simulation (circle vs. rect, walls, ceiling) independent
  of frame rate — 120 Hz ProMotion phones run the same as 60 Hz. Deterministic
  given a seed, so stages and a later daily seed can be replayed.
- Stage data: brick lists built from the shape generators above.
- Client-side only (localStorage saves: run in progress, best scores, unlocks),
  no backend. PWA via `packages/pwa-shell`; Firebase Hosting target
  `ricochet-rogue`; `pnpm run phone` for the preview channel first.
- Haptics aren't available to iOS web apps; impact feel comes from screen
  shake, hit flashes and sound (unlocked on tap end).

## Open questions
1. Name — keep "Ricochet Rogue" or something else?
2. Run: limited shots per stage with hearts (as above), or should blocks
   creep down in Run mode too?
3. Launcher position: moves to where the first ball lands (more skill), or
   fixed in the centre (simpler)?
4. Volley size: start around 10 basic balls and grow to 40–60 in a good run?
