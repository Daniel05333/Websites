# Snijdt foto's uit de Instagram-screenshots in bron/ naar assets/img/.
# Alleen close-ups zonder herkenbare gezichten, sfeerbeelden en het logo.
from PIL import Image, ImageDraw
import os
B = os.path.join(os.path.dirname(__file__), '..', 'bron'); O = os.path.join(os.path.dirname(__file__), '..', 'assets', 'img')
os.makedirs(O, exist_ok=True)
K = 1206 / 920
def src(n): return Image.open(f'{B}/{n:02d}.png').convert('RGB')
def box(n, x0, y0, x1, y1, name, w=620):
    im = src(n).crop(tuple(round(v * K) for v in (x0, y0, x1, y1)))
    im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f'{O}/{name}.webp', quality=84)
box(3, 312, 652, 608, 988, 'brows')
box(3, 4, 1530, 300, 1684, 'lift-eyes')
box(3, 618, 652, 900, 988, 'legs')
box(2, 312, 822, 608, 1220, 'relax')
im = src(3); cx, cy, r = 459, 1612, 150; s = 600
lg = im.crop(tuple(round(v * K) for v in (cx - r, cy - r, cx + r, cy + r))).resize((s, s), Image.LANCZOS)
m = Image.new('L', (s * 4, s * 4), 0); ImageDraw.Draw(m).ellipse((0, 0, s * 4 - 1, s * 4 - 1), fill=255)
lg.putalpha(m.resize((s, s), Image.LANCZOS)); lg.save(f'{O}/logo.webp')
lg.resize((180, 180), Image.LANCZOS).save(f'{O}/logo-180.png'); lg.resize((64, 64), Image.LANCZOS).save(f'{O}/favicon.png')
print('ok')
