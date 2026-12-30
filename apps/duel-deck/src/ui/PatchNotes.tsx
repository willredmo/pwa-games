import { IS_PREVIEW } from "../channel";

// Patch notes: what changed in each released version, newest first, shown from
// the title screen. Written for players: what they'll notice, not how it's built.
//
// New notes go in the draft at the top while work is under way (the user's
// call, 2026-11-12): live players never see a draft, while preview builds
// (`pnpm run phone`) and dev show it, marked as such. Only when the user says
// the changes are done does the draft become a release: give it the new
// version (bump package.json to match) and the date, and drop `draft`.

interface Release {
  version: string;
  date: string;
  notes: string[];
  /** Not released yet: hidden from players on the live site. */
  draft?: boolean;
}

export const PATCH_NOTES: Release[] = [
  {
    version: "2.1.4",
    date: "",
    draft: true,
    notes: [],
  },
  {
    version: "2.1.3",
    date: "2026-12-30",
    notes: ["🧍 Units breathe and move while standing on Medium graphics too, not just High.", "🏃 Units no longer stand frozen for a few seconds when a match opens."],
  },
  {
    version: "2.1.2",
    date: "2026-12-30",
    notes: ["🥁 A new end to every round: your survivors strike the enemy's health bar one after another, then each unit celebrates in its own way.", "💚 Health you get back is shown in green on your bar.", "💧 Fallen units rise back out of their puddles for the next round.", "👉 Upgrades that go to one unit no longer open a second screen: tap the unit on your board, then confirm. \"← Upgrades\" takes you back to the cards.", "🛡️ Every class has its own colour and badge: Attack orange, Defense blue, Support green, Trade gold. Cards also name the class, and units on the board wear the badge.", "🎁 A big green \"1 FREE\" beside your gold and a green box around the cards mean you can take any one of them for free. After that, every card shows its price.", "❄️ Freezing a card sends a wave of ice across it from the top right, and the unit inside stops moving until you thaw it. Every frozen card cracks its own way.", "👀 While you plan, only your own army shows in full. Tap the strip at the top to see the enemy's.", "⚔️ Battles are quicker: less waiting between attacks at normal speed, and hits knock units back and shake the screen much less.", "🎨 On a unit's info card, attack is gold and health is green, the same as on the board.", "💔 Winning or losing a round now shows on the health bars: the piece of health that was lost breaks off, in place of the text across the screen.", "🖌️ New battle animations: every hit, ability and most upgrades have their own brush-stroke effect, so you can see what did what. Big hits slash across, and a killing blow stops the fight for a moment.", "⚡ Battles and picking cards run much smoother on phones.", "📱 On phones, the big rows in battle use two lines, so names, levels and attack no longer run into each other."],
  },
  {
    version: "2.1.1",
    date: "2026-12-30",
    notes: ["👆 The reroll buttons under upgrade cards are as wide as the cards, so they're easier to tap.", "🎨 On upgrade cards, the \"Now\" line is green when it helps units you have and red when it does nothing yet.", "🧹 The empty front slot no longer has a label.", "📜 Round events have their own look: paper notes on a wooden board, so they're easy to tell from upgrades."],
  },
  {
    version: "2.1.0",
    date: "2026-12-30",
    notes: [
      "🎁 Your first card every round is free, so you can always do something, even with no gold.",
      "🍀 New in the shop: Luck. Each step deals you more level-2 and level-3 cards, and every card still costs the same. It replaces buying level-2 cards.",
      "🏷️ Selling a unit pays 1 gold less. Bargain now takes 1 gold off the first card you pay for.",
      "🖌️ New look: every unit is redrawn in ink, with new attacks, abilities and mastered looks.",
      "💧 Fallen units melt into a puddle of their own colours.",
      "📱 The Run tab no longer slides sideways on small phones.",
    ],
  },
  {
    version: "2.0.3",
    date: "2026-12-25",
    notes: [
      "👀 Empty slots are easy to see: dark with a dashed edge, blue for the front slot and gold for the one you can buy.",
      "⚡ Lighter backgrounds for smoother play: a simpler campfire (still on Low graphics), and the victory confetti falls once instead of forever.",
    ],
  },
  {
    version: "2.0.2",
    date: "2026-12-25",
    notes: [
      "🎺 A new Herald: a royal trumpeter who plays a three-note fanfare when she rallies, with new mastered and defeat looks.",
    ],
  },
  {
    version: "2.0.1",
    date: "2026-12-25",
    notes: [
      "🔥 A proper campfire on the home screen: layered flames, embers, sparks and smoke, with more detail on the tents, hills and ground.",
      "🧵 Every unit has texture: brushed steel, woven cloth, wood grain, strands of hair, cracked stone. Matches are fought on paving stones.",
    ],
  },
  {
    version: "2.0.0",
    date: "2026-12-25",
    notes: [
      "🏕️ A new home screen: your units camped at dusk, one big button to carry on where you left off, and four tabs along the bottom (Play, Run, Collection, Profile). Sound, style, graphics and your account are under Profile.",
      "⚔️ Every new match starts from one sheet: CPU, online or one phone, your opponent, the match length, and the rest of the rules in one line you can open.",
      "🛡️ A new build screen: each unit is one clear line with bigger numbers, the two front units always stand face to face, health bars are at the top, and there's one big Battle button.",
      "👆 Tap the open slot on your row to buy it. With big rows, the enemy's queue folds into a strip; tap it to open it.",
      "⚔️ In battle, both health bars stay at the top, and the rows grow as units fall.",
      "🏁 A new result screen: both sides' health round by round, the round that turned the match, your best unit, and after a loss, one thing to try next time.",
      "🎨 Every other screen has the new look too: Gauntlet, daily fight, Codex, progression and upgrades.",
      "🎖️ Commanders are switched off. They made the game more complicated than it needed to be. A match you had going carries on without them.",
      "📖 Unit and upgrade texts are much shorter.",
      "🔎 In a match, a unit's text shows its real numbers right now, with its level and your upgrades counted in, and your upgrades say what they're doing (\"Now: +2⚔ · 9 units\").",
      "Fixed: the old characters no longer flash up for a second when the game loads.",
      "Fixed: coming back to a match that was waiting on your upgrade choice could show a blank screen.",
    ],
  },
  {
    version: "1.31.0",
    date: "2026-12-22",
    notes: [
      "🎖️ Commanders are reworked. Each one is a drawn character now, bends a rule for the whole match, and has a power you fire from the build screen: ready from round 3, then again 5 rounds after each use. Tap your commander's button beside Undo to see it and use it. When the enemy fires theirs, a banner says what it does.",
      "⚓ Captain: your front unit has +2 attack and +4 health, but your back unit has 1 less attack. Power, 💥 Broadside: your front unit strikes first this round, and its first blow hits twice as hard.",
      "📦 Quartermaster: a 5th slot from the start, but a hand of 4 cards. Power, Resupply: a new hand of 5 cards, all unit types already in your row, and the first one you take is free.",
      "🏦 Banker: +1 interest for every 5 gold you hold, up to +3, but no catch-up gold. Power, 💰 Loan: +10 gold now, then 2 less income for the next 5 rounds.",
      "🥁 Drillmaster: your units can merge up to 2 levels past the level cap. Power, Double time: your lowest-level unit gains a level.",
      "⛪ Chaplain: Support abilities are 2 stronger and Sanctuary needs 4 Support units, but your Attack units have 1 less attack. Power, ✨ Miracle: this round each of your units that falls stands back up once, with a third of its health.",
      "🦝 Scavenger: selling pays a unit's level plus 1, and a lost round pays 1 gold. Power, Loot: this round each enemy you defeat pays 1 gold, up to 2.",
      "🎰 Gambler: 2 free rerolls a round, but no freezing. Power, 🎲 All in: this round the loser takes double damage, you or them.",
      "♟️ Strategist: your upgrade choices are one rarity higher, but come every 4 rounds instead of 3. Power, Ambush: this round the enemy's class bonus is off, and its upgrades do nothing for its front unit.",
      "🌸 Kawaii has its own look: half the units get soft cat ears, whiskers and a little bell, the other half long bunny ears (the Tax collector's pop out of his top hat), all with sparkly eyes and blush. Ears twitch, flatten when hit, and units bounce happily as they attack.",
      "🌸 In Kawaii, hits burst into hearts and sparkles, and a defeated unit springs up, spins and pops into hearts.",
      "🩸 Bloody has its own look too, and it gets worse as a unit loses health: a scratch at first, then a split brow pouring down the face, a soaked chest and bloody weapon, a lost arm from half health and a lost leg near the end, bleeding from the stumps into a growing pool.",
      "🩸 In Bloody, hits spray more blood and splatter the board, a defeated unit falls apart (its weapon, gear and limbs flying), and it leaves a pool of blood behind.",
      "The Herald's hair and horn are tidied up: a neat ponytail, the horn at her hip.",
      "Fixed: a unit that died sometimes stood back up on 0 health until the next unit stepped up (for example a Sentinel whose Retaliate fired as it fell).",
      "🎨 A style now only dresses your own units: the CPU's stay as they are. Online, the other player sees your style on your units, and you see theirs.",
    ],
  },
  {
    version: "1.30.0",
    date: "2026-12-21",
    notes: [
      "🏹 New attack unit, the Archer (3⚔ 3♥). Volley: from second in line she shoots over your front unit at the enemy front every exchange, for 75% of her attack. Anywhere else she fights like anyone else. Mastered, she shoots from any spot behind the front.",
      "Arrows can't be dodged and don't use up a Skirmisher's dodge, but a Sentinel's Retaliate answers each one.",
      "Three Archer upgrades, open from the start: 🪶 Fletching (silver: +1 attack, Volley +25% of her attack), 🏹 Broadhead arrows (gold: her blows and arrows ignore 2 armour and do double to shields, Volley +50%) and 🌧️ Rain of arrows (prismatic: Volley +75%, and every arrow also hits the unit behind the enemy front for half).",
      "The CPU no longer throws away a unit its own upgrades are built around to make room for a bigger one.",
      "New unit art for every unit: each one is a little character now, with swinging arms, its own attack, its own way of using its ability and its own death, and a gold look once mastered. The Hoarder wears a pig onesie, the Golden golem is a happy gold bar, and the Warden is an old wizard with a starry hat and a spellbook.",
      "Every death is its own: the Guard drops his sword and shield, the Medic's potion shatters and spills before she faints, the Lancer's lance clatters down as he sinks to his knees, the Golden golem melts into a puddle of gold, and more.",
      "The two front units now share one taller middle row, side by side, so they face and swing at each other. Hovering or long-pressing a unit shows it large on its card, and offer cards show bigger units.",
      "Bloody and Kawaii work on the new units too: wounds as they lose health, and your units turn pink with a bow in Kawaii.",
      "Swords and axes leave a slash trail as they swing.",
      "On High graphics the units on the board are drawn at full detail.",
      "A unit at the level cap gets a gold trim on its card.",
      "🏰 Gauntlet: upgrades now come only from winning. After each win choose 1 of 3, and keep every upgrade you win to the end of the run. Fights deal no upgrades, and you no longer keep a unit: every fight starts from an empty row. Training now gives your first card in the next fight 2 extra levels, and the Mirror brings every upgrade you carry.",
      "📅 The daily challenge is a whole fight now, like one of the Gauntlet's: a themed opponent with its own health, round after round until one of you runs out. Everyone gets the same opponent, the same 7 unit types to be dealt and the same 4 upgrades each day: choose 2 before the fight and hold them all match. Hard days are boss fights.",
      "Your best result for each day is kept: the most health left, then the fewest rounds. Leave mid-fight and pick it up again from the calendar.",
    ],
  },
  {
    version: "1.29.0",
    date: "2026-12-17",
    notes: [
      "👻 Ghost duels: play a real player's past match, any time. Their rows come in round by round exactly as they built them. A ghost can't react to you, but it plays the way a person did.",
      "You're matched with a ghost about as strong as you. Win to move your rating up, lose and it moves down. When there aren't enough players near you, you play a CPU's match instead, labelled CPU.",
      "Your own finished matches on standard settings become ghosts for others, under your username (or \"Guest\"). Don't want that? Turn off \"Share my matches as ghosts\" in ⚙️ Settings.",
      "A ghost duel earns XP like any match and saves itself separately, so you can leave and come back.",
    ],
  },
  {
    version: "1.28.1",
    date: "Dec 17, 2026",
    notes: [
      "Tax collectors no longer take gold from your opponent. If one is still standing when the round ends, you earn 2 more gold next round (up to 4 as it levels), and every other one standing earns you 1. Iron ledger doubles what your best one collects.",
    ],
  },
  {
    version: "1.28.0",
    date: "Dec 17, 2026",
    notes: [
      "🏰 The Gauntlet: eight short fights in a row on one life. Your health carries over, with a little healing after each win. The 4th and 8th fights are bosses.",
      "Before each fight you choose between two opponents, and see what each one plays and what beating it gives you: a relic, gold, levels or a bigger heal.",
      "After a win you keep one unit (at half its levels) and one upgrade. Your commander and your relics stay for the whole run.",
      "Nine relics: small perks that last the run, like 🗡️ +1 attack for all your units, 🏕️ one more slot or 📿 1 more gold a round.",
      "Four bosses that break the rules: 🪞 the Mirror starts with your own unit, 🏛️ the Tax Office takes 1 gold from you every round, 🏯 the Wall has Iron Line from the start, and 🐝 the Swarm has all 8 slots open.",
      "Win all eight on Bronze to open Silver, then Gold. A run earns XP for every fight you won, and saves itself separately from your other matches.",
    ],
  },
  {
    version: "1.27.1",
    date: "Dec 17, 2026",
    notes: [
      "The gold and gains your units earned in a round now wait until you've chosen your upgrade or event. They used to play behind that screen, where you couldn't see them.",
    ],
  },
  {
    version: "1.27.0",
    date: "Dec 17, 2026",
    notes: [
      "Round events: about every 4th round (4, 8, 13, 16…), you and your opponent see the same 3 offers and take one each. Whoever is behind on health picks first, and what they take is gone.",
      "Nine offers: 💎 6 gold, ⛏️ 1 more gold every round, ⛺ 20% of your health back, 🚩 a free slot, 🌠 2 extra levels on the next card you buy, 🏅 a level for your front unit, 🎁 a free silver upgrade, 🏷️ triple gold for the next unit you sell, and 🍖 +4 attack and +8 health for your whole row this round.",
      "Online, the first to pick has 20 seconds. In pass and play you both pick before the phone is covered.",
      "Don't want them? Turn Round events off in the match settings.",
    ],
  },
  {
    version: "1.26.0",
    date: "Dec 17, 2026",
    notes: [
      "Commanders: before round 1, pick 1 of 3 for a perk that lasts the whole match. Your opponent picks one too, in duels, pass and play and against the computer.",
      "For your row: ⚓ Captain (front unit +1 attack, +2 health), 📦 Quartermaster (start with a 5th slot), 🥁 Drillmaster (merges give 58%, not 50%) and ⛪ Chaplain (Support abilities are 2 stronger).",
      "For your gold and cards: 🏦 Banker (more interest, up to +3), 🦝 Scavenger (1 gold for defeating 6 enemies in a round, and units sell for more), 🎰 Gambler (2 free rerolls a round) and 🗺️ Strategist (first upgrade in round 2, and 2 more gold to start).",
      "All eight are in the Codex. Don't want them? Turn Commanders off in the match settings.",
    ],
  },
  {
    version: "1.25.0",
    date: "Dec 17, 2026",
    notes: [
      "🤝 Pass and play: two players, one phone. Build your row in secret, pass the phone, then watch the battle together. Whoever builds second goes first next round, so it changes hands once a round.",
      "Type your names before you start. The match saves itself, separately from your match against the computer. It earns no XP.",
      "Hosting a duel shows a QR code: your opponent points their camera at it to join.",
    ],
  },
  {
    version: "1.24.0",
    date: "Dec 17, 2026",
    notes: [
      "14 new upgrades. Six are open to everyone, and eight are new levels 60 to 67 on the track.",
      "For your gold: 🏷️ Bargain (the first card each round costs 1 less), 🎪 Training grounds (gold levels cost 2 less), 💹 Compound interest (+1 for every 4 gold held, up to +5) and 🧾 War bonds (3 gold now, and 3 more in each of the next 2 rounds).",
      "For Trade units: 🏪 Market stall, 🐖 Piggy bank, 🪧 Wanted poster, 🚔 Armed escort and 🥇 Gilded core, one for each of them, and 🖋️ Guild charter for them all.",
      "For coming back: 🐕 Underdog (+1 attack and +2 health to all the round after a loss) and 🆘 Last reserves (16 gold, once, when a round leaves you below half health).",
      "⛏️ Armour breaker ignores 2 armour and does double damage to shields: the answer to Iron Line, Wardens and Knights. 🎭 Feint gives Skirmishers +6 attack for the round each time they dodge.",
    ],
  },
  {
    version: "1.23.0",
    date: "Dec 17, 2026",
    notes: [
      "Catch-up gold: winning a round no longer pays 2 gold. Instead, if you lose a round and are well behind on health (30 of 200), you get 2 gold next round. Matches run a few rounds longer and end closer.",
      "Tax collectors: extra ones are worth having now. Your best one still levies the enemy, and every other one left standing earns you 1 gold.",
      "Hoarder: +1 attack and +2 health for every 4 gold you hold (was 5), up to +5 attack (was +4).",
      "Upgrades moved to gold: Field promotion, Berserker's rally (now up to +2), Shield wall, Vanguard's edge, Phantom (also +2 health), Blitz, Warlord and Mirror image. Battlefield commission is now prismatic.",
      "Toned down: Apotheosis gives 4 levels (was 5), Golden age +1 attack and +2 health (was +4), Legion +2 attack (no health), United front +1/+1 for every 4 units, Drill sergeant 1 level and +2 attack.",
      "Improved: Field medic heals 5% of your starting health after every round, won or lost. War chest and Golden fleece hit and heal harder, and grow with the match's starting health. Living fortress, Vengeance, Lifesteal, War horn, Skewer, Cleave, Aegis and Desperate measures are all stronger.",
      "Gold coins are gold on every phone, and the Level button shows one coin, not two.",
    ],
  },
  {
    version: "1.22.1",
    date: "Dec 17, 2026",
    notes: [
      "🔥 Hard now fields units from round 1. It was saving its gold and leaving its row empty for the first four rounds, so expect a much tougher fight.",
      "Online: a unit placed in a newly bought 6th, 7th or 8th slot could be missing on the other player's phone for a round, so the two could disagree about health and even about who won. Fixed. Both players need this version.",
    ],
  },
  {
    version: "1.22.0",
    date: "Dec 5, 2026",
    notes: [
      "New match setting, Unlocks: 🔒 Yours (as before: you get what you've unlocked, the CPU gets everything), ⚖️ Even (the CPU only gets what you've unlocked too) or 🔓 All (every upgrade open to both). CPU matches only; online, each player gets their own unlocks.",
      "Trade balance: only your best Tax collector levies, at most 3 a round (they used to add up and could leave the enemy with no income). Mastery levies 1 more, not 3.",
      "Merchants add instead of multiply: 1 (+1 every 4 levels), +1 if standing, +2 at Mastery. 🐪 Trade route gives +2 each.",
      "Trade units and the Trade Guild earn at most 10🪙 a round together.",
      "📒 Iron ledger: you earn twice the levy, but the enemy still loses it only once.",
      "Gold levels at or past the level cap cost 2🪙 more for each level over it.",
      "Online duels need both players on this version.",
    ],
  },
  {
    version: "1.21.0",
    date: "Dec 5, 2026",
    notes: [
      "Every Trade unit has a prismatic upgrade: 🐪 Trade route (Merchants pay double), 🤠 Dead or alive (Bounty hunter kills have no cap and pay 1 more), 🐉 Dragon's hoard (Hoarders count every 3 gold), 📒 Iron ledger (the levy is doubled) and 🏺 Midas core (gold levels give Golden golems 4× a level's stats).",
      "⭐ Progression: the track goes to level 59, one new Trade prismatic a level from 55. XP you earned past level 54 counts, so you may unlock some straight away.",
    ],
  },
  {
    version: "1.20.0",
    date: "Dec 5, 2026",
    notes: [
      "A bought upgrade costs 8, 12 or 16🪙 by the round's rarity (silver, gold, prismatic), and once bought you take one: backing out with your gold is Easy mode only.",
      "Extra unit rerolls cost 1 more each in the same round (1, 2, 3…), back to 1 next round.",
      "Unit cards say what the ability does, including the Trade units' gold abilities.",
      "Match info's Gold tab shows the enemy's gold and what it earns, unit by unit.",
      "The end-of-match unit table explains its columns and has a 🪙 column for gold each unit earned.",
      "Custom starting health goes up to 2000.",
    ],
  },
  {
    version: "1.19.3",
    date: "Dec 4, 2026",
    notes: [
      "New ⚙ Settings on the title screen (Sound, Music, Style, Graphics). Style and Graphics are no longer in the new-match sheet, which now only has the match's own settings.",
    ],
  },
  {
    version: "1.19.2",
    date: "Dec 4, 2026",
    notes: [
      "Graphics settings reworked: every level now runs at 60 fps. Medium and Low draw less instead: Medium drops glows, idle motion and title effects; Low also drops screen shake, blood splats and most particles. Low is no longer blurry.",
    ],
  },
  {
    version: "1.19.1",
    date: "Dec 4, 2026",
    notes: [
      "The hint over the board while you hold a card is one short line, so it no longer covers your front units.",
      "Level and Sell for a picked-up unit fit on the gold bar again (⬆Lv9 11🪙 · Sell +6); the class meter steps aside while they show.",
    ],
  },
  {
    version: "1.19.0",
    date: "Dec 4, 2026",
    notes: [
      "More room for the shop on the gold bar: the class meter is a short count (🏦 3/5, ✓ when on), and the gold and Reroll buttons are slimmer.",
      "Roomier build screen on phones: health moves into the top bar, the hint line only shows (over the board) while you hold a card, and upgrades sit below your cards.",
      "Cards / Shop tabs on the gold bar: the shop opens in the space the cards were in, with bigger buttons.",
      "On big boards the enemy row folds into a strip of portraits while you build, so your row gets the screen. Tap the strip to see it in full; battles always show both rows.",
    ],
  },
  {
    version: "1.18.0",
    date: "Dec 4, 2026",
    notes: [
      "ℹ More room for the board: the round summary, Gains, Stats and Replay moved into Match info (tap your gold), and Reroll sits on the gold bar, so two rows under the board are gone.",
      "Match info has three tabs: the last round, gold (earnings and prices) and your row (class bonus, bans, upgrades). It scrolls inside the screen instead of running off the top.",
      "🚫 Up to 4 bans a match (was 2); each costs 4 more than the last: 8, 12, 16, 20.",
      "💰 Round stats list Trade gold unit by unit (each Merchant, Bounty hunter kills, Tax collector levies, the Trade Guild).",
      "🪙 Gold pops: a Bounty hunter shows +🪙 the moment its kill pays, and Merchants and Tax collectors pop their gold one by one as the next round deals.",
    ],
  },
  {
    version: "1.17.0",
    date: "Dec 3, 2026",
    notes: [
      "💰 New class, Trade, with five units: the Merchant earns gold every round, the Hoarder grows with the gold you save, the Bounty hunter's kills pay gold, the Tax collector takes gold from the enemy's next income, and the Golden golem gets twice the stats from gold levels.",
      "🏦 Trade Guild: 5 Trade units on your row pay +2 gold a round and raise interest to +3.",
      "Class bonuses now need 5 units of a class anywhere on your row, not a whole row of one class.",
      "The round banner names a class bonus only when you gain it, not every round you keep it.",
      "🧭 Tactician gives each upgrade card 2 rerolls (was 3), and every ↻ button shows how many rerolls it has left.",
      "📊 The Gold tab in round stats shows Trade gold and what the enemy's Tax collectors took.",
    ],
  },
  {
    version: "1.16.0",
    date: "Dec 3, 2026",
    notes: [
      "🪙 No limit on the gold you can save (it was 40).",
      "🏆 Winning a round pays +2 gold with the next round's income.",
      "ⓘ Tap your gold in a match to see what you'll earn next round and what everything costs, and How to play has a new Gold section.",
      "📊 Round stats have tabs: Fight, Gold (what the round paid: income, interest, the win bonus) and Gains (units that grew for good).",
      "🌈 A prismatic upgrade for every unit, open from level 1: 🪬 Unyielding (Guard), 🌩 Blitz (Striker), 👻 Phantom (Skirmisher), 🐂 Rampage (Berserker), 🥁 War hymn (Herald), 🦂 Piercing line (Lancer), 💊 Miracle (Medic), 🧿 Lightwall (Warden), 🫶 Martyr (Acolyte), 🗽 Reckoning (Sentinel), 🗼 Lighthouse (Beacon), 🐎 Order of the realm (Knight).",
    ],
  },
  {
    version: "1.15.0",
    date: "Dec 3, 2026",
    notes: [
      "🪙 Every match is a gold match now: no more free picks. Earn gold each round and spend it on cards (2🪙), slots, income, levels, upgrades, bans and heals.",
      "⬆ Level up with gold: tap a placed unit to give it a level (3🪙 + its level). Merging a card is still the cheaper way to grow, but only gold takes a unit past the level cap.",
      "▦ Slots are bought, not earned: start with 4 and buy up to 8, each dearer than the last (3, 5, 7, 9🪙). Maxed units no longer open slots.",
      "💰 Income has no limit: each +1 gold a round costs more than the last (5, 8, 12, 17…🪙). You can hold up to 40🪙.",
      "📅 Daily challenge runs on gold: the day's units are level 1 and free to place, and 30🪙 buys levels, the day's upgrades (8🪙 each, any of them) and more slots (3 to start). Every day's challenge is new, past days too.",
    ],
  },
  {
    version: "1.14.2",
    date: "Dec 2, 2026",
    notes: [
      "🚫 The Ban screen now shows your own colours, since a ban is for your own offers.",
    ],
  },
  {
    version: "1.14.1",
    date: "Dec 2, 2026",
    notes: [
      "🚫 Ban now works on your own offers: pay 8🪙 to stop being dealt a unit type for the rest of the match, so the cards you want come up more often (up to 2). It no longer touches your opponent's offers, and the CPU doesn't ban.",
    ],
  },
  {
    version: "1.14.0",
    date: "Dec 2, 2026",
    notes: [
      "🥀 New gold upgrade, Grievous wounds: a unit your blows damage heals half as much for the rest of the round, from Medics' Mends and lifesteal alike. It takes Hawk eye's place at level 32.",
      "👁️ Hawk eye is gone: making every blow land switched Skirmishers off entirely. Its level-32 unlock is now Grievous wounds.",
      "🪙 More to buy in a gold match: 🏋️ Train a unit (tap it: +1⚔ +2♥ for good, 4🪙), ⬆ an extra upgrade once a round (12🪙), 🚫 Ban a unit type from your opponent's offers (8🪙, up to 2 a match) and ♥ Heal your health (3🪙, up to twice a round). The CPU uses them too.",
      "🧭 Tactician no longer shows a 4th upgrade card: instead each card can be rerolled three times (was twice).",
      "⚙️ New Graphics setting (High, Medium, Low) in ☰ and the match settings. Medium and Low draw fewer effects at a lower resolution, for phones that stutter or get hot.",
    ],
  },
  {
    version: "1.13.0",
    date: "Nov 30, 2026",
    notes: [
      "Battles move along faster: no pause after an exchange where nobody fell.",
      "Undo no longer unfreezes a card you froze.",
      "No more pop-up when a unit gains permanent stats: the unit glows green and shows what it gained (⬆ +1⚔ +2♥) until the next battle.",
      "Smoother and lighter on battery behind menus, on the title screen and on the result screen.",
      "⭐ Progression: every unit is unlocked from the start, each level unlocks one upgrade (or a style), and the track ends at level 54.",
      "Matches earn more XP: 100 for a loss and 250 for a win at 200 health (was 60 and 150), scaling with starting health as before.",
      "📅 Daily challenge: a try now ends on the board with a result card showing which enemies are still standing and at what health. Try again keeps your row and upgrades, so you can change one thing and battle again.",
      "📅 Skip to result during a challenge battle, and the challenge no longer shows health bars or a Round 1 banner.",
      "📅 Challenges are rebuilt to be fairer, so every day's challenge, past days included, is new. Difficulty now matches what you'll actually face with a full row, every upgrade on offer does something for that day's units, and the upgrade you pick matters more (no more two obvious +attack picks).",
      "📅 Easier to read: unit cards show their real level and stats, the upgrade names fit on a phone, and the calendar shows the enemy's attack and health.",
      "🪙 Gold economy now works in online duels: turn it on when you host.",
      "🔁 Play again: start a fresh match against the same CPU with the same settings, from the result screen or ☰ mid-match. In an online duel, ☰ can ask your opponent to restart.",
      "⬆️ Level-up upgrades (Field promotion, Battlefield commission, Apotheosis, Heroic legion, Drill sergeant) now push a unit past the level cap, and can be used on a maxed unit. Merging still stops at the cap.",
    ],
  },
  {
    version: "1.12.0",
    date: "Nov 5, 2026",
    notes: [
      "🪙 New match setting, Gold economy, for CPU matches: earn gold each round and spend it on cards, extra rerolls, a fifth slot, more income and level-2 cards. Save gold for interest, and tap a placed unit to sell it. It's new, so numbers may change. Tell us how it plays!",
    ],
  },
  {
    version: "1.11.6",
    date: "Nov 5, 2026",
    notes: [
      "iPhone: the rays and sparks when claiming an unlock now play, and the HP bars, frozen cards and class bonus meter animate more smoothly. The round banner no longer runs its light sweep.",
    ],
  },
  {
    version: "1.11.5",
    date: "Nov 5, 2026",
    notes: [
      "Hard reads your early rounds better: it now expects you to fill your row first, then start stacking levels.",
      "Hard no longer leans on real match results when choosing upgrades: it tested worse that way, so it's back to working them out in practice fights.",
    ],
  },
  {
    version: "1.11.4",
    date: "Nov 4, 2026",
    notes: [
      "🐛 Skirmisher fix: Evasion was being wasted on small side hits like Impale and Overflow while it waited behind the front, so the first real attack landed. It now dodges the first attack aimed at it; side hits land and don't use it up.",
      "🧠 Hard now studies how real players play: it expects you to stack levels on your best units, and it leans toward the upgrades that have actually won matches. It will keep learning from new matches in future updates.",
    ],
  },
  {
    version: "1.11.3",
    date: "Nov 4, 2026",
    notes: [
      "📅 Daily challenge: place your units first, then choose upgrades, so upgrades that work on your units make sense. The day's upgrades stay in view while you build (tap to read them), and you can change them before you battle.",
      "⭐ The XP bar now really fills: it counts up, flashes at every level up and carries on into the next level.",
      "✨ Claiming shows each unlock on its own card, with a burst of rays and sparks. Tap to go faster, or Skip.",
    ],
  },
  {
    version: "1.11.2",
    date: "Nov 4, 2026",
    notes: [
      "⬆ Permanent upgrades no longer hold up the next round: they flash on your units as it starts, and the new ⬆ Gains button beside Stats lists them whenever you want.",
    ],
  },
  {
    version: "1.11.1",
    date: "Nov 2, 2026",
    notes: [
      "🧠 Hard plays smarter instead of taking extra units: it's back to 2 picks a round, like you.",
      "Hard now tries every way of ordering its row, so it puts supports, Beacons, Sentinels and Lancers where they actually help.",
      "Hard tests each upgrade card in a practice fight before taking it, and picks the best unit to land a choose-a-unit upgrade on.",
      "Hard thinks a little further ahead about which units will grow strongest.",
    ],
  },
  {
    version: "1.11.0",
    date: "Nov 2, 2026",
    notes: [
      "📅 Daily challenge: one round, the same for everyone each day. Take two of the day's upgrades, place its units on the board and beat the enemy row. Every unit and upgrade is available. A calendar lets you play the last 90 days, and marks the ones you've beaten.",
      "Plain stat upgrades now stack: take Battle fury, Golden age, Whetstone, Field promotion and friends again for more. They're marked 🔁 Can pick again on the cards and in the Codex.",
      "🔥 Hard is harder: it takes 3 units a round to your 2.",
      "Upgrades few people took got better: Adrenaline, Precision strikes, Sharpened edge, Duelist, Thick barrier, Knight's oath, Early knighthood (Knights +1/+2 too), Twin fangs, Berserker's rally, United front, Overwhelm, Tactician (a second reroll per card), Sabotage (6), Bloodpact (costs 25%), War chest (10/10), Field medic (20) and Golden fleece (15/35). Desperate measures now gives +1 attack for every quarter of your health lost.",
      "Bloodbond heals a third of the damage dealt (was half).",
      "Kawaii and Bloody styles unlock later on the progression track (levels 33 and 52).",
    ],
  },
  {
    version: "1.10.1",
    date: "Nov 1, 2026",
    notes: [
      "\"Units upgraded\" no longer needs a tap: after a round your units' new stats show on the board for a moment, then the next round starts by itself.",
      "🦅 Legion buffed: +2 attack and +1 health to every unit (was +1 and +1).",
      "⭐ Progression goes to level 64, one unlock per level, and now unlocks units and the Kawaii and Bloody styles too. Everyone starts with Striker, Guard and Warden; Sentinel comes last.",
      "The progression track says what each unlock does, fills your XP bar from where you left it, and animates claiming.",
      "Skirmishers also dodge the first Retaliate each round, so a Sentinel can't hit them back with their own blow.",
      "🛡️ Sentinel toned down: Retaliate sends back 20% of each blow (+2.5% a level, 50% at max level), half what it did, and Vengeance adds 10%.",
      "Lifesteal and Blood moon no longer heal from damage a unit reflects (Thorns, Retaliate). A Riposte still counts.",
    ],
  },
  {
    version: "1.10.0",
    date: "Oct 30, 2026",
    notes: [
      "New Style setting, in the match setup and the ☰ menu: Normal, Kawaii or Bloody.",
      "🩸 Bloody: hits spray blood, units look more wounded as their health drops (healing cleans them up), and a defeated unit is torn to pieces.",
      "🌸 Kawaii is no longer a secret, and nobody dies: defeated units hop away happily in a burst of hearts. The board and background go pink too.",
      "After a round, a \"Units upgraded\" step shows which of your units gained permanent stats and why (Veteran, Fortify, upgrades).",
      "A Herald, Warden or Acolyte leading your row now uses its ability on itself instead of doing nothing.",
      "📊 Stats beside Replay shows the last round unit by unit. The end-of-match table adds damage blocked and healing done.",
      "Phoenix, Undying and Vanguard's vow now show when they save a unit.",
      "Fixes: upgrade cards on iPhone fill their frame (four-card hands too), Abilities fired counts support abilities, fewer numbers per hit, and the board uses less battery.",
    ],
  },
  {
    version: "1.9.0",
    date: "Oct 24, 2026",
    notes: [
      "Accounts, optional: sign in with Google or email from the 👤 button on the main menu. Guests can keep playing as before.",
      "Pick a username for your account. It has to be unique, and you can change it any time.",
      "Progression (accounts only): every finished match earns XP, a win more than a loss, and more again at higher starting health. 30 levels unlock new upgrades: about half of them now start locked.",
      "New upgrades have to be claimed: open ⭐ on the main menu and claim them, and they join your upgrade choices. The ⭐ shows a badge while there are upgrades waiting.",
      "Match settings now come up when you start a match vs the CPU or host a duel, instead of sitting on the main menu.",
      "Replacing a unit asks first, so a misplaced drop can't throw away a levelled unit.",
      "The Codex lists upgrades by rarity, and marks the ones you haven't unlocked yet.",
    ],
  },
  {
    version: "1.8.0",
    date: "Oct 24, 2026",
    notes: [
      "Upgrades work like ARAM Mayhem: every choice deals three cards of one rarity (silver, gold or prismatic), and you and your opponent always get the same rarity. Each choice is silver 50%, gold 35%, prismatic 15%.",
      "Each card has its own reroll button underneath. Freezing upgrades is gone.",
      "New card design: tall cards with a silver, gold or shimmering prismatic frame.",
      "New choose-a-unit upgrades: take one, then pick which of your units gets it. Level a unit up (Field promotion, Battlefield commission, Apotheosis), give it permanent stats (Whetstone, Iron skin, Hero's mark, Juggernaut, Drill sergeant), level a whole unit type (Heroic legion) or copy a unit (Mirror image).",
      "24 new upgrades in all, so gold and prismatic have about as many as silver. Thorns, Momentum, Full ranks and Desperate measures are now gold; Overwhelm, United front, Bloodpact and Mixed formation are now prismatic.",
      "New gold upgrade, 🦐 Mantis shrimp: the unit leading your row punches first in each round's opening exchange, and that blow deals +3.",
      "Legion: +1 attack and +1 health to every unit (was only your row's most common class).",
      "Mixed formation: +2 attack and +2 health with 5+ unit types (was +1/+1).",
    ],
  },
  {
    version: "1.7.6",
    date: "Oct 23, 2026",
    notes: [
      "The Hard CPU plays much better: it builds toward maxed units instead of only winning this round, and never throws away a pick. In testing it beats the old Hard about 2 games in 3.",
      "Aegis: Wardens' Barrier also shields 2 more.",
      "Devotion: Acolytes get +6 health (was +4).",
      "Twin fangs: Strikers and Berserkers also get +1 health for each other one.",
      "War chest: winning a round deals 8 extra damage and heals 6 (was 6 and 4).",
      "Squire's drill: Squires +2 health, Knights +1 attack and +2 health.",
    ],
  },
  {
    version: "1.7.5",
    date: "Oct 23, 2026",
    notes: [
      "Fixed: the level cap you pick now lasts the whole match. It used to fall back to 10 after the first round.",
      "Picking up a unit shows a small card that stays clear of your row, so you can see every unit you could merge it into. Hold a unit (or hover with a mouse) for the full details, which are now more compact too.",
      "Beacons in a row now add their boost instead of multiplying it, up to ×3 in all. Three Beacons and an Acolyte made the unit in front nearly unbeatable.",
      "Banner of hope now gives the Herald's whole Rally as health, War horn included.",
      "Online: Bloodpact's health cost now shows on your opponent's screen too.",
      "The main menu has its own music, and the units under the logo now fight.",
      "The board takes a little longer to zoom in and out of battles.",
    ],
  },
  {
    version: "1.7.4",
    date: "Oct 21, 2026",
    notes: ["The board now visibly zooms into place when a battle starts and back when it ends (1.7.3's version didn't show on most screens)."],
  },
  {
    version: "1.7.3",
    date: "Oct 21, 2026",
    notes: ["The board grows smoothly into a battle and shrinks back when it's time to pick, instead of jumping."],
  },
  {
    version: "1.7.2",
    date: "Oct 21, 2026",
    notes: [
      "During a battle the board takes over the screen: the cards, hint and battle log step aside and your units are drawn much bigger, so the fight is easy to follow. Everything comes back when it's time to pick.",
      "The battle log is hidden for now, and its switch is gone from ☰.",
      "Kawaii mode renames your units too. 🌸",
    ],
  },
  {
    version: "1.7.1",
    date: "Oct 21, 2026",
    notes: [
      "Beacons show what they do: a support's ability flies to the Beacon as a glowing orb, bounces off it with a ×1.5 and a boing, and flies on, bigger, to the unit in front.",
      "Clearer hover text for every support unit (they help the unit directly in front of them), the Beacon (what it bounces and how much stronger) and the Sentinel (how much damage it sends back, with an example).",
      "Psst: Match settings is hiding a secret. 🌸",
    ],
  },
  {
    version: "1.7.0",
    date: "Oct 20, 2026",
    notes: [
      "Support units now help the unit directly in front of them, not the unit at the front of the row. Where you place a Herald, Medic, Warden or Acolyte matters.",
      "New support unit, the Beacon: whatever support reaches it is passed on to the unit in front of it, 1.5× stronger (more with levels, 3× when mastered). Beacons in a row chain, so a Herald at the back can reach the front through them.",
      "New defense unit, the Sentinel: strikes back at whoever hits it for 40% of the blow (more with levels, 100% when mastered). The bigger the hit, the bigger the answer, so it's the counter to a unit stacked with attack.",
      "A Medic leading the row now heals itself, so it isn't helpless when the unit it was healing falls.",
      "A mastered Warden's Barrier now also covers the unit ahead of the one it lands on.",
      "Upgrade changes, based on what players pick and win with: Legion now buffs only units of your row's most common class. Unbreakable gives every unit at least 1 armour instead of adding to armour they already have. Desperate measures kicks in below half your HP, for +2 attack. Aegis makes Wardens shield themselves too. Bastion also covers Sentinels.",
      "New upgrades: Duelist (Skirmishers), Signal fire (Beacons relay more) and Vengeance (Sentinels strike back harder).",
      "Match settings: choose a level cap of 8, 10, 12 or 15. Units stop levelling at the cap, where their ability gets its Mastery form. Duels use the host's.",
      "More rare and epic upgrades. New rares: Phalanx, Undying and Twin fangs. New epics: Sanctum, Iron curtain, Colossus and Warlord. Battle fury, United front, Overwhelm, Mixed formation and Bloodpact are now rare.",
      "Retired upgrades nobody was taking: Steady footing, Counterstrike, Tank wall, Glass cannon pact, Last breath and Bounty. A match already holding one keeps it.",
      "Music: a laid-back jazz loop while you plan and a chiptune loop in battle, crossfading between them. Turn it off with the new Music switch on the title screen or in ☰ (Sound off silences it too).",
      "The CPU places its support units behind the units they should help.",
      "Online duels need both players on this version.",
    ],
  },
  {
    version: "1.6.0",
    date: "Oct 18, 2026",
    notes: [
      "A new main menu: pick your opponent and press Play from one card, host or join a duel from another, and find everything else in the icon bar at the bottom. Match settings open in their own panel.",
      "Built for small phones: the main menu, ☰ menu and in-game screen all fit a 320×568 screen, and the board is about a fifth bigger on phones.",
      "In a match on a phone, the top bar is one line (☰, the round, and when the next upgrade comes), leaving more room for the board.",
      "The upgrade choice no longer gets cut off on short phones: it takes the whole screen and scrolls if it has to.",
      "The end screen keeps Rematch, Replay and New match pinned to the bottom, with the stats in a compact grid above.",
    ],
  },
  {
    version: "1.5.0",
    date: "Oct 18, 2026",
    notes: [
      "Report a bug or suggest a feature from ☰, the title screen or the end screen. It takes a screenshot of the game to send with your note (you can leave it out, retake it or save it).",
      "Online duels: ask for a rematch on the end screen. It starts when both players accept, in the same room with the same settings.",
      "Rerolling now deals new cards in every slot, including the ones you've already taken this round (frozen cards still stay).",
      "Upgrades are no longer taken by a single tap: tap one to select it, then press Take. Taps right as the cards appear are ignored, so a tap meant for the battle can't pick one.",
      "Online duels need both players on this version.",
    ],
  },
  {
    version: "1.4.2",
    date: "Oct 17, 2026",
    notes: [
      "Custom starting health: besides 100, 200 and 300, type any amount from 20 to 999.",
      "The title screen scrolls when it doesn't fit (it was cut off on smaller phones).",
      "Offer cards that can upgrade a unit on your row show ⬆ and that unit's level.",
      "Replays: the other team no longer goes missing, and the banner says which round you're watching.",
      "Online duels: the end screen no longer lists the opponent's units over and over (each round counted them as new units).",
    ],
  },
  {
    version: "1.4.1",
    date: "Oct 16, 2026",
    notes: [
      "Match settings has its own section on the title screen, and says it applies to both matches vs the CPU and duels you host. Each Play button shows the settings it will use; joining a duel uses the host's.",
      "Frozen cards are sealed in a block of ice.",
    ],
  },
  {
    version: "1.4.0",
    date: "Oct 16, 2026",
    notes: [
      "Match settings: before a match, choose starting health and turn Easy mode, class bonuses and upgrades on or off.",
      "Easy mode: Undo also takes back a reroll, and gives the reroll back.",
      "Online duels use the host's match settings, shown in the lobby and at the start of the duel.",
      "Every unit that reaches level 10 opens one more slot in your row (up to 8), so long matches don't get stuck. This replaces the Reinforcements upgrade, which is gone.",
      "Class bonuses now need 5 or more units, all of one class (not every slot), so an extra slot never breaks one.",
      "Replay the last fight: ↻ Replay beside the round summary, or ↻ Replay final fight on the end screen.",
    ],
  },
  {
    version: "1.3.6",
    date: "Oct 16, 2026",
    notes: [
      "Ascendant (the one-unit epic upgrade) is out of the game for now while it gets more testing. Matches already holding it keep it.",
    ],
  },
  {
    version: "1.3.5",
    date: "Oct 15, 2026",
    notes: [
      "Choose your starting health for matches against the CPU: 100 (quick), 200 or 300 (long). Desperate measures and Bloodpact scale with it.",
      "Ascendant keeps your strongest fighter (attack × health) instead of your highest-level unit, and never a support unit if you have anything else.",
      "The CPU only takes Ascendant when its best fighter carries its row, so it no longer ends up with a lone support unit.",
    ],
  },
  {
    version: "1.3.4",
    date: "Oct 15, 2026",
    notes: [
      "Iron Line is stronger: every unit starts each round with a 5 shield (was +3 health).",
      "Full Assault reworked: +2 attack (was +1), and every unit's overkill carries on to the next enemy (was: blows can't be dodged, which only mattered against Skirmishers).",
      "Start-of-round buffs (Rally, Lifebond, Barrier) now play one unit at a time.",
      "Completing a class bonus shows its banner longer, with what it does.",
      "iOS: the victory screen's sunburst and confetti now play.",
      "Phones: Reroll no longer gets cut off, and the round summary fits on one line. Tablets: the buttons fit on one row.",
    ],
  },
  {
    version: "1.3.3",
    date: "Oct 14, 2026",
    notes: [
      "Aegis now stacks with a level 10 Warden: each one extends the shield to one more unit behind the front.",
      "Level 10 Berserker: Overflow now chains (an enemy it kills passes the rest on), so the Cleave upgrade still helps it.",
      "After taking Ascendant, you are no longer offered upgrades a single unit can't use.",
      "New icons for Battle fury, Iron will, Precision strikes and Ascendant, so no two badges look alike.",
    ],
  },
  {
    version: "1.3.2",
    date: "Oct 14, 2026",
    notes: [
      "12 new upgrades, so every unit has some built around it: Long reach and Skewer (Lancer), War horn and Banner of hope (Herald), Triage and Stimulant (Medic), Thick barrier and Aegis (Warden), Devotion and Blessing (Acolyte), Counterstrike (Skirmisher) and Choir (all Support units).",
      "Class bonus meter: while picking, see how many more units of one class your row needs, which cards count, and a celebration when you complete it.",
      "The Warden's shield now arrives at the start of the battle, like the Acolyte's and Herald's buffs.",
    ],
  },
  {
    version: "1.3.1",
    date: "Oct 14, 2026",
    notes: [
      "The Units page is now the Codex, with Units and Upgrades tabs.",
      "Units are grouped by class. Tap a unit in a class card to jump to it.",
      "Tap an upgrade on a unit to jump to it, and a unit on an upgrade to jump back.",
      "What's new is also in the ☰ menu.",
    ],
  },
  {
    version: "1.3.0",
    date: "Oct 14, 2026",
    notes: [
      "Level cap: units max out at level 10, and their ability gets stronger (Mastery). Extra picks on a maxed row turn into attack (Drill).",
      "New epic upgrade, Ascendant: only one unit on your board, but it has no level cap.",
      "Classes: every unit is Attack, Defense or Support. Fill your row with one class for a bonus: Full Assault, Iron Line or Sanctuary.",
      "New support units: the Warden shields the front unit, and the Acolyte gives the front half its health.",
      "Herald and Acolyte now buff at the start of the battle, so you see their stats in full while picking.",
      "Freeze up to 2 upgrades at once.",
      "Online: emotes during duels (with mute), and both players must be on the same version.",
      "New-player tutorial, and a shorter How to play.",
      "Your row explodes when you lose; the enemy's health bar explodes in slow motion when you win. Winners dance on the end screen; losers mope.",
      "Shield bar under shielded units, class icons on every unit, and units no longer get huge on big screens.",
      "Sound pass: new death and round-won sounds, a louder place sound, and fuller sound overall.",
    ],
  },
  {
    version: "1.2.1",
    date: "Oct 11, 2026",
    notes: ["Setting to hide the battle log."],
  },
  {
    version: "1.2.0",
    date: "Oct 11, 2026",
    notes: ["Main menu.", "Online duels with a join code.", "Sound effects.", "Wide-screen layout."],
  },
  {
    version: "1.1.3",
    date: "Oct 8, 2026",
    notes: ["Pick the difficulty when starting a match.", "Unit table on the result screen."],
  },
  {
    version: "1.1.2",
    date: "Oct 8, 2026",
    notes: ["Squire upgrades, a tougher Hard AI and the Mixed formation.", "Reroll after taking picks."],
  },
  {
    version: "1.1.1",
    date: "Oct 7, 2026",
    notes: ["Enemy units are drawn upright."],
  },
  {
    version: "1.1.0",
    date: "Oct 7, 2026",
    notes: ["New units: Herald, Lancer and Medic.", "New upgrades.", "Freeze a card for next time.", "Visual pass."],
  },
  {
    version: "1.0.0",
    date: "Oct 5, 2026",
    notes: ["First release: unit abilities, AI difficulty and the end screen."],
  },
];

