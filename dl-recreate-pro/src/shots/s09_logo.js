// 「虚环」定制几何机甲金属字形 + 新月虹彩/银铬轨道 + 流光高光扫过（S08末尾 + S09）
import { clamp, lerp, sstep, easeInOut } from '../core.js';
import { PAL } from '../cfg.js';

export const BX = 110, BY = 500, BW = 520, BH = 250;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const lerpC = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const hexRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
// palette helpers shared with s08 / s09 / s10 (all colours come from PAL)
export const rgbaHex = (h, a = 1) => css(hexRgb(h), a);
export const mixHex = (a, b, k) => '#' + lerpC(hexRgb(a), hexRgb(b), k).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
// near-black "ink" field used by S08 / S09 / S10 backgrounds (PAL.ink at ~34 % luminance)
export const INK_BLACK = mixHex(PAL.ink, '#000000', 0.66);
export const PEARL_WHITE = mixHex(PAL.pearl, '#FFFFFF', 0.55);
function stopsAt(stops, u) {
  if (u <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) if (u <= stops[i][0]) { const [u0, c0] = stops[i - 1], [u1, c1] = stops[i]; return lerpC(c0, c1, (u - u0) / (u1 - u0)); }
  return stops[stops.length - 1][1];
}

function paintGlyphs(c) {
  c.save();
  c.translate(-BX, -BY);
  c.fillStyle = '#FFFFFF';
  const sh = (x, y) => [x - 0.40 * (y - 636), y];
  const poly = (pts) => {
    c.beginPath();
    pts.forEach(([x, y], i) => { const [px, py] = sh(x, y); i ? c.lineTo(px, py) : c.moveTo(px, py); });
    c.closePath(); c.fill();
  };
  const bar = (x, y, w, h) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);

  // 「虚」 custom blade-cut geometric emblem
  bar(268, 594, 20, 12);
  bar(292, 596, 52, 9);
  poly([[212, 606], [356, 606], [356, 623], [336, 623], [340, 616], [212, 616]]);
  poly([[212, 606], [231, 606], [231, 656], [214, 673], [148, 674], [186, 661], [212, 652]]);
  bar(240, 623, 98, 9.5);
  bar(266, 616, 17, 25);
  bar(240, 636, 104, 9);
  bar(258, 646, 16, 20);
  bar(298, 646, 16, 20);
  poly([[236, 650], [250, 650], [254, 662], [240, 662]]);
  poly([[322, 650], [338, 650], [332, 662], [318, 662]]);
  poly([[228, 663], [354, 663], [364, 673], [222, 673]]);

  // 「环」 custom blade-cut geometric emblem
  bar(368, 603, 56, 11);
  bar(387, 608, 17, 52);
  bar(370, 631, 50, 10.5);
  poly([[364, 662], [426, 654], [426, 666], [364, 673]]);
  poly([[428, 600], [568, 600], [542, 611], [428, 611]]);
  poly([[468, 610], [492, 610], [448, 652], [426, 652]]);
  bar(474, 624, 19, 49);
  poly([[498, 628], [520, 628], [552, 668], [526, 668]]);

  c.globalCompositeOperation = 'destination-out';
  c.fillStyle = '#000';
  c.fillRect(150, 633.5, 420, 2.2);
  c.fillRect(350, 614.5, 220, 1.8);
  c.restore();
}

