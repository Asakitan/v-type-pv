// S04 伸出的手 + 3K超清L2D特写（多音节口型张合/入画惯性点头/全息发电机手部法阵/眨眼/慢发）+ 甩头   t = 2.0333 .. 3.55 s
import { seg, sstep, easeOut, easeIn, lerp, clamp, vnoise, hash1, rad, TAU, W, H } from '../core.js';
import * as D from '../draw.js';
import { renderL2DViewport } from '../l2d.js';
import { PAL } from '../cfg.js';

const SS = 1.5;
const FR = (t) => t * 30 + 1;
function kf(pts, f) {
  if (f <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (f <= pts[i][0]) { const a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * (f - a[0]) / (b[0] - a[0]); }
  }
  return pts[pts.length - 1][1];
}

const FACE = [875, 395];
const FX = [[62, 1020], [65, 870], [66, 785], [67, 705], [68, 635], [69, 585], [70, 545], [71, 505], [72, 465], [74, 440], [76, 420], [78, 410], [82, 396], [86, 380], [91, 370], [96, 355], [100, 326], [102, 302], [104, 262], [105, 225], [106, 150], [107, 95], [108, 40]];
const FY = [[62, 55], [65, 85], [66, 110], [67, 140], [68, 175], [69, 212], [70, 250], [71, 295], [72, 335], [74, 372], [76, 405], [78, 430], [82, 455], [86, 468], [91, 474], [96, 478], [100, 498], [102, 506], [104, 516], [105, 530], [106, 548], [107, 585], [108, 610]];
const FS = [[62, 0.84], [68, 0.86], [70, 0.95], [71, 1.04], [73, 1.14], [76, 1.22], [78, 1.21], [91, 1.19], [100, 1.22]];
const BLUR = [[101, 0], [103, 2], [104, 8], [105, 20], [106, 58], [107, 150], [107.6, 250]];

let CV = null;
function layer(i) {
  if (!CV) {
    const pw = Math.round(W * SS), ph = Math.round(H * SS);
    CV = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = pw; c.height = ph; return c; });
  }
  const c = CV[i], x = c.getContext('2d');
  x.setTransform(SS, 0, 0, SS, 0, 0);
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none'; x.clearRect(0, 0, W, H);
  return [c, x];
}

let CAP = 0;
const fontOf = (px) => `900 ${px}px ${D.COND_FAMILY}`;
function bigRow(ctx, str, ref, x0, pitch, top, bot, color) {
  ctx.save(); ctx.font = fontOf(100);
  if (!CAP) CAP = ctx.measureText('H').actualBoundingBoxAscent / 100 || 0.79;
  const fs = (bot - top) / CAP; ctx.font = fontOf(fs);
  const sx = pitch / (ctx.measureText(ref).width || fs * 0.5); ctx.restore();
  D.condText(ctx, str, x0, bot - fs * 0.02, { size: fs, sx, fill: color, stroke: color, lw: fs * 0.028 });
}
function bgType(ctx, f, X) {
  const a = sstep(75.5, 79, f); if (a <= 0) return;
  const col = PAL.pearl, [s1, s2] = X.CFG.bigType;
  const slide = (1 - easeOut(seg(f, 75.5, 92))) * 90;
  ctx.save(); ctx.globalAlpha = a;
  bigRow(ctx, s1, 'VI', 18 - slide, 104, 350, 600, col);
  bigRow(ctx, s2, 'L', 40 - slide * 0.6, 112 * 0.9, 640, 890, col);
  ctx.restore();
}

function drawStar4(ctx, x, y, r, rot, col, alpha = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha *= alpha; ctx.fillStyle = col;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU, rr = i % 2 === 0 ? r : r * 0.18;
    const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill(); ctx.restore();
}

