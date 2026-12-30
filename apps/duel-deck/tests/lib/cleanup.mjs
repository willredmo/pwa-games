// Everything a run starts is registered here, so it is always stopped: at the end, after a failure, and on Ctrl+C.
import { spawn } from "node:child_process";
import { rmSync } from "node:fs";

const children = new Set();
const folders = new Set();

/** Start a program in its own process group, so stopping it stops what it started too. */
export function start(cmd, args, opts = {}) {
  const child = spawn(cmd, args, { detached: true, ...opts });
  children.add(child);
  child.on("exit", () => children.delete(child));
  return child;
}

export function stop(child) {
  if (child.exitCode !== null || child.signalCode !== null || !child.pid) return;
  try {
    process.kill(-child.pid, "SIGKILL");
  } catch {
    /* already gone */
  }
}

/** A folder to delete when the run ends. */
export const throwaway = (dir) => (folders.add(dir), dir);

process.on("exit", () => {
  for (const c of children) stop(c);
  for (const d of folders) {
    try {
      rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 60 });
    } catch {
      /* the browser may still be letting go of a file: it's in the system's temp folder */
    }
  }
});
for (const [sig, code] of [["SIGINT", 130], ["SIGTERM", 143], ["SIGHUP", 129]]) process.on(sig, () => process.exit(code));

/** Run a command; resolves with its own exit code and everything it printed. */
export function run(cmd, args, opts = {}) {
  const t0 = Date.now();
  return new Promise((done) => {
    const child = start(cmd, args, { stdio: ["ignore", "pipe", "pipe"], ...opts });
    let text = "";
    child.stdout.on("data", (d) => (text += d));
    child.stderr.on("data", (d) => (text += d));
    child.on("error", (e) => done({ code: 1, text: String(e), ms: Date.now() - t0 }));
    child.on("close", (code) => done({ code: code ?? 1, text, ms: Date.now() - t0 }));
  });
}
