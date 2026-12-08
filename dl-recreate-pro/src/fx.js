// Per-frame post-effect state & global commercial mastering options.
// Every frame remains a pure deterministic function of time t.
export const MAXB = 16;

export const DEFAULT_OPT = {
  pro: true,          // Master switch: Commercial Pro Mastering vs Legacy Baseline
  bloom: 0.42,        // Highlight halation / glow strength (0..1)
  lens: 1.0,          // Optical lens warp & radial edge chromatic dispersion multiplier (0..1.5)
  halftone: 0.65,     // Anime 45-deg cel screentone texture strength (0..1)
  rim: 1.0,
  l2d: 1.0,           // Live2D eye-blink & slow hair wave amplitude (0..1.5)           // Character exposure lift & cel rim-light multiplier (0..1.5)
  mblurMul: 1.0,      // Directional & radial motion-blur multiplier (0..1.5)
  scanMul: 1.0,       // Scanline & fine film grain multiplier (0..1.5)
};

export function newFx() {
  return {
    t: 0,                   // frame time (for deterministic film grain)
    rgb: [0, 0],            // chromatic split in px: red is sampled at +rgb, blue at -rgb
    radialCA: 0,            // radial edge chromatic fringing (0..1) during impacts / crash zooms
    lens: 0,                // optical lens distortion (-0.28..+0.28; negative = zoom barrel punch)
    bloom: -1,              // per-shot bloom override (-1 = use OPT.bloom)
    halftone: 0,            // per-shot anime screentone overlay (0..1)
    vignette: 0.09,         // subtle framing vignette
    grain: 0.015,           // fine anti-banding film grain
    bands: [],              // horizontal tears: [y0, y1, dx]   (px, top-left origin) up to 16
    blocks: [],             // block shifts:     [x, y, w, h, dx, dy]                  up to 16
    tint: null,             // duotone: { shadow:[r,g,b], light:[r,g,b], amt }        (0..1 colours)
    invert: 0,              // 0..1
    flash: 0,               // mix to white
    black: 0,               // mix to black
    radial: null,           // { x, y, k }  radial zoom blur centred at (x, y) px, k ~ 0..0.4
    mblur: null,            // { dx, dy }   straight motion blur, total length in px
    scan: 0.05,             // CRT scanline strength (period 4 px)
    shake: [0, 0],          // whole-image translation in px (applied in post)
  };
}
export function addBand(fx, y0, y1, dx) { if (fx.bands.length < MAXB) fx.bands.push([y0, y1, dx]); }
export function addBlock(fx, x, y, w, h, dx, dy = 0) { if (fx.blocks.length < MAXB) fx.blocks.push([x, y, w, h, dx, dy]); }

export const TINT_CYAN = { shadow: [0.05, 0.12, 0.45], light: [0.55, 0.95, 1.0] };
export const TINT_MAGENTA = { shadow: [0.45, 0.02, 0.35], light: [1.0, 0.72, 0.95] };
