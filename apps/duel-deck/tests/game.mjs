// The game itself: the real build, served on this computer, played in a headless browser.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { run } from "./lib/cleanup.mjs";
import { sleep } from "./lib/browser.mjs";
import { knownIssues } from "./lib/known.mjs";
import { serve } from "./lib/serve.mjs";

const PHONE = [430, 873], SIZES = [PHONE, [360, 640], [320, 568], [1280, 800]];
const TABS = ["Play", "Run", "Collection", "Profile"];
// Changed pixels allowed in a whole screen.
const ALLOWED = 40;

// Before the game's own code: sound and music off, and the same day and the same "random" cards every time.
const setUp = (returning) => `
  if (!localStorage.getItem("duel-deck:settings")) localStorage.setItem("duel-deck:settings", JSON.stringify({ sound: false, music: false, speed: 3 }));
  ${returning ? `localStorage.setItem("duel-deck:tutorial-done", "1");` : ""}
  { let s = 20261229; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  { const Real = Date, shift = Real.UTC(2026, 5, 15, 16) - Real.now();
    window.Date = class extends Real { constructor(...a) { a.length ? super(...a) : super(Real.now() + shift); } static now() { return Real.now() + shift; } }; }`;

/** What sticks out sideways at this width, in words (or nothing). */
const sideways = (width) => `(() => {
  const name = (e) => e.tagName.toLowerCase() + (typeof e.className === "string" && e.className ? "." + e.className.trim().split(/\\s+/).join(".") : "");
  const bad = [];
  const over = document.documentElement.scrollWidth - ${width};
  if (over > 0) bad.push("the page is " + over + " px too wide");
  for (const e of document.querySelectorAll("body *")) {
    if (e.closest("[aria-hidden=true]") || !e.checkVisibility?.()) continue;
    const style = getComputedStyle(e);
    if (/auto|scroll/.test(style.overflowX) && e.scrollWidth > e.clientWidth + 1) bad.push(name(e) + " scrolls sideways by " + (e.scrollWidth - e.clientWidth) + " px");
    if (/^(BUTTON|INPUT|H1|H2|P|LABEL)$/.test(e.tagName)) {
      const r = e.getBoundingClientRect();
      if (r.width && (r.right > ${width} + 1 || r.left < -1)) bad.push(name(e) + " is cut off at the side");
    }
  }
  return [...new Set(bad)].slice(0, 4);
})()`;

