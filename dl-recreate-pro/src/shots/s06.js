// S06 羽翼转场（原片是「鲨鱼冲镜头」，这里是机械羽翼的锯齿羽刃）   t = 5.0 .. 6.5 s (frames 151-195)
// 对齐原片的七个拍点（帧号为原片帧号）：
//   151-156  近乎纯白 + 顶部薰衣草紫带 + 竖向速度线 + 青黄三角碎片；羽刃束从右上消失点处冒出，向左下扩张
//   157-166  羽刃束放大到占满画面：黄/青大色块 + 径向模糊 + 淡紫椭圆长条，左缘粉紫同心渐变（原片的漩涡），166 附近一笔深色墨痕
//   167-171  白底回来、紫带回来，淡紫泡泡与卷曲飞白
//   171-182  「羽刃张口」冲镜头：黄色上刃 + 青色粗描边，青色锯齿刃带（水平条纹网点）+ 发光核心（原片这里是眼睛），锯齿咬合
//   182-187  青黄斜向洪流（强动态模糊）
//   188      顶部巨大青色锯齿尖刺 + 底部黄色尖刺
//   190      淡黄底上白/青描边的闪电「W」折线（粗细起伏的书法笔触）
//   191-195  W 淡出 → 淡黄白 → 纯白，交给 S07
// 全部代码绘制；抖动只用 t 的连续函数。
import { clamp, lerp, seg, sstep, easeOut, vnoise, hash1, TAU, rad, W, H } from '../core.js';
import { addBand } from '../fx.js';
import { kf, kfl } from './s05_util.js';
import * as D from '../draw.js';

const fr = (n) => (n - 1) / 30;
// generator palette: magenta takes the old yellow role, violet the old cyan role; real cyan is only a thin edge light
const YEL = '#FF4FBE', YEL_D = '#D81B9A', CYA = '#6A4BF0', CYA_D = '#3C2B8F', CYA_L = '#B9A6FF', EDGE = '#5BEBED';
const LIL = '#5E3EC4', LIL_D = '#120A24', INK = '#120A24';

// ---------------------------------------------------------------- static scatter (deterministic) ----
const TRI = Array.from({ length: 34 }, (_, i) => ({ x: hash1(i * 5 + 1) * W, y: 150 + hash1(i * 5 + 2) * 1080, s: 12 + hash1(i * 5 + 3) * 34, r: hash1(i * 5 + 4) * TAU, c: i % 2 ? CYA : YEL, k: hash1(i * 5 + 9) }));
const BUB = Array.from({ length: 18 }, (_, i) => ({ x: 20 + hash1(i * 7 + 21) * 680, y: 60 + hash1(i * 7 + 22) * 1160, rx: 16 + hash1(i * 7 + 23) * 44, ry: 9 + hash1(i * 7 + 24) * 22, r: (hash1(i * 7 + 25) - 0.5) * 1.2, k: hash1(i * 7 + 26) }));
const CURL = Array.from({ length: 9 }, (_, i) => ({ x: 20 + hash1(i * 9 + 61) * 680, y: 300 + hash1(i * 9 + 62) * 900, l: 70 + hash1(i * 9 + 63) * 90, r: hash1(i * 9 + 64) * TAU, w: 20 + hash1(i * 9 + 65) * 18 }));
const SLN = Array.from({ length: 22 }, (_, i) => ({ x: 14 + hash1(i * 3 + 41) * 692, len: 120 + hash1(i * 3 + 42) * 240, ph: hash1(i * 3 + 43) * TAU, w: 1.2 + hash1(i * 3 + 44) * 1.6 }));

// ---------------------------------------------------------------- small drawing parts ----
function skyBand(ctx, bottom, a = 1) {
  if (bottom < 4 || a <= 0) return;
  const g = ctx.createLinearGradient(0, 0, 0, bottom);
  g.addColorStop(0, '#1E1245'); g.addColorStop(0.45, '#3C2B8F'); g.addColorStop(0.8, 'rgba(120,92,214,0.6)'); g.addColorStop(1, 'rgba(244,240,252,0)');
  ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = g; ctx.fillRect(0, 0, W, bottom); ctx.restore();
  D.halftoneSky(ctx, 0.14 * a);
}

