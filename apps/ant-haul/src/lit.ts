import { hexToRgb } from "./color";
import type { Picture } from "./levels";
import { useModel } from "./raymarch";
import type { Layout } from "./sim";

// Real light for the board. The whole scene (blocks, wooden frame, dock wells,
// the burrow's mound) is one height map that a WebGL shader looks at from a
// slight angle and lights from the top left: bevels catch the light, blocks
// cast shadows on each other and on cleared ground, corners darken.
//
// It's never drawn live. The result is copied into the board's 2D canvas, and
// afterwards only the few pixels round a taken block are drawn again.

const FRAG = `
precision highp float;
varying vec2 uv;
uniform sampler2D uGrid;   // a block per texel: its colour, alpha 0 where it's gone
uniform vec2 uN;           // blocks across and down
uniform vec3 uB;           // the picture's corner, and a block's size
uniform vec4 uRect;        // the patch being drawn
uniform vec4 uDock;        // first slot's left, step, middle y, size
uniform vec2 uHole;
uniform float uSlots, uScene, uShow, uPx;

const float TILT = .5;     // how far height slides things up the screen
const vec3 L = vec3(-.42, -.6, .68);

float hash(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
}
float rbox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float bevel(float d, float r){ float e = clamp(d / r, 0., 1.); return sqrt(e * (2. - e)); }
vec4 grid(vec2 i){
  if (i.x < 0. || i.y < 0. || i.x >= uN.x || i.y >= uN.y) return vec4(0.);
  return texture2D(uGrid, (i + .5) / uN);
}

float blockH(vec2 p){
  vec2 c = (p - uB.xy) / uB.z, i = floor(c);
  if (grid(i).a < .5) return 0.;
  float d = -rbox(fract(c) - .5, vec2(.43), .13);
  if (d <= 0.) return 0.;
  // Straight sides, a round shoulder, and a top that's very slightly domed.
  return uB.z * (.4 + .34 * bevel(d, .2) + .07 * bevel(d, .43)) * (.96 + .08 * hash(i));
}
float frameD(vec2 p, float pad, float r){ vec2 h = uN * uB.z * .5; return rbox(p - uB.xy - h, h + pad, r); }

float sceneH(vec2 p){
  if (uScene < .5) return 0.;
  float a = frameD(p, 16., 17.);
  if (a < 0.) {
    float b = frameD(p, 5., 8.);
    return b > 0. ? 4. + 4. * bevel(min(-a, b), 4.5) : 0.;
  }
  vec2 q = (p - uHole) / vec2(37., 19.);
  float r = length(q);
  if (r < 1.) return 5. * smoothstep(1., .76, r) + (noise(p * .55) - .5) * 2.4 * smoothstep(1., .85, r);
  float x = p.x - uDock.x, s = floor(x / uDock.y);
  if (s >= 0. && s < uSlots) {
    float w = -rbox(vec2(x - (s + .5) * uDock.y, p.y - uDock.z), vec2(uDock.w * .5 + 1.), 11.);
    if (w > 0.) return -5. * bevel(w, 2.);
    if (w > -3.) return 1.3 * bevel(w + 3., 3.);
  }
  return 0.;
}
float height(vec2 p, float blocks){ float s = sceneH(p); return s == 0. ? blocks * blockH(p) : s; }

vec4 look(vec2 s){
  // Down the line of sight until it meets the surface: strides, then halving.
  // (One height() per loop: every place it's written is compiled in full, and
  // iPhones froze for many seconds on a version that wrote it out often.)
  float hi = 9., lo = -5.4, h = 9.;
  bool hit = false;
  for (int i = 0; i < 25; i++) {
    bool solid = height(vec2(s.x, s.y + TILT * h), uShow) >= h;
    if (solid) { lo = h; hit = true; } else hi = h;
    h = hit ? (hi + lo) * .5 : h - .72;
  }
  h = lo;
  vec2 p = vec2(s.x, s.y + TILT * h);
  float e = .3;
  vec3 n = vec3(0., 0., 2. * e);
  for (int i = 0; i < 4; i++) {
    float a = i < 2 ? 1. : 0., b = i == 0 || i == 2 ? 1. : -1.;
    vec2 d = vec2(a, 1. - a) * b;
    n.xy -= d * height(p + d * e, uShow);
  }
  n = normalize(n);

  // First ten steps: walk towards the sun and see what's in the way; further
  // off is softer. Last eight: how closed in it is all round.
  float dark = 0., shut = 0.;
  for (int i = 0; i < 18; i++) {
    float f = float(i), t = (f + 1.) * 1.15, a = f * .7854 + .39, r = mod(f, 2.) < .5 ? 2.2 : 5.;
    bool sunny = i < 10;
    float up = height(p + (sunny ? L.xy * t : vec2(cos(a), sin(a)) * r), 1.) - h;
    if (sunny) dark = max(dark, (up - L.z * t - .15) / (.35 + t * .16));
    else shut += clamp(up / (r + 1.), 0., 1.);
  }
  float sun = 1. - clamp(dark, 0., 1.);
  float sky = 1. - .85 * shut / 8.;

  float ndl = max(dot(n, L), 0.) * sun;
  vec3 v = normalize(vec3(0., TILT, 1.));
  float spec = max(dot(n, normalize(L + v)), 0.);
  vec3 light = vec3(.40, .42, .47) * (.62 + .38 * n.z) * sky + vec3(.93, .87, .78) * ndl + vec3(.10, .07, .05) * max(n.y, 0.);

  vec2 c = floor((p - uB.xy) / uB.z);
  vec4 g = grid(c);
  bool block = uShow > .5 && g.a > .5 && h > .05;
  vec3 col; float gloss = 0.;
  if (block) {
    col = pow(g.rgb, vec3(2.2)) * (.95 + .1 * hash(c + 7.));
    // Coloured light bounces about between blocks, so their sides stay rich.
    light += (.5 + .5 * col / (max(col.r, max(col.g, col.b)) + .01)) * .16 * (1. - n.z);
    gloss = 1.;
  } else if (uScene > .5 && frameD(p, 16., 17.) < 0.) {
    if (frameD(p, 5., 8.) > 0.) {                                   // wooden frame
      vec2 q = abs(p - uB.xy - uN * uB.z * .5) - uN * uB.z * .5;
      vec2 w = q.x > q.y ? p.yx : p.xy;
      float grain = noise(w * vec2(.05, .9) + 9.) * .6 + noise(w * vec2(.16, 2.6)) * .4;
      col = mix(vec3(.40, .185, .07), vec3(.70, .39, .18), grain);
      gloss = .45;
    } else {                                                        // the tray, with a faint print where each block sat
      col = pow(vec3(.80, .70, .575), vec3(2.2));
      col *= .97 + .06 * noise(p * 1.7);
      if (g.a > .001 || (c.x >= 0. && c.y >= 0. && c.x < uN.x && c.y < uN.y)) col *= 1. - .1 * smoothstep(.0, .06, -rbox(fract((p - uB.xy) / uB.z) - .5, vec2(.36), .12));
    }
  } else if (uScene > .5 && h > .2 && length((p - uHole) / vec2(37., 19.)) < 1.) {
    col = mix(vec3(.17, .075, .03), vec3(.42, .22, .10), noise(p * .8) * .7 + noise(p * 2.3) * .3); // earth
  } else if (uScene > .5 && (h < -.3 || (h > .1 && p.y > uDock.z - uDock.w))) {
    col = h < -.3 ? vec3(.42, .27, .15) : vec3(.72, .52, .33);      // dock wells and their lips
  } else {
    // Open ground is left clear, with only shadow on it, so the page shows through.
    float full = .40 + .87 * L.z, now = .40 * sky + .87 * L.z * sun;
    float a = clamp(1. - now / full, 0., 1.) * .62;
    return vec4(vec3(.17, .08, .03) * a, a);
  }
  vec3 o = col * light * 1.06;
  o += gloss * sun * (pow(spec, 38.) * .34 + pow(spec, 9.) * .035);
  return vec4(pow(clamp(o, 0., 1.), vec3(1. / 2.2)), 1.);
}

void main(){
  vec2 s = uRect.xy + vec2(uv.x * .5 + .5, .5 - uv.y * .5) * uRect.zw;
  vec4 o = vec4(0.);
  vec2 d = vec2(-.125, -.375);                                      // four samples a pixel, on a turned square
  for (int i = 0; i < 4; i++) { o += look(s + d * uPx); d = vec2(-d.y, d.x); }
  gl_FragColor = o * .25;
}`;
const UNIFORMS = ["uGrid", "uN", "uB", "uRect", "uDock", "uHole", "uSlots", "uScene", "uShow", "uPx"];

