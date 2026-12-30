# Duel Deck — 1v1 Auto-Battler Roguelike

**Design source of truth:** [`/roguelike-projects-tracker.md`](../../roguelike-projects-tracker.md),
section "1. 1v1 Game — Duel Deck". Read that first — this file only records how
the code maps onto it and where the two intentionally differ.

## How to work here (the user's rule, 2026-12-03: faster changes, fewer tokens)
- **After every change: `pnpm quick`** (~10 s, ~7 lines): typecheck, `pnpm
  upgrades` (pass/fail only), a 120-match netcheck and a 1500-match sim with
  `--brief` (units and upgrades outside 40-62%, class bonuses). Read only that.
  Don't run the full sim or read its tables unless something there is new.
- **`pnpm balance` only when the user asks for balance work.** It runs the big
  sims (16000 random-pick, Normal vs Hard, gold buys vs none, `pnpm synergy`)
  into `node_modules/.cache/balance.txt` and prints the brief summary; read
  the file only for the parts the task needs.
- Keep edits small and batched; don't re-read files already in context, and
  pipe long command output through `tail`/`grep`.
- **Mute sound when testing in the browser** (the user's rule, 2026-12-04):
  before playing in the preview pane, turn Sound and Music off, e.g.
  `localStorage["duel-deck:settings"]` with `sound: false, music: false`,
  then reload (a saved match resumes).

## Automated tests (`pnpm run test`, tests/; the user's request, 2026-12-29)
One command says whether everything still works and still looks as accepted: about 30 s, a plain summary, exit code 1
on any failure. Pictures of what went wrong (before / after / difference) are in `tests/out/` (gitignored, emptied each run).

| Command | What it checks |
|---|---|
| `pnpm run test` | All three below, at the same time |
| `pnpm run test:engine` | The `pnpm quick` checks, each by its own exit code (the sim only has to run; balance isn't judged) |
| `pnpm run test:units` | The ink units in `design/guard2/ink-units.html`: every unit in `ORDER` and its mastered look, every move, both sides. No errors or NaN, canvas left as found, nothing cut off or blank, every death ends as a puddle, the sides tell apart (blue / red), and the look matches the accepted sheets |
| `pnpm run test:game` | A fresh build (never `dist/`) in a headless browser: tabs, new-match sheet, build screen and menu at 430x873, 360x640, 320x568 and 1280x800 (console errors, sideways overflow), a CPU match to round 2 with a reload, the tutorial opening, nine screens against accepted pictures |

- **A look changed on purpose:** look at the pictures in `tests/out/`, then `pnpm run test:accept` (or
  `node tests/run.mjs units --accept`). It stores the new look in `tests/reference/`; commit that with the change. Only
  accept what was meant, never just to make the test pass. It refuses while any other check fails.
- **`tests/known-issues.json`**: problems found and waiting for a fix. Printed on every run, don't fail it. Each entry
  covers one complaint about one thing; the run says when an entry can go.
- Art edited in design/guard2: run its `build.py` first, since the tests read the built page (they warn if it's behind).
  A new unit or move moment needs `test:accept` once.
- **Not covered:** Safari / WebKit (no WebKit here, so try iPhones by hand), sound, real online play and accounts, later
  rounds, upgrades and events on screen, other modes past their opening, looks and graphics settings, whether a fight's
  animation looks right, unit moments between the pictured ones, and speed. The game's own drawing of the ink art (`board/ink.ts`) is seen only on the nine screens.
- No test package: `tests/lib/browser.mjs` drives Playwright's cached Chromium (or Google Chrome; `TEST_BROWSER` overrides)
  over its DevTools pipe. The browser can reach only this computer, so nothing gets to the live database, and it is muted.
  After a browser update, tiny differences can appear everywhere: check a few, then accept.

## Game guide (`GAME_GUIDE.md`, `pnpm guide`; the user's request, 2026-12-06)
[`GAME_GUIDE.md`](GAME_GUIDE.md) explains the game as it stands to someone
who hasn't played: the match loop, combat, units, classes, gold, upgrades,
modes, settings and progression, then two generated appendices (every unit,
every upgrade with its unlock level). Its header names the version it
describes.

**When to refresh it:** after a release that changes something a player
would notice (a unit, an upgrade, a price, a mode, a setting, the track), or
whenever the user asks. Not for pure bug fixes or visuals.

**How:**
1. `pnpm guide` rewrites the appendices from the code (between the
   `<!-- guide:units -->` and `<!-- guide:upgrades -->` markers) and prints
   the unit and upgrade counts. Don't edit inside the markers by hand.
2. Update the prose sections by hand to match. Check every number against
   the code, not against older docs: `ECON` and the caps in game/economy.ts
   (section 6), match.ts constants and `LEVEL_CAP_OPTIONS`/`START_HP_*`
   (sections 2, 4, 9), `SYNERGIES`/`SYNERGY_MIN` in engine/units.ts
   (section 5), `RARITY_ODDS` and the counts `pnpm guide` printed (section
   7), progression.ts `MAX_LEVEL`, `STARTER`, `TRACK`, `xpToNext` and the XP
   constants (section 10). Use this file's latest sections for what changed.
3. Set the header to the new version and date.
4. Commit it with the release (it's under `apps/duel-deck`).

**A whole new guide** (if the game changes so much the structure no longer
fits): keep the same approach. Plain-language sections for a new player
first, generated tables last, every number read from the code. Extend
scripts/guide.ts with markers for any new generated table instead of typing
lists by hand.

## Implemented (matches the tracker)

- **Single shared row.** Both sides queue up facing each other across a centre
  line; front-most units clash. Written generic over lane count, so the future
  3-5 lane expansion is a config change (`LANES` in `game/match.ts`).
- **Front-only melee combat.** Only the front-most unit per side attacks; both
  strike simultaneously (a unit dying this tick still deals its damage); when
  one dies the next in queue steps up. No ranged, no multi-target.
- **Unit pool** — Guard 3/10, Striker 6/4, Skirmisher 5/5, Bulwark 2/14,
  Berserker 8/3 (`engine/units.ts`).
- **Pick 2 of 5 each round**, drawn from the flat pool. **No economy** — picks
  are free. The offer samples *with replacement*, so a round can offer duplicates
  (otherwise, with only five unit types, every round would offer the whole pool).
- **Win condition.** Both players hold a 200 HP pool (`START_HP`). The side
  left holding the row wins the round, and each of its *surviving* units hits
  the loser's pool for its attack (plus Bounty). First to 0 loses. (Deviations:
  the tracker's pool is 100 HP, and it charged the winner's total damage dealt;
  survivor damage rewards keeping units alive. The median match is ~18-19
  rounds under `pnpm sim`.)
- **Persistent upgrades ("augments")** — `game/augments.ts`. The 18 from the
  tracker plus 12 added in session (see "Combat keywords" below), 30 in all. A **separate offer track**, offered **every 3rd round**, and
  **match-scoped**: `AugmentState` is recreated per match and never carried over.
- **Abstract/geometric theming.** Units are flat shapes — Guard square, Striker
  triangle, Skirmisher diamond, Bulwark hexagon, Berserker circle — with colour
  encoding ownership.
- **AI opponent** — `aiCommit` in `game/match.ts`. Takes the best-valued offer
  (a type it already owns, so it can merge, then highest ATK), merges before
  placing, and sorts its row highest-ATK-first. Augments are chosen from a static
  score table (`AUGMENT_SCORE`) of measured holder win rates, plus a rarity
  premium (`RARITY_BONUS`) and fit to its own row (`aiAugmentScore`: unit-
  specific augments score up when it fields those units, down when it fields
  none). `aiTakeAugment` runs its whole upgrade turn — tiered offer, rerolls
  while the best card scores below `AI_REROLL_BELOW` — for both the app and the
  sim. The win-rate table alone left it taking commons over rares/epics, since
  augments are balanced to similar win rates.
- **Deterministic sim.** `resolveRound` is pure (clones its input) and returns a
  per-tick event log, so a future netcode layer can replay a round from a synced
  commit rather than streaming it.

### Augment effects are recomputed, not baked in
Many augments are dynamic — Momentum stacks per round won, Desperate Measures
switches on below 30 HP, Overwhelm depends on relative unit counts, Vanguard's
Edge re-targets whoever is currently front, Tank Wall scales with tank count.
So effective stats are recomputed from **base** stats at the start of every
round (`applyAugments`), rather than mutated into units once. Stacking counters
(`momentum`, `rally`) only accrue while the augment is actually held.

## Deviations from the tracker (deliberate, decided in session)

- **Queue depth capped at 5 per side.** The tracker doesn't specify a cap. With
  +2 units/round this fills up; if the board is full when picks remain, the
  remaining picks are skipped and the round proceeds.
- **The player chooses the exact spot** for each unit, rather than it auto-
  queueing at the back. Units are placed by **dragging** from the offer onto a
  slot, and **already-placed units can be dragged to reorder** the queue — so
  which unit takes the front is a real decision.
- **Rounds are committed manually.** Spending both picks does not auto-start the
  battle; the player presses ⚔ Battle. Without this there is no chance to reorder
  after the second pick.
- **The queue is always contiguous.** Dropping onto an occupied slot inserts
  ahead of that unit and pushes the rest back, rather than leaving gaps.
- **Nothing is ever lost — fallen units respawn at the end of the round**, and
  everyone returns to full health. Your row is a permanent, growing roster, not
  something attrition wears down. Implemented by snapshotting the board *as
  committed* (every unit alive, in queue order) and rebuilding the next round
  from that snapshot, carrying forward only the HP pools; `resolveRound` is pure
  so the snapshot survives combat untouched.
- **Each of the 5 offers is single-use per round**, so your 2 picks are always
  two different cards. Duplicate unit types across separate offer slots are
  still independently pickable.
- **A pick can either add a body or merge into an existing unit**, at any time —
  drop on an empty slot to place, drop on one of your units to merge.
  **Like merges with like only:** an offered Guard can only be folded into a
  Guard. The absorbed unit contributes **50% of its ATK and max HP**
  (`MERGE_RATIO`, halves round up) — e.g. a Bulwark grants +1 ⚔ / +7 ♥. So
  merging *loses* total stats versus placing the unit separately; what it buys
  is concentration, a tougher unit holding the front rather than another body
  behind it. Merges stack, shown as the unit's **level** (every unit starts at Lv1;
  each body merged in adds one — `levelOf` in `engine/units.ts`). The gain raises `baseAtk`/`baseMaxHp`, so
  it survives both respawn and the per-round augment recomputation.
- **Replacing, only when the row is full.** Dropping an offer onto a unit of a
  *different* type swaps it out; the old unit and any merges baked into it are
  discarded. It's offered only when full, since otherwise there's an empty slot
  to use. Because it's destructive, the drop target renders solid orange with a
  tinted fill (vs. green for merge, gold for place) and the hint spells out
  "⚠ Replace X with Y" before release. `dropActionFor` is the single source of
  truth shared by the drop handler, the highlight colours and the hint, so what
  the player is told always matches what happens.
- The AI follows the same rules when its row is full: merge into a matching
  type if it can, otherwise swap out its weakest unit — but only when the
  incoming unit's raw stats beat it, so it never downgrades itself.
- **Every drop on your row does something** (`dropActionFor`): an empty slot
  adds to the back; a different unit type inserts the new unit at that spot
  (pushing the rest back) while there's room, and is replaced once the row is
  full; a same-type unit merges. While there's room a same-type slot is split
  — left half (the character) merges, right half inserts — and the same split
  applies when moving a placed unit onto its twin (right half just moves), so
  twins with different merges can still be reordered. The board badges every
  target with its outcome and labels the hovered one (`targetKinds`,
  `dropLabel` in `RenderState`).
- **Units already on the board can also be merged into each other**, not just
  offers into units. Dragging a placed unit onto a **same-type** neighbour folds
  it in (same 50% rule); onto anything else it reorders. This costs a body
  rather than a pick, so it's free and available at any point in the pick phase
  — it's the only way to concentrate a row you've already filled without
  spending a pick. The gain is 50% of the source's *current* base stats, so a
  unit that has itself absorbed merges carries that value forward rather than
  reverting to printed stats, and the level counts every body absorbed
  transitively. Same-type units are interchangeable in the queue, so nothing is
  lost by spending that gesture on merge instead of reorder.

Replace is recoverable: like every pick-phase action it pushes an undo
snapshot (board with merges, used offers, picks, grants) first, so ↶ Undo /
Ctrl/⌘+Z restores the discarded unit until Commit or a unit reroll. It also
asks first (added 2026-10-24 at the user's request): a drop or click that
would replace opens a `ConfirmPanel` naming the unit and its level
(`confirmReplace` in Game.tsx; `placeFromOffer(…, confirmed)` lands it), for
drag and click alike since both go through `placeFromOffer`.

### Click and drag are the same code path
Every board action — place, merge, replace, reorder, merge-placed — is reachable
either by dragging or by click-to-pick-up then click-to-drop. They are not two
implementations: both produce a `Grab` (the offer index, or the placed unit's
id + origin), `actionFor(cell, grab)` decides what a destination would do, and
`placeFromOffer` / `applyUnitGrab` carry it out. `grab = drag ?? selected` is the
single value the highlights, drop colours and hint text all read, so the two
input styles cannot drift apart or look different.

Two details that make clicking a peer of dragging rather than a fallback:
- **Hovering with something click-selected sets `dropCell`**, so the outcome
  preview — the orange fill and "⚠ Replace X" warning — appears before you
  commit, exactly as during a drag. Without this, replace would be one click
  from destroying a merged unit with no per-slot warning.
- **Clicking an illegal destination falls through to selecting it** if it's your
  unit, so clicking around the board switches what's in hand instead of dead-
  ending. Clicking the picked-up unit itself cancels; clicking off the board
  puts it down.

A placed unit that's click-selected is drawn with a **solid** gold ring, versus
the dashed outline of a drop target and the faded treatment of a dragged unit —
a drag has a ghost following the pointer to show what's in hand, and a click
selection needs its own way to say so.

### Touch: long-press is hover
Touch has no hover, so on touch and pen (never mouse) a **long-press**
(`LONG_PRESS_MS`) on any unit, either side, or on an offer card opens its info
card (`pinned` in App.tsx). A plain tap does the same where a tap has no other
job: an enemy unit, or any unit outside the pick phase. The card stays open
until the next press anywhere, and that press's click is swallowed
(`swallowClick`) so closing a card never also places or selects. A pinned unit
is held by id and read from the live board, so it tracks merges and battle.
`UnitInfo pinned` centres the card and opens it away from the finger. Mouse
hover is unchanged and is gated on `pointerType === "mouse"`, so a touch drag no
longer flashes hover cards.

Picking something up by click or tap (a placed unit or an offer) also shows its
card, for mouse and touch alike: **docked** (`dockBottom`) over the offer row,
just above the hint line. Not by the pointer, since the next tap is aimed at
the board, and not over the hint, which carries the replace warning. It is
`pointer-events: none`, so taps go through, and it goes when the selection does.

**Compact and capped (2026-10-23, a bug report):** the full card grew upward
from the hint and, with an 8-slot row and six upgrades, covered the bottom
slots: the ones the player was choosing between. A picked-up card is now
compact (`UnitInfoCompact`: name, stats, level, class, ability name, upgrade
icons; an offer's adds its ability text), and `dockFor` in Game places it
centred over the hint's column (the controls column on wide screens), with a
`maxHeight` of the room between the board and the hint wherever the two share
a column, so it can never reach a slot. Game re-renders on resize so it follows
rotation. Checked at 320×568, 402×812, 768×1024 and 1280×800: always clear of
the board. Hover and long-press keep the full card, which got smaller overall
(0.7rem, 15rem wide, one line per upgrade) and is clamped on screen
horizontally (it used to flip off the left edge in narrow windows).

### Second wave: Herald, new upgrades, Freeze, AI fit
- **Herald** (star, 1/5, classes `herald` + `support`): innate `rally` trait.
  At round start every Herald *behind* the front adds its rally (3, +1 every 2
  levels) to the front unit's attack (post-pass at the end of `applyAugments`,
  shown as a "📯 Herald's rally" detail). Sim: 47-48% holder rate, in line with
  other units. It's the first unit worth buying for the back of the row.
- **Lancer** (kite, 3/5, class `lancer`): innate `pierce`. Each landed main
  blow also strikes the unit behind its target for 1 (+1 every 2 levels),
  queued in `strike` like cleave and tagged `"pierce"`, so a dodge doesn't
  impale. Played back as a side hit ("Impale N"). Sim 51%. At 3/4 it measured
  47.5%.
- **Medic** (cross, 1/6, classes `medic` + `support`): innate `mend`. After
  each exchange, every living Medic behind its lane's front heals that front
  3 (+1 every 2 levels), `MEND_USES` = 3 times a round. Uncapped it could
  out-heal a low-attack front indefinitely and run the round to the tick cap.
  Heal events carry `source`, which the feed names. Sim 51%. At 2 healing it
  measured 46%.
- Lancer and Medic deliberately don't share classes with existing units, so
  "Strikers and Berserkers" style augments don't silently cover them.
- **Squire offer weight** (`offerWeight` in match.ts): with nine offered
  types Squires came up 1 card in 9, rarely reached knighthood and won 36-44%.
  `rollOffer` is now weighted: Squires `SQUIRE_WEIGHT` 1.3, +`SQUIRE_AUGMENT_WEIGHT`
  0.5 while that side holds a Squire upgrade, so the upgrades find you Squires.
  Every caller passes the side's augment state (app, AI, sim). SQUIRE_AUGMENT_WEIGHT
  was then cut 0.5 -> 0.2 and the AI's Squire `NUDGE` 1 -> 0.5: under AI picks the
  Squire upgrades had reached 63-65% (stacked offer weight + pick nudge), now
  55-58%; with random picks 48-51%. Sim: Squire 47.7%. At 1.6/0.8
  Knights became so common their holders won 71%. Knight holders still win ~70%:
  partly selection (a Knight means the plan already paid off), up from ~60%.
- **Character size**: `CHAR_SIZE` 0.58 of the slot height (was 0.78) so body
  and legs fit inside the row; centre `CHAR_X` and text column `TEXT_X` moved in.
  A slot's contents stop growing at `UNIT_MAX_H` (52px): rows still fill a big
  screen, but `drawUnit` draws its contents in a space scaled by `contentScale`,
  so characters and stats stay readable-sized instead of filling 80px rows.
  Phones (rowH ~42) are unaffected. Each unit's name is led by its class glyph
  (`classIcon` in `RenderState`).
- **MVP tally** (`game/stats.ts`): every tally's `key`/`name`/`merges` is
  refreshed from the roster each round, so a knighted Squire is credited as a
  Knight and the result screen shows the MVP's level in its tier colour.
- **MVP dance**: the result screen's MVP portrait loops the `dance` pose (clock-
  driven like idle; `UnitPortrait pose`): a hop on every beat, a lean and leg
  kick to alternating sides, its weapon waved overhead, happy eyes. It plays
  under prefers-reduced-motion too, at half amplitude (other portraits go
  still), and draws into a `bleed` margin past its box so it isn't clipped.
- **Reroll after picks**: the unit reroll stays available once both picks are
  made, to find cards worth freezing for next round.
- **Mixed formation** needs 5 unit types (was 4; with nine offered types 4 came
  too easily, 54.7%). Now 49%.
- **New upgrades** (all balanced with `pnpm sim 20000 --aug=random`):
  Holdout (common, `SideMods.holdout`, last unit takes 2 less per hit, ~45%:
  rarely decisive, insensitive to size), Full ranks (common, +1 attack if every
  slot is filled, 53%; +1/+1 measured 58%), Tactician (rare, 4 upgrade cards via
  `augmentOfferCount`; unmeasurable with random picks), Last light (rare,
  `SideMods.lastLight`, combat tops the last unit up by 2 attack per fallen ally
  and emits a labelled buff, 50%), Sabotage (epic, `SABOTAGE_ATK` = 4 off the
  enemy front at round start, applied in `refreshForRound` after both sides,
  51.5%), Living fortress (epic, Fortify fires for fallen Bulwarks too, in
  `settleRound`, 56%; an extra +1 attack measured 59-71%).
- **Freeze**: offer cards can be frozen (❄ beside each card). A frozen slot
  survives rerolls and carries into the next round's offer in the same slot,
  until taken (which unfreezes it; undo restores it) or unfrozen. Saved with
  the match (`SavedMatch.frozen`), re-saved on each toggle via `lastSave`. Up
  to two upgrades can be frozen (`MAX_FROZEN_AUGMENTS`, `AugmentState.frozen`,
  read via `frozenAugments` since old saves hold a single string):
  `offerAugments` deals them first at the next choice, whatever the tier, until
  taken. The third ❄ is disabled; all three would let a player bank a whole hand
  and skip the rarity ladder. Player only; the AI doesn't freeze.
- **AI fit** (`augmentFit` in match.ts): Normal's unit picks add `FIT_BONUS`
  (1) per held augment built around a type, so it fields the units its
  augments need. Skirmisher and Striker upgrades still sit at 44-46%: those
  units are rarely fielded even so (~10-15% of rows), since a full row merges
  into types it already owns.
- **Sim reports** now include unit level percentiles and a per-unit holder
  win rate (sides fielding that type at match end).
- **Legs**: every character has two stubby legs with light shoes
  (`drawLegs` in characters.ts), drawn behind the body, with
  an idle shuffle, a scamper when attacking, buckled knees when hit, tucked
  feet when hopping and a splay when falling. Characters sit 0.12R higher to
  keep their feet in the row. Enemies are drawn upright too (they used to be
  flipped vertically, which read as upside down once they had legs); only the
  forward lunge offset (`fwd * s`) points toward the opponent.

### Battle presentation
- **Damage numbers** (`drawNumbers` in `board/fx.ts`) are large, red-gradient
  and heavily outlined, with a brief glow; the killing blow is bigger still
  ("☠ −N"). Heals, blocks and bounty stay smaller beside them.
- **Battle focus** (`RenderState.battle`): the clash zone glows red above and
  blue below the centre line, each side's front unit (first living unit in the
  lane) gets a halo in its colour, and the queue behind it is drawn at half
  opacity. Dying units keep full opacity so their fall reads.
- **Battle feed**: while a round plays, the offer row shows the last
  `FEED_MAX` events: hits, dodges, deaths and every ability label, with unit
  names coloured by side. Fed from the same playback beats as the effects
  (`pushFeed` in `clash`, the side-hit sequence and `abilityLabel`), so it is
  in step with the board. Side-hit victims are announced after their own hit.
  It can be turned off in ☰ (`Settings.battleLog`); the board and damage
  numbers still carry everything it says. Two details: the row **keeps its
  reserved height** when the feed is hidden, because collapsing it would
  resize the board mid-battle — the one thing the layout exists to prevent;
  and `pushFeed` itself is gated on the setting rather than the render, since
  it fires several times a beat and would otherwise be a stream of state
  updates whose result is never shown. (The one-line round summary under the
  board, `.app__log`, is a separate thing and always shown.) **Since the
  battle view (1.7.2) the feed has nowhere to show**, so `pushFeed` is off
  altogether (`FEED_SHOWN` in Game.tsx); flip it when the feed gets a place.
- **Level tiers** (`LEVEL_TIERS` in `board/render.ts`) colour the level badge:
  1 faint grey, 2 green, 5 blue, 10 purple, 15 gold, 20 red. Set from
  `pnpm sim`'s level report: median unit ends at 5, a row's strongest at 13
  (p90 19, p99 ~25).
- **Empty slots** are a faint wash with a dotted edge and their queue position
  number, so filled slots stand out. The page backdrop is gradients only:
  enemy red light from above, yours from below, a woven floor, a vignette.
- **Side panels** (`ui/SidePanels.tsx`, ≥1100px wide only): your upgrades and
  match tallies on the left, the enemy's upgrades and difficulty on the right.

### Losing explodes your row
When the match is lost (`matchWinner === ENEMY`, so online too), every unit on
your row bursts and then one blast goes off from the middle of the row
(`explodeRow` in Game.tsx, fx kind `"explosion"` in board/fx.ts, `sfx("explode")`):
white flash, a fireball of layered radial gradients that cools from white to
red, two shockwave rings, side-coloured debris, sparks, then smoke and rising
embers. The result screen waits `EXPLOSION_DELAY_MS` + `EXPLOSION_MS` longer,
and its own embers carry on from there. Built to look the same everywhere:
plain Canvas 2D only (no `ctx.filter`, which Safari ignores; blur is faked with
gradients), particles integrated by frame time so 120 Hz phones don't run it
fast, ~130 particles. Shake is the fx layer's canvas translate, not a CSS
transform. Android vibrates (`navigator.vibrate`, only with sound on); iOS has
no vibration API, so it's skipped. Reduced motion keeps the flash and fireball
and drops the shake and most debris. A hidden browser pane doesn't run rAF, so
it was checked by stepping an `FxLayer` by hand onto a test canvas.
### Winning blows up the enemy's HP bar; the end screen celebrates and mopes
When you win the match, a beat after the last blow the enemy's HP bar explodes
in slow motion (`ui/HpBarBlast.tsx`): the same `"explosion"` fx as a loss plus
smaller bursts along the bar, on a full-screen canvas whose fx clock runs at
`SLOW` (0.4) of real time, the boom pitched down (`sfx(..., rate 0.6)`), the
bar hidden in the flash (`HpBar blown`). It ignores the battle speed: it
happens once, at the very end. The result screen waits `HP_BAR_BLAST_MS`.

On the result screen the winning side's units dance and the losing side's are
sad (`pose: "sad"` in characters.ts: slumped, slow sway, droopy eyes with the
inner brows raised, a frown and a tear rolling down), in the unit table's
portraits and the MVP's. Both poses play under reduced motion at half strength.
### Augment badges are derived, never stored
Each augment carries a unique `icon`, and every unit shows the icons of the
augments currently changing its numbers (`Unit.auras`, augment ids in pick
order). `applyAugments` rebuilds that list from scratch each round alongside the
stats, and only records an augment whose delta for *this* unit is non-zero — so
Overwhelm's badge disappears when you fall behind on unit count, Momentum shows
nothing at zero stacks, and Vanguard's Edge follows whoever is front now. A
badge therefore always means "this is why the number differs from the base
stat", which is the whole point; caching the list would let it drift.

Both sides are badged, since `applyAugments` runs for the enemy too — reading
what's buffing the opposing front unit is real information, and it pairs with
the existing Enemy tab in the Upgrades panel. That panel lists each icon beside
its name and is the legend; the board badges are deliberately just a hint, since
at 10 rows on a phone they're only a few pixels across. The renderer takes an
`auraIcon` resolver in `RenderState` rather than importing the augment catalogue,
keeping `board/render.ts` generic over the game layer, and lays badges out
right-to-left with a `+N` overflow that adapts to the space the unit's name and
level badge leave free.

### Battle playback is chained, not pre-scheduled
The HUD speed button **cycles 1× → 2× → 3× → 1×** (`SPEEDS` in game/save.ts),
persisted with the settings so it outlives the match. One button rather than
three: it's pressed mid-battle and the HUD row is already tight on a phone, so
the label always names the speed in force and the tooltip names the next one.
Speed was a `fast` boolean (3× only) until 2× was added; `loadSettings`
migrates both the old blob field and the older `duel-deck:fast` key to 3×,
rather than quietly resetting anyone who had it on. Measured on one round:
19.8s / 8.3s / 6.0s.

Being changeable *mid-battle* dictated the playback structure: frames used to
be scheduled up front at absolute offsets, which meant a speed change could
only take effect by re-running the effect — restarting the round from the first
blow. Playback now chains one timeout per frame and re-reads `speedRef` at each
boundary, so a change applies from the next beat with no replay. `speedRef` is
a ref rather than the `speed` prop precisely so it stays out of the effect's
dependency array; putting `speed` in there would reintroduce the restart.
The beats themselves are `playBattle` in `ui/game/playback.ts` (it reads the
speed through `stage.scaled`); the frames and pacing are in `ui/game/frames.ts`.

### Combat keywords and side mods
Augments can grant more than stat deltas. `traits` puts combat keywords on a
unit (`UnitTraits`: first strike, cleave, thorns, lifesteal, damage reduction,
executioner, last breath), rebuilt each round alongside the stats and read by
`resolveRound`, which tags the resulting events so playback can show them.
`mods` are side-wide (`SideMods`: bounty, capacity) and land on `board.mods` in
`refreshForRound`. Capacity is always set explicitly per side — Reinforcements
grows the board to 6 rows, and an implicit default would hand the other side
the extra slot too. Round-end bookkeeping (Momentum, Rally, kills for Overwhelm,
Veteran growth) lives in `game/roundEnd.ts`, shared by the app and `pnpm sim`.

First strike and Charge are both "first swing of the round" effects, tracked
per unit in `RoundState.opened` — so a Striker that steps up mid-round gets
them too, not just the one leading at tick 0 (that was a bug). The front-slot
augments (Vanguard's edge, Champion, Shield wall, Spearwall) are different: they
apply to the unit leading the row when the round starts, recomputed each round,
and their descriptions say so.

### Unit abilities
Every unit has an innate ability (`UnitStats.ability` for display;
`innateTraits(key, merges)` for the mechanics, seeded into `unit.traits` before
augments each round). Abilities grow with merges (`ability.scaling`), and that
one function feeds combat, the hover breakdown and the Codex alike.
Evasion stays at one dodge — a second made merged Skirmishers near-untouchable
(63–84%) — so its merges add a riposte instead. Abilities: Guard
Bodyguard and Squire Pass the torch (`deathBuff` on the unit behind), Knight
Armour + Last rally (`deathBuff` on all allies), Striker Charge
(`openingBonus`), Skirmisher Evasion (`dodgeFirst`), Bulwark Fortify
(`growOnSurvive`, applied in `settleRound`), Berserker Overflow (`cleave`; the
Cleave upgrade adds `cleaveFull`). Stats were scaled down ~⅓ alongside, and
units were tuned with a round-robin of single-unit builds (every one within
~44–56% of the others). The stalemate guard counts swings, not landed damage,
so two dodging fronts don't end a round as a draw.

### Level cap, Mastery and Drill
Units stop at **level 10** (`MAX_LEVEL`, `MAX_MERGES` = 9 in `engine/units.ts`).
A cap of 12 was tried on 2026-10-16 and dropped for earned slots (below); it
had lifted Knight rows to 66% (`POST_KNIGHT_STEP` 4 brought them back to 59%).

**Earned slots:** every unit that reaches the cap opens one more slot in its
side's row (`Board.earnedSlots`, set in `refreshForRound` as the most maxed
units the side has had, up to `MAX_EARNED_SLOTS` 3, so a row of 8). It never
shrinks, so replacing a maxed unit keeps its slot. This replaced the
Reinforcements upgrade (retired) as the answer to long matches stalling on a
full, maxed row. Ascendant keeps its single slot. Sim: median match 20 rounds,
Knight rows 62%. On a 375×667 phone a full 8-slot row on both sides draws
units ~13px tall; 375×812 is fine (~24px).
`canAbsorb` is the one rule (like with like, within the cap), used by
`canMerge`/`mergePlaced` in board.ts (so the AI and every merge path obey it),
by the drop rules in Game.tsx and by the AI's pick values. Placed-onto-placed
merges add levels, so two level-6 units can't fold into a 12. A maxed twin
can't take a card: with room the drop inserts beside it, with a full row it's
not a target at all (replacing a maxed unit with its own type would only throw
its levels away); the board label reads "MAX LEVEL 10". `mergeCapFor` returns
Infinity for a side whose mods say `uncapped` (Ascendant).

At the cap a unit's ability takes its **Mastery** form, a branch in
`innateTraits`, so combat, the info card and the Codex share it
(`UnitStats.mastery` is the text): Guard's Bodyguard covers every ally;
Striker charges each new enemy (`chargeEach`: Charge keyed per target);
Skirmisher dodges twice; Bulwark's Fortify adds +1 attack; Berserker's
Overflow chains (`cleaveChain`: an enemy its Overflow kills passes the rest
on; it was uncapped overflow until 2026-10-14, the same as the Cleave upgrade); Herald's rally adds as much health
(`rallyHp`); Lancer impales two deep (`pierceDeeper` 1, units beyond the
first); Medic mends 5 times (`mendMore` 2, mends beyond the usual 3); Knight's armour is 2. The badge reads gold "MAX"
(`levelLabel`); `LEVEL_TIERS` became 1/2/5/8/10/11+, red being past the cap.
Reaching it gets a banner and the knighting sound.

**Upgrades go past the cap** (2026-11-30, feedback `2026-11-23-do3t9cn8`;
`PROTOCOL` 20): the level-up upgrades (Field promotion, Battlefield
commission, Apotheosis, Heroic legion, Drill sergeant) give all their levels,
cap or not, and can target a maxed unit (`levelUp` no longer stops; their
`can` is always true). Merging still stops at the cap (`canAbsorb`), so past
it a unit only grows through upgrades; it stays mastered, its badge turns red
("Lv12"), and abilities that grow per level keep growing. Sim (`pnpm sim 10000
--aug=random`, before → after): Apotheosis 63.6 → 71.3%, Commission 59.2 →
64.2%, Drill sergeant 57.9 → 63.3%, Field promotion 60.2 → 63.2%, Heroic
legion 49.1 → 50.6%; median match 21 rounds either way, top level at match end
p99 15, max 22. Apotheosis's AI now picks the highest-level fighter.

**Drill:** once every slot holds a maxed unit (`rowMaxed` in match.ts), picks
can only replace, so each pick left unspent at Battle gives every unit +1
attack for that round (`drillFor` → `AugmentState.drill`, applied in
`applyAugments`, cleared at the next round, sent with the online commit). Not
permanent stats (that would undo the cap) and not healing (two maxed rows could
stall). The Battle button skips the "picks left?" confirm then.

Sim after the cap (`pnpm sim 12000 --aug=random`, 2026-10-13): units 44-59%
(Knight 59%, Skirmisher 58%; Squire 44% as an unknighted Squire at match end),
upgrades 43-60% (Bloodpact, Champion, Legion top; Squire upgrades fell to
44-45%), median match 21 rounds, median unit level 7 and most rows' best unit
at 10, Drill in 0.7% of rounds.
### Match settings (chosen as a match starts, and the host's for a duel)
`MatchRules` (game/match.ts): starting health, **Easy mode**, **Class
bonuses** and **Upgrades**. Chosen in a sheet that opens between pressing
Play (vs CPU) or Host a duel and the match starting (`setup` in Title.tsx;
its button is Start match / Host duel), not on the menu itself. The last
choices are remembered (`Settings`). Used for a new CPU match and for a duel you
host: the room stores them (`Room.rules`, create-only in the database rules,
startHp must be 100/200/300) and the guest's `Session.rules` comes from the
room, so both devices build the same board. They ride on the board
(`Board.startHp`, and `Board.rules` holding only the switches that differ from
the defaults) and are read through `rulesOf`. Easy mode is UI-only: a unit
reroll goes on the undo stack (`UndoEntry.offer`/`unitRerolls`) and undoing it
brings the old cards and the reroll back. Class bonuses off makes
`refreshForRound` pass no synergy and hides the meter; Upgrades off means no
round offers a choice (`isAugmentRound` gated in Game), so the CPU never takes
one either. Non-default settings show on the round-1 banner, in ☰ and in the
host's lobby. The tutorial always uses the defaults. `PROTOCOL` 7.

Starting health: both pools start at 100, 200 (default) or 300 (`START_HP_OPTIONS`), or a
custom whole number from `START_HP_MIN` 20 to `START_HP_MAX` 2000 (`clampStartHp`; the
database rules check the same range for a hosted duel's `rules.startHp`),
stored on the board as `Board.startHp` (absent = 200, so
old saves read right) and read through `startHpOf`. Everything that assumed 200
scales with it: the HP bars' max, the result screen's bars, Field medic's heal
cap, Desperate measures (below 30% of the start) and Bloodpact (costs 40% of
the start, `hpCostShare`/`hpCostOf`).
### Ascendant (epic): one unit, no cap
**Retired 2026-10-16** (`retired: true`): not offered, not listed in the Codex
or the upgrades panel (`OFFERED_AUGMENTS`), pending more testing. Its code stays
so a saved match that already holds it still plays; delete the flag to bring it
back.
Taking it trims your row to one unit (`keepChampion` in `refreshForRound`,
choosing `championOf`: the strongest fighter by base attack × health, front-
most on a tie, and a support unit only when the row has nothing else, since
support abilities work from behind the front; deterministic for online). It
was the highest level until 2026-10-15, which let the CPU keep a lone Acolyte.
The AI scores Ascendant by fit (`aiAugmentScore`): never with a support
champion, and up or down with the champion's share of the row's power
(`ASCENDANT_SHARE` 0.35 breaks even). Sim with AI picks: holders 52.5% →
54.6%; with random picks 48.4%. Its and its mods are `capacity: 1` (beating Reinforcements) and
`uncapped`. Uncapped means `mergeCapFor` is Infinity and `canAbsorb` lets
**any** type merge into the champion, since with one slot it would otherwise
only grow on the rare matching card. Merges use the card's own gain (half its
stats; a Squire card its escalation step). The badge goes red past 10.
Two champions kept killing each other in the same blow, and a draw deals
nothing, so mirror matches ran to the 300-round sim cap: now, when both rows
fall together, an Ascendant side's champion still hits the enemy pool for its
attack (`RoundResult.ascendantHit`). Sim (12k, `--aug=random`): holder 47%,
0 cap hits, longest match 53 rounds.
### Warden and Acolyte (support, third wave)
- **Warden** (octagon, 1/6), **Barrier**: from behind the front, the front
  starts the round with a shield of 4 (+1 a level) that soaks damage before
  health (`shield`, spent in `strike` and counted as blocked). Mastery shields
  the unit behind the front too. A shield never adds health, so unlike
  uncapped healing it can't stall a round. Sim (10k, `--aug=random`): 3 + 1
  every 2 levels was 41%, 4 + 1 a level 52%.
- **Acolyte** (teardrop, 1/8), **Lifebond**: from behind the front, it gives
  up half its health and the front gains it for the round (`lifebond` is the
  multiplier on the gift; it still only loses half). Mastery adds +2 attack to
  the front. Sim 50%.
- Sanctuary doubles them (barrier, and the gift) along with rally and mend.
- **Shield bar:** a shielded unit shows `🔰N` after its stats and a blue bar
  under its HP bar (`COLORS.shield`). Combat records what's left on the unit
  (`shieldLeft`, cleared each round by `applyAugments`) and on the hit event,
  so playback drains it blow by blow.
- **Rally, Lifebond and Barrier happen as the round opens,** not in the
  pre-round stats: `openingBuffs` in combat.ts applies them and returns buff
  events (`RoundResult.opening`; Barrier's carry `shield`), which playback
  shows as their own beat before the first blow (the Acolyte's `−N♥`, the
  front's gain, `+N🔰`). While picking, every unit shows its own, unbuffed
  numbers. Playback gives each supporting unit its own beat
  (`OPENING_BEAT_MS`), one after another. `openingBuffs` replaces a unit's `traits` rather than mutating it:
  `resolveRound`'s clone shares traits objects with the caller's board.
### Supports help the unit directly in front (1.7.0); Beacon and Sentinel
Since 1.7.0 every support ability lands on the unit **directly in front** of
the supporter, not the row's front unit (`supportTarget` in combat.ts, used by
`openingBuffs` for Rally, Barrier and Lifebond, and by `mendHeals`). A support
leading the row does nothing. Supporters act front to back, so one gift never
feeds a later one. Barrier's reach (a mastered Warden, Aegis) now extends
*ahead* of the shielded unit, so it adds nothing when the target is the front.

**Beacon** (support, lantern, 1/6), **Relay** (`relay`, a percent): a support
ability reaching it goes on to the unit in front of it at ×1.5 (+0.1 a level,
×3 mastered, `BEACON_MASTER_RELAY`). Beacons in a row chain, each **adding**
its bonus over ×1 (two level-1 Beacons ×2), up to `RELAY_CAP` ×3 in all; the
total is applied once and rounded once (`boost`, never below the original).
Chains multiplied until 2026-10-23 (three mastered ×27): three Beacons and an
Acolyte won 97-100% of rounds against random rows of the same level (a
one-round head-to-head like `pnpm synergy`), the front gaining ~600 health at
level 10; a player reported it. Now 53-68%, below one Beacon and an Acolyte
(74-80%, unchanged, since one Beacon never passed ×3). A cap of 2.5 measured
45-53% but would cut a lone mastered Beacon below its ×3. The bounce labels
show the chain's running total (×1.5, ×2, ×2.5). `pnpm upgrades` checks it.
A Beacon with nobody ahead keeps what it gets. Buff and heal events carry
`via` (the Beacons passed) and `amp`, so playback hops the effect through each
Beacon (`HOP_MS`) and labels it "· Beacon ×1.5". Sanctuary doubles abilities
before any Beacon amplifies them.

**Relay playback** (`relayHops` in ui/game/playback.ts, fx kind `"relay"`): a relayed
buff or Mend is shown hop by hop, `RELAY_HOP_MS` (560) each: a gold orb arcs
from the source to the first Beacon (the arc bulges sideways, since rows are
stacked and an upward arc overshot), bounces off it (squash ring, sparkles,
"×1.5 ↑", `sfx("relay")`, the Beacon's attack pose) and flies on, bigger
(`amount`, capped at 2×), to the next Beacon or the unit it lands on, where
the buff applies. A relayed Mend's heal waits for the orb to arrive. The
browser pane doesn't run animation frames while hidden, so it was checked by
stepping an `FxLayer` by hand onto test canvases. Hover text (`UnitInfo`'s
trait lines) says "the unit in front of it" for every support, explains the
Beacon's bounce and gives the Sentinel's reflect with a 10-damage example.

**Sentinel** (defense, pillar, 2/8), **Retaliate** (`reflect`, a percent):
each blow it takes sends `floor(raw × reflect%)` back at the attacker, 20% +2.5%
a level, 50% mastered (halved 2026-11-02, below). Based on the blow's full strength, before its own
armour or shields, so it scales with the attacker's attack: the counter to a
runaway hitter. Played as a thorns blow (never reflects again, so two
Sentinels can't loop), labelled "Retaliate". Its own class tag (`sentinel`, not
`tank`), so the tank upgrades whose text names Guards and Bulwarks don't
silently cover it.
**Evasion vs Retaliate** (2026-11-01, a feedback report): a unit with Evasion
also dodges the first Retaliate it meets each round, on top of its usual
dodge (`RoundState.dodgedReflect`, checked where the reflect is queued). Its
one dodge was normally spent on the Sentinel's own swing, so the Skirmisher
took its own blow back, which read as a dodge that failed. `PROTOCOL` 16.
**Retaliate halved; reflected damage feeds no lifesteal** (2026-11-02,
feedback "very strong when paired with acolytes"): 20% +2.5% a level, 50%
mastered (was 40% +5%, 100%), and Vengeance +10% (was +20%). Measured one
round against random rows of the same level, a Sentinel fronting Beacon,
Acolyte, Herald, Lancer won 65/75/91% at levels 5/8/10 (with Blood moon
92/96/99); a Guard in its place 48/50/66. Capping each Retaliate (at 1× or
2× its attack) or a 70% Mastery barely moved it: its value is many small
reflections off a big health pool. After: 45/62/76 (Blood moon 70/85/93),
Guard row 56/58/79. Full sim: Sentinel holders 49% → 46.8%. Reflected blows
(Thorns, Retaliate) land through `reflectBack`, which sets `ctx.reflecting`
so `dealt` (lifesteal) skips them; a Riposte is the dodger's own swing and
still counts. `pnpm upgrades` checks both. `PROTOCOL` 17.

**CPU arrangement** (`supportOrder` in match.ts): sorted by attack, supports
sat at the back buffing each other. Now: the strongest fighter, every Beacon,
then a support; then each further fighter followed by one support. Normal uses
it; Hard tries it alongside its other formations. `PROTOCOL` 10.

Medic is structurally weaker under this rule: to heal the fighting unit it
must stand right behind it, so when that unit falls the Medic is next in line.
A bigger heal (5) barely moved it (38% → 42%). The fix: **a Medic leading the
row heals itself** (`mendHeals` falls back to the Medic when `supportTarget`
finds nobody ahead). Aegis became the Warden's equivalent (`barrierSelf`).

### Upgrade review (2026-10-20, telemetry Oct 14–20 + sim)
Telemetry is thin (104 matches, one device played 74), so a change needed the
sim and real players to agree, or real players ignoring an upgrade outright:
- **Legion** (sim 58%, real 83% n=40, most taken): +1/+1 now only for units
  of the row's most common class (`legionClass`; a tie goes to the front
  unit's class). Sim 52.6%.
- **Unbreakable** (sim 57%, real 86% n=35): stacked with Knight armour and
  Bastion. Now `minArmour` 1, a floor `reduced()` takes the max of rather than
  a sum. Sim 56%. Armour already never takes a hit below 1.
- **Desperate measures** (taken 0 of 23 offers): below 50% HP, +2 attack
  (was 30%, +3). Sim 54.5%.
- **Aegis**: Barrier's reach ahead was mostly wasted under the new rule; now
  the Warden shields itself (`barrierSelf`). **Bastion** covers Sentinels.
- **Retired** (`retired: true`, code kept for saves): Steady footing (0 of 19),
  Glass cannon pact (0 of 15), Tank wall (4%), Last breath (5%), Bounty (6%, a
  weaker War chest), Counterstrike (4%).
- **New**: Duelist (Skirmishers +1/+2, Riposte +2; replaces Steady footing and
  Counterstrike), Signal fire (Beacons' `relay` +50), Vengeance (Sentinels'
  `reflect` +20). Sim 45–48%, where unit upgrades always read (the CPU rarely
  builds around them).
Left alone: Bloodpact (sim 62% but taken 4% for real; its HP cost was accepted
in an earlier pass), United front and Overwhelm (57-58% sim, no real signal).

Sim after all of it (12000, `--aug=random`): units Knight 63%, Sentinel 50%,
Acolyte 49%, Warden 46%, Herald 46%, Medic 42%, Beacon 40% (n=592); median
match 23 rounds.

**More rares and epics** (same day): there were 38 commons, 12 rares and 5
epics, so from round 9 the same epics kept coming up. Now 33 / 20 / 9.
Promoted to rare (the strongest commons in the sim): Battle fury, United front,
Overwhelm, Mixed formation, Bloodpact. New rares: Phalanx (first two units −1
damage per hit, 47%), Undying (the *back* unit endures once a round; on the
front it measured 61%, now 45%), Twin fangs (Strikers and Berserkers +1 attack
per other one, up to +3; 45%). New epics: Sanctum (Sanctuary's doubling without
the full row, not stacking with it; `doubleSupport`, shared), Iron curtain
(shield of a tenth of base health, at least 2: a quarter measured 71%, an
eighth 59%), Colossus (highest-level unit +3/+6: +4/+8 was 58%), Warlord (+1
attack per 4 upgrades held, up to +2, via `AugmentContext.upgrades`: per 2 up to
+3 was 68%). All four epics now 56–58%, beside Champion and Unbreakable.

**Level cap 12 or 13** was re-tested the same day (8000 games each): Knight
rows 62% at 10, 69% at 12, 72% at 13; match length unchanged (median 23).
So rather than raise the default, the cap became a **match setting**
(`MatchRules.levelCap`, `LEVEL_CAP_OPTIONS` 8/10/12/15, not below 8 because a
Squire is knighted at 7). It rides on the board (`Board.levelCap`, absent = 10,
read through `levelCapOf` in engine/board.ts) like `startHp`, and everything
that read `MAX_LEVEL` now takes the board's cap: `mergeCapFor` (cap − 1
merges), `isMastered`/`innateTraits` (Mastery at the cap, passed into
`applyAugments`), earned slots, the board's level badge (`levelTiers(cap)`:
fixed tiers below, gold at the cap, red past it), `UnitInfo`, the result
screen's chips and the "MAX LEVEL N" drop label. `MAX_LEVEL` stays as the
default. The settings sheet has a Level cap row; the chip and `rulesSummary`
show a non-default cap. Duels use the host's: `rules.levelCap` is create-only
in the database rules (8/10/12/15).

**Fixed 2026-10-21:** `cloneBoard` didn't copy `levelCap`, and the board is
cloned every round (the respawn snapshot), so from round 2 every match fell
back to cap 10: at cap 8 units never mastered, at 12/15 they mastered and
stopped at 10. Any new `Board` field must be added to `cloneBoard`.

### Upgrade buffs (2026-10-23, telemetry 1.7.x + sim)
Upgrades both the sim and real picks (18 matches on 1.7) left for dead,
buffed: **Aegis** (sim 43%, taken 0 of 7) also +2 Barrier; **Devotion**
(46%, 1 of 12) +6 health (was +4); **Twin fangs** (44%, 0 of 3) +1 health
per other Striker/Berserker as well as attack; **War chest** (46.5%, 1 of 9)
8 damage / heal 6 (was 6 / 4); **Squire's drill** (43.5%, 0 of 3) Squires
+2 health, Knights +1/+2 (was +1 health / +1 attack). Sim after (12000,
`--aug=random`): War chest 49.8%, Aegis 46.0%, Twin fangs 46.2%, Devotion
46.4%, Squire's drill 43.9% — the unit upgrades still under-read because the
CPU doesn't build around them. Left alone: Bloodpact 59.6%, United front
58.7%, Overwhelm 56.5% (sim-high but rarely taken for real); Knight 63.6%
and Medic 41.9% as units (real players field Medics and Beacons a lot and
win, so their low sim rate is likely the CPU's play).

### Upgrade check (`pnpm upgrades`, scripts/upgrades.ts)
One small scenario per offered upgrade, through the real engine
(`refreshForRound`, `resolveRound`, `settleRound`), asserting what its
description says, plus the level cap surviving a round at every cap. It fails
if an offered upgrade has no check, so a new upgrade needs one. Run it with
netcheck after any change to upgrades or the engine. The first run
(2026-10-21) found:
- the level cap bug above;
- **Bloodpact online:** the cost was only charged on the taker's device, so
  the two devices disagreed about their health from then on (and about
  Desperate measures). `chargeNewUpgrades` charges it on the other device
  when the commit first shows it; netcheck now keeps one view of both pools
  per device and takes Bloodpact often, and found 238 desyncs without it;
- **Banner of hope** read the Herald's Rally without War horn and at cap 10
  whatever the match's cap. It's now a post-pass in `applyAugments` that reads
  the finished Rally (before any doubling, which then doubles both). Sim 51%;
- the info card wrote nothing for upgrades that only add to an ability
  (Skewer, Stimulant, Blessing, Banner of hope): `describeTraits` has lines
  for those now.
`PROTOCOL` 11 (12 with the 2026-10-23 upgrade buffs).

### Third-wave upgrades (one or two for every unit)
Lancer, the four supports and the Skirmisher had no upgrades built around
them. Added 2026-10-14, each leaning on the unit's ability: Long reach (Impale
+3), Skewer (rare, Impale one deeper), War horn (Rally +3), Banner of hope
(rare, Rally also gives that much health), Triage (Mend +2 and once more),
Stimulant (rare, each Mend also +2 attack on the front, a labelled buff in
`mendHeals`), Thick barrier (Barrier +4), Aegis (rare, Barrier covers one more
the unit behind the front), Devotion (Acolytes +4 health), Blessing (rare,
Lifebond also +3 attack), Counterstrike (Riposte +3) and Choir (rare, Support
units +1/+3). The rares echo Masteries but stack with them (hence
`pierceDeeper`/`mendMore` as extras over the default rather than absolute
values). Sim (12k, `--aug=random`): 45-49%, after buffing the first draft
(43.8-49.4%); the AI rarely fields supports, so like the other unit upgrades
they under-read.

**No upgrade may duplicate a Mastery or be dead on arrival** (review
2026-10-14). Aegis and Cleave used to be exactly a mastered Warden's and
Berserker's ability, so they did nothing for those units: Barrier's reach is
now a count (`barrierReach`) that Aegis adds to, and Berserker's Mastery became
chaining. Ascendant `excludes` the upgrades a one-unit row can't use
(Reinforcements, Mixed formation, United front, Last light, Knight's oath,
Veteran), so `offerAugments` stops dealing them once it's held. Upgrade icons
must also differ from the board's non-upgrade badges (🔥🧱🕊 synergies, 🎯
Drill, 📯🔰💞 supports): Battle fury, Iron will, Precision strikes and
Ascendant were moved off clashing icons. `PROTOCOL` 4.
### Classes and full-row synergies
Every unit has a class (`UnitStats.archetype`, separate from `classes`, the tags
upgrades target): **Attack** Striker, Berserker, Lancer, Skirmisher, Archer;
**Defense** Guard, Bulwark, Squire, Knight; **Support** Herald, Medic, Warden, Acolyte. Shown on
offer cards (top corner), info cards and the Codex. When every slot of
a row has at least `SYNERGY_MIN` (5) units, all of one class (not "every
slot", since earned slots grow rows past 5; never a 1-unit Ascendant row), `synergyOf` picks its synergy and
`applyAugments` applies it for the round, badged and itemised (`syn-<class>`
auras): **🔥 Full Assault** +2 attack and Overflow for every unit (half the
overkill, up to 3; Berserkers keep their own); **🧱 Iron Line** a 5 shield on every unit each round
(`IRON_LINE_SHIELD`, shown on the shield bar); **🕊 Sanctuary** every support
ability counts twice (Herald rally and its Mastery health, Medic mend). The
`endure` trait (front survives a lethal blow on 1) is still in combat but unused. The round
banner announces it. While picking, a **synergy meter** leads the pick label
(`SynergyMeter` in Game.tsx): the class the row is closest to (most units;
ties go to the front unit's class), one pip per slot (filled for that class,
hatched for another, hollow for empty) and "N more", "swap N" or the
synergy's name in gold once it's on. It shows once two units share a class.
Offer cards of that class get a glowing class badge. Completing it while
picking gets a banner with the bonus, the knighting sound and sparkles on
every unit; breaking it (a replace) gets a quiet banner. Banners with a second
line (`sub`, the synergy's effect) stay up ~3 s instead of 1.7; emoji in a
banner are wrapped (`withEmoji`) since the gradient text turns them to blobs. Only pick-to-pick
changes count, since the board also changes as units fall in battle. Normal leans toward a class once 3 share it
(`SYNERGY_NUDGE`); Hard finds synergies through its search.

Tuning: `pnpm synergy [trials] [--level=N]` (scripts/synergy.ts) plays a
one-class row with its synergy on vs off, one round against random rows at
the same level, and prints what it's worth. 2026-10-15, levels 2 / 5 / 8:
Assault (+2 attack, Overflow for all) +30 / +20 / +18; Iron Line (5 shield) +40 /
+33 / +28; Sanctuary +35 / +48 / +57 (an all-Support row is weak without it:
44% / 28% / 12%). Before: Assault at +1 attack +22 / +18 / +18, felt weak
because true strike only matters against Skirmishers; Iron Line at +3 health
+27 / +24 / +15, fading as health grows. True strike was dropped (it only
matters against Skirmishers; the trait is still in combat, unused, like
`endure`). Tried and dropped: +2 attack with true strike (+28 / +18 / +18),
with Charge +2 for all (+29 / +18 / +17), plain +2 attack (fades to +12 at
level 8), and First strike for all (99% on: far too strong). A permanent +1 health per round won was the other Iron Line idea.
At match level (`pnpm sim 10000 --aug=random`) Iron Line
holders win 49% (45% at +2, 56% at +4); synergies fire in ~4% of AI rows
(Defense 3.8%, Attack 0.8%, Support never: the AI doesn't build five
supports), so real-player telemetry will be the better measure.
### Codex (ui/Overlays.tsx `CodexView`)
The reference screen, from the title screen and ☰ (it was "Units"; renamed so
it can hold more than units). Two tabs: **Units**, with the three classes and
their full-row bonuses at the top and the units grouped under their class, and
**Upgrades**, every augment grouped by rarity (silver, gold, prismatic, each
headed with its count and odds), by category within each, the card showing
its category. They link both ways: a unit in a
class card jumps to its entry, a unit's upgrade chips jump to the upgrade, and
an upgrade's unit chips jump back (`unitsAffectedBy`; upgrades touching every
unit or none list no units). The target scrolls under the sticky header
(`scroll-margin-top`) and flashes gold. ☰ also has What's new.
### Squire → Knight
The late-game unit. Player-facing rule: **a Squire is knighted at level 7**
(`KNIGHT_LEVEL`; level 6 with Early knighthood). Internally that is `KNIGHT_AT`
= 6 merges. Every Squire, either side, shows the countdown on its row ("⚜ N more
to Knight", shortened to "⚜ N" or dropped when the stats leave no room) and on
its info card. Both read `squireToGo` in App.tsx, which uses that side's own
`knightAt`, so Early knighthood is counted. It reaches the renderer as the
injected `promoteIn` resolver, like `auraIcon`. A Squire is the weakest body in the offer (2/4), but its
merges don't use `MERGE_RATIO`: the n-th merge into a Squire line adds
n × `SQUIRE_STEP` (`engine/units.ts`), so each is bigger than the last. At
`KNIGHT_AT` merges (`knightAt` — Early knighthood lowers it by one) it is
promoted in place to a Knight (`promoteToKnight`): same id, merges and grown
stats, plus `KNIGHTING_BONUS` and innate `damageReduction` 1 (`UnitStats.traits`,
seeded into `unit.traits` before augments each round). Knights are never offered
(`OFFER_KEYS`), and Squires keep merging into them (`mergesInto`). Promotion
runs in `refreshForRound`, which follows every merge path, so none can skip it.

Balancing note: the sim showed an AI that leans into one ever-growing unit wins
far more often regardless of the unit's stats — concentration is the dominant
plan in front-only combat, and the Squire's escalation amplifies it. The AI
values a fresh Squire like a mid-tier pick (`SQUIRE_PICK_VALUE`) and only
nudges it up when holding a Squire augment; raising that nudge makes Squire
augments read far stronger than they are.

### Rarity, rerolls and the AI's row
**Superseded in 1.8.0 by "Upgrade choice, ARAM Mayhem style" below** (the
common/rare/epic ladder and the whole-hand reroll and freeze are gone). Unit
picking has `UNIT_REROLLS` (1) per round, plus one with Scout, rerolling every
slot that isn't frozen, including ones already taken this round (their units
stay on the board, spent picks stay spent; undo can't cross it outside easy
mode). The AI fills its row before merging (`deployToBack`): merging first left it
fielding two or three bodies, and with survivor damage empty slots are lost
damage. Hovering a unit shows `UnitInfo`, built from `unit.auraDetails`, which
`applyAugments` rebuilds with the stats.

**Choosing an upgrade takes two steps** (`AugmentPanel`): a tap only selects a
card (glow and ✓), and "Take <name>" under the cards commits it. A single tap
used to commit, and players picked the wrong one by accident. Taps are also
ignored for `AUGMENT_ARM_MS` (600) after the cards are dealt (the panel opens
right as a battle ends, while cards are still flipping in, and again after a
reroll), and a reroll drops a selection it replaced. Freezing doesn't re-arm.

### Upgrade choice, ARAM Mayhem style (1.8.0)
Modelled on League's ARAM Mayhem augments, at the user's request:
- **Rarities are silver, gold, prismatic** (`Rarity`; absent = silver), and
  every card in a choice shares one. It's drawn by `rollRarity(seed, tier)`
  from `RARITY_ODDS`, a fixed 50/35/15 at every choice (the user's call; the
  first version climbed from 75/25/0 to 25/40/35, and its sims below used
  that), hashed (FNV-1a plus murmur3's finalizer: FNV alone barely moved
  between "seed:1" and "seed:2", so 91% of matches got one rarity all match,
  found in the user's first local match; `pnpm upgrades` now checks it)
  from a seed both players share, so **both players get
  the same rarity**: online the seed is `<room code>:<match number>`; against
  the CPU it's `SavedMatch.seed` (`newUpgradeSeed`), and the CPU's
  `aiTakeAugment` takes the rarity as an argument. If a rarity runs dry the
  rest of the hand comes from the nearest other rarity.
- **Each card has its own reroll** (`AUGMENT_REROLLS` = 1 per card), a button
  under it (`rerollAugment`: same rarity, never a card already shown this
  choice). **No freezing** (the `frozen` field is gone; old saves' copy is
  ignored). The CPU rerolls each card scoring under its bar once.
- **Cards** (`AugmentPanel`, `.aug-card` in overlays.css): tall, a rarity
  gradient frame round a dark panel, icon in a glowing circle, name, a
  category chip ("Choose a unit" for those), description; gold and
  prismatic get a sheen sweep (transform only, off under reduced motion).
  The overlay now covers the whole screen at every width, centred, max 44rem.
  Still two steps (select, Take).
- **Choose-a-unit upgrades** (`AugmentDef.target`: `can`, `apply`,
  `aiScore`, `verb`): Take opens a third step listing your units (those it
  can't land on disabled). `applyTarget` lands it once, at pick time; stat
  bonuses are `grants` (they travel online on the unit, like Last stand),
  level-ups go through `levelUp` (each level as a merge of its own type, a
  Knight as a Squire merge, stopping at the cap), Mirror image places a copy.
  They're only dealt while some unit can take them (`OfferContext`). The CPU
  picks with `aiTarget`.
- **Pool** after 1.8.0: 32 silver, 29 gold, 26 prismatic. The four strongest
  silvers moved to gold (Thorns, Momentum, Full ranks, Desperate measures) and
  four golds to prismatic (Overwhelm, United front, Bloodpact, Mixed
  formation); 24 new (see the 1.8.0 patch notes).
Holder win rates are now measured against an opponent holding the same
rarity, so ~50% within each tier is the target.
First sim (12000, `--aug=random`) had the new prismatics far out: Apotheosis
(straight to the cap) 72%, Blood moon (half lifesteal) 72%, Golden age
(+2/+4) 65%, Mirror shield (3) 61%, Juggernaut (+6/+12) 58%; Avalanche
(half, up to 3) 38.5%, Golden fleece (6/15) 40.5%. Retuned to 5 levels, a
quarter, +1/+4, 2, +5/+10, in full, 10/25: everything 42–63% (Apotheosis
63%, Golden age/Commission 59%, Field promotion 58%; Tactician 41.7%, Golden
fleece 42.2%, Skewer 43%) except Mirror image, 75% on n=126 (it needs an
empty slot, which sim rows rarely have). Median match 22 rounds. Hard still
beats Normal 88% (n=400). `PROTOCOL` 13.
**Legion buffed to +2/+1** (2026-11-01, the user's call: +1/+1 sat beside
Golden age's +1/+4): sim 56.7%, Golden age ~60-66% (+2/+2 measured 64.5%).
`PROTOCOL` 15.
Earlier, at the user's call: **Legion** back to +1/+1 for every unit (the
most-common-class rule and `legionClass` are gone; it measured 46% as a
prismatic), **Mixed formation** +2/+2 with 5+ types (was +1/+1, 47%).
Sim after (6000): Legion 48.6%, Mixed formation 56.3%. Also new, gold:
**Mantis shrimp** 🦐 (the user asked for a shrimp upgrade): the lead unit
gets First strike in the opening exchange and +3 on that blow (+4 measured
61%, +2 55%, +3 57.8%; +3 was the user's pick). Pool: 32 silver, 29 gold, 26 prismatic.

### Feedback fixes (2026-10-30)
- **Upgrade cards on iOS:** the dark panel is its own layer (`.aug-card__bg`,
  absolutely inset 4px) instead of the content stretched to fill the
  `<button>`, which iOS Safari didn't do: short cards showed a bare strip of
  frame. Four-card hands (Tactician) get `.aug-cards--many`: smaller names and
  padding, so "Executioner" fits a 430px phone.
- **Endure is shown** (Phoenix, Undying, Vanguard's vow): the attack event
  carries `endured`, and playback adds a `"rebirth"` fx (flash, flame ring,
  rising embers) and a label naming the upgrade ("Phoenix: survives on 1♥").
  It used to look like a unit that simply didn't die. `pnpm upgrades` checks
  the flag.
- **Abilities fired** counts the opening buffs (Rally, Barrier, Lifebond,
  from `RoundResult.opening`), Mends, Impale, Riposte and Retaliate. A
  support row read 0.
- **Fewer numbers per blow:** a main blow's block, and lifesteal on a unit hit
  in the same beat, ride under its damage number (`blocked` / `healed` on the
  `"damage"` fx, drawn as a small second line) instead of floating their own.
- **Board frame cap:** the render loop draws at most 60 fps while anything
  moves (battle, a drag, a pose, live fx: `FxLayer.busy`) and 30 while only the
  idle bob does. It drew every rAF, 120 Hz on ProMotion iPhones, all the time.
- **Lifesteal vs shields:** already right (it reads damage after the shield
  soaks); `pnpm upgrades` now checks it.
- **Title motion** is opacity only: the glint is a copy of the title
  (`h1::after`, `content: attr(data-text)`) fading in, the emblem pulse a
  glow layer fading in. They animated `background-position` on clipped text
  and `box-shadow`. The feedback screenshot's gradient-text fix now handles
  multi-layer backgrounds (`background-clip: "text, text"`), which drew the
  title as a gold block. That iPhone's screenshot drew the reduced-motion title,
  so its "no menu animations" report is most likely iOS Reduce Motion.

### Feedback features (2026-10-30)
- **Units upgraded step:** permanent gains between rounds get their own
  beat: Veteran and Fortify from `settleRound` (its optional `grew` list),
  and pick-time ones (Last stand, choose-a-unit upgrades) from diffing
  `permanentStats` (base + grant + level) around the pick (`growthSince`).
  Enemy gains aren't shown. **No tap needed** (2026-11-01, feedback: the
  first version was a dialog with "Got it" every round, which players found
  too much), and **no wait** (1.11.2, the user wanted them faster than the
  card's 2.4–4 s between rounds): the next round deals straight after the
  result, each gain flashes on its unit (`flashGrowth`), and a gold ⬆ Gains
  button beside Stats opens `GrowthPanel`, the gains since the last fight
  began (`gains`: the round's, then any pick-time ones). **No card at all**
  (2026-11-12, the user's call: a pick-time gain used to show `GrowthCard`
  over the board): every unit in `gains` is marked on the board itself until
  the next battle, a green glow round its slot and a green "⬆ +1⚔ +2♥" pill
  on its stats line (`RenderState.gained`, from `gainedTags`; static, so the
  idle board needs no extra redraws; it takes the Squire countdown's place
  while shown).
- **Supports leading the row** use their ability on themselves, as the
  Medic's Mend always did: Rally and Barrier land on the leader, and Lifebond
  becomes a shield the size of the gift (it keeps its health). An Aegis
  Warden isn't shielded twice. Beacon unchanged (a relay does nothing alone).
  Engine change: PROTOCOL 14. Sim (3000): Herald 47→50%, Acolyte 52→54%,
  within noise; `pnpm upgrades` checks it (`lead-support`).
- **Blocked and healed stats:** tallies gain `blocked` (armour, shields,
  dodges, from `AttackEvent.blocked`) and `healing` (Mends credit the Medic,
  lifesteal the unit itself); the ledger has both columns (icons only on
  phones), the result tiles and the wide side panel show the totals.
- **Round breakdown:** "📊 Stats" beside Replay opens the last round unit
  by unit (`RoundStatsPanel`), from a fresh `recordRound` over `lastFight`.

### Blood setting (2026-10-30, feedback "more blood")
Style "Bloody" (see Style below). Cosmetic and local, a module flag like Kawaii
(`board/blood.ts`, set from App). With it on:
- **Hits** (every `"damage"` fx with an amount) spray `PT.Drop` droplets away
  from the blow and leave a floor splat (`FxLayer.decals`, drawn by
  `drawUnder` before the units, gone in 1.3 s, fading from halfway).
- **Deaths** (`"death"` fx) burst into a bloody mess instead of the shatter:
  red flash and ring, the body torn into 5 or 6 pieces (`PT.Chunk`: its colour, a bloody torn side, a blood streak, droplets trailing), blood bits, droplets and red mist. No pool: the user found it lingered.
- **Wounds:** `drawCharacter`'s `wounds` (share of health lost, from the
  eased HP) draws seeded splotches with drips and spatter inside the body,
  a gash past 30% and a red wash past half. Full health draws none, so
  nothing shows while picking. Portraits never pass it.
Canvas only, no `ctx.filter`; `count()` thins the particles under reduced motion.
Deaths (every style) and blood land on the unit's body, `unitCenter` in
render.ts (CHAR_X across the scaled slot), not the slot's middle where
`cellCenter` puts numbers: the gore used to burst over the stats.

### Ability beats
Charge and death buffs (Bodyguard, Pass the torch, Last rally) get their own
`"ability"` frame (`ABILITY_MS`) — Charge before the lunge, death buffs after
the clash — so the beam/flame/banner, the named label ("Bodyguard +3♥") and the
recipient's stat gain (`"stat-gain"` fx, "+2⚔") can be read before the battle
moves on. In-swing abilities (dodge, Overflow, Riposte) extend the clash hold
by `ABILITY_HOLD_MS` instead. Labels carry the actual numbers applied.

Unit stats on the board change in step with the beats, not at the tick's end:
`applyEvents`/`applyEvent` in ui/game/frames.ts replay a tick's events (hits, heals,
buffs) onto the shown board, and `liveBoard` applies delayed ones (a cleave, a
buff arriving) the moment their number appears. So a hit's health loss shows
before any ability fires, and a buff's gain shows when it lands. The tick's
engine snapshot is still authoritative at settle (the replay matches it exactly).

### Replay last fight
`playRound` keeps the round's committed board and its `RoundResult`
(`lastFight`); `resolveRound` is pure, so they replay blow for blow. "↻ Replay"
beside the round summary (pick phase) and "↻ Replay final fight" on the result
screen run them through the normal playback with `replayFrom` set, which makes
`finish` skip everything with consequences (HP, settleRound, stats, telemetry,
explosions, the next round) and, after a beat, restore the phase and board the
replay interrupted (`endReplay`, also the "⏹ Stop replay" button). Poses are
cleared on the way back, or units that fell in the replay would stay mid-fall.
Local only: online, the other player never sees it.
### Side-hit sequencing and the end screen
Side hits (Overflow, Thorns, Riposte, Last breath) play one at a time after the
main blows (`EXTRA_GAP_MS`, `EXTRA_STEP_MS`): Overflow's shockwave sets off from
the unit it killed only once that unit's damage is up, and its own damage lands
on arrival (`OVERFLOW_TRAVEL_MS`). The clash holds until the sequence is done.

`game/stats.ts` keeps match tallies (`recordRound`, called in playback's
`finish`), saved with the match. Every unit on either row gets a tally (damage
dealt and taken, kills, falls, rounds fielded, last round seen; `foes` holds
the enemy's), shown on the result screen's unit ledger with Your / Enemy tabs.
Units that left the row (merged away, replaced) stay listed, faded. `ResultPanel` shows them full-window over a
continuous backdrop (confetti rain and rays for a win, embers for a loss;
`ui/ResultBackdrop.tsx`, a canvas: the CSS version, a 160vmax masked
conic-gradient and keyframes reading per-piece custom properties, didn't play
on iOS),
with an MVP (most damage) and the upgrades taken.

### AI difficulty
Chosen on a start screen (`DifficultyPanel`) when a match begins: on a fresh
load with no save, and after New match. The round-1 banner waits for the pick.
It's fixed for the match and saved with it (a resumed save skips the start
screen); the ☰ menu just shows it. The last choice is remembered
(`duel-deck:difficulty`) and marked `last pick` next time. `aiCommit(..., { difficulty, oppAug, scout })`:
- **Easy** — two random cards, no rerolls, no arranging; random upgrade.
- **Normal** — the value-table AI described above.
- **Hard** — searches every ordered pair of offer cards × every way of adding
  each (the next empty slot, merged into *any* unit that takes it, or with a
  full row a replacement or an unspent pick), de-duplicated by the row it
  makes. Each row is fought with `resolveRound` against `scout` (your row as
  it stood at the start of the round — never this round's picks) in the
  default formation; the best `HARD_SHORTLIST` (6) are tried in every
  formation. Score = the fight plus `growthValue`: `HARD_TUNING.level` (24)
  per level on the row and `conc` × that × level²/cap per unit, so a
  replaced or unspent pick costs a level and stacking one unit toward its
  Mastery pays. It rerolls when even the best line loses the fight, and gets
  one extra upgrade reroll with a higher reroll bar. Since 1.11.1 it also
  swap-climbs the chosen row's order, scores a projected fight, and picks
  upgrades by simulating each (see "Hard that knows its units").
Hard also predicts the opponent's two picks this round (Normal's logic run on
the scouted row, with cards it rolls itself: no hidden information) and scores
each candidate against both the scouted and the predicted row. Without that it
had slipped to 55-60% as units gained mid-round abilities and Normal improved.
Sim (`--player=` / `--enemy=`, 2026-10-08): Normal beats Easy ~94%; Hard beats Normal ~68%.

**Growth-aware Hard (2026-10-23).** Real players beat Hard ~85% (44 of 56
telemetry matches since 1.3, nearly all one device). Their rows grew faster:
the human's summed unit levels gained ~6 per 3 rounds (every pick used),
Hard's ~4.5 — it replaced units and merged wherever this round's fight
looked best, since that fight was all it scored — and the human's top unit
was ~1.5 levels higher from round 6 on. Hard now values growth (above).
Tuned against the previous Hard (800 games each, `--tune-enemy=level,conc`):
the fuller search with no growth term lost 68–32; 4,0.5 broke even; 12,1
won 60%; 20,1 to 30,1 64%. Shipped 24,1: beats the old Hard 64%, Normal 86%
(was 75% under the same sim). Two extra unit rerolls for Hard added ~3%
(noise), so it plays with the player's allowance. Its search takes ~12 ms
a round on a desktop (node), once per round at Battle.

### Screens: App owns the match, Game plays it
`App.tsx` is the shell — title screen, settings, the saved match, the online
session — and `ui/Game.tsx` is one match from round 1 to the result. Starting a
match mounts a fresh `Game` keyed by a run id; leaving unmounts it. That split
is why "New match" doesn't reset state in place: resetting means reproducing
every piece of match state by hand and missing one, whereas dropping the
component can't. The opponent used to be chosen by `DifficultyPanel` *inside*
the match; it's picked on the title screen now, so a match starts already
knowing what it is. ☰ has both "Main menu" (keeps the save) and "New match"
(clears it, with a confirm).

### Online duel (online/room.ts, ui/Lobby.tsx, packages/backend-client)
Firebase Realtime Database, project `roguelike-games`, via the shared
`@pwa-games/backend-client` (lazy-loaded, so a CPU match never downloads it —
the build puts it in its own chunks). Rooms at `rooms/duel-deck/<CODE>`,
5-character codes, `?join=CODE` invite links, presence for disconnects, `left`
to close a room. Host is `p1`.

**Nothing is streamed and nobody is authoritative.** Duel Deck is simultaneous,
so there are no turns to relay: both players build a row in private, press
Battle, and each device writes only its own `commits/<p>`. Once both commits
for the round are in, *each device assembles the same round itself* and runs
`resolveRound`. The engine has no randomness (no `Math.random` anywhere under
`src/engine`), so the two devices produce the same blows, deaths and HP loss —
there is no result to send, and no host to trust. This is the
`commit → resolveRound` boundary the tracker always named as the netcode seam.

Three things make that safe, and none are obvious:
- **The engine is side-symmetric.** Each device is `player` on its own screen,
  so the two boards are mirror images. `combat.ts` does swing player-before-
  enemy (`frontExchange`) and does break a mutual-zero in the player's favour
  (`matchWinner`), but that branch is unreachable — only the round *winner*
  damages a pool, so two pools can't empty in one round.
- **Both sides' upgrades must travel**, because effective stats depend on them
  (Sabotage hits the enemy front, Overwhelm reads relative unit counts), so the
  commit carries the row *and* the `AugmentState`.
- **Unit ids don't survive the trip.** Both devices number units from zero on
  every page load, so the opponent's "u3" would collide with ours — and ids key
  drags, poses, playback and augment grants. `unpackCommit` mints fresh local
  ids. That breaks `AugmentState.grants`, which is id-keyed, so a grant travels
  on the `WireUnit` that carries it and is re-keyed on arrival. Nothing sends an
  id back, so local-only ids are safe. Each wire unit also carries the sender's
  own id as `ref`, which the receiver maps to one local id for the whole match
  (`unpackCommit`'s idMap, `oppIds` in Game.tsx). Without it the same units got
  new ids every round and the result screen counted the opponent's row anew
  each round ("Enemy units (118)" after 25 rounds); it also kept fallen poses
  stuck on the dead ids. `ref` is never used as an id itself.

`pnpm netcheck` is the guard: it plays whole matches between two simulated
devices exchanging commits through a JSON round-trip that strips empty values
the way the database does, and fails on any disagreement. It currently reports
0 desyncs over ~2800 rounds.

**Versions must match.** Since each device computes the round, two builds with
different rules would desync silently. Two guards: the lobby checks
`/version.json` before hosting or joining (`newerDeploy` in pwa.ts) and, if a
newer deploy exists, shows "Update needed" with Update now (`updateNow` asks
the service worker for the new build and waits for it, since a plain reload
would serve the cached old one); and rooms carry `proto` (`PROTOCOL` in
room.ts, absent = 1), so a join across protocols is refused with "update"
or "ask your opponent to update". **Bump `PROTOCOL` with every change to what
the engine or `refreshForRound` computes.** Deploy the database rules before
hosting: the rules reject unknown room fields, so a build that writes `proto`
can't host against older rules.
**Emotes** (`ui/EmoteBar.tsx`): a 💬 button at the board's bottom-right in
online matches opens 8 fixed emoji (`EMOTES` in room.ts; the last is 🤝 GG).
Each player writes only `emotes/<p>` = `{ i, n }`: the index, so the rules can
require 0-7 and no text can be sent, and a rising `n` so a repeat still shows.
The watcher ignores whatever was there when it subscribed. One a second, no
per-round cap (decided 2026-10-13); bubbles over each side's half fade after 2.5 s with a soft pop. The tray
has "Mute opponent" (`duel-deck:mute-emotes`, this device).
Other notes: an online match is **not** saved to `localStorage` (half of it is
the opponent's; `save()` is a no-op online) — a reload rejoins via the room, and
`duel-deck:online` holds the code and side. Waiting on the other player is a
`"waiting"` phase shown where the offer cards sit, so the board keeps its
height. Each side rolls its own unit and upgrade offers; they're independent and
need no shared RNG. Rules live in `database.rules.json` at the repo root and
must be deployed (`firebase deploy --only database`) before online works at all;
without the `duel-deck` block every write is a 401.

**Rematch** (room.ts "Rematch", `RematchBlock` in ui/Overlays.tsx): the online
result screen offers 🔁 Rematch, and **both players must ask**. Each writes
`rematch/<p>` = the match number it wants to replay (`Room.match`, absent = 1;
`Session.match`), or removes it ("Take it back"); a request for an older match
never counts. Once both requests name the current match, *each* device runs
`startRematch`, a transaction that only the first one gets through: `match`
+1, `startedAt` now, `commits` and `rematch` cleared. Both devices watch
`match`, and when it rises Game calls `onRematch` and App mounts a fresh Game
in the same room with the same settings — the usual remount, so no match state
carries over. The other side's request pings (`sfx("emote")`) and glows gold.
"Leave duel" (was New match) closes the room as before, which turns the other
side's rematch block into "Your opponent left the duel." A rejoin after a
reload takes `match` from the room. Telemetry ids get `-<match>` from the
second match on (`MatchLog.online`), since the paths are create-only. The
database rules allow `match` only to go up by one. `PROTOCOL` 9, so both
sides of a duel have rematch.

**Restart mid-duel and Play again** (2026-11-30, the user's request): the ☰
menu of a duel in progress has 🔁 Restart duel next to Leave duel. It is the
same handshake (the request never checked that the match was over): asked, it
reads "⏳ Restart asked" (tap to cancel); asked by the other side, "Accept
restart", and a `.restart-offer` bar over the board (Keep playing hides it
until they ask again; not shown once the match is over, where the result
screen's rematch line takes over). A request left standing carries on to the
result screen. A CPU match gets 🔁 **Play again** (Game's `onPlayAgain`,
absent for the tutorial, challenges and online): primary on the result
screen, and a third ☰ action (Main menu · Play again · New match, the last
two behind "Abandon this match?"). It clears the save and App mounts a fresh
Game with the finished match's difficulty and rules (`rulesOf(board)`, so a
resumed match replays its own settings, not the title screen's).

### Trade class (2026-12-03, the user's call; `PROTOCOL` 28)
A fourth class, 💰 Trade (`Archetype` "trade"), five offered units, weak
bodies (gold costs fighting power), each with its own art (characters.ts:
pouch, chest, badge, ledger, boulder; a coin, coin stack, knife, quill, gold
veins):
- **Merchant** 1/6: +1 gold next round on your row, +1 more if standing; +1
  every 4 levels; ×2 mastered (`merchantGold`).
- **Hoarder** 2/5: +1⚔ +2♥ per 5 gold held (4 mastered), up to 4 + a level
  every 2 (`hoardOf`, applied in `applyAugments` from `state.econ.gold`; the
  purse travels in the commit, so online agrees).
- **Bounty hunter** 4/4: each kill (the last damaging hit on a unit that
  fell) +1 gold, up to 3 a round + 1 every 3 levels; 2 a kill mastered.
- **Tax collector** 2/7: standing at round end, the enemy earns `levyOf`
  less next round and you earn that much more (1, +1 every 4 levels, +3
  mastered; since 2026-12-05 +1 mastered, best one only, cap 3: see Trade
  balance fixes). A cut to the next income, never gold taken from the purse, so
  the order sides are settled in can't matter.
- **Golden golem** 3/8: a gold level-up gives 2× a level's stats (3×
  mastered), in `levelUp` when `ctx.id === "gold"`.
- **Trade Guild** (🏦, the class bonus): +`GUILD_GOLD` 2 a round and interest up
  to +3 (`econ.guild`). No stats.
`settleTrade` (roundEnd.ts) does all of it for both sides at once, from the
committed rows and the result (a unit counts as fallen if it started the
round and isn't standing at the end: the result's lanes may drop the dead),
setting `econ.trade`, `econ.taxed`, `econ.guild`; `earnRound` pays and clears
them (`earnings` never below 0), and the round stats' Gold tab lists them.
Game, the sim and netcheck call it (netcheck's rows include the Trade
units). The CPU picks them by stats like any unit (no gold planning yet).
Sim (12000): Golem 54.5%, Tax collector 52.3, Bounty hunter 52.0, Merchant
51.1, Hoarder 41.8; Trade Guilds in 0.1% of rows.

**Class bonuses need 5 of a class, not the whole row** (same day, the user's
call): `synergyOf` returns the class with 5+ units on the row (only one can,
at 8 slots); the bonus still lands on every unit. The meter counts toward 5.
Side effects to tune: Iron Line in 10.4% of sim rows, holders winning
69.4% (Full Assault 83% on n=159), and Squires fell to 17.8% fielded.
**Banner fix:** the round banner named a kept class bonus every round
(`announcedSyn` now holds the last one announced, by either banner).
**Tactician** 2 rerolls a card (was 3); every ↻ shows a count badge
(`.aug-reroll__n`).

### Feedback batch (2026-12-05)
- **Bought upgrade** (`9xz7ieya`, `2ihi2nfc`): `ECON.upgrade` is per rarity
  (silver 8, gold 12, prismatic 16; `upgradeCost`, `canBuyUpgrade(e, round,
  rarity)` with `rarityFor(round)`; the CPU pays the same). "Cancel · keep
  your gold" only in Easy mode (still always in a challenge).
- **Paid rerolls rise** (`x4xzax6u`): `rerollCost`/`payReroll`, 1 + one per
  paid reroll this round (`Econ.rerollsBought`/`rerollAt`). Easy mode's undo
  snapshot now comes before paying, so undo refunds it. Each device prices
  only its own spending, so no `PROTOCOL` bump.
- **Ability text** (`yospkxrj`): the compact picked-up card shows the
  ability's text; the full card shows it for abilities with no combat traits
  (Trade units), which listed nothing before.
- **Ledger** (`x6h6azs1`): a key line under the unit table, and a 🪙 column
  once any unit earned gold (`UnitTally.gold`, from `settleTrade`'s lines via
  `recordRound(..., trade)`).
- **Enemy gold** (`svbpzphj`): Match info's Gold tab ends with the enemy's
  purse and next income (base, income, interest, win, levy) and its Trade
  lines from the last round (`lastFoeTrade`).
- **Starting health** (`l0vzrnco`): `START_HP_MAX` 2000 (save.ts mirror and
  the database rules too; rules deployed 2026-12-05).

### Build screen redesign (2026-12-04, the user's call: "build all three")
Three changes to the build (pick) screen, all CSS + Game.tsx, no engine or
`PROTOCOL` change:
- **Slim chrome:** on phones (`max-width: 45rem`) the build screen hides the
  HP bars and shows ♥enemy ♥you in the header (`.hdr-hp`). The hint line is
  gone outside challenges (`.app__dock-mark`, a zero-height anchor the docked
  info card still measures, `width: min(94vw, 30rem)`); the grab hint shows
  as `.board-toast` over the board only while a card is held. The HUD
  (upgrades etc.) moves below the cards (`order: 30`).
- **Cards / Shop tabs** (gold matches): the gold bar starts with
  `.build-tabs`; Shop hides the hand and shows `.shop-grid` (slot, income,
  Luck, upgrade, ban, heal; 3 columns) at the hand's measured height
  (`handH`), so nothing jumps. Back to Cards whenever the phase leaves pick.
- **Enemy fold:** on big boards (`capacityOf` both sides > 10, not tutorial
  or challenge) the pick phase folds the enemy row into `.enemy-strip`
  (portraits + levels; tap to open, "▴ Fold" to close). Done by CSS only:
  `.app--fold .app__board` is `200% − 2×strip` tall and shifted up by
  `translateY(-50% + strip)`; `draw()` sizes from `clientHeight`, and hit
  tests and fx use canvas-relative rects, so render.ts is untouched. Battles
  always show both rows.
- **Follow-up (phone feedback):** the toast uses `shortOptionsHint` (one
  line; the slots already say MERGE / MOVE) unless `outcomeHint` has a
  specific outcome, with `width: max-content` (a `left: 50%` box otherwise
  wraps at half width). A picked-up unit's Level / Sell are short
  (`.econ-bar__unit`: "⬆Lv9 11🪙", "Sell +6") and hide the class meter.

### Match info, more bans, Trade gold by unit (2026-12-04, feedback)
- **Match info** (`MatchInfoPanel` in Overlays.tsx; feedback `wx1592tf`, "too
  much space" under the board): in a gold match (not a challenge) the log row
  (summary, ⬆ Gains, 📊 Stats, ↻ Replay) and the pick row (card price,
  class meter, 🎲 Reroll) are gone (`goldBar` in Game; the log row still
  shows ⏹ Stop replay). The gold bar (`.econ-bar--match`) carries the gold
  button (opens Match info on Round; ⓘ turns green while there are gains), a
  compact class meter (`SynergyMeter compact`: icon and "3/5", ✓ when on;
  opens Your row), "N🪙/card", the shop (`flex: 1`, the rest of the width)
  and Reroll (an `econ-btn`). A green ● on the gold means unseen gains. Tabs: Round (summary + Gains/Stats/Replay),
  Gold (the old GoldPanel, now `GoldInfo`), Your row (class bonus, bans,
  upgrades). Scrolls with a sticky head, `max-height: min(100%, 86dvh)`
  (feedback `yrsou17x`: it ran off the top). Non-gold boards keep both rows.
- **Bans** (feedback `ff0vzhql`): up to `maxBans` 4, `banCost` = 8 + 4 per ban
  held. Offers only, so no `PROTOCOL` bump.
- **Trade gold by unit** (feedback `6jjygu8p`): `settleTrade` returns
  `TradeLine`s (unit, kind, gold, kills); Game keeps the player's
  (`lastTrade`) for the Gold tab, which lists them when they add up to the
  paid `earned.trade` (else the old one line). Coin pops (`stat-gain` fx with
  "+N🪙", gold text, `sfx("coin")`): a Bounty hunter's in playback when its
  lethal blow lands (`bountyPop`, counting toward `bountyGold`'s cap; both
  sides; `PlaybackStage.gold`), Merchants' and Tax collectors' one by one
  after the round (380 ms apart, after the gains flash).

### A prismatic for every unit (2026-12-03, the user's call)
Only the Bulwark had a prismatic (Living fortress). Twelve more, each pushing
the unit's own ability with traits the engine already had (no engine change),
all `STARTER`s (the track would have kept them from most players): Unyielding
(Guard −2 per hit, +6♥), Blitz (Striker `chargeEach`, Charge +7), Phantom
(Skirmisher +1 dodge, Riposte +2), Rampage (Berserker +5/+4, Overflow in full
and chaining), War hymn (Herald Rally +5 and +5♥), Piercing line (Lancer
Impale +3 through the row), Miracle (Medic Mend +5, 3 more a round),
Lightwall (Warden Barrier +6, two more ahead), Martyr (Acolyte Lifebond ×2,
+8♥), Reckoning (Sentinel reflect +40%, −1 per hit), Lighthouse (Beacon relay
+100 under the ×3 cap, +3/+10), Order of the realm (Knight +6/+12, +1
armour). Each has `units`, and `pnpm upgrades` checks each. The sim now
splits unit-upgrade holders by **fielding the unit** at match end (the CPU
doesn't build around them, so plain holder rates under-read): after one buff
pass (Blitz +4 → +7, Rampage +3 → +5/+4, Miracle +3 → +5, Reckoning 25 → 40%,
Lighthouse +4♥ → +3/+10, Order +4/+8 → +6/+12), fielded 16000 random-pick
matches: Living fortress 58, Martyr 57, Rampage 55, Piercing line 55,
Unyielding 52, Lighthouse 50, Phantom 48, Lightwall 46, Reckoning 44, War
hymn 42, Blitz 41, Miracle 39, Order of the realm 32 (n 111-1437; the small
ones are noisy). Judge the low ones in real play. **Also seen:** under gold
everywhere Apotheosis (81%), Golden age (76%) and Legion (74%) read far above
the rest (they were ~71/60/56): worth a balance pass.

### Unit art at four detail levels (2026-12-17, roadmap step 9; no `PROTOCOL` change)
`board/detail.ts`: `detailFor(px)` picks Token (≤24), Board (≤56), Card (≤110) or
Portrait from a drawing's size on screen; `CharacterOpts.detail` overrides it.
- **The board passes `boardDetail()`** (game/graphics.ts): Card on High graphics (the
  user's call, 2026-12-18: "make the units on the board high resolution"), Board on Medium
  and Low, so those cost the same as before. `UnitPortrait` passes `detailFor(size)`, capped at Card on Low graphics, and
  `mastered` (merges ≥ `MAX_MERGES`).
- **Token:** no legs, aura, pips or crown; a thicker outline, bigger eyes
  (`TOKEN_EYE_SHIFT` moves them off the item), and one item: each unit's weapon case
  `break`s before its second item at Token.
- **Card and Portrait** add layers: `onBody` (clipped to the body via a callback),
  `behind` (shadow, plume), `greaves`, and `item(key, part)` called from inside each
  weapon's own transform (`layer()` in characters.ts). Eyes get a catchlight at
  Card; Portrait adds resting brows and a smile. Colours come from `paintOf` (flashed
  like the rest). Layers mustn't cover the mouth (`EYE_Y` + 0.34R): belts sit lower.
- `topAt` lifts the crown and Kawaii bow over a helmet.
- `design/sheet.html` (dev only, not built) draws units at every level, pose and style.

### Ghost duels (2026-12-17, roadmap step 8; no `PROTOCOL` change)
`game/ghost.ts` (rules, `cpuGhost`), `online/ghosts.ts` (database, matching, rating),
Game's `ghost` prop, save slot `duel-deck:ghost`.
- **Herald** (2.0.2): a royal trumpeter, picked from `design/guard/herald_looks.py` (B, D, E, F there are unused designs;
  the first Herald is `herald_banner` in support.py). Rally draws `fanfare` (chibi.ts) from the trumpet's bell on `NOTES`,
  in step with her track in abilities.py. Her death's GX/GY/GR are sampled so the dropped trumpet lies still while she tips.
- `design/sheet.html?strip=ability&units=herald&still` lays a pose out frame by frame.
- **Recording:** `recordable` matches (standard settings, `standardRules`; not tutorial,
  challenge, pass and play or Gauntlet) push `recordCommit` in `commit()`, one per round,
  saved as `SavedMatch.record`; `shareGhost` at the end if sharing is on and 6+ rounds.
- **Playing:** in `commit()` the ghost's round (`ghostRow`) is written in place of the
  CPU's row, and its `AugmentState` replaces `enemyAug`. Every other place the CPU acts
  (upgrade choices, events) is skipped with `!ghost`. Past its recording the
  last row gains `paceOf` levels a round. Enemy health is computed here; the
  recording's own pool (`econ.pool`) is ignored.
- **Database:** `ghosts/duel-deck/p<PROTOCOL>/index/<id>` (small, read whole) and
  `.../data/<id>` (the rounds as one JSON string, max `MAX_GHOST_CHARS`, readable only
  by id). Create-only; an index entry needs its data first. Bumping `PROTOCOL` starts a
  new empty pool, and `pnpm telemetry` deletes the old one and anything past 3 weeks.
  The rating also lives at `users/<uid>/duel-deck/ghost`. **Deploy the rules before
  the release.**
- Testing the flow off the live database: `node_modules/.cache/ghostflow.ts` bundles the
  real `shareGhost`/`findGhost` against `firebase emulators:exec` on port 9177 (Java:
  Homebrew's openjdk, not on the shell's PATH). Port 9000 is often another project's.

### The Archer (2026-12-21, the user's call; `PROTOCOL` 36)
The fifth attack unit and the game's one ranged unit: 3⚔ 3♥, class tag `archer`.
**Volley** (`traits.volley`, a percent of attack, `VOLLEY_SHARE` 75; `volleyAny`
mastered): every exchange, each living Archer second in its lane's living queue
(any spot behind the front, mastered) shoots that lane's enemy front for
`floor(atk × 75%)`, at least 1. `volleys` in combat.ts runs after the front
exchange and its queued side hits, before Last breath.
- **Order-proof:** shooters and targets are all chosen before any arrow lands,
  so working the two sides in either order gives the same result (online, each
  device is "player"). An Archer killed by an arrow this tick still shoots.
- A side hit (tag `"volley"`, not `isMain`): no dodge, doesn't spend one, no
  Charge, Overflow or Impale. Thorns and Retaliate answer it (on the Archer).
- **Tuning** (one round, a random row with the unit second against random
  rows, levels 2/5/8/10): a flat 2 (+1 every 2 levels) faded 53 → 35% as other
  units' attack grew; 100% of attack at 3/4 read 58-65%; 75% at 3/3 reads
  55/56/58/52, beside the Lancer (53-58). `pnpm quick` with it: inside 40-62%.
- CPU: `supportOrder` puts the first Archer second (after a Beacon chain's
  support when there is one); Hard's swap-climb finds the rest.
- Playback: an `"arrow"` fx (fx.ts, `ARROW_MS` 420) lobbed from the Archer to
  its target, the hit landing on arrival, "Volley N". Board art: an arrowhead
  body and a short bow (characters.ts). `pnpm upgrades` checks the rules, the
  mirror symmetry, Evasion and Retaliate ("archer").
- Chibi design (the user's pick from five looks and six hair styles): the
  Huntress with a top bun, drawn by `huntress('Top bun')` in
  `design/guard/archer_looks.py` (blonde, wolf-pelt mantle, narrow skirt,
  longbow, the string and arrow in front of her bow arm); `attack.py` uses it.
  Mastered "Sharpshooter", animations in anim.py (shoot, Volley arc, faints
  backwards). The daily challenge's content changes with a new unit.

**Archer upgrades** (same day, `PROTOCOL` 37), all `STARTER`s: 🪶 Fletching
(silver, +1⚔, `volley` +25), 🏹 Broadhead arrows (gold, `breaker` 2 and
`volley` +50), 🌧️ Rain of arrows (prismatic, `volley` +75 and `volleySplash`
50: each arrow also hits the living unit behind the enemy front for that share
of the arrow, chosen with the other shots, so order-proof). `volley` adds up,
so the shares stack. `pnpm lab` (3000, against none): 61.1 / 61.6 / 68.2%,
beside the Lancer's 55 / 61 / 69-75.
- **The lab first read them all ~50%, even at 5× attack:** the CPU replaced its
  Archer in over half the rounds, since `deployToBack` swapped out the lowest
  attack + health and a 3/3 is the lowest. It now adds `KEEP_FIT` 6 per point
  of `augmentFit`, so a unit the side's upgrades are built around stays.
  Sim (5000): Knight 74 → 66%, Squire 33% → in band, Hoarder 39% → in band.

### Free first card and Luck (2.1.0, 2026-12-30, the user's call; `PROTOCOL` 40)
"Your first card that you buy each round should always be free", and in the shop, instead of level-2 cards at +1
gold each, "maybe just call it luck ... a higher chance of getting level 2 or level 3 characters ... it will all cost the same".
- **Free card:** `Econ.freeUsed` (cleared by `earnRound`); `cardPrice`, `payCard` and `affordable` all know it.
  Bargain takes 1 off the first card *paid for*. Selling pays 1 + 1 per 2 levels (was 2 +), so a card never sells
  for more than its 2 gold.
- **Luck:** `Econ.luck` 0-5, `ECON.luck` prices, `LUCK_ODDS`. It replaced `Econ.tier` / `tier2` / `tierExtra`
  (`loadMatch` turns an old save's level-2 cards into Luck 2). Older sections here still name them.
- **A card is a string with its level** (game/cards.ts): "guard" or "guard:2". Read it with `cardKey` / `cardLevel` /
  `cardStats`, never as a unit key; `addCardLevels` lands the extra levels (merges, so they stop at the cap).
  Telemetry and `aiCommit`'s return hold keys only.
- **Levelling a placed unit with gold stays** (Training grounds, the Golden golem and levels past the cap need it).
- **Tuning** (`pnpm sim --no-luck=enemy`): buying Luck beats never buying it 62%. At 6-14 gold with odds up to
  10/45/45 it was 90%, so nobody could skip it. Median match 23 → 22 rounds, p90 35 → 33. Hard beats Normal ~75% (n 80).

### Ink unit art in the game (2026-12-29, the user's call: "You can put them in the game now")
Every unit draws in ink (design/guard2, brush C "Wet wash", Soft glow face): code only, no images.
- **Source:** the design scripts in design/guard2. `python3 design/guard2/build.py` (or `game_export.py`
  alone) writes the game's copy, `src/board/ink-art.js` (`INK_UNITS[id](ctx, move, t, foe)`; never edit it
  by hand). The export cuts the attack's step forward to 35% (`STEP`): the fronts stand side by side.
- **Drawing** (`board/ink.ts`, called first in `drawCharacter`): poses map to the drawings' moves (idle,
  attack, guard = the ability, death); hit, spawn, merge, selected, dodge, dance and sad move the idle
  drawing. Each unit on screen is painted on its own small canvas (at most 40, least recently shown
  reused), then copied; idle ones repaint less often when painting is slow. A blow lands at pose time 0.45.
- **Sizes:** `HEIGHT` holds each unit's measured height. In rows it's fitted to the row (`rowFit`, render.ts),
  in the middle row to `STACK_TALL`, in square pictures by `portraitFit`, so hats aren't cut off.
  A new unit needs an entry in `IDS` and `HEIGHT`.
- **Deaths:** the dying pose melts it to art time 2.1 s; `drawInkPuddle` finishes on the board's floor
  (`FxLayer.puddles`, from the "death" effect's `ink` and `after`): colours blend, then it fades under the next
  unit. The slot's name and numbers fade, the ink doesn't, and nothing slides or shrinks.
- **Styles:** a side in Kawaii or Bloody still draws the chibi art below, which their ears, faces, wounds and
  lost limbs are built on. It loads only then.

### Battle animations and speed (2.1.2, 2026-12-30; no `PROTOCOL` change)
The user's picks from `design/battle/fight.html` (list in `design/battle/PLAN.md`).
- **`board/inkfx.ts`**: `INK_FX` (brush effects, by name) and `MOVES` (what happens to a unit itself: dash, gone, swell...), drawn
  by `FxLayer.ink`. Playback starts them with `stage.ink(board, name, cells)` / `stage.move(...)`; places come from `spotOf`
  each frame, so they follow the rows. Reduce Motion shows one still moment of each and no moves.
- **`fx.ts`** keeps numbers, labels, deaths, blood, Kawaii and explosions. Older sections that name its `"relay"`, `"arrow"`,
  `"overflow"`, `"rebirth"`... effects describe ones that are gone.
- **What made iPhones lag**, so don't bring it back: repainting standing units every frame, `shadowBlur`, stroking big text at a new
  size each frame, a 3x canvas in battle. Now a standing unit plays 12 saved pictures (`idleAt`, ink.ts; painted a few at a time, the ends of the
  breath first, or units stand frozen for seconds as a match opens: 2.1.2 did), glows are wide faint
  lines, numbers and labels are painted once (`FxLayer.stamp`), and a battle draws at 2x at most, less when a phone
  can't hold 40 fps (`boardDpr`, `easeBoard`).
- Measured in Chromium with the CPU slowed 4x, 393x780 at 3x, old and new in turns: battle 8 → 44 fps, picking 12 → 61. The first
  run after a build reads far too low: throw it away. Not measured on an iPhone.

### Chibi unit art (2026-12-21, the user's call: "start with two units", then all)
Now only for a side in Kawaii or Bloody (see above). Every unit has its chibi design (design/guard, Chibi + B6 shading); the shape art
is the fallback while the art loads (and still draws Kawaii and Bloody details, below).
- **Export:** `python3 design/guard/game_export.py` writes `src/board/chibi-art.json`
  (`{ units, attack }`) from anim.py: each unit's parts (back, legs, body, off, weapon,
  front) as SVG with the shading baked in, the arms and hands as limbs (drawn live from
  the shoulder), its rig (shoulder pivots, attack style, part order), its mastered set
  and its death track (`die`); `attack` holds the attack styles' tracks. The tracks are
  read out of anim.py's JavaScript with node, so the game moves exactly like anim.html:
  **change a move in anim.py, re-export.** A new unit: add it to `GAME` there and to
  `CHIBI_KEYS` in chibi.ts (and a `ATTACK_SPAN` for a new attack style).
- **Drawing** (`board/chibi.ts`, called first thing in `drawCharacter`): the JSON loads
  as its own chunk (~1.2 MB, ~48 KB gzipped; `preloadChibi()` in main.tsx). A unit's
  parts are rasterised the **first time it is drawn** on that side and look (300 px plus
  halvings, picked by drawn size), not at load: all twenty units on both sides would be
  hundreds of MB of canvases on a phone. Until a set is ready nothing draws (2.0.0: the shapes used to flash up). Enemies
  are mirrored to face left and recoloured (`ENEMY_RECOLOUR`, blue to red); the Hoarder
  (pink) and Golden golem (gold) have little blue, so on them only details change.
  The board shows the mastered look at the cap (`masteredArt`).
- **Facing:** the designs swing sideways. While picking the opponent is above or below,
  and the whole unit lunges `LUNGE` (12 art units) up or down. **In battle the two
  front units share one middle row** (the user's call, 2026-12-21): `MID_ROWS` 2.6 queue
  rows tall, yours in the left half facing right, the enemy's in the right half facing
  left, drawn stacked (`drawUnitStacked`: name and level on top, a bigger character,
  stats and bars under it), and they lunge sideways (`sideways` in `CharacterOpts`). **Also while building**
  (the user's call, same day): the middle row has its own eased amount (`midT`/`midView`,
  `Layout.b`), on in battle and while building, off only while the enemy row is folded
  (`RenderState.folded`; the fold cuts the board through its middle). The battle view now
  only lifts the size caps.
  All geometry goes through `slotRect(l, side, lane, spot)` (drawing, taps, `cellCenter`,
  `unitCenter`), which eases the front slot between its own row and its half with the
  battle view in two stages (narrow to the half, then grow tall, so the two boxes never
  overlap; the unit fades out and back in stacked, `Rect.fade`), so effects land where
  units are (a half's `cellCenter` is 62% down, keeping labels and numbers off its name); `UnitVis.spot` (a float) slides a unit
  stepping up from its queue row into its half. The clash glow and the energy line stand
  upright between the halves in battle.
- **Poses** map onto the design's tracks: attack, dying (each unit's own death; Kawaii
  hops away), merge (the level-up hop), hit (squash, flinch and a "lighter" flash pass),
  **ability** (the unit's `ability` track, anim.html's Ability column; `POSE_MS.ability`
  1100 ms, shapes draw it as the merge pulse), plus selected, dodge, dance and sad.
- **Where a unit uses its ability** (the game's own labels, numbers and flying fx play as
  before; the pose is the unit acting it out): playback.ts: Charge (Striker, its wind-up
  beat), Rally / Barrier / Lifebond (a living Herald, Warden, Acolyte at the opening),
  Relay (each Beacon passed), Mend (the Medic, per heal), Volley (the Archer), Retaliate
  (the Sentinel), Bounty (after the killing swing). Game.tsx: Fortify (a Bulwark in
  `flashGrowth`), Trade and Collect (each Merchant and Tax collector as its gold pops),
  Hoard (Hoarders after the payouts, while holding 4+ gold), Gilded (a Golden golem
  levelled with gold). Not posed: abilities that ride on an attack, a dodge or a death
  (Overflow, Impale, Riposte, Evasion, Armour, Bodyguard, Pass the torch, Last rally).
- **Gear that breaks:** a death track's `GA` fades the dropped weapon (`gear[3]`). The Medic
  drops her potion to her right; at `POTION_BREAKS` it vanishes and `potionSpill` (chibi.ts)
  draws the flash, glass shards, drops and the puddle in art space, matching anim.html's `dMe-*`.
- **Styles:** Kawaii prepares the player's sets with `KAWAII_RECOLOUR` (blue to pink; a third
  `Look`, "cute", beside the two sides) and draws a bow on the head (`drawBow`, art units).
  Bloody's wounds (characters.ts `drawWounds`, passed in as `paintWounds`) are painted on a
  scratch canvas masked by the body part's own alpha (`woundsOnBody`), right after the body.
- **Enemy colour** for units with little blue (`ENEMY_EXTRA`): the Hoarder's onesie goes coral
  red, the Golden golem rose gold with ruby gems.
- **Slash trails** (`drawTrail`, the same as anim.html's) follow the blade tip of the units in
  `TRAIL_UNITS` (Guard, Squire, Knight, Striker, Berserker, Bounty hunter) as they attack. The
  tip is found once per unit from its rasterised weapon part (the opaque pixel farthest from
  the shoulder, `tipOf`); a part that can't be read back draws no trail.
- **The design page's ability rings and coins stay on the page** (decided 2026-12-21): in the
  game each ability already has its own fx, label and numbers (playback.ts), and the unit's
  ability pose acts it out; drawing both doubled them up. The Medic's spill is the exception.
- Not yet: the design page's CSS
  effects (slash trails, the coins and rings drawn around an ability).
  `onChibiReady` redraws still portraits and the dev sheet once art arrives.
- **Hover and long-press cards** show the unit large at the top (`PORTRAIT_PX` 104 in
  UnitInfo.tsx, on a soft glow in its side's colour); a hover card in the screen's lower
  half opens above the pointer.
- **Safari:** the parts are SVG images (with SVG filters) drawn onto a canvas. Checked
  in Chromium only (no WebKit installed): check on a phone before the live site.

### Tax collectors take nothing (1.28.1, the user's call; `PROTOCOL` 35)
"I don't want a unit to be able to take money away from an enemy." The best standing
Tax collector now earns `levyOf` (2, +1 per 4 levels, +1 mastered, cap `LEVY_CAP` 4)
into your `econ.trade`; others +1 each; Iron ledger doubles the best. `econ.taxed`
(income cut) is now only set by the Tax Office boss. Sim (6000): Tax collector holders
48.5% → 48.2%, Iron ledger 37.7% → 46.8%. Older notes below that mention the levy
describe the old rule.

### The Gauntlet (2026-12-17, roadmap step 7; no `PROTOCOL` change)
`game/gauntlet.ts` (rules, the run and its save `duel-deck:gauntlet`), `game/relics.ts`,
`ui/Gauntlet.tsx` (everything between fights). Eight fights, bosses 4th and 8th.
- **A fight is a saved match.** `startFight` builds a `SavedMatch` at round 1 with both
  rows placed, and Game resumes it. Its `gauntlet` prop only redirects saving (`onSave`),
  reports the end (`onEnd`, before the result screen shows, so closing the app there
  loses nothing) and names the opponent. No telemetry, no match XP.
- **The enemy has its own full health** (`Board.foeHp`): pass the side to
  `startHpOf(board, side)`. Catch-up gold (`lead`) and event order compare shares.
- **Opponents are held to their units by bans** on their purse. The fewer types a side
  buys, the faster it merges, so early fights mix in `EXTRA_TYPES` others, and the
  Easy CPU (all its gold on cards) is *stronger* than Normal here: never use it.
- Boss rules: `AugmentState.forced` (the Wall's class bonus), `Econ.office` (a levy with
  no collector), slots (Swarm), `revive` (Mirror). Choose-a-unit upgrades do nothing through
  `takeAugment` alone: an opponent can't hold one, and a player can't carry one (`canKeep`,
  which also leaves out health-costing ones and Tactician).
- Relics: `AugmentState.relics`; stats in `applyAugments` (`rel-*` auras), the rest set on
  the purse in `startFight`. Two choices come from the seed, so a reload shows the same.
- Best run: `runScore` (8 a tier), on the device and at `users/<uid>/duel-deck/run`.
  **Deploy the database rules before the release**, or accounts don't keep it.
- **Upgrades only between fights** (2026-12-18, the user's call): fights are built with
  `upgrades: false` (no upgrade rounds, no shop upgrade, no event upgrades, for either side),
  every fight starts with an empty row, and after a win `spoilsFor` deals 3 upgrades from
  the seed (`SPOILS_RARITY` by fights won: silver, prismatic after the mini-boss, gold
  after) that you keep all run (`Gauntlet.upgrades`, all taken again in `startFight`). The
  Mirror holds them all. Training gives the next fight's first card extra levels
  (`Gauntlet.recruit`). Version-1 saved runs keep their upgrade and lose the unit
  (`migrate`). Until then you kept one unit at half its levels and one upgrade, and fights
  dealt upgrades as usual.
- **`pnpm gauntlet [runs] --tier=1|2|3 [--bot=normal|hard]`** plays whole runs. Hard bot
  finishes Bronze ~15%, Silver ~4%, Gold ~0.5% (200 runs each); fights are 4-11 rounds.
  Bosses win most (Wall, Tax Office), the Young order least. With no kept unit the first
  version of the new rules finished 4.5 / 0.5 / 0% (the mini-boss won 77%), so
  `START_ROWS` leads from the mini-boss on dropped 3,3,4,4,5 → 1,2,2,3,3 (levels 2 → 1).
- **Testing tip:** editing `match.board.hp.enemy` down makes the CPU spend its gold healing
  and field nothing. Lower `foeHp` with it.

### Round events (2026-12-17, roadmap step 6; `PROTOCOL` 34)
`game/events.ts`: nine offers; on event rounds (`isEventRound`: 4, 8, 13, 16, 20, 25…,
never an upgrade round) both players see the same three and take one each, the one
behind on health first (a tie is a coin toss from the seed).
- **Dealt before either picks, then stored** (`EventDeal`: `eventRef`, `SavedMatch.event`):
  what can be offered depends on both sides' slots, health and upgrades, so dealing
  again after a pick would give other cards. `dealEvent` must read the same from either
  side; netcheck and `pnpm upgrades` check it.
- What a side took is `AugmentState.event` = `{ r, id }` (`eventTaken`). Waiting perks sit
  on the purse (`mine`, `recruit`, `sale`), so undo covers them; `feast` lasts until
  `settleRound`. Free upgrades are silver starters that touch no single unit type.
- **Phase "event"** in Game, shown by `AugmentPanel` (`taken`, `busy`, `prompt`). The CPU picks
  in `startRound` when it's first, else in `onPickEvent`. Pass and play: both pick in
  the open before the cover, then `hot.start` is taken again with both picks on it.
- **Online is in turn:** the pick goes to `events/<p>` at once (`sendEvent`), the second
  player waits on it (`showTheirEvent`, held until this device is on that round), and
  the first has `EVENT_SECONDS` 20 before the first offer is taken. What it gave
  travels in the commit as usual. A rematch clears `events`.
- **Looks nothing like an upgrade choice** (2026-12-30, the user's call): `AugmentPanel`'s `event` prop dresses it as a
  notice board (`.event-panel` in overlays.css): paper notes, one per line, on wood, under a red ribbon.
- **Effects after a round wait for the row** (1.27.1): gains and coin pops go in `roundShow`,
  played when the phase is "pick" and the phone uncovered. A bare `timeout` after
  `startRound` plays behind whatever choice the round opens with.
- Setting `MatchRules.events` (absent = on; also in the room's rules), telemetry `ev/<n>`:
  **deploy the database rules before the release**, or hosting fails.
- **`pnpm lab --events`** (6000 each, one event against none, at rounds 4 / 8 / 16):
  recruit 69 / 65 / 59, mine 68 / 63 / 55, treasure 66 / 62 / 54, promotion 62 / 59 / 55, land
  58 / 64 / 55, gift 56 / 56 / 54, feast 46 / 51 / 56, hospital 50 / 51 / 51 (often at full
  health there; a match only offers it once someone is 20% down). The CPU never
  sells, so Fire sale can't be judged. First tries: 3 levels on recruit 80% at round
  4, 2 on promotion 71, 8 gold 71.
- **Testing database rules:** the emulator on port 9000 may be another project's (party-games
  leaves one running), with its own rules. Run `firebase emulators:exec` on another
  port with a copy of `database.rules.json`, and check the rules it loaded.

### Commanders switched off; texts that say what's happening (2026-12-25, the user's call; `PROTOCOL` 39)
"Remove commanders since it makes the game too complicated", then "disable commanders ... but don't delete".
The feature is **off, not gone**: `let on = false` in `game/commanders.ts` is the one switch.
- While it's off, `takeCommander` does nothing, `getCommander` finds nothing (so its cards, button, panel, Codex
  tab, setting and texts don't show), and `dropCommander` clears one held by an old save, ghost or commit.
- `pnpm upgrades` switches it on to check the parked code; `pnpm netcheck --commanders`, `pnpm sim --commanders`
  and `pnpm lab --commanders` play with it on. Keep those passing when the engine changes.
- To bring it back: set it to `true`, bump `PROTOCOL`, retune (`pnpm lab --commanders`), and put The Mirror's
  blurb back ("your commander and every upgrade"). Its CSS is `ui/commanders.css`.

**Texts** (same request: shorter, and showing the effect as it is now):
- The fixed texts (`ability.text`, `description`) are one short line with ⚔ and ♥. A share of the starting
  health is written `{25%}`; `upgradeText(def, startHp?)` fills it in ("50♥" in a match).
- `game/describe.ts` writes the live ones: `liveOf(...)` gathers a side's row, traits and purse,
  `abilityText(key, …)` gives a unit's ability with its real numbers (level, upgrades, who is in front, "Now
  +3⚔ +6♥"), `upgradeNow(a, live)` the green "Now: …" line of an upgrade you hold. They read the traits
  the engine fights with: **don't work a number out a second time there.**
- `pnpm upgrades` ("Texts") checks that each fixed ability text equals the live one at level 1, and that
  upgrade texts are filled in and at most 110 characters.

### Home and new-match sheet (2.0.0, direction A of design/menu; 2026-12-24)
`ui/Title.tsx` + `ui/home.css` (the old title's CSS and TitleDuel are gone), `ui/CampScene.tsx` (the dusk
camp, 430 × 520 units scaled to the width, standing on the scene's bottom edge so short phones lose sky),
`ui/icons.tsx`.
- **Four tabs** (Title's own state): Play (Continue, or the tutorial for a new player, or New match; then
  New match, Play a friend, Ghost duel, Daily fight), Run (Gauntlet), Collection (Codex, Progression),
  Profile (account, sound, music, ghosts, style, graphics, tutorial, rules, notes, feedback).
- **One sheet for every new match** (`SetupSheet`): CPU / Online / One phone, the opponent as a unit, match
  length (100 / 200 / 300, any custom health under Change), and one line of rules that opens
  `MatchSettings`. It warns when a match would be replaced.
- The campfire units' shadows (`Shadow` in CampScene) are cast away from the fire.
- The fire is `ui/Campfire.tsx`, in its own SVG layer over the scenery and the glow, so its loops don't repaint them.
  **Keep background motion light** (feedback `jxtc9f5d`, lag on an iPhone; 2.0.3): 10 loops on High, only the firelight on
  Medium, none on Low (home.css). The result screen's confetti or embers fall once, then its loop ends (`ResultBackdrop`).
- **Empty slots** (feedback `jjwxxz51`; 2.0.3): dark wells with a dashed edge (`COLORS.empty*`), the front's blue, the next
  slot to buy gold. The paving is faded behind them (build.css).
- **Textures** (`board/texture.ts`): each material (the gradient name's last part: steel, tun, wood, hair...) gets a
  neutral grain laid over it when a part is rasterised, before recolouring, so it costs nothing per frame. A new
  unit's gradients should use those names; add new ones to `OF`. Compare with `design/sheet.html?all&still` and
  `&plain`. The match page's paving is `ui/paving.svg`, the rows' weave is `weave` in render.ts.

### Build screen (2.0.0, direction A; 2026-12-24; no `PROTOCOL` change)
`ui/build.css` (header, strip, gold line, cards, buttons; its `.app …` selectors outrank App.css, which
loads later) and `board/render.ts`. Replaces the 2026-12-04 layout described further up (Cards / Shop
tabs, `.hdr-hp`, the doubled canvas of the fold).
- **Rows** are one line: unit, name, level, what it gained or a Squire's countdown, upgrade badges, then
  attack and health in columns. A health bar shows only once a unit is hurt; a shield's in battle.
- **Only rows in use get height** (`aimRows`, `queue`): the enemy's units, your slots, and the next slot to
  buy (`RenderState.nextSlot`, tapped through `onNextSlot`). In battle only units still standing
  have rows, so they grow as the fight thins out.
- **The front pair always shares the middle row** (`MID_ROWS`), folded or not. The fold is now drawn:
  `foldT` slides the enemy's queue away under `.enemy-strip`, whose height is `FOLD_STRIP` (= `--strip`).
  It folds by default whenever the enemy has more than a front unit (2.1.2, the user's call; not in the tutorial).
- **Header** (`.duel-hd`): both `HpBar`s and the round, in every phase (yours drains left, theirs right).
  Undo, upgrades and Battle while building; speed and upgrades in battle.

### Battle, result and the other screens (2.0.0, direction A; 2026-12-25; no `PROTOCOL` change)
- **Result** (`ResultPanel`): both health bars, `HealthLines` (both sides' health after each round, from
  `MatchStats.pools`), the round that turned it (`turningRound`: the last time the winner went ahead, else the
  biggest gain), best unit, and after a loss one tip from the match's own numbers (`game/resultTip.ts`). Four
  numbers show; the rest, the unit table and upgrades fold under "Every unit and number".
- `pools` is missing from matches saved before 2.0.0: they show no lines.
- **Palette:** App.css and overlays.css use direction A's colours (panel `#2a2242`, inset `#1c1631`, track
  `#171229`, button `#4a3d72`, gold `#ffc24a` on `#2b1708`). Gold is the one main button on a screen.
- Not tested in Safari yet.

### Pass and play, QR joining (2026-12-17, roadmap step 4; no `PROTOCOL` change)
**Pass and play** (Game's `hotseat` prop, `game/hotseat.ts`, `ui/PassCover.tsx`): the
player holding the phone is always `PLAYER`; `hot.current` (`Hotseat`) holds the
rest and rides in the save.
- A round: `startRound` → first builder → "✓ Done" → `passPhone` → second builder →
  "⚔ Battle" → `joinRows` → `playRound`. `openTurn` deals one player's cards and
  upgrade choice; `startRound` and `passPhone` both end in it.
- **Nothing may leak.** The second builder works from `hot.start`, the board and the
  first builder's upgrades as the round began; their finished row and real
  `AugmentState` wait in `hot.locked`. Anything new shown about the enemy while
  building must read `enemyAug` / `board`, never `locked`.
- The second builder keeps the phone and goes first next round: one handoff a round.
- What each player keeps between turns: `hot.other` (cards, freezes, match stats;
  saved) and `otherRound` (gains, last round's line and gold; not saved).
  **New per-player state in Game must be swapped in `passPhone`.**
- The last fight is `mirrorFight`ed for the second builder, which leans on the engine
  being side-symmetric, as online does. `pnpm upgrades` checks it ("hotseat").
- Own save (`duel-deck:hotseat`; `loadMatch`/`clearMatch` take a kind). No XP, no
  telemetry. "Yours" unlocks: both players get this phone's.

**QR** (`ui/qr.ts`, hand-written: byte mode, level M, up to 106 characters;
`ui/QrCode.tsx`): the invite link in the lobby. `pnpm upgrades` pins one code's hash;
after touching the encoder, decode its output again (macOS Vision) before
updating the hash. On an iPhone the link opens in the browser, not the installed app,
which has its own storage.

### Fourteen upgrades for the gaps (2026-12-17, roadmap step 3; `PROTOCOL` 32)
118 offered upgrades. Wording and numbers are in the patch notes; how they work:
- **Economy perks live on the purse.** `onPick` sets a field on `Econ` (`bargain` /
  `dealReady`, `lessons`, `interestUp`, `bonds`) and every price and payday reads
  it there, so they save, undo and travel online with the purse. Buy a card
  with `payCard` (never `gold -= cardPrice`: Bargain covers only the round's
  first), pass the purse to `levelCost`, and `interestUp` to `interestOf`.
- **Underdog** reads `AugmentState.lost` (`settleRound`; sent in the commit: a new
  `AugmentState` field must be added to `unpackCommit`). **Last reserves** is set
  in `settleRound` too, once (`reservesUsed`), and paid by `earnRound`.
- **Armour breaker** (`breaker`): taken off armour in `reduced()`, and each point of
  damage uses two of shield. Not for reflected blows.
- **Feint** (`feint`) is attack only. Health gained mid-tick would save the unit or not
  depending on the order of queued blows, which differs between the two
  devices of a duel.
- **Track:** the five Trade silvers and Bargain are starters (the Trade prismatics are
  already at 55-59, so a Trade plan needs something early); the other eight are
  levels 60-67. `MAX_LEVEL` 67, and the rules' `claimed` cap with it: **deploy the
  database rules before the release.**
- `pnpm lab`, win rate against no upgrade: War bonds 74%, Bargain 75, Guild charter 77,
  Armed escort 64, Underdog 63, Wanted poster and Gilded core 61, Last
  reserves 56, Armour breaker 55 (a counter), Feint 52. Training grounds, Compound
  interest and Piggy bank read ~50 because the CPU doesn't save gold or buy
  many levels (it scores them low, so it doesn't take them): judge in real play.
- Dropped from the draft: "Lucky dice" (a second free reroll), which is Scout.

### Catch-up gold and the upgrade rebalance (2026-12-17, roadmap step 2; `PROTOCOL` 31)
**`pnpm lab`** (scripts/lab.ts) is how to judge an upgrade now: one side gets it
at round 3, the other gets nothing, and the win rate is the upgrade's own
(50% = worth nothing). `pnpm sim`'s holder rates can't say, since whoever leads
buys more upgrades. `pnpm lab a,b --n=2000`, `--rarity=`, `--hp=`, `--at=9`;
`--health=200,1000` prints match length and lopsidedness instead. `BANDS`
holds each rarity's target. `pnpm sim --hp` now sets the real starting health.

**Catch-up gold** (feedback `10j0ldki`): `ECON.winGold` is gone. The round's loser
gets `lossGold` 2 only when `lossGap` 15% of the starting health behind
(`catchUpGap`), read from `RoundResult.lead`, which combat sets before any
pool healing: each device settles its own side first, so reading the pools
would differ. Rules compared (share of wins keeping 95%+ health at 200 / 1000;
average of a few silver, gold, prismatic upgrades in the lab):

| Rule | 200 | 1000 | silver / gold / prismatic |
|---|---|---|---|
| winner +2 (before) | 54% | 82% | 65 / 79 / 91 |
| nobody | 51 | 73 | 58 / 69 / 84 |
| loser +2, always | 39 | 67 | 52 / 57 / 68 |
| loser +2 after two losses in a row | 38 | 65 | 54 / 58 / 71 |
| **loser +2 when 15% behind** | 46 | 67 | 56 / 64 / 78 |

Paying every loss is closer still, but cancels small leads so well that silver
upgrades are worth nothing, and losing on purpose pays. Median match 19 → 23
rounds at 200 health, 35 → 46 at 1000.

**Upgrades**: numbers and moves are in the patch notes; `node_modules/.cache/lab-*.txt`
had the tables. Shares, not flat numbers: `mods.bounty`, `healOnWin` and the new
`healEachRound` (Field medic) are shares of the starting health
(`refreshForRound` and `settleRound` turn them into HP). Still above the band:
Overwhelm 93%, Mixed formation 90, Apotheosis 91 (players rarely take the first
two). Still below: the support prismatics (War hymn, Lightwall, Lighthouse,
Miracle 60-61), which the CPU can't arrange for; judge those in real play.
**Tax collector** (`nrtm3myz`): `EXTRA_TAX` 1 for each standing one past the best.
**Hoarder** (`g6u7jatm`): per 4 gold (3 mastered), cap 5 + 1 per 2 levels.

**The coin** (`obnelw8r`): never render 🪙, iPhones draw it in silver. Use `<Coin />`
(ui/Coin.tsx), or write 🪙 in a string and pass it through `coins()`; fx labels
do the same on the canvas. Tooltips say "gold". War chest's icon is 🧰.

### Hard's opening, and long online rows (2026-12-17; `PROTOCOL` 30)
Found in the December review ([`ROADMAP.md`](ROADMAP.md) is the plan that came out of it):
- **Hard bought nothing in rounds 1-4** (every logged Hard match from 1.15.0 to
  1.22.0; rounds 1-2 before that): `HARD_GOLD_FLOOR` 6 is more than the first
  rounds earn, and income took what it saved. `hardKeep` holds nothing back
  through round `HARD_OPENING` 6 or while a starting slot is empty, and Hard
  buys income only with 3 units out. In review sims at 200 health, Normal beat
  the old Hard 49% and the fixed one 8%; a Trade-heavy CPU 92% and 29%.
  `pnpm upgrades` checks the opening.
- **Online rows were cut to the board's depth** (feedback `gwsu1zlp`, "one
  screen ended, the other had 3 health"): `resolveOnline` writes the
  opponent's row before `refreshForRound` grows the board, so a unit in a
  newly bought 6th-8th slot was missing on the other device for a round.
  `writeLane` now grows the board to fit. `pnpm netcheck` missed it because it
  cut both rows alike; it now fails when a row arrives short, and counts the
  6+ unit rounds it covered.

### Trade balance fixes (2026-12-05, from the telemetry balance review; `PROTOCOL` 29)
Real players beat Hard 18 of 19 with Trade rows: stacked mastered levies zeroed
Hard's income from round 10, and multiplied Merchant gold bought unlimited
gold levels (Lv31-50 carries). The user picked the review's fixes 1-4:
- **Levy:** only a side's best standing Tax collector levies, at most
  `LEVY_CAP` 3 (settleTrade's `best`); `levyOf` mastery +1 (was +3). Iron
  ledger now doubles what the levier earns, not what the enemy loses.
- **Merchant** adds: 1 + 1/4 levels, +1 standing, +2 mastered, +2 Trade route
  (was ×2 standing, ×2 mastered, ×2 Trade route).
- **`TRADE_GOLD_CAP` 10** on `econ.trade` (units + Guild + levy earned). The
  Gold tab falls back to one line when its unit lines exceed the paid total.
- **Past-cap levels:** `levelCost(merges, levelCap)` adds `levelOverCap` 2 per
  level at or over the cap (Lv10→11 at cap 10: 15; Lv20→21: 45). Game and
  aiSpendRest pass the match cap; challenges still use the plain cost.
Not done (the review's 5-7): Golem multiplier, upgrade nerfs, Hoarder buff,
and Hard targeting Tax collectors / spending more on economy. The sim's
player never builds Trade, so it can't show the effect: judge on a phone.

### Unlocks match setting (2026-12-05, the user's call)
`MatchRules.unlocks` ("mine" | "even" | "all", `UNLOCK_OPTIONS` in match.ts;
`Settings.unlocks`, the match sheet's "Unlocks" picker): Yours (absent, the
old behaviour: you're dealt your unlocks, the CPU everything), Even (the CPU
is held to your unlocks too: `AiOptions.allowed` and `aiTakeAugment`'s
`allowed`), All (no gate for you). Game's `playerAllowed()`/`cpuAllowed()`.
Stored on `board.rules.unlocks` only when not "mine", so it rides in the
save; `rulesSummary` labels it. CPU matches only: `hostRoom` strips it (the
room rules allow no other keys) and online `playerAllowed` always gates. XP
is awarded the same in every mode. `pnpm upgrades` checks the board round
trip and that an Even CPU never takes a locked upgrade.

### Trade prismatics, track to 59 (2026-12-05, feedback e6kgonpo / mcp0s50t)
One prismatic per Trade unit, each a `boost` flag on its economy.ts helper:
🐪 **Trade route** (`merchantGold` ×2), 🤠 **Dead or alive** (`bountyGold`: no
kill cap, +1 a kill; the playback's coin pops read it via
`stage.augmentsOf`), 🐉 **Dragon's hoard** (`hoardOf`: per 3 gold, 2
mastered, cap +4), 📒 **Iron ledger** (`levyOf` ×2), 🏺 **Midas core**
(`golemGoldMultiplier` +2: 4×, 5× mastered). Read in `settleTrade`,
`applyAugments` and `levelUp` from the owning side's state; `pnpm upgrades`
checks each. Not starters, unlike the other unit prismatics: the user asked
to update progression, so they're **track levels 55-59** (`MAX_LEVEL` 59; the
rules' `claimed` cap raised to 59 to match, top XP now 33,495). Sim (6000
random): fielded holders 35-44%, but the CPU doesn't plan gold, so judge in
real play.

### Round stats tabs (2026-12-03)
`RoundStatsPanel` has tabs: Fight (as before), Gold (`earnRound` now returns
an `Earned` breakdown, kept as `lastEarned` in Game: every round, income
bought, interest on what was held, the win bonus, the total and gold now; not
in a challenge) and Gains (`growthRows(gains)`, the same list as ⬆ Gains).

### Grievous wounds (anti-heal, 2026-12-02)
Feedback `2026-10-30-c9wewgip` asked for "a way ... to counter enemy healing";
the user chose an upgrade over a new unit. 🥀 Grievous wounds (gold, track
level 32 where Hawk eye was, `grievous-wounds`): every unit gets `traits.wound` 50. In combat (`strike`), a
blow from a unit with `wound` that deals damage (after shields), and isn't
reflected (Thorns, Retaliate), marks the target in `RoundState.wounded` for the
round; `woundedHeal` then cuts lifesteal and Mend by that percent (a Mend cut
to 0 is still spent). Heal events carry `cut`, and the battle log shows
"(🥀 −N)" on a Mend. `PROTOCOL` 22. `pnpm upgrades` checks lifesteal and Mend
are cut and Thorns don't wound. The sim splits its holders by whether the
other side healed (a lifesteal upgrade or a Medic): at 50% it won 48.4% vs a
healing side and 37.9% vs none (43.8% overall); 75% gave 49.7 / 36.8 and 100%
49.7 / 39.5, so healing rarely decides a match and a stronger wound adds
little. Kept at 50%.

### Hawk eye removed (2026-12-02, the user's call)
Hawk eye (prismatic, +2 attack to all and `trueStrike`: blows can't be
dodged) was the game's only dodge counter, and it switched every enemy
Skirmisher's dodge (and so its Riposte) off for the match. Options offered
(half damage on a dodge, one fewer dodge, front unit only, plain +3 attack);
the user chose removing it. Gone with it: the `trueStrike` trait and its
combat check, its score and its check. Its track level (32) now unlocks
Grievous wounds, so the track stays at 54 levels and the database rules'
claim cap is unchanged. A saved match or claimed level holding it just loses
it (`applyAugments` skips unknown ids). `PROTOCOL` 23. Removing an upgrade
(and adding Grievous wounds) reshuffles the daily challenge's upgrade draws,
past days included. Sim after (`pnpm sim 12000 --aug=random`): Skirmisher
61.3% (59.3% before).

### Graphics: High / Medium / Low (`Settings.graphics`, game/graphics.ts)
A device setting (2026-12-02, the user's request), default High, in the ☰
menu and the title's ⚙ Settings sheet beside Style (`ui/GraphicsSelect.tsx`, three
segment buttons). Like Blood, a module flag: App calls `setGraphics` while
rendering (not in an effect: child effects run first, and the title duel and
result backdrop read it on mount) and sets `html[data-graphics]`. Canvases
read it as they draw, so a change lands on the next frame.

| | High | Medium | Low |
|---|---|---|---|
| Canvas pixel ratio (`canvasDpr`) | device's | at most 2 | at most 2 |
| Glows (`glow()` around every `shadowBlur`) | on | off | off |
| Particles per burst (`particleScale`, in `FxLayer.count`) | 100% | 50% | 20% |
| Board fps moving / still (`maxFps`, `stillFps`) | 60 / 30 | 60 / 30 | 60 / 15 |
| Idle motion: breathing, bob, blink (`idleMotion`; board and portraits; Medium since 2.1.3) | on | on | off |
| Campfire (home.css); result confetti/embers (`decorScale`) | full, one shower | firelight only; none | still; none |
| HP bar blast (`blastOn`) | on | on | off (and no wait for it) |
| Screen shake (`shakeOn`), blood splats and wounds (`goreDetail`) | on | on | off |
| Page blur (`backdrop-filter`, App.css) | on | off | off |

**Reworked 2026-12-04** (feedback `rkmdlvf3`: "all 60 fps, fewer effects on
the lower settings"): Low capped the board at 30 fps (choppy) and at 1.5×
(blurry), and the three levels looked alike. Now every level moves at 60;
the levels differ in what's drawn. The setting's blurbs (GraphicsSelect)
say what each turns off.

Portraits keep full resolution (they're small) but follow the fps cap.
Checked in the preview: Low drops the board canvas from 2× to 1.5× at once,
the menu still fits 360×640 without scrolling, and a battle runs clean.

### Style: Normal / Kawaii / Bloody (`Settings.look`, ui/LookSelect.tsx)
**Settings sheet (2026-12-04, the user's call):** Style and Graphics left the
pre-match sheet (they're per device, not per match). The title dock's 🎵
Music button became ⚙ Settings (`settingsOpen` in Title.tsx): Sound, Music,
Style and Graphics. The 🔊 Sound button stays in the dock for quick muting.
One dropdown, in the title's ⚙ Settings sheet and the in-game ☰ menu, replaces the
old hidden Kawaii switch (five taps on the heading) and the Blood switch;
`loadSettings` migrates the old `kawaii` / `blood` booleans. App sets both
module flags from it (`setKawaii`, `setBlood`), so it can change mid-match.

### A style dresses its owner's units only; Kawaii and Bloody looks (1.30.1, the user's call)
"Special themes when set are only for your team, and online the other player can see your special
theme" (2026-12-22). `board/looks.ts` holds each side's style (`setMyLook` from App, `setFoeLook`);
everything that drew Kawaii or Bloody asks `cuteSide(side)` / `bloodySide(side)` for the unit's side
(chibi.ts, characters.ts, fx.ts: damage, death and explosion fx use `fx.side`, render.ts wounds). The
board decor, the page theme and uwu text stay your own (`myLook`). The CPU, a ghost and pass and play's
other player show Normal; online, a commit carries `look` ("kawaii" | "bloody", absent = Normal; the
database rules allow those two values only: **deploy the rules before the release**), and
`resolveOnline` calls `setFoeLook`. Game resets the foe's look on mount and unmount. No `PROTOCOL` bump:
the engine never reads it, and an older client ignores the field.

The looks (picked from `design/guard/style_looks.py`'s sheets: K2 with bunny ears on some units, "keep
pink, make cuter"; Bloody "bloodier, no eye patch") are drawn live in art units by `board/chibiStyles.ts`,
the same on every unit:
- **Kawaii:** the pink recolour as before, plus cat ears, whiskers, an ω mouth and a bell on a bow, or
  long bunny ears (`BUNNY`, half the units, the user's call: "a mix") with heart blush, a nose and a bow.
  Ears are drawn before the body (`beforeBody` in `drawParts`), so heads and helmets cover their roots;
  the face after it. `EARS` moves them for wide or tall headgear (Squire, Golem, Tax collector's top
  hat, Warden's hat, Archer's bun); most heads top out near y -51 at x ±16. Ears twitch every few seconds, flatten when hit (`hurt`), perk up attacking or
  dancing (`joy`); attacks get a happy bounce; the death is a squish, a spinning spring up and a pop
  (in time with fx `happyPop` at 560 ms). Hits on a Kawaii side burst hearts and sparkles (`cuteHit`).
- **Bloody, a range by health lost** (`wounds`, so 0 while picking, in portraits and on Low
  graphics; the user's call: "bloodier and visceral like missing limbs, a range based on health"):
  `paintWorn(c, w)` goes from a scratch and drops, to a split brow pouring down the face and slashes
  (w > 0.2), a soaked, running chest and a ragged hem (0.45), a belly wound and drenched legs (0.7);
  `paintWeaponBlood` past 0.25; both masked by `woundsOnBody`. The off arm is gone from 0.55 and a leg
  from 0.8 (`hide` in `drawParts`, `drawStump` with a pulsing spurt, a lean); the pool and drips grow.
  A dying Bloody unit falls apart (`fallApart`/`APART`: each part flung its own way). The scratch canvas
  must be resized on both sides: a new canvas is 300 × 150, which hid all of this at the largest mip. Hits spray more and leave longer splats; deaths leave a pool
  decal that fades in 2.4 s (the old pool lingered, which the user disliked).
- `design/sheet.html?looks` draws every unit in both looks (`&px=300`, `&pose=dying`, `&w=0.6` wounds,
  `&still`). The shape art (only when the chibi art can't load; nothing is drawn while it loads) keeps its old Kawaii details.

### Kawaii mode (game/kawaii.ts) — Style "Kawaii"
Nobody dies: the `"dying"` pose becomes a happy hop away (bouncing sideways,
happy eyes, fading), for both sides' units; the `"death"` fx is a pink pop of
sparkles and hearts (`PT.Heart`, popping in), then as the hop ends (560 ms) a
flash, a ring of hearts bursting outward and one big heart floating up. No
skulls: a killing blow reads "💖 −N" in pink, and the Kills columns show 💖.
The board goes pink and lavender (render.ts reads `kawaiiOn()`): arena
gradient, pink slot edges, a little heart in each empty slot instead of its
number, a pink centre line whose travelling dot is a heart, and faint hearts
drifting up and sparkles twinkling behind the slots (`drawKawaiiDecor`). The
page follows via `html[data-look]` (App sets it): plum page, pink/lavender
glows, polka dots, and a tile of hearts on `.app-root::after` drifting up one
tile per loop (reduced motion: still).
The lost-match row explosion is confetti
(no fireball or shake), and the log says "hops away happily". Otherwise
your units only: a pink palette (`KAWAII_PLAYER`), bigger pupils with two
sparkles, blush, an ω mouth and a bow (`drawBow`), all in board/characters.ts
behind a module flag (`setKawaiiCharacters`, set by `setKawaii` from App), so
the board, portraits and offer cards all follow it. Text goes uwu
(`uwuWords`: r/l → w, n+vowel → ny; `uwu` adds a face): ability callouts, the
battle log (unit names too) and round banners. Cosmetic and local: the
engine, telemetry and the opponent's screen are untouched. Your units also
get hand-picked names (`KAWAII_NAMES`: Guawd-kun, Sir Fwuffs, Bwinky…) through
`displayName`/`kawaiiName`: on the board (`RenderState.unitName`), offer cards,
info cards, the battle log and the result screen; the Codex keeps the real
names. The 1.7.1 patch note only hints at it.

### Feedback (game/feedback.ts, ui/Feedback.tsx, scripts/feedback.ts)
"Report a bug or suggest a feature" in ☰, on the title screen (🐞 Bugs & ideas)
and on the result screen. App screenshots the page *before* opening the form
(`openFeedback`: wait for the menu to paint away, then `captureScreenshot`),
so it shows what the player was looking at; Retake closes the form, captures
again and reopens it with the draft kept. The screenshot is html2canvas
(lazy-loaded, its own ~200 KB chunk), not a screen capture: no permission
prompt, works on phones, and only the game can be in it. Longest side
1280px, JPEG stepped down until it's under 900k characters. html2canvas
draws a clone of the page and gets three things wrong, fixed in `onclone`:
entrance animations restart at frame one (cards at opacity 0), closed
`<details>` draw their contents, and gradient text (`background-clip: text`)
draws as a block (it becomes its gradient's first colour). The player can
untick the screenshot, save it (⬇ Save image) and add an optional contact.

Reports go to `feedback/duel-deck/<UTC day>-<random>` = `{ kind: bug|idea,
text, contact?, at, v, c, ua, ctx, shot? }`, where `ctx` is the mode, room,
round, phase, HP and viewport (`feedbackContext` in Game.tsx). The rules make
it create-only, size-capped and unreadable by clients, like telemetry. `pnpm
feedback [--kind=bug|idea] [--open] [--all] [--from=<device>]` lists them
through the Firebase CLI (open ones in full, closed ones a line each) and
writes the screenshots to `feedback/<id>.jpg` (gitignored).

**Close reports, don't delete them** (decided 2026-10-23, for tracking):
`--fix=<id> [--in=x.y.z] [--note=…]` or `--wontfix=<id>` adds `status`,
`closedAt`, `commit` (HEAD's short hash, so fix after committing), `fixedIn`
and `note` to the report; `--reopen=<id>` clears them. The CLI bypasses the
rules, and clients can't write those fields (`$other` is rejected), so only
this script closes a report. `--remove=<id>` is for spam only.

**Web view:** `pnpm feedback:ui` (scripts/feedback-ui.ts, launch config
`duel-deck-feedback`) serves the same on http://localhost:5180: Open / Closed
and bug / idea filters, screenshots inline, and Fixed / Won't fix / Reopen /
Remove buttons. It reads the database once per page load (no polling; Refresh
reloads). Both scripts share `scripts/feedbackDb.ts`. Actions take a JSON POST
from the page's own origin only, so another site can't close reports.
It was rebuilt on 2026-10-25 (the first version was never committed). It
listens on 127.0.0.1 only and shows reports newest first, with the account
(`u`) when there is one. `feedbackDb.ts` reads through `database:get
--output <file>`: piped, the Firebase CLI exited before the ~700 KB of
screenshots was written, and the JSON arrived cut short.

**Who sent it:** `c`, the sender's device id (`clientId()`, random per
browser/install, the same id telemetry's `meta.c` records), shown as a short
label (#1 is the first device to report) with its report count, plus the
optional `contact`, and `u`, the account, when the sender is signed in (see
"Accounts"). A guest on two devices is two ids, and clearing site data makes a
new one. As of 2026-10-23 every report (4) came
from one iPhone, with no contact. Nothing prunes reports.

### Telemetry (game/telemetry.ts, scripts/telemetry.ts)
Balance data from real players, always on and not shown in the UI. Each match
writes to `telemetry/duel-deck/<UTC day>/<match id>/` in the Realtime Database:
`meta` at the start, `rounds/<n>` after every round (cards as dealt, each pick
as place/merge/replace with the level it reached, rerolls, both rows as
`key:level`, the round result, HP), `augs/<n>` at each upgrade choice (offered,
taken, rerolls, and the CPU's pick) and `end`. Per round rather than once at
the end so abandoned matches and killed iOS PWAs still count. The id is kept in
`duel-deck:log` so a resumed save keeps writing to the same match; online it's
derived from the room code and side. Off under `vite dev` unless the URL has
`?telemetry=1`; the sims never import it.

The database rules make every telemetry path create-only (`!data.exists()`),
shape-checked, and unreadable by clients. `pnpm telemetry [--days=N] [--v=x.y.z]
[--mode=cpu|online]` reads it through the Firebase CLI and prints pick rates,
how often a pick merges, and the win rate of rows holding each unit and of each
upgrade's holders, for players and for the CPU. Compare it with `pnpm sim`.

Retention is three weeks. Grouping by day makes a prune one delete per day:
`pnpm telemetry` prunes on every run (`--prune` only prunes), and
`.github/workflows/telemetry-prune.yml` does it daily once the repo secret
`FIREBASE_SERVICE_ACCOUNT` (a service-account key) is set. `pnpm learn` keeps
what Hard needs past that (see "Hard learns from real matches").
### Accounts (online/account.ts, ui/Account.tsx, backend-client auth.ts)
Optional, added 2026-10-24. **Guest is the default and nothing asks you to
sign in**: the title screen has a small 👤 chip top-right ("Guest · Sign in",
the player's name, or "Confirm email"; icon only under 380px wide or 600px
tall, where it would touch the title). Firebase Authentication on the free
Spark plan, through `@pwa-games/backend-client` (`auth.ts`, generic):
- **Guests load nothing new.** firebase/auth (~190 KB, its own chunk) loads
  only when the account screen opens, or at startup when this device signed in
  before (`pwa-games:account` in localStorage: `"1"` signed in, `"redirect"`
  mid-Google-redirect; `hasAccountHint`). Checked: a guest's page makes no
  auth requests.
- **Google:** a popup, except in an installed iOS app (`prefersRedirect`:
  `navigator.standalone` or iOS + `display-mode: standalone`), where a popup
  opens in a sheet that can't report back, so it redirects to Google and back.
  A blocked popup falls back to the redirect. Two things make the redirect
  work under Safari's storage partitioning: `authDomain` is the game's own
  site, `duel-deck-game.web.app` (online/firebase.ts; Hosting serves
  `/__/auth/` on every site), and the service worker doesn't answer `/__/`
  navigations with the app shell (`navigateFallbackDenylist` in
  vite.config.ts). Off the live site (the dev server) `authDomain` is the
  default `roguelike-games.firebaseapp.com`: a browser that had played the
  live game kept a pre-1.8.0 service worker on duel-deck-game.web.app, which
  answered the sign-in popup with the game (found 2026-10-24). Returning from a redirect opens the account screen by
  itself (`googleRedirectPending`) to show the result or error.
- **Email + password, confirmed by Firebase's own link** (not a code: a code
  needs a Cloud Function and an email service, so the Blaze plan; the user
  chose free). Create account sends the link (`sendEmailVerification`, with
  this page as the continue URL). The link usually opens in Safari or a mail
  app, not the installed game, which is fine: verification is server-side, so
  the account screen asks every 4 s while open (`VERIFY_POLL_MS`) and the app
  asks again whenever it comes back to the foreground (`checkVerified`: reload
  the user, then force a token refresh so the database rules see
  `email_verified`). Until then the account counts for nothing and the player
  is effectively a guest. Forgot password sends Firebase's reset link.
- **What an account does:** links devices. A verified account writes
  `users/<uid>/devices/<clientId>` = last seen (ms) and `users/<uid>/name`
  (`linkDevice`, once per page; retried once after 1.5 s, since straight after
  verification the database can still hold the old token and refuse it). The
  device id is the same `clientId()` telemetry and feedback already record as
  `c`, so one player's devices can be joined. Telemetry `meta` and feedback
  reports also get `u` = the uid (`accountUid()`, verified accounts only; not
  sent while auth is still loading at the start of a match).
- **Rules** (database.rules.json): `users/$uid` readable by its owner, writable
  by its owner only with `email_verified`, `name` ≤ 40 chars, `devices/$id`
  numbers, nothing else. Telemetry and feedback `u` must equal `auth.uid`, so
  it can't be forged. **Deploy the rules before a build that writes `u`**:
  older rules reject the unknown field, and telemetry `meta` is create-only,
  so a signed-in player's match would lose its meta.
- **Sign out** clears the hint; the saved match and settings stay (they're per
  device, not per account).

**Usernames** (added 2026-10-24): a verified account can pick a username on
the account screen (`UsernameField` in ui/Account.tsx) and change it any time.
3-20 letters, numbers or `_`; unique across all players, case-insensitively.
Stored as typed at `users/<uid>/username` and claimed in an index,
`usernames/<lowercase>` = uid. `claimUsername` (online/account.ts) writes the
index entry, the username and the old entry's removal in one atomic
multi-path update (`updateAt` in backend-client); the rules accept an index
write only while the name is free or already the writer's, a removal only of
the writer's own entry and only once its username has moved off it, and a
username only when the index points back at the account. So a race for a name
has one winner; the loser's Save says "Taken". The field checks availability
as you type (`usernameAvailable`, `readAt`), which only signed-in players may
read. The title's account chip shows `@username` once there is one. Nothing
else uses it yet (online duels still don't show names). **Deploy the rules
before shipping**: until then Save fails with "Couldn't save it".

**Before it works on the live site** (Firebase console, all free): enable
Authentication; turn on the Email/Password and Google providers; add
`duel-deck-game.web.app` to Authorized domains (localhost is there by
default); add `https://duel-deck-game.web.app/__/auth/handler` as an
authorized redirect URI on the Google provider's OAuth web client (Google
Cloud console → Credentials); deploy the rules. Until then the account screen
says "Accounts aren't switched on yet" (`accountErrorText`). Google sign-in in
an installed iPhone app has only been tested against the emulator: try it on
a phone after setup.

**Local testing:** `pnpm emulators` at the repo root (auth on 9099, database
on 9000, UI on http://localhost:4000; launch config `firebase-emulators`),
then `pnpm dev:emu` here (`vite --mode emulator`, `.env.emulator` sets
`VITE_FIREBASE_EMULATORS`; launch config `duel-deck-emu`, port 5178). The
emulator sends no email: its verification links are listed at
`http://127.0.0.1:9099/emulator/v1/projects/roguelike-games/oobCodes` and in
the emulator UI. `connectEmulators` uses the page's own host: with the game
on localhost and the auth emulator on 127.0.0.1, the browser partitions the
redirect's iframe storage and Google sign-in comes back signed out (the same
problem `authDomain` solves in production). The browser pane can't open
popups, so the Google popup path is untested there; the redirect path was
tested by setting `navigator.standalone`. Verified 2026-10-24: guest loads no
auth, email sign-up → link → linked device without a reload, Google by
redirect, sign-out, and the rules (forged `u`, another user's data, an
unverified account's writes all refused).

Later, accounts could carry: cloud save (`duel-deck:match` and settings under
`users/<uid>/duel-deck`), the player's name in online duels (the room's
`host`/`guest` are device ids today), replies to feedback without the contact
field, and `pnpm telemetry`/`pnpm feedback` grouping by account.

### Progression (game/progression.ts, online/progress.ts, ui/Progress.tsx)
A battle-pass-style track, added 2026-10-24 at the user's request: playing
earns XP, levels unlock upgrades, units and battle styles.
- **The track** (`TRACK`): one reward a level up to `MAX_LEVEL` 67: the 64
  upgrades that aren't `STARTER`, in their old order, prismatics mostly late
  (Apotheosis last), plus the Kawaii (27) and Bloody (43) styles. Open from
  level 1: every unit, the `STARTER` upgrades (54) and the Normal style. Level n to n+1 costs `xpToNext` = 150 +
  15(n−1), so the top is 42,075 XP (33,495 at 59, before
  2026-12-17; 28,620 at 54, before 2026-12-05).
  **History:** 30 levels of one or two upgrades (2026-10-24); 64 levels that
  also unlocked units, weakest first by telemetry with Sentinel last (with a
  `NEEDS` table holding unit upgrades back, 2026-11-01); then, at the user's
  call on 2026-11-12, every unit open and one upgrade a level (the unit
  levels removed, the rest renumbered in order; `NEEDS` went with them).
- **Styles**: a locked style is listed as "🔒 Lv N" in Style and can't be
  picked; App plays a chosen style the player no longer has (a guest, another
  account) as Normal, keeping the setting.
- **XP** (`matchXp`): every finished match, 100 for a loss and 250 for a win
  (raised from 60 and 150 on 2026-11-12, the user's call), times starting
  health / 200 (the user asked for more XP with more starting health), at
  least 20, at most `MAX_MATCH_XP` 1250, which the rules also cap per write. CPU and online alike; not
  the tutorial, replays or abandoned matches. Awarded in playback's `finish`
  beside `matchLog.end`; the result screen shows it (`XpResult`: the bar
  filling, any level up and what it unlocked).
- **Only the player's own offers are gated**: `OfferContext.allowed`, passed
  by Game to `offerAugments`/`rerollAugment` as `unlockedUpgrades()`. The CPU
  draws from every upgrade (the user's call). Online needs nothing synced or
  no `PROTOCOL` bump: each device rolls its own offers, and only taken
  upgrades travel.
- **Accounts only** (the user's call, 2026-10-24): a guest (or an email
  account not yet confirmed) earns no XP and is dealt only the starters. The
  result screen tells them what the match would have earned and to sign in;
  the track shows them at level 1. (A first version banked guest XP on the
  device for the account to claim; dropped before release.) `pending`
  (`duel-deck:xp-pending`) now only holds an account's XP not yet on the
  server: offline, or auth still loading when the match ended.
- **Storage:** `users/<uid>/duel-deck/xp`, added by transaction (`transactAt`
  in backend-client) in steps of at most 750, and followed with `watchAt`.
  `duel-deck:xp-cache` holds the last account's XP so its unlocks apply while
  auth loads. The client writes its own XP (free plan, no Cloud Functions,
  the user accepted that), so the rules only let it rise, by at most 750 a
  write: a tampered client can only unlock upgrades for itself. **Deploy the
  rules before shipping**: until then the write is refused and XP stays
  pending on the device (nothing is lost).
- **UI:** ⭐ level chip top-left of the title (mirrors the account chip),
  opening the track (`ProgressPanel`: every level and its reward with what
  it does (`RewardCard`, from `rewardInfo`), ✓ unlocked or 🔒 locked, and a
  Sign in prompt for guests). The Codex marks locked upgrades and units
  "🔒 Lv N" and fades them. **Motion** (reworked in 1.11.3, the user asked
  for a bar that visibly fills and a moment for claiming): `useXpRun` counts
  the shown XP from `from` to `to` by frame time, so the bar (`scaleX`, no
  CSS transition) fills, flashes at each level crossed (`ups`, a keyed
  `.xp-bar__flash`) and starts again from empty, and the numbers count with
  it (1.1 s, +0.5 s a level, at most 3.2 s; reduced motion lands on the end).
  The result screen runs it after its entrance, then raises "Ready to
  claim", and marks the XP seen; the track runs it from
  `duel-deck:xp-seen`, so one gain never plays twice. Claiming: `ClaimReveal`
  shows each reward on its own card over the panel (turning conic rays,
  sparks, the icon popping in; 1.5 s each, less when there are many, 5 s in
  all down to 0.55 s a card; tap for the next, Skip to end), then the levels
  pop in on the track with their ✓ as before. The claim is sent first: the
  reveal is only for show, and a failed claim closes it. Transform and
  opacity only. The reveal was checked mounted alone at 375×812; the claim
  itself needs a verified account, so try it for real on the emulators.
- **Claiming** (2026-10-24, the user's call): reaching a level doesn't
  unlock its upgrades; the player claims them on the track (Claim on a level,
  which takes the levels before it too, or Claim all). Only claimed upgrades
  are dealt (`unlockedLevel` = the claimed level). The account stores the
  highest level claimed, `users/<uid>/duel-deck/claimed` (absent = 1), and the
  rules accept a claim only upward, up to 54 (`MAX_LEVEL`), and only to a level the stored
  `xp` has reached (a closed form of `xpToNext`'s sum, which `pnpm upgrades`
  checks against the track, so change both together). XP still waiting to
  reach the server can't be claimed yet (the level's button waits). While
  any wait, the ⭐ chip carries a red badge with the count
  (`ProgressState.newUpgrades`), the result screen lists them as "Ready to
  claim" with a link, and the Codex tags them "⭐ Claim".
- `pnpm upgrades` checks the track: every offered upgrade is a starter or
  on it exactly once, every level unlocks one thing (an upgrade, or one of
  the two styles), each rarity has at least 4 starters, a starter-only
  player is never dealt (or rerolled into) a locked upgrade, the database
  rules' claim cap equals `MAX_LEVEL` and their XP step `MAX_MATCH_XP`, and
  the XP rules. **A new upgrade must be added to `STARTER` or `TRACK`**, or
  the check fails.

### Repeatable upgrades, retunes, Hard's third pick (1.11.0, 2026-11-02)
- **Repeatable** (`AugmentDef.repeatable`, a player's request): plain stat
  upgrades (class stats, Battle fury, Golden age, Legion, Choir, the slot
  buffs, and every choose-a-unit stat/level upgrade) stay in the offer once
  held and stack. `offerPool`/`takeAugment` allow repeats; `applyAugments`
  badges an upgrade once and folds a repeat's numbers into one detail line;
  lists fold repeats with `stacked()` and show "×N"; cards say "Stacks".
  `pnpm upgrades` checks that a repeatable only changes stats.
- **Healing:** Blood moon left at a quarter: after reflected damage stopped
  feeding lifesteal it reads 48.5% (sim) and mid-pack in one-round power.
  Bloodbond half → a third (taken 81%, won 88% in telemetry).
- **Rarely taken** (telemetry take rate under ~15%): buffed, each with its old
  numbers in a comment. Sim (16000, `--aug=random`) after: United front and
  Berserker's rally 58% (their first buffs read 72% and 61%), the rest
  45–57%; Golden fleece still ~36% (pool healing barely registers in the sim,
  like Field medic), buffed anyway for players. Sabotage 4 → 6 (39% → 46%).
  Tactician also gives each card a second reroll (`augmentRerollsFor`).
  **2026-12-02 (the user's call):** Tactician's 4th card is gone; it gives
  each card two extra rerolls instead (three in all). `augmentOfferCount` is
  always 3 now, so `.aug-cards--many` no longer applies.
- **Hard** took a third unit each round. Real players beat the old Hard
  85% of 130 matches. Sim: Normal vs that Hard 6.4%. **Reverted in 1.11.1**:
  players read the extra unit as a bug (two reports), so Hard plays smarter
  instead (below).
- `PROTOCOL` 18.

### Hard that knows its units (1.11.1, 2026-11-02)
The user's call: back to 2 picks, and a Hard that understands each unit and
upgrade better. Rather than more hand-written values, Hard asks the engine:
every unit's ability, scaling and Mastery is in `resolveRound`, so fighting a
row tells it what the row is worth. Three additions (`HARD_TUNING`; the sim
switches each per side with `--hard-enemy=future:0,climb:0,augSim:0`, which
together are the 1.10 Hard):
- **Order by swap-climbing** (`climb`): after the search, try every swap of
  two units in the chosen row and keep any that fights better, until a pass
  finds none. The five fixed formations couldn't place a Beacon chain, a
  Sentinel ahead of a big hitter or a Lancer behind a wall. Alone: 67% vs
  the 1.10 Hard. Climbing every shortlisted row (`climb: 2`) added nothing
  for ~6× the work.
- **Upgrades by simulation** (`hardUpgrade`, from `aiTakeAugment` when given
  the opponent's upgrades): each card is taken on a copy of the match, a
  choose-a-unit card on every unit it could land on, and the row fought in
  each formation. The static table still counts (`augStatic` 1 per point)
  for what a fight can't show: pool health, rerolls, upgrades for units not
  fielded yet. The opponent's upgrades are as they stood *before* this
  choice (the app snapshots the player's before taking theirs: the choices
  are simultaneous). Alone: 56%.
- **Projected fight** (`project`, `future` 0.25, `ahead` 1): both rows one
  level up on every unit (a Knight merges Squires) and fought, so units that
  scale count. Alone at weight 1 it *lost* (38%): a level on everything
  flatters whatever scales and the row still has to win now. At 0.25 beside
  the rest it helps a little. Growth weight `level` 24 → 36.
Tuned against the 1.10 Hard at 300-600 matches per setting (most settings
with all three on landed 70-74%, within noise). Shipped: beats the 1.10
Hard 71% (1000 matches), Normal 96% (was 85%; the 3-pick Hard 94%). Median
match vs Normal 15 rounds. ~21 ms a commit on a desktop (p90 37), ~4 ms an
upgrade choice. Online play is untouched (no `PROTOCOL` bump).

### Daily challenge: a Gauntlet-style fight (game/challenge.ts, ui/Challenge.tsx; 1.30.0)
The user's call, 2026-12-21: "for daily challenge make it more. like one of the gauntlet
fights with multiple rounds". Until then a challenge was one round against a fixed row (see
"Until 1.30.0" below).
- **The day** (`dailyChallenge(day)`, from the UTC date alone: FNV-1a + mulberry32, so every
  device builds the same): difficulty (the seed's first draw, so `difficultyOf` reads it
  without building), an opponent from the Gauntlet's `FOES` (easy/medium) or `BOSSES`
  without the Mirror (hard days are boss days), its starting row and extra card types,
  your 7 unit types (distinct, at least one defense unit) and 4 upgrades. ~0.3 ms a day: no
  sampling any more, so the calendar builds it in render.
- **The fight is a saved match**, like a Gauntlet fight: `startChallenge(ch, picks)` builds
  round 1 with `upgrades: false`, both healths (`CH_HP` 60 for you, `SPEC[level].hp` for it,
  Swarm × 0.45), its row placed (`unitAt`), boss
  rules (`bossRules`, shared with `startFight`) and its upgrades (medium/hard, bosses
  always), and your 2 chosen upgrades held. Game plays it through its `gauntlet` prop with
  `daily: true` (the menu says where to come back to, `sub` names the opponent and level on
  the opening banner, `onEnd` now also gives `foeHp`). Events happen as in any match (dealt
  from the day's seed), so do gold, the shop and heals.
- **Your cards are held to the day's 7 types** by `Econ.only` (`offerWeight` gives 0 to the
  rest). The opponent is held to its own types plus `SPEC.extra` others by bans, as in the
  Gauntlet. The shop's draws are random, so two players' fights differ after round 1.
- **Upgrades** (`CHALLENGE_UPGRADES`: `canKeep`, so no choose-a-unit or health-cost ones,
  no Tactician, no Warlord): 4 gold ones (silver, then prismatic, fill in), each changing
  some unit of the day's (`touches`), at most one that changes every unit alike, none
  excluding another. Choose `CH_PICKS` 2 on the calendar before Fight.
- **One fight is kept at a time** (`duel-deck:daily`: day, picks, match), saved every round
  (`onSave`), never touching `duel-deck:match`. Play on a day with a fight in progress says
  Continue; starting another day's drops it (the screen warns). The title's Daily button
  says "In progress · round N".
- **Results** (`duel-deck:challenges`, `recordTry` at `onEnd`): tries, first win, the best
  win (`best`: most health left, then fewest rounds) and the closest loss (`closest`: its
  health left), and the last picks (chosen again next time). The calendar's ✓ is any win;
  results from before 1.30.0 keep their ✓ (for the old puzzles). Never logged, no XP.
- **Tuning: `pnpm daily [days] [--tries=3] [--bot=hard|normal]`** plays each day with the
  bot (its own two best upgrades) through `scripts/playMatch.ts` (shared with `pnpm
  gauntlet`). Hard bot over 90 days × 4: easy ~87%, medium ~45-55%, hard ~30% (the Tax
  Office and the Swarm win most); won fights mostly end at full health in 6-9 rounds.
  `SPEC` easy 45♥ lead Lv2, medium 50♥ Lv2 + one Lv1, hard 60♥ Lv2 + one Lv1, all Normal
  CPU. **Every day's content changed** (past days too).
- `pnpm upgrades` checks 30 days build the same twice, have the right shape, and that a
  built fight deals only the day's units with the picks held.

**Until 1.30.0** (1.11.0 to 1.29.x) a challenge was one round on the normal board: the day's
units free to place at set levels, a gold budget for levels, slots and the day's upgrades,
and a fixed enemy row whose levels the generator nudged until the share of random answers
that won landed in a band (easy 40-60%, medium 15-30%, hard 3-10%). Game had a `challenge`
mode for it (free cards that only ever placed, its own gold bar, the upgrade strip, a result
card, `ChallengeOutcome`); all of that is gone, and Game's only daily path is the Gauntlet's.

### Evasion is for attacks aimed at it (1.11.4, 2026-11-04)
A player: Skirmishers weren't blocking the first attack. Any `strike` spent
the dodge, so an Impale or Overflow for 1 on a Skirmisher waiting behind the
front used it, and the first real blow then landed in full: in ~16% of
Skirmisher rounds (Normal vs Normal) a side hit far smaller than a blow that
landed later had taken it. Now only main blows (`isMain`: no tag, first
strike, charge, executioner) are dodged and count; side hits land and don't
spend it. Reflected blows work the same, bar the separate first-Retaliate
dodge. Sim (16000, `--aug=random`): Skirmisher holders 57.9% → 59.4%, within
noise. `PROTOCOL` 19. A balance change like this can change a day's challenge.

### Hard learns from real matches (1.11.4, 2026-11-04)
The user asked for logging so the CPU can learn and adapt over time. The free
Firebase plan runs no server code, so **learning is a step in the release**:
```
pnpm learn         # telemetry → src/game/learned.json
pnpm run release   # the next build plays with it
```
- **Logging** (`MatchLog.cpu`, `.config`): `cpu/<n>`, the CPU's side of a
  round (`AiTrace`, filled in by `aiCommit`/`aiTakeAugment` through their
  `trace` option): cards dealt, picks, rerolls, upgrade cards, and for Hard
  the row it expected (`pred`) and how it scored its own (`est`). `cfg`, the
  match's rules, which telemetry never had. New paths rather than new fields,
  so a build ahead of the rules loses only those writes. CPU matches only.
- **`pnpm learn`** (scripts/learn.ts) reads telemetry, never writes to the
  database and never prunes it. It keeps counts in `learned.json`, so they
  outlive the three-week retention; a day is read once (`through`), only once
  finished, and everything fades with a 30-day half-life so an old balance
  patch stops counting. It prints how many units `pred` got right, the number
  to watch. First run: 188 finished matches over 21 days.
- **What Hard does with it** (`HARD_TUNING.learn`): it predicts you with
  `humanCommit`, not Normal's logic. Real players fill the row first, then
  merge: 99% of round-1 picks place, 91% of round 2's, and from round 6 ~90%
  merge. With a slot free they merge 31% of picks (`roomMerges`/`roomPicks`).
  **Fixed in 1.11.5:** 1.11.4 read the overall 83% merge share as "players
  merge even with slots free" and merged too early; an aggregate hid the
  phase. Check a rate by round before building on it. `learnedEdge` nudges
  each upgrade's prior by how it did in real matches, up to ±8 points, shrunk
  until an upgrade has ~20 matches behind it. **Off since 1.11.5**
  (`HARD_TUNING.edge` 0; the sim's `--hard-enemy=edge:1` turns it on): holder
  rates flatter whatever strong players prefer, and it tested worse.
- **Not proven to help.** 1.11.5's model, against `pnpm sim --player=human`
  (a bot playing `humanCommit`) and head to head with `learn` off:
  no learned data 98.1%; prediction alone 97.1%, 49.1% head to head (1000
  each); with the nudge 96.0%, 47.8% (1800). The bot merges within a few
  points of real players by round but loses 97% (real players beat Hard), so
  the sim can't settle the prediction: judge it by real win rates and
  `pnpm learn`'s prediction line. If those don't show a gain, set `learn` 0.

### iOS animation audit (1.11.6, 2026-11-05)
A player: not all animations work on an iPhone 15, iOS 18.7. An audit of every
keyframe against the root rules found 1.11.3's claim rays and sparks using the
very pattern ResultBackdrop's comment warns about (a masked conic gradient,
keyframes reading custom properties), now a canvas (`ClaimBurst`). Moved to
transform/opacity: `hp-flash`, `hp-pulse`, `syn-glow` (filter), `ice-glint`
(left). `banner-shine` (background-position on clipped text) is gone, as the
title's was. Left as they are: `box-shadow` pulses (breathe, upgrade-soon,
frost-shimmer, rematch-glow, defeat-pulse, btn-pulse, mvp-glow, codex-flash),
which paint rather than fail, and `gold-shine` on the victory title. Not run
in WebKit: Playwright isn't installed here. That phone's earlier screenshot
drew the reduced-motion title, so iOS Reduce Motion may explain the rest.

### Quality pass (2026-11-12): Game.tsx split, nothing drawn unseen
**Where Game's pieces live** (Game.tsx went from ~3,300 lines to ~2,400;
the moves were mechanical): `ui/game/frames.ts` (pure: pacing constants,
`buildFrames`, `applyEvent(s)`), `ui/game/playback.ts` (`playBattle`: the
beats, side hits, Beacon relays; Game passes a `PlaybackStage` and keeps the
round's end, `finish`), `ui/game/dropRules.ts` (pure: what a drop or click
would do, targets, badges, the slot label, the hint line, `Grab`),
`ui/game/useOnlineRoom.ts` (presence, the commit watcher, the opponent
leaving, rematch), `ui/game/boardView.ts` (`useBoardLoop`, `useBoardZoom`:
the render loop and the battle-view FLIP), `ui/game/SynergyMeter.tsx`,
`ui/game/useTimeouts.ts` (one-off timers cleared on unmount: use it, not a
bare `setTimeout`, for anything that fires after a gesture or a beat).

**Canvases stop when nobody can see them.** Every `.overlay` dims what's
under it and blurs it with a backdrop-filter, so a canvas drawing beneath it
also makes the browser redo the blur each frame. `overlayOpen()`
(`ui/overlayOpen.ts`, a DOM query; `overlay--peek` doesn't count) is what the
loops ask: the board isn't redrawn under one while still (30 fps while a
battle plays behind ☰); the title duel's clock stands still under one and
while its lineup is `display: none` (under 700px tall, where it used to run
anyway), and it's capped at 60 fps; the result backdrop is capped at 60 and
pauses under the feedback and progress panels, with its gradients built once
per size and its embers pre-rendered sprites (a `shadowBlur` per ember per
frame before). **Unit portraits share one loop** (`UnitPortrait.tsx`): drawn
only while in view (IntersectionObserver) and not under an overlay they
aren't inside, idle at 30 fps. Each used to run its own rAF at the display
rate: the Codex open was 28 × 60-120 draws a second, now ~450.

**Pacing:** a settle beat after an exchange where nobody fell is
`SETTLE_STILL_MS` (180, was the full 520): nothing steps up in it. Median
round at 1× 20.2 s → 18.0 s (`scripts/pacing.ts`, Normal vs Normal, base
beat durations; run it with the esbuild line at its top, before and after
any pacing change). Ability beats are now the biggest share after clashes.

**Bugs fixed:** undo after freezing a card then placing a unit unfroze the
card (the memoised move handlers' undo snapshot closed over old state; it's
read through `snapshotRef` now); round-end gains (Veteran, Fortify) flashed
where units stood in the battle layout, far off on a phone (they flash
after `BOARD_ZOOM_MS`, on the live board); stray timers (the lost row's
staggered bursts, the bar blast, the death sound) fired after leaving.

### Sound (game/sound.ts)
Effects are synthesized, no audio files (`?sounds` on the dev server plays every one). The
master chain is a compressor plus a short generated room reverb, and combat
sounds vary ±4% in pitch per play; death is a cartoon \"poof\" and round won
two bells (chosen 2026-10-13).  — oscillators and one noise buffer, like
knock-hockey's. Call sites name the *event* (`sfx("death")`), never the
waveform, so the palette can be retuned or swapped for samples without touching
playback. Unlocked from the first real click (Play, or turning sound on), since
browsers won't start audio otherwise; stored in `duel-deck:settings` and
toggled in two places — the title screen and ☰, since a battle is exactly when
you want to silence it and the title is a whole match away.

One rule worth keeping: **one sound per beat, not per event.** Both fronts
swing at once, so playing a clang per `attack` gives four overlapping hits that
read as noise rather than as a big blow. The clash picks a single sound from
the loudest damage in the beat (`BIG_HIT` switches it to the heavier one), and
death is delayed ~90ms so the fall reads as the consequence of the impact.
Knighting deliberately overrides the merge sound that triggers it.

**Music** (`game/music.ts`, added in 1.7.0) is the exception to "no audio
files": two recorded loops in `src/assets/music`, `plan.mp3` (pick, augment
and waiting; "Fun indie game type jazz" by idoberg) and `battle.mp3` (battle,
replays too; a chiptune by tatamusic), chosen by the user from their
downloads. Game.tsx calls `setMusic(track)` on every phase change, `null` on
the result screen, and App sets `null` on the title. A change crossfades over
`FADE` (1.2s, linear, so the two never sum above full); each phase starts its
track from the top. Neither track loops sample-exactly, so each pass overlaps
the next by `SEAM` (1.5s) with a crossfade, scheduled on the AudioContext
clock `LOOKAHEAD` ahead. Both are decoded once into AudioBuffers (~50 MB of
PCM in memory together); the other track is decoded in the background so the
first switch is instant.

Levels: both files were re-encoded with ffmpeg to 96 kbps stereo and levelled
to the same loudness, about -20.4 LUFS (the jazz track was -16.5, the chiptune
-10.7; plain gain, `volume=-3.5dB` and `-9.3dB`, so their dynamics are
untouched); the chiptune's 2.5s of trailing silence was cut (`-t 78.97`).
Re-encode any replacement the same way, then `MUSIC_VOLUME` (0.3) is the only
knob and sets music against the effects. Music goes straight to the output, not
through the effects' compressor and reverb, so a big clash doesn't pump it.
It plays only when Sound *and* Music are on and the page is visible (a hidden
tab or backgrounded install stops it rather than playing silently). Music
on/off is `Settings.music`, a 🎵 button beside Sound in the title dock and a
switch under Sound in ☰. The service worker precaches `**/*.mp3` (vite.config.ts;
~2.4 MB together, under Workbox's 2 MB per-file limit), so music works offline.

**Menu music** (added 2026-10-23): `menu.mp3` ("Game Music Loop 9" by
xtremefreddy, from the user's downloads), the `"menu"` track. App sets it on
every screen outside a match (it used to set `null` there); Game takes over
per phase. Encoded the same way: 96 kbps stereo, `volume=-1.9dB` to -20.4 LUFS
(it was -18.0), its 1.4 s of trailing silence cut (`-t 57.81`). `NEXT` says
which track to pre-decode (menu → plan → battle → plan), and the menu's buffer
is dropped when it fades out, so a match doesn't hold three decoded tracks. Since
the title now has music, App unlocks audio on the first tap or key anywhere
(once, while Sound is on); before, the first unlock was Play.

**Dev server gotcha:** Vite re-runs `music.ts` on a hot update without
reloading the page, and the old copy kept playing (and restarted the menu
track on the next tap, as it was still subscribed to sound changes), so the
menu music carried on into a match when running locally. `hot.dispose` never
fires for it (Vite calls it on the accepting module, App or Game), so each copy
registers a stop on `globalThis.__duelDeckMusic` and the next copy calls it as
it loads and takes over `wanted`. Switching tracks also fades every track in
`live`, not just `playing`. Checked by recording every AudioBufferSourceNode
start/stop across a module swap: one track sounding at a time. Builds don't
have `import.meta.hot`, so players never had this.

### Tutorial (ui/Tutorial.tsx)
A guided first match against Easy, offered first on the title screen until
it's finished or skipped (`duel-deck:tutorial-done`), and always from the
Tutorial link. A coach card walks through 12 steps; each either waits for the
player to do the thing (place, take a second card, Battle, merge, take the
round-3 upgrade) or has Next, and outlines what it's about (`tut-spot`). Steps
that are only read move on by themselves once the round does (`playedOn`), so
ignoring Next never strands it; `waitFor` only gates a step's first
appearance (the upgrade step used to vanish once the upgrade closed). The
first two offers are set (`TUTORIAL_OFFERS` in Game.tsx: Strikers and Guards
twice) so a merge is always on offer. A tutorial match is never saved (it
mustn't replace a real one, and it doesn't clear one either) and never logged
(`MatchLog.none()`: set offers would skew the data). The card sits at the top
while picking, since the cards are at the bottom, and at the bottom during
battles and upgrades.
### Save and resume
The match is saved to `localStorage` (`duel-deck:match`) at the start of every
pick phase — never mid-battle — so a reload lands back at the start of the
current round's picks. Unit ids come from a module counter that restarts at 0
per page load, so restoring a save calls `reserveUnitIds` to move it past the
restored ids; without that, new units would alias restored ones (ids key drags,
playback and augment grants).

### Balance simulation
`pnpm sim [matches] [--draw=…] [--cap=…] [--player=…] [--enemy=…] [--tune-enemy=level,conc]` (`scripts/sim.ts`) plays AI-vs-AI
matches headlessly through the real engine and reports match length, draw rate
and damage by round, and per-augment holder win rate. It's how the merge
question was settled: merging first beats placing ~59% of the time, because one
concentrated front unit wastes less damage to overkill.

### Draws (settled: no tiebreak rule)
A round where both rows die in the same tick deals no damage. After the
abilities/rescale pass this is 3.9% of rounds overall (`pnpm sim 5000`,
Normal vs Normal): 21% of round 1, 9% of round 2, then 2-4% from round 3 on.
Early-round draws are accepted as fine, so the `--draw=more-damage|both` rules
in the sim are not used in the game. Revisit only if late-round draws climb.

### Gold everywhere (2026-12-03, the user's call; `PROTOCOL` 25)
Every match is a gold match: `newBoard` forces `economy`, the title's switch
is gone (an old `Settings.economy` is ignored), and the tutorial teaches gold
(round 1's 4🪙 buys its two cards). The pick-2 code stays only for a match
saved before this. Rules (`ECON`, all checked by `pnpm upgrades`):
- **Level up with gold** (replaced Train): tap a placed unit, +1 level as a
  merge of its own type would give (`levelUp`), **past the cap too**, for
  `levelCost` = 3 + its level. A card's merge (2🪙) stays the cheap way to
  grow below the cap (the user: merging cheaper, gold to pass the cap).
- **Slots are bought, not earned:** start 4, up to `maxSlots` 8, `slotCost`
  3, 5, 7, 9. Earned slots (a maxed unit opening one) apply only to an old
  pick-2 save. `holdCap` 30 → 40.
- **Income has no limit:** `incomeCost` 5, 8, 12, 17, 23 … (each step one
  more than the last).
- **No Drill** in a gold match (unspent gold stays gold).
- **CPU:** income twice (by round 6, then 10), a slot whenever its row is full
  and it can pay, and up to 3 gold levels a round on fighters at the cap (or
  once the row is maxed). Sim (gold, 400): Hard beats Normal 76%; Normal vs
  Normal median 21 rounds, row's top level median 8, max 18.
- Checks and the sim build every board as gold: `pnpm upgrades`' `setup`
  gives each side 5 slots (the size its checks were written for), the sim is
  always gold (`--eco` kept as a no-op), netcheck too.
- **No limit on held gold** (2026-12-03): `holdCap` is gone (interest still
  stops at +2). **Winning a round pays `winGold` 2** with the next round's
  income: `settleRound` sets `econ.winBonus` (0 on a loss or draw) and
  `earnRound` pays and clears it; it runs on both devices for both sides, and
  the opponent's purse arrives in its commit anyway. Sim: median match 21 →
  19 rounds, longest 61 → 50. `PROTOCOL` 26.
- **How gold works, in the game:** a Gold section in How to play (earning,
  spending, levels; numbers read from `ECON`), and tapping the gold in the bar
  opens `GoldPanel`: next round's earnings piece by piece (with the win
  bonus), interest and how far to the next +1, and every price as it stands.
- **Bug found while testing:** Game's `useRef(saved?.player ?? chAug())`
  re-ran `chAug()` every render, resetting the challenge's purse, so gold came
  back after every purchase. The start states are built once with `useState`.

### Gold economy (game/economy.ts; a match setting, 1.12.0)
`MatchRules.economy`, off by default, a toggle in the CPU match sheet only
(`duelRules` strips it for a hosted room, whose rules refuse unknown fields).
Each side's `Econ` (gold, slots, income upgrades, card tier) lives on its
`AugmentState`, so it saves with the match. `picksLeft` means the cards the
gold can still buy, so the pick code is unchanged: `placeFromOffer` charges
`cardPrice`, and level-2 cards add one more merge. `earnRound` runs for both
sides in `startRound`, and `startAug` gives round 1's gold. `refreshForRound`
takes the row's capacity from `Econ.slots`, so locked slots draw and refuse
drops as usual. `buy` and `sellUnit` go on the undo stack (`UndoEntry.econ`).
The CPU plays `aiEconomyCommit`: income by round 6, a slot when the row is
full, Hard keeps 6 gold and buys extra cards Normal's way before its search.
It doesn't buy level-2 cards or sell. Level-3 cards were cut: they lost
however they were priced. **Not done:** tuning Hard, the remove-a-unit upgrade.
`cfg.eco` marks these matches in telemetry; deploy the rules first.

**Online** (2026-11-30, feedback `2026-11-26-k8nunpt4`; `PROTOCOL` 20): the
toggle shows in the host sheet too, and `rules.economy` goes in the room
(database rules: `rules/economy`, a fixed boolean). The purse already rode in
the commit's `aug`, but `unpackCommit` rebuilt the opponent's state field by
field and dropped `econ`, so a bought fifth slot sized their row as 4 on the
other device and the rounds desynced; it carries `econ` now. Each device
still runs `earnRound` for the opponent at round start, harmlessly: their
commit replaces it before the round is built. `pnpm netcheck` plays every
other match with gold (purses earned, spent, slots bought) and found that
bug; it now writes its own row with `writeLane`, as the app's board already
has room for a bought slot.

**Late-game sinks** (2026-12-02, feedback `2026-11-23-82xfbwxi`, "more things
to do with extra money"; the user picked all four; `PROTOCOL` 21): by round
~10 a gold player had bought the slot, both incomes and Lv2 cards, the row was
maxed, and gold sat at the 30 cap. Prices in `ECON`:
- **Train** (4🪙, tap a placed unit): +1⚔ +2♥ for good, as often as gold
  allows. A grant with id `train` (`trainUnit` in augments.ts), so it travels
  online on the unit; badge 🏋️, "Training" in the unit card. Undoable.
- **Upgrade** (12🪙, once a round, `econ.upgradeAt`): an extra choice at the
  round's rarity. Paid when a card is taken (`boughtUpgrade` in Game), so
  "Cancel · keep your gold" (`AugmentPanel.onCancel`) or a reload costs
  nothing; it clears the undo stack, gives the CPU nothing, and keeps the
  round's spent rerolls.
- **Ban** (8🪙, up to 2 a match, `econ.bans`, `BanPanel`): a unit type
  **you** are never dealt again, so the types you want come up more often
  (`offerWeight` gives a type in the side's own `econ.bans` 0). Changed
  2026-12-02 at the user's call: in 1.14.0 a ban hit the opponent's offers
  (`syncBans` and `AugmentState.banned`, both gone). Each device rolls its
  own offers, so nothing crosses the wire for it; `PROTOCOL` 24 only so a
  1.14.0 device can't apply this side's bans to its own offers. The panel
  marks types already on your row ("On your row": banning one stops its
  merges). A 🚫 chip in the gold bar per ban. In your colours (1.14.2): blue
  portraits, chips, hover and top edge; it was the enemy's red.
- **Heal** (3🪙, up to 2 a round): `healAmount` = 2.5% of the starting health
  (at least 5), never past the start (`buyHeal`). Undoable (the board holds the
  pool). **Online the pool travels:** a gold commit carries `econ.pool`, the
  sender's own HP at Battle, and the receiver adopts it, because heals (capped
  at the start) and Bloodpact's cost (floored at 1) don't commute and a bought
  upgrade can come after a heal; netcheck caught that ordering desync.
- The gold bar's shop scrolls sideways (`.econ-bar__shop`, faded right edge)
  rather than wrapping, and the bar is capped at the screen width (it had
  pushed the gold count off the left edge).
- **CPU** (`aiEconomyCommit`/`aiSpendRest`, Normal and Hard): heals below 40%
  health; with a maxed row buys only one card; then an upgrade, and up to 3
  trainings of its strongest fighters once its row is maxed, all above its
  keep (Hard 6). Easy buys none. **It doesn't ban:** banning its weakest
  unused types (self-bans) took its sinks from 57.0% to 49.8% against the same
  CPU without sinks (6000 each), so the gold is better as training.
- **Sim:** `pnpm sim N --eco [--no-sinks=player|enemy|both]` plays gold
  matches through `aiEconomyCommit`. Normal vs Normal, 6000 each: with sinks
  vs without 57.6% / 42.4%; median match 20 rounds either way (longest 68 with
  them, 51 without).

### Economy prototype (`pnpm economy`, scripts/economy.ts)
The review (2026-11-05, 207 real matches): the row is full by round 4, ~90% of
picks merge from round 6, and both sides gain 2 levels a round, so nothing
trades off. The user chose gold, saving, bought slots, selling, better cards,
and an upgrade that takes a unit type out of the match. `pnpm economy` plays
14 spending habits in a round-robin through the real engine, with no game
change; bots share one way of choosing cards, so gaps come from spending.
No bot plays like a person, and win rates depend on the field.
- First draft (income 4, unit 2, interest +1 per 5 up to 3, 3 slots at 4/6,
  income 6/10, tiers 6/12 at the same card price): tier-2 cards won 92%, every
  saver beat plain spending, staying at 3 slots beat buying them, income lost.
- Then 60 random rule sets (30 a pair; top 3 re-run at 150), and the user chose
  a 4-slot start: a 3-slot start scored worse, with better cards dominating.
- Then fairer habits (ban later, or a type you don't hold; sell more freely)
  and rule variations. The script's defaults: start 4 slots, 5th for 2;
  interest +1 per 6 held, up to 2; income 5/8; better cards 10, then 8, each
  tier +1 a card; selling pays 2 + a gold per 2 levels.
- At 300 a pair: income1 66%, income2 62%, staying at 4 slots 60%, tier2 59%,
  lateSlots 56%, save15 55%, spend 53%, reroll 53%, banCounter 51%, sell 49%,
  save10 48%, ban 43%, save5 40%, tier3 35%, tier3late 30%. Median 18 rounds
  (18 under today's rules with the same bot); the round-6 leader lost 45%.
- Standing problems: buying income once tops the table, and level-3 cards lose
  however they're priced, so cut them unless a better idea turns up. A full-row
  bonus (+1 gold) measured about as balanced but cut comebacks to 40%, also
  paid a 4-unit row, and is a rule nobody asked for, so it's off (`fullBonus`).
  A 20-gold holding cap ruined saving 15 (6%).
- A ban costs that upgrade choice, and timing decides it: the opponent's top
  type wins 43% at round 3; the best type they hold and you don't, at round 9,
  51%. Hold the upgrade back for a counter rather than taking it early.

## Deferred (not v1)

- Ranged units, multi-lane boards, economy/currency, scaling/rarity tiers.
- A turn timer (online currently waits indefinitely, which was a deliberate
  call — see "Online duel").
- Board-synergy-aware AI (picks that build toward an augment it holds).

## Open questions

- **Augment balance.** After the balance pass every augment's holder win rate
  sat at 46-56% under `pnpm sim 60000 --aug=random` (was 41-95%). Since the
  abilities pass it has drifted to 44-57% across 41 augments: Bloodpact top at
  57% (accepted — the 80 HP cost is 40% of the pool), Legion/Champion 56%;
  Precision strikes, First strike, Field medic, Scout, Lifesteal and Steady
  footing bottom at 44%. Four were then buffed (Steady footing +1⚔/+2♥,
  Precision strikes +2⚔/+1♥, Lifesteal 100%, Field medic 14 HP) but the sim
  can't confirm the unit-specific ones: the AI never builds toward its
  augments, so even +10/+10 Steady footing only reached 47%. Field medic barely
  responds to heal size (8→26 HP moved it 44→46%). Re-measure once the AI
  picks units to suit its augments, or judge these in playtesting. Always
  balance with `--aug=random`: the default score-based picking leaves weak
  augments nearly unsampled. Tank augments (Iron will, Shield wall, Tank wall)
  and Scout read low partly because of the AI, which always fronts its highest-
  ATK units and only rerolls when stuck — a human may get more from them.

### Deploy and updates
Live at https://duel-deck-game.web.app (Firebase project `roguelike-games`;
see the root CLAUDE.md). `pnpm run release` builds and deploys. The service
worker is in `prompt` mode: a new deploy downloads in the background and
`ui/UpdatePrompt.tsx` shows an Update toast (checked on launch, on returning to
the foreground and hourly), so a build never swaps mid-battle and iOS installs
that are never fully closed still update.

**Preview first, notes held back (the user's rule, 2026-11-12):**
- Try changes on a phone with `pnpm run phone`: the preview channel at
  https://duel-deck-game--phone-dacn0ter.web.app. Deploy live (`pnpm run
  release`) only when the user asks.
- A preview build knows it's one (`src/channel.ts`: `IS_PREVIEW`, any host
  with "--"): the title shows "🧪 Preview build", telemetry is off, and
  feedback records its version as "x.y.z-preview". It shares the live
  database: accounts, XP, online rooms and feedback are real.
- Player-facing notes for work in progress go in the **draft** at the top of
  `PATCH_NOTES` (`ui/PatchNotes.tsx`), not a new release: live players never
  see a draft, previews and dev show it as "Coming next". Don't bump
  `version` per change either. Only when the user says the changes are done:
  turn the draft into a release (version, date, drop `draft`), bump
  package.json to match, and start a new empty draft. "What's new" is dotted
  until opened on this device (`duel-deck:notes-seen`, released notes only).
- Google sign-in on the preview needs its domain in Firebase Authentication's
  authorized domains (email sign-in works regardless). The build writes `/version.json` (version + deploy time; no-cache,
never precached). The ☰ menu's About section (`ui/MenuPanel.tsx`) shows this
build's version and deploy time beside the latest deploy's, and offers Check
for updates / Update now. Update state is shared via `src/pwa.ts`.
`duel-deck-hosting` in `.claude/launch.json` serves `dist` through the Hosting
emulator (port 5176) to test the service worker and headers locally.

### Battle view (1.7.2): the board takes the screen during a battle
`.app--battle` on `.app` while `phase === "battle"` hides the round summary,
pick row, offer row (where the battle log was) and hint; on wide screens the
grid drops to one centred column (header, HP bars, board, HUD), and the header
goes compact (one row, no title). In `board/render.ts`, `setBattleView` (set by
Game as it renders, and by `draw` from `RenderState.battle`) raises the lane cap
(`MAX_LANE_W_BATTLE` 560) and the unit cap (`UNIT_MAX_H_BATTLE` 96), so units
really grow; picking keeps 320 / 52, so the "maximum drawn size" rule below
still holds wherever the board shares the screen. Measured: 360×640 board 306 →
498px tall; 1024×768 352×558 → 640×584 (rows are height-bound there). This
deliberately trades the old "board never resizes between phases" rule for a
bigger fight: the board grows at Battle and shrinks back for picks. The battle
log is hidden for now (its ☰ switch removed; the setting and feed code stay).

**Animated (1.7.4).** A FLIP animation on `.app__stage` (Game.tsx): when
`phase === "battle"` flips, a layout effect compares the board's box before
(`stageRect`, refreshed on resize) and after, and animates it from the old box
with `translate` + a uniform `scale` (old height / new height, from its top
centre, so units don't stretch) back to none, 460 ms, via Web Animations. Any
board animation still running is cancelled before measuring, or its transform
skews the box. The rows collapse instantly; `render.ts` still eases the lane
and unit caps (`battleT`, `BATTLE_VIEW_MS` 420), which is what widens the
board on desktop, where the stage's height barely changes and the FLIP is
mostly a slide to the centre column. `.app__controls` slides back in
(`controls-in`) when picking starts. Reduced motion: a 220 ms fade instead.
1.7.3 animated the rows' max-height instead; it didn't show for the user, so
it was replaced. A hidden browser pane runs no frames, so the animations were
checked by reading `getAnimations()` keyframes: 360×640 scale 0.62 in / 1.62
out; 1024×768 translate(−72, 38) in / (72, −38) out.

**Slower (2026-10-23):** `BOARD_ZOOM_MS` 700 (was 460; the user found it
rushed), with `BATTLE_VIEW_MS` and `controls-in` matched to it so the board,
its units and the controls move as one.

**iOS Safari pass (same day),** following the root CLAUDE.md's animation rules,
which every new animation here must follow:
- the FLIP feature-checks `animate`/`getAnimations` and sets
  `transform-origin` on the element, not in the keyframes;
- overlays: `-webkit-backdrop-filter` added everywhere (Safari before 18 ignored
  the blur), and `ov-fade` no longer animates the blur, only opacity;
- the title's rise-in uses `backwards`, so it doesn't pin the buttons'
  pressed transform;
- audio unlocks on `touchend`/`click` as well as `pointerdown` (iOS doesn't
  count a finger's pointerdown), and `unlockSound` resumes any state but
  `"running"` (iOS's `"interrupted"`).
The canvas code (board, fx, characters, the title duel) already avoided
`ctx.filter` and runs on frame time.

### Small screens (checked at 320×568, 360×640, 375×812)
Every screen is meant to work on a 320×568 phone without anything important
off screen. What that took, screen by screen:
- **Home** (`ui/Title.tsx`): see "Home and new-match sheet". Fits 360×640 with no scroll; the picture
  gives way first, then `.home__column` scrolls (the page never does).
- **In a match** (phones, under 45rem): the header is one row — ☰, round and
  phase (ellipsised), and the upgrade countdown as a pill ("⬆ in 2"); the
  "Duel Deck" heading is hidden, since its line is worth more as board. Gaps
  drop to 0.25rem below 740px tall. At 360×640 the board went from 255px to
  300px tall. Under 23.75rem (380px) wide, Undo is just ↶ so the four HUD
  buttons fit.
- **Upgrade choice:** on phones the overlay is `position: fixed` over the
  whole screen and scrolls (`overlay--augment`), instead of filling the
  board's box, which at 320×568 is 234px tall and pushed the heading and View
  board off the top. Card tags wrap under the name; Take sticks to the bottom.
- **☰ menu:** a 2×2 tile grid, three switches (Sound, Music, Battle log; their
  subtitles hidden under 600px tall), one line for this match's
  settings, the exits side by side (online: one "Leave duel"), and About
  folded into a `<details>` that opens itself when an update is waiting.
  Fits 320×568.
- **Result screen:** `.result-footer` (rematch block, actions, feedback link)
  is `position: sticky; bottom: 0`, so the actions never sit a screen away;
  under 520px the stats are two columns of short horizontal tiles and the
  long labels shorten (`hud__long`: "↻ Replay", "Accept").
- Lobby, Codex, Help, What's new and Feedback already fit; the tutorial card's
  text shrinks below 600px tall.

### Layout

> **Rule: units have a maximum drawn size.** A unit's contents (character,
> name, stats, badges, HP bar) are never taller than `UNIT_MAX_H` (52 CSS px,
> in `board/render.ts`), however big the screen and its rows get. Slots may
> grow; what's drawn in them may not.
> - Draw anything that belongs to a unit inside `drawUnit`'s scaled block, or
>   size it with `contentScale(h)` (the drag preview, the empty-slot number
>   and the slot labels like + ADD / MERGE do). Never size unit art or text
>   straight off `rowH`/`h` outside it. The same cap covers row text: slot
>   labels and battle effects (`cellCenter`'s `size`, which every fx scales by).
> - Don't raise `UNIT_MAX_H` or `CHAR_SIZE` without checking a tablet
>   (768×1024, rowH ~84) and a wide desktop as well as a phone.
> - The same goes for unit portraits in the DOM (offer cards, info cards, the
>   result screen): give them a fixed or `min()`-capped size, never one that
>   scales with the viewport.
>
> Why: everything used to scale with the row height, so big screens showed
> giant characters and 37px stat text.

The app is exactly one screen (`height: 100dvh`, no page scroll): the board's
stage is `flex: 1` and takes whatever height the chrome leaves, and the canvas
reads its client size each frame. The rows that come and go between phases (round
log, pick label, hint, offer cards) always reserve their space, so the board
keeps one size from picks through battle. Pinch and double-tap zoom are off
(viewport meta, `touch-action: manipulation`, and iOS gesture events blocked in
`main.tsx`, since Safari ignores `user-scalable=no`).

Phones (≤480px, `COMPACT_QUERY` in App.tsx matches App.css) get a one-row HUD
(Commit, speed, Undo, ⬆ upgrades), five offer cards across with smaller
portraits, and a board sized so the pick phase fits a 375×667 screen without
scrolling. Units, rules, sound, AI difficulty, Main menu and New match (with a
confirm) live in the ☰ menu.

**The board's size is set by leftover *height*, never by width.** `layout()`
takes `laneW = min(canvasWidth, MAX_LANE_W 320, rowH * MAX_LANE_ASPECT 8)`, and
on one lane the 320px cap almost always wins — so a wider window adds nothing
and the only lever is `rowH`, which is `canvasHeight / (depth * 2)`. Anything
that frees vertical space makes the board bigger; anything else does not.

That gives exactly two layouts, and they are complementary — there is no band
with full-size chrome in a single column, which was the worst of both:

- **Under 45rem (720px): one column, compact chrome.** The phone treatment
  (one-row HUD, five small offer cards, smaller portraits) now runs all the way
  up to the two-column breakpoint, not just to 480px. `COMPACT_QUERY` in
  Game.tsx must match this query in App.css.
- **45rem and up (and ≥34rem tall): two columns** — board on the left, HUD,
  pick row, offer cards and hint stacked on the right (`.app__controls`).
  720px is where the controls column can still hold five cards at full portrait
  size (~340px) beside the 320px board; below that the cards are worse off than
  the board gains. Below the breakpoint `.app__controls` is `display: contents`
  so the wrapper vanishes and the column layout is exactly what it always was.

Measured `rowH`: 42 at 500-719px (one column), 61 at 730px, 58 at 1024×768,
71 at 1440×900, 84 at 768×1024. It now rises monotonically with available
space instead of collapsing to 36 in the middle.

Two gotchas the grid cost: `.app`'s flex `align-items: center` has to become
`stretch`, or the stage centres in its track instead of absorbing the `1fr` row
and collapses; and the fixed side panels were positioned for a ~34rem centre
column (`calc(50% - 33rem)`), so against a ~52rem one they need both a wider
offset and a higher breakpoint (88rem) or they sit on top of the board.
