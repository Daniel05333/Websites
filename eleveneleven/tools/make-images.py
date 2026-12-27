# Snijdt nagel-, brow- en lashfoto's uit de Instagram-screenshots in bron/.
# Bewust weggelaten: de selfie, de 'artist'-foto, tekstposts (prijzen, regels en
# producten staan als tekst op de site) en de productafbeeldingen van andere merken.
from pathlib import Path
from PIL import Image, ImageFilter
ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'bron', ROOT / 'assets' / 'img'
OUT.mkdir(parents=True, exist_ok=True)
COLS = [(0, 399), (403, 802), (806, 1206)]
ROWS = {
  1: [(1494, 2026), (2030, 2562)],
  2: [(468, 972), (976, 1508), (1512, 2044), (2048, 2580)],
  3: [(468, 992), (996, 1528), (1532, 2064), (2068, 2600)],
  4: [(468, 967), (971, 1503), (1507, 2039), (2042, 2574)],
}
def save(im, name, q=85):
    im = im.copy(); im.thumbnail((800, 1000), Image.LANCZOS)
    im.filter(ImageFilter.UnsharpMask(radius=1.1, percent=30, threshold=2)).save(OUT / f'{name}.webp', quality=q, method=6)
def tile(n, r, c, top=.12):
    (x0, x1), (y0, y1) = COLS[c], ROWS[n][r]
    return Image.open(SRC / f'{n:02d}.png').convert('RGB').crop((x0 + 2, round(y0 + (y1 - y0) * top), x1 - 2, y1))
TILES = {
  'lashlift': (1, 0, 1), 'french-rood': (1, 1, 0), 'art-stip-navy': (1, 1, 1), 'werkplek': (1, 1, 2),
  'french-lijnen': (2, 0, 0), 'bordeaux': (2, 0, 1), 'nude': (2, 0, 2),
  'koraal': (2, 1, 0), 'milky': (2, 1, 1), 'babyboom': (2, 1, 2),
  'art-herfst': (2, 2, 0), 'art-mocha': (2, 2, 1), 'art-kruis': (2, 2, 2),
  'french-zwart-goud': (2, 3, 0), 'french-bruin': (2, 3, 1), 'bordeaux-2': (2, 3, 2),
  'art-stippen': (3, 0, 0), 'cateye': (3, 0, 1), 'nude-2': (3, 0, 2),
  'tenen-french': (3, 1, 0), 'brows': (3, 1, 1), 'rood': (3, 1, 2),
  'glitter-goud': (3, 2, 0), 'tortoise': (3, 2, 1), 'art-leopard': (3, 2, 2),
  'brows-lami': (3, 3, 0), 'art-sterren': (3, 3, 1), 'french-goud': (3, 3, 2),
  'milky-ringen': (4, 0, 0), 'french-stip': (4, 0, 2),
  'french-wit': (4, 1, 0), 'tenen-blauw': (4, 1, 1), 'tortoise-2': (4, 1, 2),
  'nude-3': (4, 2, 0), 'salon': (4, 2, 1), 'art-dots': (4, 2, 2),
  'french-blauw-stip': (4, 3, 0), 'french-blauw': (4, 3, 1), 'french-geel': (4, 3, 2),
}
for name, (n, r, c) in TILES.items():
    save(tile(n, r, c), name)
print('ok', len(TILES))
