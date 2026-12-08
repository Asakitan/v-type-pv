# Cut the two character sheets (white background JPEG) out into RGBA PNGs.
# Background = near-white, low-saturation pixels that are connected to the image border, plus big enclosed near-white pockets
# (between hair strands / arms). Small near-white spots (eye shine, hair highlights) stay. The soft floor shadow is removed too.
import sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi

def cut(src, dst):
    im = Image.open(src).convert('RGB'); a = np.asarray(im).astype(np.int16)
    mn = a.min(2); mx = a.max(2)
    cand = (mn >= 232) & ((mx - mn) <= 22)                 # white paper
    lab, n = ndi.label(cand)
    areas = ndi.sum(cand, lab, index=np.arange(1, n + 1))
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    keep = np.zeros(n + 1, bool)
    for i, ar in enumerate(areas, 1):
        if i in border or ar > 1800: keep[i] = True
    bg = keep[lab]
    # floor shadow: soft lavender-grey ellipse under the boots (below y=2150), light and low contrast
    h, w = bg.shape
    ys = np.arange(h)[:, None]
    shadow = (mn >= 185) & ((mx - mn) <= 60) & (ys > 2100) & (a[..., 2] >= a[..., 1])
    sl, sn = ndi.label(shadow)
    sar = ndi.sum(shadow, sl, index=np.arange(1, sn + 1))
    sk = np.zeros(sn + 1, bool)
    for i, ar in enumerate(sar, 1):
        if ar > 4000: sk[i] = True
    bg |= sk[sl]
    # soften: alpha from distance to the bg mask edge
    fg = ~bg
    fg = ndi.binary_opening(fg, iterations=1)
    alpha = ndi.gaussian_filter(fg.astype(np.float32), 0.9)
    alpha = np.clip((alpha - 0.15) / 0.7, 0, 1)
    # defringe: where alpha < 1 pull colour away from white
    rgb = np.asarray(im).astype(np.float32)
    edge = (alpha > 0) & (alpha < 1)
    k = np.where(edge, np.clip(1.0 - alpha, 0, 1), 0)[..., None]
    rgb = np.where(edge[..., None], np.clip((rgb - 255 * k) / np.maximum(1 - k, 0.25), 0, 255), rgb)
    out = np.dstack([rgb.astype(np.uint8), (alpha * 255).astype(np.uint8)])
    Image.fromarray(out, 'RGBA').save(dst)
    ys2, xs2 = np.where(alpha > 0.5); print(dst, im.size, 'bbox', xs2.min(), ys2.min(), xs2.max(), ys2.max())

cut(sys.argv[1], sys.argv[3] if False else sys.argv[2]) if len(sys.argv) == 3 else None


