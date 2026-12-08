// V5.3 Calm, Poised, High-Swept Gothic-Cyberpunk Valkyrie Chainsaw-Wings:
// - Slow, weighty, regal breathing hover (~6.5s slow cycle, zero frantic beat-flapping or jittery blade buzz in S07!)
// - Painted lineless flat-shaded Gothic-Cyberpunk mecha sprites (matte charcoal-plum, pearl-lavender silver, black diamond studs,
//   silver gothic crosses, glowing ice-cyan 4-point diamond reactor) + smooth motorized pearl-silver/obsidian chainsaw teeth!
import { TAU, rad, lerp, clamp, sstep, easeOut, vnoise } from '../core.js';
import * as D from '../draw.js';

const C_OBS = '#1B1629';
const C_PLUM = '#2F2844';
const C_SILVER = '#EAE6FA';
const C_LILAC = '#B9B2D8';
const C_WHITE = '#FFFFFF';
const C_CYAN = '#7AFEF4';
const C_MAG = '#FF44B4';

const fract = (x) => x - Math.floor(x);

const BLADE_CURVE = [
  [295, 153],
  [425, 147],
  [515, 144],
  [604, 140],
  [694, 132],
  [783, 123],
  [873, 110],
  [962, 92],
  [1055, 48],
];

const CURVE_LUT = (() => {
  const segs = [];
  let total = 0;
  for (let i = 0; i < BLADE_CURVE.length - 1; i++) {
    const [x0, y0] = BLADE_CURVE[i];
    const [x1, y1] = BLADE_CURVE[i + 1];
    const dx = x1 - x0, dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    const nx = -dy / len, ny = dx / len;
    segs.push({ x0, y0, dx, dy, len, ux: dx / len, uy: dy / len, nx, ny, s0: total });
    total += len;
  }
  return { segs, total };
})();

function sampleBladeEdge(u) {
  const dist = clamp(u, 0, 1) * CURVE_LUT.total;
  const { segs } = CURVE_LUT;
  let seg = segs[segs.length - 1];
  for (let i = 0; i < segs.length; i++) {
    if (dist <= segs[i].s0 + segs[i].len || i === segs.length - 1) {
      seg = segs[i];
      break;
    }
  }
  const f = clamp((dist - seg.s0) / seg.len, 0, 1);
  return {
    x: seg.x0 + seg.dx * f,
    y: seg.y0 + seg.dy * f,
    ux: seg.ux,
    uy: seg.uy,
    nx: seg.nx,
    ny: seg.ny,
  };
}

