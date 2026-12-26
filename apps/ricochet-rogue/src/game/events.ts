// Events: a paper note with two or three choices, no fight. Each choice
// changes the run and returns a line saying what happened.

import { type Kind, type PerkId, PERKS, rollRewards } from "./content";
import type { RunState } from "./run";

export interface Choice { label: string; desc: string; can?: (r: RunState) => boolean; apply: (r: RunState, R: () => number, pool: Parameters<typeof rollRewards>[2]) => string }
export interface EventDef { id: string; title: string; text: string; choices: Choice[] }

const relicFrom = (r: RunState, R: () => number, pool: Parameters<typeof rollRewards>[2], min?: "uncommon"): PerkId | null => {
  const got = rollRewards(r.perks, R, pool, { mode: "run", count: 1, noBalls: true, minRarity: min });
  const g = got[0];
  if (!g || g.kind !== "perk") return null;
  r.perks[g.id] = (r.perks[g.id] ?? 0) + 1;
  if (g.id === "origamiHeart") { r.maxHearts++; r.hearts++; }
  return g.id;
};
const ownedRelics = (r: RunState) => (Object.keys(r.perks) as PerkId[]).filter((id) => (r.perks[id] ?? 0) > 0 && PERKS[id].rarity !== "boss");
const name = (id: PerkId | null) => (id ? PERKS[id].name : "nothing (you have them all)");

