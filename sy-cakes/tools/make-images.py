# Snijdt creaties en het SY Cakes-logo uit de Instagram-screenshots in bron/.
# Bewust weggelaten: taarten met kindernamen erop, taarten met merkfiguren
# (Disney, Mario, Stitch, voetbalclubs) en de taart met drank.
from pathlib import Path
from PIL import Image, ImageFilter
import numpy as np
ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'bron', ROOT / 'assets' / 'img'
OUT.mkdir(parents=True, exist_ok=True)
COLS = [(0, 399), (403, 802), (806, 1206)]
ROWS = {
  1: [(1549, 2081), (2085, 2617)],
  2: [(485, 1017), (1021, 1553), (1557, 2089), (2093, 2622)],
  3: [(468, 989), (993, 1525), (1529, 2061), (2065, 2597)],
  4: [(468, 976), (980, 1512), (1516, 2048), (2052, 2584)],
  5: [(482, 1014), (1018, 1550), (1554, 2085), (2089, 2622)],
  6: [(468, 996), (1000, 1532), (1536, 2068), (2072, 2604)],
}
def save(im, name, size=(800, 1000), q=85):
    im = im.copy(); im.thumbnail(size, Image.LANCZOS)
    im.filter(ImageFilter.UnsharpMask(radius=1.1, percent=35, threshold=2)).save(OUT / f'{name}.webp', quality=q, method=6)
def tile(n, r, c, top=.1, box=None):
    (x0, x1), (y0, y1) = COLS[c], ROWS[n][r]
    im = Image.open(SRC / f'{n:02d}.png').convert('RGB').crop((x0 + 2, round(y0 + (y1 - y0) * top), x1 - 2, y1))
    if box:  # deel van de tegel, in fracties
        w, h = im.size; im = im.crop((round(box[0] * w), round(box[1] * h), round(box[2] * w), round(box[3] * h)))
    return im
TILES = {
  'fee-cupcake': (1, 0, 0), 'cakesicles': (1, 0, 2), 'hart-zwart': (1, 1, 0), 'zwaan-vintage': (1, 1, 1), 'bloem-50': (1, 1, 2),
  'bloemen-pastel': (2, 2, 0), 'bloemen-roze': (2, 2, 1), 'oh-baby-roze': (2, 2, 2), 'hart-howdy': (2, 3, 0),
  'vintage-framboos': (3, 0, 1), 'rozen-goud': (3, 0, 2), 'published': (3, 1, 0), 'waterpijp-36': (3, 1, 1),
  'kaaba-set': (3, 2, 0), 'jungle-set': (3, 3, 0), 'graffiti-13': (3, 3, 1),
  'zeemeermin': (4, 1, 0), 'oh-baby-blauw': (4, 2, 2), 'gipskruid': (4, 3, 2),
  'zwanen-al': (5, 0, 0), 'strik-cookies': (5, 0, 1), 'regenboog-hartjes': (5, 0, 2), 'vintage-pastel': (5, 1, 1),
  'rozen-parels': (5, 1, 2), 'witte-bloem': (5, 2, 0), 'beer-roze': (5, 2, 1), 'eenhoorn': (5, 3, 0),
  'kruis-groen': (6, 0, 1), 'oh-baby-gerbera': (6, 2, 1), 'henna-set': (6, 2, 2), 'mr-mrs': (6, 3, 1), 'twenty-something': (6, 3, 2),
}
for name, (n, r, c) in TILES.items():
    save(tile(n, r, c), name)
# cupcakes uit de dozen bij de cake sets
save(tile(1, 1, 0, box=(0, .52, .8, 1)), 'cupcakes-thirty')
save(tile(3, 2, 0, box=(0, .62, 1, 1)), 'cupcakes-kaaba')
save(tile(3, 3, 0, box=(0, .58, .85, 1)), 'cupcakes-jungle')
save(tile(6, 2, 2, box=(0, .62, 1, 1)), 'cupcakes-henna')
# logo uit de story "Bestelling afhalen": alles wat donkerder is dan de crème achtergrond
S = 1206 / 920
lg = Image.open(SRC / '07.png').convert('RGB').crop(tuple(round(v * S) for v in (226, 214, 674, 455)))
a = np.asarray(lg).astype(float)
lum = a @ [.299, .587, .114]
bg = np.median(lum[:20, -40:])
alpha = np.clip((bg - lum - 10) / 70, 0, 1)
L = Image.fromarray(np.dstack([a, alpha * 255]).astype(np.uint8), 'RGBA')
L = L.crop(L.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
L.save(OUT / 'logo.png', optimize=True)
print('ok', len(TILES) + 4)
