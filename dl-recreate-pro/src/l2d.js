// V7.2 Ultra-Crisp 3K (2688x3600, 9.68 MP) WebGL Continuous-Mesh Live2D Engine:
// - Symmetric Center-Anchored Mouth Closure (yCenter = 455.3, zero chin pull-up ghost, zero lower-lip shadow crease!)
// - Restrained commercial PV mouth timing: opens ONCE in S04 on hand-reach, and closes once + opens ONCE on 9.12s Wink in S07!
import { clamp, lerp, sstep, vnoise, rad, W, H } from './core.js';

export function blinkProgress(t, tStart, dur = 0.24) {
  const u = (t - tStart) / dur;
  if (u <= 0 || u >= 1) return 0;
  if (u < 0.32) { const k = u / 0.32; return k * k * (3 - 2 * k); }
  if (u < 0.46) return 1;
  const k = 1 - (u - 0.46) / 0.54;
  return k * k * (3 - 2 * k);
}

// Clean, restrained commercial-PV mouth curve (0.0 = centered closed smile ︶, 1.0 = radiant open smile — NO chattering!)
export function getMouthOpen(t, mode = 's07', amp = 1.0) {
  if (amp <= 0.01) return 1.0;
  let target = 1.0;
  if (mode === 's04') {
    // S04 (2.03..3.55s): Enters with calm closed smile (0.0) -> opens ONCE smoothly at 2.58..2.76s into radiant smile (1.0) and holds!
    target = sstep(2.58, 2.76, t);
  } else if (mode === 's07') {
    // S07 (6.50..9.73s): Arrives with open smile (1.0) -> closes calmly at 7.65..7.85s into poised smile (0.0) -> opens ONCE on 9.10s Wink!
    const closePhase = sstep(7.65, 7.85, t) * (1.0 - sstep(9.08, 9.24, t));
    target = 1.0 - closePhase;
  } else {
    target = 1.0;
  }
  return lerp(1.0, target, Math.min(1.0, amp));
}

export function getBlinkAndGaze(t, mode = 's07', amp = 1.0) {
  if (amp <= 0.01) return { blinkL: 0, blinkR: 0, gazeX: 0, gazeY: 0, isWink: 0, mouthOpen: 1.0 };
  const a = Math.min(1, amp);
  const gazeX = (Math.sin(t * 1.25 + 0.4) * 2.2 + vnoise(t * 0.85, 17) * 1.4) * a;
  const gazeY = (Math.cos(t * 1.02 + 1.1) * 1.2 + vnoise(t * 0.75, 29) * 0.8) * a;
  const mouthOpen = getMouthOpen(t, mode, a);
  if (mode === 's04') {
    const b = Math.max(blinkProgress(t, 2.54, 0.25), blinkProgress(t, 3.08, 0.20));
    const entryLookX = -3.2 * (1.0 - sstep(2.05, 2.50, t)) * a;
    return { blinkL: b * a, blinkR: b * a, gazeX: gazeX + entryLookX, gazeY, isWink: 0, mouthOpen };
  }
  const both = Math.max(blinkProgress(t, 7.16, 0.24), blinkProgress(t, 8.22, 0.23));
  const wink = blinkProgress(t, 9.12, 0.34);
  return {
    blinkL: Math.max(both, wink) * a,
    blinkR: both * a,
    gazeX,
    gazeY,
    isWink: wink * a,
    mouthOpen,
  };
}

