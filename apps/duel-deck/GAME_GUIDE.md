# Duel Deck: how the game works

**Snapshot of v1.31.0 (2026-12-22).** A plain-language guide to the game as it
stands: what a match is, every unit, the gold economy, upgrades, modes and
progression. Numbers and the tables in the appendices come from the code, so
they're correct for this version. To refresh this file after the game
changes, see "Game guide" in [CLAUDE.md](CLAUDE.md).

Live: https://duel-deck-game.web.app (installable as an app).

---

## 1. What it is

A one-on-one auto-battler. Each round you spend gold on units, place them in a
row, and then the round fights itself: you watch, you don't control the
battle. Between rounds you build: buy, merge, level up, rearrange, and every
third round pick an upgrade that lasts the whole match. Play against the CPU
(Easy, Normal, Hard), against a friend online with a join code, or try the
daily challenge.

Everything is flat, geometric shapes in your colour (blue) against the
enemy's (red). Matches run about 23 rounds.

## 2. A match at a glance

1. **Both players start with a health pool**, 200 by default, and each picks
   a commander (section 7).
2. **Build phase.** You get gold, see 5 unit cards, and buy the ones you
   want (2🪙 each). A card goes into an empty slot, or onto a unit of the
   same type to **merge** (it levels up). Reroll the cards for 1🪙 (the first
   reroll each round is free). Rearrange your row freely.
3. **Battle.** Press Battle. Both rows fight automatically.
4. **Damage.** The side still holding the row wins the round, and **each of
   its surviving units hits the loser's pool for its attack**. If both rows
   die in the same moment it's a draw and nobody takes damage.
5. **Upgrades.** Every 3rd round, both players choose 1 of 3 upgrades.
6. **Repeat** until one pool reaches 0.

## 3. The row and combat

- One row each, facing the other across the middle. You start with **4
  slots** and can buy up to **8**.
- **Only the front unit of each row fights.** Both front units strike at the
  same time (a unit that dies still lands its blow). When one falls, the next
  unit steps up. The one exception is the **Archer**: from second in line she
  shoots the enemy front every exchange, over your own front unit's head.
- The two front units stand side by side in a taller **middle row**, facing
  each other (on big boards the enemy row folds away while you build, and the
  front units go back to their own rows until you open it).
- Order matters: tanks in front, damage behind them, supports behind the unit
  they help. Most abilities affect the unit **directly in front** or
  **directly behind**.
- Abilities fire on their own: shields, heals, buffs, dodges, damage that
  spills onto the next enemy, damage reflected back, and so on (Appendix A).

## 4. Units, merging and levels

- **20 units in 4 classes:** Attack, Defense, Support and Trade (Appendix A).
  The Knight isn't dealt: a Squire becomes a Knight at level 7.
- **Merging:** drop a card on a unit of the same type and it gains a level
  and stats. That's the cheap way to grow.
- **Level cap** (10 by default; 8, 12 or 15 in the match settings). At the cap
  a unit's ability gets its stronger **Mastery** form, and merging stops.
- **Gold levels:** tap a unit to buy a level for 3🪙 + its level. This also
  works **past the cap**, but costs 2🪙 more for each level over it.
- **Selling** a unit pays 2🪙 + 1 per 2 levels.

## 5. Classes and class bonuses

Each unit belongs to a class. With **5 or more of one class on your row**,
every unit on the row gets that class's bonus:

| Class | Bonus | Effect |
|---|---|---|
| ⚔ Attack | 🔥 Full Assault | +2 attack, and overkill carries on to the next enemy (half, up to 3) |
| 🛡 Defense | 🧱 Iron Line | Every unit starts each round with a 5 shield |
| ✚ Support | 🕊 Sanctuary | Every support ability counts twice |
| 💰 Trade | 🏦 Trade Guild | +2 gold every round, and interest goes up to +3 |

The meter in the gold bar counts toward 5. Class bonuses can be turned off in
the match settings.

## 6. Gold

Every match uses gold.

**Earning, each round:**
- Base income **4🪙**, plus any income upgrades you bought.
- **Interest:** +1 per 6🪙 held, up to +2 (+3 with the Trade Guild;
  Compound interest makes it +1 per 4🪙, up to 3 further).
- **Catch-up:** +2🪙 if you lost the last round and are at least 15% of the
  starting health behind (30 of 200). Winning a round pays nothing.
- **Trade units:** Merchants, Bounty hunters' kills, what standing Tax
  collectors collect and the Trade Guild, **at most 10🪙 a round together**.
  No unit takes gold from the other side.

**Spending:**

