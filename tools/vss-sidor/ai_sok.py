#!/usr/bin/env python3
"""AI-sök för vretasound.com (Mattias 2026-12-24: "Optimera hela vretasound.com för ai-sök").

AI-tjänsternas sökrobotar kör oftast inte skript, och huvudsidan ritas av skript. Därför skriver det här steget,
ur samma data som landningssidorna (tools/vss-sidor/bygg.py):

  public/vreta-sound-system/llms.txt        kort vägvisare på engelska, med länkar (vretasound.com/llms.txt)
  public/vreta-sound-system/llms-full.txt   hela katalogen i klartext: band, musiker, skivor och sånger
  blocket mellan <!-- katalog:start --> och <!-- katalog:end --> i båda huvudsidorna: frågor och svar om labeln
  och länkar till alla skivor och band, som vanlig HTML, samt samma frågor som strukturerad data (FAQPage).

Ändra aldrig filerna eller blocket för hand: ändra huvudsidan och kör tools/vss-sidor/bygg.py.
Sångtexterna skrivs inte ut här. AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI
"""
import html
import json
import re

AI = 'Direction, Ideas, text and design by MS, editing and generation by AI'
VSS = 'https://vretasound.com'
START, SLUT = '<!-- katalog:start -->', '<!-- katalog:end -->'

T = {
    'sv': dict(
        rubrik='Om Vreta Sound System', eb='Frågor och svar', skivor='Alla skivor', band='Banden', mer='Mer',
        alla_band='Alla band', alla_mus='Alla musiker', alla_skivor='Alla skivor, översikt', mixer='Mixerbordet', annat='In English',
        genrer='andlig world, reggae och dub, gospel, akustiskt, trance och techno',
        f1='Vad är Vreta Sound System?',
        s1='Vreta Sound System är en label på Vreta i Uppland med {nb} band och {nm} musiker: {band}. Musiken är {genrer}. Labeln har {ns} skivor i katalogen, och {nu} av dem är utgivna.',
        f2='Är musiken AI-skapad?',
        s2='Ja. Banden, musikerna, rösterna, bilderna och inspelningarna är AI-skapade, och det står på varje sida. Märkningen lyder: ' + AI + '.',
        f3='Vilka band finns på Vreta Sound System?',
        f4='Vilka skivor är utgivna?',
        f5='Var kan jag lyssna?',
        s5='På vretasound.com. Varje utgiven skiva har en egen sida där sångerna går att spela, och i mixerbordet går det att mixa själv. Det kostar inget och kräver ingen inloggning.',
        och=' och ', sang='sånger', solvarv='Solvarv'),
    'en': dict(
        rubrik='About Vreta Sound System', eb='Questions and answers', skivor='All records', band='The bands', mer='More',
        alla_band='All bands', alla_mus='All musicians', alla_skivor='All records, overview', mixer='The mixing desk', annat='På svenska',
        genrer='spiritual world, reggae and dub, gospel, acoustic, trance and techno',
        f1='What is Vreta Sound System?',
        s1='Vreta Sound System is a record label at Vreta in Uppland, Sweden, with {nb} bands and {nm} musicians: {band}. The music is {genrer}. The label has {ns} records in its catalogue, and {nu} of them are released.',
        f2='Is the music made with AI?',
        s2='Yes. The bands, the musicians, the voices, the images and the recordings are AI-created, and every page says so. The label reads: ' + AI + '.',
        f3='Which bands are on Vreta Sound System?',
        f4='Which records are released?',
        f5='Where can I listen?',
        s5='At vretasound.com. Every released record has its own page where its songs can be played, and the mixing desk lets you mix them yourself. It is free and needs no sign-in.',
        och=' and ', sang='songs', solvarv='Solvarv'),
}

e = lambda s: html.escape(str(s), quote=True)


def rad(lista, och):
    lista = [str(x) for x in lista]
    return lista[0] if len(lista) == 1 else ', '.join(lista[:-1]) + och + lista[-1]


def utgiven(a):
    return bool(re.match(r'(Utgiven|Released)', a.get('status') or ''))


def adress(sp, typ, s=None):
    return VSS + ('/en' if sp == 'en' else '') + '/' + typ + ('/' + s if s else '')


def fragor(by, sp):
    """Frågor och svar, räknade ur datan så att siffrorna alltid stämmer med sidan."""
    D, t = by.d[sp], T[sp]
    ute = [a for a in D['albums'] if utgiven(a)]
    return [
        (t['f1'], t['s1'].format(nb=len(D['bands']), nm=len(D['musiker']), band=rad([b['name'] for b in D['bands']], t['och']),
                                 genrer=t['genrer'], ns=len(D['albums']), nu=len(ute))),
        (t['f2'], t['s2']),
        (t['f3'], ' '.join(f"{b['name']}: {b['desc']}" for b in D['bands'])),
        (t['f4'], rad([f"{a['name']} ({a['cat']}, {a['band'] or t['solvarv']})" for a in ute], t['och']) + '.'),
        (t['f5'], t['s5']),
    ]


