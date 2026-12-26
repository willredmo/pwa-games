# Ricochet Rogue — whole-game plan

Status: 0.1.0 is live (https://ricochet-rogue-game.web.app). Everything in
this plan through 1.0 was built in one pass on 2026-12-25 and released live
as 0.2.0 on 2026-12-26 after a first phone pass (slower balls, Ballz-style
aim, rebalance); the open questions in
§16 were settled by the recommendations (keep damage, 3 acts, offline, keep
the name, music off by default). This document is the plan from 0.1 to 1.0. It replaces `design/PLAN.md` (the first draft,
kept for history). Anything marked **(decide)** is an open choice for the
user; everything else is a proposal to build unless changed.

---

## 1. What the game is

A portrait, one-thumb brick breaker for iPhone, played as a roguelike. You
aim a volley of paper balls from the floor; they ricochet off walls and
numbered paper bricks, and each hit tears 1 off a brick's number. Every stage
is a picture folded from shaped bricks — a crane, a lantern, a rose window —
and you tear it apart in a handful of shots. Between stages you build a
volley and a set of relics that change how every shot plays.

**Pillars**
1. **One satisfying shot.** Aim slowly, then watch 40 balls rip through paper.
   The shot is the reward; everything else feeds it.
2. **Pictures, not grids.** Hand-made stages with curves, gaps and cores that
   reward a clever bank shot. Endless keeps the classic grid.
3. **Builds you can feel.** Every pick visibly changes the next volley
   (more balls, new ball types, new rules), never a hidden +3%.
4. **Phone-sized sessions.** A stage is ~1 minute, a run ~25–30 minutes,
   and you can stop after any shot without losing anything.
5. **Calm paper craft.** Origami look, soft sounds, no timers while aiming.

**Not in scope for 1.0:** online multiplayer, accounts, ads, purchases, a
level editor for players.

---

## 2. Where 0.1.0 stands

| Area | In 0.1.0 |
|---|---|
| Core | Slingshot aim, aim guide (1 bounce + Long Sight), volley in tray order, launcher moves to first landing, 2× speed, Recall, +1 squares, coins |
| Run | Endless floors of 3 fights → shop → boss; 5 shots, 3 hearts; pick 1 of 3 rewards, reroll, skip |
| Endless | 7-wide grid that drops a row each shot, reward every 10 turns, local best |
| Content | 12 designs, 6 projectiles, 9 relics, 4 brick types (normal, armoured, TNT, wall) |
| Tech | Fixed 240 Hz seeded physics, cached paper sprites, synth audio, saves after every shot, PWA, `pnpm calibrate` |

**Known gaps:** runs never end (no final boss), no map choices, bosses only
heal, relics have no rarity, no meta progression, no patch notes, no
tutorial beyond a help sheet, balance only checked by a bot.

---

## 3. The shot (core loop)

Keep what works; tune from phone play.

- **Aim:** touch anywhere, drag back. Guide shows the path to the first
  contact plus one reflection. Cancel by returning near the start.
  - Add: a faint "ghost" of the last shot's angle, and fine-aim (once the drag
    is long, the angle changes at half speed) so precise banks are possible.
- **Fire:** balls leave in tray order, 0.075 s apart (Tempo relic halves it).
- **Resolve:** balls bounce until they return. First ball home sets the next
  launcher position.
  - Auto 2× after 6 s, 4× after 12 s; Recall always available.
  - Hard cap stays: after 14 s balls drift down so a shot always ends.
- **Feel targets (check on a phone):** a 10-ball shot lasts 3–6 s; a 60-ball
  shot under 10 s at auto-speed; 60 fps steady with 200 bricks and 80 balls on
  an iPhone 12; first tap to first ball < 100 ms.
- **Juice to add:** tiny hit-stop (20 ms) on a brick break, paper confetti on
  a picture's last brick, combo counter for breaks in one shot ("×12 torn"),
  a soft camera nudge toward big explosions. All off with Reduce Motion.

---

## 4. Run mode

### 4.1 Shape of a run
A run is **3 acts**, each a **branching map of 7 rows** ending in a boss, then
a **final boss**. About 20 stages in all, ~25–30 minutes.

