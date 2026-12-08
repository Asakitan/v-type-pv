// S06 2D Procedural Mecha-Illustration & Anime Sakuga FX Engine (V2 Studio Polish)
// Pure 2D cel-shaded mechanical illustration & hand-drawn sakuga FX (zero 3D meshes, zero naive geometric primitives!)
// Crafted to match Tpose.png & Valkyrie Wing flat-shaded Gothic-Cyberpunk anime PV style:
// - Obsidian-plum (#17112B), pearl-lavender silver (#EDE9FC), gothic violet (#5E3EC4),
//   blazing ice-cyan (#7AFEF4), neon-magenta (#FF38B0), and clipped anime screen-tones!

import { clamp, lerp, vnoise, hash1, TAU, rad, W, H } from '../core.js';

export const C_INK = '#17112B';
export const C_PLUM = '#2B1F4A';
export const C_VIOLET = '#5E3EC4';
export const C_LILAC = '#BFAEE8';
export const C_SILVER = '#EDE9FC';
export const C_WHITE = '#FFFFFF';
export const C_CYAN = '#7AFEF4';
export const C_CYAN_DEEP = '#1ABED6';
export const C_MAG = '#FF38B0';
export const C_MAG_DEEP = '#B8187E';
export const C_LAV_SKY = '#BE86F7';

const fract = (x) => x - Math.floor(x);