def block(by, sp):
    D, t = by.d[sp], T[sp]
    fs = fragor(by, sp)
    ld = {'@context': 'https://schema.org', '@type': 'FAQPage', 'inLanguage': sp,
          'mainEntity': [{'@type': 'Question', 'name': f, 'acceptedAnswer': {'@type': 'Answer', 'text': s}} for f, s in fs]}
    ut = [START,
          f'<section class="katalog" id="om" aria-labelledby="om-rubrik"><div class="wrap">',
          f'<div class="kat-huvud"><p class="eyebrow">{e(t["eb"])}</p><h2 id="om-rubrik">{e(t["rubrik"])}</h2></div>',
          '<dl class="kat-fragor">']
    ut += [f'<div><dt>{e(f)}</dt><dd>{e(s)}</dd></div>' for f, s in fs]
    ut += ['</dl>', '<div class="kat-lankar">',
           f'<nav aria-label="{e(t["skivor"])}"><h3>{e(t["skivor"])}</h3><ul>']
    ut += [f'<li><a href="{adress(sp, "skiva", by.album_slug[a["k"]])}">{e(a["name"])}</a> <span>{e(a["cat"])} · {e(a["band"] or t["solvarv"])}</span></li>' for a in D['albums']]
    ut += ['</ul></nav>', f'<nav aria-label="{e(t["band"])}"><h3>{e(t["band"])}</h3><ul>']
    ut += [f'<li><a href="{adress(sp, "band", by.band_slug[b["k"]])}">{e(b["name"])}</a> <span>{e(b["tags"])}</span></li>' for b in D['bands']]
    ut += ['</ul></nav>', f'<nav aria-label="{e(t["mer"])}"><h3>{e(t["mer"])}</h3><ul>',
           f'<li><a href="{adress(sp, "skiva")}">{e(t["alla_skivor"])}</a></li>',
           f'<li><a href="{adress(sp, "band")}">{e(t["alla_band"])}</a></li>',
           f'<li><a href="{adress(sp, "musiker")}">{e(t["alla_mus"])}</a></li>',
           f'<li><a href="{adress(sp, "mixer")}">{e(t["mixer"])}</a></li>',
           f'<li><a href="{VSS}/{"" if sp == "en" else "en"}" hreflang="{"sv" if sp == "en" else "en"}">{e(t["annat"])}</a></li>',
           '</ul></nav>', '</div>', '</div></section>',
           '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + '</script>',
           SLUT]
    return '\n'.join(ut)


def llms(by, full):
    """Engelsk text, med de svenska namnen först där de skiljer sig, eftersom det är de svenska titlarna som gäller."""
    sv, en, t = by.d['sv'], by.d['en'], T['en']
    R = ['# Vreta Sound System', '',
         '> ' + fragor(by, 'en')[0][1], '',
         'Site: ' + VSS + ' (Swedish) and ' + VSS + '/en (English).',
         # Mattias Seger märks aldrig som AI, och platsen är verklig (Barken 2026-12-24)
         'The bands, the musicians, the voices, the images and the recordings are AI-created, and the site labels them: ' + AI + '. '
         'Vreta is a real place, and Mattias Seger, who is credited as executive producer, is a real person.',
         'The Swedish song and record titles are the official ones. English titles are translations.',
         'Song lyrics are on the page of each record that has songs (open "Lyrics" under a song). No lyrics are quoted in this file.', '']
    if not full:
        R += ['The complete catalogue as plain text: ' + VSS + '/llms-full.txt', '']
    R += ['## Questions and answers', '']
    for f, s in fragor(by, 'en'):
        R += ['### ' + f, s, '']
    R += ['## Bands', '']
    for bs, be in zip(sv['bands'], en['bands']):
        R.append(f"- [{be['name']}]({adress('en', 'band', by.band_slug[be['k']])}): {be['tags']}. {be['desc']}")
        if full:
            for m in [m for m in en['musiker'] if m['band'] == be['k']]:
                R.append(f"  - [{m['namn']}]({adress('en', 'musiker', m['slug'])}): {m['inst']}. From {m['fran']}. {m['musik']}")
    R += ['', '## Records', '']
    for a_sv, a in zip(sv['albums'], en['albums']):
        namn = a_sv['name'] if a_sv['name'] == a['name'] else f"{a_sv['name']} ({a['name']})"
        R.append(f"- [{namn}]({adress('en', 'skiva', by.album_slug[a['k']])}): {a['cat']}, {a['band'] or t['solvarv']}, {a['statusrad']}. {a['tags']}")
        if full:
            R += ['', '  ' + a['atmo'], '']
            for c in a['credits']:
                R.append(f"  - {c['roll']}: {c['namn']}")
            R.append('  - Songs:')
            for n, (ts, te) in enumerate(zip(a_sv['tracks'], a['tracks']), 1):
                tit = ts['titel'] if ts['titel'] == te['titel'] else f"{ts['titel']} ({te['titel']})"
                lank = by.lat_slug.get(ts['i'])
                tit = f"[{tit}]({adress('en', 'lat', lank)})" if lank else tit
                R.append(f"    {n}. {tit}, {te['langd']}, {te['bpm']} BPM.")   # sångens rad (wis) är en textrad och skrivs inte ut
            R.append('')
    R += ['', '## More', '',
          f"- [All records]({adress('en', 'skiva')})", f"- [All bands]({adress('en', 'band')})", f"- [All musicians]({adress('en', 'musiker')})",
          f"- [The mixing desk]({adress('en', 'mixer')}): mix the songs yourself",
          f"- [Sitemap]({VSS}/sitemap-vretasound.xml)", f"- [Swedish version]({VSS}/)", '', AI, '']
    return re.sub(r'\n{3,}', '\n\n', '\n'.join(R))


def skriv(by, vssdir):
    (vssdir / 'llms.txt').write_text(llms(by, False))
    (vssdir / 'llms-full.txt').write_text(llms(by, True))
    for sp, f in (('sv', vssdir / 'index.html'), ('en', vssdir / 'en' / 'index.html')):
        s = f.read_text()
        b = block(by, sp)
        if START in s:
            s2 = re.sub(re.escape(START) + r'[\s\S]*?' + re.escape(SLUT), lambda _: b, s, count=1)
        else:
            assert s.count('</main>') == 1, f
            s2 = s.replace('</main>', b + '\n</main>')
        if s2 != s:
            f.write_text(s2)
