// S01 竖排大字 + 角色右半身/腿靴完整无切割超清L2D特写 + 故障   t = 0.0 .. 0.933 s (frames 1-28)
import { seg, sstep, easeIn, lerp, vnoise, hash1, rad, W, H } from '../core.js';
import { addBand, addBlock } from '../fx.js';
import * as D from '../draw.js';
import { renderL2DViewport } from '../l2d.js';
import { PAL } from '../cfg.js';

const SS = 1.5;
const PLUM = PAL.magenta, BLUE = '#9C86FF';   // neon-magenta type; cool violet ghost frame
const mk = () => {
  const c = document.createElement('canvas');
  c.width = Math.round(W * SS);
  c.height = Math.round(H * SS);
  return c;
};
let K = null;
function cache() {
  if (!K) {
    K = { L: mk(), G: mk(), R: mk(), TP: mk(), TB: mk(), readyStr: null };
    K.lc = K.L.getContext('2d', { willReadFrequently: true });
    K.gc = K.G.getContext('2d');
    K.rc = K.R.getContext('2d');
  }
  return K;
}

const TXT = { x0: 455, capH: 245, y0: 450, y1: 1222 };
function buildType(str) {
  const k = cache();
  const probe = k.TP.getContext('2d');
  probe.setTransform(SS, 0, 0, SS, 0, 0);
  probe.font = `900 100px ${D.COND_FAMILY}`;
  const cap = probe.measureText('H').actualBoundingBoxAscent || 79;
  const size = (100 * TXT.capH) / cap;
  const draw = (cv, col, rimCol) => {
    const c = cv.getContext('2d');
    c.setTransform(SS, 0, 0, SS, 0, 0);
    c.clearRect(0, 0, W, H);
    c.font = `900 ${size}px ${D.COND_FAMILY}`; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    if ('letterSpacing' in c) c.letterSpacing = `${(size * 0.032).toFixed(1)}px`;
    const m = c.measureText(str);
    const inkL = -m.actualBoundingBoxLeft, ink = Math.max(10, m.actualBoundingBoxRight + m.actualBoundingBoxLeft);
    const sx = (TXT.y1 - TXT.y0) / ink;
    c.save(); c.translate(TXT.x0, TXT.y0); c.rotate(Math.PI / 2); c.scale(sx, 1); c.translate(-inkL, 0);
    if (rimCol) { c.fillStyle = rimCol; c.fillText(str, -2.2, 2.2); }
    c.fillStyle = col; c.fillText(str, 0, 0); c.restore();
  };
  draw(k.TP, PLUM, 'rgba(255,255,255,0.5)');
  draw(k.TB, BLUE, 'rgba(91,235,237,0.7)');
  k.readyStr = str;
}

const TYPE_TAB = { 1: [1057, 0], 2: [765, 0], 3: [612, 0], 4: [530, 1], 5: [494, 0], 6: [468, 1], 7: [456, 0] };
const LIGHT = [[0, 6, 5, 5], [0.4, 4, 4, 5], [0.52, 5, 6, 6], [0.6, 9, 15, 6], [0.65, 12, 19, 6], [0.7, 8, 17, 3], [0.8, 10, 15, 4], [0.9, 4, 9, 5], [1, 4, 8, 3]];
const VEIL = [0, 0.03, 0.06, 0.09, 0.13, 0.17, 0.13, 0.12, 0.07, 0.03];