let K = null;
function build() {
  const M = mk(BW, BH), m = M.getContext('2d'); paintGlyphs(m);
  const tint = (fn) => { const c = mk(BW, BH), g = c.getContext('2d'); g.drawImage(M, 0, 0); g.globalCompositeOperation = 'source-in'; fn(g); g.fillRect(0, 0, BW, BH); return c; };
  const flat = (col) => tint((g) => { g.fillStyle = col; });
  // silver/pearl chrome with a plum-violet horizon band (dark parts lean purple, not grey)
  const chrome = tint((g) => {
    const gr = g.createLinearGradient(0, 596 - BY, 0, 676 - BY);
    gr.addColorStop(0, '#FFFFFF');
    gr.addColorStop(0.44, mixHex(PAL.pearl, '#FFFFFF', 0.7));
    gr.addColorStop(0.50, mixHex(PAL.silver, PAL.violet, 0.34));
    gr.addColorStop(0.68, mixHex(PAL.pearl, PAL.silver, 0.45));
    gr.addColorStop(1, mixHex(PAL.silver, PAL.violetDeep, 0.5));
    g.fillStyle = gr;
  });
  const E = mk(BW, BH), e = E.getContext('2d'); e.drawImage(M, 0, 0);
  e.globalCompositeOperation = 'destination-in';
  for (const [dx, dy] of [[1.5, 0], [-1.5, 0], [0, 1.3], [0, -1.3], [1.1, 1.1], [-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1]]) {
    const t = mk(BW, BH); t.getContext('2d').drawImage(M, dx, dy); e.drawImage(t, 0, 0);
  }
  const O = mk(BW, BH), o = O.getContext('2d'); o.drawImage(M, 0, 0); o.globalCompositeOperation = 'destination-out'; o.drawImage(E, 0, 0);
  const tintO = (col) => { const c = mk(BW, BH), g = c.getContext('2d'); g.drawImage(O, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, BW, BH); return c; };
  K = {
    // RGB-offset layers: magenta (right) / violet (left) / cyan (late edge light); `yellow` key kept for old callers -> violet
    M, chrome, white: flat(PEARL_WHITE), yellow: flat(PAL.violetBright), violet: flat(PAL.violetBright), magenta: flat(PAL.magenta), cyan: flat(PAL.cyan), deep: flat(PAL.magentaDeep),
    oMag: tintO(PAL.magenta), oWhite: tintO(PAL.pearl), oPurple: tintO(PAL.violetBright), oCyan: tintO(PAL.cyan),
    sweepTmp: mk(BW, BH),
  };
  const P = [[199, 603], [197, 580], [209, 563], [238, 551], [290, 546], [345, 552], [402, 567], [452, 589], [501, 611], [535, 639], [551, 666], [546, 689], [527, 704], [503, 711]];
  const smp = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    for (let k = 0; k < 10; k++) {
      const u = k / 10, u2 = u * u, u3 = u2 * u;
      const f = (a, b, c2, d) => 0.5 * ((2 * b) + (-a + c2) * u + (2 * a - 5 * b + 4 * c2 - d) * u2 + (-a + 3 * b - 3 * c2 + d) * u3);
      smp.push({ x: f(p0[0], p1[0], p2[0], p3[0]), y: f(p0[1], p1[1], p2[1], p3[1]) });
    }
  }
  smp.push({ x: P[P.length - 1][0], y: P[P.length - 1][1] });
  let L = 0; smp[0].l = 0;
  for (let i = 1; i < smp.length; i++) { L += Math.hypot(smp[i].x - smp[i - 1].x, smp[i].y - smp[i - 1].y); smp[i].l = L; }
  const WS = [[0, 0.6], [0.06, 3.5], [0.18, 7], [0.36, 10.5], [0.52, 12.5], [0.66, 19.5], [0.78, 27.5], [0.88, 30.5], [0.95, 22], [1, 4]];
  const wAt = (u) => { for (let i = 1; i < WS.length; i++) if (u <= WS[i][0]) { const a = WS[i - 1], b = WS[i]; const k = (u - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * (k * k * (3 - 2 * k)); } return WS[WS.length - 1][1]; };
  for (let i = 0; i < smp.length; i++) {
    const a = smp[Math.max(0, i - 1)], b = smp[Math.min(smp.length - 1, i + 1)];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    smp[i].u = smp[i].l / L; smp[i].nx = -dy / d; smp[i].ny = dx / d; smp[i].w = wAt(smp[i].u);
  }
  K.orb = smp;
  return K;
}
export const kit = () => K || build();

export function drawChromeSheen(ctx, prog) {
  if (prog <= 0 || prog >= 1) return;
  const k = kit(), g = k.sweepTmp.getContext('2d');
  g.globalCompositeOperation = 'copy'; g.drawImage(k.M, 0, 0);
  g.globalCompositeOperation = 'source-in';
  const sx = lerp(-60, BW + 60, prog);
  const gr = g.createLinearGradient(sx - 55, 0, sx + 55, 45);
  // sheen band: magentaHot leading edge, pearl core, cyan trailing edge light (kept subtle so the chrome stays silver)
  gr.addColorStop(0, rgbaHex(PAL.magentaHot, 0));
  gr.addColorStop(0.36, rgbaHex(PAL.magentaHot, 0.3));
  gr.addColorStop(0.5, rgbaHex(PAL.pearl, 0.85));
  gr.addColorStop(0.64, rgbaHex(PAL.cyan, 0.26));
  gr.addColorStop(1, rgbaHex(PAL.violetBright, 0));
  g.fillStyle = gr; g.fillRect(0, 0, BW, BH);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(k.sweepTmp, BX, BY); ctx.restore();
}

