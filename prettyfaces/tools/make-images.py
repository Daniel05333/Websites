# Knipt foto's uit de Instagram-screenshots in bron/ (1206x2622). Gebruik: npm run images
from PIL import Image, ImageDraw
import os
O = 'assets/img'; os.makedirs(O, exist_ok=True)
src = lambda n: Image.open(f'bron/{n}.png').convert('RGB')
C = [(0, 399), (403, 802), (806, 1206)]
R = {'02': [(545, 1077), (1081, 1613), (1617, 2149)], '03': [(462, 975), (979, 1511), (1515, 2047), (2051, 2583)]}
def save(im, name, w=720):
    if im.width > w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(f'{O}/{name}.webp', quality=84)
def tile(n, row, col, top=0, bottom=0):
    x0, x1 = C[col]; y0, y1 = R[n][row]
    return src(n).crop((x0 + 4, y0 + top, x1 - 14, y1 - bottom))
# (naam, screenshot, rij, kolom, boven eraf (icoontje), onder eraf)
W = [
  ('l01', '02', 0, 0, 80, 0), ('l02', '02', 0, 1, 0, 90), ('b01', '02', 1, 0, 85, 0), ('b02', '02', 1, 1, 85, 0),
  ('l03', '02', 2, 1, 85, 0), ('l04', '02', 2, 2, 0, 0), ('l05', '03', 0, 0, 85, 0), ('l06', '03', 0, 1, 0, 0),
  ('b03', '03', 0, 2, 0, 0), ('l07', '03', 1, 0, 85, 0), ('b04', '03', 1, 1, 0, 0), ('l08', '03', 2, 0, 85, 0),
  ('l09', '03', 2, 1, 85, 0), ('b05', '03', 2, 2, 85, 0), ('l10', '03', 3, 0, 0, 0), ('b06', '03', 3, 1, 85, 0), ('l11', '03', 3, 2, 85, 0),
]
for name, n, r, c, t, b in W: save(tile(n, r, c, t, b), name, 600)
save(tile('02', 0, 2, 78, 0), 'beautydate', 600)
im = src('01'); cx, cy, r = 182, 510, 104
lg = im.crop((cx - r, cy - r, cx + r, cy + r)).resize((360, 360), Image.LANCZOS)
m = Image.new('L', (1440, 1440), 0); ImageDraw.Draw(m).ellipse((0, 0, 1439, 1439), fill=255)
lg.putalpha(m.resize((360, 360), Image.LANCZOS))
lg.save(f'{O}/logo.webp', quality=90); lg.resize((180, 180)).save(f'{O}/logo-180.png'); lg.resize((64, 64)).save(f'{O}/favicon.png')
print('ok')