function computeKinematics(t, mode, amp, nodExtraDeg = 0) {
  const breathSin = Math.sin(t * 2.15);
  let torsoDy = -6.8 * breathSin * amp;
  const bg = getBlinkAndGaze(t, mode, amp);

  let headDeg = 2.6 * Math.sin(t * 1.28 - 0.55) + nodExtraDeg + bg.isWink * 2.2;
  let headDx = 2.6 * Math.sin(t * 1.28 - 0.55);
  let headDy = -2.2 * Math.cos(t * 2.15 - 0.45);
  let armLDeg = 4.8 * Math.sin(t * 1.55 - 0.45) - 1.5 * breathSin;
  let armRDeg = -5.2 * Math.sin(t * 1.48 + 0.75) + 1.7 * breathSin;
  let legDeg = 2.1 * Math.sin(t * 1.62 - 0.7);
  let skirtMul = 1.0;
  let windImpX = 0.0, windImpY = 0.0;

  if (mode === 's01') {
    const whip1 = sstep(0.76, 0.88, t);
    skirtMul = 1.35 + 1.2 * whip1;
    legDeg += 1.8 * Math.sin(t * 3.2) - 3.2 * whip1;
    windImpX = 12.0 * Math.sin(t * 2.6) + 18.0 * whip1;
    windImpY = -10.0 * sstep(0.25, 0.78, t) + 36.0 * whip1;
  } else if (mode === 's02') {
    const rushIn = 1.0 - sstep(0.95, 1.30, t);
    const dtStop = Math.max(0.0, t - 1.24);
    const springStop = (t > 1.24) ? Math.exp(-3.6 * dtStop) * Math.sin(dtStop * 11.2) : 0.0;
    const whipOut = sstep(1.80, 1.96, t);

    legDeg += -2.8 * rushIn + 4.4 * springStop - 3.6 * whipOut;
    torsoDy += (-10.0 * springStop + 14.0 * whipOut) * amp;
    skirtMul = 1.35 + 1.85 * Math.abs(springStop) + 0.9 * rushIn + 1.4 * whipOut;
    armRDeg += -5.5 * springStop + 4.0 * rushIn;
    windImpX = -14.0 * rushIn + 26.0 * springStop - 12.0 * whipOut;
    windImpY = 26.0 * rushIn - 30.0 * springStop + 34.0 * whipOut;
  } else if (mode === 's04') {
    const rushIn = 1.0 - sstep(2.04, 2.46, t);
    const dtSettle = Math.max(0.0, t - 2.32);
    const springSettle = (t > 2.32) ? Math.exp(-3.7 * dtSettle) * Math.sin(dtSettle * 9.4) : 0.0;
    const whipOut = sstep(3.34, 3.55, t);

    headDeg += -3.6 * rushIn + 3.8 * springSettle - 5.4 * whipOut;
    headDx += -6.5 * rushIn + 5.5 * springSettle - 9.5 * whipOut;
    headDy += 4.5 * rushIn - 5.2 * springSettle + 3.0 * whipOut;

    armLDeg += 7.4 * rushIn - 5.2 * springSettle - 6.5 * whipOut;
    armRDeg += -4.5 * rushIn + 3.8 * springSettle + 5.5 * whipOut;
    torsoDy += (6.0 * rushIn - 6.5 * springSettle) * amp;
    skirtMul = 1.25 + 1.3 * Math.abs(springSettle);

    windImpX = 34.0 * rushIn - 22.0 * springSettle + 48.0 * whipOut;
    windImpY = -12.0 * rushIn + 10.0 * springSettle - 14.0 * whipOut;
  } else if (mode === 's07') {
    const dtArr = Math.max(0.0, t - 6.52);
    const arrSpring = Math.exp(-3.4 * dtArr) * Math.sin(dtArr * 8.2);
    headDeg += 2.2 * arrSpring;
    armLDeg += -4.2 * arrSpring;
    armRDeg += 4.2 * arrSpring;
    legDeg += 2.5 * arrSpring;
    windImpX = 20.0 * Math.exp(-3.2 * dtArr);
    windImpY = -14.0 * arrSpring;
  }

  return {
    bg,
    breath: breathSin * amp,
    torsoDy,
    headRot: rad(headDeg * amp),
    headDx: headDx * amp,
    headDy: headDy * amp,
    armLRot: rad(armLDeg * amp),
    armRRot: rad(armRDeg * amp),
    legRot: rad(legDeg * amp),
    skirtMul,
    windImpX: windImpX * amp,
    windImpY: windImpY * amp,
  };
}