export async function testGame({ browser, here, app, out, references, accept }) {
  const failed = [], passed = [], notes = [], known = knownIssues(here, ["sideways"]);
  // Its own folder, so dist/ (what a release deploys) is left alone.
  const built = join(app, "node_modules/.cache/duel-deck-tests/app");
  const build = await run("pnpm", ["exec", "vite", "build", "--outDir", built, "--emptyOutDir", "--logLevel", "warn"], { cwd: app });
  writeFileSync(join(out, "game-build.txt"), build.text);
  if (build.code) return { title: "The game", failed: [`It doesn't build: ${build.text.trim().split("\n").slice(-5).join("\n         ")}`] };

  const store = join(references, "game"), pages = { "/blank.html": "<!doctype html><title>compare</title>" };
  for (const f of existsSync(store) ? readdirSync(store) : []) if (f.endsWith(".webp")) pages[`/ref/${f}`] = readFileSync(join(store, f));
  const server = await serve(built, pages);
  mkdirSync(join(out, "game"), { recursive: true });

  /** Open the game; `step(name, fn)` runs one check, and a failure leaves a picture of the screen. */
  const visit = async (label, options, play) => {
    const page = await browser.page({ mobile: options.width < 800, before: setUp(options.returning ?? true), ...options });
    let n = 0;
    const step = async (what, fn) => {
      try {
        await fn();
        return true;
      } catch (e) {
        const f = join(out, "game", `${label}-problem-${++n}.png`.replace(/ /g, "-"));
        writeFileSync(f, Buffer.from(await page.picture().catch(() => ""), "base64"));
        failed.push(`${what}: ${e.message.split("\n")[0]}. See ${relative(app, f)}`);
        return false;
      }
    };
    try {
      if (await step(`${label}: the title screen loads`, async () => {
        await page.goto(`${server.url}/`);
        await page.until(`document.querySelector(".home__tabs")`, "the title screen");
      })) await play(page, step);
    } finally {
      for (const e of new Set(page.errors)) failed.push(`${label}: error in the console: ${e.split("\n")[0]}`);
      await page.close();
    }
  };
  const openTab = async (page, tab) => {
    await page.press(".home__tab", tab);
    await page.until(`document.querySelector(".home__tab[aria-current=page]")?.textContent.includes(${JSON.stringify(tab)}) && document.querySelector(${JSON.stringify(tab === "Play" ? ".home__title" : ".home__page h1")})`, `the ${tab} tab`);
  };
  const shots = {};
  /** A picture, once two in a row are the same. */
  const picture = async (page, name) => {
    let last = "";
    for (let i = 0; i < 40; i++) {
      const now = await page.picture();
      if (now === last) return void (shots[name] = now);
      last = now;
      await sleep(120);
    }
    throw new Error(`the ${name} screen never holds still, so it can't be compared`);
  };

  const screens = async ([width, height]) => {
    const at = `${width}x${height}`;
    // Reduce Motion is on here: the game then holds its pictures still.
    await visit(at, { width, height, still: true }, async (page, step) => {
      const fits = async (what) => {
        const bad = await page.evaluate(sideways(width));
        for (const b of bad) if (!known.covers("sideways", `${at}, ${what}`, `${at}, ${what}: ${b}`)) failed.push(`${at}, ${what}: ${b}`);
      };
      const small = width === 320, keep = (n) => width === 430 || ((small || width === 1280) && /play|new-match/.test(n));
      for (const tab of [...TABS.slice(1), "Play"])
        await step(`${at}, ${tab} tab`, async () => {
          await openTab(page, tab);
          const name = `${at}-${tab.toLowerCase()}`;
          if (keep(name)) await picture(page, name);
          await fits(`${tab} tab`);
        });
      await step(`${at}, new match sheet`, async () => {
        await page.press("button", "New match");
        await page.until(`document.querySelector(".setup")`, "the new match sheet");
        if (keep("new-match")) await picture(page, `${at}-new-match`);
        await fits("new match sheet");
        for (const mode of ["Online", "One phone", "CPU"]) {
          await page.press(".segments__opt", mode);
          await fits(`new match sheet, ${mode}`);
        }
        await page.press(".setup__rules");
        await page.until(`document.querySelector(".match-settings")`, "the match's rules to unfold");
        await fits("new match sheet, rules open");
      });
      await step(`${at}, a match`, async () => {
        await page.press(".setup .go-btn", "Start match");
        await page.until(`document.querySelectorAll(".card").length >= 3 && document.querySelector(".app__board")`, "the build screen");
        await fits("build screen");
        await page.press(".menu-btn");
        await page.until(`document.querySelector(".menu-panel")`, "the menu");
        await fits("menu in a match");
      });
    });
  };

  const match = () =>
    visit("CPU match", { width: PHONE[0], height: PHONE[1] }, async (page, step) => {
      const round = (n) => `document.querySelector(".app--build .duel-hd__round")?.firstChild.textContent + document.querySelector(".app--build .duel-hd__round")?.childNodes[1]?.textContent === "Round ${n}"`;
      const taken = () => page.evaluate(`document.querySelectorAll(".card--taken").length`);
      /** Pick a card, then tap over the board until it is placed. */
      const place = async () => {
        const before = await taken();
        const b = await page.evaluate(`(() => { const r = document.querySelector(".app__board").getBoundingClientRect(); return [r.left, r.top, r.width, r.height] })()`);
        for (const v of [0.7, 0.8, 0.6, 0.9, 0.5, 0.4, 0.3, 0.2])
          for (const u of [0.5, 0.35, 0.65, 0.2, 0.8, 0.1, 0.9]) {
            if (!(await page.evaluate(`!!document.querySelector(".card--selected")`))) {
              await page.press(".card:not(.card--taken)");
              await page.until(`document.querySelector(".card--selected")`, "the card to be picked up", 3000);
            }
            await page.click(b[0] + b[2] * u, b[1] + b[3] * v);
            await sleep(40);
            if ((await taken()) > before) return;
          }
        throw new Error("no spot on the board took the unit");
      };
      const steps = [
        ["starts", async () => {
          await page.press("button", "New match");
          await page.press(".setup .go-btn", "Start match");
          await page.until(round(1), "round 1");
          await page.until(`document.querySelectorAll(".card").length >= 3`, "the cards");
          await sleep(500); // the cards are dealt in
        }],
        ["a unit is placed", place],
        ["Battle runs to round 2", async () => {
          await page.press(".hud .primary-btn", "Battle");
          // Picks left over: it asks first.
          await page.until(`document.querySelector(".app--battle") || document.querySelector(".overlay")`, "the battle, or its question");
          if (!(await page.evaluate(`!!document.querySelector(".app--battle")`))) await page.press(".overlay button", "Battle");
          await page.until(`document.querySelector(".app--battle")`, "the battle to start");
          await page.until(round(2), "round 2", 45_000);
          await page.until(`document.querySelectorAll(".card:not(.card--taken)").length >= 3`, "new cards");
        }],
        ["the menu opens with its settings, sound off", async () => {
          await page.press(".menu-btn");
          await page.until(`document.querySelectorAll(".menu-panel .toggle").length >= 2`, "the menu");
          if (await page.evaluate(`[...document.querySelectorAll(".menu-panel .toggle input")].slice(0, 2).some((i) => i.checked)`)) throw new Error("sound or music is on, though it was saved as off");
          await page.press(".menu-panel .close-btn");
        }],
        ["it is kept after a reload", async () => {
          await page.goto(`${server.url}/?again`);
          await page.press(".go-btn", "Continue");
          await page.until(round(2), "round 2 again");
        }],
      ];
      for (const [what, fn] of steps) if (!(await step(`CPU match: ${what}`, fn))) return;
      passed.push("A CPU match: started, placed a unit, fought to round 2, menu, reload, carried on");
    });

  const newcomer = () =>
    visit("New player", { width: 360, height: 640, returning: false }, async (page, step) => {
      await step("New player: the tutorial starts", async () => {
        await page.press(".go-btn", "tutorial");
        await page.until(`document.querySelector(".app--build .card")`, "the first match");
      });
    });

  try {
    const before = failed.length;
    await Promise.all([match(), (async () => { await screens(SIZES[0]); await screens(SIZES[1]); })(), (async () => { await screens(SIZES[2]); await screens(SIZES[3]); await newcomer(); })()]);
    if (failed.length === before) passed.push(`Title screen, four tabs, new match sheet, build screen and menu at ${SIZES.map((s) => s.join("x")).join(", ")}: no errors, nothing ${known.lines().length ? "new " : ""}sticks out sideways`);

    const page = await browser.page({ width: 600, height: 400 });
    await page.goto(`${server.url}/blank.html`);
    await page.evaluate(readFileSync(join(here, "pictures.page.js"), "utf8"));
    const names = Object.keys(shots).sort(), fresh = {}, changed = [];
    for (const name of names) {
      const ref = pages[`/ref/${name}.webp`] ? `/ref/${name}.webp` : null;
      const r = await page.evaluate(`(async () => {
        const shot = await pictures.load("data:image/png;base64,${shots[name]}"), src = pictures.encode(shot, 0.85);
        if (!${JSON.stringify(ref)}) return { src };
        const now = await pictures.load(src), was = await pictures.load(${JSON.stringify(ref)}), w = now.canvas.width, h = now.canvas.height;
        if (was.canvas.width !== w || was.canvas.height !== h) return { src, changed: w * h };
        const d = pictures.compare(was, [0, 0], now, [0, 0], w, h);
        return { src, changed: d.changed, png: d.changed > ${ALLOWED} ? pictures.report(${JSON.stringify(name)}, [{ ...d, before: was, beforeAt: [0, 0], after: now, afterAt: [0, 0], label: d.changed + " pixels" }], w, h) : null };
      })()`);
      fresh[name] = r.src;
      if (!ref) {
        changed.push(name);
        if (!accept) failed.push(`${name}: there is no accepted picture to compare with. Run pnpm test:accept once.`);
      } else if (r.changed > ALLOWED) {
        changed.push(name);
        if (accept) continue;
        const f = join(out, "game", `${name}.png`);
        if (r.png) writeFileSync(f, Buffer.from(r.png.split(",")[1], "base64"));
        failed.push(`${name}: looks different (${r.changed} pixels)${r.png ? `. See ${relative(app, f)}` : ""}`);
      }
    }
    await page.close();
    if (accept) {
      if (failed.length) notes.push("No game pictures were accepted, because of the failures above. Fix those first.");
      else {
        mkdirSync(store, { recursive: true });
        for (const f of readdirSync(store)) if (f.endsWith(".webp") && !fresh[f.slice(0, -5)]) rmSync(join(store, f));
        for (const name of names) writeFileSync(join(store, `${name}.webp`), Buffer.from(fresh[name].split(",")[1], "base64"));
        notes.push(changed.length ? `Accepted as the new look: ${changed.join(", ")}.` : "Game pictures: nothing had changed.");
      }
    } else if (names.length && !changed.length) passed.push(`${names.length} screens match the accepted pictures`);
    for (const k of known.fixed()) notes.push(`${k.id} (${k.says}) is on the known list but passes now: take it out of tests/known-issues.json.`);
  } finally {
    await server.close();
  }
  return { title: "The game", passed, failed, known: known.lines(), notes };
}
