# Cuts nail photos out of the Instagram screenshots in bron/.
# Deliberately left out: the product/stock-style posts (cream, foam, rose bath), the
# BB logo tile, duplicates, and all text on the press-on / price graphics.
from pathlib import Path
from PIL import Image, ImageFilter, ImageDraw
ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'bron', ROOT / 'assets' / 'img'
OUT.mkdir(parents=True, exist_ok=True)
COLS = [(0, 399), (403, 802), (806, 1206)]
ROWS = {
  2: [(478, 1010), (1014, 1546), (1550, 2082), (2086, 2618)],
  3: [(475, 1007), (1011, 1543), (1547, 2079), (2083, 2615)],
  4: [(466, 1000), (1004, 1536), (1540, 2072), (2076, 2608)],
  5: [(466, 951), (955, 1487), (1490, 2022), (2026, 2558)],
  6: [(466, 997), (1001, 1533), (1537, 2069), (2073, 2605)],
  8: [(494, 1026), (1030, 1562), (1566, 2098), (2102, 2622)],
}
def save(im, name, size=(800, 1000), q=84):
    im = im.copy(); im.thumbnail(size, Image.LANCZOS)
    im.filter(ImageFilter.UnsharpMask(radius=1.1, percent=30, threshold=2)).save(OUT / f'{name}.webp', quality=q, method=6)
def tile(n, r, c, top=.13, bot=1.0):
    (x0, x1), (y0, y1) = COLS[c], ROWS[n][r]
    x1 -= 12; h = y1 - y0
    return Image.open(SRC / f'{n:02d}.png').convert('RGB').crop((x0 + 2, round(y0 + h * top) + 2, x1 - 2, round(y0 + h * bot) - 2))
TILES = {
  # french
  'f-soft': (2, 0, 2), 'f-brown': (2, 1, 0), 'f-red': (2, 3, 2), 'f-square': (3, 1, 2), 'f-blue': (3, 3, 0),
  'f-deep': (4, 2, 0), 'f-silver': (5, 3, 1), 'f-cherry': (5, 2, 0), 'f-white': (8, 1, 2), 'f-classic': (4, 0, 2),
  # naturel / BIAB
  'n-milky': (2, 2, 2), 'n-pink-sq': (3, 0, 0), 'n-almond': (3, 3, 1), 'n-milky-sq': (4, 0, 1), 'n-pearl': (4, 1, 1),
  'n-soft-almond': (4, 2, 1), 'n-peach': (4, 3, 2), 'n-two-hands': (8, 0, 0), 'n-fur': (8, 2, 2), 'n-nude': (6, 0, 2),
  'n-rose': (3, 3, 2), 'n-ring': (4, 1, 0),
  # kleur
  'k-burgundy': (2, 0, 0), 'k-pink': (2, 2, 0), 'k-coral': (4, 0, 0), 'k-red': (6, 0, 0), 'k-sage': (6, 2, 0),
  'k-lilac': (5, 3, 2), 'k-white': (5, 2, 1), 'k-rose': (6, 2, 2),
  # nail art
  'a-flower-red': (2, 1, 1), 'a-flower-white': (2, 1, 2), 'a-dots': (2, 3, 0), 'a-glitter-tip': (2, 0, 1),
  'a-flower-pink': (3, 2, 2), 'a-ombre': (5, 3, 0), 'a-dot': (4, 2, 2), 'a-sparkle': (8, 1, 0),
}
for name, v in TILES.items():
    save(tile(*v), name)
# illustrated logo: the round profile picture
src = Image.open(SRC / '01.png').convert('RGB')
cx, cy, r = 177, 496, 128
logo = src.crop((cx - r, cy - r, cx + r, cy + r)).resize((512, 512), Image.LANCZOS)
mask = Image.new('L', (2048, 2048), 0); ImageDraw.Draw(mask).ellipse((8, 8, 2040, 2040), fill=255)
out = Image.new('RGBA', (512, 512), (0, 0, 0, 0)); out.paste(logo, (0, 0), mask.resize((512, 512), Image.LANCZOS))
out.save(OUT / 'logo.webp', quality=90, method=6)
out.resize((180, 180), Image.LANCZOS).save(OUT / 'logo-180.png')
out.resize((64, 64), Image.LANCZOS).save(OUT / 'favicon.png')
# press-on hand from the press-on highlight (no text, no badge)
save(Image.open(SRC / '09.png').convert('RGB').crop((0, 760, 880, 1600)), 'presson', (1200, 1200))
# the human behind the account (highlight), sticker and story header cropped off
save(Image.open(SRC / '10.png').convert('RGB').crop((120, 380, 1086, 1660)), 'me', (900, 1200))
print('ok', len(TILES))
# her illustrated portrait from the price list (the list itself is rebuilt as text)
save(Image.open(SRC / '07.png').convert('RGB').crop((805, 1455, 1196, 2200)), 'illus', (700, 1400), q=88)
