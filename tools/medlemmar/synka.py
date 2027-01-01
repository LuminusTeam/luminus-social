#!/usr/bin/env python3
"""Medlemsregistret: en fil per medarbetare i content/medlemmar/ är den enda källan.

Allt annat byggs härifrån:
  python3 tools/medlemmar/synka.py --sajt       skriv TEAM.people i public/index.html
  python3 tools/medlemmar/synka.py --kontroll   fel om sajten skiljer sig från källan
  python3 tools/medlemmar/synka.py --sql        skriv SQL som synkar profilreglerna,
                                                kalendrarna och just nu i Supabase
  python3 tools/medlemmar/synka.py --sql-andringar F   SQL för bara det som skiljer sig mot exporten F
  python3 tools/medlemmar/synka.py --jamfor F   jämför en export av profilreglerna (JSON {id: data})
  python3 tools/medlemmar/synka.py --komplett   lista fält som saknas per medarbetare

Beslut av Mattias 2027-01-01: en fil per medarbetare i repot är källan, och databasen
och sajten hämtar därifrån så att olika platser aldrig kan skilja sig.
"""
import json, re, sys, pathlib

ROT = pathlib.Path(__file__).resolve().parents[2]
KALLA = ROT / 'content' / 'medlemmar'
INDEX = ROT / 'public' / 'index.html'
INSPIRATION = ROT / 'public' / 'data' / 'inspiration-kallor.json'
FAVORITER = ROT / 'public' / 'data' / 'favoriter.json'
ARSKALENDER = ROT / 'public' / 'data' / 'arskalender.json'
EVENEMANG = ROT / 'content' / 'evenemang.json'
TEAM_RE = re.compile(r'(const TEAM = )(\{.*?\})(;\n)', re.S)

SAJT_ORDNING = ['photo', 'watercolor', 'sections', 'placeholder', 'profil', 'summary', 'special', 'eyebrow',
                'band', 'prov', 'provtext', 'nyanstalld']

# Fält som varje medarbetare ska ha (medlem = true). Mattias och Virelai är särskilda.
REGLER_KRAV = ['mandat', 'radgivare', 'skuggor', 'spegel', 'ordforande', 'rangordning',
               'arketyper_rang', 'i_rollen_gava', 'i_rollen_bevaka', 'regler', 'leva_i_rollen',
               'fakta_att_kanna_till', 'version']
SAJT_SEKTIONER = {
    'Bakgrund': ['Ursprung', 'Bor i', 'Utbildning'],
    'Tidigare jobb': [],
    'Achievements': [],
    'Livet utanför rollen': ['Intressen', 'Stil', 'Musik', 'Favoritmat', 'Favoritplatser', 'Språk'],
    'Familj och livsstil': ['Familj', 'Resor', 'Vardag', 'På Vreta', 'Ceremonier'],
    'Det personliga': ['Husdjur', 'Favoritfilmer och serier', 'Favoritförfattare och böcker', 'En hemlig talang',
                       'Det här visste du inte om mig', 'Favoritlek/favoritspel', 'Andra favoritlekar och spel',
                       'Musicerande', 'Commander'],
}


def las():
    filer = sorted(KALLA.glob('*.json'))
    alla = [json.loads(f.read_text(encoding='utf-8')) for f in filer]
    for o, f in zip(alla, filer):
        if o['id'] != f.stem:
            raise SystemExit(f'{f.name}: id {o["id"]} stämmer inte med filnamnet')
    return sorted(alla, key=lambda o: o['ordning'])


def sajtperson(o):
    s = o['sajt']
    p = {'id': o['id'], 'name': o['namn'], 'role': o['roll'], 'teams': o['team'],
         'character': o['karaktar'], 'element': o['element']}
    for k in SAJT_ORDNING + [k for k in s if k not in SAJT_ORDNING]:
        if k not in s:
            continue
        v = s[k]
        if k == 'profil' and v is not None:
            v = {'fordelning': o['fordelning'], **v}
        p[k] = v
    return p


def team_block(text):
    m = TEAM_RE.search(text)
    if not m:
        raise SystemExit('Hittar inte const TEAM i public/index.html')
    return m, json.loads(m.group(2))


