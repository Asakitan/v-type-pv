// S07 主角全身亮相（3K超清L2D口型张合/Wink + 沉稳哥特赛博女武神电锯双翼 + 三重发电机星盘特效）
import { seg, sstep, easeOut, easeInOut, lerp, vnoise, TAU, rad, W, H } from '../core.js';
import { addBand, addBlock } from '../fx.js';
import * as D from '../draw.js';
import { drawTwinChainsawWings } from './s05_wing_saw.js';
import { renderL2DCharacter, resetL2DCache } from '../l2d.js';
import { ghostType, beatShockwave, wave, crest, bladeCluster, flywheelTR, heroHaze, floatingFeathers, swooshes, spikes, BEAT, BEAT0 } from './s07_bg.js';
import { leftTags, nameplate, iconRow } from './s07_ui.js';

const ANCHOR = [855, 920];
let rimTmp = null;

function drawHeroWithWings(ctx, t, A, pro, rimMul, l2dMul) {
  const intro = easeOut(seg(t, 6.5, 7.05), 3);
  const wingUnfold = easeOut(seg(t, 6.52, 7.45), 2.5);
  const nod = Math.sin(Math.PI * seg(t, 9.12, 9.44));

  const x = 358 + 185 * (1 - intro);
  const y = 602 - 65 * (1 - intro);
  const s = 0.355 * lerp(0.95, 1, intro);
  const bodyRot = rad(-2.2 + 0.40 * Math.sin(TAU * (t - 6.5) / (4 * BEAT)) + 3 * (1 - intro));
  const flapDeg = Math.sin(t * 0.96 - 0.5) * 0.85 * sstep(7.0, 7.6, t);

  const rig = renderL2DCharacter(A, t, { mode: 's07', amp: l2dMul, nodExtraDeg: 2.2 * nod });
  const { outBuf, cs, pad, torsoDy } = rig;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(bodyRot);

  drawTwinChainsawWings(ctx, {
    cx: 0,
    cy: (-108 + torsoDy * 0.35) * (s / 0.355),
    scale: (s / 0.355) * 0.72,
    unfold: wingUnfold,
    flapDeg,
    t,
    A,
  });

  ctx.save();
  ctx.scale(s / cs, s / cs);
  const ox = -ANCHOR[0] * cs - pad, oy = -ANCHOR[1] * cs - pad;

  if (pro && rimMul > 0.05) {
    if (!rimTmp || rimTmp.width !== outBuf.width || rimTmp.height !== outBuf.height) {
      rimTmp = document.createElement('canvas'); rimTmp.width = outBuf.width; rimTmp.height = outBuf.height;
    }
    const rc = rimTmp.getContext('2d');
    const ro = 6.5 * cs;
    rc.globalCompositeOperation = 'copy'; rc.drawImage(outBuf, -ro, -ro * 0.5);
    rc.globalCompositeOperation = 'source-over'; rc.drawImage(outBuf, ro, ro * 0.5);
    rc.globalCompositeOperation = 'source-in';
    rc.fillStyle = '#FFFFFF'; rc.fillRect(0, 0, rimTmp.width, rimTmp.height);
    ctx.globalAlpha = Math.min(1, 0.88 * rimMul);
    ctx.drawImage(rimTmp, ox, oy);
    ctx.globalAlpha = 1;
  }

  ctx.drawImage(outBuf, ox, oy);

  const ph = (t - BEAT0) / BEAT, bp = t > 7.0 ? Math.pow(1 - (ph - Math.floor(ph)), 5) * 0.10 : 0;
  const g = Math.max(0.22 * nod, bp);
  if (g > 0.01) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = g;
    ctx.drawImage(outBuf, ox, oy);
  }
  ctx.restore();
  ctx.restore();
}

