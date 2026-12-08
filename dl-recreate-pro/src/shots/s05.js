// S05 Saw-Wing Generator Rotor close-up (fills the frame like the original's saw disc) + dynamo flame-arc ring
// + hair whip-in motion blur + 4.83 s crash zoom.   t = 3.55 .. 5.0 s (frames 108-150)
import { clamp, sstep, vnoise, rad, W, H } from '../core.js';
import { addBand } from '../fx.js';
import * as D from '../draw.js';
import { PAL } from '../cfg.js';
import { drawSawWingRotor } from './s05_rotor.js';
import { kf, kfl } from './s05_util.js';

let TM = null;
function textMetrics(ctx) {
  if (TM) return TM;
  ctx.save(); ctx.font = `900 400px ${D.COND_FAMILY}`;
  const m = ctx.measureText('VIRTUAL');
  ctx.restore();
  const asc = m.actualBoundingBoxAscent || 400 * 0.79;
  TM = { asc: asc / 400, w: m.width / 400 };
  return TM;
}

// fallback strands if the hair texture is missing
function strand(ctx, x0, y0, len, bend, w, col) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.bezierCurveTo(x0 + len * 0.35, y0 - bend, x0 + len * 0.7, y0 + bend * 0.6, x0 + len, y0 - bend * 0.3);
  ctx.bezierCurveTo(x0 + len * 0.7, y0 + bend * 0.6 + w * 0.6, x0 + len * 0.35, y0 - bend + w, x0, y0 + w);
  ctx.closePath(); ctx.fillStyle = col; ctx.fill();
}

// 3.55-3.75: the heroine whips past the lens: her long lavender hair fills the frame and streaks off to the left
function hairWhip(ctx, t, A) {
  const a = 1 - sstep(3.64, 3.73, t);
  if (a <= 0) return;
  const hair = A?.glRig?.backHair;
  const sh = kfl(t, [[3.55, 0], [3.6, -260], [3.633, -420], [3.70, -640], [3.73, -720]]);
  ctx.save(); ctx.globalAlpha = a;
  if (hair) {
    for (const [ox, oy, ang, s, al] of [[260, 520, -104, 0.62, 1], [520, 1060, -76, 0.5, 0.95], [40, 120, -118, 0.46, 0.9]]) {
      ctx.save(); ctx.globalAlpha = a * al;
      ctx.translate(ox + sh * (0.8 + s * 0.4), oy); ctx.rotate(rad(ang)); ctx.scale(s, s);
      ctx.drawImage(hair, -hair.width / 2, -hair.height * 0.62);
      ctx.restore();
    }
  } else {
    const cols = [PAL.silver, PAL.pearl, PAL.violet, PAL.plum];
    for (let i = 0; i < 16; i++) strand(ctx, sh - 200 + 150 * vnoise(i * 5.1, 75), i * 90, 900, 90 * vnoise(i * 0.7, 73), 70, cols[i % 4]);
  }
  // cyan / magenta colour bars swept along with the hair
  ctx.globalCompositeOperation = 'source-over';
  const bars = [[90, 70, PAL.obsidian, 0.8], [160, 46, PAL.magenta, 0.85], [330, 90, PAL.violetDeep, 0.7], [430, 14, PAL.cyan, 0.8], [600, 80, PAL.plum, 0.75], [700, 60, PAL.magentaHot, 0.8], [860, 70, PAL.violet, 0.65], [980, 36, PAL.violetBright, 0.75], [1160, 12, PAL.cyan, 0.7]];
  for (const [y, w, c, al] of bars) {
    ctx.globalAlpha = a * al;
    ctx.save(); ctx.translate(sh * 1.3 + 380, y); ctx.rotate(rad(-14));
    ctx.fillStyle = c; ctx.fillRect(-700, -w / 2, 1100 + 300 * vnoise(y, 76), w);
    ctx.restore();
  }
  ctx.restore();
}