function speedLines(ctx, t, mode, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = `rgba(255,255,255,${(0.9 * a).toFixed(3)})`;
  for (let i = 0; i < SLN.length; i++) {
    const o = SLN[i]; ctx.lineWidth = o.w * 1.9; ctx.beginPath();
    if (mode === 'wavy') {
      for (let k = 0; k <= 14; k++) {
        const y = (k / 14) * o.len, x = o.x + 3.4 * Math.sin(y * 0.07 + o.ph + t * 14) + 2 * Math.sin(y * 0.19 + o.ph * 2);
        k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
    } else {
      const x1 = o.x + (360 - o.x) * 0.22;
      ctx.moveTo(o.x, 0); ctx.lineTo(x1, o.len * 0.9);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function triangle(ctx, o, grow, a) {
  if (a <= 0.01) return;
  const s = o.s * grow; ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.r); ctx.globalAlpha *= a;
  ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.87, s * 0.5); ctx.lineTo(-s * 0.87, s * 0.5); ctx.closePath();
  ctx.fillStyle = o.c === CYA ? 'rgba(106,75,240,0.75)' : 'rgba(255,79,190,0.85)'; ctx.fill();
  ctx.lineWidth = 3.4; ctx.strokeStyle = o.c === CYA ? '#2A1B80' : '#B8187E'; ctx.stroke();
  ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.2;
  for (let y = -s; y < s; y += 5) { ctx.beginPath(); ctx.moveTo(-s, y); ctx.lineTo(s, y); ctx.stroke(); }
  ctx.restore(); ctx.restore();
}
function scatterTriangles(ctx, t, a, drift, grow = 1) {
  const cx = 470, cy = 230;
  for (const o of TRI) {
    const k = 1 + drift * (0.6 + o.k);
    triangle(ctx, { ...o, x: cx + (o.x - cx) * k, y: cy + (o.y - cy) * k }, grow, a);
  }
}

function bubble(ctx, x, y, rx, ry, rot, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.fillStyle = 'rgba(94,62,196,0.94)'; ctx.fill();
  ctx.lineWidth = Math.max(2.4, rx * 0.16); ctx.strokeStyle = '#fff'; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(-rx * 0.25, -ry * 0.3, rx * 0.35, ry * 0.25, 0, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
  ctx.restore();
}
function curl(ctx, o, a, wob) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(o.x, o.y); ctx.rotate(o.r + wob);
  ctx.lineCap = 'round'; ctx.strokeStyle = LIL_D; ctx.lineWidth = o.w;
  ctx.beginPath(); ctx.arc(0, 0, o.l * 0.5, -0.4, 2.3); ctx.stroke();
  ctx.lineWidth = o.w * 0.45; ctx.strokeStyle = '#8D6BFF'; ctx.beginPath(); ctx.arc(0, 0, o.l * 0.5 + o.w * 0.15, 0.2, 1.6); ctx.stroke();
  ctx.restore();
}
function scatterBubbles(ctx, t, a, spread = 1) {
  for (const o of BUB) bubble(ctx, 360 + (o.x - 360) * spread, 640 + (o.y - 640) * spread, o.rx, o.ry, o.r + 0.2 * Math.sin(t * 6 + o.k * 9), a * (0.55 + 0.45 * o.k));
  for (let i = 0; i < CURL.length; i++) curl(ctx, CURL[i], a * 0.9, 0.18 * Math.sin(t * 5 + i));
}

// ---------------------------------------------------------------- feather blades ----
function bladePath(ctx, L, w, teeth, serr) {
  ctx.beginPath(); ctx.moveTo(0, -w * 0.5);
  ctx.bezierCurveTo(L * 0.3, -w * 0.68, L * 0.72, -w * 0.4, L, 0);
  for (let i = teeth; i >= 0; i--) {
    const u = i / teeth, x = L * u, yEdge = w * 0.5 * (1 - 0.35 * u), dent = (i % 2 === 1) ? serr * (0.45 + 0.55 * (1 - u)) : 0;
    ctx.lineTo(x, yEdge + dent);
  }
  ctx.closePath();
}
function drawBlade(ctx, L, w, body, edge, lw) {
  bladePath(ctx, L, w, 11, w * 0.24);
  const g = ctx.createLinearGradient(0, -w * 0.5, 0, w * 0.6); g.addColorStop(0, body); g.addColorStop(1, body === YEL ? YEL_D : CYA_D);
  ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = edge; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.4;
  for (let y = -w; y < w; y += 6) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(L, y); ctx.stroke(); }
  ctx.restore();
}
// fan of blades radiating from (px,py) along `axis`, scale s
function wingFan(ctx, px, py, axis, s, spread, n, t) {
  const lw = clamp(7 * Math.pow(s, 0.5), 2, 16);
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1) - 0.5;
    ctx.save(); ctx.translate(px, py); ctx.rotate(axis + f * spread + 0.04 * Math.sin(t * 6 + i * 1.7));
    const L = (560 + 160 * hash1(i * 3 + 5)) * s, w = (150 + 50 * hash1(i * 3 + 6)) * s;
    const y = i % 3 === 1;
    drawBlade(ctx, L, w, y ? CYA : YEL, y ? CYA_L : EDGE, lw);
    ctx.restore();
  }
}

