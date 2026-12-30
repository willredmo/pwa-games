// Drives a headless Chromium over its DevTools pipe, so no test package is needed.
// It has its own throwaway profile and can reach nothing but this computer.
import { existsSync, mkdtempSync, readdirSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { start, stop, throwaway } from "./cleanup.mjs";

const CALL_MS = 90_000;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findBrowser() {
  if (process.env.TEST_BROWSER) return process.env.TEST_BROWSER;
  const cache = join(homedir(), "Library/Caches/ms-playwright");
  const newest = (prefix) =>
    (existsSync(cache) ? readdirSync(cache) : []).filter((d) => d.startsWith(prefix)).sort((a, b) => Number(b.split("-").pop()) - Number(a.split("-").pop()));
  const found = [
    ...newest("chromium_headless_shell-").flatMap((d) => ["arm64", "x64"].map((a) => join(cache, d, `chrome-headless-shell-mac-${a}/chrome-headless-shell`))),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].find(existsSync);
  if (!found) throw new Error("No browser found. Install Google Chrome, or set TEST_BROWSER to a Chromium program.");
  return found;
}

/** Console trouble caused only by our blocking the internet, not by the game. */
const blockedOnPurpose = (text, url) => {
  const hosts = `${text} ${url ?? ""}`.match(/\b(?:https?|wss?):\/\/[^/\s'":]+/g) ?? [];
  return hosts.some((h) => !/\/\/(127\.0\.0\.1|localhost)$/.test(h)) && /ERR_|WebSocket connection|Failed to (load|fetch)/.test(text);
};

export async function launch() {
  const profile = throwaway(mkdtempSync(join(tmpdir(), "duel-deck-test-")));
  const child = start(findBrowser(), [
    "--headless", "--remote-debugging-pipe", `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check",
    // Same picture every time: drawn by the processor, one colour space, no subpixel text.
    "--disable-gpu", "--force-color-profile=srgb", "--disable-lcd-text", "--font-render-hinting=none", "--hide-scrollbars", "--mute-audio",
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows",
    // No internet: names don't resolve, and anything else goes to a proxy that isn't there.
    "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1", "--proxy-server=127.0.0.1:1", "--proxy-bypass-list=127.0.0.1",
    "--disable-background-networking", "--disable-component-update", "--disable-sync", "about:blank",
  ], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] });

  let id = 0, rest = Buffer.alloc(0), dead = null;
  const waiting = new Map(), listeners = new Map();
  const die = (why) => {
    dead ??= new Error(why);
    for (const w of waiting.values()) w.no(dead);
    waiting.clear();
  };
  child.on("error", (e) => die(`The browser didn't start: ${e.message}`));
  child.on("exit", () => die("The browser closed"));
  child.stdio[3].on("error", () => die("The browser closed"));
  child.stdio[4].on("data", (d) => {
    rest = Buffer.concat([rest, d]);
    for (let i; (i = rest.indexOf(0)) >= 0; rest = rest.subarray(i + 1)) {
      const m = JSON.parse(rest.subarray(0, i).toString());
      if (m.id) {
        const w = waiting.get(m.id);
        waiting.delete(m.id);
        if (m.error) w?.no(new Error(`${w.method}: ${m.error.message}`));
        else w?.ok(m.result);
      } else listeners.get(m.sessionId)?.(m.method, m.params);
    }
  });
  const call = (method, params = {}, sessionId) =>
    new Promise((ok, no) => {
      if (dead) return no(dead);
      const n = ++id;
      const timer = setTimeout(() => (waiting.delete(n), no(new Error(`${method} took over ${CALL_MS / 1000} s`))), CALL_MS);
      waiting.set(n, { method, ok: (v) => (clearTimeout(timer), ok(v)), no: (e) => (clearTimeout(timer), no(e)) });
      child.stdio[3].write(JSON.stringify({ id: n, method, params, sessionId }) + "\0");
    });

  const { product } = await call("Browser.getVersion");

  /** A tab with its own empty storage. `before` is script run ahead of the page's own. */
  async function page({ width = 430, height = 873, scale = 1, mobile = false, still = false, before = "" } = {}) {
    const { browserContextId } = await call("Target.createBrowserContext");
    const { targetId } = await call("Target.createTarget", { url: "about:blank", browserContextId });
    const { sessionId } = await call("Target.attachToTarget", { targetId, flatten: true });
    const send = (method, params) => call(method, params, sessionId);
    const errors = [];
    const note = (text, url) => blockedOnPurpose(text, url) || errors.push(text.slice(0, 400));
    listeners.set(sessionId, (method, p) => {
      if (method === "Runtime.exceptionThrown") note(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text);
      else if (method === "Runtime.consoleAPICalled" && (p.type === "error" || p.type === "assert")) note(p.args.map((a) => a.value ?? a.description ?? "").join(" "));
      else if (method === "Log.entryAdded" && p.entry.level === "error") note(`${p.entry.text}${p.entry.url ? ` (${p.entry.url})` : ""}`, p.entry.url);
      else if (method === "Inspector.targetCrashed") note("The page crashed");
    });
    await Promise.all([send("Page.enable"), send("Runtime.enable"), send("Log.enable"), send("Inspector.enable")]);
    const size = (w, h) => send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: scale, mobile });
    await size(width, height);
    if (still) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    if (before) await send("Page.addScriptToEvaluateOnNewDocument", { source: before });

    const evaluate = async (code) => {
      const r = await send("Runtime.evaluate", { expression: code, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description ?? r.exceptionDetails.text).slice(0, 600));
      return r.result.value;
    };
    const until = async (code, what, ms = 15_000) => {
      const end = Date.now() + ms;
      for (;;) {
        // A found element counts as true: it can't be sent back itself.
        const v = await evaluate(`((v) => v instanceof Node || v)(${code})`).catch((e) => (/context|navigat/i.test(e.message) ? null : Promise.reject(e)));
        if (v) return v;
        if (Date.now() > end) throw new Error(`Waited ${ms / 1000} s for ${what}`);
        await sleep(60);
      }
    };
    const click = async (x, y) => {
      const at = { x, y, button: "left", clickCount: 1 };
      await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
      await send("Input.dispatchMouseEvent", { type: "mousePressed", ...at });
      await send("Input.dispatchMouseEvent", { type: "mouseReleased", ...at });
    };
    return {
      errors, evaluate, until, size, click, send,
      goto: async (url) => {
        const r = await send("Page.navigate", { url });
        if (r.errorText) throw new Error(`${url}: ${r.errorText}`);
        await until(`location.href.startsWith(${JSON.stringify(url)}) && document.readyState === "complete"`, "the page to load");
      },
      /** Press what a selector (and its words) finds, where a finger would: it must be on top there. */
      press: async (selector, words) => {
        const find = `(() => { const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find((e) => ${words ? `e.textContent.includes(${JSON.stringify(words)})` : "true"} && !e.disabled);
          if (!el) return null; el.scrollIntoView({ block: "nearest" }); const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
          const top = document.elementFromPoint(x, y); return top && (el.contains(top) || top.contains(el)) ? [x, y] : null })()`;
        await click(...(await until(find, `"${words ?? selector}" to be there to press`)));
      },
      picture: async () => (await send("Page.captureScreenshot", { format: "png" })).data,
      close: () => (listeners.delete(sessionId), call("Target.disposeBrowserContext", { browserContextId }).catch(() => {})),
    };
  }
  return {
    product, page,
    close: async () => {
      await Promise.race([call("Browser.close").catch(() => {}), sleep(2000)]);
      stop(child);
    },
  };
}
