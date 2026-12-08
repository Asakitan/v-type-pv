// S05 "Saw-Wing Generator Rotor": the Valkyrie chainsaw-feather blades mounted as the rim of a huge tilted
// generator rotor (cold silver/obsidian/violet metal face, magenta-outlined swept star plate, concentric stator rings,
// diamond reactor hub) + a crackling magenta/white plasma-arc ring (violet halo, cyan accents) + a soft deep-violet back gear.
// Everything is a pure function of t (vnoise of t only, no state).
import { TAU, rad, clamp, lerp, vnoise } from '../core.js';
import * as D from '../draw.js';
import { PAL } from '../cfg.js';
import { drawValkyrieChainsawBlade } from './s05_wing_saw.js';

const CR = 470;                     // face texture radius (local units)
const FS = 1024;                    // face texture size
const OL = PAL.ink;
const fract = (x) => x - Math.floor(x);
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const circ = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };

let FACE = null, GEARC = null, GEARG = null, GEARB = null, GEARBG = null;

function buildFace() {
  const c = mk(FS, FS), g = c.getContext('2d'), R = CR;
  g.translate(FS / 2, FS / 2); g.lineJoin = 'round'; g.lineCap = 'round';
  // base disc + soft radial shading
  circ(g, 0, 0, R);
  const bg = g.createRadialGradient(-R * 0.25, -R * 0.3, R * 0.1, 0, 0, R);
  bg.addColorStop(0, PAL.pearl); bg.addColorStop(0.5, PAL.silver); bg.addColorStop(1, PAL.violet);
  g.fillStyle = bg; g.fill(); g.strokeStyle = OL; g.lineWidth = 7; g.stroke();
  // outer bevel lines
  circ(g, 0, 0, R * 0.95); g.strokeStyle = PAL.violetDeep; g.lineWidth = 6; g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 4;
  for (const [rr, a0, a1] of [[0.92, 3.3, 4.7], [0.89, 0.1, 1.2], [0.9, 1.9, 2.6], [0.87, 4.95, 5.7]]) { g.beginPath(); g.arc(0, 0, R * rr, a0, a1); g.stroke(); }

  // swept 12-point feather-star armour plate (asymmetric hooked points = feather tips) with yellow cel outline
  g.beginPath();
  const NS = 12;
  for (let i = 0; i < NS; i++) {
    const a = (i / NS) * TAU, d = TAU / NS;
    g.lineTo(Math.cos(a) * R * 0.6, Math.sin(a) * R * 0.6);
    g.quadraticCurveTo(Math.cos(a + d * 0.45) * R * 0.7, Math.sin(a + d * 0.45) * R * 0.7, Math.cos(a + d * 0.72) * R * 0.82, Math.sin(a + d * 0.72) * R * 0.82);
    g.lineTo(Math.cos(a + d * 0.86) * R * 0.66, Math.sin(a + d * 0.86) * R * 0.66);
  }
  g.closePath(); g.fillStyle = PAL.violet; g.fill(); g.strokeStyle = OL; g.lineWidth = 12; g.stroke(); g.strokeStyle = PAL.magentaHot; g.lineWidth = 5.5; g.stroke();
  // cel shadow on the plate's lower side
  g.save(); g.clip();
  g.beginPath(); g.arc(0, 0, R * 0.9, 0, TAU); g.arc(-R * 0.05, -R * 0.08, R * 0.86, 0, TAU, true); g.fillStyle = 'rgba(28,21,53,0.35)'; g.fill();
  g.restore();

  // concentric generator stator rings with dark winding slots
  circ(g, 0, 0, R * 0.56); g.fillStyle = PAL.plum; g.fill(); g.strokeStyle = OL; g.lineWidth = 7; g.stroke();
  circ(g, 0, 0, R * 0.53); g.strokeStyle = PAL.silver; g.lineWidth = 3; g.stroke();
  g.strokeStyle = PAL.ink; g.lineWidth = 9; g.lineCap = 'butt';
  for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; g.beginPath(); g.arc(0, 0, R * 0.47, a, a + 0.17); g.stroke(); }
  g.lineCap = 'round';
  circ(g, 0, 0, R * 0.41); g.fillStyle = PAL.obsidian; g.fill(); g.strokeStyle = PAL.violetDeep; g.lineWidth = 5; g.stroke();
  // copper-free lavender coil bars
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + 0.15, ca = Math.cos(a), sa = Math.sin(a);
    g.beginPath(); g.moveTo(ca * R * 0.27, sa * R * 0.27); g.lineTo(ca * R * 0.38, sa * R * 0.38);
    g.strokeStyle = PAL.violetDeep; g.lineWidth = 15; g.stroke(); g.strokeStyle = PAL.violetBright; g.lineWidth = 5; g.stroke();
  }
  circ(g, 0, 0, R * 0.25); g.fillStyle = PAL.silver; g.fill(); g.strokeStyle = OL; g.lineWidth = 6; g.stroke();
  circ(g, 0, 0, R * 0.17); g.fillStyle = PAL.ink; g.fill();
  g.strokeStyle = 'rgba(237,233,252,0.9)'; g.lineWidth = 4;
  for (const [rr, a0, a1] of [[0.53, 3.6, 4.5], [0.41, 0.4, 1.3], [0.25, 3.5, 4.4]]) { g.beginPath(); g.arc(0, 0, R * rr, a0, a1); g.stroke(); }

  // orange stencil "graffiti" tag on the lower-left bevel + small magenta mark on top
  const tc = mk(520, 140), tg = tc.getContext('2d');
  tg.font = `900 92px ${D.COND_FAMILY}`; tg.textAlign = 'center'; tg.textBaseline = 'middle';
  tg.save(); tg.translate(260, 72); tg.rotate(-0.06); tg.transform(1, 0, -0.25, 1, 0, 0); tg.scale(1.1, 1);
  tg.strokeStyle = PAL.ink; tg.lineWidth = 9; tg.strokeText('GEN-7 //', 0, 0);
  tg.fillStyle = PAL.magenta; tg.fillText('GEN-7 //', 0, 0); tg.restore();
    const sa = rad(118), sr = R * 0.72;
  g.save(); g.translate(Math.cos(sa) * sr, Math.sin(sa) * sr); g.rotate(sa - Math.PI / 2); g.drawImage(tc, -150, -40, 300, 81); g.restore();
  const ma = rad(-80), mr = R * 0.7;
  g.save(); g.translate(Math.cos(ma) * mr, Math.sin(ma) * mr); g.rotate(ma + Math.PI / 2);
  g.fillStyle = PAL.cyan; g.fillRect(-60, -10, 85, 14); g.fillRect(34, -10, 26, 14); g.fillRect(-60, 8, 40, 6); g.restore();
  return c;
}

