# Snijdt foto's uit de Instagram-screenshots in bron/ naar assets/img/.
# Alleen close-ups van ogen en wenkbrauwen, de salon en details; geen gezichten van klanten.
from PIL import Image, ImageDraw
import os, sys
B = os.path.join(os.path.dirname(__file__), '..', 'bron'); O = os.path.join(os.path.dirname(__file__), '..', 'assets', 'img')
os.makedirs(O, exist_ok=True)
K = 1206 / 920  # coördinaten zoals bekeken op 920 breed
def src(n): return Image.open(f'{B}/{n:02d}.png').convert('RGB')
def box(n, x0, y0, x1, y1, name, w=620, pad=4):
    im = src(n).crop(tuple(round(v * K) for v in (x0 + pad, y0 + pad, x1 - pad, y1 - pad)))
    im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f'{O}/{name}.webp', quality=84)
T = [
  (1, 308, 1348, 612, 1755, 'lift-1'),
  (2, 0, 801, 305, 1208, 'volume-grey'), (2, 308, 801, 612, 1208, 'classic-1'), (2, 615, 801, 920, 1208, 'volume-1'),
  (2, 0, 1211, 305, 1616, 'classic-2'), (2, 308, 1211, 612, 1616, 'lift-brow-1'),
  (2, 0, 1619, 305, 2000, 'lift-2'), (2, 308, 1619, 612, 2000, 'lift-brow-2'), (2, 615, 1619, 920, 2000, 'lift-brow-3'),
  (3, 308, 778, 612, 1183, 'lift-3'), (3, 615, 778, 920, 1183, 'lift-brow-4'), (3, 308, 1186, 612, 1592, 'lift-4'),
  (3, 615, 1186, 920, 1592, 'wands'), (3, 615, 1595, 920, 2000, 'brow-lam'), (3, 615, 370, 920, 775, 'volume-2'),
  (4, 0, 357, 305, 752, 'lift-5'), (4, 308, 357, 612, 752, 'volume-3'), (4, 615, 357, 920, 752, 'patches'),
  (4, 0, 755, 305, 1160, 'lift-6'), (4, 615, 1163, 920, 1568, 'volume-4'), (4, 615, 1571, 920, 1976, 'volume-5'),
  (5, 0, 357, 305, 760, 'volume-6'), (5, 308, 357, 612, 760, 'lift-7'), (5, 0, 763, 305, 1168, 'volume-7'), (5, 308, 763, 612, 1168, 'volume-8'),
  (7, 308, 1404, 612, 1810, 'salon'),
]
for t in T: box(*t[:3], min(t[3], 900), *t[4:])  # rechterkolom: scrollbalk van Instagram eraf
# logo: profielfoto (rond) en de vastgezette post (vierkant)
im = src(1); cx, cy, r = 135, 379, 95; s = 400
lg = im.crop(tuple(round(v * K) for v in (cx - r, cy - r, cx + r, cy + r))).resize((s, s), Image.LANCZOS)
m = Image.new('L', (s * 4, s * 4), 0); ImageDraw.Draw(m).ellipse((0, 0, s * 4 - 1, s * 4 - 1), fill=255)
lg.putalpha(m.resize((s, s), Image.LANCZOS)); lg.save(f'{O}/logo.webp')
lg.resize((180, 180), Image.LANCZOS).save(f'{O}/logo-180.png'); lg.resize((64, 64), Image.LANCZOS).save(f'{O}/favicon.png')
box(1, 8, 1410, 298, 1700, 'logo-post', w=700, pad=0)
# los logo (inkt op transparant), voor de 3D-lagen in de hero en op donkere vlakken
from PIL import ImageOps
lp = src(1).crop(tuple(round(v * K) for v in (14, 1415, 296, 1665))).convert('L')
lp = lp.resize((840, round(lp.height * 840 / lp.width)), Image.LANCZOS)
a = lp.point(lambda v: 0 if v > 225 else min(255, round((225 - v) * 255 / 150)))
for name, col in (('lp-ink', (58, 52, 50)), ('lp-white', (255, 255, 255))):
    o = Image.new('RGBA', lp.size, col + (0,)); o.putalpha(a); o.save(f'{O}/{name}.png', optimize=True)
print('ok')
