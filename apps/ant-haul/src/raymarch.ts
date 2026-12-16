// Shared WebGL core for art that's raymarched from signed-distance models and
// baked into ordinary 2D sprites (ants3d.ts, blocks3d.ts). Nothing here runs
// per frame once the sprites exist.

/** Distance-field helpers for the shaders. */
export const GLSL = `
precision highp float;
varying vec2 uv;
const float PI = 3.14159265;
vec2 u(vec2 a, vec2 b){ return a.x < b.x ? a : b; }
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float ball(vec3 p, vec3 c, float r){ return length(p - c) - r; }
float egg(vec3 p, vec3 c, vec3 r){ p -= c; float k = length(p / r); return k * (k - 1.) / max(length(p / (r * r)), 1e-3); }
float cap(vec3 p, vec3 a, vec3 b, float r){ vec3 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)) - r; }
float cone(vec3 p, vec3 a, vec3 b, float r, float s){ vec3 q = p - a, d = b - a; float h = clamp(dot(q, d) / dot(d, d), 0., 1.); return (length(q - d * h) - mix(r, s, h)) * .9; }
float box(vec3 p, vec3 c, vec3 b, float r){ vec3 q = abs(p - c) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float hash(vec3 p){ return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.5); }
`;

const VERT = `attribute vec2 p; varying vec2 uv; void main(){ uv = p; gl_Position = vec4(p, 0., 1.); }`;

interface Program {
  prog: WebGLProgram;
  /** Filled in once linked. */
  loc: Record<string, WebGLUniformLocation | null> | null;
}
interface Baker {
  canvas: HTMLCanvasElement;
  gl: WebGLRenderingContext;
  /** KHR_parallel_shader_compile, where there is one. */
  parallel: { COMPLETION_STATUS_KHR: number } | null;
  programs: Map<string, Program>;
}
let baker: Baker | null = null;
let unsupported = false;

/** True if there's no WebGL, so callers should settle for the flat art. */
export const no3D = () => unsupported;

function getBaker(): Baker | null {
  // iOS drops WebGL contexts in the background; just start a new one.
  if (baker && !baker.gl.isContextLost()) return baker;
  if (unsupported) return null;
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  if (!gl) {
    unsupported = true;
    return null;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  baker = { canvas, gl, parallel: gl.getExtension("KHR_parallel_shader_compile"), programs: new Map() };
  return baker;
}

export interface Ready {
  gl: WebGLRenderingContext;
  canvas: HTMLCanvasElement;
  loc: Record<string, WebGLUniformLocation | null>;
}

/**
 * Select a model's shader, with room for a `w` × `h` drawing (at the canvas's
 * bottom-left). Compiles it on first use (~0.2 s); with `wait` off it returns
 * null while that's still going on in the background.
 */
export function useModel(key: string, frag: () => string, uniforms: string[], w: number, h: number, wait: boolean): Ready | null {
  const b = getBaker();
  if (!b) return null;
  const { gl, parallel, canvas } = b;
  let p = b.programs.get(key);
  if (!p) {
    const prog = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag()]] as const) {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      gl.attachShader(prog, sh);
    }
    gl.bindAttribLocation(prog, 0, "p");
    gl.linkProgram(prog);
    p = { prog, loc: null };
    b.programs.set(key, p);
    if (!wait) return null;
  }
  if (!p.loc) {
    if (!wait && parallel && !gl.getProgramParameter(p.prog, parallel.COMPLETION_STATUS_KHR)) return null;
    if (!gl.getProgramParameter(p.prog, gl.LINK_STATUS)) {
      if (!gl.isContextLost()) {
        unsupported = true;
        console.error("3D shader", key, (gl.getAttachedShaders(p.prog) ?? []).map((sh) => gl.getShaderInfoLog(sh)).join());
      }
      return null;
    }
    p.loc = Object.fromEntries(uniforms.map((n) => [n, gl.getUniformLocation(p!.prog, n)]));
  }
  if (canvas.width < w || canvas.height < h) {
    canvas.width = Math.max(canvas.width, w);
    canvas.height = Math.max(canvas.height, h);
  }
  gl.useProgram(p.prog);
  return { gl, canvas, loc: p.loc };
}
