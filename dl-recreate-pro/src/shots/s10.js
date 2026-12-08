// S10 片尾卡 + 三次小故障   t = 12.133 .. 15.134 s
import { vnoise, W, H } from '../core.js';
import { PAL } from '../cfg.js';
import * as D from '../draw.js';
import { addBand, addBlock } from '../fx.js';
import { rgbaHex, mixHex, INK_BLACK, PEARL_WHITE } from './s09_logo.js';
import { toneStrip } from './s09_fx.js';

const SANS = D.ZH_FAMILY;
const T = (n) => (n - 1) / 30;
const on = (t, n0, n1) => t >= T(n0) - 1e-4 && t < T(n1 + 1) - 1e-4;
// generator palette: capsule / cross / dot = magenta -> magentaDeep, title shadow = magenta + violet, UI = plum/violetDeep greys
const PINK = PAL.magenta;
// neutral-grey level -> purple-grey ramp (floor = ink black, low values sit on plum / violetDeep, bright glitch bars climb to pearl)
const H2 = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const RAMP = [[0, INK_BLACK], [5, mixHex(INK_BLACK, PAL.plum, 0.25)], [44, mixHex(PAL.plum, PAL.obsidian, 0.15)], [78, mixHex(PAL.plum, PAL.violetDeep, 0.55)], [130, mixHex(PAL.violet, PAL.silver, 0.3)], [205, mixHex(PAL.silver, PAL.pearl, 0.5)], [255, PAL.pearl]].map(([v, h]) => [v, H2(h)]);
function tone(v, a = 1) {
  let i = 1; while (i < RAMP.length - 1 && v > RAMP[i][0]) i++;
  const [v0, c0] = RAMP[i - 1], [v1, c1] = RAMP[i], k = Math.min(1, Math.max(0, (v - v0) / (v1 - v0)));
  const c = c0.map((x, j) => Math.round(x + (c1[j] - x) * k));
  return a >= 1 ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}

const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const P = { head: { x: 0, y: 586, w: 720, h: 84 }, pill: { x: 0, y: 506, w: 720, h: 52 }, plus: { x: 84, y: 208, w: 48, h: 48 }, dot: { x: 570, y: 1005, w: 64, h: 64 } };
let K = null, readyKey = null;

