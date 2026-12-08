// Shared 2-D drawing helpers: lavender sky gradients, AE guide grid + registration crosshairs,
// cached anime halftone sky dot-matrix, condensed display type, and cel rim-lit sprite helpers.
import { W, H, clamp, lerp, TAU } from './core.js';
import { CFG } from './cfg.js';

export const COND_FAMILY = 'Impact, "Anton", "Arial Black", "Inter Display Black", "Inter Black", "Arial Narrow", sans-serif';
export const ZH_FAMILY = '"Noto Sans SC", "PingFang SC", "Microsoft YaHei UI", "Microsoft YaHei", "Inter Black", sans-serif';

const STOPS_A = [[0, '#140B2B'], [0.19, '#1E1245'], [0.38, '#2A1B66'], [0.5, '#3A2686'], [0.6, '#4F36A8'], [0.68, '#6E52C8'], [0.76, '#9A82DE'], [0.84, '#C4B5EC'], [0.92, '#E4DCF6'], [1, '#F1ECFB']];
const STOPS_B = [[0, '#1A0B2E'], [0.2, '#26164F'], [0.31, '#35206F'], [0.4, '#432C8E'], [0.5, '#5A3CB0'], [0.58, '#7457CC'], [0.66, '#9C84E0'], [0.72, '#C2B2EC'], [0.81, '#E1D8F4'], [0.91, '#EDE6F7'], [1, '#F6F2FC']];

export function bgGradient(ctx, variant = 'a') {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  for (const [o, c] of (variant === 'b' ? STOPS_B : STOPS_A)) g.addColorStop(o, c);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

let HT_SKY = null;
export function halftoneSky(ctx, alpha = 0.28) {
  if (alpha <= 0.005) return;
  if (!HT_SKY) {
    HT_SKY = document.createElement('canvas'); HT_SKY.width = W; HT_SKY.height = 420;
    const g = HT_SKY.getContext('2d');
    const step = 11;
    for (let y = -20; y < 400; y += step * 0.7071) {
      const row = Math.round(y / (step * 0.7071));
      const fade = Math.pow(clamp(1 - y / 380, 0, 1), 1.45);
      if (fade <= 0.02) continue;
      const r = 1.0 + 2.5 * fade;
      g.fillStyle = `rgba(255,235,255,${(0.48 * fade).toFixed(3)})`;
      g.beginPath();
      for (let x = (row % 2 ? step * 0.5 : 0); x < W + step; x += step) {
        g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU);
      }
      g.fill();
    }
  }
  ctx.save(); ctx.globalAlpha *= alpha; ctx.drawImage(HT_SKY, 0, 0); ctx.restore();
}

const GRID = [[0, 106, W, 106], [0, 232, W, 232], [0, 330, W, 330], [0, 652, W, 652], [0, 902, W, 902], [132, 0, 132, H], [228, 0, 228, 700], [470, 0, 470, 700], [604, 0, 604, 900]];
const CROSSES = [[132, 106], [228, 232], [470, 232], [604, 330], [132, 652], [604, 652], [132, 902]];
export function grid(ctx, alpha = 0.22, dy = 0, pro = true) {
  ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${alpha})`; ctx.lineWidth = 1.35;
  ctx.beginPath();
  for (const [a, b, c, d] of GRID) { ctx.moveTo(a, b + dy); ctx.lineTo(c, d + dy); }
  ctx.stroke();
  if (pro) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.min(0.65, alpha * 2.1)})`; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (const [cx, cy] of CROSSES) {
      ctx.moveTo(cx - 5, cy + dy); ctx.lineTo(cx + 5, cy + dy);
      ctx.moveTo(cx, cy + dy - 5); ctx.lineTo(cx, cy + dy + 5);
    }
    ctx.stroke();
  }
  ctx.restore();
}

export function condText(ctx, str, x, y, { size = 100, sx = 1, fill = '#fff', stroke = null, lw = 0, align = 'left', base = 'alphabetic', rot = 0, font = COND_FAMILY, weight = '900', ls = 0 } = {}) {
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(sx, 1);
  ctx.font = `${weight} ${size}px ${font}`; ctx.textAlign = align; ctx.textBaseline = base;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${ls}px`;
  if (stroke && lw > 0) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.strokeText(str, 0, 0); }
  ctx.fillStyle = fill; ctx.fillText(str, 0, 0);
  ctx.restore();
}

export function spriteAt(ctx, img, ix, iy, sx, sy, s, a = 0, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(sx, sy); if (a) ctx.rotate(a); ctx.scale(s, s);
  ctx.drawImage(img, -ix, -iy); ctx.restore();
}
export const text = (ctx, s, x, y, o = {}) => condText(ctx, s, x, y, { font: ZH_FAMILY, weight: '800', ...o });
export { clamp, lerp, CFG };
