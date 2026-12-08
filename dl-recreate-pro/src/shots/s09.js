// S09 「虚环」LOGO 揭幕（升级宽银幕拉丝炫光 + 四芒棱晶星尘彗尾）   t = 10.1 .. 12.133 s
import { seg, sstep, lerp, clamp, vnoise, hash1, W, H } from '../core.js';
import { addBand, addBlock } from '../fx.js';
import { PAL } from '../cfg.js';
import { toneBurst, pulse, glowDot } from './s09_fx.js';
import { kit, BX, BY, BW, drawWave, drawOrbit, orbitAt, orbitUAtX, drawLogoStar, drawCapsule, drawChromeSheen, star4, rgbaHex, mixHex, INK_BLACK, PEARL_WHITE } from './s09_logo.js';

const FRAGS = [
  [10.25, 10.46, 258, 547, 14, 1.4, PAL.magentaHot], [10.30, 10.52, 505, 556, 18, 2, PAL.pearl], [10.32, 10.47, 200, 566, 2, 5, '#FFFFFF'],
  [10.30, 10.44, 418, 567, 8, 1.4, '#FFFFFF'], [10.38, 10.55, 505, 578, 3, 3, '#FFFFFF'], [10.34, 10.52, 330, 570, 16, 1.4, PAL.violetBright],
  [10.42, 10.58, 262, 560, 12, 1.4, PAL.magentaHot], [10.44, 10.6, 438, 603, 4, 7, '#FFFFFF'],
];
const HEAD_X = [[10.50, 206], [10.567, 203], [10.633, 250], [10.70, 266], [10.77, 300], [10.97, 412], [11.03, 455], [11.10, 550]];
function headU(t) {
  if (t <= HEAD_X[HEAD_X.length - 1][0]) {
    let x = HEAD_X[0][1];
    for (let i = 1; i < HEAD_X.length; i++) if (t <= HEAD_X[i][0]) { const a = HEAD_X[i - 1], b = HEAD_X[i]; x = lerp(a[1], b[1], (t - a[0]) / (b[0] - a[0])); break; }
    if (t > HEAD_X[HEAD_X.length - 1][0]) x = 550;
    return orbitUAtX(x);
  }
  return lerp(orbitUAtX(550), 1, sstep(11.10, 11.22, t));
}

function fragments(ctx, t) {
  for (const [t0, t1, x, y, w, h, col] of FRAGS) {
    const a = sstep(t0, t0 + 0.04, t) * (1 - sstep(t1 - 0.05, t1, t)); if (a <= 0) continue;
    ctx.globalAlpha = a * 0.88; ctx.fillStyle = col; ctx.fillRect(x, y, w, h);
  }
  ctx.globalAlpha = 1;
}