export function orbitAt(u) {
  const o = kit().orb; u = clamp(u);
  let i = 1; while (i < o.length - 1 && o[i].u < u) i++;
  const a = o[i - 1], b = o[i], k = (u - a.u) / ((b.u - a.u) || 1);
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) };
}
export function orbitUAtX(px) {
  const o = kit().orb;
  for (let i = 1; i < o.length; i++) if (o[i].u < 0.9 && o[i].x >= px) { const a = o[i - 1], b = o[i]; return lerp(a.u, b.u, (px - a.x) / ((b.x - a.x) || 1)); }
  return 0.9;
}

// orbit colour ramps along u (0 = upper-left tail, 1 = lower-right head):
//   RAINBOW  magenta -> hot pink/pearl -> violet -> violetBright -> cyan edge   (reveal stage)
//   LILAC    pearl-violet transition                                           (k ~ 0.25)
//   SILVER   chrome silver / pearl with plum-violet darks                       (k = 1, final)
const MX = (a, b, k) => hexRgb(mixHex(a, b, k));
const RAINBOW = [[0, hexRgb(PAL.magentaDeep)], [0.08, hexRgb(PAL.magenta)], [0.22, hexRgb(PAL.magentaHot)], [0.38, MX(PAL.magentaHot, PAL.pearl, 0.6)], [0.52, hexRgb(PAL.pearl)], [0.64, MX(PAL.pearl, PAL.violetBright, 0.55)], [0.78, hexRgb(PAL.violetBright)], [0.9, MX(PAL.violetBright, PAL.cyan, 0.7)], [1, MX(PAL.cyan, PAL.pearl, 0.2)]];
const LILAC = [[0, MX(PAL.violetBright, PAL.silver, 0.3)], [0.2, MX(PAL.magentaHot, PAL.pearl, 0.55)], [0.45, hexRgb(PAL.pearl)], [0.62, hexRgb(PAL.silver)], [0.82, MX(PAL.violetBright, PAL.silver, 0.45)], [1, MX(PAL.violet, PAL.silver, 0.4)]];
const SILVER = [[0, MX(PAL.silver, PAL.violetDeep, 0.55)], [0.18, hexRgb(PAL.silver)], [0.42, MX(PAL.pearl, '#FFFFFF', 0.6)], [0.62, hexRgb('#FFFFFF')], [0.8, hexRgb(PAL.silver)], [0.95, MX(PAL.silver, PAL.violetDeep, 0.5)], [1, MX(PAL.silver, PAL.violetDeep, 0.72)]];
export const orbitColor = (u, k) => k < 0.5 ? lerpC(stopsAt(RAINBOW, u), stopsAt(LILAC, u), k * 2) : lerpC(stopsAt(LILAC, u), stopsAt(SILVER, u), (k - 0.5) * 2);

