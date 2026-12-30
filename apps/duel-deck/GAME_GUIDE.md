# Duel Deck: how the game works

**Snapshot of 2.1.0 (2026-12-30).** A plain-language guide to the game as it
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

1. **Both players start with a health pool**, 200 by default.
2. **Build phase.** You get gold, see 5 unit cards, and take the ones you
   want (the first each round is free, then 2🪙 each). A card goes into an empty slot, or onto a unit of the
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
- **Selling** a unit pays 1🪙 + 1 per 2 levels.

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
| Unit card | the first each round is free, then 2🪙, whatever its level |
| Extra reroll | 1, 2, 3… in the same round (first one free), back to 1 next round |
| Slot (5th to 8th) | 3, 5, 7, 9 |
| +1 income | 5, 8, 12, 17, 23… no limit |
| Luck (more level-2 and level-3 cards, 5 steps) | 8, 11, 14, 17, 20 (at the most: 30% level 1, 45% level 2, 25% level 3) |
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
  No upgrades are dealt during it;
  events, gold and the shop work as usual. Each day keeps your best win (most
  health left, then fewest rounds) and your closest loss, and a fight left
  part-way picks up again from the calendar (one at a time). Progression
  doesn't apply, and it earns no XP.
- **👻 Ghost duel:** play a real player's past match. Their rows arrive round
  by round exactly as they built them (with their upgrades), so
  the ghost can't react to you; past the end of its recording its last row
  keeps levelling at its pace. You're matched by rating (levels on your row at
  round 10, starting at 15, ±2 a duel); with too few players near it you get a
  CPU's match, labelled CPU. Normal XP, its own save. Your finished matches on
  standard settings (6+ rounds) are shared as ghosts under your username or
  "Guest", unless you turn sharing off on the Profile tab. Kept 3 weeks.
- **🏰 Gauntlet:** eight short fights in a row on one life (see below).
- **Tutorial:** a guided first match vs Easy, never saved.
- **Replay:** watch the last fight again.
- Matches save at the start of every build phase; Continue resumes them.

### The Gauntlet

A run of eight fights against the CPU on one pool of 100 health, which carries
from fight to fight. The 4th fight is a mini-boss and the 8th the final boss.

- **Start:** choose a tier (Bronze; Silver and Gold open once you win all
  eight on the tier below) and which upgrades you can be offered (as Unlocks
  in a match).
- **Before each fight:** choose between two opponents. Each shows its units,
  its health (25 at first, up to 100) and its reward. One of the two always
  gives a relic; the other gold (8 for the next fight), training (2 extra
  levels on your first card next fight) or rest (30 more health).
- **Opponents:** six themed ones (Raiders, Shield wall, Young order, Temple,
  Caravan, Pike line), each mostly dealt its own few units. Bosses break a
  rule: 🪞 the Mirror starts with every upgrade you carry; 🏛️ the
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
  **Upgrades** on/off, **Round events** on/off.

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
| **Striker** | 4/4 | **Charge:** Its first attack each round deals +3. | Charges each new enemy. |
| **Skirmisher** | 3/2 | **Evasion:** Dodges the first attack each round. | Dodges the first two attacks. |
| **Berserker** | 5/3 | **Overflow:** Half the damage beyond a kill, up to 3, hits the next enemy. | Carries on again if that kills. |
| **Lancer** | 3/5 | **Impale:** Its blows also hit the unit behind the enemy's front for 1. | Hits two units behind the front. |
| **Archer** | 3/3 | **Volley:** From second in line, shoots the enemy front for 75% of its ⚔ every exchange. | Shoots from anywhere behind the front. |

#### 🛡 Defense

| Unit | ⚔/♥ | Ability | At the level cap (Mastery) |
|---|---|---|---|
| **Guard** | 3/6 | **Bodyguard:** When it falls, the unit behind gains +2♥ for the round. | All your units gain it. |
| **Bulwark** | 1/11 | **Fortify:** Gains +1♥ for good each round it survives. | +1⚔ each time too. |
| **Sentinel** | 2/8 | **Retaliate:** Sends 20% of every blow back at the attacker. | Sends back 50%. |
| **Squire** | 1/3 | **Pass the torch:** When it falls, the unit behind gains +1⚔ for the round. | — |
| **Knight *(from a Squire at Lv7)*** | 11/19 | **Armour · Last rally:** Takes 1 less per hit. When it falls, all your units gain +1⚔ for the round. | Takes 2 less per hit. |

