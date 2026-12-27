# Snijdt lash- en sfeerfoto's uit de Instagram-screenshots in bron/.
# Bewust weggelaten: de "Models wanted"-post en de foto's met het watermerk van
# @softglamstudios (ander account), tekstposts (beleid, "brush your lashes", prijs-post)
# en dubbele posts. Tekst onderin posts is weggesneden.
from pathlib import Path
from PIL import Image, ImageFilter
ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'bron', ROOT / 'assets' / 'img'
OUT.mkdir(parents=True, exist_ok=True)
COLS = [(0, 399), (403, 802), (806, 1206)]
ROWS = {
  2: [(462, 990), (993, 1526), (1529, 2062), (2065, 2598)],
  3: [(462, 948), (951, 1484), (1487, 2020), (2023, 2556)],
  4: [(462, 891), (894, 1427), (1430, 1963), (1966, 2499)],
  5: [(485, 1018), (1021, 1554), (1556, 2089), (2092, 2622)],
  6: [(462, 765), (768, 1301), (1304, 1837), (1840, 2373)],
}
def save(im, name, size=(800, 1000), q=84):
    im = im.copy(); im.thumbnail(size, Image.LANCZOS)
    im.filter(ImageFilter.UnsharpMask(radius=1.1, percent=30, threshold=2)).save(OUT / f'{name}.webp', quality=q, method=6)
ICON = {'l-amaris', 'l-blonde', 'l-brown-2', 'l-brows', 'l-girl', 'l-green-1', 'l-green-2', 'l-mature', 'l-spiky', 'l-tape', 'l-natural'}
def tile(n, r, c, top=0.03, bot=1.0, name=''):
    (x0, x1), (y0, y1) = COLS[c], ROWS[n][r]
    if name in ICON: top = max(top, .13)  # video-/carrousel-icoon rechtsboven weg
    x1 -= 12  # scroll-indicator van Instagram
    h = y1 - y0
    return Image.open(SRC / f'{n:02d}.png').convert('RGB').crop((x0 + 2, round(y0 + h * top) + 2, x1 - 2, round(y0 + h * bot) - 2))
TILES = {
  # lash werk: (screenshot, rij, kolom, top, bodem)
  'l-brown-1': (2, 1, 0), 'l-green-1': (2, 1, 2), 'l-brown-2': (2, 2, 1), 'l-green-2': (2, 3, 0),
  'l-natural': (3, 0, 1), 'l-blue': (3, 1, 0), 'l-green-lux': (3, 1, 2), 'l-tape': (2, 0, 1),
  'l-anime': (4, 0, 0, .07, .76), 'l-amaris': (4, 1, 1, 0, .84), 'l-spiky': (4, 1, 0), 'l-fluffy': (4, 2, 2),
  'l-girl': (4, 3, 0), 'l-mature': (4, 3, 1), 'l-mega': (5, 0, 1), 'l-brown-girl': (5, 0, 2),
  'l-wet': (5, 1, 0, 0, .8), 'l-blonde': (5, 1, 1), 'l-fox': (5, 2, 0, 0, .8), 'l-green-3': (5, 2, 2),
  'l-mirror': (5, 3, 1, .1), 'l-green-4': (5, 3, 2), 'l-brows': (6, 1, 0), 'l-compact': (6, 1, 2),
  # sfeer
  'm-silk': (2, 2, 0), 'm-silk-hand': (2, 2, 2), 'm-cream': (3, 0, 0), 'm-drops': (3, 2, 2), 'm-foam': (3, 3, 0),
  'm-tweezers': (3, 3, 1), 'm-mask': (2, 0, 0), 'm-mascara': (2, 1, 1), 'm-swabs': (2, 3, 1),
}
for name, v in TILES.items():
    save(tile(*v, name=name), name)
print('ok', len(TILES))