const SEEN_KEY = "duel-deck:notes-seen";

/** What players have been told: every release but a draft. */
const RELEASED = PATCH_NOTES.filter((r) => !r.draft);
/** What this build shows: a draft too on preview builds and in dev, once it has notes. */
const SHOWN = PATCH_NOTES.filter((r) => !r.draft || ((IS_PREVIEW || import.meta.env.DEV) && r.notes.length > 0));

/** True when the newest notes haven't been opened on this device yet. */
export function hasUnseenNotes(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) !== RELEASED[0]?.version;
  } catch {
    return false;
  }
}

function markNotesSeen(): void {
  try {
    localStorage.setItem(SEEN_KEY, RELEASED[0]?.version ?? "");
  } catch {
    /* the dot just shows again; harmless */
  }
}

export function PatchNotes({ onClose }: { onClose: () => void }) {
  markNotesSeen();
  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel panel--wide panel--scroll" onClick={(e) => e.stopPropagation()}>
        <div className="panel__head panel__head--sticky">
          <h2>What's new</h2>
          <button className="close-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {SHOWN.map((r) => (
          <section key={r.version} className={`notes__release${r.draft ? " notes__release--draft" : ""}`}>
            <h3>
              {r.draft ? "Coming next" : r.version}{" "}
              <small className="notes__date">{r.draft ? "draft · not on the live site yet" : r.date}</small>
            </h3>
            <ul className="rules">
              {r.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