// ---------------------------------------------------------------- top-right burst (f151-158): small streak + white-ringed ovals ----
function topRightBurst(ctx, t, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= a;
  ctx.save(); ctx.translate(560, 110); ctx.rotate(-0.95);
  const g = ctx.createLinearGradient(-80, 0, 80, 0); g.addColorStop(0, '#8D6BFF'); g.addColorStop(0.5, YEL); g.addColorStop(1, '#8D6BFF');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 90, 20, 0, 0, TAU); ctx.fill(); ctx.restore();
  const R = [[610, 205, 26, 14, 0.4], [650, 150, 16, 9, -0.3], [684, 232, 22, 12, 0.7], [624, 262, 12, 7, 0.1], [668, 98, 12, 7, 0.5]];
  for (const [x, y, rx, ry, r] of R) bubble(ctx, x, y, rx, ry, r, 1);
  for (let i = 0; i < 4; i++) curl(ctx, { x: 640 + 16 * i, y: 190 + 30 * i, l: 40, r: 1 + i, w: 9 }, 1, 0);
  ctx.restore();
}

// ---------------------------------------------------------------- the big yellow mass with cyan rim + bands (f157-167) ----
function drawMass(ctx, t, a) {
  if (a <= 0.01) return;
  const f = t * 30 + 1;
  const cx = kfl(f, [[156, -160], [158, 80], [160, 290], [164, 350], [167, 520], [170, 900]]);
  const cy = kfl(f, [[156, 640], [160, 600], [164, 660], [167, 780], [170, 1000]]);
  const sc = kfl(f, [[156, 0.55], [158, 0.95], [160, 1.25], [164, 1.5], [167, 1.7]]);
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(cx, cy); ctx.scale(sc, sc);
  const path = () => {
    ctx.beginPath(); ctx.moveTo(-560, -90);
    ctx.bezierCurveTo(-420, -430, 40, -480, 420, -300); ctx.bezierCurveTo(650, -200, 700, 160, 560, 360);
    ctx.bezierCurveTo(330, 560, -250, 540, -520, 330); ctx.bezierCurveTo(-650, 240, -650, 60, -560, -90); ctx.closePath();
  };
  path(); const gy = ctx.createLinearGradient(0, -480, 0, 560); gy.addColorStop(0, '#FF6AD0'); gy.addColorStop(0.6, '#FF4FBE'); gy.addColorStop(1, '#E02BA6');
  ctx.fillStyle = gy; ctx.fill();
  ctx.save(); ctx.clip();
  // cyan bands crossing the mass (diagonal, upper-left to lower-right)
  const bands = [[-640, -380, 1500, 120, 0.38, CYA], [-640, -120, 1500, 80, 0.32, '#4B34B8'], [-640, 160, 1500, 170, 0.36, CYA], [-500, 430, 1400, 70, 0.3, '#9C86FF']];
  for (const [x, y, w, h, r, c] of bands) { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.fillStyle = c; ctx.fillRect(0, 0, w, h); ctx.restore(); }
  ctx.restore();
  path(); ctx.lineWidth = 64; ctx.strokeStyle = 'rgba(94,62,196,0.95)'; ctx.stroke(); ctx.lineWidth = 26; ctx.strokeStyle = '#EDE9FC'; ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = EDGE; ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- jaws (blade array opening, serrated) ----
function zig(p0, p1, n, amp, nrm, phase) {      // zig-zag points along p0->p1 displaced along nrm
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = lerp(p0[0], p1[0], u), y = lerp(p0[1], p1[1], u), d = ((i + phase) % 2 === 0) ? amp : 0;
    pts.push([x + nrm[0] * d, y + nrm[1] * d]);
  }
  return pts;
}
function drawJaws(ctx, t, a) {
  if (a <= 0.01) return;
  const f = t * 30 + 1;
  const dy = kfl(f, [[168, 300], [171, 170], [173, 110], [176, 40], [179, 0], [182, -40]]);
  const dxJ = kfl(f, [[168.4, 560], [170, 330], [171.5, 100], [173, 0]]);          // vertical travel of the whole mouth
  const bite = kf(f, [[171, 1.0], [174, 0.78], [177, 0.9], [180, 0.72], [183, 0.82]]);   // tooth depth
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(dxJ, dy);
  const M0 = [-30, 730], M1 = [750, 650], nrm = [0.1, 0.99], N = 12;
  const P = zig(M0, M1, N, 112 * bite, nrm, 0);                               // yellow teeth (tips down)
  const Q = zig([M0[0] + nrm[0] * 215, M0[1] + nrm[1] * 215], [M1[0] + nrm[0] * 215, M1[1] + nrm[1] * 215], N, 108 * bite, nrm, 1);   // lower cyan teeth
  // cyan band between the two zig-zags
  ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); for (const p of P) ctx.lineTo(p[0], p[1]);
  for (let i = Q.length - 1; i >= 0; i--) ctx.lineTo(Q[i][0], Q[i][1]); ctx.closePath();
  const gb = ctx.createLinearGradient(0, 640, 0, 1040); gb.addColorStop(0, '#5E3EC4'); gb.addColorStop(1, '#8D6BFF');
  ctx.fillStyle = gb; ctx.fill();
  ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1.5;
  for (let y = 560; y < 1100; y += 6) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.restore();
  // yellow upper blade mass
  ctx.beginPath(); ctx.moveTo(-40, 470);
  ctx.bezierCurveTo(140, 360, 330, 300, 520, 270); ctx.lineTo(780, 250); ctx.lineTo(780, P[N][1]);
  for (let i = P.length - 1; i >= 0; i--) ctx.lineTo(P[i][0], P[i][1]);
  ctx.closePath();
  const gy = ctx.createLinearGradient(0, 250, 0, 740); gy.addColorStop(0, '#FF6AD0'); gy.addColorStop(1, YEL);
  ctx.fillStyle = gy; ctx.fill();
  // feather veins on the upper blade (wing, not fish)
  ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(237,233,252,0.55)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.moveTo(60 + k * 40, 600 - k * 20); ctx.quadraticCurveTo(360 + k * 40, 470 - k * 30, 760, 380 - k * 16); ctx.stroke(); }
  ctx.restore();
  // thick cyan rim on the top edge
  ctx.beginPath(); ctx.moveTo(-40, 470); ctx.bezierCurveTo(140, 360, 330, 300, 520, 270); ctx.lineTo(780, 250);
  ctx.lineWidth = 62; ctx.lineCap = 'round'; ctx.strokeStyle = '#C9BBFF'; ctx.stroke();
  ctx.lineWidth = 30; ctx.strokeStyle = '#6A4BF0'; ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = EDGE; ctx.stroke();
  // glowing core (the eye in the source)
  ctx.save(); ctx.translate(190, 455); ctx.rotate(-0.2);
  const rg = ctx.createRadialGradient(0, 0, 4, 0, 0, 90); rg.addColorStop(0, 'rgba(255,255,255,0.95)'); rg.addColorStop(0.5, 'rgba(160,240,255,0.5)'); rg.addColorStop(1, 'rgba(160,240,255,0)');
  ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, 90, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 0, 54, 34, 0, 0, TAU); ctx.fillStyle = '#F4F0FF'; ctx.fill(); ctx.lineWidth = 9; ctx.strokeStyle = EDGE; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(8, 2, 22, 18, 0, 0, TAU); ctx.fillStyle = '#FF38B0'; ctx.fill();
  ctx.restore();
  ctx.restore();
}

