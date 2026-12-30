import type { ReactNode } from "react";

/** A number with its ⚔ or ♥, either way round ("+3⚔", "♥12"), or the sign alone. */
const STAT = /([+−-]?\d+%?\s?[⚔♥]\uFE0F?|[⚔♥]\uFE0F?\s?\d+|[⚔♥]\uFE0F?)/;

/** Text with every attack number in the attack colour and every health number in the health colour, as on the board. */
export function statText(text: string): ReactNode {
  return text.split(STAT).map((part, i) =>
    i % 2 ? (
      <span key={i} className={`stat-n ${part.includes("⚔") ? "stat--atk" : "stat--hp"}`}>
        {part}
      </span>
    ) : (
      part
    ),
  );
}
