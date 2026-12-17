import { hexToRgb } from "./color";
import { GLSL, useModel } from "./raymarch";

// True 3D ants. Each design is a small signed-distance model, raymarched by a
// WebGL fragment shader with real lighting, self-shadowing and a cast shadow,
// seen by a camera tilted down from the south (the side the blocks' front
// faces show). Rendering them live for 100+ ants would be far too slow, so
// poses are baked once into ordinary 2D canvases and blitted from there.
//
// A "strip" is one design + colour + facing + state: FRAMES poses in a row.
// Frames bake on demand, and `prewarm` bakes a level's strips ahead of need, a
// couple of frames at a time.

export const DESIGNS_3D = ["balloon", "gummy", "liquid", "blocky", "walker"] as const;
export type Design3D = (typeof DESIGNS_3D)[number];
export const is3D = (d: string): d is Design3D => (DESIGNS_3D as readonly string[]).includes(d);

const FRAMES = 10;
/** Width of a sprite in ant sizes. */
const SPAN = 2.4;
const DIRS = 8; // turning takes ~0.08 s, so 45° steps are plenty
const TAU = Math.PI * 2;

type State = "walk" | "carry" | "pick";

// Model space: x right, y up, z forward; the ant is about 1 long, feet at y=0.
// Materials: 0 body, 1 dark, 2 white, 3 cube, 4 glow, 5 steel.
const COMMON = GLSL + `
uniform vec3 uCol;
uniform float uHead, uG, uCarry, uPick, uFun;
float side; // which side of the body we're on, for the gait

// Phase of leg k (-1 back, 0, 1 front) on this side: alternating tripods.
float phase(float k){ return uG + (abs(k) < .5 ? PI : 0.) + (side > 0. ? PI : 0.); }
// Feet slide back along the ground, then lift and reach forward.
vec3 foot(float k, float out_, float splay, float swing, float lift){
  float a = phase(k);
  return vec3(out_, max(0., cos(a)) * lift, k * splay + sin(a) * swing);
}
// 0 closed, 1 open: jaws open to take a block, then hold it.
float grab(){ return max(uCarry, sin(uPick * PI)); }
float cube(vec3 p, float h){ return uCarry > .5 ? box(p, vec3(0., h, .76), vec3(.185), .035) : 9.; }
`;

