import { coins } from "../Coin";
/** Text with a shorter form for phones (`hud__long` / `hud__short`). */
export function LongShort({ long, short }: { long: string; short: string }) {
  return (
    <>
      <span className="hud__long">{coins(long)}</span>
      <span className="hud__short">{coins(short)}</span>
    </>
  );
}

