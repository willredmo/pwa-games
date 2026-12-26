# Ant Haul

Single-player block puzzle PWA (not a roguelike). Client-side, with progress
in localStorage; the only thing that touches a server is player feedback.

## Rules (v1)
- 54 pictures on 36–48-block grids (560–2160 blocks), drawn with vector shapes
  in `src/levels.ts` and `src/pictures.ts` (`paint.ts` samples them at block centres). Every colour is
  an ant colour, so keep colours in one picture clearly apart (OKLab distance
  over ~0.07) and give each at least a handful of blocks.
- Each picture has ONE difficulty (the user, 2026-12-16; before that every
  picture had all four). `PLAN` in levels.ts is the level order with each
  one's difficulty: climbing overall, with easier ones after hard ones.
  Clearing a picture opens one more. Progress and puzzles are stored by picture
  name, so reordering `PLAN` is safe; changing a difficulty needs `pnpm deals`.
- Reach rule history: until 2026-12-16 a block also needed a clear straight line
  to the board's edge, which kept levels hard but looked like a bug (blocks
  beside open ground couldn't be taken). Difficulty now comes from the deals.
- Ants don't march in line: each keeps its own lane beside the grid path and
  weaves (`wander` in render.ts, drawing only) at its own pace.
- Colonies (tiles with an ant count) wait in 4 queue columns. Tapping a column's
  front tile moves it to the first free dock slot (4–5 slots, set per puzzle;
  always at least 4, the user's rule, 2026-12-20).
- A docked colony sends ants one at a time (`RELEASE_GAP`) to a reachable
  block of its colour (`chooseCell`: any block it can walk right up to),
  the lowest row first, left to right within a row (the user's rule,
  2026-12-20; a diagonal sweep from bottom-left took high left blocks before
  the bottom row's right end). Reachable =
  *exposed*: on the picture's edge or next to a cleared
  cell. So pictures are eaten from the outside in. Ants move on the grid only
  (no diagonals): the shortest route with the fewest turns (Dijkstra over cell +
  heading; plain BFS gave zigzags) over the picture plus a one-cell ring around it, walking
  the ring and then in through cleared cells, and back out the same way to the
  hole, carrying the block as a small cube. Corners are short curves
  (`rounded`) that they steer round while walking (`WALK_TURN`), the user's
  ask 2026-12-20; only big turns, like heading back after a pickup, are made on
  the spot (`TURN_RATE`). They stand still at their block
  for `PICKUP_TIME` (0.3 s) to pick it up.
- Ants grab with their jaws (the user, 2026-12-25): a route ends `GRIP` (12.6
  units, jaw to body centre) short of the block, and the ant turns to face it
  (`Ant.face`) before the bite, so it never stands on the block it takes. An
  ant is wider than a block, so routes cost more beside blocks (`HUG_COST`) and
  when biting from a hemmed-in spot (`TIGHT_COST`); in narrow notches bodies
  still overlap neighbours a little.
- The hole gulps on each drop.
- A picked tile flies from the queue into its dock slot (`FLY_MS`, a WAAPI
  copy over the canvas); the slot is drawn and its ants leave once it lands.
- A colony leaves the dock once all its ants have set off. Linked colonies stay
  joined there: an empty one waits at 0, faded and still using its slot, until
  its partner is empty too (`partnerSlot`).
- Docked boxes have two little doors in the top edge (`drawDoors`). Ants start
  inside (`INSIDE`) and are clipped to the doorway as they walk out; the doors
  stay open while ants stream out, and the box goes once they've shut.
- The hole is centred. With five slots the middle one sits right below it, so
  its ants step aside and walk round (`HOLE_CLEAR`).
- Stuck = no ants out, no docked colony can reach a block, and no queue pick
  is possible: the level is lost (Try again). No boosters (Extra slot /
  Shuffle were removed at the user's request, 2026-12-13).
- Linked colonies: two tiles in neighbouring columns,
  joined by a bar; tapping either moves both, only when both are at the front
  and two slots are free (`pickPlan`). They're always
  consecutive in the puzzle's solution, so links can't deadlock.
- Hidden colonies (Medium and up): some tiles behind the front row show grey
  with their count, and reveal their colour at the front.
- Queue columns show 3 rows of squares the same on-screen size as the dock
  blocks (CSS `--slot`, set from the canvas scale), fading with depth, plus
  thin stacked cards beyond.

## Puzzles and difficulty
Deals are fixed and baked into `src/deals.ts` by `pnpm deals` (tools/puzzles.ts),
so a retry is the same puzzle. After changing a picture or the block-choosing
rule run `pnpm deals` (only new or changed pictures; `--all` takes about an hour or more; keep the Mac awake) and
`pnpm deals --check`.
- Each puzzle is built from a solution: an imaginary player clears the picture,
  and their colonies are dealt into columns keeping that order. The solution is
  then replayed in the real sim, so every puzzle can be won.
- Simulated casual and careful players (no lookahead) rate each deal, and runs of
  tiles are moved between columns (which never breaks the solution) until the win
  rates are near the targets in `recipe`. The rates reached are in deals.ts.
- Win-rate targets (careful player; the user, 2026-12-16): Medium 65%, Easy
  below 100% (aimed at 85%, came out ~90%). Hard ~30% and Expert ~10% are ours.
  `pnpm deals easy medium` remakes just those difficulties.
- Difficulty comes from the order of the colonies, not a small dock (the user,
  2026-12-20): how the solution is spread over the columns (fronts that aren't
  wanted until later are traps), colonies the solution must leave half-finished,
  colony size, hidden tiles, links. Easy/Medium use 5 or 4 slots, Hard 4–5,
  Expert 4. The small early pictures have few colours: with 4 slots nobody got
  stuck until colonies were small (3–10 ants) and dealt in long out-of-order
  runs (`small` in `recipe`), so those levels have many colonies. A retry that
  came out too easy shrinks colonies and lengthens runs.
- A level takes ~4–7 minutes at 1x, ~1–2.5 for the small first ones.

## All 54 levels playable
`PLAYABLE` in App.tsx is 54. Every puzzle was rebuilt for the bottom-row-first
pick order: 1–10 on 2026-12-20, 11–54 on 2026-12-26, with most of those
pictures redrawn (at most 9 colours each, none close to the board colour). To
add pictures before their puzzles are ready, set it to the last finished
level: the menu then counts the rest as "on their way".
Volcano is Easy and Pirate Ship Medium because no deal made them harder: large
areas of few colours open from the edge, so there is always something to pick.
When a level misses its win-rate target, try other seeds and starting `room`
before relabelling.

## Portrait only
The user's rule (2026-12-20). The manifest says portrait, but iPhones ignore it
and the web can't lock rotation there, so a sideways phone (landscape, short,
touch) gets a full-screen "Turn your phone upright" cover (`.upright`, made in
main.tsx) and a level in play pauses. `screen.orientation.lock` is tried too.

## Haptics
`src/haptics.ts`: `navigator.vibrate` on Android; on iOS 18+ Safari, clicking a
hidden `<input type="checkbox" switch>` label gives a system haptic tick.
iOS before 18 has no web haptics at all. Throttled to one tick per 55 ms.
iOS 26.5 is reported to ignore those scripted clicks (the user says their
iPhone 15 Pro Max is on iOS 18). So on iPhones a real, invisible switch lies
over each front tile (`.qcol__switch`): the player's own tap toggles it, which
iOS buzzes for natively. The pause sheet's Vibration toggle is a native switch
too, so toggling it shows whether the phone can buzz at all. **Test vibration**
(menu and pause sheet, `VibrationSheet.tsx`) tries each way on its own (own
finger on a switch, scripted click during a tap, scripted click a second later
like an ant drop, `navigator.vibrate`, the in-game tick), asks "Felt it?", and
can send the answers as a feedback report with device facts. The user's tests (iOS 18.7, 2026-12-20): a
scripted click buzzes during a tap and from a timer set during it up to ~1 s
later (0.3 s and 0.7 s felt, 1.5 s not), but not from timers those timers
start. So every tap or click anywhere (`armOnEveryTap`) asks the game when its
ants will land (`arrivals` in sim.ts, via `setArrivals`) and sets one timer per
ant due within 0.95 s. Ants landing with no recent tap can't buzz on iPhones;
only a native app could. Haptics can't be tested in the
simulator. Guaranteed haptics for timed events need a native wrapper.

## Code
- `sim.ts` — rules + simulation in fixed 400×540 world units (named `sim`, not
  `game`, because macOS's case-insensitive disk clashes with `Game.tsx`).
- `ants.ts` — the 11 ant designs and `drawAnt`. Six are drawn in Canvas 2D
  (Classic, Soldier, Flyer, Honeypot, Clockwork, Miner): cached sprite `LAYERS`
  plus live parts in `DRAW`. Colour must stay the main read of every design,
  since it's how the game is played. `AntPicker.tsx` shows them on the menu
  (grid) and pause sheet (scrolling strip); saved as `settings.ant`.
- `ants3d.ts` — the five 3D designs (Balloon, Gummy, Liquid, Blocky, Walker):
  signed-distance models raymarched in a WebGL shader, baked into 2D sprites
  (10 frames × 8 facings × walk/carry/pick, per colour), never drawn live.
  `prewarm` bakes 2 frames per game frame and shaders compile in the
  background, so level starts don't stall; a blit then costs ~0.1 ms a frame
  for 70 ants. Without WebGL they fall back to Classic. To add one: a `map()`
  in `MODELS`, a `skin()` in `SHADE`, and an entry in `ANT_DESIGNS`.
- `blocks3d.ts` — 3D looks for colony tiles (Jelly, Crate, Cushion,
  Tin, Keycap) and picture blocks (Candy, Gem, Marble, Towers, Glass, Knit, Beads,
  Blossom, Bolts, Origami), baked per
  colour like the ants (`raymarch.ts` is the shared WebGL core). Oblique view:
  a block's top fills its cell and its front hangs over the row below, so rows
  are drawn top to bottom. Classic stands in until sprites are ready.
  `LookSheet.tsx` shows them; saved as `settings.tile` / `settings.block`.
- Review pending (2026-12-15): the user is choosing which ants, tiles and
  blocks to keep; drop the rest afterwards.
- The look is our own: the user asked (2026-12-15) to match a screenshot of
  another studio's ant game, and that was declined as cloning.
- `render.ts` — Canvas 2D board, hole, dock. Performance (the user's
  iPhone felt laggy, 2026-12-13): the board is cached in its own canvas and
  only the 3×3 cells around a taken block are repainted; ant bodies are cached
  sprites per colour × 36 facings (legs still drawn live); canvas density is
  the screen's own up to 3× (blocks are tiny, so it shows), falling to 2× for
  the visit if over a third of frames run late (`maxDpr` in Game.tsx); 3D ants
  stay baked at 2×. The loop is capped at 60 fps (ProMotion fires rAF at 120 Hz). With
  ~70 ants a frame went from ~2.4 ms to ~0.8 ms on desktop. In dev,
  `window.__ah.current` is the live game. `Game.tsx` — loop + queue
  (DOM, FLIP on shifts) + overlays. Speed 2x is a saved setting.

## Visual rules (2026-12-25)
From a research pass on readability; the blocks are the star, the rest is quiet.
- Blocks have a small gap all round (`GAP` in render.ts, the user's ask).
  Classic blocks sit on whole device pixels so the gaps are even.
- The board is a recessed mid-tone tray (`MAT`), so pale and dark blocks both
  stand out. Keep it flat: cleared cells are repainted with it. Check new
  picture colours against it.
- Empty dock slots are sunken wells, drawn once with the board (`drawFrame`),
  as is the hole's mound.
- Bursts are kept to rewards: crumbs when a cube drops in the hole, confetti in
  the picture's colours on a win, before the win sheet rises (0.9 s later). No
  screen shake, no particles per pickup, none of it with Reduce Motion.

## Feedback
"Send feedback" (menu, pause, win and stuck sheets) is `FeedbackSheet.tsx` +
`feedback.ts`: one HTTPS PUT to `feedback/ant-haul/<day>-<random>` in the shared
Realtime Database, no Firebase library. It carries the message, optional
contact, level state in words, a JPEG of the board, version, browser and the
install's random id. Rules (`database.rules.json` at the root) make reports
create-only and unreadable to players; deploy them with
`firebase deploy --only database`. In dev it posts to the local emulator.
- Read: `pnpm feedback` (same options as Duel Deck's) or `pnpm feedback:ui`, in this
  folder; from the repo root, `corepack pnpm --filter ant-haul feedback:ui`
  (http://localhost:5184). `tools/feedback.mjs` runs Duel Deck's scripts with
  `FEEDBACK_GAME=ant-haul`. Close reports, don't delete them.

## Looks
"Change the look" (`LookSheet.tsx`, under Play and in the pause sheet) holds the
block, ant and colony choosers. They used to sit below the level list, where
54 levels buried them and the user couldn't find the new blocks (2026-12-17).
`NEW_STYLES` in blocks3d.ts puts the "New" tags on.

## Deploy and updates
- Hosting target `ant-haul`, site https://ant-haul-game.web.app (live since 2026-12-16); phone channel https://ant-haul-game--phone-8s1wzia3.web.app.
- `pnpm run phone` → preview channel first; `pnpm run release` → live, only
  when the user asks.
