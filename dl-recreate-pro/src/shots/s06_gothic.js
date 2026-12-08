// S06 「不稳定发电机 GENERATOR」纯二维精密代码建模 & 高燃作画转场 (V2 Studio Polish)   t = 5.0 .. 6.5 s (frames 151-195)
// Pure 2D Anime Cel-Illustration & Sakuga VFX (zero 3D meshes, zero naive geometric primitives!):
// - Beat 1 (151-160): Valkyrie Wing + Shoulder Generator Core diving out of lavender halftone sky with S-curve plasma streams
// - Beat 2 (161-166): Razor-sharp 40-part 2D Gothic Generator Core + braided power conduits + hydraulic pylon overload
// - Beat 3 (167-181): Twin Giant Curved 2D Gothic Raptor-Chainsaw Jaws hinged on Generator Reactor ripping open dimensional chasm
// - Beat 4 (182-189): S-curved variable-width cel-plasma torrent & Twin Blast-Shroud Chainsaw-Jaws clamping shut onto lens
// - Beat 5 (190-195): Diagonal-slash Sakuga Impact Frame + Calligraphic Pinch-and-Swell "W" Superconductor Plasma Cleave

import { clamp, lerp, seg, sstep, easeOut, easeIn, vnoise, hash1, TAU, rad, W, H } from '../core.js';
import { addBand } from '../fx.js';
import { kf, kfl } from './s05_util.js';
import { drawValkyrieChainsawBlade } from './s05_wing_saw.js';
import * as D from '../draw.js';
import {
  C_INK, C_PLUM, C_VIOLET, C_LILAC, C_SILVER, C_WHITE, C_CYAN, C_MAG, C_LAV_SKY,
  fillClippedTone,
  drawSakugaLightning,
  drawBraidedConduit,
  drawSakugaPlasmaStream,
  drawCelPlasmaSplash,
  drawYutaponFragment,
  drawGothicCross2D,
  draw2DGothicGeneratorCore,
  draw2DGothicChainsawJaw,
} from './s06_art.js';

const fr = (n) => (n - 1) / 30;

const DEBRIS = Array.from({ length: 28 }, (_, i) => ({
  x: 40 + hash1(i * 7 + 11) * 640,
  y: 90 + hash1(i * 7 + 12) * 1120,
  s: 12 + hash1(i * 7 + 13) * 24,
  r: hash1(i * 7 + 14) * TAU,
  kind: i % 3,
}));

const SPLASHES = Array.from({ length: 14 }, (_, i) => ({
  x: 50 + hash1(i * 11 + 201) * 620,
  y: 80 + hash1(i * 11 + 202) * 1100,
  sc: 0.44 + hash1(i * 11 + 203) * 0.68,
  rot: (hash1(i * 11 + 204) - 0.5) * 1.8,
  col: i % 3 === 0 ? C_CYAN : (i % 3 === 1 ? C_LILAC : '#FF7AD9'),
}));

function drawLavenderSkyBand(ctx, h, t, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#B574F4');
  g.addColorStop(0.58, '#DFBAFC');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, h);

  fillClippedTone(ctx, () => {
    ctx.beginPath();
    ctx.rect(0, 0, W, h * 0.72);
  }, {
    baseFill: null,
    toneCol: 'rgba(255,255,255,0.28)',
    angle: -0.52,
    spacing: 10,
    lineW: 2.4,
    bbox: [0, 0, W, h],
  });

  for (let i = 0; i < 11; i++) {
    const x0 = 42 + (i / 10) * 636 + 22 * vnoise(i * 3.1, 91);
    const lean = (x0 - 360) * 0.28;
    ctx.beginPath();
    const ptsL = [], ptsR = [];
    for (let j = 0; j <= 10; j++) {
      const u = j / 10;
      const y = h * (0.96 - u * 0.98);
      const x = x0 + lean * u + 11 * vnoise(u * 4.2 + i * 2.1 + t * 6.5, 92);
      const hw = (1 - u * 0.75) * (2.4 + (i % 3) * 1.1);
      ptsL.push([x - hw, y]);
      ptsR.push([x + hw, y]);
    }
    ptsL.forEach(([px, py], idx) => (idx ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    for (let idx = ptsR.length - 1; idx >= 0; idx--) ctx.lineTo(ptsR[idx][0], ptsR[idx][1]);
    ctx.closePath();
    ctx.fillStyle = i % 4 === 0 ? C_CYAN : 'rgba(255,255,255,0.92)';
    ctx.fill();
  }
  ctx.restore();
}

function drawDebrisField(ctx, t, zoom, alpha = 1, yMin = 0, count = 24) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  for (let i = 0; i < Math.min(count, DEBRIS.length); i++) {
    const d = DEBRIS[i];
    const x = 360 + (d.x - 360) * zoom;
    const y = 640 + (d.y - 640) * zoom;
    if (y < yMin || x < -90 || x > W + 90 || y > H + 90) continue;
    drawYutaponFragment(ctx, x, y, d.s * clamp(zoom, 0.7, 2.2), d.r + (t - 5.0) * 2.4 * (i % 2 ? 1 : -1), d.kind);
  }
  ctx.restore();
}