```
Act I  "The Desk"      paper craft, gentle   →  boss: Paper Crane Matriarch
Act II "The Garden"    curves, rings, water  →  boss: Koi Spirit
Act III "The Temple"   armour, walls, gold   →  boss: Lantern Dragon
Final                  all three, unfolding  →  The Folding (3 phases)
```

### 4.2 The map
- Seven rows of 2–4 nodes, paths between them (like a slay-the-spire map but
  short and vertical, drawn as a folded paper strip).
- **Node types**

| Node | What happens | Share |
|---|---|---|
| Fight | A design for this act, 5 shots | ~45% |
| Elite | Harder design + a modifier, better reward (pick from 3 incl. a rare) | ~12% |
| Shop | Buy balls, relics, upgrades; mend; remove a ball type | 1–2 per act |
| Workshop (rest) | Choose one: mend 1 heart, **or** upgrade a ball type, **or** +1 shot for the act | 1 per act |
| Event | A short paper-note choice (see 4.7) | ~15% |
| Treasure | Free relic, no fight | 1 per act |
| Boss | End of act | fixed |

- You see the whole act map from the start, so routing is a real choice.

### 4.3 Shots, hearts, failure
- 5 shots per stage (Thrift +1). Unused shots pay 3 coins each.
- 3 hearts per run. Out of shots: lose a heart, the stage resets.
- **(decide)** Keep "stage resets" (current) or switch to **"keep the damage,
  lose a heart, get 2 more shots"**, which feels less punishing on a phone.
  Recommendation: keep damage + 2 shots; it removes repeat play of the same
  picture.
- 0 hearts ends the run. Hearts can be mended at Workshop/Shop.

### 4.4 Difficulty curve
- Stage health = base × act curve × node type × design multiplier, split by
  each brick's weight (as now). Elites ×1.4, bosses ×1.6 plus their core.
- Expected volley used for tuning: Act I 10→22 balls, Act II 22→38, Act III
  38→55, plus special balls and relics.
- Target with `pnpm calibrate` (best-of-12 bot): fights 3–4 shots, elites
  4–5, bosses 4–6. A real player needs ~1 more.
- Later: **Creases** (difficulty levels 1–10, unlocked by winning), each adds
  one rule: −1 starting heart, elites more common, bosses heal more, shops
  cost more, fewer +1 squares, etc.

### 4.5 Rewards
- After fights: pick 1 of 3 (balls / relic / ball upgrade), reroll (3, 6, 9…
  coins), or skip (+5 coins).
- After elites: 1 of 3 with at least one uncommon-or-better relic.
- After bosses: 1 of 3 **boss relics** (strong, with a drawback).
- Rarity: common 60%, uncommon 30%, rare 10% (luck relics shift it).

### 4.6 Economy
- Coins from: cleared stage (5 + act), unused shots (3 each), coin pickups (3),
  Salvage, events.
- Spend on: shop items (balls 10–14, relics 15–30 by rarity, upgrades 20),
  mend (12 + 2/act), removing a ball type from the volley (15), rerolls.
- Target: ~2 purchases per shop if you skip nothing.

### 4.7 Events (paper notes)
Short text + 2–3 choices, one screen, no fights. Starting list (12):
- **Gust of wind:** +4 balls, but the next stage has the Wind modifier.
- **Ink spill:** lose 10 coins or take an Ink brick in the next 2 stages.
- **Origami master:** turn 3 Basic into 1 Heavy / 3 Basic into 1 Piercer.
- **Torn page:** remove one relic, gain a random rare.
- **Lucky crane:** mend a heart, or +15 coins.
- **Folding table:** upgrade a random ball type for free.
- **Gambler's fortune:** flip a coin: win a relic or lose a heart.
- **Paper boat race:** fire one shot at a small target picture; prize scales
  with breaks.
- **Scissors:** lose 1 heart, gain the Sharp Edge relic.
- **Glue pot:** your next 3 stages have −1 shot; gain 2 relics.
- **Recycler:** trade any 2 relics for 1 of higher rarity.
- **Empty desk:** nothing happens (+5 coins). Sometimes calm is the event.

### 4.8 Stage modifiers (elites, events, Creases)
Wind (balls curve slightly sideways), Glue (bricks stick a ball for 0.3 s),
Fog (aim guide stops at half length), Fold (the picture mirrors after each
shot), Regrow (bricks heal 1 if not hit), Armoured edges (outer ring is card
stock), Rush (4 shots only, +50% reward).

