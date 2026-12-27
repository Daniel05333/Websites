# Crops uit de Instagram-screenshots in bron/ (gemeten op 920 px breed).
# Alleen producten, tools, huid-close-ups zonder ogen of gezicht, en het logo.
import json, os
from PIL import Image, ImageDraw
K = 1206 / 920
SRC = os.path.join(os.path.dirname(__file__), '..', 'bron')
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'img')
def box(n, x0, y0, x1, y1):
    im = Image.open(os.path.join(SRC, n)).convert('RGB')
    return im.crop(tuple(round(v * K) for v in (x0, y0, x1, y1)))
CROPS = {
  'reclar': ('12.png', 410, 600, 920, 1430),      # Reclar-apparaat met handschoen (TOOLS)
  'tray': ('08.png', 0, 1050, 920, 1770),         # tray met sponsjes en kwasten (Also for him), zonder gezicht
  'plate': ('05.png', 0, 440, 920, 1770),         # Feed your skin
  'skin-during': ('11.png', 262, 460, 668, 645),  # voorhoofd met product, onder de wenkbrauwen weggesneden
  'skin-after': ('11.png', 262, 1503, 668, 1688), # voorhoofd na de facial
  'about': ('10.png', 40, 260, 880, 1640),        # ABOUT-story met het geëmbosste logo
}
sizes = {}
for k, (n, *b) in CROPS.items():
    im = box(n, *b); im.save(os.path.join(OUT, f'{k}.webp'), quality=86); sizes[k] = im.size
lg = box('01.jpg', 135 - 97, 365 - 97, 135 + 97, 365 + 97).resize((500, 500), Image.LANCZOS)
m = Image.new('L', (2000, 2000), 0); ImageDraw.Draw(m).ellipse((8, 8, 1992, 1992), fill=255); m = m.resize((500, 500), Image.LANCZOS)
c = Image.new('RGBA', (500, 500), (0, 0, 0, 0)); c.paste(lg, (0, 0), m)
c.save(os.path.join(OUT, 'logo.webp'), quality=92); c.resize((180, 180), Image.LANCZOS).save(os.path.join(OUT, 'logo-180.png')); c.resize((64, 64), Image.LANCZOS).save(os.path.join(OUT, 'favicon.png'))
sizes['logo'] = (500, 500)
json.dump(sizes, open(os.path.join(OUT, 'sizes.json'), 'w'))
print(sizes)
