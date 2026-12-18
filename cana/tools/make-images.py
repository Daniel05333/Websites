# Snijdt foto's uit de Instagram-screenshots in bron/ naar assets/img/.
# Bewust niet gebruikt: kerkinterieurs zonder styling, foto's met namen van kinderen (Jeremia) en reposts/strips met gezichten.
from PIL import Image, ImageDraw
import os
B = os.path.join(os.path.dirname(__file__), '..', 'bron'); O = os.path.join(os.path.dirname(__file__), '..', 'assets', 'img')
os.makedirs(O, exist_ok=True)
C = [(0, 399), (403, 802), (806, 1206)]
R = {'02': [(462, 994), (998, 1530), (1534, 2066), (2070, 2602)], '03': [(462, 994), (998, 1530), (1534, 2066), (2070, 2602)], '04': [(None, None), (768, 1300), (1304, 1836), (1840, 2372)]}
def save(im, name, w=640):
    im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f'{O}/{name}.webp', quality=82)
def tile(p, r, c, name, top=70):
    x0, x1 = C[c]; y0, y1 = R[p][r]
    save(Image.open(f'{B}/{p}.png').convert('RGB').crop((x0 + 4, y0 + top, x1 - 4, y1)), name)
T = {'02': [(0, 0, 'booth-white', 90), (0, 1, 'arch-flowers-pink'), (0, 2, 'arch-floral-baptism'), (1, 0, 'arch-balloon-pink'), (1, 1, 'birthday-room'), (1, 2, 'balloons-yellow-blue'),
            (2, 0, 'arch-winnie'), (2, 1, 'table-setting'), (2, 2, 'table-outdoor'), (3, 0, 'arch-peach-cross'), (3, 1, 'arch-peach-wide'), (3, 2, 'church-frame')],
     '03': [(0, 0, 'arch-blue-floral'), (0, 1, 'flowers-candles'), (0, 2, 'dessert-cake'), (1, 0, 'catering-cm'), (1, 1, 'hello-30'), (1, 2, 'balloons-black'),
            (2, 0, 'champagne-wall'), (2, 1, 'mirror-wall'), (2, 2, 'balloons-peach'), (3, 0, 'garland-peach'), (3, 1, 'butterfly-wall'), (3, 2, 'flowers-lilac')],
     '04': [(1, 0, 'catering-flowers'), (1, 1, 'candles-wraps'), (2, 0, 'teddy-balloons'), (2, 1, 'canapes'), (2, 2, 'catering-fruit'), (3, 0, 'dessert-table'), (3, 1, 'dessert-cups')]}
for p, ts in T.items():
    for t in ts: tile(p, *t)
def story(n, box, name, w=720):
    save(Image.open(f'{B}/{n:02d}.png').convert('RGB').crop(box), name, w)
story(7, (0, 330, 1206, 2100), 'baptism-gown'); story(9, (0, 330, 1206, 2080), 'catering-stand'); story(10, (0, 330, 1206, 2080), 'baptism-church')
story(12, (125, 560, 1080, 1800), 'booth-party'); story(14, (60, 720, 1146, 1640), 'booth-dark')
im = Image.open(f'{B}/01.png').convert('RGB'); cx, cy, r = 177, 498, 122
lg = im.crop((cx - r, cy - r, cx + r, cy + r)).resize((360, 360), Image.LANCZOS)
m = Image.new('L', (1440, 1440), 0); ImageDraw.Draw(m).ellipse((0, 0, 1439, 1439), fill=255)
lg.putalpha(m.resize((360, 360), Image.LANCZOS)); lg.save(f'{O}/logo.webp')
lg.resize((180, 180), Image.LANCZOS).save(f'{O}/logo-180.png'); lg.resize((64, 64), Image.LANCZOS).save(f'{O}/favicon.png')
print('ok')