| Buy | Price |
|---|---|
| Unit card | 2🪙 (3🪙 once you've bought level-2 cards) |
| Extra reroll | 1, 2, 3… in the same round (first one free), back to 1 next round |
| Slot (5th to 8th) | 3, 5, 7, 9 |
| +1 income | 5, 8, 12, 17, 23… no limit |
| Level-2 cards | 10 |
| Level a unit | 3 + its level; +2 per level at or past the cap |
| Extra upgrade (once a round) | 8 silver, 12 gold, 16 prismatic (by the round's rarity) |
| Ban a unit type from your own offers | 8, 12, 16, 20 (up to 4 a match) |
| Heal your pool | 3🪙 for 2.5% of starting health (at least 5), twice a round |

Tap the gold count in the bar for a breakdown of next round's earnings and
every price as it stands. Easy mode lets you undo purchases (and rerolls).

## 7. Upgrades

- **121 upgrades** in three rarities: 36 silver, 45 gold, 40 prismatic
  (Appendix B). They last the whole match.
- Every 3rd round each player picks **1 of 3**. The round's rarity is rolled
  from a seed both players share (50% silver, 35% gold, 15% prismatic), so
  both see the same rarity. You can reroll one card.
- You can also **buy** an extra choice once a round with gold.
- Kinds of upgrade: stats for a class or the whole row, combat keywords
  (lifesteal, thorns, armour, first strike…), effects that grow over the
  match, "choose a unit" upgrades (🎯 in Appendix B) that change one unit for
  good, and a **prismatic for every unit** that pushes its own ability.
  Some plain stat upgrades can be taken more than once (↻).
- Badges on a unit show which upgrades are buffing it; the unit card lists
  them.

### Commanders

Before round 1 each player is dealt 3 of the 8 commanders and keeps one for
the whole match. Both sides can see each other's from the first battle. Each
commander bends one rule for the whole match and has a **power** you fire from
the build screen (the button with its face beside Undo): first ready in round
3, then again 5 rounds after each use. When the enemy fires theirs, a banner
says what it does.

- **⚓ Captain:** your front unit has +2 attack and +4 health, but your back
  unit has 1 less attack. *Broadside:* this round the front unit strikes
  first, and its first blow hits twice as hard.
- **📦 Quartermaster:** start with a 5th slot, but your hand has 4 cards.
  *Resupply:* a new hand of 5 cards, all unit types already in your row, and
  the first one you take is free.
- **🏦 Banker:** interest pays +1 per 5🪙 held (not 6), up to +3 (not +2), but
  no catch-up gold. *Loan:* +10🪙 now, then 2 less income for 5 rounds.
- **🥁 Drillmaster:** your units can merge up to 2 levels past the level cap.
  *Double time:* your lowest-level unit gains a level.
- **⛪ Chaplain:** Support abilities are 2 stronger and Sanctuary needs 4
  Support units, but your Attack units have 1 less attack. *Miracle:* this
  round each of your units that falls stands back up once, on a third of its
  health.
- **🦝 Scavenger:** units sell for their level plus 1, and a lost round pays
  1🪙. *Loot:* this round each enemy you defeat pays 1🪙, up to 2.
- **🎰 Gambler:** 2 free rerolls each round, but no freezing. *All in:* this
  round the loser takes double damage, you or them.
- **♟️ Strategist:** upgrade choices are one rarity higher but come every 4
  rounds, not 3. *Ambush:* this round the enemy's class bonus is off, and its
  upgrades do nothing for its front unit.

The tutorial doesn't use them. In a Gauntlet fight or a daily challenge only
the opponent may have one (and your own, in the Gauntlet, is chosen at the
start of the run).

### Round events

As rounds 4, 8, 13, 16, 20, 25 and so on open, both players see the same 3
offers and take one each. Whoever is behind on health picks first (a coin
toss if level), and what they take is gone.

- **💎 Buried treasure:** 6🪙 now.
- **⛏️ Gold mine:** 1 more gold every round, from the next one on.
- **⛺ Field hospital:** 20% of your starting health back (only offered once
  someone is at least that far down).
- **🚩 New ground:** a free slot.
- **🌠 Star recruit:** the next card you buy brings 2 extra levels.
- **🏅 Promotion:** your front unit gains a level.
- **🎁 Free upgrade:** a silver upgrade, named on the card.
- **🏷️ Fire sale:** the next unit you sell pays triple.
- **🍖 Feast:** all your units have +4 attack and +8 health this round.

Online, the first player has 20 seconds, then gets the first offer. The
tutorial has no events.

## 8. Opponents and modes

- **Easy CPU:** random cards and upgrades. **Normal:** values cards and
  upgrades with a scoring table. **Hard:** fights out its options against
  your row before choosing (card pairs, merges, row order, upgrades), and
  has learned card values from real matches.
- **Online duel:** host a room and share the code, its QR code or a link; the
  guest plays under the host's settings. Each device runs the same deterministic battle, so both
  players need the same game version (the lobby says who must update).
  Either player can ask for a rematch or a restart.
- **Pass and play:** two players on one phone. Each builds in secret behind a
  "pass the phone" cover, then both watch the battle. Whoever builds second
  goes first next round. Both get the upgrades unlocked on that phone (or all
  of them, with Unlocks on All). It has its own save and earns no XP.
- **📅 Daily challenge:** a whole fight against a themed CPU opponent, the
  same for everyone that day (from the date), played like a Gauntlet fight:
  you have 60 health, it has its own (45 on easy days, 50 on medium, 60 on
  hard), and rounds go on until one of you runs out. The day sets the
  opponent (hard days are bosses: the Tax Office, the Wall or the Swarm), its
  starting row, the 7 unit types you're dealt (nothing else comes up in your
  shop) and 4 upgrades: choose 2 before the fight and hold them all match.
  No upgrades are dealt during it, and there's no commander of your own;
  events, gold and the shop work as usual. Each day keeps your best win (most
  health left, then fewest rounds) and your closest loss, and a fight left
  part-way picks up again from the calendar (one at a time). Progression
  doesn't apply, and it earns no XP.
- **👻 Ghost duel:** play a real player's past match. Their rows arrive round
  by round exactly as they built them (with their commander and upgrades), so
  the ghost can't react to you; past the end of its recording its last row
  keeps levelling at its pace. You're matched by rating (levels on your row at
  round 10, starting at 15, ±2 a duel); with too few players near it you get a
  CPU's match, labelled CPU. Normal XP, its own save. Your finished matches on
  standard settings (6+ rounds) are shared as ghosts under your username or
  "Guest", unless you turn sharing off in ⚙️ Settings. Kept 3 weeks.
