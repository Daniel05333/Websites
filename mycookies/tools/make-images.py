# Snijdt foto's uit de Instagram-screenshots in bron/ naar assets/img/. Geen gezichten; de AI-illustratie met persoon is niet gebruikt.
from PIL import Image, ImageDraw
import os
B = os.path.join(os.path.dirname(__file__), '..', 'bron'); O = os.path.join(os.path.dirname(__file__), '..', 'assets', 'img')
os.makedirs(O, exist_ok=True)
K = 1206 / 920  # screenshots zijn op 920 breed bekeken
def src(n): return Image.open(f'{B}/{n:02d}.png').convert('RGB')
def box(n, x0, y0, x1, y1, name, w=900):
    im = src(n).crop(tuple(round(v * K) for v in (x0, y0, x1, y1)))
    im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f'{O}/{name}.webp', quality=82)
def disc(n, cx, cy, r, name, s=520):
    im = src(n).crop(tuple(round(v * K) for v in (cx - r, cy - r, cx + r, cy + r))).resize((s, s), Image.LANCZOS)
    m = Image.new('L', (s * 4, s * 4), 0); ImageDraw.Draw(m).ellipse((0, 0, s * 4 - 1, s * 4 - 1), fill=255)
    im.putalpha(m.resize((s, s), Image.LANCZOS)); im.save(f'{O}/{name}.webp', quality=86)
# losse cookies (bovenaanzicht)
disc(10, 297, 758, 146, 'c-brownie'); disc(10, 578, 898, 145, 'c-mm'); disc(10, 197, 1060, 152, 'c-oreo')
disc(10, 476, 1210, 146, 'c-raspberry'); disc(10, 768, 1157, 150, 'c-biscoff')
disc(7, 190, 1000, 175, 'c-choc'); disc(9, 232, 790, 92, 'c-broockie')
# sfeerfoto's (stories, zonder kopbalk)
box(3, 0, 300, 920, 1500, 'box-open'); box(4, 0, 520, 920, 1776, 'orders-boxes'); box(5, 0, 560, 920, 1776, 'dough')
box(7, 0, 270, 920, 1776, 'tray'); box(8, 0, 700, 920, 1720, 'plate-names'); box(9, 0, 270, 920, 1640, 'orders-day'); box(10, 0, 560, 920, 1450, 'plate-five')
# grid-tegels (screenshot 2), zonder video-icoon
for (x0, x1, y0, y1, name) in [(308, 612, 650, 992, 'g-boxes'), (615, 920, 720, 992, 'g-crumble'), (0, 305, 1050, 1401, 'g-board'), (308, 612, 1060, 1401, 'g-batch'),
                               (615, 920, 1070, 1401, 'g-drizzle'), (0, 305, 1470, 1735, 'g-tray'), (308, 612, 1470, 1808, 'g-plate'), (615, 920, 1480, 1808, 'g-dish')]:
    box(2, x0, y0, x1, y1, name, w=560)
# logo: profielfoto
disc(1, 135, 388, 97, 'logo', s=360)
lg = Image.open(f'{O}/logo.webp'); lg.resize((180, 180), Image.LANCZOS).save(f'{O}/logo-180.png'); lg.resize((64, 64), Image.LANCZOS).save(f'{O}/favicon.png')
print('ok')