const MODELS: Record<Design3D, string> = {
  // Twisted party balloons: fat glossy bubbles pinched at the joins, bouncing.
  balloon: `
vec2 map(vec3 p){
  side = sign(p.x);
  float hop = abs(sin(uG)) * .09 * uFun, dip = sin(uPick * PI) * .1;
  float legs = 9.;
  vec3 m = vec3(abs(p.x), p.yz);
  for (int i = 0; i < 3; i++) {
    float k = float(i) - 1.;
    vec3 ft = foot(k, .44, .34, .1, .13) + vec3(0., .07, 0.);
    vec3 hip = vec3(.1, .26 + hop, k * .08 - .02);
    vec3 kn = mix(hip, ft, .52) + vec3(.04, .13, 0.);
    // each leg is two sausages pinched at the knee
    legs = min(legs, min(cap(m, mix(hip, kn, .2), mix(hip, kn, .74), .062), cap(m, mix(kn, ft, .24), ft, .068)));
  }
  p.y -= hop; m.y -= hop;
  float sq = 1. + sin(uG * 2.) * .05 * uFun;
  float b = egg(p, vec3(0., .37, -.4), vec3(.25 * sq, .25 / sq, .27));
  b = min(b, cone(p, vec3(0., .37, -.62), vec3(0., .4, -.76), .015, .055)); // tied neck
  b = min(b, ball(p, vec3(0., .34, -.06), .145));
  vec3 h = vec3(0., .4 - dip, .24);
  b = min(b, egg(p, h, vec3(.205, .2, .19)));
  // curled antennae
  vec3 a = m - h - vec3(.12, .3, -.02);
  b = min(b, cap(m, h + vec3(.07, .15, 0.), h + vec3(.12, .27, -.02), .036));
  b = min(b, ball(a, vec3(.01, .05, 0.), .068));
  float g = grab();
  b = min(b, cap(m, h + vec3(.1, -.07, .15), h + vec3(.1 + .13 * g, -.1, .36), .052));
  vec2 r = vec2(min(b, legs), 0.);
  r = u(r, vec2(egg(m, h + vec3(.085, .075, .145), vec3(.045, .062, .05)), 1.));
  return u(r, vec2(cube(p, .32 - dip), 3.));
}`,

  // One soft lump of fruit gum on stubby feet; light soaks through it.
  gummy: `
vec2 map(vec3 p){
  side = sign(p.x);
  float w = sin(uG * 2.) * uFun, dip = sin(uPick * PI) * .09;
  vec3 m = vec3(abs(p.x), p.yz);
  float legs = 9.;
  for (int i = 0; i < 3; i++) {
    float k = float(i) - 1.;
    vec3 ft = foot(k, .27, .27, .07, .08) + vec3(0., .07, -.02);
    legs = min(legs, cap(m, vec3(.1, .2, k * .2 - .02), ft, .078));
  }
  p.x += sin(p.z * 5. + uG) * .035 * uFun; m.x = abs(p.x); // wriggle
  float b = egg(p, vec3(0., .3 + w * .015, -.33), vec3(.27 + w * .02, .27 - w * .025, .3));
  b = smin(b, egg(p, vec3(0., .25, .02), vec3(.19, .18, .2)), .16);
  vec3 h = vec3(0., .31 - dip, .3);
  b = smin(b, egg(p, h, vec3(.22, .21, .19)), .14);
  b = smin(b, legs, .1);
  b = smin(b, cap(m, h + vec3(.08, .14, 0.), h + vec3(.15, .3, .02), .045), .06);
  float g = grab();
  b = smin(b, cap(m, h + vec3(.12, -.1, .12), h + vec3(.12 + .12 * g, -.12, .3), .055), .06);
  // moulded ridges on the back
  b += smoothstep(.0, -.1, p.z) * sin(p.z * 34.) * .008;
  vec2 r = vec2(b * .9, 0.);
  r = u(r, vec2(ball(m, h + vec3(.1, .1, .13), .062), 2.));
  r = u(r, vec2(ball(m, h + vec3(.105, .115, .175), .034), 1.));
  return u(r, vec2(cube(p, .27 - dip), 3.));
}`,

  // Mercury: no face, no joints. Beads run through the body, merging and
  // splitting, and the legs are drips.
  liquid: `
vec2 map(vec3 p){
  side = sign(p.x);
  float dip = sin(uPick * PI) * .1;
  vec3 m = vec3(abs(p.x), p.yz);
  float legs = 9.;
  for (int i = 0; i < 3; i++) {
    float k = float(i) - 1.;
    vec3 ft = foot(k, .45, .34, .12, .1) + vec3(0., .035, 0.);
    vec3 hip = vec3(.05, .3, k * .07), kn = vec3(.29, .4, k * .2 + sin(phase(k)) * .05);
    legs = min(legs, smin(cone(m, hip, kn, .06, .034), cone(m, kn, ft, .034, .02), .05));
    legs = smin(legs, ball(m, ft, .042), .05);
  }
  float s = sin(uG) * uFun, c = cos(uG) * uFun;
  float b = egg(p, vec3(0., .34, -.4 - s * .03), vec3(.21 - s * .02, .21, .27 + s * .04));
  b = smin(b, ball(p, vec3(0., .32, -.02), .12), .12);
  vec3 h = vec3(0., .37 - dip, .28 + c * .02);
  b = smin(b, egg(p, h, vec3(.16, .15, .2)), .14);
  // beads circling over the back
  b = smin(b, ball(p, vec3(s * .2, .5 + c * .07, -.24 + c * .22), .06), .13);
  b = smin(b, ball(p, vec3(-s * .18, .5 - c * .05, -.2 - c * .24), .05), .13);
  b = smin(b, legs, .07);
  b = smin(b, cone(m, h + vec3(.06, .09, .06), h + vec3(.17, .34, .12 + s * .03), .04, .016), .06);
  b = smin(b, ball(m, h + vec3(.17, .36, .12 + s * .03), .034), .03);
  float g = grab();
  vec3 j = h + vec3(.08 + .17 * g, -.06, .3);
  b = smin(b, cone(m, h + vec3(.08, -.05, .12), j, .05, .04), .06);
  b = smin(b, cone(m, j, h + vec3(.02 + .16 * g, -.06, .46), .04, .018), .04);
  return u(vec2(b * .85, 0.), vec2(cube(p, .31 - dip), 3.));
}`,

  // Built from blocks, like the pictures. Clomps on four-square feet.
  blocky: `
vec2 map(vec3 p){
  side = sign(p.x);
  vec3 m = vec3(abs(p.x), p.yz);
  float hop = floor(abs(sin(uG)) * 2.99) * .03 * uFun, dip = sin(uPick * PI) * .1;
  vec2 r = vec2(9., 0.);
  for (int i = 0; i < 3; i++) {
    float k = float(i) - 1.;
    vec3 ft = foot(k, .37, .27, .09, .13);
    ft.z -= .03;
    r = u(r, vec2(box(m, vec3(.22, .3, ft.z * .9), vec3(.16, .05, .05), .012), 0.));
    r = u(r, vec2(box(m, ft + vec3(0., .2, 0.), vec3(.055, .15, .055), .012), 0.));
    r = u(r, vec2(box(m, ft + vec3(0., .04, .01), vec3(.07, .045, .08), .012), 1.));
  }
  p.y -= hop; m.y -= hop;
  r = u(r, vec2(box(p, vec3(0., .4, -.42), vec3(.23, .21, .24), .02), 0.));
  r = u(r, vec2(box(p, vec3(0., .4, -.46), vec3(.24, .22, .045), .012), 1.));
  r = u(r, vec2(box(p, vec3(0., .4, -.3), vec3(.24, .22, .045), .012), 1.));
  r = u(r, vec2(box(p, vec3(0., .34, -.06), vec3(.13, .12, .13), .02), 0.));
  vec3 h = vec3(0., .42 - dip, .25);
  r = u(r, vec2(box(p, h, vec3(.22, .2, .18), .02), 0.));
  // eyes wrap over the top edge of the head, so they show from every side
  r = u(r, vec2(box(m, h + vec3(.14, .12, .1), vec3(.085, .1, .1), .01), 2.));
  r = u(r, vec2(box(m, h + vec3(.12, .15, .145), vec3(.045, .085, .07), .006), 1.));
  r = u(r, vec2(box(m, h + vec3(.15, .28, -.1), vec3(.035, .1, .035), .008), 0.));
  r = u(r, vec2(box(m, h + vec3(.18, .4, -.1), vec3(.06, .05, .06), .008), 1.));
  float g = grab();
  r = u(r, vec2(box(m, h + vec3(.08 + .17 * g, -.12, .32), vec3(.04, .05, .17), .01), 1.));
  return u(r, vec2(cube(p, .32 - dip), 3.));
}`,

  // A walking machine: round hull and glass dome slung between tall legs.
  walker: `
vec2 map(vec3 p){
  side = sign(p.x);
  vec3 m = vec3(abs(p.x), p.yz);
  float bob = sin(uG * 2.) * .025 * uFun, dip = sin(uPick * PI) * .13;
  vec2 r = vec2(9., 0.);
  for (int i = 0; i < 3; i++) {
    float k = float(i) - 1.;
    vec3 ft = foot(k, .55, .42, .13, .16) + vec3(0., .03, -.06);
    vec3 hip = vec3(.2, .4 + bob - dip, k * .14 - .08), kn = vec3(.42, .68 + ft.y * .5, k * .27 - .08 + sin(phase(k)) * .06);
    r = u(r, vec2(cap(m, hip, kn, .034), 5.));
    r = u(r, vec2(cone(m, kn, ft, .05, .018), 5.));
    r = u(r, vec2(ball(m, kn, .075), 0.));
    r = u(r, vec2(egg(m, ft, vec3(.065, .03, .065)), 1.));
  }
  p.y -= bob - dip; m.y = p.y;
  p.xy = rot(sin(uG) * .07 * uFun) * p.xy;
  vec3 c = vec3(0., .43, -.1);
  float hull = egg(p, c, vec3(.3, .23, .36));
  hull = max(hull, -(abs(p.y - .42) - .012) + min(0., hull + .02) * 4.); // seam
  r = u(r, vec2(hull, 0.));
  r = u(r, vec2(egg(p, c, vec3(.29, .22, .35)), 1.));
  r = u(r, vec2(egg(p, c + vec3(0., .14, .1), vec3(.17, .17, .18)), 4.)); // dome
  r = u(r, vec2(length(vec2(length((p - c - vec3(0., .17, .1)).xz) - .175, p.y - c.y - .17)) - .028, 5.));
  r = u(r, vec2(cap(m, c + vec3(.12, .03, -.3), c + vec3(.12, .05, -.45), .06), 5.)); // exhausts
  r = u(r, vec2(ball(m, c + vec3(.12, .05, -.49), .04), 2.));
  float g = grab();
  vec3 e = vec3(.13 + .15 * g, .36, .48);
  r = u(r, vec2(cap(m, vec3(.13, .36, .16), e, .036), 5.)); // claw arms
  r = u(r, vec2(cone(m, e, vec3(.04 + .16 * g, .34, .74), .05, .025), 0.));
  return u(r, vec2(cube(p, .34), 3.));
}`,
};

