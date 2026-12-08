// Commercial WebGL Mastering Post Pass (Upgraded with Full-HD 1080x1920 Supersampling + FidelityFX CAS Clamped Sharpening):
// - Supports native 1.5x (1080x1920) output resolution while preserving exact 720x1280 logical coordinates
// - Clamped 5-tap Contrast-Adaptive Sharpening (CAS) for razor-crisp anime eyelashes, hair strands, chains & UI without ringing
// - 24-tap IGN-jittered directional & radial zoom blur, optical lens warp, radial CA, dual-ring bloom, screentone & grain
import { W, H } from './core.js';
import { MAXB, DEFAULT_OPT } from './fx.js';

const VS = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FS = `
precision highp float;
uniform sampler2D uTex;
uniform vec2 uRes;
uniform vec2 uOutRes;
uniform vec2 uRgb;
uniform float uRadialCA;
uniform float uLens;
uniform float uBloom;
uniform float uHalftone;
uniform float uVignette;
uniform float uGrain;
uniform float uTime;
uniform vec4 uBands[${MAXB}];
uniform vec4 uBlocks[${MAXB}];
uniform vec4 uBlockD[${MAXB}];
uniform vec3 uTintS;
uniform vec4 uTintL;
uniform float uInvert, uFlash, uBlack, uScan;
uniform vec3 uRadial;
uniform vec2 uMblur;
uniform vec2 uShake;

float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

vec2 lensWarp(vec2 p) {
  if (abs(uLens) < 0.0001) return p;
  vec2 c = uRes * 0.5;
  vec2 d = (p - c) / c;
  float r2 = dot(d, d);
  return c + d * (1.0 + uLens * r2 * 0.38) * c;
}

vec3 fetchPx(vec2 p) {
  vec2 uv = p / uRes;
  return texture2D(uTex, clamp(uv, vec2(0.0004), vec2(0.9996))).rgb;
}

// Clamped FidelityFX Contrast-Adaptive Sharpening (CAS) — crisp anime detail with ZERO overshoot halos!
vec3 fetchCrisp(vec2 p) {
  vec3 c0 = fetchPx(p);
  vec2 st = uRes / uOutRes;
  vec3 n = fetchPx(p + vec2(0.0, -st.y));
  vec3 s = fetchPx(p + vec2(0.0,  st.y));
  vec3 w = fetchPx(p + vec2(-st.x, 0.0));
  vec3 e = fetchPx(p + vec2( st.x, 0.0));
  vec3 mn = min(c0, min(min(n, s), min(w, e)));
  vec3 mx = max(c0, max(max(n, s), max(w, e)));
  vec3 amp = clamp(min(mn, 1.0 - mx) / max(mx, vec3(1e-4)), 0.0, 1.0);
  vec3 wgt = -sqrt(amp) * 0.045;
  return clamp((c0 + (n + s + w + e) * wgt) / (1.0 + 4.0 * wgt), mn, mx);
}

vec3 splitSample(vec2 p, bool crisp) {
  vec2 pw = lensWarp(p);
  vec2 dir = uRgb;
  if (uRadialCA > 0.001) {
    vec2 cd = (pw - uRes * 0.5) / (uRes * 0.5);
    dir += cd * (uRadialCA * 9.5 * length(cd));
  }
  if (abs(dir.x) < 0.01 && abs(dir.y) < 0.01) return crisp ? fetchCrisp(pw) : fetchPx(pw);
  if (crisp) return vec3(fetchCrisp(pw + dir).r, fetchCrisp(pw).g, fetchCrisp(pw - dir).b);
  return vec3(fetchPx(pw + dir).r, fetchPx(pw).g, fetchPx(pw - dir).b);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uOutRes.y - gl_FragCoord.y) * (uRes / uOutRes) - uShake;
  for (int i = 0; i < ${MAXB}; i++) {
    vec4 b = uBands[i];
    if (b.y > b.x && p.y >= b.x && p.y < b.y) p.x -= b.z;
  }
  for (int i = 0; i < ${MAXB}; i++) {
    vec4 k = uBlocks[i];
    if (k.z > 0.0 && p.x >= k.x && p.x < k.x + k.z && p.y >= k.y && p.y < k.y + k.w) {
      p -= uBlockD[i].xy;
    }
  }

  vec3 c;
  bool hasBlur = (uRadial.z > 0.0005) || (abs(uMblur.x) + abs(uMblur.y) > 0.25);
  if (hasBlur) {
    c = vec3(0.0);
    float jit = ign(gl_FragCoord.xy + vec2(uTime * 37.0, uTime * 19.0));
    for (int i = 0; i < 24; i++) {
      float s = (float(i) + jit) / 24.0;
      vec2 q = p;
      if (uRadial.z > 0.0005) q = uRadial.xy + (q - uRadial.xy) * (1.0 - uRadial.z * s);
      q += uMblur * (s - 0.5);
      c += splitSample(q, false);
    }
    c /= 24.0;
  } else {
    c = splitSample(p, true);
  }

  if (uBloom > 0.005) {
    vec3 glow = vec3(0.0);
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.78539816;
      vec2 dir = vec2(cos(a), sin(a));
      vec3 s1 = fetchPx(p + dir * 7.5);
      vec3 s2 = fetchPx(p + dir * 21.0);
      float l1 = dot(s1, vec3(0.299, 0.587, 0.114));
      float l2 = dot(s2, vec3(0.299, 0.587, 0.114));
      glow += s1 * smoothstep(0.68, 0.98, l1) * 0.65;
      glow += s2 * smoothstep(0.74, 0.99, l2) * 0.35;
    }
    glow /= 8.0;
    glow *= vec3(0.98, 1.01, 1.06);
    c = 1.0 - (1.0 - c) * (1.0 - clamp(glow * uBloom, 0.0, 0.85));
  }

  float lum = dot(c, vec3(0.299, 0.587, 0.114));

  if (uHalftone > 0.005) {
    vec2 rp = mat2(0.7071, -0.7071, 0.7071, 0.7071) * p;
    vec2 cell = fract(rp / 6.5) - 0.5;
    float dotMask = 1.0 - smoothstep(0.18, 0.34, length(cell));
    float skyMask = smoothstep(420.0, 20.0, p.y) * smoothstep(0.42, 0.88, lum);
    c = mix(c, min(vec3(1.0), c + vec3(0.075, 0.055, 0.10)), dotMask * skyMask * uHalftone * 0.55);
  }

  if (uTintL.a > 0.0) c = mix(c, mix(uTintS, uTintL.rgb, lum), uTintL.a);
  c = mix(c, 1.0 - c, uInvert);
  c = mix(c, vec3(1.0), uFlash);
  c = mix(c, vec3(0.0), uBlack);

  if (uVignette > 0.001) {
    vec2 vd = (gl_FragCoord.xy / uOutRes) - 0.5;
    float vig = 1.0 - dot(vd, vd) * uVignette * 1.35;
    c *= clamp(vig, 0.0, 1.0);
  }

  float sl = 0.5 + 0.5 * cos(6.28318 * p.y / 4.0);
  c *= 1.0 - uScan * sl;
  if (uGrain > 0.0005) {
    float gr = ign(gl_FragCoord.xy + vec2(floor(uTime * 30.0) * 17.3, floor(uTime * 30.0) * 9.1)) - 0.5;
    c += gr * uGrain;
  }
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

export function createPost(canvas, ss = 1.5) {
  const PW = Math.round(W * ss), PH = Math.round(H * ss);
  canvas.width = PW; canvas.height = PH;
  const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true, antialias: false, alpha: false });
  if (!gl) throw new Error('no webgl');
  const sh = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  const U = (n) => gl.getUniformLocation(pr, n);
  const u = {
    res: U('uRes'), outRes: U('uOutRes'), rgb: U('uRgb'), radialCA: U('uRadialCA'), lens: U('uLens'),
    bloom: U('uBloom'), halftone: U('uHalftone'), vignette: U('uVignette'), grain: U('uGrain'), time: U('uTime'),
    bands: U('uBands'), blocks: U('uBlocks'), blockD: U('uBlockD'), tintS: U('uTintS'), tintL: U('uTintL'),
    invert: U('uInvert'), flash: U('uFlash'), black: U('uBlack'), scan: U('uScan'), radial: U('uRadial'), mblur: U('uMblur'), shake: U('uShake'),
  };
  gl.viewport(0, 0, PW, PH);
  const bands = new Float32Array(MAXB * 4), blocks = new Float32Array(MAXB * 4), blockD = new Float32Array(MAXB * 4);
  return {
    render(scene, fx, OPT = DEFAULT_OPT) {
      const pro = OPT.pro !== false;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scene);
      bands.fill(0); blocks.fill(0); blockD.fill(0);
      fx.bands.slice(0, MAXB).forEach((b, i) => { bands[i * 4] = b[0]; bands[i * 4 + 1] = b[1]; bands[i * 4 + 2] = b[2]; });
      fx.blocks.slice(0, MAXB).forEach((k, i) => { blocks.set([k[0], k[1], k[2], k[3]], i * 4); blockD.set([k[4], k[5], 0, 0], i * 4); });
      const t = fx.tint;
      const lensMul = pro ? (OPT.lens ?? 1) : 0;
      const mbMul = OPT.mblurMul ?? 1;
      const scanMul = OPT.scanMul ?? 1;
      const baseBloom = fx.bloom >= 0 ? fx.bloom : (OPT.bloom ?? 0.42);
      const bloomVal = pro ? baseBloom * ((OPT.bloom ?? 0.42) / 0.42) : 0;
      gl.uniform2f(u.res, W, H);
      gl.uniform2f(u.outRes, PW, PH);
      gl.uniform2f(u.rgb, fx.rgb[0], fx.rgb[1]);
      gl.uniform1f(u.radialCA, (fx.radialCA || 0) * lensMul);
      gl.uniform1f(u.lens, (fx.lens || 0) * lensMul);
      gl.uniform1f(u.bloom, Math.min(1.0, Math.max(0.0, bloomVal)));
      gl.uniform1f(u.halftone, pro ? (fx.halftone || 0) * (OPT.halftone ?? 0.65) : 0);
      gl.uniform1f(u.vignette, pro ? (fx.vignette ?? 0.09) : 0);
      gl.uniform1f(u.grain, pro ? (fx.grain ?? 0.015) * scanMul : 0);
      gl.uniform1f(u.time, fx.t || 0);
      gl.uniform4fv(u.bands, bands); gl.uniform4fv(u.blocks, blocks); gl.uniform4fv(u.blockD, blockD);
      gl.uniform3f(u.tintS, ...(t ? t.shadow : [0, 0, 0])); gl.uniform4f(u.tintL, ...(t ? t.light : [0, 0, 0]), t ? (t.amt ?? 1) : 0);
      gl.uniform1f(u.invert, fx.invert); gl.uniform1f(u.flash, fx.flash); gl.uniform1f(u.black, fx.black);
      gl.uniform1f(u.scan, fx.scan * scanMul);
      const r = fx.radial; gl.uniform3f(u.radial, r ? r.x : 0, r ? r.y : 0, r ? r.k * mbMul : 0);
      gl.uniform2f(u.mblur, fx.mblur ? fx.mblur.dx * mbMul : 0, fx.mblur ? fx.mblur.dy * mbMul : 0);
      gl.uniform2f(u.shake, fx.shake[0], fx.shake[1]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
