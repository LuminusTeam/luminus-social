#!/usr/bin/env python3
"""Landningssidor på vretacollective.com: en sida per medlem och per team, på svenska och engelska.

Mattias 2026-12-23: "Uppdatera nu Vreta Collective så varje medlems sida blir optimal för seo. Vidare, skapa
relevanta landningssidor på Vreta Collective – teamen etc". Platser och reportage kommer i nästa steg
(de bor i flödet i databasen, inte i repot).

Kör från repots rot:  python3 tools/sajt-sidor/bygg.py
- Läser TEAM ur public/index.html (samma data som profilerna i appen) och översätter med samma ordlistor
  som js/sprak.js (public/data/en/ui.json och data.json).
- Skriver public/{medlem,team}/…/index.html och public/en/{medlem,team}/…/index.html, public/sidor.json
  (förteckningen som tools/seo/bygg_seo.py lägger i sitemap.xml) och delningsbilder i public/img/dela/{medlem,team}/
  (engelska i public/img/dela/en/…). Befintliga delningsbilder görs inte om; --bilder gör om alla.
- Mattias Seger är en verklig person: aldrig märkt som AI-skapad karaktär, ingen plats visas.

AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI
"""
import html
import http.server
import json
import re
import socketserver
import sys
import threading
import unicodedata
from functools import partial
from pathlib import Path

ROT = Path(__file__).resolve().parents[2]
PUB = ROT / 'public'
SITE = 'https://vretacollective.com'
VSS = 'https://vretasound.com'
AI = 'Direction, Ideas, text and design by MS, editing and generation by AI'
MATTIAS = 'mattias-seger'
FIKTIV = 'https://www.wikidata.org/wiki/Q95074'   # fiktiv karaktär

# ---------------------------------------------------------------- data

def las_team():
    t = (PUB / 'index.html').read_text()
    return json.loads(re.search(r'^const TEAM = (\{.*\});\s*$', t, re.M).group(1))


UI = json.loads((PUB / 'data/en/ui.json').read_text())
DATA = json.loads((PUB / 'data/en/data.json').read_text())
FRASER = UI.get('fraser', {})


def js_till_py(rx):
    return re.sub(r'\(\?<([A-Za-z_]\w*)>', r'(?P<\1>', rx)


MONSTER = [(re.compile(js_till_py(a)), b) for a, b in UI.get('monster', [])]


def T(s):
    """Samma översättning som oversatt() i public/js/sprak.js."""
    if not isinstance(s, str):
        return s
    t = s.strip()
    if not t:
        return s
    e = FRASER.get(t) or DATA.get(t)
    if not e:
        for rx, mall in MONSTER:
            m = rx.search(t)
            if m:
                g = lambda n: (m.group(n) if n <= (rx.groups or 0) else '') or ''
                e = re.sub(r'\{(\d)\}', lambda x: T(g(int(x.group(1)))), mall)
                e = re.sub(r'\$(\d)', lambda x: g(int(x.group(1))), e)
                break
    return s.replace(t, e, 1) if e else s


HOPPA = {'id', 'photo', 'watercolor', 'name', 'url', 'href', 'slug', 'bild', 'foto', 'author', 'image'}


def oversatt(o):
    if isinstance(o, list):
        return [oversatt(x) for x in o]
    if isinstance(o, dict):
        return {k: (v if k in HOPPA else oversatt(v)) for k, v in o.items()}
    return T(o)


def e(s):
    return html.escape('' if s is None else str(s), quote=True)


def slug(n):
    n = unicodedata.normalize('NFKD', n.replace('&', ' '))
    n = ''.join(c for c in n if not unicodedata.combining(c)).lower()
    return re.sub(r'[^a-z0-9]+', '-', n).strip('-')


def vss_musiker():
    p = PUB / 'vreta-sound-system/sidor.json'
    return {v.split('/')[-1] for v in json.loads(p.read_text())['sidor'] if v.startswith('/musiker/')} if p.exists() else set()


# ---------------------------------------------------------------- text per språk

