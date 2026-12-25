// Mockups for the 2.0.0 redesign: three directions (A camp, B toybox, C realm map), each with
// home, setup, build and a late-game build. Static pictures drawn with the game's own unit art.
import { drawCharacter } from "/src/board/characters.ts";
import { onChibiReady, preloadChibi } from "/src/board/chibi.ts";

const O = "#1b1630";
const P = {
  sword: '<path d="M20 3l-1 5-8.5 8.5-3-3L16 5zM5 13l6 6M8 16l-4.5 4.5" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  heart: '<path d="M12 21C3 14.5 2 10.5 2 8a5.2 5.2 0 0 1 10-2.2A5.2 5.2 0 0 1 22 8c0 2.500-1 6.500-10 13z" fill="currentColor"/>',
  shield: '<path d="M12 2l8.500 3v6.500c0 5-3.500 8.500-8.500 10.500-5-2-8.500-5.500-8.500-10.500V5z" fill="currentColor"/>',
  plus: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill="currentColor"/>',
  coin: '<circle cx="12" cy="12" r="10" fill="#f2b92c" stroke="#a86f0c" stroke-width="2"/><circle cx="12" cy="12" r="6.500" fill="#ffd45e"/><path d="M12 8.500v7" stroke="#a86f0c" stroke-width="2.400" stroke-linecap="round"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>',
  play: '<path d="M6 3.500l14 8.500-14 8.500z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="4.500" fill="none" stroke="currentColor" stroke-width="2.400"/><g fill="currentColor"><circle cx="8.300" cy="8.300" r="1.700"/><circle cx="15.700" cy="15.700" r="1.700"/><circle cx="12" cy="12" r="1.700"/></g>',
  lock: '<path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.600"/><rect x="4.500" y="10.500" width="15" height="11" rx="2.500" fill="currentColor"/>',
  up: '<path d="M12 3l8 9h-5v9H9v-9H4z" fill="currentColor"/>',
  undo: '<path d="M8 4L4 8.500 8 13M4.500 8.500H14a5.500 5.500 0 0 1 0 11H8" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>',
  castle: '<path d="M3 21V8h3v3h3V8h6v3h3V8h3v13h-7v-5h-4v5z" fill="currentColor"/>',
  book: '<path d="M12 6c-2.500-2-5.500-2.300-9-2v14c3.500-.3 6.500 0 9 2 2.500-2 5.500-2.300 9-2V4c-3.500-.3-6.500 0-9 2zM12 6v14" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linejoin="round"/>',
  user: '<circle cx="12" cy="8" r="4.500" fill="currentColor"/><path d="M3.500 21c.5-5 4-7 8.500-7s8 2 8.500 7z" fill="currentColor"/>',
  gear: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9" stroke="currentColor" stroke-width="2.500" stroke-linecap="round"/><circle cx="16" cy="7" r="2.700" fill="none" stroke="currentColor" stroke-width="2.300"/><circle cx="8" cy="17" r="2.700" fill="none" stroke="currentColor" stroke-width="2.300"/>',
  star: '<path d="M12 2l3 6.700 7.200.8-5.400 4.900 1.500 7.200L12 18l-6.300 3.600 1.500-7.200L1.800 9.500 9 8.700z" fill="currentColor"/>',
  down: '<path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/>',
  flake: '<path d="M12 2v20M3.300 7l17.400 10M20.700 7L3.300 17" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
};
const I = (n, st = "") => `<svg class="ic" viewBox="0 0 24 24" style="${st}">${P[n]}</svg>`;
// A unit whose picture is `s` px square, its body about 0.62 of it, centred on x, y.
const U = (key, x, y, s, side = "player", o = {}) => `<canvas class="u" data-k="${key}" data-side="${side}" data-m="${o.m ?? 0}" data-f="${o.f ?? 0.43}" style="left:${x - s / 2}px;top:${y - s / 2}px;width:${s}px;height:${s}px"></canvas>`;
const C = () => ""; // commander portraits, until they left the game (2026-12-24)
const st = (a, h) => `<span class="stat atk">${I("sword")}${a}</span> <span class="stat hp">${I("heart")}${h}</span>`;
const lv = (n) => `<span class="lv${n >= 10 ? " max" : n > 1 ? " hi" : ""}">${n >= 10 ? "MAX" : "Lv" + n}</span>`;
const NAME = { guard: "Guard", bulwark: "Bulwark", squire: "Squire", knight: "Knight", sentinel: "Sentinel", striker: "Striker", berserker: "Berserker", lancer: "Lancer", archer: "Archer", herald: "Herald", medic: "Medic", warden: "Warden", acolyte: "Acolyte", beacon: "Beacon", merchant: "Merchant", golem: "Golden golem", hoarder: "Hoarder" };

// The same two moments in every direction. [unit, attack, health, level]; null = locked, 0 = open slot.
const EARLY = {
  round: 6, hp: [200, 171], gold: 24, inc: 6, sup: 2, mine: [["bulwark", 5, 32, 2], ["medic", 1, 6, 1], ["archer", 3, 3, 1], ["warden", 1, 6, 1]],
  foe: [["berserker", 7, 3, 1], ["berserker", 7, 3, 1], ["bulwark", 3, 11, 1], ["squire", 3, 3, 1], ["squire", 3, 3, 1]],
  hand: [["guard", 3, 6], ["sentinel", 2, 8], ["merchant", 1, 6], ["medic", 1, 6], ["beacon", 1, 6]], slot: 3, income: 5,
};
const LATE = {
  round: 18, hp: [118, 64], gold: 31, inc: 13, sup: 4, mine: [["knight", 19, 41, 10], ["warden", 4, 17, 6], ["archer", 11, 15, 8], ["beacon", 3, 14, 4], ["medic", 4, 16, 5], ["lancer", 9, 14, 5], ["herald", 3, 12, 4], ["golem", 7, 22, 3]],
  foe: [["sentinel", 9, 44, 10], ["herald", 3, 11, 4], ["berserker", 21, 16, 8], ["acolyte", 4, 20, 5], ["striker", 14, 12, 5], ["guard", 7, 17, 4], ["bulwark", 5, 25, 3], ["squire", 4, 5, 2]],
  hand: [["archer", 3, 3], ["beacon", 1, 6], ["lancer", 3, 5], ["golem", 3, 8], ["warden", 1, 6]], slot: 0, income: 17,
};
const sum = (r) => r.reduce((n, u) => n + u[3], 0);

