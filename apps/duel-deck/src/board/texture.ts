// Surface texture for the chibi art, laid over each material when a part is
// rasterised (chibi.ts), so it costs nothing per frame and the art file stays as
// drawn. The art names its fills by material ("kn-steel", "wa-hair"): each such
// shape gets a copy on top filled with that material's grain. The grains are
// only light and dark strokes, so every side's and style's colours show through.

/** Tile width, height, turn, and strokes; in the art's 200-unit space. */
const GRAINS: Record<string, [number, number, number, string]> = {
  // Beaten metal: brushed scratches and a few dents.
  metal: [37, 31, -18, `<g stroke-linecap="round" fill="none"><path d="M3 5h11M22 13h8M6 22h7M25 27h9" stroke="#fff" stroke-width=".8" opacity=".5"/><path d="M4 6.200h8M23 14.200h5M26 28.200h6M15 17h5" stroke="#26304a" stroke-width=".7" opacity=".24"/></g><g fill="#26304a" opacity=".16"><ellipse cx="18" cy="8" rx="2.200" ry="1.600"/><ellipse cx="32" cy="20" rx="1.800" ry="1.300"/><ellipse cx="9" cy="15" rx="1.900" ry="1.400"/><ellipse cx="19" cy="25" rx="1.600" ry="1.200"/></g><path d="M16.500 9.500q1.500 1.200 3.200 0M7.500 16.300q1.500 1 2.900 0" stroke="#fff" stroke-width=".6" fill="none" opacity=".5"/>`],
  // Woven cloth: a crossed thread.
  cloth: [3.6, 3.6, 45, `<path d="M0 .9h3.600M.9 0v3.600" stroke="#0c1030" stroke-width=".7" opacity=".17"/><path d="M0 2.700h3.600M2.700 0v3.600" stroke="#fff" stroke-width=".7" opacity=".12"/>`],
  wood: [9, 30, 0, `<g fill="none" stroke-linecap="round"><path d="M1.500 0q1.500 8 0 15t0 15M6.500 0q-1.500 7 0 13t0 17" stroke="#2a1408" stroke-width=".9" opacity=".45"/><path d="M4 2q1 7 0 12M8 16q-1 6 0 11" stroke="#ffd9a0" stroke-width=".7" opacity=".35"/></g>`],
  hair: [8, 34, 6, `<g fill="none" stroke-linecap="round"><path d="M1.500 0q2 9 0 17t0 17" stroke="#2a1420" stroke-width=".9" opacity=".3"/><path d="M4.500 3q1.500 8 0 16M7 18q-1.500 7 0 13" stroke="#fff" stroke-width=".8" opacity=".34"/><path d="M6.200 0q-1 6 0 12" stroke="#2a1420" stroke-width=".7" opacity=".22"/></g>`],
  leather: [9, 8, 15, `<g fill="#1c0c08" opacity=".32"><circle cx="1.800" cy="1.800" r=".8"/><circle cx="6" cy="3" r=".7"/><circle cx="3.500" cy="5.800" r=".8"/><circle cx="8" cy="6.500" r=".6"/></g><g fill="#ffe0b0" opacity=".25"><circle cx="4" cy="1.500" r=".6"/><circle cx="7.500" cy="4.800" r=".6"/><circle cx="1.500" cy="4.500" r=".5"/></g>`],
  stone: [26, 22, 0, `<path d="M4 3l4 3-1 4 4 3M19 12l-2 4 3 3" stroke="#242a3c" stroke-width=".9" fill="none" opacity=".45"/><path d="M5 2.700l4 3-1 4" stroke="#fff" stroke-width=".6" fill="none" opacity=".4"/><g fill="#242a3c" opacity=".3"><circle cx="15" cy="5" r="1"/><circle cx="22" cy="7" r=".8"/><circle cx="9" cy="18" r="1"/><circle cx="2" cy="15" r=".8"/></g>`],
  // Hammered gold: small facets.
  gold: [9, 8, 20, `<path d="M1 2.500q1.500-1.600 3 0M5.500 6q1.500-1.600 3 0" stroke="#fff" stroke-width=".9" fill="none" stroke-linecap="round" opacity=".55"/><path d="M1.200 3.600q1.300 1 2.600 0M5.700 7.100q1.300 1 2.600 0" stroke="#5a3200" stroke-width=".8" fill="none" stroke-linecap="round" opacity=".35"/>`],
  paper: [14, 5, 0, `<path d="M1 2.500h9" stroke="#6b4a20" stroke-width=".6" opacity=".3"/>`],
};
const OF: Record<string, keyof typeof GRAINS> = {
  steel: "metal", plate: "metal", rim: "metal", helm: "metal", bl: "metal",
  tun: "cloth", blue: "cloth", cloth: "cloth", red: "cloth", cape: "cloth", ink: "cloth", sh: "metal",
  plume: "hair", bplume: "hair", hair: "hair",
  wood: "wood", leather: "leather", stone: "stone",
  gold: "gold", brass: "gold", aurum: "metal", horn: "gold", paper: "paper",
};

/** Flat fills that are a material too: the Hoarder's plush. */
const FLAT: Record<string, keyof typeof GRAINS> = { "#ffb3c6": "cloth", "#ff9ab4": "cloth" };

let on = true;
/** Dev sheet only (?plain): draw the art without its texture. */
export const setTextures = (v: boolean) => void (on = v);

/** A part's SVG with its materials' grain laid over them. Call before recolouring: it goes by the art's own fills. */
export function textured(svg: string): string {
  if (!on) return svg;
  const used = new Set<string>();
  const out = svg.replace(/<(path|circle|rect|ellipse|polygon)\b([^<>]*?)fill="(?:url\(#[\w-]*?-(\w+)\)|(#\w+))"([^<>]*?)\/>/g, (all, tag: string, a: string, mat: string | undefined, hex: string | undefined, b: string) => {
    const grain = mat ? OF[mat] : FLAT[hex!];
    if (!grain) return all;
    used.add(grain);
    const rest = `${a}${b}`.replace(/\s(?:id|stroke[\w-]*)="[^"]*"/g, "");
    return `${all}<${tag}${rest} fill="url(#grain-${grain})" stroke="none"/>`;
  });
  const defs = [...used].map((g) => {
    const [w, h, turn, art] = GRAINS[g];
    return `<pattern id="grain-${g}" width="${w}" height="${h}" patternUnits="userSpaceOnUse" patternTransform="rotate(${turn})">${art}</pattern>`;
  });
  return defs.length ? out.replace("<defs>", `<defs>${defs.join("")}`) : out;
}