function drawSplashField(ctx, zoom, alpha = 1, count = 10) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  for (let i = 0; i < Math.min(count, SPLASHES.length); i++) {
    const sp = SPLASHES[i];
    const x = 360 + (sp.x - 360) * zoom;
    const y = 640 + (sp.y - 640) * zoom;
    drawCelPlasmaSplash(ctx, x, y, sp.sc * clamp(zoom, 0.8, 1.8), sp.rot, sp.col, C_WHITE);
  }
  ctx.restore();
}

function drawSakugaImpactRays(ctx, cx, cy, t, u) {
  ctx.save();
  ctx.translate(cx, cy);
  const N = 36;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU + u * 0.14 * (i % 2 ? 1 : -1);
    const wAng = 0.016 + 0.038 * hash1(i * 13 + 7);
    const rIn = 185 + 75 * hash1(i * 5 + 3) - 20 * u;
    const rOut = 980;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
    ctx.lineTo(Math.cos(a - wAng) * rOut, Math.sin(a - wAng) * rOut);
    ctx.lineTo(Math.cos(a + wAng) * rOut, Math.sin(a + wAng) * rOut);
    ctx.closePath();
    if (i % 6 === 0) ctx.fillStyle = C_INK;
    else if (i % 3 === 0) ctx.fillStyle = C_CYAN;
    else if (i % 4 === 1) ctx.fillStyle = 'rgba(255,56,176,0.68)';
    else ctx.fillStyle = C_WHITE;
    ctx.fill();
  }
  ctx.restore();
}

