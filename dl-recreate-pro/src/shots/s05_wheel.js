// "Unstable generator" anime cel-shaded flywheel: shared by S05 (close-up) and S07 (floating behind shoulder).
// Upgraded with Sakuga sweeping crescent plasma-saw waves, double-disc depth & crisp cel-mecha shading.
import { TAU, rad, vnoise, clamp } from '../core.js';
import * as D from '../draw.js';

const OL = '#2B2675';
const LB = '#7677C4', LL = '#A8ABEA', LD = '#5D57A3';
const YEL = '#F3FF96', FY = '#FDFF8F', FC = '#7AFEF4';
const BRASS = '#CE9E4A';
const CS = 1024, CR = 470;
const GS = 560, GR = 250;
const PW = 520, PH = 270;

const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const fract = (x) => x - Math.floor(x);
let faceC = null, gearC = null, plateC = null;

function circ(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); }

function buildFace() {
  const c = mk(CS, CS), g = c.getContext('2d'), R = CR;
  g.translate(CS / 2, CS / 2); g.lineJoin = 'round'; g.lineCap = 'round';
  // Outer bevel rim with precision mecha teeth
  g.beginPath();
  const NT = 56;
  for (let i = 0; i < NT; i++) {
    const a0 = (i / NT) * TAU, a1 = ((i + 0.5) / NT) * TAU, a2 = ((i + 1) / NT) * TAU, ro = R, ri = R * 0.962;
    for (const [a, rr] of [[a0, ri], [a0 + 0.012, ro], [a1 - 0.012, ro], [a1, ri], [a2, ri]]) g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  g.closePath(); g.fillStyle = LB; g.fill(); g.strokeStyle = OL; g.lineWidth = 6.5; g.stroke();
  circ(g, 0, 0, R * 0.925); g.strokeStyle = LD; g.lineWidth = 5.5; g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.88)'; g.lineWidth = 4.5;
  for (const [rr, a0, a1] of [[0.9, 3.4, 4.65], [0.86, 0.2, 1.15], [0.88, 1.9, 2.55], [0.84, 4.9, 5.65]]) { g.beginPath(); g.arc(0, 0, R * rr, a0, a1); g.stroke(); }

  // Iconic 12-point star armor plate with bright neon-yellow cel outline (matches Ref Frame #125)
  g.beginPath();
  const NS = 12;
  for (let i = 0; i < NS; i++) {
    const a = (i / NS) * TAU;
    g.lineTo(Math.cos(a) * R * 0.635, Math.sin(a) * R * 0.635);
    g.lineTo(Math.cos(a + TAU / NS * 0.5) * R * 0.805, Math.sin(a + TAU / NS * 0.5) * R * 0.805);
  }
  g.closePath(); g.fillStyle = '#8284D0'; g.fill(); g.strokeStyle = OL; g.lineWidth = 10; g.stroke(); g.strokeStyle = YEL; g.lineWidth = 5.2; g.stroke();

  circ(g, 0, 0, R * 0.57); g.fillStyle = '#5F5AAE'; g.fill(); g.strokeStyle = OL; g.lineWidth = 6; g.stroke();
  // Segmented mecha armor vents in the inner ring
  const NSP = 10;
  for (let i = 0; i < NSP; i++) {
    const a = (i / NSP) * TAU, ca = Math.cos(a), sa = Math.sin(a), nx = -sa, ny = ca;
    const r0 = R * 0.23, r1 = R * 0.6, w0 = R * 0.075, w1 = R * 0.05;
    g.beginPath();
    g.moveTo(ca * r0 + nx * w0, sa * r0 + ny * w0); g.lineTo(ca * r1 + nx * w1, sa * r1 + ny * w1);
    g.lineTo(ca * r1 - nx * w1, sa * r1 - ny * w1); g.lineTo(ca * r0 - nx * w0, sa * r0 - ny * w0); g.closePath();
    g.fillStyle = LB; g.fill(); g.strokeStyle = OL; g.lineWidth = 7; g.stroke(); g.strokeStyle = YEL; g.lineWidth = 3.2; g.stroke();
    g.beginPath();
    g.moveTo(ca * r0 - nx * w0 * 0.15, sa * r0 - ny * w0 * 0.15); g.lineTo(ca * r1 - nx * w1 * 0.15, sa * r1 - ny * w1 * 0.15);
    g.lineTo(ca * r1 - nx * w1 * 0.8, sa * r1 - ny * w1 * 0.8); g.lineTo(ca * r0 - nx * w0 * 0.8, sa * r0 - ny * w0 * 0.8); g.closePath();
    g.fillStyle = LD; g.fill();
    g.beginPath(); g.moveTo(ca * r0 + nx * w0 * 0.6, sa * r0 + ny * w0 * 0.6); g.lineTo(ca * r1 + nx * w1 * 0.6, sa * r1 + ny * w1 * 0.6);
    g.strokeStyle = LL; g.lineWidth = 4; g.stroke();
  }

  // Central reactor core hub
  g.save(); g.scale(0.84, 0.84);
  circ(g, 0, 0, R * 0.31); g.fillStyle = '#706DC0'; g.fill(); g.strokeStyle = OL; g.lineWidth = 7.5; g.stroke();
  circ(g, 0, 0, R * 0.27); g.fillStyle = BRASS; g.fill(); g.strokeStyle = OL; g.lineWidth = 4.5; g.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2; circ(g, Math.cos(a) * R * 0.29, Math.sin(a) * R * 0.29, R * 0.017);
    g.fillStyle = '#F5D68E'; g.fill(); g.strokeStyle = OL; g.lineWidth = 2; g.stroke();
  }
  circ(g, 0, 0, R * 0.195); g.fillStyle = '#25102B'; g.fill();
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.195);
  gr.addColorStop(0, 'rgba(255,185,95,0.95)'); gr.addColorStop(0.55, 'rgba(215,105,60,0.62)'); gr.addColorStop(1, 'rgba(60,15,35,0)');
  g.fillStyle = gr; g.fill();
  g.strokeStyle = '#F29F60'; g.lineWidth = 3.4;
  for (let i = 0; i < 8; i++) {
    const yy = -R * 0.12 + i * R * 0.033; g.beginPath(); g.ellipse(0, yy, R * 0.115, R * 0.028, 0, 0, TAU); g.stroke();
  }
  circ(g, 0, 0, R * 0.195); g.strokeStyle = OL; g.lineWidth = 5; g.stroke();
  g.restore();

  // Glowing warning stencil "HV 300°C // OVERLOAD" on the lower bevel (matches Ref Frame #125 orange-gold markings)
  const tc = mk(460, 130), tg = tc.getContext('2d');
  tg.font = `900 84px ${D.COND_FAMILY}`; tg.textAlign = 'center'; tg.textBaseline = 'middle';
  tg.save(); tg.translate(230, 66); tg.scale(1.06, 1);
  tg.strokeStyle = '#FF3B7F'; tg.lineWidth = 8; tg.strokeText('HV 300°C', 0, 0);
  tg.fillStyle = '#FFB838'; tg.fillText('HV 300°C', 0, 0); tg.restore();
  tg.globalCompositeOperation = 'destination-out'; tg.fillStyle = '#000'; tg.fillRect(0, 64, 460, 4);
  const sa = rad(104), sr = R * 0.865;
  g.save(); g.translate(Math.cos(sa) * sr, Math.sin(sa) * sr); g.rotate(sa - Math.PI / 2);
  g.globalAlpha = 0.96; g.drawImage(tc, -135, -66, 270, 132); g.restore();
  return c;
}

