// Shared by themes2.html: helpers, shape generators, the first five stages and phone chrome.
// Five whole-game looks for the same game: each theme owns its background,
// bricks, projectiles, aim guide, HUD and tray. Static mockups, no game logic.
const W = 393, H = 852, DPR = 2;
const SANS = 'system-ui,-apple-system,"SF Pro Display",sans-serif';
const G = { x0: 12, y0: 118 }, FLOOR = 716, RIGHT = 381;

// ---------- helpers ----------
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function hex2rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
const rgb2hex = (r, g, b) => '#' + ((1 << 24) | (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b)).toString(16).slice(1);
function mix(a, b, t) { const A = hex2rgb(a), B = hex2rgb(b); return rgb2hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
const shade = (h, amt) => amt < 0 ? mix(h, '#000000', -amt) : mix(h, '#ffffff', amt);
function text(ctx, s, x, y, o = {}) {
  const { size = 14, weight = 700, color = '#fff', align = 'left', base = 'alphabetic', alpha = 1, spacing = 0, font = SANS, glow = 0, stroke = null, strokeW = 3 } = o;
  ctx.save(); ctx.globalAlpha = alpha; ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = base; if (spacing) ctx.letterSpacing = spacing + 'px';
  if (stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = strokeW; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); }
  if (glow) { ctx.shadowColor = color; ctx.shadowBlur = glow; }
  ctx.fillStyle = color; ctx.fillText(s, x, y); ctx.restore();
}
function star(ctx, x, y, r, points, color, inner = 0.45) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / points, d = i % 2 ? r * inner : r; ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}
function heartPath(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 16, s / 16);
  ctx.beginPath(); ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-9, 0, -9, -8, -4.5, -8); ctx.bezierCurveTo(-2, -8, 0, -6.5, 0, -4.5);
  ctx.bezierCurveTo(0, -6.5, 2, -8, 4.5, -8); ctx.bezierCurveTo(9, -8, 9, 0, 0, 6); ctx.closePath();
  ctx.restore();
}
function rng(seed) { let s = seed; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }

// ---------- shapes ----------
function rotPts(pts, [ox, oy], a) { if (!a) return pts; const c = Math.cos(a), s = Math.sin(a); return pts.map(([x, y]) => [ox + (x - ox) * c - (y - oy) * s, oy + (x - ox) * s + (y - oy) * c]); }
const rectPts = (x, y, w, h, rot = 0) => rotPts([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], [x + w / 2, y + h / 2], rot);
function ngon(cx, cy, r, n, rot = 0) { const p = []; for (let i = 0; i < n; i++) { const a = rot + i * 2 * Math.PI / n; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; }
const circlePts = (cx, cy, r) => ngon(cx, cy, r, Math.max(18, Math.round(r * 1.8)));
function arcPts(cx, cy, r1, r2, a0, a1) {
  const n = Math.max(4, Math.ceil(Math.abs(a1 - a0) * r2 / 5)), p = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * r2, cy + Math.sin(a) * r2]); }
  for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * r1, cy + Math.sin(a) * r1]); }
  return p;
}
function petalPts(bx, by, len, wid, ang, t0 = 0, t1 = 1) {
  const n = 14, L = [], R = [];
  for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n, w = wid / 2 * Math.pow(Math.sin(Math.PI * t), 0.7); L.push([t * len, -w]); R.push([t * len, w]); }
  const c = Math.cos(ang), s = Math.sin(ang);
  return [...L, ...R.reverse()].map(([x, y]) => [bx + x * c - y * s, by + x * s + y * c]);
}
function centroid(p) {
  let a = 0, x = 0, y = 0;
  for (let i = 0; i < p.length; i++) { const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % p.length], f = x0 * y1 - x1 * y0; a += f; x += (x0 + x1) * f; y += (y0 + y1) * f; }
  if (Math.abs(a) < 1e-6) return p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]);
  return [x / (3 * a), y / (3 * a)];
}
function pathOf(p) { const path = new Path2D(); p.forEach(([x, y], i) => i ? path.lineTo(x, y) : path.moveTo(x, y)); path.closePath(); return path; }
function bbox(b) { return b.bb || (b.bb = b.pts.reduce((m, [x, y]) => [Math.min(m[0], x), Math.min(m[1], y), Math.max(m[2], x), Math.max(m[3], y)], [1e9, 1e9, -1e9, -1e9])); }
const center = b => b.at || b.c || (b.c = centroid(b.pts));
function inPoly(x, y, p) { let ins = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins; } return ins; }
function segD2(x, y, [ax, ay], [bx, by]) { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0; return (x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2; }
function hitAny(bricks, x, y, rad) {
  for (const b of bricks) {
    const bb = bbox(b);
    if (x < bb[0] - rad - 2 || x > bb[2] + rad + 2 || y < bb[1] - rad - 2 || y > bb[3] + rad + 2) continue;
    if (inPoly(x, y, b.pts)) return true;
    for (let i = 0; i < b.pts.length; i++) if (segD2(x, y, b.pts[i], b.pts[(i + 1) % b.pts.length]) < (rad + 1.2) ** 2) return true;
  }
  return false;
}
function castShapes(x, y, ang, bricks, bounces = 1, rad = 6) {
  let dx = Math.cos(ang), dy = Math.sin(ang), len = 0, b = 0;
  const pts = [[x, y]], L = G.x0 + rad, R = RIGHT - rad, T = G.y0 + rad;
  while (len++ < 1400) {
    x += dx; y += dy;
    if (x < L || x > R) { if (b >= bounces) break; x = x < L ? L : R; dx = -dx; pts.push([x, y]); b++; }
    if (y < T) { if (b >= bounces) break; y = T; dy = -dy; pts.push([x, y]); b++; }
    if (hitAny(bricks, x, y, rad)) break;
  }
  pts.push([x, y]); return pts;
}
function dotsAlong(pts, step, start, cb) {
  const segs = []; let total = 0;
  for (let k = 1; k < pts.length; k++) { const l = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); segs.push(l); total += l; }
  let d = start, walked = 0;
  for (let k = 1; k < pts.length; k++) {
    const [ax, ay] = pts[k - 1], [bx, by] = pts[k], l = segs[k - 1];
    while (d < walked + l) { const t = (d - walked) / l; cb(ax + (bx - ax) * t, ay + (by - ay) * t, d / total); d += step; }
    walked += l;
  }
}