- **🏰 Gauntlet:** eight short fights in a row on one life (see below).
- **Tutorial:** a guided first match vs Easy, never saved.
- **Replay:** watch the last fight again.
- Matches save at the start of every build phase; Continue resumes them.

### The Gauntlet

A run of eight fights against the CPU on one pool of 100 health, which carries
from fight to fight. The 4th fight is a mini-boss and the 8th the final boss.

- **Start:** choose a tier (Bronze; Silver and Gold open once you win all
  eight on the tier below) and which upgrades you can be offered (as Unlocks
  in a match). Then pick 1 of 3 commanders for the whole run.
- **Before each fight:** choose between two opponents. Each shows its units,
  its health (25 at first, up to 100) and its reward. One of the two always
  gives a relic; the other gold (8 for the next fight), training (2 extra
  levels on your first card next fight) or rest (30 more health).
- **Opponents:** six themed ones (Raiders, Shield wall, Young order, Temple,
  Caravan, Pike line), each mostly dealt its own few units. Bosses break a
  rule: 🪞 the Mirror starts with your commander and every upgrade you carry; 🏛️ the
  Tax Office takes 1 gold from your income every round; 🏯 the Wall has Iron
  Line from round 1; 🐝 the Swarm has all 8 slots open, with less health.
- **Upgrades come only from wins.** Fights deal no upgrade choices, the shop
  sells none and events give none. After a win you heal 15 (35 after a
  boss) and choose 1 of 3 upgrades (silver early, prismatic after the
  mini-boss, gold after that), and you keep every upgrade you've won to the
  end of the run. Every fight starts with an empty row.
- **Relics** last the run: 🗡️ +1 attack to your units, 🛡️ +3 health,
  🪶 +2 attack and +3 health to your front unit, 👛 4 more gold each fight,
  📿 1 more gold a round, 🏕️ one more slot, 🎲 one more free reroll,
  📘 2 extra levels on your first card each fight, 🧰 heal 10 more after fights.
- **The CPU** plays Normal, and Hard for Gold's bosses. Silver and Gold
  opponents start with higher levels.
- **XP:** 60 a fight won, 120 a boss, 200 more for finishing, plus 25% on
  Silver and 50% on Gold. Giving up keeps what the fights won earned. Your
  best run is kept on your account. A run saves separately from matches.

## 9. Match settings

Chosen before a CPU or pass-and-play match (and by the host for a duel):

