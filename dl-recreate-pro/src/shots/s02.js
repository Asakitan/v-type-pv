// S02 腿部超清L2D特写（2688x3600直出视口 + 镜头急停惯性摆腿/裙摆/慢发微动 + 白色大字背景）   t = 0.933 .. 1.9666 s
import { seg, sstep, easeIn, easeInOut, lerp, vnoise, W, H } from '../core.js';
import { addBand } from '../fx.js';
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

let CAP = 0;
const fontOf = (px) => `900 ${px}px ${D.COND_FAMILY}`;
function capRatio(ctx) {
  if (!CAP) { ctx.save(); ctx.font = fontOf(100); CAP = ctx.measureText('H').actualBoundingBoxAscent / 100 || 0.79; ctx.restore(); }
  return CAP;
}
// One row of the white display type: x0 = origin, sx = horizontal stretch of the Impact outline.
function rowSx(ctx, str, x0, sx, top, bot, clipB, color) {
  const fs = (bot - top) / capRatio(ctx);
  ctx.save();
  if (clipB < H) { ctx.beginPath(); ctx.rect(0, 0, W, clipB); ctx.clip(); }
  D.condText(ctx, str, x0, bot - fs * 0.02, { size: fs, sx, fill: color, stroke: color, lw: fs * 0.028 });
  ctx.restore();
  return fs;
}
const advOf = (ctx, str, fs) => { ctx.save(); ctx.font = fontOf(fs); const w = ctx.measureText(str).width || fs * 0.5; ctx.restore(); return w; };

// Row 1 "VIRTUAL": origin x + horizontal stretch (letters start ~2.2x wide and contract), then slide left and settle.
const R1_X0 = [[29, 243], [30, 255], [31, 232], [32, 250], [33, 223], [34, 222], [35, 222], [36, 111], [37, 58], [38, 24], [39, 10], [41, 2], [43, 8], [45, 10], [47, 12], [49, 14], [51, 15], [55, 15], [60, 15]];
const R1_SX = [[29, 2.17], [30, 1.75], [31, 1.62], [32, 1.12], [33, 0.88], [34, 0.85], [35, 0.65], [36, 0.60], [37, 0.525], [39, 0.50], [41, 0.50]];
const R1_P = [[43, 99], [45, 88], [47, 84], [49, 79], [51, 72], [55, 70], [60, 70]];   // later 'VI' pitch in px
const R1_TOP = [[29, 120], [33, 127], [37, 132], [41, 134], [42, 255], [43, 372], [45, 471], [47, 514], [49, 534], [51, 541], [55, 546], [60, 548]];
const R1_H = [[29, 262], [41, 305], [43, 211], [45, 181], [47, 178], [49, 182], [51, 188], [55, 190], [60, 190]];
// Row 2 "CIRCLE": left edge slides in from the right (decelerating), then settles; later frames use the old tail anchor.
const R2_XS = [[30, 705], [31, 643], [32, 590], [33, 522], [34, 465], [35, 405], [36, 352], [37, 296], [38, 266], [39, 248], [40, 236], [41, 228]];
const R2_SX = [[31, 0.85], [33, 0.95], [35, 0.80], [37, 0.62], [39, 0.55], [41, 0.50]];
const R2_X0 = [[43, 660], [45, 651], [47, 649], [49, 647], [51, 645], [53, 644], [55, 641], [60, 641]];
const R2_P = [[43, 90], [45, 83], [47, 81], [49, 80], [51, 79], [53, 78], [55, 75], [60, 75]];
const R2_TOP = [[31, 190], [33, 215], [35, 230], [37, 279], [40, 337], [41, 440], [43, 585], [45, 655], [47, 695], [49, 718], [51, 731], [53, 736], [60, 736]];
const R2_BOT = [[31, 575], [35, 575], [37, 695], [39, 799], [40, 830], [41, 852], [43, 881], [45, 899], [47, 913], [49, 922], [51, 924], [53, 922], [55, 914], [60, 912]];