---

## 5. Stages (designs)

- **Target for 1.0:** 36 fight designs (12 per act), 9 elite designs, 3 act
  bosses, 1 final boss. 0.1.0 has 12.
- **Act I — The Desk:** Lanterns, Crane, Composition, Jellyfish, Paper
  Boats, Pinwheel, Envelope, Fortune Teller (cootie catcher), Kite, Star
  Box, Frog, Fan.
- **Act II — The Garden:** Bloom, Serpent, Geode, Gearworks*, Koi Pond,
  Lily Pads, Bonsai, Butterfly, Snail Shell (spiral), Bamboo, Dragonfly,
  Moon Gate. (*re-home Gearworks to Act III if it reads as mechanical.)
- **Act III — The Temple:** Hive, Fortress, Orbit, Rose Window, Pagoda,
  Torii Gates, Mandala, Bell, Shrine Lamps, Folding Screen, Dragon Scales,
  Labyrinth.
- **Rules for a good design:** a readable picture at a glance; at least one
  "core" worth reaching; gaps or curves that reward a bank shot; nothing
  sealed off completely (walls must leave a path); 40–140 bricks; keep the
  bottom 90 units clear for the launcher.
- **Variety without more art:** mirror (exists), re-colour by act palette,
  swap a few bricks for special types by floor, random rotation of ring
  pieces.
- **Dev tool (0.3):** a stage preview page (`/dev/stages`) that renders every
  design with its health split and runs the calibrate bot on it.

---

## 6. Bricks

| Brick | Rule | From |
|---|---|---|
| Paper (normal) | −1 per hit | 0.1 ✔ |
| Card stock (armoured) | Always −1 per hit (Heavy/Bomb −2) | 0.1 ✔ |
| Firecracker (TNT) | Explodes when torn | 0.1 ✔ |
| Paper clip (wall) | Never breaks | 0.1 ✔ |
| Gold core | Boss/elite heart; often guarded | 0.1 ✔ |
| Folded (regen) | Heals 2 after a shot it wasn't hit | 0.4 |
| Foil (shielded) | One side reflects with no damage (shown as a shiny edge) | 0.4 |
| Ink | While alive, the aim guide is shorter | 0.4 |
| Coin purse | Drops 3 coins when torn | 0.4 |
| Seed packet | Torn: spawns 3 small paper bricks nearby | 0.4 |
| Ghost paper | Solid only every other shot (dashed outline when not) | 0.5 |
| Mirror | Doubles the ball that hits it once per shot | 0.5 |
| Spinner | A ring that rotates a step after each shot | 0.5 |
| Key | Torn: opens a locked chest pickup for a relic | 0.5 |

Every special brick has a distinct shape mark as well as colour (colour-blind
safe), and a one-line tip the first time it appears.

---

## 7. Projectiles

Each ball type has a **base** and one **upgrade** (Workshop, shop, events).

| Ball | Base | Upgraded | From |
|---|---|---|---|
| Basic | 1 dmg | — (more of them is the upgrade) | 0.1 ✔ |
| Heavy | 3 dmg, big, slower | 5 dmg | 0.1 ✔ |
| Splitter | Splits into 3 on first hit | Splits into 5 | 0.1 ✔ |
| Bomb | Burst 4 dmg on first hit | Bursts on first 2 hits | 0.1 ✔ |
| Piercer | Through first 3 bricks | Through 6 | 0.1 ✔ |
| Ember | Burns 2/shot for 3 shots | Burn spreads to a neighbour | 0.1 ✔ |
| Paper Plane | Curves gently toward the nearest brick | Toward the strongest | 0.4 |
| Pin | Very fast, 1 dmg, ignores card stock | Pierces too | 0.4 |
| Boomerang | Returns upward once when it would land | Twice | 0.5 |
| Echo | Copies the ball fired before it | Copies the next two | 0.5 |
| Magnet | Pulls pickups and other balls slightly | Stronger, wider | 0.5 |
| Lantern | Lights bricks it touches: lit bricks take +1 from all | Light lasts 2 shots | 0.6 |

Unlock order: the six from 0.1 start unlocked; the rest come from the
Workshop (meta, §9).

