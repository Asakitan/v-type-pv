// Shared 2-D effect helpers for S08 / S09 / S10 (all deterministic, drawn into the scene canvas).
// The pro post-pass halftone (fx.halftone) only paints the top sky band (y < 420), so the screentone used on the
// LOGO reveal / end-card glitches is drawn here, on a 45-degree dot lattice, in the generator palette.
import { PAL } from '../cfg.js';
import { sstep, vnoise } from '../core.js';
import { rgbaHex } from './s09_logo.js';

const TAU = Math.PI * 2;

// 45-degree screentone: dots on a rotated lattice; radiusFn(x, y) gives the dot radius in px (<= 0.25 = skipped)
export function screentone(ctx, x0, y0, x1, y1, pitch, radiusFn, fill) {
  ctx.save(); ctx.fillStyle = fill; ctx.beginPath();
  const s = pitch * 0.7071;
  for (let j = Math.max(0, Math.floor(y0 / s)); j * s <= y1; j++) {
    const y = j * s, off = (j & 1) ? pitch * 0.5 : 0;
    for (let x = Math.floor(x0 / pitch) * pitch + off; x <= x1; x += pitch) {
      const r = radiusFn(x, y); if (r > 0.25) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
    }
  }
  ctx.fill(); ctx.restore();
}

// radial screentone burst: dots shrink outwards, magentaHot core ring -> violetBright rim; k = 0..1 overall dot size, a = alpha
export function toneBurst(ctx, cx, cy, R, pitch, k, a) {
  if (a <= 0.01 || R < 6 || k <= 0.02) return;
  const x0 = Math.max(0, cx - R), x1 = Math.min(720, cx + R), y0 = Math.max(0, cy - R), y1 = Math.min(1280, cy + R);
  const rad = (x, y) => { const d = Math.hypot(x - cx, y - cy) / R; return d >= 1 ? 0 : Math.min(pitch * 0.46, pitch * 0.62 * k * Math.pow(1 - d, 1.15)); };
  const inner = (x, y) => (Math.hypot(x - cx, y - cy) < R * 0.5 ? rad(x, y) : 0);
  const outer = (x, y) => (Math.hypot(x - cx, y - cy) >= R * 0.5 ? rad(x, y) : 0);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
  screentone(ctx, x0, y0, x1, y1, pitch, inner, rgbaHex(PAL.magentaDeep, 0.9));
  screentone(ctx, x0, y0, x1, y1, pitch, outer, rgbaHex(PAL.violet, 0.95));
  ctx.restore();
}

// horizontal screentone strip (end-card glitch): dots swell around the band centre line yc, modulated along x by smooth noise
export function toneStrip(ctx, yc, half, pitch, amp, t, seed = 5) {
  if (amp <= 0.01) return;
  const rad = (x, y) => {
    const d = Math.abs(y - yc) / half; if (d >= 1) return 0;
    const m = 0.5 + 0.5 * vnoise(x * 0.011 + t * 9, seed);
    return Math.min(pitch * 0.44, pitch * 0.5 * amp * (1 - d) * (0.35 + 0.65 * m));
  };
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5;
  screentone(ctx, 0, yc - half, 720, yc + half, pitch, rad, rgbaHex(PAL.magenta, 0.8));
  ctx.restore();
}

// soft glow dot / blob in a palette colour (additive)
export function glowDot(ctx, x, y, r, hex, a) {
  if (a <= 0.005) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgbaHex(hex, a)); g.addColorStop(0.45, rgbaHex(hex, a * 0.35)); g.addColorStop(1, rgbaHex(hex, 0));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}

export const pulse = (t, a, b, c, d) => sstep(a, b, t) * (1 - sstep(c, d, t));