export function drawOrbit(ctx, u0, u1, k, alpha = 1, taperHead = 0.07, wMul = 1) {
  if (u1 <= u0 || alpha <= 0) return;
  const o = kit().orb;
  const edge = (s, side, scale) => { const w = s.w * wMul * scale * Math.min(1, Math.max(0, (u1 - s.u) / taperHead + 0.0001)) * Math.min(1, (s.u - u0) / 0.02 + 0.2); return [s.x + s.nx * w * 0.5 * side, s.y + s.ny * w * 0.5 * side]; };
  const run = (fn) => { for (let i = 0; i < o.length - 1; i++) { const a = o[i], b = o[i + 1]; if (b.u < u0 || a.u > u1) continue; fn(a, b); } };
  ctx.save();
  ctx.globalAlpha = alpha; ctx.fillStyle = '#000'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.lineJoin = 'round';
  run((a, b) => { const p = edge(a, 1, 1.0), q = edge(b, 1, 1.0), r = edge(b, -1, 1.0), s = edge(a, -1, 1.0); const grow = 3.5; ctx.beginPath(); ctx.moveTo(p[0] + a.nx * grow, p[1] + a.ny * grow); ctx.lineTo(q[0] + b.nx * grow, q[1] + b.ny * grow); ctx.lineTo(r[0] - b.nx * grow, r[1] - b.ny * grow); ctx.lineTo(s[0] - a.nx * grow, s[1] - a.ny * grow); ctx.closePath(); ctx.fill(); ctx.stroke(); });
  run((a, b) => {
    const p = edge(a, 1, 1), q = edge(b, 1, 1), r = edge(b, -1, 1), s = edge(a, -1, 1);
    const col = css(orbitColor((a.u + b.u) * 0.5, k), alpha);
    ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.lineTo(r[0], r[1]); ctx.lineTo(s[0], s[1]); ctx.closePath(); ctx.fill(); ctx.stroke();
  });
  // cyan edge light along the inner (text-facing) rim of the lower-right half while the orbit still carries colour
  const rim = clamp(1 - k / 0.5) * alpha;
  if (rim > 0.03) {
    ctx.globalAlpha = rim * 0.7; ctx.strokeStyle = PAL.cyan; ctx.lineWidth = 1.3; ctx.beginPath(); let sr = false;
    run((a, b) => { if (b.u < 0.52) return; const p = edge(a, 1, 0.97), q = edge(b, 1, 0.97); if (!sr) { ctx.moveTo(p[0], p[1]); sr = true; } ctx.lineTo(q[0], q[1]); });
    ctx.stroke();
  }
  if (k > 0.3) {
    ctx.globalAlpha = alpha * clamp((k - 0.3) / 0.5) * 0.85; ctx.strokeStyle = PEARL_WHITE; ctx.lineWidth = 1.2; ctx.beginPath(); let st = false;
    run((a, b) => { const p = edge(a, -1, 0.72), q = edge(b, -1, 0.72); if (!st) { ctx.moveTo(p[0], p[1]); st = true; } ctx.lineTo(q[0], q[1]); });
    ctx.stroke();
  }
  ctx.restore();
}

export function star4(ctx, x, y, r, rot, fill, alpha = 1, kk = 0.14) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = alpha; ctx.fillStyle = fill;
  const k = r * kk; ctx.beginPath(); ctx.moveTo(0, -r); ctx.quadraticCurveTo(k, -k, r, 0); ctx.quadraticCurveTo(k, k, 0, r); ctx.quadraticCurveTo(-k, k, -r, 0); ctx.quadraticCurveTo(-k, -k, 0, -r); ctx.closePath(); ctx.fill(); ctx.restore();
}
export function drawLogoStar(ctx, k, alpha) {
  if (alpha <= 0) return;
  const cx = 485, cy = 707, r = 23 * (0.5 + 0.5 * k);
  ctx.save(); ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 2.1); g.addColorStop(0, rgbaHex(PAL.violetBright, 0.30)); g.addColorStop(1, rgbaHex(PAL.violetBright, 0));
  ctx.fillStyle = g; ctx.fillRect(cx - r * 2.2, cy - r * 2.2, r * 4.4, r * 4.4);
  const sg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r); sg.addColorStop(0, '#FFFFFF'); sg.addColorStop(0.48, mixHex(PAL.silver, PAL.violet, 0.3)); sg.addColorStop(1, mixHex(PAL.violetDeep, PAL.plum, 0.5));
  star4(ctx, cx, cy, r, 0.16, sg, 1, 0.07);
  star4(ctx, cx, cy, r * 0.45, 0.16 + Math.PI / 4, '#FFFFFF', 0.6, 0.14);
  ctx.fillStyle = rgbaHex(PAL.silver, 0.72); ctx.beginPath(); ctx.moveTo(cx - r * 0.2, cy + r * 0.15); ctx.lineTo(cx - r * 1.28, cy + r * 1.15); ctx.lineTo(cx + r * 0.1, cy + r * 0.3); ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawCapsule(ctx, alpha, textAlpha = 1, frag = null) {
  if (alpha <= 0 && textAlpha <= 0) return;
  const x = 228, y = 690, w = 230, h = 25, r = 12.5;
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2); ctx.lineTo(x + r, y + h); ctx.arc(x + r, y + r, r, Math.PI / 2, -Math.PI / 2); ctx.closePath();
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, mixHex(PAL.plum, PAL.obsidian, 0.35)); g.addColorStop(1, mixHex(PAL.ink, '#000000', 0.35)); ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 1.2; ctx.strokeStyle = rgbaHex(mixHex(PAL.silver, PAL.violetBright, 0.35), 0.85); ctx.stroke();
  ctx.restore(); ctx.save();
  if (frag) { ctx.beginPath(); for (const [a, b] of frag) ctx.rect(a, y - 2, b - a, h + 4); ctx.clip(); }
  ctx.globalAlpha = textAlpha;
  ctx.font = 'italic 700 13px Arial, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const str = 'VIRTUAL CIRCLE'; if ('letterSpacing' in ctx) ctx.letterSpacing = '2.7px';
  const tw = ctx.measureText(str).width, want = 176, s = want / tw;
  ctx.translate(343 - want / 2, y + h / 2 + 0.5); ctx.transform(1, 0, -0.22, 1, 0, 0); ctx.scale(s, 1);
  ctx.fillStyle = mixHex(PAL.silver, PAL.violetBright, 0.38); ctx.fillText(str, 0, 0);
  ctx.restore();
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}