// ---------------------------------------------------------------- diagonal flood ----
function flood(ctx, t, a, shift) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(360, 640); ctx.rotate(-0.62);
  let x = -1200 + shift; let i = 0;
  const WID = [260, 420, 150, 480, 220, 380, 170, 520, 300];
  while (x < 1400) {
    const w = WID[i % WID.length]; const col = (i % 4 === 0 || i % 4 === 2) ? YEL : CYA;
    const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, col === YEL ? '#FF6AD0' : '#6A4BF0'); g.addColorStop(0.55, col === YEL ? '#FF8CDD' : '#8D6BFF'); g.addColorStop(1, col === YEL ? '#E02BA6' : '#4B34B8');
    ctx.fillStyle = g; ctx.fillRect(x, -1500, w + 2, 3000); x += w; i++;
  }
  ctx.restore();
}

// ---------------------------------------------------------------- spikes (f188) ----
function spikes(ctx, a, t) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= a;
  const topTeeth = [[40, 280, 300], [260, 200, 220], [470, 330, 260], [660, 210, 200]];
  for (const [x, h, w] of topTeeth) {
    ctx.beginPath(); ctx.moveTo(x - w / 2, -4); ctx.lineTo(x + w / 2, -4); ctx.lineTo(x + w * 0.08, h); ctx.closePath();
    ctx.fillStyle = CYA; ctx.fill(); ctx.strokeStyle = '#C9BBFF'; ctx.lineWidth = 8; ctx.stroke();
  }
  const botTeeth = [[100, 300, 280], [380, 380, 320], [640, 280, 260]];
  for (const [x, h, w] of botTeeth) {
    ctx.beginPath(); ctx.moveTo(x - w / 2, H + 4); ctx.lineTo(x + w / 2, H + 4); ctx.lineTo(x - w * 0.05, H - h); ctx.closePath();
    ctx.fillStyle = YEL; ctx.fill(); ctx.strokeStyle = '#FFC4EE'; ctx.lineWidth = 8; ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- the W (f190) : calligraphic, thick-thin ----
const WP = [[-40, 185], [115, 965], [385, 320], [565, 990], [765, 225]];
let WPAT = null;
function wPattern(ctx) {
  if (WPAT) return WPAT;
  const c = document.createElement('canvas'); c.width = 8; c.height = 8; const g = c.getContext('2d');
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, 8, 4); g.fillStyle = '#D9CEFF'; g.fillRect(0, 4, 8, 4);
  WPAT = ctx.createPattern(c, 'repeat'); return WPAT;
}
function wBolt(ctx, a, t) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.lineJoin = 'miter'; ctx.miterLimit = 6; ctx.lineCap = 'butt';
  const stroke = (lw, col) => { ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.beginPath(); WP.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
  stroke(170, 'rgba(141,107,255,0.30)');
  stroke(128, '#6A4BF0');
  stroke(96, wPattern(ctx));
  stroke(30, '#FF38B0');
  ctx.restore();
}

