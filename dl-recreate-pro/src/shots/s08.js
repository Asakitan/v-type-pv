// S08 黑场   t = 9.733 .. 10.1 s
// ink 近黑底 + 极淡的逐行亮度噪点（横向扫描线，染成 plum/violetDeep 的紫灰，偶有洋红行）。帧 294-301 渐强，302 起又回到近黑；末尾 10.05 起发光波浪线开始浮现。
// 精修：行噪点按行染色、一条极淡的 CRT 滚动亮带、中心一抹 violetDeep 暗辉；波浪线出现时 bloom 抬高。
import { seg, sstep, W, H, hash1 } from '../core.js';
import { PAL } from '../cfg.js';
import { drawWave, INK_BLACK, rgbaHex } from './s09_logo.js';
import { glowDot } from './s09_fx.js';

let ROWS = null;                         // 1 x H 的行亮度表（只依赖行号，所以每帧一样）
function rows() {
  if (ROWS) return ROWS;
  const c = document.createElement('canvas'); c.width = 1; c.height = H; const g = c.getContext('2d'), d = g.createImageData(1, H);
  for (let y = 0; y < H; y++) {
    const r = hash1(y * 7919 + 31), q = hash1(y * 104729 + 7), h = hash1(y * 31337 + 5);
    const v = r < 0.12 ? 0 : Math.min(21, Math.floor(2 + 19 * Math.pow(q, 0.8) * (0.55 + 0.45 * r)));   // 0..21，均值约 8
    // 行染色：多数行是 plum/violetDeep 紫灰，约 9% 的行偏洋红（magentaDeep），先放大 12 倍存成不透明图，画的时候用 alpha 压回去
    const tint = h > 0.91 ? [0.92, 0.3, 0.66] : [0.74 + 0.1 * h, 0.56, 1.0];
    d.data[y * 4] = Math.min(255, v * 12 * tint[0]); d.data[y * 4 + 1] = Math.min(255, v * 12 * tint[1]); d.data[y * 4 + 2] = Math.min(255, v * 12 * tint[2]); d.data[y * 4 + 3] = 255;
  }
  g.putImageData(d, 0, 0); return (ROWS = c);
}

const pl = (t, k) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t <= k[i][0]) return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); return k[k.length - 1][1]; };

export default {
  id: 'S08', name: '黑场', t0: 9.733, t1: 10.1,
  draw(ctx, t, X) {
    const fx = X.fx;
    fx.scan = 0;
    fx.vignette = 0.05;
    fx.bloom = 0.46 + 0.1 * sstep(10.03, 10.1, t);       // 只有末尾的波浪线会吃到 bloom
    ctx.fillStyle = INK_BLACK; ctx.fillRect(0, 0, W, H);
    // 行噪点：9.767 起升到 8 左右，10.03 之前一直在，之后回到近黑
    const env = pl(t, [[9.7333, 0], [9.7667, 0.55], [9.8, 0.74], [9.8333, 0.91], [9.8667, 1]]) * (1 - sstep(10.02, 10.034, t));
    if (env > 0) {
      ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = env / 12;
      ctx.drawImage(rows(), 0, 0, 1, H, 0, 0, W, H);
      ctx.restore();
      // 极淡的 CRT 滚动亮带（plum，自上而下缓缓扫过）+ 中心一抹 violetDeep 暗辉
      const by = -140 + ((t - 9.7333) * 1400) % (H + 280), g = ctx.createLinearGradient(0, by - 120, 0, by + 120);
      g.addColorStop(0, rgbaHex(PAL.plum, 0)); g.addColorStop(0.5, rgbaHex(PAL.plum, 0.16 * env)); g.addColorStop(1, rgbaHex(PAL.plum, 0));
      ctx.fillStyle = g; ctx.fillRect(0, by - 120, W, 240);
      glowDot(ctx, 360, 640, 420, PAL.violetDeep, 0.06 * env);
    }
    drawWave(ctx, t);
  },
};
