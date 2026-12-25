// Dev only (not in the build): every unit at each detail level, pose and style,
// for checking the unit art. Open /design/sheet.html?units=guard,bulwark on the dev server.
import { Detail, drawCharacter } from "../board/characters";
import { setFoeLook, setMyLook } from "../board/looks";
import { onChibiReady, preloadChibi } from "../board/chibi";
import { setTextures } from "../board/texture";
import type { Pose } from "../board/anim";

const params = new URLSearchParams(location.search);
const units = (params.get("units") ?? "guard").split(",");
const still = params.has("still");
setTextures(!params.has("plain"));
const root = document.getElementById("root")!;
const draws: ((t: number) => void)[] = [];

function cell(parent: HTMLElement, label: string, px: number, o: { key: string; side?: "player" | "enemy"; pose?: Pose; t?: number; detail?: Detail; mastered?: boolean; merges?: number; wounds?: number; cute?: boolean; look?: "kawaii" | "bloody" }) {
  const fig = document.createElement("figure");
  const c = document.createElement("canvas");
  const box = Math.max(px * 1.5, 40);
  const dpr = devicePixelRatio || 1;
  c.width = box * dpr;
  c.height = box * dpr;
  c.style.width = c.style.height = `${box}px`;
  fig.append(c);
  const cap = document.createElement("figcaption");
  cap.textContent = label;
  fig.append(cap);
  parent.append(fig);
  const ctx = c.getContext("2d")!;
  const seed = Math.random() * 1000;
  draws.push((time) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, box, box);
    setMyLook(o.look ?? (o.cute ? "kawaii" : "normal"));
    setFoeLook(o.look);
    const loop = o.pose && o.pose !== "idle" && o.pose !== "dance" && o.pose !== "sad" ? ((time / 1400) % 1) : (o.t ?? 0);
    drawCharacter(ctx, { key: o.key, side: o.side ?? "player", cx: box / 2, cy: box / 2, size: px * 0.43, time: still ? 0 : time, pose: o.pose ?? "idle", t: o.t ?? loop, seed, merges: o.merges ?? 0, detail: o.detail, mastered: o.mastered, wounds: o.wounds });
    setMyLook("normal");
    setFoeLook(undefined);
  });
}

function row(title: string) {
  const h = document.createElement("h2");
  h.textContent = title;
  const r = document.createElement("div");
  r.className = "row";
  root.append(h, r);
  return r;
}

for (const key of params.has("compact") || params.has("one") || params.has("looks") || params.has("all") || params.has("strip") ? [] : units) {
  let r = row(`${key}: levels, by size`);
  for (const px of [18, 24, 40, 56, 72, 96, 128, 196]) cell(r, `${px}px`, px, { key });
  r = row(`${key}: each level at 160px`);
  ([["Token", Detail.Token], ["Board", Detail.Board], ["Card", Detail.Card], ["Portrait", Detail.Portrait]] as const).forEach(([n, d]) => cell(r, n, 160, { key, detail: d }));
  r = row(`${key}: enemy, mastered, merges, Kawaii, Bloody`);
  cell(r, "enemy card", 96, { key, side: "enemy" });
  cell(r, "enemy portrait", 160, { key, side: "enemy" });
  cell(r, "mastered card", 96, { key, mastered: true, merges: 9 });
  cell(r, "mastered portrait", 160, { key, mastered: true, merges: 9 });
  cell(r, "kawaii card", 96, { key, cute: true });
  cell(r, "kawaii portrait", 160, { key, cute: true });
  cell(r, "bloody portrait", 160, { key, wounds: 0.6 });
  cell(r, "token enemy", 22, { key, side: "enemy" });
  r = row(`${key}: poses at Card and Portrait`);
  for (const pose of ["attack", "hit", "dying", "dance", "sad"] as Pose[]) {
    cell(r, `${pose} card`, 96, { key, pose });
    cell(r, `${pose} portrait`, 150, { key, pose });
  }
}

// ?looks: every unit in Kawaii and Bloody (the Style looks), at portrait and board size.
if (params.has("looks")) {
  const all = params.get("units") ? units : ["guard", "bulwark", "squire", "knight", "sentinel", "striker", "berserker", "lancer", "skirmisher", "archer", "herald", "medic", "warden", "acolyte", "beacon", "merchant", "hoarder", "bounty", "taxman", "golem"];
  const pose = (params.get("pose") ?? "idle") as Pose;
  for (const look of (["kawaii", "bloody"] as const).filter((l) => !params.get("only") || params.get("only") === l)) {
    const r = row(`${look}${pose !== "idle" ? ` · ${pose}` : ""}`);
    if (look === "bloody" && params.has("range")) {
      // Bloody's range: each unit at full health, then worse and worse.
      for (const key of all) for (const w of [0, 0.3, 0.6, 0.9]) cell(r, `${key} ${Math.round((1 - w) * 100)}%`, Number(params.get("px") ?? 110), { key, look, pose, wounds: w });
    } else for (const key of all) cell(r, key, Number(params.get("px") ?? 110), { key, look, pose, wounds: look === "bloody" ? Number(params.get("w") ?? 0) : 0 });
    const e = row(`${look}: enemy side (an online opponent's), board size`);
    for (const key of all) cell(e, key, 44, { key, look, side: "enemy", pose });
  }
}