function splash(ctx, uh, alpha, late) {
  const N = 28, u1 = Math.min(1, uh + 0.012), u0 = Math.max(0.02, uh - 0.22), P = [], Q = [];
  for (let i = 0; i <= N; i++) {
    const f = i / N, u = lerp(u0, u1, f), p = orbitAt(u), q = orbitAt(Math.min(1, u + 0.008)), r0 = orbitAt(Math.max(0, u - 0.008));
    let tx = q.x - r0.x, ty = q.y - r0.y; const d = Math.hypot(tx, ty) || 1; tx /= d; ty /= d;
    let nx = -ty, ny = tx; if (ny > 0) { nx = -nx; ny = -ny; }
    const w = 26 * Math.sin(Math.PI * Math.pow(f, 0.72)) * (0.55 + 0.45 * f);
    const jag = lerp((i % 2 ? 1 : 0.76) * (1 + 0.22 * Math.sin(i * 2.7)), 1, late);
    P.push([p.x + nx * w * 0.75 * jag, p.y + ny * w * 0.75 * jag]); Q.push([p.x - nx * w * 0.26, p.y - ny * w * 0.26]);
  }
  const A = orbitAt(u0), B = orbitAt(u1);
  const g = ctx.createLinearGradient(A.x, A.y, B.x, B.y);
  g.addColorStop(0, rgbaHex(PAL.magenta, 0.88));
  g.addColorStop(0.45, rgbaHex(mixHex(PAL.violetBright, PAL.pearl, 0.55 * late), 0.88));
  g.addColorStop(1, rgbaHex(PEARL_WHITE, 0.96));
  ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g;
  ctx.shadowColor = rgbaHex(PAL.violetBright, 0.95); ctx.shadowBlur = 14 + 8 * late;
  ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i <= N; i++) ctx.lineTo(P[i][0], P[i][1]); for (let i = N; i >= 0; i--) ctx.lineTo(Q[i][0], Q[i][1]); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function spark(ctx, t, pro) {
  const a = sstep(10.36, 10.5, t) * (1 - sstep(11.12, 11.3, t)); if (a <= 0) return;
  const late = sstep(11.0, 11.22, t);
  const early = t < 10.62;
  const uh = headU(t);
  const p = early ? { x: lerp(210, 203, seg(t, 10.4, 10.57)), y: lerp(553, 558, seg(t, 10.4, 10.57)) } : orbitAt(uh);
  const r = lerp(3.5, 13, sstep(10.38, 10.52, t)) * (1 + 0.55 * sstep(10.55, 10.75, t));
  if (!early) splash(ctx, uh, a * sstep(10.58, 10.7, t), late);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
  const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3.0);
  g.addColorStop(0, rgbaHex(PEARL_WHITE, 0.85));
  g.addColorStop(0.3, rgbaHex(PAL.violetBright, 0.55));
  g.addColorStop(0.62, rgbaHex(PAL.magenta, 0.22));
  g.addColorStop(1, rgbaHex(PAL.violet, 0));
  ctx.fillStyle = g; ctx.fillRect(p.x - r * 3.2, p.y - r * 3.2, r * 6.4, r * 6.4);

  // Anamorphic horizontal lens-flare streak!
  if (pro) {
    const ag = ctx.createLinearGradient(p.x - r * 11, p.y, p.x + r * 11, p.y);
    ag.addColorStop(0, rgbaHex(PAL.cyan, 0));
    ag.addColorStop(0.5, rgbaHex(PAL.pearl, 0.78));
    ag.addColorStop(1, rgbaHex(PAL.magenta, 0));
    ctx.fillStyle = ag;
    ctx.fillRect(p.x - r * 11, p.y - 1.8, r * 22, 3.6);
  }

  // Rich 4-point prism stardust dispersing behind the orbital comet
  if (pro && !early && late < 0.90) {
    for (let k = 0; k < 16; k++) {
      const uk = Math.max(0.02, uh - k * 0.014), pk = orbitAt(uk);
      const ox = (hash1(k * 13 + 7) - 0.5) * 26, oy = (hash1(k * 29 + 3) - 0.65) * 24;
      const col = k % 4 === 0 ? PAL.cyan : k % 3 === 0 ? PAL.violetBright : k % 2 === 0 ? PAL.pearl : PAL.magentaHot;
      const sr = (3.5 + 5.5 * hash1(k * 7 + 1)) * (1 - k / 16);
      star4(ctx, pk.x + ox, pk.y + oy, sr, t * 2.2 + k, col, a * (1 - k / 16) * 0.92, 0.22);
    }
    ctx.globalAlpha = a;
  }
  if (late < 0.65) {
    ctx.translate(p.x, p.y); ctx.rotate(-0.38); ctx.scale(1.95, 1);
    star4(ctx, 0, 0, r * 1.15, 0, PAL.violetBright, 0.96, 0.2);
    star4(ctx, 0, 0, r * 0.68, Math.PI / 4, PAL.pearl, 0.9, 0.22);
  }
  ctx.restore();
}

// pro-post block displacement (fx.blocks) over the LOGO body: chunks of the lettering slide sideways during the reveal / garble
const GB = [[150, 596, 210, 16], [330, 626, 180, 14], [236, 652, 250, 12], [388, 600, 150, 10]];
function glitchBlocks(fx, t, amp) {
  if (amp <= 0.04) return;
  for (let i = 0; i < GB.length; i++) {
    const v = vnoise(t * 25 + i * 4.1, 60 + i); if (Math.abs(v) < 0.28) continue;
    const [x, y, w, h] = GB[i];
    addBlock(fx, x, y, w, h, v * 38 * amp, (i % 2 ? 2.5 : -2.5) * amp * v);
  }
}

