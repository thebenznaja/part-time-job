"""Rebuilds public/tex from Poly Haven (CC0). Needs numpy and Pillow: python3 tools/polyhaven.py <cache folder>

Only the pattern is kept: each photo becomes a grey detail map with an even average (mid grey = no change), so the
game's own pastel colours show through. The normal map carries the relief. Skies become tiny light maps, stored
as v / (1 + v) so an ordinary image can hold their brightness.
"""
import json, os, sys, urllib.request
import numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'tex'); CACHE = sys.argv[1]
# name: (Poly Haven asset, contrast, size in pixels)
TEX = {'speck': ('terrazzo_tiles', .8, 512), 'tile': ('long_white_tiles', .75, 512), 'oak': ('oak_veneer_01', .75, 512), 'plank': ('wood_planks', .6, 512),
       'floor': ('laminate_floor_02', .85, 512), 'stone': ('concrete_floor_worn_001', 1.6, 512), 'brick': ('red_brick', .5, 512), 'grass': ('leafy_grass', .5, 512),
       'pave': ('hexagonal_concrete_paving', .55, 512), 'road': ('asphalt_04', .7, 512), 'plaster': ('patterned_clay_plaster', .8, 512), 'roof': ('clay_roof_tiles_02', .5, 512)}
ENV = {'day': 'kloofendal_48d_partly_cloudy_puresky'}
FLAT = ('speck', 'oak', 'floor', 'stone')  # too smooth for a relief map to show

def get(url, path):
    path = os.path.join(CACHE, path)
    if not os.path.exists(path): open(path, 'wb').write(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'game-asset-fetch/1.0'})).read())
    return path
def files(k): return json.load(open(get('https://api.polyhaven.com/files/' + k, k + '.json')))

def rgbe(path):
    b = open(path, 'rb').read(); i = b.index(b'\n\n') + 2; j = b.index(b'\n', i); _, h, _, w = b[i:j].split(); h, w = int(h), int(w); p = j + 1; out = np.zeros((h, w, 4), np.uint8)
    for y in range(h):
        p += 4
        for c in range(4):
            x = 0
            while x < w:
                n = b[p]; p += 1
                if n > 128: out[y, x:x + n - 128, c] = b[p]; p += 1; x += n - 128
                else: out[y, x:x + n, c] = np.frombuffer(b[p:p + n], np.uint8); p += n; x += n
    return out[..., :3] * np.exp2(out[..., 3:].astype(np.float32) - 136)

for name, (k, con, px) in TEX.items():
    f = files(k); d = next(v for q, v in f.items() if q.lower() in ('diffuse', 'col1', 'diff'))
    im = Image.open(get(d['1k']['jpg']['url'], k + '_d.jpg')).convert('RGB').resize((px, px), Image.LANCZOS); a = (np.asarray(im, np.float32) / 255) ** 2.2 @ np.array([.3, .59, .11], np.float32)
    q = np.fft.fftfreq(px)[:, None] ** 2 + np.fft.fftfreq(px) ** 2; low = np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * px / 10) ** 2 * q)).real   # wide blur that wraps round the edges
    v = a / np.maximum(low, 1e-3); v = 1 + (v / v.mean() - 1) * con; v = np.clip(v, .3, 1.75)
    Image.fromarray(np.uint8(np.clip(v / v.mean() * 128, 0, 255))).save(f'{OUT}/{name}.webp', quality=74, method=6)
    if name not in FLAT: Image.open(get(f['nor_gl']['1k']['jpg']['url'], k + '_n.jpg')).convert('RGB').resize((px, px), Image.LANCZOS).save(f'{OUT}/{name}_n.webp', quality=72, method=6)
for name, k in ENV.items():
    a = rgbe(get(files(k)['hdri']['1k']['hdr']['url'], k + '.hdr')); h, w, _ = a.shape; a = np.minimum(a, 12).reshape(64, h // 64, 128, w // 128, 3).mean((1, 3))
    a /= a.mean(); Image.fromarray(np.uint8(np.round(a / (1 + a) * 255))).save(f'{OUT}/{name}.png', optimize=True); print(name, a.max())
