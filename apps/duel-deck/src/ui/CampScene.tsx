import { useEffect, useRef, useState } from "react";
import { UnitPortrait } from "./UnitPortrait";
import { Campfire, CampfireDefs } from "./Campfire";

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
const FIRE = { x: 215, y: 418 };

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

/** `lit` is the side the fire is on: that wall catches the light. */
const Tent = ({ x, y, w, lit }: { x: number; y: number; w: number; lit: 1 | -1 }) => {
  const h = w * 0.72;
  return (
    <g transform={`translate(${x} ${y}) scale(${lit} 1)`} strokeLinejoin="round" strokeLinecap="round">
      <ellipse cy="1" rx={w * 0.6} ry="5" fill="#0e0818" opacity=".4" />
      <path d={`M0 ${-h}L${w * 0.66} 3M0 ${-h}L${-w * 0.66} 3`} stroke="#b99a78" strokeWidth="1.2" opacity=".7" />
      <path d={`M0 ${-h}L${w / 2} 0H${-w / 2}z`} fill="url(#camp-cloth-dark)" stroke={INK} strokeWidth="3" />
      <path d={`M0 ${-h}L${w / 2} 0H${w * 0.14}z`} fill="url(#camp-cloth-lit)" stroke={INK} strokeWidth="2" />
      {/* Folds, a stitched seam and a patch. */}
      <path d={`M${-w * 0.05} ${-h * 0.8}L${-w * 0.27} -3M${-w * 0.08} ${-h * 0.7}L${-w * 0.38} -3`} stroke="#173a72" strokeWidth="1.6" fill="none" opacity=".7" />
      <path d={`M${w * 0.07} ${-h * 0.78}L${w * 0.31} -3`} stroke="#2b5fa6" strokeWidth="1.4" fill="none" opacity=".8" />
      <path d={`M${-w * 0.44} -4.5H${-w * 0.17}M${w * 0.18} -4.5H${w * 0.44}`} stroke="#ffe0a0" strokeWidth="1" strokeDasharray="3 3" opacity=".6" />
      <path d={`M${-w * 0.33} ${-h * 0.3}l9 -2 1.5 9 -9 2z`} fill="#c9893f" stroke="#ffe0a0" strokeWidth=".8" strokeDasharray="2 1.6" />
      <path d={`M0 ${-w * 0.45}L${w * 0.14} 0H${-w * 0.14}z`} fill="#1a1128" stroke={INK} strokeWidth="2.4" />
      <path d={`M0 ${-w * 0.45}L${w * 0.14} 0l-7 0C${w * 0.05} ${-w * 0.15} ${w * 0.02} ${-w * 0.3} 0 ${-w * 0.45}z`} fill="#7fb2ee" opacity=".55" />
      <g transform={`scale(${lit} 1)`} stroke={INK}>
        <path d={`M0 ${-h}v-20`} strokeWidth="3" />
        <path d={`M0 ${-h - 20}c6-1 10 5 17 6-6 3-11 3-17 7z`} fill="#ffc24a" strokeWidth="2.4" />
      </g>
    </g>
  );
};