---

## 8. Relics

Target 40 for 1.0 (9 now). Three rarities plus boss relics. Examples:

**Common** — Ricochet Charge ✔, Long Sight ✔, Thrift ✔, Salvage ✔,
Heavy Paper (+1 Heavy each stage start), Wide Mouth (+1 ball per +1 square),
Thick Stock (+2 starting coins per stage), Steady Hand (fine-aim earlier).

**Uncommon** — Sharp Crease ✔, Chain Reaction ✔, First Strike ✔, Magnet ✔,
Tempo ✔, Last Word (the final ball of a volley deals ×5), Corner Pocket
(+3 dmg after hitting a corner), Paper Cut (bricks under 20% tear instantly),
Recycler (a landed ball has 10% chance to fire again).

**Rare** — Origami Heart (+1 max heart), Fold in Half (volley fires twice
at half size), Thousand Cranes (each break has 2% to add a ball for the run),
Golden Ratio (every 8th ball is Heavy), Ink Master (aim guide shows the whole
path).

**Boss (strong + drawback)** — Dragon's Breath (all balls are Ember; −1
shot), Paper Army (+20 Basic; no special-ball rewards), Bonsai (bricks give
double coins; shop prices ×1.5), Crane Wings (balls ignore the floor once;
balls deal −1).

Synergy lines to support: **many balls** (Basic, +1s, Wide Mouth), **big
hits** (Heavy, First Strike, Last Word), **chains** (Bomb, TNT, Chain
Reaction), **burn** (Ember, Lantern), **precision** (Piercer, Long Sight,
Corner Pocket).

---

## 9. Bosses

Bosses get an **intent** shown before each shot (like a card game enemy),
cycling through 3. Core health bar on top.

| Boss | Picture | Intents |
|---|---|---|
| Paper Crane Matriarch (Act I) | Large crane; core in the body | Fold wings (wing bricks become card stock for 1 shot) · Call chicks (3 small cranes appear) · Heal 8% |
| Koi Spirit (Act II) | Two koi circling a pond | Swim (whole picture rotates 30°) · Ripple (outer ring regrows) · Splash (an Ink brick appears) |
| Lantern Dragon (Act III) | Dragon of lanterns across the board | Breathe (row of firecrackers) · Coil (body moves one step) · Glow (core shielded unless 3 lanterns are lit/torn) |
| **The Folding** (final) | Phase 1 crane → phase 2 koi → phase 3 dragon, each unfolding from the last | Mix of all, faster; win screen after phase 3 |

Winning the final boss ends the run with a **victory** screen, score, and
unlocks Crease 1.

---

## 10. Meta progression (between runs)

- **Shards:** earned per act cleared (1/2/3) and per boss (2), more on
  higher Creases. Never lost.
- **Workshop (meta menu):** spend shards to add things to the reward pool,
  not to make runs stronger:
  - unlock ball types (Paper Plane, Pin, Boomerang, Echo, Magnet, Lantern);
  - unlock relic packs (5 relics each);
  - unlock starting **folds** (starting loadouts): Classic (10 Basic),
    Heavy Hand (6 Basic + 2 Heavy), Spray (16 Basic, −1 shot), Fuse (8
    Basic + 1 Bomb + Chain Reaction).
