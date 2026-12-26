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
        p.poly("fur", [22 + s * 15.6, 1, 22 + s * 3, 11, 22 + s * 17, 20]);
        p.poly("pink", [22 + s * 14, 5, 22 + s * 7.6, 10.6, 22 + s * 14.4, 14]);
      }
      p.blob("fur", [4, 22, 8, 12, 22, 8, 36, 12, 40, 22, 37, 32, 22, 38, 7, 32]);
      p.on(["fur"], () => {
        for (const x of [17, 22, 27]) p.line("stripe", 2, [x, 6, 22 + (x - 22) * 0.7, 14.5]);
        for (const s of [-1, 1]) { p.line("stripe", 1.8, [22 + s * 19, 21, 22 + s * 13.5, 22.5]); p.line("stripe", 1.8, [22 + s * 18, 27, 22 + s * 13, 27]); }
        p.ell("cream", 17.5, 30, 6.5, 5.6); p.ell("cream", 26.5, 30, 6.5, 5.6);
      });
      for (const s of [-1, 1]) {
        p.ell("ink", 22 + s * 8.5, 20.5, 4.1, 4.5); p.ell("eye", 22 + s * 8.5, 20.5, 3.1, 3.5); p.ell("ink", 22 + s * 8, 20.5, 1.6, 2.7); p.rect("cream", 22 + s * 8.5 - 1.5, 18, 1, 2);
        p.line("cream", 1, [22 + s * 13, 29, 22 + s * 21, 27.6]); p.line("cream", 1, [22 + s * 13, 32, 22 + s * 20, 33.6]);
      }
      p.poly("pink", [19, 25.4, 25, 25.4, 22, 29]);
      p.line("ink", 1, [22, 29, 22, 31.6]); p.curve("ink", 1.1, [17, 32, 19.5, 33.8, 22, 32, 24.5, 33.8, 27, 32]);
    },
  },
  {
    name: "Cupcake", w: 42, h: 42,
    palette: { wall: "#fac8da", dot: "#ee86ad", ice: "#ffffff", swirl: "#8fd9d0", shade: "#3aa6a0", case: "#e2557f", pleat: "#a52c5c", cherry: "#d4202f", gold: "#ffc93c" },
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
      for (const [x, y, d] of [[26, 24, 1], [31, 22, 0], [20, 25, 0], [25, 18, 0], [29, 16, 1], [14, 24.6, 1], [23, 12, 1]]) p.line(d ? "gold" : "cherry", 1.5, d ? [x, y, x + 1.6, y + 1.2] : [x, y, x + 1.8, y - 1]);
    },
  },
  {
    name: "Hot Air Balloon", w: 42, h: 44,
    palette: { sky: "#8fd0f2", cloud: "#ffffff", red: "#e4413b", gold: "#ffc531", blue: "#3558b8", plum: "#7c2f78", wicker: "#c98844", hill: "#6bbf59", far: "#2f8f5b" },
    draw(p) {
      p.fill("sky");
      for (const [x, y] of [[6, 10], [35, 25], [5, 27]]) { p.ell("cloud", x, y, 4.6, 2); p.ell("cloud", x + 1, y - 1.5, 2.4, 2); }
      p.blob("far", [-2, 40, 8, 35, 18, 38, 30, 34, 44, 38, 44, 46, -2, 46]);
      p.blob("hill", [-2, 42, 12, 39, 26, 41, 44, 40, 44, 46, -2, 46]);
      p.line("plum", 1, [14, 25, 18.4, 33]); p.line("plum", 1, [28, 25, 23.6, 33]);
      p.blob("red", [21, 1, 31, 4, 35.5, 13, 32, 22, 25, 29, 21, 29.8, 17, 29, 10, 22, 6.5, 13, 11, 4]);
      p.on(["red"], () => {
        p.blob("gold", [21, 0, 29, 5, 30.4, 13, 28, 22, 22.5, 31, 19.5, 31, 14, 22, 11.6, 13, 13, 5]);
      });
      p.on(["gold"], () => p.blob("blue", [21, 0, 25, 6, 25.6, 13, 24.4, 22, 21.8, 31, 20.2, 31, 17.6, 22, 16.4, 13, 17, 6]));
      p.on(["red", "gold", "blue"], () => p.curve("plum", 2.4, [4, 16, 12, 19.5, 21, 20.8, 30, 19.5, 38, 16]));
      p.rect("wicker", 17, 32.6, 8, 6.4, 1.4);
      p.on(["wicker"], () => { p.rect("plum", 16, 32.6, 10, 1.4); p.rect("plum", 16, 36, 10, 1); });
    },
  },
  {
    name: "Owl", w: 44, h: 42,
    palette: { night: "#263463", moon: "#ffe06e", brown: "#9c6236", dark: "#54301f", tan: "#d3a27c", cream: "#fff3de", amber: "#ff9500", ink: "#171520", leaf: "#3f9b62" },
    draw(p) {
      p.fill("night");
      p.ell("moon", 33, 10, 8.4);
      for (const [x, y] of [[4, 5], [9, 13], [3, 21], [40, 24], [15, 3]]) { p.ell("moon", x + 0.5, y + 0.5, 1.1); }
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
    palette: { dusk: "#f7a072", high: "#7d5ba6", glow: "#ffe38a", white: "#fff7ea", red: "#d93a3f", rock: "#9a8880", shade: "#624a56", sea: "#2f86a8", deep: "#173a5e" },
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
      p.rect("deep", 15.5, 11.6, 13, 1.8); p.rect("deep", 18, 5.6, 8, 6); p.rect("glow", 19.4, 6.8, 5.2, 4.6);
      p.poly("red", [16.6, 6, 27.4, 6, 22, 1]);
      p.rect("deep", 20.6, 29, 2.8, 4.4, 1); p.rect("deep", 21, 21.8, 2, 2.6);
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
    palette: { wood: "#23594a", pine: "#4f9c6b", mist: "#b9e0b4", fox: "#ef6c2a", dark: "#a03a1c", white: "#fff6ea", ink: "#231c2b", blush: "#f5a08a" },
    draw(p) {
      p.fill("mist");
      for (const [x, y, s] of [[5, 4, 1], [41, 3, 1.1], [14, 0, 0.9], [32, 0, 0.9]]) for (let i = 0; i < 4; i++) p.poly(x > 10 && x < 36 ? "pine" : "wood", [x, y + i * 8 * s, x - 7 * s, y + (i * 8 + 13) * s, x + 7 * s, y + (i * 8 + 13) * s]);
      p.blob("pine", [-2, 35, 12, 33, 34, 33, 48, 35, 48, 44, -2, 44]);
      for (const s of [-1, 1]) { p.poly("fox", [23 + s * 16, 1, 23 + s * 3, 12, 23 + s * 17, 21]); p.poly("ink", [23 + s * 14.4, 5, 23 + s * 7.6, 11, 23 + s * 14.6, 14.5]); }
      p.blob("fox", [4, 23, 11, 12, 23, 9.5, 35, 12, 42, 23, 33, 31, 23, 40, 13, 31]);
      p.on(["fox"], () => {
        p.blob("white", [3, 23, 12, 22, 19, 26, 23, 33, 27, 26, 34, 22, 43, 23, 34, 33, 23, 42, 12, 33]);
        p.blob("dark", [20, 8, 26, 8, 24.4, 18, 23, 24, 21.6, 18]);
      });
      p.on(["white"], () => { p.ell("blush", 12, 27, 2.8, 1.8); p.ell("blush", 34, 27, 2.8, 1.8); });
      for (const s of [-1, 1]) { p.ell("ink", 23 + s * 8.5, 19.5, 2.6, 3.1); p.rect("white", 23 + s * 8.5 - 1.5, 17, 2, 2); }
      p.ell("ink", 23, 36.5, 3.2, 2.5); p.dots("white", [21, 35]);
    },
  },
  {
    name: "Pineapple", w: 42, h: 44,
    palette: { bg: "#ff7d78", ray: "#ffb0bd", skin: "#ffcf3a", shade: "#e88a1a", eye: "#8a4a17", leaf: "#2f9d5c", light: "#8fd46a", deep: "#14604a", table: "#5b3f9b" },
    draw(p) {
      p.fill("bg");
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, b = a + 0.26; p.poly("ray", [21, 22, 21 + Math.cos(a) * 60, 22 + Math.sin(a) * 60, 21 + Math.cos(b) * 60, 22 + Math.sin(b) * 60]); }
      p.rect("table", 0, 37, 42, 7);
      const leaf = (c: string, x: number, y: number, bend: number) => p.blob(c, [21 - 2.6, 17, (x + 21) / 2 - 2.6, (y + 17) / 2 - bend, x, y, (x + 21) / 2 + 2.6, (y + 17) / 2 - bend, 21 + 2.6, 17]);
      leaf("deep", 6, 9, 1.6); leaf("deep", 36, 9, 1.6); leaf("leaf", 10, 3, 1); leaf("leaf", 32, 3, 1);
      leaf("light", 15.6, 1, 0); leaf("deep", 26.4, 1, 0); leaf("leaf", 21, -1, 0); p.blob("light", [18, 17, 17.4, 12, 19.6, 7, 21, 12, 21, 17]);
      p.blob("skin", [21, 14, 29, 17, 32, 25, 30, 35, 25, 41.4, 17, 41.4, 12, 35, 10, 25, 13, 17]);
      p.on(["skin"], () => p.blob("shade", [27, 12, 36, 14, 36, 44, 16, 44, 25, 37, 28, 26]));
      const net = (c: string) => { for (let i = -10; i < 12; i++) { const x = 21 + i * 7; p.line(c, 1.3, [x - 20, 7.5, x + 20, 47.5]); p.line(c, 1.3, [x + 20, 7.5, x - 20, 47.5]); } };
      p.on(["shade"], () => net("eye")); p.on(["skin"], () => net("shade"));
    },
  },
  {
    name: "Penguin", w: 44, h: 44,
    palette: { sky: "#4f62b4", aurora: "#5fd8a8", ice: "#a9d9f2", hill: "#7f97de", coat: "#23263f", belly: "#fffaf0", beak: "#ff9a2b", scarf: "#e03c4e", cheek: "#ff93a8" },
    draw(p) {
      p.fill("sky");
      p.curve("aurora", 5, [-2, 11, 10, 5, 22, 9, 34, 4, 46, 8]);
      p.blob("hill", [-2, 26, 6, 20, 13, 26, 13, 46, -2, 46]); p.blob("hill", [46, 24, 39, 19, 32, 27, 32, 46, 46, 46]);
      p.blob("ice", [-2, 36, 14, 34, 30, 34, 46, 36, 46, 46, -2, 46]);
      p.blob("coat", [12, 20, 6, 27, 6, 33, 14, 30]); p.blob("coat", [32, 20, 38, 27, 38, 33, 30, 30]);
      p.blob("coat", [22, 3, 30, 6, 33, 15, 35, 28, 31, 38, 22, 41, 13, 38, 9, 28, 11, 15, 14, 6]);
      p.on(["coat"], () => { p.curve("hill", 1.5, [19, 5.6, 16, 7, 14.4, 9.6]); p.curve("hill", 1.6, [10.6, 25, 9, 28, 8.4, 31]); });
      p.blob("belly", [22, 15, 28, 17, 30, 26, 28, 35, 22, 38.5, 16, 35, 14, 26, 16, 17]);
      p.on(["belly"], () => p.blob("ice", [27, 22, 32, 22, 32, 40, 19, 40, 25, 35]));
      p.ell("belly", 17.6, 13.6, 4.6, 5.2); p.ell("belly", 26.4, 13.6, 4.6, 5.2); p.ell("belly", 22, 16.6, 7, 4);
      for (const x of [16, 25]) { p.rect("coat", x, 11, 3, 4); p.dots("belly", [x, 11]); }
      p.rect("cheek", 14, 16, 3, 2); p.rect("cheek", 27, 16, 3, 2);
      p.poly("beak", [19, 15, 25, 15, 22, 19.4]);
      p.curve("scarf", 3.8, [11.5, 20.4, 22, 23.4, 32.5, 20.4]); p.rect("scarf", 26, 22, 5, 11);
      p.on(["scarf"], () => { p.rect("belly", 24, 27, 10, 2); p.rect("belly", 24, 31, 10, 1); });
      p.ell("beak", 16.5, 41, 4.4, 1.9); p.ell("beak", 27.5, 41, 4.4, 1.9);
    },
  },
  {
    name: "Robot", w: 44, h: 44,
    palette: { wall: "#ffd95e", panel: "#f28f38", steel: "#93a9c6", light: "#eaf3fa", dark: "#4b5d80", screen: "#132b3d", glow: "#4ff0c0", red: "#ee4b4b", blue: "#3572d4" },
    draw(p) {
      p.fill("wall");
      for (let i = 0; i < 6; i++) p.rect("panel", i * 8 + 1, 0, 2, 44);
      p.rect("panel", 0, 39, 44, 5);
      p.rect("dark", 21, 4, 2, 4); p.rect("red", 20, 0, 4, 5); p.rect("red", 19, 1, 6, 3); p.dots("light", [21, 1]);
      p.rect("blue", 5, 12, 5, 7, 1); p.rect("blue", 34, 12, 5, 7, 1);
      p.rect("steel", 8, 7, 28, 16, 3.5); p.on(["steel"], () => { p.rect("light", 8, 7, 28, 2); p.rect("light", 8, 7, 2, 14); p.rect("dark", 34, 9, 2, 14); p.rect("dark", 10, 22, 26, 1); });
      p.rect("screen", 11, 10, 22, 11, 2);
      for (const x of [16, 25]) { p.rect("glow", x, 12, 3, 4); p.dots("light", [x, 12]); }
      p.dots("glow", [18, 17, 25, 17]); p.rect("glow", 19, 18, 6, 1);
      p.rect("red", 13, 17, 2, 1); p.rect("red", 29, 17, 2, 1);
      p.rect("dark", 18, 23, 8, 3);
      for (const s of [-1, 1]) {
        p.curve("dark", 2.6, [22 + s * 11, 28, 22 + s * 15.6, 29.6, 22 + s * 17, 34]);
        p.ell("steel", 22 + s * 17, 35.6, 3.3); p.rect("wall", 22 + s * 17 - 1, 36, 2, 3);
        p.rect("dark", 22 + s * 6 - 2, 38, 4, 3); p.rect("steel", 22 + s * 6 - 4, 40, 8, 4, 1); p.rect("light", 22 + s * 6 - 3, 40, 6, 1);
      }
      p.rect("blue", 10, 25, 24, 14, 2.5); p.on(["blue"], () => p.rect("dark", 32, 25, 2, 14));
      p.rect("light", 12, 28, 10, 8, 1); p.ell("red", 15.5, 30.5, 1.7); p.ell("red", 18.5, 30.5, 1.7); p.rect("red", 14, 31, 6, 2); p.rect("red", 15, 33, 4, 1); p.rect("red", 16, 34, 2, 1); p.rect("light", 16, 28, 2, 2);
      p.rect("glow", 24, 28, 6, 2); p.rect("wall", 24, 31, 6, 2); p.rect("red", 24, 34, 6, 2);
    },
  },
  {
    name: "Butterfly", w: 48, h: 42,
    palette: { sky: "#b0e2f5", grass: "#6dbb58", wing: "#ff8430", shade: "#cf4a24", edge: "#3a1f4d", gold: "#ffd042", blue: "#3b9be6", white: "#ffffff", petal: "#e0529c" },
    draw(p) {
      p.fill("sky");
      p.blob("grass", [-2, 36, 10, 34.6, 24, 36.4, 38, 34.6, 50, 36, 50, 46, -2, 46]);
      for (const x of [5, 43]) { for (let k = 0; k < 5; k++) p.ell("petal", x + Math.sin(k * 1.257) * 2.7, 36.4 - Math.cos(k * 1.257) * 2.7, 1.9); p.rect("gold", x - 1, 35.4, 2, 2); }
      for (const s of [-1, 1]) {
        const X = (v: number) => 24 + s * v;
        p.blob("edge", [X(1), 19, X(7), 7, X(16), 2, X(21), 6, X(20), 15, X(13), 21, X(3), 23]);
        p.blob("edge", [X(1), 22, X(10), 21, X(17), 24, X(17), 32, X(11), 38, X(5), 33]);
        p.blob("wing", [X(2.5), 18.6, X(8), 8.6, X(15.6), 4.4, X(18.8), 7.4, X(17.6), 13.8, X(12), 18.8, X(4), 20.8]);
        p.blob("wing", [X(3), 23.6, X(10), 22.8, X(15), 25.4, X(14.8), 31, X(10.6), 35.4, X(6), 31.4]);
        p.on(["wing"], () => { p.blob("shade", [X(2), 22, X(9), 17.6, X(14.6), 13, X(20), 8, X(20), 17, X(12), 22]); p.blob("shade", [X(4), 30, X(9), 32, X(12.6), 29, X(16), 24, X(18), 32, X(10), 38]); });
        p.blob("gold", [X(5), 17.8, X(8.6), 11, X(13), 8.6, X(13.4), 12.6, X(9), 17]); p.blob("gold", [X(4.6), 25, X(9.6), 24.8, X(11), 27.6, X(8), 30]);
        p.ell("blue", X(16), 8, 1.7); p.ell("blue", X(12), 31, 1.7);
        p.on(["edge"], () => { for (const [x, y] of [[20, 11], [18.5, 4.5], [15, 20], [17, 29], [12, 36]]) p.rect("white", X(x) - 1, y - 1, 2, 2); });
        p.curve("edge", 1.1, [X(1), 11, X(3), 6.4, X(6), 4]); p.ell("edge", X(6), 4, 1.1);
      }
      p.ell("edge", 24, 23, 2, 11); p.ell("edge", 24, 13, 3, 3);
      for (const y of [18, 21, 24, 27]) p.rect("gold", 22, y, 4, 1);
      p.rect("white", 22, 12, 1, 2); p.rect("white", 25, 12, 1, 2);
    },
  },
  {
    name: "Volcano", w: 48, h: 44,
    palette: { sky: "#43306b", dusk: "#b0437e", ember: "#ffd23f", lava: "#ff5a1f", rock: "#755a62", dark: "#2b1c2c", ash: "#a99fb8", palm: "#2f9b6b", sea: "#2f7cc4" },
    draw(p) {
      p.fill("sky");
      p.blob("dusk", [-2, 24, 10, 20, 24, 22, 38, 20, 50, 24, 50, 46, -2, 46]);
      for (const [x, y, r] of [[24, 3, 6], [16, 4.6, 5], [32, 4.6, 5], [9, 3.4, 4], [39, 3.4, 4]]) p.ell("ash", x, y, r, r * 0.8);
      p.blob("lava", [18, 17, 19, 10, 21.6, 12, 24, 5, 26.4, 12, 29, 10, 30, 17]); p.blob("ember", [21.4, 17, 24, 9, 26.6, 17]);
      for (const [x, y] of [[13, 12], [33, 12], [9, 17], [37, 17]]) p.rect("ember", x, y, 2, 2);
      p.blob("rock", [17, 15.4, 24, 16.4, 31, 15.4, 35, 25, 44, 41, 24, 44, 4, 41, 13, 25]);
      p.on(["rock"], () => { p.blob("dark", [28, 14, 34, 14, 50, 42, 34, 46, 31.6, 34, 33, 26]); p.poly("dark", [12, 32, 16, 40, 9, 40]); });
      p.on(["rock", "dark", "lava"], () => {
        p.blob("lava", [15, 13, 33, 13, 32, 19, 29.6, 25, 28, 19.6, 26.6, 26, 28, 33, 31, 41, 20, 41, 22, 33, 20.6, 26, 20, 20, 18.4, 23, 16, 19]);
        p.curve("ember", 2, [24, 15, 23.4, 22, 25, 29, 25, 42]);
      });
      p.blob("sea", [-2, 39, 12, 37.6, 24, 39.4, 36, 37.6, 50, 39, 50, 46, -2, 46]);
      p.rect("lava", 21, 40, 8, 1); p.rect("lava", 23, 42, 5, 1);
      for (const [x, y] of [[9, 41], [34, 41]]) p.rect("ash", x, y, 5, 1);
      for (const s of [-1, 1]) { const X = (v: number) => 24 + s * v; p.ell("palm", X(21), 39.6, 5, 1.8); p.curve("dark", 2, [X(20), 39, X(19.6), 33, X(17.6), 28]);
        for (const [a, d] of [[-5, 3.4], [-4.4, 0], [4.4, 0], [5, 3.4]]) p.curve("palm", 1.9, [X(17.6), 27.6, X(17.6 + a * 0.6), 25.6 + d * 0.4, X(17.6 + a), 27.4 + d]); }
    },
  },
  {
    name: "Turtle", w: 48, h: 42,
    palette: { deep: "#14557f", water: "#3fa9cf", shell: "#b5652f", plate: "#5f3320", sand: "#ffd166", skin: "#8ccf5f", spot: "#2e8550", eye: "#15202b", coral: "#f0566e" },
    draw(p) {
      p.fill("water");
      p.blob("deep", [-2, 27, 12, 25, 30, 29, 50, 25, 50, 44, -2, 44]);
      p.blob("sand", [-2, 38, 14, 37, 30, 39, 50, 37, 50, 44, -2, 44]);
      for (const [x, y] of [[4, 40], [43, 40]]) { p.line("coral", 2, [x, y + 2, x, y - 6]); p.curve("coral", 1.8, [x, y, x + 3, y - 2, x + 3, y - 5]); p.curve("coral", 1.8, [x, y, x - 3, y - 1, x - 3, y - 4]); }
      // far side flippers in the shade colour
      p.blob("spot", [27, 12, 31, 4, 37, 1.6, 38, 5, 34, 14]); p.blob("spot", [10, 15, 4, 9, 1.4, 11, 3, 16, 8, 21]);
      p.poly("skin", [8, 20, 1, 23, 8, 26]);
      p.line("skin", 7, [32, 20, 38, 18]); p.ell("skin", 40, 16, 7, 6.4);
      p.on(["skin"], () => { p.blob("spot", [30, 21, 36, 21.4, 41, 21, 45, 19.6, 44, 25, 30, 27]); p.ell("spot", 38, 10.6, 2, 1.4); p.ell("spot", 36, 14, 1.2); });
      p.ell("sand", 20, 19, 15.4, 11.4); p.ell("shell", 20, 18, 13.4, 9.4);
      p.on(["shell"], () => {
        for (const l of [[15, 13, 25, 13], [25, 13, 28, 18], [28, 18, 25, 23], [25, 23, 15, 23], [15, 23, 12, 18], [12, 18, 15, 13], [15, 13, 12, 8], [25, 13, 28, 8], [28, 18, 35, 18], [25, 23, 28, 28], [15, 23, 12, 28], [12, 18, 5, 18]]) p.line("plate", 1.2, l);
      });
      p.blob("skin", [25, 25, 32, 23, 37, 29, 38, 37, 33, 36, 28, 31]); p.blob("skin", [9, 27, 15, 28, 13, 34, 6, 37.4, 5, 33]);
      p.on(["skin"], () => { for (const [x, y] of [[30, 27], [33, 30], [35, 34], [11, 30.4], [8, 34]]) p.ell("spot", x, y, 1.3, 1.1); });
      p.ell("eye", 42, 15, 2, 2.4); p.dots("sand", [41, 14]); p.dots("eye", [42, 19, 43, 19, 44, 18]); p.rect("coral", 38, 18, 2, 1);
    },
  },
  {
    name: "Castle", w: 48, h: 44,
    palette: { sky: "#74c0f8", stone: "#f0e7d8", shade: "#a99aa3", roof: "#3c62c4", tile: "#22397f", flag: "#f04a5d", gate: "#7b4a28", grass: "#7cc85a", bush: "#2f8a4d" },
    draw(p) {
      p.fill("sky");
      for (const [x, y] of [[7, 8], [41, 11], [31, 4]]) { p.ell("stone", x, y, 4.2, 1.9); p.ell("stone", x + 1.4, y - 1.4, 2.4, 1.9); }
      p.blob("grass", [-2, 36, 12, 33, 36, 33, 50, 36, 50, 46, -2, 46]);
      const tower = (x: number, w: number, top: number, base: number) => {
        p.rect("stone", x, top, w, base - top); p.rect("shade", x + w * 0.66, top, w * 0.34, base - top);
        p.poly("roof", [x - 1.6, top, x + w / 2, top - w * 1.25, x + w + 1.6, top]); p.on(["roof"], () => p.poly("tile", [x + w * 0.55, top + 1, x + w / 2, top - w * 1.25, x + w + 2, top + 1]));
        p.line("tile", 0.9, [x + w / 2, top - w * 1.25, x + w / 2, top - w * 1.25 - 4]); p.poly("flag", [x + w / 2 + 0.4, top - w * 1.25 - 4.6, x + w / 2 + 5, top - w * 1.25 - 3, x + w / 2 + 0.4, top - w * 1.25 - 1.4]);
        p.rect("tile", x + w / 2 - 1, top + 3, 2, 3.6, 0.9);
      };
      tower(19, 10, 18, 32);
      p.rect("stone", 11, 23, 26, 14); p.on(["stone"], () => p.rect("shade", 11, 34, 26, 3));
      for (let i = 0; i < 7; i++) p.rect("stone", 11 + i * 4, 20.6, 2.4, 3);
      tower(5, 8, 18, 38); tower(35, 8, 18, 38);
      p.on(["stone"], () => { for (const [x, y] of [[14, 26], [31, 27], [15, 31], [6, 29], [36, 31], [7, 34], [20, 25]]) p.rect("shade", x, y, 2.4, 1); });
      p.rect("tile", 19, 26, 10, 12, 4.8); p.rect("gate", 20.2, 27.4, 7.6, 10.6, 3.6);
      p.on(["gate"], () => { p.rect("tile", 23.5, 26, 1, 12); p.rect("tile", 20, 31, 8, 1.2); });
      p.poly("stone", [20, 38, 28, 38, 35, 45, 13, 45]);
      for (const [x, y] of [[3, 40], [10, 41], [38, 41], [45, 40]]) p.ell("bush", x, y, 3.6, 2.8);
      for (const [x, y] of [[4, 39], [11, 42], [38, 40], [44, 41]]) p.ell("flag", x, y, 0.9);
    },
  },
  {
    name: "Whale", w: 48, h: 42,
    palette: { sky: "#ffcfa8", sun: "#ff7f5c", cloud: "#ffffff", whale: "#3d7fc8", dark: "#1f3f78", belly: "#cfe2f6", spout: "#5fdccb", sea: "#1aa596", deep: "#0a6455" },
    draw(p) {
      p.fill("sky");
      p.ell("sun", 32, 9, 5.6);
      for (const [x, y] of [[37, 12], [4, 12]]) { p.ell("cloud", x, y, 4.6, 1.6); p.ell("cloud", x + 0.6, y - 1.4, 2.6, 1.7); }
      p.rect("spout", 15, 5, 2, 9); for (const s of [-1, 1]) { p.curve("spout", 2, [16 + s, 6, 16 + s * 3, 2.4, 16 + s * 6, 3, 16 + s * 7, 7]); }
      // Tail stock and flukes, then the big round body
      p.blob("whale", [28, 22, 36, 25, 39.6, 21, 40, 15, 44, 15, 45, 24, 41, 33, 34, 40, 26, 40]);
      p.blob("whale", [42, 17, 38, 16, 34.6, 11.6, 39, 10.6, 42, 13, 44, 9.6, 48, 8.4, 47.4, 14]);
      p.blob("whale", [2, 27, 4, 18.6, 11, 13.8, 20, 13.4, 28, 17, 34, 25, 36, 36, 24, 41, 6, 39]);
      p.on(["whale"], () => p.blob("dark", [48, 8, 45, 14, 41.6, 22, 38, 28, 33, 30, 28, 32, 28, 44, 50, 42, 50, 8]));
      p.on(["whale", "dark"], () => p.blob("belly", [0, 28, 8, 29.4, 18, 28, 25, 31, 27, 42, 0, 42]));
      p.on(["belly"], () => { for (const x of [8, 13, 18]) p.curve("whale", 1, [x - 1, 32, x, 34, x + 1, 38]); });
      p.curve("dark", 1.1, [2.6, 27, 8, 29, 14, 28.6, 18, 26]);
      p.ell("cloud", 12, 22.6, 2.6); p.rect("dark", 11, 21, 3, 4); p.dots("cloud", [11, 21]); p.rect("sun", 17, 23, 3, 2);
      p.blob("dark", [22, 27, 27, 27.6, 31, 33, 29, 36.6, 24, 33]);
      p.on(["whale"], () => p.curve("belly", 1.2, [9, 16.4, 14, 15, 20, 15.4]));
      p.blob("sea", [-2, 36, 5, 34.4, 12, 36.4, 20, 34.8, 28, 36.4, 36, 34.4, 43, 36, 50, 34.4, 50, 44, -2, 44]);
      p.blob("deep", [-2, 40, 10, 38.8, 22, 40.2, 36, 38.8, 50, 40, 50, 44, -2, 44]);
      for (const x of [3, 18, 34, 42]) p.rect("cloud", x, 37, 4, 1);
    },
  },
  {
    name: "Ringed Planet", w: 48, h: 45,
    palette: { space: "#171a3d", blue: "#4a4fb8", star: "#ffffff", gold: "#f5a83c", tan: "#ffe09a", rust: "#cf5f3a", brown: "#7a3040", ring: "#6ff0d8", band: "#1f93a6" },
    draw(p) {
      p.fill("space");
      p.blob("blue", [-2, -2, 18, -2, 14, 8, 6, 14, -2, 18]); p.blob("blue", [50, 28, 40, 35, 31, 47, 50, 47]);
      for (const [x, y] of [[23, 4], [8, 16], [10, 40], [26, 41], [3, 35], [45, 25]]) p.ell("star", x + 0.5, y + 0.5, 1);
      p.ell("gold", 24, 22, 13);
      p.on(["gold"], () => {
        p.curve("tan", 3.6, [8, 14.6, 20, 13.4, 34, 9.4, 40, 8]); p.curve("rust", 3.4, [8, 21, 20, 19.4, 32, 15.8, 40, 13]);
        p.curve("tan", 2.6, [8, 26.6, 22, 25, 34, 21, 40, 19]); p.curve("rust", 3.6, [8, 34, 22, 32, 34, 28, 40, 26]);
      });
      p.on(["gold", "tan", "rust"], () => { p.blob("brown", [32, 9, 40, 16, 39, 34, 24, 38, 16, 35, 27, 32, 34, 24, 35, 16]); p.ell("tan", 19, 19.6, 2.8, 1.5, -14); });
      // the ring passes behind the top half and in front of the bottom
      const ring = (front: boolean) => p.on(front ? p.all() : ["space", "blue", "star"], () => {
        const half = (x: number, y: number) => (y - 22 + (x - 24) * 0.32 > 0) === front;
        p.ring("band", 24, 22, 24, 8, 17, 4.4, -18, half); p.ring("ring", 24, 22, 22.4, 7, 19, 5.4, -18, half);
      });
      ring(false); ring(true);
      p.ell("ring", 39, 38, 4.6); p.on(["ring"], () => { p.blob("band", [42, 32, 46, 38, 40, 45, 36, 43, 41, 39]); p.ell("band", 37.4, 37, 1.2); });
      p.line("ring", 1.4, [46, 1.6, 38, 5.6]); p.ell("star", 37, 6, 2);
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
  ["Panda", "medium"], ["Steam Train", "hard"], ["Penguin", "medium"], ["Pineapple", "hard"], ["Pirate Ship", "medium"], ["Campfire", "medium"],
  ["Robot", "hard"], ["Toucan", "medium"], ["Dinosaur", "hard"], ["Butterfly", "medium"], ["Pagoda", "expert"], ["Guitar", "medium"],
  ["Volcano", "easy"], ["Windmill", "hard"], ["Whale", "medium"], ["Flying Saucer", "expert"], ["Turtle", "hard"], ["Elephant", "hard"],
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
