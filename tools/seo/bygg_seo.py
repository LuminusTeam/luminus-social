#!/usr/bin/env python3
"""SEO för vretacollective.com och vretasound.com (Mattias 2026-12-23: "SEO optimera Vretasound.com samt Vretacollective.com").

Kör från repots rot:  python3 tools/seo/bygg_seo.py
Skriptet går att köra om. Det skriver om blocket mellan <!-- seo:start --> och <!-- seo:end --> i varje sida,
och bygger robots.txt, sitemap.xml och sitemap-vretasound.xml.

- Varje indexerad sida får canonical, Open Graph och Twitter-kort.
- Samma filer serveras på båda domänerna. Därför pekar canonical alltid på rätt domän:
  sajten på vretacollective.com, Vreta Sound System på vretasound.com med korta adresser
  (/, /en, /mixer, /en/mixer), som middleware.js skriver om utan omdirigering.
- Startsidan delas mellan / och /en (samma fil). Där sätter js/sprak.js canonical i webbläsaren, inte HTML:en.
- Vreta Sound System får strukturerad data (skivbolag, band, skivor) byggd från sidornas egen ALBUMS.

AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI
"""
import html
import subprocess
import sys
import json
import re
from datetime import date
from pathlib import Path

ROT = Path(__file__).resolve().parents[2]
PUB = ROT / 'public'
SITE = 'https://vretacollective.com'
VSS = 'https://vretasound.com'
# Robotar för AI-sök, för hämtning åt en användare och för träning, hos OpenAI, Anthropic, Perplexity, Google, Microsoft,
# Meta, Apple, Amazon, Mistral, DuckDuckGo, You.com och Common Crawl. Namnen kontrollerade 2026-12-24.
AI_ROBOTAR = ['OAI-SearchBot', 'ChatGPT-User', 'GPTBot', 'Claude-SearchBot', 'Claude-User', 'ClaudeBot',
              'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'bingbot', 'meta-webindexer', 'meta-externalfetcher',
              'meta-externalagent', 'Applebot', 'Applebot-Extended', 'Amazonbot', 'MistralAI-User', 'DuckAssistBot', 'YouBot', 'CCBot']
BILD_SITE = SITE + '/img/dela/vretacollective.jpg'
BILD_SITE_EN = SITE + '/img/dela/en/vretacollective.jpg'   # tools/seo/delningsbild_site.py
START_EN = ROT / 'tools/seo/start-en.html'   # engelska huvudet för /en; tools/seo/engelsk-start.mjs lägger in det vid bygget
BILD_VSS = VSS + '/img/dela/vretasound.jpg'
AI = 'Direction, Ideas, text and design by MS, editing and generation by AI'
START, SLUT = '<!-- seo:start -->', '<!-- seo:end -->'

ORG = {
    '@type': 'Organization',
    '@id': SITE + '/#org',
    'name': 'Vreta Collective',
    'url': SITE + '/',
    'image': BILD_SITE,
    'description': 'Ett kollektiv av AI-skapade karaktärer på Vreta i Uppland. ' + AI + '.',
    'subOrganization': {'@id': VSS + '/#label'},
}

# Sidor på vretacollective.com: fil -> (sökväg, beskrivning om sidan saknar, indexeras?)
SIDOR = {
    'adventskalender.html': ('/adventskalender', None, True),
    'besok-vreta.html': ('/besok-vreta', 'Besök Vreta i Uppland: bokning, mat och café, året runt och byggnaderna. Vreta Collective, med AI-skapade karaktärer.', True),
    'grenar.html': ('/grenar', None, True),
    'hiven.html': ('/hiven', None, True),
    'nytt.html': ('/nytt', None, True),
    'nyhetsbrev.html': ('/nyhetsbrev', 'Prenumerera på nyhetsbrevet från Vreta Collective: nya sånger, reportage och vad som händer på Vreta. AI-skapat innehåll.', True),
    'sa-marker-vi-ai.html': ('/sa-marker-vi-ai', None, True),
    'sidkarta.html': ('/sidkarta', None, True),
    'symboler.html': ('/symboler', None, True),
    'tillganglighet.html': ('/tillganglighet', None, True),
    'nyhetsbrev-tack.html': ('/nyhetsbrev-tack', 'Tack för att du prenumererar på nyhetsbrevet från Vreta Collective.', False),
    'nyhetsbrev-fel.html': ('/nyhetsbrev-fel', 'Prenumerationen på nyhetsbrevet från Vreta Collective gick inte igenom.', False),
}
EJ_INDEX = ['404.html', 'marknad.html', 'relationskarta.html']  # har redan noindex

