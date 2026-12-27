import { hexToRgb } from "./color";
import { GLSL, no3D, useModel } from "./raymarch";

// 3D looks for the two kinds of block: colony tiles (the numbered ones in the
// queue and dock) and the little blocks a picture is made of. Like the ants,
// each is a raymarched model baked once per colour into a 2D sprite.
//
// Both use an oblique view: things keep their plan shape on screen (so blocks
// fill their grid cells exactly) and height slides them up by TILT, showing
// the front face below the top.

export const TILE_STYLES = [
  { id: "classic", name: "Classic" },
  { id: "jelly", name: "Jelly" },
  { id: "crate", name: "Crate" },
  { id: "cushion", name: "Cushion" },
  { id: "tin", name: "Tin" },
  { id: "keycap", name: "Keycap" },
] as const;
export type TileStyle = (typeof TILE_STYLES)[number]["id"];
export type Tile3D = TileStyle;

export const BLOCK_STYLES = [
  { id: "classic", name: "Classic" },
  { id: "knit", name: "Knit" },
  { id: "bead", name: "Beads" },
  { id: "blossom", name: "Blossom" },
  { id: "bolt", name: "Bolts" },
  { id: "origami", name: "Origami" },
  { id: "candy", name: "Candy" },
  { id: "gem", name: "Gem" },
  { id: "marble", name: "Marble" },
  { id: "tower", name: "Towers" },
  { id: "glass", name: "Glass" },
] as const;
/** Marked "New" in the chooser. */
export const NEW_STYLES: ReadonlySet<string> = new Set(["knit", "bead", "blossom", "bolt", "origami"]);
export type BlockStyle = (typeof BLOCK_STYLES)[number]["id"];
export type Block3D = Exclude<BlockStyle, "classic">;

/**
 * Each model gives map(p) → (distance, material) with y up and z towards the
 * viewer, and skin() for its colour. Colony tiles stand on a 1 × 0.8 footprint,
 * 0.4 high; picture blocks on a 1 × 1 footprint, about 0.9 high.
 */
