# Battle animations: the plan

Second draft, 2026-12-30: checked against game animation and sound guides (listed at the end) and against every
combat effect in the game's code. Nothing here is built yet.

**Goals** (the user's): a battle has a clear start, fight and end. You can tell what each animation is for and
what it did. Every animation comes in several versions to pick from.

## What's wrong today

1. **The start is a blank pause.** The board zooms in and the first blow lands. Nothing says "fight".
2. **Different abilities look the same.** Guard, Warden and Acolyte share one blue beam. Squire and Herald share one
   flame. The gold flag burst stands for Knight, Medic and several upgrades. Only the text tells them apart.
3. **Class bonuses and most upgrades are invisible** in the fight, though they often decide it.
4. **The end doesn't explain itself.** Your surviving units deal their attack to the enemy's health, but they just
   stand there while a banner appears and the bar drops.

## Rules every animation follows

- **Three beats: who, what, result.** The unit acts, something travels to the target, the number changes as it lands.
- **One colour and shape per meaning,** the same everywhere:

| Meaning | Colour | Shape |
|---|---|---|
| Damage | red | slash, jagged |
| Healing, more health | green | drops, plus signs |
| Shield, armour | blue | plates, hexagons |
| More attack | orange | rising blades |
| Gold | gold | coins |
| Passed on or copied | violet | thread, orb |
| Death | the unit's own ink | puddle |

- **Readable without the label.** The name stays as a help, not as the only clue.
- **Side is always clear:** yours moves right, the enemy's moves left.
- **Ink look:** brush strokes, drips and washes, to match the units.
- **Size matches importance.** A basic hit never looks as big as an ability, and an ability never as big as the last blow. [1]
- **One clear shape per effect.** The main shape is sharp and bright; sparks and mist are faint and never cover it. [1]
- **Quick in, slow out.** A short wind-up, the brightest moment in the first quarter, then a smooth fade. Nothing
  lingers over the units or their numbers. [1]
- **Readable as a silhouette.** If the move is unclear filled in black, the pose is wrong. [2]
- **Follow through.** Capes, plumes and weapons settle a moment after the body stops. [2]
- **Shake and flashes are rare:** only big kills and the last blow. Nothing flickers. [3]

### Starting times (at 1x, to tune by feel)

The guides disagree on exact numbers, so these are our first guesses, not rules.

| Part | Normal hit | Big hit or kill | Ability |
|---|---|---|---|
| Wind-up | 0.26 s (as now) | 0.26 s | 0.2 to 0.3 s |
| Freeze on contact | none | 0.07 s kept, up to 0.12 s for the last blow | none |
| Effect peaks | at contact | at contact | as it lands |
| Fade | 0.2 s | 0.4 s | 0.3 s |
| Whole beat | about 0.65 s (as now) | about 1.1 s | at most 0.85 s, 0.4 s once seen |

## Every moment, with versions to pick from

### 1. Start (at most 0.8 s)

| Moment | A | B | C |
|---|---|---|---|
| Opening | **Face off:** both front units step in, weapons up, ink "FIGHT" stamp | **War horn:** both rows stamp in a ripple, front to back | **Curtain:** two ink strokes, blue and red, sweep in and split |
| Class bonus on | Its icon stamps on the row, then each unit glows in turn | A banner unrolls behind the row | A coloured wash runs along the row |
| Upgrades that matter this round | Icons fly from the upgrade button to their units | Icons pop over each unit, one beat for all | Only the change in numbers flashes |

### 2. Fight

| Moment | A | B | C |
|---|---|---|---|
| Normal hit | Ink slash with a splash | Brush smear along the weapon's path | Small star burst and drips |
| Big hit | Bigger slash, short freeze | Ink splat stays on the floor | The stroke cuts right across the tile |
| Killing blow | Slow last frame, then the puddle | White flash, then the puddle | The number stamps down, then the puddle |
| Next unit steps up | Walks through the puddle | Leaps in and lands | Slides in with a dust stroke |

Each ability gets its own animation:

| Ability | Unit | Must show | A | B | C |
|---|---|---|---|---|---|
| Bodyguard | Guard | falls, gives health to the unit behind | its shield flies back | a ghost of the Guard steps behind | a shield is drawn on the ally |
| Pass the torch | Squire | falls, gives attack and health | its sword is thrown and caught | a flame runs back | a hand-over by its ghost |
| Last rally | Knight | falls, helps everyone | its flag plants, the row glows | sword raised in light | a ring spreads along the row |
| Armour | Knight | takes less damage | the blow sparks off | a plate flashes | "-1" chips off the number |
| Charge | Striker | first hit is harder | dashes with speed strokes | the sword glows, then swings | winds up, dust behind |
| Overflow | Berserker | leftover damage hits the next unit | the axe swing carries on | an ink wave rolls on | the red number itself flies on |
| Impale | Lancer | also hits the second unit | the spear stretches through | a ghost spear passes through | a thin line pierces both |
| Volley | Archer | shoots from behind | an arc with an ink tail | three arrows, one hit | a flat fast shot |
| Dodge, Riposte | Skirmisher | misses, then hits back | after-image, then a stab | ink smoke, reappears | leans away, counters |
| Rally | Herald | gives attack to the unit ahead | music notes | a sound wave from the horn | the flag's stroke lands on the blade |
| Mend | Medic | heals the unit ahead | a thrown potion splashes | green drops float over | a bandage wraps round |
| Barrier | Warden | puts a shield ahead | a dome is drawn | hexagon plates lock in | a rune circle |
| Lifebond | Acolyte | gives its own health away | a red-to-green thread | its heart floats across | its colour drains into the ally |
| Relay | Beacon | makes the ability bigger | the light bounces off, larger | a lens focuses it | the number itself grows |
| Fortify | Bulwark | survived, now stronger | plates bolt on | it grows a size | a stone wash climbs it |
| Retaliate | Sentinel | sends the blow back | the shield flashes, it returns | a mirrored slash | spikes push out |
| Gold | Trade units | earned gold | a coin flips to your purse | coins spill out, get swept up | a stamp in a ledger |

Upgrade and rule effects need one too. They ride on a hit, so each is a small accent, not a beat of its own:

| Effect | Must show |
|---|---|
| First strike | one side hits before the other |
| Executioner | a finishing blow on a weak unit |
| Lifesteal | health flows from the hurt unit to the attacker |
| Thorns | the attacker is pricked back |
| Cleave | the swing reaches the next unit |
| Rain of arrows | the arrow also hits the unit behind |
| Shield soaks, shield breaks | the plate takes it, then shatters |
| Armour breaker | the plate cracks sooner |
| Grievous wounds | healing is cut, a wilted drop |
| Stimulant | the Medic's heal also gives attack |
| Feint | a dodge makes the next blow harder |
| Last breath | a fallen unit strikes once more |
| Last light, Holdout | the last unit standing grows stronger |
| Phoenix, Undying | the unit survives on 1 health |
| Sabotage | the enemy front starts weaker (in the Start) |

These get two versions each, not three, since they're small.

### 3. End (at most 1.5 s)

| Moment | A | B | C |
|---|---|---|---|
| Damage to health | **Each survivor strikes the enemy's health bar in turn**, the bar drops each time | They charge off the edge together, one big hit | Their attack numbers fly up, add together, then hit the bar |
| You won the round | Survivors raise weapons | A blue wash and a stamp | Banner only, smaller |
| You lost the round | Your puddles darken | A red wash and a stamp | Banner only, smaller |
| Draw | Both puddles mix | A grey stamp | Banner only |
| Back to planning | Puddles run backwards into units | Units walk back in | A page turn |
| Health back after a round (War chest, Field medic) | Green drops rise to your bar | The bar fills with a wash | A number only |

Winning or losing the whole match keeps its own bigger ending, redrawn in ink to match.

## Sound

### What the game has now
- 21 sounds made in code, so there are no files to download. Hits already vary a little in pitch, and a compressor
  keeps a loud moment from crackling. Both are what the guides recommend. [4]
- **Gaps:** every named ability makes the same shimmer, so you can't hear which one fired. The heal
  and buff sounds exist, but battles never play them, so a heal is silent.
  Thorns, Retaliate, Overflow and Impale have no sound of their own. Sound and Music are only on or off.
  Nothing limits how many sounds play at once.

### Rules
- **Three layers per sound:** a sharp start, a body, a short tail. The start lands exactly on the contact frame. [5]
- **One sound family per meaning,** matching the colour table, so events are easy to tell apart. [3]
- **Rhythm:** treat an ability as musical beats, the cast then the hit, as Hearthstone's sound team does. [6]
- **Variety:** three versions of each common sound, never the same one twice in a row, plus the small pitch change. [4]
- **Order of importance:** last blow, death, ability, hit, footsteps. At most 4 at once, and the least important drops out.
- **Music dips** a little for the last blow and the round result, then comes back.
- **Never sound alone.** Everything you hear can also be seen, since many people play muted. [3]

### Sounds to make

| Family | Sounds | Character |
|---|---|---|
| Hits | light, heavy, killing | metal on wood, more bass as it grows |
| Weapons | blade, axe, spear, bow, small knife | a short swish before the hit |
| Shield | gained, soaks, breaks | dull metal, then a crack |
| Healing | mend, lifesteal | soft rising notes, a liquid drop |
| More attack | rally, torch, charge | a horn or steel being drawn |
| Passed on | relay, lifebond | a glassy note that climbs at each hop |
| Gold | coin | keep today's |
| Death | ink melting | a wet splash, with today's poof kept as another version |
| Start | horn, stamp | low drum and horn |
| End | each survivor's strike, bar empties | a drum hit that rises in pitch each time |

Each new sound also comes in 2 or 3 versions, played from buttons beside its animation on the pick page.

## What else the plan needs

1. **A time budget.** Today a typical fight takes about 10 s at normal speed. With the start and end it should stay
   under 12 s. Long matches run over 20 rounds.
2. **First time slow, then short.** An ability plays in full the first time in a match, then in a quicker version.
3. **What if several happen at once?** Order: main blows, then abilities one at a time, then deaths. More than three
   of the same kind play together.
4. **Volume sliders** for Sound and Music, in place of on and off. [3]
5. **Tap to ask.** Pause a fight and tap a unit to see what just happened to it.
6. **Settings.** Medium drops the faint sparks and mist, Low keeps only the main shape. Reduce Motion swaps movement for
   fades and has no shake. At 3x, sounds shorten and small accents are skipped.
7. **Colour blindness.** Shapes must work without the colours.
8. **Small phones.** Everything must read on a 320-wide screen.
9. **Kawaii and Bloody styles.** Suggested: they share the same movements and timing, with their own colours and bits
   (hearts, blood).
10. **A test of clarity.** Show each one with its label hidden. If you can't say what it did, it gets redrawn.
11. **Speed on an iPhone.** Checked on a real one before anything goes live, sound included: phones delay sound more.
12. **Other places battles play:** Replay, the Gauntlet's bosses, ghost and online duels, pass and play (where "you" is
    one of two people), and the tutorial.