const VS = `
precision highp float;
attribute vec2 aUv;
varying vec2 vUv;

uniform float uPass;
uniform float uTime;
uniform float uAmp;
uniform float uTorsoDy;
uniform float uBreath;
uniform float uHeadRot;
uniform vec2 uHeadShift;
uniform float uArmLRot;
uniform float uArmRRot;
uniform float uLegRot;
uniform float uSkirtMul;
uniform vec2 uWindImp;
uniform float uMouthOpen;

uniform vec2 uCamPivot;
uniform vec2 uCamScreen;
uniform float uCamScale;
uniform float uCamRot;
uniform vec2 uLogicalView;

vec2 rotAround(vec2 p, vec2 piv, float ang) {
  float c = cos(ang), s = sin(ang);
  vec2 d = p - piv;
  return piv + vec2(c * d.x - s * d.y, s * d.x + c * d.y);
}

float sharedSideLockDx(vec2 p, float wHeadCore, float windX) {
  float m = wHeadCore * smoothstep(325.0, 505.0, p.y) * smoothstep(80.0, 175.0, abs(p.x - 842.0));
  return (sin(uTime * 2.2 - p.y * 0.008) * 3.8 * uAmp + windX * 0.22) * m;
}

float sharedChinDy(vec2 p) {
  float rChin = length((p - vec2(898.0, 488.0)) / vec2(58.0, 24.0));
  float mChin = smoothstep(1.0, 0.2, rChin);
  return (uMouthOpen - 1.0) * 1.8 * mChin * uAmp;
}

void main() {
  vUv = aUv;
  vec2 p = aUv * vec2(1792.0, 2400.0);
  vec2 headPiv = vec2(842.0, 520.0);

  float wHeadY = 1.0 - smoothstep(485.0, 552.0, p.y);
  float wHeadCoreX = 1.0 - smoothstep(260.0, 360.0, abs(p.x - 842.0));
  float wHeadCore = wHeadY * wHeadCoreX;

  if (uPass < 0.5) {
    float wTwinFollowY = 1.0 - smoothstep(485.0, 1120.0, p.y);
    float wTwinFollowX = 1.0 - smoothstep(260.0, 740.0, abs(p.x - 842.0));
    float wHairHead = max(wHeadCore, wTwinFollowY * wTwinFollowX * 0.88);

    vec2 q = p;
    q.x += sharedSideLockDx(p, wHeadCore, uWindImp.x);
    q.y += sharedChinDy(p);
    vec2 qHeadMoved = rotAround(q, headPiv, uHeadRot) + uHeadShift;
    q = mix(q, qHeadMoved, wHairHead);

    float outerTailMask = max(
      smoothstep(245.0, 355.0, abs(p.x - 842.0)),
      smoothstep(492.0, 650.0, p.y)
    );
    float wWind = outerTailMask * uAmp;
    float ph1 = uTime * 1.85 - p.y * 0.0026 - p.x * 0.0012;
    float ph2 = uTime * 1.12 - p.y * 0.0018 + p.x * 0.0019;
    float breeze = 6.0 * sin(uTime * 0.60);
    float tipGain = 0.48 + 0.68 * smoothstep(320.0, 1950.0, p.y);
    vec2 wind = vec2(
      (breeze + sin(ph1) * 18.5 + sin(ph2 * 1.6 + 0.8) * 6.2) * tipGain,
      (cos(ph1 + 0.5) * 9.0 + sin(ph2) * 4.5) * tipGain
    ) * wWind + uWindImp * outerTailMask * tipGain;

    float breathFollow = mix(0.68, 1.0, wHairHead);
    p = q + wind + vec2(0.0, uTorsoDy * breathFollow);
  } else {
    vec2 q = p;

    float collarMask = smoothstep(545.0, 610.0, p.y);
    float wChest = collarMask * (1.0 - smoothstep(120.0, 300.0, length((p - vec2(865.0, 760.0)) / vec2(1.0, 1.25))));
    q += (p - vec2(865.0, 760.0)) * (uBreath * 0.014 * wChest);

    float wSkirt = smoothstep(1010.0, 1175.0, p.y) * (1.0 - smoothstep(1320.0, 1455.0, p.y));
    q.x += (sin(uTime * 2.2 - p.x * 0.006 - p.y * 0.004) * 5.4 * uAmp + uWindImp.x * 0.28) * wSkirt * uSkirtMul;
    q.y += (cos(uTime * 1.95 - p.x * 0.005) * 2.6 * uAmp + uWindImp.y * 0.22) * wSkirt * uSkirtMul;

    q.x += sharedSideLockDx(p, wHeadCore, uWindImp.x);
    q.y += sharedChinDy(p);
    vec2 qHead = rotAround(q, headPiv, uHeadRot) + uHeadShift;
    q = mix(q, qHead, wHeadCore);

    float wArmL = smoothstep(748.0, 660.0, p.x) * smoothstep(498.0, 540.0, p.y) * (1.0 - smoothstep(865.0, 935.0, p.y));
    vec2 qArmL = rotAround(q, vec2(728.0, 588.0), uArmLRot);
    qArmL.y += (sin(uTime * 1.55 - 1.1) * 6.5 * uAmp + uWindImp.y * 0.35) * smoothstep(420.0, 200.0, p.x);
    q = mix(q, qArmL, wArmL);

    float wArmR = smoothstep(1012.0, 1090.0, p.x) * smoothstep(555.0, 605.0, p.y) * (1.0 - smoothstep(1035.0, 1105.0, p.y));
    vec2 qArmR = rotAround(q, vec2(1048.0, 650.0), uArmRRot);
    qArmR.y += (cos(uTime * 1.48 + 0.2) * 7.0 * uAmp + uWindImp.y * 0.35) * smoothstep(1320.0, 1550.0, p.x);
    q = mix(q, qArmR, wArmR);

    float wLegs = smoothstep(1255.0, 1390.0, p.y);
    vec2 qLegs = rotAround(q, vec2(875.0, 1295.0), uLegRot);
    qLegs.x += (sin(uTime * 1.65 - p.y * 0.0018) * 5.8 * uAmp + uWindImp.x * 0.24) * smoothstep(1400.0, 2150.0, p.y);
    q = mix(q, qLegs, wLegs);

    p = q + vec2(0.0, uTorsoDy);
  }

  vec2 dCam = (p - uCamPivot) * uCamScale;
  float cc = cos(uCamRot), cs = sin(uCamRot);
  vec2 pView = uCamScreen + vec2(cc * dCam.x - cs * dCam.y, cs * dCam.x + cc * dCam.y);

  vec2 ndc = vec2((pView.x / uLogicalView.x) * 2.0 - 1.0, 1.0 - (pView.y / uLogicalView.y) * 2.0);
  gl_Position = vec4(ndc, 0.0, 1.0);
}
`;