// ---------------------------------------------------------------- A: camp
const tent = (x, y, w, c, d) => `<g transform="translate(${x} ${y})" stroke="${O}" stroke-width="3" stroke-linejoin="round"><path d="M0 ${-w * 0.72}L${w / 2} 0H${-w / 2}z" fill="${c}"/><path d="M0 ${-w * 0.72}L${w / 2} 0H${w * 0.14}z" fill="${d}"/><path d="M0 ${-w * 0.45}L${w * 0.14} 0H${-w * 0.14}z" fill="#241a33"/><path d="M0 ${-w * 0.72}v-20" /><path d="M0 ${-w * 0.72 - 20}l17 6-17 7z" fill="#ffc24a"/></g>`;
const camp = (h = 520) => `<svg class="sc" viewBox="0 0 430 ${h}" preserveAspectRatio="xMidYMin slice" style="height:${h}px">
<defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1f52"/><stop offset=".42" stop-color="#8a3f6b"/><stop offset=".68" stop-color="#ee8a56"/></linearGradient><radialGradient id="fire"><stop offset="0" stop-color="#ffd27a" stop-opacity=".75"/><stop offset="1" stop-color="#ffb04a" stop-opacity="0"/></radialGradient></defs>
<rect width="430" height="${h}" fill="url(#dusk)"/><circle cx="330" cy="236" r="40" fill="#ffe0a0"/>
<g fill="#fff" opacity=".8"><circle cx="40" cy="80" r="1.500"/><circle cx="118" cy="66" r="1.200"/><circle cx="250" cy="70" r="1.600"/><circle cx="392" cy="96" r="1.300"/><circle cx="70" cy="180" r="1.200"/></g>
<path d="M0 268L70 214l54 44 66-62 74 66 60-36 106 62v90H0z" fill="#6b3560"/><path d="M0 306c70-32 130-26 200-8s150 8 230-18v90H0z" fill="#47284f"/>
${tent(66, 336, 104, "#3f7fd0", "#2b5fa6")}${tent(372, 334, 92, "#3f7fd0", "#2b5fa6")}
<path d="M0 332c90-14 340-14 430 0v${h - 332}H0z" fill="#31223f"/><ellipse cx="215" cy="400" rx="190" ry="78" fill="url(#fire)"/>
<g stroke="${O}" stroke-width="3" stroke-linejoin="round"><path d="M190 424l50-14M190 410l50 14" stroke="#7a4a2c" stroke-width="10" stroke-linecap="round"/><path d="M215 366c16 18 21 28 17 40-4 11-30 11-34 0-3-11 7-16 6-26 6 3 9 6 9 11 5-6 4-15 2-25z" fill="#ff8a3a"/><path d="M216 390c7 8 8 13 6 18-3 5-12 5-14 0-1-6 6-9 8-18z" fill="#ffe08a" stroke="none"/></g></svg>`;
const tabsA = (on) => `<div class="tabs">${[["sword", "Play"], ["castle", "Run"], ["book", "Collection"], ["user", "Profile"]].map(([i, l], n) => `<span class="${n === on ? "on" : ""}">${I(i)}${l}</span>`).join("")}</div>`;
const homeA = () => `${camp(520)}
<div class="abs row" style="left:14px;right:14px;top:16px;justify-content:space-between"><span class="chip"><span style="color:#ffc24a">${I("star")}</span>Level 14<span style="width:52px;height:7px;border-radius:4px;background:#ffffff2e"><i style="display:block;width:60%;height:100%;border-radius:4px;background:#ffc24a"></i></span></span><span class="chip">What's new</span></div>
<div class="abs title" style="left:0;right:0;top:84px;text-align:center">Duel Deck</div>
${U("berserker", 332, 356, 118)}${U("archer", 98, 358, 116)}${U("warden", 54, 430, 132)}${U("medic", 378, 434, 126)}${U("knight", 138, 446, 146)}${U("squire", 296, 452, 126)}
<div class="abs go" style="left:14px;right:14px;top:516px;height:82px">${I("play", "font-size:30px")}<span><b>Continue</b><small>Round 6 vs Normal, you lead 200 to 171</small></span></div>
<div class="abs" style="left:14px;right:14px;top:616px;display:grid;grid-template-columns:1fr 1fr;gap:10px">
${[["New match", "Pick a CPU to fight", "striker", "enemy"], ["Play a friend", "Online or on one phone", "herald", "player"], ["Ghost duel", "A real player's row", "skirmisher", "enemy"], ["Daily fight", "The Swarm, hard", "taxman", "enemy"]].map(([a, b, u, s]) => `<div class="card" style="height:76px">${U(u, 164, 42, 98, s)}<b>${a}</b><small>${b}</small></div>`).join("")}</div>${tabsA(0)}`;
const setupA = () => `${camp(520)}<div class="abs" style="inset:0;background:#120e22a8"></div>
<div class="sheet"><div class="row" style="justify-content:space-between;margin-bottom:14px"><b style="font-size:27px;font-weight:900">New match</b><span class="muted" style="font-size:16px">Close</span></div>
<div class="seg"><span class="on">CPU</span><span>Online</span><span>One phone</span></div>
<div class="row" style="gap:10px;margin:18px 0 12px">
<div class="foe">${U("squire", 61, 62, 122, "enemy")}<b>Easy</b><small>Plays at random</small></div><div class="foe on">${U("knight", 61, 62, 128, "enemy")}<b>Normal</b><small>Builds sensibly</small></div><div class="foe">${U("berserker", 61, 66, 114, "enemy", { m: 9 })}<b>Hard</b><small>Plans ahead</small></div></div>
<div class="muted" style="font-size:15px;margin:18px 0 8px">Match length</div>
<div class="seg"><span>Quick, 100</span><span class="on">Standard, 200</span><span>Long, 300</span></div>
<div class="muted" style="font-size:13.500px;margin-top:8px">Longer matches are more one-sided.</div>
<div class="row" style="background:#1c1631;border-radius:16px;padding:13px 15px;margin:18px 0 20px;justify-content:space-between"><span><span style="font-size:16px;font-weight:700">Standard rules</span><br><span class="muted" style="font-size:14px">Level cap 10, your unlocks, all extras on</span></span><span style="color:#ffc24a;font-size:16px;font-weight:700">Change</span></div>
<div class="go" style="height:66px;justify-content:center"><b>Start match</b></div>
<div class="muted" style="text-align:center;font-size:14px;margin-top:14px">This replaces your round 6 match.</div></div>`;
const buildA = (d) => {
  const late = d === LATE, H = late ? 53 : 44, G = 4, top = 74, mid = late ? 140 : 142;
  const foeQ = late ? [] : d.foe.slice(1).reverse(); let y = top, h = "";
  if (late) { h += `<div class="abs row" style="left:14px;right:14px;top:${y}px;height:54px;border-radius:12px;background:#58303f">${d.foe.slice(1).map((u, i) => U(u[0], 30 + i * 50, 24, 62, "enemy", { m: u[3] - 1 })).join("")}<span style="position:absolute;right:12px;top:16px;font-size:14px">${I("down")}</span></div>`; y += 54 + G; }
  for (const u of foeQ) { h += `<div class="r fo" style="top:${y}px;height:${H}px">${U(u[0], 38, H / 2, 60, "enemy")}<span class="n">${NAME[u[0]]} ${lv(u[3])}</span>${st(u[1], u[2])}</div>`; y += H + G; }
  const front = (u, me) => `<div class="mid" style="${me ? "left:14px" : "right:14px"};width:199px;top:${y}px;height:${mid}px;background:${me ? "#35508f" : "#85394a"}">${U(u[0], 112, mid / 2 - 2, mid * 0.98, me ? "player" : "enemy", { m: u[3] - 1 })}<div class="abs row" style="z-index:1;left:10px;right:9px;top:6px;justify-content:space-between;font-size:14.500px;font-weight:700;text-shadow:0 1px 3px #0009"><span>${NAME[u[0]]}</span>${lv(u[3])}</div><div class="abs" style="left:0;right:0;bottom:3px;font-size:22px">${st(u[1], u[2])}</div></div>`;
  h += front(d.mine[0], 1) + front(d.foe[0], 0); y += mid + G;
  for (const u of d.mine.slice(1)) { h += `<div class="r me" style="top:${y}px;height:${late ? 43 : H}px">${U(u[0], 38, (late ? 43 : H) / 2, late ? 58 : 60, "player", { m: u[3] - 1 })}<span class="n">${NAME[u[0]]} ${lv(u[3])}</span>${st(u[1], u[2])}</div>`; y += (late ? 43 : H) + G; }
  if (d.slot) h += `<div class="r" style="top:${y}px;height:36px;background:#241d3a;padding:0 14px;color:#c3b8d6;font-size:15px;justify-content:space-between"><span>Open slot 5</span><span class="row" style="gap:5px;color:#fff;font-weight:800">${I("coin")}3</span></div>`;
  const pct = (n) => Math.round((n / 200) * 100);
  return `<div class="abs" style="inset:0;background:linear-gradient(#3a2039,#1c1730 36%,#1a2040)"></div>
<div class="abs row" style="left:14px;right:14px;top:14px;height:48px;gap:12px"><span style="font-size:26px">${I("menu")}</span><div style="flex:1"><div class="row" style="justify-content:space-between;font-size:14.500px;font-weight:700;margin-bottom:4px"><span>You ${d.hp[0]}</span><span class="muted">Round ${d.round}</span><span>Normal ${d.hp[1]}</span></div><div class="row" style="gap:4px"><div style="flex:1;height:12px;border-radius:6px;background:#0006"><i style="display:block;height:100%;width:${pct(d.hp[0])}%;border-radius:6px;background:#5aa5f0"></i></div><div style="flex:1;height:12px;border-radius:6px;background:#0006"><i style="display:block;height:100%;margin-left:auto;width:${pct(d.hp[1])}%;border-radius:6px;background:#ee6a57"></i></div></div></div></div>
${h}
<div class="abs row" style="left:14px;right:14px;top:606px;height:44px;gap:8px;font-size:16px"><span class="row" style="gap:6px;font-weight:800;font-size:23px">${I("coin")}${d.gold}</span><span class="muted" style="font-size:14px">+${d.inc} next</span><span style="flex:1"></span><span class="chip" style="height:38px;color:#a9efc0;padding:0 11px">${I("plus")}${d.sup} of 5</span><span class="chip" style="height:38px;background:#4a3d72">Shop</span><span class="chip" style="height:38px;background:#4a3d72">${I("dice")}1</span></div>
<div class="abs row" style="left:14px;right:14px;top:657px;gap:7px">${d.hand.map((u) => `<div class="uc">${U(u[0], 37, 44, 96)}<b>${NAME[u[0]].replace("Golden golem", "Golem")}</b>${st(u[1], u[2])}</div>`).join("")}</div>
<div class="abs row" style="left:14px;right:14px;top:803px;height:56px;gap:9px"><span class="chip" style="width:56px;height:56px;border-radius:16px;justify-content:center;font-size:23px;padding:0">${I("undo")}</span><span class="chip" style="width:56px;height:56px;border-radius:16px;justify-content:center;padding:0;background:#6a4c1c;box-shadow:0 0 0 2px #ffc24a;overflow:hidden">${C("drillmaster", 46, "margin-top:8px")}</span><div class="go" style="flex:1;height:52px;justify-content:center"><b>Battle</b></div></div>`;
};