function drawRows(ctx, f, X) {
  const col = PAL.pearl;
  const [a, b] = X.CFG.bigType;
  const top1 = kf(R1_TOP, f), h1 = kf(R1_H, f);
  const clip1 = f < 39.2 ? 232 : lerp(232, 1300, seg(f, 39.2, 40.3));
  const fs1 = h1 / capRatio(ctx);
  const sx1 = f < 42 ? kf(R1_SX, f) : kf(R1_P, f) * 1.18 / advOf(ctx, 'VI', fs1);
  rowSx(ctx, a, kf(R1_X0, f), sx1, top1, top1 + h1, clip1, col);
  if (f >= 30.6) {
    const t2 = kf(R2_TOP, f), b2 = kf(R2_BOT, f), fs2 = (b2 - t2) / capRatio(ctx);
    // old geometry (tail anchor): 'CIRCL' spans 4.2 pitches ending at x0
    const pO = kf(R2_P, f), wO = pO * 4.2, xsO = kf(R2_X0, f) - wO, sxO = wO / advOf(ctx, 'CIRCL', fs2);
    let xs, sx;
    if (f <= 41) { xs = kf(R2_XS, f); sx = kf(R2_SX, f); }
    else if (f < 45) { const u = seg(f, 41, 45); xs = lerp(228, xsO, u); sx = lerp(0.50, sxO, u); }
    else { xs = xsO; sx = sxO; }
    rowSx(ctx, b, xs, sx, t2, b2, H, col);
  }
}

// Display type with row-level horizontal shear (serrated edges) in the first frames after the cut.
let TYC = null, TYX = null;
function bigType(ctx, f, X, t) {
  const amp = kf([[29, 7], [30, 16], [31, 7], [32, 5], [33, 4], [34, 3], [35, 0]], f);
  if (amp < 0.35) { drawRows(ctx, f, X); return; }
  if (!TYC) { TYC = document.createElement('canvas'); TYC.width = Math.round(W * SS); TYC.height = Math.round(H * SS); TYX = TYC.getContext('2d'); }
  TYX.setTransform(SS, 0, 0, SS, 0, 0); TYX.clearRect(0, 0, W, H);
  drawRows(TYX, f, X);
  const yS = 240;
  for (let y = 100; y < yS; y += 3) {
    const dx = vnoise(y * 0.47 + t * 70, 61) * amp;
    ctx.drawImage(TYC, 0, y * SS, W * SS, 3 * SS, dx, y, W, 3);
  }
  ctx.drawImage(TYC, 0, yS * SS, W * SS, (H - yS) * SS, 0, yS, W, H - yS);
}

function dagger(ctx, f, pro) {
  const a = sstep(40, 41.5, f) * (1 - sstep(55, 57, f));
  if (a <= 0) return;
  const y0 = kf([[41, 500], [45, 745], [49, 790], [55, 800]], f);
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = PAL.silver;
  ctx.beginPath(); ctx.moveTo(W + 10, y0 - 16); ctx.lineTo(575, y0 + 6); ctx.lineTo(W + 10, y0 + 32); ctx.closePath(); ctx.fill();
  if (pro) {
    ctx.strokeStyle = 'rgba(255,56,176,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(575, y0 + 6); ctx.lineTo(W, y0 - 14); ctx.stroke();
  }
  ctx.fillStyle = PAL.pearl;
  ctx.beginPath(); ctx.moveTo(554, y0 + 14); ctx.lineTo(582, y0 + 14); ctx.lineTo(566, y0 + 260); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(91,235,237,0.9)'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(554, y0 + 14); ctx.lineTo(566, y0 + 260); ctx.stroke();
  ctx.restore();
}