- **Creases 1–10** (difficulty), unlocked one at a time by winning.
- **Album:** every design you've torn, with best shots-to-clear; boss
  trophies; 30 achievements ("Clear a stage in one shot", "Win with no
  special balls"…).
- **Daily fold:** one seeded run per day (same map and rewards for everyone
  on that date), local best. Online leaderboard is a possible later step via
  the repo's Firebase backend **(decide)**.

---

## 11. Endless mode

Keep the classic grid; give it more texture.
- Every 25 turns a **boss row** (a wide gold brick with 5× health).
- From turn 30, special bricks join rows (card stock, firecrackers, folded).
- Every 10 turns pick a reward (as now); every 50 a boss relic.
- **Endless styles** (unlock with shards): Classic, Triangles (half-cell
  shapes), Hex grid, Speed (rows drop every shot *and* every 8 s).
- Stats: best turn, total bricks torn, longest single-shot chain.

---

## 12. Screens and UX

- **Menu:** Continue, New run (choose fold + Crease), Daily, Endless,
  Workshop, Album, Settings.
- **Map screen** (new), **stage**, **reward**, **shop**, **workshop node**,
  **event**, **boss intro** (one-line card), **victory/defeat summary**
  (stats + shards earned).
- **Onboarding:** the first run's first three stages teach: (1) aim and fire
  on a tiny picture, (2) bank shot to a core, (3) +1 squares and rewards.
  Skippable; never repeats.
- **Settings:** sound, default speed (1×/2×), aim sensitivity, left-handed
  tray, reduce motion (also follows iOS), reset progress (with confirm).
- **Accessibility:** numbers always visible and ≥ 7 pt, shape marks on
  special bricks, all buttons ≥ 44 pt, VoiceOver labels on menus.
- **Patch notes:** an in-app "What's new" sheet with a hidden draft entry
  (same system as Duel Deck), so updates are announced only when the user
  says a batch is done.

---

## 13. Audio

- Keep synthesised effects (no files to download). Add: brick-type sounds
  (card thunk, foil ping), combo pitch climb within a shot, boss intent cue.
- Music: a quiet generated koto/marimba loop per act, off by default on first
  launch, toggle in settings. Must follow iOS unlock rules (tap end).

---

## 14. Tech plan

- **State:** add `map` (nodes, edges, position) and `meta` (shards, unlocks,
  Creases, album) to saves, with a `v` field and migrations so 0.1 saves keep
  working (a 0.1 run in progress converts to Act I).
- **Content registry:** designs, bricks, balls, relics, events and bosses as
  data tables with ids; rewards draw from what's unlocked.
- **Engine additions:** per-brick behaviours (hooks: onHit, onBreak,
  afterShot), moving/rotating bricks between shots, boss intent system,
  modifiers as engine options. Keep physics deterministic.
- **Tests:** unit tests for collision and damage queue (vitest); `pnpm
  calibrate` grows a `--run` mode that bots through whole runs to check
  win rate and run length per Crease.
- **Performance budget:** ≤ 4 ms per frame on iPhone 12 for 200 bricks + 80
  balls; spatial grid for brick lookup once designs pass ~150 bricks.
- **Release flow:** `pnpm run phone` for every change, QR shown; live only
  when the user says deploy; patch notes draft until then.

---

## 15. Roadmap

Each version goes to the phone preview first.

| Version | Theme | Done when |
|---|---|---|
| **0.2** Feel | Phone feedback pass: ball speed, aim fine-tune, auto-speed, juice (hit-stop, combo, confetti), first-run tutorial, patch notes sheet | You enjoy 10 minutes on the phone without a complaint list |
| **0.3** Structure | Acts + branching map, Workshop and Treasure nodes, final boss stub, victory screen, save migration, stage preview dev page | A run has a start, middle and end (~25 min) |
| **0.4** Content I | 12 new designs (to 24), 5 new bricks, Paper Plane + Pin, ball upgrades, relic rarities, +10 relics | Every act feels different |
| **0.5** Bosses | Intent system, 3 act bosses + The Folding, boss relics, elites with modifiers | Bosses are the highlight of a run |
| **0.6** Meta | Shards, Workshop menu, starting folds, Creases 1–5, Album | A reason to start another run |
| **0.7** Events & daily | 12 events, daily fold, achievements | Runs surprise you |
| **0.8** Endless 2.0 | Boss rows, special bricks, endless styles, stats | Endless holds up past turn 100 |
| **0.9** Content II & polish | To 36+9 designs, 40 relics, music, settings, accessibility pass, performance pass | Feature-complete |
| **1.0** Launch | Balance from bot runs + your play, bug bash on iPhone (Safari + installed), Creases 6–10 | Ready to share |

---

## 16. Open questions (decide)
1. **Failure rule:** reset the stage (now) or keep damage + 2 extra shots?
   (Recommend keep damage.)
2. **Run length:** 3 acts (~25–30 min) as proposed, or shorter (2 acts)?
3. **Online:** stay fully offline, or add an online daily leaderboard later
   through the repo's Firebase backend?
4. **Name:** keep "Ricochet Rogue", or something paper-themed ("Paper
   Volley", "Fold & Fire", "Crane Breaker")?
5. **Music:** generated ambient loops, or effects only?