- **Starting health:** 100, 200, 300, or custom 20-2000.
- **Level cap:** 8, 10, 12 or 15.
- **Unlocks** (CPU only): 🔒 Yours (you get your unlocks, the CPU gets
  everything), ⚖️ Even (both get only your unlocks), 🔓 All (everything for
  both).
- **Easy mode** (undo takes back rerolls too), **Class bonuses** on/off,
  **Commanders** on/off, **Upgrades** on/off, **Round events** on/off.

## 10. Progression and accounts

- **Sign in** (email or Google) to earn XP. Guests play with the starting
  upgrades only.
- **XP per finished match** (not pass and play)**:** 100 for a loss, 250 for a win, scaled by starting
  health ÷ 200 (at least 20, at most 1250).
- **The track** runs to **level 67**. Every unit and **57 upgrades** are open
  from level 1; each level after that unlocks one more upgrade or a battle
  style (Kawaii at 27, Bloody at 43). The five Trade prismatics are levels
  55-59. Level n → n+1 costs 150 + 15(n−1) XP, so level 67 takes 42,075 XP
  in all.
- Only your own upgrade offers are locked; the CPU uses everything unless the
  match's Unlocks setting says otherwise.

## 11. Look, sound and settings

- **Units** are little cel-shaded characters, each with its own attack, ability
  move and death, and a gold look at the level cap. Enemies face the other way
  in red.
- **Style:** Normal, Kawaii (pink and cute, nobody dies, they hop away) or
  Bloody (bleeding, splatter). Kawaii and Bloody unlock on the track.
- **Graphics:** High, Medium or Low. All run at up to 60 fps; lower levels cut
  idle motion, shake, gore and particles for slower phones.
- **Sound and music** switches; battle speed 1×-3×.
- **Share my matches as ghosts** (on by default; title ⚙️ Settings).
- These live in ⚙️ Settings on the title screen and in the in-match ☰ menu.

## 12. Behind the scenes

- **Feedback:** 🐞 Bugs & ideas in the menu sends a report with a screenshot;
  `pnpm feedback` lists and closes them.
- **Telemetry:** matches are logged (anonymously) for balance work
  (`pnpm telemetry`).
- **Updates:** the app checks for new versions (☰ → About). "What's new"
  shows the patch notes.
- Built with React + Canvas 2D + TypeScript as a PWA, on Firebase (hosting,
  Realtime Database for online play and accounts). Developer notes are in
  [CLAUDE.md](CLAUDE.md).

---

## Appendix A: units

Stats are level 1 (attack/health).

<!-- guide:units -->

#### ⚔ Attack

| Unit | ⚔/♥ | Ability | At the level cap (Mastery) |
|---|---|---|---|
| **Striker** | 4/4 | **Charge:** Its first attack each round deals +3 damage. | Charge hits the first blow against each new enemy, not just once a round. |
| **Skirmisher** | 3/2 | **Evasion:** Dodges the first attack aimed at it each round, and the first Retaliate too. Side hits like Impale and Overflow still land, and don't use it up. | Dodges the first two attacks aimed at it each round (and the first Retaliate). |
| **Berserker** | 5/3 | **Overflow:** Half the damage beyond a kill (up to 3) carries into the next enemy. | Overflow chains: an enemy its Overflow kills passes the rest on to the next. |
| **Lancer** | 3/5 | **Impale:** Each blow it lands also hits the enemy unit behind the front for 1. | Impale hits the two units behind the front. |
| **Archer** | 3/3 | **Volley:** From second in line, it shoots the enemy front every exchange for 75% of its attack (rounded down), over the head of your own front unit. Anywhere else it fights like anyone else. | Volley fires from any spot behind the front, not just second. |

#### 🛡 Defense

| Unit | ⚔/♥ | Ability | At the level cap (Mastery) |
|---|---|---|---|
| **Guard** | 3/6 | **Bodyguard:** The unit behind it gains +2 health for the rest of the round. | Bodyguard shields every unit on your row, not just the one behind. |
| **Bulwark** | 1/11 | **Fortify:** If it survived the round, it permanently gains +1 health. | Fortify also gives +1 attack each round it survives. |
| **Sentinel** | 2/8 | **Retaliate:** Every time it's hit, it deals 20% of that blow's damage straight back to the attacker, rounded down: a 10-damage hit sends 2 back. Counted before its own armour or shields, so the harder something hits it, the more it hurts itself. | Sends back 50% of every blow: a 10-damage hit sends 5 back. |
| **Squire** | 1/3 | **Pass the torch:** The unit behind it gains +1 attack for the rest of the round. | — |
| **Knight *(from a Squire at Lv7)*** | 11/19 | **Armour · Last rally:** Takes 1 less damage per hit. When it falls, all your units gain +1 attack for the rest of the round. | Armour 2: takes 2 less damage per hit. |

