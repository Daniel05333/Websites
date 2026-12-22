# Snijdt foto's uit de Instagram-screenshots in bron/ naar assets/img/.
from PIL import Image, ImageDraw
import os
B = os.path.join(os.path.dirname(__file__), '..', 'bron')
O = os.path.join(os.path.dirname(__file__), '..', 'assets', 'img')
os.makedirs(O, exist_ok=True)
C = [(0, 399), (403, 802), (806, 1206)]
R = {'02': [(594, 1126), (1130, 1662), (1666, 2198)],
     '03': [(462, 968), (972, 1504), (1508, 2040), (2044, 2576)],
     '04': [(768, 1300), (1304, 1836), (1840, 2372)]}
def tile(f, r, c, name, top=0, w=640):
    x0, x1 = C[c]; y0, y1 = R[f][r]
    im = Image.open(f'{B}/{f}.png').convert('RGB').crop((x0 + 4, y0 + top, x1 - 4, y1))
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(f'{O}/{name}.webp', quality=82)
T = [('02',0,0,'hydra-steam',85),('02',0,1,'academy-post',0),('02',0,2,'cadeaubon',85),
     ('02',1,0,'brows-eye',85),('02',1,1,'pdrn-post',85),('02',1,2,'look-curls',85),
     ('02',2,0,'look-glow',85),('02',2,1,'logo-tile',0),('02',2,2,'facial-band',85),
     ('03',0,0,'peel',85),('03',0,1,'facial-calm',85),('03',0,2,'facial-lashes',85),
     ('03',1,0,'brows-natural',85),('03',1,1,'pdrn-facial',85),('03',1,2,'hydrafacial',85),
     ('03',2,0,'lipblush',85),('03',2,1,'steam-therapy',85),('03',2,2,'mask',85),
     ('04',0,0,'salon-sign',85),('04',0,1,'look-brows',85),
     ('04',1,0,'brows-ombre',85),('04',1,1,'brow-lam',85),('04',1,2,'brow-map',85),
     ('04',2,0,'brows-soft',85),('04',2,1,'microneedling',85)]
for f, r, c, n, t in T: tile(f, r, c, n, t)
# PDRN-bed uit story 08 en academy-box uit story 05
s = Image.open(f'{B}/08.png').convert('RGB').crop((0, 560, 1206, 2330)).resize((900, 1321), Image.LANCZOS)
s.save(f'{O}/pdrn-bed.webp', quality=82)
a = Image.open(f'{B}/05.png').convert('RGB').crop((0, 1040, 1206, 1950)).resize((1000, 755), Image.LANCZOS)
a.save(f'{O}/academy-box.webp', quality=84)
# logo (favicon/apple-touch) uit de SAIA-logotegel
lt = Image.open(f'{O}/logo-tile.webp').convert('RGB'); w, h = lt.size
sq = lt.crop((0, (h - w) // 2, w, (h - w) // 2 + w))
sq.resize((180, 180), Image.LANCZOS).save(f'{O}/logo-180.png')
sq.resize((64, 64), Image.LANCZOS).save(f'{O}/favicon.png')
print('ok')
