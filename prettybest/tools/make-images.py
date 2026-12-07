# Snijdt nagelfoto's, beautyfoto's en het AG-logo uit de screenshots in bron/.
# Bewust weggelaten: tekstposts (klantenstop, KvK-foto met personen, acties en
# vrije plekjes), want die informatie staat als tekst op de site.
from pathlib import Path
from PIL import Image, ImageFilter
import numpy as np
ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'bron', ROOT / 'assets' / 'img'
OUT.mkdir(parents=True, exist_ok=True)
S = 1206 / 920
COLS = [(0, 399), (403, 802), (806, 1206)]
ROWS = {
  2: [(469, 986), (990, 1521), (1525, 2056), (2060, 2596)],
  3: [(477, 1009), (1013, 1545), (1549, 2081), (2085, 2617)],
}
def save(im, name, size=(800, 1000), q=85):
    im = im.copy(); im.thumbnail(size, Image.LANCZOS)
    im.filter(ImageFilter.UnsharpMask(radius=1.1, percent=30, threshold=2)).save(OUT / f'{name}.webp', quality=q, method=6)
def tile(n, r, c, top=.15):
    (x0, x1), (y0, y1) = COLS[c], ROWS[n][r]
    return Image.open(SRC / f'{n:02d}.png').convert('RGB').crop((x0 + 2, round(y0 + (y1 - y0) * top), x1 - 2, y1))
def grab(n, box):
    return Image.open(SRC / f'{n:02d}.png').convert('RGB').crop(tuple(round(v * S) for v in box))
TILES = {
  'glitter-lila': (2, 0, 0), 'nude-glans': (2, 0, 1), 'nude-parel': (2, 0, 2),
  'art-groen-goud': (2, 1, 0), 'art-zwart-groen': (2, 1, 1), 'french-stip': (2, 1, 2),
  'chrome-nude': (2, 2, 0), 'french-glitter': (2, 2, 1), 'nude-ringen': (2, 2, 2),
  'rood': (2, 3, 0), 'rood-klassiek': (2, 3, 1), 'roze': (2, 3, 2),
  'art-zebra': (3, 0, 0), 'french-zwart': (3, 0, 1), 'glitter-roze': (3, 0, 2),
  'art-goud': (3, 1, 0), 'art-bordeaux': (3, 1, 1), 'french-rood': (3, 1, 2),
  'art-oranje': (3, 2, 0), 'bordeaux': (3, 2, 1), 'chocolade': (3, 2, 2),
  'art-herfst': (3, 3, 0),
}
for name, (n, r, c) in TILES.items():
    save(tile(n, r, c), name)
save(grab(7, (0, 640, 920, 1770)), 'lashlift')
save(grab(8, (57, 422, 862, 1496)), 'brows')
save(grab(9, (57, 422, 862, 1496)), 'lashes')
# AG-logo uit de profielfoto, zwart op transparant
im = Image.open(SRC / '01.png').convert('L')
cx, cy = 135 * S, 388 * S
lg = im.crop(tuple(round(v) for v in (cx - 82 * S, cy - 64 * S, cx + 82 * S, cy + 48 * S)))
a = np.asarray(lg).astype(float)
alpha = np.clip((215 - a) / 150, 0, 1)
yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
alpha[np.hypot(xx + cx - 82 * S - cx, yy + cy - 64 * S - cy) > 92 * S] = 0
L = Image.new('LA', lg.size, (17, 0)); L.putalpha(Image.fromarray((alpha * 255).astype(np.uint8)))
L = L.crop(L.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
L.resize((L.width * 3, L.height * 3), Image.LANCZOS).save(OUT / 'logo.png', optimize=True)
print('ok', len(TILES) + 4)