#### ✚ Support

| Unit | ⚔/♥ | Ability | At the level cap (Mastery) |
|---|---|---|---|
| **Herald** | 1/5 | **Rally:** The unit directly in front of it gains +3 attack for the round. Leading the row, it rallies itself. | Rally also gives that unit as much health as attack. |
| **Medic** | 1/6 | **Mend:** The unit directly in front of it heals 3 (up to 3 times a round). Leading the row, it heals itself. | Mends 5 times a round instead of 3. |
| **Warden** | 1/6 | **Barrier:** The unit directly in front of it gets a shield that absorbs the first 4 damage it takes. Leading the row, it shields itself. | The unit in front of that one gets the same shield. |
| **Acolyte** | 1/8 | **Lifebond:** It gives half its health to the unit directly in front of it for the round. Leading the row, it keeps it and gains a shield that size instead. | That unit also gains +2 attack. |
| **Beacon** | 1/6 | **Relay:** Does nothing on its own. Put a support unit (Herald, Medic, Warden or Acolyte) directly behind it: instead of keeping that unit's Rally, Mend, Barrier or Lifebond, the Beacon bounces it on to the unit in front of it, 1.5× stronger. Beacons in a row each add their boost (two at level 1: 2×), up to 3× in all, so a support at the back can power up your front unit. | Bounces it on at 3×. |

#### 💰 Trade

| Unit | ⚔/♥ | Ability | At the level cap (Mastery) |
|---|---|---|---|
| **Merchant** | 1/6 | **Trade:** Earns +1 gold next round while it's on your row, and +1 more if it's still standing when the round ends. | Earns 2 more. |
| **Hoarder** | 2/5 | **Hoard:** +1 attack and +2 health for every 4 gold you're holding, up to +5 attack. | Every 3 gold instead of 4. |
| **Bounty hunter** | 4/4 | **Bounty:** Each enemy it defeats pays +1 gold next round, up to 3 a round. | +2 gold a kill. |
| **Tax collector** | 2/7 | **Collect:** If it's still standing when the round ends, you earn 2 more gold next round. Only your best Tax collector collects that, at most 4; every other one standing earns you 1 gold. The enemy loses nothing. | Collects 1 more. |
| **Golden golem** | 3/8 | **Gilded:** A level bought with gold gives it twice the stats a level normally does. | Gold levels give it three times the stats. |

<!-- /guide:units -->

## Appendix B: upgrades

"Start" means open from level 1; "Lv N" is the track level that unlocks it.
↻ can be taken more than once; 🎯 asks you to choose one of your units.

<!-- guide:upgrades -->

#### Silver (36)