TXT = {
    'sv': dict(
        lang='sv', locale='sv_SE', hem='/', medlemmar='Medlemmarna', alla_team='Alla team', team='Team',
        hela='Se hela profilen i appen', ai_karaktar='AI-skapad karaktär', ai_portratt='AI-skapat porträtt',
        foto='foto', verklig='Mattias Seger är en verklig person och grundare av Vreta Collective. De andra i kollektivet är AI-skapade karaktärer.',
        kollegor='Kollegor i', ledare='Teamlead', admin='Administratör', ocksa='även', i_team='Medlemmar i Team',
        karaktar='Karaktär och element', spelar='Spelar i', pa_vss='på Vreta Sound System', musikersida='Musikersidan på vretasound.com',
        teamsida='Teamets sida', annat_sprak='In English', ai_bild='AI-skapad bild', om_ai='Så märker vi AI',
        sa_marker='/sa-marker-vi-ai', allt_ai='Kollektivet är AI-skapade karaktärer. Platsen och arbetet är verkliga.',
        hub_team_t='Teamen i Vreta Collective', hub_team_b='De nio teamen i Vreta Collective på Vreta i Uppland: vad varje team gör och vilka som är med. AI-skapade karaktärer.',
        hub_m_t='Medlemmarna i Vreta Collective', hub_m_b='Alla medlemmar i Vreta Collective, team för team: roller, karaktärer och porträtt. AI-skapade karaktärer, utom grundaren Mattias Seger.',
        ingress_hub_team='Nio team bär arbetet på Vreta, från ledningen i Etern till musikerna i Pollen. Välj ett team och möt dem som är med.',
        ingress_hub_m='Alla i kollektivet, team för team. Varje namn leder till en egen sida.',
        meny='Vreta Collective', flode='Flödet', fler='Fler i Vreta Collective',
    ),
    'en': dict(
        lang='en', locale='en_GB', hem='/en', medlemmar='The members', alla_team='All teams', team='Team',
        hela='See the full profile in the app', ai_karaktar='AI-created character', ai_portratt='AI-created portrait',
        foto='photo', verklig='Mattias Seger is a real person and the founder of Vreta Collective. Everyone else in the collective is an AI-created character.',
        kollegor='Colleagues in', ledare='Team lead', admin='Administrator', ocksa='also', i_team='Members of Team',
        karaktar='Character and element', spelar='Plays in', pa_vss='at Vreta Sound System', musikersida='The musician page on vretasound.com',
        teamsida="The team's page", annat_sprak='På svenska', ai_bild='AI-created image', om_ai='How we label AI',
        sa_marker='/sa-marker-vi-ai', allt_ai='The people are AI-created characters. The place and the work are real.',
        hub_team_t='The teams of Vreta Collective', hub_team_b='The nine teams of Vreta Collective at Vreta in Uppland, Sweden: what each team does and who is in it. AI-created characters.',
        hub_m_t='The members of Vreta Collective', hub_m_b='Every member of Vreta Collective, team by team: roles, characters and portraits. AI-created characters, except the founder Mattias Seger.',
        ingress_hub_team='Nine teams carry the work at Vreta, from the leadership in Etern to the musicians in Pollen. Choose a team and meet the people in it.',
        ingress_hub_m='Everyone in the collective, team by team. Each name leads to a page of its own.',
        meny='Vreta Collective', flode='The feed', fler='More in Vreta Collective',
    ),
}
ELEMENT_EN = {'Luft': 'Air', 'Eld': 'Fire', 'Jord': 'Earth', 'Vatten': 'Water'}
KARAKTAR_EN = {
    'Hantverkaren': 'The Artisan', 'Strategen': 'The Strategist', 'Krigaren': 'The Warrior', 'Analytikern': 'The Analyst',
    'Rebellen': 'The Rebel', 'Befälhavaren': 'The Commander', 'Äventyraren': 'The Adventurer', 'Värden': 'The Host',
    'Forskaren': 'The Researcher', 'Förvaltaren': 'The Trustee', 'Samverkaren': 'The Uniter', 'Gycklaren': 'The Jester',
    'Helaren': 'The Healer', 'Den Vise': 'The Wise', 'Uppskattaren': 'The Appreciator', 'Härskaren': 'The Ruler',
    'Charmören': 'The Charmer', 'Omsorgsgivaren': 'The Caregiver', 'Magikern': 'The Magician', 'Visionären': 'The Visionary',
}


