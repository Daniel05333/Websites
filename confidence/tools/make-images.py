# Snijdt haarfoto's en het illustratie-logo uit de Instagram-screenshots in bron/.
# Bewust weggelaten: foto's waar een gezicht op staat, de foto voor de etalage van een
# andere salon (DD), de foto met een tekenfilm op tv, tekst-stories en de getagde
# foto van een andere fotograaf.
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'bron', ROOT / 'assets' / 'img'
OUT.mkdir(parents=True, exist_ok=True)
S = 1206 / 920
COLS = [(0, 399), (403, 802), (806, 1206)]
ROWS = {
  1: [(1645, 2177), (2181, 2622)],
  2: [(468, 987), (991, 1523), (1527, 2059), (2063, 2595)],
  3: [(468, 983), (987, 1519), (1523, 2055), (2059, 2591)],
  4: [(468, 973), (977, 1509), (1513, 2045), (2049, 2581)],
  5: [(468, 975), (979, 1511), (1515, 2046), (2050, 2582)],
}
def save(im, name, q=85):
    im = im.copy(); im.thumbnail((800, 1000), Image.LANCZOS)
    im.filter(ImageFilter.UnsharpMask(radius=1.1, percent=30, threshold=2)).save(OUT / f'{name}.webp', quality=q, method=6)
def tile(n, r, c, top=.1):
    (x0, x1), (y0, y1) = COLS[c], ROWS[n][r]
    return Image.open(SRC / f'{n:02d}.png').convert('RGB').crop((x0 + 2, round(y0 + (y1 - y0) * top), x1 - 2, y1))
TILES = {  # naam: (screenshot, rij, kolom)  — categorie staat in build.mjs
  'blond-pinned': (2, 0, 0), 'ash-reel': (2, 0, 1), 'brunette-glans': (2, 0, 2),
  'ash-lang': (2, 1, 0), 'ash-koel': (2, 1, 1), 'repair': (2, 1, 2),
  'highlights-bob': (2, 2, 0), 'brunette-lang': (2, 2, 1), 'golden-blond': (2, 2, 2),
  'ash-golf': (2, 3, 0), 'highlights-ash': (2, 3, 1), 'ijsblond': (2, 3, 2),
  'bordeaux': (3, 0, 0), 'ashbrown': (3, 0, 1), 'karamel': (3, 0, 2),
  'ash-krul': (3, 1, 2), 'balayage-karamel': (3, 2, 0), 'paars': (3, 2, 1), 'platina-krul': (3, 2, 2),
  'highlights-bruin': (3, 3, 1), 'koper-roze': (3, 3, 2),
  'ijsblond-2': (4, 0, 0), 'opsteek': (4, 0, 1), 'donker-golf': (4, 0, 2),
  'ash-blond': (4, 1, 0), 'zwart-krul': (4, 1, 1), 'balayage-goud': (4, 1, 2),
  'highlights-streep': (4, 2, 0), 'ash-blond-2': (4, 2, 1), 'zilver-bob': (4, 2, 2),
  'koper-golf': (4, 3, 0), 'bob-bruin': (4, 3, 1), 'karamel-golf': (4, 3, 2),
  'ash-donker': (5, 0, 1), 'golden-2': (5, 0, 2), 'platina': (5, 1, 0), 'ash-blond-3': (5, 1, 1),
  'golden-3': (5, 1, 2), 'blond-golf': (5, 2, 0), 'golden-bob': (5, 2, 1), 'ash-bruin': (5, 2, 2),
  'salon-golf': (5, 3, 0), 'ash-zebra': (5, 3, 2),
}
for name, (n, r, c) in TILES.items():
    save(tile(n, r, c), name)
# illustratie-logo: ronde profielfoto
im = Image.open(SRC / '01.png').convert('RGB')
cx, cy, r, size = 135 * S, 378 * S, 97 * S, 520
p = im.crop(tuple(round(v) for v in (cx - r, cy - r, cx + r, cy + r))).resize((size, size), Image.LANCZOS)
m = Image.new('L', (size * 4, size * 4), 0); ImageDraw.Draw(m).ellipse((0, 0, size * 4 - 1, size * 4 - 1), fill=255)
p.putalpha(m.resize((size, size), Image.LANCZOS)); p.save(OUT / 'logo.png', optimize=True)
print('ok', len(TILES) + 1)