| Upgrade | What it does | Unlock |
|---|---|---|
| 🛡️ **Reinforced plating** ↻ | +3 health to all Guards and Bulwarks. | Start |
| 🗡️ **Sharpened edge** ↻ | +2 attack and +1 health to all Strikers and Berserkers. | Start |
| ⚡ **Adrenaline** ↻ | +3 attack and +2 health to all Berserkers. | Start |
| 🪖 **Iron will** ↻ | +4 health and +1 attack to all Bulwarks. | Start |
| 🔪 **Precision strikes** ↻ | +2 attack and +3 health to all Strikers. | Start |
| 🚩 **Last stand** ↻ | Your front-most unit right now gains +5 health, permanently. | Start |
| 🏹 **First strike** | Each Striker's first swing of the round lands first, even if it steps up later; if it kills, no blow comes back. | Lv 2 |
| 🪓 **Cleave** | Berserkers gain +1 attack and their Overflow carries in full: no halving, no cap. | Lv 19 |
| 🦇 **Lifesteal** | Skirmishers gain +1 attack and heal for all the damage they deal. | Lv 3 |
| ⚔️ **Executioner** | All units deal +4 damage to targets below half health. | Start |
| 🏋️ **Squire's drill** | +2 health to all Squires and +1 attack/+2 health to all Knights. | Start |
| ⚜️ **Early knighthood** | Squires are knighted at level 6 instead of 7, and Knights gain +1 attack and +2 health. | Lv 34 |
| 🐴 **Knight's oath** | While you have a Knight, all your other units gain +1 attack and +2 health. | Start |
| 🔭 **Scout** | One extra unit-offer reroll every round. | Start |
| ⚗️ **Fusion** | Merges grant 60% of the absorbed unit's stats instead of 50% (Squire merges keep their own escalating gains). | Start |
| 🎖️ **Veteran** | Units that didn't fight this round gain +3 health permanently. | Start |
| 🩹 **Field medic** | After every round, won or lost, recover 5% of your starting HP (10 of 200). | Start |
| 🪨 **Holdout** | While it's your last unit standing, it takes 2 less damage per hit. | Lv 6 |
| 🎣 **Long reach** | Lancers' Impale deals +3 damage. | Lv 11 |
| 🪶 **Fletching** | Archers +1 attack, and their Volley shoots for 25% more of their attack. | Start |
| 🎺 **War horn** | Heralds' Rally gives +4 more attack. | Lv 24 |
| 🩺 **Triage** | Medics' Mend heals 2 more, and once more each round. | Lv 15 |
| 🧊 **Thick barrier** | Wardens' Barrier shields 6 more. | Lv 21 |
| 🙏 **Devotion** ↻ | +6 health to all Acolytes, so Lifebond gives more. | Lv 40 |
| 🥋 **Duelist** | Skirmishers gain +2 attack and +3 health, and their Riposte deals +2 damage. | Lv 9 |
| 🏮 **Signal fire** | Beacons relay at ×0.5 more (×2 at level 1). | Lv 31 |
| ⚖️ **Vengeance** | Sentinels have +2 health and send back 15% more of each blow (35% at level 1). | Lv 48 |
| 🔨 **Whetstone** ↻ 🎯 | Choose one of your units: +2 attack, permanently. | Start |
| 🦾 **Iron skin** ↻ 🎯 | Choose one of your units: +5 health, permanently. | Start |
| 🎪 **Training grounds** | Levelling up a unit with gold costs 2 less. | Lv 61 |
| 🐕 **Underdog** | After a round you lose, all your units have +1 attack and +2 health for the next one. | Lv 60 |
| 🏪 **Market stall** | Merchants have +3 health, and earn 1 more gold if they're still standing. | Start |
| 🐖 **Piggy bank** | Hoarders count 8 more gold than you're holding. | Start |
| 🪧 **Wanted poster** ↻ | +2 attack and +1 health to all Bounty hunters. | Start |
| 🚔 **Armed escort** ↻ | +1 attack and +3 health to all Tax collectors, so they're still standing when the round ends. | Start |
| 🥇 **Gilded core** ↻ | +2 attack and +3 health to all Golden golems. | Start |

#### Gold (45)

