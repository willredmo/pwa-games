// The home screen's campfire: stones, logs, embers, layered flames, sparks and
// smoke. Drawn round (0, 0), the middle of the fire's base, in the camp's units.
// Its own layer (see CampScene), so its movement never repaints the scenery.

/** Stones round the fire: middle, half width, half height, turn. The first four stand behind it. */
const STONES: [number, number, number, number, number][] = [
  [-33, -5, 9, 6.5, -10], [-13, -10, 9, 6, 4], [11, -10, 10, 6.5, -6], [32, -5, 9, 6.5, 12],
  [-46, 6, 9, 7, -14], [-34, 18, 10.5, 7, 6], [-12, 24, 11, 7, -4], [12, 24, 10, 6.5, 7], [33, 18, 10.5, 7, -8], [46, 6, 8.5, 6.5, 10],
];

const Stone = ([x, y, w, h, turn]: [number, number, number, number, number], i: number) => {
  // Lit on the side that faces the flames.
  const lx = -x * 0.09;
  return (
    <g key={i} transform={`translate(${x} ${y}) rotate(${turn})`}>
      <ellipse cy={h * 0.7} rx={w * 1.05} ry={h * 0.5} fill="#0e0818" opacity=".45" />
      <path d={`M${-w} ${h * 0.25}C${-w} ${-h * 0.6} ${-w * 0.5} ${-h} ${w * 0.05} ${-h}C${w * 0.7} ${-h} ${w} ${-h * 0.35} ${w} ${h * 0.3}C${w} ${h * 0.9} ${w * 0.4} ${h} 0 ${h}C${-w * 0.6} ${h} ${-w} ${h * 0.8} ${-w} ${h * 0.25}z`} fill={`url(#cf-stone${i % 2})`} stroke="#1b1630" strokeWidth="1.6" />
      <ellipse cx={lx} cy={-h * 0.45} rx={w * 0.58} ry={h * 0.32} fill="#ffb066" opacity=".6" />
      <path d={`M${w * 0.25} ${-h * 0.2}l${w * 0.18} ${h * 0.4}l${-w * 0.14} ${h * 0.35}M${-w * 0.5} ${h * 0.35}l${w * 0.25} ${h * 0.12}`} stroke="#1b1630" strokeWidth=".9" fill="none" opacity=".5" strokeLinecap="round" />
      <circle cx={-w * 0.3} cy={h * 0.1} r=".9" fill="#1b1630" opacity=".45" />
      <circle cx={w * 0.55} cy={-h * 0.1} r=".7" fill="#fff" opacity=".25" />
    </g>
  );
};

/** A log lying along x, 74 long, its cut end on the left. */
const Log = ({ at, turn, flip }: { at: string; turn: number; flip?: boolean }) => (
  <g transform={`translate(${at}) rotate(${turn})${flip ? " scale(-1 1)" : ""}`}>
    <path d="M-34 -7C-14 -8.5 14 -7.5 35 -5.5C38 -3 38 4 35 5.5C14 8 -14 8 -34 7z" fill="url(#cf-bark)" stroke="#1b1630" strokeWidth="1.8" strokeLinejoin="round" />
    {/* Bark: long uneven grain, a knot, and a broken-off twig. */}
    <path d="M-27 -3.6c10-1.4 18 .6 28-.6M6 -4.4c8 .8 16-.2 26 1M-25 .8c7 .8 12-.8 19 0M-2 1c9 1.2 20-.6 34 .8M-26 4.6c12 1.2 22-.4 32 .4M12 4.6c6-.8 12 .2 19-.8" stroke="#2a1524" strokeWidth="1.1" fill="none" strokeLinecap="round" opacity=".75" />
    <path d="M-28 -5.4c18-1.4 38-.8 60 .8" stroke="#e08a4a" strokeWidth="1.4" fill="none" strokeLinecap="round" opacity=".75" />
    <ellipse cx="-13" cy="1.5" rx="3.4" ry="2.1" fill="#2a1524" /><ellipse cx="-13" cy="1.3" rx="1.7" ry="1" fill="#7d4a30" />
    {/* Charred toward the fire, with embers in the cracks. */}
    <path d="M0 -7.8C14 -7.5 26 -6.4 35 -5.5C38 -3 38 4 35 5.5C24 7 12 7.6 2 7.6C8 3 -4 -2 0 -7.8z" fill="#160c18" opacity=".55" />
    <path className="cf-ember" d="M7 -3l5 2 3-2.4M10 3.4l6-1.6 4 2.4M21 -2.2l4 1.8 5-1" stroke="#ff7a2a" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <ellipse cx="-34" rx="4.4" ry="7" fill="#e2b27c" stroke="#1b1630" strokeWidth="1.6" />
    <ellipse cx="-34" rx="2.8" ry="4.6" fill="none" stroke="#a86d42" strokeWidth=".9" /><ellipse cx="-34" rx="1.2" ry="2.1" fill="none" stroke="#a86d42" strokeWidth=".9" />
  </g>
);

/** Sparks: start x, drift, height, size, seconds, delay. */
const SPARKS: [number, number, number, number, number, number][] = [
  [-10, -16, -112, 1.7, 2.6, 0], [6, 14, -126, 1.4, 3.1, 0.5], [14, 24, -92, 1.8, 2.4, 1.1], [-4, -6, -138, 1.3, 3.5, 1.6],
  [-16, -28, -86, 1.5, 2.8, 2.0], [2, 10, -104, 1.9, 2.5, 0.9], [10, -8, -120, 1.2, 3.3, 2.4], [-7, 18, -98, 1.5, 2.9, 1.9],
];