export const EVENTS: EventDef[] = [
  { id: "gust", title: "Gust of wind", text: "A window bangs open and loose sheets swirl across the desk.", choices: [
    { label: "Catch them", desc: "+4 Basic balls; the next stage is windy.", apply: (r) => { r.loadout.basic += 4; r.nextMods.push("wind"); return "+4 Basic. The next stage will be windy."; } },
    { label: "Close the window", desc: "Nothing happens.", apply: () => "The paper settles." },
  ] },
  { id: "ink", title: "Ink spill", text: "A bottle tips over and ink creeps toward your paper.", choices: [
    { label: "Mop it up", desc: "Lose 10 coins.", can: (r) => r.coins >= 10, apply: (r) => { r.coins -= 10; return "−10 coins, the paper is clean."; } },
    { label: "Leave it", desc: "The next 2 stages have an ink brick.", apply: (r) => { r.inkStages += 2; return "Ink seeps into the next two stages."; } },
  ] },
  { id: "master", title: "Origami master", text: "An old folder offers to refold some of your paper.", choices: [
    { label: "3 Basic → 1 Heavy", desc: "Trade three Basic balls for a Heavy.", can: (r) => r.loadout.basic >= 4, apply: (r) => { r.loadout.basic -= 3; r.loadout.heavy++; return "You get a Heavy ball."; } },
    { label: "3 Basic → 1 Piercer", desc: "Trade three Basic balls for a Piercer.", can: (r) => r.loadout.basic >= 4, apply: (r) => { r.loadout.basic -= 3; r.loadout.pierce++; return "You get a Piercer."; } },
    { label: "No, thank you", desc: "Keep your paper.", apply: () => "The master bows and leaves." },
  ] },
  { id: "torn", title: "Torn page", text: "A page in your book is torn; a rare fold is written underneath.", choices: [
    { label: "Swap a relic", desc: "Lose a random relic, gain a rare one.", can: (r) => ownedRelics(r).length > 0, apply: (r, R, pool) => {
      const own = ownedRelics(r), lose = own[Math.floor(R() * own.length)];
      r.perks[lose] = (r.perks[lose] ?? 1) - 1;
      const got = rollRewards(r.perks, R, pool, { mode: "run", count: 1, noBalls: true, minRarity: "uncommon" }).find((x) => x.kind === "perk");
      if (got && got.kind === "perk") r.perks[got.id] = (r.perks[got.id] ?? 0) + 1;
      return `Lost ${PERKS[lose].name}, gained ${got && got.kind === "perk" ? PERKS[got.id].name : "nothing"}.`;
    } },
    { label: "Leave it", desc: "Nothing happens.", apply: () => "You close the book." },
  ] },
  { id: "lucky", title: "Lucky crane", text: "A tiny golden crane lands on your hand.", choices: [
    { label: "Make a wish", desc: "Mend a heart.", can: (r) => r.hearts < r.maxHearts, apply: (r) => { r.hearts++; return "A heart is mended."; } },
    { label: "Keep it", desc: "+15 coins.", apply: (r) => { r.coins += 15; return "+15 coins."; } },
  ] },
  { id: "table", title: "Folding table", text: "A clean table, good light, sharp creases.", choices: [
    { label: "Fold carefully", desc: "Upgrade a random ball type.", apply: (r, R) => {
      const ks = (Object.keys(r.loadout) as Kind[]).filter((k) => k !== "basic" && r.loadout[k] > 0 && !r.upgrades.includes(k));
      if (!ks.length) { r.loadout.basic += 3; return "Nothing to upgrade: +3 Basic instead."; }
      const k = ks[Math.floor(R() * ks.length)];
      r.upgrades.push(k);
      return `Upgraded: ${k}.`;
    } },
  ] },
  { id: "gamble", title: "Gambler's fortune", text: "A paper fortune-teller asks you to pick a side.", choices: [
    { label: "Flip", desc: "Win a relic, or lose a heart.", apply: (r, R, pool) => {
      if (R() < 0.5) return `Heads: ${name(relicFrom(r, R, pool))}.`;
      r.hearts = Math.max(1, r.hearts - 1);
      return "Tails: you lose a heart (it never takes your last).";
    } },
    { label: "Walk away", desc: "Nothing happens.", apply: () => "Probably wise." },
  ] },
  { id: "race", title: "Paper boat race", text: "Children race paper boats down a gutter. One shot: every boat you tear pays.", choices: [
    { label: "Join the race", desc: "One shot at a fleet of boats: 3 coins per brick torn.", apply: (r) => { r.racePending = true; return "Line up your shot."; } },
    { label: "Watch", desc: "+3 coins for cheering.", apply: (r) => { r.coins += 3; return "+3 coins."; } },
  ] },
  { id: "scissors", title: "Scissors", text: "A pair of sharp scissors, a little too sharp.", choices: [
    { label: "Take them", desc: "Lose a heart, gain Sharp Edge.", can: (r) => r.hearts > 1 && !r.perks.sharpEdge, apply: (r) => { r.hearts--; r.perks.sharpEdge = 1; return "You gain Sharp Edge (and a paper cut)."; } },
    { label: "Leave them", desc: "Nothing happens.", apply: () => "Safer that way." },
  ] },
  { id: "glue", title: "Glue pot", text: "A pot of glue and two half-made relics.", choices: [
    { label: "Finish them", desc: "Gain 2 relics; the next 3 stages have one fewer shot.", apply: (r, R, pool) => { const a = relicFrom(r, R, pool), b = relicFrom(r, R, pool); r.glueStages += 3; return `Gained ${name(a)} and ${name(b)}. Sticky fingers for 3 stages.`; } },
    { label: "Put the lid on", desc: "Nothing happens.", apply: () => "Lid on." },
  ] },
  { id: "recycler", title: "Recycler", text: "A bin that turns two old folds into one better one.", choices: [
    { label: "Recycle", desc: "Trade 2 random relics for an uncommon-or-better one.", can: (r) => ownedRelics(r).length >= 2, apply: (r, R, pool) => {
      const own = ownedRelics(r);
      for (let i = 0; i < 2; i++) { const id = own.splice(Math.floor(R() * own.length), 1)[0]; r.perks[id] = (r.perks[id] ?? 1) - 1; }
      return `You get ${name(relicFrom(r, R, pool, "uncommon"))}.`;
    } },
    { label: "Keep everything", desc: "Nothing happens.", apply: () => "Nothing changes." },
  ] },
  { id: "empty", title: "Empty desk", text: "Nobody here. A quiet moment, and a coin in a drawer.", choices: [
    { label: "Rest a moment", desc: "+5 coins.", apply: (r) => { r.coins += 5; return "+5 coins."; } },
  ] },
];
export const eventById = (id: string) => EVENTS.find((e) => e.id === id) ?? EVENTS[EVENTS.length - 1];