function wire(ctx, t, show, pro) {
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.32)'; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(0, 112); ctx.lineTo(W, 232); ctx.moveTo(196, 0); ctx.lineTo(430, 44); ctx.moveTo(0, 36); ctx.lineTo(W, 98); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  const pg = (x, y, w, h, sk) => { ctx.beginPath(); ctx.moveTo(x + sk, y); ctx.lineTo(x + w + sk, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath(); ctx.fill(); };
  pg(232, 150, 64, 28, 18); pg(676, 306, 44, 26, 14);
  if (pro) pg(84, 386, 52, 18, 14);
  if (show > 0) {
    const cx = 360, cy = 641, R = 613, a = rad(vnoise(t * 2.2, 8) * 0.5);
    ctx.strokeStyle = `rgba(255,255,255,${0.68 * show})`; ctx.lineWidth = 1.8;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
    ctx.beginPath(); ctx.rect(-202, -204, 404, 404);
    ctx.moveTo(0, -R); ctx.lineTo(R, 0); ctx.lineTo(0, R); ctx.lineTo(-R, 0); ctx.closePath(); ctx.stroke();
    if (pro) {
      ctx.strokeStyle = `rgba(122,254,244,${0.32 * show})`; ctx.lineWidth = 1.0;
      ctx.strokeRect(-212, -214, 424, 424);
    }
    ctx.restore();
  }
  ctx.restore();
}