// ---- 9.55-9.733 glitch exit: fine interlace row jitter, ghost doubles, blue slice shifts, UI smeared into stripes ----
let gTmp = null;
function snapshot(cv) {
  if (!gTmp || gTmp.width !== cv.width || gTmp.height !== cv.height) {
    gTmp = document.createElement('canvas'); gTmp.width = cv.width; gTmp.height = cv.height;
  }
  const g = gTmp.getContext('2d');
  g.globalCompositeOperation = 'copy'; g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'source-over';
  return gTmp;
}
const UI_RECTS = [[44, 750, 260, 175], [286, 58, 430, 108], [548, 1232, 172, 38]];
function glitch(ctx, t, fx) {
  if (t >= 9.59 && t < 9.625) { fx.black = 1; fx.grain = 0; fx.scan = 0; fx.vignette = 0; fx.bloom = 0; fx.halftone = 0; return; }
  // pre-cut: a light shiver; post-cut: full tear-out
  const L = t < 9.59 ? 0.22 * sstep(9.555, 9.59, t) : lerp(0.8, 1, seg(t, 9.625, 9.72));
  if (L <= 0.003) return;
  const T = t * 30;                                   // noise clock (continuous in t)
  const cv = ctx.canvas, ss = cv.width / W, src = snapshot(cv);
  ctx.save(); ctx.setTransform(ss, 0, 0, ss, 0, 0);
  ctx.imageSmoothingEnabled = true;
  // 1) fine interlace row jitter over the whole frame
  const RH = 4;
  for (let y = 0; y < H; y += RH) {
    const n = vnoise(y * 1.37 + T * 0.61, 70), n2 = vnoise(y * 0.083 + T * 0.9, 71);
    const dx = L * (3.4 * n + 16 * Math.max(0, Math.abs(n2) - 0.55) * Math.sign(n2) * 2.2 * (0.6 + 0.4 * n));
    if (Math.abs(dx) < 0.4) continue;
    const dq = Math.round(dx * ss) / ss;             // whole device pixels: no resampling blur
    ctx.drawImage(src, 0, y * ss, cv.width, RH * ss, dq, y, W, RH);
  }
  if (L > 0.5) {
    // 2) ghost doubles (hero & text get multi-layer echoes)
    ctx.globalAlpha = 0.09 * L; ctx.drawImage(src, 0, 0, cv.width, cv.height, Math.round((8 + 4 * vnoise(T, 72)) * ss) / ss, 0, W, H);
    ctx.globalAlpha = 1;
    // 3) UI text smeared into stripes (narrow source columns stretched across each UI block)
    UI_RECTS.forEach(([x0, y0, w, h], r) => {
      for (let y = y0; y < y0 + h; y += 3) {
        const n = vnoise(y * 0.37 + T * 2.1 + r * 9, 75 + r);
        if (n < -0.1) continue;
        const sx = x0 + w * (0.5 + 0.5 * vnoise(y * 0.11 + T + r, 77));
        ctx.globalAlpha = 0.55 + 0.35 * n;
        ctx.drawImage(src, sx * ss, y * ss, 3 * ss, 3 * ss, x0 + 30 * n, y, w * (0.55 + 0.45 * Math.abs(n)), 3);
      }
    });
    ctx.globalAlpha = 1;
  }
  // 4) blue slice displacements
  const nSl = t < 9.59 ? 0 : Math.round(2 + 4 * L);
  for (let k = 0; k < nSl; k++) {
    const y = 640 + 600 * vnoise(T * 0.8 + k * 4.3, 78), h = 6 + 34 * Math.abs(vnoise(T + k * 2.9, 79));
    const dx = 70 * L * vnoise(T * 1.3 + k * 1.3, 80);
    ctx.drawImage(src, 0, y * ss, cv.width, h * ss, dx, y, W, h);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(141,107,255,0.6)'; ctx.fillRect(0, y, W, h);
    ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = 'rgba(255,56,176,0.2)'; ctx.fillRect(0, y, W, h);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
  // post: chromatic split, lens punch, tears, block shifts
  fx.rgb = [0.8 + 1.0 * L, 0];
  fx.radialCA = 0.12 * L;
  fx.lens = -0.02 * L;
  fx.bloom = 0.5;
  fx.flash = 0.04 * L;
  const nb = Math.round(4 + 12 * L);
  for (let i = 0; i < nb; i++) {
    const y0 = 640 + 640 * vnoise(T * 0.9 + i * 3.7, 81), h = 2 + 22 * Math.abs(vnoise(T + i * 1.9, 82));
    addBand(fx, y0, y0 + h, 36 * L * vnoise(T * 1.1 + i * 2.3, 83));
  }
  for (let i = 0; i < Math.round(5 * L); i++) {
    const x = 360 + 360 * vnoise(T * 0.7 + i * 5.1, 84), y = 640 + 640 * vnoise(T * 0.7 + i * 3.3, 85);
    addBlock(fx, x, y, 70 + 140 * Math.abs(vnoise(T * 0.6 + i, 86)), 14 + 36 * Math.abs(vnoise(T * 0.6 + i, 87)), 34 * vnoise(T + i, 88), 3 * vnoise(T + i, 89));
  }
}

export default {
  id: 'S07', name: '主角全身亮相（3K超清口型L2D + 女武神电锯双翼 + 三重星盘特效）', t0: 6.5, t1: 9.733,
  reset() { resetL2DCache(); },
  draw(ctx, t, X) {
    const { fx, A, CFG, OPT } = X;
    const pro = OPT?.pro !== false, rimMul = OPT?.rim ?? 1, l2dMul = OPT?.l2d ?? 1.0;
    fx.halftone = 0.65;
    fx.bloom = 0.46;
    fx.scan = 0.018;          // keep the whites clean (original whites sit at 250-255)
    fx.vignette = 0.045;
    const z = 1 + 0.048 * easeInOut(seg(t, 7.0, 9.55));
    ctx.save();
    ctx.translate(360, 640); ctx.scale(z, z); ctx.translate(-360, -640);
    D.bgGradient(ctx, 'a');
    if (pro) D.halftoneSky(ctx, 0.16 * (OPT?.halftone ?? 0.65) / 0.65);
    D.grid(ctx, 0.09, 0, pro);
    ghostType(ctx, t, CFG);
    wave(ctx, t);
    swooshes(ctx, t);
    crest(ctx, t);
    flywheelTR(ctx, t);
    bladeCluster(ctx, t);
    if (pro) beatShockwave(ctx, t);
    heroHaze(ctx, t);
    const dt = t - 6.5, veil = 0.8 * Math.exp(-dt / 0.08) + 0.12 * Math.exp(-dt / 0.3);
    if (veil > 0.005) { ctx.fillStyle = `rgba(255,255,255,${Math.min(1, veil * 1.3)})`; ctx.fillRect(-40, -40, W + 80, H + 80); }
    drawHeroWithWings(ctx, t, A, pro, rimMul, l2dMul);
    if (pro) floatingFeathers(ctx, t);
    spikes(ctx, t);
    ctx.restore();
    if (veil > 0.005) { ctx.fillStyle = `rgba(255,255,255,${veil * 0.4})`; ctx.fillRect(0, 0, W, H); }
    leftTags(ctx, t, CFG);
    nameplate(ctx, t, CFG);
    iconRow(ctx, t);
    glitch(ctx, t, fx);
  },
};
