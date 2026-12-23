#!/usr/bin/env python3
"""Rättar karaktärsnamnen på sajten enligt B-092 (karaktärsdata v1.1, luminus-platform/content/karaktarer).
Mattias 2026-12-23: "Rätta karaktärsnamnen".

Svenska:  Kejsaren → Härskaren, Kejsarinnan → Värden, Modern → Omsorgsgivaren, Prinsessan → Uppskattaren,
          Prinsen → Charmören, Vetenskapsmannen → Forskaren, Narren → Gycklaren, Generalen → Befälhavaren.
Engelska: The Ruler, The Host, The Caregiver, The Appreciator, The Charmer, The Researcher, The Jester, The Commander,
          och de oförändrade karaktärernas namn från 202502: The Artisan, The Uniter, The Wise, The Trustee.

Rör inte sångtexterna (LYR): de är inspelade och sjungs så. Rör inte kortnamn som "Flubs, the Fool" (gemener).
Kör från repots rot: python3 tools/karaktarsnamn/ratta.py   (går att köra om)
AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI
"""
import json
import re
from pathlib import Path

ROT = Path(__file__).resolve().parents[2]
PUB = ROT / 'public'
SV = {'Kejsarinnan': 'Värden', 'Kejsaren': 'Härskaren', 'Modern': 'Omsorgsgivaren', 'Prinsessan': 'Uppskattaren',
      'Prinsen': 'Charmören', 'Vetenskapsmannen': 'Forskaren', 'Narren': 'Gycklaren', 'Generalen': 'Befälhavaren'}
EN = {'The Emperor': 'The Ruler', 'The Empress': 'The Host', 'The Mother': 'The Caregiver', 'The Princess': 'The Appreciator',
      'The Prince': 'The Charmer', 'The Scientist': 'The Researcher', 'The Fool': 'The Jester', 'The General': 'The Commander',
      'The Collaborator': 'The Uniter', 'The Craftsman': 'The Artisan', 'The Craftsperson': 'The Artisan', 'The Sage': 'The Wise', 'The Steward': 'The Trustee'}
RX_SV = re.compile(r'(?<![\w-])(' + '|'.join(sorted(SV, key=len, reverse=True)) + r')(?![\w-])')
RX_EN = re.compile(r'(?<![\w-])(' + '|'.join(sorted(EN, key=len, reverse=True)) + r')(?![\w-])')
sv = lambda t: RX_SV.sub(lambda m: SV[m.group(1)], t)
en = lambda t: RX_EN.sub(lambda m: EN[m.group(1)], t)


def skriv(p, ny):
    gammal = p.read_text()
    if ny != gammal:
        p.write_text(ny)
        print('rättad:', p.relative_to(ROT))


def main():
    # vretacollective.com: teamets profiler (TEAM) och inspirationskällorna
    skriv(PUB / 'index.html', sv((PUB / 'index.html').read_text()))
    skriv(PUB / 'data/inspiration-kallor.json', sv((PUB / 'data/inspiration-kallor.json').read_text()))

    # engelska ordlistan: nycklarna är svensk text, värdena engelsk
    p = PUB / 'data/en/data.json'
    d = json.loads(p.read_text())
    ny = {}
    for k, v in d.items():
        ny[sv(k)] = en(v) if isinstance(v, str) else v
    for gammal, nytt in SV.items():
        ny.pop(gammal, None)
    ny.update({'Härskaren': 'The Ruler', 'Värden': 'The Host', 'Omsorgsgivaren': 'The Caregiver', 'Uppskattaren': 'The Appreciator',
               'Charmören': 'The Charmer', 'Forskaren': 'The Researcher', 'Gycklaren': 'The Jester', 'Befälhavaren': 'The Commander',
               'Samverkaren': 'The Uniter', 'Hantverkaren': 'The Artisan', 'Den Vise': 'The Wise', 'Förvaltaren': 'The Trustee'})
    for k in ('Samverkaren', 'Hantverkaren', 'Den Vise', 'Förvaltaren'):
        if k in d and not d[k].startswith('The '):
            ny[k] = d[k]  # rör inte en översättning som inte är ett karaktärsnamn
    skriv(p, json.dumps(ny, ensure_ascii=False, indent=0))

    # Vreta Sound System: bara musikernas rader (P), inte sångtexterna
    for f, fn in ((PUB / 'vreta-sound-system/index.html', sv), (PUB / 'vreta-sound-system/en/index.html', en)):
        t = f.read_text()
        a = t.index('\nconst P = [')
        b = t.index('\n];', a)
        skriv(f, t[:a] + fn(t[a:b]) + t[b:])


if __name__ == '__main__':
    main()
