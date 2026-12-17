/**
 * Pass and play: hides the whole game while the phone changes hands. Opaque,
 * so nobody reads the other player's row through it, and it only goes when
 * the named player says they're holding the phone.
 */
export function PassCover({ name, other, round, turn, onReady, onMenu }: {
  name: string;
  other: string;
  round: number;
  turn: 1 | 2;
  onReady: () => void;
  onMenu: () => void;
}) {
  return (
    <div className="pass-cover" role="dialog" aria-modal="true" aria-label={`${name}'s turn`}>
      <p className="pass-cover__round">Round {round}</p>
      <span className="pass-cover__icon" aria-hidden="true">{turn === 2 ? "🤝" : "🙈"}</span>
      <h2>{turn === 2 || round === 1 ? `Pass the phone to ${name}` : `${name} builds first`}</h2>
      <p className="pass-cover__text">
        {turn === 2 ? `${other}'s row is locked in. No peeking, ${other}.` : `${other}, look away while ${name} builds.`}
      </p>
      <button className="primary-btn pass-cover__go" onClick={onReady} autoFocus>
        I'm {name}
      </button>
      <button className="link-btn" onClick={onMenu}>🏠 Main menu (match saved)</button>
    </div>
  );
}
