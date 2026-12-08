// S07 UI overlay: left tag stack, chamfered top-right cyber nameplate, bottom-right HUD icon row.
import { seg, easeOut, lerp, clamp, vnoise } from '../core.js';
import * as D from '../draw.js';
import { PAL } from '../cfg.js';

// generator palette: obsidian ink slabs, neon magenta corner tabs / bars, white type, cyan only as thin accents
const NAVY = PAL.ink, MAG = PAL.magenta, WHITE = '#FFFFFF', YEL = PAL.magentaHot, CYN = PAL.cyan;
const ZH = D.ZH_FAMILY;
const EN = '"Arial Black", "Inter Black", "Arial", sans-serif';

function boot(t, t0, t1, seed) {
  if (t < t0) return 0;
  if (t >= t1) return 1;
  return vnoise(t * 60 + seed * 13.7, seed) > -0.25 ? 1 : 0.25;
}
function txt(ctx, s, x, y, size, { font = ZH, weight = '800', fill = WHITE, alpha = 1, sx = 1, base = 'middle', stroke = 0, strokeCol = null } = {}) {
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(sx, 1);
  ctx.font = `${weight} ${size}px ${font}`; ctx.textBaseline = base; ctx.fillStyle = fill;
  if (stroke) { ctx.strokeStyle = strokeCol || fill; ctx.lineWidth = stroke; ctx.lineJoin = 'round'; ctx.strokeText(s, 0, 0); }
  ctx.fillText(s, 0, 0); ctx.restore();
}
function measure(ctx, s, size, font = ZH, weight = '800') { ctx.font = `${weight} ${size}px ${font}`; return ctx.measureText(s).width; }

// boot bar: navy slab wipes in with a bright cyan scan edge, faint scanlines inside, then settles
function bar(ctx, t, x, y, w, h, t0, dur = 0.12) {
  const u = easeOut(seg(t, t0, t0 + dur), 3);
  if (u <= 0) return 0;
  ctx.fillStyle = NAVY; ctx.fillRect(x, y, w * u, h);
  ctx.fillStyle = 'rgba(141,107,255,0.08)';
  for (let yy = y + 3; yy < y + h - 1; yy += 4) ctx.fillRect(x + 3, yy, w * u - 4, 1.2);
  ctx.fillStyle = CYN; ctx.fillRect(x, y, 2.5, h);
  const edge = 1 - seg(t, t0 + dur, t0 + dur + 0.1);
  if (edge > 0) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = edge;
    const ex = x + w * u;
    const g = ctx.createLinearGradient(ex - 34, 0, ex, 0);
    g.addColorStop(0, 'rgba(255,56,176,0)'); g.addColorStop(1, 'rgba(255,56,176,0.55)');
    ctx.fillStyle = g; ctx.fillRect(ex - 34, y, 34, h);
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(ex - 2, y - 2, 2.5, h + 4);
    ctx.restore();
  }
  return u;
}
// deterministic "decode" reveal: characters past the progress front show scrambled glyphs
const GLY = '#/\\_=+01<>[]%';
function decode(s, t, t0, dur, seed) {
  if (t >= t0 + dur) return s;
  if (t < t0) return '';
  const k = seg(t, t0, t0 + dur) * (s.length + 2);
  let out = '';
  for (let i = 0; i < s.length; i++) {
    if (i < k - 2) out += s[i];
    else if (i < k) out += GLY[Math.floor((0.5 + 0.5 * vnoise(t * 50 + i * 3.7, seed)) * GLY.length) % GLY.length];
  }
  return out;
}

