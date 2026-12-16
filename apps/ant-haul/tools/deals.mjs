// `pnpm deals`          make puzzles for pictures that are new or have changed
// `pnpm deals --all`    make every puzzle again (about 15 minutes)
// `pnpm deals --check`  only check that puzzles match their pictures
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));
const self = fileURLToPath(import.meta.url);
const file = `${root}/src/deals.ts`;
const arg = process.argv[2] ?? "";
const IDS = ["easy", "medium", "hard", "expert"];

const server = await createServer({ root, configFile: false, logLevel: "error", appType: "custom", server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true } });
const { make, print } = await server.ssrLoadModule("/tools/puzzles.ts");

if (arg === "--one") {
  // Child process: one level, all difficulties, as JSON on stdout.
  const level = Number(process.argv[3]);
  process.stdout.write(JSON.stringify(IDS.map((d) => make(level, d))));
  await server.close();
  process.exit(0);
}

const { LEVELS, pictureFor } = await server.ssrLoadModule("/src/levels.ts");
const { readDeal } = await server.ssrLoadModule("/src/sim.ts");
// The rows already in deals.ts: "name print" comment, then one object each.
const old = new Map([...readFileSync(file, "utf8").matchAll(/\/\/ (.+) #(\w+)(.*)\n(  \{[\s\S]*?\n  \},)/g)].map((m) => [m[1], { print: m[2], note: m[3], body: m[4] }]));
const rows = LEVELS.map((l, i) => { const o = old.get(l.name); return o && o.print === print(i) && arg !== "--all" ? o : null; });
const todo = rows.flatMap((r, i) => (r ? [] : [i]));

if (arg === "--check") {
  for (const i of todo) console.log(`${LEVELS[i].name}: no puzzle for this version of the picture`);
  // Every block must have an ant, and no more.
  const { DEALS } = await server.ssrLoadModule("/src/deals.ts");
  DEALS.forEach((row, i) => {
    const want = pictureFor(i).colors.map((_, c) => pictureFor(i).cells.filter((x) => x === c).length);
    for (const d of IDS) {
      const got = want.map(() => 0);
      for (const t of readDeal(row[d]).flat()) got[t.color] += t.count;
      if (got.join() !== want.join()) console.log(`${LEVELS[i].name} ${d}: ants don't match blocks`);
    }
  });
  console.log(`${LEVELS.length - todo.length} of ${LEVELS.length} pictures up to date`);
  await server.close();
  process.exit(todo.length ? 1 : 0);
}

console.log(`${todo.length} pictures to do`);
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
    const note = " " + out.map((m, k) => `${IDS[k]} ${pc(m.casual)}/${pc(m.careful)}`).join(", ");
    rows[level] = { print: print(level), note, body: `  {\n${out.map((m, k) => `    ${IDS[k]}: "${m.text}",`).join("\n")}\n  },` };
    console.log(`${level + 1} ${LEVELS[level].name}:${note}`);
  }
};
await Promise.all(Array.from({ length: Math.max(1, cpus().length - 1) }, worker));
writeFileSync(
  file,
  `import type { Difficulty } from "./sim";

// Made by \`pnpm deals\` (tools/puzzles.ts): don't edit by hand. One row per
// picture in levels.ts, in order. Comments: the picture's fingerprint, then how
// often simulated casual/careful players won (%). See readDeal for the format.
export const DEALS: Record<Difficulty, string>[] = [
${LEVELS.map((l, i) => `  // ${l.name} #${rows[i].print}${rows[i].note}\n${rows[i].body}`).join("\n")}
];
`,
);
await server.close();
process.exit(0);
