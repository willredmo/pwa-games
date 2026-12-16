// Colour helpers shared by the board, the ants and the queue tiles.

const shadeCache = new Map<string, { light: string; dark: string; ink: string }>();

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(hex: string, to: number, amt: number): string {
  const [r, g, b] = hexToRgb(hex);
  const m = (v: number) => Math.round(v + (to - v) * amt);
  return `rgb(${m(r)},${m(g)},${m(b)})`;
}

export function shades(hex: string) {
  let s = shadeCache.get(hex);
  if (!s) {
    s = { light: mix(hex, 255, 0.38), dark: mix(hex, 0, 0.24), ink: mix(hex, 0, 0.62) };
    shadeCache.set(hex, s);
  }
  return s;
}
