#!/usr/bin/env python3
"""Mejlsidfot för varje medlem i Vreta Collectives designstil (3.0, "Sju färger").

Mattias 2027-01-01: "Skapa en sidfot för varje medlem på Vretacollective i Vreta Collective
designstil, med medlemmens foto och kontaktinformation."

Källa: content/medlemmar/<id>.json (registret). Skriver public/sidfot/<id>.html (en sidfot per
medlem, klar att klistra in i ett mejl) och public/sidfot/index.html (översikt).
Mejlkod: tabeller och inbäddade stilar, typsnitt med reserv, bilder med absolut adress.

  python3 tools/medlemmar/sidfot.py            skriv alla sidfötter
  python3 tools/medlemmar/sidfot.py --kontroll fel om en sidfot skiljer sig från registret

AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI
"""
import html, json, pathlib, sys

ROT = pathlib.Path(__file__).resolve().parents[2]
KALLA = ROT / 'content' / 'medlemmar'
UT = ROT / 'public' / 'sidfot'
SAJT = 'https://vretacollective.com'
AI_RAD = 'Direction, Ideas, text and design by MS, editing and generation by AI'

# Teamfärger från public/css/vaven.css (emaljinspirerade, egna tolkningar).
FARG = {
    'Etern': '#7B2340', 'Källan': '#1E5A78', 'Myceliet': '#E4572E', 'Blomman': '#F1C9C3',
    'Lunden': '#2E4B3C', 'Barken': '#8E9C7E', 'Pollen': '#E8B54A', 'Myllan': '#2F5D3A', 'Frukten': '#9A4A32',
}
# Accentfärger för text på mörk botten (--a-<team> i vaven.css, mörkt läge).
ACC = {
    'Etern': '#D97B98', 'Källan': '#5BAED3', 'Myceliet': '#E4572E', 'Blomman': '#F1C9C3',
    'Lunden': '#7DB592', 'Barken': '#A9B79A', 'Pollen': '#E8B54A', 'Myllan': '#7FB58A', 'Frukten': '#E0906F',
}
BG, INK, MUTE, RULE, GULD = '#141210', '#F7EDE6', '#BDB5AA', '#3A342D', '#E8B54A'
FONT = "Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif"


def e(s):
    return html.escape(str(s), quote=True)


def initialer(namn):
    delar = [d for d in namn.replace('-', ' ').split() if d]
    return (delar[0][0] + (delar[-1][0] if len(delar) > 1 else '')).upper()


BILD = ROT / 'public' / 'img' / 'sidfot'
KONTROLL = False
MORK = {'Etern', 'Källan', 'Lunden', 'Myllan', 'Frukten'}  # teamfärger som kräver ljus text


def fyrkant(o):
    """Kvadratisk bild (168×168, visas i 84×84) så att mejlprogram utan object-fit inte trycker ihop ansiktet.
    Beskärs med tyngd mot övre delen, där ansiktet sitter i porträtten."""
    foto = (o.get('sajt') or {}).get('photo')
    if not foto:
        return None
    ut = BILD / f"{o['id']}.jpg"
    kalla = ROT / 'public' / foto.lstrip('/')
    if not ut.exists() and not KONTROLL:
        from PIL import Image
        im = Image.open(kalla).convert('RGB')
        w, h = im.size
        sida = min(w, h)
        x = (w - sida) // 2
        y = max(0, min(h - sida, int((h - sida) * 0.25)))
        im = im.crop((x, y, x + sida, y + sida)).resize((168, 168), Image.LANCZOS)
        BILD.mkdir(parents=True, exist_ok=True)
        im.save(ut, 'JPEG', quality=82, optimize=True, progressive=True)
    return f"/img/sidfot/{o['id']}.jpg"