const MODELS: Record<Tile3D | Block3D, string> = {
  // ---- colony tiles ----

  // A chunky moulded counter: round shoulders and a sunken face for the number.
  classic: `
vec2 map(vec3 p){
  float b = box(p, vec3(0., .2, 0.), vec3(.485, .2, .385), .11);
  float dish = box(p, vec3(0., .43, 0.), vec3(.375, .065, .275), .06);
  return vec2(-smin(-b, dish, .035) * .9, 0.);
}
vec3 skin(vec3 p, vec3 n, vec3 v, vec3 l, float lit, float ao, float id){
  float s = max(dot(n, normalize(l + v)), 0.);
  float f = pow(1. - max(dot(n, v), 0.), 2.5);
  vec3 deep = uCol * uCol * .55 + uCol * .2;
  vec3 c = mix(deep, uCol * 1.08, smoothstep(.0, .85, lit)) * mix(.5, 1., ao);
  c += uCol * smoothstep(.12, .0, p.y) * .12;                    // light off the table
  c += mix(uCol, vec3(1.), .5) * f * .22;
  float glare = smoothstep(.02, -.02, abs(p.x + p.z * .7 + .2) - .07) * step(.9, n.y) * .07;
  return c + pow(s, 45.) * .6 + pow(s, 8.) * .1 + glare;
}`,

  // A set jelly turned out of its mould: light pools in it, bubbles hang inside.
  jelly: `
vec2 map(vec3 p){
  float t = 1. - p.y * .16;
  float b = box(vec3(p.x / t, p.y, p.z / t), vec3(0., .2, 0.), vec3(.49, .2, .39), .13) * .9;
  b += sin(p.x * 22.) * .003 * smoothstep(.3, .1, p.y);
  return vec2(b, 0.);
}
vec3 skin(vec3 p, vec3 n, vec3 v, vec3 l, float lit, float ao, float id){
  float th = 0.;
  for (int i = 1; i < 21; i++) th += smoothstep(.03, -.03, map(p - v * float(i) * .03).x) * .03;
  float edge = 1. - smoothstep(.0, .16, min(.49 - abs(p.x), .39 - abs(p.z)));
  vec3 c = mix(mix(uCol, vec3(1.), .28), uCol * uCol * .6 + uCol * .35, 1. - exp(-th * 2.6));
  c += uCol * edge * .35;                                        // lit through at the rim
  c += mix(uCol, vec3(1.), .5) * smoothstep(.22, .0, p.y) * .32; // light gathers at the foot
  for (int i = 0; i < 5; i++) {                                  // bubbles
    float f = float(i);
    vec2 o = vec2(sin(f * 2.4 + 1.) * .34, cos(f * 1.7) * .24);
    float r = .02 + .012 * mod(f, 3.), d = length(p.xz - o);
    c += (smoothstep(r, r - .008, d) - smoothstep(r - .008, r - .02, d) * .7) * .3 * step(.3, p.y);
  }
  float s = max(dot(n, normalize(l + v)), 0.);
  c += pow(1. - max(dot(n, v), 0.), 3.) * .35;
  // window reflection lying along the back edge
  float w = smoothstep(.015, 0., box(p, vec3(-.12, .4, -.29), vec3(.24, .1, .035), .03));
  return c + pow(s, 50.) * .8 + w * .55;
}`,

  // A painted packing crate: slats, a nailed frame, scuffed grain.
  crate: `
vec2 map(vec3 p){
  float b = box(p, vec3(0., .19, 0.), vec3(.47, .18, .37), .012);
  float gap = abs(fract(p.x * 5.3 + .5) - .5) / 5.3;
  b = max(b, -max(.009 - gap, .345 - p.y));                      // gaps between the lid's slats
  vec3 a = abs(p);
  float rim = max(box(p, vec3(0., .2, 0.), vec3(.495, .2, .395), .015), -max(a.x - .4, a.z - .3));
  rim = max(rim, .34 - p.y);
  float post = box(vec3(a.x, p.yz), vec3(.43, .19, .02), vec3(.065, .19, .375), .012);
  float foot = box(p, vec3(0., .05, 0.), vec3(.485, .05, .385), .012);
  float nail = ball(vec3(a.x, p.y, a.z), vec3(.445, .385, .345), .024);
  return u(u(vec2(b, 0.), vec2(min(rim, min(post, foot)), 1.)), vec2(nail, 2.));
}
vec3 skin(vec3 p, vec3 n, vec3 v, vec3 l, float lit, float ao, float id){
  if (id > 1.5) return vec3(.82, .8, .76) * (.45 + .7 * lit);
  bool along = id > .5 && abs(p.x) < .4;                         // which way the plank runs
  vec2 g = along ? p.xz : p.zx;
  if (n.z > .6) g = id > .5 && abs(p.x) > .4 ? p.yx : p.xy;
  float plank = id > .5 ? 7. : floor(p.x * 5.3 + .5);
  float w = sin(g.y * 95. + sin(g.x * 9. + plank * 4.) * 2.6 + plank * 9.);
  vec3 wood = vec3(.72, .5, .3);
  vec3 c = mix(uCol, wood, id > .5 ? .12 : .2) * (id > .5 ? 1.12 : .88 + .07 * sin(plank * 5.));
  c *= 1. - .13 * smoothstep(.2, 1., w);
  c = mix(c, wood * 1.15, smoothstep(.78, 1., hash(floor(vec3(g * vec2(16., 46.), plank)))) * .3); // scuffs
  return c * (.42 + .72 * lit) * mix(.4, 1., ao);
}`,

  // A plump cushion: piped seam, stitched quilting, dimples where it's tufted.
  cushion: `
vec2 map(vec3 p){
  vec3 a = abs(p);
  vec2 q = abs(p.xz) - vec2(.33, .23);
  float ring = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .13;
  float k = clamp(-ring / .3, 0., 1.);
  float puff = .2 * sqrt(k * (2. - k)) + .012;
  for (int i = 0; i < 2; i++) {                                  // tufts
    vec2 o = vec2(.27, .2 * (float(i) * 2. - 1.));
    puff -= .06 * exp(-dot(vec2(a.x, p.z) - o, vec2(a.x, p.z) - o) * 160.);
  }
  float b = max(abs(p.y - .2) - puff, ring) * .5;
  float pipe = length(vec2(ring, p.y - .2)) - .034;              // piping
  vec2 r = u(vec2(b, 0.), vec2(pipe, 1.));
  return u(r, vec2(ball(vec3(a.x, p.y, a.z), vec3(.27, .325, .2), .026), 1.));
}
vec3 skin(vec3 p, vec3 n, vec3 v, vec3 l, float lit, float ao, float id){
  float f = pow(1. - max(dot(n, v), 0.), 2.);
  if (id > .5) return mix(uCol, vec3(1.), .5) * (.45 + .65 * lit) * mix(.6, 1., ao);
  float weave = sin(p.x * 190.) * sin(p.z * 190.) * .025;
  vec3 c = uCol * (.4 + .72 * lit + weave) * mix(.45, 1., ao);
  return c + mix(uCol, vec3(1.), .4) * f * .4;                   // velvet sheen
}`,

  // An oval sweet tin: steel sides with pressed ribs, a lacquered lid.
  tin: `
vec2 map(vec3 p){
  vec2 q = p.xz / vec2(.49, .4);
  float e = (pow(pow(abs(q.x), 2.6) + pow(abs(q.y), 2.6), 1. / 2.6) - 1.) * .39; // rounded oval
  float side = max(e + .025 + .008 * cos(p.y * 75.), abs(p.y - .16) - .16);
  float lid = max(e, abs(p.y - .33) - .06);
  float dish = max(e + .075, .365 - p.y);                        // pressed-in top
  lid = max(lid, -dish);
  float curl = length(vec2(e + .035, p.y - .385)) - .026;        // rolled edge
  float ring = length(vec2(e + .13, p.y - .362)) - .013;
  vec2 r = u(vec2(side * .8, 1.), vec2(lid * .8, 0.));
  return u(u(r, vec2(curl * .8, 1.)), vec2(ring * .8, 0.));
}
vec3 skin(vec3 p, vec3 n, vec3 v, vec3 l, float lit, float ao, float id){
  vec3 r = reflect(-v, n);
  float s = max(dot(n, normalize(l + v)), 0.);
  if (id > .5) {
    float y = r.y * .6 + r.z * .35 + sin(r.x * 5.) * .25;
    vec3 c = mix(vec3(.3, .31, .36), vec3(.96, .97, 1.), smoothstep(-.35, .75, y));
    return mix(c, c * uCol * 1.3, .3) * mix(.5, 1., ao) + pow(s, 40.) * .5;
  }
  vec3 c = uCol * (.45 + .62 * lit) * mix(.5, 1., ao);
  float a = atan(p.z * 1.2, p.x);                                // brushed glare
  c += (pow(max(cos(a + 2.3), 0.), 14.) + pow(max(cos(a - .84), 0.), 14.) * .6) * .28 * step(.7, n.y);
  return c + pow(s, 60.) * .7;
}`,

  // A chunky keyboard key: sloped skirt, dished top, ready to be pressed.
  keycap: `
vec2 map(vec3 p){
  float t = smoothstep(.0, .4, p.y);
  vec2 hw = mix(vec2(.49, .39), vec2(.365, .285), t * .95);
  vec2 q = abs(vec2(p.x, p.z + t * .025)) - hw + .075;
  float e = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .075;
  float top = p.y - .37 - dot(p.xz, p.xz) * .42;                 // dish
  float b = smin(-e, -top, .05);
  b = max(-b, -p.y);
  return vec2(b * .75, p.y < .035 ? 1. : 0.);
}
vec3 skin(vec3 p, vec3 n, vec3 v, vec3 l, float lit, float ao, float id){
  if (id > .5) return uCol * .22;
  float s = max(dot(n, normalize(l + v)), 0.);
  float grit = (hash(floor(p * 150.)) - .5) * .045;              // moulded plastic
  vec3 c = uCol * (.3 + .8 * lit + grit) * mix(.55, 1., ao);
  c += mix(uCol, vec3(1.), .5) * smoothstep(.75, .95, n.y) * .12;
  return c + pow(s, 12.) * .16;
}`,

  // ---- picture blocks (tiny on screen, so bold shapes and no fine detail) ----

  // Boiled sweets: fat glossy pillows, pale and lit through at the rim.
  candy: `
vec2 map(vec3 p){
  float b = box(p, vec3(0., .36, 0.), vec3(.48, .36, .48), .22);
  return vec2(smin(b, egg(p, vec3(0., .6, 0.), vec3(.43, .33, .43)), .15) * .85, 0.);
}
vec3 skin(vec3 p, vec3 n, vec3 v, vec3 l, float lit, float ao, float id){
  float f = pow(1. - max(dot(n, v), 0.), 1.6);
  vec3 c = mix(uCol * (.6 + .48 * lit), mix(uCol, vec3(1.), .35), f * .55);
  c *= mix(.6, 1., smoothstep(0., .45, p.y));
  return c + smoothstep(.2, .13, length((p.xz - vec2(-.15, -.17)) * vec2(1., 1.5))) * .8 * step(.4, p.y);
}`,

  // Square-cut stones: a flat table and four bevels, each catching its own light.
  gem: `
vec2 map(vec3 p){
  vec3 a = abs(p);
  float m = max(a.x, a.z);
  float d = max(max(m - .485, p.y - .9), (a.x + a.z - .86) * .707);
  return vec2(max(max(d, (m + (p.y - .9) * .85 - .24) * .76), -p.y), 0.);
}
vec3 skin(vec3 p, vec3 n, vec3 v, vec3 l, float lit, float ao, float id){
  float b = n.y > .9 ? .95 : n.y < .2 ? .42 : n.z > .3 ? .62 : n.z < -.3 ? 1.3 : n.x < 0. ? 1.12 : .74;
  vec3 c = uCol * b;
  if (n.y > .9) {                                                // light bouncing around under the table
    float k = step(p.x * .9 + p.z, -.02);
    c = mix(uCol * .88, mix(uCol, vec3(1.), .5), k);
  }
  if (b > 1.) c = mix(c, vec3(1.), .22);
  return c;
}`,

  // Glass marbles, light glowing through the side away from the lamp.
  marble: `
vec2 map(vec3 p){ return vec2(ball(p, vec3(0., .48, -.21), .48), 0.); }
vec3 skin(vec3 p, vec3 n, vec3 v, vec3 l, float lit, float ao, float id){
  vec3 c = uCol * (.62 + .4 * lit);
  float g = smoothstep(.45, .95, dot(n, normalize(vec3(.4, .35, .7))));
  c = mix(c, mix(uCol, vec3(1.), .42), g * .75);
  c *= .62 + .38 * smoothstep(0., .5, dot(n, v));
  return c + smoothstep(.93, .965, dot(n, normalize(l + v * .4)));
}`,

  // A city of square pillars at three heights.
  tower: `
vec2 map(vec3 p){
  float h = .55 + uVar * .34;
  return vec2(box(p, vec3(0., h * .5, 0.), vec3(.49, h * .5, .49), .035), 0.);
}
vec3 skin(vec3 p, vec3 n, vec3 v, vec3 l, float lit, float ao, float id){
  float h = .55 + uVar * .34;
  if (n.y > .75) {
    float rim = smoothstep(.36, .4, max(abs(p.x), abs(p.z)));
    return mix(uCol * (.8 + uVar * .13), mix(uCol, vec3(1.), .35), rim * .6);
  }
  float g = mix(.28, .62, clamp(p.y / h, 0., 1.));               // darker down in the streets
  return uCol * (n.y > .25 ? 1.15 : g);
}`,

  // Hollow glass tiles: bright edges, a clear middle, a slanting glare.
  glass: `
vec2 map(vec3 p){ return vec2(box(p, vec3(0., .4, 0.), vec3(.485, .4, .485), .09), 0.); }
vec3 skin(vec3 p, vec3 n, vec3 v, vec3 l, float lit, float ao, float id){
  float e = max(abs(p.x), abs(p.z));
  vec3 c = mix(uCol, vec3(1., .97, .9), .38);                    // the board showing through
  if (n.y > .5) {
    c = mix(c, uCol * .82, smoothstep(.2, .34, e));              // walls seen through the top
    c = mix(c, mix(uCol, vec3(1.), .72), smoothstep(.38, .42, e));
    float g = p.x + p.z * .8;
    c = mix(c, vec3(1.), (smoothstep(.07, .05, abs(g + .16)) + .6 * smoothstep(.03, .015, abs(g))) * .55 * step(e, .37));
  } else c = mix(uCol * .62, mix(uCol, vec3(1.), .25), smoothstep(.25, .0, p.y)) ;
  return c;
}`,

  // One stitch of knitting per block: two plump strands of twisted yarn in a V,
  // long enough to tuck under the row below, so a picture reads as a jumper.
  knit: `
vec2 map(vec3 p){
  vec3 q = vec3(abs(p.x), p.y, p.z + .05);
  vec3 a = vec3(.03, .62, .62), b = vec3(.36, .82, -.3), d = b - a;
  float k = clamp(dot(q - a, d) / dot(d, d), 0., 1.);
  float twist = sin(k * 20. - q.x * 14.) * .016;
  return vec2((length(q - a - d * k) - mix(.13, .2, smoothstep(0., .55, k)) - twist) * .8, 0.);
}
vec3 skin(vec3 p, vec3 n, vec3 v, vec3 l, float lit, float ao, float id){
  float ply = .5 + .5 * sin(dot(vec2(abs(p.x), p.z + .05), vec2(-20., -19.)) + 1.);
  float fuzz = pow(1. - max(dot(n, v), 0.), 2.);
  vec3 c = uCol * (.42 + .7 * lit) * mix(.72, 1.06, ply) * mix(.55, 1., ao);
  return c + mix(uCol, vec3(1.), .4) * fuzz * .2;
}`,

  // Fat glass beads threaded on the board, hole up.
  bead: `
vec2 map(vec3 p){
  vec3 q = p - vec3(0., .42, -.24);
  vec2 r = abs(vec2(length(q.xz) - .305, q.y)) - vec2(.175, .36) + .16;
  return vec2(length(max(r, 0.)) + min(max(r.x, r.y), 0.) - .16, 0.);
}
vec3 skin(vec3 p, vec3 n, vec3 v, vec3 l, float lit, float ao, float id){
  vec2 q = p.xz - vec2(0., -.24);
  float r = length(q);
  float hole = smoothstep(.25, .17, r);
  vec3 c = uCol * (.5 + .6 * lit);
  c = mix(c, mix(uCol, vec3(1.), .45), smoothstep(.2, .9, dot(normalize(q + .001), vec2(.5, .86))) * .5 * n.y);
  c = mix(c, uCol * .24, hole * smoothstep(.8, .55, p.y));
  float s = max(dot(n, normalize(l + v)), 0.);
  return c * mix(.6, 1., ao) + smoothstep(.95, .985, s) * .85;
}`,

  // A flower bed: five cupped petals round a pale button, over dark leaves of
  // the same hue. Each is turned its own way.
  blossom: `
vec2 map(vec3 p){
  vec3 q = p - vec3(0., .62, -.14);
  q.xz *= rot(uVar * .42 + .2);
  float s = PI * .4, a = atan(q.x, q.z);
  a = mod(a + s * .5, s) - s * .5;
  float r = length(q.xz);
  vec3 w = vec3(sin(a) * r, q.y - r * r * .55, cos(a) * r);
  vec2 d = vec2(egg(w, vec3(0., .03, .29), vec3(.2, .085, .225)) * .75, 0.);
  d = u(d, vec2(egg(q, vec3(0., .09, 0.), vec3(.15, .11, .15)) * .9, 1.));
  return u(d, vec2(box(p, vec3(0., .26, -.08), vec3(.49, .26, .49), .12), 2.));
}
vec3 skin(vec3 p, vec3 n, vec3 v, vec3 l, float lit, float ao, float id){
  if (id > 1.5) return uCol * (n.y > .5 ? .66 : .42);
  float r = length(p.xz - vec2(0., -.14));
  if (id > .5) return mix(uCol, vec3(1., .95, .72), .78) * (.6 + .5 * lit);
  vec3 c = mix(uCol * .85, mix(uCol, vec3(1.), .22), smoothstep(.1, .42, r));
  return c * (.68 + .48 * lit) * mix(.62, 1., ao);
}`,

  // Painted cross-head screws, each done up to its own angle in a steel plate.
  bolt: `
vec2 map(vec3 p){
  vec3 q = p - vec3(0., .5, -.12);
  float r = length(q.xz);
  float head = max(r - .455, length(vec3(q.x, q.y + .62, q.z)) - .93);
  head = -smin(-head, -(-q.y), .03);
  vec2 k = abs(rot(uVar * .55 + .25) * q.xz);
  float slot = min(max(k.x - .062, k.y - .27), max(k.y - .062, k.x - .27));
  head = max(head, -max(slot, .17 - q.y));
  return u(vec2(head * .85, 0.), vec2(box(p, vec3(0., .25, -.12), vec3(.495, .25, .495), .03), 1.));
}
vec3 skin(vec3 p, vec3 n, vec3 v, vec3 l, float lit, float ao, float id){
  if (id > .5) return uCol * (n.y > .5 ? .74 : .42) * mix(.55, 1., ao);
  vec2 q = p.xz - vec2(0., -.12);
  if (p.y < .5 + .24 && length(q) < .3 && n.y > .9) return uCol * .2;
  float a = atan(q.y, q.x);
  float glare = pow(abs(cos(a + .85)), 10.) * smoothstep(.04, .3, length(q));
  vec3 c = uCol * (.56 + .54 * lit) * mix(.5, 1., ao);
  c += mix(uCol, vec3(1.), .55) * glare * .3;
  return c + pow(max(dot(n, normalize(l + v)), 0.), 50.) * .45;
}`,

  // Paper pinwheels: four flaps folded over, their pale backs showing between.
  origami: `
vec2 fold(vec2 q){                                                // turn any quarter into the first
  if (q.x * q.y < 0.) q = vec2(-q.y, q.x) * (q.x < 0. ? -1. : 1.);
  return abs(q);
}
vec2 map(vec3 p){
  vec2 q = p.xz - vec2(0., -.06);
  vec2 f = fold(q);
  float m = max(f.x, f.y);
  float t = f.x - f.y;
  float flap = .62 + .5 * t + .1 * (.5 - m);
  float low = .58 + .06 * m;
  float h = t > 0. ? flap : low;
  return vec2(max(m - .49, (p.y - h) * .55) * .8, t > 0. ? 0. : 1.);
}
vec3 skin(vec3 p, vec3 n, vec3 v, vec3 l, float lit, float ao, float id){
  vec2 q = p.xz - vec2(0., -.06);
  vec3 face = id > .5 ? mix(uCol, vec3(1., .98, .94), .42) : uCol * .9;
  float turn = q.x * q.y > 0. ? (q.x > 0. ? .8 : 1.14) : (q.x > 0. ? .98 : .92);
  if (n.y < .35) return uCol * .42;
  float grain = (hash(floor(p * 60.)) - .5) * .03;
  vec2 f = abs(q);
  float crease = smoothstep(.0, .05, abs(f.x - f.y));
  return face * (turn * (id > .5 ? .88 : 1.) + grain) * mix(.72, 1., crease);
}`,
};

