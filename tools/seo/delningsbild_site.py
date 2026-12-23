"""Delningsbilden för vretacollective.com på svenska och engelska (2026-12-23).

Mattias 2026-12-23: "Korrigera så engelsk text visas på sociala medier". Den svenska bilden har
"AI-skapad bild" inbränt, så den engelska startsidan får en egen bild med "AI-created image".
Båda görs här av samma AI-skapade gruppbild, så de ser likadana ut utom etiketten.

Kör: python3 tools/seo/delningsbild_site.py   (skriver bara bilder som saknas; --om skriver om båda)
AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROT = Path(__file__).resolve().parents[2]
KALLA = ROT / 'public/img/dd667cfdd11421e2ab25b17a8785403e.jpg'   # karaktärerna kring elden vid tipin
UT = {'sv': ROT / 'public/img/dela/vretacollective.jpg', 'en': ROT / 'public/img/dela/en/vretacollective.jpg'}
AI = 'Direction, Ideas, text and design by MS, editing and generation by AI'
ETIKETT = {'sv': 'AI-skapad bild · ' + AI, 'en': 'AI-created image · ' + AI}
TYPSNITT = '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf'


def bild(sprak):
    src = Image.open(KALLA).convert('RGB')
    w = src.width
    h = round(w * 630 / 1200)
    im = src.crop((0, 98, w, 98 + h)).resize((1200, 630), Image.LANCZOS).convert('RGBA')
    f = ImageFont.truetype(TYPSNITT, 22)
    text = ETIKETT[sprak]
    tb = f.getbbox(text)
    lager = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lager)
    x0, y0 = 12, 569
    d.rounded_rectangle((x0, y0, x0 + tb[2] + 24, y0 + 45), radius=7, fill=(15, 12, 25, 200))
    d.text((x0 + 12, y0 + 9), text, font=f, fill=(240, 234, 228, 255))
    return Image.alpha_composite(im, lager).convert('RGB')


def main():
    om = '--om' in sys.argv
    for sprak, ut in UT.items():
        if ut.exists() and not om:
            continue
        ut.parent.mkdir(parents=True, exist_ok=True)
        bild(sprak).save(ut, quality=85)
        print('skrev', ut.relative_to(ROT))


if __name__ == '__main__':
    main()