// Multi-Layered Gothic-Cyber Holographic Dynamo Array around Outstretched Hand!
function armCrystalAura(ctx, cx, cy, scale, t, alpha) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  // 1) Additive radial cyan-magenta core glow
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 125);
  g.addColorStop(0, 'rgba(255,255,255,0.65)');
  g.addColorStop(0.4, 'rgba(141,107,255,0.46)');
  g.addColorStop(0.75, 'rgba(255,56,176,0.26)');
  g.addColorStop(1, 'rgba(141,107,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 125, 0, TAU); ctx.fill();

  // 2) Counter-rotating Holographic Dynamo Rings
  ctx.save();
  ctx.rotate(t * 1.4);
  ctx.strokeStyle = 'rgba(141,107,255,0.85)';
  ctx.lineWidth = 2.2;
  ctx.setLineDash([22, 12, 6, 12]);
  ctx.beginPath(); ctx.arc(0, 0, 82, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU;
    drawStar4(ctx, Math.cos(a) * 82, Math.sin(a) * 82, 10, a, i === 0 ? PAL.cyan : PAL.pearl, 0.9);
  }
  ctx.restore();

  ctx.save();
  ctx.rotate(-t * 1.9);
  ctx.strokeStyle = 'rgba(255,68,180,0.68)';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([14, 16]);
  ctx.beginPath(); ctx.arc(0, 0, 58, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  ctx.restore();

  // 3) 3D Multi-Faceted Floating Prismatic Crystal Shards + Micro Electric Arcs!
  const shards = [
    [-64, -18, 42, -0.35], [-22, -38, 50, -0.15], [32, -28, 44, 0.18],
    [-42, 28, 36, 0.28], [22, 32, 38, -0.18], [62, 6, 34, 0.42], [-6, 52, 30, 0.08],
  ];
  const stepT = Math.floor(t * 22);
  shards.forEach(([ox, oy, L, ang], i) => {
    const bob = 5 * Math.sin(t * 4.2 + i * 1.7);
    const sx = ox, sy = oy + bob;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ang + Math.sin(t * 2.1 + i) * 0.08);
    // Lit upper facet
    ctx.fillStyle = i % 2 ? 'rgba(141,107,255,0.9)' : 'rgba(255,99,203,0.86)';
    ctx.beginPath();
    ctx.moveTo(-L * 0.52, 0); ctx.lineTo(0, -L * 0.28); ctx.lineTo(L * 0.68, -L * 0.04); ctx.closePath();
    ctx.fill();
    // Shaded lower facet
    ctx.fillStyle = i % 2 ? 'rgba(60,43,143,0.8)' : 'rgba(184,24,126,0.8)';
    ctx.beginPath();
    ctx.moveTo(-L * 0.52, 0); ctx.lineTo(L * 0.68, -L * 0.04); ctx.lineTo(0, L * 0.26); ctx.closePath();
    ctx.fill();
    // Specular ridge
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-L * 0.50, 0); ctx.lineTo(L * 0.65, -L * 0.04); ctx.stroke();
    ctx.restore();

    // Subtle crackling generator micro-arc between neighboring shards
    if (i < 4) {
      ctx.strokeStyle = i % 2 ? PAL.cyan : PAL.magentaHot;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(sx * 0.5 + vnoise(i * 3.1 + stepT, 19) * 12, sy * 0.5 + vnoise(i * 2.7 + stepT, 29) * 12);
      ctx.lineTo(sx, sy);
      ctx.stroke();
    }
  });

  drawStar4(ctx, 0, 0, 26, t * 0.9, '#FFFFFF', 0.92);
  ctx.restore();
}

// Ambient floating diamond bokeh & star glints across S04
function ambientSparkles(ctx, t, pro) {
  if (!pro) return;
  ctx.save();
  for (let i = 0; i < 16; i++) {
    const x = 35 + 650 * hash1(i * 13 + 7) + 14 * Math.sin(t * 1.3 + i);
    const y = 70 + 820 * hash1(i * 23 + 3) - (t - 2.0) * (18 + 14 * hash1(i * 5 + 1));
    const tw = 0.4 + 0.6 * Math.sin(t * 4.5 + i * 2.1);
    if (tw <= 0.1) continue;
    const col = i % 6 === 0 ? PAL.cyan : (i % 3 === 1 ? PAL.magentaHot : (i % 3 === 2 ? PAL.violetBright : PAL.pearl));
    drawStar4(ctx, x, y, (6 + 9 * hash1(i * 17 + 9)) * tw, t * 0.7 + i, col, 0.72 * tw);
  }
  ctx.restore();
}