| Upgrade | What it does | Unlock |
|---|---|---|
| 😤 **Battle fury** ↻ | +1 attack to every unit on your board. | Start |
| 📈 **Momentum** | For every 3 rounds your board wins, all units gain +1 attack. Stacks. | Start |
| 💢 **Desperate measures** | All units gain +1 attack for every fifth of your starting HP you've lost (40 of 200), up to +4. | Start |
| 👑 **Vanguard's edge** ↻ | The unit leading your row when each round starts gets +2 attack and +2 health. | Start |
| 💀 **Berserker's rally** | For every 3 of your Berserkers that die, all units gain +1 attack for the match (up to +2). | Lv 22 |
| 🌵 **Thorns** | Guards and Bulwarks reflect 2 damage to whoever hits them. | Start |
| 🚧 **Shield wall** | The unit leading your row when the round starts takes 1 less damage per hit, plus 1 less per Guard or Bulwark behind it. | Lv 7 |
| 🏯 **Bastion** | Guards, Bulwarks, Knights and Sentinels take 1 less damage per hit. | Start |
| 🍷 **Bloodthirst** | Strikers and Berserkers heal for half the damage they deal. | Start |
| 🔱 **Spearwall** | The unit leading your row when the round starts reflects 3 damage when hit and takes 1 less damage per hit. | Lv 4 |
| 🧰 **War chest** | Winning a round deals extra damage worth 8% of the starting HP (16 of 200) and heals you as much. | Start |
| 🎌 **Full ranks** | If every slot in your row is filled when the round starts, all units gain +1 attack. | Start |
| 🧭 **Tactician** | Each upgrade card can be rerolled twice instead of once. | Lv 44 |
| 🕯️ **Last light** | When only one of your units is left standing, it gains +2 attack for every ally that fell this round. | Lv 12 |
| 🌩 **Blitz** | Strikers charge every new enemy they meet, not just the first, and Charge deals +7. | Start |
| 👻 **Phantom** | Skirmishers gain +2 health and dodge one more blow each round, and their Riposte deals +2. | Start |
| 🍢 **Skewer** | Lancers' Impale reaches one unit deeper and deals 2 more. | Lv 30 |
| 🏹 **Broadhead arrows** | Archers' blows and arrows ignore 2 points of armour and do double damage to shields, and their Volley shoots for 50% more of their attack. | Start |
| 🏳️ **Banner of hope** | Heralds' Rally also gives the unit it lands on that much health. | Lv 28 |
| 💉 **Stimulant** | Each time a Medic mends, the unit it heals also gains +2 attack for the round. | Lv 29 |
| 🔮 **Aegis** | Wardens shield themselves with their Barrier too, so a Warden that steps up to the front is protected, and Barrier shields 4 more. | Lv 33 |
| 😇 **Blessing** | Acolytes' Lifebond also gives the unit it lands on +3 attack. | Lv 41 |
| 🎶 **Choir** ↻ | +1 attack and +3 health to all Support units (Herald, Medic, Warden, Acolyte, Beacon). | Start |
| 🏛️ **Phalanx** | The first two units in your row take 1 less damage per hit. | Start |
| ♾️ **Undying** | The unit at the back of your row survives the first blow that would kill it each round, on 1 health. | Lv 26 |
| 🐺 **Twin fangs** | Strikers and Berserkers gain +1 attack and +2 health for each other Striker or Berserker in your row (up to +3). | Lv 8 |
| 🦁 **Warlord** | Every unit gains +1 attack for every 4 upgrades you hold, this one included (up to +2). | Lv 5 |
| 🧛 **Bloodbond** | The unit leading your row when the round starts heals for a third of the damage it deals. | Lv 23 |
| 🥀 **Grievous wounds** | A unit your blows damage heals half as much for the rest of the round, from Mends and lifesteal alike. | Lv 32 |
| 🦔 **Spiked line** | Every unit reflects 1 damage to whoever hits it. | Lv 38 |
| 💥 **Opening salvo** | Every unit's first attack each round deals +3 damage. | Lv 14 |
| 🐢 **Rear guard** ↻ | The unit at the back of your row gains +4 attack and +8 health. | Start |
| 🥈 **Second line** ↻ | The second unit in your row gains +3 attack and +6 health. | Lv 17 |
| 🦐 **Mantis shrimp** | The unit leading your row when the round starts punches first in the round's opening exchange, and that first blow deals +3. | Lv 13 |
| 🪃 **Drill sergeant** ↻ 🎯 | Choose one of your units: it gains a level (even past the cap) and +2 attack, permanently. | Lv 18 |
| 🎓 **Field promotion** ↻ 🎯 | Choose one of your units: it gains 2 levels, even past the level cap. | Lv 36 |
| 💠 **Hero's mark** ↻ 🎯 | Choose one of your units: +3 attack and +6 health, permanently. | Start |
| 🪞 **Mirror image** 🎯 | Choose one of your units: a copy of it, at the same level, joins your row. Needs an empty slot. | Lv 53 |
| 🏷️ **Bargain** | The first card you buy each round costs 1 gold less. | Start |
| 💹 **Compound interest** | Interest pays +1 gold for every 4 you hold (not 6), up to +5 (not +2). | Lv 65 |
| 🧾 **War bonds** | Get 3 gold now, and 3 more at the start of each of the next 2 rounds. | Lv 63 |
| 🖋️ **Guild charter** ↻ | +1 attack and +2 health to all your Trade units. | Lv 62 |
| ⛏️ **Armour breaker** | Your units' blows ignore 2 points of armour and do double damage to shields. | Lv 66 |
| 🆘 **Last reserves** | Once, when a round leaves you below half of your starting health, you get 16 gold. | Lv 67 |
| 🎭 **Feint** | Skirmishers have +1 attack and +3 health, and gain +6 attack for the round each time they dodge a blow. | Lv 64 |

#### Prismatic (40)

