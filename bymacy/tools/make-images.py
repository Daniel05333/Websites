# Snijdt nagelfoto's, sfeerbeelden en het by macy-logo uit de screenshots in bron/.
# Bewust weggelaten: posts met merken van anderen (YSL, Dior, Celine, Gucci, Chanel,
# Louis Vuitton), de give-away, drankjes en de Reinhof Kitchen-screenshot (ander account).
from pathlib import Path
from PIL import Image, ImageFilter
import numpy as np
ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'bron', ROOT / 'assets' / 'img'
OUT.mkdir(parents=True, exist_ok=True)
S = 1206 / 920
COLS = [(0, 399), (403, 802), (806, 1206)]
ROWS = {
  3: [(481, 1013), (1017, 1549), (1553, 2085), (2089, 2622)],
  4: [(468, 980), (984, 1516), (1520, 2052), (2056, 2588)],
  5: [(468, 969), (973, 1505), (1509, 2041), (2045, 2577)],
  6: [(468, 983), (987, 1519), (1523, 2055), (2059, 2591)],
  7: [(472, 1004), (1008, 1540), (1544, 2076), (2080, 2612)],
  8: [(468, 764), (768, 1300), (1304, 1836), (1840, 2372)],
}
def save(im, name, size=(800, 1000), q=85):
    im = im.copy(); im.thumbnail(size, Image.LANCZOS)
    im.filter(ImageFilter.UnsharpMask(radius=1.1, percent=30, threshold=2)).save(OUT / f'{name}.webp', quality=q, method=6)
def tile(n, r, c, top=.1):
    (x0, x1), (y0, y1) = COLS[c], ROWS[n][r]
    t = top if y1 - y0 > 400 else .05
    return Image.open(SRC / f'{n:02d}.png').convert('RGB').crop((x0 + 2, round(y0 + (y1 - y0) * t), x1 - 2, y1))
TILES = {
  # nagels
  'french-blauw': (3, 0, 0), 'roze-handen': (3, 0, 2), 'pedi-roze': (3, 1, 1), 'roze-trui': (3, 2, 0), 'roze-geel': (3, 2, 2), 'pedi-bloem': (3, 3, 1),
  'roze-bloemen': (4, 0, 0), 'art-bloem': (4, 0, 2), 'art-stip': (4, 1, 1), 'geel': (4, 2, 0), 'roze-grijs': (4, 2, 2), 'art-horloge': (4, 3, 1),
  'art-hartjes-paars': (5, 0, 1), 'art-sterren': (5, 1, 0), 'french-hartjes': (5, 1, 2), 'french-wand': (5, 2, 1), 'french-zwart': (5, 3, 0), 'art-lijn': (5, 3, 2),
  'french-bruin': (6, 0, 1), 'french-bordeaux': (6, 1, 0), 'wit-flesjes': (6, 1, 2), 'roze-amandel': (6, 2, 1), 'roze-handen-2': (6, 3, 0), 'pedi-bloem-2': (6, 3, 2),
  'geel-vierkant': (7, 0, 0), 'roze-handschoen': (7, 0, 2), 'roze-wit': (7, 1, 1), 'roze-tattoo': (7, 2, 0), 'roze-ombre': (7, 2, 2),
  'french-amandel': (8, 0, 0), 'french-close': (8, 0, 2), 'wit-kaartje': (8, 1, 1), 'french-paneel': (8, 2, 0), 'french-oranje': (8, 2, 2),
  # sfeer
  'gordijn': (3, 0, 1), 'hortensia': (3, 1, 0), 'schaduw': (3, 1, 2), 'zand-bloem': (4, 1, 0), 'vaas': (4, 2, 1), 'rozen': (4, 3, 2),
  'tas': (5, 1, 1), 'kaars': (5, 0, 2), 'bank': (5, 2, 0), 'bogen': (6, 1, 1), 'linnen': (6, 2, 0), 'zeester': (7, 3, 0), 'bloem-wit': (7, 3, 2), 'zandlijnen': (8, 0, 1),
}
for name, (n, r, c) in TILES.items():
    save(tile(n, r, c), name)
# story: French met blauwe mouw (zonder de tekstballonnen)
save(Image.open(SRC / '11.png').convert('RGB').crop(tuple(round(v * S) for v in (150, 690, 920, 1420))), 'french-story', size=(1000, 1000))
# logo van de vev-pagina: zwarte letters op transparant
lg = Image.open(SRC / '12.png').convert('L').crop(tuple(round(v * S) for v in (362, 378, 540, 492)))
a = np.asarray(lg).astype(float)
alpha = np.clip((200 - a) / 120, 0, 1)
L = Image.new('LA', lg.size, (40, 0)); L.putalpha(Image.fromarray((alpha * 255).astype(np.uint8)))
L = L.crop(L.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
L.resize((L.width * 3, L.height * 3), Image.LANCZOS).save(OUT / 'logo.png', optimize=True)
print('ok', len(TILES) + 1)
