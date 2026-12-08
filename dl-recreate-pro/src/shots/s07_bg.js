// S07 background & VFX layer (pure functions of t):
// - faint lowercase ghost type + ultra-faint grid handled by s07.js
// - "unstable generator" palette (PAL in cfg.js): obsidian / violet / neon magenta / silver-pearl, cyan only as accents
// - pearl ice-water wave body behind the hero (violet shadow pockets) + pearl/magenta backing haze for contrast
// - 6.65-7.35 s big pearl top splash crest
// - mechanical-wing BLADE CLUSTER (replaces the shark): serrated feather-blades, flat cel magentaHot/magenta/violet,
//   thick obsidian outline + thin silver line, pearl sawteeth, horizontal stripes + halftone rim; folds open 6.5-7.2,
//   flaps on every 89-BPM beat, one white/cyan light pulse sweeps along the outlines
// - half-cropped silver/violet generator wheel top-right with magenta arcs
// - foreground ice shards violetDeep -> violetBright -> magenta + thin cyan rims + pearl splashes, lower-left -> upper-right
import { seg, sstep, easeOut, lerp, clamp, vnoise, hash1, TAU, rad, W, H } from '../core.js';
import * as D from '../draw.js';
import { PAL } from '../cfg.js';

export const CY = PAL.cyan, MAG = PAL.magenta, SIL = PAL.silver;
export const BEAT = 0.6742, BEAT0 = 6.85;
export const beatPhase = (t) => { const b = (t - BEAT0) / BEAT; return b - Math.floor(b); };
const easeOutBack = (u, k = 1.4) => { u = clamp(u); const v = u - 1; return 1 + (k + 1) * v * v * v + k * v * v; };

function drawStar4(ctx, x, y, r, rot, col, alpha = 1) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot);
  ctx.globalAlpha *= alpha; ctx.fillStyle = col;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU, rr = i % 2 === 0 ? r : r * 0.2;
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

// ---------- cached patterns ----------
let PAT = null;
function patterns(ctx) {
  if (PAT) return PAT;
  const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; };
  const stripeY = mk(4, 7, (g) => { g.fillStyle = 'rgba(184,24,126,0.45)'; g.fillRect(0, 0, 4, 2.2); });
  const stripeW = mk(4, 7, (g) => { g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(0, 0, 4, 2.2); });
  const dotC = mk(7, 7, (g) => { g.fillStyle = 'rgba(60,43,143,0.85)'; g.beginPath(); g.arc(3.5, 3.5, 1.8, 0, TAU); g.fill(); });
  const dotL = mk(9, 9, (g) => { g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(4.5, 4.5, 1.6, 0, TAU); g.fill(); });
  PAT = {
    stripeY: ctx.createPattern(stripeY, 'repeat'), stripeW: ctx.createPattern(stripeW, 'repeat'),
    dotC: ctx.createPattern(dotC, 'repeat'), dotL: ctx.createPattern(dotL, 'repeat'),
  };
  return PAT;
}

// ---------- ghost type ----------
export function ghostType(ctx, t, CFG) {
  const a = sstep(6.55, 6.8, t);
  if (a <= 0) return;
  const dx = -(t - 6.6) * 6;
  ctx.save();
  ctx.globalAlpha = a;
  D.condText(ctx, CFG.ghost.toLowerCase(), 18 + dx, 168, {
    size: 236, sx: 0.5, fill: 'rgba(141,107,255,0.25)', stroke: 'rgba(141,107,255,0.3)', lw: 2, ls: 6,
  });
  ctx.restore();
}