// ---------- stages (bricks carry a role; each theme colours by role) ----------
function stageBloom() {
  const C = [196.5, 288], b = [];
  b.push({ pts: circlePts(C[0], C[1], 23), v: 60, role: 'core', type: 'gold', size: 15 });
  for (let i = 0; i < 10; i++) { const a0 = i * Math.PI / 5 + 0.04; b.push({ pts: arcPts(C[0], C[1], 30, 41, a0, a0 + Math.PI / 5 - 0.08), v: 18 + (i % 3) * 3, role: 'ring', color: '#ff9f1c', size: 9 }); }
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 - Math.PI / 2, bx = C[0] + Math.cos(a) * 47, by = C[1] + Math.sin(a) * 47, col = i % 2 ? '#ff6fa8' : '#f15bb5';
    b.push({ pts: petalPts(bx, by, 92, 42, a, 0.03, 0.5), v: 24 - (i % 2) * 4, role: 'petal', color: col, size: 11 });
    b.push({ pts: petalPts(bx, by, 92, 42, a, 0.53, 0.99), v: 14 - (i % 2) * 3, role: 'petal', color: col, size: 11 });
  }
  for (let i = 0; i < 6; i++) { const x = C[0] + Math.sin(i * 0.55) * 7; b.push({ pts: rectPts(x - 7, 438 + i * 27, 14, 23, Math.cos(i * 0.55) * 0.12), v: 8, role: 'stem', color: '#2ec4b6', size: 9 }); }
  for (const [by, ang] of [[492, Math.PI + 0.55], [548, -0.5]]) {
    const bx = C[0] + (ang > 0 ? -6 : 6);
    b.push({ pts: petalPts(bx, by, 86, 34, ang, 0.04, 0.5), v: 12, role: 'leaf', color: '#3ddc97', size: 10 });
    b.push({ pts: petalPts(bx, by, 86, 34, ang, 0.53, 0.98), v: 9, role: 'leaf', color: '#3ddc97', size: 10 });
  }
  return b;
}
function stageOrbit() {
  const C = [196.5, 300], b = [];
  b.push({ pts: circlePts(C[0], C[1], 19), v: 80, role: 'core', type: 'gold', size: 14 });
  const rings = [[26, 38, 6, [], '#4cc9f0'], [44, 56, 10, [3], '#4895ef'], [62, 74, 14, [9, 10], '#7b6cf6'], [80, 92, 18, [0, 1, 13], '#b15cf0'], [98, 110, 22, [5, 6, 7, 17], '#f15bb5']];
  rings.forEach(([r1, r2, n, gaps, color], ri) => {
    const span = 2 * Math.PI / n, off = ri * 0.37;
    for (let i = 0; i < n; i++) {
      if (gaps.includes(i)) continue;
      const a0 = off + i * span + 0.045;
      const type = ri === 1 && i === 7 ? 'tnt' : (ri === 2 && i % 4 === 0 ? 'arm' : undefined);
      b.push({ pts: arcPts(C[0], C[1], r1, r2, a0, a0 + span - 0.09), v: 30 - ri * 4 - (i % 3) * 2, role: 'ring', color, type, size: 9 });
    }
  });
  for (const [x, y, r, n, v] of [[66, 172, 15, 5, 22], [330, 468, 13, 4, 18]]) {
    b.push({ pts: circlePts(x, y, r), v, role: 'moon', color: '#2ec4b6', size: 11 });
    for (let i = 0; i < n; i++) { const a0 = i * 2 * Math.PI / n + 0.08; b.push({ pts: arcPts(x, y, r + 5, r + 11, a0, a0 + 2 * Math.PI / n - 0.16), v: 6, role: 'moonring', color: '#3ddc97', size: 8 }); }
  }
  const R = rng(7);
  for (let i = 0; i < 14; i++) {
    const x = 26 + R() * 341, y = 135 + R() * 470;
    if (Math.hypot(x - C[0], y - C[1]) < 126 || Math.hypot(x - 66, y - 172) < 40 || Math.hypot(x - 330, y - 468) < 38) continue;
    b.push({ pts: ngon(x, y, 9, 4, R() * 0.5), v: 1 + Math.floor(R() * 4), role: 'star', color: '#fff3b0', size: 8 });
  }
  return b;
}
function stageHive() {
  const C = [196.5, 280], r = 17, dx = Math.sqrt(3) * r + 3.5, dy = 1.5 * r + 3, b = [], R = rng(3);
  for (let q = -4; q <= 4; q++) for (let s = -4; s <= 4; s++) {
    const d = Math.max(Math.abs(q), Math.abs(s), Math.abs(q + s));
    if (d > 4 || (d === 4 && R() < 0.3)) continue;
    const x = C[0] + dx * (q + s / 2), y = C[1] + dy * s, mid = d === 0;
    b.push({ pts: ngon(x, y, r, 6, -Math.PI / 2), v: mid ? 50 : 6 + (4 - d) * 6 + Math.floor(R() * 5), role: 'cell', k: (q * 2 + s * 3 + 40) % 5, type: mid ? 'gold' : (R() < 0.07 ? 'tnt' : undefined), color: d % 2 ? '#f4a259' : '#e9a23b', size: mid ? 13 : 10 });
  }
  for (const [x, len] of [[130, 46], [214, 64], [262, 38]]) b.push({ pts: petalPts(x, 410, len, 20, Math.PI / 2, 0.02, 0.98), v: 4, role: 'drip', color: '#ffd166', size: 9, at: [x, 410 + len * 0.58] });
  return b;
}
function stageFortress() {
  const b = [], R = rng(11), A = [196.5, 552], gone = () => R() < 0.13, bh = 14, pitch = 17;
  for (let row = 0; row < 8; row++) {
    const y = 410 + row * pitch, off = row % 2 ? -16.5 : 0;
    for (let x = G.x0 + 4 + off; x < RIGHT - 4; x += 33) {
      const x0 = Math.max(G.x0 + 4, x), x1 = Math.min(RIGHT - 4, x + 30);
      if (x1 - x0 < 10) continue;
      if (Math.hypot((x0 + x1) / 2 - A[0], y + bh / 2 - A[1]) < 70 || (row < 3 && gone())) continue;
      b.push({ pts: rectPts(x0, y, x1 - x0, bh), v: 1 + Math.floor(R() * 6), role: 'wall', color: '#d08c60', size: 9 });
    }
  }
  for (let i = 0; i < 9; i++) { const a0 = Math.PI + i * Math.PI / 9 + 0.03; b.push({ pts: arcPts(A[0], A[1], 48, 64, a0, a0 + Math.PI / 9 - 0.06), v: i === 4 ? 20 : 9, role: i === 4 ? 'key' : 'arch', type: i === 4 ? 'gold' : undefined, color: '#b5654a', size: 9 }); }
  for (const x of [178, 193, 208]) b.push({ pts: rectPts(x - 3, 512, 7, 40), v: null, role: 'bars', type: 'arm' });
  for (const tx of [26, 292]) {
    for (let row = 0; row < 9; row++) {
      const y = 254 + row * pitch, off = row % 2 ? 13 : 0;
      for (let k = 0; k < 3; k++) {
        const x0 = tx + Math.max(0, k * 26 - off), x1 = tx + Math.min(75, k * 26 + 23 - off);
        if (x1 - x0 < 8 || (row >= 3 && row <= 4 && k === 1) || (row < 2 && gone())) continue;
        b.push({ pts: rectPts(x0, y, x1 - x0, bh), v: 2 + Math.floor(R() * 6), role: 'tower', color: '#b5654a', size: 9 });
      }
    }
    b.push({ pts: circlePts(tx + 37.5, 322, 10), v: 12, role: 'window', type: 'arm', size: 9 });
    for (let k = 0; k < 3; k++) b.push({ pts: rectPts(tx + k * 28, 234, 19, 15), v: 4, role: 'crenel', color: '#e0a47a', size: 9 });
  }
  for (let x = 112; x < 284; x += 30) b.push({ pts: rectPts(x, 392, 18, 13), v: 3, role: 'crenel', color: '#e0a47a', size: 8 });
  return b;
}
function stageSerpent() {
  const path = t => [196.5 + 118 * Math.sin(t * 2.2 * Math.PI + 0.35), 150 + t * 420];
  const S = []; for (let i = 0; i <= 2000; i++) S.push(path(i / 2000));
  const radius = k => 16 - Math.min(9, k * 0.42), b = [], body = [[...S[0], 23]];
  let idx = 0, k = 0, prevR = 23;
  while (idx < S.length - 1) {
    const r = radius(k), need = prevR + r + 3;
    let j = idx; while (j < S.length - 1 && Math.hypot(S[j][0] - S[idx][0], S[j][1] - S[idx][1]) < need) j++;
    if (j >= S.length - 1) break;
    body.push([...S[j], r]); idx = j; prevR = r; k++;
  }
  body.slice(1).forEach(([x, y, r], i) => b.push({ pts: circlePts(x, y, r), v: Math.max(2, 22 - i), role: 'body', type: i % 6 === 5 ? 'gold' : undefined, color: i % 2 ? '#2ec4b6' : '#3ddc97', size: r > 11 ? 10 : 8 }));
  const [hx, hy] = body[0];
  b.push({ pts: circlePts(hx, hy, 23), v: 40, role: 'head', color: '#06d6a0', size: 12, at: [hx, hy + 9], eyes: [hx, hy - 8] });
  const R = rng(5), placed = [];
  for (let n = 0; n < 60 && placed.length < 16; n++) {
    const x = 30 + R() * 333, y = 135 + R() * 470;
    if (body.some(([bx, by, br]) => Math.hypot(x - bx, y - by) < br + 26) || placed.some(([px, py]) => Math.hypot(x - px, y - py) < 34)) continue;
    placed.push([x, y]);
    const tri = R() < 0.7;
    b.push({ pts: tri ? ngon(x, y, 13, 3, -Math.PI / 2 + (R() < 0.5 ? 0 : Math.PI)) : ngon(x, y, 11, 4), v: 4 + Math.floor(R() * 9), role: tri ? 'crystal' : 'gem', color: tri ? '#b15cf0' : '#4cc9f0', size: 9 });
  }
  return b;
}