function speedLines(ctx, f, w, pro) {
  if (w <= 0) return;
  ctx.save();
  const N = pro ? 64 : 46;
  for (let i = 0; i < N; i++) {
    const h0 = hash1(i * 7 + 11), h1 = hash1(i * 13 + 5), h2 = hash1(i * 29 + 3), h3 = hash1(i * 17 + 41);
    const lowBias = i % 3 === 0 ? 0 : 1;
    const y = lowBias ? lerp(720, 1210, h0) : lerp(16, 360, h0);
    const L = lerp(190, 610, h1) * (0.45 + 0.92 * w);
    const x1 = lerp(110, 920, h2) - (f - 100) * lerp(34, 78, h3) + 220 * (1 - w) * h3;
    const th = lerp(6, 28, h3) * (0.6 + 0.65 * w);
    const col = i % 4 === 0 ? PAL.pearl : (i % 7 === 3 ? PAL.cyan : (i % 2 === 0 ? PAL.violetBright : PAL.magenta));
    ctx.globalAlpha = clamp(w * 0.92 * (0.55 + 0.45 * h1), 0, 1);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x1 - L, y);
    ctx.lineTo(x1, y - th);
    ctx.lineTo(x1 + L * 0.38, y + th * 0.12);
    ctx.lineTo(x1, y + th);
    ctx.closePath();
    ctx.fill();
    if (pro && i % 3 === 0) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x1 - L * 0.55, y - th * 0.22, L * 0.72, th * 0.44);
    }
  }
  ctx.restore();
}