function buildGear() {
  const s = mk(GS, GS), g = s.getContext('2d'), R = GR;
  g.translate(GS / 2, GS / 2); g.lineJoin = 'round';
  g.beginPath();
  const N = 18;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU, d = TAU / N;
    for (const [f, rr] of [[0, 0.86], [0.12, 1], [0.42, 1], [0.54, 0.86]]) g.lineTo(Math.cos(a + d * f) * R * rr, Math.sin(a + d * f) * R * rr);
  }
  g.closePath(); g.fillStyle = '#9294E2'; g.fill(); g.strokeStyle = '#5550AA'; g.lineWidth = 6.5; g.stroke();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU; g.beginPath(); g.arc(0, 0, R * 0.6, a, a + 0.85); g.strokeStyle = '#6561B6'; g.lineWidth = R * 0.15; g.lineCap = 'round'; g.stroke();
  }
  circ(g, 0, 0, R * 0.34); g.fillStyle = '#ABAEEB'; g.fill(); g.strokeStyle = '#4B479C'; g.lineWidth = 5; g.stroke();
  circ(g, 0, 0, R * 0.15); g.fillStyle = '#383476'; g.fill();
  const c = mk(GS, GS), b = c.getContext('2d'); b.filter = 'blur(3.5px)'; b.drawImage(s, 0, 0); b.filter = 'none';
  return c;
}