function pyramid(ctx, a) {
  ctx.save();
  const g = ctx.createLinearGradient(0, 900, 0, 1280);
  g.addColorStop(0, `rgba(141,107,255,0)`); g.addColorStop(0.25, `rgba(141,107,255,${0.5 * a})`); g.addColorStop(1, `rgba(237,233,252,${0.9 * a})`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(236, 920); ctx.lineTo(560, 1280); ctx.lineTo(0, 1280); ctx.lineTo(0, 1060); ctx.closePath(); ctx.fill();
  ctx.fillStyle = `rgba(237,233,252,${0.4 * a})`; ctx.beginPath(); ctx.moveTo(250, 940); ctx.lineTo(420, 1280); ctx.lineTo(700, 1280); ctx.lineTo(720, 1040); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function topRightWingAccent(c, wingRig, t) {
  c.save();
  const sway = vnoise(t * 2.5, 4) * 3.5;
  if (wingRig && wingRig.blade) {
    c.translate(395, 215 + sway);
    c.rotate(rad(-24));
    c.scale(0.56, 0.56);
    c.drawImage(wingRig.blade, -160, -80, 1120, 160);
  } else {
    const g = c.createLinearGradient(400, 180, 760, 30);
    g.addColorStop(0, '#2B243D'); g.addColorStop(1, '#151024');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(390, 200 + sway); c.lineTo(760, 20 + sway); c.lineTo(760, 72 + sway); c.lineTo(410, 236 + sway); c.closePath(); c.fill();
    c.strokeStyle = '#7AFEF4'; c.lineWidth = 4; c.beginPath(); c.moveTo(410, 236 + sway); c.lineTo(760, 72 + sway); c.stroke();
  }
  c.restore();
}

function paintChar(c, A, t, dy, whip, pro, rimMul, l2dMul) {
  const k = cache();
  c.setTransform(SS, 0, 0, SS, 0, 0);
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, W, H);

  // Direct 2688x3600 -> 1080x1920 WebGL Live2D Viewport render (100% uncut right half-body & boots + live hair/skirt motion!)
  const viewBuf = renderL2DViewport(A, t, {
    ax: 1185, ay: 1635, sx: 152, sy: 655 + dy, s: 1.04, rot: 0.035,
    mode: 's01', amp: l2dMul, ss: SS,
  });
  c.drawImage(viewBuf, 0, 0, W, H);

  if (pro && rimMul > 0.05) {
    const r = k.rc;
    r.setTransform(SS, 0, 0, SS, 0, 0);
    r.globalCompositeOperation = 'copy'; r.drawImage(k.L, 3.5, -1.5, W, H);
    r.globalCompositeOperation = 'source-in'; r.fillStyle = `rgba(255,255,255,${0.78 * Math.min(1.2, rimMul)})`; r.fillRect(0, 0, W, H);
    r.globalCompositeOperation = 'destination-out'; r.drawImage(k.L, 0, 0, W, H);
  }
  const g = k.gc;
  g.setTransform(SS, 0, 0, SS, 0, 0);
  g.globalCompositeOperation = 'copy'; g.drawImage(k.L, 0, 0, W, H);
  g.globalCompositeOperation = 'screen'; g.fillStyle = pro ? 'rgb(52,36,128)' : 'rgb(44,30,112)'; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(k.L, 0, 0, W, H);

  c.globalCompositeOperation = 'copy'; c.drawImage(k.G, 0, 0, W, H); c.globalCompositeOperation = 'source-over';
  if (pro && rimMul > 0.05) c.drawImage(k.R, 0, 0, W, H);

  const dk = 0.20 * sstep(0.64, 0.66, t) * (1 - 0.8 * whip);
  if (dk > 0) { c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(22,10,70,${dk})`; c.fillRect(0, 0, W, H); c.restore(); }
  if (whip > 0) { c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(94,62,196,${0.46 * whip})`; c.fillRect(0, 0, W, H); c.restore(); }

  topRightWingAccent(c, A.wingRig, t);
  if (t >= 0.62 && t < 0.80) noisePatch(c, t);
}

function noisePatch(c, t) {
  c.save();
  for (let y = 745; y < 975; y += 3) {
    const m = vnoise(y * 0.37 + t * 26, 5) * 0.5 + 0.5, n = vnoise(y * 0.11 + t * 9, 6);
    c.fillStyle = `rgba(${(50 + 155 * m) | 0},${(40 + 135 * m) | 0},${(125 + 120 * m) | 0},0.84)`;
    c.fillRect(n * 14, y, 176 + n * 10, 3);
  }
  c.restore();
}

const TINTS = {
  cyan: { s: [14, 6, 46], m: [46, 70, 205], l: [140, 244, 250] },     // near-black violet -> electric blue -> ice cyan
  magenta: { s: [74, 6, 90], m: [210, 36, 176], l: [255, 150, 232] },  // deep plum -> neon magenta -> hot pink-white
};
function tintLayer(c, kind, amt, pro, t) {
  const { s, m, l } = TINTS[kind];
  for (const [x, y, w, h] of [[0, 0, 580, H], [580, 0, W - 580, 470]]) {
    const px = Math.round(x * SS), py = Math.round(y * SS), pw = Math.round(w * SS), ph = Math.round(h * SS);
    const id = c.getImageData(px, py, pw, ph), d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      let lum = ((0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255 - 0.48) * (pro ? 1.85 : 1.5) + 0.5;
      lum = lum < 0 ? 0 : lum > 1 ? 1 : lum;
      for (let j = 0; j < 3; j++) {
        const tgt = lum < 0.5 ? s[j] + (m[j] - s[j]) * lum * 2 : m[j] + (l[j] - m[j]) * (lum - 0.5) * 2;
        d[i + j] += (tgt - d[i + j]) * amt;
      }
    }
    c.putImageData(id, px, py);
  }
  if (pro && kind === 'magenta') {
    c.save(); c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgba(255,214,246,0.36)';
    for (let y = 380; y < 1260; y += 7) {
      if (vnoise(y * 0.08 + t * 18, 99) > -0.35) c.fillRect(0, y, 470, 2.6);
    }
    c.restore();
  }
}

function mosaic(c, t) {
  const CW = 72, CH = 40;
  c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000';
  for (let cy = 0; cy < H / CH; cy++) for (let cx = 0; cx < W / CW; cx++) {
    const x = cx * CW, y = cy * CH;
    const t0 = 0.095 + 0.18 * (1 - (y + CH / 2) / H) + 0.07 * ((x + CW / 2) / W);
    const u = (t - t0) / 0.08;
    if (u >= 1) continue;
    if (hash1(cx * 977 + cy * 31 + 7) >= u) c.fillRect(x, y, CW, CH);
  }
  c.restore();
}

const GL = [0, 0.5, 0.6, 0.6, 0.8, 0.5, 0.8, 0.6, 1.0, 1.0, 0.6, 0.4, 0.22, 0.22, 0.28, 0.75, 1.0, 0.7, 0.6, 0.6, 0.85, 0.85, 0.32, 0.28, 0.34, 0.55, 0.35, 0.12];
function glitch(fx, t, g) {
  const n = 4 + Math.round(2 * g);
  for (let k = 0; k < n; k++) {
    const yy = (vnoise(t * 31 + k * 13.1, 11 + k) * 0.5 + 0.5) * H;
    const hh = 3 + g * 46 * (0.25 + 0.75 * (vnoise(t * 27 + k * 5.7, 21 + k) * 0.5 + 0.5));
    const nz = vnoise(t * 33 + k * 3.3, 31 + k);
    addBand(fx, yy, yy + hh, (nz < 0 ? -1 : 1) * (8 + 62 * g) * (0.3 + 0.7 * Math.abs(nz)));
  }
  const rgb = 1.4 + 5.2 * g;
  fx.rgb = [rgb * (0.8 + 0.2 * vnoise(t * 23, 51)), rgb * 0.15 * vnoise(t * 19, 52)];
  const nb = g > 0.5 ? 3 : 1;
  for (let i = 0; i < nb; i++) {
    const bx = (vnoise(t * 19 + i * 5.3, 81 + i) * 0.5 + 0.5) * 560, bw = 70 + (vnoise(t * 15 + i * 3.7, 91 + i) * 0.5 + 0.5) * 150;
    const by = (vnoise(t * 21 + i * 2.9, 101 + i) * 0.5 + 0.5) * 110;
    addBlock(fx, bx, by, bw, 36 + (i * 11) % 30, vnoise(t * 29 + i * 6.1, 111 + i) * (30 + 90 * g), 0);
  }
}

export default {
  id: 'S01', name: '竖排大字 + 角色右半身/腿靴完整无切割L2D特写 + 故障', t0: 0.0, t1: 0.933,
  reset() { if (K) K.readyStr = null; },
  draw(ctx, t, X) {
    const { fx, A, CFG, OPT } = X;
    const pro = OPT?.pro !== false, l2dMul = OPT?.l2d ?? 1.0;
    const k = cache();
    if (k.readyStr !== CFG.vertical) buildType(CFG.vertical);
    const fi = Math.floor(t * 30 + 1e-6);
    const over = t >= 0.8833;

    D.bgGradient(ctx, 'a');
    if (pro) D.halftoneSky(ctx, 0.28 * (OPT?.halftone ?? 0.65) / 0.65);
    const vl = VEIL[Math.min(fi, VEIL.length - 1)] || 0;
    if (vl > 0 && !over) {
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgba(94,62,196,${vl})`); g.addColorStop(1, `rgba(60,43,143,${vl * 0.5})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    const lw = 1 - sstep(7, 10, fi + 0.0);
    if (lw > 0 && !over) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      for (const [o, r, gg, b] of LIGHT) g.addColorStop(o, `rgb(${(r * lw) | 0},${(gg * lw) | 0},${(b * lw) | 0})`);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
    D.grid(ctx, 0.20, 0, pro);
    wire(ctx, t, fi >= 8 ? 1 : 0, pro);
    if (over) pyramid(ctx, 1);

    const whip = easeIn(seg(t, 0.80, 0.8667), 1.7);
    if (fi >= 3 && !over) {
      const drift = lerp(0, -45, seg(t, 0.27, 0.80)) - 430 * whip;
      paintChar(k.lc, A, t, drift, whip, pro, OPT?.rim ?? 1, l2dMul);
      if (t < 0.37) mosaic(k.lc, t);
      const tint = t >= 0.50 && t < 0.55 ? 'cyan' : t >= 0.55 && t < 0.65 ? 'magenta' : null;
      if (tint) tintLayer(k.lc, tint, 0.96, pro, t);
      ctx.save();
      if (whip > 0) {
        ctx.translate(150, 640); ctx.scale(1 + 0.22 * whip, 1 + 0.12 * whip); ctx.translate(-150, -640);
        ctx.filter = `blur(${(1.5 + 5 * whip).toFixed(1)}px)`;
        const n = 18, sp = 300 * whip;
        for (let i = 0; i < n; i++) { const u = i / (n - 1) - 0.5; ctx.globalAlpha = 1 / (i + 1); ctx.drawImage(k.L, u * sp * 0.28, u * sp, W, H); }
        ctx.filter = 'none';
      } else if (t >= 0.5333 && t < 0.65) {
        const n = 6, sp = t < 0.55 ? 36 : 64;
        for (let i = 0; i < n; i++) { ctx.globalAlpha = 1 / (i + 1); ctx.drawImage(k.L, (i / (n - 1) - 0.5) * sp + vnoise(t * 13, 7) * 14, 0, W, H); }
        ctx.globalAlpha = 0.76; ctx.drawImage(k.L, 0, 0, W, H);
      } else ctx.drawImage(k.L, 0, 0, W, H);
      ctx.restore();
      if (fi >= 10 && fi <= 14) {
        const nb = fi < 12 ? 2 : 1;
        for (let i = 0; i < nb; i++) {
          ctx.fillStyle = (i & 1) ? PAL.magentaHot : PAL.violetBright;
          const bx = (vnoise(t * 17 + i * 4.1, 61 + i) * 0.5 + 0.5) * 520, bw = (fi < 12 ? 120 : 70) + (vnoise(t * 13 + i * 2.3, 71 + i) * 0.5 + 0.5) * 110;
          ctx.fillRect(bx, 0, bw, fi < 12 ? 88 : 36);
        }
      }
    }

    if (fi >= 1 && !over) {
      const ent = TYPE_TAB[fi];
      const yStart = ent ? ent[0] : TXT.y0 - 2;
      const src = ent && ent[1] ? k.TB : k.TP;
      const jit = fi < 8 ? 8 : (fi >= 17 && fi <= 19 ? 11 : 1.6 + 5.5 * GL[Math.min(fi, GL.length - 1)]);
      const stretch = 1 + 0.4 * whip;
      ctx.save();
      if (stretch > 1) { ctx.translate(0, 700); ctx.scale(1, stretch); ctx.translate(0, -700); }
      if (ent && ent[1]) ctx.globalAlpha = 0.95;
      const ya = Math.max(0, Math.floor(yStart / 4) * 4);
      if (pro && !ent) {   // neon halo behind the type once it has locked in
        ctx.save(); ctx.beginPath(); ctx.rect(380, ya, 340, H - ya); ctx.clip();
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.34; ctx.filter = 'blur(9px)';
        ctx.drawImage(src, 380 * SS, 0, 340 * SS, H * SS, 380, 0, 340, H);
        ctx.restore();
      }
      for (let y = ya; y < H; y += 4) {
        const dx = vnoise(y * 0.33 + t * 57, 77) * jit;
        ctx.drawImage(src, 380 * SS, y * SS, 340 * SS, 4 * SS, 380 + dx, y, 340, 4);
      }
      ctx.restore();
    }

    fx.halftone = 0.7;
    if (fi >= 1) {
      const g = GL[Math.min(fi, GL.length - 1)];
      glitch(fx, t, g);
      if (t >= 0.50 && t < 0.65) { fx.rgb[0] = Math.max(fx.rgb[0], 5.2); fx.radialCA = 0.35; fx.bloom = 0.62; }
      if (t >= 0.55 && t < 0.65) fx.flash = 0.16;
      if (whip > 0) { fx.lens = -0.15 * whip; fx.radialCA = Math.max(fx.radialCA, 0.6 * whip); fx.rgb[0] = Math.max(fx.rgb[0], 3 + 9 * whip); }
      fx.scan = 0.075;
    } else fx.scan = 0.02;
    if (over) fx.scan = 0.035;
  },
};