// ?all: every unit in its normal look, big (?px=), for judging textures.
if (params.has("all")) {
  const all = params.get("units") ? units : ["guard", "bulwark", "squire", "knight", "sentinel", "striker", "berserker", "lancer", "skirmisher", "archer", "herald", "medic", "warden", "acolyte", "beacon", "merchant", "hoarder", "bounty", "taxman", "golem"];
  const side = params.has("enemy") ? "enemy" : "player";
  const r = row("");
  for (const key of all) cell(r, key, Number(params.get("px") ?? 170), { key, side, pose: (params.get("pose") ?? "idle") as Pose, t: params.has("t") ? Number(params.get("t")) : undefined, mastered: params.has("mastered"), merges: params.has("mastered") ? 9 : 0 });
}

// ?strip=attack: each unit's pose, frame by frame.
if (params.has("strip")) {
  for (const key of units) {
    const r = row(`${key}: ${params.get("strip")}`);
    for (let i = 0; i < 12; i++) cell(r, `${Math.round((i / 11) * 100)}%`, Number(params.get("px") ?? 130), { key, pose: params.get("strip") as Pose, t: i / 11, mastered: params.has("mastered"), side: params.has("enemy") ? "enemy" : "player" });
  }
}

// ?one: the class sheet as one canvas (fits a 1200x900 window, for a screenshot).
if (params.has("one")) {
  const cols: [string, number, Partial<{ side: "enemy"; mastered: boolean; merges: number; cute: boolean; detail: Detail }>][] = [
    ["Token", 20, {}], ["Board", 44, {}], ["Card · 84px", 84, {}], ["Portrait · 150px", 150, {}],
    ["Enemy · card", 84, { side: "enemy" }], ["Mastered · card", 84, { mastered: true, merges: 9 }], ["Kawaii · card", 84, { cute: true }],
  ];
  const W = 1180, head = 54, rowH = Math.min(175, (740 - head) / units.length), labelW = 96;
  const colW = [52, 74, 120, 196, 120, 120, 120];
  const c = document.createElement("canvas");
  const dpr = devicePixelRatio || 1;
  c.width = W * dpr;
  c.height = (head + rowH * units.length) * dpr;
  c.style.width = `${W}px`;
  root.append(c);
  const ctx = c.getContext("2d")!;
  ctx.scale(dpr, dpr);
  ctx.fillStyle = "#12151f";
  ctx.fillRect(0, 0, W, head + rowH * units.length);
  ctx.fillStyle = "#fff";
  ctx.font = "700 17px system-ui";
  ctx.fillText(params.get("title") ?? "Unit art", 12, 24);
  ctx.font = "12px system-ui";
  let x = labelW;
  cols.forEach(([n], i) => {
    ctx.fillStyle = "#9ecbf5";
    ctx.textAlign = "center";
    ctx.fillText(n, x + colW[i] / 2, 46);
    x += colW[i] + 8;
  });
  units.forEach((key, r) => {
    const y = head + r * rowH;
    ctx.textAlign = "left";
    ctx.fillStyle = "#fff";
    ctx.font = "600 14px system-ui";
    ctx.fillText(key[0].toUpperCase() + key.slice(1), 12, y + rowH / 2 + 5);
    let x = labelW;
    cols.forEach(([, px, o], i) => {
      ctx.fillStyle = "#1b2030";
      ctx.fillRect(x, y + 4, colW[i], rowH - 8);
      setMyLook(o.cute ? "kawaii" : "normal");
      drawCharacter(ctx, { key, side: o.side ?? "player", cx: x + colW[i] / 2, cy: y + rowH / 2, size: px * 0.43, time: 0, pose: "idle", t: 0, seed: 1, merges: o.merges ?? 0, mastered: o.mastered });
      setMyLook("normal");
      x += colW[i] + 8;
    });
  });
}

// ?compact: one row a unit, for a class sheet.
if (params.has("compact") && !params.has("one")) {
  for (const key of units) {
    const r = row(key);
    cell(r, "token 20", 20, { key });
    cell(r, "board 44", 44, { key });
    cell(r, "card 84", 84, { key });
    cell(r, "portrait 170", 170, { key });
    cell(r, "enemy portrait", 170, { key, side: "enemy" });
    cell(r, "mastered card", 84, { key, mastered: true, merges: 9 });
    cell(r, "kawaii card", 84, { key, cute: true });
    cell(r, "attack card", 84, { key, pose: "attack", t: 0.5 });
    cell(r, "ability card", 84, { key, pose: "ability" });
  }
}

const frame = (t: number) => {
  for (const d of draws) d(t);
  if (!still) requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
// Still sheets drew once, maybe before the chibi art loaded: draw again when it has.
void preloadChibi();
onChibiReady(() => { if (still) for (const d of draws) d(0); });