const P_BOOT = [1510, 2220];
const ANCHOR = [[29, 730, -80], [30, 700, 20], [31, 574, 210], [32, 476, 450], [33, 400, 580], [34, 292, 757], [35, 244, 897], [36, 170, 975], [37, 150, 1010], [39, 90, 1100]];
const S_SWEEP = 1.0, A_SWEEP = 0.06;
function camFromAnchor(P, sx, sy, s, a) {
  const dx = sx - W / 2, dy = sy - H / 2, c = Math.cos(a), si = Math.sin(a);
  const ux = (c * dx + si * dy) / s, uy = (-si * dx + c * dy) / s;
  return [P[0] - ux, P[1] - uy];
}
function anchorAt(f) { return [kf(ANCHOR.map(p => [p[0], p[1]]), f), kf(ANCHOR.map(p => [p[0], p[2]]), f)]; }
const CLOSE = { cx: 1090, cy: 1585, s: 1.48, a: 0.42 };
function camera(f) {
  const an = anchorAt(Math.min(f, 39));
  const c39 = camFromAnchor(P_BOOT, anchorAt(39)[0], anchorAt(39)[1], S_SWEEP, A_SWEEP);
  if (f <= 39) { const c = camFromAnchor(P_BOOT, an[0], an[1], S_SWEEP, A_SWEEP); return { cx: c[0], cy: c[1], s: S_SWEEP, a: A_SWEEP }; }
  const u = easeInOut(seg(f, 39, 46));
  const push = 1 + 0.05 * seg(f, 45, 56);
  return { cx: lerp(c39[0], CLOSE.cx, u), cy: lerp(c39[1], CLOSE.cy, u), s: lerp(S_SWEEP, CLOSE.s, u) * push, a: lerp(A_SWEEP, CLOSE.a, u) };
}

let LAYER = null, LC = null, MASK = null, MC = null, RIM = null, RC = null;
let CHN = null, CHX = null, SPL = null, SPX = null, SMR = null, SMX = null;
function layers() {
  if (!LAYER) {
    const pw = Math.round(W * SS), ph = Math.round(H * SS);
    const mk = () => { const c = document.createElement('canvas'); c.width = pw; c.height = ph; return c; };
    CHN = mk(); CHX = CHN.getContext('2d'); SPL = mk(); SPX = SPL.getContext('2d'); SMR = mk(); SMX = SMR.getContext('2d');
    LAYER = document.createElement('canvas'); LAYER.width = pw; LAYER.height = ph; LC = LAYER.getContext('2d');
    MASK = document.createElement('canvas'); MASK.width = pw; MASK.height = ph; MC = MASK.getContext('2d');
    RIM = document.createElement('canvas'); RIM.width = pw; RIM.height = ph; RC = RIM.getContext('2d');
  }
}

// Running-mean smear of src along (dx,dy) into dst (exact uniform average: layer i drawn with alpha 1/(i+1)).
function smearInto(dstX, src, dx, dy, N) {
  dstX.setTransform(SS, 0, 0, SS, 0, 0); dstX.globalCompositeOperation = 'source-over'; dstX.globalAlpha = 1; dstX.clearRect(0, 0, W, H);
  for (let i = 0; i < N; i++) { const u = N > 1 ? i / (N - 1) - 0.5 : 0; dstX.globalAlpha = 1 / (i + 1); dstX.drawImage(src, dx * u, dy * u, W, H); }
  dstX.globalAlpha = 1;
}
// Per-channel RGB split of a layer (R shifted +px, B shifted -px, G in place) into SPL.
function splitInto(src, px, py) {
  SPX.setTransform(SS, 0, 0, SS, 0, 0); SPX.globalAlpha = 1; SPX.globalCompositeOperation = 'source-over'; SPX.clearRect(0, 0, W, H);
  const chans = [['#ff0000', px, py], ['#00ff00', 0, 0], ['#0000ff', -px, -py]];
  for (const [col, ox, oy] of chans) {
    CHX.setTransform(SS, 0, 0, SS, 0, 0); CHX.globalCompositeOperation = 'copy'; CHX.drawImage(src, 0, 0, W, H);
    CHX.globalCompositeOperation = 'multiply'; CHX.fillStyle = col; CHX.fillRect(0, 0, W, H);
    CHX.globalCompositeOperation = 'destination-in'; CHX.drawImage(src, 0, 0, W, H);
    CHX.globalCompositeOperation = 'source-over';
    SPX.globalCompositeOperation = 'lighter'; SPX.drawImage(CHN, ox, oy, W, H);
  }
  SPX.globalCompositeOperation = 'source-over';
}