const HEAD = GLSL + `uniform vec3 uCol; uniform float uVar, uSpan, uMid, uLift, uShade;\n`;
const TILT = "0.5";
const MAIN = `
void main(){
  vec2 q = uv * uSpan * .5;
  vec3 d = normalize(vec3(0., -1., -${TILT}));
  // uLift slides the model so it sits where the caller wants it on screen.
  vec3 ro = vec3(q.x, 0., -q.y + uMid - uLift) - d * 2.4, l = normalize(vec3(-.5, 1.1, .4));
  float t = 0.; vec2 h = vec2(1.); bool hit = false;
  for (int i = 0; i < 90; i++) {
    h = map(ro + d * t);
    if (h.x < .0015) { hit = true; break; }
    t += h.x;
    if (t > 4.) break;
  }
  float tg = -ro.y / d.y;
  if (!hit || t > tg) {
    vec3 g = ro + d * tg;
    float s = 1., k = .02;
    for (int i = 0; i < 20; i++) { float m = map(g + l * k).x; s = min(s, 7. * m / k); k += clamp(m, .02, .1); }
    float a = (1. - clamp(s, 0., 1.)) * .3 * uShade;
    gl_FragColor = vec4(vec3(.3, .16, .06) * a, a);
    return;
  }
  vec3 p = ro + d * t;
  vec2 e = vec2(.003, -.003);
  vec3 n = normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x);
  float ao = clamp(.3 + .7 * (map(p + n * .03).x / .03 * .5 + map(p + n * .09).x / .09 * .5), 0., 1.);
  gl_FragColor = vec4(clamp(skin(p, n, -d, l, max(dot(n, l), 0.), ao, h.y), 0., 1.), 1.);
}`;
const UNIFORMS = ["uCol", "uVar", "uSpan", "uMid", "uLift", "uShade"];

