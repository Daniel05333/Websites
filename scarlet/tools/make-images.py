# Cuts event content stills from the Instagram screenshots in bron/.
# Deliberately left out: every post where children or babies are the subject
# (christenings, kids' birthdays), the hiring post, text-only posts and
# Christmas mini session promos with children.
from pathlib import Path
from PIL import Image, ImageFilter
ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'bron', ROOT / 'assets' / 'img'
OUT.mkdir(parents=True, exist_ok=True)
COLS = [(0, 399), (403, 802), (806, 1206)]
ROWS = {
  3: [(512, 1044), (1048, 1580), (1584, 2116), (2120, 2622)],
  4: [(469, 1001), (1005, 1537), (1541, 2073), (2077, 2609)],
  5: [(462, 971), (975, 1507), (1511, 2043), (2047, 2579)],
  6: [(462, 1000), (1004, 1536), (1540, 2072), (2076, 2608)],
  7: [(462, 995), (999, 1531), (1535, 2067), (2071, 2603)],
}
def save(im, name, size=(800, 1100), q=84):
    im = im.copy(); im.thumbnail(size, Image.LANCZOS)
    im.filter(ImageFilter.UnsharpMask(radius=1.1, percent=30, threshold=2)).save(OUT / f'{name}.webp', quality=q, method=6)
def tile(n, r, c, top=.13, bot=1.0):
    (x0, x1), (y0, y1) = COLS[c], ROWS[n][r]
    h = y1 - y0
    return Image.open(SRC / f'{n:02d}.png').convert('RGB').crop((x0 + 2, round(y0 + h * top), x1 - 12, round(y0 + h * bot) - 2))
TILES = {
  'wedding-white': (3, 0, 1), 'plates': (3, 1, 0), 'aprons': (3, 1, 2),
  'race-cake': (3, 2, 2), 'hens': (3, 3, 1),
  'desserts': (4, 0, 0), 'sculpt': (4, 0, 1), 'late-lunch': (4, 1, 0, .13, .68), 'wraps': (4, 1, 2),
  'dance': (4, 3, 1), 'engaged': (4, 3, 2),
  'peonies': (5, 0, 2), 'oil': (5, 1, 1),
  'bouquet': (6, 0, 0), 'cake-florals': (6, 1, 1), 'miss-mrs': (6, 1, 2), 'table': (6, 2, 0), 'bw-couple': (6, 2, 1),
  'kiss': (6, 2, 2), 'bride': (6, 3, 0), 'ring': (6, 3, 1),
  'bride-roses': (7, 0, 0), 'party': (7, 2, 2), 'sparkle-couple': (7, 3, 0), 'dancing': (7, 3, 1), 'baby-shower': (7, 3, 2),
}
for name, v in TILES.items():
    save(tile(*v), name)
print('ok', len(TILES))
# Profielfoto (Scarlet zelf, met telefoon en gimbal) als rond portret
from PIL import ImageDraw
im = Image.open(SRC / '02.png').convert('RGB').crop((48, 368, 312, 632)).resize((520, 520), Image.LANCZOS)
m = Image.new('L', (2080, 2080), 0); ImageDraw.Draw(m).ellipse((0, 0, 2079, 2079), fill=255)
bg = Image.new('RGB', (520, 520), (244, 237, 228)); bg.paste(im, (0, 0), m.resize((520, 520), Image.LANCZOS)); bg.save(OUT / 'meet.webp', quality=88)