13. **Long rows.** Up to 8 units a side can survive, so the End needs a cap: past 4, the rest strike together.

## How we'd do it

1. **A pick page.** Like the unit pages: tabs for Start, Fight, Abilities and End. Every version plays on a loop,
   side by side, in a real board tile, with speed buttons, a "hide labels" switch and its sound choices.
2. **You pick** by number and letter. More variations of any you like.
3. **Into the game** in parts, each playable by itself: End, then Start, then hits, then abilities by class.
   Each part brings its own sounds with it.
4. **Settings,** then the iPhone check, then live.

The rules of the game don't change, so nothing here affects balance or online play.

## Your decisions, with my suggestion

| Question | Suggestion |
|---|---|
| Which part first? | The End: it explains the least today |
| How long may a fight get? | 12 s for a typical one at 1x |
| Do abilities shorten after the first time? | Yes |
| Do we keep the ability names on screen? | Yes, but small |

## Guides used

1. [Ten tips from Riot's League of Legends effects guide](https://www.vfxapprentice.com/blog/10-league-of-legends-vfx-design-tips) (a summary; Riot's own page no longer opens)
2. [Animation principles, University of Washington](https://courses.cs.washington.edu/courses/cse457/16sp/assets/lectures/animation-principles-1pp.pdf) and [the 12 principles in video games](https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games) (read as search summaries)
3. [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/full-list/)
4. [Developing game audio with the Web Audio API](https://web.dev/articles/webaudio-games) (old, the ideas still hold)
5. [How to design weapon sounds](https://violetrecording.com/how-to-design-weapon-sounds/) (search summary)
6. [The sound team behind Hearthstone](https://hearthstone.blizzard.com/en-us/blog/23964694/) (search summary)
7. Freeze and shake lengths: [Game feel with hit stop, flash, shake and sound](https://uhiyama-lab.com/en/notes/unity/unity-game-feel-hit-feedback/) (search summary; sources disagree widely)

I found no guide about auto-battlers in particular, and nothing solid on Super Auto Pets or Slay the Spire.

## Victory moves

Each of the 20 units gets its own move when your side wins, with three versions (A, B, C) to pick from.
They are on the "Victory moves" tab of [end.html](end.html), by class, and "You won the round" version A plays
the picked ones front to back. Each lasts 1.15 s. They reuse the unit's own drawing plus whole-body motion and
small effects; a picked move that needs a new arm pose gets drawn in the design/guard2 scripts.
Source: `victory.js` (moves), `end.js` (the rest of the page), built by `build.py`.

## Decided (2026-12-30)

- **You won / you lost the round:** only the health bars animate, no text across the screen. The loser's bar swells and
  shakes, the lost piece cracks off and falls, and the number pops at the break. In the game (`HpBar`'s `loss`); version D on the page.

- **The rest of the ending** (the user's picks from end.html): damage to health A "One by one", health back C "Number only"
  (the regained part of the bar and its number in green, the user's addition), back to planning A "Puddles run backwards",
  sound Drums. Draw keeps the game's "Both rows fall" banner. In the game: `finish` in `ui/Game.tsx`, `ui/RoundStrikes.tsx`,
  `HpBar`'s `biting` / `gain`, the "rise" pose, `drum` in `game/sound.ts`.
- **Victory moves** (`board/victory.ts`, only the picked ones; the others stay on the page): Guard B, Bulwark A, Squire B, Knight B,
  Sentinel B, Striker C, Berserker A, Lancer B, Skirmisher B, Archer A, Herald B, Medic A, Warden B, Acolyte B, Beacon C,
  Merchant B, Hoarder A, Bounty hunter A, Tax collector A, Golden golem B. The enemy's survivors strike but don't celebrate.

## Start and Fight pick page (2026-12-30)
`fight.html` (from `fight.js` + `fight.src.html`, `python3 design/battle/build.py`): 3 versions of each Start moment, hit and
ability, 2 of each upgrade effect, with sounds. Picks are kept in the browser (`duel-fight-picks`); "Copy picks" gives the list.
Several picks per moment are allowed.

**Final picks (2026-12-30), in the game** (`board/inkfx.ts`, played from `ui/game/playback.ts`):
Start: Class bonus on C, Upgrades that matter this round A. Hits: Normal hit A, Big hit C, Killing blow A, The next unit steps up B.
Abilities: Bodyguard C, Pass the torch A, Last rally A, Armour C, Fortify B, Retaliate A+B, Charge A, Overflow A, Impale C, Volley B+C,
Evasion and Riposte B, Rally A, Mend B, Barrier C, Lifebond B, Relay C, Gold earned B. Upgrade effects: First strike B, Executioner B,
Lifesteal B, Cleave A, Rain of arrows A, A shield soaks a hit B, Armour breaker A, Grievous wounds A, Stimulant A, Feint B, Last breath B,
Last light and Holdout B, Phoenix and Undying B, Sabotage A. Two picks take turns. No pick, so as before: Opening, Thorns, A shield breaks.
Sound off: the game's own sounds, none added.