const DIAL = [{ x: 140, lab: ['16', '32', '64', 'HD'], name: 'BIT', red: [0.78, 1] }, { x: 380, lab: ['0', '100', '200', '300'], name: 'TEMP °C', red: [0.72, 1] }];
const A0 = rad(150), A1 = rad(390);
function buildPlate() {
  const c = mk(PW, PH), g = c.getContext('2d');
  g.lineJoin = 'round';
  const rr = (x, y, w, h, k) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, k) : g.rect(x, y, w, h); };
  rr(8, 18, PW - 16, PH - 30, 24); g.fillStyle = '#5F5CB2'; g.fill(); g.strokeStyle = OL; g.lineWidth = 8; g.stroke();
  rr(18, 28, PW - 36, PH - 50, 18); g.fillStyle = BRASS; g.fill(); g.strokeStyle = OL; g.lineWidth = 5; g.stroke();
  for (const d of DIAL) {
    const cx = d.x, cy = 132, R = 88;
    circ(g, cx, cy, R + 9); g.fillStyle = '#4A3668'; g.fill(); g.strokeStyle = OL; g.lineWidth = 5.5; g.stroke();
    circ(g, cx, cy, R); g.fillStyle = '#FAF2DA'; g.fill();
    g.beginPath(); g.arc(cx, cy, R * 0.82, A0 + (A1 - A0) * d.red[0], A0 + (A1 - A0) * d.red[1]); g.strokeStyle = '#EB2840'; g.lineWidth = R * 0.2; g.stroke();
    g.strokeStyle = '#2B2340'; g.lineCap = 'butt';
    for (let i = 0; i <= 12; i++) {
      const a = A0 + (A1 - A0) * (i / 12), l = i % 4 === 0 ? 0.26 : 0.14; g.lineWidth = i % 4 === 0 ? 5 : 3;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * R * 0.94, cy + Math.sin(a) * R * 0.94); g.lineTo(cx + Math.cos(a) * R * (0.94 - l), cy + Math.sin(a) * R * (0.94 - l)); g.stroke();
    }
    g.fillStyle = '#2B2340'; g.font = `bold 23px ${D.COND_FAMILY}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    d.lab.forEach((s, i) => { const a = A0 + (A1 - A0) * (i / 3); g.fillText(s, cx + Math.cos(a) * R * 0.52, cy + Math.sin(a) * R * 0.52); });
    g.font = `bold 21px ${D.COND_FAMILY}`; g.fillText(d.name, cx, cy + R * 0.62);
  }
  return c;
}

const RING = { cx: 0, cy: 0.08, rx: 1.13, ry: 1.52, kin: 0.74, k: 1 };
const RING2 = { cx: -0.09, cy: 1.58, rx: 0.90, ry: 0.92, kin: 0.82, k: 0.68 };
function ringPt(cx, cy, rx, ry, th, k) { return [cx + Math.cos(th) * rx * k, cy + Math.sin(th) * ry * k]; }

// Sweeping Sakuga crescent plasma-saw ring (matches Ref Frame #125's hooked yellow+cyan flame-saw waves)
function drawRing(ctx, r, q, rot, t, arc, front, ring = RING) {
  const GA = ctx.globalAlpha;
  const cx = ring.cx * r, cy = ring.cy * q * r, rx = ring.rx * r, ry = ring.ry * q * r, kin = ring.kin;
  arc *= ring.k;
  ctx.save();
  ctx.beginPath(); if (front) ctx.rect(-3.2 * r, cy, 6.4 * r, 4.2 * r); else ctx.rect(-3.2 * r, -4.2 * r, 6.4 * r, 4.2 * r + cy); ctx.clip();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const spin = -rot * 0.75 - t * 1.15;
  const NHOOK = 14, SUB = 7;

  for (let h = 0; h < NHOOK; h++) {
    const flk = 0.72 + 0.28 * vnoise(t * 6.5 + h * 2.1, 21);
    const a = clamp(flk * Math.min(1, arc * 1.55));
    if (a <= 0.02) continue;
    const thBase = (h / NHOOK) * TAU + spin;
    const span = (TAU / NHOOK) * 1.18;
    const outer = [], inner = [];
    for (let j = 0; j <= SUB; j++) {
      const u = j / SUB;
      const th = thBase + u * span;
      // Swept shark-fin / saw-hook profile: rises smoothly to a swept tip at u=0.78 then drops sharply
      const hook = u < 0.82 ? Math.pow(u / 0.82, 0.72) : Math.pow(1 - (u - 0.82) / 0.18, 0.55) * 0.35;
      const amp = (0.14 + 0.12 * (0.5 + 0.5 * vnoise(t * 8 + h * 3.7, 22))) * (0.45 + 0.55 * arc);
      outer.push(ringPt(cx, cy, rx, ry, th, 0.96 + hook * amp));
      inner.push(ringPt(cx, cy, rx, ry, th, kin + 0.025 * Math.sin(u * Math.PI)));
    }
    ctx.globalAlpha = GA * a;
    // Cyan outer plasma aura
    ctx.beginPath(); outer.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    for (let j = inner.length - 1; j >= 0; j--) ctx.lineTo(inner[j][0], inner[j][1]);
    ctx.closePath();
    ctx.strokeStyle = FC; ctx.lineWidth = r * 0.028; ctx.stroke();
    ctx.fillStyle = FY; ctx.fill();

    // Inner bright white hot core ribbon
    ctx.beginPath();
    for (let j = 0; j <= SUB; j++) {
      const u = j / SUB, th = thBase + u * span * 0.92;
      const [px, py] = ringPt(cx, cy, rx, ry, th, kin + 0.065);
      j ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = r * 0.052; ctx.stroke();
  }

  ctx.globalAlpha = GA;
  const bolt = (pts, w) => {
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = FC; ctx.lineWidth = w * 2.5; ctx.stroke();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = w; ctx.stroke();
  };
  for (let m = 0; m < 10; m++) {
    const vis = vnoise(t * 11 + m * 3.1, 31) * 1.55 + 0.25 - (1 - arc);
    if (vis <= 0) continue;
    ctx.globalAlpha = GA * clamp(vis * 1.45);
    const th = (m / 10) * TAU - spin + 0.25 * vnoise(t * 3 + m, 32), pts = [];
    for (let j = 0; j <= 6; j++) pts.push(ringPt(cx, cy, rx, ry, th + 0.05 * vnoise(t * 28 + m * 7 + j * 1.9, 33), kin - 0.02 + j * 0.06));
    bolt(pts, r * 0.009);
  }
  const NSP = Math.round(12 + 14 * arc);
  for (let s = 0; s < NSP; s++) {
    const ph = fract(t * (1.6 + 0.4 * ((s * 7) % 5) / 5) + s * 0.618);
    const th = s * 2.39996 - spin * 0.5 + 0.35 * vnoise(t * 0.8 + s * 1.7, 37);
    const k0 = 1.08 + ph * 0.32, k1 = k0 + 0.06 + 0.04 * (1 - ph);
    const [x0, y0] = ringPt(cx, cy, rx, ry, th, k0), [x1, y1] = ringPt(cx, cy, rx, ry, th + 0.035, k1);
    ctx.globalAlpha = GA * clamp((1 - ph) * 1.35) * Math.min(1, arc * 1.5);
    ctx.strokeStyle = s % 3 === 0 ? FC : s % 3 === 1 ? FY : '#FFFFFF'; ctx.lineWidth = r * (0.013 + 0.008 * (1 - ph));
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  ctx.restore();
}

export function drawFlywheel(ctx, { x, y, r, rot = 0, tiltY = 0.4, rollDeg = -18, t = 0, arc = 1, alpha = 1 }) {
  if (!faceC) { faceC = buildFace(); gearC = buildGear(); plateC = buildPlate(); }
  const q = 1 - tiltY;
  ctx.save(); ctx.globalAlpha *= alpha; const GA = ctx.globalAlpha; ctx.translate(x, y); ctx.rotate(rad(rollDeg));
  ctx.lineJoin = 'round';
  if (arc > 0) { drawRing(ctx, r, q, rot, t, arc, false, RING2); drawRing(ctx, r, q, rot, t, arc, true, RING2); drawRing(ctx, r, q, rot, t, arc, false); }

  ctx.save(); ctx.translate(-0.09 * r, 1.58 * q * r); ctx.scale(1, q); ctx.rotate(-rot * 0.7 + 0.2);
  const gs = (0.78 * r) / GR; ctx.globalAlpha = GA * 0.92; ctx.drawImage(gearC, -GS / 2 * gs, -GS / 2 * gs, GS * gs, GS * gs); ctx.restore();

  ctx.beginPath(); ctx.ellipse(0, 0.08 * r, r * 0.998, q * r, 0, 0, TAU); ctx.fillStyle = '#484296'; ctx.fill();
  ctx.strokeStyle = OL; ctx.lineWidth = r * 0.014; ctx.stroke();

  ctx.save(); ctx.scale(1, q); ctx.rotate(rot);
  const fs = r / CR; ctx.drawImage(faceC, -CS / 2 * fs, -CS / 2 * fs, CS * fs, CS * fs); ctx.restore();

  ctx.save(); ctx.scale(1, q);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip();
  ctx.beginPath(); ctx.arc(0, 0, r * 1.02, 0, TAU); ctx.arc(-0.1 * r, -0.17 * r, r * 1.0, 0, TAU, true);
  ctx.fillStyle = 'rgba(46,38,136,0.24)'; ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, r * 1.02, 0, TAU); ctx.arc(0.07 * r, 0.1 * r, r * 0.99, 0, TAU, true);
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(0, 0, r * 1.005, q * r * 1.005, 0, 0, TAU); ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = r * 0.022; ctx.stroke();

  ctx.save(); ctx.scale(1, q);
  const fl = 0.58 + 0.45 * vnoise(t * 9, 41) * vnoise(t * 3.3, 42) + 0.22 * vnoise(t * 23, 43);
  ctx.globalCompositeOperation = 'lighter';
  const gl = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.21);
  gl.addColorStop(0, `rgba(255,165,88,${0.62 * clamp(fl)})`); gl.addColorStop(1, 'rgba(192,104,58,0)');
  ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, 0, r * 0.21, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.135, rad(200), rad(260)); ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = r * 0.022; ctx.stroke();
  ctx.restore();

  // Foreshortened cel-mecha gauge pod
  ctx.save(); ctx.translate(-0.1 * r, -0.58 * q * r);
  ctx.beginPath(); ctx.moveTo(0.1 * r, 0.40 * q * r); ctx.lineTo(0.02 * r, 0.04 * r); ctx.strokeStyle = OL; ctx.lineWidth = r * 0.048; ctx.stroke();
  ctx.strokeStyle = '#7E7AD0'; ctx.lineWidth = r * 0.028; ctx.stroke();
  const pq = 0.48 + 0.48 * q, ps = (0.33 * r) / PW;
  ctx.scale(ps, ps * pq); ctx.translate(-PW / 2, -PH / 2);
  ctx.drawImage(plateC, 0, 0);
  const lev = [0.87 + 0.05 * vnoise(t * 6, 51) + 0.04 * vnoise(t * 17, 52), 0.82 + 0.09 * vnoise(t * 4.5, 53) + 0.05 * vnoise(t * 21, 54)];
  DIAL.forEach((d, i) => {
    const a = A0 + (A1 - A0) * clamp(lev[i], 0, 1.02), cx = d.x, cy = 132;
    ctx.beginPath(); ctx.moveTo(cx - Math.cos(a) * 16, cy - Math.sin(a) * 16); ctx.lineTo(cx + Math.cos(a) * 78, cy + Math.sin(a) * 78);
    ctx.strokeStyle = OL; ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.stroke(); ctx.strokeStyle = '#EB2840'; ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 11, 0, TAU); ctx.fillStyle = '#2B2340'; ctx.fill();
  });
  ctx.restore();

  // Warning beacon
  ctx.save(); ctx.translate(0.08 * r, -q * r - 0.02 * r);
  const L = r * 0.08, ph = t * 7.8, face = Math.sin(ph);
  ctx.fillStyle = '#3A3470'; ctx.strokeStyle = OL; ctx.lineWidth = r * 0.008;
  ctx.beginPath(); ctx.rect(-L * 1.1, -L * 0.15, L * 2.2, L * 0.45); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-L * 0.85, -L * 0.15); ctx.lineTo(-L * 0.85, -L * 0.9); ctx.arc(0, -L * 0.9, L * 0.85, Math.PI, 0); ctx.lineTo(L * 0.85, -L * 0.15); ctx.closePath();
  ctx.fillStyle = '#FFB347'; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(Math.cos(ph) * L * 0.45, -L * 0.85, L * 0.3 * (0.35 + 0.65 * Math.abs(face)), L * 0.55, 0, 0, TAU);
  ctx.fillStyle = `rgba(255,250,210,${0.55 + 0.45 * Math.max(0, face)})`; ctx.fill();
  ctx.globalCompositeOperation = 'lighter';
  const bx = Math.cos(ph), bl = r * 0.92 * (0.3 + 0.7 * Math.max(0, face));
  if (face > -0.2) {
    ctx.beginPath(); ctx.moveTo(0, -L * 0.85); ctx.lineTo(bx * bl, -L * 0.85 - bl * 0.18); ctx.lineTo(bx * bl, -L * 0.85 + bl * 0.18); ctx.closePath();
    const bg = ctx.createLinearGradient(0, 0, bx * bl, 0); bg.addColorStop(0, `rgba(255,185,78,${0.58 * clamp(face + 0.2)})`); bg.addColorStop(1, 'rgba(255,185,78,0)');
    ctx.fillStyle = bg; ctx.fill();
  }
  ctx.restore();

  if (arc > 0) drawRing(ctx, r, q, rot, t, arc, true);
  ctx.restore();
}
