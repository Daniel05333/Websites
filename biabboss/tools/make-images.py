# Snijdt foto's uit de Instagram-screenshots in bron/ naar assets/img/.
from PIL import Image, ImageDraw
import os
B = os.path.join(os.path.dirname(__file__), '..', 'bron')
O = os.path.join(os.path.dirname(__file__), '..', 'assets', 'img')
os.makedirs(O, exist_ok=True)
C = [(0, 399), (403, 802), (806, 1206)]
R = [(476, 1008), (1012, 1544), (1548, 2080), (2084, 2616)]
def save(im, name, w=640):
    im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f'{O}/{name}.webp', quality=82)
def tile(r, c, name, top=85):
    x0, x1 = C[c]; y0, y1 = R[r]
    save(Image.open(f'{B}/02.png').convert('RGB').crop((x0 + 4, y0 + top, x1 - 4, y1)), name)
for t in [(0, 0, 'cursus-post', 0), (0, 2, 'almond-milky', 0), (1, 0, 'color-french'), (1, 1, 'red-french'), (1, 2, 'swirl-french'),
          (2, 0, 'line-art'), (2, 1, 'glitter-french'), (2, 2, 'square-french'), (3, 0, 'glitter-short'), (3, 1, 'almond-nude')]:
    tile(*t)
def story(n, y0, y1, name, w=720):
    save(Image.open(f'{B}/{n:02d}.png').convert('RGB').crop((0, y0, 1206, y1)), name, w)
story(6, 340, 1830, 'first-biab'); story(7, 340, 1640, 'voor-1'); story(8, 340, 1860, 'na-1')
story(9, 340, 1705, 'voor-2'); story(10, 340, 1508, 'na-2')
story(11, 340, 2320, 'art-pink-lines'); story(12, 560, 1640, 'art-gold-swirl'); story(14, 640, 1960, 'art-black-lines')
im = Image.open(f'{B}/01.png').convert('RGB'); cx, cy, r = 177, 496, 128
lg = im.crop((cx - r, cy - r, cx + r, cy + r)).resize((360, 360), Image.LANCZOS)
m = Image.new('L', (1440, 1440), 0); ImageDraw.Draw(m).ellipse((0, 0, 1439, 1439), fill=255)
lg.putalpha(m.resize((360, 360), Image.LANCZOS)); lg.save(f'{O}/logo.webp')
lg.resize((180, 180), Image.LANCZOS).save(f'{O}/logo-180.png'); lg.resize((64, 64), Image.LANCZOS).save(f'{O}/favicon.png')
print('ok')