function drawChar(ctx, A, t, cam, ox, oy, alpha, blur, sm, pro, rimMul, l2dMul, ws) {
  layers();
  // Render 2688x3600 (9.68 MP) WebGL Live2D mesh DIRECTLY at exact S02 close-up zoom (s=1.48*1.5=2.22x!) with camera-stop impact physics!
  const viewBuf = renderL2DViewport(A, t, {
    ax: cam.cx, ay: cam.cy, sx: W / 2 + ox, sy: H / 2 + oy, s: cam.s, rot: cam.a,
    mode: 's02', amp: l2dMul, ss: SS,
  });

  LC.setTransform(SS, 0, 0, SS, 0, 0); LC.imageSmoothingEnabled = true; LC.imageSmoothingQuality = 'high';
  LC.globalAlpha = 1; LC.globalCompositeOperation = 'source-over'; LC.clearRect(0, 0, W, H);
  LC.drawImage(viewBuf, 0, 0, W, H);

  MC.setTransform(SS, 0, 0, SS, 0, 0); MC.imageSmoothingEnabled = true; MC.imageSmoothingQuality = 'high';
  MC.globalAlpha = 1; MC.globalCompositeOperation = 'source-over'; MC.clearRect(0, 0, W, H);
  RC.setTransform(SS, 0, 0, SS, 0, 0);

  if (pro && rimMul > 0.05 && !sm) {
    RC.globalCompositeOperation = 'copy'; RC.drawImage(LAYER, -9, 7, W, H);
    RC.globalCompositeOperation = 'source-in'; RC.fillStyle = `rgba(92,28,160,${0.26 * Math.min(1.3, rimMul)})`; RC.fillRect(0, 0, W, H);
    MC.drawImage(RIM, 0, 0, W, H);
  }
  MC.drawImage(LAYER, 0, 0, W, H);
  MC.globalCompositeOperation = 'screen'; MC.globalAlpha = 0.62; MC.fillStyle = 'rgb(54,38,136)'; MC.fillRect(0, 0, W, H);
  MC.globalCompositeOperation = 'destination-in'; MC.globalAlpha = 1; MC.drawImage(LAYER, 0, 0, W, H);
  MC.globalCompositeOperation = 'source-over';

  if (pro && rimMul > 0.05) {
    RC.globalCompositeOperation = 'copy'; RC.drawImage(LAYER, -4.0, -1.5, W, H);
    RC.globalCompositeOperation = 'source-in'; RC.fillStyle = `rgba(91,235,237,${0.88 * Math.min(1.3, rimMul)})`; RC.fillRect(0, 0, W, H);
    RC.globalCompositeOperation = 'destination-out'; RC.drawImage(LAYER, 0, 0, W, H);
    MC.drawImage(RIM, 0, 0, W, H);

    RC.globalCompositeOperation = 'copy'; RC.drawImage(LAYER, 3.2, 1.5, W, H);
    RC.globalCompositeOperation = 'source-in'; RC.fillStyle = `rgba(255,56,176,${0.7 * Math.min(1.3, rimMul)})`; RC.fillRect(0, 0, W, H);
    RC.globalCompositeOperation = 'destination-out'; RC.drawImage(LAYER, 0, 0, W, H);
    MC.drawImage(RIM, 0, 0, W, H);
  }

  if (ws) {
    // Whip: only the character smears (vertical + slight horizontal), splits RGB and combs; type and sky stay crisp.
    splitInto(MASK, ws.split, 0);
    smearInto(SMX, SPL, ws.dx, ws.dy, 22);
    ctx.save(); ctx.globalAlpha = alpha;
    for (let y = 0; y < H; y += 3) {
      const cdx = vnoise(y * 0.31 + t * 83, 41) * ws.comb;
      ctx.drawImage(SMR, 0, y * SS, W * SS, 3 * SS, cdx, y, W, 3);
    }
    ctx.restore();
    return;
  }
  ctx.save(); if (blur > 0.5) ctx.filter = `blur(${blur.toFixed(1)}px)`;
  if (sm && Math.hypot(sm.dx, sm.dy) > 2) {
    const N = 16;
    for (let i = 0; i < N; i++) { const u = i / (N - 1) - 0.5; ctx.globalAlpha = alpha / (i + 1); ctx.drawImage(MASK, sm.dx * u, sm.dy * u, W, H); }
  } else {
    if (pro && rimMul > 0.05) {
      ctx.save(); ctx.globalAlpha = alpha * 0.25; ctx.shadowColor = 'rgba(92,28,165,0.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetX = -6; ctx.shadowOffsetY = 5;
      ctx.drawImage(MASK, 0, 0, W, H); ctx.restore();
    }
    ctx.globalAlpha = alpha; ctx.drawImage(MASK, 0, 0, W, H);
  }
  ctx.restore();
}