// ================================================================= the shot ====
export default {
  id: 'S06', name: '羽翼转场（原鲨鱼冲镜头）+ 闪电折线 + 闪白', t0: 5.0, t1: 6.5,
  draw(ctx, t, X) {
    const fx = X.fx, f = t * 30 + 1;
    ctx.fillStyle = '#F7F3FD'; ctx.fillRect(0, 0, W, H);
    fx.scan = 0.012; fx.vignette = 0.0; fx.grain = 0.01; fx.bloom = 0.34; fx.halftone = 0;
    const V = { x: kfl(f, [[151, 540], [156, 440], [162, 400]]), y: kfl(f, [[151, 230], [156, 400], [162, 470]]) };

    // ---- backdrop: sky band, lines, shards, bubbles (comes and goes around the big floods)
    const bandBottom = kfl(f, [[151, 380], [155, 340], [157, 260], [159, 110], [166, 120], [167, 330], [171, 340], [178, 310], [181, 250], [183, 120], [186, 40], [188, 200], [189, 120]]);
    const bandA = 1 - sstep(fr(189.2), fr(190.2), t);
    if (f < 190.5) skyBand(ctx, bandBottom, bandA);
    if (f < 160) speedLines(ctx, t, 'wavy', 1 - sstep(fr(157), fr(160), t));
    if (f >= 166 && f < 184) speedLines(ctx, t, 'rays', sstep(fr(166.5), fr(168), t) * (1 - sstep(fr(182), fr(184), t)));
    if (f < 160) scatterTriangles(ctx, t, 0.95 * (1 - sstep(fr(156), fr(160), t)), (t - 5.0) * 1.2);
    if (f >= 166.5 && f < 185) { scatterTriangles(ctx, t, 0.8 * sstep(fr(166.5), fr(169), t) * (1 - sstep(fr(180), fr(184), t)), (t - 5.5) * 0.5, 0.9); }
    if (f >= 165 && f < 186) scatterBubbles(ctx, t, 0.95 * sstep(fr(165.5), fr(169), t) * (1 - sstep(fr(181), fr(185), t)), 1 + (t - 5.6) * 0.25);

    // ---- P0/P1: the blade fan expands out of the upper-right vanishing point
    if (f < 169) {
      const s = kfl(f, [[151, 0.0], [152, 0.2], [154, 0.5], [156, 0.95], [157, 1.35], [159, 1.9], [161, 2.1]]);
      const a = sstep(fr(151.6), fr(152.6), t) * (1 - sstep(fr(159.0), fr(161.4), t));
      topRightBurst(ctx, t, (1 - sstep(fr(156.5), fr(159.2), t)));
      if (a > 0.01 && s > 0.02) {
        ctx.save(); ctx.globalAlpha *= a;
        wingFan(ctx, V.x, V.y, rad(138), s, rad(78), 9, t);
        ctx.restore();
      }
      drawMass(ctx, t, sstep(fr(156.4), fr(158.0), t) * (1 - sstep(fr(168.6), fr(170.8), t)));
      if (true) {
        // pastel concentric swirl on the left edge (the radial-blur rings of the source)
        const sw = sstep(fr(159), fr(161), t) * (1 - sstep(fr(163.5), fr(166), t));
        if (sw > 0.01) {
          for (let k = 0; k < 4; k++) {
            const g = ctx.createRadialGradient(-40, 700, 60 + k * 70, -40, 700, 130 + k * 70);
            g.addColorStop(0, 'rgba(255,170,230,0)'); g.addColorStop(0.5, `rgba(${k % 2 ? '186,170,255' : '255,160,226'},${(0.5 * sw).toFixed(3)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = g; ctx.fillRect(0, 300, 320, 800);
          }
        }
        // long lilac streaks (blurred ovals dragged along the flood)
        const ls = sstep(fr(157.5), fr(159.5), t) * (1 - sstep(fr(165), fr(167), t));
        for (let i = 0; i < 9 && ls > 0.01; i++) {
          const y = 480 + 620 * hash1(i * 4 + 91) - 260, x = 40 + 560 * hash1(i * 4 + 92), L = 80 + 160 * hash1(i * 4 + 93);
          ctx.save(); ctx.globalAlpha *= 0.62 * ls; ctx.translate(x - (t - 5.2) * 160, y); ctx.rotate(-0.12);
          ctx.beginPath(); ctx.ellipse(0, 0, L, 11 + 10 * hash1(i + 3), 0, 0, TAU); ctx.fillStyle = LIL; ctx.fill(); ctx.restore();
        }
      }
      // one dark ink stroke (f165-167)
      const ik = sstep(fr(164.6), fr(165.4), t) * (1 - sstep(fr(166.4), fr(167.4), t));
      if (ik > 0.01) {
        ctx.save(); ctx.globalAlpha *= 0.85 * ik; ctx.fillStyle = INK; ctx.beginPath();
        ctx.moveTo(40, 245); ctx.quadraticCurveTo(380, 215, 720, 330); ctx.quadraticCurveTo(380, 255, 40, 262); ctx.closePath(); ctx.fill(); ctx.restore();
      }
    }

    // ---- P3: jaws
    drawJaws(ctx, t, sstep(fr(168.2), fr(169.4), t) * (1 - sstep(fr(181.6), fr(183.2), t)));

    // ---- P4: diagonal flood
    flood(ctx, t, sstep(fr(181.8), fr(183.4), t) * (1 - sstep(fr(189.0), fr(190.0), t)), kfl(f, [[182, 0], [189, -560]]));

    // ---- P5: spikes, pale yellow field, W
    spikes(ctx, sstep(fr(187), fr(188), t) * (1 - sstep(fr(189.2), fr(190.0), t)), t);
    if (f >= 189.3) {
      const pa = sstep(fr(189.4), fr(190.3), t);
      const tint = f < 191 ? [236, 230, 252] : f < 192.4 ? [246, 243, 254] : [255, 255, 252];
      ctx.save(); ctx.globalAlpha *= pa; ctx.fillStyle = `rgb(${tint[0]},${tint[1]},${tint[2]})`; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.2; for (let y = 0; y < H; y += 5) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      ctx.restore();
      wBolt(ctx, sstep(fr(189.5), fr(190.1), t) * (1 - sstep(fr(190.5), fr(191.8), t)), t);
    }

    // ---- per-phase post (bloom / lens / blur / split / flash)
    if (f < 169) {
      const L = kfl(f, [[151, 14], [154, 70], [157, 110], [160, 110], [166, 60], [168, 24]]);
      fx.mblur = { dx: Math.cos(rad(138)) * L, dy: Math.sin(rad(138)) * L };
      fx.radial = { x: V.x, y: V.y, k: kfl(f, [[151, 0], [154, 0.02], [157, 0.06], [161, 0.1], [165, 0.08], [168, 0.01]]) };
      fx.rgb = [kfl(f, [[151, 1], [157, 4], [162, 5], [168, 2]]), 0];
      fx.radialCA = kfl(f, [[151, 0], [157, 0.3], [162, 0.45], [168, 0.1]]);
      fx.lens = -0.12 * Math.exp(-Math.pow((f - 157) / 1.4, 2));
      fx.bloom = 0.16; fx.halftone = 0.12 * (f < 157 ? 1 : 0);
    } else if (f < 183) {
      fx.lens = -0.14 * Math.exp(-Math.pow((f - 172) / 1.2, 2));
      fx.rgb = [2.6, 0]; fx.radialCA = 0.22 * Math.exp(-Math.pow((f - 172) / 3, 2));
      fx.mblur = { dx: 12 * Math.sin(t * 40), dy: 10 };
      fx.halftone = 0.18 * (f < 181 ? 1 : 0); fx.bloom = 0.18;
    } else if (f < 188.5) {
      fx.mblur = { dx: -95 * (1 - sstep(fr(187), fr(188.4), t)), dy: 150 * (1 - sstep(fr(187), fr(188.4), t)) };
      fx.radial = { x: 360, y: 640, k: 0.1 * (1 - sstep(fr(186.5), fr(188.4), t)) };
      fx.rgb = [4, 0]; fx.radialCA = 0.3; fx.bloom = 0.2;
    } else {
      fx.mblur = { dx: 5, dy: -8 }; fx.rgb = [kfl(f, [[189, 4], [191, 1.5]]), 0];
      fx.bloom = 0.5;
    }
    fx.flash = kfl(f, [[190.8, 0], [192, 0.45], [193, 1], [196, 1]]);
    fx.t = t;
  },
};
