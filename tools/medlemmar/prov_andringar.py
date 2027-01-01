#!/usr/bin/env python3
"""Prov för synka.py --sql-andringar. Körs av tests/medlemsregister-synk.test.cjs.
Direction, Ideas, text and design by MS, editing and generation by AI"""
import json, re, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import synka

alla = synka.las()
kalla = {o['id']: synka.profilregel(o, alla) for o in alla if o['medlem']}
fel = []
# 1. En export som redan stämmer ger inget att synka.
if synka.sql_andringar(None, db=json.loads(json.dumps(kalla))).strip() != '-- Inget att synka':
    fel.append('en export som stämmer gav SQL')
# 2. Bara nycklar som saknas i källan tas bort, och ändrade fält skrivs.
db = json.loads(json.dumps(kalla)); i = sorted(db)[0]
db[i]['bakgrund'] = 'gammal'; db[i]['roll'] = 'fel roll'
s = synka.sql_andringar(None, db=db)
if s.count('update ') != 1 or "array['bakgrund']" not in s or '"roll"' not in s or '"namn"' in s:
    fel.append('ändringen skrev fel fält eller tog bort för mycket')
# 3. Saknad medlem läggs in med kalender och just nu.
db = json.loads(json.dumps(kalla)); del db[i]
s = synka.sql_andringar(None, db=db)
if not all(f"'{c}', '{i}'" in s for c in ('profilregler', 'calendars', 'just_nu')):
    fel.append('ny medlem fick inte profilregel, kalender och just nu')
# 4. Citattecken i id och fält hanteras, och ingen radering finns.
orig = synka.las
synka.las = lambda: [dict(alla[0], id="o'brien", medlem=True, regler=dict(alla[0]['regler'] or {}, version="1'0"))]
s = synka.sql_andringar(None, db={})
synka.las = orig
if "'o''brien'" not in s or "1''0" not in s:
    fel.append('citattecken citeras inte')
if re.search(r'\b(delete|drop|truncate)\b', re.sub(r"'(?:[^']|'')*'", "''", synka.sql_andringar(None, db={})), re.I):
    fel.append('SQL:en innehåller en radering')
print('\n'.join(fel) or 'OK')
sys.exit(1 if fel else 0)