#### ✚ Support

| Unit | ⚔/♥ | Ability | At the level cap (Mastery) |
|---|---|---|---|
| **Herald** | 1/5 | **Rally:** The unit in front gains +3⚔ for the round. | Gives as much ♥ too. |
| **Medic** | 1/6 | **Mend:** Heals the unit in front 3♥ after each exchange, 3 times a round. | 5 times a round. |
| **Warden** | 1/6 | **Barrier:** The unit in front starts the round with a 4 shield. | The unit ahead of that one gets it too. |
| **Acolyte** | 1/8 | **Lifebond:** Gives half its ♥ to the unit in front for the round. | Gives +2⚔ too. |
| **Beacon** | 1/6 | **Relay:** Passes on the Rally, Mend, Barrier or Lifebond it gets to the unit in front, ×1.5 stronger. | Passes it on ×3 stronger. |

#### 💰 Trade

| Unit | ⚔/♥ | Ability | At the level cap (Mastery) |
|---|---|---|---|
| **Merchant** | 1/6 | **Trade:** Earns 1 gold a round, 2 if still standing. | Earns 2 more. |
| **Hoarder** | 2/5 | **Hoard:** +1⚔ +2♥ for every 4 gold you hold, up to +5⚔. | For every 3 gold. |
| **Bounty hunter** | 4/4 | **Bounty:** Each kill pays 1 gold, up to 3 kills a round. | 2 gold a kill. |
| **Tax collector** | 2/7 | **Collect:** Earns 2 gold if still standing. Your other Tax collectors earn 1 each. | Earns 1 more. |
| **Golden golem** | 3/8 | **Gilded:** A level bought with gold gives ×2 stats. | ×3 stats. |

<!-- /guide:units -->

## Appendix B: upgrades

"Start" means open from level 1; "Lv N" is the track level that unlocks it.
↻ can be taken more than once; 🎯 asks you to choose one of your units.

<!-- guide:upgrades -->

#### Silver (36)

