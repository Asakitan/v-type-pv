// S03 空紫底呼吸帧   t = 1.9666 .. 2.0333 s   (frames 60-61)
import { sstep, clamp, vnoise, W, H } from '../core.js';
import { addBand } from '../fx.js';
import * as D from '../draw.js';

const LIGHT = [[0, 1, 0, 2], [0.4, 0, 0, 1], [0.5, 1, 4, 0], [0.6, 3, 11, 0], [0.7, 5, 14, 0], [0.78, 2, 16, 0], [0.85, 8, 17, 2], [0.9, 12, 19, 7], [1, 8, 8, 4]];
const T0 = 1.9667, FRAME = 1 / 30;

function ghost(ctx, x, y, w, h, sk, a) {
  ctx.fillStyle = `rgba(255,255,255,${a})`;
  ctx.beginPath(); ctx.moveTo(x + sk, y); ctx.lineTo(x + w + sk, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath(); ctx.fill();
}

function remnant(ctx, k, t, pro) {
  if (k <= 0.01) return;
  ctx.save(); ctx.lineCap = 'round';
  const sway = vnoise(t * 9, 3) * 18;
  const arcs = [
    [-60, 108 + sway, 300, 32, 780, 115, 78, 'rgba(253,255,143,0.62)'],
    [-60, 175 + sway, 315, 88, 760, 200, 42, pro ? 'rgba(122,254,244,0.56)' : 'rgba(250,170,235,0.4)'],
    [-60, 225 + sway, 340, 130, 780, 260, 50, 'rgba(250,145,235,0.55)'],
    [-60, 295, 280, 175, 700, 335, 92, 'rgba(155,112,232,0.58)'],
    [10, 420, 160, 320, 500, 520, 115, 'rgba(145,105,225,0.46)'],
    [0, 560 + sway, 240, 600, 420, 760, 58, 'rgba(115,85,205,0.42)'],
  ];
  for (const [x0, y0, cx, cy, x1, y1, w, c] of arcs) {
    ctx.strokeStyle = c; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.stroke();
  }
  const g = ctx.createLinearGradient(0, 30, 0, 195);
  g.addColorStop(0, 'rgba(32,20,72,0.78)'); g.addColorStop(1, 'rgba(32,20,72,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 30, 340, 165);
  ctx.restore();
}

export default {
  id: 'S03', name: '空紫底呼吸帧', t0: 1.9666, t1: 2.0333,
  draw(ctx, t, X) {
    const { fx, OPT } = X;
    const pro = OPT?.pro !== false;
    const u = clamp((t - T0) / FRAME, 0, 7);
    D.bgGradient(ctx, 'b');
    if (pro) D.halftoneSky(ctx, 0.26 * (OPT?.halftone ?? 0.65) / 0.65);
    const br = sstep(1, 5, u);
    if (br > 0) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgb(${(11 * br) | 0},${(13 * br) | 0},${(8 * br) | 0})`;
      ctx.fillRect(0, 0, W, H * 0.92);
      ctx.restore();
    }
    {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      for (const [o, r, gg, b] of LIGHT) g.addColorStop(o, `rgb(${r},${gg},${b})`);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
    D.grid(ctx, 0.22 - 0.05 * br, 0, pro);
    ghost(ctx, 140, 478, 62, 26, 18, 0.18 * (1 - 0.5 * br));
    ghost(ctx, 566, 570, 46, 22, 14, 0.16 * (1 - 0.5 * br));
    ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.12)';
    for (let i = 0; i < 7; i++) {
      const y = 70 + i * 63 + vnoise(i * 3.7, 9) * 20, x0 = (vnoise(i * 5.1, 10) * 0.5 + 0.5) * 300, len = 200 + (vnoise(i * 2.3, 11) * 0.5 + 0.5) * 420;
      ctx.fillRect(x0, y, len, 1.6);
    }
    ctx.restore();
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 1.2; ctx.beginPath();
    ctx.moveTo(0, 340); ctx.lineTo(W, 392); ctx.moveTo(60, 138); ctx.lineTo(W, 186); ctx.stroke(); ctx.restore();

    const k = 1 - sstep(0, 0.9, u);
    remnant(ctx, k, t, pro);

    const g2 = u < 1.5 ? (u < 0.5 ? 1 : 0.22) : 0;
    fx.halftone = 0.6;
    if (g2 > 0) {
      fx.rgb = [14 * g2 + vnoise(t * 41, 5) * 2, 1.5 * g2];
      fx.radialCA = 0.5 * g2;
      for (let i = 0; i < 4; i++) {
        const y0 = 60 + 260 * i + vnoise(t * 29 + i * 7, 20 + i) * 90;
        addBand(fx, y0, y0 + 18 + 22 * i * 0.5, (vnoise(t * 33 + i * 3.1, 40 + i) * 45 + (i % 2 ? 12 : -12)) * g2);
      }
      if (u < 0.5) fx.mblur = { dx: 48, dy: 0 };
    } else if (u < 2.2) {
      fx.rgb = [1.5, 0];
    }
    fx.scan = 0.02;
  },
};
