# Vignettes 1280x720 des chaînes françaises : logo TMDB centré sur un dégradé (public/tuiles/).  python outils/tuiles.py
import io, os, urllib.request
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1280, 720
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'tuiles')
POLICE = r'C:\Windows\Fonts\ARLRDBD.TTF'  # seulement pour Okoo (pas de logo chez TMDB)
# nom, logo TMDB ou texte, couleurs du dégradé, logo passé en blanc
TUILES = [
    ('gulli', '/4b8ZM73YKqFCJLbQB70Pyw5wQCK.png', (20, 78, 44), (63, 160, 84), False),
    ('tf1', '/fqsd09CrijoGu6qfoNIdgUQmVGO.png', (16, 26, 74), (46, 72, 170), False),
    ('m6', '/xLDnk6qWUVkTQuRUlSpYK7trpT3.png', (40, 44, 56), (96, 104, 124), False),
    ('okoo', None, (190, 62, 24), (247, 148, 40), False),
]

def degrade(a, b):
    g = Image.new('RGB', (W // 8, H // 8))
    g.putdata([tuple(round(a[c] + (b[c] - a[c]) * (x / (W // 8) + y / (H // 8)) / 2) for c in range(3)) for y in range(H // 8) for x in range(W // 8)])
    return g.resize((W, H), Image.BICUBIC)

for nom, logo, a, b, blanc in TUILES:
    fond = degrade(a, b).convert('RGBA')
    if logo:
        im = Image.open(io.BytesIO(urllib.request.urlopen(f'https://image.tmdb.org/t/p/original{logo}').read())).convert('RGBA')
        im = im.crop(im.getbbox())
        print(nom, im.size)
        k = min(560 / im.width, 330 / im.height)
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        if blanc:
            im = Image.merge('RGBA', [*Image.new('RGB', im.size, 'white').split(), im.getchannel('A')])
    else:
        im = Image.new('RGBA', (760, 360), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        d.text((380, 130), 'okoo', font=ImageFont.truetype(POLICE, 240), fill='white', anchor='mm')
        d.text((380, 315), 'France TV', font=ImageFont.truetype(POLICE, 58), fill='white', anchor='mm')
    x, y = (W - im.width) // 2, (H - im.height) // 2
    ombre = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ombre.paste((0, 0, 0, 110), (x, y + 10), im.getchannel('A'))
    fond = Image.alpha_composite(fond, ombre.filter(ImageFilter.GaussianBlur(14)))
    fond.alpha_composite(im, (x, y))
    fond.convert('RGB').save(os.path.join(OUT, f'tuile-{nom}.jpg'), quality=88)
