// Loads the WebGL Continuous Triangle-Mesh Live2D textures (Pose 2) + Illustrated Gothic-Cyberpunk Valkyrie Chainsaw-Wing Rig:
// - gl_back_hair.png : complete uninterrupted back hair & twin-tails
// - gl_body_open.png : seamless connected foreground body + original open eyes
// - gl_face_closed.png : pixel-aligned [630, 270, 440, 240] original closed-eye face patch
// - wing_arch.png & wing_blade.png : lineless flat-shaded Gothic-Cyberpunk Valkyrie wing-arm arch & curved katana-feather blade
const load = (src) => new Promise((res, rej) => {
  const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('cannot load ' + src)); im.src = src;
});
const loadOpt = (src) => load(src).catch(() => null);

export async function loadAssets(base = '../assets/') {
  const [charB, backHair, bodyOpen, faceClosed, wingArch, wingBlade] = await Promise.all([
    load(base + 'char_b.png'),
    loadOpt(base + 'gl_back_hair.png'),
    loadOpt(base + 'gl_body_open.png'),
    loadOpt(base + 'gl_face_closed.png'),
    loadOpt(base + 'wing_arch.png'),
    loadOpt(base + 'wing_blade.png'),
  ]);
  const glRig = (backHair && bodyOpen && faceClosed)
    ? { backHair, bodyOpen, faceClosed, fcBox: [630, 270, 440, 240] }
    : null;
  const wingRig = (wingArch && wingBlade)
    ? { arch: wingArch, blade: wingBlade }
    : null;
  return { charA: charB, charB, glRig, wingRig };
}
