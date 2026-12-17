import { MORE } from "./pictures";
import { Painter, type Def, type Picture } from "./paint";
import type { Difficulty } from "./sim";

export type { Picture };

// The first 24 pictures (the rest are in pictures.ts) and, at the bottom, PLAN:
// the order they're played in and how hard each one is. Each is drawn with
// shapes (paint.ts) on a grid of 36–48 blocks a side. Every colour is an ant colour, so colours
// in one picture must be easy to tell apart (`pnpm deals` checks).
//
// After changing a picture, run `pnpm deals`: puzzles are made for, and
// checked against, the exact blocks.

const PICTURES: Def[] = [
  {
    name: "Cherries", w: 36, h: 34,
    palette: { red: "#e0344a", deep: "#97163a", shine: "#ffd3d6", leaf: "#43a047", vein: "#a4d65e", stem: "#7a4a24" },
    draw(p) {
      p.curve("stem", 1.7, [23, 4, 16, 10, 11, 19]);
      p.curve("stem", 1.7, [23, 4, 26, 12, 26, 20]);
      p.blob("leaf", [23, 4, 14, 1, 5, 4, 3, 9, 10, 10, 18, 8]);
      p.curve("vein", 1.1, [21, 5, 13, 5, 6, 7]);
      for (const [x, y] of [[10, 25], [26, 26]]) {
        p.ell("deep", x, y, 7.8);
        p.on(["deep"], () => p.ell("red", x - 1, y - 1.2, 7.2));
        p.ell("shine", x - 3.4, y - 3.4, 1.9, 1.4, -35);
      }
    },
  },
  {
    name: "Toadstool", w: 38, h: 36,
    palette: { cap: "#e53e3e", shade: "#a01c34", spot: "#fff5ea", stalk: "#f3d3a4", under: "#c08a58", grass: "#5cb85c", dark: "#2e7d4f" },
    draw(p) {
      p.blob("stalk", [14, 18, 13, 26, 11, 33, 19, 35, 27, 33, 25, 26, 24, 18]);
      p.on(["stalk"], () => p.blob("under", [21, 17, 22, 26, 22, 35, 30, 35, 28, 17]));
      p.blob("cap", [3, 18, 5, 10, 12, 4, 19, 2, 26, 4, 33, 10, 35, 18, 28, 20.5, 19, 21.5, 10, 20.5]);
      p.on(["cap"], () => {
        p.blob("shade", [2, 17, 10, 19, 19, 19.5, 28, 18, 32, 8, 38, 12, 36, 23, 19, 24, 2, 23]);
      });
      p.on(["cap", "shade"], () => {
        p.ell("spot", 17, 7, 3.6, 2.8); p.ell("spot", 8.5, 12.5, 2.6, 2.9); p.ell("spot", 27.5, 10.5, 3, 3.2);
        p.ell("spot", 18, 15, 3.2, 2.5); p.ell("spot", 32, 17, 1.7, 2);
      });
      p.on(["", "stalk", "under"], () => {
        p.blob("grass", [0, 33, 5, 30, 10, 32.5, 19, 34, 28, 32.5, 33, 30, 38, 33, 39, 38, -1, 38]);
      });
      for (const x of [3, 7, 31, 35]) p.poly("dark", [x - 1.5, 36, x, 28, x + 1.5, 36]);
    },
  },
  {
    name: "Fried Egg", w: 38, h: 36,
    palette: { pan: "#3d4454", rim: "#7d889c", white: "#fffaf0", edge: "#e5c896", yolk: "#ffb420", glow: "#ffe27a", handle: "#b5552e" },
    draw(p) {
      p.line("handle", 4.4, [28, 8, 35.5, 2.5]);
      p.ell("rim", 17, 20, 16.6, 15.6);
      p.ell("pan", 17, 20, 14.6, 13.6);
      p.blob("edge", [7, 13, 14, 9, 20, 11, 27, 13, 28, 20, 26, 27, 19, 30, 12, 29, 6, 24, 7.5, 18]);
      p.blob("white", [8.5, 14, 14, 10.5, 19.5, 12.2, 25.5, 14, 26.5, 20, 24.5, 25.5, 18.5, 28, 12.5, 27, 7.8, 23.5, 9, 18]);
      p.ell("yolk", 17.5, 19.5, 5.6, 5.4);
      p.ell("glow", 15.8, 17.6, 2.3, 1.7, -30);
    },
  },
  {
    name: "Rubber Duck", w: 40, h: 37,
    palette: { body: "#ffd23f", shade: "#e8962a", beak: "#f2542d", eye: "#262a3a", water: "#4aa8e0", foam: "#d5f1fc" },
    draw(p) {
      p.blob("body", [4, 20, 10, 23, 17, 22, 22, 19, 30, 19, 36, 24, 34, 32, 26, 36, 13, 36, 6, 31]);
      p.ell("body", 25, 11.5, 9.2, 9);
      p.on(["body"], () => {
        p.blob("shade", [4, 27, 14, 32.5, 26, 32.5, 34, 26, 38, 28, 34, 38, 6, 38]);
        p.curve("shade", 1.6, [11, 25, 15, 29.5, 22, 29, 25, 24]);
      });
      p.blob("beak", [32, 10, 38, 11, 39, 13.5, 33, 16, 31, 13.5]);
      p.ell("eye", 28, 8.8, 1.7, 2.1);
      p.dots("foam", [28, 7]);
      p.on(["", "body", "shade"], () => p.blob("water", [-1, 32, 5, 30.5, 11, 32.5, 18, 31.5, 25, 33, 32, 31.5, 41, 32, 41, 39, -1, 39]));
      p.on(["water"], () => { p.curve("foam", 1.2, [2, 34, 9, 35, 16, 34, 23, 35.5]); p.curve("foam", 1.2, [27, 34.2, 33, 35, 38, 34]); });
    },
  },
  {
    name: "Goldfish", w: 42, h: 38,
    palette: { sea: "#2b8ac9", light: "#7fd0ee", gold: "#ff8f1f", belly: "#ffd35c", fin: "#e0452b", eye: "#1f2437", white: "#ffffff", weed: "#2f9e6a" },
    draw(p) {
      p.fill("sea");
      p.blob("light", [-2, -2, 44, -2, 44, 5, 32, 9, 22, 6, 11, 9, -2, 6]);
      p.blob("fin", [28, 18, 35, 9, 40, 8, 38, 18, 41, 28, 35, 28]);
      p.blob("fin", [14, 12, 19, 5, 27, 8, 27, 14]);
      p.blob("fin", [17, 26, 19, 32, 25, 31, 25, 25]);
      p.blob("gold", [4, 19, 10, 12, 19, 10.5, 27, 14, 32, 18.5, 27, 24, 19, 27, 10, 26]);
      p.on(["gold"], () => {
        p.blob("belly", [3, 21, 12, 22, 22, 22.5, 30, 20, 27, 30, 8, 30]);
        p.curve("fin", 1.1, [14, 12, 16, 18, 14, 25]);
      });
      p.blob("fin", [18, 18, 24, 18, 25, 22, 20, 22]);
      p.ell("white", 9.5, 17, 2.9); p.ell("eye", 9.2, 17.2, 1.75);
      for (const [x, y] of [[4, 11], [7, 7]]) p.ell("white", x, y, 1.1);
      p.curve("weed", 2.4, [33, 40, 35, 35, 33, 31, 35, 29]); p.curve("weed", 2.4, [38, 40, 37, 36, 39, 33]);
      p.curve("weed", 2.4, [5, 40, 3, 35, 6, 31]);
    },
  },
  {
    name: "Cactus", w: 42, h: 40,
    palette: { sky: "#ffcf94", sun: "#ff7438", sand: "#dfb455", dune: "#b9763a", cactus: "#3fa35b", dark: "#1f6b4a", bloom: "#ef4f8b", pot: "#ffffff" },
    draw(p) {
      p.fill("sky");
      p.ell("sun", 32, 11, 7.5);
      p.blob("sand", [-2, 30, 10, 27, 22, 30, 34, 27, 44, 29, 44, 42, -2, 42]);
      p.blob("dune", [-2, 36, 12, 33, 24, 36, 44, 33, 44, 42, -2, 42]);
      p.line("cactus", 9, [20, 10, 20, 36]);
      p.line("cactus", 5.4, [20, 25, 9.5, 25]); p.line("cactus", 5.4, [9.5, 25, 9.5, 17]);
      p.line("cactus", 5.4, [20, 21, 31, 21]); p.line("cactus", 5.4, [31, 21, 31, 14]);
      p.on(["cactus"], () => {
        p.line("dark", 1.3, [23, 5, 23, 37]); p.line("dark", 1.3, [17.5, 9, 17.5, 33]);
        p.line("dark", 1.3, [11, 15, 11, 24]); p.line("dark", 1.3, [32.6, 13, 32.6, 23]); p.line("dark", 1.3, [9, 27, 19, 27]);
      });
      p.ell("bloom", 20, 5, 3.4, 2.6); p.ell("pot", 20, 5, 1.2);
      p.ell("bloom", 9.5, 13.5, 2.2, 1.8);
      p.ell("pot", 35, 35, 3, 1.6); p.ell("pot", 6, 36, 2, 1.3);
    },
  },
  {
    name: "Watermelon", w: 44, h: 38,
    palette: { cloth: "#bfe3f5", check: "#6db4dd", flesh: "#f2455a", light: "#ff8d8d", pith: "#eaf6cf", rind: "#3ba055", dark: "#17643f", seed: "#2b1b24" },
    draw(p) {
      p.fill("cloth");
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if ((r + c) % 2) p.rect("check", c * 11, r * 10, 11, 10);
      p.slice("dark", 22, 8, 21.6); p.slice("rind", 22, 8, 20.2); p.slice("pith", 22, 8, 18); p.slice("flesh", 22, 8, 16.6);
      p.on(["flesh"], () => p.blob("light", [4, 7, 40, 7, 36, 12.5, 22, 14, 8, 12.5]));
      for (const [x, y] of [[12, 12], [20, 12.5], [29, 12], [35, 12], [15, 18], [24, 18.5], [31, 18], [20, 23.5], [27, 23]]) p.ell("seed", x, y, 0.95, 1.5);
    },
  },
  {
    name: "Sailboat", w: 44, h: 40,
    palette: { sky: "#a8dcf5", cloud: "#ffffff", sun: "#ffd84d", sail: "#ffdcae", red: "#e5483f", hull: "#9a5428", plank: "#5e3018", sea: "#2c7fc4", deep: "#174f8c" },
    draw(p) {
      p.fill("sky");
      p.ell("sun", 37, 7, 4.6);
      for (const [x, y] of [[7, 8], [36, 16]]) { p.ell("cloud", x, y, 4.4, 2.2); p.ell("cloud", x + 2, y - 1.6, 2.6, 2.2); }
      p.rect("plank", 21, 3, 1.6, 27);
      p.poly("sail", [20.4, 4, 20.4, 26, 6, 26]);
      p.poly("red", [23.4, 6, 36, 26, 23.4, 26]);
      p.on(["sail"], () => { p.rect("red", 0, 15, 44, 3); p.rect("red", 0, 21, 44, 2); });
      p.on(["red"], () => p.poly("sail", [23, 12, 30, 23, 23, 23]));
      p.poly("red", [22.6, 1, 28, 3, 22.6, 5]);
      p.poly("hull", [4, 28, 40, 28, 34, 36, 10, 36]);
      p.on(["hull"], () => p.rect("plank", 0, 31, 44, 1.6));
      p.blob("sea", [-2, 34, 5, 32.5, 12, 34.5, 20, 33, 28, 34.5, 36, 33, 46, 34, 46, 42, -2, 42]);
      p.blob("deep", [-2, 38, 8, 36.5, 18, 38, 30, 36.5, 46, 38, 46, 43, -2, 43]);
    },
  },
  {
    name: "Cat", w: 44, h: 40,
    palette: { wall: "#b7a5ea", paper: "#8b72d0", fur: "#f29436", stripe: "#b5561c", cream: "#fff1dc", ink: "#2a2233", eye: "#5fd07a", pink: "#f57f9b" },
    draw(p) {
      p.fill("wall");
      for (let i = -1; i < 9; i++) p.line("paper", 1.6, [i * 8 - 8, 42, i * 8 + 12, -2]);
      for (const s of [-1, 1]) {
        p.poly("fur", [22 + s * 18, 2, 22 + s * 5, 10, 22 + s * 18, 22]);
        p.poly("pink", [22 + s * 15.6, 7, 22 + s * 9, 11, 22 + s * 15.6, 16]);
      }
      p.blob("fur", [4, 22, 8, 12, 22, 8, 36, 12, 40, 22, 37, 32, 22, 38, 7, 32]);
      p.on(["fur"], () => {
        for (const x of [17, 22, 27]) p.line("stripe", 2, [x, 6, 22 + (x - 22) * 0.7, 14.5]);
        for (const s of [-1, 1]) { p.line("stripe", 1.8, [22 + s * 19, 21, 22 + s * 13.5, 22.5]); p.line("stripe", 1.8, [22 + s * 18, 27, 22 + s * 13, 27]); }
        p.ell("cream", 17.5, 30, 6.5, 5.6); p.ell("cream", 26.5, 30, 6.5, 5.6);
      });
      for (const s of [-1, 1]) {
        p.ell("ink", 22 + s * 8.5, 20.5, 4.2, 4); p.ell("eye", 22 + s * 8.5, 20.5, 3.1, 3); p.ell("ink", 22 + s * 8.2, 20.5, 1.1, 2.7);
      }
      p.poly("pink", [19, 25.4, 25, 25.4, 22, 29]);
      p.line("ink", 1, [22, 29, 22, 31.6]); p.curve("ink", 1.1, [17, 32, 19.5, 33.8, 22, 32, 24.5, 33.8, 27, 32]);
    },
  },
  {
    name: "Cupcake", w: 42, h: 42,
    palette: { wall: "#fac8da", dot: "#ee86ad", ice: "#ffffff", swirl: "#8fd9d0", shade: "#3aa6a0", case: "#e2557f", pleat: "#a52c5c", cherry: "#d4202f", gold: "#ffc93c", choc: "#6b3a22" },
    draw(p) {
      p.fill("wall");
      for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) p.ell("dot", c * 8 + (r % 2) * 4 + 1, r * 8 + 2, 1.3);
      p.poly("case", [8, 25, 34, 25, 30.5, 40, 11.5, 40]);
      p.on(["case"], () => { for (let i = 0; i < 5; i++) p.poly("pleat", [10 + i * 5.2, 24, 12.6 + i * 5.2, 24, 13.6 + i * 4.1, 41, 12 + i * 4.1, 41]); });
      p.ell("swirl", 21, 23.5, 16, 5); p.ell("swirl", 21, 17, 12.2, 5); p.ell("swirl", 21, 11.5, 7.8, 4.4);
      p.on(["swirl"], () => {
        p.curve("shade", 1.9, [5, 25.5, 14, 28, 28, 28, 38, 24.5]); p.curve("shade", 1.8, [9, 19, 16, 21.5, 27, 21.5, 34, 18]); p.curve("shade", 1.7, [13, 13.5, 19, 15.5, 26, 15, 30, 12]);
        p.curve("ice", 1.5, [8, 22, 13, 20.5, 18, 22.6]); p.curve("ice", 1.5, [12, 16, 16, 14.6, 20, 16.4]); p.curve("ice", 1.4, [16, 10, 19, 9.4]);
      });
      p.ell("cherry", 21, 6, 3.6, 3.5); p.ell("ice", 19.8, 5, 1.1);
      for (const [x, y, d] of [[26, 24, 1], [31, 22, 0], [20, 25, 0], [25, 18, 0], [29, 16, 1], [14, 24.6, 1], [23, 12, 1]]) p.line(d ? "gold" : "choc", 1.2, d ? [x, y, x + 1.6, y + 1.2] : [x, y, x + 1.8, y - 1]);
    },
  },
  {
    name: "Hot Air Balloon", w: 42, h: 44,
    palette: { sky: "#8fd0f2", cloud: "#ffffff", red: "#e4413b", gold: "#ffc531", blue: "#3558b8", plum: "#7c2f78", rope: "#5d3a20", wicker: "#c98844", hill: "#6bbf59", far: "#2f8f5b" },
    draw(p) {
      p.fill("sky");
      for (const [x, y] of [[6, 10], [35, 25], [5, 27]]) { p.ell("cloud", x, y, 4.6, 2); p.ell("cloud", x + 1, y - 1.5, 2.4, 2); }
      p.blob("far", [-2, 40, 8, 35, 18, 38, 30, 34, 44, 38, 44, 46, -2, 46]);
      p.blob("hill", [-2, 42, 12, 39, 26, 41, 44, 40, 44, 46, -2, 46]);
      p.line("rope", 1, [14, 25, 18.4, 33]); p.line("rope", 1, [28, 25, 23.6, 33]);
      p.blob("red", [21, 1, 31, 4, 35.5, 13, 32, 22, 25, 29, 21, 29.8, 17, 29, 10, 22, 6.5, 13, 11, 4]);
      p.on(["red"], () => {
        p.blob("gold", [21, 0, 29, 5, 30.4, 13, 28, 22, 22.5, 31, 19.5, 31, 14, 22, 11.6, 13, 13, 5]);
      });
      p.on(["gold"], () => p.blob("blue", [21, 0, 25, 6, 25.6, 13, 24.4, 22, 21.8, 31, 20.2, 31, 17.6, 22, 16.4, 13, 17, 6]));
      p.on(["red", "gold", "blue"], () => p.curve("plum", 2.4, [4, 16, 12, 19.5, 21, 20.8, 30, 19.5, 38, 16]));
      p.rect("wicker", 17, 32.6, 8, 6.4, 1.4);
      p.on(["wicker"], () => { p.rect("rope", 16, 32.6, 10, 1.4); p.rect("rope", 16, 36, 10, 1); });
    },
  },
  {
    name: "Owl", w: 44, h: 42,
    palette: { night: "#263463", moon: "#ffe06e", star: "#9fb4f5", brown: "#9c6236", dark: "#54301f", tan: "#d3a27c", cream: "#fff3de", amber: "#ff9500", ink: "#171520", leaf: "#3f9b62" },
    draw(p) {
      p.fill("night");
      p.ell("moon", 33, 10, 8.4);
      for (const [x, y] of [[4, 5], [9, 13], [3, 21], [40, 24], [15, 3]]) { p.ell("star", x + 0.5, y + 0.5, 1.1); }
      p.line("dark", 3.4, [-1, 37, 45, 35]);
      p.poly("brown", [9, 4, 18, 9, 10, 16]); p.poly("brown", [35, 4, 26, 9, 34, 16]);
      p.blob("brown", [10, 14, 15, 8, 22, 7, 29, 8, 34, 14, 34, 26, 30, 35, 22, 38, 14, 35, 10, 26]);
      p.on(["brown"], () => {
        p.blob("tan", [15, 22, 22, 20, 29, 22, 28, 32, 22, 37, 16, 32]);
        p.blob("dark", [8, 18, 13, 22, 14, 31, 17, 39, 6, 36]); p.blob("dark", [36, 18, 31, 22, 30, 31, 27, 39, 38, 36]);
      });
      p.on(["tan"], () => { for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) p.ell("cream", 16 + c * 4 + (r % 2) * 2, 24.5 + r * 3.4, 1.3, 1); });
      for (const x of [16.2, 27.8]) { p.ell("cream", x, 15.5, 5.6); p.ell("amber", x, 15.5, 3.9); p.ell("ink", x, 15.5, 2.2); p.dots("cream", [x - 1.2, 14]); }
      p.poly("amber", [19.6, 18, 24.4, 18, 22, 23]);
      p.line("amber", 1.7, [17, 36, 17, 38.6]); p.line("amber", 1.7, [20, 36.4, 20, 38.6]); p.line("amber", 1.7, [24, 36.4, 24, 38.4]); p.line("amber", 1.7, [27, 36, 27, 38.2]);
      p.blob("leaf", [36, 35, 39, 30, 44, 30, 42, 35]); p.blob("leaf", [2, 37, 5, 40, 10, 41, 8, 37]);
    },
  },
  {
    name: "Lighthouse", w: 44, h: 42,
    palette: { dusk: "#f7a072", high: "#7d5ba6", glow: "#ffe38a", white: "#fff7ea", red: "#d93a3f", iron: "#2c2f45", rock: "#9a8880", shade: "#624a56", sea: "#2f86a8", deep: "#1a4f73" },
    draw(p) {
      p.fill("dusk");
      p.blob("high", [-2, -2, 46, -2, 46, 12, 34, 15, 20, 12, 8, 15, -2, 13]);
      p.poly("glow", [22, 8.6, 45, 0, 45, 15]); p.poly("glow", [22, 8.6, -1, 3, -1, 14]);
      p.blob("sea", [-2, 32, 10, 31, 24, 32.5, 46, 31, 46, 44, -2, 44]);
      p.blob("deep", [-2, 38, 10, 36.5, 24, 38.5, 46, 37, 46, 44, -2, 44]);
      p.blob("rock", [8, 39, 11, 33, 17, 30, 27, 30, 34, 33, 38, 39, 23, 41]);
      p.on(["rock"], () => p.blob("shade", [24, 30, 36, 31, 40, 41, 22, 42, 26, 36]));
      p.poly("white", [17.6, 13, 26.4, 13, 29, 33, 15, 33]);
      p.on(["white"], () => { p.rect("red", 0, 16.5, 44, 4.4); p.rect("red", 0, 25.4, 44, 4.4); });
      p.rect("iron", 15.5, 11.6, 13, 1.8); p.rect("iron", 18, 5.6, 8, 6); p.rect("glow", 19.4, 6.8, 5.2, 4.6);
      p.poly("red", [16.6, 6, 27.4, 6, 22, 1]);
      p.rect("iron", 20.6, 29, 2.8, 4.4, 1); p.rect("iron", 21, 21.8, 2, 2.6);
      for (const [x, y] of [[4, 34.4], [36, 34], [10, 40], [37, 40.4]]) p.line("white", 1.1, [x, y, x + 4, y]);
    },
  },
  {
    name: "Rocket", w: 44, h: 44,
    palette: { space: "#1d2350", haze: "#5a3f9e", star: "#ffe58a", hull: "#f4f3fa", side: "#a9b0cc", red: "#e8413f", dark: "#8e1b3c", glass: "#4cc3ee", flame: "#ff9726" },
    draw(p) {
      p.fill("space");
      p.blob("haze", [-2, 30, 10, 24, 18, 32, 30, 30, 46, 20, 46, 34, 32, 42, 18, 46, -2, 46]);
      for (const [x, y] of [[4, 5], [11, 14], [38, 5], [34, 16], [5, 24], [40, 27], [6, 38], [37, 39], [14, 3]]) p.ell("star", x + 0.5, y + 0.5, 1.1);
      p.blob("flame", [17, 33, 22, 31, 27, 33, 26, 39, 22, 44.5, 18, 39]);
      p.blob("star", [19.6, 33, 22, 32, 24.4, 33, 24, 37, 22, 40, 20, 37]);
      p.blob("red", [15, 22, 8, 28, 8, 36, 16, 32]); p.blob("dark", [29, 22, 36, 28, 36, 36, 28, 32]);
      p.blob("hull", [22, 1, 28, 8, 30, 17, 29, 27, 27, 34, 17, 34, 15, 27, 14, 17, 16, 8]);
      p.on(["hull"], () => {
        p.blob("side", [24, 0, 34, 8, 34, 36, 25, 36, 27, 26, 27, 14]);
      });
      p.on(["hull", "side"], () => { p.rect("red", 0, 0, 24.5, 9); p.rect("dark", 24.5, 0, 20, 9); p.rect("red", 0, 29, 44, 2.4); });
      p.ell("dark", 22, 17, 4.8); p.ell("glass", 22, 17, 3.5); p.ell("hull", 20.8, 15.8, 1.1);
      p.rect("dark", 21, 26, 2, 9);
    },
  },
  {
    name: "Fox", w: 46, h: 42,
    palette: { wood: "#23594a", pine: "#4f9c6b", mist: "#b9e0b4", fox: "#ef6c2a", dark: "#a03a1c", white: "#fff6ea", ink: "#231c2b", gold: "#ffc540", blush: "#f5a08a" },
    draw(p) {
      p.fill("mist");
      for (const [x, y, s] of [[5, 4, 1], [41, 3, 1.1], [14, 0, 0.9], [32, 0, 0.9]]) for (let i = 0; i < 4; i++) p.poly(x > 10 && x < 36 ? "pine" : "wood", [x, y + i * 8 * s, x - 7 * s, y + (i * 8 + 13) * s, x + 7 * s, y + (i * 8 + 13) * s]);
      p.blob("pine", [-2, 35, 12, 33, 34, 33, 48, 35, 48, 44, -2, 44]);
      for (const s of [-1, 1]) { p.poly("fox", [23 + s * 18, 2, 23 + s * 4, 12, 23 + s * 16, 22]); p.poly("ink", [23 + s * 16, 6.4, 23 + s * 9, 11.4, 23 + s * 15, 16.5]); }
      p.blob("fox", [4, 23, 11, 12, 23, 9.5, 35, 12, 42, 23, 33, 31, 23, 40, 13, 31]);
      p.on(["fox"], () => {
        p.blob("white", [3, 23, 12, 22, 19, 26, 23, 33, 27, 26, 34, 22, 43, 23, 34, 33, 23, 42, 12, 33]);
        p.blob("dark", [20, 8, 26, 8, 24.4, 18, 23, 24, 21.6, 18]);
      });
      p.on(["white"], () => { p.ell("blush", 12, 27, 2.8, 1.8); p.ell("blush", 34, 27, 2.8, 1.8); });
      for (const s of [-1, 1]) { p.ell("ink", 23 + s * 9, 20.5, 3.3, 3); p.ell("gold", 23 + s * 9, 20.3, 2.1, 2); p.ell("ink", 23 + s * 8.8, 20.4, 0.9, 1.7); }
      p.ell("ink", 23, 36.5, 3.2, 2.5); p.dots("white", [21, 35]);
    },
  },
  {
    name: "Pineapple", w: 42, h: 44,
    palette: { bg: "#ff8a7a", ray: "#ffb199", skin: "#ffc42e", shade: "#d98218", eye: "#8a4a17", leaf: "#2f9d5c", light: "#8fd46a", deep: "#14604a", table: "#5b3f9b", lace: "#b79df0" },
    draw(p) {
      p.fill("bg");
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, b = a + 0.26; p.poly("ray", [21, 22, 21 + Math.cos(a) * 60, 22 + Math.sin(a) * 60, 21 + Math.cos(b) * 60, 22 + Math.sin(b) * 60]); }
      p.rect("table", 0, 38, 42, 6); p.rect("lace", 0, 38, 42, 1.4);
      for (const [x, y, c] of [[7, 8, "deep"], [35, 8, "deep"]  ] as const) p.blob(c, [21, 17, (x + 21) / 2 - 2, (y + 13) / 2 - 2, x, y, (x + 21) / 2 + 3, (y + 18) / 2 + 3]);
      p.blob("light", [17, 16, 15, 8, 16, 2, 20, 8, 21, 16]); p.blob("light", [25, 16, 27, 8, 26, 2, 22, 8, 21, 16]);
      p.blob("leaf", [18, 16, 19, 6, 21, 0, 23, 6, 24, 16]);
      p.blob("skin", [21, 14, 29, 17, 32, 25, 30, 35, 25, 41, 17, 41, 12, 35, 10, 25, 13, 17]);
      p.on(["skin"], () => p.blob("shade", [27, 14, 36, 18, 36, 42, 18, 44, 26, 36, 28, 26]));
      p.on(["skin", "shade"], () => { for (let i = -8; i < 14; i++) { p.line("eye", 0.9, [i * 5 - 10, 10, i * 5 + 24, 44]); p.line("eye", 0.9, [i * 5 + 24, 10, i * 5 - 10, 44]); } });
    },
  },
  {
    name: "Penguin", w: 44, h: 44,
    palette: { sky: "#9dbdf0", aurora: "#5fd8a8", ice: "#c9f0f5", snow: "#6688cc", coat: "#272b45", sheen: "#5a658f", belly: "#fffaf0", beak: "#ff9a2b", scarf: "#e03c4e", knit: "#8c1c3f", cheek: "#ffb3b3" },
    draw(p) {
      p.fill("sky");
      p.curve("aurora", 5, [-2, 11, 10, 5, 22, 9, 34, 4, 46, 8]);
      p.blob("snow", [-2, 26, 6, 20, 13, 26, 13, 46, -2, 46]); p.blob("snow", [46, 24, 39, 19, 32, 27, 32, 46, 46, 46]);
      p.blob("ice", [-2, 36, 14, 34, 30, 34, 46, 36, 46, 46, -2, 46]);
      p.blob("coat", [12, 20, 6, 27, 7, 33, 14, 29]); p.blob("coat", [32, 20, 38, 27, 37, 33, 30, 29]);
      p.blob("coat", [22, 3, 30, 6, 33, 15, 35, 28, 31, 38, 22, 41, 13, 38, 9, 28, 11, 15, 14, 6]);
      p.on(["coat"], () => { p.curve("sheen", 2, [15, 7, 12.6, 15, 11, 27]); });
      p.blob("belly", [22, 15, 28, 17, 30, 26, 28, 35, 22, 38.5, 16, 35, 14, 26, 16, 17]); p.ell("belly", 17.6, 13.6, 4.4, 4.8); p.ell("belly", 26.4, 13.6, 4.4, 4.8);
      for (const x of [17.8, 26.2]) { p.ell("coat", x, 13, 2, 2.5); p.dots("belly", [x - 1.3, 11.4]); }
      p.ell("cheek", 15.6, 17, 1.9, 1.3); p.ell("cheek", 28.4, 17, 1.9, 1.3);
      p.poly("beak", [19, 15, 25, 15, 22, 19.4]);
      p.curve("scarf", 3.8, [11.5, 20.4, 22, 23.4, 32.5, 20.4]); p.poly("scarf", [26, 22, 30, 21.4, 31, 32, 26.6, 32]);
      for (const x of [15, 20, 25]) p.on(["scarf"], () => p.line("knit", 1.4, [x, 18, x + 1, 26]));
      p.on(["scarf"], () => { p.rect("knit", 24, 29.6, 10, 1.4); p.rect("knit", 24, 25.4, 10, 1.3); });
      p.ell("beak", 16.5, 41, 4.4, 1.9); p.ell("beak", 27.5, 41, 4.4, 1.9);
    },
  },
  {
    name: "Robot", w: 44, h: 44,
    palette: { wall: "#f6d55c", panel: "#e0a030", steel: "#9fb3c8", light: "#e4eef5", dark: "#4b5d78", screen: "#12303f", glow: "#4ff0c0", red: "#ee4b4b", blue: "#3572d4", bolt: "#7a3fa0" },
    draw(p) {
      p.fill("wall");
      for (let i = 0; i < 6; i++) p.rect("panel", i * 8 - 1, 0, 2, 44);
      p.rect("panel", 0, 40, 44, 4);
      p.line("dark", 1.5, [22, 8, 22, 3]); p.ell("red", 22, 2.6, 2.3);
      p.rect("steel", 9, 7, 26, 16, 3.5); p.rect("light", 9, 7, 26, 3, 1.5);
      p.rect("bolt", 5.4, 11.6, 4, 7, 1); p.rect("bolt", 34.6, 11.6, 4, 7, 1);
      p.rect("screen", 12, 11, 20, 9.6, 2);
      for (const x of [17, 27]) { p.ell("glow", x, 14.6, 2.2, 2.2); }
      p.curve("glow", 1.2, [17, 18.4, 22, 19.4, 27, 18.4]);
      p.rect("dark", 18, 23, 8, 3);
      p.rect("blue", 10, 25.5, 24, 13, 2.5); p.rect("light", 13, 28.4, 10, 7.4, 1);
      p.on(["light"], () => { p.line("red", 1.2, [14, 33.6, 17, 31, 19, 33, 22, 29.6]); });
      p.ell("red", 28, 29.6, 1.6); p.ell("wall", 28, 34.2, 1.6); p.ell("glow", 31.4, 31.8, 1.2);
      for (const s of [-1, 1]) {
        p.curve("dark", 2.6, [22 + s * 12, 28, 22 + s * 16, 30, 22 + s * 17, 34]); p.ell("steel", 22 + s * 17, 36, 3.2); p.rect("wall", 22 + s * 17 - 1, 37, 2, 3);
        p.rect("dark", 22 + s * 6 - 2, 38.4, 4, 2.4); p.rect("steel", 22 + s * 6 - 3.6, 40.4, 7.2, 3.6, 1);
      }
    },
  },
  {
    name: "Butterfly", w: 48, h: 42,
    palette: { lawn: "#cdeb9a", grass: "#84c25e", wing: "#f2762e", edge: "#3a1f4d", gold: "#ffcf40", blue: "#3fa7e8", white: "#fffaf0", body: "#7a4630", petal: "#e0529c", core: "#b81f54" },
    draw(p) {
      p.fill("lawn");
      for (let i = 0; i < 10; i++) p.poly("grass", [i * 5 - 1, 43, i * 5 + 1.6, 27 + ((i * 7) % 5), i * 5 + 4, 43]);
      for (const [x, y] of [[5, 35], [43, 34], [4, 6], [44, 5]]) { for (let k = 0; k < 5; k++) p.ell("petal", x + Math.cos(k * 1.257) * 2.6, y + Math.sin(k * 1.257) * 2.6, 1.8); p.ell("core", x, y, 1.5); }
      for (const s of [-1, 1]) {
        const X = (v: number) => 24 + s * v;
        p.blob("edge", [X(1), 19, X(7), 7, X(16), 2, X(21), 6, X(20), 15, X(13), 21, X(3), 23]);
        p.blob("edge", [X(1), 22, X(10), 21, X(17), 24, X(17), 32, X(11), 38, X(5), 33]);
        p.blob("wing", [X(2.5), 18.6, X(8), 8.6, X(15.6), 4.4, X(18.8), 7.4, X(17.6), 13.8, X(12), 18.8, X(4), 20.8]);
        p.blob("wing", [X(3), 23.6, X(10), 22.8, X(15), 25.4, X(14.8), 31, X(10.6), 35.4, X(6), 31.4]);
        p.blob("gold", [X(5), 17.8, X(9), 11, X(13), 9.6, X(13), 14, X(9), 17.6]); p.blob("gold", [X(5), 25, X(9.6), 25, X(11), 28, X(8.4), 30.4]);
        p.ell("blue", X(15.4), 8.4, 1.9); p.ell("blue", X(12.6), 31, 1.9); p.ell("blue", X(13), 26.4, 1.4);
        p.on(["edge"], () => { for (const [x, y] of [[19.8, 10], [18.8, 5], [16.2, 18], [16.4, 33], [12.6, 36.4]]) p.ell("white", X(x), y, 0.9); });
        p.curve("edge", 1, [X(0.6), 13, X(3), 7, X(6.4), 4]); 
      }
      p.ell("body", 24, 22, 2, 10); p.ell("body", 24, 12.4, 2.3);
      p.on(["body"], () => { for (const y of [18, 22, 26]) p.rect("gold", 20, y, 8, 1.3); });
    },
  },
  {
    name: "Volcano", w: 48, h: 44,
    palette: { sky: "#43306b", dusk: "#a3427c", ember: "#ffce3a", lava: "#ff5a1f", crust: "#b8201f", rock: "#5d4a56", dark: "#2b2030", ash: "#9a8fa8", palm: "#2f9b6b", sea: "#2f74b8", foam: "#b7e6f2" },
    draw(p) {
      p.fill("sky");
      p.blob("dusk", [-2, 22, 12, 17, 24, 21, 36, 17, 50, 22, 50, 46, -2, 46]);
      for (const [x, y, r] of [[18, 7, 5], [25, 4, 5.4], [32, 7, 4.8], [38, 4, 4], [11, 4, 4]]) p.ell("ash", x, y, r, r * 0.8);
      p.blob("lava", [20, 14, 22, 8, 24, 5, 26, 8, 28, 14]); p.blob("ember", [22.4, 15, 24, 8.6, 25.6, 15]);
      for (const [x, y] of [[14, 14], [34, 15], [30, 11.4], [17, 18], [37, 20], [11, 20]]) p.ell("ember", x, y, 1);
      p.blob("rock", [18, 14, 30, 14, 35, 25, 45, 38, 24, 42, 3, 38, 13, 25]);
      p.on(["rock"], () => { p.blob("dark", [27, 13, 34, 14, 48, 40, 30, 43, 33, 32]); p.blob("dark", [14, 30, 17, 34, 13, 42, 8, 42]); });
      p.on(["rock", "dark", "crust", "lava"], () => {
        p.ell("crust", 24, 14.4, 6, 1.8);
        p.curve("crust", 4.6, [24, 14, 22, 21, 26, 28, 23, 40]); p.curve("crust", 3.4, [26, 15, 30, 22, 29, 29, 33, 36]);
        p.curve("lava", 2.8, [24, 14, 22, 21, 26, 28, 23, 40]); p.curve("lava", 1.7, [26, 15, 30, 22, 29, 29, 33, 36]);
        p.curve("ember", 1, [24, 15, 22, 21, 26, 28, 23.4, 38]);
      });
      p.blob("sea", [-2, 38, 12, 36.6, 24, 38.6, 36, 36.6, 50, 38, 50, 46, -2, 46]);
      for (const [x, y] of [[3, 40], [15, 42], [29, 41], [39, 40.4]]) p.line("foam", 1.1, [x, y, x + 5, y]);
      for (const [x, l] of [[5, 1], [43, -1]]) { p.curve("dark", 1.6, [x, 39, x + l, 33, x + l * 2, 28]); for (const a of [-5, -2.4, 2.4, 5]) p.curve("palm", 1.7, [x + l * 2, 28, x + l * 2 + a * 0.6, 25.6, x + l * 2 + a, 28 + Math.abs(a) * 0.25]); }
    },
  },
  {
    name: "Turtle", w: 48, h: 42,
    palette: { deep: "#14557f", water: "#2c8fb5", ray: "#7fd6d8", shell: "#b5713a", plate: "#6b3b22", rim: "#dba548", skin: "#8ccf5f", spot: "#2e8550", eye: "#15202b", sand: "#f2d59b", coral: "#f0566e", star: "#ff7d1f" },
    draw(p) {
      p.fill("water");
      p.blob("deep", [-2, 26, 12, 24, 30, 28, 50, 24, 50, 44, -2, 44]);
      for (const x of [6, 18, 34]) p.poly("ray", [x, -1, x + 4, -1, x - 2, 17, x - 7, 17]);
      p.blob("sand", [-2, 38, 14, 36, 30, 39, 50, 36, 50, 44, -2, 44]);
      p.blob("skin", [33, 16, 40, 10, 46, 13, 46, 19, 40, 22, 34, 23]);
      p.blob("skin", [30, 24, 37, 28, 39, 36, 33, 35, 27, 27]); p.blob("skin", [12, 25, 8, 31, 3, 34, 6, 27, 9, 22]); p.blob("skin", [30, 13, 36, 6, 34, 4, 27, 10]); p.poly("skin", [8, 19, 2, 20, 8, 23]);
      p.on(["skin"], () => { for (const [x, y] of [[38, 18], [35, 30], [36, 33.6], [6, 30], [32, 8], [41.6, 12.6], [33, 28]]) p.ell("spot", x, y, 1.4, 1.2); });
      p.ell("eye", 43, 15, 1.3, 1.6); p.curve("eye", 0.9, [42, 19.4, 44.4, 19]);
      p.ell("rim", 21, 19, 14.6, 10.4, 6); p.ell("shell", 21, 18.4, 12.6, 8.8, 6);
      p.on(["shell", "plate"], () => {
        p.poly("plate", [16.6, 14.4, 25, 14.8, 28, 19.6, 24.4, 23.6, 16, 23, 13, 18.4]); p.poly("shell", [17.6, 15.8, 24.2, 16, 26.4, 19.6, 23.6, 22.2, 16.8, 21.8, 14.6, 18.4]);
        for (const l of [[16.6, 14.4, 14, 9], [25, 14.8, 27, 9], [28, 19.6, 35, 20], [24.4, 23.6, 27, 29], [16, 23, 13, 28], [13, 18.4, 6, 17]]) p.line("plate", 1.2, l);
      });
      for (const [x, y] of [[4, 40], [43, 39]]) { p.curve("coral", 1.8, [x, y + 2, x, y - 6]); p.curve("coral", 1.6, [x, y - 1, x + 3, y - 5]); p.curve("coral", 1.6, [x, y, x - 3, y - 4]); }
      for (let k = 0; k < 5; k++) p.line("star", 1.5, [22, 39, 22 + Math.sin(k * 1.257) * 3, 39 - Math.cos(k * 1.257) * 3]);
    },
  },
  {
    name: "Castle", w: 48, h: 44,
    palette: { sky: "#74c0f8", cloud: "#ffffff", stone: "#d8cfc2", shade: "#9b8d94", line: "#43353a", roof: "#3c62c4", tile: "#22397f", flag: "#f04a5d", gold: "#ffc83a", gate: "#7b4a28", grass: "#7cc85a", bush: "#2f8a4d", path: "#f3e6c4" },
    draw(p) {
      p.fill("sky");
      for (const [x, y] of [[7, 8], [41, 11], [31, 4]]) { p.ell("cloud", x, y, 4.2, 1.9); p.ell("cloud", x + 1.4, y - 1.4, 2.4, 1.9); }
      p.blob("grass", [-2, 36, 12, 33, 36, 33, 50, 36, 50, 46, -2, 46]);
      const tower = (x: number, w: number, top: number, base: number) => {
        p.rect("stone", x, top, w, base - top); p.rect("shade", x + w * 0.66, top, w * 0.34, base - top);
        p.poly("roof", [x - 1.6, top, x + w / 2, top - w * 1.25, x + w + 1.6, top]); p.on(["roof"], () => p.poly("tile", [x + w * 0.55, top + 1, x + w / 2, top - w * 1.25, x + w + 2, top + 1]));
        p.line("line", 0.9, [x + w / 2, top - w * 1.25, x + w / 2, top - w * 1.25 - 4]); p.poly("flag", [x + w / 2 + 0.4, top - w * 1.25 - 4.6, x + w / 2 + 5, top - w * 1.25 - 3, x + w / 2 + 0.4, top - w * 1.25 - 1.4]);
        p.rect("line", x + w / 2 - 1, top + 3, 2, 3.6, 0.9);
      };
      tower(19, 10, 17, 32);
      p.rect("stone", 11, 23, 26, 14); p.on(["stone"], () => p.rect("shade", 11, 34, 26, 3));
      for (let i = 0; i < 7; i++) p.rect("stone", 11 + i * 4, 20.6, 2.4, 3);
      tower(5, 8, 18, 38); tower(35, 8, 18, 38);
      p.on(["stone"], () => { for (const [x, y] of [[14, 26], [31, 27], [15, 31], [6, 29], [36, 31], [7, 34], [20, 25]]) p.rect("line", x, y, 2.4, 1); });
      p.rect("line", 19, 26, 10, 12, 4.8); p.rect("gate", 20.2, 27.4, 7.6, 10.6, 3.6);
      p.on(["gate"], () => { p.rect("line", 23.5, 26, 1, 12); p.rect("gold", 20, 31, 8, 1.2); });
      p.poly("path", [20, 38, 28, 38, 35, 45, 13, 45]);
      for (const [x, y] of [[3, 40], [10, 41], [38, 41], [45, 40]]) p.ell("bush", x, y, 3.6, 2.8);
      for (const [x, y] of [[4, 39], [11, 42], [38, 40], [44, 41]]) p.ell("gold", x, y, 0.9);
    },
  },
  {
    name: "Whale", w: 48, h: 42,
    palette: { sky: "#ffc9a3", sun: "#ff7f5c", cloud: "#fff4e6", whale: "#33639f", dark: "#1c3a68", belly: "#c2d6ec", groove: "#7c9cc8", spout: "#74e8d8", sea: "#1f9aa6", deep: "#0b5a58" },
    draw(p) {
      p.fill("sky");
      p.ell("sun", 38, 12, 7);
      for (const [x, y] of [[36, 5], [43, 15]]) { p.ell("cloud", x, y, 4.6, 1.7); p.ell("cloud", x + 1, y - 1.2, 2.4, 1.6); }
      p.curve("spout", 2, [15, 13, 14.6, 7, 9, 4, 6, 8]); p.curve("spout", 2, [15, 13, 15.4, 7, 21, 4, 24, 8]);
      p.blob("whale", [36, 25, 40, 18, 37, 12, 42, 13, 44, 17, 48, 13, 49, 18, 45, 23, 42, 31, 36, 35]);
      p.blob("whale", [2, 26, 4, 18, 11, 13.6, 20, 13.4, 29, 17, 37, 25, 42, 28, 38, 36, 24, 40, 8, 37]);
      p.on(["whale"], () => { p.blob("dark", [8, 14, 20, 12, 30, 16, 40, 25, 46, 14, 50, 14, 46, 28, 36, 27, 27, 20, 18, 17, 8, 18]); });
      p.on(["whale", "dark"], () => p.blob("belly", [0, 28, 10, 29.6, 20, 29, 27, 33, 36, 42, 0, 42]));
      p.on(["belly"], () => { for (const d of [0, 2.8, 5.6, 8.4]) p.curve("groove", 1, [0, 31.4 + d, 10, 32.6 + d, 19, 32 + d, 26, 36 + d]); });
      p.ell("cloud", 12, 25, 2.4); p.ell("dark", 12, 25.2, 1.4);
      p.blob("dark", [21, 29, 27, 29, 31, 36, 26, 38, 22, 34]);
      p.blob("sea", [-2, 35, 5, 33.4, 12, 35.4, 20, 34, 28, 35.6, 36, 33.6, 43, 35, 50, 33.6, 50, 44, -2, 44]);
      p.blob("deep", [-2, 39.6, 10, 38.4, 22, 40, 36, 38.4, 50, 39.6, 50, 44, -2, 44]);
      for (const [x, y] of [[2, 35.6], [17, 36], [32, 36], [42, 37], [9, 37.6]]) p.line("cloud", 1.1, [x, y, x + 4, y]);
    },
  },
  {
    name: "Ringed Planet", w: 48, h: 45,
    palette: { space: "#171a3d", blue: "#3b4fb0", mauve: "#7b4bb0", star: "#ffffff", gold: "#f5b04c", tan: "#ffdf9c", rust: "#c9603a", brown: "#7a3040", ring: "#5fe3cf", band: "#1f8fa0", moon: "#c8cddd", crater: "#8d879e", comet: "#ff6f9f" },
    draw(p) {
      p.fill("space");
      p.blob("blue", [-2, -2, 18, -2, 14, 8, 6, 14, -2, 18]); p.blob("blue", [50, 30, 40, 36, 32, 47, 50, 47]);
      p.blob("mauve", [-2, -2, 10, -2, 7, 5, -2, 9]); p.blob("mauve", [50, 38, 44, 41, 40, 47, 50, 47]);
      for (const [x, y] of [[20, 3], [44, 22], [4, 24], [10, 39], [27, 41], [3, 33], [33, 4], [19, 37], [46, 12]]) p.ell("star", x + 0.5, y + 0.5, 1);
      const planet = () => {
        p.ell("gold", 24, 22, 12.6);
        p.on(["gold"], () => {
          p.curve("tan", 3.6, [8, 14, 20, 13.4, 34, 9.4, 40, 8]); p.curve("rust", 3, [8, 20, 20, 19.4, 32, 15.8, 40, 13]);
          p.curve("tan", 2.4, [8, 25.6, 22, 25, 34, 21, 40, 19]); p.curve("rust", 3.4, [8, 32, 22, 31, 34, 27, 40, 25]);
        });
        p.on(["gold", "tan", "rust"], () => { p.blob("brown", [34, 10, 40, 18, 38, 34, 22, 38, 16, 34, 28, 31, 34, 23]); p.ell("brown", 18.6, 20, 2.6, 1.6, -10); });
      };
      planet();
      // ring passes behind the top half and in front of the bottom
      const ring = (front: boolean) => p.on(front ? p.all() : ["space", "blue", "mauve", "star"], () => {
        const half = (x: number, y: number) => (y - 22 + (x - 24) * 0.32 > 0) === front;
        p.ring("band", 24, 22, 23, 6.4, 18.6, 4.6, -18, half); p.ring("ring", 24, 22, 21.6, 5.8, 19.8, 5, -18, half);
      });
      ring(false); ring(true);
      p.ell("moon", 39, 37, 4.6); p.on(["moon"], () => { p.ell("crater", 37.6, 35.6, 1.4); p.ell("crater", 41, 38.4, 1.6); p.ell("crater", 37.6, 39.6, 1); });
      p.curve("comet", 1.8, [45, 2, 41, 4.6, 37, 6]); p.ell("star", 36.6, 6.4, 1.6);
    },
  },
];

