# Snijdt foto's uit de Instagram-screenshots in bron/ naar assets/img/.
# Bewust niet gebruikt: foto's waarop bruidsparen en gasten herkenbaar zijn, en de New Years-flyer met artiestenfoto's.
from PIL import Image, ImageDraw
import os
B = os.path.join(os.path.dirname(__file__), '..', 'bron'); O = os.path.join(os.path.dirname(__file__), '..', 'assets', 'img')
os.makedirs(O, exist_ok=True)
C = [(0, 399), (403, 802), (806, 1206)]
R = {'01': [(1547, 2081), (2083, 2617)],
     '02': [(462, 990), (992, 1526), (1528, 2062), (2064, 2598)],
     '03': [(462, 972), (974, 1508), (1512, 2046), (2050, 2580)],
     '04': [(462, 981), (985, 1503), (1519, 2052), (2056, 2589)],
     '05': [(462, 977), (979, 1513), (1514, 2048), (2050, 2584)]}
def save(im, name, w=640):
    im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f'{O}/{name}.webp', quality=82)
def tile(p, r, c, name, top=78, bot=0):
    x0, x1 = C[c]; y0, y1 = R[p][r]
    save(Image.open(f'{B}/{p}.png').convert('RGB').crop((x0 + 4, y0 + top, x1 - 4, y1 - bot)), name)
T = {'01': [(0, 2, 'zaal3-hall'), (1, 1, 'zaal1-round')],
     '02': [(2, 0, 'table-urn'), (2, 2, 'cocktails'), (3, 1, 'zaal1-red')],
     '03': [(0, 0, 'zaal2-logo'), (0, 2, 'zaal1-candles'), (1, 1, 'buiten-arches'), (1, 2, 'table-number'), (2, 1, 'bridal-led'), (3, 0, 'zaal3-flowers'), (3, 2, 'led-wave')],
     '04': [(0, 2, 'zaal3-dark'), (1, 0, 'zaal1-green'), (1, 1, 'stand-purple'), (2, 0, 'bridal-drape'), (2, 1, 'fruit-cups'), (2, 2, 'stand-white'), (3, 0, 'fruit-platter'), (3, 1, 'stand-red'), (3, 2, 'bar')],
     '05': [(0, 0, 'zaal1-navy'), (1, 1, 'henna-neon'), (2, 0, 'zaal1-chandelier'), (2, 1, 'stand-lilac'), (2, 2, 'plants-green'), (3, 0, 'cocktailbar')]}
for p, ts in T.items():
    for t in ts: tile(p, *t)
def story(n, box, name, w=760):
    save(Image.open(f'{B}/{n:02d}.png').convert('RGB').crop(box), name, w)
story(7, (0, 360, 1206, 2320), 'zaal2-story'); story(8, (0, 360, 1206, 2320), 'zaal3-lounge'); story(9, (0, 360, 1206, 2320), 'zaal3-story')
story(10, (0, 360, 1206, 1150), 'buiten-trees')
im = Image.open(f'{B}/01.png').convert('RGB'); cx, cy, r = 177, 496, 110
lg = im.crop((cx - r, cy - r, cx + r, cy + r)).resize((360, 360), Image.LANCZOS)
m = Image.new('L', (1440, 1440), 0); ImageDraw.Draw(m).ellipse((0, 0, 1439, 1439), fill=255)
lg.putalpha(m.resize((360, 360), Image.LANCZOS)); lg.save(f'{O}/logo.webp')
lg.resize((180, 180), Image.LANCZOS).save(f'{O}/logo-180.png'); lg.resize((64, 64), Image.LANCZOS).save(f'{O}/favicon.png')
print('ok')
