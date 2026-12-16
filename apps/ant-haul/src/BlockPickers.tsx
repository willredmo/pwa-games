import { useEffect, useRef } from "react";
import { BLOCK_STYLES, TILE_STYLES, awaiting, blockSet, tileArt, TILE_SPAN, type BlockStyle, type TileStyle } from "./blocks3d";
import { shades } from "./color";
import { drawBlock } from "./render";

const W = 84;
const H = 78;

interface PickerProps<T extends string> {
  value: T;
  onChange: (v: T) => void;
  /** One scrolling row instead of a grid. */
  strip?: boolean;
}

/**
 * Cards with a still preview each. `draw` returns false while a style's
 * sprites aren't ready, and is tried again until they are.
 */
function StylePicker<T extends string>({ styles, label, draw, value, onChange, strip }: PickerProps<T> & {
  styles: readonly { id: T; name: string }[];
  label: string;
  draw: (ctx: CanvasRenderingContext2D, id: T, dpr: number) => boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current!;
    const on = el.querySelector<HTMLElement>(".ant-card--on");
    if (strip && on) el.scrollLeft = on.offsetLeft - el.offsetLeft - (el.clientWidth - on.offsetWidth) / 2;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const canvases = [...el.querySelectorAll("canvas")];
    for (const c of canvases) {
      c.width = W * dpr;
      c.height = H * dpr;
    }
    const todo = new Set(styles.map((_, i) => i));
    let timer = 0;
    const work = () => {
      for (const i of todo) {
        const ctx = canvases[i].getContext("2d")!;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        if (draw(ctx, styles[i].id, dpr)) todo.delete(i);
      }
      if (todo.size) timer = window.setTimeout(work, 80);
    };
    work();
    return () => clearTimeout(timer);
  }, [styles, draw, strip]);

  return (
    <div className={strip ? "ants ants--strip" : "ants"} ref={root} role="group" aria-label={label}>
      {styles.map((d) => (
        <button key={d.id} className={`ant-card ${value === d.id ? "ant-card--on" : ""}`} aria-pressed={value === d.id} onClick={() => onChange(d.id)}>
          <canvas className="style-card__art" aria-hidden="true" style={{ width: W, height: H }} />
          <span>{d.name}</span>
        </button>
      ))}
    </div>
  );
}

const TILE_COLORS: Record<TileStyle, string> = { classic: "#3a8fd8", jelly: "#e8433f", crate: "#3fae49", cushion: "#8a5bd6", tin: "#f0a020", keycap: "#2fa5b5" };

function drawTile(ctx: CanvasRenderingContext2D, id: TileStyle): boolean {
  const hex = TILE_COLORS[id];
  const art = tileArt(id, hex);
  if (awaiting(id, art)) return false;
  const z = 54, x = (W - z) / 2, y = 11;
  if (art) ctx.drawImage(art.canvas, x - (z * (TILE_SPAN - 1)) / 2, y - (z * (TILE_SPAN - 1)) / 2, z * TILE_SPAN, z * TILE_SPAN);
  else {
    const sh = shades(hex);
    ctx.fillStyle = sh.dark;
    ctx.fillRect(x, y, z, z);
    ctx.fillStyle = hex;
    ctx.fillRect(x, y, z, z - 7);
    ctx.fillStyle = sh.light;
    ctx.fillRect(x, y, z, 4);
  }
  ctx.font = `800 22px -apple-system, "Segoe UI", Roboto, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 4;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(40,25,30,0.85)";
  ctx.strokeText("24", W / 2, y + z * 0.43);
  ctx.fillStyle = "#fff";
  ctx.fillText("24", W / 2, y + z * 0.43);
  return true;
}

// A scrap of a half-eaten picture: gaps show the blocks' sides.
const SCRAP = ["aaabbb", "aabbcc", "abbcc.", "bbcc..", "bcc.dd"];
const SCRAP_COLORS: Record<string, string> = { a: "#3a8fd8", b: "#ffcf4a", c: "#e8433f", d: "#3fae49" };
const COLORS = Object.values(SCRAP_COLORS);

function drawScrap(ctx: CanvasRenderingContext2D, id: BlockStyle, dpr: number): boolean {
  const s = 12.5;
  const set = blockSet(id, COLORS, s * dpr);
  if (awaiting(id, set)) return false;
  const x0 = (W - s * 6) / 2, y0 = 7;
  ctx.save();
  if (set) ctx.setTransform(1, 0, 0, 1, 0, 0);
  SCRAP.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch === ".") return;
    const x = x0 + c * s, y = y0 + r * s;
    if (set) set.draw(ctx, x * dpr, y * dpr, SCRAP_COLORS[ch], r * 6 + c);
    else drawBlock(ctx, x, y, s, SCRAP_COLORS[ch]);
  }));
  ctx.restore();
  return true;
}

export const TilePicker = (p: PickerProps<TileStyle>) => <StylePicker styles={TILE_STYLES} label="Colony tile design" draw={drawTile} {...p} />;
export const BlockPicker = (p: PickerProps<BlockStyle>) => <StylePicker styles={BLOCK_STYLES} label="Picture block design" draw={drawScrap} {...p} />;
