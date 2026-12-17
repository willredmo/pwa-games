import { Fragment, type ReactNode } from "react";

/**
 * The gold coin. Drawn, not the 🪙 emoji: iPhones draw that one in silver
 * (feedback obnelw8r). It scales with the text around it.
 */
export function Coin() {
  return (
    <svg className="coin" viewBox="0 0 20 20" role="img" aria-label="gold">
      <circle cx="10" cy="10" r="8.8" fill="#f2b92c" stroke="#a86f0c" strokeWidth="1.6" />
      <circle cx="10" cy="10" r="5.9" fill="#ffd45e" stroke="#c98a14" strokeWidth="1.1" />
      <path d="M10 6.9v6.2" stroke="#a86f0c" strokeWidth="2" strokeLinecap="round" />
      <path d="M4.3 8.2a6.2 6.2 0 0 1 3-3.4" stroke="#fff6cf" strokeWidth="1.3" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** Text written with 🪙 as a stand-in, with each one drawn as the coin. */
export function coins(node: ReactNode): ReactNode {
  if (typeof node !== "string" || !node.includes("🪙")) return node;
  return node.split("🪙").map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <Coin />}
      {part}
    </Fragment>
  ));
}
