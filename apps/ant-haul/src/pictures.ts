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
      p.blob("sea", [-1, 20, 5, 19, 11, 20.4, 22, 19, 33, 20.4, 39, 19, 45, 20, 45, 29, -1, 29]);
      p.blob("sand", [-1, 27, 10, 25, 22, 26.4, 34, 25, 45, 27, 45, 38, -1, 38]);
      p.on(["sand"], () => p.blob("dune", [-1, 33, 12, 31.6, 26, 33.4, 45, 31.6, 45, 38, -1, 38]));
     
      for (const s of [-1, 1]) {
        const x = (v: number) => 22 + s * v;
        p.curve("deep", 1.9, [x(9), 22, x(15), 23, x(17), 30]); p.curve("deep", 1.9, [x(8), 25, x(12), 27, x(13), 32]); p.curve("deep", 1.9, [x(6), 26, x(8), 29, x(8), 33]);
        p.curve("crab", 2.6, [x(10), 18, x(16), 17, x(16), 12]);
        p.ell("crab", x(16), 9.6, 4.8, 4); p.blob("crab", [x(20.8), 10, x(21.4), 5, x(18), 0.4, x(17.6), 4, x(16.4), 8]); p.blob("crab", [x(11.2), 10, x(10.8), 6, x(13), 1.6, x(14.2), 5, x(15.6), 8]);
        p.on(["crab"], () => p.curve("deep", 1.6, [x(11.6), 11, x(14), 13.2, x(18), 13.2, x(20.6), 11]));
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
    palette: { bun: "#eaa04a", crust: "#b4652a", shine: "#ffedc4", lettuce: "#6cc04a", frill: "#2f8a3f", tomato: "#e8392f", cheese: "#ffc91f", patty: "#5d3222", char: "#33201c" },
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
      for (const [x, y] of [[20, 4.6], [27, 5.6], [33, 9], [24, 9.6], [16, 10.4], [9, 11], [30, 12]]) p.ell("shine", x, y, 1.3, 0.9, 20);
    },
  },
  {
    name: "Frog", w: 44, h: 38,
    palette: { frog: "#63c04a", dark: "#2c7f3c", belly: "#e4f2a0", eye: "#1f2433", gold: "#ffc83a", pad: "#1f9c86", water: "#4b8fdc", tongue: "#f0567a", lily: "#ffd3e6" },
    draw(p) {
      p.blob("water", [0, 30, 10, 27, 34, 27, 44, 30, 44, 38, 0, 38]);
      p.ell("dark", 22, 32.4, 20, 5); p.ell("pad", 22, 31.4, 20, 4.8);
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
    palette: { deep: "#14406e", sea: "#2676a8", glow: "#6fc6d8", body: "#b55be0", dark: "#6b2f9e", white: "#ffffff", eye: "#1a1830", coral: "#ff9ab8", sand: "#f0cf8c" },
    draw(p) {
      p.fill("sea");
      p.blob("glow", [-2, -2, 48, -2, 48, 3, 34, 6, 20, 3, 8, 7, -2, 4]); p.blob("deep", [-2, 22, 8, 26, 12, 44, -2, 44]); p.blob("deep", [48, 18, 38, 26, 34, 44, 48, 44]);
      p.blob("sand", [-2, 39, 12, 37.6, 26, 39.4, 48, 37.6, 48, 44, -2, 44]);
      const arms = [[17, 24, 8, 26, 4, 20, 7, 16], [16, 26, 8, 32, 3, 30, 3, 26], [18, 27, 14, 35, 7, 37, 5, 35], [21, 28, 20, 36, 16, 40, 13, 39], [25, 28, 26, 36, 30, 40, 33, 39], [28, 27, 32, 35, 39, 37, 41, 35], [30, 26, 38, 32, 43, 30, 43, 26], [29, 24, 38, 26, 42, 20, 39, 16]];
      for (const a of arms) p.curve("dark", 4.6, a);
      for (const a of arms) p.curve("body", 2.9, a.map((v, i) => (i % 2 ? v - 0.6 : v)));
      for (const [x, y] of [[9, 26.4], [5, 22], [8.4, 31.4], [13.4, 34.6], [19.6, 35], [26.4, 35], [32.6, 34.6], [37.6, 31.4], [37, 26.4], [41, 22]]) p.ell("coral", x, y, 1);
      p.blob("body", [12, 16, 14, 7, 23, 3, 32, 7, 34, 16, 31, 25, 23, 29, 15, 25]);
      p.on(["body"], () => p.blob("dark", [30, 4, 38, 14, 33, 28, 23, 31, 18, 28, 27, 24, 31, 15])); p.ell("coral", 17.6, 8.6, 2.4, 1.4, -40);
      for (const x of [18.4, 27.6]) { p.ell("white", x, 16.6, 3.2, 3.6); p.ell("eye", x + (x < 23 ? 0.7 : -0.7), 17.2, 1.7, 2.1); }
      p.curve("eye", 1.2, [20.4, 22.6, 23, 24, 25.6, 22.6]);
      for (const [x, s] of [[3, 1], [42, -1]]) { p.line("coral", 1.8, [x, 41, x, 34]); p.line("coral", 1.6, [x, 38, x + 3 * s, 35]); }
    },
  },
  {
    name: "Bee", w: 46, h: 40,
    palette: { sky: "#bfe8f7", wing: "#ffffff", vein: "#8fb4d8", yellow: "#ffcb2e", amber: "#e08a1e", black: "#2a2530", pink: "#f46a9a", rose: "#b52c66", dark: "#2c7848" },
    draw(p) {
      p.fill("sky");
      p.ell("vein", 17, 9, 5.4, 9, -24); p.ell("wing", 17, 9, 4.3, 7.8, -24); p.ell("vein", 26, 8, 5.6, 8.6, 16); p.ell("wing", 26, 8, 4.5, 7.4, 16);
      p.on(["wing"], () => { p.line("vein", 1, [19, 16, 15, 3]); p.line("vein", 1, [24, 15, 28, 2]); });
      p.poly("black", [4, 21, 9, 18, 9, 24]);
      p.ell("yellow", 20, 21, 13.4, 8.6);
      p.on(["yellow"], () => { p.blob("amber", [6, 24, 20, 26, 34, 22, 34, 32, 6, 32]); });
      p.on(["yellow", "amber"], () => { for (const x of [10, 17, 24]) p.curve("black", 3, [x, 10, x + 1.6, 21, x, 32]); });
      p.ell("yellow", 34, 18.6, 6.6, 6.4); p.on(["yellow"], () => p.blob("amber", [30, 24, 36, 23.4, 41, 20, 42, 27, 30, 27]));
      p.ell("black", 35.5, 17.5, 2.1, 2.7); p.rect("wing", 35, 15, 2, 2); p.rect("rose", 32, 21, 2, 1); p.dots("black", [35, 21, 36, 22, 37, 22, 38, 21]);
      p.curve("black", 1.2, [33, 13, 34, 8, 37.4, 7]); p.curve("black", 1.2, [36.6, 13, 39, 9.4, 42, 10]); p.ell("black", 38, 7, 1.3); p.ell("black", 42.4, 10, 1.3);
      p.curve("dark", 2, [38, 41, 38, 34, 37, 30]); p.curve("dark", 2, [9, 41, 9, 36]); p.blob("dark", [-2, 40, 8, 36.6, 22, 38.6, 34, 36.8, 48, 39, 48, 42, -2, 42]);
      for (const [x, y, r] of [[38, 31, 3.1], [9, 34, 2.7]]) { for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; p.ell("pink", x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.72); } p.ell("rose", x, y, r * 0.55); }
    },
  },
  {
    name: "Pumpkin", w: 46, h: 40,
    palette: { night: "#2c2456", cloud: "#5c4a94", orange: "#f58220", rib: "#b8480f", light: "#ffb35c", glow: "#ffe94a", mouth: "#4a1a14", stem: "#4f8a3a", ground: "#3d6b4f" },
    draw(p) {
      p.fill("night");
      p.ell("glow", 37, 8, 6); p.blob("cloud", [26, 11, 32, 8, 40, 10, 48, 8, 48, 13, 28, 13]); p.blob("cloud", [-2, 6, 6, 3, 14, 6, 10, 9, -2, 9]);
      p.blob("ground", [-2, 35, 12, 33, 34, 33, 48, 35, 48, 42, -2, 42]);
      p.curve("stem", 4, [23, 13, 22, 8, 26, 4]); p.curve("stem", 1.4, [24, 10, 31, 8, 33, 12, 30, 13]);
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
    palette: { white: "#ffffff", grey: "#acb9e0", black: "#2b2d3a", nose: "#ff9fb0", bamboo: "#8fd05a", joint: "#3f8c40", sky: "#ffe3a8", hill: "#62bfae", deep: "#2b7f7c" },
    draw(p) {
      p.fill("sky");
      p.blob("hill", [-2, 24, 8, 18, 18, 24, 30, 17, 48, 24, 48, 44, -2, 44]); p.blob("deep", [-2, 37, 14, 34.6, 32, 36, 48, 34, 48, 44, -2, 44]);
      for (const [x, y] of [[41, 0], [4, 6]]) { p.rect("bamboo", x - 1.6, y, 3.4, 42); for (let k = y + 5; k < 42; k += 8) p.rect("joint", x - 2, k, 4.2, 1.2); }
      p.blob("joint", [41, 12, 36, 10, 33, 13, 38, 14.6]); p.blob("joint", [4, 18, 9, 15, 12, 17, 8, 20]);
      p.ell("black", 13, 30, 6, 8, 24); p.ell("black", 33, 30, 6, 8, -24);
      p.ell("white", 23, 32, 10, 9); p.on(["white"], () => p.ell("grey", 23, 40, 9, 4));
      p.ell("black", 12, 6.4, 5); p.ell("black", 34, 6.4, 5); p.ell("white", 23, 15.6, 13.8, 11.8);
      p.on(["white"], () => p.blob("grey", [10, 20, 18, 26, 30, 26, 36, 19, 37, 30, 10, 30]));
      p.ell("black", 16.4, 14.8, 3.6, 4.4, 28); p.ell("black", 29.6, 14.8, 3.6, 4.4, -28); p.rect("white", 17, 13, 2, 2); p.rect("white", 27, 13, 2, 2);
      p.rect("black", 21, 18, 4, 2); p.rect("black", 22, 20, 2, 2); p.dots("black", [19, 21, 20, 22, 21, 22, 24, 22, 25, 22, 26, 21]);
      p.ell("nose", 13, 20.5, 2.2, 1.6); p.ell("nose", 33, 20.5, 2.2, 1.6);
      p.ell("black", 14, 38.6, 5.6, 4); p.ell("black", 32, 38.6, 5.6, 4);
      for (const x of [14, 32]) { p.rect("nose", x - 2, 39, 4, 2); p.dots("nose", [x - 3, 37, x - 1, 36, x, 36, x + 2, 37]); }
      p.line("bamboo", 2.4, [16, 34, 31, 28]); p.line("joint", 1.3, [22, 30.6, 23, 33]); p.ell("black", 17, 32.6, 3.2, 2.6); p.blob("joint", [30, 29, 33, 24, 36, 26]);
    },
  },
  {
    name: "Campfire", w: 46, h: 42,
    palette: { night: "#232a63", moon: "#fff08a", pine: "#1c6b55", grass: "#58a858", tent: "#4cb8d0", flap: "#256f96", flame: "#f4502a", fire: "#ffab2a", log: "#7d4a3a" },
    draw(p) {
      p.fill("night");
      for (const [x, y] of [[4, 5], [20, 4], [27, 9], [43, 12]]) p.ell("moon", x + 0.5, y + 0.5, 1);
      p.ell("moon", 37, 6.6, 4.4); p.on(["moon"], () => p.ell("night", 39.4, 5.4, 3.8));
      p.blob("pine", [-2, 27, 10, 25, 24, 27, 36, 25, 48, 27, 48, 36, -2, 36]);
      for (const [x, h] of [[2.5, 17], [22, 14], [42, 16]]) for (const k of [0, 1, 2]) p.poly("pine", [x - 5 + k, 31 - k * h * 0.27, x, 31 - h * 0.5 - k * h * 0.25, x + 5 - k, 31 - k * h * 0.27]);
      p.blob("grass", [-2, 32, 12, 30.6, 30, 31.4, 48, 30.6, 48, 44, -2, 44]);
      p.line("log", 1.3, [12, 14, 14, 10]); p.line("log", 1.3, [13, 14, 11, 10]);
      p.poly("flap", [6, 35, 12.5, 12, 25, 35]); p.poly("tent", [0, 35, 12.5, 12, 18, 35]); p.poly("night", [5, 35, 11.5, 20, 14, 35]);
      p.ell("log", 31, 38, 11.4, 3);
      p.blob("flame", [24, 36, 22.6, 30, 25.4, 25, 26, 20, 29, 23, 31.4, 13, 35, 21, 36.6, 19, 39.6, 28, 38, 36]);
      p.blob("fire", [26.4, 37, 25.6, 32, 28.4, 27.4, 31.4, 21, 34, 27, 36.6, 32, 35.4, 37]); p.blob("moon", [28.8, 37, 28.6, 34, 31, 28, 33.6, 34, 33.2, 37]);
      p.line("log", 2.6, [22, 34.6, 40, 38.6]); p.line("log", 2.6, [22, 38.6, 40, 34.6]);
      p.ell("fire", 22, 34.6, 1.1); p.ell("fire", 40, 34.6, 1.1);
      for (const x of [21, 27.6, 34.4, 41]) p.ell("flap", x, 39.6, 2.4, 1.6);
    },
  },
  {
    name: "Toucan", w: 46, h: 43,
    palette: { jungle: "#3aa066", leaf: "#93d656", deep: "#176048", black: "#262a3c", wing: "#3f7fd8", bib: "#fff6dc", beak: "#ffb81f", tip: "#ee4a2c", branch: "#8a5232" },
    draw(p) {
      p.fill("jungle");
      p.blob("leaf", [-2, 14, 2, 5, 11, 1, 10, 10, 5, 17]); p.line("jungle", 1.3, [0, 14, 8, 4]);
      p.blob("deep", [-2, 33, 1, 24, 9, 19, 9, 28, 5, 34]); p.line("jungle", 1.3, [0, 32, 7, 22]);
      p.blob("deep", [33, -2, 48, -2, 48, 7, 40, 4]); p.blob("leaf", [48, 34, 38, 32, 35, 24, 43, 24, 48, 28]); p.line("jungle", 1.3, [47, 32, 38, 26]);
      p.blob("deep", [24, 45, 30, 39, 40, 39, 44, 45]);
      p.poly("black", [12, 30, 19, 33, 14, 43, 7, 43]);
      p.line("branch", 3.4, [-1, 37.4, 20, 35.6, 47, 37]);
      p.blob("black", [13, 13, 17, 5, 24, 3, 30, 7, 31.6, 16, 31, 26, 26, 33, 18, 35, 12, 30, 11, 21]);
      p.blob("bib", [23, 14, 29.6, 14, 31, 20, 29, 26, 24, 25, 21, 19]); p.on(["bib"], () => p.rect("tip", 18, 24, 14, 4));
      p.blob("wing", [10.6, 18, 15, 17.6, 19.6, 24, 18.6, 31, 13, 37, 9, 29]); p.curve("black", 1.1, [13, 33, 16, 29, 16, 24]);
      p.blob("beak", [28, 6, 35, 3.6, 42, 7, 45.4, 13, 43.6, 20, 40, 15.6, 35, 15, 28, 15]);
      p.on(["beak"], () => { p.blob("tip", [26, 11.6, 35, 11, 41, 14, 44, 22, 26, 20]); p.blob("black", [41.6, 11, 48, 9, 48, 22, 40, 22, 41, 16]); });
      p.ell("wing", 24, 10, 3.3); p.ell("black", 24, 10, 2); p.dots("bib", [23, 8]);
      p.rect("beak", 18, 34, 2, 4); p.rect("beak", 23, 33, 2, 4);
    },
  },
  {
    name: "Guitar", w: 44, h: 45,
    palette: { wall: "#a9dfd2", rug: "#4a62b8", wood: "#ee8f34", light: "#ffc15e", shade: "#bf5a22", edge: "#7a3320", dark: "#2b1a2c", cream: "#fff6dc", note: "#d13f7f" },
    draw(p) {
      p.fill("wall");
      p.rect("rug", -1, 38, 46, 8); p.rect("cream", -1, 40, 46, 1); p.rect("cream", -1, 43, 46, 1);
      const body = (c: string, d: number, x: number) => { p.ell(c, x, 33, 12.5 - d, 9.6 - d); p.ell(c, x, 21.6, 9.6 - d, 7 - d); p.rect(c, x - 9 + d, 21, 18 - d * 2, 9); };
      body("edge", 0, 22); body("shade", 1.2, 22);
      p.on(["shade"], () => { body("wood", 1.2, 20); });
      p.on(["wood"], () => { p.curve("light", 2, [12.4, 34, 13, 30, 16, 27.6]); p.curve("light", 2, [15, 22.6, 15.6, 19.4, 17.6, 17.6]); });
      p.ell("light", 22, 26, 5); p.ell("dark", 22, 26, 4);
      p.rect("dark", 19, 5, 6, 18); for (const y of [9, 12, 15, 18, 21]) p.rect("light", 19, y, 6, 1);
      p.poly("edge", [17, 0, 27, 0, 26, 8, 18, 8]);
      for (const y of [1, 5]) { p.rect("cream", 15, y, 2, 2); p.rect("cream", 27, y, 2, 2); }
      p.rect("edge", 16, 35, 12, 3, 1);
      for (const x of [20, 23]) p.rect("cream", x, 3, 1, 34);
      // A pair of notes on one side, a single one on the other
      p.ell("note", 4.6, 15, 2.4, 1.9); p.ell("note", 10.6, 13, 2.4, 1.9); p.line("note", 1, [6.5, 15, 6.5, 6.5]); p.line("note", 1, [12.5, 13, 12.5, 4.5]); p.poly("note", [6, 6, 13, 4, 13, 6.6, 6, 8.6]);
      p.ell("note", 34.6, 17, 2.6, 2); p.rect("note", 36, 7, 1, 10); p.poly("note", [36, 7, 41, 10, 41, 13, 36, 10]);
    },
  },
  {
    name: "Submarine", w: 48, h: 40,
    palette: { sea: "#1f6fa5", light: "#49a6cf", deep: "#113c66", sub: "#ffc52e", shade: "#d9861c", red: "#e4473c", glass: "#8ee8e2", rim: "#6f5a4a", weed: "#2fa06a" },
    draw(p) {
      p.fill("sea"); p.blob("light", [-2, -2, 50, -2, 50, 5, 36, 8, 22, 5, 8, 9, -2, 6]); p.blob("deep", [-2, 34, 12, 31.6, 24, 34, 38, 31, 50, 34, 50, 42, -2, 42]);
      p.poly("red", [39, 15, 46, 12, 46, 29, 39, 26]); p.rect("rim", 43, 18.4, 4.6, 4, 1);
      p.rect("red", 20, 8, 10, 8, 2); p.line("rim", 1.8, [26, 8, 26, 3, 21.6, 3]); p.rect("glass", 20, 2, 2, 2.4);
      p.ell("sub", 23, 21, 18.6, 9.8);
      p.on(["sub"], () => { p.blob("shade", [2, 24, 14, 26.4, 30, 26, 44, 21, 44, 34, 2, 34]); p.rect("red", 33.6, 8, 2.2, 28); });
      for (const x of [11, 20, 29]) { p.ell("rim", x, 20, 3.7); p.ell("glass", x, 20, 2.6); }
      p.ell("glass", 6, 8, 1.4); p.ell("glass", 9.4, 4, 1.1); p.ell("glass", 44, 8, 1.3);
      for (const [x, y] of [[37, 6], [8, 35], [33, 35.6]]) { p.ell("red", x, y, 2.8, 1.7); p.poly("red", [x + 2, y, x + 4.8, y - 2, x + 4.8, y + 2]); p.dots("deep", [x - 2, y - 1]); }
      for (const [x, d] of [[2.4, 1], [18, -1], [22, 1], [45, -1]]) p.curve("weed", 2, [x, 42, x + d, 37, x - d, 34, x + d, 30.6]);
    },
  },
  {
    name: "Steam Train", w: 48, h: 40,
    palette: { sky: "#aee0f5", smoke: "#ffffff", steel: "#8593b3", red: "#e0392f", dark: "#8a1c2a", black: "#2a2c38", gold: "#f9bd35", grass: "#74c05a", hill: "#3f9474" },
    draw(p) {
      p.fill("sky"); p.blob("hill", [-2, 24, 10, 17, 24, 23, 36, 16, 50, 22, 50, 36, -2, 36]); p.blob("grass", [-2, 31, 50, 31, 50, 42, -2, 42]);
      const puffs = [[13, 6, 2.8], [19, 4.8, 4], [27, 4.4, 4.6], [36, 4.8, 4.2], [43, 4, 3]];
      for (const [x, y, r] of puffs) p.ell("steel", x, y + 1, r);
      for (const [x, y, r] of puffs) p.ell("smoke", x - 0.3, y - 0.2, r * 0.92);
      p.poly("black", [8, 10, 17, 10, 14.6, 14, 14.6, 18, 10.4, 18, 10.4, 14]); p.rect("gold", 8, 9, 9, 2);
      p.rect("red", 5, 17, 24, 11, 3); p.on(["red"], () => p.rect("dark", 0, 24, 40, 6)); p.rect("gold", 11, 17, 2, 11); p.rect("gold", 23, 17, 2, 11);
      p.blob("gold", [15, 17.4, 15.4, 14, 18, 12.6, 20.6, 14, 21, 17.4]); p.rect("smoke", 7, 19, 3, 1); p.rect("smoke", 14, 19, 8, 1);
      p.rect("dark", 28, 11, 14, 17, 1); p.rect("red", 28, 11, 12, 17);
      p.rect("black", 30, 13, 9, 7); p.rect("sky", 31, 14, 7, 5); p.line("smoke", 1.4, [32, 18.6, 35.6, 14.4]); p.rect("gold", 28, 22, 14, 1);
      p.rect("black", 26, 9, 18, 3, 1);
      p.rect("black", 3, 27, 41, 3); p.poly("gold", [0, 35, 4, 28, 7, 28, 7, 35]); p.ell("gold", 4.4, 21, 2.4); p.ell("smoke", 3.4, 21, 1.3);
      p.rect("steel", 0, 35, 48, 1); for (let x = 1; x < 48; x += 5) p.rect("dark", x, 36, 3, 2);
      for (const [x, r] of [[12, 3.5], [21, 3.5], [35, 5]]) { p.ell("black", x, 35 - r, r); p.ell("steel", x, 35 - r, r - 1.1); }
      p.line("gold", 1.2, [12, 31.5, 35, 31.5]); p.rect("gold", 34, 29, 2, 3);
    },
  },
  {
    name: "Dinosaur", w: 48, h: 42,
    palette: { sky: "#a6dcf2", peak: "#a8637e", spike: "#ff8a35", ground: "#a9c94f", dino: "#35a89c", dark: "#176070", belly: "#f6ec9a", eye: "#20233a", white: "#ffffff" },
    draw(p) {
      p.fill("sky");
      p.poly("peak", [27, 34, 38, 13, 43, 13, 54, 34]);
      p.on(["peak"], () => p.poly("spike", [34, 10, 48, 10, 46, 17, 43, 15.4, 41, 19, 39, 15.4, 36, 17]));
      p.ell("white", 32, 5.6, 4.6, 1.7); p.ell("white", 33, 4, 2.6, 1.8);
      p.blob("ground", [-2, 32, 12, 30.6, 30, 31.6, 50, 30, 50, 44, -2, 44]);
      // Back plates, then the far leg, tail, body and head
      for (const [x, y, a] of [[20, 8, 50], [24, 12, 50], [28.4, 18, 48], [33.6, 23.4, 30], [39.4, 25, 0]]) {
        const r = (a * Math.PI) / 180, s = Math.sin(r), c = Math.cos(r);
        p.poly("spike", [x - c * 3, y - s * 3, x + s * 4.6, y - c * 4.6, x + c * 3, y + s * 3, x - s * 3, y + c * 3]);
      }
      p.line("dark", 5, [28, 31, 29, 38]); p.rect("dark", 24, 37, 8, 3, 1);
      p.blob("dino", [17, 10, 23, 11, 28, 19, 34, 25.4, 40, 26, 46.6, 20, 46.4, 27, 41, 32.6, 33, 34.4, 26, 36, 17, 35, 12, 28, 13, 20]);
      p.on(["dino"], () => { p.blob("dark", [47, 21, 42, 28, 35, 30, 29, 30, 25, 36, 34, 38, 50, 34]); p.blob("belly", [10, 18, 16, 18.6, 19, 24, 19, 31, 16, 37, 8, 32]); });
      p.blob("dino", [2.4, 11, 5, 5, 12, 2.6, 19, 4.4, 22, 11, 19, 17.6, 11, 18.6, 4, 16.6]);
      p.ell("dino", 21.6, 31.6, 5, 5.4); p.line("dino", 5, [20.6, 33, 19, 38]); p.rect("dino", 13, 37, 9, 3, 1);
      p.curve("dark", 1, [17.6, 34, 19, 36, 22, 36.6, 25, 35]);
      p.curve("dark", 1.9, [19, 22, 15, 24.4, 11, 23]);
      p.ell("white", 12.4, 8.6, 2.8); p.rect("eye", 10, 7, 3, 4); p.dots("white", [10, 7]);
      p.curve("eye", 1.1, [3.6, 13, 8, 14.6, 13, 14.6, 16.6, 12.4]); p.dots("white", [6, 15, 9, 15, 12, 15]); p.dots("dark", [4, 9]);
      for (const x of [3.5, 43.5]) for (const a of [-3.6, 0, 3.6]) p.curve("dark", 1.6, [x, 41.6, x + a * 0.4, 37, x + a, 34.6]);
    },
  },
  {
    name: "Windmill", w: 44, h: 45,
    palette: { sky: "#9fd9f4", tower: "#fc9450", shade: "#a3603c", roof: "#dc2f4a", sail: "#ffffff", frame: "#5a3528", field: "#7cc653", sun: "#ffd040", stalk: "#2c8050" },
    draw(p) {
      p.fill("sky"); p.ell("sun", 5, 6, 4);
      for (const [x, y] of [[38, 24], [5, 25]]) { p.ell("sail", x, y, 5, 1.9); p.ell("sail", x + 1, y - 1.6, 2.8, 2); }
      p.poly("tower", [16, 15, 28, 15, 32, 37, 12, 37]); p.on(["tower"], () => p.poly("shade", [24.6, 14, 30, 14, 34, 38, 27, 38]));
      p.blob("roof", [14, 17, 16, 10, 22, 6.4, 28, 10, 30, 17, 22, 18]);
      p.rect("frame", 18, 27, 8, 11, 3); p.rect("roof", 19, 28, 6, 10, 2.4); p.dots("sun", [23, 32]);
      for (const a of [45, 135, 225, 315]) {
        const r = (a * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r), P = (u: number, v: number) => [22 + c * u - s * v, 15 + s * u + c * v];
        p.poly("frame", [...P(0, -1), ...P(18.4, -1), ...P(18.4, 5.6), ...P(5, 5.6), ...P(5, 1), ...P(0, 1)]);
        p.poly("sail", [...P(6.2, 0.7), ...P(11.4, 0.7), ...P(11.4, 4.4), ...P(6.2, 4.4)]); p.poly("sail", [...P(12.8, 0.7), ...P(17.2, 0.7), ...P(17.2, 4.4), ...P(12.8, 4.4)]);
      }
      p.ell("frame", 22, 15, 2.6); p.rect("sun", 21, 14, 2, 2);
      p.blob("field", [-2, 36, 12, 34.6, 32, 35.4, 46, 34.4, 46, 47, -2, 47]);
      p.poly("tower", [19, 34, 25, 34, 25, 36, 19, 36]); p.rect("roof", 19, 34, 6, 2); p.rect("frame", 18, 34, 1, 2); p.rect("frame", 25, 34, 1, 2);
      p.rect("stalk", -1, 42, 46, 4);
      for (let k = 0; k < 9; k++) { const x = k * 5, c = k % 2 ? "sun" : "roof"; p.rect("stalk", x + 1, 40, 2, 3); p.rect(c, x, 38, 4, 3); p.dots("field", [x + 1, 38, x + 2, 38]); p.dots(c, [x, 37, x + 3, 37]); }
    },
  },
  {
    name: "Elephant", w: 48, h: 42,
    palette: { sky: "#ffe0a6", sun: "#ff8a4a", grass: "#6fae4e", skin: "#8d9cc0", dark: "#55618f", light: "#c3d0ee", pink: "#f0809c", tusk: "#ffffff", eye: "#1f2233" },
    draw(p) {
      p.fill("sky"); p.ell("sun", 40, 9, 6.4);
      p.blob("grass", [-2, 33, 14, 31.4, 32, 33, 50, 31, 50, 44, -2, 44]);
      p.curve("dark", 1.4, [42, 18, 45.4, 22, 45, 27]); p.ell("eye", 45, 28, 1.3, 2);
      p.rect("dark", 23, 28, 6, 11, 1); p.rect("dark", 33, 28, 6, 11, 1);
      p.blob("skin", [16, 14, 26, 10, 36, 12, 42, 18, 43, 27, 41, 33, 28, 33.4, 16, 32]);
      p.on(["skin"], () => p.blob("dark", [14, 30, 26, 31.6, 36, 30, 41, 25, 46, 20, 46, 38, 14, 38]));
      p.rect("skin", 16, 27, 7, 14, 1); p.rect("skin", 37, 25, 6, 16, 1);
      p.on(["skin"], () => { p.rect("dark", 21, 30, 2, 9); p.rect("dark", 41, 25, 2, 14); });
      for (const x of [16, 18, 20, 37, 39, 41]) p.rect("light", x, 39, 1, 2);
      // head and trunk
      p.ell("skin", 15, 17, 9, 9.6);
      p.curve("skin", 5, [10, 20, 9, 27, 9, 34]); p.curve("skin", 4, [9, 34, 7.6, 37, 4, 37, 2.4, 33.4]);
      p.on(["skin"], () => { for (const y of [27, 30, 33]) p.rect("dark", 6, y, 3, 1); p.curve("dark", 1, [11, 28, 11, 34, 9, 38, 5, 39]); });
      p.on(["skin"], () => p.ell("light", 13, 10.4, 4, 1.8));
      p.blob("dark", [18, 9, 26, 7, 32, 12, 31, 21, 26, 28, 20, 25, 17, 17]); p.blob("light", [19, 9.4, 25.6, 8, 30.6, 12.6, 29.8, 20.4, 25.4, 26, 20.8, 23.6, 18.4, 17]);
      p.blob("pink", [21, 12, 25.4, 11, 28, 14, 27.2, 19.6, 24.8, 22.8, 22, 21, 20.8, 17]);
      p.curve("tusk", 2, [14.6, 23, 15, 27, 12.6, 29.6]);
      p.ell("eye", 11, 16, 1.9, 2.4); p.dots("tusk", [10, 14]); p.rect("pink", 13, 20, 3, 1.6);
    },
  },
  {
    name: "Sushi", w: 48, h: 38,
    palette: { cloth: "#3d5a9e", board: "#b9793f", grain: "#7d4524", rice: "#ffffff", salmon: "#ff7452", stripe: "#ffc2c2", nori: "#1f3a30", egg: "#ffcf3a", green: "#6fbf48" },
    draw(p) {
      p.fill("cloth"); p.rect("grain", 1, 10, 46, 27, 2); p.rect("board", 1, 8, 46, 27, 2);
      p.on(["board"], () => { p.rect("grain", 1, 23, 46, 1); });
      for (const [x, egg] of [[12, 0], [36, 1]]) {
        const top = egg ? "egg" : "salmon";
        p.rect("rice", x - 9, 14, 18, 8, 3);
        p.blob(top, [x - 10, 15, x - 8, 11, x, 9.4, x + 8, 11, x + 10, 15, x + 7, 16.6, x, 16, x - 7, 16.6]);
        if (egg) { p.rect("nori", x - 2.5, 9, 5, 7); }
        else p.on([top], () => { for (const d of [-7, -2, 3, 8]) p.line("stripe", 1.5, [x + d + 1.4, 9, x + d - 1.6, 17]); });
        // a sleepy little face in the rice
        p.rect("nori", x - 4, 17, 1, 2); p.rect("nori", x + 3, 17, 1, 2); p.dots("nori", [x - 1, 19, x, 19]);
        p.rect("stripe", x - 6, 19, 2, 1); p.rect("stripe", x + 4, 19, 2, 1);
      }
      for (const [x, mid] of [[9, "salmon"], [24, "green"], [39, "egg"]] as [number, string][]) { p.ell("nori", x, 29, 6, 5.4); p.ell("rice", x, 29, 4.7, 4.2); p.ell(mid, x, 29, 2.4, 2.1); }
      p.rect("egg", 3, 1, 28, 1); p.rect("egg", 3, 4, 28, 1); p.rect("salmon", 23, 1, 8, 1); p.rect("salmon", 23, 4, 8, 1);
      p.ell("rice", 40, 3.6, 6, 3); p.ell("nori", 40, 3, 4.4, 1.6);
    },
  },
  {
    name: "Treasure Chest", w: 48, h: 41,
    palette: { cave: "#3b3558", rock: "#6f67a0", wood: "#b0622c", plank: "#5f3020", gold: "#ffc933", coin: "#d9801a", ruby: "#e8304f", jade: "#2fc08a", pearl: "#ffffff" },
    draw(p) {
      p.fill("rock"); p.ell("cave", 24, 20, 23, 21); p.blob("rock", [-2, 36, 14, 34.6, 34, 34.6, 50, 36, 50, 43, -2, 43]);
      // open lid, seen from inside
      p.rect("coin", 6, 2, 36, 22, 7); p.rect("gold", 6, 1, 36, 22, 7); p.rect("wood", 8, 3, 32, 22, 5.4); p.rect("plank", 10, 5, 28, 22, 4);
      p.on(["plank"], () => { p.rect("wood", 10, 9, 28, 1); p.rect("wood", 10, 13, 28, 1); });
      // the hoard
      p.blob("gold", [7, 24, 9, 18, 15, 16, 20, 14, 24, 11.6, 28, 14, 34, 15.6, 39, 18, 41, 24]);
      p.on(["gold"], () => { for (const [x, y] of [[12, 20], [19, 20], [24, 16.4], [30, 20], [37, 20]]) { p.rect("coin", x - 2, y, 4, 1); p.dots("coin", [x - 3, y - 1, x + 2, y - 1]); } });
      p.poly("ruby", [13, 13, 15, 10.6, 19, 10.6, 21, 13, 17, 17.6]); p.dots("pearl", [15, 11, 14, 12]);
      p.poly("jade", [27, 13, 29, 10.6, 33, 10.6, 35, 13, 31, 17.6]); p.dots("pearl", [29, 11, 28, 12]);
      // front
      p.rect("plank", 5, 21, 38, 16, 1); p.rect("wood", 6, 24, 36, 11);
      p.on(["wood"], () => { p.rect("plank", 5, 27, 38, 1); p.rect("plank", 5, 31, 38, 1); });
      p.rect("gold", 5, 21, 38, 2); p.rect("coin", 5, 23, 38, 1);
      for (const x of [9, 35]) { p.rect("gold", x, 21, 3, 16); p.rect("coin", x + 3, 23, 1, 14); }
      p.rect("coin", 20, 22, 8, 9, 1.6); p.rect("gold", 20, 21, 8, 9, 1.6); p.ell("plank", 24, 24, 1.6); p.rect("plank", 23, 25, 2, 3);
      // pearls among the coins
      for (const [x, y] of [[23, 12], [10, 18], [36, 18]]) p.rect("pearl", x, y, 2, 2);
      for (const [x, y] of [[5, 38], [38, 38], [44, 37]]) { p.ell("coin", x, y + 0.6, 3, 1.6); p.ell("gold", x, y, 3, 1.2); }
      p.poly("jade", [12, 37.6, 14, 36, 17, 36, 19, 37.6, 15.5, 41]); p.poly("ruby", [26, 37.6, 28, 36, 31, 36, 33, 37.6, 29.5, 41]);
    },
  },
  {
    name: "Peacock", w: 48, h: 45,
    palette: { back: "#ffcdc4", fan: "#168a70", tip: "#7fd34f", gold: "#ffc53a", body: "#2f78ea", neck: "#1b2f78", light: "#ffffff", orange: "#f0702e", lawn: "#4a6b2c" },
    draw(p) {
      p.fill("back"); p.blob("lawn", [-2, 39.4, 14, 38, 34, 38, 50, 39.4, 50, 47, -2, 47]);
      const eyes: [number, number, number][] = [];
      for (const [R, n, r] of [[19.4, 9, 4.6], [11.6, 6, 3.7]]) for (let k = 0; k < n; k++) { const a = Math.PI * (1.07 - (1.14 * k) / (n - 1)); if (R > 12 || k < 2 || k > 3) eyes.push([Math.round(24 + Math.cos(a) * R * 1.02), Math.round(24.4 - Math.sin(a) * R), r]); }
      p.ell("fan", 24, 24, 20, 19); p.poly("fan", [4, 28, 24, 42, 44, 28]);
      for (const [x, y] of eyes) p.line("tip", 1.2, [24, 32, x, y]);
      for (const [x, y, r] of eyes) { p.ell("fan", x, y, r + 0.4); p.ell("tip", x, y, r - 0.4); p.ell("gold", x, y, r - 1.3); p.ell("neck", x, y, r > 4 ? 2.1 : 1.5); if (r > 4) p.ell("body", x, y + 0.6, 1.2, 0.8); }
      p.rect("orange", 20, 38, 2, 5); p.rect("orange", 26, 38, 2, 5); p.rect("orange", 18, 42, 4, 1); p.rect("orange", 26, 42, 4, 1);
      p.blob("body", [24, 14, 28, 18, 29, 25, 33, 32, 30, 38, 24, 40.4, 18, 38, 15, 32, 19, 25, 20, 18]);
      p.on(["body"], () => p.blob("neck", [28, 20, 34, 28, 34, 40, 24, 43, 20, 39, 27, 37, 30, 32]));
      for (const d of [-3, 0, 3]) { p.line("neck", 1.2, [24, 14, 24 + d, 10.4]); p.rect("light", 23 + d, 9, 2, 1); }
      p.ell("body", 24, 16.4, 5.6, 5);
      for (const x of [20, 25]) { p.rect("light", x, 14, 3, 3); p.rect("neck", x === 20 ? 21 : 25, 15, 2, 2); }
      p.poly("orange", [22, 17.4, 26, 17.4, 24, 21.4]);
      for (const [x, y] of [[20, 29], [24, 28], [18, 33], [22, 32], [26, 32]]) p.rect("light", x, y, 2, 1);
    },
  },
  {
    name: "Flying Saucer", w: 48, h: 45,
    palette: { space: "#1b1742", haze: "#50389a", white: "#ffffff", beam: "#7fd668", core: "#eaff86", hull: "#b4b6e4", dark: "#666a9f", glass: "#35c4dc", field: "#1f6a5c" },
    draw(p) {
      p.fill("space"); p.blob("haze", [-2, 8, 10, 4, 24, 8, 38, 4, 50, 8, 50, 25, 38, 27, 24, 24, 10, 27, -2, 25]);
      for (const [x, y] of [[4, 4], [11, 9], [43, 4], [37, 9], [4, 29], [43, 29]]) { p.rect("white", x - 1, y, 3, 1); p.rect("white", x, y - 1, 1, 3); }
      p.blob("field", [-2, 38, 12, 36.6, 24, 38, 36, 36.6, 50, 38, 50, 47, -2, 47]);
      p.poly("beam", [17, 22, 31, 22, 39, 41, 9, 41]); p.ell("beam", 24, 41, 15, 2.9);
      p.poly("core", [20.6, 22, 27.4, 22, 32, 41, 16, 41]); p.ell("core", 24, 41, 8, 1.7);
      p.ell("glass", 24, 11, 9, 9.6); 
      p.line("beam", 1, [21.5, 7, 21.5, 4]); p.line("beam", 1, [26.5, 7, 26.5, 4]); p.rect("core", 21, 3, 1, 1); p.rect("core", 26, 3, 1, 1);
      p.ell("beam", 24, 10, 4.8, 4.2); p.rect("beam", 21, 13, 6, 4); p.rect("space", 21, 9, 2, 3); p.rect("space", 25, 9, 2, 3); p.dots("white", [21, 9, 25, 9]); p.rect("space", 23, 13, 2, 1);
      p.curve("white", 1.6, [16.6, 10.6, 17.4, 7, 19, 5]);
      p.ell("dark", 24, 23.4, 9, 2.4); p.ell("dark", 24, 19.8, 21, 4.6); p.ell("hull", 24, 18.2, 21, 4); p.ell("white", 20, 16.2, 12, 1.4); 
      p.rect("dark", 15, 15, 18, 1);
      for (const x of [6, 14, 23, 32, 40]) p.rect("core", x, 19, 2, 2);
      // The cow, floating up on its back foot
      p.rect("white", 19, 29, 11, 5, 1.6); p.rect("white", 16, 27, 5, 5, 1); p.dots("white", [15, 27, 21, 27]);
      for (const x of [20, 22, 26, 28]) p.rect("white", x, 33, 1, 4);
      p.rect("space", 24, 29, 3, 2); p.rect("space", 28, 31, 2, 2); p.dots("space", [17, 28, 19, 28]); p.rect("dark", 17, 30, 3, 2); p.curve("white", 1, [30, 30, 32, 29, 32, 26]);
      for (const x of [3, 45]) { p.ell("field", x, 35, 3.4, 4); }
    },
  },
  {
    name: "Pirate Ship", w: 48, h: 45,
    palette: { sky: "#7663b8", glow: "#f795a0", gold: "#ffc53d", sail: "#fff6e4", hull: "#a35c30", dark: "#3a2030", red: "#d5303f", sea: "#2f93b8", deep: "#174f78" },
    draw(p) {
      p.fill("sky"); p.blob("glow", [-2, 28, 12, 26, 28, 28, 50, 25, 50, 42, -2, 42]); p.ell("gold", 41, 20, 5.6);
      p.blob("glow", [-2, 4, 5, 2.4, 11, 5, 6, 7.4, -2, 7.4]); p.blob("glow", [42, 9, 45, 6.6, 50, 7, 50, 11, 43, 11]);
      p.rect("dark", 12, 6, 2, 24); p.rect("dark", 28, 1, 2, 30); p.line("dark", 1.8, [39, 29, 47, 21]);
      p.blob("sail", [6, 11, 23, 11, 24, 16, 23, 22, 6, 22, 7.4, 16]); p.on(["sail"], () => { p.rect("red", 9, 8, 3, 16); p.rect("red", 15, 8, 3, 16); });
      p.blob("sail", [20, 7, 38, 7, 40, 15, 38, 24, 20, 24, 22.4, 15]); p.on(["sail"], () => { p.rect("glow", 19, 22, 22, 3); p.blob("glow", [38, 5, 42, 5, 42, 26, 35, 26, 38, 16]); });
      p.rect("dark", 19, 6, 20, 1); p.rect("dark", 5, 10, 16, 1);
      p.rect("dark", 27, 9, 5, 1); p.rect("dark", 26, 10, 7, 4); p.rect("dark", 27, 14, 5, 2); p.rect("sail", 27, 11, 2, 2); p.rect("sail", 30, 11, 2, 2);
      p.line("dark", 1.1, [24.5, 16.5, 34.5, 20.5]); p.line("dark", 1.1, [34.5, 16.5, 24.5, 20.5]);
      p.poly("red", [30, 1, 38, 1, 36, 3, 38, 5, 30, 5]); p.poly("red", [14, 6, 19, 7.6, 14, 9]);
      p.poly("hull", [3, 24, 12, 24, 13, 30, 35, 30, 45, 26, 42, 36, 38, 42, 9, 42, 5, 35]);
      p.on(["hull"], () => { p.poly("dark", [0, 37, 48, 37, 48, 44, 0, 44]); p.rect("gold", 0, 24, 12, 2); p.line("gold", 2, [12.6, 31, 35, 31, 46, 26.6]); });
      p.rect("gold", 6, 28, 4, 4); p.rect("dark", 7, 29, 2, 2);
      for (const x of [14, 20, 26, 32]) p.rect("dark", x, 33, 3, 3);
      p.blob("sea", [-2, 39, 6, 37.6, 14, 40, 24, 38.6, 34, 40, 42, 37.8, 50, 39, 50, 47, -2, 47]); p.blob("deep", [-2, 42.4, 12, 41.4, 26, 43, 40, 41.4, 50, 42.6, 50, 47, -2, 47]);
      for (const [x, y] of [[2, 39], [18, 40], [38, 39]]) p.rect("sail", x, y, 6, 1);
    },
  },
  {
    name: "Pagoda", w: 48, h: 45,
    palette: { sky: "#ffb3bd", gold: "#ffc63d", peak: "#9a8bc8", roof: "#c4343a", glow: "#f0643f", eave: "#6b1c36", wall: "#fff3dc", blossom: "#f8659a", moss: "#4f9a5c" },
    draw(p) {
      p.fill("sky"); p.ell("gold", 7, 7, 5);
      p.poly("peak", [22, 40, 41, 11, 60, 40]); p.on(["peak"], () => p.poly("wall", [35, 10, 47, 10, 47, 18, 44.6, 20, 42.6, 17, 40.4, 20, 38, 17, 35, 20]));
      p.poly("peak", [-14, 40, 4, 21, 20, 40]);
      p.blob("moss", [-2, 37, 14, 35.6, 34, 35.6, 50, 37, 50, 47, -2, 47]);
      p.rect("gold", 23, 0, 2, 4);
      for (const [y, w, b] of [[27, 15, 10], [17, 12, 7], [8, 9, 5]]) {
        p.rect("wall", 24 - b, y + 2, b * 2, 8);
        p.rect("eave", 24 - b, y + 2, 1, 8); p.rect("eave", 23 + b, y + 2, 1, 8);
        const roof = [24 - w * 0.42, y - 5, 24 + w * 0.42, y - 5, 24 + w * 0.62, y - 1.6, 24 + w, y - 0.6, 24 + w + 3, y - 2.6, 24 + w + 1.6, y + 2, 24 - w - 1.6, y + 2, 24 - w - 3, y - 2.6, 24 - w, y - 0.6, 24 - w * 0.62, y - 1.6];
        p.poly("roof", roof);
        p.on(["roof"], () => p.poly("glow", [24 - w * 0.5, y - 5, 24 - w * 0.12, y - 5, 24 - w * 0.36, y, 24 - w - 3, y, 24 - w - 4, y - 4]));
        p.rect("eave", 24 - w, y + 2, w * 2, 1);
        for (const s of [-1, 1]) p.rect("gold", 24 + s * (w - 1) - 1, y + 3, 2, 2);
      }
      // Windows, door, steps
      p.rect("eave", 21, 12, 2, 3); p.rect("eave", 25, 12, 2, 3);
      for (const x of [19, 23, 27]) p.rect("eave", x, 22, 2, 3);
      p.rect("eave", 21, 31, 6, 6); p.rect("gold", 22, 32, 4, 5); p.rect("eave", 16, 32, 3, 3); p.rect("eave", 29, 32, 3, 3);
      p.rect("peak", 12, 37, 24, 2); p.rect("peak", 9, 39, 30, 2);
      p.poly("wall", [21, 37, 27, 37, 30, 45, 18, 45]);
      for (const s of [-1, 1]) { const X = (v: number) => 24 + s * v; p.curve("eave", 2, [X(20), 42.6, X(19), 36, X(21), 30]);
        for (const [x, y, r] of [[22, 28, 4], [17.4, 31.6, 2.8], [21.6, 32, 3]]) p.ell("blossom", X(x), y, r, r * 0.85); }
      p.on(["blossom"], () => { for (const x of [2, 45]) p.rect("wall", x - 1, 26, 2, 2); for (const x of [6, 41]) p.rect("wall", x, 30, 2, 2); });
    },
  },
  {
    name: "Night Cabin", w: 48, h: 45,
    palette: { night: "#17204a", aurora: "#3fd6a0", violet: "#8458cc", snow: "#f2f6ff", drift: "#a3bce6", pine: "#1d6656", log: "#b06a35", dark: "#5c3026", window: "#ffd04a" },
    draw(p) {
      p.fill("night");
      p.curve("violet", 4.4, [-2, 12, 10, 6, 22, 11, 34, 5, 50, 9]); p.curve("aurora", 3.8, [-2, 8, 10, 2.6, 22, 7.4, 34, 1.6, 50, 5]);
      for (const [x, y] of [[4, 16], [14, 13], [38, 14]]) p.ell("window", x + 0.5, y + 0.5, 1);
      p.blob("drift", [-2, 30, 8, 25, 18, 29, 32, 28, 42, 24, 50, 28, 50, 47, -2, 47]); p.blob("snow", [-2, 36, 12, 34, 28, 36, 50, 34, 50, 47, -2, 47]);
      for (const [x, b, h] of [[6, 38, 20], [43, 38, 22]]) {
        p.rect("dark", x - 1, b - 1, 2, 4);
        for (const k of [0, 1, 2]) { const w = 6 - k * 1.2, y = b - k * h * 0.27; p.poly("pine", [x - w, y, x, y - h * 0.46, x + w, y]); p.on(["pine"], () => p.poly("snow", [x - w * 0.62, y - h * 0.17, x, y - h * 0.46, x + w * 0.62, y - h * 0.17, x + 1, y - h * 0.24, x - 1, y - h * 0.12])); }
      }
      p.curve("drift", 2.8, [31, 17, 32.4, 14, 30, 11.4, 32, 9]); p.rect("dark", 29, 18, 4, 9); p.rect("snow", 28, 17, 6, 1.4);
      p.rect("log", 13, 27, 22, 13); p.on(["log"], () => { for (const y of [30, 33, 36, 39]) p.rect("dark", 12, y, 24, 1); });
      p.poly("log", [11, 29, 24, 17, 37, 29]); p.on(["log"], () => p.rect("dark", 10, 28, 28, 1));
      p.poly("snow", [8, 29, 24, 13.6, 40, 29, 35, 29, 24, 18.6, 13, 29]); p.on(["snow"], () => { p.poly("drift", [24, 17.4, 24, 18.7, 35, 29, 37, 29]); p.poly("drift", [24, 17.4, 24, 18.7, 13, 29, 11, 29]); });
      p.ell("dark", 24, 24.4, 2.9); p.ell("window", 24, 24.4, 1.9);
      p.rect("violet", 21, 30, 6, 10, 1); p.dots("window", [25, 35]);
      for (const x of [14, 28]) { p.rect("dark", x, 30, 6, 6); p.rect("window", x + 1, 31, 4, 4); p.rect("snow", x, 36, 6, 1); }
      // light on the snow
      p.poly("window", [21, 40, 27, 40, 30, 45, 18, 45]);
      p.blob("drift", [31, 42, 40, 41, 50, 42.4, 50, 47, 31, 47]); p.blob("drift", [-2, 42, 8, 41.4, 16, 43, 14, 47, -2, 47]);
    },
  },
  {
    name: "Dragon", w: 48, h: 45,
    palette: { sky: "#6f56b8", rock: "#251d3d", scale: "#3cc07c", dark: "#136a58", belly: "#fff0c0", wing: "#f5853a", rib: "#9a3420", fire: "#f0384a", gold: "#ffc82e" },
    draw(p) {
      p.fill("sky");
      p.poly("rock", [-2, 45, -2, 31, 5, 27, 11, 34, 18, 30, 30, 36, 40, 29, 50, 34, 50, 45]);
      // wing behind
      p.poly("rib", [27, 27, 27, 9, 30, 3, 34, 6, 47, 6, 45, 13, 47, 20, 41, 20, 40, 26, 35, 24, 31, 31]);
      p.poly("wing", [28, 26, 28.4, 10, 31, 6, 34, 8, 44.4, 8, 43, 13, 44.4, 18, 39.4, 18, 38, 23, 34, 21.6, 30, 28]);
      p.on(["wing"], () => { p.line("rib", 1.2, [28, 26, 33, 7]); p.line("rib", 1.2, [28, 26, 44, 12]); p.line("rib", 1.2, [28, 26, 40, 19]); });
      // tail
      p.curve("dark", 6, [29, 36, 37, 38, 43, 34, 42, 29]); p.poly("fire", [38, 30, 42, 23, 46.4, 30]);
      // body
      p.blob("scale", [15, 20, 24, 17, 30, 23, 34, 31, 33, 39, 24, 41, 16, 40, 14, 32]);
      p.on(["scale"], () => p.blob("dark", [27, 17, 38, 28, 37, 43, 25, 43, 30, 36, 29, 27]));
      p.blob("belly", [14, 22, 19, 22, 21, 30, 21, 40, 15, 40, 13, 32]); p.on(["belly"], () => { for (const y of [25, 29, 33, 37]) p.rect("wing", 12, y, 11, 1); });
      p.ell("scale", 27, 37, 5.4, 4.6); p.on(["scale"], () => p.curve("dark", 1, [22.4, 35, 25, 32.6, 29, 32.8])); p.rect("scale", 18, 38, 12, 3, 1.4);
      p.curve("scale", 3, [23, 26, 19, 29, 15, 28]);
      // horns, spikes, head
      p.poly("belly", [17, 7, 20, 0.6, 22, 8]); p.poly("belly", [22, 9, 27, 3, 26, 12]);
      p.ell("scale", 19, 13, 8, 7.4); p.rect("scale", 4, 11, 18, 9, 3.6);
      p.on(["scale"], () => { p.blob("dark", [3, 18, 12, 18, 20, 17.6, 26, 11, 29, 17, 22, 23, 4, 22]); });
      p.dots("belly", [8, 18, 12, 18]); p.rect("rock", 5, 12, 2, 1);
      p.ell("belly", 16, 11.5, 2.8, 3); p.rect("rock", 14, 10, 2, 4); p.rect("wing", 18, 15, 3, 1);
      // fire
      p.blob("fire", [6, 17.6, 9, 25, 7, 32, 3, 35, -1, 32, 0, 25]); p.blob("gold", [4.6, 24, 6.4, 28, 4.6, 32, 2, 31, 2, 28]);
      // hoard
      p.blob("gold", [-2, 42, 8, 39.6, 20, 41, 32, 40, 42, 39.4, 50, 42, 50, 47, -2, 47]);
      p.on(["gold"], () => { for (const [x, y] of [[4, 42], [12, 43], [20, 42.6], [28, 43], [36, 42], [44, 43]]) { p.rect("wing", x - 2, Math.floor(y), 4, 1); p.dots("wing", [x - 3, Math.floor(y) - 1, x + 2, Math.floor(y) - 1]); } });
    },
  },
];