export default {
  id: 'S02', name: '腿部超清L2D特写（镜头急停惯性摆动 + 白色大字背景）', t0: 0.933, t1: 1.9666,
  draw(ctx, t, X) {
    const f = FR(t), fx = X.fx, pro = X.OPT?.pro !== false, l2dMul = X.OPT?.l2d ?? 1.0;
    D.bgGradient(ctx, 'a');
    const bb = sstep(41, 56, f);
    if (bb > 0) { ctx.save(); ctx.globalAlpha = bb; D.bgGradient(ctx, 'b'); ctx.restore(); }
    if (pro) D.halftoneSky(ctx, 0.25 * (X.OPT?.halftone ?? 0.65) / 0.65);
    D.grid(ctx, 0.28, 0, pro);
    bigType(ctx, f, X, t);
    dagger(ctx, f, pro);

    const cam = camera(f);
    const whip = easeIn(seg(f, 55.2, 59.8), 2.2);
    const ox = 70 * whip, oy = 820 * whip;
    const alpha = f < 29 ? 0 : 1 - 0.62 * sstep(55.8, 59.4, f);
    let sm = null;
    if (f >= 29.5 && f < 40) {
      const f0 = Math.max(29, f - 0.5), f1 = Math.min(39, f + 0.5);
      const a0 = anchorAt(f0), a1 = anchorAt(f1);
      const k = 0.42 * (1 - 0.4 * seg(f, 32, 38));
      let dx = (a1[0] - a0[0]) * k, dy = (a1[1] - a0[1]) * k;
      const m = Math.hypot(dx, dy); if (m > 90) { dx *= 90 / m; dy *= 90 / m; }
      sm = { dx, dy };
    }
    const wk = easeIn(seg(f, 55.2, 59.8), 1.8);   // whip intensity 0..1
    const ws = f >= 55.6 ? { dx: 70 * wk, dy: 330 * wk, split: lerp(0, 16, sstep(55.5, 58.2, f)), comb: 11 * wk * wk } : null;
    if (alpha > 0.01) {
      drawChar(ctx, X.A, t, cam, ox, oy, alpha, 0, sm, pro, X.OPT?.rim ?? 1, l2dMul, ws);
    }

    if (pro) {
      const mg = ctx.createLinearGradient(0, 1080, 0, H);
      mg.addColorStop(0, 'rgba(255,255,255,0)'); mg.addColorStop(1, 'rgba(255,255,255,0.72)');
      ctx.fillStyle = mg; ctx.fillRect(0, 1080, W, 200);
    }

    fx.scan = 0.025;
    fx.halftone = 0.55;
    if (f >= 29 && f < 34) {
      const k = 1 - seg(f, 29, 34);
      addBand(fx, 124, 150, 12 * k * vnoise(t * 40, 3));
      addBand(fx, 158, 186, 16 * k * vnoise(t * 40 + 9, 4));
      addBand(fx, 196, 232, 10 * k * vnoise(t * 40 + 17, 5));
    }
    if (f >= 29.5 && f < 40) fx.rgb = [3 * (1 - seg(f, 30, 38)) + 0.6, 0];
    if (f >= 55.2) {
      const k = easeIn(seg(f, 55.2, 59.8), 1.8);
      fx.mblur = { dx: 10 * k, dy: 46 * k };
      fx.rgb = [lerp(0, 5, sstep(55.5, 58.5, f)), lerp(0, 1.5, k)];
      fx.lens = -0.17 * k;
      fx.radialCA = 0.72 * k;
      fx.bloom = 0.42 + 0.22 * k;
    }
  },
};
