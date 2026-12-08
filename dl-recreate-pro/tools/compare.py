# Build side-by-side sheets: [original frame | our frame] for each requested original-frame number.
import argparse, os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORIG = os.path.join(ROOT, '..', 'dl-analysis', 'frames_all', 'f%04d.jpg')
ap = argparse.ArgumentParser()
ap.add_argument('--frames', required=True); ap.add_argument('--sheet', required=True)
ap.add_argument('--snapdir', default='snap'); ap.add_argument('--cols', type=int, default=3); ap.add_argument('--w', type=int, default=240); ap.add_argument('--single', action='store_true')
a = ap.parse_args()
OURS = os.path.join(ROOT, 'out', a.snapdir, 'f%04d.png')
fs = [int(x) for x in a.frames.split(',')]
font = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 18)
w = a.w; h = int(w * 1280 / 720)
os.makedirs(os.path.dirname(a.sheet), exist_ok=True)
rows = (len(fs) + a.cols - 1) // a.cols
S = Image.new('RGB', (a.cols * (2 * w + 8), rows * (h + 4)), (30, 30, 30))
for k, n in enumerate(fs):
    o = Image.open(ORIG % n).convert('RGB'); u = Image.open(OURS % n).convert('RGB')
    if a.single:
        P = Image.new('RGB', (1440 + 8, 1280), (30, 30, 30)); P.paste(o, (0, 0)); P.paste(u, (728, 0))
        P.save(os.path.join(os.path.dirname(a.sheet), 'f%04d.png' % n))
    x = (k % a.cols) * (2 * w + 8); y = (k // a.cols) * (h + 4)
    for j, im in enumerate((o, u)):
        S.paste(im.resize((w, h), Image.LANCZOS), (x + j * w, y))
    d = ImageDraw.Draw(S); d.rectangle([x, y + h - 22, x + 150, y + h], fill=(0, 0, 0))
    d.text((x + 4, y + h - 21), '#%d %.2fs' % (n, (n - 1) / 30), fill=(255, 255, 0), font=font)
    d.text((x + w + 4, y + 2), 'ours', fill=(0, 255, 255), font=font); d.text((x + 4, y + 2), 'orig', fill=(255, 128, 255), font=font)
S.save(a.sheet)


