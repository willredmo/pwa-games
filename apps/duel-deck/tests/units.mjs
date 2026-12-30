// The ink units (design/guard2/ink-units.html): do they work, do they look as accepted, can the sides be told apart.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { knownIssues } from "./lib/known.mjs";
import { serve } from "./lib/serve.mjs";

const STEPS = 30; // moments looked at in every move
// How much of a unit must be in team colour. By eye, on 2026-12-29: the Acolyte's sash and the Hoarder's scarf (7-9%)
// can be told apart at a glance, purple on purple (3-5%) can't.
const TEAM_MIN = 6, TEAM_WEAK = 10;
// ...and how much of that must be blue on your side, red on the enemy's (the rest is shading).
const TEAM_RIGHT = 60;
const MOVE = { idle: "idle", attack: "attack", guard: "ability", death: "death", all: "all moves" };
const bytes = (dataUrl) => Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64");

export async function testUnits({ browser, here, out, file, references, accept }) {
  const failed = [], notes = [], passed = [];
  // Read once: the art may be rebuilt while the tests run.
  const html = readFileSync(file, "utf8"), changedAt = statSync(file).mtime;
  notes.push(`Art: ${relative(process.cwd(), file)}, as built ${changedAt.toLocaleString()}.`);
  const art = join(file, "..");
  const stale = readdirSync(art).filter((f) => /^(core|ink.*)\.js$/.test(f) && statSync(join(art, f)).mtime > changedAt && !html.includes(readFileSync(join(art, f), "utf8")));
  if (stale.length) notes.push(`${stale.join(", ")} changed after the page was built: run python3 build.py in design/guard2 to test the newest art.`);

  const store = join(references, "units"), indexFile = join(store, "index.json");
  const index = existsSync(indexFile) ? JSON.parse(readFileSync(indexFile, "utf8")) : null;
  if (index && index.browser !== browser.product) notes.push(`The accepted unit pictures were made in ${index.browser}, this is ${browser.product}: tiny differences may come from that.`);
  const pages = { "/units.html": html };
  for (const name of Object.keys(index?.sheets ?? {})) if (existsSync(join(store, `${name}.webp`))) pages[`/ref/${name}.webp`] = readFileSync(join(store, `${name}.webp`));
  const server = await serve(null, pages);
  const known = knownIssues(here, ["works", "team"]);
  const fail = (check, id, text, move) => known.covers(check, id, text, move) || failed.push(text);

  try {
    const code = readFileSync(join(here, "pictures.page.js"), "utf8") + readFileSync(join(here, "unit-checks.page.js"), "utf8");
    const open = async () => {
      const page = await browser.page({ width: 800, height: 600 });
      await page.goto(`${server.url}/units.html`);
      try {
        await page.evaluate(code);
      } catch (e) {
        throw new Error(`The unit page doesn't load: ${[...new Set([...page.errors, e.message])].join("; ")}`);
      }
      return page;
    };
    const first = await open();
    const { looks, names, moves } = await first.evaluate("({ looks: checks.looks, names: checks.names, moves: checks.moves })");
    const sheets = {}, teams = [], changes = [];
    let drawings = 0;

    // One page per class, side by side: separate processes, so they really run at the same time.
    await Promise.all(
      Object.entries(looks).map(async ([cls, ids], i) => {
        const page = i ? await open() : first;
        for (const id of ids) {
          const { bad, sizes } = await page.evaluate(`checks.works(${JSON.stringify(id)}, ${STEPS})`);
          drawings += Object.values(sizes).reduce((n, s) => n + s.length, 0);
          for (const b of bad) {
            const same = b.side === "enemy" && bad.some((o) => o.side === "yours" && o.move === b.move && o.what === b.what);
            if (!same) fail("works", id, `${names[id]}, ${MOVE[b.move]}: ${b.what}${b.t === undefined ? "" : ` (at ${b.t} s, ${bad.some((o) => o.side === "enemy" && o.move === b.move && o.what === b.what) && b.side === "yours" ? "both sides" : b.side === "enemy" ? "enemy side" : "your side"})`}`, b.move);
          }
          const drawable = !bad.some((b) => /stops with an error|isn't on the page/.test(b.what));
          if (drawable) teams.push({ id, name: names[id], ...(await page.evaluate(`checks.team(${JSON.stringify(id)})`)) });
        }
        for (const move of moves) {
          const name = `${cls.toLowerCase()}-${MOVE[move]}`, ref = index?.sheets[name];
          try {
            const s = await page.evaluate(`checks.sheet(${JSON.stringify(cls)}, ${JSON.stringify(move)}, ${ref && pages[`/ref/${name}.webp`] ? JSON.stringify({ ...ref, src: `/ref/${name}.webp` }) : "null"})`);
            sheets[name] = s;
            changes.push(...s.changes.map((c) => ({ ...c, cls })));
            if (!ref && !accept) failed.push(`${cls}, ${MOVE[move]}: there are no accepted pictures to compare with. Run pnpm test:accept once.`);
          } catch (e) {
            failed.push(`${cls}, ${MOVE[move]}: the pictures couldn't be drawn, so they weren't compared (${e.message.split("\n")[0]})`);
          }
        }
        for (const e of new Set(page.errors)) failed.push(`${cls} page: error in the console: ${e.split("\n")[0]}`);
        await page.close();
      }),
    );
    const worksFailed = failed.length;

    for (const t of teams) {
      if (t.marked < TEAM_MIN) fail("team", t.id, `${t.name}: the two sides look alike, only ${t.marked}% of it is in team colour (at least ${TEAM_MIN}% needed)`);
      else if (t.blue < TEAM_RIGHT || t.red < TEAM_RIGHT) fail("team", t.id, `${t.name}: its team colour isn't blue for you and red for the enemy (${t.blue}% of it is blue on your side, ${t.red}% red on the enemy's; ${TEAM_RIGHT}% needed)`);
    }
    teams.sort((a, b) => a.marked - b.marked);
    writeFileSync(join(out, "team-colours.json"), JSON.stringify(teams, null, 1));
    const weak = teams.filter((t) => t.marked >= TEAM_MIN && t.marked < TEAM_WEAK);
    if (weak.length) notes.push(`Team colour is there but small: ${weak.map((t) => `${t.name} ${t.marked}%`).join(", ")}.`);
    for (const k of known.fixed()) notes.push(`${names[k.id] ?? k.id} (${k.says}) is on the known list but passes now: take it out of tests/known-issues.json.`);

    mkdirSync(join(out, "units"), { recursive: true });
    if (accept) {
      if (failed.length) {
        notes.push("No unit pictures were accepted, because of the failures above. Fix those first.");
      } else {
        mkdirSync(store, { recursive: true });
        for (const f of readdirSync(store)) if (f.endsWith(".webp") && !sheets[f.slice(0, -5)]) rmSync(join(store, f));
        for (const [name, s] of Object.entries(sheets)) writeFileSync(join(store, `${name}.webp`), bytes(s.src));
        writeFileSync(indexFile, JSON.stringify({
          art: { file: "design/guard2/ink-units.html", built: changedAt.toISOString(), sha256: createHash("sha256").update(html).digest("hex") },
          browser: browser.product,
          sheets: Object.fromEntries(Object.keys(sheets).sort().map((n) => [n, { rows: sheets[n].rows, cols: sheets[n].cols }])),
        }, null, 1) + "\n");
        notes.push(changes.length ? `Accepted as the new look: ${[...new Set(changes.map((c) => `${names[c.id] ?? c.id} (${MOVE[c.move]})`))].join(", ")}.` : index ? "Unit pictures: nothing had changed." : "Unit pictures: accepted for the first time.");
      }
    } else {
      for (const c of changes) {
        let where = "";
        if (c.png) {
          const f = join(out, "units", `${(names[c.id] ?? c.id).replace(/ /g, "-").toLowerCase()}-${MOVE[c.move]}.png`);
          writeFileSync(f, bytes(c.png));
          where = `. See ${relative(process.cwd(), f)}`;
        }
        failed.push(`${names[c.id] ?? c.id}, ${MOVE[c.move]}: ${c.why}${where}`);
      }
    }
    const n = teams.length;
    if (!worksFailed) passed.push(`${n} unit looks, all four moves, both sides: ${drawings.toLocaleString("en")} drawings with no ${known.lines().some((k) => !k.includes("look alike")) ? "new " : ""}fault`);
    if (!accept && !changes.length && Object.keys(sheets).length === Object.keys(looks).length * moves.length && index) passed.push(`${Object.keys(sheets).length} unit picture sheets match the accepted ones`);
    passed.push(`Team colours measured on ${n} looks`);
  } catch (e) {
    failed.push(e.message);
  } finally {
    await server.close();
  }
  failed.sort((a, b) => a.replace(/^mastered /, "").localeCompare(b.replace(/^mastered /, ""))); // a unit's problems together
  return { title: "Ink units", passed, failed, known: known.lines(), notes };
}