// Long hair trail whipped out to the right as the head turns: tapered silver / violet / magenta strands.
function hairStreaks(ctx, f, w, fxp, fyp) {
  if (w <= 0.02) return;
  ctx.save();
  for (let i = 0; i < 24; i++) {
    const h0 = hash1(i * 11 + 5), h1 = hash1(i * 17 + 9), h2 = hash1(i * 23 + 2);
    const x0 = fxp + 20 + h1 * 150, y0 = fyp - 170 + h0 * 560;
    const len = (300 + 560 * h2) * (0.35 + 0.95 * w);
    const x1 = x0 + len, y1 = y0 + (h1 - 0.3) * 190 * w + 26 * Math.sin(f * 0.7 + i * 1.9);
    const wd = lerp(9, 44, h2) * (0.5 + 0.7 * w);
    const col = i % 3 === 0 ? PAL.pearl : (i % 3 === 1 ? PAL.violetDeep : PAL.magentaDeep);
    ctx.globalAlpha = clamp(w * 1.5 * (0.45 + 0.55 * h0), 0, 0.82);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x0, y0 - wd * 0.25);
    ctx.quadraticCurveTo(x0 + len * 0.45, y0 - wd, x1, y1);
    ctx.quadraticCurveTo(x0 + len * 0.45, y0 + wd, x0, y0 + wd * 0.25);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export default {
  id: 'S04', name: '伸手入画 + 3K超清L2D特写(口型张合/惯性点头/全息法阵/眨眼) + 甩头', t0: 2.0333, t1: 3.55,
  draw(ctx, t, X) {
    const f = FR(t), fx = X.fx, pro = X.OPT?.pro !== false, rimMul = X.OPT?.rim ?? 1;
    const l2dMul = X.OPT?.l2d ?? 1.0;
    fx.scan = 0.02;
    fx.halftone = 0.6;
    fx.bloom = 0.44;
    D.bgGradient(ctx, 'b');
    if (pro) D.halftoneSky(ctx, 0.28 * (X.OPT?.halftone ?? 0.65) / 0.65);
    D.grid(ctx, 0.28, 0, pro);
    bgType(ctx, f, X);

    const w = easeIn(seg(f, 101, 107.6), 2.0);
    const fxp = kf(FX, f), fyp = kf(FY, f);
    const s = kf(FS, f) * (1 + 0.085 * w);
    const whipRot = rad(-3.2) * w;

    const viewBuf = renderL2DViewport(X.A, t, {
      ax: FACE[0], ay: FACE[1], sx: fxp, sy: fyp, s, rot: whipRot,
      mode: 's04', amp: l2dMul, ss: SS,
    });

    const [cc, cx] = layer(0);
    cx.drawImage(viewBuf, 0, 0, W, H);

    if (f > 103.2) {
      // Hair / shoulder trail: only the part right of the face is stretched into a long horizontal smear (the face stays crisp).
      const [tc, tx] = layer(1);
      const K = 1 + 2.1 * Math.pow(w, 1.15), ox = fxp + 10;
      tx.save(); tx.translate(ox, 0); tx.scale(K, 1); tx.translate(-ox, 0);
      tx.drawImage(cc, 0, 0, W, H);
      tx.restore();
      tx.globalCompositeOperation = 'destination-in';
      const g = tx.createLinearGradient(fxp + 20, 0, fxp + 190, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.35, 'rgba(0,0,0,0.9)'); g.addColorStop(1, 'rgba(0,0,0,0.5)');
      tx.fillStyle = g; tx.fillRect(0, 0, W, H);
      const gv = tx.createLinearGradient(0, fyp + 150, 0, fyp + 520); gv.addColorStop(0, 'rgba(0,0,0,1)'); gv.addColorStop(1, 'rgba(0,0,0,0.15)');
      tx.fillStyle = gv; tx.fillRect(0, 0, W, H);
      tx.globalCompositeOperation = 'source-over';
      ctx.save(); ctx.globalAlpha = 0.92 * Math.min(1, w * 3); ctx.filter = `blur(${(3 + 7 * w).toFixed(1)}px)`; ctx.drawImage(tc, 0, 0, W, H); ctx.restore();
    }

    if (pro && rimMul > 0.05) {
      const [rc, rx] = layer(2);
      rx.drawImage(cc, -3.5, -2.0, W, H);
      rx.globalCompositeOperation = 'source-in'; rx.fillStyle = `rgba(255,255,255,${0.72 * Math.min(1.3, rimMul)})`; rx.fillRect(0, 0, W, H);
      rx.globalCompositeOperation = 'destination-out'; rx.drawImage(cc, 0, 0, W, H);
      ctx.drawImage(cc, 0, 0, W, H);
      ctx.drawImage(rc, 0, 0, W, H);
      const auraA = sstep(63, 67, f) * (1 - sstep(97, 102, f)) * 0.86;
      if (auraA > 0.02) armCrystalAura(ctx, Math.max(42, fxp - 365 * s), fyp + 245 * s, s * 0.86, t, auraA);
    } else {
      ctx.drawImage(cc, 0, 0, W, H);
    }

    ambientSparkles(ctx, t, pro);

    const mist = ctx.createLinearGradient(0, 750, 0, H);
    mist.addColorStop(0, 'rgba(250,246,255,0)'); mist.addColorStop(0.55, 'rgba(250,246,255,0.78)'); mist.addColorStop(1, 'rgba(253,251,255,0.97)');
    ctx.fillStyle = mist; ctx.fillRect(0, 750, W, H - 750);

    hairStreaks(ctx, f, sstep(103.6, 106.8, f), fxp, fyp);
    speedLines(ctx, f, sstep(103.4, 106.6, f), pro);

    if (f > 101) {
      fx.mblur = { dx: kf(BLUR, f), dy: 12 * w };
      fx.rgb = [2.2 + 11 * w, 0];
      fx.lens = -0.18 * w;
      fx.radialCA = 0.8 * w;
      fx.bloom = 0.44 + 0.3 * w;
    } else if (f < 74) {
      fx.mblur = { dx: 28 * (1 - seg(f, 62, 74)), dy: -14 * (1 - seg(f, 62, 74)) };
      fx.rgb = [2.2 * (1 - seg(f, 62, 74)) + 0.5, 0];
    }
  },
};