def byggd_team(text):
    m, team = team_block(text)
    team['people'] = [sajtperson(o) for o in las() if o['sajt'] is not None]
    return m, team


def inspirationsfil():
    """Sajtens public/data/inspiration-kallor.json, byggd ur registret. Den första förebilden är huvudförebilden."""
    ut = []
    for o in las():
        if not o['medlem'] or not (o.get('inspiration') or {}).get('inspirationer'):
            continue
        i = o['inspiration']
        forsta = i['inspirationer'][0]
        ut.append({'id': o['id'], 'data': {
            'person': o['id'], 'namn': o['namn'], 'team': o['team'], 'karaktar': o['karaktar'], 'element': o['element'],
            'inspiration': {k: v for k, v in forsta.items() if k not in ('linkedin', 'exempel')}, 'exempel': forsta['exempel'],
            'rytm': i['rytm'], 'kalla': i['kalla'],
            'ai': 'Direction, Ideas, text and design by MS, editing and generation by AI', 'inspirationer': i['inspirationer']}})
    return json.dumps(ut, ensure_ascii=False)


def favoriterfil():
    """Smultronställen och årliga favoriter per medlem, plus evenemangslistan i content/evenemang.json."""
    e = json.loads(EVENEMANG.read_text(encoding='utf-8'))
    ut = {'ai': 'Direction, Ideas, text and design by MS, editing and generation by AI', 'not': e['not'],
          'evenemang': e['evenemang'],
          'personer': {o['id']: o['favoriter'] for o in las() if o['medlem'] and o.get('favoriter')}}
    return json.dumps(ut, ensure_ascii=False, indent=1) + '\n'


def arskalenderfil():
    """Årskalendern per medlem: [[typ, start, slut, ort, land, titel], …]."""
    return json.dumps({o['id']: o['arskalender'] for o in las() if o['medlem'] and o.get('arskalender')},
                      ensure_ascii=False, separators=(',', ':'))


def datafiler():
    return [(INSPIRATION, inspirationsfil(), 'Förebilderna'), (FAVORITER, favoriterfil(), 'Favoriterna'),
            (ARSKALENDER, arskalenderfil(), 'Årskalendern')]


def dumpa(team):
    return json.dumps(team, ensure_ascii=False, separators=(',', ':'))


HARLEDDA = ('bakgrund', 'spegel_i_teamet')


def spegel_i_teamet(o, alla):
    s = (o.get('regler') or {}).get('spegel')
    return sorted(x['namn'] for x in alla if x['id'] != o['id'] and s and x['karaktar'] == s
                  and set(x['team']) & set(o['team']))


def profilregel(o, alla=None):
    alla = alla if alla is not None else las()
    d = {k: v for k, v in (o['regler'] or {}).items() if k not in HARLEDDA}
    # Bakgrunden står på sajten (Om-fliken) och läses därifrån; databasen får ingen kopia.
    d['spegel_i_teamet'] = spegel_i_teamet(o, alla)
    d.update(namn=o['namn'], roll=o['roll'], team=o['team'], karaktar=o['karaktar'], element=o['element'],
             elementfordelning=o['fordelning'])
    if o.get('epost'):
        d['epost'] = o['epost']
    return d


# Bokstäver som NFKD inte delar upp. Samma tabell finns i tests/medlemsregister.test.cjs.
BOKSTAVSBYTE = {'ø': 'o', 'Ø': 'O', 'æ': 'ae', 'Æ': 'AE', 'ł': 'l', 'Ł': 'L', 'ß': 'ss', 'đ': 'd', 'Đ': 'D', 'þ': 'th', 'Þ': 'Th', 'ð': 'd', 'Ð': 'D', 'ı': 'i', 'œ': 'oe', 'Œ': 'OE'}


def epostadress(namn):
    """fornamn.efternamn@vretacollective.com: gemener, utan diakritiska tecken, bindestreck blir punkt."""
    import unicodedata
    for a, b in BOKSTAVSBYTE.items():
        namn = namn.replace(a, b)
    s = ''.join(c for c in unicodedata.normalize('NFKD', namn) if not unicodedata.combining(c)).lower()
    return re.sub(r'[^a-z0-9]+', '.', s).strip('.') + '@vretacollective.com'