// ---------- shared phone chrome ----------
function statusBar(ctx, color) {
  text(ctx, '9:41', 52, 33, { size: 16, weight: 600, align: 'center', color });
  rr(ctx, W / 2 - 62, 11, 124, 36, 18); ctx.fillStyle = '#000'; ctx.fill();
  ctx.fillStyle = color;
  for (let i = 0; i < 4; i++) { const h = 4 + i * 2.4; rr(ctx, 296 + i * 5, 33 - h, 3, h, 1); ctx.fill(); }
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(328, 33, 3 + i * 3.6, -Math.PI * 0.75, -Math.PI * 0.25); ctx.stroke(); }
  ctx.restore();
  ctx.save(); ctx.globalAlpha = 0.45; rr(ctx, 344, 23, 25, 12, 3.5); ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
  rr(ctx, 346, 25, 19, 8, 2); ctx.fillStyle = color; ctx.fill();
}
function homeBar(ctx, color) { rr(ctx, W / 2 - 67, H - 13, 134, 5, 2.5); ctx.fillStyle = color; ctx.fill(); }
const BT = { std: '#ffffff', heavy: '#ffd166', split: '#06d6a0', bomb: '#ff5d73', fire: '#ff9f1c', pierce: '#7df9ff' };
const NAMES = { std: 'Basic', heavy: 'Heavy', split: 'Splitter', bomb: 'Bomb', fire: 'Ember', pierce: 'Piercer' };