// ---------------------------------------------------------------------------
// 1. Clipped Anime Screen-Tone Hatching Inside Any 2D Silhouette
// ---------------------------------------------------------------------------
export function fillClippedTone(ctx, buildPathFn, {
  baseFill = null,
  toneCol = 'rgba(122,254,244,0.45)',
  angle = -0.65,
  spacing = 8,
  lineW = 2.6,
  bbox = [-420, -420, 840, 840],
} = {}) {
  ctx.save();
  buildPathFn();
  if (baseFill) {
    ctx.fillStyle = baseFill;
    ctx.fill();
  }
  ctx.clip();
  ctx.rotate(angle);
  ctx.strokeStyle = toneCol;
  ctx.lineWidth = lineW;
  const [bx, by, bw, bh] = bbox;
  const diag = Math.hypot(bw, bh) * 0.75;
  const cx = bx + bw * 0.5, cy = by + bh * 0.5;
  ctx.beginPath();
  for (let y = cy - diag; y <= cy + diag; y += spacing) {
    ctx.moveTo(cx - diag, y);
    ctx.lineTo(cx + diag, y);
  }
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// 2. Parametric Cubic Bezier Curve Sampler
// ---------------------------------------------------------------------------
export function evalCubic(p0, p1, p2, p3, u) {
  const m = 1 - u;
  const m2 = m * m, u2 = u * u;
  const x = m2 * m * p0[0] + 3 * m2 * u * p1[0] + 3 * m * u2 * p2[0] + u2 * u * p3[0];
  const y = m2 * m * p0[1] + 3 * m2 * u * p1[1] + 3 * m * u2 * p2[1] + u2 * u * p3[1];
  const tx = 3 * m2 * (p1[0] - p0[0]) + 6 * m * u * (p2[0] - p1[0]) + 3 * u2 * (p3[0] - p2[0]);
  const ty = 3 * m2 * (p1[1] - p0[1]) + 6 * m * u * (p2[1] - p1[1]) + 3 * u2 * (p3[1] - p2[1]);
  const tl = Math.hypot(tx, ty) || 1;
  return { x, y, ux: tx / tl, uy: ty / tl, nx: -ty / tl, ny: tx / tl };
}

// ---------------------------------------------------------------------------
// 3. Variable-Width Tapered 2D Sakuga Lightning Polygon (NO uniform stroke!)
// ---------------------------------------------------------------------------
export function drawSakugaLightning(ctx, x0, y0, x1, y1, {
  segs = 11,
  amp = 38,
  wMax = 22,
  seed = 7,
  t = 0,
  colOuter = C_CYAN,
  colShadow = C_MAG,
  inkRim = false,
  branches = 2,
  spurs = true,
} = {}) {
  const stepT = Math.floor(t * 24);

  const buildSpine = (ax, ay, bx, by, nSeg, jAmp, sId) => {
    const vx = bx - ax, vy = by - ay;
    const len = Math.hypot(vx, vy) || 1;
    const ux = vx / len, uy = vy / len;
    const nx = -uy, ny = ux;
    const spine = [{ x: ax, y: ay, w: 0.5, nx, ny, ux, uy }];
    for (let i = 1; i < nSeg; i++) {
      const u = i / nSeg;
      const env = Math.sin(Math.PI * u);
      const zig = ((i % 2 === 0 ? 1 : -1) * 0.55 + 0.75 * vnoise(i * 2.71 + stepT * 1.83, sId)) * jAmp * env;
      const slide = vnoise(i * 3.13 + stepT * 1.1, sId + 19) * (len / nSeg) * 0.28;
      // Pinch-and-swell sakuga calligraphy modulation!
      const pinchSwell = i % 3 === 0 ? 0.34 : (0.85 + 0.85 * Math.abs(vnoise(i * 4.1 + stepT, sId + 5)));
      const w = wMax * Math.pow(env, 0.5) * pinchSwell;
      spine.push({
        x: ax + vx * u + ux * slide + nx * zig,
        y: ay + vy * u + uy * slide + ny * zig,
        w,
        nx, ny, ux, uy,
      });
    }
    spine.push({ x: bx, y: by, w: 0.5, nx, ny, ux, uy });

    for (let i = 1; i < spine.length - 1; i++) {
      const pPrev = spine[i - 1], pCur = spine[i], pNext = spine[i + 1];
      let d1x = pCur.x - pPrev.x, d1y = pCur.y - pPrev.y;
      let d2x = pNext.x - pCur.x, d2y = pNext.y - pCur.y;
      const l1 = Math.hypot(d1x, d1y) || 1, l2 = Math.hypot(d2x, d2y) || 1;
      d1x /= l1; d1y /= l1; d2x /= l2; d2y /= l2;
      let bxN = -(d1y + d2y), byN = (d1x + d2x);
      const bl = Math.hypot(bxN, byN) || 1;
      bxN /= bl; byN /= bl;
      pCur.nx = bxN; pCur.ny = byN;
      pCur.kink = d1x * d2y - d1y * d2x;
    }
    return spine;
  };

  const tracePoly = (spine, scaleW = 1, offX = 0, offY = 0, addSpurs = false) => {
    ctx.beginPath();
    for (let i = 0; i < spine.length; i++) {
      const p = spine[i];
      const hw = p.w * 0.5 * scaleW;
      const px = p.x + p.nx * hw + offX;
      const py = p.y + p.ny * hw + offY;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      if (addSpurs && i > 1 && i < spine.length - 2 && p.kink > 0.16 && i % 2 === 1) {
        const spLen = hw * 2.8;
        ctx.lineTo(px + p.nx * spLen * 0.55 + p.ux * spLen, py + p.ny * spLen * 0.55 + p.uy * spLen);
        ctx.lineTo(p.x + p.nx * hw * 0.65 + p.ux * hw * 0.4 + offX, p.y + p.ny * hw * 0.65 + p.uy * hw * 0.4 + offY);
      }
    }
    for (let i = spine.length - 1; i >= 0; i--) {
      const p = spine[i];
      const hw = p.w * 0.5 * scaleW;
      const px = p.x - p.nx * hw + offX;
      const py = p.y - p.ny * hw + offY;
      ctx.lineTo(px, py);
      if (addSpurs && i > 1 && i < spine.length - 2 && p.kink < -0.16 && i % 2 === 0) {
        const spLen = hw * 2.6;
        ctx.lineTo(px - p.nx * spLen * 0.55 + p.ux * spLen, py - p.ny * spLen * 0.55 + p.uy * spLen);
        ctx.lineTo(p.x - p.nx * hw * 0.65 - p.ux * hw * 0.3 + offX, p.y - p.ny * hw * 0.65 - p.uy * hw * 0.3 + offY);
      }
    }
    ctx.closePath();
  };

  const mainSpine = buildSpine(x0, y0, x1, y1, segs, amp, seed);

  ctx.save();
  if (colShadow) {
    tracePoly(mainSpine, 1.25, 4.5, 3.5, spurs);
    ctx.fillStyle = colShadow;
    ctx.globalAlpha *= 0.78;
    ctx.fill();
    ctx.globalAlpha /= 0.78;
  }
  if (inkRim) {
    tracePoly(mainSpine, 1.34, 0, 0, spurs);
    ctx.fillStyle = C_INK;
    ctx.fill();
  }
  tracePoly(mainSpine, 1.0, 0, 0, spurs);
  ctx.fillStyle = colOuter;
  ctx.fill();

  tracePoly(mainSpine, 0.46, 0, 0, false);
  ctx.fillStyle = C_WHITE;
  ctx.fill();

  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
  for (let b = 0; b < branches; b++) {
    const idx = Math.min(segs - 2, Math.max(2, Math.floor((0.22 + 0.56 * hash1(seed * 13 + b * 7)) * segs)));
    const p0 = mainSpine[idx];
    const side = b % 2 === 0 ? 1 : -1;
    const bLen = len * (0.24 + 0.18 * hash1(seed * 19 + b));
    const ang = Math.atan2(dy, dx) + side * (0.38 + 0.42 * hash1(seed * 29 + b));
    const sub = buildSpine(p0.x, p0.y, p0.x + Math.cos(ang) * bLen, p0.y + Math.sin(ang) * bLen, 6, amp * 0.45, seed + 41 + b * 13);
    tracePoly(sub, 0.54, 0, 0, true);
    ctx.fillStyle = colOuter;
    ctx.fill();
    tracePoly(sub, 0.24, 0, 0, false);
    ctx.fillStyle = C_WHITE;
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// 4. Braided 2D High-Voltage Power Cable / Conduit (for Generator Background)
// ---------------------------------------------------------------------------
export function drawBraidedConduit(ctx, p0, p1, p2, p3, width, accent = C_CYAN, t = 0) {
  const steps = 22;
  const pts = [];
  for (let i = 0; i <= steps; i++) pts.push(evalCubic(p0, p1, p2, p3, i / steps));

  const traceTube = (hw) => {
    ctx.beginPath();
    pts.forEach((s, i) => (i ? ctx.lineTo(s.x + s.nx * hw, s.y + s.ny * hw) : ctx.moveTo(s.x + s.nx * hw, s.y + s.ny * hw)));
    for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i].x - pts[i].nx * hw, pts[i].y - pts[i].ny * hw);
    ctx.closePath();
  };

  // Outer obsidian armor casing
  traceTube(width * 0.5);
  ctx.fillStyle = C_INK;
  ctx.fill();

  // Mid plum body
  traceTube(width * 0.38);
  ctx.fillStyle = C_PLUM;
  ctx.fill();

  // Segmented chrome & glowing plasma rings along the curved cable!
  const phase = fract(t * 2.5);
  for (let i = 1; i < steps; i++) {
    const s = pts[i];
    const ang = Math.atan2(s.uy, s.ux);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(ang);
    ctx.fillStyle = i % 3 === 0 ? accent : C_SILVER;
    ctx.fillRect(-3.5, -width * 0.40, 6.5, width * 0.26);
    if (((i + Math.floor(phase * 9)) % 5) === 0) {
      ctx.fillStyle = C_WHITE;
      ctx.fillRect(-4.5, -width * 0.16, 9, width * 0.32);
    }
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// 5. Organic S-Curved Variable-Width 2D Sakuga Plasma Ribbon
// ---------------------------------------------------------------------------
export function drawSakugaPlasmaStream(ctx, p0, p1, p2, p3, {
  wStart = 12,
  wPeak = 96,
  wEnd = 8,
  colMain = C_CYAN,
  colAccent = C_MAG,
  toneCol = 'rgba(23,17,43,0.22)',
  steps = 26,
} = {}) {
  const left = [], right = [], coreL = [], coreR = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const s = evalCubic(p0, p1, p2, p3, u);
    const bell = Math.sin(Math.PI * Math.pow(u, 0.82));
    const flutter = 1 + 0.18 * Math.sin(u * 15.0 + p0[0] * 0.02);
    const hw = (lerp(wStart, wEnd, u) * (1 - bell) + wPeak * bell) * 0.5 * flutter;
    left.push([s.x + s.nx * hw, s.y + s.ny * hw]);
    right.push([s.x - s.nx * hw, s.y - s.ny * hw]);
    const chw = hw * 0.34;
    const off = hw * 0.18;
    coreL.push([s.x + s.nx * (off + chw), s.y + s.ny * (off + chw)]);
    coreR.push([s.x + s.nx * (off - chw), s.y + s.ny * (off - chw)]);
  }

  const buildMain = () => {
    ctx.beginPath();
    left.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
    ctx.closePath();
  };

  ctx.save();
  ctx.translate(6, 5);
  buildMain();
  ctx.fillStyle = colAccent;
  ctx.globalAlpha *= 0.65;
  ctx.fill();
  ctx.restore();

  fillClippedTone(ctx, buildMain, {
    baseFill: colMain,
    toneCol,
    angle: -0.55,
    spacing: 9,
    lineW: 3.0,
    bbox: [-200, -200, 1120, 1680],
  });

  ctx.save();
  ctx.beginPath();
  coreL.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  for (let i = coreR.length - 1; i >= 0; i--) ctx.lineTo(coreR[i][0], coreR[i][1]);
  ctx.closePath();
  ctx.fillStyle = C_WHITE;
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// 6. Hand-Drawn 2D Cel Liquid-Plasma Splash & Droplets (white cel-sticker rim)
// ---------------------------------------------------------------------------
export function drawCelPlasmaSplash(ctx, x, y, scale, rot, col = C_LILAC, rimCol = C_WHITE) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  const splashPath = () => {
    ctx.beginPath();
    ctx.moveTo(-44, 4);
    ctx.bezierCurveTo(-48, -18, -16, -26, 8, -16);
    ctx.bezierCurveTo(26, -8, 46, -24, 58, -10);
    ctx.bezierCurveTo(66, 0, 42, 16, 22, 14);
    ctx.bezierCurveTo(4, 12, -12, 28, -32, 20);
    ctx.bezierCurveTo(-42, 16, -42, 10, -44, 4);
    ctx.closePath();
  };

  splashPath();
  ctx.lineWidth = 7.5;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = rimCol;
  ctx.stroke();

  splashPath();
  ctx.fillStyle = col;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-30, 8);
  ctx.quadraticCurveTo(-6, 18, 26, 8);
  ctx.quadraticCurveTo(0, 2, -30, 8);
  ctx.fillStyle = C_PLUM;
  ctx.globalAlpha *= 0.35;
  ctx.fill();
  ctx.globalAlpha /= 0.35;

  ctx.beginPath();
  ctx.moveTo(-26, -6);
  ctx.quadraticCurveTo(-8, -15, 12, -8);
  ctx.quadraticCurveTo(-6, -4, -26, -6);
  ctx.fillStyle = C_WHITE;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(68, -16);
  ctx.quadraticCurveTo(84, -24, 88, -14);
  ctx.quadraticCurveTo(82, -4, 68, -16);
  ctx.closePath();
  ctx.lineWidth = 5;
  ctx.strokeStyle = rimCol;
  ctx.stroke();
  ctx.fillStyle = col;
  ctx.fill();

  ctx.restore();
}

// ---------------------------------------------------------------------------
// 7. Authentic 2D Anime "Yutapon Impact Cube" & Screen-Toned Debris Fragment
// ---------------------------------------------------------------------------
export function drawYutaponFragment(ctx, x, y, s, rot, kind = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  const cTop = C_WHITE;
  const cLeft = kind === 0 ? C_CYAN : (kind === 1 ? C_LILAC : C_SILVER);
  const cRight = kind === 0 ? C_PLUM : (kind === 1 ? C_MAG : C_VIOLET);

  const pC = [s * 0.08, -s * 0.12];
  const p0 = [-s * 0.15, -s * 1.05];
  const p1 = [s * 0.92, -s * 0.48];
  const p2 = [s * 0.78, s * 0.66];
  const p3 = [-s * 0.22, s * 0.98];
  const p4 = [-s * 0.96, s * 0.38];
  const p5 = [-s * 0.84, -s * 0.56];

  ctx.beginPath();
  ctx.moveTo(pC[0], pC[1]); ctx.lineTo(p5[0], p5[1]); ctx.lineTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]);
  ctx.closePath();
  ctx.fillStyle = cTop;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(pC[0], pC[1]); ctx.lineTo(p3[0], p3[1]); ctx.lineTo(p4[0], p4[1]); ctx.lineTo(p5[0], p5[1]);
  ctx.closePath();
  ctx.fillStyle = cLeft;
  ctx.fill();

  const rightFace = () => {
    ctx.beginPath();
    ctx.moveTo(pC[0], pC[1]); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.lineTo(p3[0], p3[1]);
    ctx.closePath();
  };
  fillClippedTone(ctx, rightFace, {
    baseFill: cRight,
    toneCol: kind === 1 ? 'rgba(23,17,43,0.45)' : 'rgba(122,254,244,0.42)',
    angle: 0.6,
    spacing: Math.max(4, s * 0.22),
    lineW: Math.max(1.4, s * 0.08),
    bbox: [-s * 1.2, -s * 1.2, s * 2.4, s * 2.4],
  });

  ctx.strokeStyle = C_INK;
  ctx.lineWidth = Math.max(1.8, s * 0.095);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]);
  ctx.lineTo(p3[0], p3[1]); ctx.lineTo(p4[0], p4[1]); ctx.lineTo(p5[0], p5[1]);
  ctx.closePath();
  ctx.moveTo(pC[0], pC[1]); ctx.lineTo(p1[0], p1[1]);
  ctx.moveTo(pC[0], pC[1]); ctx.lineTo(p3[0], p3[1]);
  ctx.moveTo(pC[0], pC[1]); ctx.lineTo(p5[0], p5[1]);
  ctx.stroke();

  ctx.restore();
}

