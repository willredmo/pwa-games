import type { Def } from "./paint";

// More pictures (see levels.ts, which also says what order they're played in).

export const MORE: Def[] = [
  {
    name: "Strawberry", w: 36, h: 38,
    palette: { red: "#ea3348", deep: "#9c1a40", light: "#ff8a90", seed: "#ffe08a", leaf: "#4fb052", dark: "#1f6b3d" },
    draw(p) {
      p.blob("red", [18, 9, 27, 7.5, 33.5, 13, 32, 22, 26, 31, 18, 37, 10, 31, 4, 22, 2.5, 13, 9, 7.5]);
      p.on(["red"], () => {
        p.blob("deep", [33, 8, 38, 20, 30, 34, 18, 40, 13, 35, 24, 29, 29, 19]);
        p.ell("light", 8.5, 15, 2.4, 4, 15);
      });
      for (const [x, y] of [[14, 16], [21, 17], [28, 16], [10, 22], [17, 23], [24, 23], [13, 28.5], [20, 29], [17.5, 33.5]]) p.ell("seed", x, y, 0.9, 1.4);
      p.poly("leaf", [18, 12, 13, 14, 4, 11, 11, 7.5, 8, 3, 15, 5, 18, 0, 21, 5, 28, 3, 25, 7.5, 32, 11, 23, 14]);
      p.on(["leaf"], () => { p.line("dark", 1.3, [18, 6, 8, 10.6]); p.line("dark", 1.3, [18, 6, 28, 10.6]); p.line("dark", 1.3, [18, 1, 18, 12]); });
    },
  },
  {
    name: "Snail", w: 42, h: 34,
    palette: { shell: "#e8873a", swirl: "#8f3d24", cream: "#ffe2b0", body: "#a9c95a", shade: "#5f8a3c", eye: "#23283a", leaf: "#2f9a78" },
    draw(p) {
      p.blob("body", [2, 30, 10, 27, 24, 26, 30, 22, 31, 14, 36, 11, 40, 14, 40, 21, 37, 28, 30, 32, 4, 32]);
      p.on(["body"], () => p.blob("shade", [0, 30, 14, 29.6, 28, 29.4, 36, 24, 42, 24, 38, 34, 0, 34]));
      p.line("body", 1.5, [34, 12, 32, 5]); p.line("body", 1.5, [38, 12, 39.4, 5]);
      p.ell("eye", 32, 4, 1.7); p.ell("eye", 39.4, 4, 1.7); p.ell("eye", 37, 16.4, 0.9, 1.2);
      p.ell("swirl", 17, 16, 13, 12.6); p.ell("shell", 17, 16, 11.8, 11.4);
      p.curve("swirl", 1.7, [28, 20, 24, 8, 12, 6.6, 7.4, 16, 13, 24, 22, 21, 22, 13, 15, 11.4, 12.6, 16.6, 17, 19]);
      p.on(["shell"], () => { p.ell("cream", 11, 9, 4, 2, -40); p.ell("cream", 16.6, 14.6, 2); p.ell("cream", 25.6, 14, 1.6, 4); });
      p.rect("leaf", 1, 32, 40, 2);
    },
  },
  {
    name: "Ice Cream", w: 36, h: 44,
    palette: { pink: "#ff8fb1", rose: "#d9527f", mint: "#8fe0c0", teal: "#3fa98e", cream: "#fff3d6", cone: "#e9a94f", waffle: "#a8642a", cherry: "#d3202f", choc: "#5a3020" },
    draw(p) {
      p.poly("cone", [7, 25, 29, 25, 18, 43.5]);
      p.on(["cone"], () => { for (let k = -20; k < 40; k += 5.4) { p.line("waffle", 1.2, [k, 24, k + 14, 44]); p.line("waffle", 1.2, [k + 14, 24, k, 44]); } });
      p.ell("mint", 11, 20, 8.4, 7.4); p.on(["mint"], () => p.blob("teal", [2, 22, 10, 25, 20, 22, 20, 30, 2, 30]));
      p.ell("cream", 25.4, 20, 8.4, 7.4); p.on(["cream"], () => { for (const [x, y] of [[23, 16], [28, 18], [25, 22], [30, 22.4], [21, 20]]) p.ell("choc", x, y, 1, 0.8); });
      p.ell("pink", 18, 12, 9.4, 8.2); p.on(["pink"], () => { p.blob("rose", [8, 14, 18, 18, 28, 12, 30, 22, 8, 22]); p.ell("cream", 13.4, 8.6, 2.4, 1.6, -35); });
      p.rect("waffle", 6, 25, 24, 2.4, 1);
      p.ell("cherry", 19, 3.8, 3.2); p.ell("cream", 18, 2.8, 0.9);
    },
  },
  {
    name: "Ladybird", w: 40, h: 36,
    palette: { red: "#e93a2f", deep: "#9e1c28", black: "#24242f", white: "#ffffff", leaf: "#7cc756", vein: "#3f8f45", dew: "#8fdcf2" },
    draw(p) {
      p.blob("leaf", [0, 24, 8, 12, 24, 8, 38, 12, 40, 22, 30, 32, 14, 35, 3, 32]);
      p.on(["leaf"], () => { p.curve("vein", 1.4, [0, 32, 16, 24, 40, 14]); p.line("vein", 1.1, [8, 28, 12, 35]); p.line("vein", 1.1, [32, 18, 37, 25]); p.line("vein", 1.1, [8, 28, 4, 20]); });
      for (const [x, y, a, b] of [[10, 14, 4, 10], [8, 20, 2, 21], [11, 26, 6, 31], [28, 12, 33, 7], [31, 20, 37, 21], [28, 27, 33, 32]]) p.line("black", 1.6, [x, y, a, b]);
      p.ell("black", 19.5, 8, 7, 5.4); p.line("black", 1.2, [16, 4, 13, 0.5]); p.line("black", 1.2, [23, 4, 26, 0.5]);
      p.ell("white", 16, 6.8, 1.6); p.ell("white", 23, 6.8, 1.6);
      p.ell("red", 19.5, 19.5, 11.6, 11.4);
      p.on(["red"], () => p.blob("deep", [28, 8, 34, 20, 28, 32, 18, 33, 10, 29, 20, 28, 27, 21]));
      p.line("black", 1.3, [19.5, 8, 19.5, 31]);
      for (const [x, y, r] of [[14, 14, 2.3], [25, 14, 2.3], [12.6, 21.4, 2.5], [26.4, 21.4, 2.5], [16, 27, 1.8], [23, 27, 1.8]]) p.ell("black", x, y, r);
      p.ell("dew", 34.6, 14.4, 1.8); p.ell("dew", 5, 26, 1.7);
    },
  },
  {
    name: "Sunflower", w: 38, h: 42,
    palette: { petal: "#ffc928", gold: "#e88a1a", core: "#5c3320", seed: "#a8713c", stem: "#4da34f", dark: "#23703f", soil: "#8a5a44" },
    draw(p) {
      p.curve("stem", 2.6, [19, 18, 18, 30, 19, 41]);
      p.blob("stem", [18, 35, 10, 35, 4, 29, 10, 28, 16, 30]); p.blob("dark", [20, 33, 28, 32, 34, 26, 28, 25, 22, 28]);
      p.on(["stem"], () => p.line("dark", 1.1, [17, 34, 7, 30]));
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2 + 0.26; p.ell("gold", 19 + Math.cos(a) * 11, 15 + Math.sin(a) * 10.4, 4.8, 2.4, (a * 180) / Math.PI); }
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; p.ell("petal", 19 + Math.cos(a) * 10.4, 15 + Math.sin(a) * 9.8, 5, 2.1, (a * 180) / Math.PI); }
      p.ell("core", 19, 15, 6.6, 6.2);
      p.on(["core"], () => { for (let y = 8; y < 23; y += 2.4) for (let x = 12; x < 27; x += 2.6) p.ell("seed", x + ((y / 2.4) % 2 < 1 ? 1.3 : 0), y, 0.75); });
      p.blob("soil", [4, 42, 10, 39, 19, 38, 29, 39, 35, 42, 35, 45, 4, 45]);
    },
  },
  {
    name: "Snowman", w: 38, h: 42,
    palette: { snow: "#f4f9ff", blue: "#a9c9ec", night: "#3a4f94", flake: "#ffe391", hat: "#22263a", band: "#e0453f", scarf: "#2fa36a", nose: "#ff8a2a", wood: "#8a5230" },
    draw(p) {
      p.fill("night");
      for (const [x, y] of [[3, 5], [8, 12], [33, 4], [30, 12], [4, 20], [35, 19], [10, 3], [33, 27], [3, 29]]) p.ell("flake", x + 0.5, y + 0.5, 1);
      p.blob("blue", [-1, 36, 10, 33.6, 20, 35, 30, 33.4, 39, 35.6, 39, 44, -1, 44]);
      p.line("wood", 1.5, [11, 24, 3, 17]); p.line("wood", 1.4, [5.6, 19, 2, 21]); p.line("wood", 1.5, [27, 24, 35, 16]); p.line("wood", 1.4, [32.6, 18.4, 36, 21]);
      p.ell("snow", 19, 31, 10.6, 9.4); p.ell("snow", 19, 15.4, 7, 6.6);
      p.on(["snow"], () => { p.blob("blue", [26, 10, 30, 22, 32, 34, 20, 42, 12, 40, 22, 36, 26, 28, 23, 19]); });
      p.rect("hat", 13.4, 1.6, 11.2, 8, 1); p.rect("band", 13.4, 6.6, 11.2, 2); p.rect("hat", 10, 9, 18, 2.2, 1);
      p.ell("hat", 16, 14, 1, 1.2); p.ell("hat", 22, 14, 1, 1.2); p.poly("nose", [18, 15, 27, 17.4, 18, 18]);
      p.rect("scarf", 12, 20, 14, 3.4, 1.6); p.blob("scarf", [21, 21, 25, 22, 26, 31, 22, 31]);
      for (const y of [27, 31, 35]) p.ell("hat", 18, y, 1.1);
    },
  },
  {
    name: "Teapot", w: 44, h: 36,
    palette: { blue: "#3f7fd0", deep: "#23498f", light: "#a5d0f7", white: "#ffffff", rose: "#e9527a", leaf: "#48a868", gold: "#f1b93f", cloth: "#f8d9c0", steam: "#b3adc9" },
    draw(p) {
      p.curve("steam", 1.7, [5, 8, 7, 5, 4, 3, 6, 0]); p.curve("steam", 1.5, [10, 7, 12, 4, 9.6, 2]);
      p.ring("blue", 35, 18, 7.6, 8, 4.2, 4.6, 0, (x) => x > 33);
      p.blob("blue", [14, 25, 8, 22, 6, 13, 2, 11, 4, 9, 9, 10, 11, 16, 16, 19]);
      p.ell("blue", 23, 20, 13, 11.4);
      p.on(["blue"], () => { p.blob("deep", [34, 10, 46, 14, 42, 28, 30, 36, 12, 32, 20, 30, 31, 25, 35, 18]); p.ell("light", 14.6, 14.6, 1.7, 3.6, 30); });
      p.blob("light", [12, 10.6, 17, 7.6, 23, 6.8, 29, 7.6, 34, 10.6, 23, 12]);
      p.rect("gold", 12, 10, 22, 1.8, 0.8); p.ell("gold", 23, 4.6, 2.2, 2.4);
      p.ell("white", 23, 21, 6.6, 6);
      p.ell("rose", 21.4, 20, 2.6); p.ell("rose", 25.4, 22.4, 2); p.ell("gold", 21.4, 20, 0.9); p.ell("leaf", 18.6, 23.4, 1.8, 1, -30); p.ell("leaf", 26.4, 18.4, 1.9, 1, -30);
      p.rect("gold", 15, 30, 16, 2, 0.9);
      p.blob("cloth", [1, 34, 8, 32, 23, 32.4, 38, 32, 43, 34, 43, 38, 1, 38]);
    },
  },
  {
    name: "Crab", w: 44, h: 36,
    palette: { crab: "#f25a35", deep: "#a82a30", light: "#ffa67a", eye: "#1e2538", white: "#ffffff", sand: "#f3d48c", dune: "#c99a52", shell: "#f58fb5", sea: "#46b5d6" },
    draw(p) {
      p.blob("sand", [-1, 27, 10, 25, 22, 26.4, 34, 25, 45, 27, 45, 38, -1, 38]);
      p.on(["sand"], () => p.blob("dune", [-1, 33, 12, 31.6, 26, 33.4, 45, 31.6, 45, 38, -1, 38]));
      p.blob("sea", [-1, 20, 5, 19, 10, 21, 10, 25, -1, 27]); p.blob("sea", [45, 20, 39, 19, 34, 21, 34, 25, 45, 27]);
      for (const s of [-1, 1]) {
        const x = (v: number) => 22 + s * v;
        p.curve("deep", 1.9, [x(9), 22, x(15), 23, x(17), 30]); p.curve("deep", 1.9, [x(8), 25, x(12), 27, x(13), 32]); p.curve("deep", 1.9, [x(6), 26, x(8), 29, x(8), 33]);
        p.curve("crab", 2.6, [x(10), 18, x(16), 17, x(16), 12]);
        p.ell("crab", x(16), 7.6, 5, 5.4); p.on(["crab"], () => p.poly("deep", [x(16), 8, x(13.6), 0, x(18), 0]));
        p.line("crab", 1.5, [x(4), 14, x(4.6), 8]); p.ell("white", x(4.8), 7, 2.6); p.ell("eye", x(4.4), 7, 1.35);
      }
      p.blob("crab", [10, 20, 13, 14, 22, 12, 31, 14, 34, 20, 30, 26, 22, 28, 14, 26]);
      p.on(["crab"], () => { p.blob("light", [13, 19, 16, 15, 22, 14, 27, 15, 22, 17]); });
      p.on(["crab", "light"], () => { p.blob("deep", [10, 24, 22, 26, 34, 24, 32, 30, 12, 30]); p.curve("eye", 1.2, [18, 21, 22, 23, 26, 21]); });
      p.ell("shell", 5, 32, 2.6, 2); p.ell("shell", 39, 33, 2.2, 1.8); p.ell("white", 5, 32, 0.9);
    },
  },
  {
    name: "Hamburger", w: 44, h: 38,
    palette: { bun: "#eaa04a", crust: "#b4652a", shine: "#ffd08a", sesame: "#fff6df", lettuce: "#6cc04a", frill: "#2f8a3f", tomato: "#e8392f", cheese: "#ffc91f", patty: "#5d3222", char: "#33201c" },
    draw(p) {
      p.blob("crust", [4, 30, 22, 29, 40, 30, 39, 35, 34, 37, 10, 37, 5, 35]);
      p.on(["crust"], () => p.rect("bun", 0, 28, 44, 5));
      p.rect("patty", 3, 23.6, 38, 6.4, 3); p.on(["patty"], () => { for (const [x, y] of [[7, 26], [13, 28], [20, 25.6], [27, 28], [33, 26], [38, 28]]) p.rect("char", x, y, 2.6, 1.4); p.rect("char", 0, 29, 44, 2); });
      p.poly("cheese", [4, 21.6, 40, 21.6, 38, 24, 31, 24, 27, 28.6, 22, 24, 13, 24, 10, 27, 7, 24]);
      p.rect("tomato", 5, 18.6, 34, 3.4, 1.6);
      p.curve("frill", 3.4, [2, 18.6, 7, 17, 12, 19.4, 17, 17.4, 22, 19.6, 27, 17.4, 32, 19.4, 37, 17, 42, 18.6]);
      p.curve("lettuce", 2.4, [2, 17, 7, 15.8, 12, 18, 17, 16, 22, 18, 27, 16, 32, 18, 37, 15.8, 42, 17]);
      p.blob("bun", [4, 16, 5, 9, 12, 3, 22, 1.4, 32, 3, 39, 9, 40, 16, 22, 16.6]);
      p.on(["bun"], () => { p.blob("crust", [42, 6, 42, 20, 2, 20, 2, 14.6, 20, 14.8, 33, 13.6, 37, 8]); p.ell("shine", 13, 6.6, 5, 1.8, -24); });
      for (const [x, y] of [[20, 4.6], [27, 5.6], [33, 9], [24, 9.6], [16, 10.4], [9, 11], [30, 12]]) p.ell("sesame", x, y, 1.3, 0.9, 20);
    },
  },
  {
    name: "Frog", w: 44, h: 38,
    palette: { frog: "#63c04a", dark: "#2c7f3c", belly: "#e4f2a0", eye: "#1f2433", gold: "#ffc83a", pad: "#1f9c86", rim: "#0f6660", water: "#4b8fdc", tongue: "#f0567a", lily: "#ffd3e6" },
    draw(p) {
      p.blob("water", [0, 30, 10, 27, 34, 27, 44, 30, 44, 38, 0, 38]);
      p.ell("rim", 22, 32.4, 20, 5); p.ell("pad", 22, 31.4, 20, 4.8);
      p.ell("dark", 9.6, 26, 6.6, 6.4); p.ell("dark", 34.4, 26, 6.6, 6.4); p.ell("frog", 10.4, 24.8, 5.6, 5.4); p.ell("frog", 33.6, 24.8, 5.6, 5.4);
      p.ell("frog", 22, 23.6, 11.6, 9.4); p.ell("belly", 22, 26.4, 7.8, 6.4);
      p.ell("frog", 22, 13.6, 14.6, 9); p.ell("frog", 12, 6.8, 5.4); p.ell("frog", 32, 6.8, 5.4);
      p.on(["frog"], () => { p.blob("dark", [5, 17, 14, 21.6, 22, 23, 30, 21.6, 39, 17, 36, 25, 8, 25]); p.ell("dark", 22, 5.6, 2, 1); p.ell("dark", 17.6, 8.4, 1.2); p.ell("dark", 26.4, 8.4, 1.2); });
      for (const x of [12, 32]) { p.ell("gold", x, 6.6, 3.7); p.ell("eye", x, 6.6, 1.6, 2.5); p.dots("belly", [x - 2, 4]); }
      p.curve("eye", 1.3, [10, 14, 16, 17.6, 22, 18.4, 28, 17.6, 34, 14]); p.blob("tongue", [24, 18, 28.6, 17.4, 28.4, 22, 25, 22]);
      for (const x of [12.4, 31.6]) { p.line("frog", 3, [x, 24, x + (x < 22 ? 1.4 : -1.4), 31]); p.ell("frog", x, 31.6, 3.6, 1.3); }
      p.ell("lily", 39, 31, 3.6, 2.6); p.ell("gold", 39, 30.6, 1.3); p.ell("lily", 4, 33, 2.6, 1.9);
    },
  },
  {
    name: "Octopus", w: 46, h: 42,
    palette: { deep: "#14406e", sea: "#2676a8", glow: "#6fc6d8", body: "#b55be0", dark: "#6b2f9e", sucker: "#ffc2ec", white: "#ffffff", eye: "#1a1830", coral: "#ff7a59", sand: "#f0cf8c" },
    draw(p) {
      p.fill("sea");
      p.blob("glow", [-2, -2, 48, -2, 48, 3, 34, 6, 20, 3, 8, 7, -2, 4]); p.blob("deep", [-2, 22, 8, 26, 12, 44, -2, 44]); p.blob("deep", [48, 18, 38, 26, 34, 44, 48, 44]);
      p.blob("sand", [-2, 39, 12, 37.6, 26, 39.4, 48, 37.6, 48, 44, -2, 44]);
      const arms = [[17, 24, 8, 26, 4, 20, 7, 16], [16, 26, 8, 32, 3, 30, 3, 26], [18, 27, 14, 35, 7, 37, 5, 35], [21, 28, 20, 36, 16, 40, 13, 39], [25, 28, 26, 36, 30, 40, 33, 39], [28, 27, 32, 35, 39, 37, 41, 35], [30, 26, 38, 32, 43, 30, 43, 26], [29, 24, 38, 26, 42, 20, 39, 16]];
      for (const a of arms) p.curve("dark", 4.6, a);
      for (const a of arms) p.curve("body", 2.9, a.map((v, i) => (i % 2 ? v - 0.6 : v)));
      for (const [x, y] of [[9, 26.4], [5, 22], [8.4, 31.4], [13.4, 34.6], [19.6, 35], [26.4, 35], [32.6, 34.6], [37.6, 31.4], [37, 26.4], [41, 22]]) p.ell("sucker", x, y, 1);
      p.blob("body", [12, 16, 14, 7, 23, 3, 32, 7, 34, 16, 31, 25, 23, 29, 15, 25]);
      p.on(["body"], () => p.blob("dark", [30, 4, 38, 14, 33, 28, 23, 31, 18, 28, 27, 24, 31, 15])); p.ell("sucker", 17.6, 8.6, 2.4, 1.4, -40);
      for (const x of [18.4, 27.6]) { p.ell("white", x, 16.6, 3.2, 3.6); p.ell("eye", x + (x < 23 ? 0.7 : -0.7), 17.2, 1.7, 2.1); }
      p.curve("eye", 1.2, [20.4, 22.6, 23, 24, 25.6, 22.6]);
      for (const [x, s] of [[3, 1], [42, -1]]) { p.line("coral", 1.8, [x, 41, x, 34]); p.line("coral", 1.6, [x, 38, x + 3 * s, 35]); }
    },
  },
  {
    name: "Bee", w: 46, h: 40,
    palette: { sky: "#bfe8f7", wing: "#ffffff", vein: "#8fb4d8", yellow: "#ffcb2e", amber: "#e08a1e", black: "#2a2530", pink: "#f46a9a", rose: "#b52c66", leaf: "#58b058", dark: "#2c7848" },
    draw(p) {
      p.fill("sky");
      p.ell("vein", 17, 9, 5.4, 9, -24); p.ell("wing", 17, 9, 4.3, 7.8, -24); p.ell("vein", 26, 8, 5.6, 8.6, 16); p.ell("wing", 26, 8, 4.5, 7.4, 16);
      p.on(["wing"], () => { p.line("vein", 1, [19, 16, 15, 3]); p.line("vein", 1, [24, 15, 28, 2]); });
      p.poly("black", [4, 21, 9, 18, 9, 24]);
      p.ell("yellow", 20, 21, 13.4, 8.6);
      p.on(["yellow"], () => { p.blob("amber", [6, 24, 20, 26, 34, 22, 34, 32, 6, 32]); });
      p.on(["yellow", "amber"], () => { for (const x of [10, 17, 24]) p.curve("black", 3, [x, 10, x + 1.6, 21, x, 32]); });
      p.ell("yellow", 34, 18.6, 6.6, 6.4); p.on(["yellow"], () => p.blob("amber", [30, 24, 36, 23.4, 41, 20, 42, 27, 30, 27]));
      p.ell("black", 36, 17, 1.9, 2.4); p.dots("wing", [36, 15]); p.curve("black", 1.1, [36.6, 22, 38.4, 22, 39.6, 20.6]);
      p.curve("black", 1.2, [33, 13, 34, 8, 37.4, 7]); p.curve("black", 1.2, [36.6, 13, 39, 9.4, 42, 10]); p.ell("black", 38, 7, 1.3); p.ell("black", 42.4, 10, 1.3);
      p.curve("leaf", 2, [38, 41, 38, 34, 37, 30]); p.curve("leaf", 2, [9, 41, 9, 36]); p.blob("dark", [-2, 40, 8, 36.6, 22, 38.6, 34, 36.8, 48, 39, 48, 42, -2, 42]);
      for (const [x, y, r] of [[38, 31, 3.1], [9, 34, 2.7]]) { for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; p.ell("pink", x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.72); } p.ell("rose", x, y, r * 0.55); }
    },
  },
  {
    name: "Pumpkin", w: 46, h: 40,
    palette: { night: "#2c2456", moon: "#fff0b8", cloud: "#5c4a94", orange: "#f58220", rib: "#b8480f", light: "#ffb35c", glow: "#ffe94a", mouth: "#4a1a14", stem: "#4f8a3a", vine: "#93c35a", ground: "#3d6b4f" },
    draw(p) {
      p.fill("night");
      p.ell("moon", 37, 8, 6); p.blob("cloud", [26, 11, 32, 8, 40, 10, 48, 8, 48, 13, 28, 13]); p.blob("cloud", [-2, 6, 6, 3, 14, 6, 10, 9, -2, 9]);
      p.blob("ground", [-2, 35, 12, 33, 34, 33, 48, 35, 48, 42, -2, 42]);
      p.curve("stem", 4, [23, 13, 22, 8, 26, 4]); p.curve("vine", 1.4, [24, 10, 31, 8, 33, 12, 30, 13]);
      p.ell("rib", 11, 24, 9, 11.4); p.ell("rib", 35, 24, 9, 11.4); p.ell("orange", 11.6, 23.4, 7.6, 10.4); p.ell("orange", 34.4, 23.4, 7.6, 10.4);
      p.ell("rib", 16.6, 24, 8.4, 12.4); p.ell("rib", 29.4, 24, 8.4, 12.4); p.ell("orange", 17, 23.8, 7.2, 11.6); p.ell("orange", 29, 23.8, 7.2, 11.6);
      p.ell("rib", 23, 24.4, 7, 12.8); p.ell("orange", 23, 24.2, 5.8, 12);
      p.on(["orange"], () => { p.ell("light", 8, 18, 1.6, 4, 12); p.ell("light", 15.4, 16, 1.4, 3, 8); p.ell("light", 22, 15, 1.4, 2.4); });
      p.poly("mouth", [10, 22.6, 14.6, 15.6, 19.6, 22.6]); p.poly("glow", [12, 21.8, 14.6, 17.8, 17.8, 21.8]);
      p.poly("mouth", [26.4, 22.6, 31.4, 15.6, 36, 22.6]); p.poly("glow", [28.2, 21.8, 31.4, 17.8, 34, 21.8]);
      p.poly("mouth", [9, 25.6, 15, 27.6, 23, 28.4, 31, 27.6, 37, 25.6, 33, 32, 27, 34.6, 19, 34.6, 13, 32]);
      p.poly("glow", [11.4, 27.6, 15, 29, 17, 29.2, 17, 31, 20, 31, 20, 29.6, 26, 29.6, 26, 31, 29, 31, 29, 29.2, 34.4, 27.6, 31.6, 31, 27, 33.4, 19, 33.4, 14, 31]);
    },
  },
  {
    name: "Panda", w: 46, h: 42,
    palette: { white: "#ffffff", grey: "#c3ccdb", black: "#2b2d3a", nose: "#ff9fb0", bamboo: "#86c95a", joint: "#3f8c40", sky: "#ffe3a8", hill: "#8cd0c0", deep: "#3f9c92" },
    draw(p) {
      p.fill("sky");
      p.blob("hill", [-2, 24, 8, 18, 18, 24, 30, 17, 48, 24, 48, 44, -2, 44]); p.blob("deep", [-2, 37, 14, 34.6, 32, 36, 48, 34, 48, 44, -2, 44]);
      for (const [x, y] of [[41, 0], [4, 6]]) { p.rect("bamboo", x - 1.6, y, 3.4, 42); for (let k = y + 5; k < 42; k += 8) p.rect("joint", x - 2, k, 4.2, 1.2); }
      p.blob("joint", [41, 12, 36, 10, 33, 13, 38, 14.6]); p.blob("joint", [4, 18, 9, 15, 12, 17, 8, 20]);
      p.ell("black", 13, 30, 6, 8, 24); p.ell("black", 33, 30, 6, 8, -24);
      p.ell("white", 23, 32, 10, 9); p.on(["white"], () => p.ell("grey", 23, 40, 9, 4));
      p.ell("black", 12, 6.4, 5); p.ell("black", 34, 6.4, 5); p.ell("white", 23, 15.6, 13.8, 11.8);
      p.on(["white"], () => p.blob("grey", [10, 20, 18, 26, 30, 26, 36, 19, 37, 30, 10, 30]));
      p.ell("black", 16.4, 14.8, 3.6, 4.4, 28); p.ell("black", 29.6, 14.8, 3.6, 4.4, -28); p.ell("white", 17, 14, 1.2); p.ell("white", 29, 14, 1.2);
      p.ell("black", 23, 19, 2.2, 1.5); p.curve("black", 1.1, [19.6, 22, 23, 23.4, 26.4, 22]); p.ell("nose", 12.6, 20.4, 2); p.ell("nose", 33.4, 20.4, 2);
      p.ell("black", 14, 39, 5.4, 3.6); p.ell("black", 32, 39, 5.4, 3.6); p.ell("nose", 14, 39, 2, 1.4); p.ell("nose", 32, 39, 2, 1.4);
      p.line("bamboo", 2.4, [16, 34, 31, 28]); p.line("joint", 1.3, [22, 30.6, 23, 33]); p.ell("black", 17, 32.6, 3.2, 2.6); p.blob("joint", [30, 29, 33, 24, 36, 26]);
    },
  },
  {
    name: "Campfire", w: 46, h: 42,
    palette: { night: "#1d2350", dusk: "#4a3f86", star: "#dbe4ff", pine: "#1f5a4a", tent: "#f08a3c", flap: "#c4561d", inside: "#5a2030", flame: "#ff5a2a", fire: "#ffb52a", core: "#fff48a", log: "#7d5546", grass: "#3f8f52" },
    draw(p) {
      p.fill("night"); p.blob("dusk", [-2, 22, 12, 17, 26, 21, 48, 15, 48, 34, -2, 34]);
      for (const [x, y] of [[4, 4], [12, 8], [21, 3], [30, 7], [38, 3], [43, 10], [16, 13]]) p.ell("star", x + 0.5, y + 0.5, 1);
      
      for (const [x, b, h] of [[4, 32, 20], [42, 32, 23], [36, 32, 15]]) for (const k of [0, 1, 2]) p.poly("pine", [x - 4.6 + k, b - k * h * 0.26, x, b - h * 0.5 - k * h * 0.25, x + 4.6 - k, b - k * h * 0.26]);
      p.blob("grass", [-2, 32, 12, 30.6, 30, 32, 48, 30.6, 48, 44, -2, 44]);
      p.poly("flap", [2, 35, 16, 13, 30, 35]); p.poly("tent", [2, 35, 16, 13, 22, 35]); p.poly("inside", [8, 35, 14.6, 19, 17, 35]); p.line("log", 1.2, [16, 13, 17.6, 9.6]); p.line("log", 1.2, [16, 13, 14.4, 9.6]);
      p.blob("flame", [28, 34, 27, 28, 31, 24, 32, 18, 36, 23, 39, 21, 41, 29, 39, 35]); p.blob("fire", [30, 34.6, 30, 30, 33, 26.6, 34, 23.6, 36.4, 27, 38.6, 29, 37.6, 35]); p.blob("core", [32.4, 35, 32.6, 32, 34.4, 29, 36.4, 32, 35.8, 35]);
      p.line("log", 2.4, [26, 38.4, 42, 34.6]); p.line("log", 2.4, [26, 34.6, 42, 38.4]); p.line("flap", 1, [28, 37.8, 40, 35]);
      for (const x of [23, 28.6, 34, 39.6, 44.6]) p.ell("dusk", x, 40.4, 2.2, 1.5);
    },
  },
  {
    name: "Toucan", w: 46, h: 43,
    palette: { jungle: "#2d8c5a", leaf: "#7cc94f", deep: "#14543f", black: "#262a3c", sheen: "#4b5a8c", bib: "#fff6dc", beak: "#ffb01f", tip: "#e33b2e", stripe: "#ff7a2a", eye: "#4bb8f0", branch: "#8a5a34", flower: "#f76bb0" },
    draw(p) {
      p.fill("jungle");
      for (const a of [[-2, 12, 8, 2, 14, 10, 6, 18], [34, 46, 44, 32, 50, 38, 44, 48], [26, -2, 40, -2, 36, 6, 30, 5]]) p.blob("leaf", a);
      for (const a of [[-2, 30, 8, 24, 12, 34, 4, 40], [38, 22, 48, 18, 48, 30, 42, 30], [10, -2, 22, -2, 20, 5, 14, 5]]) p.blob("deep", a);
      p.blob("black", [13, 28, 17, 30, 13, 42, 8, 42]);
      p.line("branch", 3.4, [-1, 37, 20, 35, 47, 36.6]); p.line("branch", 2, [34, 36, 40, 32]);
      p.blob("black", [13, 14, 17, 5, 25, 3, 31, 8, 31, 17, 29, 28, 23, 35, 15, 34, 11, 25]);
      p.on(["black"], () => { p.blob("sheen", [10, 18, 17, 20, 18, 30, 13, 34, 8, 28]); });
      p.blob("bib", [23, 14, 29, 13, 30.6, 18, 28, 25, 23, 24, 21, 18]);
      p.blob("beak", [28, 6, 36, 5, 43, 9, 45, 16, 42, 19, 38, 15, 29, 15]);
      p.on(["beak"], () => { p.blob("stripe", [28, 11, 37, 11.4, 43, 17, 40, 21, 28, 17]); p.blob("tip", [41, 8, 47, 8, 47, 21, 39, 21, 41.6, 15]); });
      p.ell("eye", 25, 9.4, 3); p.ell("black", 25.2, 9.4, 1.4);
      p.rect("stripe", 18.4, 33.6, 1.6, 3.4); p.rect("stripe", 22.6, 33.4, 1.6, 3.4);
      for (const [x, y] of [[5, 34], [41, 31]]) { for (let k = 0; k < 5; k++) p.ell("flower", x + Math.cos(k * 1.257) * 2.2, y + Math.sin(k * 1.257) * 2.2, 1.6); p.ell("beak", x, y, 1.2); }
    },
  },
  {
    name: "Guitar", w: 44, h: 45,
    palette: { wall: "#f4b39c", rug: "#4f86c6", stripe: "#ffffff", wood: "#e2852f", edge: "#8c3f1c", light: "#ffb54f", hole: "#3a1d1a", neck: "#6a5560", fret: "#f8eda6", peg: "#c9ced8", note: "#c03a78" },
    draw(p) {
      p.fill("wall");
      p.blob("rug", [-2, 36, 22, 34, 46, 36, 46, 47, -2, 47]); p.on(["rug"], () => { p.curve("stripe", 1.4, [-2, 39, 22, 37, 46, 39]); p.curve("stripe", 1.4, [-2, 43, 22, 41, 46, 43]); });
      const body = [10, 41, 5, 34, 8, 27, 14, 24, 16, 19, 22, 17, 28, 21, 28, 27, 25, 31, 25, 37, 19, 42];
      p.blob("edge", body);
      p.on(["edge"], () => { p.blob("wood", body.map((v, i) => (i % 2 ? 30 + (v - 30) * 0.88 : 16.6 + (v - 16.6) * 0.88))); });
      p.on(["wood"], () => { p.blob("light", [7, 32, 10, 27, 16, 24, 14, 29, 10, 35]); });
      p.line("neck", 4, [19, 26, 35, 8]); p.poly("edge", [32.4, 8, 37, 1.6, 42.4, 6, 37, 12]);
      p.on(["neck"], () => { for (const t of [0.3, 0.45, 0.6, 0.75, 0.9]) { const x = 19 + 16 * t, y = 26 - 18 * t; p.line("fret", 1, [x - 2.4, y - 2.1, x + 2.4, y + 2.1]); } });
      p.ell("hole", 18.6, 27, 3.8); p.line("hole", 1.8, [9.6, 33, 14.6, 37.6]);
      p.line("fret", 0.9, [12, 35, 35, 8.6]);
      for (const [x, y] of [[33.6, 3.6], [36, 0.8], [39.6, 10.6], [42.4, 8]]) p.ell("peg", x, y, 1.3);
      for (const [x, y] of [[8, 12], [17, 7]]) { p.ell("note", x, y, 2.4, 1.8, -20); p.line("note", 1.1, [x + 2, y, x + 2, y - 7]); p.line("note", 1.6, [x + 2, y - 6.6, x + 5, y - 4.6]); }
    },
  },
  {
    name: "Submarine", w: 48, h: 40,
    palette: { sea: "#1f6fa5", light: "#49a6cf", deep: "#113c66", sub: "#ffc52e", shade: "#d9861c", red: "#e4473c", glass: "#8ee8e2", rim: "#6f5a4a", fish: "#ff7fa8", weed: "#2fa06a", bubble: "#e9fbff" },
    draw(p) {
      p.fill("sea"); p.blob("light", [-2, -2, 50, -2, 50, 5, 36, 8, 22, 5, 8, 9, -2, 6]); p.blob("deep", [-2, 34, 12, 31.6, 24, 34, 38, 31, 50, 34, 50, 42, -2, 42]);
      p.poly("red", [39, 15, 46, 12, 46, 29, 39, 26]); p.rect("rim", 43, 18.4, 4.6, 4, 1);
      p.rect("red", 20, 8, 10, 8, 2); p.line("rim", 1.8, [26, 8, 26, 3, 21.6, 3]); p.rect("glass", 20, 2, 2, 2.4);
      p.ell("sub", 23, 21, 18.6, 9.8);
      p.on(["sub"], () => { p.blob("shade", [2, 24, 14, 26.4, 30, 26, 44, 21, 44, 34, 2, 34]); p.rect("red", 33.6, 8, 2.2, 28); });
      for (const x of [11, 20, 29]) { p.ell("rim", x, 20, 3.7); p.ell("glass", x, 20, 2.6); }
      p.on(["glass"], () => p.ell("bubble", 10.2, 19, 1.2));
      p.ell("bubble", 6, 8, 1.4); p.ell("bubble", 9.4, 4, 1.1); p.ell("bubble", 44, 8, 1.3);
      for (const [x, y] of [[37, 6], [8, 35], [33, 35.6]]) { p.ell("fish", x, y, 2.8, 1.7); p.poly("fish", [x + 2, y, x + 4.8, y - 2, x + 4.8, y + 2]); p.dots("deep", [x - 2, y - 1]); }
      for (const [x, d] of [[2.4, 1], [18, -1], [22, 1], [45, -1]]) p.curve("weed", 2, [x, 42, x + d, 37, x - d, 34, x + d, 30.6]);
    },
  },
  {
    name: "Steam Train", w: 48, h: 40,
    palette: { sky: "#bfe4f2", smoke: "#ffffff", puff: "#aab6cc", red: "#d8372f", dark: "#8a1c2a", black: "#2a2c38", gold: "#f3b93a", window: "#ffe9a0", wheel: "#5b6478", rail: "#7a5238", grass: "#6dba58", hill: "#3f9474" },
    draw(p) {
      p.fill("sky"); p.blob("hill", [-2, 24, 10, 17, 24, 23, 36, 16, 50, 22, 50, 36, -2, 36]); p.blob("grass", [-2, 31, 50, 31, 50, 42, -2, 42]);
      for (const [x, y, r] of [[13, 7, 3], [19, 5, 4], [27, 4.6, 4.6], [36, 5, 4.2], [43, 4, 3]]) { p.ell("puff", x, y + 0.9, r); p.ell("smoke", x - 0.3, y - 0.3, r * 0.86); }
      p.poly("black", [9, 10, 16, 10, 14.6, 18, 10.4, 18]); p.rect("gold", 8.6, 9.6, 7.8, 1.6);
      p.rect("red", 5, 17, 24, 11, 3); p.on(["red"], () => p.rect("dark", 0, 24, 40, 6)); p.rect("gold", 12, 17, 1.6, 11); p.rect("gold", 20, 17, 1.6, 11);
      p.blob("gold", [17, 17, 17, 14, 19.6, 13, 22, 14, 22, 17]);
      p.rect("dark", 28, 11, 14, 19, 1); p.rect("red", 29.4, 12.6, 11.2, 16); p.rect("window", 31, 14, 8, 6, 0.8); p.rect("black", 34.6, 14, 1, 6); p.rect("black", 26, 9.4, 18, 2.4, 1);
      p.rect("black", 3, 27.6, 40, 2.6); p.poly("gold", [1, 34, 5, 28, 6.6, 34]); p.ell("gold", 4.6, 21, 2); p.ell("window", 4, 21, 1.1);
      p.rect("rail", -1, 35.6, 50, 1.6); for (let x = 1; x < 48; x += 5) p.rect("rail", x, 37, 2.4, 1.6);
      for (const [x, r] of [[10.4, 3.2], [18, 3.2], [35, 4.8]]) { p.ell("black", x, 35.4 - r, r); p.ell("wheel", x, 35.4 - r, r - 1.1); p.ell("gold", x, 35.4 - r, 0.9); }
      p.line("gold", 1.1, [10.4, 32.6, 35, 31.6]);
    },
  },
  {
    name: "Dinosaur", w: 48, h: 42,
    palette: { sky: "#ffd196", peak: "#b06a78", lava: "#ff5a36", fern: "#2f8f5c", ground: "#a8c45c", dino: "#3fa7a0", dark: "#1d6470", belly: "#d6f0c0", spike: "#ff9640", eye: "#20233a", white: "#ffffff", rock: "#7a6a8a" },
    draw(p) {
      p.fill("sky");
      p.poly("peak", [26, 30, 37, 10, 42, 10, 52, 30]); p.poly("lava", [35.6, 13, 37, 9, 42, 9, 44, 15, 41.6, 13.4, 39.6, 18, 38, 13.6]); p.ell("lava", 39.4, 6, 1.3); p.ell("lava", 43.6, 4, 1);
      p.blob("ground", [-2, 31, 12, 29, 30, 30.6, 50, 28.6, 50, 44, -2, 44]);
      for (const [x, y, r] of [[17, 6, 4], [20.6, 11, 4], [25.6, 15, 5], [31, 18.6, 5.4], [36.6, 22.4, 4.6], [42, 25.6, 3.4]]) p.poly("spike", [x - 3, y - 1, x + r * 0.7, y - r, x + 2.6, y + 3.4]);
      p.blob("dino", [2, 10, 5, 5, 12, 3, 18, 6, 20, 12, 25, 15, 33, 20, 40, 25, 47, 27, 46, 30, 38, 30, 32, 32, 22, 33, 15, 30, 12, 24, 13, 17, 5, 16]);
      p.on(["dino"], () => { p.blob("dark", [33, 18, 50, 24, 50, 34, 30, 34, 27, 26]); p.blob("belly", [10, 18, 16, 19, 20, 26, 24, 34, 12, 34, 9, 26]); });
      p.line("dino", 5, [20, 29, 19, 38]); p.line("dark", 5.4, [30, 29, 31, 38]); p.ell("dino", 18, 39, 4, 1.8); p.ell("dark", 30, 39, 4, 1.8);
      p.curve("dino", 2.4, [18, 21, 12, 22, 10, 25]); p.ell("white", 10, 8, 2.1); p.ell("eye", 9.6, 8.2, 1.2); p.line("eye", 1.1, [2, 12.6, 10, 13.4]); p.dots("white", [4, 13, 6, 13, 8, 14]);
      for (const x of [3, 45]) for (const a of [-5, -2, 2, 5]) p.curve("fern", 1.5, [x, 42, x + a * 0.5, 36, x + a, 33]);
      p.ell("rock", 38, 38, 3.6, 2.2); p.ell("rock", 10, 36, 2, 1.4);
    },
  },
  {
    name: "Windmill", w: 44, h: 45,
    palette: { sky: "#9fd6f0", tower: "#efd49c", shade: "#b98a5a", roof: "#a83a34", sail: "#ffffff", frame: "#6d4630", door: "#3f6fb5", field: "#7cc058", tulip: "#e8455f", sun: "#ffc93c", purple: "#8d55c4", stalk: "#2f8048" },
    draw(p) {
      p.fill("sky"); p.ell("sun", 6, 7, 4.6);
      for (const [x, y] of [[36, 18], [7, 21]]) { p.ell("sail", x, y, 5, 2); p.ell("sail", x + 1.4, y - 1.6, 3, 2); }
      p.poly("tower", [15.6, 16, 28.4, 16, 32, 36, 12, 36]); p.on(["tower"], () => p.poly("shade", [24, 14, 30, 14, 34, 38, 26, 38]));
      p.blob("roof", [14, 17, 16, 11, 22, 8, 28, 11, 30, 17, 22, 18]);
      p.rect("door", 18.6, 28.6, 6, 8, 2.6); p.rect("frame", 20, 21, 4, 4, 1); p.rect("sun", 21, 22, 2, 2);
      for (const a of [45, 135, 225, 315]) { const r = ((a + 6) * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r), P = (u: number, v: number) => [22 + c * u - s * v, 14 + s * u + c * v];
        p.poly("frame", [...P(3, -0.6), ...P(18.6, -0.6), ...P(18.6, 5.2), ...P(5, 5.2)]); p.poly("sail", [...P(6, 0.9), ...P(17.2, 0.9), ...P(17.2, 4), ...P(6, 4)]);
        for (const u of [9.6, 13.6]) p.line("frame", 1, [...P(u, 0), ...P(u, 5)]); p.line("frame", 1.6, [22, 14, ...P(18, 0)]); }
      p.ell("roof", 22, 14, 2.4); p.ell("sun", 22, 14, 1);
      p.blob("field", [-2, 35, 12, 33.6, 32, 34.6, 46, 33, 46, 47, -2, 47]);
      p.on(["field"], () => p.rect("stalk", -1, 39.4, 46, 1.4)); p.rect("stalk", -1, 43.6, 46, 2);
      for (let k = 0; k < 11; k++) { p.ell(k % 2 ? "tulip" : "sun", 2 + k * 4, 38, 1.4, 1.6); p.ell(k % 2 ? "purple" : "tulip", 2 + k * 4, 42.4, 1.6, 1.8); }
    },
  },
  {
    name: "Elephant", w: 48, h: 42,
    palette: { sky: "#ffd79c", sun: "#ff8a4a", grass: "#c7b04a", tree: "#4d7a3a", trunk: "#7a4c30", skin: "#8d9cc0", dark: "#55618f", light: "#c3cde4", pink: "#f09ab0", tusk: "#fffdf0", eye: "#1f2233", water: "#49b8dc" },
    draw(p) {
      p.fill("sky"); p.ell("sun", 9, 10, 5.6);
      p.line("trunk", 1.8, [42, 30, 42, 12]); p.ell("tree", 41, 10, 7.6, 3.6); p.ell("tree", 44, 6.6, 5, 2.6);
      p.blob("grass", [-2, 32, 14, 30, 32, 31.6, 50, 30, 50, 44, -2, 44]);
      p.blob("skin", [16, 16, 24, 11, 34, 12, 41, 18, 42, 28, 38, 33, 20, 33, 14, 26]);
      p.line("dark", 5.4, [24, 30, 24, 39]); p.line("dark", 5.4, [35, 30, 35, 39]); p.line("skin", 5.4, [19, 30, 19, 39.4]); p.line("skin", 5.4, [39, 27, 39, 39.4]);
      p.on(["skin"], () => p.blob("dark", [20, 30, 30, 32, 43, 26, 44, 36, 20, 36])); p.curve("dark", 1.2, [41, 18, 44.6, 22, 44, 27]);
      for (const x of [17.4, 20.4, 37.4, 40.4]) p.ell("light", x, 40.4, 1.2, 1);
      p.ell("skin", 15, 18, 8, 8.4);
      p.curve("skin", 4.6, [10, 21, 8, 28, 5, 31, 2.6, 27]); p.curve("skin", 3, [5, 31, 2.6, 27, 3, 22]);
      p.blob("light", [18, 10, 26, 9, 29, 16, 26, 25, 19, 25, 17, 18]); p.blob("pink", [20, 12.4, 25, 11.6, 27, 16, 24.6, 22.4, 20, 22, 19, 17]);
      p.curve("tusk", 1.8, [12, 24, 9.4, 28.6, 12, 30]); p.ell("eye", 11.4, 16.6, 1.3); p.on(["skin"], () => { p.line("dark", 1, [6.6, 25.6, 9.8, 26.6]); p.line("dark", 1, [5.4, 28.6, 8, 30]); });
      p.curve("water", 1.4, [3, 21, 3, 15, 7, 14]); p.curve("water", 1.4, [3, 21, 2.6, 16, 0, 15.6]); p.ell("water", 10, 38.4, 6, 2);
    },
  },
  {
    name: "Sushi", w: 48, h: 38,
    palette: { board: "#c98a50", grain: "#8f5630", rice: "#ffffff", shade: "#cfd8e2", salmon: "#ff8450", stripe: "#ffd0b0", nori: "#22382f", prawn: "#f0524a", egg: "#ffcf3a", green: "#6fb548", roe: "#b3162c", cloth: "#3d5a9e", soy: "#4a2a28" },
    draw(p) {
      p.fill("cloth"); p.rect("grain", 1, 8, 46, 28, 3); p.rect("board", 1, 7, 46, 26, 3);
      p.on(["board"], () => { for (const y of [12, 19, 26]) p.curve("grain", 0.9, [0, y, 14, y + 1.4, 30, y - 1, 48, y + 1]); });
      for (const [x, kind] of [[12.4, 0], [35.6, 1]]) {
        p.rect("shade", x - 9, 16, 18, 6, 3); p.rect("rice", x - 9, 14.6, 18, 6, 3);
        p.blob(kind ? "prawn" : "salmon", [x - 10, 14, x - 7, 9.6, x, 8.2, x + 7, 9.6, x + 10, 14, x + 8, 17, x, 16, x - 8, 17]);
        p.on([kind ? "prawn" : "salmon"], () => { for (const d of [-6, -2, 2, 6]) p.line("stripe", 1.3, [x + d + 2, 7, x + d - 1, 18]); });
      }
      p.poly("prawn", [44, 12, 47, 8, 47, 16]);
      for (const [x, mid] of [[8, "salmon"], [20, "green"], [32, "egg"]]) { p.ell("nori", +x, 28, 5.4, 5); p.ell("rice", +x, 27.4, 4.3, 3.9); p.ell(mid as string, +x, 27.4, 2.1, 1.9); }
      p.rect("nori", 38.4, 25, 8, 8, 2); p.ell("roe", 42.4, 25.4, 4, 2.4); p.on(["roe"], () => { for (const [x, y] of [[40.6, 24.6], [43, 25.6], [45, 24.4]]) p.ell("stripe", x, y, 0.75); });
      p.line("egg", 1.5, [3, 5.6, 30, 1.2]); p.line("roe", 1.5, [3, 3, 30, 4.4]); p.ell("rice", 41, 3.6, 6, 3); p.ell("soy", 41, 3.4, 4.4, 2);
    },
  },
  {
    name: "Treasure Chest", w: 48, h: 41,
    palette: { cave: "#3b3558", rock: "#645b8a", wood: "#a8622f", plank: "#6b3a22", iron: "#8f9bb0", steel: "#dbe2ec", gold: "#ffc42e", coin: "#d98a1a", ruby: "#e8304f", jade: "#2fb87a", sapph: "#3f8ff0", pearl: "#ffffff" },
    draw(p) {
      p.fill("cave"); p.blob("rock", [-2, -2, 10, -2, 7, 8, 9, 18, -2, 24]); p.blob("rock", [50, -2, 40, -2, 43, 10, 40, 20, 50, 26]); p.blob("rock", [-2, 37, 14, 35, 34, 36, 50, 34, 50, 43, -2, 43]);
      p.blob("plank", [7, 18, 7, 8, 13, 3, 35, 3, 41, 8, 41, 18]); p.blob("wood", [9, 17, 9, 9, 14, 5, 34, 5, 39, 9, 39, 17]);
      p.on(["wood"], () => { p.rect("plank", 8, 9, 32, 1); p.rect("plank", 8, 13, 32, 1); });
      for (const x of [12, 33]) p.rect("iron", x, 3, 3, 16);
      p.blob("gold", [8, 22, 12, 16, 18, 18, 24, 12.6, 30, 17, 36, 15.6, 40, 22]);
      p.on(["gold"], () => { for (const [x, y] of [[13, 19], [18, 21], [23, 16], [27, 20], [33, 18.6], [37, 21]]) { p.ell("coin", x, y, 1.9, 1.5); } });
      p.poly("ruby", [17, 13, 20, 10.6, 23, 13, 20, 17]); p.poly("jade", [28, 12, 31, 9.8, 34, 12, 31, 16]); p.poly("sapph", [9.4, 17, 12, 14.6, 14.6, 17, 12, 20.4]); p.ell("pearl", 25.4, 14.4, 1.7); p.ell("pearl", 36.6, 16.6, 1.6);
      p.rect("plank", 6, 21.6, 36, 14, 1); p.rect("wood", 7.4, 23, 33.2, 11.4); p.on(["wood"], () => p.rect("plank", 6, 28.4, 36, 1));
      for (const x of [11, 34]) { p.rect("iron", x, 21.6, 3.4, 14); p.dots("steel", [x + 1, 24, x + 1, 32]); }
      p.rect("iron", 6, 21, 36, 1.9); p.rect("steel", 20.6, 21, 7, 8, 1.6); p.ell("cave", 24, 24.4, 1.3); p.rect("cave", 23.5, 25, 1.2, 2.6);
      for (const [x, y] of [[4, 37.6], [11, 38.6], [38, 38], [44, 37]]) { p.ell("coin", x, y + 0.6, 2.6, 1.5); p.ell("gold", x, y, 2.4, 1.3); }
      p.poly("ruby", [17, 37, 19.6, 35.6, 22, 37, 19.6, 40]); p.poly("sapph", [28, 38, 30.4, 36.4, 33, 38, 30.4, 41]);
    },
  },
  {
    name: "Peacock", w: 48, h: 45,
    palette: { fan: "#1f9a78", tip: "#7fd34f", gold: "#ffc53a", ring: "#e8743a", pupil: "#3d1a66", body: "#2f6fe0", neck: "#173f7c", light: "#8fd0ff", beak: "#ffffff", lawn: "#5f8a34", leg: "#8a5a3c", back: "#ffdcb0" },
    draw(p) {
      p.fill("back"); p.blob("lawn", [-2, 39, 14, 37.6, 34, 37.6, 50, 39, 50, 47, -2, 47]);
      const eyes: [number, number, number][] = [];
      for (const [R, n, r] of [[20, 11, 4.2], [12.6, 7, 3.8]]) for (let k = 0; k < n; k++) { const a = Math.PI * (1.06 - (1.12 * k) / (n - 1)); eyes.push([24 + Math.cos(a) * R * 1.06, 25 - Math.sin(a) * R, r]); }
      p.ell("fan", 24, 24, 20.6, 19); p.poly("fan", [5, 28, 24, 40, 43, 28]);
      for (const [x, y] of eyes) p.line("tip", 1, [24, 30, x, y]);
      for (const [x, y, r] of eyes) { p.ell("fan", x, y, r); p.ell("tip", x, y, r * 0.86); p.ell("gold", x, y, r * 0.64); p.ell("ring", x, y, r * 0.44 > 1.5 ? 1.75 : 1.4); p.ell("pupil", x, y, 1); }
      p.line("leg", 1.5, [21.6, 37, 21, 43]); p.line("leg", 1.5, [26.4, 37, 27, 43]);
      p.blob("body", [24, 16, 27, 19, 28, 25, 32, 31, 29, 38, 24, 40, 19, 38, 16, 31, 20, 25, 21, 19]);
      p.on(["body"], () => { p.blob("neck", [26, 20, 34, 28, 32, 40, 24, 42, 22, 38, 28, 34]); for (const [x, y] of [[20, 31], [23, 34], [19.6, 35], [23.4, 29]]) p.ell("light", x, y, 1); });
      p.ell("body", 24, 15, 4.2); p.ell("beak", 22.4, 14.4, 1.4); p.ell("beak", 25.8, 14.4, 1.4); p.ell("neck", 22.6, 14.6, 0.8); p.ell("neck", 25.6, 14.6, 0.8); p.poly("gold", [22.8, 16, 25.4, 16, 24, 19]);
      for (const d of [-2.6, 0, 2.6]) { p.line("neck", 0.9, [24, 11.6, 24 + d, 8]); p.ell("light", 24 + d, 7.4, 1); }
    },
  },
  {
    name: "Flying Saucer", w: 48, h: 45,
    palette: { space: "#1b1742", haze: "#43307e", star: "#ffffff", beam: "#8fdc74", core: "#e6ff8c", hull: "#8f9cc8", dark: "#4d568c", rim: "#cbd6f4", glass: "#62d4e8", alien: "#2f9a3a", light: "#ffcf3a", red: "#ff5470", field: "#1f6a5c", cow: "#ffc2b4" },
    draw(p) {
      p.fill("space"); p.blob("haze", [-2, 6, 12, 2, 24, 8, 40, 2, 50, 8, 50, 20, 34, 24, 16, 20, -2, 24]);
      for (const [x, y] of [[3, 3], [9, 26], [43, 25], [44, 4], [13, 6], [35, 3], [4, 16]]) p.ell("star", x + 0.5, y + 0.5, 1);
      p.poly("beam", [17, 22, 31, 22, 40, 41, 8, 41]); p.poly("core", [21, 22, 27, 22, 31, 41, 17, 41]);
      p.blob("field", [-2, 38, 12, 36.6, 24, 39, 36, 36.6, 50, 38, 50, 47, -2, 47]); p.ell("beam", 24, 41.4, 16, 2.8); p.ell("core", 24, 41.2, 8, 1.6);
      p.ell("glass", 24, 12, 9, 9); p.on(["glass"], () => { p.ell("alien", 24, 13, 4.6, 5.4); p.ell("star", 18.6, 7.4, 1.4, 2, 30); });
      p.ell("space", 22, 12.4, 1.4, 1.9, -20); p.ell("space", 26, 12.4, 1.4, 1.9, 20); p.line("alien", 1, [22.6, 8, 21, 5]); p.line("alien", 1, [25.4, 8, 27, 5]); p.ell("red", 21, 5, 0.9); p.ell("red", 27, 5, 0.9);
      p.ell("dark", 24, 19.6, 21, 5.4); p.ell("hull", 24, 18.4, 21, 4.8); p.ell("rim", 24, 16.6, 14, 2.6); p.ell("dark", 24, 23.4, 8, 2);
      for (const [x, c] of [[6, "light"], [12.4, "red"], [20, "light"], [28, "red"], [35.6, "light"], [42, "red"]]) p.ell(c as string, +x, 20 + (1 - ((+x - 24) / 20) ** 2) * 1.2, 1.4);
      p.ell("cow", 24, 31.6, 5, 2.9, -12); p.ell("cow", 18.4, 31.6, 2, 1.8); p.on(["cow"], () => { p.ell("space", 25, 30.6, 1.6, 1.2); p.ell("space", 28, 32, 1.2); }); for (const x of [21.4, 23.6, 26, 28]) p.line("cow", 1.1, [x, 33, x + 0.6, 36.4]); p.dots("space", [17, 31]);
      for (const x of [3, 44]) { p.rect("space", x - 0.6, 36, 1.4, 4); p.ell("field", x, 33, 3, 4); }
    },
  },
  {
    name: "Pirate Ship", w: 48, h: 45,
    palette: { dusk: "#ef8a5c", glow: "#ffc274", sun: "#ffef86", cloud: "#d9728a", hull: "#7a4426", plank: "#4a2620", trim: "#e2a413", sail: "#fffaf0", shade: "#bfae9a", flag: "#22222e", red: "#c92f3c", sea: "#2a7f9e", deep: "#164b6c", foam: "#9fe6dc" },
    draw(p) {
      p.fill("dusk"); p.blob("glow", [-2, 22, 14, 17, 32, 20, 50, 15, 50, 36, -2, 36]); p.ell("sun", 40, 24, 5.4);
      p.blob("cloud", [-2, 5, 8, 2.6, 13, 5.6, 7, 8.6, -2, 8.6]); p.blob("cloud", [36, 8, 43, 5, 50, 7, 50, 11, 38, 11]);
      p.line("plank", 1.7, [15, 6, 15, 32]); p.line("plank", 1.7, [28, 3, 28, 32]); p.line("plank", 1.5, [40, 28, 47, 21]);
      p.blob("sail", [9, 10, 21, 10, 22.6, 15, 21, 20, 9, 20, 10.6, 15]); p.blob("sail", [21.4, 7, 35, 7, 37, 13, 35, 19, 21.4, 19, 23.4, 13]); p.blob("sail", [22.6, 21, 34.6, 21, 36.4, 24.6, 34.6, 28, 22.6, 28, 24, 24.6]);
      p.on(["sail"], () => { p.rect("shade", 5, 18, 40, 2.4); p.rect("shade", 22, 26.4, 16, 3); p.rect("red", 12, 8, 2.4, 10); p.rect("red", 17, 8, 2.4, 10); });
      p.ell("flag", 29.6, 12, 3, 2.7); p.rect("flag", 28, 13.4, 3.2, 2.6); p.dots("sail", [28, 12, 30, 12]); p.line("flag", 0.9, [25.4, 10, 34, 17]); p.line("flag", 0.9, [34, 10, 25.4, 17]);
      p.poly("flag", [28.4, 0.6, 36, 1, 34.4, 3, 36, 5, 28.4, 5]); p.poly("red", [15.4, 3.6, 21, 5, 15.4, 7]);
      p.blob("hull", [4, 26, 9, 27, 12, 30.4, 33, 30.4, 37, 27, 44, 26, 42, 34, 37, 41, 12, 41, 6, 35]);
      p.on(["hull"], () => { p.curve("trim", 1.5, [3, 28.6, 11, 32.6, 34, 32.6, 45, 28.4]); p.rect("plank", 0, 38, 48, 4); p.curve("plank", 1, [5, 36, 24, 36.4, 42, 35]); });
      for (const x of [14, 20, 26, 32]) { p.rect("trim", x - 1.6, 33.8, 3.4, 2.6); p.rect("flag", x - 0.8, 34.2, 1.8, 1.8); }
      p.rect("trim", 5, 25, 2.6, 3);
      p.blob("sea", [-2, 38, 6, 36.6, 14, 39, 24, 37.6, 34, 39, 42, 36.8, 50, 38, 50, 47, -2, 47]); p.blob("deep", [-2, 42.4, 12, 41.2, 26, 43, 40, 41.2, 50, 42.6, 50, 47, -2, 47]);
      for (const [x, y] of [[3, 39.6], [15, 41], [27, 40], [39, 39.6], [8, 44], [33, 44]]) p.line("foam", 1.1, [x, y, x + 4, y]);
    },
  },
  {
    name: "Pagoda", w: 48, h: 45,
    palette: { sky: "#ffbcae", moon: "#fff0a0", peak: "#9d8fc4", snow: "#ffffff", roof: "#c23a3a", eave: "#7a1f35", wall: "#ead29a", beam: "#8a4a30", lamp: "#ffb42e", blossom: "#ff86a8", bark: "#4d2f30", stone: "#6c7c84", moss: "#5d9a5a", pond: "#4fa8c4" },
    draw(p) {
      p.fill("sky"); p.ell("moon", 9, 9, 5.4);
      p.poly("peak", [20, 36, 40, 10, 60, 36]); p.poly("snow", [35, 16.6, 40, 10, 45.6, 17, 42.6, 19, 40, 16.6, 37.6, 19.4]); p.poly("peak", [-8, 36, 6, 21, 20, 36]);
      p.blob("moss", [-2, 36, 14, 34.6, 34, 34.6, 50, 36, 50, 47, -2, 47]);
      p.line("lamp", 1.4, [24, 1, 24, 6]);
      for (const [y, w] of [[26, 15], [16.6, 11.6], [8, 8]]) {
        const b = w * 0.62;
        p.rect("wall", 24 - b, y + 2, b * 2, 8); for (const d of [-1, -0.34, 0.34, 1]) p.rect("beam", 24 + d * (b - 0.7) - 0.7, y + 2, 1.4, 8); p.rect("beam", 24 - b, y + 5.6, b * 2, 1);
        p.poly("eave", [24 - w - 2.6, y + 1, 24 - w, y + 3.4, 24 + w, y + 3.4, 24 + w + 2.6, y + 1, 24 + w - 2, y]);
        p.blob("roof", [24 - w - 2.6, y, 24 - w * 0.66, y - 1.6, 24 - w * 0.36, y - 5, 24 + w * 0.36, y - 5, 24 + w * 0.66, y - 1.6, 24 + w + 2.6, y, 24 + w * 0.6, y + 2.2, 24 - w * 0.6, y + 2.2]);
        p.ell("lamp", 24 - w, y + 4.6, 1.1, 1.3); p.ell("lamp", 24 + w, y + 4.6, 1.1, 1.3);
      }
      p.rect("eave", 21.4, 30, 5.2, 6.4, 1); p.rect("stone", 13, 36, 22, 2.2); p.rect("stone", 10, 38.2, 28, 2);
      p.ell("pond", 24, 44, 17, 2.9); p.ell("moon", 17, 44, 1.6, 0.9);
      p.curve("bark", 2, [3, 42, 5, 33, 2, 26]); p.line("bark", 1.4, [4, 33, 9, 27]); p.curve("bark", 2, [45, 42, 43, 35, 46, 29]);
      for (const [x, y, r] of [[2, 24, 4], [8, 25.4, 3.6], [4, 28.6, 3], [46, 27, 4], [42, 30, 3], [10, 41, 1.2], [38, 42, 1.2]]) p.ell("blossom", x, y, r, r * 0.8);
      for (const [x, y] of [[1, 23], [8, 25], [45, 26], [42, 30]]) p.ell("snow", x, y, 1);
    },
  },
  {
    name: "Night Cabin", w: 48, h: 45,
    palette: { night: "#17204a", aurora: "#3fd6a0", violet: "#8a5ad0", star: "#fff3a8", ridge: "#4a6492", snow: "#eef4ff", drift: "#a8c0e4", pine: "#1d5c50", frost: "#7fc4b4", log: "#a35f34", dark: "#5c3026", window: "#ffd04a", smoke: "#8a93b0", door: "#b5343c", ice: "#62a8dc" },
    draw(p) {
      p.fill("night");
      p.curve("violet", 4.4, [-2, 12, 10, 6, 22, 11, 34, 5, 50, 9]); p.curve("aurora", 3.6, [-2, 8, 10, 2.6, 22, 7.4, 34, 1.6, 50, 5]);
      for (const [x, y] of [[4, 15], [14, 13.6], [28, 14], [43, 13], [37, 17], [20, 1], [8, 19]]) p.ell("star", x + 0.5, y + 0.5, 1);
      p.poly("ridge", [-4, 32, 8, 18, 16, 25, 28, 15, 40, 26, 46, 20, 54, 32]); p.on(["ridge"], () => { p.poly("snow", [24, 18.6, 28, 14, 33, 19.6, 30, 18.8, 28, 21, 26, 18.8]); p.poly("snow", [5, 21, 8, 17, 11.6, 21.4, 8, 22.4]); });
      p.blob("drift", [-2, 31, 14, 28.6, 34, 30, 50, 28.6, 50, 47, -2, 47]); p.blob("snow", [-2, 35, 12, 33, 28, 35.6, 50, 33, 50, 47, -2, 47]);
      for (const [x, b, h] of [[6, 37, 18], [43, 36, 20], [36.6, 33, 11]]) { p.rect("dark", x - 0.8, b - 1, 1.6, 3); for (const k of [0, 1, 2]) { const w = 5.4 - k * 1.3, y = b - k * h * 0.27; p.poly("pine", [x - w, y, x, y - h * 0.46, x + w, y]); p.on(["pine"], () => p.poly("frost", [x - w, y - 1.4, x, y - h * 0.46, x - 0.2, y - 2.6])); } }
      p.curve("smoke", 2.6, [29, 19, 31, 16, 28.6, 13, 31, 10]); p.rect("dark", 27.4, 19, 3.4, 7);
      p.rect("log", 13, 27, 20, 11); p.on(["log"], () => { for (const y of [29, 32, 35]) p.rect("dark", 12, y, 22, 1); });
      p.poly("dark", [10, 28, 23, 17, 36, 28]); p.poly("snow", [10, 26.6, 23, 15.6, 36, 26.6, 33, 26.6, 23, 18.6, 13, 26.6]); p.ell("window", 23, 24.6, 1.8);
      p.rect("dark", 14.4, 29.4, 5.6, 5.4); p.rect("window", 15.2, 30.2, 4, 3.8); p.rect("dark", 16.8, 30, 1, 4); p.rect("door", 22.6, 30, 4.6, 8, 1); p.rect("window", 29, 30.2, 3, 3.8);
      p.blob("window", [22.6, 38, 27.4, 38, 30, 41.6, 22, 41.6]); p.ell("ice", 12, 42, 9, 2.2); p.ell("star", 9, 41.6, 1.6, 0.7);
    },
  },
  {
    name: "Dragon", w: 48, h: 45,
    palette: { sky: "#5b3a78", ember: "#d9575a", cloud: "#8f6ab0", scale: "#2fae72", dark: "#126050", belly: "#f7dd8a", wing: "#ff9a3d", rib: "#a8451f", horn: "#fff4dc", eye: "#ffe83a", black: "#1d1830", fire: "#ff4a26", flame: "#ffc02e", gold: "#b5740f", rock: "#3c3552" },
    draw(p) {
      p.fill("sky"); p.blob("ember", [-2, 28, 12, 23, 30, 28, 50, 22, 50, 40, -2, 40]); p.blob("cloud", [26, 4, 36, 1.4, 48, 4, 44, 7.4, 30, 7.4]); p.blob("cloud", [-2, 18, 4, 15.6, 9, 18, 4, 21, -2, 21]);
      p.blob("rock", [-2, 40, 10, 37, 24, 38.6, 38, 36.6, 50, 39, 50, 47, -2, 47]);
      p.poly("rib", [24, 24, 27, 8, 36, 10.4, 47, 8, 46, 17, 47, 26, 40, 24.6, 34, 30]); p.poly("wing", [26, 23, 28.6, 10, 36, 12.4, 45, 10, 44.2, 17, 45, 23.6, 39.4, 22.4, 33.4, 27.6]);
      p.on(["wing"], () => { p.line("rib", 1.2, [26, 24, 36, 11]); p.line("rib", 1.2, [26, 24, 45, 17]); p.line("rib", 1.2, [26, 24, 40, 24]); });
      p.curve("dark", 5, [31, 34, 39, 37, 44, 33, 41, 29]); p.poly("fire", [38.6, 31, 41, 24.6, 44.6, 29.6]);
      p.blob("scale", [15, 18, 20, 15, 24, 20, 31, 24, 35, 31, 32, 38, 22, 40, 16, 36, 15, 28, 17, 23]);
      p.on(["scale"], () => { p.blob("dark", [26, 20, 38, 28, 36, 42, 24, 42, 30, 35]); p.blob("belly", [12, 22, 18.6, 22, 20, 30, 24, 40, 14, 42]); });
      p.on(["belly"], () => { for (const y of [25, 28.4, 31.8, 35.2, 38]) p.line("gold", 1, [12, y, 24, y + 0.8]); });
      p.blob("scale", [4, 13, 10, 9, 16, 7, 21, 9, 23, 15, 19, 20, 12, 19, 5, 18]); p.on(["scale"], () => p.blob("dark", [3, 16.6, 12, 17, 20, 16, 22, 22, 4, 22]));
      p.poly("horn", [17, 9, 22, 2, 20.6, 10]); p.poly("horn", [13, 8.6, 15.6, 2, 16.8, 8.6]); p.ell("eye", 13.4, 11.8, 1.9, 1.6); p.rect("black", 13, 11, 1.1, 2); p.ell("black", 6, 13, 0.9);
      p.poly("fire", [4.6, 16, 2, 22, -1, 22, -1, 33, 6, 30, 8, 24]); p.poly("flame", [4.6, 18, 3, 23.6, 0, 26, 0, 30, 4.6, 27, 6, 23]); p.dots("horn", [7, 17, 10, 18]);
      for (const [x, y] of [[22.4, 11.6], [24, 16], [27, 19.8], [31.6, 22.6]]) p.poly("wing", [x - 1.6, y - 1, x + 3.4, y - 2.2, x + 1.4, y + 2.8]);
      p.ell("scale", 20, 37, 4, 3.4); p.ell("dark", 31, 38, 4.4, 3); for (const x of [16.6, 19, 21.4]) p.ell("horn", x, 40, 0.9);
      for (const [x, y] of [[4, 42], [10, 43], [17, 43.4], [27, 43], [34, 42.4], [41, 42.6]]) { p.ell("gold", x, y + 0.5, 3, 1.6); p.ell("flame", x - 0.3, y, 2.2, 1); }
    },
  },
];
