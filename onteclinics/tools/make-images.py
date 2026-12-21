# Snijdt foto's uit de Instagram-screenshots in bron/ naar assets/img/.
# Alleen handen, voeten en sfeerbeelden (geen gezichten) en het logo.
from PIL import Image, ImageDraw
import os, json
B = os.path.join(os.path.dirname(__file__), '..', 'bron'); O = os.path.join(os.path.dirname(__file__), '..', 'assets', 'img')
os.makedirs(O, exist_ok=True)
K = 1206 / 920
COL = {1: (2, 302), 2: (310, 610), 3: (618, 904)}
ROWS = {2: [357, 743, 1152, 1560], 3: [357, 733, 1142, 1551], 4: [397, 806, 1215, 1624], 5: [357, 746, 1155, 1563],
        6: [363, 772, 1181, 1590], 7: [357, 763, 1172, 1581], 8: [357, 753, 1161, 1571], 9: [586, 995, 1404]}
def src(n): return Image.open(f'{B}/{n:02d}.png').convert('RGB')
def tile(n, c, r, name, w=440):
    x0, x1 = COL[c]; y0 = ROWS[n][r - 1]
    im = src(n).crop(tuple(round(v * K) for v in (x0, y0 + 70, x1, min(y0 + 400, 2000))))
    im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f'{O}/{name}.webp', quality=84)
G = [  # (bron, kolom, rij, naam, filter, beschrijving)
  (2, 3, 2, 'r01', 'naturel', 'Zachtroze BIAB, kort en verzorgd'), (2, 2, 3, 'r02', 'naturel', 'Melkroze amandelvorm met gouden ringen'),
  (3, 3, 1, 'r03', 'naturel', 'Nude amandelvorm'), (4, 2, 1, 'r04', 'french', 'French line, close-up'),
  (4, 1, 2, 'r05', 'glitter', 'Roze met fijne glitter'), (5, 1, 3, 'r06', 'kleur', 'Warm terracotta, amandelvorm'),
  (3, 1, 3, 'r07', 'art', 'Minimal art: bloemetje'), (6, 1, 2, 'r08', 'french', 'Melkwit met strakke French'),
  (5, 2, 4, 'r09', 'pedicure', 'Pedicure met French'), (4, 2, 2, 'r10', 'glitter', 'Glitter in amandelvorm'),
  (7, 1, 2, 'r11', 'naturel', 'Nude BIAB, vierkant'), (6, 1, 1, 'r12', 'french', 'Glitter French'),
  (8, 3, 2, 'r13', 'art', 'Roze met gouden accenten'), (7, 3, 2, 'r14', 'kleur', 'Klassiek rood'),
  (5, 3, 3, 'r15', 'pedicure', 'Verzorgde teennagels'), (4, 1, 3, 'r16', 'french', 'Natuurlijke French'),
  (9, 3, 1, 'r17', 'kleur', 'Lila roze'), (3, 2, 4, 'r18', 'french', 'Fijne French line'),
  (4, 3, 4, 'r19', 'glitter', 'Warme glitter'), (7, 2, 1, 'r20', 'pedicure', 'Pedicure BIAB met French'),
  (8, 1, 3, 'r21', 'art', 'Glittertipjes'), (2, 3, 4, 'r22', 'naturel', 'Nude amandel'),
  (5, 1, 4, 'r23', 'french', 'Glitter met witte French'), (3, 2, 3, 'r24', 'naturel', 'Kort en roze'),
]
for n, c, r, name, *_ in G: tile(n, c, r, name)
json.dump([dict(id=g[3], f=g[4], t=g[5]) for g in G], open(f'{O}/gallery.json', 'w'), ensure_ascii=False)
tile(5, 3, 2, 'oil', 520); tile(9, 1, 1, 'manicure', 520); tile(4, 3, 3, 'biab', 520); tile(6, 3, 1, 'studio', 520)
# hero: grotere uitsnede
im = src(2).crop(tuple(round(v * K) for v in (310, 1152, 610, 1556))); im.resize((560, round(im.height * 560 / im.width)), Image.LANCZOS).save(f'{O}/hero.webp', quality=86)
# logo: profielfoto (ONTÉ op beige) als rond beeldmerk
im = src(1); cx, cy, r = 135, 388, 90; s = 400
lg = im.crop(tuple(round(v * K) for v in (cx - r, cy - r, cx + r, cy + r))).resize((s, s), Image.LANCZOS)
m = Image.new('L', (s * 4, s * 4), 0); ImageDraw.Draw(m).ellipse((0, 0, s * 4 - 1, s * 4 - 1), fill=255)
lg.putalpha(m.resize((s, s), Image.LANCZOS)); lg.save(f'{O}/logo.webp')
lg.resize((180, 180), Image.LANCZOS).save(f'{O}/logo-180.png'); lg.resize((64, 64), Image.LANCZOS).save(f'{O}/favicon.png')
import glob
json.dump({os.path.basename(f)[:-5]: Image.open(f).size for f in sorted(glob.glob(f'{O}/*.webp'))}, open(f'{O}/sizes.json', 'w'))
print('ok')