// ---------------------------------------------------------------------------
// 8. Intricate 2D-Illustrated Gothic Cross Emblem
// ---------------------------------------------------------------------------
export function drawGothicCross2D(ctx, x, y, r, rot = 0, coreCol = C_CYAN) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  const arm = () => {
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI * 0.5;
      const c = Math.cos(a), s = Math.sin(a);
      const tx = (px, py) => [px * c - py * s, px * s + py * c];
      const pts = [
        tx(r * 0.16, r * 0.16),
        tx(r * 0.56, r * 0.13),
        tx(r * 0.76, r * 0.29),
        tx(r * 1.02, 0),
        tx(r * 0.76, -r * 0.29),
        tx(r * 0.56, -r * 0.13),
      ];
      pts.forEach(([px, py], idx) => (k === 0 && idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    }
    ctx.closePath();
  };

  arm();
  ctx.lineWidth = Math.max(3, r * 0.12);
  ctx.strokeStyle = C_INK;
  ctx.stroke();
  ctx.fillStyle = C_SILVER;
  ctx.fill();

  ctx.scale(0.64, 0.64);
  arm();
  ctx.fillStyle = C_PLUM;
  ctx.fill();
  ctx.scale(1 / 0.64, 1 / 0.64);

  ctx.beginPath();
  ctx.moveTo(0, -r * 0.36); ctx.lineTo(r * 0.26, 0); ctx.lineTo(0, r * 0.36); ctx.lineTo(-r * 0.26, 0);
  ctx.closePath();
  ctx.fillStyle = coreCol;
  ctx.fill();
  ctx.strokeStyle = C_WHITE;
  ctx.lineWidth = Math.max(1.6, r * 0.06);
  ctx.stroke();

  ctx.restore();
}