const WAVE_KF = [
  [10.167, 709, 270, 400, 641, 568, 606, 611, 100, 606],
  [10.267, 694, 294, 400, 641, 512, 609, 577, 162, 609],
  [10.333, 679, 312, 388, 641, 469, 544, 594, 175, 575],
  [10.5, 671, 319, 450, 640, 520, 550, 602, 162, 570],
  [10.7, 671, 319, 450, 640, 520, 550, 602, 162, 570],
];
function waveParams(t) {
  if (t <= WAVE_KF[0][0]) return WAVE_KF[0].slice(1);
  for (let i = 1; i < WAVE_KF.length; i++) if (t <= WAVE_KF[i][0]) { const a = WAVE_KF[i - 1], b = WAVE_KF[i], k = easeInOut((t - a[0]) / (b[0] - a[0])); return a.slice(1).map((v, j) => lerp(v, b[j + 1], k)); }
  return WAVE_KF[WAVE_KF.length - 1].slice(1);
}
const WAVE_GROW = [[10.05, 330], [10.0667, 400], [10.1, 506], [10.1333, 575], [10.1667, 640]];
function waveHead(t) { const k = WAVE_GROW; if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t <= k[i][0]) return lerp(k[i - 1][1], k[i][1], (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])); return 9999; }
export function drawWave(ctx, t, alphaMul = 1) {
  const a = clamp((t - 10.05) / 0.12) * (1 - sstep(10.56, 10.66, t)) * alphaMul;
  if (a <= 0.005) return;
  const [ya, x1, x2, yb, x3, x4, yc, xs, xe0] = waveParams(t);
  const xe = Math.min(xe0, waveHead(t));
  if (xe <= xs + 4) return;
  const pts = [];
  for (let x = xs; x <= xe; x += 3) pts.push([x, ya + (yb - ya) * sstep(x1, x2, x) + (yc - yb) * sstep(x3, x4, x)]);
  const path = () => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); };
  const fr = (v) => clamp((v - xs) / (xe - xs));
  const gr = (lo, mid, hi) => { const g = ctx.createLinearGradient(xs, 0, xe, 0); g.addColorStop(0, lo); g.addColorStop(0.14, mid); g.addColorStop(Math.min(0.6, fr(x1 + 40)), mid); g.addColorStop(Math.min(0.8, fr((x2 + x3) / 2)), hi); g.addColorStop(0.92, mid); g.addColorStop(1, lo); return g; };
  const gl = 1 - sstep(10.30, 10.46, t);
  const thick = sstep(10.5, 10.58, t);
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = a * gl;
  // glow = magenta halo + violet mid layer; core = pearl-white with a magenta-hot fade at the ends
  ctx.shadowColor = rgbaHex(PAL.magenta, 0.9); ctx.shadowBlur = 14; ctx.strokeStyle = gr(rgbaHex(PAL.magenta, 0), rgbaHex(PAL.magenta, 0.12), rgbaHex(PAL.magentaHot, 0.30)); ctx.lineWidth = 7; path(); ctx.stroke();
  ctx.shadowBlur = 5; ctx.shadowColor = rgbaHex(PAL.violetBright, 0.75); ctx.strokeStyle = gr(rgbaHex(PAL.violetBright, 0), rgbaHex(PAL.violetBright, 0.12), rgbaHex(PAL.pearl, 0.36)); ctx.lineWidth = 3.5; path(); ctx.stroke();
  ctx.shadowBlur = 0; ctx.globalAlpha = a; ctx.strokeStyle = gr(rgbaHex(PAL.magentaHot, 0), rgbaHex(PAL.silver, 0.58), PEARL_WHITE); ctx.lineWidth = 1.6 + 6 * thick; path(); ctx.stroke();
  ctx.restore();
}
