// Shared by themes2.html and themes3.html: extra geometry and the stages from themes2.
// ---------- extra geometry ----------
const polar = (c, r, a) => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
function shrink(pts, d) {
  const c = centroid(pts), avg = pts.reduce((s, p) => s + Math.hypot(p[0] - c[0], p[1] - c[1]), 0) / pts.length, k = Math.max(0.2, 1 - d / avg);
  return pts.map(p => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]);
}
function subdiv(a, b, c, n) { // barycentric grid: n*n small triangles
  const P = (i, j) => [a[0] + (b[0] - a[0]) * i / n + (c[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * i / n + (c[1] - a[1]) * j / n], out = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) {
    out.push([P(i, j), P(i + 1, j), P(i, j + 1)]);
    if (i + j < n - 1) out.push([P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]);
  }
  return out;
}
function split2(a, b, c) {
  const e = [[a, b, c], [b, c, a], [c, a, b]].sort((x, y) => Math.hypot(y[0][0] - y[1][0], y[0][1] - y[1][1]) - Math.hypot(x[0][0] - x[1][0], x[0][1] - x[1][1]))[0];
  const m = mid(e[0], e[1]); return [[e[0], m, e[2]], [m, e[1], e[2]]];
}
function gothicArch(x0, x1, ySpring) {
  const w = x1 - x0, pts = [];
  for (let i = 0; i <= 10; i++) { const a = Math.PI - i / 10 * Math.PI / 3; pts.push([x1 + w * Math.cos(a), ySpring - w * Math.sin(a)]); }
  for (let i = 1; i <= 10; i++) { const a = Math.PI / 3 - i / 10 * Math.PI / 3; pts.push([x0 + w * Math.cos(a), ySpring - w * Math.sin(a)]); }
  return pts;
}
const luminance = h => { const [r, g, b] = hex2rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
function seeded(b) { const [x, y] = center(b); return rng(Math.floor(x * 13 + y * 7) + 1); }
function wobble(pts, amp, R) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    out.push([a[0] + (R() - 0.5) * amp, a[1] + (R() - 0.5) * amp]);
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let k = 1; k < Math.floor(l / 6); k++) { const t = k / Math.floor(l / 6); out.push([a[0] + (b[0] - a[0]) * t + (R() - 0.5) * amp, a[1] + (b[1] - a[1]) * t + (R() - 0.5) * amp]); }
  }
  return out;
}

