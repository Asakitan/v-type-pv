// renderFrame(t): the whole film as a pure function of time (native 1080x1920 1.5x Full-HD supersampled!).
import { W, H, FPS, FRAMES, DUR } from './core.js';
import { newFx, DEFAULT_OPT } from './fx.js';
import { createPost } from './post.js';
import { loadAssets } from './assets.js';
import { CFG } from './cfg.js';
import shots from './shots/index.js';

const SS = 1.5;
export const META = { start: 0, duration: DUR, pre: 0, fps: FPS, frames: FRAMES, w: W, h: H, shots: shots.map(s => ({ id: s.id, name: s.name, t0: s.t0, t1: s.t1 })) };
export const OPT = { ...DEFAULT_OPT };

let scene, sctx, post, A;
export async function boot(outCanvas, customAssets = null, ss = SS) {
  A = customAssets || await loadAssets();
  if (document.fonts?.ready) await document.fonts.ready;
  scene = document.createElement('canvas');
  scene.width = Math.round(W * ss); scene.height = Math.round(H * ss);
  sctx = scene.getContext('2d');
  post = createPost(outCanvas, ss);
  post.ss = ss;
  return A;
}
export function getAssets() { return A; }
export function setAsset(key, img) {
  if (A) A[key] = img;
  for (const s of shots) if (typeof s.reset === 'function') s.reset();
}
export function resetShots() {
  for (const s of shots) if (typeof s.reset === 'function') s.reset();
}
export function shotAt(t) { return shots.find(s => t >= s.t0 && t < s.t1) || shots[shots.length - 1]; }
export function renderFrame(t, optOverride = null) {
  const activeOpt = optOverride || OPT;
  const ss = post?.ss || SS;
  const fx = newFx();
  fx.t = t;
  sctx.setTransform(ss, 0, 0, ss, 0, 0);
  sctx.imageSmoothingEnabled = true;
  sctx.imageSmoothingQuality = 'high';
  sctx.globalAlpha = 1;
  sctx.globalCompositeOperation = 'source-over';
  sctx.filter = 'none';
  sctx.shadowBlur = 0;
  sctx.clearRect(0, 0, W, H);
  sctx.save();
  shotAt(t).draw(sctx, t, { fx, A, CFG, W, H, OPT: activeOpt });
  sctx.restore();
  post.render(scene, fx, activeOpt);
}