/** Surface look per design: given colour, normal, view and light, return rgb. */
const SHADE: Record<Design3D, string> = {
  balloon: `
vec3 skin(vec3 p, vec3 n, vec3 v, vec3 l, float lit, float ao){
  float f = pow(1. - max(dot(n, v), 0.), 2.);
  vec3 c = uCol * (.5 + .62 * lit) * mix(.7, 1., ao);
  c = mix(c, mix(uCol, vec3(1.), .45), f * .6);           // thin rubber, lit through at the rim
  vec3 h = normalize(l + v);
  c += smoothstep(.93, .97, dot(n, h)) * .85;             // hard window highlight
  c += smoothstep(.9, .99, dot(n, normalize(vec3(-l.x, l.y * .3, -l.z) + v))) * .18;
  return c;
}`,
  gummy: `
vec3 skin(vec3 p, vec3 n, vec3 v, vec3 l, float lit, float ao){
  // How much gum the light crosses: thin parts glow, thick parts go deep.
  float th = 0.;
  for (int i = 1; i < 9; i++) th += step(map(p - v * float(i) * .06).x, 0.) * .06;
  float back = 0.;
  for (int i = 1; i < 7; i++) back += step(map(p - n * .03 + l * float(i) * .06).x, 0.) * .06;
  vec3 deep = uCol * uCol * .75, thin = mix(uCol, vec3(1.), .3);
  vec3 c = mix(thin, mix(uCol, deep, .55), 1. - exp(-th * 3.2));
  c *= .72 + .5 * exp(-back * 4.);
  c += uCol * pow(1. - max(dot(n, v), 0.), 2.5) * .55;
  float s = max(dot(n, normalize(l + v)), 0.);
  return c + pow(s, 60.) * .9 + pow(s, 8.) * .12;
}`,
  liquid: `
vec3 skin(vec3 p, vec3 n, vec3 v, vec3 l, float lit, float ao){
  vec3 r = reflect(-v, n);
  // A studio to reflect: bright sky, dark horizon, warm floor.
  float y = r.y + sin(r.x * 4. + r.z * 3.) * .07;
  vec3 tint = mix(uCol, vec3(1.), .12);
  vec3 sky = mix(tint * 1.05, vec3(1.), smoothstep(.45, .95, y));
  vec3 floor_ = mix(uCol * .18, uCol * .85, smoothstep(-.05, -.8, y));
  vec3 c = mix(floor_, sky, smoothstep(-.04, .1, y));
  c = mix(c, uCol, .25) * mix(.55, 1., ao);
  c += pow(max(dot(r, l), 0.), 50.) * 1.2;
  return c;
}`,
  blocky: `
vec3 skin(vec3 p, vec3 n, vec3 v, vec3 l, float lit, float ao){
  float g = hash(floor(p * 13. + .01)) - .5;              // painted pixels
  return uCol * (.42 + .72 * lit) * mix(.55, 1., ao) * (1. + g * .2);
}`,
  walker: `
vec3 skin(vec3 p, vec3 n, vec3 v, vec3 l, float lit, float ao){
  vec3 c = uCol * (.36 + .74 * lit) * mix(.5, 1., ao);    // car paint
  float s = max(dot(n, normalize(l + v)), 0.);
  c += pow(s, 90.) * .9 + pow(s, 14.) * .16;
  return c + mix(uCol, vec3(1.), .6) * pow(1. - max(dot(n, v), 0.), 4.) * .5;
}`,
};

