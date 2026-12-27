# Snijdt foto's uit de Instagram-screenshots in bron/ naar assets/img/. Alleen handen en nageltips; de GTA-afbeeldingen zijn niet gebruikt.
from PIL import Image, ImageDraw
import os
B = os.path.join(os.path.dirname(__file__), '..', 'bron'); O = os.path.join(os.path.dirname(__file__), '..', 'assets', 'img')
os.makedirs(O, exist_ok=True)
K = 1206 / 920  # coördinaten zoals bekeken op 920 breed
def src(n): return Image.open(f'{B}/{n:02d}.png').convert('RGB')
def box(n, x0, y0, x1, y1, name, w=620):
    im = src(n).crop(tuple(round(v * K) for v in (x0, y0, x1, y1)))
    im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f'{O}/{name}.webp', quality=84)
T = [(1, 0, 1243, 305, 1648, 'swatch-milky'), (1, 308, 1305, 612, 1648, 'burgundy-short'), (1, 615, 1305, 912, 1648, 'french-long'),
     (1, 0, 1715, 305, 2000, 'lilac-before'), (1, 308, 1722, 612, 2000, 'cat-eye'), (1, 615, 1715, 912, 2000, 'bow-art'),
     (2, 615, 650, 912, 992, 'nude-art'), (2, 0, 995, 305, 1401, 'dark-short'), (2, 308, 1050, 612, 1401, 'burgundy-french'),
     (2, 615, 995, 920, 1401, 'nude-sweater'), (2, 0, 1470, 305, 1810, 'glitter-swatch'), (2, 308, 1404, 612, 1810, 'pink-short')]
for t in T: box(*t)
box(6, 40, 940, 900, 1560, 'art-fan', w=1100)
im = src(5); cx, cy, r = 467, 567, 174
s = 400
lg = im.crop(tuple(round(v * K) for v in (cx - r, cy - r, cx + r, cy + r))).resize((s, s), Image.LANCZOS)
m = Image.new('L', (s * 4, s * 4), 0); ImageDraw.Draw(m).ellipse((0, 0, s * 4 - 1, s * 4 - 1), fill=255)
lg.putalpha(m.resize((s, s), Image.LANCZOS)); lg.save(f'{O}/logo.webp')
lg.resize((180, 180), Image.LANCZOS).save(f'{O}/logo-180.png'); lg.resize((64, 64), Image.LANCZOS).save(f'{O}/favicon.png')
print('ok')