// ---------- new stages ----------
function stageGears() {
  const b = [];
  function gear(c, hub, sp, body, nBody, nTeeth, th, v) {
    b.push({ pts: circlePts(c[0], c[1], hub), v: v * 2, role: 'hub', type: 'gold', size: 10 });
    for (let i = 0; i < 3; i++) { const a0 = i * 2 * Math.PI / 3 + 0.5; b.push({ pts: arcPts(c[0], c[1], sp[0], sp[1], a0, a0 + Math.PI / 3), v: v, role: 'spoke', size: 9 }); }
    const span = 2 * Math.PI / nBody;
    for (let i = 0; i < nBody; i++) b.push({ pts: arcPts(c[0], c[1], body[0], body[1], i * span + 0.04, (i + 1) * span - 0.04), v: v + (i % 3), role: 'body', size: 9 });
    const tp = 2 * Math.PI / nTeeth, r0 = body[1] + 3, r1 = r0 + th;
    for (let i = 0; i < nTeeth; i++) { const a = i * tp; b.push({ pts: [polar(c, r0, a - tp * 0.3), polar(c, r1, a - tp * 0.18), polar(c, r1, a + tp * 0.18), polar(c, r0, a + tp * 0.3)], v: Math.max(1, v - 4), role: 'tooth', size: 7, hideNum: true }); }
  }
  gear([150, 255], 15, [19, 34], [38, 54], 10, 16, 12, 12);
  gear([262, 368], 11, [15, 25], [28, 40], 8, 12, 10, 9);
  gear([92, 412], 8, [11, 15], [18, 28], 6, 10, 8, 6);
  for (const [x, y] of [[332, 196], [350, 246], [60, 530], [322, 506], [206, 486]]) b.push({ pts: ngon(x, y, 9, 6), v: 3, role: 'bolt', size: 8 });
  for (let i = 0; i < 7; i++) { const x = 150 + i * 30; b.push({ pts: rectPts(x, 566, 26, 13), v: 5, role: 'rack', size: 8 }); b.push({ pts: rectPts(x + 9, 555, 8, 8), v: 2, role: 'tooth', size: 6, hideNum: true }); }
  return b;
}
function stageRose() {
  const C = [196.5, 288], b = [];
  b.push({ pts: circlePts(C[0], C[1], 16), v: 70, role: 'core', type: 'gold', size: 12 });
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 - Math.PI / 2, base = polar(C, 21, a);
    b.push({ pts: petalPts(base[0], base[1], 54, 30, a, 0.03, 0.5), v: 22, role: i % 2 ? 'petalB' : 'petalA', size: 9 });
    b.push({ pts: petalPts(base[0], base[1], 54, 30, a, 0.53, 0.98), v: 16, role: i % 2 ? 'petalA' : 'petalB', size: 9 });
  }
  for (let i = 0; i < 16; i++) { const a0 = i * Math.PI / 8 + 0.04; b.push({ pts: arcPts(C[0], C[1], 77, 91, a0, a0 + Math.PI / 8 - 0.08), v: 14, role: 'ring', size: 8 }); }
  for (let i = 0; i < 16; i++) { const p = polar(C, 105, i * Math.PI / 8 + Math.PI / 16); b.push({ pts: circlePts(p[0], p[1], 10), v: 10, role: i % 2 ? 'roundelA' : 'roundelB', size: 8 }); }
  for (let i = 0; i < 24; i++) { const a0 = i * Math.PI / 12 + 0.03; b.push({ pts: arcPts(C[0], C[1], 120, 132, a0, a0 + Math.PI / 12 - 0.06), v: 8, role: i % 2 ? 'outerA' : 'outerB', size: 8 }); }
  for (const [x0, x1, ys] of [[66, 130, 500], [170, 223, 486], [263, 327, 500]]) {
    b.push({ pts: shrink(gothicArch(x0, x1, ys), 2.5), v: 12, role: 'archhead', size: 9, at: [(x0 + x1) / 2, ys - (x1 - x0) * 0.32] });
    const cols = 2, rows = 3, pw = (x1 - x0) / cols, ph = (612 - ys) / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) b.push({ pts: rectPts(x0 + c * pw + 1.5, ys + r * ph + 3, pw - 3, ph - 3), v: 6 + r * 2, role: 'pane' + ((r + c) % 3), size: 8 });
  }
  return b;
}
function stageJelly() {
  const C = [196.5, 252], b = [];
  [[14, 30, 4], [34, 52, 6], [56, 76, 8], [80, 98, 10]].forEach(([r1, r2, n], ri) => {
    const span = Math.PI / n;
    for (let i = 0; i < n; i++) b.push({ pts: arcPts(C[0], C[1], r1, r2, Math.PI + i * span + 0.04, Math.PI + (i + 1) * span - 0.04), v: 26 - ri * 5, role: 'bell' + (ri % 2), size: 9 });
  });
  for (let i = 0; i < 9; i++) b.push({ pts: circlePts(104 + i * 23, 263, 9.5), v: 6, role: 'rim', size: 8 });
  for (const [x, ang] of [[184, Math.PI / 2 + 0.12], [209, Math.PI / 2 - 0.12]]) for (const [t0, t1] of [[0.02, 0.34], [0.36, 0.66], [0.68, 0.98]]) b.push({ pts: petalPts(x, 276, 120, 22, ang, t0, t1), v: 8, role: 'arm', size: 8 });
  for (const [k, x0] of [[0, 112], [1, 140], [2, 162], [3, 231], [4, 253], [5, 281]]) {
    for (let i = 0; i < 14; i++) { const y = 286 + i * 16.5, x = x0 + Math.sin(i * 0.55 + k) * 9; b.push({ pts: circlePts(x, y, 6.2 - i * 0.15), v: 1 + (i < 5 ? 2 : i < 9 ? 1 : 0), role: 'tentacle', size: 7, hideNum: i % 2 === 1 }); }
  }
  for (const [x, y, r] of [[56, 152], [330, 170], [348, 300], [42, 330], [330, 430]].map(([x, y], i) => [x, y, 9 + (i % 3) * 2])) b.push({ pts: circlePts(x, y, r), v: 2, role: 'bubble', size: 8 });
  b.push({ pts: ngon(56, 600, 1, 10).map((p, i) => polar([56, 600], i % 2 ? 8 : 20, i * Math.PI / 5 - Math.PI / 2)), v: 9, role: 'starfish', size: 9 });
  b.push({ pts: ngon(340, 590, 1, 10).map((p, i) => polar([340, 590], i % 2 ? 7 : 17, i * Math.PI / 5 - Math.PI / 2 + 0.3)), v: 7, role: 'starfish', size: 9 });
  return b;
}
function stageCrane() {
  const b = [], tris = [];
  const add = (t, role) => tris.push([t, role]);
  add([[140, 335], [196, 305], [196, 362]], 'body'); add([[196, 305], [252, 335], [196, 362]], 'body');
  for (const t of subdiv([150, 322], [196, 305], [98, 140], 2)) add(t, 'wingL');
  for (const t of subdiv([196, 305], [246, 322], [300, 128], 2)) add(t, 'wingR');
  for (const t of split2([142, 334], [58, 190], [156, 322])) add(t, 'neck');
  add([[58, 190], [34, 226], [70, 204]], 'head');
  for (const t of split2([250, 322], [352, 196], [262, 336])) add(t, 'tail');
  tris.forEach(([t, role], i) => b.push({ pts: shrink(t, 2.2), v: role === 'body' ? 30 : role === 'head' ? 14 : 18 - (i % 4) * 2, role, size: 9 }));
  for (const [x, y, k] of [[86, 520, 0], [300, 486, 1], [206, 590, 2]]) {
    b.push({ pts: [[x - 24, y], [x + 24, y], [x + 16, y + 12], [x - 16, y + 12]], v: 6, role: 'boat' + k, size: 8 });
    b.push({ pts: shrink([[x + 1, y - 3], [x + 1, y - 36], [x + 22, y - 3]], 1), v: 4, role: 'sail' + k, size: 8, at: [x + 8, y - 12] });
    b.push({ pts: shrink([[x - 3, y - 3], [x - 3, y - 26], [x - 20, y - 3]], 1), v: 3, role: 'sail' + k, size: 8, at: [x - 9, y - 10] });
  }
  const R = rng(31);
  for (const [x, y] of [[330, 280], [40, 300], [250, 420], [120, 440], [350, 380], [60, 620]]) b.push({ pts: ngon(x, y, 9, 4, R()), v: 2, role: 'confetti' + Math.floor(R() * 3), size: 8 });
  return b;
}
function stageComposition() {
  const b = [], C1 = [132, 236];
  b.push({ pts: circlePts(C1[0], C1[1], 20), v: 40, role: 'red', size: 12 });
  for (const [r1, r2, n] of [[24, 44, 6], [48, 68, 10]]) for (let i = 0; i < n; i++) { const s = 2 * Math.PI / n; b.push({ pts: arcPts(C1[0], C1[1], r1, r2, i * s + 0.04, (i + 1) * s - 0.04), v: r1 < 30 ? 18 : 12, role: 'red', size: 9 }); }
  const C2 = [302, 266];
  for (const [r1, r2, n] of [[4, 26, 2], [30, 48, 4], [52, 70, 6]]) for (let i = 0; i < n; i++) { const s = Math.PI / n; b.push({ pts: arcPts(C2[0], C2[1], r1, r2, Math.PI + i * s + 0.04, Math.PI + (i + 1) * s - 0.04), v: 14 - r1 / 6 | 0, role: 'yellow', size: 9 }); }
  for (const t of subdiv([206, 548], [374, 548], [290, 382], 3)) b.push({ pts: shrink(t, 2), v: 10, role: 'blue', size: 9 });
  for (let i = 0; i < 7; i++) b.push({ pts: rectPts(20 + i * 30, 332, 27, 14), v: 6, role: 'black', size: 8 });
  for (let i = 0; i < 7; i++) b.push({ pts: rectPts(30, 380 + i * 26, 15, 23), v: 5, role: 'black', size: 8 });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) b.push({ pts: rectPts(72 + c * 26, 420 + r * 26, 22, 22), v: 4, role: (r + c) % 2 ? 'red' : 'black', size: 8 });
  for (let i = 0; i < 5; i++) b.push({ pts: circlePts(214 + i * 30, 612, 10), v: 3, role: i % 2 ? 'yellow' : 'black', size: 8 });
  return b;
}
function stageGeode() {
  const C = [196.5, 300], b = [], R = rng(17);
  b.push({ pts: ngon(C[0], C[1], 11, 6, -Math.PI / 2), v: 60, role: 'core', type: 'gold', size: 10 });
  for (let i = 0; i < 6; i++) { const p = polar(C, 22, i * Math.PI / 3 + Math.PI / 6); b.push({ pts: ngon(p[0], p[1], 11, 6, -Math.PI / 2), v: 24, role: 'cluster', size: 9 }); }
  for (let i = 0; i < 13; i++) {
    const a = i * 2 * Math.PI / 13 + (R() - 0.5) * 0.22, L = 70 + R() * 55, w = 22 + R() * 8, u = [Math.cos(a), Math.sin(a)], n = [-u[1], u[0]], d0 = 38;
    const P = (d, s) => [C[0] + u[0] * d + n[0] * s, C[1] + u[1] * d + n[1] * s];
    const bl = P(d0, -w * 0.3), br = P(d0, w * 0.3), ml = P(d0 + L * 0.45, -w / 2), mr = P(d0 + L * 0.45, w / 2), tip = P(d0 + L, 0);
    b.push({ pts: shrink([bl, ml, mr, br], 1.5), v: 20, role: 'shard', origin: C, size: 9 });
    b.push({ pts: shrink([ml, tip, mr], 1.5), v: 12, role: 'shard', origin: C, size: 9 });
  }
  for (const [x, y, r] of [[52, 560, 15], [120, 610, 12], [282, 600, 14], [346, 548, 12], [196, 520, 11]]) b.push({ pts: ngon(x, y, r, 5, R()).map(p => [p[0] + (R() - 0.5) * 5, p[1] + (R() - 0.5) * 5]), v: 7, role: 'rock', size: 9 });
  return b;
}
function stageKoi() {
  const C = [196.5, 320], b = [], R0 = 100;
  function koi(a0, role) {
    let a = a0, r = 19, k = 0;
    const segs = [];
    while (r > 6.5) { segs.push([polar(C, R0, a), r]); const nr = 19 - (k + 1) * 1.9; a += (r + nr + 3) / R0; r = nr; k++; }
    segs.forEach(([p, rad], i) => b.push({ pts: circlePts(p[0], p[1], rad), v: i === 0 ? 36 : Math.max(3, 20 - i * 2), role, size: i === 0 ? 11 : 9, eyes: i === 0 ? polar(p, 9, a0 - Math.PI / 2 - 0.5) : null }));
    const [tp] = segs[segs.length - 1], back = a + Math.PI / 2;
    for (const s of [-0.45, 0.45]) b.push({ pts: petalPts(tp[0], tp[1], 34, 17, back + s, 0.12, 0.98), v: 4, role: role + 'Fin', size: 8 });
    const [fp] = segs[1];
    for (const s of [0, Math.PI]) b.push({ pts: petalPts(fp[0], fp[1], 28, 13, a0 + s + 0.6, 0.3, 0.98), v: 4, role: role + 'Fin', size: 8 });
  }
  koi(-Math.PI * 0.85, 'koiA'); koi(Math.PI * 0.15, 'koiB');
  for (const [x, y, r, a0] of [[62, 160, 26, 0.4], [334, 172, 22, 2.2], [68, 548, 26, 4.1], [328, 566, 24, 1.1]]) {
    const span = (2 * Math.PI - 0.55) / 3;
    for (let i = 0; i < 3; i++) b.push({ pts: arcPts(x, y, 3, r, a0 + i * span + 0.03, a0 + (i + 1) * span - 0.03), v: 5, role: 'pad', size: 8 });
  }
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 - Math.PI / 2; b.push({ pts: petalPts(196.5, 568, 26, 15, a, 0.18, 0.98), v: 3, role: 'lotus', size: 8 }); }
  b.push({ pts: circlePts(196.5, 568, 5), v: null, role: 'lotusC', type: 'gold' });
  return b;
}

function hexA(h, a) { const [r, g, b] = hex2rgb(h); return `rgba(${r},${g},${b},${a})`; }
function roundPts(x, y, w, h, r) { const p = []; const corners = [[x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI]]; for (const [cx, cy, a0] of corners) for (let i = 0; i <= 6; i++) { const a = a0 + i / 6 * Math.PI / 2; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; }
