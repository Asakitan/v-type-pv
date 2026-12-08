// Small helpers shared by S05 / S06.
// kf(t, [[t0,v0],[t1,v1],...]) : piecewise smoothstep interpolation of keyframes, clamped at both ends.
export function kf(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i];
    if (t <= t1) {
      const [t0, v0] = keys[i - 1], u = (t - t0) / (t1 - t0 || 1), s = u * u * (3 - 2 * u);
      return v0 + (v1 - v0) * s;
    }
  }
  return keys[keys.length - 1][1];
}
// linear version (for curves that should keep moving through the key)
export function kfl(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i];
    if (t <= t1) { const [t0, v0] = keys[i - 1]; return v0 + (v1 - v0) * ((t - t0) / (t1 - t0 || 1)); }
  }
  return keys[keys.length - 1][1];
}