// ---------------------------------------------------------------- B: toybox
const tabsB = `<div class="tabs"><span class="on">${I("sword")}Play</span><span>${I("book")}Collection</span><span>${I("user")}Profile</span></div>`;
const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff"><circle cx="0" cy="0" r="16"/><circle cx="20" cy="-9" r="20"/><circle cx="44" cy="0" r="16"/><rect x="0" y="-2" width="44" height="18"/></g>`;
const sky = `<svg class="sc" viewBox="0 0 430 873">${cloud(300, 96, 1)}${cloud(-14, 190, 1.1)}<path d="M0 730c90-44 170-30 240-12s130 10 190-16v171H0z" fill="#6cc36a"/></svg>`;
const castleB = `<svg class="abs" style="left:14px;top:92px" width="162" height="150" viewBox="0 0 162 150"><g stroke="${O}" stroke-width="3.500" stroke-linejoin="round"><path d="M34 150V66h94v84z" fill="#c9c3dc"/><path d="M96 150V66h32v84z" fill="#a49bc2"/><path d="M8 150V40h36v110z" fill="#ddd8ea"/><path d="M118 150V40h36v110z" fill="#b8b0d0"/><path d="M3 42L26 6l23 36zM113 42l23-36 23 36z" fill="#ffd23e"/><path d="M62 150v-34a19 19 0 0 1 38 0v34z" fill="#3a2548"/><path d="M21 62h10v18H21zM131 62h10v18h-10z" fill="#3a2548"/></g></svg>`;
const homeB = () => `${sky}<div class="abs row" style="left:16px;right:16px;top:18px;justify-content:space-between"><h1>Duel Deck</h1><span class="k row" style="height:40px;padding:0 13px;gap:7px;background:#fff;border-radius:14px;box-shadow:none;font-size:16px"><span style="color:#e59a00">${I("star")}</span>Level 14</span></div>
<div class="k abs" style="left:16px;right:16px;top:88px;height:236px;background:#3b8ee6;color:#fff"><svg class="sc" viewBox="0 0 392 230" preserveAspectRatio="none" style="border-radius:18px"><path d="M210 0h182v230H150z" fill="#ec5a45"/><path d="M214 0L154 230" stroke="${O}" stroke-width="3"/></svg>
${U("knight", 100, 78, 214)}${U("berserker", 294, 78, 214, "enemy")}<div class="btn abs" style="left:14px;right:14px;bottom:15px;height:68px;color:${O};flex-direction:column;gap:0;font-size:24px;line-height:1.1">Continue<span style="font-size:14.500px">Round 6 vs Normal</span></div></div>
<div class="k abs" style="left:16px;top:346px;width:192px;height:256px;background:#9a6fe0;color:#fff;padding:14px;overflow:hidden"><span class="t">Gauntlet</span><span class="s">Eight fights, one life</span>${castleB}</div>
<div class="k abs" style="left:222px;right:16px;top:346px;height:120px;background:#ffb13d;padding:13px;overflow:hidden">${U("hoarder", 146, 74, 116, "enemy")}<span class="t">Daily</span><span class="s" style="width:86px">The Swarm, hard</span></div>
<div class="k abs" style="left:222px;right:16px;top:482px;height:120px;background:#c9f0e4;padding:13px;overflow:hidden">${U("skirmisher", 146, 74, 116, "enemy")}<span class="t">Ghosts</span><span class="s" style="width:86px">A real player's row</span></div>
<div class="k abs row" style="left:16px;right:16px;top:624px;height:70px;background:#fff;padding:0 16px;gap:12px"><span style="font-size:28px;color:#ec5a45">${I("sword")}</span><span style="flex:1"><span class="t" style="font-size:20px">New match</span><span class="s" style="margin:0">Easy, Normal or Hard</span></span></div>
<div class="k abs row" style="left:16px;right:16px;top:709px;height:62px;background:#fff;padding:0 9px 0 16px;gap:8px"><span class="t" style="font-size:20px;flex:1">Friends</span>${["Host", "Join", "One phone"].map((x) => `<span class="btn" style="height:38px;padding:0 12px;font-size:15px;box-shadow:none;border-radius:12px">${x}</span>`).join("")}</div>${tabsB}`;
const setupB = () => `<svg class="sc" viewBox="0 0 430 873"><rect width="430" height="873" fill="#3b8ee6"/><path d="M430 66L0 330v543h430z" fill="#ec5a45"/><path d="M0 330L430 66" stroke="${O}" stroke-width="5"/></svg>
<div class="abs row" style="left:16px;right:16px;top:18px;justify-content:space-between;color:#fff"><h1 style="font-size:27px">New match</h1><span style="font-size:17px">Back</span></div>
${U("guard", 74, 142, 164)}${U("archer", 158, 122, 132)}
<div class="abs" style="left:18px;top:206px;color:#fff;font-size:20px">You</div>
${U("knight", 296, 316, 286, "enemy")}
<div class="abs" style="left:20px;top:346px;color:#fff"><span style="font-size:44px;line-height:1">Normal</span><div style="font-size:16px;line-height:1.3;width:150px;margin-top:6px">Fills its row, merges, picks fitting upgrades</div></div>
<div class="abs row" style="left:16px;right:16px;top:474px;gap:9px">${["Easy", "Normal", "Hard"].map((x) => `<span class="btn" style="flex:1;height:50px;font-size:18px;background:${x === "Normal" ? "#ffd23e" : "#fff"}">${x}</span>`).join("")}</div>
<div class="k abs" style="left:16px;right:16px;top:546px;height:216px;background:#fff;padding:14px"><span class="t" style="font-size:18px">How long?</span><div class="row" style="gap:8px;margin:9px 0 15px">${[["Quick", 100], ["Standard", 200], ["Long", 300], ["Other", "?"]].map(([a, b], i) => `<span style="flex:1;border:3px solid ${O};border-radius:13px;text-align:center;padding:6px 0;background:${i === 1 ? "#ffd23e" : "#fff"}"><span style="font-size:18px;display:block;line-height:1.1">${b}</span><span style="font-size:13px">${a}</span></span>`).join("")}</div>
<div class="row" style="justify-content:space-between"><span class="t" style="font-size:18px">Extras</span><span style="font-size:14.500px;color:#1f5fa8">More rules</span></div><div class="row" style="gap:7px;margin-top:9px;font-size:13.500px">${["Commanders", "Upgrades", "Events"].map((x) => `<span class="row" style="flex:1 0 auto;justify-content:center;background:#d3f3d8;border:3px solid ${O};border-radius:12px;height:42px;padding:0 6px">${x} on</span>`).join("")}</div></div>
<div class="btn abs" style="left:16px;right:16px;top:785px;height:64px;font-size:27px">Fight!</div>`;
const buildB = (d) => {
  const late = d === LATE, H = late ? 46 : 56, G = late ? 5 : 7, top = 78, F = late ? 134 : 150;
  const n = late ? 8 : 6; let h = "", y = top + F + 9;
  const front = (u, me) => `<div class="k abs" style="${me ? "left:10px" : "right:10px"};width:200px;top:${top}px;height:${F}px;background:${me ? "#3b8ee6" : "#ec5a45"};color:#fff;box-shadow:none">${U(u[0], 112, F / 2 - 6, F * 1.08, me ? "player" : "enemy", { m: u[3] - 1 })}<div class="abs row" style="z-index:1;left:9px;right:9px;top:6px;justify-content:space-between;font-size:14.500px"><span>${NAME[u[0]]}</span>${lv(u[3])}</div><div class="abs row" style="left:0;right:0;margin:auto;bottom:5px;width:max-content;background:#fff;border-radius:11px;padding:1px 10px;font-size:20px;gap:9px">${st(u[1], u[2])}</div></div>`;
  h += front(d.mine[0], 1) + front(d.foe[0], 0);
  for (let i = 1; i < n; i++) {
    const m = d.mine[i], f = d.foe[i];
    const cell = (u, me) => u ? `<div class="${me ? "me" : "fo"}">${U(u[0], me ? 33 : 159, H / 2, late ? 62 : 72, me ? "player" : "enemy", { m: u[3] - 1 })}<span class="nm">${NAME[u[0]]} ${lv(u[3])}</span><span class="row" style="gap:9px">${st(u[1], u[2])}</span></div>` : `<div class="no">${me && i === d.mine.length ? `<span class="row" style="gap:5px">Open slot ${I("coin", "font-size:18px")}${d.slot}</span>` : me ? "Locked" : "Empty"}</div>`;
    h += `<div class="rk" style="top:${y}px;height:${H}px">${cell(m, 1)}${cell(f, 0)}<i>${i + 1}</i></div>`; y += H + G;
  }
  return `<svg class="sc" viewBox="0 0 430 873"><path d="M0 0h430v600H0z" fill="#a9dcf7"/><path d="M0 604h430v269H0z" fill="#6cc36a"/><path d="M0 604h430" stroke="${O}" stroke-width="3"/></svg>
<div class="abs row" style="left:10px;right:10px;top:14px;height:52px;gap:9px"><span class="k row" style="flex:1;height:46px;background:#3b8ee6;color:#fff;padding:0 12px;font-size:21px;gap:6px;border-radius:14px;box-shadow:none">${I("heart")}${d.hp[0]}<span style="font-size:13px;margin-left:auto">${sum(d.mine)} levels</span></span><span style="text-align:center;font-size:12.500px;line-height:1.1">Round<br><span style="font-size:21px">${d.round}</span></span><span class="k row" style="flex:1;height:46px;background:#ec5a45;color:#fff;padding:0 12px;font-size:21px;gap:6px;border-radius:14px;box-shadow:none"><span style="font-size:13px;margin-right:auto">${sum(d.foe)} levels</span>${d.hp[1]}${I("heart")}</span></div>${h}
<div class="abs row" style="left:10px;right:10px;top:614px;height:46px;gap:7px"><span class="row" style="font-size:25px;gap:5px;color:#12240f">${I("coin")}${d.gold}</span><span style="font-size:13.500px;color:#12340f;width:43px;line-height:1.05">+${d.inc} next</span><span class="shop">Income ${I("coin")}${d.income}</span><span class="shop">Shop</span><span class="shop" style="flex:0 0 62px">${I("dice")}1</span></div>
<div class="abs row" style="left:10px;right:10px;top:669px;gap:7px">${d.hand.map((u) => `<div class="uc">${U(u[0], 35, 43, 98)}<b>${NAME[u[0]].replace("Golden golem", "Golem")}</b>${st(u[1], u[2])}</div>`).join("")}</div>
<div class="abs row" style="left:10px;right:10px;top:818px;height:48px;gap:9px"><span class="btn" style="width:52px;height:46px;background:#fff;font-size:22px;box-shadow:none">${I("undo")}</span><span class="btn" style="width:52px;height:46px;background:#ffe9a6;overflow:hidden;box-shadow:none">${C("drillmaster", 40, "margin-top:9px")}</span><span class="btn" style="flex:1;height:46px;font-size:23px;box-shadow:none">Battle</span></div>`;
};