// ---------------------------------------------------------------------------
// 9. Intricate 2D-Illustrated 「不稳定发电机 · 暴走圣环核心」
//    (Crisp cel drop-shadow + Astrolabe Vernier + Scalloped Gear Stator + 24 Windings +
//     12 Scimitar Iris Shutters + 8 Hydraulic Ribbed Tesla Claw-Pylons + Gothic Heart)
// ---------------------------------------------------------------------------
export function draw2DGothicGeneratorCore(ctx, cx, cy, R, t, {
  overload = 0.8,
  rotDir = 1,
} = {}) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = R / 220;
  ctx.scale(s, s);

  // Subtle dark-plum anime cel backdrop shadow disc so every mechanical tooth pops cleanly!
  ctx.beginPath();
  ctx.arc(6, 8, 214, 0, TAU);
  ctx.fillStyle = 'rgba(23,17,43,0.42)';
  ctx.fill();

  // --- A) Outer Technical Astrolabe & Hazard Vernier Ring ---
  ctx.save();
  ctx.rotate(t * 0.55 * rotDir);
  ctx.strokeStyle = C_INK;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * TAU;
    const r0 = 236;
    const r1 = i % 9 === 0 ? 260 : (i % 3 === 0 ? 249 : 242);
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
  }
  ctx.stroke();

  for (let q = 0; q < 4; q++) {
    const a0 = q * Math.PI * 0.5 + 0.14;
    const a1 = a0 + Math.PI * 0.5 - 0.28;
    ctx.beginPath();
    ctx.arc(0, 0, 232, a0, a1);
    ctx.strokeStyle = q % 2 === 0 ? C_CYAN : C_MAG;
    ctx.lineWidth = 6.0;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 223, a0 + 0.05, a1 - 0.05);
    ctx.strokeStyle = C_INK;
    ctx.lineWidth = 2.8;
    ctx.stroke();
  }
  ctx.restore();

  // --- B) Scalloped Obsidian & Pearl-Silver Stator Housing + 24 Copper-Cyan Induction Windings ---
  ctx.save();
  ctx.rotate(-t * 1.15 * rotDir);
  ctx.beginPath();
  const NG = 16;
  for (let i = 0; i < NG; i++) {
    const a0 = (i / NG) * TAU;
    const a1 = ((i + 0.30) / NG) * TAU;
    const a2 = ((i + 0.70) / NG) * TAU;
    const a3 = ((i + 1.0) / NG) * TAU;
    const rIn = 185, rOut = 214;
    if (i === 0) ctx.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
    ctx.lineTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
    ctx.quadraticCurveTo(Math.cos((a1 + a2) * 0.5) * (rOut + 9), Math.sin((a1 + a2) * 0.5) * (rOut + 9), Math.cos(a2) * rOut, Math.sin(a2) * rOut);
    ctx.lineTo(Math.cos(a3) * rIn, Math.sin(a3) * rIn);
  }
  ctx.closePath();
  ctx.fillStyle = C_INK;
  ctx.fill();

  const ringBevel = () => {
    ctx.beginPath();
    ctx.arc(0, 0, 190, 0, TAU);
    ctx.arc(0, 0, 140, 0, TAU, true);
    ctx.closePath();
  };
  fillClippedTone(ctx, ringBevel, {
    baseFill: C_SILVER,
    toneCol: 'rgba(94,62,196,0.28)',
    angle: -0.7,
    spacing: 7,
    lineW: 2.5,
    bbox: [-200, -200, 400, 400],
  });
  ctx.strokeStyle = C_INK;
  ctx.lineWidth = 4.5;
  ringBevel();
  ctx.stroke();

  // Dark inner reactor pit behind the iris blades so the blades stand out in razor-high contrast!
  ctx.beginPath();
  ctx.arc(0, 0, 140, 0, TAU);
  ctx.fillStyle = C_INK;
  ctx.fill();

  for (let i = 0; i < 24; i++) {
    ctx.save();
    ctx.rotate((i / 24) * TAU);
    const hot = i % 2 === 0;
    ctx.fillStyle = C_INK;
    ctx.beginPath();
    ctx.moveTo(148, -9.5); ctx.lineTo(184, -11.5); ctx.lineTo(184, 11.5); ctx.lineTo(148, 9.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = hot ? C_CYAN : C_MAG;
    for (let w = -1; w <= 1; w++) {
      ctx.fillRect(152, w * 5.8 - 2.0, 27, 4.0);
    }
    ctx.fillStyle = C_WHITE;
    ctx.fillRect(154, -7.5, 22, 2.2);
    ctx.restore();
  }
  ctx.restore();

  // --- C) 12 Overlapping Curved Scimitar Iris Aperture Blades ---
  ctx.save();
  const irisOpen = clamp(0.36 + overload * 0.34, 0.34, 0.88);
  ctx.rotate(t * 1.8 * rotDir);
  for (let i = 0; i < 12; i++) {
    ctx.save();
    ctx.rotate((i / 12) * TAU);
    ctx.translate(138, 0);
    ctx.rotate(-0.38 - irisOpen * 0.74);
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.quadraticCurveTo(-56, -28, -114, -4);
    ctx.quadraticCurveTo(-68, 23, 6, 17);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? C_SILVER : '#523B88';
    ctx.fill();
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = C_INK;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-10, 12);
    ctx.quadraticCurveTo(-62, 17, -108, -3);
    ctx.strokeStyle = i % 2 === 0 ? C_CYAN : C_MAG;
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // --- D) 8 Articulated Radial High-Voltage Tesla Claw-Pylons ---
  const recoil = 20 * overload + 5 * Math.sin(t * 24);
  const prongTips = [];
  for (let k = 0; k < 8; k++) {
    const baseAng = (k / 8) * TAU + t * 0.42 * rotDir;
    const rMount = 158 + recoil;
    const isCyan = k % 2 === 0;
    const accent = isCyan ? C_CYAN : C_MAG;

    ctx.save();
    ctx.rotate(baseAng);
    ctx.translate(rMount, 0);

    // Twin chrome hydraulic piston rods
    ctx.fillStyle = C_SILVER;
    ctx.strokeStyle = C_INK;
    ctx.lineWidth = 3.0;
    for (const pyOff of [-15, 15]) {
      ctx.fillRect(-40, pyOff - 4, 44, 8);
      ctx.strokeRect(-40, pyOff - 4, 44, 8);
    }

    const pylonBody = () => {
      ctx.beginPath();
      ctx.moveTo(-10, -31);
      ctx.lineTo(38, -37);
      ctx.lineTo(80, -22);
      ctx.lineTo(112, -10);
      ctx.lineTo(88, 0);
      ctx.lineTo(112, 10);
      ctx.lineTo(80, 22);
      ctx.lineTo(38, 37);
      ctx.lineTo(-10, 31);
      ctx.lineTo(-20, 0);
      ctx.closePath();
    };
    pylonBody();
    ctx.fillStyle = C_INK;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-5, -24); ctx.lineTo(36, -30); ctx.lineTo(76, -17); ctx.lineTo(66, -2); ctx.lineTo(-7, -2);
    ctx.closePath();
    ctx.fillStyle = C_SILVER;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-5, 24); ctx.lineTo(36, 30); ctx.lineTo(76, 17); ctx.lineTo(66, 2); ctx.lineTo(-7, 2);
    ctx.closePath();
    ctx.fillStyle = C_PLUM;
    ctx.fill();

    for (let c = 0; c < 4; c++) {
      const cxR = 12 + c * 14;
      ctx.fillStyle = accent;
      ctx.fillRect(cxR, -21, 7, 42);
      ctx.fillStyle = C_WHITE;
      ctx.fillRect(cxR + 1.5, -17, 3.5, 14);
      ctx.strokeStyle = C_INK;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(cxR, -21, 7, 42);
    }

    ctx.fillStyle = C_INK;
    ctx.beginPath();
    ctx.moveTo(0, -10); ctx.lineTo(9, 0); ctx.lineTo(0, 10); ctx.lineTo(-9, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = C_SILVER;
    ctx.lineWidth = 2.0;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(72, -9); ctx.lineTo(106, 0); ctx.lineTo(72, 9);
    ctx.closePath();
    ctx.fillStyle = accent;
    ctx.fill();

    ctx.restore();

    const rTipIn = rMount - 18;
    const rTipOut = rMount + 104;
    prongTips.push({
      ix: Math.cos(baseAng) * rTipIn,
      iy: Math.sin(baseAng) * rTipIn,
      ox: Math.cos(baseAng) * rTipOut,
      oy: Math.sin(baseAng) * rTipOut,
      isCyan,
    });
  }

  // --- E) Unstable Singularity Heart ---
  const coreR = 68 + 12 * overload;
  const rg = ctx.createRadialGradient(0, 0, 6, 0, 0, coreR * 1.35);
  rg.addColorStop(0, C_WHITE);
  rg.addColorStop(0.38, C_CYAN);
  rg.addColorStop(0.74, 'rgba(255,56,176,0.72)');
  rg.addColorStop(1, 'rgba(255,56,176,0)');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(0, 0, coreR * 1.35, 0, TAU);
  ctx.fill();

  for (let k = 0; k < 8; k++) {
    const pt = prongTips[k];
    drawSakugaLightning(ctx, 0, 0, pt.ix, pt.iy, {
      segs: 6, amp: 16, wMax: 11, seed: 70 + k * 11, t,
      colOuter: pt.isCyan ? C_CYAN : C_MAG, colShadow: pt.isCyan ? C_MAG : C_CYAN, branches: 1, spurs: true,
    });
  }

  drawGothicCross2D(ctx, 0, 0, 64 + 6 * Math.sin(t * 18), -t * 1.4 * rotDir, C_CYAN);

  ctx.restore();
  return prongTips;
}

