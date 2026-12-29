#!/usr/bin/env python3
"""Bygger public/data/hiven.json, underlaget till sidan /hiven.

    python3 tools/hiven/bygg.py

Källor: Hivens nod, kanaler och holonprinciper i public/relationskarta.html, medarbetare och team i
public/data/team-symboler.json och teamens färger i public/js/symboler.js. Kör om när ett team eller en
medarbetare tillkommer. Skriptet hittar inte på något: saknas en uppgift i källan blir fältet tomt.
Direction, Ideas, text and design by MS, editing and generation by AI
"""
import json, pathlib, re

ROT = pathlib.Path(__file__).resolve().parents[2]
PUB = ROT / 'public'
AI = 'Direction, Ideas, text and design by MS, editing and generation by AI'
# Teamens roller i kedjan, enligt teamstrukturen (Processer v1). Myllan och Frukten har ingen rad där.
KEDJA = [('Etern', 'styr'), ('Källan', 'mäter'), ('Myceliet', 'bygger'), ('Blomman', 'formger'),
         ('Lunden', 'övar'), ('Barken', 'granskar'), ('Pollen', 'möter användarna')]


def main():
    s = (PUB / 'relationskarta.html').read_text()
    i = s.index('data={"alerts"') + 5
    karta, _ = json.JSONDecoder().raw_decode(s[i:])
    hive = next(n for n in karta['nodes'] if n['kind'] == 'hive')
    stab = next((n for n in karta['nodes'] if n['kind'] == 'stab'), None)
    kant = karta['edges']
    samordnare = {e['a']: e['detail'] for e in kant if e['type'] == 'Teamkanal' and e['b'] == 'hive'}
    huvud = next((e['a'] for e in kant if e['type'] == 'Huvudansvar' and e['b'] == 'hive'), '')
    direkt = next((e['detail'] for e in kant if e['type'] == 'Direktkanal' and e['b'] == 'hive'), '')
    sym = json.loads((PUB / 'data/team-symboler.json').read_text())
    js = (PUB / 'js/symboler.js').read_text()
    farg = dict(re.findall(r'"([^"]+)":\s*\{farg: "(#[0-9A-Fa-f]{6})"', js))
    ord_ = dict(re.findall(r'"([^"]+)":\s*\{farg: "#[0-9A-Fa-f]{6}", motiv: "[^"]*",\s*ord: "([^"]*)"', js))
    ordning = json.loads(re.search(r'var ORDNING = (\[[^\]]*\])', js).group(1))
    sidor = set(json.loads((PUB / 'sidor.json').read_text())['sidor'])
    personer = [{'id': p['id'], 'namn': p['name'], 'roll': p.get('role', ''), 'team': (p.get('teams') or [''])[0], 'teams': p.get('teams') or [],
                 'element': p.get('element') or '', 'sida': '/medlem/' + p['id'] in sidor} for p in sym['personer']]
    # De som bara ingår i Säkerhetsstaben finns i relationskartan men inte bland symbolerna.
    stabfolk = [e['a'] for e in kant if stab and e['type'] == 'Ingår i' and e['b'] == stab['id']]
    kanda = {p['namn'] for p in personer}
    for n in karta['nodes']:
        if n['kind'] == 'medlem' and n['label'] in stabfolk and n['label'] not in kanda:
            pid = n.get('page', '').split('#p-')[-1]
            personer.append({'id': pid, 'namn': n['label'], 'roll': n.get('role', ''), 'team': stab['label'], 'teams': [],
                             'element': '', 'sida': '/medlem/' + pid in sidor})
    kanaler = sum(1 for e in kant if e['type'] == 'Direktkanal' and e['b'] == 'hive')
    team = [{'namn': t, 'farg': farg[t], 'ord': ord_.get(t, ''), 'samordnare': samordnare.get(t, ''),
             'antal': sum(1 for p in personer if t in p['teams'])} for t in ordning]
    ut = {
        'om': 'Underlag till /hiven, byggt av tools/hiven/bygg.py ur relationskartan och symbolerna.',
        'ai': AI,
        'hive': {'namn': hive['label'], 'lage': hive.get('role', ''), **{k: hive['values'].get(k, '') for k in ('purpose', 'vision', 'principles')}},
        'huvudansvar': huvud,
        'skydd': {'namn': stab['label'], 'roll': stab.get('role', ''), 'syfte': stab['values'].get('purpose', ''),
                  'medlemmar': stabfolk} if stab else None,
        'direktkanal': direkt,
        'direktkanaler': kanaler,
        'kedja': [{'team': t, 'gor': g} for t, g in KEDJA],
        'team': team,
        'principer': [{'id': p['id'], 'namn': p['name'], 'fraga': p['question']} for p in karta['principles']],
        'personer': personer,
    }
    (PUB / 'data/hiven.json').write_text(json.dumps(ut, ensure_ascii=False, separators=(',', ':')) + '\n')
    print(len(team), 'team,', len(personer), 'medarbetare,', len(ut['principer']), 'principer')


if __name__ == '__main__':
    main()