VSS_SIDOR = {
    'vreta-sound-system/index.html': ('sv', '/', '/en',
                                      'Vreta Sound System – musik och skivor från Vreta'),
    'vreta-sound-system/en/index.html': ('en', '/en', '/',
                                         'Vreta Sound System – music and albums from Vreta'),
    'vreta-sound-system/mixer/index.html': ('sv', '/mixer', '/en/mixer', None),
    'vreta-sound-system/en/mixer/index.html': ('en', '/en/mixer', '/mixer', None),
}
# På vretasound.com pekar länkarna på de korta adresserna, så att besökaren aldrig ser /vreta-sound-system.
# Körs efter sidans egna skript (mixern sätter sina länkar själv). Utan skript fungerar de långa länkarna ändå.
KORTA_LANKAR = (
    "<script>/* vretasound.com: korta adresser i länkarna, se middleware.js */"
    "document.addEventListener('DOMContentLoaded',function(){"
    "if(location.hostname!=='vretasound.com')return;"
    "var k=function(v){return v.replace(/^\\/vreta-sound-system(?=\\/|$)/,'')||'/'};"
    "document.querySelectorAll('a[href^=\"/vreta-sound-system\"]').forEach(function(a){a.setAttribute('href',k(a.getAttribute('href')))});"
    "document.querySelectorAll('[onclick*=\"/vreta-sound-system\"]').forEach(function(b){"
    "b.setAttribute('onclick',b.getAttribute('onclick').replace(/'(\\/vreta-sound-system[^']*)'/g,function(_,v){return \"'\"+k(v)+\"'\"}))})"
    "});</script>"
)
BAND = ['Solvarv', 'Karavanen', 'Ek & Lin', 'Leonid']


def e(s):
    return html.escape(s, quote=True)


def hamta(s, monster):
    m = re.search(monster, s, re.S | re.I)
    return html.unescape(m.group(1)) if m else None


def utan_block(s):
    return re.sub(re.escape(START) + '.*?' + re.escape(SLUT) + r'\n?', '', s, flags=re.S)


_DATUM = None


def ändrad(fil):
    """Datum för senaste commit som rörde filen, så att sajtkartan inte ändras bara för att skriptet körs.
    Hela historiken läses en gång: en git-körning per fil tog över en halv minut när sångerna fick egna sidor."""
    global _DATUM
    if _DATUM is None:
        _DATUM = {}
        try:
            ut = subprocess.run(['git', '-c', 'core.quotepath=off', 'log', '--format=#%cs', '--name-only', '--', 'public'], cwd=ROT,
                                capture_output=True, text=True).stdout
        except OSError:
            ut = ''
        dag = ''
        for rad in ut.splitlines():
            if rad.startswith('#'):
                dag = rad[1:]
            elif rad:
                _DATUM.setdefault(rad, dag)   # nyaste först, så första träffen är senaste ändringen
    try:
        nyckel = str(Path(fil).resolve().relative_to(Path(ROT).resolve()))
    except ValueError:
        nyckel = str(fil)
    return _DATUM.get(nyckel) or date.today().isoformat()


SKRIVNA = {}


def skriv(p, text):
    SKRIVNA[p] = text


