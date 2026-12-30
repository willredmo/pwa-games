// The checks behind `pnpm quick`, each on its own so its own exit code counts, and all at the same time.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { run } from "./lib/cleanup.mjs";

const CHECKS = [
  ["The code type-checks", ["typecheck"]],
  ["Upgrades do what they say", ["upgrades"]],
  ["Online matches stay in step", ["netcheck", "120"]],
  ["1,500 simulated matches run", ["sim", "1500", "--aug=random", "--brief"]],
];

export async function testEngine({ app, out }) {
  const failed = [], passed = [], notes = [];
  await Promise.all(
    CHECKS.map(async ([what, args]) => {
      const r = await run("pnpm", ["-s", ...args], { cwd: app });
      const lines = r.text.trim().split("\n");
      writeFileSync(join(out, `engine-${args[0]}.txt`), r.text);
      if (r.code) failed.push(`${what}: no. ${lines.slice(-6).join("\n         ")}\n         All of it: tests/out/engine-${args[0]}.txt`);
      else if (args[0] === "sim") passed.push(`${what} (${lines[0]})`);
      else passed.push(`${what}${args[0] === "typecheck" ? "" : `: ${lines.at(-1)}`}`);
    }),
  );
  notes.push("The sim checks that matches run, not that they are balanced: its balance lines are in tests/out/engine-sim.txt.");
  return { title: "Rules and online play", passed, failed, notes };
}
