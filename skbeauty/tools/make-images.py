# Snijdt foto's uit de Instagram-screenshots in bron/ naar assets/img/.
# Alleen close-ups van ogen, wenkbrauwen en lippen, productfoto's en het logo; geen volledige gezichten.
from PIL import Image, ImageDraw
import os, json, glob
B = os.path.join(os.path.dirname(__file__), '..', 'bron'); O = os.path.join(os.path.dirname(__file__), '..', 'assets', 'img')
os.makedirs(O, exist_ok=True)
K = 1206 / 920
def src(n): return Image.open(f'{B}/{n:02d}.png').convert('RGB')
def box(n, x0, y0, x1, y1, name, w=620):
    im = src(n).crop(tuple(round(v * K) for v in (x0, y0, x1, y1)))
    w = min(w, im.width)
    im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f'{O}/{name}.webp', quality=85)
box(3, 0, 250, 920, 1480, 'aftercare', 900)
box(2, 2, 792, 302, 1197, 'brows-ba', 440)
box(2, 310, 792, 610, 1197, 'lash-eye', 440)
box(2, 618, 382, 904, 788, 'brows-2', 440)
box(2, 155, 384, 303, 606, 'mu-eye', 300)
box(2, 2, 612, 150, 786, 'mu-lips', 300)
box(7, 280, 780, 920, 1640, 'brow-lam', 700)
box(9, 300, 760, 900, 1410, 'lash-lift', 700)
im = src(1); cx, cy, r = 135, 388, 96; s = 500
lg = im.crop(tuple(round(v * K) for v in (cx - r, cy - r, cx + r, cy + r))).resize((s, s), Image.LANCZOS)
m = Image.new('L', (s * 4, s * 4), 0); ImageDraw.Draw(m).ellipse((0, 0, s * 4 - 1, s * 4 - 1), fill=255)
lg.putalpha(m.resize((s, s), Image.LANCZOS)); lg.save(f'{O}/logo.webp')
lg.resize((180, 180), Image.LANCZOS).save(f'{O}/logo-180.png'); lg.resize((64, 64), Image.LANCZOS).save(f'{O}/favicon.png')
json.dump({os.path.basename(f)[:-5]: Image.open(f).size for f in sorted(glob.glob(f'{O}/*.webp'))}, open(f'{O}/sizes.json', 'w'))
print('ok')