def sql():
    rader = []
    alla = las()
    for o in alla:
        if not o['medlem']:
            continue
        data = json.dumps(profilregel(o, alla), ensure_ascii=False).replace("'", "''")
        i = o['id'].replace("'", "''")
        rader.append(f"('{i}','{data}'::jsonb)")
    v = ',\n'.join(rader)
    mall = _MALL
    if re.search(r'\b(delete|drop|truncate)\b', mall, re.I):
        raise SystemExit('SQL-mallen innehåller en radering. Avbryter.')
    return mall.replace('{VALUES}', v)


_MALL = (
        "-- Genererat av tools/medlemmar/synka.py --sql. Källa: content/medlemmar/.\n"
        "with kalla(id, data) as (values\n{VALUES})\n"
        ", p as (insert into public.docs (collection, id, data, owner)\n"
        "  select 'profilregler', id, data, null from kalla\n"
        "  on conflict (collection, id) do update set data = excluded.data\n"
        "  where public.docs.data is distinct from excluded.data returning id)\n"
        ", k as (insert into public.docs (collection, id, data, owner)\n"
        "  select 'calendars', id, jsonb_build_object('handelser', '[]'::jsonb, 'kalla', 'Skapad av medlemsregistret'), null from kalla\n"
        "  on conflict (collection, id) do nothing returning id)\n"
        ", j as (insert into public.docs (collection, id, data, owner)\n"
        "  select 'just_nu', id, jsonb_build_object('kalla', 'Skapad av medlemsregistret'), null from kalla\n"
        "  on conflict (collection, id) do nothing returning id)\n"
        "select (select count(*) from p) profilregler_andrade, (select count(*) from k) kalendrar_nya,\n"
        "  (select count(*) from j) just_nu_nya,\n"
        "  (select json_agg(id) from public.docs d where d.collection = 'profilregler'\n"
        "     and d.id not in (select id from kalla)) profilregler_utanfor_kallan;\n"
    )


def _q(s):
    return "'" + str(s).replace("'", "''") + "'"


def sql_andringar(fil, db=None):
    """SQL som bara rör det som skiljer sig mot en export av profilreglerna ({id: data}).
    Ändrade fält skrivs, fält som inte finns i källan tas bort ur posten. Saknade poster läggs in,
    och en ny medarbetare får också kalender och just nu. Ingen rad raderas."""
    if db is None:
        db = json.loads(pathlib.Path(fil).read_text(encoding='utf-8'))
    alla = las()
    rader = []
    for o in alla:
        if not o['medlem']:
            continue
        ny, gammal, i = profilregel(o, alla), db.get(o['id']), _q(o['id'])
        if gammal is None:
            data = _q(json.dumps(ny, ensure_ascii=False))
            rader.append(f"insert into public.docs (collection, id, data, owner) values ('profilregler', {i}, {data}::jsonb, null) on conflict (collection, id) do nothing;")
            rader.append(f"insert into public.docs (collection, id, data, owner) values ('calendars', {i}, jsonb_build_object('handelser', '[]'::jsonb, 'kalla', 'Skapad av medlemsregistret'), null) on conflict (collection, id) do nothing;")
            rader.append(f"insert into public.docs (collection, id, data, owner) values ('just_nu', {i}, jsonb_build_object('kalla', 'Skapad av medlemsregistret'), null) on conflict (collection, id) do nothing;")
            continue
        andrat = {k: v for k, v in ny.items() if k not in gammal or gammal[k] != v}
        bort = [k for k in gammal if k not in ny]
        if not andrat and not bort:
            continue
        p = _q(json.dumps(andrat, ensure_ascii=False))
        uttr = f"(data - array[{', '.join(_q(k) for k in bort)}]::text[])" if bort else 'data'
        rader.append(f"update public.docs set data = {uttr} || {p}::jsonb where collection = 'profilregler' and id = {i};")
    for r in rader:
        mall = re.sub(r"'(?:[^']|'')*'", "''", r)
        if re.search(r'\b(delete|drop|truncate)\b', mall, re.I):
            raise SystemExit('SQL:en innehåller en radering. Avbryter.')
    return '\n'.join(rader) + ('\n' if rader else '-- Inget att synka\n')