const FS = `
precision highp float;
varying vec2 vUv;

uniform float uPass;
uniform sampler2D uTexMain;
uniform sampler2D uTexClosed;
uniform vec4 uFcBox;
uniform float uBlinkL;
uniform float uBlinkR;
uniform vec2 uGaze;
uniform float uMouthOpen;

void evalEye(vec2 p, vec2 c, vec2 rad, float yLid, float blink, out float dyOut, out float blendOut) {
  vec2 d = (p - c) / rad;
  float r = length(d);
  float m = smoothstep(1.0, 0.34, r) * smoothstep(350.0, 362.0, p.y);

  float irisM = smoothstep(0.58, 0.15, r) * (1.0 - clamp(blink * 2.4, 0.0, 1.0));
  float sq = 1.0 - 0.78 * clamp(blink * 1.45, 0.0, 1.0) * m;
  float warpedY = (p.y < yLid) ? (yLid + (p.y - yLid) / max(0.20, sq)) : p.y;
  dyOut = (warpedY - p.y) - uGaze.y * irisM;

  float bWeight = smoothstep(0.28, 0.64, blink);
  float socketMask = smoothstep(1.18, 0.68, r) * smoothstep(420.0, 408.0, p.y);
  blendOut = bWeight * socketMask;
}

void main() {
  if (uPass < 0.5) {
    vec4 c0 = texture2D(uTexMain, vUv);
    gl_FragColor = vec4(c0.rgb * c0.a, c0.a);
    return;
  }

  vec2 p = vUv * vec2(1792.0, 2400.0);

  // Fast path outside face (eyes + mouth) zone
  if (p.y < 318.0 || p.y > 486.0 || p.x < 755.0 || p.x > 1045.0) {
    vec4 c0 = texture2D(uTexMain, vUv);
    gl_FragColor = vec4(c0.rgb * c0.a, c0.a);
    return;
  }

  // Branch A: Symmetric Center-Anchored Mouth Zone (y >= 428.0, centered at (899.5, 455.3)!)
  // - Never samples outside [438.5..472.0] of uTexMain -> ZERO dark chin/neck pull-up ghost!
  // - Surrounded by spotless porcelain skin from uTexClosed -> ZERO lower-lip crease ghost!
  if (p.y >= 428.0) {
    if (uMouthOpen >= 0.985) {
      vec4 cOrig = texture2D(uTexMain, vUv);
      gl_FragColor = vec4(cOrig.rgb * cOrig.a, cOrig.a);
      return;
    }

    vec2 cM = vec2(899.5, 455.3);
    float rSocket = length((p - cM) / vec2(48.0, 26.5));
    if (rSocket >= 1.0) {
      vec4 cOrig = texture2D(uTexMain, vUv);
      gl_FragColor = vec4(cOrig.rgb * cOrig.a, cOrig.a);
      return;
    }

    // Spotless closed-smile patch at this exact pixel (smile curve centered at y=455.3, pure porcelain above & below!)
    vec2 fcUv = (p - uFcBox.xy) / uFcBox.zw;
    vec4 colClosedM = texture2D(uTexClosed, clamp(fcUv, vec2(0.002), vec2(0.998)));
    vec4 colOrig = texture2D(uTexMain, vUv);

    // Symmetrically compress the open mouth vertically & slightly horizontally around center (899.5, 455.3)
    float kY = max(0.20, uMouthOpen);
    float kX = mix(0.86, 1.0, clamp(uMouthOpen, 0.0, 1.0));
    float wy = cM.y + (p.y - cM.y) / kY;
    float wx = cM.x + (p.x - cM.x) / kX;

    // Gate strictly inside the open mouth's real lip bounds [438.5..471.5] x [863..936] so dark neck/jaw is NEVER pulled in!
    float inVert = smoothstep(17.5, 13.5, abs(wy - cM.y));
    float inHoriz = smoothstep(39.0, 32.0, abs(wx - cM.x));
    float openVis = inVert * inHoriz * smoothstep(0.08, 0.32, uMouthOpen);

    vec4 colSquashed = texture2D(uTexMain, clamp(vec2(wx, wy), vec2(855.0, 437.0), vec2(945.0, 472.5)) / vec2(1792.0, 2400.0));
    vec4 innerMouth = mix(colClosedM, colSquashed, openVis);

    // Smooth outer socket feather to original face skin
    float socketAlpha = smoothstep(1.0, 0.72, rSocket) * smoothstep(428.0, 434.0, p.y);
    vec4 cm = mix(colOrig, innerMouth, socketAlpha);
    gl_FragColor = vec4(cm.rgb * cm.a, cm.a);
    return;
  }

  // Branch B: Eye blink / wink / living gaze zone (318.0 <= y < 428.0)
  float dyL, blL, dyR, blR;
  evalEye(p, vec2(831.0, 376.0), vec2(58.0, 35.0), 386.0, uBlinkL, dyL, blL);
  evalEye(p, vec2(973.0, 377.0), vec2(55.0, 35.0), 387.0, uBlinkR, dyR, blR);

  float irL = smoothstep(0.58, 0.15, length((p - vec2(831.0, 374.0)) / vec2(32.0, 22.0))) * (1.0 - clamp(uBlinkL * 2.4, 0.0, 1.0));
  float irR = smoothstep(0.58, 0.15, length((p - vec2(973.0, 375.0)) / vec2(30.0, 22.0))) * (1.0 - clamp(uBlinkR * 2.4, 0.0, 1.0));
  float dxGaze = -uGaze.x * (irL + irR);

  vec2 pOpen = p + vec2(dxGaze, dyL + dyR);
  vec4 colOpen = texture2D(uTexMain, pOpen / vec2(1792.0, 2400.0));

  float bl = clamp(blL + blR, 0.0, 1.0);
  if (bl > 0.002) {
    vec2 fcUv = (p - uFcBox.xy) / uFcBox.zw;
    vec4 colClosed = texture2D(uTexClosed, clamp(fcUv, vec2(0.002), vec2(0.998)));
    vec4 cm = mix(colOpen, colClosed, bl);
    gl_FragColor = vec4(cm.rgb * cm.a, cm.a);
  } else {
    gl_FragColor = vec4(colOpen.rgb * colOpen.a, colOpen.a);
  }
}
`;