// ---------- subtle beat rings (pro garnish, kept quiet) ----------
export function beatShockwave(ctx, t) {
  const intro = sstep(6.6, 7.1, t) * (1 - sstep(9.5, 9.58, t));
  if (intro <= 0) return;
  ctx.save();
  ctx.translate(358, 512);
  ctx.globalAlpha = intro * 0.55;
  ctx.save();
  ctx.rotate(t * 0.14);
  ctx.strokeStyle = 'rgba(215,204,223,0.4)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(0, 0, 336, 0, TAU);
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * TAU, r0 = i % 9 === 0 ? 320 : (i % 3 === 0 ? 326 : 330);
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * 336, Math.sin(a) * 336);
  }
  ctx.stroke();
  ctx.restore();
  if (t >= BEAT0) {
    const ph = beatPhase(t), a = Math.pow(1 - ph, 2.2) * 0.6;
    if (a > 0.01) {
      const R = lerp(150, 560, easeOut(ph, 2.2));
      ctx.strokeStyle = `rgba(255,56,176,${a})`; ctx.lineWidth = 4.5 * (1 - ph) + 1;
      ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${a * 0.8})`; ctx.lineWidth = 1.6; ctx.setLineDash([36, 28]);
      ctx.beginPath(); ctx.arc(0, 0, R * 0.95, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  ctx.restore();
}

// ---------- splash polygon helper ----------
// jagged foam blob: ellipse (rx, ry) with alternating spikes; deterministic by seed
function splashPath(ctx, cx, cy, rx, ry, seed, spike = 0.35, n = 28, rot = 0, wob = 0) {
  const c = Math.cos(rot), s = Math.sin(rot);
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * TAU;
    const h = hash1(seed * 131 + i * 17);
    const k = i % 2 === 0 ? 1 + spike * (0.35 + 0.9 * h * h) + wob * vnoise(i * 0.7 + seed, 9) : 0.86 + 0.08 * h;
    const px = Math.cos(a) * rx * k, py = Math.sin(a) * ry * k;
    const X = cx + px * c - py * s, Y = cy + px * s + py * c;
    if (i === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
  }
  ctx.closePath();
}

// ---------- wave body behind the hero ----------
export function wave(ctx, t) {
  const w = (k, sd) => vnoise(t * 0.9 + k * 3.1, sd) * 6;
  ctx.save();
  // left/middle white ice-water mass
  ctx.fillStyle = PAL.pearl;
  ctx.beginPath();
  ctx.moveTo(-20, 548 + w(1, 1));
  ctx.bezierCurveTo(140, 520, 300, 560, 470, 600 + w(2, 1));
  ctx.lineTo(470, 1120); ctx.lineTo(-20, 1140); ctx.closePath(); ctx.fill();
  // lavender shadow pockets along the white mass
  ctx.fillStyle = 'rgba(94,62,196,0.42)';
  for (let i = 0; i < 6; i++) {
    const x = 40 + i * 78 + 10 * w(i, 2), y = 600 + 38 * hash1(i * 7 + 3) + i * 10;
    splashPath(ctx, x, y, 44 + 22 * hash1(i * 5), 12 + 6 * hash1(i * 9), 40 + i, 0.5, 9, rad(-12));
    ctx.fill();
  }

  // violet wave body (right, behind the hero) rising lower-left -> upper-right
  const g = ctx.createLinearGradient(720, 430, 420, 1120);
  g.addColorStop(0, PAL.violetDeep); g.addColorStop(0.4, PAL.violet); g.addColorStop(0.75, PAL.violetBright); g.addColorStop(1, '#C9BCF2');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(250, 1080);
  ctx.bezierCurveTo(340, 900, 430, 720 + w(3, 3), 560, 600);
  ctx.bezierCurveTo(630, 545, 690, 470, 760, 420 + w(4, 3));
  ctx.lineTo(760, 1040); ctx.bezierCurveTo(600, 1060, 420, 1090, 250, 1080); ctx.closePath(); ctx.fill();
  // streaks inside the violet body
  const ST = [
    [250, 1100, 760, 640, 22, 'rgba(237,233,252,0.8)'], [330, 1110, 760, 760, 14, 'rgba(255,99,203,0.7)'],
    [380, 980, 760, 560, 12, 'rgba(43,31,74,0.75)'], [470, 1120, 760, 880, 26, 'rgba(215,204,223,0.75)'],
    [520, 900, 760, 690, 9, 'rgba(184,24,126,0.8)'], [430, 1060, 760, 820, 8, 'rgba(255,255,255,0.75)'],
  ];
  ST.forEach(([x0, y0, x1, y1, th, c], i) => {
    const o = 5 * vnoise(t * 0.8 + i * 2.3, 21);
    ctx.fillStyle = c; ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2 - 30, (y0 + y1) / 2 - th * 0.5 + o, x1, y1);
    ctx.lineTo(x1, y1 + th); ctx.quadraticCurveTo((x0 + x1) / 2 - 20, (y0 + y1) / 2 + th * 0.8 + o, x0 + 6, y0 + 4);
    ctx.closePath(); ctx.fill();
  });
  // pearl crest arc riding the top edge of the violet body
  ctx.fillStyle = PAL.pearl;
  ctx.beginPath();
  ctx.moveTo(330, 820);
  ctx.bezierCurveTo(430, 700, 520, 610 + w(5, 4), 620, 545);
  ctx.bezierCurveTo(670, 512, 710, 470, 760, 440);
  ctx.lineTo(760, 500 + w(6, 4));
  ctx.bezierCurveTo(690, 560, 640, 600, 590, 640);
  ctx.bezierCurveTo(500, 710, 430, 770, 330, 820);
  ctx.closePath(); ctx.fill();
  // blue-violet shadow under the crest
  ctx.fillStyle = 'rgba(94,62,196,0.7)';
  ctx.beginPath();
  ctx.moveTo(380, 800); ctx.bezierCurveTo(470, 740, 560, 670, 640, 610);
  ctx.bezierCurveTo(690, 575, 720, 548, 760, 520); ctx.lineTo(760, 540);
  ctx.bezierCurveTo(690, 600, 560, 700, 380, 800); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// ---------- 6.65-7.35 big white splash crest at the top ----------
export function crest(ctx, t) {
  const b = sstep(6.6, 6.78, t) * (1 - sstep(7.12, 7.42, t));
  if (b <= 0) return;
  const up = lerp(70, 0, easeOut(seg(t, 6.6, 7.0), 2.5)) - 90 * sstep(7.1, 7.42, t);
  ctx.save();
  ctx.globalAlpha = b;
  ctx.translate(0, up);
  const shade = [], white = [];
  for (let i = 0; i < 9; i++) {
    const u = i / 8;
    const x = lerp(-30, 760, u), y = lerp(330, 40, u) + 40 * Math.sin(u * 7 + 0.6) + 5 * vnoise(t * 2 + i, 61);
    white.push([x, y, 120 + 50 * hash1(i * 13 + 2), 70 + 30 * hash1(i * 7 + 5), 300 + i]);
  }
  // lavender/blue-violet shadow under the foam
  ctx.fillStyle = PAL.violet;
  for (const [x, y, rx, ry, sd] of white) { splashPath(ctx, x + 8, y + 26, rx, ry, sd + 50, 0.42, 14, rad(-20)); ctx.fill(); }
  ctx.fillStyle = PAL.pearl;
  for (const [x, y, rx, ry, sd] of white) { splashPath(ctx, x, y, rx, ry, sd, 0.45, 14, rad(-20)); ctx.fill(); }
  ctx.fillRect(-40, -120, W + 80, 150 + 0);
  // inner blue-violet foam pockets
  ctx.fillStyle = 'rgba(141,107,255,0.7)';
  for (let i = 0; i < 9; i++) {
    const x = 40 + 80 * i + 18 * hash1(i * 3), y = 150 + 120 * hash1(i * 11 + 1) - i * 14;
    splashPath(ctx, x, y, 30 + 20 * hash1(i * 19), 10 + 6 * hash1(i * 23), 500 + i, 0.6, 7, rad(-25));
    ctx.fill();
  }
  // flying droplets
  ctx.fillStyle = '#FFFFFF';
  for (let i = 0; i < 16; i++) {
    const x = 40 + 660 * hash1(i * 29 + 4), y = 300 + 140 * hash1(i * 31 + 7) - 120 * (x / 720) - 60 * seg(t, 6.7, 7.3);
    ctx.beginPath(); ctx.ellipse(x, y, 6 + 9 * hash1(i * 5), 4 + 5 * hash1(i * 3), rad(-30), 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// ---------- mechanical-wing blade cluster (replaces the shark) ----------
// blade outline in local coords (axis +x, root at 0): returns {body:[...], teeth:[[a,b,c],...]}
function bladeGeom(L, w, n, bend) {
  const prof = (u) => Math.sin(Math.PI * Math.pow(clamp(u), 0.72)) * (1 - 0.2 * u) + 0.22 * (1 - u);
  const by = (u) => -bend * w * 1.1 * u * u;                // upward curl toward the tip
  const up = [], lo = [], teeth = [];
  const N = 18;
  for (let i = 0; i <= N; i++) { const u = i / N; up.push([u * L, by(u) - w * 0.56 * prof(u)]); }
  // serrated lower edge from tip back to root: teeth point back toward the root
  lo.push([L, by(1)]);
  for (let j = 0; j < n; j++) {
    const ua = 1 - (j / n) * 0.9 - 0.02, ub = 1 - ((j + 1) / n) * 0.9 - 0.02, ut = ua - (ua - ub) * 0.68;
    const base = (u) => by(u) + w * 0.42 * prof(u);
    const d = w * (0.16 + 0.05 * Math.sin(j * 1.7)) * (0.55 + 0.45 * prof(ut));
    const A = [ua * L, base(ua)], T = [ut * L - w * 0.06, base(ut) + d], B = [ub * L, base(ub)];
    lo.push(A, T, B);
    teeth.push([A, T, B]);
  }
  lo.push([0, w * 0.42 * prof(0)]);
  const body = up.concat(lo.reverse());
  return { body, teeth, axis: [[L * 0.06, by(0.06)], [L * 0.82, by(0.82) - w * 0.04]] };
}
const BLADE_CACHE = new Map();
function geom(L, w, n, bend) {
  const k = `${L}|${w}|${n}|${bend}`;
  if (!BLADE_CACHE.has(k)) {
    const g = bladeGeom(L, w, n, bend);
    let P = 0; for (let i = 0; i < g.body.length; i++) { const a = g.body[i], b = g.body[(i + 1) % g.body.length]; P += Math.hypot(b[0] - a[0], b[1] - a[1]); }
    g.P = P; BLADE_CACHE.set(k, g);
  }
  return BLADE_CACHE.get(k);
}
function poly(ctx, pts, close = true) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (close) ctx.closePath();
}

function drawBlade(ctx, M, bl, ang, Ls, pulse, cyanVariant) {
  const P = patterns(ctx);
  const g = geom(bl.L, bl.w, bl.n, bl.bend);
  ctx.save();
  ctx.rotate(rad(ang));
  ctx.scale(Ls, Ls);
  // obsidian drop shadow for separation
  ctx.save(); ctx.translate(7, 9); ctx.fillStyle = 'rgba(18,10,36,0.42)'; poly(ctx, g.body); ctx.fill(); ctx.restore();
  // flat cel two-tone body: lit face (upper) / shadow face (lower), hard terminator on the feather axis
  const lit = cyanVariant ? PAL.violetBright : PAL.magentaHot, mid = cyanVariant ? PAL.violet : PAL.magenta, dark = cyanVariant ? PAL.violetDeep : PAL.violet;
  const gy = ctx.createLinearGradient(0, -bl.w * 0.62, 0, bl.w * 0.5);
  gy.addColorStop(0, lit); gy.addColorStop(0.42, lit); gy.addColorStop(0.42, mid); gy.addColorStop(0.62, mid); gy.addColorStop(0.62, dark); gy.addColorStop(1, dark);
  poly(ctx, g.body);
  ctx.fillStyle = gy; ctx.fill();
  // clipped decoration: screen-horizontal stripes + halftone rim
  ctx.save();
  poly(ctx, g.body); ctx.clip();
  const local = ctx.getTransform();
  ctx.setTransform(M);
  ctx.fillStyle = P.stripeW;
  ctx.fillRect(-60, -60, W + 120, H + 120);
  ctx.setTransform(local);
  poly(ctx, g.body);
  ctx.setTransform(M);
  ctx.strokeStyle = P.dotC; ctx.lineWidth = 20 * Ls; ctx.stroke();
  ctx.setTransform(local);
  // inner jaw row: pearl sawteeth pointing into the body along the serrated edge
  ctx.fillStyle = PAL.pearl;
  for (const [A, T, B] of g.teeth) {
    const C = [A[0] * 0.62 + B[0] * 0.38, (A[1] + B[1]) / 2 - bl.w * 0.13];
    poly(ctx, [[A[0], A[1] + 2], C, [B[0], B[1] + 2]]); ctx.fill();
  }
  // feather shaft / rib
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(g.axis[0][0], g.axis[0][1]); ctx.lineTo(g.axis[1][0], g.axis[1][1]); ctx.stroke();
  ctx.restore();
  // graffiti outline: thick obsidian under-stroke + thin silver line (cyan accent on the small blade)
  poly(ctx, g.body);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 11; ctx.stroke();
  ctx.strokeStyle = cyanVariant ? PAL.cyan : PAL.pearl; ctx.lineWidth = 3.6; ctx.stroke();
  // white specular highlight just inside the upper edge
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3;
  ctx.beginPath();
  const up = g.body.slice(3, 13);
  up.forEach(([x, y], i) => { const yy = y * 0.78; if (i === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); });
  ctx.stroke();
  // light pulse running along the outline
  if (pulse > 0 && pulse < 1) {
    const seglen = g.P * 0.17;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    poly(ctx, g.body);
    ctx.setLineDash([seglen, g.P * 2]);
    ctx.lineDashOffset = -(pulse * (g.P + seglen)) + seglen;
    const fade = Math.sin(Math.PI * pulse);
    ctx.strokeStyle = `rgba(91,235,237,${0.7 * fade})`; ctx.lineWidth = 20; ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${0.95 * fade})`; ctx.lineWidth = 7; ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

const BLADES = [
  // a: angle (deg, from +x, negative = up), L, w, teeth, bend
  // drawn clockwise-most first so each blade overlaps the smooth back edge of the previous one (feather layering)
  { a: -14, L: 380, w: 160, n: 4, bend: 0.14 },
  { a: -35, L: 520, w: 205, n: 5, bend: 0.18 },
  { a: -56, L: 575, w: 222, n: 5, bend: 0.20 },
  { a: -78, L: 490, w: 200, n: 4, bend: 0.18 },
];
export const PULSE_T = BEAT0 + 2 * BEAT;   // 8.198: one light pulse sweeps along every blade edge

export function bladeCluster(ctx, t) {
  if (t < 6.5) return;
  const p = seg(t, 6.5, 7.2), open = easeOutBack(p, 1.25), lp = easeOut(p, 2.4);
  const live = sstep(7.15, 7.35, t) * (1 - sstep(9.5, 9.6, t));
  const M = ctx.getTransform();
  ctx.save();
  const rx = lerp(-160, -60, lp), ry = lerp(660, 540, lp);
  ctx.translate(rx, ry);
  // whole-cluster micro rotation on each beat (flap)
  const ph = t >= BEAT0 ? beatPhase(t) : 1;
  const kick = Math.pow(1 - ph, 4) * live;
  ctx.rotate(rad(-1.6 * kick + 0.6 * Math.sin(TAU * (t - 6.5) / (4 * BEAT)) * live));
  BLADES.forEach((bl, i) => {
    const phi = t >= BEAT0 ? beatPhase(t - i * 0.035) : 1;
    const ki = Math.pow(1 - phi, 4) * live;
    const ang = lerp(-50, bl.a, open) + (bl.a + 52) * 0.07 * ki + 1.2 * vnoise(t * 0.7 + i * 3.1, 90 + i) * live;
    const Ls = lerp(0.42, 1, lp) * (1 + 0.018 * ki);
    const pulse = seg(t, PULSE_T + i * 0.05, PULSE_T + 0.55 + i * 0.05);
    drawBlade(ctx, M, bl, ang, Ls, pulse, false);
  });
  ctx.restore();
  // small cyan blade poking out under the wing (lower left)
  const p2 = easeOutBack(seg(t, 6.6, 7.25), 1.3);
  if (p2 > 0) {
    ctx.save();
    ctx.translate(-70, 940);
    const ki = t >= BEAT0 ? Math.pow(1 - beatPhase(t - 0.1), 4) * live : 0;
    drawBlade(ctx, M, { L: 250, w: 74, n: 4, bend: 0.2 }, lerp(-10, -30, p2) - 3 * ki, lerp(0.5, 1, clamp(p2)),
      seg(t, PULSE_T + 0.28, PULSE_T + 0.75), true);
    ctx.restore();
  }
}

// ---------- half-cropped flywheel top-right ----------
// silver saw-rim generator wheel, violet face, obsidian hub with magenta core, crackling magenta arcs (half-cropped at the right edge)
export function flywheelTR(ctx, t) {
  const a = sstep(6.55, 6.9, t);
  if (a <= 0) return;
  const k = easeOut(seg(t, 6.5, 7.05), 3);
  const x = lerp(830, 735, k), y = lerp(400, 330, k), r = 150, rot = t * 2.6;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.translate(x, y); ctx.rotate(rad(-14)); ctx.scale(1, 0.9);
  // magenta generator glow
  const gg = ctx.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 1.45);
  gg.addColorStop(0, 'rgba(255,56,176,0.45)'); gg.addColorStop(1, 'rgba(255,56,176,0)');
  ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, r * 1.45, 0, TAU); ctx.fill();
  // saw teeth
  ctx.save(); ctx.rotate(rot);
  ctx.beginPath();
  const NT = 32;
  for (let i = 0; i < NT; i++) {
    const a0 = (i / NT) * TAU, a1 = a0 + TAU / NT * 0.55, a2 = a0 + TAU / NT;
    ctx.lineTo(Math.cos(a0) * r, Math.sin(a0) * r);
    ctx.lineTo(Math.cos(a1) * r * 1.13, Math.sin(a1) * r * 1.13);
    ctx.lineTo(Math.cos(a2) * r, Math.sin(a2) * r);
  }
  ctx.closePath();
  ctx.fillStyle = PAL.silver; ctx.fill();
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.stroke();
  // rim ring (pearl lit / silver) + violet face
  ctx.beginPath(); ctx.arc(0, 0, r * 0.98, 0, TAU);
  const rg = ctx.createLinearGradient(-r, -r, r, r);
  rg.addColorStop(0, PAL.pearl); rg.addColorStop(0.5, PAL.silver); rg.addColorStop(1, '#9A8FB4');
  ctx.fillStyle = rg; ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, TAU);
  const fg = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 0.8);
  fg.addColorStop(0, PAL.violet); fg.addColorStop(1, PAL.violetDeep);
  ctx.fillStyle = fg; ctx.fill();
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 5; ctx.stroke();
  // spokes
  for (let i = 0; i < 6; i++) {
    ctx.save(); ctx.rotate((i / 6) * TAU);
    ctx.fillStyle = PAL.silver; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(r * 0.2, -9); ctx.lineTo(r * 0.78, -15); ctx.lineTo(r * 0.78, 15); ctx.lineTo(r * 0.2, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  // hub
  ctx.beginPath(); ctx.arc(0, 0, r * 0.24, 0, TAU); ctx.fillStyle = PAL.ink; ctx.fill();
  ctx.strokeStyle = PAL.silver; ctx.lineWidth = 3; ctx.stroke();
  const fl = 0.7 + 0.3 * vnoise(t * 9, 41);
  const cg = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.2);
  cg.addColorStop(0, `rgba(255,255,255,${0.9 * fl})`); cg.addColorStop(0.35, `rgba(255,99,203,${0.9 * fl})`); cg.addColorStop(1, 'rgba(184,24,126,0)');
  ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, 0, r * 0.2, 0, TAU); ctx.fill();
  // crackling magenta arcs hugging the rim (continuous in t)
  ctx.globalCompositeOperation = 'lighter';
  for (let s = 0; s < 4; s++) {
    const th0 = s * 1.7 + t * 1.3, span = 0.9;
    ctx.beginPath();
    for (let j = 0; j <= 10; j++) {
      const th = th0 + span * (j / 10), rr = r * (1.16 + 0.07 * vnoise(t * 22 + j * 1.9 + s * 7, 44 + s));
      if (j === 0) ctx.moveTo(Math.cos(th) * rr, Math.sin(th) * rr); else ctx.lineTo(Math.cos(th) * rr, Math.sin(th) * rr);
    }
    ctx.strokeStyle = 'rgba(255,56,176,0.85)'; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.6; ctx.stroke();
  }
  ctx.restore();
}

