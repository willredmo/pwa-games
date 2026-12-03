import { GRAPHICS, type Graphics } from "../game/graphics";

// The Graphics setting (High, Medium, Low): what this device draws, for
// phones that stutter or run hot. Local, and takes effect at once, so it sits
// in the in-game menu beside Style. See game/graphics.ts for what each drops.

const LABEL: Record<Graphics, string> = { high: "High", medium: "Medium", low: "Low" };
const BLURB: Record<Graphics, string> = {
  high: "Everything: full resolution, glows and effects",
  medium: "Lighter: fewer particles, no glows or blur",
  low: "Smoothest on older phones: lower resolution, 30 fps, no extras",
};

export function GraphicsSelect({ graphics, onGraphics }: { graphics: Graphics; onGraphics: (g: Graphics) => void }) {
  return (
    <div className="look-select graphics-select" role="radiogroup" aria-label="Graphics">
      <span className="look-select__head">
        Graphics
        <span className="graphics-select__options">
          {GRAPHICS.map((g) => (
            <button
              key={g}
              type="button"
              role="radio"
              aria-checked={graphics === g}
              className={`graphics-select__option${graphics === g ? " graphics-select__option--on" : ""}`}
              onClick={() => onGraphics(g)}
            >
              {LABEL[g]}
            </button>
          ))}
        </span>
      </span>
      <small>{BLURB[graphics]}</small>
    </div>
  );
}
