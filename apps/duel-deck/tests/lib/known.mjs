// tests/known-issues.json: problems already found and waiting for a fix. They are printed on every run but don't fail it.
import { readFileSync } from "node:fs";
import { join } from "node:path";

/** `check`: "team" or "works" (a unit), or "sideways" (a screen). An entry covers one thing and one complaint about it; anything else still fails. */
export function knownIssues(here, checks) {
  const list = JSON.parse(readFileSync(join(here, "known-issues.json"), "utf8")).filter((k) => checks.includes(k.check));
  const used = new Map();
  return {
    /** Is this failure on the list? Then it's noted there instead. */
    covers(check, id, text, move) {
      const k = list.find((x) => x.check === check && x.id === id && (!x.move || x.move === move) && text.includes(x.says));
      if (k && !used.has(k)) used.set(k, `${text}. ${k.note}`);
      return !!k;
    },
    lines: () => [...used.values()],
    /** Entries that no longer happen. */
    fixed: () => list.filter((k) => !used.has(k)),
  };
}