export function CampfireDefs() {
  return (
    <defs>
      <linearGradient id="cf-stone0" x2="0" y2="1"><stop stopColor="#8d8199" /><stop offset=".55" stopColor="#5b4f70" /><stop offset="1" stopColor="#2f2643" /></linearGradient>
      <linearGradient id="cf-stone1" x2="0" y2="1"><stop stopColor="#9a8a90" /><stop offset=".55" stopColor="#675567" /><stop offset="1" stopColor="#372840" /></linearGradient>
      <linearGradient id="cf-bark" x2="0" y2="1"><stop stopColor="#a8643a" /><stop offset=".45" stopColor="#74412c" /><stop offset="1" stopColor="#3b2027" /></linearGradient>
      <radialGradient id="cf-bed"><stop stopColor="#fff0a8" /><stop offset=".35" stopColor="#ffab3d" /><stop offset=".7" stopColor="#d8431c" /><stop offset="1" stopColor="#5a1a1c" stopOpacity="0" /></radialGradient>
      <linearGradient id="cf-f1" x2="0" y2="1"><stop stopColor="#e8361a" stopOpacity=".55" /><stop offset=".4" stopColor="#f4511e" /><stop offset="1" stopColor="#ff8a2a" /></linearGradient>
      <linearGradient id="cf-f2" x2="0" y2="1"><stop stopColor="#ff7a22" stopOpacity=".8" /><stop offset=".5" stopColor="#ff9a2e" /><stop offset="1" stopColor="#ffc04a" /></linearGradient>
      <linearGradient id="cf-f3" x2="0" y2="1"><stop stopColor="#ffb63c" stopOpacity=".85" /><stop offset=".55" stopColor="#ffd65e" /><stop offset="1" stopColor="#fff0a0" /></linearGradient>
      <radialGradient id="cf-core"><stop stopColor="#fffdf0" /><stop offset=".6" stopColor="#fff6c4" stopOpacity=".9" /><stop offset="1" stopColor="#ffec90" stopOpacity="0" /></radialGradient>
      <radialGradient id="cf-halo"><stop stopColor="#ff9a3a" stopOpacity=".5" /><stop offset=".45" stopColor="#ff6a2a" stopOpacity=".2" /><stop offset="1" stopColor="#ff5a2a" stopOpacity="0" /></radialGradient>
      <radialGradient id="cf-smoke"><stop stopColor="#d9c6d6" stopOpacity=".3" /><stop offset="1" stopColor="#d9c6d6" stopOpacity="0" /></radialGradient>
    </defs>
  );
}

export function Campfire({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="cf-smoke"><ellipse cx="4" cy="-88" rx="17" ry="22" fill="url(#cf-smoke)" /></g>
      <g className="cf-smoke cf-smoke--2"><ellipse cx="-5" cy="-84" rx="14" ry="19" fill="url(#cf-smoke)" /></g>
      <ellipse className="cf-halo" cy="-34" rx="88" ry="82" fill="url(#cf-halo)" />
      {STONES.slice(0, 4).map(Stone)}
      <ellipse cy="5" rx="36" ry="13" fill="#1a0f1e" />
      <ellipse className="cf-ember" cy="4" rx="34" ry="12" fill="url(#cf-bed)" />
      <Log at="-9 4" turn={-15} />
      <g className="cf-t1"><path d="M0 -92C5 -74 27 -60 31 -35C34 -13 21 4 0 4C-21 4 -34 -13 -31 -35C-29 -47 -18 -52 -17 -65C-11 -59 -8 -53 -8 -47C-2 -60 -3 -77 0 -92z" fill="url(#cf-f1)" /></g>
      <g className="cf-t2"><path d="M-23 -62C-17 -46 -7 -36 -11 -13C-14 2 -31 3 -34 -13C-36 -28 -24 -41 -23 -62z" fill="url(#cf-f1)" /></g>
      <g className="cf-t3"><path d="M24 -70C23 -53 37 -41 34 -17C32 2 12 3 10 -12C7 -32 24 -46 24 -70z" fill="url(#cf-f1)" /></g>
      <Log at="10 9" turn={13} flip />
      <g className="cf-t4"><path d="M3 -69C8 -53 23 -44 22 -22C21 -5 11 3 0 3C-13 3 -22 -7 -21 -24C-20 -37 -9 -41 -7 -53C-2 -48 0 -43 0 -39C5 -48 5 -59 3 -69z" fill="url(#cf-f2)" /></g>
      <g className="cf-t5"><path d="M-1 -46C5 -35 14 -28 13 -13C12 -2 6 3 0 3C-7 3 -14 -4 -13 -15C-12 -26 -4 -31 -1 -46z" fill="url(#cf-f3)" /></g>
      <ellipse className="cf-t5" cy="-9" rx="9" ry="12" fill="url(#cf-core)" />
      {[[-19, 10, 2], [-8, 12, 1.6], [5, 12, 2.1], [18, 10, 1.7]].map(([cx, cy, r], i) => (
        <circle key={i} className={`cf-ember cf-ember--${i % 2}`} cx={cx} cy={cy} r={r} fill={i % 2 ? "#ffcf5a" : "#ff8a2e"} />
      ))}
      {STONES.slice(4).map((s, i) => Stone(s, i + 1))}
      {SPARKS.map(([sx, dx, dy, r, s, d], i) => (
        <circle key={i} className="cf-spark" cx={sx} cy="-30" r={r} fill={i % 3 ? "#ffc04a" : "#fff0a0"}
          style={{ "--dx": `${dx}px`, "--dy": `${dy}px`, "--mx": `${-dx * 0.35}px`, "--my": `${dy * 0.5}px`, animationDuration: `${s}s`, animationDelay: `${-d}s` } as React.CSSProperties} />
      ))}
    </g>
  );
}
