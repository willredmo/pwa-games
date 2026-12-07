// `pnpm guide`: rewrites the generated parts of GAME_GUIDE.md from the code
// (the unit table and the upgrade list, between their <!-- guide:… -->
// markers). The prose around them is written by hand: see "Game guide" in
// CLAUDE.md for when and how to refresh it.
import { readFileSync, writeFileSync } from "node:fs";
import { UNITS } from "../src/engine/units";
import { OFFERED_AUGMENTS } from "../src/game/augments";
import { TRACK } from "../src/game/progression";

const FILE = "GAME_GUIDE.md";
const cell = (s: string) => s.replace(/\|/g, "\\|");

const CLASSES: [string, string][] = [["attack", "⚔ Attack"], ["defense", "🛡 Defense"], ["support", "✚ Support"], ["trade", "💰 Trade"]];
const units = CLASSES.map(([arch, title]) => {
  const rows = Object.entries(UNITS)
    .filter(([, u]) => u.archetype === arch)
    .map(([key, u]) => {
      const name = u.name + (key === "knight" ? " *(from a Squire at Lv7)*" : "");
      const ab = u.ability ? `**${cell(u.ability.name)}:** ${cell(u.ability.text)}` : "—";
      return `| **${name}** | ${u.atk}/${u.maxHp} | ${ab} | ${cell(u.mastery ?? "—")} |`;
    });
  return [`#### ${title}`, "", "| Unit | ⚔/♥ | Ability | At the level cap (Mastery) |", "|---|---|---|---|", ...rows].join("\n");
}).join("\n\n");

const unlock = new Map<string, number>();
for (const [lv, r] of Object.entries(TRACK)) if (r.kind === "upgrade") unlock.set(r.id, Number(lv));
const upgrades = (["silver", "gold", "prismatic"] as const).map((r) => {
  const list = OFFERED_AUGMENTS.filter((a) => (a.rarity ?? "silver") === r);
  const rows = list.map((a) => {
    const tags = (a.repeatable ? " ↻" : "") + (a.target ? " 🎯" : "");
    const lv = unlock.get(a.id);
    return `| ${a.icon} **${cell(a.name)}**${tags} | ${cell(a.description)} | ${lv ? `Lv ${lv}` : "Start"} |`;
  });
  return [`#### ${r[0].toUpperCase() + r.slice(1)} (${list.length})`, "", "| Upgrade | What it does | Unlock |", "|---|---|---|", ...rows].join("\n");
}).join("\n\n");

let doc = readFileSync(FILE, "utf8");
const put = (name: string, body: string) => {
  const re = new RegExp(`(<!-- guide:${name} -->)[\\s\\S]*?(<!-- /guide:${name} -->)`);
  if (!re.test(doc)) throw new Error(`${FILE}: missing <!-- guide:${name} --> markers`);
  doc = doc.replace(re, `$1\n\n${body}\n\n$2`);
};
put("units", units);
put("upgrades", upgrades);
writeFileSync(FILE, doc);
const count = (r: string) => OFFERED_AUGMENTS.filter((a) => (a.rarity ?? "silver") === r).length;
console.log(`${FILE}: ${Object.keys(UNITS).length} units, ${OFFERED_AUGMENTS.length} upgrades (${count("silver")} silver, ${count("gold")} gold, ${count("prismatic")} prismatic). Check the prose for numbers that changed.`);
