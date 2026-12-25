import { useEffect, useRef, useState } from "react";
import { UnitPortrait } from "./UnitPortrait";

// The home screen's picture (direction A, design/menu): a camp at dusk with
// your units round the fire. Drawn 430 wide and scaled to the screen; it stands
// on the scene's bottom edge, so a short phone loses sky, not units.

const W = 430;
const H = 520;
/** Unit, its middle, and its picture's size, in the drawing's units; back to front. */
const UNITS: [string, number, number, number][] = [
  ["berserker", 332, 356, 118],
  ["archer", 98, 358, 116],
  ["warden", 54, 430, 132],
  ["medic", 378, 434, 126],
  ["knight", 138, 446, 146],
  ["squire", 296, 452, 126],
];
const INK = "#1b1630";
const FIRE = { x: 215, y: 415 };

/** Each unit's shadow: a pool under its feet, and a longer one cast away from the fire. */
const Shadow = ({ x, y, size }: { x: number; y: number; size: number }) => {
  const feet = y + size * 0.27;
  const dx = x - FIRE.x;
  const dy = (feet - FIRE.y) * 0.6;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return (
    <g transform={`translate(${x} ${feet})`} fill="#0e0818">
      <ellipse cx={size * 0.2} rx={size * 0.36} ry={size * 0.085} transform={`rotate(${angle})`} opacity=".38" />
      <ellipse rx={size * 0.21} ry={size * 0.06} opacity=".55" />
    </g>
  );
};

const Tent = ({ x, y, w }: { x: number; y: number; w: number }) => (
  <g transform={`translate(${x} ${y})`} stroke={INK} strokeWidth="3" strokeLinejoin="round">
    <path d={`M0 ${-w * 0.72}L${w / 2} 0H${-w / 2}z`} fill="#3f7fd0" />
    <path d={`M0 ${-w * 0.72}L${w / 2} 0H${w * 0.14}z`} fill="#2b5fa6" />
    <path d={`M0 ${-w * 0.45}L${w * 0.14} 0H${-w * 0.14}z`} fill="#241a33" />
    <path d={`M0 ${-w * 0.72}v-20`} />
    <path d={`M0 ${-w * 0.72 - 20}l17 6-17 7z`} fill="#ffc24a" />
  </g>
);

export function CampScene() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(() => Math.min(W, window.innerWidth));
  useEffect(() => {
    const fit = () => ref.current && setWidth(ref.current.clientWidth);
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  const k = width / W;
  return (
    <div ref={ref} className="camp" style={{ height: H * k }} aria-hidden="true">
      <svg viewBox={`0 0 ${W} ${H}`} className="camp__land">
        <defs>
          <radialGradient id="camp-fire">
            <stop offset="0" stopColor="#ffd27a" stopOpacity=".75" />
            <stop offset="1" stopColor="#ffb04a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="330" cy="236" r="40" fill="#ffe0a0" />
        <path d="M0 268L70 214l54 44 66-62 74 66 60-36 106 62v90H0z" fill="#6b3560" />
        <path d="M0 306c70-32 130-26 200-8s150 8 230-18v90H0z" fill="#47284f" />
        <Tent x={66} y={336} w={104} />
        <Tent x={372} y={334} w={92} />
        <path d="M0 332c90-14 340-14 430 0v188H0z" fill="#31223f" />
        <ellipse className="camp__glow" cx="215" cy="400" rx="190" ry="78" fill="url(#camp-fire)" />
        {UNITS.map(([key, x, y, size]) => (
          <Shadow key={key} x={x} y={y} size={size} />
        ))}
        <g stroke={INK} strokeWidth="3" strokeLinejoin="round">
          <path d="M190 424l50-14M190 410l50 14" stroke="#7a4a2c" strokeWidth="10" strokeLinecap="round" />
          <g className="camp__flame">
            <path d="M215 366c16 18 21 28 17 40-4 11-30 11-34 0-3-11 7-16 6-26 6 3 9 6 9 11 5-6 4-15 2-25z" fill="#ff8a3a" />
            <path d="M216 390c7 8 8 13 6 18-3 5-12 5-14 0-1-6 6-9 8-18z" fill="#ffe08a" stroke="none" />
          </g>
        </g>
      </svg>
      {UNITS.map(([key, x, y, size]) => (
        <span key={key} className="camp__unit" style={{ left: (x - size / 2) * k, top: (y - size / 2) * k }}>
          <UnitPortrait unitKey={key} side="player" size={Math.round(size * k)} />
        </span>
      ))}
    </div>
  );
}
