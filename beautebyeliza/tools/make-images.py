# Snijdt make-up-, lashlift- en sfeerfoto's uit de Instagram-screenshots in bron/.
# Bewust weggelaten: de workshop-vlog van een ander account, de foto van een
# cursist met certificaat, tekstposts en dubbele posts.
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'bron', ROOT / 'assets' / 'img'
OUT.mkdir(parents=True, exist_ok=True)
S = 1206 / 920
COLS = [(0, 399), (403, 802), (806, 1206)]
ROWS = {
  1: [(1591, 2123), (2127, 2622)],
  2: [(502, 1033), (1037, 1569), (1573, 2105), (2109, 2622)],
  3: [(468, 1000), (1004, 1536), (1540, 2072), (2076, 2608)],
  4: [(468, 764), (768, 1300), (1304, 1836), (1840, 2370)],
}
def save(im, name, size=(800, 1000), q=85):
    im = im.copy(); im.thumbnail(size, Image.LANCZOS)
    im.filter(ImageFilter.UnsharpMask(radius=1.1, percent=30, threshold=2)).save(OUT / f'{name}.webp', quality=q, method=6)
def tile(n, r, c, top=.1):
    (x0, x1), (y0, y1) = COLS[c], ROWS[n][r]
    return Image.open(SRC / f'{n:02d}.png').convert('RGB').crop((x0 + 2, round(y0 + (y1 - y0) * top), x1 - 2, y1))
def grab(n, box):
    return Image.open(SRC / f'{n:02d}.png').convert('RGB').crop(tuple(round(v * S) for v in box))
TILES = {
  # make-up
  'mu-leopard': (1, 0, 1), 'mu-natural': (1, 0, 2), 'mu-purple': (1, 1, 0), 'mu-redlip': (1, 1, 2),
  'mu-hijab-roze': (2, 2, 0), 'mu-soft': (2, 3, 1), 'mu-red-black': (2, 3, 2),
  'mu-hijab-bordeaux': (3, 0, 0), 'mu-glam-red': (3, 0, 2), 'mu-blonde': (3, 1, 0), 'mu-hijab-lila': (3, 1, 1),
  'mu-dark': (3, 2, 1), 'mu-hijab-beige': (3, 2, 2),
  'mu-cape-blond': (4, 1, 1), 'mu-teddy': (4, 2, 0), 'mu-cape': (4, 2, 1),
  # lashlift
  'lash-1': (1, 1, 1), 'lash-2': (2, 2, 1), 'lash-3': (2, 2, 2), 'lash-mirror': (2, 3, 0),
  'lash-older': (3, 2, 0), 'lash-brow': (3, 3, 1),
  # sfeer
  'thankyou': (3, 3, 0), 'studio': (4, 2, 2),
}
for name, (n, r, c) in TILES.items():
    save(tile(n, r, c), name)
save(grab(6, (0, 365, 920, 1555)), 'lash-story', (900, 1200))
save(grab(7, (0, 520, 920, 1450)), 'lash-closeup', (1000, 1000))
# voor/na uit de story: kleine cirkel = voor, grote cirkel = na
def circle(box, name, size=520):
    im = grab(8, box).resize((size, size), Image.LANCZOS)
    m = Image.new('L', (size * 4, size * 4), 0); ImageDraw.Draw(m).ellipse((0, 0, size * 4 - 1, size * 4 - 1), fill=255)
    im.putalpha(m.resize((size, size), Image.LANCZOS)); im.convert('RGB').save(OUT / f'{name}.webp', quality=88)
circle((598, 700, 868, 970), 'ba-voor'); circle((318, 892, 695, 1269), 'ba-na')
print('ok', len(TILES) + 4)