// ---------------------------------------------------------------- C: realm map
const g = (x, y, s, b) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${O}" stroke-width="3" stroke-linejoin="round">${b}</g>`;
const tree = (x, y, s = 1) => g(x, y, s, `<path d="M-4 0h8v10h-8z" fill="#7a4a2c"/><path d="M0-34L16 2h-32z" fill="#2f7d4f"/><path d="M0-34L16 2H2z" fill="#22633f" stroke="none"/>`);
const hill = (x, y, s = 1) => g(x, y, s, `<path d="M0-50L40 10h-80z" fill="#a7a3b4"/><path d="M0-50L40 10H8z" fill="#7f7a92" stroke="none"/><path d="M0-50l13 19-8-3-6 7-6-8-7 5z" fill="#fff"/>`);
const arena = g(214, 356, 1.25, `<path d="M-72-12v30c0 26 144 26 144 0v-30z" fill="#e0c79a"/><path d="M8-12v50c36 0 64-6 64-20v-30z" fill="#c4a672" stroke="none"/><ellipse cx="0" cy="-12" rx="72" ry="24" fill="#f3dfb4"/><ellipse cx="0" cy="-11" rx="50" ry="15" fill="#c98f4e"/><path d="M-54 16v14M-32 22v14M-10 25v14M14 25v14M36 22v14M56 15v14" stroke-width="7" stroke="#6b4d2b" stroke-linecap="round"/><path d="M-60-24v-34M60-24v-34"/><path d="M-60-58l24 8-24 8z" fill="#3f8ae0"/><path d="M60-58l-24 8 24 8z" fill="#e0523f"/>`);
const keep = g(322, 150, 1.1, `<path d="M-26 34v-66h52v66z" fill="#b5aecb"/><path d="M4 34v-66h22v66z" fill="#8d84aa" stroke="none"/><path d="M-32-30v-18h12v8h12v-8H8v8h12v-8h12v18z" fill="#cfc9e0"/><path d="M-9 34V14a9 9 0 0 1 18 0v20z" fill="#3a2548"/><path d="M0-48v-32M0-80l28 9-28 9z" fill="#7d4fd0"/>`);
const tavern = g(88, 500, 1, `<path d="M-38 26v-34h76v34z" fill="#efd6a8"/><path d="M-48-6L-26-42h52L48-6z" fill="#c4543b"/><path d="M6-6l20-36L48-6z" fill="#9c3f2c" stroke="none"/><path d="M-8 26V6h16v20z" fill="#6b4226"/><path d="M-29 3h12v11h-12zM18 3h12v11H18z" fill="#ffe08a"/><path d="M22-40v-16h11v24" fill="#a7a3b4"/>`);
const board = g(92, 220, 1, `<path d="M-26 32v-60M26 32v-60" stroke-width="8" stroke="#6b4226"/><path d="M-36-34h72v40h-72z" fill="#c98f4e"/><path d="M-28-27h26v25h-26z" fill="#fff6dc"/><path d="M6-25h22v17H6z" fill="#ffd45e"/>`);
const gate = g(340, 470, 1, `<path d="M-32 30v-44a32 32 0 0 1 64 0v44H17v-42a17 17 0 0 0-34 0v42z" fill="#94a5b8"/><path d="M-17 30v-42a17 17 0 0 1 34 0v42z" fill="#8ff0e0"/><path d="M-6 22c-6-12 8-14 2-28M6 20c-4-9 5-11 2-20" fill="none" stroke="#fff" stroke-linecap="round"/>`);
const lib = g(210, 566, .92, `<path d="M-42 26v-36h84v36z" fill="#e8e2d2"/><path d="M-50-8L0-40 50-8z" fill="#4b7fb8"/><path d="M-28-6v30M-10-6v30M10-6v30M28-6v30" stroke-width="6" stroke="#a89f88"/><path d="M-48 26h96v8h-96z" fill="#cfc6b0"/>`);
const map = (dim) => `<svg class="sc" viewBox="0 0 430 873"><rect width="430" height="873" fill="#2f7f86"/><g stroke="#4c9ba0" stroke-width="3" stroke-linecap="round" fill="none"><path d="M10 88q9-7 18 0t18 0M372 330q9-7 18 0t18 0M6 640q9-7 18 0t18 0M196 92q9-7 18 0t18 0M4 380q9-7 18 0t18 0"/></g>
<path d="M54 134c52-34 90-8 130-14s70-60 152-44 72 90 66 138 18 92 12 160 18 150-34 196-118 54-184 58-140-10-164-62 4-104 14-156-32-90-26-146 0-104 34-130z" fill="#e9d79c" stroke="${O}" stroke-width="3.500"/>
<path d="M66 148c46-28 82-6 122-12s72-56 142-42 62 80 56 124 18 94 12 160 14 138-32 180-110 48-172 52-130-10-150-56 4-96 14-150-32-88-26-140 4-92 34-116z" fill="#7dba68"/>
<path d="M214 380C150 390 84 420 88 520M214 380c-20-60-90-70-122-130M214 380c60-60 110-110 108-190M214 380c70 30 130 40 136 120M214 380c-8 80-4 120-4 176" fill="none" stroke="#e9d79c" stroke-width="9" stroke-linecap="round" stroke-dasharray="1 15"/>
${hill(246, 178, .8)}${hill(212, 204, 1)}${tree(150, 178)}${tree(170, 192, .8)}${tree(78, 372, .9)}${tree(98, 384, .7)}${tree(378, 270)}${tree(366, 392, .8)}${tree(270, 508)}${tree(286, 524, .8)}${tree(140, 452, .8)}
${keep}${board}${arena}${tavern}${gate}${lib}${dim ? '<rect width="430" height="873" fill="#0d2630" opacity=".86"/>' : ""}</svg>`;
const homeC = () => `${map()}
<div class="abs row" style="left:16px;right:16px;top:18px;justify-content:space-between"><span style="font-size:31px;font-weight:700;letter-spacing:-.01em">Duel Deck</span><span class="row" style="gap:16px;font-size:17px"><span class="row" style="gap:6px"><span style="color:#ffd27a">${I("star")}</span>Level 14</span><span style="font-size:25px">${I("gear")}</span></span></div>
${U("knight", 176, 326, 100)}${U("berserker", 254, 326, 100, "enemy")}
<div class="pl on" style="left:214px;top:410px">The Arena</div><div class="pl" style="left:322px;top:196px">Gauntlet<small>Best: 5 of 8</small></div><div class="pl" style="left:92px;top:260px">Daily fight<small>New today</small></div><div class="pl" style="left:88px;top:534px">Tavern<small>Friends</small></div><div class="pl" style="left:336px;top:508px">Ghost gate</div><div class="pl" style="left:210px;top:604px">Library</div>
<div class="pane" style="height:190px"><div style="font-size:27px;line-height:1.1;font-weight:700">The Arena</div><div style="font-size:16.500px;color:#b5d8d0;margin:5px 0 16px">Round 6 vs Normal. You lead 200 to 171.</div><div class="row" style="gap:10px"><span class="btn" style="flex:1.7;height:64px">${I("play", "font-size:20px")}Continue</span><span class="btn q" style="flex:1;height:64px">New match</span></div></div>`;
const setupC = () => `${map(1)}<div class="abs row" style="left:22px;right:22px;top:24px;justify-content:space-between;font-size:18px;color:#b5d8d0"><span>The Arena</span><span>Back to map</span></div>
<div class="abs say" style="left:22px;right:14px;top:74px">Fight a <u>Normal</u> CPU<br>at <u>200 health</u>, with<br>levels up to <u>10</u> and<br><u>every extra</u> on.</div>
<div class="abs" style="left:14px;right:14px;top:318px;background:#12323d;border-radius:16px;padding:14px 10px 10px"><div style="font-size:16px;color:#b5d8d0;padding:0 14px 8px">Who do you fight?</div>
${[["squire", "Easy", "Picks at random. Good for learning."], ["knight", "Normal", "Fills its row, merges, picks what fits."], ["berserker", "Hard", "Tries every move before choosing."]].map(([u, a, b], i) => `<div class="op${i === 1 ? " on" : ""}" style="height:92px;padding-left:104px">${U(u, 54, 46, 112, "enemy")}<span><b>${a}</b><small>${b}</small></span></div>`).join("")}</div>
<div class="abs" style="left:22px;right:22px;top:668px;font-size:16.500px;color:#b5d8d0;line-height:1.4">Tap any gold word to change it. Your last choices are kept.</div>
<div class="abs btn" style="left:18px;right:18px;top:766px;height:66px;font-size:24px">Start match</div><div class="abs" style="left:0;right:0;top:840px;text-align:center;font-size:14.500px;color:#b5d8d0">This replaces your round 6 match.</div>`;
const buildC = (d) => {
  const W = 98, X = (i) => 13 + i * 102; let h = "";
  const tile = (u, x, y, H, me, q, s) => `<div class="tl" style="left:${x}px;top:${y}px;width:${W}px;height:${H}px;background:${me ? "#2d5f9c" : "#96453f"}">${U(u[0], W / 2, H / 2 - 7, s, me ? "player" : "enemy", { m: u[3] - 1 })}<span class="q">${q}</span>${lv(u[3])}<span class="f" style="text-shadow:0 1px 2px #000,0 0 3px #0009">${st(u[1], u[2])}</span></div>`;
  const hole = (x, y, H, t) => `<div class="tl row" style="left:${x}px;top:${y}px;width:${W}px;height:${H}px;background:#0002;box-shadow:inset 0 0 0 2px #ffffff38;justify-content:center;text-align:center;font-size:14.500px;line-height:1.25">${t}</div>`;
  // Enemy queue: 2nd nearest the front line, so its rows read upwards.
  for (let i = 1; i < 8; i++) { const c = i - 1, y = c < 4 ? 150 : 70, x = X(c % 4); const u = d.foe[i]; h += u ? tile(u, x, y, 76, 0, i + 1, 86) : i === 5 ? hole(x, y, 76, "") : ""; }
  const front = (u, me) => `<div class="tl" style="${me ? "left:13px" : "right:13px"};width:200px;top:233px;height:150px;background:${me ? "#3b7fd0" : "#c9513f"}">${U(u[0], 114, 68, 150, me ? "player" : "enemy", { m: u[3] - 1 })}<div class="abs" style="z-index:1;left:10px;top:6px;font-size:16px;text-shadow:0 1px 3px #000">${NAME[u[0]]}</div>${lv(u[3])}<span class="f" style="font-size:24px;text-shadow:0 1px 3px #000">${st(u[1], u[2])}</span></div>`;
  h += front(d.mine[0], 1) + front(d.foe[0], 0);
  for (let i = 1; i < 8; i++) { const c = i - 1, y = c < 4 ? 390 : 488, x = X(c % 4); const u = d.mine[i]; h += u ? tile(u, x, y, 92, 1, i + 1, 106) : i === d.mine.length ? hole(x, y, 92, `<span>Open slot<br><span class="stat">${I("coin")}${d.slot}</span></span>`) : hole(x, y, 92, I("lock", "font-size:20px;opacity:.55")); }
  h += `<div class="abs" style="left:${X(3)}px;width:98px;top:488px;height:92px;border-radius:12px;background:#12323d;overflow:hidden;box-shadow:inset 0 0 0 2px #f4b942">${C("drillmaster", 66, "margin:4px 16px 0")}<span class="abs" style="left:0;right:0;bottom:0;background:#f4b942;color:#23180a;text-align:center;font-size:13.500px;line-height:1.45">Double time</span></div>`;
  return `<svg class="sc" viewBox="0 0 430 873"><rect width="430" height="873" fill="#12323d"/><path d="M0 62h430v526H0z" fill="#5f9f58"/><path d="M0 62h430v165H0z" fill="#8f9a55"/><path d="M0 227h430v162H0z" fill="#d6bb7e"/></svg>
<div class="abs row" style="left:14px;right:14px;top:10px;height:44px;font-size:22px;gap:12px"><span style="font-size:25px">${I("menu")}</span><span class="stat" style="color:#8cc4ff">${I("heart")}${d.hp[0]}</span><span style="flex:1;text-align:center;font-size:16.500px;line-height:1.15">Round ${d.round}<br><span style="font-size:13.500px;color:#b5d8d0">Levels ${sum(d.mine)} to ${sum(d.foe)}</span></span><span class="stat" style="color:#ff9c8c">${d.hp[1]}${I("heart")}</span></div>${h}
<div class="abs row" style="left:14px;right:14px;top:596px;height:46px;gap:9px;font-size:16px"><span class="stat" style="font-size:25px">${I("coin")}${d.gold}</span><span style="color:#b5d8d0;font-size:14.500px">+${d.inc} next</span><span style="flex:1"></span><span class="row" style="gap:5px;color:#a9efb9">${I("plus")}${d.sup} of 5</span><span class="btn q" style="height:40px;padding:0 15px">Shop</span><span class="btn q" style="height:40px;padding:0 12px">${I("dice")}1</span></div>
<div class="abs row" style="left:13px;right:13px;top:652px;gap:7px">${d.hand.map((u) => `<div class="uc">${U(u[0], 37, 42, 94)}<b>${NAME[u[0]].replace("Golden golem", "Golem")}</b>${st(u[1], u[2])}</div>`).join("")}</div>
<div class="abs row" style="left:13px;right:13px;top:796px;height:58px;gap:9px"><span class="btn q" style="width:62px;height:58px;font-size:23px">${I("undo")}</span><span class="btn" style="flex:1;height:58px;font-size:25px">Battle</span></div>`;
};