| Upgrade | What it does | Unlock |
|---|---|---|
| 🛡️ **Reinforced plating** ↻ | Guards and Bulwarks: +3♥. | Start |
| 🗡️ **Sharpened edge** ↻ | Strikers and Berserkers: +2⚔ +1♥. | Start |
| ⚡ **Adrenaline** ↻ | Berserkers: +3⚔ +2♥. | Start |
| 🪖 **Iron will** ↻ | Bulwarks: +1⚔ +4♥. | Start |
| 🔪 **Precision strikes** ↻ | Strikers: +2⚔ +3♥. | Start |
| 🚩 **Last stand** ↻ | Your front unit right now gains +5♥ for good. | Start |
| 🏹 **First strike** | A Striker's first swing each round lands first. If it kills, no blow comes back. | Lv 2 |
| 🪓 **Cleave** | Berserkers: +1⚔, and all of Overflow's damage carries on (not half, no limit). | Lv 19 |
| 🦇 **Lifesteal** | Skirmishers: +1⚔, and they heal for all the damage they deal. | Lv 3 |
| ⚔️ **Executioner** | All your units deal +4 damage to targets below half health. | Start |
| 🏋️ **Squire's drill** | Squires: +2♥. Knights: +1⚔ +2♥. | Start |
| ⚜️ **Early knighthood** | Squires become Knights at level 6, not 7. Knights: +1⚔ +2♥. | Lv 34 |
| 🐴 **Knight's oath** | While you have a Knight, your other units have +1⚔ +2♥. | Start |
| 🔭 **Scout** | 1 more free reroll of your cards each round. | Start |
| ⚗️ **Fusion** | Merging gives 60% of the added unit's stats, not 50%. Squires keep their own growth. | Start |
| 🎖️ **Veteran** | Units that didn't fight this round gain +3♥ for good. | Start |
| 🩹 **Field medic** | Heals you 5% of starting ♥ after every round. | Start |
| 🪨 **Holdout** | Your last unit standing takes 2 less per hit. | Lv 6 |
| 🎣 **Long reach** | Lancers' Impale deals +3. | Lv 11 |
| 🪶 **Fletching** | Archers: +1⚔, and Volley deals 25% more of their ⚔. | Start |
| 🎺 **War horn** | Heralds' Rally gives +4⚔ more. | Lv 24 |
| 🩺 **Triage** | Medics' Mend heals 2♥ more, once more a round. | Lv 15 |
| 🧊 **Thick barrier** | Wardens' Barrier blocks 6 more. | Lv 21 |
| 🙏 **Devotion** ↻ | Acolytes: +6♥, so Lifebond gives more. | Lv 40 |
| 🥋 **Duelist** | Skirmishers: +2⚔ +3♥, and they strike back for +2. | Lv 9 |
| 🏮 **Signal fire** | Beacons relay ×0.5 stronger. | Lv 31 |
| ⚖️ **Vengeance** | Sentinels: +2♥, and they send back 15% more of each blow. | Lv 48 |
| 🔨 **Whetstone** ↻ 🎯 | Choose a unit: +2⚔ for good. | Start |
| 🦾 **Iron skin** ↻ 🎯 | Choose a unit: +5♥ for good. | Start |
| 🎪 **Training grounds** | Levelling a unit with gold costs 2 less. | Lv 61 |
| 🐕 **Underdog** | All your units: +1⚔ +2♥ in the round after a loss. | Lv 60 |
| 🏪 **Market stall** | Merchants: +3♥, and 1 more gold if still standing. | Start |
| 🐖 **Piggy bank** | Hoarders count 8 more gold than you hold. | Start |
| 🪧 **Wanted poster** ↻ | Bounty hunters: +2⚔ +1♥. | Start |
| 🚔 **Armed escort** ↻ | Tax collectors: +1⚔ +3♥. | Start |
| 🥇 **Gilded core** ↻ | Golden golems: +2⚔ +3♥. | Start |

#### Gold (45)