// pearl + magenta backing haze behind the hero so the black outfit separates from the dark sky
export function heroHaze(ctx, t) {
  const a = sstep(6.52, 6.9, t);
  if (a <= 0) return;
  const pulse = t >= BEAT0 ? Math.pow(1 - beatPhase(t), 3) * 0.12 : 0;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.translate(360, 560); ctx.scale(1, 1.45);
  const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 330);
  g.addColorStop(0, `rgba(237,233,252,${0.78 + pulse})`);
  g.addColorStop(0.38, 'rgba(215,204,223,0.55)');
  g.addColorStop(0.68, 'rgba(255,56,176,0.30)');
  g.addColorStop(1, 'rgba(255,56,176,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 330, 0, TAU); ctx.fill();
  ctx.restore();
}

// ---------- floating feathers / motes (pro garnish, quieter) ----------
const FLOAT_FEATHERS = [
  [74, 395, 52, -0.52, 0], [648, 575, 58, 0.62, 1], [595, 855, 62, 0.40, 0],
  [118, 945, 48, -0.32, 1], [672, 238, 44, 0.82, 0], [48, 695, 46, -0.44, 0], [662, 740, 42, 0.52, 1],
];
export function floatingFeathers(ctx, t) {
  const u = sstep(6.62, 7.10, t) * 0.8;
  if (u <= 0) return;
  ctx.save();
  ctx.globalAlpha = u;
  FLOAT_FEATHERS.forEach(([bx, by, L, ang0, isMag], i) => {
    const dx = 14 * Math.sin(t * 1.15 + i * 2.1), dy = -16 * (t - 6.5) + 10 * Math.cos(t * 1.4 + i * 1.3);
    ctx.save();
    ctx.translate(bx + dx, by + dy); ctx.rotate(ang0 + 0.14 * Math.sin(t * 1.6 + i));
    const fg = ctx.createLinearGradient(-L * 0.55, 0, L * 0.65, 0);
    fg.addColorStop(0, isMag ? 'rgba(255,56,176,0.85)' : 'rgba(141,107,255,0.9)');
    fg.addColorStop(0.65, isMag ? 'rgba(255,99,203,0.5)' : 'rgba(215,204,223,0.55)');
    fg.addColorStop(1, 'rgba(255,255,255,0.15)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.moveTo(-L * 0.55, 0);
    ctx.quadraticCurveTo(-L * 0.05, -L * 0.28, L * 0.62, -L * 0.05);
    ctx.quadraticCurveTo(L * 0.22, L * 0.24, -L * 0.55, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-L * 0.48, 0); ctx.quadraticCurveTo(0, -L * 0.06, L * 0.52, -L * 0.04); ctx.stroke();
    ctx.restore();
  });
  for (let k = 0; k < 16; k++) {
    const px = 28 + 664 * hash1(k * 17 + 9) + 12 * Math.sin(t * 1.2 + k);
    const py = ((1180 - (t - 6.5) * (32 + 24 * hash1(k * 5 + 3)) + 980 * hash1(k * 29 + 1)) % 1180) + 40;
    const tw = 0.45 + 0.55 * Math.sin(t * 4.2 + k * 1.9);
    drawStar4(ctx, px, py, (5 + 8 * hash1(k * 11 + 7)) * tw, t * 0.6 + k, k % 4 === 0 ? CY : (k % 2 === 1 ? MAG : '#FFFFFF'), 0.75 * tw);
  }
  ctx.restore();
}

// lower-left -> upper-right lavender/blue speed swooshes (mid-lower area)
export function swooshes(ctx, t) {
  ctx.save();
  const S = [
    [-40, 1010, 520, 790, 26, 'rgba(94,62,196,0.45)'],
    [-40, 1080, 600, 820, 16, 'rgba(255,56,176,0.45)'],
    [-40, 930, 380, 800, 12, 'rgba(60,43,143,0.45)'],
    [40, 1170, 720, 900, 22, 'rgba(141,107,255,0.45)'],
  ];
  S.forEach(([x0, y0, x1, y1, th, c], i) => {
    const o = 6 * vnoise(t * 0.7 + i * 2, 21);
    ctx.fillStyle = c; ctx.beginPath();
    ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - th + o, x1, y1);
    ctx.lineTo(x1 + 10, y1 + th * 0.5); ctx.quadraticCurveTo((x0 + x1) / 2 + 40, (y0 + y1) / 2 + th * 0.6 + o, x0, y0 + th * 1.6);
    ctx.closePath(); ctx.fill();
  });
  ctx.restore();
}

