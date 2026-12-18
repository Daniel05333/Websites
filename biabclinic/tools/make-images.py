# Snijdt nagelfoto's, cadeaubon, olie en werkplek uit de screenshots in bron/.
# Bewust weggelaten: tekstposts (prijslijst en huisregels staan als tekst op de site).
from pathlib import Path
from PIL import Image, ImageFilter
ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'bron', ROOT / 'assets' / 'img'
OUT.mkdir(parents=True, exist_ok=True)
S = 1206 / 920
COLS = [(0, 399), (403, 802), (806, 1206)]
ROWS = {
  1: [(1494, 2026), (2030, 2562)],
  2: [(468, 989), (993, 1525), (1529, 2061), (2065, 2597)],
  3: [(468, 975), (979, 1511), (1515, 2047), (2051, 2583)],
  4: [(468, 982), (986, 1518), (1522, 2054), (2058, 2589)],
  5: [(469, 1001), (1005, 1537), (1541, 2073), (2077, 2609)],
}
def save(im, name, size=(800, 1000), q=85):
    im = im.copy(); im.thumbnail(size, Image.LANCZOS)
    im.filter(ImageFilter.UnsharpMask(radius=1.1, percent=30, threshold=2)).save(OUT / f'{name}.webp', quality=q, method=6)
def tile(n, r, c, top=.13):
    (x0, x1), (y0, y1) = COLS[c], ROWS[n][r]
    return Image.open(SRC / f'{n:02d}.png').convert('RGB').crop((x0 + 2, round(y0 + (y1 - y0) * top), x1 - 2, y1))
def grab(n, box, size=(900, 1200)):
    save(Image.open(SRC / f'{n:02d}.png').convert('RGB').crop(tuple(round(v * S) for v in box)), NAMES[n], size)
TILES = {
  # bovenste rij profiel (y 1140-1545 in schermpunten)
  'bordeaux-leer': None, 'french-stippen': None, 'bordeaux-kant': None,
  'roze-french': (1, 0, 0), 'milky-french': (1, 0, 1), 'rood-ring': (1, 0, 2),
  'french-wit': (2, 0, 0), 'french-rood-stip': (2, 0, 1), 'french-lila': (2, 0, 2),
  'french-kers': (2, 1, 0), 'babyboomer': (2, 1, 1), 'nude': (2, 1, 2),
  'milky': (2, 2, 0), 'french-zwart-stip': (2, 2, 1), 'nude-tulpen': (2, 2, 2),
  'milky-wit': (2, 3, 0), 'milky-pink': (2, 3, 1), 'roze': (2, 3, 2),
  'french-zwart': (3, 0, 0), 'lila': (3, 0, 1), 'zwart': (3, 0, 2),
  'roze-lang': (3, 1, 0), 'french-goud': (3, 1, 1), 'geel': (3, 1, 2),
  'roze-glans': (3, 2, 1), 'bordeaux-bloem': (3, 2, 2),
  'french-lila-2': (3, 3, 0), 'french-micro': (3, 3, 2),
  'roze-ringen': (4, 0, 0), 'french-vierkant': (4, 0, 1), 'rood-amandel': (4, 0, 2),
  'french-rood': (4, 1, 0), 'rood': (4, 1, 2), 'koraal': (4, 2, 0), 'french-blauw': (4, 2, 2),
  'milky-amandel': (4, 3, 0), 'babyboomer-2': (4, 3, 2),
  'french-zwart-ring': (5, 0, 0), 'rood-vierkant': (5, 0, 1), 'nude-kort': (5, 0, 2),
  'french-nude': (5, 2, 0), 'babyboomer-3': (5, 2, 1), 'hartjes-rood': (5, 3, 2),
}
for name, t in TILES.items():
    if t: save(tile(*t), name)
# bovenste rij van het profiel staat hoger dan de detectie
top = Image.open(SRC / '01.png').convert('RGB')
for c, name in enumerate(['bordeaux-leer', 'french-stippen', 'bordeaux-kant']):
    x0, x1 = COLS[c]
    save(top.crop((x0 + 2, round(1140 * S), x1 - 2, round(1545 * S))), name)
NAMES = {7: 'cadeaubonnen', 8: 'nagelriemolie', 10: 'werkplek'}
grab(7, (0, 440, 920, 1560), (1000, 1200)); grab(8, (0, 900, 920, 1770)); grab(10, (0, 270, 920, 1390))
print('ok', len(TILES) + 3)
