# Crops uit de Instagram-screenshots in bron/ (gemeten op 920 px breed). Alleen nagels, handen, producten en de salon: geen gezichten.
import json, os
from PIL import Image, ImageDraw
K = 1206 / 920
SRC = os.path.join(os.path.dirname(__file__), '..', 'bron')
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'img')
def box(n, x0, y0, x1, y1):
    im = Image.open(os.path.join(SRC, n)).convert('RGB')
    return im.crop(tuple(round(v * K) for v in (x0, y0, x1, y1)))
CROPS = {
  'salon': ('02.png', 0, 400, 245, 750), 'abaya': ('02.png', 615, 410, 920, 750), 'red': ('02.png', 308, 755, 612, 1160),
  'french-pink': ('02.png', 615, 755, 920, 1160), 'natural': ('02.png', 308, 1163, 612, 1568), 'sign': ('02.png', 0, 1640, 300, 1975),
  'matcha': ('02.png', 308, 1640, 612, 1975), 'ysl': ('02.png', 615, 1640, 920, 1975), 'chanel': ('03.png', 0, 650, 305, 992),
  'close': ('03.png', 308, 650, 612, 992), 'steril': ('03.png', 0, 1050, 305, 1400), 'bowls': ('03.png', 308, 1050, 612, 1400),
  'swatch': ('03.png', 615, 1050, 920, 1360), 'nude': ('03.png', 0, 1460, 305, 1810), 'monte': ('03.png', 308, 1460, 612, 1810),
  'mikah': ('03.png', 615, 650, 920, 992),
  'lamp-hand': ('06.png', 120, 560, 900, 1200), 'redlight': ('12.png', 40, 830, 880, 1235),
}
sizes = {}
for k, (n, *b) in CROPS.items():
    im = box(n, *b); im.save(os.path.join(OUT, f'{k}.webp'), quality=84); sizes[k] = im.size
lg = box('01.jpg', 135 - 97, 378 - 97, 135 + 97, 378 + 97).resize((500, 500), Image.LANCZOS)
m = Image.new('L', (2000, 2000), 0); ImageDraw.Draw(m).ellipse((8, 8, 1992, 1992), fill=255); m = m.resize((500, 500), Image.LANCZOS)
c = Image.new('RGBA', (500, 500), (0, 0, 0, 0)); c.paste(lg, (0, 0), m)
c.save(os.path.join(OUT, 'logo.webp'), quality=92); c.resize((180, 180), Image.LANCZOS).save(os.path.join(OUT, 'logo-180.png')); c.resize((64, 64), Image.LANCZOS).save(os.path.join(OUT, 'favicon.png'))
sizes['logo'] = (500, 500)
json.dump(sizes, open(os.path.join(OUT, 'sizes.json'), 'w'))
print(sizes)
