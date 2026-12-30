// Runs the Duel Deck tests. See "Automated tests" in ../CLAUDE.md.
//   node tests/run.mjs [engine] [units] [game] [--accept] [--units-page=FILE] [--references=FOLDER]
// With no names it runs all three, at the same time. --accept stores new reference pictures (units, game).
import { mkdirSync, rmSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { launch } from "./lib/browser.mjs";
import "./lib/cleanup.mjs";
import { testEngine } from "./engine.mjs";
import { testGame } from "./game.mjs";
import { testUnits } from "./units.mjs";

const here = dirname(fileURLToPath(import.meta.url)), app = join(here, "..");
process.chdir(app);
const args = process.argv.slice(2), option = (n) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const accept = args.includes("--accept");
const names = args.filter((a) => !a.startsWith("--")), all = ["engine", "units", "game"];
const strange = [...names.filter((n) => !all.includes(n)), ...args.filter((a) => a.startsWith("--") && !/^--(accept$|units-page=.|references=.)/.test(a))];
if (strange.length) {
  console.error(`Don't know ${strange.join(", ")}. Use any of: engine, units, game, --accept.`);
  process.exit(2);
}
const want = names.length ? names : accept ? ["units", "game"] : all;

const out = join(here, "out"), t0 = Date.now();
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
// Nothing here should take this long: stop rather than hang.
setTimeout(() => {
  console.error("\nStopped after 5 minutes: something hung.");
  process.exit(1);
}, 300_000).unref();

console.log(`${accept ? "Accepting new pictures" : "Testing"}: ${want.join(", ")}...`);
let browser;
const results = [];
try {
  if (want.some((w) => w !== "engine")) {
    browser = await launch();
    // The game would write to the live database: make sure the way out is really shut before opening it.
    const page = await browser.page();
    if ((await page.evaluate(`fetch("https://example.com", { mode: "no-cors" }).then(() => "open", () => "shut")`)) !== "shut") throw new Error("The test browser can reach the internet, so nothing was run.");
    await page.close();
  }
  const common = { browser, here, app, out, accept, references: resolve(option("references") ?? join(here, "reference")) };
  const parts = {
    engine: () => testEngine(common),
    units: () => testUnits({ ...common, file: resolve(option("units-page") ?? join(app, "design/guard2/ink-units.html")) }),
    game: () => testGame(common),
  };
  results.push(...(await Promise.all(want.map(async (w) => {
    const t = Date.now();
    const r = await parts[w]().catch((e) => ({ title: w, failed: [e.message] }));
    return { ...r, s: (Date.now() - t) / 1000 };
  }))));
} catch (e) {
  results.push({ title: "Setting up", failed: [e.message], s: 0 });
}
await browser?.close();

const wrong = results.reduce((n, r) => n + r.failed.length, 0);
for (const r of results) {
  console.log(`\n${r.title}: ${r.failed.length ? "FAILED" : "passed"} (${r.s.toFixed(0)} s)`);
  for (const x of r.failed) console.log(`  FAIL   ${x}`);
  for (const x of r.passed ?? []) console.log(`  ok     ${x}`);
  for (const x of r.known ?? []) console.log(`  known  ${x}`);
  for (const x of r.notes ?? []) console.log(`  note   ${x}`);
}
const known = results.reduce((n, r) => n + (r.known?.length ?? 0), 0);
console.log(`\n${wrong ? `${wrong} ${wrong === 1 ? "thing" : "things"} failed.` : accept ? "New pictures accepted." : "Everything passed."}${known ? ` ${known} known ${known === 1 ? "issue" : "issues"} still to fix (tests/known-issues.json).` : ""} ${((Date.now() - t0) / 1000).toFixed(0)} s.`);
if (wrong && !accept) console.log(`Pictures and details: ${relative(process.cwd(), out)}/. If a changed look is what you wanted: pnpm test:accept`);
process.exit(wrong ? 1 : 0);