def sidfot(o):
    team = o['team'][0] if o['team'] else ''
    farg = FARG.get(team, GULD)
    foto = fyrkant(o)
    sida = f"{SAJT}/medlem/{o['id']}/"
    if foto:
        bild = (f'<img src="{SAJT}{e(foto)}" width="84" height="84" alt="Porträtt av {e(o["namn"])}, AI-karaktär" '
                f'style="display:block;width:84px;height:84px;border-radius:12px;border:3px solid {farg}">')
    else:
        bild = (f'<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>'
                f'<td width="84" height="84" bgcolor="{farg}" align="center" valign="middle" style="width:84px;height:84px;border-radius:12px;'
                f'background:{farg};color:{INK if team in MORK else BG};font-family:{FONT};font-size:28px;font-weight:800;letter-spacing:1px">'
                f'{e(initialer(o["namn"]))}</td></tr></table>')
    lag = ' · '.join('Team ' + e(t) for t in o['team'])
    return f'''<!-- Sidfot för {e(o["namn"])} · Vreta Collective · {AI_RAD} -->
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="560" bgcolor="{BG}" style="width:560px;max-width:100%;background:{BG};border-radius:14px;border-collapse:separate">
 <tr><td colspan="2" height="6" bgcolor="{farg}" style="height:6px;line-height:6px;font-size:0;background:{farg};border-radius:14px 14px 0 0">&nbsp;</td></tr>
 <tr>
  <td width="108" valign="top" style="padding:18px 0 18px 20px">{bild}</td>
  <td valign="top" style="padding:18px 20px 18px 16px;font-family:{FONT};color:{INK}">
   <div style="font-size:18px;line-height:22px;font-weight:800;color:{INK}">{e(o["namn"])}</div>
   <div style="font-size:13px;line-height:18px;color:{MUTE};padding-top:2px">{e(o["roll"])}</div>
   <div style="font-size:11px;line-height:16px;letter-spacing:1.2px;text-transform:uppercase;font-weight:700;color:{ACC.get(team, GULD)};padding-top:8px">{lag}</div>
   <div style="font-size:13px;line-height:20px;padding-top:8px">
    <a href="mailto:{e(o["epost"])}" style="color:{INK};text-decoration:none;overflow-wrap:anywhere">{e(o["epost"]).replace("@", "<wbr>@")}</a><br>
    <a href="{e(sida)}" style="color:{GULD};text-decoration:none">Min sida på vretacollective.com</a>
   </div>
  </td>
 </tr>
 <tr><td colspan="2" style="padding:10px 20px 14px 20px;border-top:1px solid {RULE};font-family:{FONT};font-size:11px;line-height:16px;color:{MUTE}">
  <span style="font-weight:800;letter-spacing:2px;color:{INK}">VRETA COLLECTIVE</span> &nbsp;·&nbsp; Vreta, Uppsala &nbsp;·&nbsp;
  {e(o["namn"])} är en AI-skapad karaktär.<br>{AI_RAD}
 </td></tr>
</table>
'''


def sida(titel, kropp):
    return f'''<!DOCTYPE html>
<html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><meta name="color-scheme" content="light only"><title>{e(titel)} · Vreta Collective</title></head>
<body style="margin:0;padding:24px;background:#F4EEE3;font-family:{FONT};color:#1E1B2E">
{kropp}
</body></html>
'''


def bygg():
    alla = sorted((json.loads(f.read_text(encoding='utf-8')) for f in KALLA.glob('*.json')), key=lambda o: o['ordning'])
    med = [o for o in alla if o.get('medlem') and o.get('epost')]
    filer = {}
    for o in med:
        filer[f"{o['id']}.html"] = sida(f"Mejlsidfot – {o['namn']}",
                                        f'<p style="font-size:13px">Mejlsidfot för {e(o["namn"])}. Markera rutan, kopiera och klistra in i mejlet.</p>\n' + sidfot(o))
    rader = '\n'.join(f'<div style="margin:0 0 22px">{sidfot(o)}</div>' for o in med)
    filer['index.html'] = sida('Mejlsidfötter', f'<h1 style="font-size:22px">Mejlsidfötter för Vreta Collectives {len(med)} medlemmar</h1>\n'
                               f'<p style="font-size:13px">Alla medlemmar är AI-skapade karaktärer. {AI_RAD}</p>\n' + rader)
    return filer


def main(a):
    if a[:1] == ['--kontroll']:
        global KONTROLL
        KONTROLL = True
        filer = bygg()
        from PIL import Image
        for o in sorted(KALLA.glob('*.json')):
            d = json.loads(o.read_text(encoding='utf-8'))
            if d.get('medlem') and (d.get('sajt') or {}).get('photo'):
                b = BILD / f"{d['id']}.jpg"
                if not b.exists() or Image.open(b).size != (168, 168):
                    print(f"{d['id']}: sidfotsbilden saknas eller är inte 168×168. Kör: python3 tools/medlemmar/sidfot.py")
                    return 1
        fel = [n for n, t in filer.items() if not (UT / n).exists() or (UT / n).read_text(encoding='utf-8') != t]
        if fel:
            print('Sidfötterna skiljer sig från registret: ' + ', '.join(fel[:10]) + '. Kör: python3 tools/medlemmar/sidfot.py')
            return 1
        print(f'Sidfötterna stämmer med registret ({len(filer) - 1} st)')
        return 0
    filer = bygg()
    UT.mkdir(parents=True, exist_ok=True)
    for n, t in filer.items():
        (UT / n).write_text(t, encoding='utf-8')
    print(f'Skrev {len(filer) - 1} sidfötter och en översikt i public/sidfot/')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