// Calm, Slow-Breathing Translucent Anime Hard-Light Energy Plume
function drawAnimeEnergyPlume(ctx, len, width, col, t) {
  ctx.save();
  const pulse = 0.80 + 0.12 * Math.sin(t * 1.35 + len * 0.015);
  ctx.globalAlpha *= pulse;

  const g = ctx.createLinearGradient(30, 0, len, width * 0.32);
  if (col === 'mag') {
    g.addColorStop(0, 'rgba(255, 68, 180, 0.72)');
    g.addColorStop(0.55, 'rgba(218, 105, 255, 0.38)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  } else {
    g.addColorStop(0, 'rgba(122, 254, 244, 0.78)');
    g.addColorStop(0.58, 'rgba(148, 220, 255, 0.42)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  }

  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(36, 4);
  ctx.quadraticCurveTo(len * 0.44, -width * 0.50, len, -width * 0.06);
  ctx.quadraticCurveTo(len * 0.66, width * 0.48, len * 0.32, width * 0.54);
  ctx.quadraticCurveTo(len * 0.14, width * 0.38, 36, 14);
  ctx.closePath();
  ctx.fill();

  const qg = ctx.createLinearGradient(45, 0, len * 0.90, 0);
  qg.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  qg.addColorStop(0.7, col === 'mag' ? 'rgba(255, 145, 220, 0.60)' : 'rgba(122, 254, 244, 0.68)');
  qg.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.strokeStyle = qg;
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(45, 8);
  ctx.quadraticCurveTo(len * 0.48, -width * 0.12, len * 0.92, -width * 0.05);
  ctx.stroke();

  ctx.restore();
}

function pLeadX(pA, pH, k, th) {
  return lerp(pA.x + pA.nx * 2.5, pH.x + pH.nx * th * 0.78, k);
}
function pLeadY(pA, pA_ny, pH, k, th) {
  return lerp(pA.y + pA_ny * 2.5, pH.y + pH.ny * th * 0.78, k);
}

// Draws ONE Curved Gothic-Cyberpunk Katana-Chainsaw Feather Blade (rock-steady frame + smooth continuous chain drive!)
export function drawValkyrieChainsawBlade(ctx, wingRig, t, {
  bladeScale = 1,
  rpm = 8.5,
  accent = 'cyan',
  sparks = false,
  vibrate = false,
} = {}) {
  ctx.save();
  ctx.scale(bladeScale, bladeScale);
  const buzz = vibrate ? Math.sin(t * 110 + rpm * 1.7) * 0.35 : 0;
  ctx.translate(-68, -72 + buzz);

  const glowCol = accent === 'mag' ? C_MAG : C_CYAN;
  const toothCount = 17;
  const shift = fract(t * rpm * 0.14);

  // 1) Tucked Gothic-Silver & Obsidian Nose-Sprocket Saw-Wheel near swept katana tip
  {
    ctx.save();
    ctx.translate(976, 76);
    ctx.rotate(t * rpm * 0.85);
    const sr = 31;
    ctx.fillStyle = C_OBS;
    ctx.beginPath();
    const NT = 10;
    for (let k = 0; k < NT; k++) {
      const a0 = (k / NT) * TAU, a1 = ((k + 0.56) / NT) * TAU, a2 = ((k + 0.84) / NT) * TAU;
      ctx.lineTo(Math.cos(a0) * sr * 0.70, Math.sin(a0) * sr * 0.70);
      ctx.lineTo(Math.cos(a1) * sr * 1.24, Math.sin(a1) * sr * 1.24);
      ctx.lineTo(Math.cos(a2) * sr * 0.74, Math.sin(a2) * sr * 0.74);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = C_SILVER;
    ctx.beginPath();
    for (let k = 0; k < NT; k++) {
      const a0 = ((k + 0.18) / NT) * TAU, a1 = ((k + 0.56) / NT) * TAU, a2 = ((k + 0.74) / NT) * TAU;
      ctx.moveTo(Math.cos(a0) * sr * 0.80, Math.sin(a0) * sr * 0.80);
      ctx.lineTo(Math.cos(a1) * sr * 1.24, Math.sin(a1) * sr * 1.24);
      ctx.lineTo(Math.cos(a2) * sr * 0.82, Math.sin(a2) * sr * 0.82);
      ctx.closePath();
    }
    ctx.fill();
    ctx.restore();
  }

  // 2) Recessed Motorized Chainsaw Track & Hooked Silver-Obsidian Saw-Teeth
  {
    ctx.fillStyle = C_OBS;
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) {
      const s = sampleBladeEdge(i / 16);
      const px = s.x - s.nx * 7, py = s.y - s.ny * 7;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    for (let i = 16; i >= 0; i--) {
      const s = sampleBladeEdge(i / 16);
      const env = Math.sin(Math.PI * clamp(i / 16, 0.04, 0.96));
      const out = 6.5 + 4.5 * env;
      ctx.lineTo(s.x + s.nx * out, s.y + s.ny * out);
    }
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = glowCol;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) {
      const s = sampleBladeEdge(i / 16);
      const px = s.x + s.nx * 5.2, py = s.y + s.ny * 5.2;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    for (let pass = 0; pass < 3; pass++) {
      ctx.fillStyle = pass === 0 ? C_OBS : (pass === 1 ? C_SILVER : glowCol);
      ctx.beginPath();
      for (let i = -1; i < toothCount; i++) {
        const uA = (i + shift) / toothCount;
        const uB = (i + shift + 0.80) / toothCount;
        if (uB <= 0.02 || uA >= 0.98) continue;
        const ucA = clamp(uA, 0.01, 0.99);
        const ucB = clamp(uB, 0.01, 0.99);
        if (ucB - ucA < 0.014) continue;
        const uMid = 0.5 * (ucA + ucB);
        const uHook = clamp(ucA + (ucB - ucA) * 0.76, 0.01, 0.99);
        const env = 0.58 + 0.42 * Math.sin(Math.PI * clamp(uMid, 0.03, 0.97));
        const th = 26.0 * env;

        const pA = sampleBladeEdge(ucA);
        const pB = sampleBladeEdge(ucB);
        const pH = sampleBladeEdge(uHook);
        const pM = sampleBladeEdge(uMid);

        if (pass === 0) {
          ctx.moveTo(pA.x - pA.nx * 7, pA.y - pA.ny * 7);
          ctx.lineTo(pH.x + pH.nx * th + pH.ux * th * 0.45, pH.y + pH.ny * th + pH.uy * th * 0.45);
          ctx.lineTo(pM.x + pM.nx * (th * 0.42), pM.y + pM.ny * (th * 0.42));
          ctx.lineTo(pB.x - pB.nx * 7, pB.y - pB.ny * 7);
          ctx.closePath();
        } else if (pass === 1) {
          const pLead = sampleBladeEdge(clamp(ucA + (ucB - ucA) * 0.24, 0.01, 0.99));
          ctx.moveTo(pLead.x + pLead.nx * 3.0, pLead.y + pLead.ny * 3.0);
          ctx.lineTo(pH.x + pH.nx * (th * 0.96) + pH.ux * th * 0.43, pH.y + pH.ny * (th * 0.96) + pH.uy * th * 0.43);
          ctx.lineTo(pM.x + pM.nx * (th * 0.50), pM.y + pM.ny * (th * 0.50));
          ctx.closePath();
        } else {
          ctx.moveTo(pA.x + pA.nx * 2.5, pA.y + pA.ny * 2.5);
          ctx.lineTo(pLeadX(pA, pH, 0.50, th), pLeadY(pA, pA.ny, pH, 0.50, th));
          ctx.lineTo(pM.x + pM.nx * 4.0, pM.y + pM.ny * 4.0);
          ctx.closePath();
        }
      }
      ctx.fill();
    }
  }

  // 3) High-Res Lineless Flat-Shaded Illustrated Gothic-Cyber Katana-Feather Sprite ON TOP
  if (wingRig && wingRig.blade) {
    ctx.drawImage(wingRig.blade, 0, 0, 1120, 160);
  } else {
    ctx.fillStyle = C_PLUM;
    ctx.beginPath();
    ctx.moveTo(40, 50); ctx.lineTo(1110, 14); ctx.lineTo(980, 92); ctx.lineTo(330, 150);
    ctx.closePath(); ctx.fill();
  }

  // 4) Gentle Traveling Light Glint along the painted cyan plasma channel (+ optional close-up sparks)
  {
    const uPulse = fract(t * 0.85 + rpm * 0.09);
    const x0 = lerp(375, 920, uPulse);
    const y0 = lerp(124, 70, uPulse);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pg = ctx.createLinearGradient(x0 - 58, y0 + 5, x0 + 68, y0 - 6);
    pg.addColorStop(0, 'rgba(122,254,244,0)');
    pg.addColorStop(0.5, 'rgba(255,255,255,0.68)');
    pg.addColorStop(1, 'rgba(122,254,244,0)');
    ctx.strokeStyle = pg;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(x0 - 52, y0 + 5);
    ctx.lineTo(x0 + 60, y0 - 5.5);
    ctx.stroke();

    if (sparks) {
      for (let s = 0; s < 4; s++) {
        const ph = fract(t * (2.1 + s * 0.31) + s * 0.29);
        const su = clamp(0.18 + ((s * 0.27 + 0.11) % 0.72) + ph * 0.14, 0.05, 0.96);
        const ep = sampleBladeEdge(su);
        const sx = ep.x + ep.ux * ph * 56 + ep.nx * (18 + ph * 26);
        const sy = ep.y + ep.uy * ph * 56 + ep.ny * (18 + ph * 26);
        ctx.globalAlpha = (1 - ph) * 0.82;
        ctx.strokeStyle = s % 3 === 0 ? C_WHITE : (s % 2 === 0 ? C_CYAN : C_MAG);
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + ep.ux * 28 * (1 - ph * 0.4), sy + ep.uy * 28 * (1 - ph * 0.4) + 3);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  ctx.restore();
}

// Calm, Slow-Turning Gothic-Cyber Diamond Halo Ring centered on (333.5, 101.7)
function drawDiamondCoreHalo(ctx, t, unfold = 1) {
  if (unfold <= 0.08) return;
  ctx.save();
  ctx.translate(333.5, 101.7);
  ctx.globalAlpha *= clamp(unfold * 1.15, 0, 1);

  ctx.save();
  ctx.rotate(-t * 0.32);
  ctx.strokeStyle = 'rgba(122, 254, 244, 0.76)';
  ctx.lineWidth = 2.8;
  ctx.setLineDash([30, 14, 9, 14]);
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = C_SILVER;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU;
    ctx.save();
    ctx.translate(Math.cos(a) * 62, Math.sin(a) * 62);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, -5.5); ctx.lineTo(6.5, 0); ctx.lineTo(0, 5.5); ctx.lineTo(-6.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const pulse = 0.84 + 0.14 * Math.sin(t * 1.75);
  const rOuter = 48 * pulse;
  const fg = ctx.createRadialGradient(0, 0, 2, 0, 0, rOuter);
  fg.addColorStop(0, 'rgba(255, 255, 255, 0.70)');
  fg.addColorStop(0.45, 'rgba(122, 254, 244, 0.38)');
  fg.addColorStop(1, 'rgba(122, 254, 244, 0)');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.arc(0, 0, rOuter, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawSingleValkyrieWing(ctx, wingRig, {
  unfold = 1,
  t = 0,
  sparks = false,
  vibrate = false,
  rpmScale = 1.0,
  echelon = null,
  plumes = null,
} = {}) {
  ctx.save();
  ctx.translate(-16, -421);

  const ECHELON = echelon || [
    { sx: 615, sy: 198, sc: 0.90, angFold:   4, angOpen:  21, rpm: 7.2, acc: 'cyan' },
    { sx: 515, sy: 166, sc: 1.00, angFold:  14, angOpen:  40, rpm: 8.0, acc: 'mag'  },
    { sx: 430, sy: 140, sc: 0.92, angFold:  24, angOpen:  59, rpm: 7.6, acc: 'cyan' },
    { sx: 365, sy: 125, sc: 0.82, angFold:  34, angOpen:  78, rpm: 8.4, acc: 'mag'  },
    { sx: 320, sy: 140, sc: 0.70, angFold:  44, angOpen:  96, rpm: 8.8, acc: 'cyan' },
  ];

  const PLUMES = plumes || [
    { sx: 568, sy: 184, ang: 30, len: 760, w: 108, col: 'cyan' },
    { sx: 472, sy: 154, ang: 49, len: 730, w: 112, col: 'mag'  },
    { sx: 396, sy: 134, ang: 68, len: 650, w: 100, col: 'cyan' },
    { sx: 342, sy: 134, ang: 87, len: 550, w:  88, col: 'mag'  },
  ];

  if (unfold > 0.22) {
    const plumeA = sstep(0.22, 0.75, unfold);
    for (const p of PLUMES) {
      ctx.save();
      ctx.globalAlpha *= plumeA;
      ctx.translate(p.sx, p.sy);
      // Very slow, poised feather breathing (~6.5s period, < 0.4 deg sway)
      ctx.rotate(rad(p.ang * unfold + Math.sin(t * 0.96 + p.ang * 0.05) * 0.38));
      drawAnimeEnergyPlume(ctx, p.len, p.w, p.col, t);
      ctx.restore();
    }
  }

  for (let i = ECHELON.length - 1; i >= 0; i--) {
    const b = ECHELON[i];
    const uB = easeOut(clamp((unfold - i * 0.06) / (1 - i * 0.06)), 2.5);
    // Calm, weighty, slow-breathing feather lag (~6.5s period, max ±0.55 deg)
    const breathWave = Math.sin(t * 0.96 - i * 0.42) * 0.55 * unfold;
    ctx.save();
    ctx.translate(b.sx, b.sy);
    ctx.rotate(rad(lerp(b.angFold, b.angOpen, uB) + breathWave));
    drawValkyrieChainsawBlade(ctx, wingRig, t + i * 0.19, {
      bladeScale: b.sc * (0.72 + 0.28 * uB),
      rpm: b.rpm * rpmScale,
      accent: b.acc,
      sparks,
      vibrate,
    });
    ctx.restore();
  }

  if (wingRig && wingRig.arch) {
    ctx.drawImage(wingRig.arch, 0, 0, 1099, 454);
  }

  drawDiamondCoreHalo(ctx, t, unfold);

  ctx.restore();
}

// S05 Hero Weapon Close-up: Unfolding & Chainsaw Showcase
export function drawChainsawWingCloseUp(ctx, { x, y, scale = 1, unfold = 1, t = 0, A = null }) {
  const wingRig = A?.wingRig || null;
  ctx.save();
  ctx.translate(x - 105, y + 235);
  ctx.scale(scale * 0.68, scale * 0.68);
  ctx.rotate(rad(-16 + (1 - unfold) * 16));

  const S05_ECHELON = [
    { sx: 615, sy: 198, sc: 0.88, angFold:  -2, angOpen:  14, rpm: 11.5, acc: 'cyan' },
    { sx: 515, sy: 166, sc: 0.98, angFold:   8, angOpen:  31, rpm: 12.5, acc: 'mag'  },
    { sx: 430, sy: 140, sc: 0.92, angFold:  18, angOpen:  48, rpm: 12.0, acc: 'cyan' },
    { sx: 365, sy: 125, sc: 0.82, angFold:  28, angOpen:  66, rpm: 13.0, acc: 'mag'  },
    { sx: 320, sy: 140, sc: 0.70, angFold:  38, angOpen:  84, rpm: 13.5, acc: 'cyan' },
  ];
  drawSingleValkyrieWing(ctx, wingRig, { unfold, t, sparks: true, vibrate: true, rpmScale: 1.0, echelon: S05_ECHELON });

  if (unfold > 0.42) {
    const ha = sstep(0.42, 0.80, unfold);
    ctx.save();
    ctx.globalAlpha = ha;
    ctx.translate(95, -455);
    ctx.rotate(rad(16));
    ctx.fillStyle = 'rgba(26, 21, 40, 0.88)';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(232, 0); ctx.lineTo(248, 16);
    ctx.lineTo(248, 68); ctx.lineTo(14, 68); ctx.lineTo(0, 54);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = C_CYAN;
    ctx.fillRect(0, 0, 4, 54);
    ctx.fillStyle = C_MAG;
    ctx.fillRect(182, 0, 50, 3.5);

    ctx.font = `900 13px ${D.COND_FAMILY}`;
    ctx.fillStyle = C_LILAC;
    ctx.fillText('VALKYRIE // SAW-PLUME', 14, 21);

    const rpmVal = Math.floor(9400 + 380 * (0.5 + 0.5 * vnoise(t * 6, 5)));
    ctx.font = `900 26px ${D.COND_FAMILY}`;
    ctx.fillStyle = C_CYAN;
    ctx.fillText(`RPM ${rpmVal}`, 14, 52);

    for (let b = 0; b < 6; b++) {
      const bh = 10 + 22 * (0.5 + 0.5 * Math.sin(t * 9 + b * 1.3));
      ctx.fillStyle = b > 3 ? C_MAG : C_CYAN;
      ctx.fillRect(178 + b * 9, 54 - bh, 5.5, bh);
    }
    ctx.restore();
  }

  ctx.restore();
}

// S07 Full-Body Twin Soaring Gothic-Cyberpunk Valkyrie Chainsaw-Wings (Poised, Calm, Regal Hover!)
export function drawTwinChainsawWings(ctx, { cx, cy, scale = 1, unfold = 1, flapDeg = 0, t = 0, A = null }) {
  const wingRig = A?.wingRig || null;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  if (unfold > 0.35 && wingRig && wingRig.arch) {
    const subA = 0.58 * sstep(0.35, 0.85, unfold);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.globalAlpha *= subA;
      ctx.scale(side, 1);
      ctx.translate(56, -8);
      ctx.rotate(rad(-42 * unfold + flapDeg * 0.5));
      ctx.scale(0.36, 0.36);
      ctx.drawImage(wingRig.arch, -16, -421, 1099, 454);
      ctx.restore();
    }
  }

  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.translate(84, 58);
    const openTilt = lerp(8, -21, unfold) + flapDeg;
    ctx.rotate(rad(openTilt));
    const ws = 0.56 * (0.82 + 0.18 * unfold);
    ctx.scale(ws, ws);

    drawSingleValkyrieWing(ctx, wingRig, {
      unfold,
      t: t + (side > 0 ? 0.25 : 0),
      sparks: false,
      vibrate: false,
      rpmScale: 0.85,
    });
    ctx.restore();
  }

  ctx.restore();
}