function textStage(ctx, t, fx, pro) {
  const K = kit();
  const ro = seg(t, 10.46, 10.68), oFade = 1 - sstep(10.7, 10.86, t);
  if (ro > 0 && oFade > 0) {
    const SH = 6, y0 = 594;
    for (let i = 0; i < 15; i++) {
      const o = ((i * 0.382 + 0.17) % 1) * 0.8, p = clamp((ro - o * 0.75) / 0.3); if (p <= 0) continue;
      const sy = y0 + i * SH - BY, w = BW * p, rtl = i % 3 === 1;
      const sx0 = rtl ? BW - w : 0, dx0 = BX + sx0;
      ctx.globalAlpha = 1.0 * oFade; ctx.drawImage(K.oMag, sx0, sy, w, SH, dx0, y0 + i * SH, w, SH);
      ctx.globalAlpha = 0.45 * oFade; ctx.drawImage(K.oWhite, sx0, sy, w, SH, dx0 + 1, y0 + i * SH, w, SH);
      ctx.globalAlpha = 0.48 * oFade; ctx.drawImage(K.oPurple, sx0, sy, w, SH, dx0 + 4, y0 + i * SH + 3, w, SH);
    }
    ctx.globalAlpha = 1;
  }
  if (pro) glitchBlocks(fx, t, pulse(t, 10.5, 10.56, 10.74, 10.88) * 0.8 + pulse(t, 10.9, 10.96, 11.14, 11.22) * 0.55);
  const rv = seg(t, 10.55, 10.72);
  if (rv <= 0) return;
  const cm = sstep(11.25, 11.72, t);
  const gl = (t < 10.84 ? 0.35 * sstep(10.7, 10.8, t) : t < 11.22 ? 1 : 0.0);
  const drawBody = (src, alpha, dx = 0, dy = 0) => { ctx.globalAlpha = alpha; ctx.drawImage(src, BX + dx, BY + dy); };
  if (rv < 1) {
    const SH = 6, y0 = 594, n = 15;
    ctx.globalAlpha = 1;
    for (let i = 0; i < n; i++) {
      const o = ((i * 0.618) % 1), p = clamp((rv - o * 0.65) / 0.35); if (p <= 0) continue;
      const sy = y0 + i * SH - BY, w = BW * p;
      if (i % 2 === 0) ctx.drawImage(K.white, 0, sy, w, SH, BX, y0 + i * SH, w, SH); else ctx.drawImage(K.white, BW - w, sy, w, SH, BX + BW - w, y0 + i * SH, w, SH);
    }
    ctx.globalAlpha = 1; return;
  }
  if (gl > 0.02) {
    const d = (2.4 + 3.4 * Math.abs(vnoise(t * 17, 1))) * gl;
    drawBody(K.deep, 0.58 * gl, d * 1.7, d * 0.6);
    drawBody(K.magenta, 1, d * 1.25, d * 0.35);
    drawBody(K.violet, 1, -d * 1.2, 0);
    if (t > 11.05) drawBody(K.cyan, 0.75 * gl, d * 0.45, -1.2);
    const nb = 8, bh = 11, by0 = 594;
    for (let i = 0; i < nb; i++) {
      const sh = gl * 5.8 * vnoise(t * 21 + i * 5.3, 7 + i) * (vnoise(t * 9 + i, 21 + i) > -0.15 ? 1 : 0.2);
      const sy = by0 + i * bh - BY;
      ctx.globalAlpha = 1; ctx.drawImage(K.white, 0, sy, BW, bh, BX + sh, by0 + i * bh, BW, bh);
      if (Math.abs(sh) > 3) addBand(fx, by0 + i * bh, by0 + (i + 1) * bh, sh * 0.8);
    }
    ctx.globalAlpha = 1; return;
  }
  if (cm < 1) drawBody(K.white, 1);
  if (cm > 0) drawBody(K.chrome, cm);
  ctx.globalAlpha = 1;
  if (pro && t >= 11.35 && t <= 11.98) drawChromeSheen(ctx, seg(t, 11.35, 11.98));
}