export function leftTags(ctx, t, CFG) {
  if (t < 6.5) return;
  ctx.save();
  if (bar(ctx, t, 48, 757, 106, 33, 6.52) >= 1) {
    const v = boot(t, 6.8, 6.9, 1);
    if (t >= 6.76) { ctx.fillStyle = WHITE; ctx.fillRect(58, 771, 13 * clamp(seg(t, 6.76, 6.8)), 5.5); }
    ctx.globalAlpha = v;
    txt(ctx, decode(CFG.tag, t, 6.8, 0.1, 2), 77, 774, 17, { font: EN, weight: '900', sx: 1.04 });
    ctx.globalAlpha = 1;
  }
  const sl = [[842, 6.56, 6.7], [885, 6.6, 6.74]];
  sl.forEach(([y, tb, tt], i) => {
    const w = Math.max(114, 36 + measure(ctx, CFG.slogan[i], 19) + 14);
    if (bar(ctx, t, 48, y, w, 31, tb) >= 1) {
      const v = boot(t, tt, tt + 0.1, 3 + i);
      ctx.globalAlpha = v;
      txt(ctx, '//', 57, y + 16, 16, { font: EN, weight: '900', sx: 0.9, fill: CYN });
      txt(ctx, decode(CFG.slogan[i], t, tt + 0.02, 0.12, 5 + i), 84, y + 16, 19, { stroke: 0.5 });
      ctx.globalAlpha = 1;
    }
  });
  const a = boot(t, 6.84, 6.92, 7);
  if (a > 0) {
    ctx.save(); ctx.shadowColor = 'rgba(255,56,176,0.5)'; ctx.shadowBlur = 8;
    txt(ctx, `[ ${CFG.title} ]`, 94, 809, 33, { alpha: a * 0.92, weight: '700', fill: '#FFFFFF', stroke: 4.5, strokeCol: 'rgba(94,62,196,0.9)' });
    ctx.restore();
  }
  ctx.restore();
}

export function nameplate(ctx, t, CFG) {
  if (t < 7.17) return;
  const X1 = 709, X0 = 291, Y0 = 67, Y1 = 155;
  const u = easeOut(seg(t, 7.17, 7.36), 2.2);
  const x0 = lerp(560, X0, u);
  ctx.save();
  ctx.fillStyle = NAVY;
  ctx.beginPath();
  ctx.moveTo(x0 + 10, Y0); ctx.lineTo(X1, Y0); ctx.lineTo(X1, Y1); ctx.lineTo(x0, Y1); ctx.lineTo(x0, Y0 + 10); ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(215,204,223,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();   // thin silver rim: separates the ink slab from the dark sky
  ctx.fillStyle = 'rgba(141,107,255,0.07)';
  for (let yy = Y0 + 4; yy < Y1; yy += 6) ctx.fillRect(x0 + 2, yy, X1 - x0 - 4, 2);
  const edge = 1 - seg(t, 7.3, 7.42);
  if (edge > 0) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = edge;
    const g = ctx.createLinearGradient(x0, 0, x0 + 60, 0);
    g.addColorStop(0, 'rgba(255,56,176,0.5)'); g.addColorStop(1, 'rgba(255,56,176,0)');
    ctx.fillStyle = g; ctx.fillRect(x0, Y0, 60, Y1 - Y0);
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(x0 - 1, Y0 - 3, 2.5, Y1 - Y0 + 6);
    ctx.restore();
  }

  for (let k = 0; k < 4; k++) {
    const yy = Y0 + 10 + k * 21, dx = 10 * vnoise(t * 7 + k * 3.3, 40 + k);
    ctx.fillStyle = NAVY; ctx.fillRect(x0 - 6 + dx, yy, 16, 3 + (k % 2) * 2);
  }
  if (t < 7.46) {
    ctx.fillStyle = YEL;
    for (let k = 0; k < 5; k++) {
      const n = vnoise(t * 25 + k * 5.1, 50 + k);
      if (n > -0.1) ctx.fillRect(lerp(x0 + 20, X1 - 40, (k * 0.23 + 0.1) % 1) + n * 20, Y0 + 14 + k * 15, 22 + 30 * Math.abs(n), 3);
    }
  }
  ctx.fillStyle = MAG;
  ctx.fillRect(Math.max(x0, 318), 61, 13, 11);
  ctx.fillRect(699, 98, 10, 64); ctx.fillRect(686, 154, 23, 8);
  ctx.fillStyle = WHITE; ctx.fillRect(703, 98, 15, 3);
  if (u > 0.9) {
    ctx.save(); ctx.font = `900 8px ${EN}`; ctx.fillStyle = CYN; ctx.textAlign = 'right'; ctx.textBaseline = 'top';
    ctx.fillText('VIRTUAL', 689, 76); ctx.fillText('CIRCLE', 689, 85); ctx.restore();
  }
  if (t >= 7.37) {
    const k = clamp(seg(t, 7.37, 7.5));
    ctx.fillStyle = CYN; ctx.fillRect(322, 85, 13, 4.5);
    const small = `[ ${CFG.title} ]`;
    txt(ctx, small, 344, 88, 17.5, { weight: '700', alpha: boot(t, 7.37, 7.43, 9), stroke: 0.3 });
    const zh = CFG.name, en = CFG.nameEn;
    let zs = 36, es = 29;
    const avail = 688 - 326;
    let wz = measure(ctx, zh, zs), we = measure(ctx, en, es, D.COND_FAMILY, '900'), wsum = wz + 10 + we;
    const f = Math.min(1, avail / wsum);
    const sx = Math.max(0.82, f), sz = f / sx;
    zs *= sz; es *= sz; wz *= sz * sx;
    const all = zh + ' ' + en, shown = Math.floor(k * (all.length + 0.999));
    const zhN = Math.min(zh.length, shown), enN = Math.max(0, shown - zh.length - 1);
    const baseY = 128;
    if (zhN > 0) txt(ctx, zh.slice(0, zhN), 326, baseY, zs, { sx, stroke: 1.2 });
    if (enN > 0) txt(ctx, en.slice(0, enN), 326 + wz + 10, baseY + 1, es, { sx, font: D.COND_FAMILY, weight: '900', fill: '#F8FBFF' });
    if (k < 1) {
      const cx = 326 + (zhN < zh.length ? measure(ctx, zh.slice(0, zhN), zs) * sx : wz + 10 + measure(ctx, en.slice(0, enN), es, D.COND_FAMILY, '900') * sx);
      ctx.fillStyle = YEL; ctx.fillRect(cx + 2, baseY - zs * 0.45, 4, zs * 0.9);
    }
  }
  ctx.restore();
}

