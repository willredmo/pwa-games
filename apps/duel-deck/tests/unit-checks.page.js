// Runs inside the ink units page. Reads its GUARDS, LEN and ORDER; draws on canvases of its own.
(() => {
  // The page's own loop stops: its cards count as out of view for good.
  for (const k of cards) Object.defineProperty(k, "vis", { get: () => false, set() {} });

  // Art units are pixels here. The box is roomier than a unit's 200 x 200, so anything flying off is seen.
  const X = 200, UP = 220, W = 400, H = 360;
  // What the page's big picture shows of it: anything further out is cut off there.
  const VIEW = { left: -118, right: 144, top: -165, bottom: 97 };
  const make = pictures.canvas;
  const get = (id) => GUARDS.find((g) => g.id === id);

  // Numbers that aren't numbers make the browser skip a shape in silence, so every shape's are looked at.
  // Safari has no ctx.filter, and roundRect and letterSpacing only lately (see the root CLAUDE.md).
  let odd = new Set();
  const proto = CanvasRenderingContext2D.prototype;
  for (const name of ["moveTo", "lineTo", "arc", "ellipse", "quadraticCurveTo", "bezierCurveTo", "rect", "fillRect", "translate", "rotate", "scale", "transform", "setTransform", "drawImage"]) {
    const real = proto[name];
    proto[name] = function (...a) {
      for (const v of a) if (typeof v === "number" && !Number.isFinite(v)) odd.add(`a ${v} in ${name}()`);
      return real.apply(this, a);
    };
  }
  for (const name of ["filter", "letterSpacing"]) {
    const d = Object.getOwnPropertyDescriptor(proto, name);
    if (d) Object.defineProperty(proto, name, { ...d, set(v) { odd.add(`uses ctx.${name}, which Safari may not have`); d.set.call(this, v); } });
  }
  {
    const real = proto.roundRect;
    if (real) proto.roundRect = function (...a) { odd.add("uses ctx.roundRect, which older iPhones don't have"); return real.apply(this, a); };
  }

  /** Where the ink is: its box in art units (y down, the ground at 84) and how many pixels it covers. `under`: how many solid ones (not a glow) lie below the picture. */
  function measure(d) {
    let under = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, n = 0;
    for (let y = 0, i = 3; y < H; y++)
      for (let x = 0; x < W; x++, i += 4)
        if (d[i] > 40) {
          n++;
          if (y - UP > VIEW.bottom && d[i] > 200) under++;
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          y1 = y;
        }
    return n ? { n, under, left: x0 - X, right: x1 - X, top: y0 - UP, bottom: y1 - UP } : { n: 0, under: 0, left: 0, right: 0, top: 0, bottom: 0 };
  }

  /** One look (a unit, or its mastered form): every move, both sides, `steps` moments each. */
  function works(id, steps) {
    const G = get(id), bad = [], sizes = {};
    if (!G) return { bad: [{ move: "all", what: "isn't on the page at all" }], sizes };
    const c = make(W, H);
    let depth = 0, loose = false;
    const { save, restore, clip } = proto;
    c.save = () => (depth++, save.call(c));
    c.restore = () => (depth--, restore.call(c));
    c.clip = (...a) => (depth <= 0 && (loose = true), clip.apply(c, a));
    for (const foe of [0, 1]) {
      const side = foe ? "enemy" : "yours", seen = new Set();
      let normal = 0;
      for (const move of ["idle", "attack", "guard", "death"]) {
        const say = (what, t) => {
          const key = move + what.replace(/[-\d.]+/g, "#");
          if (!seen.has(key)) bad.push({ side, move, t: +t.toFixed(2), what });
          seen.add(key);
        };
        const L = LEN[move], track = [];
        for (let i = 0; i <= steps + 1; i++) {
          const t = i > steps ? L + 0.4 : (L * i) / steps; // the last one is just past the end, where the page holds it
          c.reset();
          c.setTransform(foe ? -1 : 1, 0, 0, 1, X, UP);
          depth = 0;
          loose = false;
          odd = new Set();
          try {
            G.draw(c, move, t, foe);
          } catch (e) {
            say(`stops with an error: ${e.message}`, t);
            continue;
          }
          for (const o of odd) say(o, t);
          const m = c.getTransform();
          if (depth) say(`leaves ${depth} save() open`, t);
          if (loose) say("leaves a clip behind", t);
          if (m.a !== (foe ? -1 : 1) || m.b || m.c || m.d !== 1 || m.e !== X || m.f !== UP) say("leaves the canvas moved or scaled", t);
          if (c.globalAlpha !== 1) say(`leaves globalAlpha at ${c.globalAlpha}`, t);
          if (c.globalCompositeOperation !== "source-over") say("leaves globalCompositeOperation changed", t);
          while (depth-- > 0) restore.call(c);
          const b = measure(c.getImageData(0, 0, W, H).data);
          track.push({ t, ...b });
          if (move === "idle" && !i) normal = b.n;
          if (!b.n) say("draws nothing", t);
          else if (move !== "death" && b.n < normal * 0.5) say(`mostly disappears (${Math.round((100 * b.n) / normal)}% of its usual ink)`, t);
          const at = foe ? { ...b, left: -b.right, right: -b.left } : b;
          if (move === "idle" && (at.left < VIEW.left || at.right > VIEW.right || at.top < VIEW.top)) say("is cut off at the picture's edge", t);
          if (b.under > normal * 0.005) say(`has something under the floor, cut off at the bottom (down to ${b.bottom - 84} below the ground line)`, t);
          if (move === "death" && b.n) {
            if (t <= L * 0.25 && b.top > 20) say("is already nearly flat a quarter of the way in", t);
            if (t >= L * 0.95) {
              if (b.top < 60) say(`doesn't end as a puddle: something is still ${84 - b.top} above the ground`, t);
              else if (b.right - b.left < 2.5 * (b.bottom - b.top)) say("ends in a lump, not a flat puddle", t);
              else if (b.n < normal * 0.05) say("leaves almost no puddle", t);
            }
          }
        }
        // Small, as on the board: finer strokes are left out there, so other code runs.
        for (let i = 0; i <= 6; i++) {
          const t = (L * i) / 6;
          c.reset();
          c.setTransform(foe ? -0.4 : 0.4, 0, 0, 0.4, X, UP);
          odd = new Set();
          try {
            G.draw(c, move, t, foe);
            for (const o of odd) say(o, t);
            if (!seen.has(move + "draws nothing") && !measure(c.getImageData(0, 0, W, H).data).n) say("draws nothing at board size", t);
          } catch (e) {
            if (!bad.some((b) => b.side === side && b.move === move && b.what.endsWith(e.message))) say(`stops with an error at board size: ${e.message}`, t);
          }
        }
        sizes[`${side} ${move}`] = track;
      }
    }
    return { bad, sizes, normal: sizes["yours idle"]?.[0]?.n };
  }

  /**
   * How well a glance tells the sides apart. Both are drawn facing the same way, so only the recolour differs.
   * marked: the share of the unit's ink that is plainly another colour on the other side.
   * blue, red: how much of that marked ink is blue on your side, and red on the enemy's.
   * leansRed: the share of ink that reads red on your own side (pink counts).
   */
  function team(id) {
    const G = get(id);
    if (!G) return null;
    const shot = (foe) => {
      const c = make(W, H);
      c.setTransform(1, 0, 0, 1, X, UP);
      G.draw(c, "idle", 0.6, foe);
      return c.getImageData(0, 0, W, H).data;
    };
    const hue = (r, g, b) => {
      const hi = Math.max(r, g, b), d = hi - Math.min(r, g, b);
      if (d < 30) return null; // greys have no side
      const h = hi === r ? ((g - b) / d) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
      return (h * 60 + 360) % 360;
    };
    const isBlue = (h) => h !== null && h >= 185 && h <= 250, isRed = (h) => h !== null && (h >= 335 || h <= 18);
    const a = shot(0), b = shot(1);
    let n = 0, marked = 0, blue = 0, red = 0, leans = 0;
    for (let i = 0; i < a.length; i += 4) {
      if (a[i + 3] < 128 || b[i + 3] < 128) continue;
      n++;
      const yours = hue(a[i], a[i + 1], a[i + 2]), theirs = hue(b[i], b[i + 1], b[i + 2]);
      if (isRed(yours)) leans++;
      if (Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2]) <= 60) continue;
      marked++;
      if (isBlue(yours)) blue++;
      if (isRed(theirs)) red++;
    }
    const pc = (v, of) => Math.round((1000 * v) / Math.max(1, of)) / 10;
    return { marked: pc(marked, n), blue: pc(blue, marked), red: pc(red, marked), leansRed: pc(leans, n) };
  }

  // The moments pictured, per move: yours, then the enemy's.
  const TIMES = {
    idle: [[0, 1.2], [0.6]],
    attack: [[0.2, 0.42, 0.75], [0.42, 0.6]],
    guard: [[0.25, 0.55, 1], [0.55, 0.9]],
    death: [[0.5, 1.1, 1.6, 3], [0.9, 3]],
  };
  const CELL = 192, SCALE = 0.757; // above 0.7 the brush texture is drawn. CELL: a multiple of 16, WebP's block, or one picture smears into the next
  // How many changed pixels in one drawing (of 180 x 180) make it a change.
  const ALLOWED = 20;

  /** One sheet: a class doing one move, a row per look. `ref`: the stored one, { src, rows, cols } or null. */
  async function sheet(cls, move, ref) {
    const rows = CLASS[cls].flatMap((id) => [id, id + "M"]).filter(get);
    const cols = TIMES[move].flatMap((ts, foe) => ts.map((t) => `${foe ? "enemy" : "yours"} ${t}`));
    const c = make(cols.length * CELL, rows.length * CELL);
    c.fillStyle = "#43356a";
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    const one = make(CELL, CELL), broken = new Set();
    rows.forEach((id, r) =>
      cols.forEach((col, k) => {
        const foe = +col.startsWith("enemy");
        // On its own canvas, so a unit that leaves things in a mess spoils only its own picture.
        one.reset();
        one.translate(CELL * (foe ? 0.53 : 0.47), CELL * 0.62);
        one.scale(foe ? -SCALE : SCALE, SCALE);
        try {
          get(id).draw(one, move, +col.split(" ")[1], foe);
          c.drawImage(one.canvas, k * CELL, r * CELL);
        } catch {
          broken.add(id); // works() reports it
        }
      }),
    );
    const src = pictures.encode(c), changes = [];
    if (ref) {
      const now = await pictures.load(src), was = await pictures.load(ref.src);
      rows.forEach((id, r) => {
        if (broken.has(id)) return;
        const before = ref.rows.indexOf(id);
        if (before < 0) return changes.push({ id, move, why: "is new: it has no accepted picture yet" });
        const boxes = cols.map((col, k) => {
          const at = ref.cols.indexOf(col), afterAt = [k * CELL, r * CELL], beforeAt = [at * CELL, before * CELL];
          const d = at < 0 ? { changed: Infinity } : pictures.compare(was, beforeAt, now, afterAt, CELL, CELL);
          return { ...d, before: at < 0 ? null : was, beforeAt, after: now, afterAt, label: `${col} s` };
        });
        const hit = boxes.filter((b) => b.changed > ALLOWED);
        if (hit.length)
          changes.push({ id, move, why: `looks different in ${hit.length} of ${boxes.length} pictures (${hit.map((b) => b.label).join(", ")})`, png: pictures.report(`${nameOf(id)}: ${move === "guard" ? "ability" : move}`, boxes, CELL, CELL) });
      });
      for (const id of ref.rows) if (!rows.includes(id)) changes.push({ id, move, why: "is gone from the page but has an accepted picture" });
    }
    return { src, rows, cols, changes };
  }

  function nameOf(id) {
    const base = id.replace(/M$/, ""), plain = INFO[base]?.[0] ?? base;
    return base === id ? plain : `mastered ${plain}`;
  }
  const looks = Object.fromEntries(Object.entries(CLASS).map(([k, ids]) => [k, ids.flatMap((id) => (id === "inkSquire" ? [id] : [id, id + "M"]))]));
  window.checks = { works, team, sheet, looks, moves: Object.keys(TIMES), names: Object.fromEntries(Object.values(looks).flat().map((id) => [id, nameOf(id)])), order: ORDER };
})();