| Upgrade | What it does | Unlock |
|---|---|---|
| 😤 **Battle fury** ↻ | All your units: +1⚔. | Start |
| 📈 **Momentum** | All your units: +1⚔ for every 3 rounds you win. | Start |
| 💢 **Desperate measures** | All your units: +1⚔ for every 20% of starting ♥ you've lost, up to +4. | Start |
| 👑 **Vanguard's edge** ↻ | The unit leading your row each round: +2⚔ +2♥. | Start |
| 💀 **Berserker's rally** | All your units: +1⚔ for every 3 Berserkers you lose, up to +2. | Lv 22 |
| 🌵 **Thorns** | Guards and Bulwarks deal 2 damage to whoever hits them. | Start |
| 🚧 **Shield wall** | The unit leading your row takes 1 less per hit, and 1 less again for each Guard or Bulwark behind it. | Lv 7 |
| 🏯 **Bastion** | Guards, Bulwarks, Knights and Sentinels take 1 less per hit. | Start |
| 🍷 **Bloodthirst** | Strikers and Berserkers heal for half the damage they deal. | Start |
| 🔱 **Spearwall** | The unit leading your row takes 1 less per hit and deals 3 damage to whoever hits it. | Lv 4 |
| 🧰 **War chest** | Each round you win takes 8% of starting ♥ more from the enemy and heals you as much. | Start |
| 🎌 **Full ranks** | All your units: +1⚔ while every slot on your row is filled. | Start |
| 🧭 **Tactician** | Reroll each upgrade card twice, not once. | Lv 44 |
| 🕯️ **Last light** | Your last unit standing: +2⚔ for each ally that fell this round. | Lv 12 |
| 🌩 **Blitz** | Strikers use Charge on every new enemy, and it deals +7. | Start |
| 👻 **Phantom** | Skirmishers: +2♥, 1 more dodge each round, and they strike back for +2. | Start |
| 🍢 **Skewer** | Lancers' Impale deals +2 and hits one unit deeper. | Lv 30 |
| 🏹 **Broadhead arrows** | Archers ignore 2 armour, do double damage to shields, and Volley deals 50% more of their ⚔. | Start |
| 🏳️ **Banner of hope** | Heralds' Rally also gives as much ♥ as ⚔. | Lv 28 |
| 💉 **Stimulant** | Each Mend also gives +2⚔ for the round. | Lv 29 |
| 🔮 **Aegis** | Wardens' Barrier blocks 4 more and covers the Warden too. | Lv 33 |
| 😇 **Blessing** | Acolytes' Lifebond also gives +3⚔. | Lv 41 |
| 🎶 **Choir** ↻ | Support units: +1⚔ +3♥. | Start |
| 🏛️ **Phalanx** | Your first two units take 1 less per hit. | Start |
| ♾️ **Undying** | Your back unit survives its first killing blow each round, on 1♥. | Lv 26 |
| 🐺 **Twin fangs** | Strikers and Berserkers: +1⚔ +2♥ for each other one on your row, up to three. | Lv 8 |
| 🦁 **Warlord** | All your units: +1⚔ for every 4 upgrades you hold, up to +2. | Lv 5 |
| 🧛 **Bloodbond** | The unit leading your row heals for a third of the damage it deals. | Lv 23 |
| 🥀 **Grievous wounds** | Enemies you damage heal half as much for the rest of the round. | Lv 32 |
| 🦔 **Spiked line** | All your units deal 1 damage to whoever hits them. | Lv 38 |
| 💥 **Opening salvo** | Each unit's first attack of the round deals +3. | Lv 14 |
| 🐢 **Rear guard** ↻ | Your back unit: +4⚔ +8♥. | Start |
| 🥈 **Second line** ↻ | The second unit on your row: +3⚔ +6♥. | Lv 17 |
| 🦐 **Mantis shrimp** | The unit leading your row strikes first in the round, and that blow deals +3. | Lv 13 |
| 🪃 **Drill sergeant** ↻ 🎯 | Choose a unit: +1 level and +2⚔, even past the cap. | Lv 18 |
| 🎓 **Field promotion** ↻ 🎯 | Choose a unit: +2 levels, even past the cap. | Lv 36 |
| 💠 **Hero's mark** ↻ 🎯 | Choose a unit: +3⚔ +6♥ for good. | Start |
| 🪞 **Mirror image** 🎯 | Choose a unit: a copy at the same level joins your row. Needs an empty slot. | Lv 53 |
| 🏷️ **Bargain** | The first card you pay for each round costs 1 gold less. | Start |
| 💹 **Compound interest** | Interest pays 1 gold for every 4 you hold (not 6), up to 5 (not 2). | Lv 65 |
| 🧾 **War bonds** | 3 gold now, and 3 more in each of the next 2 rounds. | Lv 63 |
| 🖋️ **Guild charter** ↻ | Trade units: +1⚔ +2♥. | Lv 62 |
| ⛏️ **Armour breaker** | Your units ignore 2 armour and do double damage to shields. | Lv 66 |
| 🆘 **Last reserves** | 16 gold, once, when a round leaves you below 50% of starting ♥. | Lv 67 |
| 🎭 **Feint** | Skirmishers: +1⚔ +3♥, and +6⚔ for the round each time they dodge. | Lv 64 |

#### Prismatic (40)