/** Big jobs go in strips this high: the shared WebGL canvas stays small, so copying from it stays quick. */
const STRIP = 320;

/** Start compiling early (the menu does), so a level's first frame has it. */
export const litReady = () => useModel("lit", () => FRAG, UNIFORMS, 1, 1, false) !== null;

const textures = new WeakMap<WebGLRenderingContext, WebGLTexture>();
let texels = new Uint8Array(0);

export interface Lit {
  pic: Picture;
  cells: ArrayLike<number>;
  /** Where things are; without `hole` and `slotX` only the blocks are drawn, on clear ground. */
  layout: Pick<Layout, "bx" | "by" | "cell"> & Partial<Layout>;
  /** False to draw everything but the blocks, which still cast their shadows (sprite styles). */
  blocks: boolean;
  /** Device pixels per world unit, and the world's origin in device pixels. */
  k: number;
  ox: number;
  oy: number;
}

/** Light the patch (x, y, w, h), in whole device pixels, into `ctx`. False if the shader isn't ready or there's no WebGL. */
export function drawLit(ctx: CanvasRenderingContext2D, s: Lit, x: number, y: number, w: number, h: number): boolean {
  if (w <= 0 || h <= 0) return true;
  const m = useModel("lit", () => FRAG, UNIFORMS, w, Math.min(h, STRIP), false);
  if (!m) return false;
  const { gl, canvas, loc } = m;
  const { pic, layout: L, k } = s;
  let tex = textures.get(gl);
  if (!tex) {
    tex = gl.createTexture()!;
    textures.set(gl, tex);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v);
  }
  const n = pic.w * pic.h;
  if (texels.length !== n * 4) texels = new Uint8Array(n * 4);
  const rgb = pic.colors.map(hexToRgb);
  for (let i = 0; i < n; i++) {
    const c = s.cells[i];
    const on = c >= 0;
    texels[i * 4] = on ? rgb[c][0] : 0;
    texels[i * 4 + 1] = on ? rgb[c][1] : 0;
    texels[i * 4 + 2] = on ? rgb[c][2] : 0;
    texels[i * 4 + 3] = on ? 255 : 0;
  }
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, pic.w, pic.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, texels);
  gl.uniform1i(loc.uGrid, 0);
  gl.uniform2f(loc.uN, pic.w, pic.h);
  gl.uniform3f(loc.uB, L.bx, L.by, L.cell);
  gl.uniform1f(loc.uShow, s.blocks ? 1 : 0);
  gl.uniform1f(loc.uPx, 1 / k);
  const { hole, slotX, dockY = 0, slotSize = 0 } = L;
  gl.uniform1f(loc.uScene, hole && slotX ? 1 : 0);
  if (hole && slotX) {
    gl.uniform2f(loc.uHole, hole.x, hole.y);
    // (Half a gap to the left, so each slot sits inside its own step.)
    const step = slotX[1] - slotX[0], half = (step - slotSize) / 2;
    gl.uniform4f(loc.uDock, slotX[0] - half, step, dockY + slotSize / 2, slotSize);
    gl.uniform1f(loc.uSlots, slotX.length);
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.clearRect(x, y, w, h);
  for (let at = 0; at < h; at += STRIP) {
    const part = Math.min(STRIP, h - at);
    gl.viewport(0, 0, w, part);
    gl.uniform4f(loc.uRect, (x - s.ox) / k, (y + at - s.oy) / k, w / k, part / k);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    ctx.drawImage(canvas, 0, canvas.height - part, w, part, x, y + at, w, part);
  }
  ctx.restore();
  return true;
}

/** A whole picture on clear ground, filling a square of `px` device pixels (menu, win sheet). */
export function drawLitPicture(ctx: CanvasRenderingContext2D, pic: Picture, px: number): boolean {
  const cell = 8;
  const k = px / (Math.max(pic.w, pic.h) * cell + 10); // room for the shadow
  const ox = Math.round((px - pic.w * cell * k) / 2), oy = Math.round((px - pic.h * cell * k) / 2);
  return drawLit(ctx, { pic, cells: pic.cells, layout: { bx: 0, by: 0, cell }, blocks: true, k, ox, oy }, 0, 0, px, px);
}