let GL_STATE = null;

function initGL(glRig) {
  if (GL_STATE && GL_STATE.rigRef === glRig) return GL_STATE;

  const canvas = GL_STATE ? GL_STATE.canvas : document.createElement('canvas');
  canvas.width = 1792; canvas.height = 2400;

  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true });
  if (!gl) return null;

  const compile = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);

  const NX = 80, NY = 108;
  const verts = new Float32Array((NX + 1) * (NY + 1) * 2);
  let vp = 0;
  for (let j = 0; j <= NY; j++) {
    const v = j / NY;
    for (let i = 0; i <= NX; i++) {
      verts[vp++] = i / NX;
      verts[vp++] = v;
    }
  }
  const indices = new Uint16Array(NX * NY * 6);
  let ip = 0;
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const a = j * (NX + 1) + i;
      const b = a + 1;
      const c = a + (NX + 1);
      const d = c + 1;
      indices[ip++] = a; indices[ip++] = b; indices[ip++] = c;
      indices[ip++] = b; indices[ip++] = d; indices[ip++] = c;
    }
  }

  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);

  const ibo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

  const aUv = gl.getAttribLocation(prog, 'aUv');
  gl.enableVertexAttribArray(aUv);
  gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);

  const mkTex = (img) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    return t;
  };

  const texHair = mkTex(glRig.backHair);
  const texBody = mkTex(glRig.bodyOpen);
  const texClosed = mkTex(glRig.faceClosed);

  const U = (n) => gl.getUniformLocation(prog, n);
  GL_STATE = {
    rigRef: glRig, canvas, gl, prog, count: indices.length,
    texHair, texBody, texClosed,
    u: {
      pass: U('uPass'), time: U('uTime'), amp: U('uAmp'),
      torsoDy: U('uTorsoDy'), breath: U('uBreath'),
      headRot: U('uHeadRot'), headShift: U('uHeadShift'),
      armLRot: U('uArmLRot'), armRRot: U('uArmRRot'), legRot: U('uLegRot'),
      skirtMul: U('uSkirtMul'), windImp: U('uWindImp'), mouthOpen: U('uMouthOpen'),
      camPivot: U('uCamPivot'), camScreen: U('uCamScreen'),
      camScale: U('uCamScale'), camRot: U('uCamRot'), logicalView: U('uLogicalView'),
      texMain: U('uTexMain'), texClosed: U('uTexClosed'), fcBox: U('uFcBox'),
      blinkL: U('uBlinkL'), blinkR: U('uBlinkR'), gaze: U('uGaze'),
    }
  };
  return GL_STATE;
}