def ld(obj):
    t = json.dumps(obj, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    return '<script type="application/ld+json">' + t + '</script>'


def sätt_block(s, rader, efter):
    """Lägg blocket direkt efter raden som matchar `efter` (eller ersätt ett befintligt block)."""
    block = START + '\n' + '\n'.join(rader) + '\n' + SLUT
    if START in s:
        return re.sub(re.escape(START) + '.*?' + re.escape(SLUT), lambda _: block, s, count=1, flags=re.S)
    m = re.search(efter, s)
    assert m, efter
    return s[:m.end()] + '\n' + block + s[m.end():]


def og(titel, besk, url, bild, sprak, alt):
    r = [
        f'<meta property="og:type" content="website">',
        f'<meta property="og:site_name" content="{e("Vreta Sound System" if bild == BILD_VSS else "Vreta Collective")}">',
        f'<meta property="og:title" content="{e(titel)}">',
        f'<meta property="og:description" content="{e(besk)}">',
        f'<meta property="og:locale" content="{"en_GB" if sprak == "en" else "sv_SE"}">',
        f'<meta property="og:image" content="{bild}">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        f'<meta property="og:image:alt" content="{e(alt)}">',
        '<meta name="twitter:card" content="summary_large_image">',
    ]
    if url:
        r.insert(1, f'<meta property="og:url" content="{url}">')
    return r


ALT_SITE_EN = 'AI-created image: the characters of Vreta Collective gathered round a fire by the tipi at Vreta on an autumn evening.'
TITEL_EN = 'Vreta Collective – the collective at Vreta in Uppland, Sweden'
BESK_EN = ('Vreta Collective is a collective of AI-created characters at Vreta in Uppland, Sweden: '
           'profiles, a feed, music from Vreta Sound System, an advent calendar and reportage.')
ALT_SITE = 'AI-skapad bild: karaktärerna i Vreta Collective samlade kring en eld vid tipin på Vreta en höstkväll.'
ALT_VSS = {'sv': 'Startsidan för Vreta Sound System: namnet i stor stil över ringar som liknar årsringar, på natthimmel.',
           'en': 'The Vreta Sound System front page: the name in large type over rings like tree rings, on a night sky.'}


def sidor_site():
    for fil, (vag, ny_besk, index) in SIDOR.items():
        p = PUB / fil
        s = p.read_text()
        utan = utan_block(s)
        titel = hamta(utan, r'<title>(.*?)</title>')
        besk = hamta(utan, r'<meta name="description" content="(.*?)"') or ny_besk
        assert besk, fil
        rader = []
        if not re.search(r'<meta name="description"', utan):
            rader.append(f'<meta name="description" content="{e(besk)}">')
        if not index and 'name="robots"' not in utan:
            rader.append('<meta name="robots" content="noindex">')
        url = SITE + vag
        rader.append(f'<link rel="canonical" href="{url}">')
        if index:
            rader += og(titel, besk if 'AI' in besk else besk + ' AI-skapat.', url, BILD_SITE, 'sv', ALT_SITE)
        s = sätt_block(s, rader, r'<title>.*?</title>')
        skriv(p, s)


def startsidan():
    p = PUB / 'index.html'
    s = p.read_text()
    # Gamla hreflang-rader ersätts av blocket (med x-default).
    s = re.sub(r'<link rel="alternate" hreflang="(sv|en)" href="https://vretacollective\.com/(en)?">\n', '', s)
    s = s.replace('<title>Vreta Collective – sociala sidan</title>',
                  '<title>Vreta Collective – kollektivet på Vreta i Uppland</title>')
    besk = ('Vreta Collective är ett kollektiv av AI-skapade karaktärer på Vreta i Uppland: '
            'profiler, flöde, musik från Vreta Sound System, adventskalender och reportage.')
    rader = [
        f'<meta name="description" content="{e(besk)}">',
        f'<link rel="alternate" hreflang="sv" href="{SITE}/">',
        f'<link rel="alternate" hreflang="en" href="{SITE}/en">',
        f'<link rel="alternate" hreflang="x-default" href="{SITE}/">',
        '<!-- canonical, og:url och engelsk beskrivning sätts av js/sprak.js, eftersom / och /en är samma fil -->',
    ] + og('Vreta Collective – kollektivet på Vreta i Uppland', besk, None, BILD_SITE, 'sv', ALT_SITE) + [
        ld({'@context': 'https://schema.org', '@graph': [
            ORG,
            {'@type': 'WebSite', '@id': SITE + '/#site', 'name': 'Vreta Collective', 'url': SITE + '/',
             'inLanguage': ['sv', 'en'], 'publisher': {'@id': SITE + '/#org'}},
        ]}),
    ]
    s = sätt_block(s, rader, r'<title>.*?</title>')
    skriv(p, s)
    # Mattias 2026-12-23: "Korrigera så engelsk text visas på sociala medier". Delningstjänsterna kör inte
    # JavaScript, så /en får ett eget engelskt huvud i HTML:en. Vercel bygger public/en/index.html av
    # public/index.html med det här huvudet (tools/seo/engelsk-start.mjs), så sidan i övrigt alltid är densamma.
    en_rader = [
        f'<meta name="description" content="{e(BESK_EN)}">',
        f'<link rel="canonical" href="{SITE}/en">',
        f'<link rel="alternate" hreflang="sv" href="{SITE}/">',
        f'<link rel="alternate" hreflang="en" href="{SITE}/en">',
        f'<link rel="alternate" hreflang="x-default" href="{SITE}/">',
    ] + og(TITEL_EN, BESK_EN, SITE + '/en', BILD_SITE_EN, 'en', ALT_SITE_EN) + [
        ld({'@context': 'https://schema.org', '@graph': [
            dict(ORG, description='A collective of AI-created characters at Vreta in Uppland, Sweden. ' + AI + '.'),
            {'@type': 'WebPage', '@id': SITE + '/en#page', 'name': TITEL_EN, 'url': SITE + '/en',
             'inLanguage': 'en', 'isPartOf': {'@id': SITE + '/#site'}},
        ]}),
    ]
    skriv(START_EN, '<!-- Skrivs av tools/seo/bygg_seo.py. Ändra inte för hand. -->\n'
          f'<title>{e(TITEL_EN)}</title>\n' + START + '\n' + '\n'.join(en_rader) + '\n' + SLUT + '\n')


def vss_sidor():
    for fil, (sprak, vag, annan, ny_titel) in VSS_SIDOR.items():
        p = PUB / fil
        s = p.read_text()
        # Gamla canonical/hreflang/og-rader pekade på vretasound.com/ som bara omdirigerar.
        s = re.sub(r'<link rel="(canonical|alternate)"[^>]*vretasound\.com[^>]*>\n', '', s)
        s = re.sub(r'<meta property="og:(title|description)"[^>]*>\n', '', s)
        if ny_titel:
            s = re.sub(r'<title>.*?</title>', f'<title>{e(ny_titel)}</title>', s, count=1)
        titel = hamta(s, r'<title>(.*?)</title>')
        besk = hamta(s, r'<meta name="description" content="(.*?)"')
        url, url_annan = VSS + vag, VSS + annan
        sv_url, en_url = (url, url_annan) if sprak == 'sv' else (url_annan, url)
        rader = [
            f'<link rel="canonical" href="{url}">',
            f'<link rel="alternate" hreflang="sv" href="{sv_url}">',
            f'<link rel="alternate" hreflang="en" href="{en_url}">',
            f'<link rel="alternate" hreflang="x-default" href="{sv_url}">',
        ] + og(titel, besk, url, BILD_VSS, sprak, ALT_VSS[sprak])
        if '/mixer' not in vag:
            rader.append(ld(vss_data(s, sprak, url, titel, besk)))
        rader.append(KORTA_LANKAR)
        s = sätt_block(s, rader, r'<meta name="description"[^>]*>')
        skriv(p, s)


def vss_data(s, sprak, url, titel, besk):
    album = json.loads(re.search(r'^const ALBUMS = (.*);$', s, re.M).group(1))
    label = {
        '@type': 'Organization', '@id': VSS + '/#label', 'name': 'Vreta Sound System',
        'url': VSS + '/',
        'description': ('Skivbolaget för de AI-skapade musikerna och banden på Vreta i Uppland. AI-genererad musik. '
                        if sprak == 'sv' else
                        'The record label for the AI-created musicians and bands at Vreta in Uppland, Sweden. AI-generated music. ') + AI + '.',
        'parentOrganization': {'@id': SITE + '/#org'},
    }
    graf = [
        label,
        {'@type': 'WebPage', '@id': url, 'url': url, 'name': titel, 'description': besk, 'inLanguage': sprak,
         'publisher': {'@id': VSS + '/#label'},
         'primaryImageOfPage': {'@type': 'ImageObject', 'url': BILD_VSS, 'width': 1200, 'height': 630}},
    ]
    for b in BAND:
        graf.append({'@type': 'MusicGroup', '@id': VSS + '/#band-' + re.sub(r'\W+', '-', b.lower()).strip('-'),
                     'name': b, 'recordLabel': {'@id': VSS + '/#label'},
                     'description': ('AI-skapat band på Vreta Sound System.' if sprak == 'sv'
                                     else 'AI-created band on Vreta Sound System.')})
    for a in album:
        if not a['tracks']:
            continue  # under inspelning
        skiva = {'@type': 'MusicAlbum', 'name': a['name'], 'identifier': a['cat'], 'numTracks': len(a['tracks']),
                 'url': url + '#skiva-' + a['k'], 'recordLabel': {'@id': VSS + '/#label'},
                 'albumProductionType': 'https://schema.org/StudioAlbum'}
        if a.get('band') in BAND:
            skiva['byArtist'] = {'@id': VSS + '/#band-' + re.sub(r'\W+', '-', a['band'].lower()).strip('-')}
        graf.append(skiva)
    return {'@context': 'https://schema.org', '@graph': graf}


def kartor():
    sid = [('/', [('sv', '/'), ('en', '/en')], 'index.html'), ('/en', [('sv', '/'), ('en', '/en')], 'index.html')]
    sid += [(v, None, f) for f, (v, _, i) in SIDOR.items() if i]
    # landningssidorna för team och medlemmar (tools/sajt-sidor/bygg.py skriver förteckningen)
    sp = PUB / 'sidor.json'
    if sp.exists():
        for v in json.loads(sp.read_text())['sidor']:
            alt = [('sv', v), ('en', '/en' + v)]
            sid += [(v, alt, v.lstrip('/') + '/index.html'), ('/en' + v, alt, 'en' + v + '/index.html')]
    def xml(bas, poster):
        r = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
        for vag, alt, fil in poster:
            r.append(f'  <url><loc>{bas}{vag}</loc><lastmod>{ändrad(PUB / fil)}</lastmod>')
            for sp, av in alt or []:
                r.append(f'    <xhtml:link rel="alternate" hreflang="{sp}" href="{bas}{av}"/>')
            r.append('  </url>')
        r.append('</urlset>')
        return '\n'.join(r) + '\n'
    skriv(PUB / 'sitemap.xml', xml(SITE, sid))
    par = [('sv', '/'), ('en', '/en')]
    mix = [('sv', '/mixer'), ('en', '/en/mixer')]
    vf = lambda v: 'vreta-sound-system' + v.rstrip('/') + '/index.html'
    poster = [(v, par, vf(v)) for _, v in par] + [(v, mix, vf(v)) for _, v in mix]
    # Patchwerk-redigeraren (2026-12-24): en sida utan språktvilling, med eget huvud (Patchwerks index.html med sajtens adresser)
    poster.append(('/patchwerk', None, vf('/patchwerk')))
    # landningssidorna för band, musiker och skivor (tools/vss-sidor/bygg.py skriver förteckningen)
    lp = PUB / 'vreta-sound-system' / 'sidor.json'
    if lp.exists():
        for v in json.loads(lp.read_text())['sidor']:
            alt = [('sv', v), ('en', '/en' + v)]
            poster += [(v, alt, vf(v)), ('/en' + v, alt, vf('/en' + v))]
    skriv(PUB / 'sitemap-vretasound.xml', xml(VSS, poster))
    skriv(PUB / 'robots.txt',
        '# vretacollective.com och vretasound.com. AI-skapat (B-051). ' + AI + '\n'
        'User-agent: *\n'
        'Disallow: /seed/\n'
        'Disallow: /api/\n'
        '\n'
        # AI-sök (Mattias 2026-12-24): robotarna var redan välkomna genom regeln ovan. Här står de vid namn, med
        # samma regler, så att det inte går att missförstå. En egen grupp ersätter gruppen *, därför upprepas förbuden.
        '# AI-sök och AI-assistenter är välkomna: ChatGPT, Claude, Perplexity, Gemini, Copilot, Meta AI med flera.\n'
        + ''.join(f'User-agent: {r}\n' for r in AI_ROBOTAR) +
        'Allow: /\n'
        'Disallow: /seed/\n'
        'Disallow: /api/\n'
        '\n'
        f'# Vägvisare för språkmodeller: {VSS}/llms.txt och {VSS}/llms-full.txt\n'
        f'Sitemap: {SITE}/sitemap.xml\n'
        f'Sitemap: {VSS}/sitemap-vretasound.xml\n')


if __name__ == '__main__':
    # --kontroll: skriv inget, avsluta med 1 om något skulle ändras (används av tests/seo.test.cjs).
    kontroll = '--kontroll' in sys.argv
    sidor_site()
    startsidan()
    vss_sidor()
    kartor()
    andrade = [str(p.relative_to(ROT)) for p, t in SKRIVNA.items() if not p.exists() or p.read_text() != t]
    if kontroll:
        # lastmod följer git och flyttas av vanliga commits; det räknas inte som att blocken är inaktuella.
        nolla = lambda t: re.sub(r'<lastmod>[^<]*</lastmod>', '', t)
        andrade = [str(p.relative_to(ROT)) for p, t in SKRIVNA.items()
                   if not p.exists() or nolla(p.read_text()) != nolla(t)]
        print('SEO-blocken är aktuella' if not andrade else 'Skulle ändras: ' + ', '.join(andrade))
        sys.exit(1 if andrade else 0)
    for p, t in SKRIVNA.items():
        p.write_text(t)
    print('SEO klart:', len(andrade), 'filer ändrade av', len(SKRIVNA))