const MAIN = `
vec3 normal(vec3 p){
  vec2 e = vec2(.004, -.004);
  return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x);
}
float shade(vec3 p, vec3 l, float k){
  float s = 1., t = .03;
  for (int i = 0; i < 18; i++) {
    float d = map(p + l * t).x;
    s = min(s, k * d / t);
    t += clamp(d, .025, .12);
    if (s < .01 || t > 1.6) break;
  }
  return clamp(s, 0., 1.);
}
// World (x right, y up, z towards the viewer) into the ant's own frame.
vec3 toModel(vec3 w){ float c = cos(uHead), s = sin(uHead); return vec3(-s * w.x + c * w.z, w.y, c * w.x + s * w.z); }
void main(){
  const float P = .93;
  vec2 q = uv * ${(SPAN / 2).toFixed(2)};
  vec3 up = vec3(0., cos(P), -sin(P)), d = vec3(0., -sin(P), -cos(P));
  vec3 ro = toModel(vec3(q.x, .12, 0.) + up * q.y - d * 1.6), rd = toModel(d);
  vec3 l = toModel(normalize(vec3(-.48, 1.3, .3)));
  float t = 0.; vec2 h = vec2(1.); bool hit = false;
  for (int i = 0; i < 64; i++) {
    h = map(ro + rd * t);
    if (h.x < .002) { hit = true; break; }
    t += h.x;
    if (t > 3.4) break;
  }
  float tg = -ro.y / rd.y; // the ground
  if (!hit || t > tg) {
    vec3 g = ro + rd * tg;
    float a = (1. - shade(g, l, 5.)) * .34;
    a *= smoothstep(1.2, .95, length(uv * 1.2));
    gl_FragColor = vec4(vec3(.27, .14, .04) * a, a);
    return;
  }
  vec3 p = ro + rd * t, n = normal(p), v = -rd;
  float id = h.y;
  float ao = clamp(.35 + .65 * (map(p + n * .05).x / .05 * .5 + map(p + n * .14).x / .14 * .5), 0., 1.);
  float lit = max(dot(n, l), 0.) * mix(.35, 1., shade(p + n * .012, l, 9.));
  float s = max(dot(n, normalize(l + v)), 0.);
  vec3 c;
  if (id < .5) c = skin(p, n, v, l, lit, ao);
  else if (id < 1.5) c = (uCol * .1 + .05) * (.5 + lit) + pow(s, 50.) * .8;
  else if (id < 2.5) c = vec3(.97, .96, .93) * (.6 + .45 * lit);
  else if (id < 3.5) c = uCol * (.45 + .68 * lit) * mix(.6, 1., ao) + pow(s, 30.) * .25;
  else if (id < 4.5) { // glass dome, lit from inside
    float f = 1. - max(dot(n, v), 0.);
    c = mix(vec3(1., .95, .7), vec3(.35, .75, .9), smoothstep(.1, .8, f)) * (.75 + .3 * lit) + pow(s, 60.);
  }
  else c = mix(vec3(.42, .45, .52), uCol, .4) * (.4 + .8 * lit) * mix(.6, 1., ao) + pow(s, 24.) * .45;
  gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
}`;

