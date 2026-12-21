# Duel Deck roadmap (2026-12-17)

What to build next, from the December review (6 open feedback reports, 70 simulation
runs, player logs to Dec 9) and the user's call: balance, then all five big
features, then a menu and UI redesign. `CLAUDE.md` says how the game works
today; `PLAN.md` is the finished October plan.

Each release stands alone, goes live only when the user says "deploy", and
updates the patch notes, `CLAUDE.md` and (`pnpm guide`) the game guide.

| # | Release | What | Size | Needs |
|---|---|---|---|---|
| 1 | 1.22.1 | The two bugs, the coin icon | S | live since 2026-12-17 |
| 2 | 1.23.0 | Balance: catch-up gold, upgrades, Trade, the coin icon | M | live since 2026-12-17 |
| 3 | 1.24.0 | New upgrades for the gaps | M | live since 2026-12-17 |
| 4 | 1.25.0 | Pass and play, QR joining | M | live since 2026-12-17 |
| 5 | 1.26.0 | Commanders | M | live since 2026-12-17 |
| 6 | 1.27.0 | Round events | M | live since 2026-12-17 |
| 7 | 1.28.0 | Gauntlet run | L | live since 2026-12-17 |
| 8 | 1.29.0 | Ghost duels | L | live 2026-12-17 |
| 9 | 1.30.0 | Unit art at four detail levels | L | none; before 10 |
| 10 | 2.0.0 | Menu and UI redesign | L | 4-9 |

Why this order: Hard and the economy have to be right before anything is tuned
against them. Commanders and events come before the Gauntlet because its
bosses and rewards are made of them. The unit art comes
just before the redesign, whose bigger cards and unit pages need it. The
redesign is last, as asked, so it's designed around every mode that exists; until then each new mode gets a plain
button on today's menu, not a polished screen that would be thrown away.

---

## 1. Bug fixes (1.22.1)

- [x] **Online rows with a 6th-8th slot arrive whole.** `writeLane` cut the
  opponent's row to the board's old size. `pnpm netcheck` now checks row
  lengths (it cut both rows alike, so it agreed). `PROTOCOL` 30.
- [x] **Hard plays its opening.** It bought nothing in rounds 1-4.
- [x] **Coin icon** (built with step 2) (`obnelw8r`): 🪙 is silver on iPhones, and "⬆Lv2 4🪙🪙" shows
  two. Draw one gold coin (an inline SVG `<Coin/>` for the UI, the same shape
  on the canvas for coin pops) and use it in place of the emoji. Plain-text
  places (tooltips, patch notes) say "gold".

**Done when:** `pnpm quick` passes, a duel past slot 6 agrees on two phones, and
the user has played the new Hard. If Hard is now too tough, tune
`HARD_OPENING` before touching balance.

## 2. Balance (1.23.0): live

What was built, and why it differs from the first draft, is in `CLAUDE.md`
("Catch-up gold and the upgrade rebalance"). In short:

- [x] **Catch-up gold**: the loser gets 2, but only when 15% or more behind on
  health. Paying every loss made silver upgrades worthless. One-sided wins at
  200 health went from 54% to about 47%, short of the 42% first hoped for.
