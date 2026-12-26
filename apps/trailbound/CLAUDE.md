# Trailbound

Single-player open-world incremental RPG PWA (not a roguelike). Fully
client-side: no backend, progress in localStorage (`trailbound.save.v2`; the three-land
game's `save.v1` is left alone and not read).

## Scope (v2.0, 2026-12-26)
- **One round island** (`src/world.ts`, 7600 units across, seeded), camp in the middle, no gates.
  A meadow rings the camp; past it the Valley (south-west), Frostpeak (north) and the
  Emberlands (south-east), each to its great boss by the sea. A zone's `tier` (1-7) is its danger: it grows
  with distance and is **equal in every direction**, so any way works and the weak are near home.
  Entering a zone too strong for the hero says "Deadly".
- **Nothing respawns (the user's call).** About 600 creatures, each beaten once, so growth is
  finite: balance assumes a hero who has beaten 60% of all weaker tiers, in all regions.
  The dead are saved by `Enemy.key` (`gone`); bump `LAYOUT` when camps move.
- **Fights don't break off (the user's call).** A creature that fights stays in it however far
  from home and doesn't heal. It gives up when the hero has been over 750 units away for 4 s, is in the camp, or
  is down; it keeps its wounds (saved in `hurt`) and mends slowly only once home and left alone.
- **The hero attacks at full reach**, sleeping creatures too; a dashed ring shows the reach. No hidden wake range.
- To find: 30 chests off the trails (`CHEST_LOOT`), 12 campfires besides the camp's (`FIRES`: walk up to light; heal, travel
  between them when nothing is fighting, get up there), and a map under fog (`seen`).
  The big map washes a zone gold with a tick once all its creatures are beaten; camps are red dots, green when beaten.
- Every kill adds that creature's `grants` for good and gives XP. No gold. A level heals, adds
  `LEVEL_BONUS` health and damage and one skill point. No top level. XP isn't saved: `levelOf`
  works it out from the kill counts, as `statsFrom` does the stats.
- **No stat maximums:** past `soft` in `STATS`, move speed, life steal and range grow slowly
  (`taper`); crit past 100% adds crit damage. Life steal heals at most 5% of health a second (`DRAIN_RATE`): without that, no creature strength was fair. Big numbers go through `short`.
- **Typed gear slots** (the user's call): weapon, body, helmet, boots, gloves, charm (`SLOTS`, opening
  at levels 1 to 18). One piece each, one weapon in hand (`s.weapon`). `swung` counts swings for
  every-Nth-hit traits. An item found for an empty open slot is worn at once.
  Items show a level, 1 to 8 (`itemLevel`, `tier` + 1), with a rank name and colour (`RANKS`).
- Weapon styles: `shoot` (arrow, orb, boomerang), `quake`, `lance`, `arc`, `combo`, `venom`,
  `blast`, `reap`, `sweep`, plus `pace` and `heft`.
- **Dying loses nothing for good.** The hero's spirit stays at a grave where they
  fell: -10% health and damage until they walk back to it, or for 3 minutes
  (`SPIRIT_LOSS`, `SPIRIT_TIME`). The killer gets a red skull (`grudge`); beating it
  adds half its grants again (`revenge`, saved and counted in `statsFrom`). Wake
  at camp or at the nearest lit campfire (`wakeSpot`), protected for 3 s.
- **Skills:** four paths of nine (`PATHS`: Fury, Storm, Guard, Hunt), ranks 1-3, the third with a
  twist. One point a level from level 2; rows open at 4 and 10 points in the path (`rowNeeds`). Points move
  freely when nothing is fighting. A `trade` skill shifts stats by a share (crit, life steal and range by
  points); the rest act on their own. Several feed each other through bleeding, slowed, dizzy and burning.
  Aim: skills multiply damage by about 1.3 at level 10, 1.8 at 25, 2.7 at 45. Sheet: `Skills.tsx`.