// ---------- sprites ----------

interface Strip {
  canvas: HTMLCanvasElement;
  /** Frames baked so far, one bit each. */
  have: number;
}
const UNIFORMS = ["uCol", "uHead", "uG", "uCarry", "uPick", "uFun"];
const FULL = (1 << FRAMES) - 1;
const strips = new Map<string, Strip>();
/** Frames baked since `prewarm` last ran, so it can stand aside. */
let baked = 0;
const keyOf = (design: Design3D, hex: string, dir: number, state: State, cell: number) => `${design}|${hex}|${dir}|${state}|${cell}`;

/** Bake `count` frames of a strip from `from`. False if it can't (yet). */
function bake(design: Design3D, hex: string, dir: number, state: State, cell: number, reduced: boolean, from: number, count: number, wait: boolean): boolean {
  // Rendered at twice the size, then halved, for smooth edges.
  const big = cell * 2;
  const W = big * count;
  const m = useModel(`ant-${design}`, () => COMMON + MODELS[design] + SHADE[design] + MAIN, UNIFORMS, W, big, wait);
  if (!m) return false;
  const { gl, canvas, loc } = m;
  const [r, g, bl] = hexToRgb(hex);
  gl.uniform3f(loc.uCol, r / 255, g / 255, bl / 255);
  gl.uniform1f(loc.uHead, (dir / DIRS) * TAU);
  gl.uniform1f(loc.uCarry, state === "carry" ? 1 : 0);
  gl.uniform1f(loc.uFun, reduced ? 0 : 1);
  for (let i = 0; i < count; i++) {
    const f = from + i;
    gl.viewport(i * big, 0, big, big);
    gl.uniform1f(loc.uG, state === "pick" ? 0 : (f / FRAMES) * TAU);
    gl.uniform1f(loc.uPick, state === "pick" ? (f + 0.5) / FRAMES : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const key = keyOf(design, hex, dir, state, cell);
  let s = strips.get(key);
  if (!s) {
    const c = document.createElement("canvas");
    c.width = cell * FRAMES;
    c.height = cell;
    s = { canvas: c, have: 0 };
    strips.set(key, s);
  }
  const ctx = s.canvas.getContext("2d")!;
  ctx.clearRect(from * cell, 0, count * cell, cell);
  // Same task as the draw, so the WebGL buffer is still there to copy.
  ctx.drawImage(canvas, 0, canvas.height - big, W, big, from * cell, 0, count * cell, cell);
  s.have |= ((1 << count) - 1) << from;
  baked += count;
  return true;
}

/**
 * Ants are baked at 2x even on 3x screens: they're big and moving, and there
 * are hundreds of frames. `prewarm` sets how far down that is from the canvas.
 */
let ease = 1;
const cellFor = (size: number, px: number) => Math.ceil(size * SPAN * px);

// Straight facings in the order a level needs them (up first), then corners.
const ORDER: [State, number][] = [
  ["walk", 6], ["walk", 0], ["walk", 4], ["walk", 2],
  ["pick", 6], ["pick", 0], ["pick", 4], ["pick", 2],
  ["carry", 2], ["carry", 0], ["carry", 4], ["carry", 6],
  ["walk", 7], ["walk", 5], ["walk", 1], ["walk", 3],
  ["carry", 1], ["carry", 3], ["carry", 5], ["carry", 7],
];
/** Frames baked ahead per game frame: small, so the start of a level is smooth. */
const SLICE = 2;

/** Bake a little more of what these colours will need. Call once a frame. */
let warm = { key: "", at: 0 };
export function prewarm(design: Design3D, colors: string[], size: number, dpr: number, scale: number, reduced: boolean) {
  ease = Math.min(1, 2 / dpr);
  const cell = cellFor(size, dpr * scale * ease);
  const key = `${design}|${cell}|${colors.join()}`;
  if (warm.key !== key) {
    // New level, design or screen size: let go of the old sprites.
    const old = warm.key.split("|")[1];
    for (const k of strips.keys()) if (k.endsWith(`|${old}`)) strips.delete(k);
    warm = { key, at: 0 };
  }
  // Ants on screen needed some themselves this frame: that's enough work.
  const busy = baked >= SLICE;
  baked = 0;
  if (busy) return;
  for (; warm.at < ORDER.length * colors.length; warm.at++) {
    const [state, dir] = ORDER[Math.floor(warm.at / colors.length)];
    const hex = colors[warm.at % colors.length];
    const have = strips.get(keyOf(design, hex, dir, state, cell))?.have ?? 0;
    if (have === FULL) continue;
    let from = 0;
    while (have & (1 << from)) from++;
    bake(design, hex, dir, state, cell, reduced, from, Math.min(SLICE, FRAMES - from), false);
    baked = 0;
    return;
  }
}

export interface Pose3D {
  x: number;
  y: number;
  heading: number;
  gait: number;
  /** 0 when not picking up, else progress 0–1. */
  pick: number;
  carrying: boolean;
}

/**
 * Draw a 3D ant from its strip. Returns false if it can't: no WebGL, or the
 * frame isn't baked yet and `canBake` is false.
 */
export function draw3D(ctx: CanvasRenderingContext2D, design: Design3D, a: Pose3D, hex: string, size: number, px: number, reduced: boolean, canBake = true): boolean {
  if (canBake) px *= ease;
  const cell = cellFor(size, px);
  const state: State = a.pick > 0 ? "pick" : a.carrying ? "carry" : "walk";
  let dir = ((Math.round((a.heading / TAU) * DIRS) % DIRS) + DIRS) % DIRS;
  if (state === "pick") dir = (Math.round(dir / 2) * 2) % DIRS;
  const k = state === "pick" ? Math.min(FRAMES - 1, Math.floor(a.pick * FRAMES)) : Math.floor((((a.gait / TAU) % 1) + 1) * FRAMES) % FRAMES;
  const key = keyOf(design, hex, dir, state, cell);
  if (!((strips.get(key)?.have ?? 0) & (1 << k))) {
    if (!canBake || !bake(design, hex, dir, state, cell, reduced, k, 1, true)) return false;
  }
  const w = cell / px;
  ctx.drawImage(strips.get(key)!.canvas, k * cell, 0, cell, cell, a.x - w / 2, a.y - w / 2, w, w);
  return true;
}

/** Bake a bit more of a picker preview (facing right). True if it did some work. */
export function bakePreview(design: Design3D, hex: string, size: number, px: number, reduced: boolean): boolean {
  const cell = cellFor(size, px);
  for (const state of ["walk", "pick", "carry"] as const) {
    const have = strips.get(keyOf(design, hex, 0, state, cell))?.have ?? 0;
    if (have === FULL) continue;
    let from = 0;
    while (have & (1 << from)) from++;
    return bake(design, hex, 0, state, cell, reduced, from, Math.min(SLICE, FRAMES - from), false);
  }
  return false;
}