export default {
  id: 'S09', name: 'LOGO 揭幕（宽银幕炫光 + 棱晶星尘彗尾）', t0: 10.1, t1: 12.133,
  draw(ctx, t, X) {
    const fx = X.fx, pro = X.OPT?.pro !== false;
    fx.scan = 0;
    fx.vignette = 0.05;
    // pro post: bloom swells with the reveal and the 11.24 ignition, then settles low so the chrome stays crisp;
    // radial CA pulses on the reveal garble + ignition (lens-edge dispersion), a whisper of it stays on the finished chrome
    fx.bloom = lerp(0.5, 0.17, sstep(11.3, 11.9, t)) + 0.14 * pulse(t, 10.48, 10.6, 10.9, 11.1) + 0.36 * pulse(t, 11.2, 11.25, 11.3, 11.56);
    fx.radialCA = 0.08 + 0.5 * pulse(t, 10.46, 10.52, 10.64, 10.82) + 0.3 * pulse(t, 10.84, 10.9, 11.14, 11.22) + 0.55 * pulse(t, 11.2, 11.24, 11.28, 11.5);
    fx.halftone = 0.55;
    ctx.fillStyle = INK_BLACK; ctx.fillRect(0, 0, W, H);
    kit();
    // faint plum bloom pooled behind the lettering once the chrome forms (depth only; the field stays black)
    glowDot(ctx, 360, 640, 330, PAL.violetDeep, 0.14 * sstep(11.3, 11.8, t));
    drawWave(ctx, t);
    fragments(ctx, t);
    if (pro) {   // screentone burst radiating from the logo star at the 11.24 ignition (behind the lettering)
      const e = seg(t, 11.22, 11.66);
      toneBurst(ctx, 487, 706, 60 + 230 * (1 - Math.pow(1 - e, 3)), 10, lerp(0.8, 0.45, e), pulse(t, 11.2, 11.25, 11.33, 11.56) * 0.3);
    }
    textStage(ctx, t, fx, pro);
    const uh = clamp(headU(t));
    const oa = sstep(10.66, 10.78, t);
    const kc = sstep(11.25, 11.55, t);
    if (oa > 0) drawOrbit(ctx, 0, t < 11.22 ? Math.max(0.02, uh - 0.02) : 1, kc, oa, 0.07, lerp(1.45, 1, sstep(10.95, 11.3, t)));
    spark(ctx, t, pro);

    // Anamorphic cyan/magenta ignition flare when logo star flashes at 11.24s!
    if (pro && t > 11.20 && t < 11.65) {
      const fa = sstep(11.20, 11.28, t) * (1 - sstep(11.36, 11.65, t));
      if (fa > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = fa * 0.82;
        const fg = ctx.createLinearGradient(120, 560, 600, 560);
        fg.addColorStop(0, rgbaHex(PAL.cyan, 0));
        fg.addColorStop(0.5, rgbaHex(PAL.pearl, 0.95));
        fg.addColorStop(1, rgbaHex(PAL.magenta, 0));
        ctx.fillStyle = fg;
        ctx.fillRect(120, 558, 480, 4.5);
        ctx.restore();
      }
    }

    drawLogoStar(ctx, sstep(11.22, 11.42, t), sstep(11.24, 11.34, t));
    const garble = sstep(11.08, 11.14, t) * (1 - sstep(11.2, 11.24, t));
    drawCapsule(ctx, sstep(11.2, 11.42, t), Math.max(sstep(11.26, 11.5, t), garble * 0.14), garble > 0.5 && t < 11.24 ? [[250, 262], [272, 290], [318, 330], [350, 372], [388, 402], [418, 430]] : null);
    if (t > 10.84 && t < 11.24) fx.rgb = [1.2 + 1.7 * Math.abs(vnoise(t * 15, 3)), 0];
    // four-point ignition flare on the logo star: magentaHot cross with a pearl core, collapses by ~11.6 s
    if (pro) {
      const fl = pulse(t, 11.22, 11.27, 11.3, 11.6);
      if (fl > 0.01) {
        const r = 26 + 50 * fl;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        star4(ctx, 485, 707, r, 0.16, rgbaHex(PAL.magentaHot, 1), 0.42 * fl, 0.055);
        star4(ctx, 485, 707, r * 0.62, 0.16 + Math.PI / 4, rgbaHex(PAL.violetBright, 1), 0.34 * fl, 0.08);
        star4(ctx, 485, 707, r * 0.3, 0.16, rgbaHex(PAL.pearl, 1), 0.7 * fl, 0.12);
        ctx.restore();
      }
    }
  },
};
