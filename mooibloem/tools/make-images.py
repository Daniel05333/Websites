# Snijdt opstellingen en sfeerbeelden uit de Instagram-screenshots in bron/.
# Bewust weggelaten: alle foto's met bruidsparen, gasten of de eigenaar
# (zonder hun toestemming), tekstposts ("Onze styling", "Our Velvet Backdrop",
# "Set the stage", "Stay tuned"), namen van klanten en tags van andere accounts.
from pathlib import Path
from PIL import Image, ImageFilter
ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'bron', ROOT / 'assets' / 'img'
OUT.mkdir(parents=True, exist_ok=True)
COLS = [(0, 399), (403, 802), (806, 1206)]
ROWS = {
  3: [(508, 1040), (1044, 1576), (1580, 2112), (2116, 2622)],
  4: [(462, 1000), (1004, 1536), (1540, 2072), (2076, 2608)],
  5: [(462, 764), (768, 1300), (1304, 1836), (1840, 2372)],
}
def save(im, name, size=(900, 1200), q=84):
    im = im.copy(); im.thumbnail(size, Image.LANCZOS)
    im.filter(ImageFilter.UnsharpMask(radius=1.1, percent=30, threshold=2)).save(OUT / f'{name}.webp', quality=q, method=6)
def tile(n, r, c, top=.155, bot=1.0):
    (x0, x1), (y0, y1) = COLS[c], ROWS[n][r]
    h = y1 - y0
    return Image.open(SRC / f'{n:02d}.png').convert('RGB').crop((x0 + 2, round(y0 + h * top), x1 - 12, round(y0 + h * bot) - 2))
def grab(n, box):
    return Image.open(SRC / f'{n:02d}.png').convert('RGB').crop(box)
TILES = {
  'ivory-drape': (3, 0, 1, .16), 'velvet-roses': (3, 0, 2), 'ivory-gold': (3, 1, 0), 'henna-neon': (3, 1, 1),
  'candy-wall': (3, 2, 2, .42), 'rose-arch': (3, 3, 1),
  'venue-stage': (4, 0, 0), 'rose-pillar': (4, 0, 2), 'miss-mrs': (4, 1, 0), 'henna-stage': (4, 1, 1),
  'butterfly': (4, 2, 0), 'engaged': (4, 2, 1), 'rose-column': (4, 2, 2),
  'light-waves': (4, 3, 0), 'red-swag': (4, 3, 1), 'velvet-lounge': (4, 3, 2), 'wave-arch': (5, 3, 0),
}
for name, v in TILES.items():
    save(tile(*v), name)
save(grab(6, (0, 380, 1206, 2320)), 'jugs')
save(grab(7, (0, 560, 1206, 2100)), 'dubai')
save(grab(8, (0, 420, 600, 1060)), 'sena-roses-table')
save(grab(8, (606, 380, 1206, 1060)), 'sena-ibrik')
save(grab(8, (0, 1440, 600, 1960)), 'sena-roses')
save(grab(8, (606, 1450, 1206, 2327)), 'sena-lounge')
print('ok', len(TILES) + 6)