/** Stepping stone between the 4x render and the sprite: one big shrink would skip pixels. */
const halfway = document.createElement("canvas");

function bake(model: Tile3D | Block3D, hex: string, px: number, span: number, mid: number, lift: number, variant: number, shadow: boolean): HTMLCanvasElement | null {
  const big = px * 4; // halved twice below, for smooth edges
  const m = useModel(`block-${model}`, () => HEAD + MODELS[model] + MAIN, UNIFORMS, big, big, false);
  if (!m) return null;
  const { gl, canvas, loc } = m;
  const [r, g, b] = hexToRgb(hex);
  gl.uniform3f(loc.uCol, r / 255, g / 255, b / 255);
  gl.uniform1f(loc.uVar, variant);
  gl.uniform1f(loc.uSpan, span);
  gl.uniform1f(loc.uMid, mid);
  gl.uniform1f(loc.uLift, lift);
  gl.uniform1f(loc.uShade, shadow ? 1 : 0);
  gl.viewport(0, 0, big, big);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  const mid2 = halfway.getContext("2d")!;
  if (halfway.width !== px * 2) halfway.width = halfway.height = px * 2;
  else mid2.clearRect(0, 0, px * 2, px * 2);
  mid2.drawImage(canvas, 0, canvas.height - big, big, big, 0, 0, px * 2, px * 2);
  const out = document.createElement("canvas");
  out.width = px;
  out.height = px;
  out.getContext("2d")!.drawImage(halfway, 0, 0, px, px);
  return out;
}