- [x] **Upgrades** retuned and re-ranked, measured with the new `pnpm lab`.
- [x] **Tax collector** and **Hoarder** buffs.
- [x] **Coin icon.**
- [ ] **Left over:** clearer text for Overwhelm and Bloodpact (strong, rarely taken),
  and the support prismatics (read low, but the CPU can't use them).

## 3. New upgrades (1.24.0): live

Fourteen, filling the gaps in the economy, Trade units, armour, comebacks and
the Skirmisher; details in `CLAUDE.md` ("Fourteen upgrades for the gaps"). Two
changes from the draft: "Lucky dice" was the same as Scout, so it became
Training grounds (gold levels cost 2 less), and six of the fourteen are open
from the start rather than all sitting past level 60.

- [ ] **Judge in real play:** Feint, Compound interest, Piggy bank and Training grounds
  (the CPU can't show what they're worth).

## 4. Pass and play, QR joining (1.25.0): live

Asked for in `305pnvev`.

- **QR joining.** The lobby already makes a `?join=CODE` link. Show it as a QR
  beside the code (a small offline generator, no new service). The phone's own
  camera opens it, so there's no scanner to build.
- **Pass and play.** Two players, one phone:
  1. Player 1 builds and presses Done, then a full-screen "Pass to Player 2"
     cover hides the row.
  2. Player 2 builds from their own side.
  3. The battle plays once for both.
- **How:** `Game` holds one human side today. A `hotseat` mode keeps two
  purses, offers and rerolls, and swaps which is on the bottom. As built, the
  board is mirrored when the phone changes hands (game/hotseat.ts) rather than
  going through the online commit, so unit ids and stats carry over.
- Saved and resumable. No XP, no telemetry win rates, and both players get the
  upgrades this phone has unlocked.

## 5. Commanders (1.26.0): live

At the start each player picks 1 of 3 dealt commanders: a passive for the whole
match that points at a plan. Eight to start:

| Commander | Passive |
|---|---|
| Captain | Your front unit has +1 attack and +2 health |
| Quartermaster | Start with a 5th slot |
| Banker | Interest per 5 gold, up to +3 |
| Drillmaster | Merges give 58% of the card's stats (60% read 55%) |
| Chaplain | Support abilities are 2 stronger (1 did nothing) |
| Scavenger | 1 gold for defeating 6+; sells for level + 1 ("2 more" was free gold: buy at 2, sell at 4) |
| Gambler | Two free rerolls a round |
| Strategist | First upgrade choice in round 2, and 2 more gold (was "Warlord", an upgrade's name) |

- Built like an upgrade held from round 1 (`AugmentState.commander`), so it
  saves, shows as a badge and travels online already.
- A match setting, on by default; the CPU picks too.
- Each should win 47-53% against a random other.

## 6. Round events (1.27.0): live

Built as planned, with these changes: the pick has its own field in the room
(`events/<p>`), not the commit, which only goes out once a row is finished; no
"ban" offer; and the level offers give 1-2 levels (a level-5 unit needs a free
slot, which rows rarely have, and 3 levels won 80% of matches).

After rounds 4, 8, 12… both players see the same 3 offers and take one each. **The
player behind on health picks first**, and what they take is gone.

- Examples: a level-5 unit, 8 gold, heal 10%, a free slot, a random silver
  upgrade, a ban, "sell a unit for triple".
- Drawn from the match's shared seed, so both online devices see the same
  offers.
- Online this is the first step that isn't simultaneous: the second player
  waits for the first. Write the pick into the round's commit, with a 20 s
  timer that takes the first offer.
- A match setting. Falls on rounds without an upgrade choice (12 moves to 13).

## 7. Gauntlet run (1.28.0): live

Eight fights in a row, one life. As planned, with these changes from the sims:

- **100 health, not 60**, and enemies with less (25 to 100): at 60 a fight was
  over in two rounds. A full run is ~50-65 rounds.
- **The kept unit drops to half its levels.** Whole, it won the next fight alone.
  *Replaced 2026-12-18 (1.30.0):* no kept unit; upgrades come only from wins (1 of 3
  after each) and are all kept for the run.
- **Opponents:** six themed ones and four bosses. One of each pair gives a relic.
- **Tiers:** Bronze, Silver, Gold. The Hard CPU finishes about 12%, 3% and 1% of
  runs. Players beat it far more often than it beats this, so judge in real play.

## 8. Ghost duels (1.29.0): live 2026-12-17

Play a real player's past match, any time. As planned, with these choices:

- **Recorded:** finished matches on standard settings only (200 health, cap 10,
  everything on), so a ghost duel never needs other rules. CPU and online
  matches, Gauntlet and pass and play not. At least 6 rounds.
- **Rating:** levels on your row at round 10, starting at 15 (a Normal CPU's),
  ±2 a duel. Ghosts within 6 of it are served; with fewer than 3 near, CPU
  ghosts are mixed in, made on the device by playing a CPU match out.
- **Events:** a ghost never picks, its recording holds what it took, so you
  pick freely from all three.
- **Privacy:** the index stores a hash of the device id, only so nobody gets
  their own ghost back. Names are the username or "Guest".
- Kept 3 weeks, pruned by `pnpm telemetry` with the telemetry.

## 9. Unit art at four detail levels (1.30.0)

Asked for on 2026-12-17. Each unit has one drawing today, shrunk to 18 px in
the Codex and stretched to 84 px on the result screen: mush when small, bare
when large. Give each unit four drawings and pick by size on screen.

![The Guard at four detail levels](design/guard-detail-levels.svg)

| Level | Size | What's drawn | Where |
|---|---|---|---|
| Token | up to 24 px | Side colour, body shape, big eyes, one item | Enemy strip, chips, Codex tags |
| Board | 25-56 px | Today's drawing | The rows, small cards |
| Card | 57-110 px | Armour or clothing, belt, crest on the item | Offer cards, Codex, result screen |
| Portrait | over 110 px | Everything: plume, texture, shading, wear, expression | Unit page, knighting and claim reveals, the redesign |

- **Progress (2026-12-17):** the levels are in the game (`board/detail.ts`), and the
  Defense class is drawn: [design/defense-sheet.jpg](design/defense-sheet.jpg).
  Attack, Support and Trade still draw their Board picture at Card and Portrait
  (bolder at Token). Dev sheet: `/design/sheet.html?units=guard,knight` on the dev
  server (`&compact`, or `&one` for a class sheet in one window).
- **Rules for every unit:** the same body shape, eyes and item at every level, so
  it's recognised instantly; each level only adds. The side colour stays the
  biggest area at every size, since it says whose unit it is.
- **How:** `drawCharacter` already knows the size it's drawing at, so it picks the
  level (`detailFor(size)`) and runs extra layers. Still drawn in code: sharp
  on any screen and nothing to download.
- **Every pose and style** has to work at Card and Portrait: attack, hit, fall,
  dance, sad, Kawaii (pink, with the bow over the helmet) and Bloody.
- **Mastered units** get a gold trim at Card and up, so a maxed unit looks it.
- **Speed:** the board never draws above Board level, so battles cost the same.
  Low graphics caps portraits at Card.
- **Order:** Guard end to end, then Defense, Attack, Support, Trade (18 units
  with the Knight), each class shown on one sheet before the next.

## 10. Menu and UI redesign (2.0.0)

By now the menu has to hold: vs CPU, online, pass and play, ghost duels,
Gauntlet, daily challenge, tutorial, codex, progression, settings. Today's
single column already uses the whole screen.

**Mockups first.** Two or three directions for the home screen and the build
screen, as pictures to choose from, before any code.

- **Home:** four tabs at the bottom, within thumb reach. **Play** (one big
  button for the last thing you played, then the modes as cards), **Run**
  (Gauntlet), **Collection** (codex and progression together), **Profile**
  (account, records, settings).
- **Setup:** one sheet for every mode: opponent, then a summary line of settings
  that opens to change them. Recommend 100-300 health, and say that longer
  matches are more one-sided.
- **Build screen:** gold, next-round income and the class meter always in the
  same place; cards bigger; one clear main button.
- **Match feel:** who's ahead and why (levels, gold, upgrades) at a glance, and
  a better result screen: the round that turned it, and what to try next.
- **System:** one set of sizes, colours, buttons and panels replacing ~3,900 lines
  of CSS in two files. `Game.tsx` (2,800 lines) is split as screens move over.
- **Checks:** 320×568 up to desktop, all three styles, reduced motion, iOS
  Safari, contrast and tap sizes.

Moved one screen at a time (home, setup, build, result, the rest), each one
playable on the phone preview before the next.

---

## Decisions to confirm

Defaults below are what gets built unless the user says otherwise.

| Question | Default |
|---|---|
| Commanders and events on by default? | Yes, each with a switch |
| Do ghosts share your rows unless you turn it off? | Off until you turn it on, asked once |
| Gauntlet length | 8 fights, then judge on the phone |