/**
 * The levels in order. Each picture has one difficulty. It climbs overall, but
 * a hard one is usually followed by something gentler.
 */
const PLAN: [string, Difficulty][] = [
  ["Cherries", "easy"], ["Strawberry", "easy"], ["Toadstool", "easy"], ["Fried Egg", "medium"], ["Snail", "easy"], ["Rubber Duck", "easy"],
  ["Ice Cream", "easy"], ["Goldfish", "medium"], ["Ladybird", "easy"], ["Sunflower", "easy"], ["Cactus", "medium"], ["Sailboat", "hard"],
  ["Watermelon", "easy"], ["Hamburger", "medium"], ["Snowman", "easy"], ["Cat", "medium"], ["Teapot", "easy"], ["Owl", "hard"],
  ["Crab", "easy"], ["Cupcake", "medium"], ["Frog", "medium"], ["Lighthouse", "hard"], ["Octopus", "medium"], ["Hot Air Balloon", "medium"],
  ["Submarine", "hard"], ["Bee", "medium"], ["Rocket", "medium"], ["Castle", "expert"], ["Pumpkin", "medium"], ["Fox", "hard"],
  ["Panda", "medium"], ["Steam Train", "hard"], ["Penguin", "medium"], ["Pineapple", "hard"], ["Pirate Ship", "expert"], ["Campfire", "medium"],
  ["Robot", "hard"], ["Toucan", "medium"], ["Dinosaur", "hard"], ["Butterfly", "medium"], ["Pagoda", "expert"], ["Guitar", "medium"],
  ["Volcano", "hard"], ["Windmill", "hard"], ["Whale", "medium"], ["Flying Saucer", "expert"], ["Turtle", "hard"], ["Elephant", "hard"],
  ["Sushi", "medium"], ["Treasure Chest", "hard"], ["Night Cabin", "expert"], ["Peacock", "hard"], ["Dragon", "expert"], ["Ringed Planet", "expert"],
];

export interface Level extends Def {
  difficulty: Difficulty;
}
const byName = new Map([...PICTURES, ...MORE].map((d) => [d.name, d]));
export const LEVELS: Level[] = PLAN.map(([name, difficulty]) => ({ ...byName.get(name)!, difficulty }));

const cache = new Map<number, Picture>();

/** The picture a level is played on. */
export function pictureFor(level: number): Picture {
  let pic = cache.get(level);
  if (!pic) {
    const d = LEVELS[level];
    const p = new Painter(d.w, d.h);
    d.draw(p);
    pic = p.build(d.palette);
    cache.set(level, pic);
  }
  return pic;
}