function drawHead(g, str, glow) {
  g.save(); g.translate(0, -P.head.y);
  g.font = `900 56px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const cx = 360, cy = 629;
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  const tw = g.measureText(str).width || 560, sx = Math.min(1.12, 562 / tw);
  g.translate(cx, cy); g.scale(sx, 1);
  if (glow) {
    g.shadowColor = rgbaHex(PAL.magenta, 0.9); g.shadowBlur = 10;
    g.fillStyle = PEARL_WHITE; g.strokeStyle = PEARL_WHITE; g.lineWidth = 1; g.fillText(str, 0, 0); g.strokeText(str, 0, 0);
    g.shadowBlur = 17; g.fillText(str, 0, 0); g.shadowBlur = 0;
  }
  // offset shadow (magenta right-down, violet left-up) + a hairline of cyan edge light
  const fa = glow ? 1 : 0.6;                       // the resting title keeps the original's very faint pink-violet offset shadow
  g.fillStyle = rgbaHex(PAL.cyan, 0.2 * fa); g.fillText(str, -2.4, -0.7);
  g.fillStyle = rgbaHex(PAL.violetBright, 0.6 * fa); g.fillText(str, -1.4, -0.5);
  g.fillStyle = rgbaHex(PAL.magenta, 0.72 * fa); g.fillText(str, 1.5, 1.2);
  g.fillStyle = PEARL_WHITE; g.strokeStyle = PEARL_WHITE; g.lineWidth = 0.85; g.fillText(str, 0, 0); g.strokeText(str, 0, 0);
  g.restore();
}
function drawPill(g, str) {
  g.save(); g.translate(0, -P.pill.y);
  g.save(); g.shadowColor = rgbaHex(PAL.magenta, 0.55); g.shadowBlur = 10; g.fillStyle = PAL.magentaDeep; g.fillRect(225, 520, 270, 26); g.restore();     // soft magenta halo under the capsule
  const pg = g.createLinearGradient(0, 520, 0, 546); pg.addColorStop(0, PAL.magenta); pg.addColorStop(1, PAL.magentaDeep);
  g.fillStyle = pg; g.fillRect(225, 520, 270, 26);
  for (const [cx, rows] of [[210, [0, 2]], [217.5, [1]], [495, [1]], [502, [0, 2]]]) for (const r of rows) g.fillRect(cx, 520 + r * 8.67, 7.5, 8.67);
  g.fillStyle = rgbaHex(PAL.magentaHot, 0.55); g.fillRect(225, 520, 270, 1.2); g.fillStyle = rgbaHex(PAL.ink, 0.28); g.fillRect(225, 544.8, 270, 1.2);   // top sheen / bottom shade
  g.fillStyle = INK_BLACK; g.fillRect(225, 529, 6, 8.67); g.fillRect(489, 529, 6, 8.67);
  g.font = `700 15px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = PEARL_WHITE;
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  const tw = g.measureText(str).width || 233; g.translate(366.5, 533.5); g.scale(Math.min(1.08, 234 / tw), 1); g.fillText(str, 0, 0);
  g.restore();
}
function drawPlus(g) { g.save(); g.translate(-P.plus.x, -P.plus.y); g.shadowColor = rgbaHex(PAL.magenta, 0.6); g.shadowBlur = 8; g.fillStyle = PINK; g.fillRect(103.5, 217.5, 10, 30); g.fillRect(93.5, 227.5, 30, 10); g.restore(); }
function drawDot(g) {
  g.save(); g.translate(-P.dot.x, -P.dot.y);
  g.shadowColor = rgbaHex(PAL.magenta, 0.55); g.shadowBlur = 8;
  g.fillStyle = PINK; g.beginPath(); g.arc(601.5, 1036.5, 21.5, 0, Math.PI * 2); g.fill(); g.shadowBlur = 0;
  g.fillStyle = INK_BLACK;
  for (const [dx, dy] of [[0, -13], [13, 0], [0, 13], [-13, 0]]) g.fillRect(601.5 + dx - 5.5, 1036.5 + dy - 5.5, 11, 11);
  g.restore();
}
function drawGhost(g) {
  g.save(); g.translate(0, -520);
  const gr = g.createLinearGradient(0, 530, 0, 678); gr.addColorStop(0, mixHex(INK_BLACK, PAL.plum, 0.26)); gr.addColorStop(1, mixHex(INK_BLACK, PAL.plum, 0.6));
  g.fillStyle = gr; g.font = `900 187px ${D.COND_FAMILY}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  const str = 'VIRTUAL CIRCLE'; if ('letterSpacing' in g) g.letterSpacing = '2px';
  const m = g.measureText(str), tw = m.width, asc = m.actualBoundingBoxAscent || 148;
  g.translate(20, 678); g.scale(685 / tw, 148 / asc); g.fillText(str, 0, 0);
  g.restore();
}
function drawUI(g) {
  const gray = (v) => tone(v * 0.8);
  g.lineWidth = 2;
  g.strokeStyle = gray(44); g.fillStyle = gray(44);
  for (const x0 of [19, 35]) { g.beginPath(); g.moveTo(x0, 19); g.lineTo(x0 + 6, 25); g.lineTo(x0 + 12, 19); g.lineTo(x0 + 12, 22); g.lineTo(x0 + 6, 28); g.lineTo(x0, 22); g.closePath(); g.fill(); }
  g.strokeRect(65, 14, 23, 23); g.beginPath(); g.moveTo(70, 20); g.lineTo(82, 32); g.moveTo(82, 24); g.lineTo(82, 32); g.lineTo(74, 32); g.stroke();
  g.strokeStyle = gray(24); g.lineWidth = 1.5; for (const x0 of [610, 632, 654]) g.strokeRect(x0, 101, 17, 17);
  g.fillStyle = gray(9); g.fillRect(30, 425, 180, 30);
  g.fillStyle = gray(16); g.fillRect(392, 476, 296, 1.5); g.fillStyle = gray(11); g.fillRect(396, 485, 290, 1.5);
  g.fillStyle = gray(15); g.fillRect(47, 165, 13, 13); g.fillRect(665, 262, 15, 6);
  g.fillStyle = gray(14); for (let i = 0; i < 6; i++) g.fillRect(182 + i * 16, 928, 4, 3); for (let i = 0; i < 3; i++) g.fillRect(182 + i * 16, 947, 4, 3);
  g.fillStyle = gray(22); for (const y of [1186, 1200, 1215]) { g.beginPath(); g.arc(696, y, 4.5, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = gray(5); g.beginPath(); g.arc(696, 1200, 2, 0, Math.PI * 2); g.fill();
  g.strokeStyle = gray(78); g.fillStyle = gray(78); g.lineWidth = 1.5;
  for (const [x0, kind] of [[621, 0], [642, 1], [664, 2], [686, 3]]) {
    if (kind === 0 || kind === 2) g.strokeRect(x0 + 3, 1243.5, 8, 8);
    if (kind === 1) { g.beginPath(); g.moveTo(x0 + 2, 1242); g.lineTo(x0 + 12, 1253); g.moveTo(x0 + 12, 1242); g.lineTo(x0 + 2, 1253); g.stroke(); }
    if (kind === 3) g.fillRect(x0 + 5, 1245, 5, 5);
    for (const [dx, dy] of [[0, 0], [12, 0], [0, 12], [12, 12]]) g.fillRect(x0 + dx + 0.5, 1241.5 + dy, 2, 2);
  }
  g.fillStyle = gray(28); g.fillRect(390, 1259, 75, 1.5);
  g.font = 'bold 6px Arial, sans-serif'; g.textBaseline = 'middle'; g.fillStyle = gray(52);
  const s = 'FULL COMPANY LEGAL STATEMENT'; if ('letterSpacing' in g) g.letterSpacing = '0.6px';
  const tw = g.measureText(s).width; g.save(); g.translate(570, 1272); g.scale(135 / tw, 1); g.fillText(s, 0, 0); g.restore();
}
function drawDotted(ctx, x0, x1, y, rows, pitch = 2.8, a = 0.95, d = 1.6) {
  ctx.save(); ctx.fillStyle = rgbaHex(PAL.pearl, a);
  ctx.beginPath(); for (let r = 0; r < rows; r++) for (let x = x0; x < x1; x += pitch) ctx.rect(x, y + r * 2.5, d, d);
  ctx.fill(); ctx.restore();
}
function drawDots(ctx, x0, x1, yc, rows = 3, pitch = 8, gap = 8, r = 1.45) {
  ctx.save(); ctx.fillStyle = PAL.pearl; ctx.beginPath();
  for (let i = 0; i < rows; i++) { const y = yc + (i - (rows - 1) / 2) * gap; for (let x = x0 + 4; x < x1; x += pitch) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 6.2832); } }
  ctx.fill(); ctx.restore();
}
function drawTicks(ctx, x0, x1, y, h) { ctx.save(); ctx.fillStyle = rgbaHex(mixHex(PAL.silver, PAL.violet, 0.4), 0.7); ctx.beginPath(); for (let x = x0 + 1; x < x1; x += 8.6) ctx.rect(x, y, 3, h); ctx.fill(); ctx.restore(); }
function drawX(ctx, x, y, size, lw, col) { const h = size / 2; ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(x - h, y - h); ctx.lineTo(x + h, y + h); ctx.moveTo(x + h, y - h); ctx.lineTo(x - h, y + h); ctx.stroke(); ctx.restore(); }
function drawCross(ctx, x, y, size, lw, col) { const h = size / 2; ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x - h, y); ctx.lineTo(x + h, y); ctx.moveTo(x, y - h); ctx.lineTo(x, y + h); ctx.stroke(); ctx.restore(); }

function build(CFG) {
  const mkL = (p, fn) => { const c = mk(p.w, p.h); fn(c.getContext('2d')); return c; };
  K = {
    head: mkL(P.head, (g) => drawHead(g, CFG.headline, false)),
    headG: mkL(P.head, (g) => drawHead(g, CFG.headline, true)),
    pill: mkL(P.pill, (g) => drawPill(g, CFG.pill)),
    plus: mkL(P.plus, drawPlus), dot: mkL(P.dot, drawDot),
    ghost: mkL({ w: 720, h: 170 }, drawGhost), ui: mkL({ w: 720, h: 1280 }, drawUI),
  };
  // flat palette-tinted copies of the title (used as colour-separated glitch layers: magenta / violet / cyan edge)
  const tintC = (src, col, w, h) => { const c = mk(w, h), g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, w, h); return c; };
  K.headM = tintC(K.head, PAL.magenta, P.head.w, P.head.h); K.headV = tintC(K.head, PAL.violetBright, P.head.w, P.head.h); K.headC = tintC(K.head, PAL.cyan, P.head.w, P.head.h);
  readyKey = CFG.headline + '|' + CFG.pill;
  return K;
}
function kit(CFG) {
  const key = CFG.headline + '|' + CFG.pill;
  return (K && readyKey === key) ? K : build(CFG);
}

function sliced(ctx, src, p, sh, off, hide) {
  const n = Math.ceil(p.h / sh);
  for (let i = 0; i < n; i++) {
    if (hide && hide(i)) continue;
    const y = i * sh, h = Math.min(sh, p.h - y), o = off(i, y);
    ctx.drawImage(src, 0, y, p.w, h, p.x + o, p.y + y, p.w, h);
  }
}

const X_THICK = [[365, 365, 354, 194], [365, 365, 366, 912], [368, 368, 354, 194], [368, 368, 366, 912], [370, 370, 354, 192], [370, 370, 364, 912], [374, 374, 32, 644], [387, 390, 36, 646]];
const X_THIN = [[414, 417, 185, 765]];
const CROSS_THIN = [[416, 418, 58, 345], [416, 418, 662, 1065]];
const DOTBARS = [[379, 384, 0, 160, 664, 2], [388, 393, 0, 440, 516, 3], [393, 398, 172, 662, 684, 3], [418, 424, 0, 392, 717, 3]];
const TICKBARS = [[369, 370], [413, 415]];
const BARS = [
  [365, 365, 44, 156, 92, 2, 150], [365, 365, 150, 160, 26, 2, 120], [365, 365, 496, 174, 32, 2, 120], [365, 365, 556, 190, 68, 6, 175], [365, 365, 260, 450, 30, 3, 90], [365, 365, 90, 910, 74, 5, 205], [365, 365, 190, 904, 50, 2, 120], [365, 365, 546, 876, 60, 2, 110],
  [366, 366, 64, 326, 20, 5, 150], [366, 366, 528, 450, 24, 3, 100], [367, 367, 0, 306, 46, 5, 140], [367, 367, 110, 318, 20, 2, 80], [367, 367, 1, 960, 200, 6, 60], [367, 367, 524, 1034, 60, 4, 130],
  [368, 368, 0, 306, 46, 5, 150], [368, 368, 90, 330, 18, 3, 90], [368, 368, 400, 800, 120, 4, 40], [369, 369, 0, 312, 90, 7, 150], [369, 369, 40, 322, 20, 3, 100], [369, 369, 520, 1032, 80, 5, 120],
  [370, 370, 0, 316, 22, 5, 130], [370, 370, 30, 912, 100, 4, 40], [370, 370, 600, 1035, 60, 5, 120], [371, 371, 190, 928, 30, 2, 70], [372, 372, 160, 440, 50, 3, 60], [373, 373, 160, 436, 40, 4, 80], [373, 373, 540, 1160, 30, 3, 80],
  [387, 387, 340, 440, 24, 3, 120], [387, 387, 730, 1160, 20, 3, 90], [408, 408, 460, 360, 24, 4, 90], [409, 409, 590, 340, 30, 3, 90], [409, 409, 20, 915, 30, 3, 120], [410, 410, 20, 360, 40, 4, 100], [410, 410, 598, 1160, 30, 4, 70],
  [411, 411, 20, 654, 20, 3, 120], [411, 411, 190, 665, 20, 3, 100], [411, 411, 530, 1160, 30, 3, 90], [412, 412, 20, 654, 20, 3, 120], [413, 413, 20, 654, 20, 3, 120], [413, 413, 546, 930, 18, 3, 110],
  [438, 440, 185, 452, 26, 4, 90], [439, 440, 700, 450, 20, 3, 110], [439, 440, 1, 970, 40, 4, 120], [440, 440, 20, 968, 30, 4, 130], [439, 440, 425, 985, 22, 3, 110],
  [414, 414, 20, 654, 20, 3, 100], [415, 415, 20, 654, 20, 3, 100], [416, 416, 20, 690, 40, 3, 80], [417, 417, 50, 430, 20, 3, 120], [417, 417, 540, 1160, 22, 3, 100], [418, 418, 50, 430, 20, 3, 120], [418, 418, 546, 1160, 24, 3, 100],
];

export default {
  id: 'S10', name: '片尾卡 + 三次小故障', t0: 12.133, t1: 15.134,
  reset() { K = null; },
  draw(ctx, t, X) {
    const fx = X.fx; fx.scan = 0.015; fx.vignette = 0.05; fx.halftone = 0.55;
    const k = kit(X.CFG);
    ctx.fillStyle = INK_BLACK; ctx.fillRect(0, 0, W, H);
    const fn = t * 30 + 1 + 1e-3;
    ctx.drawImage(k.ghost, 0, 520);
    ctx.drawImage(k.ui, 0, 0);
    if (t < T(441) - 1e-4) { drawDotted(ctx, 0, 720, 564, 1, 6, 0.2, 1.5); drawDotted(ctx, 0, 720, 574.5, 1, 4, 0.16, 1.4); drawDotted(ctx, 0, 720, 585, 1, 5, 0.12, 1.4); }
    for (const [n0, n1, x, y, w, h, gv] of BARS) if (on(t, n0, n1)) { ctx.fillStyle = tone(gv); ctx.fillRect(x, y, w, h); }
    const tearAmp = on(t, 368, 374) ? [0.45, 0.7, 0.8, 0.85, 1, 1, 1][Math.floor(fn - 368)] ?? 1 : 0;
    const ripple = on(t, 385, 387) || on(t, 405, 407);
    const glow = on(t, 365, 374);
    // pro post: resting card stays crisp (low bloom, whisper of lens CA); glitch frames flare bloom + radial CA with the tear
    fx.bloom = 0.15 + (glow ? 0.04 : 0) + 0.14 * tearAmp + (ripple ? 0.14 : 0);
    fx.radialCA = 0.04 + 0.34 * tearAmp + (ripple ? 0.22 : 0);
    if (ripple) {
      const q = (i) => (i % 2 ? 1 : -1) * (5 + 4 * vnoise(t * 40 + i, 11));
      sliced(ctx, k.plus, P.plus, 3, (i) => q(i) * 0.8); sliced(ctx, k.dot, P.dot, 3, (i) => q(i + 5) * 1.2, (i) => i % 7 === 3);
    } else { ctx.drawImage(k.plus, P.plus.x, P.plus.y); ctx.drawImage(k.dot, P.dot.x, P.dot.y); }
    if (tearAmp > 0) {
      const A = tearAmp, big = A > 0.95;
      toneStrip(ctx, 628, 62, 9, A, t);                 // magenta screentone swelling behind the torn title
      sliced(ctx, k.pill, P.pill, 9, (i) => (A < 0.95 ? 40 * (0.65 + 0.35 * vnoise(t * 7, 3)) + 16 * vnoise(t * 41 + i * 3.3, 3) : 26 * vnoise(t * 41 + i * 3.3, 3)), null);
      ctx.fillStyle = INK_BLACK;
      for (let i = 0; i < 5; i++) { const v = vnoise(t * 37 + i * 4.1, 30 + i); if (v > -0.2) ctx.fillRect(215 + 285 * (0.5 + 0.5 * vnoise(t * 23 + i * 2.2, 50 + i)), 520 + ((i * 3) % 6) * 4.3, 16 + 40 * (v + 0.2) * A, 9); }
      const head = k.headG;
      ctx.globalAlpha = 1;
      // frames 368-371: the film shoves the whole title ~+140 px to the right (clipped by the frame) with per-row jitter and a few rows left behind;
      // frames 372-374: full chaos (rows scattered both ways, more rows dropped)
      const calm = A < 0.95;
      const offH = (i) => { const g = vnoise(t * 31 + i * 0.7, 6); const b2 = Math.floor(i / 2); return calm ? (g > -0.72 ? 138 + 10 * vnoise(t * 9, 9) + (vnoise(t * 37 + b2 * 2.9, 12) > 0.45 ? 24 * vnoise(t * 53 + b2 * 1.7, 13) : 0) : 18 + 30 * vnoise(t * 47 + i * 1.9, 5)) : 60 * vnoise(t * 47 + i * 1.9, 5) * (g > -0.25 ? 1 : 0.1); },
        hideH = (i) => vnoise(t * 29 + i * 1.3, 4) < (calm ? -0.95 : -0.8) * A;
      sliced(ctx, head, P.head, 8, offH, hideH);
      // colour-separated copies of the same slices: magenta pulled right, violet left, cyan hairline further out (additive)
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.4; sliced(ctx, k.headM, P.head, 8, (i) => offH(i) + 3.5 * A, hideH);
      ctx.globalAlpha = 0.32; sliced(ctx, k.headV, P.head, 8, (i) => offH(i) - 3 * A, hideH);
      ctx.globalAlpha = 0.14; sliced(ctx, k.headC, P.head, 8, (i) => offH(i) - 6 * A, hideH);
      ctx.restore();
      if (big) {
        const off2 = (i) => 110 * vnoise(t * 53 + i * 2.7, 15), hide2 = (i) => vnoise(t * 33 + i * 1.1, 16) < -0.1;
        ctx.globalAlpha = 0.85; sliced(ctx, head, P.head, 4, off2, hide2);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.34; sliced(ctx, k.headM, P.head, 4, (i) => off2(i) + 5, hide2); ctx.restore();
        ctx.globalAlpha = 1;
      }
      // pro post tears across the title rows (shifts the ghost lettering with it) + block shifts
      for (let i = 0; i < 3; i++) { const v = vnoise(t * 31 + i * 5.7, 70 + i), y0 = 590 + 66 * (0.5 + 0.5 * vnoise(t * 19 + i * 3.1, 74 + i)); addBand(fx, y0, y0 + 4 + 7 * Math.abs(v), v * (6 + 16 * A)); }
      for (let i = 0; i < 2; i++) { const v = vnoise(t * 27 + i * 6.3, 80 + i); if (Math.abs(v) > 0.2) addBlock(fx, 40 + 260 * (0.5 + 0.5 * vnoise(t * 13 + i, 84 + i)), 598 + i * 34, 120 + 80 * Math.abs(v), 12, v * 24 * A, i ? 2 : -2); }
      ctx.fillStyle = PEARL_WHITE; const calm0 = A < 0.95;
      for (let i = 0; i < 14; i++) { const v = vnoise(t * 53 + i * 5.1, 20 + i); if (v > 0.1) ctx.fillRect(360 + 380 * vnoise(t * 17 + i, 40 + i), 604 + 50 * ((i * 0.381) % 1), 14 + (calm0 ? 50 : 120) * v * A, 2 + 2 * (i % 3)); }
      fx.rgb = [2.4 * A, 0];
    } else if (ripple) {
      const s = (i) => (i % 2 ? 1 : -1) * 3.2 * (0.7 + 0.5 * vnoise(t * 37 + i, 14));
      sliced(ctx, k.pill, P.pill, 2, s); sliced(ctx, k.head, P.head, 2, s);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.42; sliced(ctx, k.headM, P.head, 2, (i) => s(i) + 2.4);
      ctx.globalAlpha = 0.34; sliced(ctx, k.headV, P.head, 2, (i) => s(i) - 2.4);
      ctx.restore();
      addBand(fx, 600 + 40 * (0.5 + 0.5 * vnoise(t * 21, 90)), 606 + 40 * (0.5 + 0.5 * vnoise(t * 21, 90)), 9 * vnoise(t * 35, 91));
      fx.rgb = [0.9, 0];
    } else {
      ctx.drawImage(glow ? k.headG : k.head, P.head.x, P.head.y); ctx.drawImage(k.pill, P.pill.x, P.pill.y);
    }
    for (const [n0, n1, x0, x1, y, r] of DOTBARS) if (on(t, n0, n1)) drawDots(ctx, x0, x1, y, r);
    for (const [n0, n1] of TICKBARS) if (on(t, n0, n1)) { drawTicks(ctx, 0, 152, 21, 13); drawTicks(ctx, 566, 720, 741, 13); }
    for (const [n0, n1, x, y] of X_THICK) if (on(t, n0, n1)) drawX(ctx, x, y, n0 === 387 ? 27 : 40, n0 === 387 ? 5 : 7, rgbaHex(mixHex(PAL.silver, PAL.violetDeep, 0.3), 0.75));
    for (const [n0, n1, x, y] of X_THIN) if (on(t, n0, n1)) drawX(ctx, x, y, 40, 2, rgbaHex(mixHex(PAL.pearl, PAL.violetBright, 0.2), 0.7));
    for (const [n0, n1, x, y] of CROSS_THIN) if (on(t, n0, n1)) drawCross(ctx, x, y, 40, 2, rgbaHex(mixHex(PAL.pearl, PAL.violetBright, 0.2), 0.7));
  },
};
