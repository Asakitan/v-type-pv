# Compare mean RGB of rendered snapshots with the original film.  python -I tools/means_check.py <tag> <fromFrame> <toFrame> [step]
import sys, os, json, numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tag, a, b = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); step = int(sys.argv[4]) if len(sys.argv) > 4 else 1
orig = json.load(open(os.path.join(ROOT, 'docs', 'original_means.json')))['rgb']
tot = []; 
for n in range(a, b + 1, step):
    p = os.path.join(ROOT, 'out', 'snap_' + tag, 'f%04d.png' % n)
    if not os.path.exists(p): continue
    im = np.asarray(Image.open(p).convert('RGB').resize((90, 160)), np.float32).reshape(-1, 3).mean(0)
    o = np.array(orig[n - 1], np.float32); d = np.abs(im - o).mean(); tot.append(d)
    print('#%d  ours (%3d,%3d,%3d)  orig (%3d,%3d,%3d)  diff %.0f' % (n, *im, *o, d))
print('mean diff %.1f over %d frames' % (np.mean(tot), len(tot)))