/** Grass tufts and pebbles on the ground: x, y, size. */
const TUFTS: [number, number, number][] = [
  [24, 352, 0.8], [150, 344, 0.7], [276, 342, 0.7], [402, 356, 0.8], [14, 392, 1], [416, 394, 1], [172, 372, 0.8], [262, 376, 0.8],
  [92, 486, 1.2], [214, 484, 1.1], [250, 502, 1.2], [30, 500, 1.3], [402, 496, 1.3], [342, 508, 1.2], [168, 508, 1.2],
];
const PEBBLES: [number, number, number][] = [
  [128, 398, 2], [292, 396, 2.2], [262, 470, 2.6], [196, 472, 2.2], [232, 458, 1.8], [82, 398, 2], [350, 398, 1.8], [330, 494, 2.8], [64, 484, 2.6], [212, 366, 1.6], [382, 382, 1.8], [44, 372, 1.8],
];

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
            <stop offset="0" stopColor="#ffc56a" stopOpacity=".95" />
            <stop offset=".22" stopColor="#ff8f3c" stopOpacity=".62" />
            <stop offset=".55" stopColor="#e0503a" stopOpacity=".24" />
            <stop offset="1" stopColor="#c23a4a" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="camp-moon" cx=".4" cy=".35"><stop stopColor="#fff4cf" /><stop offset="1" stopColor="#ffd38a" /></radialGradient>
          <radialGradient id="camp-moonlight"><stop offset=".3" stopColor="#ffdf9a" stopOpacity=".38" /><stop offset="1" stopColor="#ffdf9a" stopOpacity="0" /></radialGradient>
          <linearGradient id="camp-far" x2="0" y2="1"><stop stopColor="#85426d" /><stop offset="1" stopColor="#5a2d55" /></linearGradient>
          <linearGradient id="camp-near" x2="0" y2="1"><stop stopColor="#553059" /><stop offset="1" stopColor="#3b2147" /></linearGradient>
          <linearGradient id="camp-ground" x2="0" y2="1"><stop stopColor="#44294a" /><stop offset=".45" stopColor="#35243f" /><stop offset="1" stopColor="#251a33" /></linearGradient>
          <linearGradient id="camp-cloth-dark" x2="0" y2="1"><stop stopColor="#3a74c4" /><stop offset="1" stopColor="#24508f" /></linearGradient>
          <linearGradient id="camp-cloth-lit" x2="0" y2="1"><stop stopColor="#5b9be6" /><stop offset=".7" stopColor="#6f9bd0" /><stop offset="1" stopColor="#c08a6a" /></linearGradient>
        </defs>
        <circle cx="330" cy="236" r="78" fill="url(#camp-moonlight)" />
        <circle cx="330" cy="236" r="40" fill="url(#camp-moon)" />
        <g fill="#eab869" opacity=".45"><circle cx="316" cy="222" r="6" /><circle cx="341" cy="214" r="4" /><circle cx="350" cy="234" r="5" /><circle cx="327" cy="207" r="2.5" /></g>
        <path d="M0 268L70 214l54 44 66-62 74 66 60-36 106 62v90H0z" fill="url(#camp-far)" />
        {/* The hills' moonlit faces and ridges. */}
        <path d="M70 214l54 44-30 6-10-20zM190 196l74 66-40 4-12-34-14-10zM324 226l106 62-62-4-20-28z" fill="#a25a7c" opacity=".3" />
        <path d="M70 214l-14 30 6 26M190 196l-12 28 8 22-10 24M324 226l-14 22 4 20" stroke="#4a2348" strokeWidth="1.5" fill="none" opacity=".22" strokeLinejoin="round" />
        <path d="M0 306c70-32 130-26 200-8s150 8 230-18v90H0z" fill="url(#camp-near)" />
        <path d="M0 306c70-32 130-26 200-8s150 8 230-18" stroke="#7d4a72" strokeWidth="1.6" fill="none" opacity=".7" />
        <Tent x={66} y={336} w={104} lit={1} />
        <Tent x={372} y={334} w={92} lit={-1} />
        <path d="M0 332c90-14 340-14 430 0v188H0z" fill="url(#camp-ground)" />
        {/* Trodden earth, tufts and pebbles. */}
        <g fill="#5c3a4e" opacity=".35"><ellipse cx="215" cy="428" rx="118" ry="34" /><ellipse cx="96" cy="384" rx="42" ry="7" /><ellipse cx="336" cy="386" rx="40" ry="7" /><ellipse cx="290" cy="490" rx="60" ry="9" /><ellipse cx="120" cy="492" rx="54" ry="8" /></g>
        <path d="M30 420q24-5 46 0M360 474q24-5 44 0M148 382q18-4 34 0M250 388q16-4 32 0M96 508q26-5 52 0" stroke="#1d1229" strokeWidth="1.6" fill="none" opacity=".5" strokeLinecap="round" />
        {TUFTS.map(([x, y, s], i) => (
          <path key={i} transform={`translate(${x} ${y}) scale(${s})`} d="M-7 0Q-8-4-11-6Q-6-5-4.500-1Q-5-7-6-10Q-2-6-1-1Q0-8 2-12Q3-6 2.500-1Q4-6 8-8Q5-4 6 0z" fill={i % 2 ? "#523655" : "#4a3050"} />
        ))}
        {PEBBLES.map(([x, y, r], i) => (
          <g key={i}><ellipse cx={x} cy={y + r * 0.5} rx={r * 1.5} ry={r * 0.8} fill="#0e0818" opacity=".4" /><ellipse cx={x} cy={y} rx={r * 1.3} ry={r * 0.85} fill="#75617c" /><ellipse cx={x + (x < FIRE.x ? 1 : -1) * r * 0.4} cy={y - r * 0.25} rx={r * 0.6} ry={r * 0.35} fill="#d99a72" /></g>
        ))}
      </svg>
      <svg viewBox={`0 0 ${W} ${H}`} className="camp__land camp__glow">
        <ellipse cx={FIRE.x} cy="420" rx="205" ry="92" fill="url(#camp-fire)" />
      </svg>
      <svg viewBox={`0 0 ${W} ${H}`} className="camp__land">
        <CampfireDefs />
        {UNITS.map(([key, x, y, size]) => (
          <Shadow key={key} x={x} y={y} size={size} />
        ))}
        <Campfire x={FIRE.x} y={FIRE.y} />
      </svg>
      {UNITS.map(([key, x, y, size]) => (
        <span key={key} className="camp__unit" style={{ left: (x - size / 2) * k, top: (y - size / 2) * k }}>
          <UnitPortrait unitKey={key} side="player" size={Math.round(size * k)} />
        </span>
      ))}
    </div>
  );
}