export default {
  id: 'S05', name: '电锯羽翼发电机转子特写 + 电弧火焰环 + 急变焦', t0: 3.55, t1: 5.0,
  draw(ctx, t, X) {
    const fx = X.fx, A = X.A, pro = X.OPT?.pro !== false;
    D.bgGradient(ctx, 'a');
    if (pro) D.halftoneSky(ctx, 0.28 * (X.OPT?.halftone ?? 0.65) / 0.65);
    D.grid(ctx, 0.22, 0, pro);

    // slow push (accelerating into the crash zoom) + crash zoom
    const cs = kf(t, [[3.77, 1], [4.5, 1.045], [4.833, 1.2]]);
    const cz = kf(t, [[4.833, 1], [4.9, 1.16], [4.933, 1.45], [4.967, 1.98], [5.0, 2.7]]);
    const AX = 350, AY = 1000, ZX = 370, ZY = 680;
    ctx.save(); ctx.translate(ZX, ZY); ctx.scale(cz, cz); ctx.translate(-ZX, -ZY);
    ctx.translate(AX, AY); ctx.scale(cs, cs); ctx.translate(-AX, -AY);

    // big white "VIRTUAL" (behind the rotor)
    const tm = textMetrics(ctx);
    const ta = sstep(3.735, 3.785, t);
    if (ta > 0) {
      const top = kf(t, [[3.72, 110], [3.83, 70], [4.17, 46], [4.83, 40]]);
      const capH = kf(t, [[3.72, 250], [4.17, 283], [4.83, 290]]);
      const size = capH / tm.asc, x0 = -30, sx = (588 - x0) / (tm.w * size);
      ctx.save(); ctx.globalAlpha = ta;
      D.condText(ctx, 'VIRTUAL', x0, top + capH, { size, sx, fill: '#FFFFFF' });
      D.condText(ctx, 'CIRCLE', 780, top + capH * 2 + 40, { size, sx, fill: '#FFFFFF', align: 'right' });
      ctx.restore();
    }

    // rotor swing-in from the right, then a slow spin
    const dx = kfl(t, [[3.55, 760], [3.567, 600], [3.6, 240], [3.633, 100], [3.667, 38], [3.70, 12], [3.733, 3], [3.77, 0]]);
    const dy = kfl(t, [[3.55, -150], [3.6, -60], [3.667, -14], [3.733, -2], [3.77, 0]]);
    const droll = kfl(t, [[3.55, -26], [3.6, -12], [3.667, -4], [3.733, -1], [3.8, 0]]);
    const energy = clamp(0.45 + sstep(3.56, 3.65, t) * 0.55) * (0.86 + 0.14 * vnoise(t * 6.3, 91));
    drawSawWingRotor(ctx, {
      x: 400 + dx, y: 645 + dy, r: 418, q: 0.55, roll: rad(15 + droll),
      spin: -(t - 3.55) * 0.85 - 0.6, t, energy, A,
    });
    ctx.restore();

    // white floor fog at the bottom
    { const g = ctx.createLinearGradient(0, 1000, 0, 1280); g.addColorStop(0, 'rgba(237,233,252,0)'); g.addColorStop(0.6, 'rgba(237,233,252,0.3)'); g.addColorStop(1, 'rgba(237,233,252,0.6)'); ctx.fillStyle = g; ctx.fillRect(0, 1000, W, 280); }
    hairWhip(ctx, t, A);

    // ---- post
    fx.halftone = 0.5;
    fx.vignette = 0.04;
    fx.bloom = 0.6;
    fx.radialCA = 0.12;
    const mb = kf(t, [[3.55, 180], [3.6, 130], [3.633, 60], [3.667, 22], [3.70, 8], [3.733, 0]]);
    if (mb > 0) { fx.mblur = { dx: mb, dy: mb * 0.1 }; fx.radialCA = 0.12 + 0.4 * (mb / 180); }
    fx.lens = kf(t, [[3.62, 0], [3.70, -0.17], [3.80, -0.05], [3.92, 0]]);
    const zk = kf(t, [[4.80, 0], [4.833, 0.03], [4.9, 0.09], [4.933, 0.18], [4.967, 0.32], [5.0, 0.42]]);
    if (zk > 0) {
      fx.radial = { x: ZX, y: ZY, k: zk };
      fx.mblur = { dx: 50 * zk / 0.42, dy: 90 * zk / 0.42 };
      fx.lens = -0.24 * (zk / 0.42);
      fx.radialCA = 0.12 + 0.8 * (zk / 0.42);
      fx.flash = 0.09 * sstep(4.9, 5.0, t);
    }
    const sp = kf(t, [[3.55, 6], [3.70, 3], [3.8, 0], [4.85, 0], [4.95, 4]]);
    fx.rgb = [sp, 0];
    if (t < 3.72) { addBand(fx, 300, 360, 40 * vnoise(t * 40, 81)); addBand(fx, 820, 900, -50 * vnoise(t * 35, 82)); }
  },
};
