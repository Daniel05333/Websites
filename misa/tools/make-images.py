# Snijdt decoraties en verhuurartikelen uit de Instagram-screenshots in bron/.
# Bewust weggelaten: Winnie de Poeh en Stitch (merkfiguren), de gevel van een
# andere zaak (cafetaria) en het merk-champagneflesje in de story.
from pathlib import Path
from PIL import Image, ImageFilter
ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'bron', ROOT / 'assets' / 'img'
OUT.mkdir(parents=True, exist_ok=True)
S = 1206 / 920
COLS = [(0, 399), (403, 802), (806, 1206)]
ROWS = {
  1: [(468, 978), (982, 1514), (1518, 2050), (2054, 2586)],
  2: [(468, 764), (768, 1300), (1304, 1836), (1840, 2372)],
  4: [(1614, 2146), (2150, 2622)],
}
def save(im, name, size=(800, 1000), q=85):
    im = im.copy(); im.thumbnail(size, Image.LANCZOS)
    im.filter(ImageFilter.UnsharpMask(radius=1.1, percent=30, threshold=2)).save(OUT / f'{name}.webp', quality=q, method=6)
def tile(n, r, c, top=.1):
    (x0, x1), (y0, y1) = COLS[c], ROWS[n][r]
    return Image.open(SRC / f'{n:02d}.png').convert('RGB').crop((x0 + 2, round(y0 + (y1 - y0) * top), x1 - 2, y1))
def story(n, y0=270, y1=1770, x0=0, x1=920, size=(900, 1300)):
    save(Image.open(SRC / f'{n:02d}.png').convert('RGB').crop(tuple(round(v * S) for v in (x0, y0, x1, y1))), STORIES[n], size)
TILES = {
  # verjaardagen
  'jungle-2': (1, 0, 0), 'football-1': (1, 3, 0), 'achttien-groen': (2, 3, 0), 'achttien-goud': (2, 3, 1), 'verjaardag-25': (2, 2, 2), 'noella-1': (4, 0, 2),
  # baby shower
  'babyshower-beer': (1, 0, 2), 'babyshower-nova': (1, 3, 1), 'babyshower-zaal': (1, 2, 2),
  # thema events
  'thema-casino': (4, 0, 1), 'thema-cherry': (4, 1, 0), 'thema-thirty': (4, 1, 2), 'thema-tafel-roze': (1, 1, 1),
  # doop, communie & liefde
  'communie-boog': (1, 1, 0), 'liefde-bloemen': (1, 1, 2), 'doop-beer': (2, 2, 1), 'doop-michael': (4, 1, 1),
  # verhuur
  'verhuur-set': (1, 2, 0),
}
for name, (n, r, c) in TILES.items():
    save(tile(n, r, c), name)
STORIES = {3: 'feest-tent', 5: 'tafels-licht', 6: 'parelballonnen', 7: 'babyshower-tafel', 8: 'liefde-kaarsen', 9: 'doop-kerk', 10: 'verhuur-zuilen-wit', 11: 'verhuur-zuilen-creme', 12: 'verhuur-bloemen'}
story(3); story(5, 520); story(6); story(7, 330, 1700); story(8, 840, 1770, 0, 640); story(9, 420, 1500); story(10, 700); story(11, 700); story(12, 600)
print('ok', len(TILES) + len(STORIES))
