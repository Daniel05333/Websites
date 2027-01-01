# Crops uit de Instagram-screenshots in bron/ (gemeten op 920 px breed).
# Alleen handen, nagels, instrumenten en producten: geen gezichten.
import json, os
from PIL import Image
K = 1206 / 920
SRC = os.path.join(os.path.dirname(__file__), '..', 'bron')
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'img')
def box(n, x0, y0, x1, y1):
    im = Image.open(os.path.join(SRC, n)).convert('RGB')
    return im.crop(tuple(round(v * K) for v in (x0, y0, x1, y1)))
CROPS = {
  # galerij (grid)
  'nude-almond': ('02.png', 308, 454, 612, 796), 'gems': ('02.png', 0, 863, 305, 1204), 'red-cat': ('02.png', 308, 863, 612, 1204),
  'choc': ('02.png', 615, 863, 920, 1204), 'burgundy': ('02.png', 0, 1271, 305, 1612), 'mix-art': ('02.png', 308, 1271, 612, 1612),
  'tortoise': ('02.png', 308, 1679, 612, 2000), 'french-almond': ('03.png', 0, 424, 305, 765), 'square-wine': ('03.png', 308, 424, 612, 765),
  'natural': ('03.png', 0, 832, 305, 1174), 'purple': ('03.png', 0, 1241, 305, 1582), 'milky': ('03.png', 615, 1241, 920, 1582),
  'pearl-french': ('04.png', 0, 1058, 305, 1399), 'nude-long': ('04.png', 308, 1058, 612, 1399),
  # werkwijze en hygiëne
  'sterile': ('02.png', 615, 480, 920, 796), 'timelapse': ('03.png', 615, 832, 920, 1174),
  # voor en na (Clients)
  'before': ('07.png', 0, 250, 656, 900), 'after': ('07.png', 250, 1000, 905, 1655),
  # gels
  'gels-milky': ('08.png', 0, 290, 920, 930), 'gels-jar': ('09.png', 0, 290, 920, 700), 'gels-one': ('09.png', 0, 705, 920, 1260),
}
sizes = {}
for k, (n, *b) in CROPS.items():
    im = box(n, *b); im.save(os.path.join(OUT, f'{k}.webp'), quality=85); sizes[k] = im.size
# avatar (profielfoto: nagels, geen logo)
from PIL import ImageDraw
av = box('01.jpg', 135 - 97, 378 - 97, 135 + 97, 378 + 97).resize((400, 400), Image.LANCZOS)
av.save(os.path.join(OUT, 'avatar.webp'), quality=88); sizes['avatar'] = (400, 400)
json.dump(sizes, open(os.path.join(OUT, 'sizes.json'), 'w'))
print(len(sizes))
m = Image.new('L', (400, 400), 0); ImageDraw.Draw(m).ellipse((0, 0, 399, 399), fill=255)
c = Image.new('RGBA', (400, 400), (0, 0, 0, 0)); c.paste(av, (0, 0), m); c.resize((64, 64), Image.LANCZOS).save(os.path.join(OUT, 'favicon.png'))