// Calligraphic Pinch-and-Swell 2D Anime Sakuga "W" Plasma Cleave (organic sharp lightning horns, zero ribbon tape!)
function drawCalligraphicWBolt(ctx, Wp, t, alpha = 1, impactMode = false) {
  ctx.save();
  ctx.globalAlpha *= alpha;

  const stepT = Math.floor(t * 28);
  const spine = [];
  for (let s = 0; s < Wp.length - 1; s++) {
    const [ax, ay] = Wp[s], [bx, by] = Wp[s + 1];
    const subN = 9;
    const vx = bx - ax, vy = by - ay, len = Math.hypot(vx, vy) || 1;
    const nx = -vy / len, ny = vx / len;
    for (let j = 0; j < subN; j++) {
      const u = j / subN;
      const env = Math.sin(Math.PI * u);
      const zig = ((j % 2 ? 1 : -1) * 15 + 18 * vnoise(s * 11 + j * 2.7 + stepT, 61)) * env;
      // Organic sakuga calligraphy: pinches razor-thin mid-flight and explodes wide near impact kinks!
      let wProfile;
      if (j === 0 && s > 0) wProfile = 116;
      else if (j === 4) wProfile = 22; // dramatic thin calligraphic waist!
      else if (j === 2 || j === 7) wProfile = 84;
      else wProfile = 48 + 30 * Math.abs(vnoise(s * 7 + j * 3.1, 77));

      spine.push({
        x: ax + vx * u + nx * zig,
        y: ay + vy * u + ny * zig,
        w: wProfile,
        horn: (j === 0 && s > 0) ? (s % 2 === 1 ? 1 : -1) : ((j === 2 || j === 7) ? (j === 2 ? 0.6 : -0.6) : 0),
      });
    }
  }
  spine.push({ x: Wp[Wp.length - 1][0], y: Wp[Wp.length - 1][1], w: 28, horn: 0 });

  for (let i = 0; i < spine.length; i++) {
    const p0 = spine[Math.max(0, i - 1)];
    const p1 = spine[Math.min(spine.length - 1, i + 1)];
    const dx = p1.x - p0.x, dy = p1.y - p0.y, l = Math.hypot(dx, dy) || 1;
    spine[i].ux = dx / l; spine[i].uy = dy / l;
    spine[i].nx = -dy / l; spine[i].ny = dx / l;
  }

  const traceW = (scaleW, offX = 0, offY = 0, withHorns = true) => {
    ctx.beginPath();
    for (let i = 0; i < spine.length; i++) {
      const p = spine[i];
      const hw = p.w * 0.5 * scaleW;
      const px = p.x + p.nx * hw + offX, py = p.y + p.ny * hw + offY;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      if (withHorns && p.horn > 0) {
        const sp = hw * 2.1 * p.horn;
        ctx.lineTo(px + p.nx * sp * 0.7 + p.ux * sp, py + p.ny * sp * 0.7 + p.uy * sp);
        ctx.lineTo(p.x + p.nx * hw * 0.55 + p.ux * hw * 0.35 + offX, p.y + p.ny * hw * 0.55 + p.uy * hw * 0.35 + offY);
      }
    }
    for (let i = spine.length - 1; i >= 0; i--) {
      const p = spine[i];
      const hw = p.w * 0.5 * scaleW;
      const px = p.x - p.nx * hw + offX, py = p.y - p.ny * hw + offY;
      ctx.lineTo(px, py);
      if (withHorns && p.horn < 0) {
        const sp = hw * 2.1 * Math.abs(p.horn);
        ctx.lineTo(px - p.nx * sp * 0.7 - p.ux * sp, py - p.ny * sp * 0.7 - p.uy * sp);
        ctx.lineTo(p.x - p.nx * hw * 0.55 - p.ux * hw * 0.35 + offX, p.y - p.ny * hw * 0.55 - p.uy * hw * 0.35 + offY);
      }
    }
    ctx.closePath();
  };

  if (impactMode) {
    // High-contrast 1-frame Sakuga Impact Flash: Cyan + Pure White negative-space plasma slash!
    traceW(1.32, -8, 6, true);
    ctx.fillStyle = C_MAG;
    ctx.fill();
    traceW(1.18, 0, 0, true);
    ctx.fillStyle = C_CYAN;
    ctx.fill();
    traceW(0.76, 0, 0, true);
    ctx.fillStyle = C_WHITE;
    ctx.fill();
    traceW(0.26, 0, 0, false);
    ctx.fillStyle = C_INK;
    ctx.fill();
  } else {
    // 1) Chromatic neon-magenta cel offset shadow
    traceW(1.26, 10, 7, true);
    ctx.fillStyle = 'rgba(255,56,176,0.68)';
    ctx.fill();

    // 2) Electric cyan plasma silhouette with clipped anime diagonal screen-tone stripes!
    fillClippedTone(ctx, () => traceW(1.15, 0, 0, true), {
      baseFill: '#AEFFF8',
      toneCol: '#1FDCEB',
      angle: -0.62,
      spacing: 8,
      lineW: 4.2,
      bbox: [-90, 110, 900, 980],
    });

    // 3) Crisp dark obsidian-plum sakuga ink core rim
    traceW(0.62, 0, 0, false);
    ctx.fillStyle = C_INK;
    ctx.fill();

    // 4) Blazing pure-white superconductor inner plasma vein
    traceW(0.38, 0, 0, false);
    ctx.fillStyle = C_WHITE;
    ctx.fill();
  }

  // Secondary crackling sakuga arcs & shattering Yutapon crystal bursts at the 3 "W" impact vertices!
  for (let i = 0; i < Wp.length - 1; i++) {
    drawSakugaLightning(ctx, Wp[i][0], Wp[i][1], Wp[i + 1][0], Wp[i + 1][1], {
      segs: 9, amp: 36, wMax: 18, seed: 510 + i * 29, t,
      colOuter: C_CYAN, colShadow: C_MAG, branches: 2, spurs: true,
    });
  }

  const vtxNodes = [[115, 965], [385, 320], [565, 990]];
  for (let v = 0; v < vtxNodes.length; v++) {
    const [vx, vy] = vtxNodes[v];
    // Needle sakuga impact star-glint + flying Yutapon debris cubes!
    ctx.save();
    ctx.translate(vx, vy);
    ctx.rotate(0.25 + v * 0.4);
    ctx.fillStyle = v === 1 ? C_MAG : C_CYAN;
    for (let d = 0; d < 2; d++) {
      ctx.rotate(Math.PI * 0.5);
      ctx.beginPath();
      ctx.moveTo(-135, 0); ctx.quadraticCurveTo(0, -11, 135, 0); ctx.quadraticCurveTo(0, 11, -135, 0);
      ctx.fill();
    }
    ctx.fillStyle = C_WHITE;
    ctx.beginPath(); ctx.arc(0, 0, 22, 0, TAU); ctx.fill();
    ctx.restore();

    for (let m = 0; m < 5; m++) {
      const ma = v * 1.7 + m * 1.25 + (t - 6.3) * 4.5;
      const dist = 58 + (m % 2) * 34;
      drawYutaponFragment(ctx, vx + Math.cos(ma) * dist, vy + Math.sin(ma) * dist, 16, ma, (v + m) % 3);
    }
  }

  ctx.restore();
}