def jamfor(fil):
    db = json.loads(pathlib.Path(fil).read_text(encoding='utf-8'))
    alla = las()
    kalla = {o['id']: profilregel(o, alla) for o in alla if o['medlem']}
    fel = [f'saknas i databasen: {i}' for i in sorted(set(kalla) - set(db))]
    fel += [f'finns bara i databasen: {i}' for i in sorted(set(db) - set(kalla))]
    fel += [f'skiljer sig: {i}' for i in sorted(set(kalla) & set(db)) if kalla[i] != db[i]]
    return fel


def komplett():
    brist = {}
    for o in las():
        if not o['medlem']:
            continue
        b = []
        for k in ('namn', 'roll', 'team', 'karaktar', 'element', 'fordelning'):
            if not o.get(k):
                b.append(k)
        if o.get('fordelning') and sum(o['fordelning'].values()) != 100:
            b.append('fordelning (summa %d)' % sum(o['fordelning'].values()))
        if len((o.get('inspiration') or {}).get('inspirationer') or []) < 3:
            b.append('inspiration (färre än tre förebilder)')
        fav = o.get('favoriter') or {}
        b += [f'favoriter.{k}' for k in ('smultron', 'evenemang') if len(fav.get(k) or []) != 3]
        if len(o.get('arskalender') or []) < 12:
            b.append('arskalender')
        r = o.get('regler') or {}
        b += [f'regler.{k}' for k in REGLER_KRAV if not r.get(k)]
        s = o.get('sajt')
        if not s:
            b.append('sajt')
        else:
            if not s.get('photo'):
                b.append('sajt.photo')
            sek = {x['title']: x['items'] for x in s.get('sections') or []}
            for titel, etiketter in SAJT_SEKTIONER.items():
                if not sek.get(titel):
                    b.append(f'sajt.{titel}')
                    continue
                har = {i.get('label') for i in sek[titel] if (i.get('text') or '').strip()}
                b += [f'sajt.{titel}.{e}' for e in etiketter if e not in har]
            if not (s.get('profil') or {}).get('nasta'):
                b.append('sajt.profil.nasta')
        if b:
            brist[o['id']] = b
    return brist


def main(a):
    if not a:
        print(__doc__)
        return 0
    if a[0] == '--sajt':
        text = INDEX.read_text(encoding='utf-8')
        m, team = byggd_team(text)
        INDEX.write_text(text[:m.start(2)] + dumpa(team) + text[m.end(2):], encoding='utf-8')
        for fil, innehall, _ in datafiler():
            fil.write_text(innehall, encoding='utf-8')
        print('Sajten uppdaterad:', len(team['people']), 'personer')
    elif a[0] == '--kontroll':
        text = INDEX.read_text(encoding='utf-8')
        m, team = byggd_team(text)
        if m.group(2) != dumpa(team):
            print('Sajtens TEAM skiljer sig från content/medlemmar. Kör: python3 tools/medlemmar/synka.py --sajt')
            return 1
        for fil, innehall, namn in datafiler():
            if fil.read_text(encoding='utf-8') != innehall:
                print(namn + ' på sajten skiljer sig från content/medlemmar. Kör: python3 tools/medlemmar/synka.py --sajt')
                return 1
        alla = las()
        fel = [o['id'] for o in alla if o['medlem'] and o.get('epost') != epostadress(o['namn'])]
        fel += [o['id'] for o in alla if not o['medlem'] and o.get('epost')]
        ep = [o['epost'] for o in alla if o.get('epost')]
        if fel or len(set(ep)) != len(ep):
            print('Mejladresserna följer inte regeln eller finns två gånger: ' + ', '.join(fel))
            return 1
        print('Sajten stämmer med medlemsregistret')
    elif a[0] == '--sql':
        sys.stdout.write(sql())
    elif a[0] == '--sql-andringar':
        sys.stdout.write(sql_andringar(a[1]))
    elif a[0] == '--jamfor':
        fel = jamfor(a[1])
        print('\n'.join(fel) or 'Databasen stämmer med medlemsregistret')
        return 1 if fel else 0
    elif a[0] == '--komplett':
        b = komplett()
        for i, x in b.items():
            print(i, ':', ', '.join(x))
        print(len(b), 'medarbetare har luckor')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
