// Shared constants and pure maths. Every frame is a pure function of the time t (seconds); no Math.random, no Date.
export const W = 720, H = 1280, FPS = 30;
export const FRAMES = 454;                 // dl.mp4: 454 frames, frame number n (1-based) = t (n - 1) / 30
export const DUR = FRAMES / FPS;           // 15.133 s

export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));             // 0..1 progress of t inside [a, b]
export const sstep = (a, b, x) => { const u = seg(x, a, b); return u * u * (3 - 2 * u); };
export const easeOut = (u, p = 3) => 1 - Math.pow(1 - clamp(u), p);
export const easeIn = (u, p = 3) => Math.pow(clamp(u), p);
export const easeInOut = (u) => { u = clamp(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
export const TAU = Math.PI * 2;
export const rad = (d) => (d * Math.PI) / 180;
export const fr = (n) => (n - 1) / FPS;      // original frame number (1-based) -> time

// integer hash -> [0,1)
export function hash1(n) {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  n ^= n >>> 16;
  return (n >>> 0) / 4294967296;
}
// smooth 1-D value noise in [-1, 1]; x continuous (so it is a smooth pure function of t, not a per-frame random)
export function vnoise(x, seed = 0) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  const a = hash1(i * 374761393 + seed * 668265263 + 1013), b = hash1((i + 1) * 374761393 + seed * 668265263 + 1013);
  return (a + (b - a) * u) * 2 - 1;
}
export function fbm(x, seed = 0, oct = 3) {
  let s = 0, a = 0.5, f = 1;
  for (let k = 0; k < oct; k++) { s += a * vnoise(x * f, seed + k * 31); a *= 0.5; f *= 2.03; }
  return s;
}
export const hex = (s) => s;     // colours are plain CSS strings
export function rgba(r, g, b, a = 1) { return `rgba(${r | 0},${g | 0},${b | 0},${a})`; }


