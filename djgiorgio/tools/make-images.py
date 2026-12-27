# Snijdt foto's uit de Instagram-screenshots in bron/ naar assets/img/.
from PIL import Image, ImageDraw
import os
B = os.path.join(os.path.dirname(__file__), '..', 'bron')
O = os.path.join(os.path.dirname(__file__), '..', 'assets', 'img')
os.makedirs(O, exist_ok=True)
C = [(0, 399), (403, 802), (806, 1206)]
R = {'01': [(1236, 1768), (1772, 2304)], '02': [(462, 991), (995, 1527), (1531, 2063), (2067, 2599)],
     '03': [(499, 1031), (1035, 1567), (1571, 2103)], '04': [(462, 967), (971, 1503), (1507, 2039), (2043, 2574)],
     '05': [(462, 869), (873, 1405), (1409, 1941), (1945, 2477)], '06': [(462, 764), (768, 1300), (1306, 1836), (1840, 2372)]}
def tile(f, r, c, name, top=85, w=640):
    x0, x1 = C[c]; y0, y1 = R[f][r]
    im = Image.open(f'{B}/{f}.png').convert('RGB').crop((x0 + 4, y0 + top, x1 - 4, y1))
    im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f'{O}/{name}.webp', quality=80)
T = [('01',0,0,'wedding-fog'),('01',0,2,'crowd-laptop'),('01',1,0,'dj-blue'),
     ('02',0,0,'dance-man'),('02',0,1,'switzerland'),('02',0,2,'venue-blue'),('02',1,1,'glowsticks'),('02',1,2,'dj-party'),
     ('02',2,0,'ballroom'),('02',2,2,'dj-flowers'),('02',3,0,'dj-purple'),('02',3,1,'dancefloor'),('02',3,2,'dj-mic'),
     ('03',0,0,'dance-wood'),('03',0,1,'white-suit'),('03',0,2,'chandelier'),('03',1,0,'flower-ceiling'),('03',1,1,'hall-crowd'),
     ('03',1,2,'green-dance'),('03',2,0,'booth-lights'),('03',2,1,'sparks'),('03',2,2,'line-dance'),
     ('04',1,0,'crowd-gold'),('04',1,1,'crowd-laptop2'),('04',1,2,'circle-dance'),('04',2,0,'dj-booth'),('04',3,0,'party-women'),('04',3,1,'bride-drum'),
     ('05',3,1,'controller-glow'),
     ('06',1,2,'portrait-purple',0),('06',2,0,'portrait-head',0),('06',2,1,'portrait-point',0),('06',2,2,'portrait-white',0),('06',3,0,'white-cap',0),('06',3,1,'white-mix')]
for t in T: tile(*t)
# profielfoto als avatar/favicon
im = Image.open(f'{B}/01.png').convert('RGB'); cx, cy, r = 177, 496, 138
av = im.crop((cx - r, cy - r, cx + r, cy + r)).resize((360, 360), Image.LANCZOS)
m = Image.new('L', (1440, 1440), 0); ImageDraw.Draw(m).ellipse((0, 0, 1439, 1439), fill=255)
av.putalpha(m.resize((360, 360), Image.LANCZOS)); av.save(f'{O}/avatar.webp')
av.resize((180, 180), Image.LANCZOS).save(f'{O}/logo-180.png'); av.resize((64, 64), Image.LANCZOS).save(f'{O}/favicon.png')
print('ok')
