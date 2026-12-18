# Snijdt foto's uit de Instagram-screenshots in bron/ naar assets/img/. Alleen handen en voeten, geen gezichten.
from PIL import Image, ImageDraw
import os
B = os.path.join(os.path.dirname(__file__), '..', 'bron'); O = os.path.join(os.path.dirname(__file__), '..', 'assets', 'img')
os.makedirs(O, exist_ok=True)
C = [(0, 399), (403, 802), (806, 1206)]
R = {'01': [(1316, 1850), (1852, 2386)],
     '02': [(1511, 2045), (2047, 2581)],
     '03': [(497, 1031), (1033, 1567), (1569, 2103)],
     '04': [(461, 984), (986, 1520), (1522, 2056), (2058, 2592)],
     '05': [(461, 986), (987, 1521), (1523, 2057), (2059, 2593)]}
def tile(p, r, c, name, top=78):
    x0, x1 = C[c]; y0, y1 = R[p][r]; x1 -= 8 if c == 2 else 0
    im = Image.open(f'{B}/{p}.png').convert('RGB').crop((x0 + 4, y0 + top, x1 - 4, y1))
    im.resize((560, round(im.height * 560 / im.width)), Image.LANCZOS).save(f'{O}/{name}.webp', quality=82)
T = {'01': [(0, 0, 'milky-almond'), (0, 1, 'milky-pink'), (0, 2, 'nude-jeans'), (1, 0, 'french-feather'), (1, 1, 'red-phone'), (1, 2, 'nude-rings')],
     '02': [(0, 0, 'proces-gel'), (0, 1, 'milky-lace'), (0, 2, 'milky-soft'), (1, 0, 'milky-gold'), (1, 1, 'proces-acryl'), (1, 2, 'red-foam')],
     '03': [(0, 0, 'french-square'), (0, 1, 'magenta-almond'), (1, 0, 'babyboom-hands'), (1, 1, 'pink-almond'), (2, 0, 'rainbow-french'), (2, 1, 'babyboom-long')],
     '04': [(0, 1, 'french-classic'), (0, 2, 'milky-long'), (1, 0, 'handspa'), (1, 1, 'babyboom-almond'), (2, 1, 'dots-art'), (2, 2, 'coral'), (3, 0, 'chrome-french'), (3, 1, 'micro-french'), (3, 2, 'pink-french')],
     '05': [(0, 0, 'babyboom-square'), (0, 1, 'heart-art'), (1, 0, 'color-french'), (3, 0, 'neon-stars'), (3, 1, 'brown'), (3, 2, 'gold-foil'), (2, 0, 'babyboom-tattoo')]}
for p, ts in T.items():
    for t in ts: tile(p, *t)
im = Image.open(f'{B}/01.png').convert('RGB'); cx, cy, r = 177, 509, 118
lg = im.crop((cx - r, cy - r, cx + r, cy + r)).resize((360, 360), Image.LANCZOS)
m = Image.new('L', (1440, 1440), 0); ImageDraw.Draw(m).ellipse((0, 0, 1439, 1439), fill=255)
lg.putalpha(m.resize((360, 360), Image.LANCZOS)); lg.save(f'{O}/logo.webp')
lg.resize((180, 180), Image.LANCZOS).save(f'{O}/logo-180.png'); lg.resize((64, 64), Image.LANCZOS).save(f'{O}/favicon.png')
print('ok')