// ---------- colony tiles ----------

/** A tile sprite's width in tiles: the extra is room for its shadow. */
export const TILE_SPAN = 1.3;
const TILE_PX = 168;
export interface TileArt {
  canvas: HTMLCanvasElement;
  /** The same picture for the queue's DOM tiles. */
  url: string;
}
const tiles = new Map<string, TileArt>();

/** Sprite for a colony tile, or null for Classic or while it isn't ready. */
export function tileArt(style: TileStyle, hex: string): TileArt | null {
  const key = `${style}|${hex}`;
  let art = tiles.get(key);
  if (!art) {
    const canvas = bake(style, hex, TILE_PX, TILE_SPAN, 0, 0.1, 0, true);
    if (!canvas) return null;
    if (tiles.size > 120) tiles.clear();
    art = { canvas, url: canvas.toDataURL() };
    tiles.set(key, art);
  }
  return art;
}

// ---------- picture blocks ----------

/** A block sprite covers this many cells, with the cell itself starting at (BLOCK_X, BLOCK_Y). */
const BLOCK_SPAN = 2;
const BLOCK_X = 0.5;
const BLOCK_Y = 0.3;
export const VARIANTS = 3;
const blocks = new Map<string, HTMLCanvasElement>();

export interface BlockSet {
  /** Draw one block filling the cell at (x, y), in device pixels. */
  draw(ctx: CanvasRenderingContext2D, x: number, y: number, hex: string, i: number): void;
}

