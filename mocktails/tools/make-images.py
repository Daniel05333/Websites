# Cuts setup photos out of the Instagram screenshots in bron/.
# Deliberately left out: invitations and signs with client names (Umrah, geboortefeest,
# henna night), the perfume tables (other brands), the TikTok-watermarked post,
# the Fanta story, and the price-list graphics (rebuilt as text on the site).
from pathlib import Path
from PIL import Image, ImageFilter, ImageDraw
ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'bron', ROOT / 'assets' / 'img'
OUT.mkdir(parents=True, exist_ok=True)
COLS = [(0, 399), (403, 802), (806, 1206)]
ROWS = {
  1: [(1630, 2161), (2165, 2622)],
  2: [(466, 981), (985, 1517), (1521, 2053), (2057, 2589)],
  3: [(479, 1011), (1015, 1547), (1551, 2083), (2087, 2619)],
  4: [(466, 978), (982, 1514), (1518, 2050), (2054, 2586)],
  5: [(466, 764), (768, 1300), (1304, 1836), (1840, 2372)],
}
def save(im, name, size=(800, 1000), q=84):
    im = im.copy(); im.thumbnail(size, Image.LANCZOS)
    im.filter(ImageFilter.UnsharpMask(radius=1.1, percent=30, threshold=2)).save(OUT / f'{name}.webp', quality=q, method=6)
def tile(n, r, c, top=.13, bot=1.0):
    (x0, x1), (y0, y1) = COLS[c], ROWS[n][r]
    x1 -= 12; h = y1 - y0
    return Image.open(SRC / f'{n:02d}.png').convert('RGB').crop((x0 + 2, round(y0 + h * top) + 2, x1 - 2, round(y0 + h * bot) - 2))
TILES = {
  # bruiloft & henna (bordeaux)
  'h-drinks': (1, 0, 0), 'h-cake-roses': (1, 0, 2, .2), 'h-table': (1, 1, 1, .13), 'h-henna': (3, 0, 0),
  'h-set': (3, 3, 0), 'h-cake-cut': (3, 3, 2), 'h-rose-cake': (4, 0, 0), 'h-glasses': (5, 1, 0), 'h-donuts': (5, 1, 1),
  # verjaardag
  'b-bow-cake': (2, 1, 2), 'b-heart-cake': (2, 2, 0), 'b-black-table': (2, 3, 0), 'b-birthday': (2, 3, 1),
  'b-tower': (2, 3, 2), 'b-grape-cake': (4, 0, 2), 'b-torch': (1, 1, 0),
  # geboorte & babyshower (wit)
  'g-teddy': (5, 2, 0), 'g-white-table': (3, 0, 1), 'g-white-2': (3, 1, 1), 'g-margarita': (3, 1, 2), 'g-donuts': (5, 2, 1),
  'g-cheesecake': (5, 2, 2), 'g-lemon': (2, 0, 1), 'g-cups': (2, 2, 2), 'g-candle': (3, 0, 2),
  # umrah & feestdagen
  'u-cupcakes': (4, 1, 2), 'u-cotton': (4, 2, 1), 'u-green': (4, 2, 2), 'u-cupcakes-2': (4, 3, 0), 'u-box': (4, 3, 2),
  'u-coconut': (4, 1, 0), 'u-mojito': (4, 1, 1),
  # mocktail bar
  'm-wall': (2, 0, 2), 'm-wall-2': (2, 1, 0), 'm-colors': (2, 1, 1), 'm-red-tower': (2, 0, 0), 'm-bartender': (3, 2, 0),
  'm-topper': (3, 1, 0), 'm-passion': (5, 3, 1, .13, .72),
  # verhuur
  'v-backdrop': (4, 0, 1),
}
for name, v in TILES.items():
    save(tile(*v), name)
# verhuur story: white backdrop with buffet risers (text below cropped off)
save(Image.open(SRC / '06.png').convert('RGB').crop((0, 640, 1206, 1640)), 'v-risers', (1400, 1200))
# logo from the round profile picture
src = Image.open(SRC / '01.png').convert('RGB')
cx, cy, r = 177, 509, 128
logo = src.crop((cx - r, cy - r, cx + r, cy + r)).resize((512, 512), Image.LANCZOS)
mask = Image.new('L', (2048, 2048), 0); ImageDraw.Draw(mask).ellipse((10, 10, 2038, 2038), fill=255)
out = Image.new('RGBA', (512, 512), (0, 0, 0, 0)); out.paste(logo, (0, 0), mask.resize((512, 512), Image.LANCZOS))
out.save(OUT / 'logo.webp', quality=90, method=6)
out.resize((180, 180), Image.LANCZOS).save(OUT / 'logo-180.png')
out.resize((64, 64), Image.LANCZOS).save(OUT / 'favicon.png')
print('ok', len(TILES))
