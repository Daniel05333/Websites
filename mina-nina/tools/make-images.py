# Snijdt decoraties en items uit de Instagram-screenshots in bron/.
# Bewust weggelaten: Mickey & Minnie en Tom & Jerry (merkfiguren), de DJ,
# en borden/backdrops met foto's van baby's of bruidsparen.
from pathlib import Path
from PIL import Image, ImageFilter
ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'bron', ROOT / 'assets' / 'img'
OUT.mkdir(parents=True, exist_ok=True)
COLS = [(0, 399), (403, 802), (806, 1206)]
ROWS = {
  1: [(1645, 2177), (2181, 2622)],
  2: [(469, 1001), (1005, 1537), (1541, 2073), (2077, 2609)],
  3: [(468, 997), (1001, 1533), (1537, 2069), (2073, 2605)],
  4: [(468, 1000), (1004, 1536), (1540, 2072), (2076, 2608)],
  5: [(468, 960), (964, 1496), (1500, 2032), (2036, 2568)],
  6: [(473, 1005), (1009, 1541), (1545, 2077), (2081, 2613)],
}
def save(im, name, q=85):
    im = im.copy(); im.thumbnail((800, 1000), Image.LANCZOS)
    im.filter(ImageFilter.UnsharpMask(radius=1.1, percent=30, threshold=2)).save(OUT / f'{name}.webp', quality=q, method=6)
def tile(n, r, c, top=.1):
    (x0, x1), (y0, y1) = COLS[c], ROWS[n][r]
    return Image.open(SRC / f'{n:02d}.png').convert('RGB').crop((x0 + 2, round(y0 + (y1 - y0) * top), x1 - 2, y1))
TILES = {
  # doop
  'doop-kerk-boog': (2, 0, 2), 'doop-kruis-bloemen': (2, 1, 0), 'doop-jezus': (2, 2, 1), 'doop-jezus-close': (2, 3, 0), 'doop-bogen-blauw': (1, 1, 1),
  'doop-god-bless': (1, 1, 0), 'doop-kerk-bloemen': (3, 0, 1), 'doop-narek': (4, 3, 0), 'doop-narek-bogen': (4, 3, 1), 'doop-maria': (5, 0, 2),
  'doop-bogen-wit': (5, 0, 1), 'doop-jezus-goud': (5, 3, 0), 'doop-monte': (6, 2, 1), 'doop-jurken': (3, 1, 1),
  # communie
  'communie-vleugels': (6, 0, 2), 'communie-zaal': (4, 0, 0), 'communie-kruis': (4, 0, 1), 'communie-engel': (3, 3, 2), 'communie-zuilen': (6, 1, 0),
  # bruiloft
  'bruiloft-champagne': (5, 1, 0), 'bruiloft-champagne-zwart': (3, 2, 0), 'bruiloft-tafelplan': (3, 2, 1), 'bruiloft-welkom-zwart': (3, 1, 2),
  'bruiloft-ballonboog': (5, 2, 1), 'bruiloft-tafel': (3, 3, 1), 'bruiloft-welkom': (3, 0, 0),
  # evenementen
  'event-kasteel': (1, 0, 0), 'event-beer-1': (1, 0, 2), 'event-18': (2, 1, 1), 'event-springkussen': (2, 3, 1), 'event-hertje': (4, 1, 2),
  'event-fee': (4, 2, 1), 'event-snoep': (4, 1, 1), 'event-bogen-ballon': (5, 1, 2), 'event-beer-tafel': (5, 2, 2), 'event-sweets': (5, 3, 2),
  'event-baby-blauw': (6, 2, 2), 'event-roze-ballon': (3, 0, 2), 'event-goud-boog': (4, 2, 2),
  # items
  'item-doopkaars': (3, 2, 2), 'item-kaars-bijbel': (6, 0, 0), 'item-kaars-bijbel-2': (4, 3, 2), 'item-kaars-medaille': (6, 1, 1),
  'item-doopjurk': (2, 2, 0), 'item-jurk-kerk': (6, 0, 1), 'item-jurk-zijde': (3, 1, 0), 'item-jurk-kant': (6, 3, 1),
}
for name, (n, r, c) in TILES.items():
    save(tile(n, r, c), name)
print('ok', len(TILES))
