# Knipt foto's uit de Instagram-screenshots in bron/ (1206x2622). Gebruik: npm run images
from PIL import Image, ImageDraw
import os
O = 'assets/img'; os.makedirs(O, exist_ok=True)
src = lambda n: Image.open(f'bron/{n}.png').convert('RGB')
COLS = [(0, 399), (403, 802), (806, 1206)]
def save(im, name, w=640):
    if im.width > w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(f'{O}/{name}.webp', quality=84)
# werk: (screenshot, y0, y1, kolom, draai 180°, extra boven)
WORK = [
  ('02', 485, 955, 0, 0, 85), ('02', 485, 955, 1, 0, 85), ('02', 485, 955, 2, 0, 85),
  ('02', 1020, 1488, 0, 0, 0), ('02', 1020, 1488, 1, 0, 0), ('02', 1020, 1488, 2, 0, 0),
  ('02', 1557, 2089, 1, 0, 85), ('02', 1557, 2089, 2, 1, 85),
  ('02', 2093, 2622, 0, 0, 0), ('02', 2093, 2622, 1, 1, 0), ('02', 2093, 2622, 2, 1, 85),
  ('03', 768, 1300, 0, 0, 85), ('03', 768, 1195, 1, 0, 85), ('03', 768, 1300, 2, 0, 85),
  ('03', 1304, 1833, 0, 0, 85), ('03', 1420, 1833, 1, 1, 0), ('03', 1304, 1833, 2, 0, 85),
  ('03', 1837, 2275, 0, 0, 60), ('03', 1837, 2275, 1, 0, 60), ('03', 1837, 2275, 2, 0, 60),
]
for i, (n, y0, y1, c, rot, top) in enumerate(WORK, 1):
    x0, x1 = COLS[c]
    im = src(n).crop((x0 + 4, y0 + top, x1 - 14, y1))
    if rot: im = im.rotate(180)
    save(im, f'w{i:02d}', 520)
# services (story-foto's)
save(src('04').crop((90, 460, 1115, 905)), 's-tint', 900)
save(src('05').crop((120, 520, 1075, 965)), 's-henna', 900)
save(src('06').crop((140, 520, 1060, 985)), 's-shaping', 900)
save(src('07').crop((760, 860, 1110, 1620)), 'c-phone', 420)
save(src('07').crop((0, 1652, 1206, 2005)), 'satin', 1206)
# logo uit de profielfoto
im = src('01'); cx, cy, r = 178, 494, 110
lg = im.crop((cx - r, cy - r, cx + r, cy + r)).resize((360, 360), Image.LANCZOS)
m = Image.new('L', (360 * 4, 360 * 4), 0); ImageDraw.Draw(m).ellipse((0, 0, 360 * 4 - 1, 360 * 4 - 1), fill=255)
lg.putalpha(m.resize((360, 360), Image.LANCZOS))
lg.save(f'{O}/logo.webp', quality=90); lg.resize((180, 180)).save(f'{O}/logo-180.png'); lg.resize((64, 64)).save(f'{O}/favicon.png')
print('ok')