export default {
  id: 'S06', name: '发电机过载转场（二维精密圣环核心 + 曲面电锯圣钳破界 + 超导雷暴）', t0: 5.0, t1: 6.5,
  draw(ctx, t, X) {
    const fx = X.fx, A = X.A;
    const wingRig = A?.wingRig || null;
    fx.scan = 0.038;
    fx.bloom = 0.44;

    ctx.fillStyle = C_WHITE;
    ctx.fillRect(0, 0, W, H);

    if (t < fr(161)) {
      // =========================================================================
      // BEAT 1 (5.00..5.33s, f151-160): VALKYRIE WING + GENERATOR CORE SKY DIVE
      // =========================================================================
      const u = seg(t, 5.0, fr(161));
      const bh = kf(t, [[5.0, 290], [5.2, 340], [5.333, 380]]);
      drawLavenderSkyBand(ctx, bh, t, 1.0);

      drawSakugaPlasmaStream(
        ctx,
        [670, 50], [510, 260], [420, 620], [120 - 80 * u, 1180],
        { wStart: 14, wPeak: 84 + 45 * u, wEnd: 24, colMain: C_CYAN, colAccent: C_MAG }
      );
      drawSakugaPlasmaStream(
        ctx,
        [560, 20], [390, 220], [260, 540], [-40, 960],
        { wStart: 10, wPeak: 54 + 30 * u, wEnd: 14, colMain: C_LILAC, colAccent: C_CYAN }
      );

      const zoom = 1.0 + u * 1.15;
      drawDebrisField(ctx, t, zoom, 0.95, 80, 22);
      drawSplashField(ctx, 0.95 + u * 0.45, sstep(5.04, 5.16, t), 9);

      const ws = kfl(t, [[5.0, 0.34], [5.067, 0.58], [5.133, 1.08], [5.20, 1.85], [5.267, 2.72], [5.333, 3.55]]);
      const px = kfl(t, [[5.0, 410], [5.08, 375], [5.16, 330], [5.25, 215], [5.333, 130]]);
      const py = kfl(t, [[5.0, 430], [5.08, 520], [5.16, 740], [5.25, 960], [5.333, 1120]]);

      for (let gIdx = 2; gIdx >= 0; gIdx--) {
        ctx.save();
        ctx.translate(px + gIdx * 26, py - gIdx * 32);
        ctx.rotate(rad(-42 - u * 16 + gIdx * 5));
        const gs = ws * (1 - gIdx * 0.08);
        ctx.scale(gs, gs);
        ctx.globalAlpha = gIdx === 0 ? 1.0 : 0.30;

        for (let b = 0; b < 4; b++) {
          ctx.save();
          ctx.rotate(rad(-22 + b * 19));
          drawValkyrieChainsawBlade(ctx, wingRig, t + b * 0.14, {
            bladeScale: 0.72 - b * 0.055,
            rpm: 13,
            accent: b % 2 ? 'mag' : 'cyan',
            sparks: gIdx === 0,
            vibrate: true,
          });
          ctx.restore();
        }
        if (wingRig && wingRig.arch) {
          ctx.drawImage(wingRig.arch, -333, -102, 1099 * 0.72, 454 * 0.72);
        }
        if (gIdx === 0) {
          draw2DGothicGeneratorCore(ctx, -92, -28, 76, t, { overload: 0.55 + 0.6 * u, rotDir: 1 });
        }
        ctx.restore();
      }

      drawSakugaLightning(ctx, 620, 75, px - 20 * ws, py - 35 * ws, {
        segs: 11, amp: 36, wMax: 18 + 8 * u, seed: 17, t, colOuter: C_CYAN, colShadow: C_MAG, inkRim: true, branches: 2,
      });
      drawSakugaLightning(ctx, 690, 250, px + 45 * ws, py + 15 * ws, {
        segs: 9, amp: 28, wMax: 13, seed: 31, t, colOuter: C_MAG, colShadow: C_CYAN, branches: 1,
      });

      ctx.save();
      ctx.globalAlpha = 0.42;
      drawLavenderSkyBand(ctx, bh * 0.68, t, 1.0);
      ctx.restore();

      const m = 38 * seg(t, 5.03, 5.26);
      fx.mblur = { dx: m * 0.85, dy: -m };
      fx.rgb = [1.8 + 2.4 * u, 0];

    } else if (t < fr(167)) {
      // =========================================================================
      // BEAT 2 (5.33..5.57s, f161-166): RAZOR-SHARP 2D GENERATOR CORE OVERLOAD!
      // =========================================================================
      const u = seg(t, fr(161), fr(167));

      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#C58BF8');
      bg.addColorStop(0.5, '#F8F2FF');
      bg.addColorStop(1, '#AEFFF9');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Graphic Giant Background Typography Watermark
      ctx.save();
      ctx.globalAlpha = 0.18;
      D.condText(ctx, 'OVERLOAD', -24, 300, { size: 230, sx: 1.05, fill: C_INK });
      D.condText(ctx, 'GENERATOR', -18, 1200, { size: 210, sx: 0.98, fill: C_VIOLET });
      ctx.restore();

      drawSakugaImpactRays(ctx, 360, 630, t, u);

      // 4 Whipping High-Voltage Braided Power Conduits curving into the Generator Core!
      const sway = 35 * Math.sin(u * Math.PI);
      drawBraidedConduit(ctx, [-80, 160], [120, 280 + sway], [220, 470], [320, 580], 30, C_CYAN, t);
      drawBraidedConduit(ctx, [800, 190], [590, 320 - sway], [490, 480], [400, 580], 28, C_MAG, t + 0.3);
      drawBraidedConduit(ctx, [-70, 1120], [140, 960 - sway], [240, 790], [330, 680], 30, C_MAG, t + 0.6);
      drawBraidedConduit(ctx, [790, 1080], [580, 940 + sway], [480, 780], [395, 680], 28, C_CYAN, t + 0.9);

      // Hero Close-Up: 40-Part 2D-Illustrated Gothic Generator Core (kept TACK-SHARP, minimal radial blur!)
      const coreR = 215 + 52 * easeOut(u, 2.0);
      ctx.save();
      ctx.translate(360, 630);
      ctx.rotate(rad(-7 + 12 * u));
      ctx.scale(1.04, 0.95); // Subtle dynamic 2D anime perspective foreshortening!
      const tips = draw2DGothicGeneratorCore(ctx, 0, 0, coreR, t, { overload: 0.85 + 0.65 * u, rotDir: 1 });
      ctx.restore();

      // 8 Massive Tapered Polygon Lightning Bolts erupting from Pylon Prongs to screen edges!
      const sScale = coreR / 220;
      const rotC = rad(-7 + 12 * u);
      for (let k = 0; k < tips.length; k++) {
        const pt = tips[k];
        const rx = (pt.ox * Math.cos(rotC) - pt.oy * Math.sin(rotC)) * 1.04;
        const ry = (pt.ox * Math.sin(rotC) + pt.oy * Math.cos(rotC)) * 0.95;
        const sx = 360 + rx * sScale, sy = 630 + ry * sScale;
        const outAng = Math.atan2(ry, rx);
        const ex = 360 + Math.cos(outAng) * 820, ey = 630 + Math.sin(outAng) * 820;
        drawSakugaLightning(ctx, sx, sy, ex, ey, {
          segs: 10, amp: 44, wMax: 22, seed: 120 + k * 17, t,
          colOuter: pt.isCyan ? C_CYAN : C_MAG,
          colShadow: pt.isCyan ? C_MAG : C_CYAN,
          inkRim: true, branches: 2, spurs: true,
        });
      }

      drawSplashField(ctx, 1.15 + u * 0.45, 0.92, 9);
      drawDebrisField(ctx, t, 1.25 + u * 0.55, 0.95, 0, 22);

      // Subtle edge-only radial aberration so center mecha linework stays 100% razor-sharp!
      fx.radial = { x: 360, y: 630, k: 0.018 + 0.012 * u };
      fx.rgb = [2.6, 0];

    } else if (t < fr(182)) {
      // =========================================================================
      // BEAT 3 (5.57..6.03s, f167-181): TWIN CURVED RAPTOR-CHAINSAW JAWS SPACE RIP
      // =========================================================================
      const u = seg(t, fr(167), fr(182));
      const z = kfl(t, [[fr(167), 0.84], [fr(172), 0.98], [fr(177), 1.14], [fr(181), 1.32]]);
      const bh = kf(t, [[fr(167), 380], [fr(174), 320], [fr(181), 240]]);

      drawLavenderSkyBand(ctx, bh, t, 1.0);
      drawDebrisField(ctx, t, 1.15 + u * 0.65, 0.92, 0, 24);

      ctx.save();
      ctx.translate(360, 585);
      ctx.scale(z, z);
      ctx.rotate(rad(-6 + 2.5 * u));
      ctx.translate(-360, -585);

      const openGap = 135 + 65 * Math.sin(u * Math.PI * 0.85);
      const chasmPath = () => {
        ctx.beginPath();
        ctx.moveTo(110, 585 - openGap * 0.25);
        ctx.bezierCurveTo(320, 440 - openGap * 0.88, 620, 390 - openGap * 1.12, 1060, 350 - openGap * 1.35);
        ctx.lineTo(1060, 820 + openGap * 1.35);
        ctx.bezierCurveTo(620, 780 + openGap * 1.05, 320, 730 + openGap * 0.82, 110, 595 + openGap * 0.25);
        ctx.closePath();
      };
      chasmPath();
      ctx.lineWidth = 20;
      ctx.strokeStyle = C_INK;
      ctx.stroke();
      fillClippedTone(ctx, chasmPath, {
        baseFill: '#211345',
        toneCol: 'rgba(122,254,244,0.50)',
        angle: -0.5,
        spacing: 9,
        lineW: 3.5,
        bbox: [80, 180, 1020, 820],
      });

      drawSakugaPlasmaStream(
        ctx, [130, 590], [360, 505], [640, 645], [980, 540],
        { wStart: 32, wPeak: 132, wEnd: 46, colMain: C_CYAN, colAccent: C_MAG, toneCol: 'rgba(255,255,255,0.45)' }
      );

      // UPPER CURVED 2D GOTHIC RAPTOR-CHAINSAW JAW (extending cleanly off-screen right!)
      draw2DGothicChainsawJaw(ctx, {
        x: 115, y: 495 - openGap * 0.42,
        len: 980, thick: 168, arch: -95,
        rot: rad(-12 - 5 * u),
        flipTeeth: 1, t, rpm: 14, accent: C_CYAN, accentAlt: C_MAG, drawHilt: true,
      });

      // LOWER CURVED 2D GOTHIC RAPTOR-CHAINSAW JAW (extending cleanly off-screen right!)
      draw2DGothicChainsawJaw(ctx, {
        x: 120, y: 680 + openGap * 0.42,
        len: 980, thick: 162, arch: 88,
        rot: rad(11 + 4 * u),
        flipTeeth: -1, t: t + 0.17, rpm: 14, accent: C_MAG, accentAlt: C_CYAN, drawHilt: true,
      });

      // CRISP 2D GOTHIC GENERATOR HINGE-REACTOR coupling both Chainsaw-Jaws!
      draw2DGothicGeneratorCore(ctx, 130, 588, 146, t, { overload: 1.05, rotDir: -1 });

      for (let b = 0; b < 4; b++) {
        const bx = 310 + b * 145 + 18 * Math.sin(t * 20 + b);
        drawSakugaLightning(ctx, bx, 430 - openGap * 0.35, bx + 28, 740 + openGap * 0.35, {
          segs: 8, amp: 28, wMax: 16, seed: 240 + b * 19, t,
          colOuter: b % 2 === 0 ? C_CYAN : C_MAG,
          colShadow: C_WHITE,
          inkRim: true, branches: 1, spurs: true,
        });
      }

      ctx.restore();

      drawSplashField(ctx, 1.05 + u * 0.45, 0.90, 9);
      fx.radial = { x: 340, y: 585, k: 0.015 + 0.02 * u };
      fx.mblur = { dx: 8, dy: -5 };
      fx.rgb = [2.4, 0];

    } else if (t < fr(189.5)) {
      // =========================================================================
      // BEAT 4 (6.03..6.30s, f182-189): S-CURVE PLASMA TORRENT & BLAST-SHROUD CLAMP
      // =========================================================================
      const u = seg(t, fr(182), fr(188));

      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#E8FFF9');
      bg.addColorStop(0.5, '#D4B8FF');
      bg.addColorStop(1, '#84FBF2');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      for (let i = 0; i < 8; i++) {
        const yOff = -260 + i * 235 - 320 * u + 40 * vnoise(i * 1.7 + t * 4, 96);
        const wave = 130 * Math.sin(i * 1.3 + t * 5);
        const colMain = i % 3 === 0 ? C_CYAN : (i % 3 === 1 ? C_WHITE : '#C98BFF');
        const colAcc = i % 2 === 0 ? C_MAG : C_PLUM;
        drawSakugaPlasmaStream(
          ctx,
          [-140, yOff + 520],
          [180, yOff + 260 + wave],
          [540, yOff + 140 - wave],
          [860, yOff - 180],
          {
            wStart: 42,
            wPeak: 135 + 45 * hash1(i * 11 + 5) + 40 * u,
            wEnd: 38,
            colMain,
            colAccent: colAcc,
            toneCol: i % 2 === 0 ? 'rgba(23,17,43,0.22)' : 'rgba(255,56,176,0.28)',
          }
        );
      }

      for (let b = 0; b < 4; b++) {
        drawSakugaLightning(ctx, -50, 420 + b * 240, 770, -60 + b * 230, {
          segs: 11, amp: 44, wMax: 22, seed: 340 + b * 23, t,
          colOuter: b % 2 ? C_MAG : C_CYAN, colShadow: C_INK, inkRim: true, branches: 2, spurs: true,
        });
      }

      drawDebrisField(ctx, t, 1.35 + u * 0.5, 0.88, 0, 18);

      // Frames 186.6..189.5: Twin Curved Chainsaw-Jaws with Seamless Curved Blast-Shrouds SLAM SHUT!
      if (t > fr(186.6)) {
        const clampU = easeIn(seg(t, fr(186.6), fr(189.0)), 1.6);
        const yTop = lerp(-180, 355, clampU);
        const yBot = lerp(H + 180, H - 355, clampU);

        draw2DGothicChainsawJaw(ctx, {
          x: -95, y: yTop,
          len: 960, thick: 188, arch: 68,
          rot: rad(3.5),
          flipTeeth: 1, t, rpm: 18, accent: C_CYAN, accentAlt: C_MAG, drawHilt: false,
          shroudSide: 'top',
        });
        draw2DGothicChainsawJaw(ctx, {
          x: -95, y: yBot,
          len: 960, thick: 188, arch: -68,
          rot: rad(-3.5),
          flipTeeth: -1, t: t + 0.12, rpm: 18, accent: C_MAG, accentAlt: C_CYAN, drawHilt: false,
          shroudSide: 'bottom',
        });

        if (clampU > 0.50) {
          drawSakugaLightning(ctx, 10, 640, 710, 640, {
            segs: 12, amp: 48, wMax: 30 * clampU, seed: 409, t,
            colOuter: C_CYAN, colShadow: C_MAG, inkRim: true, branches: 3, spurs: true,
          });
        }
      }

      const late = sstep(fr(186.8), fr(188.2), t);
      fx.mblur = { dx: -75 * (1 - late) - 6, dy: 118 * (1 - late) + 10 };
      fx.radial = { x: 360, y: 640, k: 0.10 * (1 - late) + 0.015 };
      fx.flash = 0.30 * sstep(fr(188.4), fr(189.2), t);
      fx.rgb = [3.0, 0];
      if (t > fr(187.5)) addBand(fx, 560, 720, 32 * vnoise(t * 45, 88));

    } else {
      // =========================================================================
      // BEAT 5 (6.30..6.50s, f190-195): IMPACT FRAME + CALLIGRAPHIC SAKUGA "W"
      // =========================================================================
      fx.scan = 0;
      const Wp = [[-40, 185], [115, 965], [385, 320], [565, 990], [765, 225]];

      // Frame 190: Authentic Anime Diagonal-Gash Black/White/Cyan Impact Frame!
      if (t < fr(190.7)) {
        ctx.fillStyle = C_INK;
        ctx.fillRect(0, 0, W, H);

        // Sharp parallel diagonal anime impact gashes (instead of radial circus wedges!)
        ctx.save();
        ctx.rotate(rad(-24));
        for (let i = 0; i < 28; i++) {
          const x = -520 + i * 54 + 14 * hash1(i * 7 + 3);
          const w = 3 + 12 * hash1(i * 13 + 9);
          ctx.fillStyle = i % 3 === 0 ? C_CYAN : (i % 4 === 1 ? C_MAG : 'rgba(255,255,255,0.85)');
          ctx.fillRect(x, -400, w, 2100);
        }
        ctx.restore();

        drawCalligraphicWBolt(ctx, Wp, t, 1.0, true);
        fx.rgb = [5.0, 0];
        fx.flash = 0.06;
      } else {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#E4FCFF');
        bg.addColorStop(0.52, '#F6EDFF');
        bg.addColorStop(1, '#FFFFFF');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        ctx.save();
        ctx.strokeStyle = 'rgba(110, 232, 250, 0.48)';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        for (let k = -1280; k < 720; k += 14) {
          ctx.moveTo(k, 1280);
          ctx.lineTo(k + 1280, 0);
        }
        ctx.stroke();
        ctx.restore();

        const a = 1 - sstep(fr(191.2), fr(193.0), t);
        if (a > 0) {
          drawCalligraphicWBolt(ctx, Wp, t, a, false);
        }
        fx.flash = kf(t, [[fr(190.7), 0.12], [fr(191.3), 0.28], [fr(192.2), 0.65], [fr(193.2), 1.0]]);
        fx.mblur = { dx: 6, dy: -10 };
      }
    }
  },
};