def karaktar_text(sp, p):
    k, el = p.get('character'), p.get('element')
    if not k:
        return ''
    if sp == 'en':
        k = ' and '.join(KARAKTAR_EN.get(x.strip(), x.strip()) for x in k.split(' och '))
        el = ELEMENT_EN.get(el, el)
    return k + (f' · {el}' if el else '')


def gemen(roll):
    """Rollen mitt i en mening: liten första bokstav, utom i egennamn och förkortningar (AI, Team Källan)."""
    if len(roll) > 1 and roll[0].isupper() and roll[1].islower() and not roll.startswith(('Team ', 'Vreta', 'Luminus', 'Ek ', 'Mattias')):
        return roll[0].lower() + roll[1:]
    return roll


def kort_roll(roll, n):
    """Rollen i sidtiteln: första ledet om hela rollen gör titeln för lång, avkortad vid ett ord."""
    if len(roll) <= n:
        return roll
    r = re.split(r' · |, | – | och | and ', roll)[0]
    if len(r) <= n:
        return r
    return r[:n].rsplit(' ', 1)[0].rstrip(',;:') + '…'


def u(sp, vag):
    return ('/en' if sp == 'en' else '') + vag


def dela(sp, typ, namn):
    return f"/img/dela/{'en/' if sp == 'en' else ''}{typ}/{namn}.jpg"


# ---------------------------------------------------------------- sidans skal

CSS_VERSION = '1'


def skal(sp, vag, titel, besk, bild, bildalt, brod, innehall, ld, ogtyp='website'):
    t = TXT[sp]
    annan = ('sv', vag) if sp == 'en' else ('en', vag)
    sv_url, en_url = SITE + vag, SITE + '/en' + vag
    url = en_url if sp == 'en' else sv_url
    brod_html = ' <span aria-hidden="true">/</span> '.join(
        f'<a href="{e(h)}">{e(n)}</a>' if h else f'<span aria-current="page">{e(n)}</span>' for n, h in brod)
    brod_ld = {'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': i + 1, 'name': n, **({'item': SITE + h} if h else {'item': url})}
        for i, (n, h) in enumerate(brod)]}
    ld_text = json.dumps({'@context': 'https://schema.org', '@graph': ld + [brod_ld]}, ensure_ascii=False,
                         separators=(',', ':')).replace('</', '<\\/')
    return f"""<!doctype html>
<!-- Landningssida byggd av tools/sajt-sidor/bygg.py. Ändra i skriptet, inte här. AI-skapat (B-051). {AI} -->
<html lang="{t['lang']}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(titel)}</title>
<meta name="description" content="{e(besk)}">
<link rel="canonical" href="{url}">
<link rel="alternate" hreflang="sv" href="{sv_url}">
<link rel="alternate" hreflang="en" href="{en_url}">
<link rel="alternate" hreflang="x-default" href="{sv_url}">
<meta property="og:type" content="{ogtyp}">
<meta property="og:url" content="{url}">
<meta property="og:site_name" content="Vreta Collective">
<meta property="og:title" content="{e(titel)}">
<meta property="og:description" content="{e(besk)}">
<meta property="og:locale" content="{t['locale']}">
<meta property="og:image" content="{SITE}{bild}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{e(bildalt)}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{ld_text}</script>
<link rel="stylesheet" href="/fonts/typsnitt.css">
<link rel="stylesheet" href="/css/lugnt-lage.css">
<link rel="stylesheet" href="/css/levande.css">
<link rel="stylesheet" href="/sidor/sidor.css?v={CSS_VERSION}">
</head>
<body>
<a class="hoppa" href="#innehall">{'Skip to content' if sp == 'en' else 'Hoppa till innehållet'}</a>
<header class="topp">
  <a class="namn" href="{t['hem']}">Vreta Collective</a>
  <nav aria-label="{'Pages' if sp == 'en' else 'Sidor'}"><a href="{u(sp, '/team')}">{e(t['alla_team'])}</a><a href="{u(sp, '/medlem')}">{e(t['medlemmar'])}</a><a href="{e(u(annan[0], vag))}" hreflang="{annan[0]}" lang="{annan[0]}">{e(t['annat_sprak'])}</a></nav>
</header>
<nav class="brod" aria-label="{'Breadcrumbs' if sp == 'en' else 'Brödsmulor'}">{brod_html}</nav>
<main id="innehall">
{innehall}
</main>
<footer class="fot">
  <p>{e(t['allt_ai'])} <a href="{t['sa_marker'] if sp == 'sv' else t['sa_marker'] + '#in-english'}">{e(t['om_ai'])}</a></p>
  <p lang="en">{AI}</p>
</footer>
<script>window.LEVANDE = {{ inglid: "main section, main .kort, main .hjalte > *", kort: "main .kort", lankar: "main a", bilder: "main .hjalte img" }};</script>
<script src="/js/levande.js" defer></script>
</body>
</html>
"""