export function resetL2DCache() { GL_STATE = null; }

function executePasses(S, A, t, mode, amp, nodExtraDeg, cam) {
  const { gl, u, count } = S;
  if (S.canvas.width !== cam.pw || S.canvas.height !== cam.ph) {
    S.canvas.width = cam.pw;
    S.canvas.height = cam.ph;
  }

  const kin = computeKinematics(t, mode, amp, nodExtraDeg);

  gl.viewport(0, 0, cam.pw, cam.ph);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  gl.useProgram(S.prog);
  gl.uniform1f(u.time, t);
  gl.uniform1f(u.amp, amp);
  gl.uniform1f(u.torsoDy, kin.torsoDy);
  gl.uniform1f(u.breath, kin.breath);
  gl.uniform1f(u.headRot, kin.headRot);
  gl.uniform2f(u.headShift, kin.headDx, kin.headDy);
  gl.uniform1f(u.armLRot, kin.armLRot);
  gl.uniform1f(u.armRRot, kin.armRRot);
  gl.uniform1f(u.legRot, kin.legRot);
  gl.uniform1f(u.skirtMul, kin.skirtMul);
  gl.uniform2f(u.windImp, kin.windImpX, kin.windImpY);
  gl.uniform1f(u.mouthOpen, kin.bg.mouthOpen);

  gl.uniform2f(u.camPivot, cam.ax, cam.ay);
  gl.uniform2f(u.camScreen, cam.sx, cam.sy);
  gl.uniform1f(u.camScale, cam.s);
  gl.uniform1f(u.camRot, cam.rot);
  gl.uniform2f(u.logicalView, cam.vw, cam.vh);

  const fb = A.glRig.fcBox;
  gl.uniform4f(u.fcBox, fb[0], fb[1], fb[2], fb[3]);
  gl.uniform1f(u.blinkL, kin.bg.blinkL);
  gl.uniform1f(u.blinkR, kin.bg.blinkR);
  gl.uniform2f(u.gaze, kin.bg.gazeX, kin.bg.gazeY);

  gl.uniform1f(u.pass, 0.0);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, S.texHair);
  gl.uniform1i(u.texMain, 0);
  gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);

  gl.uniform1f(u.pass, 1.0);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, S.texBody);
  gl.uniform1i(u.texMain, 0);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, S.texClosed);
  gl.uniform1i(u.texClosed, 1);
  gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);

  return kin.torsoDy;
}

