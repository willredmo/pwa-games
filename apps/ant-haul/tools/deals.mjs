// `pnpm deals`          make puzzles for pictures that are new or have changed
// `pnpm deals --all`    make every puzzle again (an hour or more: keep the Mac awake)
// `pnpm deals easy hard` the same, and make every puzzle of those difficulties again
// `pnpm deals --check`  only check that puzzles match their pictures
// `pnpm deals --levels=1-10` make just those levels again (numbers as in the menu)
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));
const self = fileURLToPath(import.meta.url);
const file = `${root}/src/deals.ts`;
const arg = process.argv[2] ?? "";
const again = process.argv.slice(2);
const range = /^--levels=(\d+)-(\d+)$/.exec(arg);
const inRange = (i) => !!range && i + 1 >= Number(range[1]) && i + 1 <= Number(range[2]);

const server = await createServer({ root, configFile: false, logLevel: "error", appType: "custom", server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true } });
const { make, print } = await server.ssrLoadModule("/tools/puzzles.ts");

if (arg === "--one") {
  // Child process: one level, as JSON on stdout.
  const level = Number(process.argv[3]);
  process.stdout.write(JSON.stringify(make(level)));
  await server.close();
  process.exit(0);
}

const { LEVELS, pictureFor } = await server.ssrLoadModule("/src/levels.ts");
const { readDeal } = await server.ssrLoadModule("/src/sim.ts");
// The puzzles already in deals.ts: a "#print difficulty rates" comment, then "name": "deal".
const old = new Map([...readFileSync(file, "utf8").matchAll(/\/\/ #(\w+) (\w+) (.*)\n  "(.+)": "(.*)",/g)].map((m) => [m[4], { print: m[1], difficulty: m[2], rates: m[3], text: m[5] }]));
const rows = LEVELS.map((l, i) => { const o = old.get(l.name); return o && o.print === print(i) && o.difficulty === l.difficulty && arg !== "--all" && !again.includes(l.difficulty) && !inRange(i) ? o : null; });
const todo = rows.flatMap((r, i) => (r ? [] : [i]));

if (arg === "--check") {
  for (const i of todo) console.log(`${LEVELS[i].name}: no puzzle for this version of the picture`);
  // Every block must have an ant, and no more.
  const { DEALS } = await server.ssrLoadModule("/src/deals.ts");
  LEVELS.forEach((l, i) => {
    if (!DEALS[l.name]) return;
    const want = pictureFor(i).colors.map((_, c) => pictureFor(i).cells.filter((x) => x === c).length);
    const got = want.map(() => 0);
    for (const t of readDeal(DEALS[l.name]).flat()) got[t.color] += t.count;
    if (got.join() !== want.join()) console.log(`${l.name}: ants don't match blocks`);
  });
  console.log(`${LEVELS.length - todo.length} of ${LEVELS.length} pictures up to date`);
  await server.close();
  process.exit(todo.length ? 1 : 0);
}

console.log(`${todo.length} pictures to do`);
// Saved after each one, so a run that's cut short keeps what it finished.
const save = () => writeFileSync(
  file,
  `// Made by \`pnpm deals\` (tools/puzzles.ts): don't edit by hand. One puzzle per
// picture. Comments: the picture's fingerprint, its difficulty, and how often
// simulated casual/careful players won (%). See readDeal for the format.
export const DEALS: Record<string, string> = {
${LEVELS.map((l, i) => rows[i] && `  // #${rows[i].print} ${rows[i].difficulty} ${rows[i].rates}\n  "${l.name}": "${rows[i].text}",`).filter(Boolean).join("\n")}
};
`,
);
const queue = [...todo];
const worker = async () => {
  for (let i = queue.shift(); i !== undefined; i = queue.shift()) {
    const level = i;
    const out = await new Promise((done, fail) => {
      let text = "";
      const p = spawn(process.execPath, [self, "--one", String(level)], { stdio: ["ignore", "pipe", "inherit"] });
      p.stdout.on("data", (d) => (text += d));
      p.on("exit", (code) => (code ? fail(new Error(`${LEVELS[level].name} failed`)) : done(JSON.parse(text))));
    });
    const pc = (v) => Math.round(v * 100);
    const { name, difficulty } = LEVELS[level];
    rows[level] = { print: print(level), difficulty, rates: `${pc(out.casual)}/${pc(out.careful)}`, text: out.text };
    save();
    console.log(`${level + 1} ${name}: ${difficulty} ${rows[level].rates}`);
  }
};
await Promise.all(Array.from({ length: Math.max(1, cpus().length - 1) }, worker));
await server.close();
process.exit(0);