/**
 * All sprites for a style at one cell size (device pixels), or null for
 * Classic or while they aren't ready. `i` (any number, e.g. the cell index)
 * picks a variant, so neighbours differ.
 */
export function blockSet(style: BlockStyle, colors: string[], cell: number): BlockSet | null {
  if (style === "classic" || cell < 6) return null;
  const px = Math.ceil(cell * BLOCK_SPAN);
  const key = (hex: string, v: number) => `${style}|${px}|${hex}|${v}`;
  // A few at a time, so a level's 30-odd sprites don't hold up a frame.
  const stop = performance.now() + 6;
  for (const hex of colors) for (let v = 0; v < VARIANTS; v++) {
    if (blocks.has(key(hex, v))) continue;
    if (performance.now() > stop) return null;
    if (blocks.size > 400) blocks.clear();
    const c = bake(style, hex, px, BLOCK_SPAN, BLOCK_SPAN / 2 - BLOCK_Y - 0.5, 0.45, v, false);
    if (!c) return null;
    blocks.set(key(hex, v), c);
  }
  return {
    draw(ctx, x, y, hex, i) {
      const v = ((i * 2654435761) >>> 16) % VARIANTS;
      // Whole pixels only, or blocks this small turn to mush.
      ctx.drawImage(blocks.get(key(hex, v))!, Math.round(x - BLOCK_X * cell), Math.round(y - BLOCK_Y * cell));
    },
  };
}

/** The same for colony tiles, which are all 3D. */
export const awaitingTile = (ready: unknown) => !ready && !no3D();
/** True while a style's sprites are still to come (no WebGL: never). */
export const awaiting = (style: TileStyle | BlockStyle, ready: unknown) => style !== "classic" && !ready && !no3D();