- **Minibosses** (`mini`, in `LAIRS`, crowned, gold dots on the minimap) each drop one item;
  bosses drop two. All of `drops` falls at once. `mods` count while worn. Spares break down into `scrap`,
  which is permanent. Newly found gear (`unseen`) puts a count on the bag button
  until the bag is closed. `kept` gear is safe from breaking down. Gear can be changed any time (its sheet pauses the game); travel is blocked for 3 s after a hit.
- Skills show when they are ready: the weapon glows for Ambush and Riposte, with
  an icon overhead; feet effects for Whirlwind and Frost Ring; sparks for Chain
  Bolt; a skull on creatures Executioner will finish; the Ward bubble; embers for Meteor, a halo for Last
  Stand, flames for Frenzy, a red glow for Berserk, a shadow for Shadow Twin. Your own
  areas (meteors) are gold, never red. HUD icons
  show charge, countdown and ready. All come from `skillState` in `sim.ts`.
- Only control is movement: a floating joystick (touch and drag anywhere), or
  WASD/arrows on desktop. The hero auto-attacks the nearest creature in reach
  and skills cast themselves.
- Creatures have telegraphed `specials` (slam, charge, throw, rocks). Leave the
  red area in time and slammers and chargers are exposed: +50% damage taken, and
  a charge into a tree lasts longer. At most 2 windups at once, not counting bosses.
  Bosses and minibosses (`isBig`) are enraged below half health.
- Creatures wander their camp and chase in aggro range (Meadow ones only once hit); a hit wakes the camp.
- Living bosses and minibosses out of view show as pointers on the minimap rim, once their lair has been seen or is near (the three nearest minibosses); an arrow by the hero names the nearest.

## Code
- `data.ts` — every number: stats, creatures, gear, skills. `world.ts` — the island: `zoneAt(x, y)`,
  `inland` (negative in the sea), camps, chests, scenery. `sim.ts` — state, movement, collision, combat, AI.
  Only creatures near the hero are simulated (`s.near`). `newState` once, never on each render.
- `model3d.ts` — small software 3D renderer (ellipsoids, boxes, tapered
  cylinders into a pixel buffer, no WebGL). `heroes.ts` — the five hero looks,
  shared animations and weapon models. A look's `px` is its resolution, `bands`
  its shading steps, `fps`/`turns` how coarsely it animates. The choice is in
  settings (`look`), not in the save. `HeroPicker.tsx` shows them live.
- `WorldMap.tsx` — map and travel sheet. `Bag.tsx` — slots, item grid, detail and comparison, hero look, creatures met. `ui.tsx` — Sheet, Icon, Grants.
- The HUD's left column always shows every stat; touches pass through it.
- Stats screen (`StatRow` in `Game.tsx`): `about` and `now` in `STATS` hold the
  text and the live figure. Keep them true when a formula changes.
- `characters.ts` — creature art and poses (2D shapes). `ground.ts` — terrain drawn into
  cached chunks (kept under ~24 MB for iPhones), sea, fog, island image. `render.ts` — weather, danger areas,
  effects, bars, minimap, big map, joystick. `icons.ts` — stat and skill
  icons shared by canvas and HUD.
- `Game.tsx` — loop, input, HUD, sheets (an open sheet pauses), autosave every
  5 s and on hide. In dev, `window.__tb` is the live state (for testing).
- `pnpm duels` — bots fight one camp of each creature in the real sim: "stand" never dodges, "dodge"
  leaves 85% of danger areas after 0.3 s. `duels.js calibrate <type>` solves `hpMul`/`dmgMul`: a pack costs about half
  the hero's health in 6 s (a third in the Meadow), a miniboss 45% of a dodger's in 22 s, a great boss 50% in 40 s.
  Retune after changing stats, gear or skills.
- Haptics: `navigator.vibrate` only (Android) on hits, dodges, skills.

## Deploy and updates
- Hosting target `trailbound`, site https://trailbound-game.web.app (live since 2026-12-26); phone channel https://trailbound-game--phone-xbyesqtr.web.app.
- `pnpm run phone` → preview channel first; `pnpm run release` → live, only
  when the user asks.