// ---------------------------------------------------------------------------
// 10. Intricate 2D-Illustrated 「女武神巨型曲面处刑链锯圣钳」
//     (Bold 9-Tooth Ferocious Gothic Raptor Ripper Fangs + Secondary Micro-Chain +
//      Optional Seamless Curved Blast-Shroud for Beat 4b Camera Clamp!)
// ---------------------------------------------------------------------------
export function draw2DGothicChainsawJaw(ctx, {
  x = 0,
  y = 0,
  len = 960,
  thick = 165,
  arch = -95,
  rot = 0,
  flipTeeth = 1,
  t = 0,
  rpm = 12,
  accent = C_CYAN,
  accentAlt = C_MAG,
  drawHilt = true,
  shroudSide = null, // 'top' | 'bottom' | null — seamlessly seals viewport behind curved jaw!
} = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  const dir = flipTeeth;
  const pCut0 = [0, dir * thick * 0.32];
  const pCut1 = [len * 0.34, arch * 0.85 + dir * thick * 0.42];
  const pCut2 = [len * 0.72, arch * 0.92 + dir * thick * 0.30];
  const pCut3 = [len, arch * 0.35 + dir * thick * 0.04];

  const pBack0 = [-24, -dir * thick * 0.68];
  const pBack1 = [len * 0.30, arch * 1.15 - dir * thick * 0.64];
  const pBack2 = [len * 0.68, arch * 1.05 - dir * thick * 0.40];
  const pBack3 = [len * 0.98, arch * 0.35 - dir * thick * 0.14];

  // --- 0) Optional Seamless Curved Gothic Blast-Shroud (for Beat 4b Camera-Lens Clamp!) ---
  if (shroudSide) {
    const farY = shroudSide === 'top' ? -520 : 520;
    const shroudPath = () => {
      ctx.beginPath();
      ctx.moveTo(pBack0[0] - 80, farY);
      ctx.lineTo(pBack3[0] + 80, farY);
      ctx.lineTo(pBack3[0] + 80, pBack3[1]);
      ctx.bezierCurveTo(pBack2[0], pBack2[1], pBack1[0], pBack1[1], pBack0[0], pBack0[1]);
      ctx.lineTo(pBack0[0] - 80, pBack0[1]);
      ctx.closePath();
    };
    fillClippedTone(ctx, shroudPath, {
      baseFill: C_INK,
      toneCol: 'rgba(94,62,196,0.34)',
      angle: 0.72,
      spacing: 16,
      lineW: 6,
      bbox: [-100, -520, len + 200, 1040],
    });
    // Vertical hydraulic lock pillars along blast shroud
    for (let p = 0; p < 4; p++) {
      const u = 0.18 + p * 0.22;
      const b = evalCubic(pBack0, pBack1, pBack2, pBack3, u);
      const hDir = shroudSide === 'top' ? -1 : 1;
      ctx.fillStyle = C_PLUM;
      ctx.fillRect(b.x - 24, b.y, 48, hDir * 360);
      ctx.fillStyle = C_SILVER;
      ctx.fillRect(b.x - 10, b.y, 20, hDir * 360);
      ctx.strokeStyle = C_INK;
      ctx.lineWidth = 3.5;
      ctx.strokeRect(b.x - 24, b.y, 48, hDir * 360);
    }
  }

  // --- 1) Nose Drive Sprocket Star-Wheel at Tip ---
  {
    const tip = evalCubic(pCut0, pCut1, pCut2, pCut3, 0.96);
    const sr = thick * 0.34;
    ctx.save();
    ctx.translate(tip.x - tip.nx * dir * sr * 0.32, tip.y - tip.ny * dir * sr * 0.32);
    ctx.rotate(t * rpm * 1.4 * dir);
    ctx.beginPath();
    const NT = 9;
    for (let k = 0; k < NT; k++) {
      const a0 = (k / NT) * TAU, a1 = ((k + 0.52) / NT) * TAU, a2 = ((k + 0.82) / NT) * TAU;
      const p0x = Math.cos(a0) * sr * 0.68, p0y = Math.sin(a0) * sr * 0.68;
      if (k === 0) ctx.moveTo(p0x, p0y); else ctx.lineTo(p0x, p0y);
      ctx.lineTo(Math.cos(a1) * sr * 1.32, Math.sin(a1) * sr * 1.32);
      ctx.lineTo(Math.cos(a2) * sr * 0.72, Math.sin(a2) * sr * 0.72);
    }
    ctx.closePath();
    ctx.fillStyle = C_SILVER;
    ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = C_INK;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, sr * 0.38, 0, TAU);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // --- 2) BOLD, FEROCIOUS 2D MECHA RAPTOR-CHAINSAW RIPPER FANGS! ---
  // Fewer, much larger, multi-beveled ripper teeth (step ~ 92px, height ~ 0.66*thick) so every fang is iconic!
  const nTeeth = Math.max(8, Math.round(len / 92));
  const shift = fract(t * rpm * 0.15);
  for (let pass = 0; pass < 4; pass++) {
    // pass 0: heavy obsidian casing, pass 1: pearl-silver razor blade bevel,
    // pass 2: glowing cyan/magenta gullet plasma edge, pass 3: dark rivet pins
    ctx.beginPath();
    for (let i = -1; i <= nTeeth; i++) {
      const uA = (i + shift) / nTeeth;
      const uB = (i + shift + 0.84) / nTeeth;
      if (uB <= 0.03 || uA >= 0.96) continue;
      const ucA = clamp(uA, 0.02, 0.95);
      const ucB = clamp(uB, 0.02, 0.95);
      if (ucB - ucA < 0.02) continue;
      const uHook = lerp(ucA, ucB, 0.80);
      const uMid = lerp(ucA, ucB, 0.38);

      const sA = evalCubic(pCut0, pCut1, pCut2, pCut3, ucA);
      const sB = evalCubic(pCut0, pCut1, pCut2, pCut3, ucB);
      const sH = evalCubic(pCut0, pCut1, pCut2, pCut3, uHook);
      const sM = evalCubic(pCut0, pCut1, pCut2, pCut3, uMid);

      const taper = 0.65 + 0.35 * Math.sin(Math.PI * clamp(uMid, 0.05, 0.95));
      const th = thick * 0.66 * taper;
      const outX = sH.nx * dir, outY = sH.ny * dir;

      if (pass === 0) {
        ctx.moveTo(sA.x - outX * 14, sA.y - outY * 14);
        ctx.lineTo(sA.x + outX * (th * 0.34), sA.y + outY * (th * 0.34)); // Aggressive depth-raker spike!
        ctx.lineTo(sM.x + outX * (th * 0.20), sM.y + outY * (th * 0.20)); // Curved gullet notch
        ctx.lineTo(sH.x + outX * th + sH.ux * th * 0.56, sH.y + outY * th + sH.uy * th * 0.56); // Swept raptor fang tip!
        ctx.lineTo(sB.x + outX * (th * 0.32), sB.y + outY * (th * 0.32));
        ctx.lineTo(sB.x - outX * 14, sB.y - outY * 14);
        ctx.closePath();
      } else if (pass === 1) {
        ctx.moveTo(sM.x + outX * (th * 0.26), sM.y + outY * (th * 0.26));
        ctx.lineTo(sH.x + outX * (th * 0.90) + sH.ux * th * 0.48, sH.y + outY * (th * 0.90) + sH.uy * th * 0.48);
        ctx.lineTo(sB.x + outX * (th * 0.34), sB.y + outY * (th * 0.34));
        ctx.closePath();
      } else if (pass === 2) {
        ctx.moveTo(sA.x + outX * 4, sA.y + outY * 4);
        ctx.lineTo(sA.x + outX * (th * 0.28), sA.y + outY * (th * 0.28));
        ctx.lineTo(sM.x + outX * (th * 0.16), sM.y + outY * (th * 0.16));
        ctx.closePath();
      } else {
        const rx = sM.x + outX * (th * 0.10), ry = sM.y + outY * (th * 0.10);
        ctx.moveTo(rx + 4, ry);
        ctx.arc(rx, ry, 4.2, 0, TAU);
      }
    }
    if (pass === 0) {
      ctx.fillStyle = C_INK;
      ctx.fill();
    } else if (pass === 1) {
      ctx.fillStyle = C_SILVER;
      ctx.fill();
    } else if (pass === 2) {
      ctx.fillStyle = accent;
      ctx.fill();
    } else {
      ctx.fillStyle = C_WHITE;
      ctx.fill();
    }
  }

  // --- 3) Curved Main Obsidian Guide-Blade Chassis + Screen-Toned Mid-Plate + Silver Cowling ---
  const chassisPath = () => {
    ctx.beginPath();
    ctx.moveTo(pCut0[0], pCut0[1]);
    ctx.bezierCurveTo(pCut1[0], pCut1[1], pCut2[0], pCut2[1], pCut3[0], pCut3[1]);
    ctx.lineTo(pBack3[0], pBack3[1]);
    ctx.bezierCurveTo(pBack2[0], pBack2[1], pBack1[0], pBack1[1], pBack0[0], pBack0[1]);
    ctx.closePath();
  };
  chassisPath();
  ctx.fillStyle = C_INK;
  ctx.fill();

  const midPlate = () => {
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const u = i / 20;
      const c = evalCubic(pCut0, pCut1, pCut2, pCut3, u);
      const b = evalCubic(pBack0, pBack1, pBack2, pBack3, u);
      const px = lerp(c.x, b.x, 0.18), py = lerp(c.y, b.y, 0.18);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    for (let i = 20; i >= 0; i--) {
      const u = i / 20;
      const c = evalCubic(pCut0, pCut1, pCut2, pCut3, u);
      const b = evalCubic(pBack0, pBack1, pBack2, pBack3, u);
      const px = lerp(c.x, b.x, 0.62), py = lerp(c.y, b.y, 0.62);
      ctx.lineTo(px, py);
    }
    ctx.closePath();
  };
  fillClippedTone(ctx, midPlate, {
    baseFill: C_PLUM,
    toneCol: 'rgba(122,254,244,0.28)',
    angle: -0.45,
    spacing: 8,
    lineW: 2.6,
    bbox: [-40, -320, len + 80, 640],
  });

  ctx.beginPath();
  for (let i = 0; i <= 20; i++) {
    const u = i / 20;
    const c = evalCubic(pCut0, pCut1, pCut2, pCut3, u);
    const b = evalCubic(pBack0, pBack1, pBack2, pBack3, u);
    const stepIn = (u > 0.40 && u < 0.58) ? 0.68 : 0.55;
    const px = lerp(c.x, b.x, stepIn), py = lerp(c.y, b.y, stepIn);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  for (let i = 20; i >= 0; i--) {
    const u = i / 20;
    const c = evalCubic(pCut0, pCut1, pCut2, pCut3, u);
    const b = evalCubic(pBack0, pBack1, pBack2, pBack3, u);
    const px = lerp(c.x, b.x, 0.93), py = lerp(c.y, b.y, 0.93);
    ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = C_SILVER;
  ctx.fill();
  ctx.lineWidth = 3.8;
  ctx.strokeStyle = C_INK;
  ctx.stroke();

  // --- 4) Glowing Plasma Fuller Busbar + 5 Angled Exhaust Louver Vents + Black Diamond Studs ---
  ctx.beginPath();
  for (let i = 0; i <= 20; i++) {
    const u = 0.05 + 0.88 * (i / 20);
    const c = evalCubic(pCut0, pCut1, pCut2, pCut3, u);
    const b = evalCubic(pBack0, pBack1, pBack2, pBack3, u);
    const px = lerp(c.x, b.x, 0.22), py = lerp(c.y, b.y, 0.22);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = accent;
  ctx.lineWidth = Math.max(6, thick * 0.07);
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.strokeStyle = C_WHITE;
  ctx.lineWidth = Math.max(2.2, thick * 0.028);
  ctx.stroke();

  for (let v = 0; v < 5; v++) {
    const u = 0.16 + v * 0.15;
    const c = evalCubic(pCut0, pCut1, pCut2, pCut3, u);
    const b = evalCubic(pBack0, pBack1, pBack2, pBack3, u);
    const vx = lerp(c.x, b.x, 0.43), vy = lerp(c.y, b.y, 0.43);
    const ang = Math.atan2(c.uy, c.ux) + dir * 0.55;
    ctx.save();
    ctx.translate(vx, vy);
    ctx.rotate(ang);
    ctx.fillStyle = C_INK;
    ctx.fillRect(-15, -6.5, 30, 13);
    ctx.fillStyle = v % 2 === 0 ? accent : accentAlt;
    ctx.fillRect(-11, -3.5, 22, 7);
    ctx.restore();

    const dxS = lerp(c.x, b.x, 0.76), dyS = lerp(c.y, b.y, 0.76);
    ctx.save();
    ctx.translate(dxS, dyS);
    ctx.rotate(Math.atan2(c.uy, c.ux));
    ctx.fillStyle = C_INK;
    ctx.beginPath();
    ctx.moveTo(-10, 0); ctx.lineTo(0, -6.5); ctx.lineTo(10, 0); ctx.lineTo(0, 6.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  if (drawHilt) {
    const hBase = evalCubic(pCut0, pCut1, pCut2, pCut3, 0.11);
    const bBase = evalCubic(pBack0, pBack1, pBack2, pBack3, 0.11);
    const hx = lerp(hBase.x, bBase.x, 0.55), hy = lerp(hBase.y, bBase.y, 0.55);

    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(Math.atan2(hBase.uy, hBase.ux));
    ctx.fillStyle = C_INK;
    ctx.fillRect(-48, -24, 96, 48);
    ctx.fillStyle = C_SILVER;
    ctx.fillRect(-40, -15, 80, 15);
    ctx.fillStyle = accentAlt;
    ctx.fillRect(-34, 4, 66, 8);
    ctx.restore();

    drawGothicCross2D(ctx, hx - 12, hy, thick * 0.38, 0.15 * dir, accent);
  }

  ctx.restore();
}