export function iconRow(ctx, t) {
  const a = boot(t, 6.86, 6.94, 21);
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  ctx.strokeStyle = MAG; ctx.fillStyle = MAG; ctx.lineWidth = 1.7;
  const cy = 1247, s = 8;
  let cx = 563;
  ctx.beginPath();
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.moveTo(cx + dx * s, cy + dy * s); ctx.lineTo(cx + dx * 3, cy + dy * 3); }
  ctx.stroke();
  cx = 597; ctx.strokeRect(cx - s, cy - s, 2 * s, 2 * s);
  ctx.beginPath(); ctx.moveTo(cx - s, cy - s); ctx.lineTo(cx + s, cy + s); ctx.moveTo(cx + s, cy - s); ctx.lineTo(cx - s, cy + s); ctx.stroke();
  cx = 632; ctx.beginPath(); ctx.moveTo(cx - s, cy - s); ctx.lineTo(cx + s, cy + s); ctx.moveTo(cx + s, cy - s); ctx.lineTo(cx - s, cy + s); ctx.stroke();
  ctx.fillRect(cx - 3, cy - 3, 6, 6); for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) ctx.fillRect(cx + dx * s - 2, cy + dy * s - 2, 4, 4);
  cx = 664; ctx.strokeRect(cx - s, cy - s, 2 * s, 2 * s); ctx.fillRect(cx - 2, cy - 2, 4, 4);
  ctx.font = `900 8px ${EN}`; ctx.textAlign = 'right'; ctx.textBaseline = 'top';
  ctx.fillText('VIRTUAL', 712, 1238); ctx.fillText('CIRCLE', 712, 1247);
  ctx.fillRect(555, 1264, 165, 2); ctx.fillRect(555, 1262, 7, 5);
  ctx.restore();
}