| Upgrade | What it does | Unlock |
|---|---|---|
| 🤝 **United front** | +1 attack and +1 health to all your units for every 4 units on your row (+2/+2 with all 8). | Start |
| 🌊 **Overwhelm** | +1 attack to all units for every 2 enemy units you killed last round. | Start |
| 🩸 **Bloodpact** | All units gain +2 attack, but you lose 25% of your starting HP (50 of 200). | Lv 10 |
| 🎲 **Mixed formation** | +2 attack/+2 health to all units, if you have 5+ unit types. | Lv 16 |
| 🦅 **Legion** ↻ | +2 attack to every unit. | Start |
| 🏆 **Champion** | The unit leading your row when each round starts gains +3 attack and +5 health. | Start |
| 🗿 **Unbreakable** | Every unit has at least 1 armour (takes 1 less damage per hit). Doesn't add to armour a unit already has. | Start |
| 🪤 **Sabotage** | The enemy's front unit loses 6 attack at the start of each round. | Start |
| 🪬 **Unyielding** | Guards take 2 less damage per hit and gain +6 health. | Start |
| 🐂 **Rampage** | Berserkers gain +5 attack and +4 health, and their Overflow carries on in full and chains from enemy to enemy. | Start |
| 🥁 **War hymn** | Heralds' Rally gives +5 more attack, and as much health too. | Start |
| 🦂 **Piercing line** | Lancers' Impale deals +3 and reaches every unit behind the one they hit. | Start |
| 🌧️ **Rain of arrows** | Archers' Volley shoots for 75% more of their attack, and every arrow also hits the unit behind the enemy front for half. | Start |
| 💊 **Miracle** | Medics' Mend heals 5 more, and three more times each round. | Start |
| 🧿 **Lightwall** | Wardens' Barrier shields 6 more and covers two more units ahead of the one it lands on. | Start |
| 🫶 **Martyr** | Acolytes' Lifebond gives twice as much, and Acolytes gain +8 health. | Start |
| 🗽 **Reckoning** | Sentinels send back 40% more of each blow, and take 1 less damage per hit. | Start |
| 🗼 **Lighthouse** | Beacons relay at ×1 more (×2.5 at level 1; a chain still stops at ×3), and gain +3 attack and +10 health. | Start |
| 🐎 **Order of the realm** | Knights gain +6 attack, +12 health and 1 more armour. | Start |
| 🐪 **Trade route** | Merchants pay 2 more gold each. | Lv 55 |
| 🐉 **Dragon's hoard** | Hoarders count every 3 gold held instead of 5 (2 instead of 4 at Mastery), up to 4 more. | Lv 57 |
| 🤠 **Dead or alive** | Bounty hunters' kills have no cap, and each pays 1 more gold. | Lv 56 |
| 📒 **Iron ledger** | Your best Tax collector collects twice as much. | Lv 58 |
| 🏺 **Midas core** | A level bought with gold gives Golden golems 4× a level's stats (5× at Mastery), not 2× (3×). | Lv 59 |
| ⛰️ **Living fortress** | Bulwarks' Fortify works even if the Bulwark falls, so every Bulwark hardens every round, and it gives 2 more health. | Lv 37 |
| ⛪ **Sanctum** | Every support ability counts twice (Rally, Mend, Barrier, Lifebond), as if your row were all Support. Doesn't stack with that bonus. | Lv 42 |
| ⛓️ **Iron curtain** | Every unit starts each round with a shield of a tenth of its health (at least 2), so it keeps up as your units grow. | Lv 20 |
| 🗻 **Colossus** ↻ | Your highest-level unit (the front-most on a tie) gains +3 attack and +6 health. | Lv 25 |
| 🌅 **Golden age** ↻ | +1 attack and +2 health to all your units. | Start |
| 🦏 **Juggernaut** ↻ 🎯 | Choose one of your units: +5 attack and +10 health, permanently. | Start |
| 🏇 **Heroic legion** 🎯 | Choose one of your units: it and every other unit of its type gain 2 levels, even past the level cap. | Lv 47 |
| 🔆 **Vanguard's vow** | The unit leading your row when the round starts survives its first killing blow each round on 1 health, and takes 1 less damage per hit. | Lv 50 |
| 🌕 **Blood moon** | All your units heal for a quarter of the damage they deal. | Lv 45 |
| 🏔️ **Avalanche** | All your units' overkill carries on, in full, to the next enemy. | Lv 35 |
| 🪩 **Mirror shield** | Every unit reflects 2 damage to whoever hits it. | Lv 46 |
| 🌋 **Phoenix** | The first two units in your row each survive their first killing blow each round, on 1 health. | Lv 52 |
| ⚙️ **Ironclad** | Every unit takes 1 less damage per hit (a hit still deals at least 1). | Lv 49 |
| 🐑 **Golden fleece** | Each round you win deals extra damage worth 15% of the starting HP (30 of 200) and heals you 20% (40). | Lv 51 |
| 📜 **Battlefield commission** ↻ 🎯 | Choose one of your units: it gains 3 levels, even past the level cap. | Lv 39 |
| ✨ **Apotheosis** ↻ 🎯 | Choose one of your units: it gains 4 levels, even past the level cap. | Lv 54 |

<!-- /guide:upgrades -->
