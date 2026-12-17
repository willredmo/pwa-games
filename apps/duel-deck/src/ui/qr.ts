// A small QR encoder, so a duel's invite link can be scanned off the screen
// without a library or a web service. Byte mode, error correction M, versions
// 1-6 (up to 106 characters: an invite link is 45-70).

/** [data codewords per block…], error-correction codewords per block, by version. */
const BLOCKS: { data: number[]; ec: number }[] = [
  { data: [16], ec: 10 },
  { data: [28], ec: 16 },
  { data: [44], ec: 26 },
  { data: [32, 32], ec: 18 },
  { data: [43, 43], ec: 24 },
  { data: [27, 27, 27, 27], ec: 16 },
];

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = EXP[i + 255] = x;
  LOG[x] = i;
  x <<= 1;
  if (x & 256) x ^= 0x11d;
}
const mul = (a: number, b: number) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

/** Reed-Solomon remainder of `data`, `n` codewords. */
function ecOf(data: number[], n: number): number[] {
  let gen = [1];
  for (let i = 0; i < n; i++) {
    const next = new Array<number>(gen.length + 1).fill(0);
    gen.forEach((g, j) => {
      next[j] ^= g;
      next[j + 1] ^= mul(g, EXP[i]);
    });
    gen = next;
  }
  const rem = new Array<number>(n).fill(0);
  for (const d of data) {
    const f = d ^ rem.shift()!;
    rem.push(0);
    for (let j = 0; j < n; j++) rem[j] ^= mul(gen[j + 1], f);
  }
  return rem;
}

const MASKS: ((r: number, c: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

/** The standard's readability penalty: the mask with the lowest wins. */
function penalty(m: boolean[][]): number {
  const n = m.length;
  let p = 0;
  const lines = [...m, ...m.map((_, c) => m.map((row) => row[c]))];
  for (const line of lines) {
    let run = 1;
    for (let i = 1; i <= n; i++) {
      if (i < n && line[i] === line[i - 1]) run++;
      else {
        if (run >= 5) p += run - 2;
        run = 1;
      }
    }
    const s = line.map((b) => (b ? 1 : 0)).join("");
    for (let i = 0; i + 11 <= n; i++) {
      const w = s.slice(i, i + 11);
      if (w === "10111010000" || w === "00001011101") p += 40;
    }
  }
  let dark = 0;
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      if (m[r][c]) dark++;
      if (r && c && m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) p += 3;
    }
  return p + Math.floor(Math.abs((dark * 100) / (n * n) - 50) / 5) * 10;
}

/** The code's modules, row by row (true = dark), or null if the text is too long. */
export function qrMatrix(text: string): boolean[][] | null {
  const bytes = [...new TextEncoder().encode(text)];
  // 4 bits of mode and 8 of length: two codewords of overhead.
  const v = BLOCKS.findIndex((b) => b.data.reduce((a, n) => a + n, 0) >= bytes.length + 2);
  if (v < 0) return null;
  const spec = BLOCKS[v];
  const total = spec.data.reduce((a, n) => a + n, 0);

  const bits = [0, 1, 0, 0];
  const push = (value: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((value >> i) & 1);
  };
  push(bytes.length, 8);
  for (const b of bytes) push(b, 8);
  push(0, 4);
  const words: number[] = [];
  for (let i = 0; i < bits.length; i += 8) words.push(parseInt(bits.slice(i, i + 8).join(""), 2));
  for (let i = 0; words.length < total; i++) words.push(i % 2 ? 0x11 : 0xec);

  let at = 0;
  const blocks = spec.data.map((n) => words.slice(at, (at += n)));
  const ecs = blocks.map((b) => ecOf(b, spec.ec));
  const stream: number[] = [];
  for (const set of [blocks, ecs])
    for (let i = 0; i < set[0].length; i++) for (const b of set) stream.push(b[i]);

  const n = 21 + v * 4;
  const m = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  const fixed = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  const set = (r: number, c: number, on: boolean) => {
    if (r < 0 || c < 0 || r >= n || c >= n) return;
    m[r][c] = on;
    fixed[r][c] = true;
  };
  for (let i = 0; i < n; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  for (const [r, c] of [[3, 3], [3, n - 4], [n - 4, 3]])
    for (let y = -4; y <= 4; y++)
      for (let x = -4; x <= 4; x++) {
        const d = Math.max(Math.abs(x), Math.abs(y));
        set(r + y, c + x, d !== 2 && d !== 4);
      }
  if (v > 0)
    for (let y = -2; y <= 2; y++)
      for (let x = -2; x <= 2; x++) set(n - 7 + y, n - 7 + x, Math.max(Math.abs(x), Math.abs(y)) !== 1);

  const format = (mask: number) => {
    // Level M is 00, so the data is the mask alone.
    let rem = mask;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537);
    const f = ((mask << 10) | rem) ^ 0x5412;
    const bit = (i: number) => ((f >> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) set(i, 8, bit(i));
    set(7, 8, bit(6));
    set(8, 8, bit(7));
    set(8, 7, bit(8));
    for (let i = 9; i < 15; i++) set(8, 14 - i, bit(i));
    for (let i = 0; i < 8; i++) set(8, n - 1 - i, bit(i));
    for (let i = 8; i < 15; i++) set(n - 15 + i, 8, bit(i));
    set(n - 8, 8, true);
  };
  format(0);

  let k = 0;
  for (let right = n - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        const r = ((right + 1) & 2) === 0 ? n - 1 - i : i;
        if (fixed[r][c]) continue;
        m[r][c] = k < stream.length * 8 && ((stream[k >> 3] >> (7 - (k & 7))) & 1) === 1;
        k++;
      }
  }

  const flip = (mask: number) => {
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (!fixed[r][c] && MASKS[mask](r, c)) m[r][c] = !m[r][c];
  };
  let best = 0;
  let low = Infinity;
  for (let i = 0; i < 8; i++) {
    flip(i);
    format(i);
    const p = penalty(m);
    if (p < low) {
      low = p;
      best = i;
    }
    flip(i);
  }
  flip(best);
  format(best);
  return m;
}