// ---------- foreground ice shards ----------
// [base x, base y, length, angle deg (from +x, negative = up), half base width]
const SHARDS = [
  [690, 1290, 430, -79, 30], [600, 1300, 520, -85, 34], [470, 1300, 330, -63, 26], [540, 1300, 230, -55, 20],
  [130, 1300, 390, -66, 34], [250, 1300, 300, -59, 28], [380, 1295, 270, -70, 24], [320, 1300, 190, -76, 18],
  [40, 1295, 300, -72, 26], [-10, 1110, 270, -57, 24], [14, 960, 300, -71, 22], [712, 1010, 250, -82, 20],
  [200, 1300, 170, -48, 16], [640, 1300, 200, -60, 18],
];
export function spikes(ctx, t) {
  ctx.save();
  // white foam base at the bottom (jagged top)
  ctx.fillStyle = PAL.pearl;
  ctx.beginPath(); ctx.moveTo(-20, 1300);
  for (let i = 0; i <= 24; i++) {
    const x = lerp(-20, 740, i / 24), y = 1150 - 50 * (i / 24) + (i % 2 ? 26 : -18) * (0.6 + 0.6 * hash1(i * 7 + 1)) + 4 * vnoise(t + i, 31);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(740, 1300); ctx.closePath(); ctx.fill();
  // translucent cyan shards behind the solid ones
  ctx.fillStyle = 'rgba(141,107,255,0.45)';
  for (let i = 0; i < 6; i++) {
    const bx = 30 + 120 * i + 20 * hash1(i * 3), L = 160 + 120 * hash1(i * 5 + 2), a = rad(-58 - 16 * hash1(i * 7));
    const k = easeOut(seg(t, 6.52 + i * 0.03, 7.0 + i * 0.03), 2.5);
    ctx.beginPath(); ctx.moveTo(bx - 18, 1290); ctx.lineTo(bx + Math.cos(a) * L * k, 1290 + Math.sin(a) * L * k); ctx.lineTo(bx + 20, 1290); ctx.closePath(); ctx.fill();
  }
  SHARDS.forEach(([bx, by, L, ad, hw], i) => {
    const k = lerp(0.35, 1, easeOut(seg(t, 6.5 + i * 0.018, 7.0 + i * 0.018), 2.6));
    const a = rad(ad + 1.2 * vnoise(t * 0.8 + i * 1.7, 33));
    const tx = bx + Math.cos(a) * L * k, ty = by + Math.sin(a) * L * k;
    const nx = -Math.sin(a), ny = Math.cos(a);           // perpendicular (points to the right/down side)
    const lx = bx - nx * hw, ly = by - ny * hw, rx = bx + nx * hw, ry = by + ny * hw;
    const mx = bx + nx * hw * 0.15, my = by + ny * hw * 0.15;
    const gl = ctx.createLinearGradient(bx, by, tx, ty);
    gl.addColorStop(0, PAL.violetDeep); gl.addColorStop(0.5, PAL.violetBright); gl.addColorStop(1, PAL.magenta);
    ctx.fillStyle = gl; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(tx, ty); ctx.lineTo(mx, my); ctx.closePath(); ctx.fill();
    const gd = ctx.createLinearGradient(bx, by, tx, ty);
    gd.addColorStop(0, PAL.plum); gd.addColorStop(0.45, PAL.violetDeep); gd.addColorStop(1, PAL.magentaDeep);
    ctx.fillStyle = gd; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(tx, ty); ctx.lineTo(rx, ry); ctx.closePath(); ctx.fill();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = CY; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(lerp(mx, tx, 0.8), lerp(my, ty, 0.8)); ctx.stroke();
  });
  // white splashes around the shard bases + a few cyan-tinted ones
  for (let i = 0; i < 9; i++) {
    const x = 20 + 85 * i + 20 * hash1(i * 13), y = 1215 - 30 * (i / 8) + 18 * hash1(i * 7 + 2) + 4 * vnoise(t * 1.3 + i, 35);
    ctx.fillStyle = i % 4 === 1 ? 'rgba(255,99,203,0.7)' : PAL.pearl;
    splashPath(ctx, x, y, 46 + 20 * hash1(i * 3 + 1), 16 + 8 * hash1(i * 5 + 3), 700 + i, 0.9, 9, rad(-28));
    ctx.fill();
  }
  // flying spray streaks (up-right)
  for (let i = 0; i < 22; i++) {
    const x = 10 + 700 * hash1(i * 7 + 2);
    const y = 960 + 300 * hash1(i * 11 + 5) - (((t - 6.5) * 40 + 90 * hash1(i * 3)) % 90);
    const L = 18 + 40 * hash1(i * 3 + 9), a = rad(-55 - 20 * hash1(i * 13 + 1));
    ctx.strokeStyle = i % 5 === 0 ? CY : (i % 3 === 1 ? 'rgba(255,56,176,0.9)' : (i % 3 === 0 ? 'rgba(141,107,255,0.9)' : 'rgba(255,255,255,0.95)'));
    ctx.lineWidth = 2.4 + 2.6 * hash1(i * 17); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); ctx.stroke();
  }
  ctx.restore();
}