export function renderL2DViewport(A, t, {
  ax = 896, ay = 1200, sx = 360, sy = 640, s = 1.0, rot = 0,
  mode = 's04', amp = 1.0, nodExtraDeg = 0, ss = 1.5,
} = {}) {
  const pw = Math.round(W * ss), ph = Math.round(H * ss);
  if (!A.glRig) {
    if (!GL_STATE || !GL_STATE.fallbackView) {
      const c = document.createElement('canvas'); c.width = pw; c.height = ph;
      GL_STATE = { fallbackView: true, canvas: c, ctx: c.getContext('2d') };
    }
    const g = GL_STATE.ctx;
    if (GL_STATE.canvas.width !== pw) { GL_STATE.canvas.width = pw; GL_STATE.canvas.height = ph; }
    g.setTransform(ss, 0, 0, ss, 0, 0);
    g.clearRect(0, 0, W, H);
    g.save(); g.translate(sx, sy); g.rotate(rot); g.scale(s, s);
    g.drawImage(A.charB, -ax, -ay + Math.sin(t * 2.15) * -6 * amp, 1792, 2400);
    g.restore();
    return GL_STATE.canvas;
  }

  const S = initGL(A.glRig);
  executePasses(S, A, t, mode, amp, nodExtraDeg, {
    pw, ph, ax, ay, sx, sy, s, rot, vw: W, vh: H,
  });
  return S.canvas;
}

export function renderL2DCharacter(A, t, { mode = 's07', amp = 1.0, nodExtraDeg = 0 } = {}) {
  if (!A.glRig) {
    if (!GL_STATE || !GL_STATE.fallback) {
      const c = document.createElement('canvas'); c.width = 1792; c.height = 2400;
      GL_STATE = { fallback: true, canvas: c, ctx: c.getContext('2d') };
    }
    const g = GL_STATE.ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, 1792, 2400);
    g.drawImage(A.charB, 0, Math.sin(t * 2.15) * -6 * amp, 1792, 2400);
    return { outBuf: GL_STATE.canvas, cs: 1.0, pad: 0, torsoDy: 0 };
  }

  const S = initGL(A.glRig);
  const torsoDy = executePasses(S, A, t, mode, amp, nodExtraDeg, {
    pw: 1400, ph: 1875, ax: 0, ay: 0, sx: 0, sy: 0, s: 1.0, rot: 0, vw: 1792, vh: 2400,
  });
  return { outBuf: S.canvas, cs: 1400 / 1792, pad: 0, torsoDy };
}