// back gear drawn each frame into a SMALL canvas -> upscaled = natural depth-of-field blur
const GS = 160;
function drawBackGear(rot) {
  if (!GEARC) { GEARC = mk(GS, GS); GEARG = GEARC.getContext('2d'); }
  const g = GEARG, R = GS * 0.47;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, GS, GS);
  g.translate(GS / 2, GS / 2); g.rotate(rot); g.lineJoin = 'round';
  g.beginPath();
  const N = 16;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU, d = TAU / N;
    for (const [f, rr] of [[0, 0.84], [0.14, 1], [0.44, 1], [0.58, 0.84]]) g.lineTo(Math.cos(a + d * f) * R * rr, Math.sin(a + d * f) * R * rr);
  }
  g.closePath(); g.fillStyle = PAL.violetDeep; g.fill(); g.strokeStyle = PAL.ink; g.lineWidth = 3; g.stroke();
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; g.beginPath(); g.arc(0, 0, R * 0.6, a, a + 0.8); g.strokeStyle = PAL.plum; g.lineWidth = R * 0.16; g.lineCap = 'round'; g.stroke(); }
  circ(g, 0, 0, R * 0.36); g.fillStyle = PAL.violet; g.fill();
  circ(g, 0, 0, R * 0.2); g.fillStyle = PAL.ink; g.fill();
  if (!GEARB) { GEARB = mk(GS, GS); GEARBG = GEARB.getContext('2d'); }
  GEARBG.clearRect(0, 0, GS, GS); GEARBG.filter = 'blur(3px)'; GEARBG.drawImage(GEARC, 0, 0); GEARBG.filter = 'none';
  return GEARB;
}