| Upgrade | What it does | Unlock |
|---|---|---|
| 🤝 **United front** | All your units: +1⚔ +1♥ for every 4 units on your row. | Start |
| 🌊 **Overwhelm** | All your units: +1⚔ for every 2 enemies you killed last round. | Start |
| 🩸 **Bloodpact** | All your units: +2⚔. Costs 25% of starting ♥ now. | Lv 10 |
| 🎲 **Mixed formation** | All your units: +2⚔ +2♥ while your row has 5 or more unit types. | Lv 16 |
| 🦅 **Legion** ↻ | All your units: +2⚔. | Start |
| 🏆 **Champion** | The unit leading your row each round: +3⚔ +5♥. | Start |
| 🗿 **Unbreakable** | Your units without armour take 1 less per hit. | Start |
| 🪤 **Sabotage** | The enemy's front unit starts each round with 6 less ⚔. | Start |
| 🪬 **Unyielding** | Guards: +6♥, and they take 2 less per hit. | Start |
| 🐂 **Rampage** | Berserkers: +5⚔ +4♥. Overflow carries all its damage, from enemy to enemy. | Start |
| 🥁 **War hymn** | Heralds' Rally gives +5⚔ more, and as much ♥ as ⚔. | Start |
| 🦂 **Piercing line** | Lancers' Impale deals +3 and hits every unit behind the front. | Start |
| 🌧️ **Rain of arrows** | Archers' Volley deals 75% more of their ⚔. Each arrow also hits the unit behind for half. | Start |
| 💊 **Miracle** | Medics' Mend heals 5♥ more, 3 more times a round. | Start |
| 🧿 **Lightwall** | Wardens' Barrier blocks 6 more and also covers the two units further ahead. | Start |
| 🫶 **Martyr** | Acolytes: +8♥, and Lifebond gives twice as much. | Start |
| 🗽 **Reckoning** | Sentinels send back 40% more of each blow and take 1 less per hit. | Start |
| 🗼 **Lighthouse** | Beacons: +3⚔ +10♥, and they relay ×1 stronger (×3 at most). | Start |
| 🐎 **Order of the realm** | Knights: +6⚔ +12♥, and they take 1 less per hit. | Start |
| 🐪 **Trade route** | Each Merchant earns 2 more gold a round. | Lv 55 |
| 🐉 **Dragon's hoard** | Hoarders need 1 less gold for each bonus and can gain 4 more. | Lv 57 |
| 🤠 **Dead or alive** | Bounty hunters: no limit on kills paid, and 1 more gold for each. | Lv 56 |
| 📒 **Iron ledger** | Your best Tax collector collects twice as much. | Lv 58 |
| 🏺 **Midas core** | Golden golems get 2 more levels' worth of stats from each gold level: ×4, or ×5 mastered. | Lv 59 |
| ⛰️ **Living fortress** | Bulwarks' Fortify gives 2♥ more, and works even if they fall. | Lv 37 |
| ⛪ **Sanctum** | Rally, Mend, Barrier and Lifebond count twice. Doesn't add to Sanctuary. | Lv 42 |
| ⛓️ **Iron curtain** | Each unit starts the round with a shield worth a tenth of its base ♥ (at least 2). | Lv 20 |
| 🗻 **Colossus** ↻ | Your highest-level unit: +3⚔ +6♥. | Lv 25 |
| 🌅 **Golden age** ↻ | All your units: +1⚔ +2♥. | Start |
| 🦏 **Juggernaut** ↻ 🎯 | Choose a unit: +5⚔ +10♥ for good. | Start |
| 🏇 **Heroic legion** 🎯 | Choose a unit: every unit of its type gains 2 levels, even past the cap. | Lv 47 |
| 🔆 **Vanguard's vow** | The unit leading your row takes 1 less per hit and survives its first killing blow each round, on 1♥. | Lv 50 |
| 🌕 **Blood moon** | All your units heal for a quarter of the damage they deal. | Lv 45 |
| 🏔️ **Avalanche** | All your units: damage beyond a kill carries on to the next enemy. | Lv 35 |
| 🪩 **Mirror shield** | All your units deal 2 damage to whoever hits them. | Lv 46 |
| 🌋 **Phoenix** | Your first two units each survive their first killing blow each round, on 1♥. | Lv 52 |
| ⚙️ **Ironclad** | All your units take 1 less per hit. | Lv 49 |
| 🐑 **Golden fleece** | Each round you win takes 15% of starting ♥ more from the enemy and heals you 20% of starting ♥. | Lv 51 |
| 📜 **Battlefield commission** ↻ 🎯 | Choose a unit: +3 levels, even past the cap. | Lv 39 |
| ✨ **Apotheosis** ↻ 🎯 | Choose a unit: +4 levels, even past the cap. | Lv 54 |

<!-- /guide:upgrades -->
