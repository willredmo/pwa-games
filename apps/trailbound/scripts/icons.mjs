// Renders public/icon.svg to the PNG icons with headless Chrome:
// icon-192, icon-512, apple-touch-icon (180, no rounding: iOS rounds it) and a
// maskable 512 (art inside the 80% safe zone on a full-bleed background).
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const svg = readFileSync(join(root, "public/icon.svg"), "utf8");
const dir = mkdtempSync(join(tmpdir(), "trailbound-icons-"));

function render(name, size, { square = false, inset = 0 } = {}) {
  let art = svg;
  if (square) art = art.replace('rx="112" ', "");
  const pad = Math.round(size * inset);
  const html = `<html><body style="margin:0;background:#2f5d3a;width:${size}px;height:${size}px;overflow:hidden">
    <div style="padding:${pad}px">${art.replace("<svg ", `<svg width="${size - 2 * pad}" height="${size - 2 * pad}" style="display:block" `)}</div></body></html>`;
  const file = join(dir, `${name}.html`);
  writeFileSync(file, html);
  execFileSync(chrome, [
    "--headless=new", "--disable-gpu", "--hide-scrollbars", "--default-background-color=00000000",
    `--window-size=${size},${size}`, `--screenshot=${join(root, "public", name + ".png")}`, `file://${file}`,
  ], { stdio: "ignore" });
}

render("icon-192", 192);
render("icon-512", 512);
render("apple-touch-icon", 180, { square: true });
render("maskable-512", 512, { square: true, inset: 0.1 });