# ---------------------------------------------------------------- sidorna

class Bygge:
    def __init__(self, team):
        self.sv = team
        self.en = oversatt(json.loads(json.dumps(team)))
        self.musiker = vss_musiker()
        self.sidor = []   # (svensk väg, fil sv, fil en)
        self.skrivna = {}

    def data(self, sp):
        return self.sv if sp == 'sv' else self.en

    def folk(self, sp):
        return {p['id']: p for p in self.data(sp)['people']}

    def team_av(self, sp, namn):
        return next(t for t in self.data(sp)['teams'] if t['name'] == namn)

    def i_team(self, sp, t):
        return [p for p in self.data(sp)['people'] if t['name'] in p['teams']]

    def portratt_alt(self, sp, p):
        t = TXT[sp]
        return f"{p['name']}, {t['foto'] if p['id'] == MATTIAS else t['ai_portratt']}"

    def personkort(self, sp, p, not_=''):
        foto = (f'<img src="{e(p["photo"])}" alt="{e(self.portratt_alt(sp, p))}" loading="lazy" width="120" height="120">'
                if p.get('photo') else f'<span class="ini" aria-hidden="true">{e("".join(x[0] for x in p["name"].split()[:2]))}</span>')
        return (f'<li class="kort"><a href="{u(sp, "/medlem/" + p["id"])}">{foto}<span class="kn">{e(p["name"])}</span>'
                f'<span class="kr">{e(p.get("role") or "")}{" · " + e(not_) if not_ else ""}</span></a></li>')

    # -- medlem
    def medlem(self, sp, p):
        t = TXT[sp]
        teams = [self.team_av(sp, n) for n in p['teams']]
        team_lank = ' · '.join(f'<a href="{u(sp, "/team/" + x["id"])}">{e(t["team"])} {e(x["name"])}</a>' for x in teams)
        kar = karaktar_text(sp, self.folk('sv')[p['id']])
        sektioner = []
        for s in p['sections']:
            rader = [i for i in s['items'] if i.get('text')]
            if not rader:
                continue
            if all(i.get('label') for i in rader):
                kropp = '<dl>' + ''.join(f'<div><dt>{e(i["label"])}</dt><dd>{e(i["text"])}</dd></div>' for i in rader) + '</dl>'
            else:
                kropp = '<ul>' + ''.join(f'<li>{e(i["text"])}</li>' for i in rader) + '</ul>'
            rubrik = 'Meriter' if sp == 'sv' and s['title'] == 'Achievements' else s['title']
            sektioner.append(f'<section><h2>{e(rubrik)}</h2>{kropp}</section>')
        musik = ''
        if p.get('band'):
            ms = slug(p['name'])
            lank = (f' <a href="{VSS}{"/en" if sp == "en" else ""}/musiker/{ms}">{e(t["musikersida"])}</a>' if ms in self.musiker else '')
            musik = f'<section><h2>{e(t["spelar"])} {e(p["band"])}</h2><p>{e(p["name"])} {e(t["spelar"].lower())} {e(p["band"])} {e(t["pa_vss"])}.{lank}</p></section>'
        kollegor = []
        for x in teams:
            andra = [q for q in self.i_team(sp, x) if q['id'] != p['id']]
            if andra:
                kollegor.append(f'<section><h2>{e(t["kollegor"])} {e(t["team"])} {e(x["name"])}</h2>'
                                f'<ul class="rutnat">{"".join(self.personkort(sp, q) for q in andra)}</ul>'
                                f'<p><a class="knapp" href="{u(sp, "/team/" + x["id"])}">{e(t["teamsida"])}: {e(x["name"])}</a></p></section>')
        verklig = p['id'] == MATTIAS
        ingress = p.get('summary') or ''
        if not verklig and not p.get('special'):
            etikett = t['ai_karaktar']
        elif p.get('special'):
            etikett = p.get('eyebrow') or t['ai_karaktar']
        else:
            etikett = ''
        foto = (f'<img src="{e(p["photo"])}" alt="{e(self.portratt_alt(sp, p))}" width="480" height="480" fetchpriority="high">'
                if p.get('photo') else '')
        hjalte = f"""<div class="hjalte">
  <figure class="portratt">{foto}{'' if verklig or not foto else f'<figcaption>{e(t["ai_portratt"])}</figcaption>'}</figure>
  <div class="hjalte-text">
    <p class="ogon">{team_lank}</p>
    <h1>{e(p['name'])}</h1>
    <p class="roll">{e(p.get('role') or '')}</p>
    {f'<p class="pill" title="{e(t["karaktar"])}">{e(kar)}</p>' if kar else ''}
    {f'<p class="etikett">{e(etikett)}</p>' if etikett else ''}
    {f'<p class="ingress">{e(ingress)}</p>' if ingress else ''}
    {f'<p class="verklig">{e(t["verklig"])}</p>' if verklig else ''}
    <p><a class="knapp" href="{t['hem'] if sp == 'sv' else '/en'}#p-{e(p['id'])}">{e(t['hela'])}</a></p>
  </div>
</div>"""
        innehall = hjalte + ''.join(sektioner) + musik + ''.join(kollegor)
        roll = p.get('role') or ''
        team_namn = ', '.join(x['name'] for x in teams)
        titel = f"{p['name']} – {kort_roll(roll, 68 - len(p['name']))} | Vreta Collective" if roll else f"{p['name']} | Vreta Collective"
        if sp == 'sv':
            besk = (f"{p['name']}, {gemen(roll)}{'' if 'Team ' + team_namn in roll else ' i Team ' + team_namn} på Vreta Collective i Uppland."
                    + (f" {kar}." if kar else '') + (' Grundare och verklig person.' if verklig else ' AI-skapad karaktär.'))
        else:
            besk = (f"{p['name']}, {gemen(roll)}{'' if 'Team ' + team_namn in roll else ' in Team ' + team_namn} at Vreta Collective in Uppland, Sweden."
                    + (f" {kar}." if kar else '') + (' Founder and a real person.' if verklig else ' AI-created character.'))
        if ingress and len(besk) < 120:
            besk += ' ' + ingress
        person = {'@type': 'Person', '@id': SITE + '/medlem/' + p['id'] + '#person', 'name': p['name'],
                  'jobTitle': roll or None, 'url': SITE + u(sp, '/medlem/' + p['id']),
                  'memberOf': [{'@id': SITE + '/team/' + x['id'] + '#team'} for x in teams]}
        if p.get('photo'):
            person['image'] = SITE + p['photo']
        if verklig:
            person['description'] = 'Grundare av Vreta Collective.' if sp == 'sv' else 'Founder of Vreta Collective.'
        else:
            person['additionalType'] = FIKTIV
            person['description'] = TXT[sp]['ai_karaktar'] + '. ' + AI + '.'
        person = {k: v for k, v in person.items() if v is not None}
        ld = [{'@type': 'ProfilePage', 'url': SITE + u(sp, '/medlem/' + p['id']), 'name': titel, 'inLanguage': sp,
               'mainEntity': {'@id': person['@id']}, 'isPartOf': {'@id': SITE + '/#site'}}, person]
        bild = dela(sp, 'medlem', p['id'])
        bildalt = (f"{t['ai_bild']}: " if not verklig else '') + f"{p['name']}, {roll}. Vreta Collective."
        brod = [('Vreta Collective', t['hem']), (t['medlemmar'], u(sp, '/medlem')), (p['name'], None)]
        return skal(sp, '/medlem/' + p['id'], titel, besk, bild, bildalt, brod, innehall, ld, 'profile')

    # -- team
    def teamsida(self, sp, x):
        t = TXT[sp]
        folk = self.i_team(sp, x)
        noter = {m['name']: m.get('note') or '' for m in x.get('members', [])}
        lead = next((p for p in folk if p['name'] == x.get('lead')), None)
        rader = []
        if x.get('lead'):
            rader.append(f'<div><dt>{e(t["ledare"])}</dt><dd>{self.namnlank(sp, x["lead"])}</dd></div>')
        if x.get('admin'):
            rader.append(f'<div><dt>{e(t["admin"])}</dt><dd>{self.namnlank(sp, x["admin"])}</dd></div>')
        alt = x.get('image_alt') or ''
        if alt and not re.match(r'AI-(skapad|created)', alt):
            alt = f"{t['ai_bild']}: {alt}"
        bild_html = (f'<figure class="teambild"><img src="{e(x["image"])}" alt="{e(alt)}" width="1200" height="800" fetchpriority="high">'
                     f'<figcaption>{e(t["ai_bild"])}</figcaption></figure>' if x.get('image') else '')
        andra_team = ''.join(f'<li><a href="{u(sp, "/team/" + y["id"])}">{e(t["team"])} {e(y["name"])}</a></li>'
                             for y in self.data(sp)['teams'] if y['id'] != x['id'])
        innehall = f"""<div class="hjalte hjalte-team">
  <div class="hjalte-text">
    <p class="ogon">{e(x.get('eyebrow') or '')}</p>
    <h1>{e(t['team'])} {e(x['name'])}</h1>
    <p class="ingress">{e(x.get('mission') or '')}</p>
    <dl class="fakta">{''.join(rader)}</dl>
  </div>
  {bild_html}
</div>
<section><h2>{e(t['i_team'])} {e(x['name'])}</h2><ul class="rutnat">{''.join(self.personkort(sp, p, noter.get(p['name'], '')) for p in folk)}</ul></section>
<section><h2>{e(t['fler'])}</h2><ul class="lankar">{andra_team}</ul><p><a class="knapp" href="{t['hem'] if sp == 'sv' else '/en'}#team-{e(x['id'])}">{e(t['hela'])}</a></p></section>"""
        if sp == 'sv':
            titel = f"Team {x['name']} – {x.get('eyebrow', '').split('·')[-1].strip()} | Vreta Collective"
            besk = f"Team {x['name']} i Vreta Collective: {x.get('mission', '')} {len(folk)} medlemmar, AI-skapade karaktärer."
        else:
            titel = f"Team {x['name']} – {x.get('eyebrow', '').split('·')[-1].strip()} | Vreta Collective"
            besk = f"Team {x['name']} in Vreta Collective: {x.get('mission', '')} {len(folk)} members, AI-created characters."
        org = {'@type': 'Organization', '@id': SITE + '/team/' + x['id'] + '#team', 'name': f"Team {x['name']}",
               'description': x.get('mission'), 'url': SITE + u(sp, '/team/' + x['id']),
               'parentOrganization': {'@id': SITE + '/#org'},
               'member': [{'@type': 'Person', 'name': p['name'], 'url': SITE + u(sp, '/medlem/' + p['id'])} for p in folk]}
        if lead:
            org['employee'] = {'@type': 'Person', 'name': lead['name'], 'jobTitle': lead.get('role')}
        ld = [{'@type': 'CollectionPage', 'url': SITE + u(sp, '/team/' + x['id']), 'name': titel, 'inLanguage': sp,
               'about': {'@id': org['@id']}, 'isPartOf': {'@id': SITE + '/#site'}}, org]
        brod = [('Vreta Collective', t['hem']), (t['alla_team'], u(sp, '/team')), (f"{t['team']} {x['name']}", None)]
        return skal(sp, '/team/' + x['id'], titel, besk, dela(sp, 'team', x['id']), alt or titel, brod, innehall, ld)

    def namnlank(self, sp, namn):
        p = next((q for q in self.data(sp)['people'] if q['name'] == namn), None)
        return f'<a href="{u(sp, "/medlem/" + p["id"])}">{e(namn)}</a>' if p else e(namn)

    # -- förteckningarna
    def hub_team(self, sp):
        t = TXT[sp]
        kort = ''.join(
            f'<li class="kort teamkort"><a href="{u(sp, "/team/" + x["id"])}">'
            + (f'<img src="{e(x["image"])}" alt="" loading="lazy" width="600" height="400">' if x.get('image') else '')
            + f'<span class="kn">{e(t["team"])} {e(x["name"])}</span><span class="kr">{e(x.get("eyebrow") or "")}</span>'
            f'<span class="km">{e(x.get("mission") or "")}</span></a></li>'
            for x in self.data(sp)['teams'])
        innehall = (f'<div class="hjalte hjalte-hub"><div class="hjalte-text"><p class="ogon">Vreta Collective</p><h1>{e(t["hub_team_t"])}</h1>'
                    f'<p class="ingress">{e(t["ingress_hub_team"])}</p></div></div><section><ul class="rutnat rutnat-team">{kort}</ul></section>')
        ld = [{'@type': 'CollectionPage', 'url': SITE + u(sp, '/team'), 'name': t['hub_team_t'], 'inLanguage': sp,
               'hasPart': [{'@id': SITE + '/team/' + x['id'] + '#team'} for x in self.data(sp)['teams']]}]
        brod = [('Vreta Collective', t['hem']), (t['alla_team'], None)]
        return skal(sp, '/team', t['hub_team_t'] + ' | Vreta Collective', t['hub_team_b'],
                    dela(sp, 'team', 'alla'), t['hub_team_t'], brod, innehall, ld)

    def hub_medlem(self, sp):
        t = TXT[sp]
        delar = []
        for x in self.data(sp)['teams']:
            delar.append(f'<section><h2><a href="{u(sp, "/team/" + x["id"])}">{e(t["team"])} {e(x["name"])}</a></h2>'
                         f'<ul class="rutnat">{"".join(self.personkort(sp, p) for p in self.i_team(sp, x))}</ul></section>')
        innehall = (f'<div class="hjalte hjalte-hub"><div class="hjalte-text"><p class="ogon">Vreta Collective</p><h1>{e(t["hub_m_t"])}</h1>'
                    f'<p class="ingress">{e(t["ingress_hub_m"])}</p></div></div>' + ''.join(delar))
        ld = [{'@type': 'CollectionPage', 'url': SITE + u(sp, '/medlem'), 'name': t['hub_m_t'], 'inLanguage': sp}]
        brod = [('Vreta Collective', t['hem']), (t['medlemmar'], None)]
        return skal(sp, '/medlem', t['hub_m_t'] + ' | Vreta Collective', t['hub_m_b'],
                    dela(sp, 'medlem', 'alla'), t['hub_m_t'], brod, innehall, ld)

    # -- skriv
    def lagg(self, vag, sv, en):
        for sp, txt in (('sv', sv), ('en', en)):
            f = PUB / (('en' + vag) if sp == 'en' else vag.lstrip('/')) / 'index.html'
            self.skrivna[f] = txt
        self.sidor.append(vag)

    def bygg(self):
        self.lagg('/team', self.hub_team('sv'), self.hub_team('en'))
        self.lagg('/medlem', self.hub_medlem('sv'), self.hub_medlem('en'))
        for i, x in enumerate(self.sv['teams']):
            self.lagg('/team/' + x['id'], self.teamsida('sv', x), self.teamsida('en', self.en['teams'][i]))
        en = self.folk('en')
        for p in self.sv['people']:
            self.lagg('/medlem/' + p['id'], self.medlem('sv', p), self.medlem('en', en[p['id']]))
        self.skrivna[PUB / 'sidor.json'] = json.dumps({
            'om': 'Landningssidorna på vretacollective.com (team och medlemmar), byggda av tools/sajt-sidor/bygg.py. '
                  'Läses av tools/seo/bygg_seo.py. ' + AI,
            'sidor': self.sidor}, ensure_ascii=False, indent=1) + '\n'
        return self.skrivna


