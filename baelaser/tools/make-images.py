# Knipt foto's uit de Instagram-screenshots in bron/ (1206x2622). Gebruik: npm run images
from PIL import Image, ImageDraw
import os
O = 'assets/img'; os.makedirs(O, exist_ok=True)
src = lambda n: Image.open(f'bron/{n}.png').convert('RGB')
C = [(0, 399), (403, 802), (806, 1206)]
def save(im, name, w=900):
    if im.width > w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(f'{O}/{name}.webp', quality=84)
def tile(n, col, y0, y1, w=520):
    x0, x1 = C[col]; return src(n).crop((x0 + 4, y0, x1 - 14, y1))
save(tile('02', 2, 2190, 2622), 'salon-desk', 520)
save(tile('03', 2, 1840, 2065), 'salon-bed', 520)
save(tile('03', 2, 800, 993), 'laser-skin', 520)
save(tile('03', 0, 2200, 2380), 'laser-back', 520)
save(tile('03', 2, 2160, 2410), 'laser-hand', 520)
save(tile('03', 0, 1665, 1966), 'laser-device', 520)
save(src('07').crop((60, 700, 1206, 1600)), 'sign', 1000)
save(src('06').crop((196, 1337, 1206, 2307)), 'certificaat', 900)
save(src('08').crop((0, 1660, 1206, 2320)), 'salon', 1206)
im = src('01'); cx, cy, r = 177, 496, 122
lg = im.crop((cx - r, cy - r, cx + r, cy + r)).resize((360, 360), Image.LANCZOS)
m = Image.new('L', (1440, 1440), 0); ImageDraw.Draw(m).ellipse((0, 0, 1439, 1439), fill=255)
lg.putalpha(m.resize((360, 360), Image.LANCZOS))
lg.save(f'{O}/logo.webp', quality=90); lg.resize((180, 180)).save(f'{O}/logo-180.png'); lg.resize((64, 64)).save(f'{O}/favicon.png')
print('ok')