const D = {
  A: ["A. Camp at dusk", "Closest to today. Your units wait round a fire, one big button carries on, four tabs hold the rest. The board keeps its rows.",
    { home: [homeA, "Home", "Continue first, four modes, tabs under your thumb. The Gauntlet gets its own tab."], setup: [setupA, "Setup", "One sheet for CPU, online and one phone. The rules fold into one line."], build: [() => buildA(EARLY), "Build, round 6", "Same rows as now, one line each, with bigger units and cards."], late: [() => buildA(LATE), "Build, full rows", "The enemy queue has to fold to a strip, as it does today."] }],
  B: ["B. Toybox", "Bright and chunky, with the units' own dark outline round everything. The board becomes two columns facing each other.",
    { home: [homeB, "Home", "Every mode is a picture you can tap. Three tabs."], setup: [setupB, "Setup", "A fight poster. The opponent changes as you tap Easy, Normal or Hard."], build: [() => buildB(EARLY), "Build, round 6", "You on the left, the enemy on the right, fronts on top. Second faces second."], late: [() => buildB(LATE), "Build, full rows", "All 16 units fit with no folding."] }],
  C: ["C. Realm map", "The menu is a place: tap a building to see what's there. No tabs. The board is a field of tiles.",
    { home: [homeC, "Home", "Six places, and one panel for the one you picked."], setup: [setupC, "Setup", "The match is a sentence. Tap a gold word to change it."], build: [() => buildC(EARLY), "Build, round 6", "Big tiles, numbered in fighting order. The commander stands with your army."], late: [() => buildC(LATE), "Build, full rows", "All 16 units fit with no folding."] }],
};
const q = new URLSearchParams(location.search), root = document.getElementById("root");
if (q.get("d")) { document.body.classList.add("solo"); root.innerHTML = `<div class="ph ${q.get("d")}">${D[q.get("d")][2][q.get("s") ?? "home"][0]()}</div>`; }
else root.innerHTML = Object.entries(D).map(([k, [t, p, s]]) => `<section class="dir" id="${k}"><h2>${t}</h2><p>${p}</p><div class="phones">${Object.values(s).map(([f, n, c]) => `<figure><div class="ph ${k}">${f()}</div><figcaption><b>${n}.</b> ${c}</figcaption></figure>`).join("")}</div></section>`).join("");
const draw = () => document.querySelectorAll("canvas.u").forEach((c) => {
  const s = parseFloat(c.style.width), r = 2, x = c.getContext("2d"), m = +c.dataset.m;
  c.width = c.height = s * r; x.setTransform(r, 0, 0, r, 0, 0);
  drawCharacter(x, { key: c.dataset.k, side: c.dataset.side, cx: s / 2, cy: s / 2, size: s * c.dataset.f, time: 0, pose: "idle", t: 0, seed: 1, merges: m, mastered: m >= 9, masteredArt: m >= 9 });
});
onChibiReady(draw); preloadChibi().then(draw); draw();
// Art is rasterised the first time a unit is drawn, so draw again as it arrives.
let n = 0; const again = setInterval(() => { draw(); if (++n > 12) { clearInterval(again); document.title += " ready"; } }, 300);