function ringXY(th, k) { return [Math.cos(th) * k, Math.sin(th) * k]; }

// Dynamo flame-arc ring in disc space (unit = rotor radius r). part: 0 = all, 1 = front (lower half only)
function flameRing(ctx, r, t, spin, energy, part, k0 = 1.0, kAmp = 1) {
  ctx.save();
  if (part === 1) { ctx.beginPath(); ctx.rect(-3 * r, r * 0.18, 6 * r, 3 * r); ctx.clip(); }
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const GA = ctx.globalAlpha;
  const NH = 13, SUB = 9;
  const fs = spin * 1.15 - t * 0.5;
  // build all flame tongues once (hooked crescents swept against the spin), then paint them in cel passes
  const tongues = [];
  for (let h = 0; h < NH; h++) {
    const flk = 0.5 + 0.5 * vnoise(t * 7.5 + h * 2.3, 21);              // flicker 0..1 (continuous in t)
    const amp = kAmp * (0.2 + 0.24 * (0.5 + 0.5 * vnoise(t * 4.6 + h * 3.1, 22)) + 0.08 * flk) * energy;
    if (amp < 0.03) continue;
    const th0 = (h / NH) * TAU + fs, span = (TAU / NH) * 1.3;
    const ampG = amp * (1 + 0.3 * Math.max(0, -Math.sin(th0 + span * 0.5)));      // taller tongues on the far (upper) side
    const outer = [], inner = [], core = [], mid = [];
    for (let j = 0; j <= SUB; j++) {
      const u = j / SUB, th = th0 + u * span;
      const hook = u < 0.78 ? Math.pow(u / 0.78, 1.5) : Math.pow(1 - (u - 0.78) / 0.22, 0.55);
      const wob = 0.03 * vnoise(t * 13 + h * 5 + j * 0.9, 23);
      outer.push(ringXY(th + hook * 0.22, r * (k0 + 0.03 + hook * ampG + wob)));
      mid.push(ringXY(th + hook * 0.14, r * (k0 + 0.03 + hook * ampG * 0.62)));
      inner.push(ringXY(th, r * (k0 - 0.04)));
      core.push(ringXY(th + hook * 0.08, r * (k0 + 0.02 + hook * ampG * 0.42)));
    }
    tongues.push({ outer, inner, core, mid, flk });
  }
  const pathT = (T, o = T.outer) => {
    ctx.moveTo(o[0][0], o[0][1]);
    for (let j = 1; j < o.length - 1; j++) ctx.quadraticCurveTo(o[j][0], o[j][1], (o[j][0] + o[j + 1][0]) / 2, (o[j][1] + o[j + 1][1]) / 2);
    ctx.lineTo(o[o.length - 1][0], o[o.length - 1][1]);
    for (let j = T.inner.length - 1; j >= 0; j--) ctx.lineTo(T.inner[j][0], T.inner[j][1]);
    ctx.closePath();
  };
  // 1) outermost violet plasma halo (two soft strokes)
  ctx.beginPath(); for (const T of tongues) pathT(T);
  ctx.globalAlpha = GA * 0.28; ctx.strokeStyle = PAL.violetBright; ctx.lineWidth = r * 0.13; ctx.stroke();
  ctx.globalAlpha = GA * 0.6; ctx.lineWidth = r * 0.06; ctx.stroke();
  ctx.globalAlpha = GA;
  // 2) hot-magenta outer edge + magenta body + hotter inner body
  ctx.strokeStyle = PAL.magentaHot; ctx.lineWidth = r * 0.03; ctx.stroke();
  ctx.fillStyle = PAL.magenta; ctx.fill();
  ctx.beginPath(); for (const T of tongues) pathT(T, T.mid);
  ctx.fillStyle = PAL.magentaHot; ctx.fill();
  // thin cyan rim light on every third tongue only
  ctx.beginPath(); tongues.forEach((T, i) => { if (i % 3 === 0) { const o = T.outer; o.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); } });
  ctx.strokeStyle = PAL.cyan; ctx.lineWidth = r * 0.007; ctx.stroke();
  // 3) white-hot base band + white tongue cores (brightness flickers)
  ctx.beginPath(); ctx.arc(0, 0, r * (k0 + 0.05), 0, TAU); ctx.arc(0, 0, r * (k0 - 0.03), 0, TAU, true);
  ctx.fillStyle = '#FFF4FC'; ctx.fill();
  for (const T of tongues) {
    ctx.globalAlpha = GA * (0.55 + 0.45 * T.flk);
    ctx.beginPath(); T.core.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = r * 0.04; ctx.stroke();
  }
  ctx.globalAlpha = GA;
  // crackling generator arcs: zig-zag polylines that run along / jump off the ring, flickering on and off
  ctx.globalAlpha = GA;
  for (let m = 0; m < 9; m++) {
    const vis = vnoise(t * 9 + m * 3.7, 31) * 1.6 - 0.15;
    if (vis <= 0 || energy < 0.2) continue;
    ctx.globalAlpha = GA * clamp(vis * 1.6) * energy;
    const th0 = (m / 9) * TAU + fs * 0.7 + 0.4 * vnoise(t * 2 + m, 32), len = 0.35 + 0.25 * (0.5 + 0.5 * vnoise(m * 1.3 + t, 33));
    const out = m % 3 === 0;                                   // every third arc is flung outwards
    ctx.beginPath();
    for (let j = 0; j <= 9; j++) {
      const u = j / 9, th = th0 + u * len;
      const kk = k0 + 0.04 + (out ? u * 0.42 : 0.12 * Math.sin(u * Math.PI)) + 0.07 * vnoise(t * 34 + m * 7.1 + j * 1.9, 34);
      const [x, y] = ringXY(th, r * kk);
      j ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.strokeStyle = m % 4 === 1 ? PAL.cyan : PAL.magentaHot; ctx.lineWidth = r * 0.028; ctx.stroke();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = r * 0.01; ctx.stroke();
  }
  // sparks flung outwards
  ctx.lineCap = 'round';
  for (let s = 0; s < 22; s++) {
    const ph = fract(t * (1.5 + 0.35 * ((s * 7) % 5) / 5) + s * 0.618);
    const th = s * 2.39996 + fs * 0.6;
    const ka = k0 + 0.18 + ph * 0.4, kb = ka + 0.05 + 0.05 * (1 - ph);
    const [x0, y0] = ringXY(th, r * ka), [x1, y1] = ringXY(th + 0.04, r * kb);
    ctx.globalAlpha = GA * clamp((1 - ph) * 1.4) * energy;
    ctx.strokeStyle = s % 5 === 0 ? PAL.cyan : s % 2 ? PAL.magentaHot : '#FFFFFF'; ctx.lineWidth = r * (0.012 + 0.01 * (1 - ph));
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  ctx.restore();
}

// P: { x, y, r, q, roll, spin, t, energy, A }
export function drawSawWingRotor(ctx, P) {
  if (!FACE) FACE = buildFace();
  const { x, y, r, q, roll, spin, t, energy = 1, A } = P;
  const wingRig = A?.wingRig || null;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(roll);

  // ---- back layer: blurred purple gear below/behind + its own faint flame ring
  ctx.save();
  ctx.translate(-0.22 * r, 0.8 * r); ctx.scale(1, q * 0.78);
  const gr = r * 0.62;
  flameRing(ctx, gr, t + 3.1, -spin * 0.8, energy * 0.9, 0, 1.0, 0.85);
  ctx.globalAlpha = 0.92;
  const gsz = gr / 0.47;
  ctx.drawImage(drawBackGear(-spin * 0.8 + 0.3), -gsz / 2, -gsz / 2, gsz, gsz);
  ctx.restore();

  // ---- back half of the main flame ring
  ctx.save(); ctx.scale(1, q);
  flameRing(ctx, r, t, spin, energy, 0, 1.0, 1);
  ctx.restore();

  // ---- the wing arm (rotor mount) poking out lower-left behind the disc, like the original's dark blade
  if (wingRig && wingRig.arch) {
    ctx.save();
    ctx.translate(-0.42 * r, 0.32 * r); ctx.rotate(rad(150));
    const s = r * 1.3 / 1099;
    ctx.scale(s, s);
    ctx.drawImage(wingRig.arch, -333, -102, 1099, 454);
    ctx.restore();
  }

  // ---- crown of chainsaw-feather blades fanning out from under the face rim (teeth outward, flared like feathers)
  ctx.save(); ctx.scale(1, q); ctx.rotate(spin);
  const NB = 12;
  for (let i = 0; i < NB; i++) {
    const a = (i / NB) * TAU + 0.13;
    ctx.save();
    ctx.translate(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72);
    ctx.rotate(a - Math.PI / 2 + 0.55); ctx.scale(1, 1.5);
    drawValkyrieChainsawBlade(ctx, wingRig, t + i * 0.23, { bladeScale: r * 0.0008, rpm: 12 + (i % 3), accent: i % 2 ? 'mag' : 'cyan', sparks: true, vibrate: true });
    ctx.restore();
  }
  ctx.restore();

  // ---- disc thickness (side wall)
  ctx.beginPath(); ctx.ellipse(0, 0.075 * r, r * 0.995, q * r, 0, 0, TAU); ctx.fillStyle = PAL.obsidian; ctx.fill();
  ctx.strokeStyle = OL; ctx.lineWidth = r * 0.012; ctx.stroke();

  // ---- spinning face (texture) + chainsaw-feather blade rim (in disc plane)
  ctx.save(); ctx.scale(1, q); ctx.rotate(spin);
  const fs = r / CR;
  ctx.drawImage(FACE, -FS / 2 * fs, -FS / 2 * fs, FS * fs, FS * fs);
  ctx.restore();

  // ---- static (non-spinning) lighting on the face: top-left rim light + lower shade
  ctx.save(); ctx.scale(1, q);
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip();
  ctx.beginPath(); ctx.arc(0, 0, r * 1.02, 0, TAU); ctx.arc(0.05 * r, 0.08 * r, r * 0.98, 0, TAU, true);
  ctx.fillStyle = 'rgba(237,233,252,0.6)'; ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, r * 1.02, 0, TAU); ctx.arc(-0.06 * r, -0.1 * r, r * 0.99, 0, TAU, true);
  ctx.fillStyle = 'rgba(18,10,36,0.3)'; ctx.fill();
  ctx.restore();
  // diamond reactor hub (cyan 4-point gem, like the wing's core) - pulses with the dynamo
  const pul = 0.75 + 0.25 * vnoise(t * 8, 41) + 0.1 * vnoise(t * 23, 42);
  ctx.save(); ctx.rotate(-roll);
  const hg = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 0.26);
  hg.addColorStop(0, `rgba(255,255,255,${0.85 * pul})`); hg.addColorStop(0.35, `rgba(255,99,203,${0.6 * pul})`); hg.addColorStop(1, 'rgba(141,107,255,0)');
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = hg; circ(ctx, 0, 0, r * 0.26); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  const dR = r * 0.11;
  ctx.beginPath(); ctx.moveTo(0, -dR * 1.25); ctx.quadraticCurveTo(dR * 0.18, -dR * 0.18, dR, 0); ctx.quadraticCurveTo(dR * 0.18, dR * 0.18, 0, dR * 1.25);
  ctx.quadraticCurveTo(-dR * 0.18, dR * 0.18, -dR, 0); ctx.quadraticCurveTo(-dR * 0.18, -dR * 0.18, 0, -dR * 1.25); ctx.closePath();
  ctx.fillStyle = PAL.pearl; ctx.fill(); ctx.strokeStyle = PAL.cyan; ctx.lineWidth = r * 0.012; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -dR * 0.7); ctx.lineTo(dR * 0.45, 0); ctx.lineTo(0, dR * 0.7); ctx.lineTo(-dR * 0.45, 0); ctx.closePath(); ctx.fillStyle = '#FFFFFF'; ctx.fill();
  ctx.restore();
  ctx.restore();

  // ---- front half of the flame ring over the lower rim
  ctx.save(); ctx.scale(1, q);
  flameRing(ctx, r, t, spin, energy, 1, 1.0, 1);
  ctx.restore();

  ctx.restore();
}