# ---------------------------------------------------------------- delningsbilder

def delningsbilder(by, om=False):
    jobb = []
    for sp in ('sv', 'en'):
        t = TXT[sp]
        d = by.data(sp)
        for p in d['people']:
            verklig = p['id'] == MATTIAS
            teams = ' · '.join(f"{t['team']} {n}" for n in p['teams'])
            jobb.append((sp, dela(sp, 'medlem', p['id']), p.get('photo'), p['name'], p.get('role') or '', teams,
                         ('' if verklig else t['ai_bild'] + ' · ') + AI, 'portratt'))
        for x in d['teams']:
            jobb.append((sp, dela(sp, 'team', x['id']), x.get('image'), f"{t['team']} {x['name']}", x.get('mission') or '',
                         (x.get('eyebrow') or '').split('·')[-1].strip(), t['ai_bild'] + ' · ' + AI, 'bred'))
        jobb.append((sp, dela(sp, 'team', 'alla'), d['teams'][0].get('image') and by.sv['cover'], 'Vreta Collective',
                     t['hub_team_t'], '', t['ai_bild'] + ' · ' + AI, 'bred'))
        jobb.append((sp, dela(sp, 'medlem', 'alla'), by.sv['cover'], 'Vreta Collective',
                     t['hub_m_t'], '', t['ai_bild'] + ' · ' + AI, 'bred'))
    jobb = [j for j in jobb if om or not (PUB / j[1].lstrip('/')).exists()]
    if not jobb:
        return 0
    from playwright.sync_api import sync_playwright
    hanterare = partial(http.server.SimpleHTTPRequestHandler, directory=str(PUB))
    http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
    srv = socketserver.TCPServer(('127.0.0.1', 0), hanterare)
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            br = pw.chromium.launch()
            pg = br.new_page(viewport={'width': 1200, 'height': 630})
            pg.goto(f'http://127.0.0.1:{port}/404.html')
            for sp, ut, bild, rubrik, rad, ogon, etikett, form in jobb:
                fil = PUB / ut.lstrip('/')
                fil.parent.mkdir(parents=True, exist_ok=True)
                b = (f'<div class="b {form}" style="background-image:url({bild})"></div>' if bild else '')
                pg.set_content(f"""<html><head><link rel="stylesheet" href="/fonts/typsnitt.css"><style>
html,body{{margin:0;width:1200px;height:630px;overflow:hidden;background:#171B33;color:#E8E1D3;font-family:Inter,sans-serif}}
.b{{position:absolute;background-size:cover;background-position:50% 35%}}
.b.portratt{{right:0;top:0;width:630px;height:630px}}
.b.bred{{inset:0 0 0 420px}}
.b::after{{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#171B33 0,rgba(23,27,51,.55) 30%,transparent 60%)}}
.t{{position:absolute;left:64px;top:0;bottom:90px;width:600px;display:flex;flex-direction:column;justify-content:center}}
.k{{font:600 17px/1.3 Inter;letter-spacing:.14em;text-transform:uppercase;color:#D9BC72}}
h1{{font:700 {72 if len(rubrik) < 16 else 56}px/1.02 Inter;letter-spacing:-.02em;margin:18px 0 16px}}
p{{font:400 25px/1.3 Inter;color:#B8B2C8;margin:0;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}}
.ai{{position:absolute;left:64px;bottom:30px;font:500 15px/1.4 Inter;color:#E8E1D3;background:rgba(15,12,25,.8);padding:8px 12px;border-radius:8px}}
</style></head><body>{b}<div class="t"><span class="k">Vreta Collective{(' · ' + html.escape(ogon)) if ogon else ''}</span>
<h1>{html.escape(rubrik)}</h1><p>{html.escape(rad)}</p></div><div class="ai">{html.escape(etikett)}</div></body></html>""",
                               wait_until='networkidle')
                pg.evaluate('document.fonts.ready')
                assert pg.evaluate("document.fonts.load('700 56px Inter').then(l => l.length > 0 && l.every(f => f.status === 'loaded'))"), 'Inter laddades inte'
                pg.screenshot(path=str(fil), type='jpeg', quality=74)
            br.close()
    finally:
        srv.shutdown()
    return len(jobb)


def main():
    by = Bygge(las_team())
    skrivna = by.bygg()
    kontroll = '--kontroll' in sys.argv
    andrade = [f for f, t in skrivna.items() if not f.exists() or f.read_text() != t]
    if kontroll:
        if andrade:
            print('Landningssidorna är inaktuella:', ', '.join(str(f.relative_to(ROT)) for f in andrade[:5]))
            sys.exit(1)
        print('Landningssidorna är aktuella')
        return
    for f in andrade:
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(skrivna[f])
    n = delningsbilder(by, '--bilder' in sys.argv)
    print(f'Landningssidor klara: {len(by.sidor)} sidor per språk, {len(andrade)} filer ändrade, {n} delningsbilder gjorda')


if __name__ == '__main__':
    main()
