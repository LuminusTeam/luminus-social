#!/usr/bin/env python3
"""Landningssidor på vretasound.com: en sida per band, musiker och skiva, på svenska och engelska.
Mattias 2026-12-23: "På Vreta sound, skapa landningssidor för 1) varje band 2) varje musiker 3) varje skiva.
Se till att varje sida följer samma stil och koncept som sajtens design. Lägg länkar till låtarna och länk till
musikerns sida på VretaCollective.com."

Allt hämtas ur Vreta Sound System-sidornas egen data (ALBUMS, BANDS, P, SONGS ...) och sidornas egna funktioner
(coverArt, sigil, songArt, albumHTML), så omslag, sigill och texter blir exakt desamma som på huvudsidan.
Därför körs sidan i en webbläsare (Playwright) mot en lokal server.

Kör från repots rot:   python3 tools/vss-sidor/bygg.py
Skriver:  public/vreta-sound-system[/en]/{band,musiker,skiva}/[<slug>/]index.html
          public/vreta-sound-system/vss.css          (sajtens stilmall, utlyft ur huvudsidan)
          public/vreta-sound-system/landning.css     (bara om den saknas; handskriven)
          public/vreta-sound-system/img/dela/<typ>-<slug>.jpg   (delningsbilder 1200×630, AI-märkta)
          public/vreta-sound-system/sidor.json       (förteckning som tools/seo/bygg_seo.py läser)
Går att köra om; delningsbilder som redan finns görs inte om (ta bort dem för att göra om).

AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI
"""
import html
import sys as _sys, pathlib as _pl
_sys.path.insert(0, str(_pl.Path(__file__).parent))
import ai_sok
import json
import re
import socket
import subprocess
import sys
import time
import unicodedata
from pathlib import Path

ROT = Path(__file__).resolve().parents[2]
PUB = ROT / 'public'
VSSDIR = PUB / 'vreta-sound-system'
VSS = 'https://vretasound.com'
SITE = 'https://vretacollective.com'
AI = 'Direction, Ideas, text and design by MS, editing and generation by AI'
TYPER = ('band', 'musiker', 'skiva', 'lat')
ORD = {'sv': ['noll', 'en', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva', 'tolv', 'tretton', 'fjorton', 'femton', 'sexton', 'sjutton', 'arton', 'nitton', 'tjugo'],
       'en': ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']}

# Karaktärernas namn enligt B-092 (huvudsidans data har ännu äldre namn på några musiker).
KARAKTAR_SV = {'Kejsaren': 'Härskaren', 'Kejsarinnan': 'Värden', 'Modern': 'Omsorgsgivaren', 'Prinsessan': 'Uppskattaren',
               'Prinsen': 'Charmören', 'Vetenskapsmannen': 'Forskaren', 'Narren': 'Gycklaren', 'Generalen': 'Befälhavaren'}
# Engelska enligt karaktärsdata v1.1 (B-092); övriga namn som i 202502 (Artisan, Uniter, Wise, Trustee …).
KARAKTAR_EN = {'The Emperor': 'The Ruler', 'The Empress': 'The Host', 'The Mother': 'The Caregiver', 'The Princess': 'The Appreciator',
               'The Prince': 'The Charmer', 'The Scientist': 'The Researcher', 'The Fool': 'The Jester', 'The General': 'The Commander',
               'The Collaborator': 'The Uniter', 'The Craftsman': 'The Artisan', 'The Sage': 'The Wise', 'The Steward': 'The Trustee'}
ELEMENT_EN = {'Eld': 'Fire', 'Vatten': 'Water', 'Luft': 'Air', 'Jord': 'Earth'}


def karaktar(sp, m):
    if sp == 'sv':
        return KARAKTAR_SV.get(m['karaktar'], m['karaktar']), m['element']
    return KARAKTAR_EN.get(m['karaktar'], m['karaktar']), ELEMENT_EN.get(m['element'], m['element'])

L = {
    'sv': {
        'lang': 'sv', 'locale': 'sv_SE', 'annat': 'en', 'annatNamn': 'EN', 'annatAria': 'In English',
        'albumen': 'Albumen', 'banden': 'Banden', 'musikerna': 'Musikerna', 'mixer': 'Mixer', 'start': 'Start',
        'band': 'Band', 'musiker': 'Musiker', 'skiva': 'Skiva', 'skivor': 'Skivor',
        'brod': 'Du är här', 'nmusiker': lambda n: f'{n} musiker', 'nsanger': lambda n: '1 sång' if n == 1 else f'{n} sånger',
        'bandets_musiker': 'Musikerna i bandet', 'bandets_skivor': 'Bandets skivor', 'solvarv_skivor': 'Skivorna Solvarv spelar på',
        'musiken': 'Musiken', 'pa_vreta': 'På Vreta', 'talang': 'Hemlig talang', 'karaktar': 'Karaktär och element',
        'spelar_pa': 'Medverkar på', 'leder': 'Sånger som %s leder', 'tillagnade': 'Sånger till %s',
        'profil': 'Hela profilen på vretacollective.com', 'profil_kort': 'Profil på vretacollective.com',
        'egen_sida': 'Musikerns sida', 'bandets_sida': 'Bandets sida', 'skivans_sida': 'Skivans sida',
        'sangerna': 'Sångerna', 'lyssna': 'Lyssna', 'spelas_in': 'Spelas in', 'medverkande': 'Medverkande',
        'texter': 'Texterna', 'vand': 'Vänd skivan', 'vand_aria': 'Vänd skivan %s och se medverkande och texter', 'vand_tillbaka': 'Vänd tillbaka', 'baksida': 'Konvolutets baksida', 'oppna_skivan': 'Öppna skivan i spelaren', 'till_banden': 'Alla band', 'till_musiker': 'Alla musiker',
        'till_skivor': 'Alla skivor', 'mixa': 'Mixa själv', 'tillagnad': 'Tillägnad', 'leds_av': 'leder', 'efter': 'Fri tolkning efter',
        'lyssna_alla': 'Lyssna på hela sajten', 'ingen_ljud': 'Din webbläsare kan inte spela ljudet.',
        'teamens': 'Teamens skivor', 'bandens': 'Bandens skivor', 'under': 'Fler skivor av %s',
        'ai_kort': 'AI-skapade karaktärer · AI-skapad musik',
        'hub_band_t': 'Banden – Vreta Sound System', 'hub_band_h': 'Fyra band', 'hub_band_l': 'Fyra band som lånar musiker, sånger och kvällar av varandra på Vreta i Uppland. Musikerna är AI-skapade karaktärer.',
        'hub_mus_t': 'Musikerna – Vreta Sound System', 'hub_mus_h': 'Tjugotre röster', 'hub_mus_l': 'Musikerna i Solvarv, Karavanen, Ek & Lin och Leonid, från Rotorua till Jokkmokk. Alla är AI-skapade karaktärer.',
        'hub_sk_t': 'Skivorna – Vreta Sound System', 'hub_sk_h': '%s skivor', 'hub_sk_l': 'Alla skivor från Vreta Sound System, utgivna och på väg. AI-skapad musik.',
        'ai_musiker': 'är en AI-skapad musiker i %s på Vreta Sound System.',
        'band_desc': '%s – ett band på Vreta Sound System. %s Musikerna är AI-skapade karaktärer.',
        'mus_desc': '%s, %s i %s på Vreta Sound System. %s AI-skapad karaktär.',
        'sk_desc': '%s (%s) från Vreta Sound System. %s AI-skapad musik.',
        'ai_bild': 'AI-skapad bild',
        'sigill': 'Sigillet är ritat ur instrumentet och elementet.',
        'sida': ['A-sida', 'B-sida'], 'spar': 'Spår %d', 'pa_skivan': '%s på skivan %s', 'skivan': 'Skivan %s', 'fler': 'Fler sånger på skivan',
        'lat_desc_skiva': '%s med %s: %s på skivan %s (%s), %s, %s BPM. Lyssna och läs texten. AI-skapad musik.', 'singeln': 'Singeln %s', 'pa_singeln': '%s på singeln %s', 'texten': 'Texten', 'om_sangen': 'Om sången',
        'sangens_sida': 'Sångens sida: text och medverkande', 'andra_sidan': 'Andra sidan av singeln', 'samma_verk': 'Samma upphov som i första inspelningen med %s på skivan %s. Här är texten kortad och bearbetad för kall och kör.',
        'singel_t': '%s – singel med %s (%s) · Vreta Sound System', 'singel_desc': '%s (%s), singel med %s: %s. AI-skapad musik.', 'och': 'och', 'pa_a': '%s på A-sidan', 'pa_b': '%s på B-sidan',
        'lat_t': '%s – %s · Vreta Sound System', 'lat_desc': '%s med %s: %s på singeln %s (%s), %s, %s BPM. Lyssna och läs texten. AI-skapad musik.',
        'utgiven': 'Utgiven %s', 'manader': ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december'],
    },
    'en': {
        'lang': 'en', 'locale': 'en_GB', 'annat': 'sv', 'annatNamn': 'SV', 'annatAria': 'På svenska',
        'albumen': 'Albums', 'banden': 'Bands', 'musikerna': 'Musicians', 'mixer': 'Mixer', 'start': 'Home',
        'band': 'Band', 'musiker': 'Musician', 'skiva': 'Album', 'skivor': 'Albums',
        'brod': 'You are here', 'nmusiker': lambda n: f'{n} musicians', 'nsanger': lambda n: '1 song' if n == 1 else f'{n} songs',
        'bandets_musiker': 'The musicians in the band', 'bandets_skivor': "The band's albums", 'solvarv_skivor': 'Albums Solvarv plays on',
        'musiken': 'The music', 'pa_vreta': 'At Vreta', 'talang': 'Secret talent', 'karaktar': 'Character and element',
        'spelar_pa': 'Appears on', 'leder': 'Songs %s leads', 'tillagnade': 'Songs for %s',
        'profil': 'Full profile on vretacollective.com', 'profil_kort': 'Profile on vretacollective.com',
        'egen_sida': "Musician's page", 'bandets_sida': "Band's page", 'skivans_sida': "Album's page",
        'sangerna': 'The songs', 'lyssna': 'Listen', 'spelas_in': 'Recording', 'medverkande': 'Credits', 'vand': 'Turn over', 'vand_aria': 'Turn over %s to see credits and lyrics', 'vand_tillbaka': 'Turn back', 'baksida': 'Back of the sleeve',
        'texter': 'The lyrics', 'oppna_skivan': 'Open the album in the player', 'till_banden': 'All bands', 'till_musiker': 'All musicians',
        'till_skivor': 'All albums', 'mixa': 'Mix it yourself', 'tillagnad': 'Dedicated to', 'leds_av': 'leads', 'efter': 'Free interpretation of',
        'lyssna_alla': 'Listen on the whole site', 'ingen_ljud': 'Your browser cannot play the audio.',
        'teamens': "The teams' albums", 'bandens': "The bands' albums", 'under': 'More albums by %s',
        'ai_kort': 'AI-created characters · AI-generated music',
        'hub_band_t': 'The bands – Vreta Sound System', 'hub_band_h': 'Four bands', 'hub_band_l': 'Four bands that borrow musicians, songs and evenings from each other at Vreta in Uppland, Sweden. The musicians are AI-created characters.',
        'hub_mus_t': 'The musicians – Vreta Sound System', 'hub_mus_h': 'Twenty-three voices', 'hub_mus_l': 'The musicians in Solvarv, Karavanen, Ek & Lin and Leonid, from Rotorua to Jokkmokk. All are AI-created characters.',
        'hub_sk_t': 'The albums – Vreta Sound System', 'hub_sk_h': '%s albums', 'hub_sk_l': 'Every album from Vreta Sound System, released and on the way. AI-generated music.',
        'ai_musiker': 'is an AI-created musician in %s on Vreta Sound System.',
        'band_desc': '%s – a band on Vreta Sound System. %s The musicians are AI-created characters.',
        'mus_desc': '%s, %s in %s on Vreta Sound System. %s AI-created character.',
        'sk_desc': '%s (%s) from Vreta Sound System. %s AI-generated music.',
        'ai_bild': 'AI-created image',
        'sigill': 'The sigil is drawn from the instrument and the element.',
        'sida': ['A-side', 'B-side'], 'spar': 'Track %d', 'pa_skivan': '%s on the album %s', 'skivan': 'The album %s', 'fler': 'More songs on the album',
        'lat_desc_skiva': '%s by %s: %s on the album %s (%s), %s, %s BPM. Listen, with lyrics. AI-generated music.', 'singeln': 'The single %s', 'pa_singeln': '%s of the single %s', 'texten': 'The lyrics', 'om_sangen': 'About the song',
        'sangens_sida': "The song's page: lyrics and credits", 'andra_sidan': 'The other side of the single', 'samma_verk': 'Same writer as in the first recording by %s on the album %s. Here the lyrics are shortened and reworked for call and choir.',
        'singel_t': '%s – single by %s (%s) · Vreta Sound System', 'singel_desc': '%s (%s), a single by %s: %s. AI-generated music.', 'och': 'and', 'pa_a': '%s on the A-side', 'pa_b': '%s on the B-side',
        'lat_t': '%s – %s · Vreta Sound System', 'lat_desc': '%s by %s: %s of the single %s (%s), %s, %s BPM. Listen, with lyrics. AI-generated music.',
        'utgiven': 'Released %s', 'manader': ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    },
}

# ---------------------------------------------------------------- data ur sidorna
JS = r"""() => {
 const tmp = document.createElement('div');
 const albums = ALBUMS.map(a => {
   tmp.innerHTML = albumHTML(a);
   const cr = tmp.querySelector('.credits'), hs = cr.querySelectorAll('h4'), ps = cr.querySelectorAll('p');
   return {k:a.k, name:a.name, cat:a.cat, band:a.band||null, under:a.under||null, status:a.status, atmo:a.atmo, tags:a.tags,
     ac:a.ac, bg:a.bg, cd:a.cd||null, singel:!!a.singel, utdatum:a.utdatum||null, latom:a.latom||null, leds:!!a.leds, cover: coverArt(a,1), mini: coverArt(a,1,true), statusrad: statusrad(a),
     tracks: a.tracks.map((i,n) => ({i, titel:SONGS[i][0], bpm:SONGS[i][1], langd:SONGS[i][2], wis:WIS[i], fil:FILES[i], lyr:lyricsHTML(i), version:VERSION_TXT[SONGS[i][3]]||SONGS[i][3]||'', element:DEDI[i][1]||null,
        vem:DEDI[i][0], vemHTML:lankaNamn(DEDI[i][0]), leder:leder(a,i), cd:cdRubrik(a,n), art:songArt(a,i), efter:a.efter?a.efter[n]:null})),
     up: a.up.map(u => ({titel:u[0], vem:u[1]})),
     credits: (a.medv||PERFORMERS).map(([k,v]) => ({roll:k, namn:v})),
     dedRubrik: hs[1] ? hs[1].textContent : '', dedHTML: ps[0] ? ps[0].innerHTML : '', fine: ps[1] ? ps[1].innerHTML : '',
     detaljer: tmp.querySelector('.tdetail').innerHTML };
 });
 const bands = Object.entries(BANDS).map(([k,b]) => ({k, name:b.name, n:b.n, desc:b.desc, tags:b.tags, photo:PHOTO[k], emblem: (document.querySelector(`.bandrad[data-band="${k}"] .band svg`)||{}).outerHTML || ''}));
 const musiker = P.map((p,i) => ({namn:p[0], band:p[1], inst:p[2], fran:p[3], musik:p[4], vreta:p[5], talang:p[6], karaktar:p[7], element:p[8],
     portratt: portrait(p[0]), sigill: sigil(p[0], p[2], p[8]), slug: slug(p[0])}));
 return {albums, bands, musiker, utanProfil: UTAN_PROFIL, teamId: TEAM_ID,
   header: document.querySelector('header.top').outerHTML, footer: document.querySelector('footer').outerHTML};
}"""


def fri_port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p


def hamta_data():
    from playwright.sync_api import sync_playwright
    port = fri_port()
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1'], cwd=PUB,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        time.sleep(1)
        data = {}
        with sync_playwright() as pw:
            b = pw.chromium.launch()
            for sp, vag in (('sv', '/vreta-sound-system/'), ('en', '/vreta-sound-system/en/')):
                pg = b.new_page(); fel = []
                pg.on('pageerror', lambda e: fel.append(str(e)))
                pg.goto(f'http://127.0.0.1:{port}{vag}'); pg.wait_for_timeout(1200)
                data[sp] = pg.evaluate(JS)
                assert not fel, fel
            b.close()
        return data, port, srv
    except Exception:
        srv.terminate(); raise


# ---------------------------------------------------------------- hjälp
def e(s):
    return html.escape(str(s), quote=True)


def slug(n):
    n = unicodedata.normalize('NFKD', n.replace('&', ' '))
    n = ''.join(c for c in n if not unicodedata.combining(c)).lower()
    return re.sub(r'[^a-z0-9]+', '-', n).strip('-')


def bas(sp):
    return '/vreta-sound-system' + ('/en' if sp == 'en' else '')


def kort(vag):
    """Vägen på vretasound.com (middleware.js skriver om den till /vreta-sound-system/...)."""
    v = vag[len('/vreta-sound-system'):] or '/'
    return VSS + v.rstrip('/') if v != '/' else VSS + '/'


def sida(sp, typ, s=None):
    return f"{bas(sp)}/{typ}" + (f"/{s}" if s else '')


def team_id():
    """Profilernas id på vretacollective.com, efter namn (ett id räknas inte alltid fram ur namnet: grace-otieno)."""
    t = (PUB / 'index.html').read_text()
    team = json.loads(re.search(r'const TEAM = (\{.*?\});\n', t, re.S).group(1))
    return {p['name']: p['id'] for p in team['people']}


TEAM = {}


def dela(sp, namn):
    """Delningsbilden: engelska sidor har egna bilder med engelsk text (img/dela/en/)."""
    return f"/vreta-sound-system/img/dela/{'en/' if sp == 'en' else ''}{namn}.jpg"


def profil(sp, namn):
    pid = TEAM.get(namn)
    assert pid, f'Ingen profil på vretacollective.com för {namn}'
    return f"{SITE}{'/en' if sp == 'en' else '/'}#p-{pid}"


KORTA_LANKAR = (
    "<script>/* vretasound.com: korta adresser i länkarna, se middleware.js */"
    "document.addEventListener('DOMContentLoaded',function(){"
    "if(location.hostname!=='vretasound.com')return;"
    "var k=function(v){return v.replace(/^\\/vreta-sound-system(?=\\/|$|#)/,'')||'/'};"
    "document.querySelectorAll('a[href^=\"/vreta-sound-system\"]').forEach(function(a){a.setAttribute('href',k(a.getAttribute('href')))});"
    "});</script>"
)

TEMA = ("<script>/* tema och meny, som på huvudsidan */(function(){var r=document.documentElement,t=document.getElementById('theme'),"
        "m=document.getElementById('menuBtn'),d=document.getElementById('drawer');"
        "function s(v){r.dataset.theme=v;if(t)t.textContent=v==='natt'?t.dataset.g:t.dataset.n;try{localStorage.setItem('vss-tema',v)}catch(e){}}"
        "try{if(localStorage.getItem('vss-tema')==='gryning')s('gryning')}catch(e){}"
        "if(t)t.addEventListener('click',function(){s(r.dataset.theme==='natt'?'gryning':'natt')});"
        "if(m)m.addEventListener('click',function(){var o=!d.classList.contains('open');d.classList.toggle('open',o);m.setAttribute('aria-expanded',o)});"
        "addEventListener('keydown',function(ev){if(ev.key==='Escape'&&d){d.classList.remove('open');m.setAttribute('aria-expanded',false)}});"
        # avsnitten: levande.js visar rubrikerna när avsnittet har .in, som huvudsidans skript sätter där
        "var sek=[].slice.call(document.querySelectorAll('main section, main .sec-head'));"
        "if(!('IntersectionObserver' in window)){sek.forEach(function(x){x.classList.add('in')})}else{"
        "var io=new IntersectionObserver(function(l){l.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}})},{rootMargin:'0px 0px -8% 0px'});"
        "sek.forEach(function(x){io.observe(x)})}"
        "})();</script>")


class Bygge:
    def __init__(self, data):
        self.d = data
        sv = data['sv']
        self.album_slug = {a['k']: slug(a['name']) for a in sv['albums']}
        self.band_slug = {b['k']: slug(b['name']) for b in sv['bands']}
        self.band_k_av_namn = {b['name']: b['k'] for b in sv['bands']}
        self.mus_namn = {m['namn'] for m in sv['musiker']}
        # sångerna på en singel har egna sidor (lat/<namn>); namnet är detsamma på båda språken
        # Varje sång har en egen sida (Mattias 2026-12-24). Delar två sånger titel, som remixen på en teamskiva och den
        # akustiska versionen på Ek & Lin, behåller den första i katalogordning namnet och den senare får skivans namn efter.
        self.lat_slug, tagna = {}, set()
        for a in sv['albums']:
            for t in a['tracks']:
                s = slug(t['titel'])
                if s in tagna:
                    s = f"{s}-{self.album_slug[a['k']]}"
                assert s not in tagna, s
                tagna.add(s); self.lat_slug[t['i']] = s
        self.sidor = []  # (typ, slug) – samma på båda språken

    # ---- länka namn som på huvudsidan, men musikerna får sin egen sida
    def lanka(self, sp, text):
        """Som lankaNamn på huvudsidan: två ord med versal i följd är ett namn (och Team X), ett ensamt ord bara
        om det är hela texten (Virelai). Musikerna länkas till sin egen sida, alla andra till vretacollective.com."""
        D = self.d[sp]

        def lank(n):
            if n in self.mus_namn:
                return f'<a class="pl" href="{sida(sp, "musiker", slug(n))}">{e(n)}</a>'
            if n in D['utanProfil']:
                return e(n)
            tid = D['teamId'].get(n) or ''.join(c for c in unicodedata.normalize('NFD', n) if not unicodedata.combining(c)).lower().replace(' ', '-')
            return f'<a class="pl" href="{SITE}{"/en" if sp == "en" else "/"}#{"" if n.startswith("Team ") else "diskografi-"}{tid}">{e(n)}</a>'
        stor = lambda w: w[:1].isupper()
        bitar = re.split(r'([\w-]+)', text)
        ord_ = [(i, b) for i, b in enumerate(bitar) if i % 2 == 1]
        if len(ord_) == 1 and stor(ord_[0][1]):
            return lank(text.strip())
        ut, i = [], 0
        while i < len(bitar):
            b = bitar[i]
            # namn med tre ord (Grace Achieng Otieno) prövas först, annars länkas bara de två första orden
            if i % 2 == 1 and i + 4 < len(bitar) and bitar[i + 1] == ' ' and bitar[i + 3] == ' ' and (b + ' ' + bitar[i + 2] + ' ' + bitar[i + 4]) in (self.mus_namn | set(D['teamId'])):
                ut.append(lank(b + ' ' + bitar[i + 2] + ' ' + bitar[i + 4])); i += 5; continue
            if i % 2 == 1 and i + 2 < len(bitar) and bitar[i + 1] == ' ' and (b == 'Team' or stor(b)) and stor(bitar[i + 2]):
                ut.append(lank(b + ' ' + bitar[i + 2])); i += 3; continue
            ut.append(e(b)); i += 1
        return ''.join(ut)

    # ---- håll kvar för att dela eller reagera (hall.js): elementet säger själv vad det är
    def hall(self, sp, sak, titel, vag):
        return f' data-hall="{e(sak)}" data-hall-titel="{e(titel)}" data-hall-url="{e(kort(vag) if "#" not in vag else kort(vag.split("#")[0]) + "#" + vag.split("#")[1])}"'

    def hall_lat(self, sp, a, t):
        vag = sida(sp, 'lat', self.lat_slug[t['i']]) if t['i'] in self.lat_slug else sida(sp, 'skiva', self.album_slug[a['k']]) + f'#lat-{t["i"]}'
        return self.hall(sp, 'lat:' + re.sub(r'\.mp3$', '', t['fil']), t['titel'], vag)

    # ---- sidans skal
    def skal(self, sp, typ, s, titel, besk, bild, bildalt, brod, innehall, ld, og='website', head=''):
        T = L[sp]
        vag = sida(sp, typ, s)
        # skivornas egna sidor går att vända och har en spelare med kö; skriptet behövs bara där
        skript = '<script src="/vreta-sound-system/landning.js" defer></script>' if typ == 'skiva' and s else ''
        # bilden till musiken (Patchwerk) på skivornas och sångernas sidor (Mattias 2026-12-24); efter landning.js, vars spelare den läser
        if typ in ('skiva', 'lat') and s:
            skript += '\n<link rel="stylesheet" href="/vreta-sound-system/bild.css"><script src="/vreta-sound-system/bild.js" defer></script>'
        annan = sida(T['annat'], typ, s)
        svv, env = (vag, annan) if sp == 'sv' else (annan, vag)
        D = self.d[sp]
        # huvudsidans meny byter avsnitt med skript; här är det vanliga länkar
        nav = (f'<nav class="nav" aria-label="{e(T["banden"])}">'
               f'<a href="{sida(sp, "skiva")}">{e(T["albumen"])}</a><a href="{sida(sp, "band")}">{e(T["banden"])}</a>'
               f'<a href="{sida(sp, "musiker")}">{e(T["musikerna"])}</a><a href="{bas(sp)}/mixer">{e(T["mixer"])}</a></nav>')
        tema_g, tema_n = ('Gryning', 'Natt') if sp == 'sv' else ('Dawn', 'Night')
        header = (f'<header class="top"><a class="mark" href="{bas(sp)}/">Vreta <i>Sound System</i></a>{nav}'
                  f'<div class="right"><a class="theme lang" href="{annan}" hreflang="{T["annat"]}" lang="{T["annat"]}" aria-label="{e(T["annatAria"])}">{T["annatNamn"]}</a>'
                  f'<button class="theme" id="theme" data-g="{tema_g}" data-n="{tema_n}" aria-label="{"Byt tema" if sp == "sv" else "Change theme"}">{tema_g}</button>'
                  f'<button class="menu-btn" id="menuBtn" aria-label="{"Meny" if sp == "sv" else "Menu"}" aria-expanded="false" aria-controls="drawer"><span></span></button></div></header>'
                  f'<nav class="drawer" id="drawer" aria-label="{"Avsnitt" if sp == "sv" else "Sections"}">'
                  f'<a href="{bas(sp)}/"><i>00</i><b>{e(T["start"])}</b><span>Vreta Sound System</span></a>'
                  f'<a href="{sida(sp, "skiva")}"><i>01</i><b>{e(T["albumen"])}</b><span>{len(D["albums"])}</span></a>'
                  f'<a href="{sida(sp, "band")}"><i>02</i><b>{e(T["banden"])}</b><span>{len(D["bands"])}</span></a>'
                  f'<a href="{sida(sp, "musiker")}"><i>03</i><b>{e(T["musikerna"])}</b><span>{len(D["musiker"])}</span></a>'
                  f'<a href="{bas(sp)}/mixer"><i>04</i><b>{e(T["mixer"])}</b><span>{e(T["mixa"])}</span></a></nav>')
        brodsmulor = [(T['start'], bas(sp) + '/')] + brod
        brodhtml = ''.join((f'<li><a href="{h}">{e(n)}</a></li>' if h else f'<li aria-current="page">{e(n)}</li>') for n, h in brodsmulor)
        ldbrod = {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': i + 1, 'name': n, **({'item': kort(h)} if h else {'item': kort(vag)})}
            for i, (n, h) in enumerate(brodsmulor)]}
        graf = [ldbrod] + (ld or [])
        ldtxt = json.dumps({'@context': 'https://schema.org', '@graph': graf}, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
        footer = D['footer']
        return f"""<!DOCTYPE html>
<html lang="{sp}" data-theme="natt">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(titel)}</title>
<meta name="description" content="{e(besk)}">
<!-- Landningssida, byggd av tools/vss-sidor/bygg.py ur Vreta Sound System-sidans data. Ändra inte för hand. AI-skapat (B-051). {AI} -->
<link rel="canonical" href="{kort(vag)}">
<link rel="alternate" hreflang="sv" href="{kort(svv)}">
<link rel="alternate" hreflang="en" href="{kort(env)}">
<link rel="alternate" hreflang="x-default" href="{kort(svv)}">
<meta property="og:type" content="{og}">
<meta property="og:url" content="{kort(vag)}">
<meta property="og:site_name" content="Vreta Sound System">
<meta property="og:title" content="{e(titel)}">
<meta property="og:description" content="{e(besk)}">
<meta property="og:locale" content="{T['locale']}">
<meta property="og:image" content="{VSS}{bild}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{e(bildalt)}">
<meta name="twitter:card" content="summary_large_image">
{head}<script type="application/ld+json">{ldtxt}</script>
<link rel="stylesheet" href="/fonts/typsnitt.css">
<link rel="stylesheet" href="/vreta-sound-system/vss.css">
<link rel="stylesheet" href="/vreta-sound-system/landning.css">
<link rel="stylesheet" href="/vreta-sound-system/levande.css">
<script src="/vreta-sound-system/levande.js" defer></script>{skript}
<link rel="stylesheet" href="/vreta-sound-system/hall.css">
<script src="/vreta-sound-system/hall.js" defer></script>
{KORTA_LANKAR}
</head>
<body class="lp lp-{typ}">
{header}
<main id="topp">
<nav class="crumbs wrap" aria-label="{e(T['brod'])}"><ol>{brodhtml}</ol></nav>
{innehall}
</main>
{footer}
{TEMA}
</body>
</html>
"""

    # ---- delar
    def albumrad(self, sp, a):
        return (f'<a class="rygg lp-rad"{self.hall(sp, "skiva:" + a["k"], a["name"], sida(sp, "skiva", self.album_slug[a["k"]]))} style="--ac:{a["ac"]}" href="{sida(sp, "skiva", self.album_slug[a["k"]])}">'
                f'<span class="mini">{a["mini"]}</span><span class="t"><span class="nm">{e(a["name"])}</span>'
                f'<span class="meta"><span class="cat">{e(a["cat"])}</span><span class="st"> · {e(a["statusrad"])}</span></span></span>'
                f'<span class="lp-pil" aria-hidden="true">→</span></a>')

    def musikerkort(self, sp, m, band_namn, oppen=True):
        T = L[sp]
        kar, el = karaktar(sp, m)
        alt = (f"{m['namn']} med {m['inst'].lower()} på Vreta. AI-skapad bild." if sp == 'sv'
               else f"{m['namn']} with {m['inst'].lower()} at Vreta. AI-created image.")
        mer = (f'<dl class="more"><dt>{e(T["musiken"])}</dt><dd>{e(m["musik"])}</dd><dt>{e(T["pa_vreta"])}</dt><dd>{e(m["vreta"])}</dd>'
               f'<dt>{e(T["talang"])}</dt><dd>{e(m["talang"])}.</dd><dt>{e(T["karaktar"])}</dt><dd>{e(kar)} · {e(el)}</dd></dl>') if oppen else ''
        return (f'<article class="person{" open" if oppen else ""}" style="--c:var(--{m["band"]})" data-band="{m["band"]}">'
                f'<figure class="ph"><img src="{m["portratt"]}" alt="{e(alt)}" loading="lazy"></figure>'
                f'<div class="pbody">{m["sigill"]}<h3 class="lp-h4"><a href="{sida(sp, "musiker", m["slug"])}">{e(m["namn"])}</a></h3>'
                f'<p class="inst">{e(band_namn)} · {e(m["inst"])}</p><p class="from">{e(m["fran"])}</p>{mer}'
                f'<p class="lp-lankar"><a href="{sida(sp, "musiker", m["slug"])}">{e(T["egen_sida"])}</a>'
                f'<a href="{profil(sp, m["namn"])}">{e(T["profil_kort"])}</a></p></div></article>')

    def latlista(self, sp, a, ankare=True):
        T = L[sp]
        rader = []
        for n, t in enumerate(a['tracks']):
            if t['cd']:
                rader.append(f'<li class="cdrubrik">{e(t["cd"])}</li>')
            vem = (f'{t["vemHTML"]} {e(T["leds_av"])}' if t['leder'] else f'{e(T["tillagnad"])} {t["vemHTML"]}') if t['vem'] else ''
            if t['efter']:
                vem += f' · {e(T["efter"])} {e(t["efter"])}'
            rader.append(
                f'<li class="lp-lat" id="lat-{t["i"]}"{self.hall_lat(sp, a, t)}><div class="track lp-track"><span class="art">{t["art"]}</span>'
                f'<span><span class="tt">{e(t["titel"])}</span><span class="wis">{e(t["wis"])}</span>'
                f'<span class="lp-vem">{vem}</span></span><span class="d">{t["bpm"]} BPM<br>{e(t["langd"])}</span></div>'
                f'<audio class="lp-ljud" controls preload="none" src="/audio/{e(t["fil"])}" aria-label="{e(T["lyssna"])}: {e(t["titel"])}">'
                f'<a href="/audio/{e(t["fil"])}">{e(t["titel"])}</a> – {e(T["ingen_ljud"])}</audio>'
                + (f'<p class="lp-mer lp-latlank"><a href="{sida(sp, "lat", self.lat_slug[t["i"]])}">{e(T["sida"][n] if a["singel"] and n < 2 else t["titel"])} · {e(T["sangens_sida"])}</a></p>' if t['i'] in self.lat_slug else '')
                + '</li>')
        for u in a['up']:
            rader.append(f'<li><div class="track soon"><span class="art" style="opacity:.5">{a["mini"]}</span>'
                         f'<span><span class="tt">{e(u["titel"])}</span></span><span class="d">{e(T["spelas_in"])}</span></div></li>')
        return f'<ul class="tracks lp-tracks">{"".join(rader)}</ul>'

    def bandets_skivor(self, sp, b):
        D = self.d[sp]
        if b['k'] == 'husbandet':
            return [a for a in D['albums'] if not a['band']]
        return [a for a in D['albums'] if a['band'] == b['name']]

    # ---- sidorna
    def band(self, sp, b):
        T, D = L[sp], self.d[sp]
        s = self.band_slug[b['k']]
        mus = [m for m in D['musiker'] if m['band'] == b['k']]
        skivor = self.bandets_skivor(sp, b)
        rubrik = T['solvarv_skivor'] if b['k'] == 'husbandet' else T['bandets_skivor']
        inneh = f"""<section class="lp-hero" style="--c:var(--{b['k']})"><div class="wrap"{self.hall(sp, 'band:' + b['k'], b['name'], sida(sp, 'band', s))}>
  <p class="eyebrow"><b>{e(T['band'])}</b> · Vreta Sound System · {e(T['nmusiker'](len(mus)))}</p>
  <h1>{e(b['name'])}</h1>
  <p class="lead">{e(b['desc'])}</p>
  <p class="atmo-tags">{e(b['tags'])}</p>
</div></section>
<section class="wrap lp-sek"><figure class="fphoto"><div class="ph"><img src="{b['photo'][0]}" alt="{e(b['photo'][1])}" style="object-position:{b['photo'][2]}"></div></figure></section>
<section class="wrap lp-sek"><div class="sec-head"><p class="eyebrow"><b>01</b> · {e(T['musikerna'])}</p><h2>{e(T['bandets_musiker'])}</h2></div>
<div class="people">{''.join(self.musikerkort(sp, m, b['name']) for m in mus)}</div></section>
<section class="wrap lp-sek"><div class="sec-head"><p class="eyebrow"><b>02</b> · {e(T['skivor'])}</p><h2>{e(rubrik)}</h2></div>
<div class="lp-rader">{''.join(self.albumrad(sp, a) for a in skivor)}</div></section>
{self.vidare(sp, [(T['till_banden'], sida(sp, 'band')), (T['lyssna_alla'], bas(sp) + '/#banden'), (T['mixa'], bas(sp) + '/mixer')])}"""
        besk = T['band_desc'] % (b['name'], b['desc'])
        ld = [{'@type': 'MusicGroup', '@id': kort(sida(sp, 'band', s)) + '#band', 'name': b['name'], 'url': kort(sida(sp, 'band', s)),
               'description': besk + ' ' + AI + '.', 'genre': [g.strip() for g in b['tags'].split('·')],
               'recordLabel': {'@id': VSS + '/#label'},
               'member': [{'@type': 'OrganizationRole', 'roleName': m['inst'],
                           'member': {'@type': 'Person', 'name': m['namn'], 'url': kort(sida(sp, 'musiker', m['slug'])),
                                      'description': 'AI-skapad karaktär' if sp == 'sv' else 'AI-created character'}} for m in mus],
               'album': [{'@type': 'MusicAlbum', 'name': a['name'], 'url': kort(sida(sp, 'skiva', self.album_slug[a['k']]))} for a in skivor]}]
        return self.skal(sp, 'band', s, f"{b['name']} – band på Vreta Sound System" if sp == 'sv' else f"{b['name']} – band on Vreta Sound System",
                         besk, dela(sp, f'band-{s}'), b['photo'][1],
                         [(T['banden'], sida(sp, 'band')), (b['name'], None)], inneh, ld)

    def musiker(self, sp, m):
        T, D = L[sp], self.d[sp]
        b = next(x for x in D['bands'] if x['k'] == m['band'])
        bs = self.band_slug[b['k']]
        kar, el = karaktar(sp, m)
        spelar = [a for a in D['albums'] if any(m['namn'] in c['namn'] for c in a['credits'])]
        for a in self.bandets_skivor(sp, b):
            if a not in spelar:
                spelar.append(a)
        leder = [(a, t) for a in D['albums'] for t in a['tracks'] if t['vem'] == m['namn'] and t['leder']]
        till = [(a, t) for a in D['albums'] for t in a['tracks'] if t['vem'] == m['namn'] and not t['leder']]
        till_up = [(a, u) for a in D['albums'] for u in a['up'] if u['vem'] == m['namn']]

        def latrader(par):
            return ''.join(f'<li><a href="{sida(sp, "skiva", self.album_slug[a["k"]])}#lat-{t["i"]}"><b>{e(t["titel"])}</b>'
                           f'<span>{e(a["name"])} · {t["bpm"]} BPM · {e(t["langd"])}</span></a></li>' for a, t in par)
        fornamn = m['namn'].split(' ')[0]
        latsek = ''
        if leder:
            latsek += f'<h3 class="lp-h3">{e(T["leder"] % fornamn)}</h3><ul class="lp-lankrad">{latrader(leder)}</ul>'
        if till or till_up:
            latsek += f'<h3 class="lp-h3">{e(T["tillagnade"] % fornamn)}</h3><ul class="lp-lankrad">{latrader(till)}' + ''.join(
                f'<li><a href="{sida(sp, "skiva", self.album_slug[a["k"]])}"><b>{e(u["titel"])}</b><span>{e(a["name"])} · {e(T["spelas_in"])}</span></a></li>' for a, u in till_up) + '</ul>'
        alt = (f"{m['namn']} med {m['inst'].lower()} på Vreta. AI-skapad bild." if sp == 'sv'
               else f"{m['namn']} with {m['inst'].lower()} at Vreta. AI-created image.")
        inneh = f"""<section class="lp-hero lp-person" style="--c:var(--{m['band']})"><div class="wrap lp-grid">
  <figure class="ph lp-portratt"><img src="{m['portratt']}" alt="{e(alt)}"></figure>
  <div>
    <div class="lp-sigill" title="{e(T['sigill'])}">{m['sigill']}</div>
    <p class="eyebrow"><b>{e(T['musiker'])}</b> · <a href="{sida(sp, 'band', bs)}">{e(b['name'])}</a> · {e(m['inst'])}</p>
    <h1>{e(m['namn'])}</h1>
    <p class="lead">{e(m['fran'])}. {e(m['namn'])} {e(T['ai_musiker'] % b['name'])}</p>
    <dl class="spec lp-spec"><div><dt>{e(T['musiken'])}</dt><dd>{e(m['musik'])}</dd></div><div><dt>{e(T['pa_vreta'])}</dt><dd>{e(m['vreta'])}</dd></div>
    <div><dt>{e(T['talang'])}</dt><dd>{e(m['talang'])}.</dd></div><div><dt>{e(T['karaktar'])}</dt><dd>{e(kar)} · {e(el)}</dd></div></dl>
    <div class="cta"><a class="btn primary" href="{profil(sp, m['namn'])}">{e(T['profil'])}</a><a class="btn" href="{sida(sp, 'band', bs)}">{e(b['name'])}</a></div>
  </div>
</div></section>
<section class="wrap lp-sek"><div class="sec-head"><p class="eyebrow"><b>01</b> · {e(T['skivor'])}</p><h2>{e(T['spelar_pa'])}</h2></div>
<div class="lp-rader">{''.join(self.albumrad(sp, a) for a in spelar)}</div>{latsek}</section>
{self.vidare(sp, [(T['till_musiker'], sida(sp, 'musiker')), (b['name'], sida(sp, 'band', bs)), (T['lyssna_alla'], bas(sp) + '/#banden')])}"""
        besk = T['mus_desc'] % (m['namn'], m['inst'].lower(), b['name'], m['musik'])
        return self.skal(sp, 'musiker', m['slug'],
                         f"{m['namn']} – {m['inst'].lower()} i {b['name']} · Vreta Sound System" if sp == 'sv' else f"{m['namn']} – {m['inst'].lower()} in {b['name']} · Vreta Sound System",
                         besk, dela(sp, f'musiker-{m["slug"]}'), alt,
                         [(T['musikerna'], sida(sp, 'musiker')), (m['namn'], None)], inneh, [])

    def skiva(self, sp, a):
        T, D = L[sp], self.d[sp]
        s = self.album_slug[a['k']]
        bandnamn = a['band'] or 'Solvarv'
        bk = self.band_k_av_namn.get(bandnamn) or next(b['k'] for b in self.d['sv']['bands'] if b['name'] == bandnamn)
        bs = self.band_slug[bk]
        credits = ''.join(f'<div><dt>{e(c["roll"])}</dt><dd>{self.lanka(sp, c["namn"])}</dd></div>' for c in a['credits'])
        under = [x for x in D['albums'] if x['under'] == a['k']]
        over = next((x for x in D['albums'] if x['k'] == a['under']), None) if a['under'] else None
        relaterat = ''
        if under or over:
            relaterat = (f'<section class="wrap lp-sek"><p class="eyebrow">{e(T["under"] % bandnamn)}</p><div class="lp-rader">'
                         + ''.join(self.albumrad(sp, x) for x in (under or [over])) + '</div></section>')
        latsek = (f'<h2 class="lp-h2">{e(T["sangerna"])}</h2>{self.latlista(sp, a)}'
                  f'<p class="lp-mer"><a href="{bas(sp)}/#skiva-{a["k"]}">{e(T["oppna_skivan"])}</a></p>')
        # Skivan går att vända som på huvudsidan: framsidan har omslaget och sångerna, baksidan medverkande och texterna.
        # Utan skript står båda sidorna under varandra, så inget göms för den som inte kan vända (landning.js slår på vändningen).
        inneh = f"""<article class="album lp-vand in" id="skivan" style="--ac:{a['ac']}"><div class="wrap"><div class="flipper">
<div class="face front">
  <section class="lp-hero lp-skiva"><div class="lp-grid"{self.hall(sp, 'skiva:' + a['k'], a['name'], sida(sp, 'skiva', s))}>
    <button class="cover lp-cover" type="button" data-flip aria-label="{e(T['vand_aria'] % a['name'])}">{a['cover']}<span class="hint">{e(T['vand'])}</span></button>
    <div class="ainfo">
      <p class="eyebrow"><b>{e(a['cat'])}</b> · <a href="{sida(sp, 'band', bs)}">{e(bandnamn)}</a> · Vreta Sound System</p>
      <h1 class="lp-albumnamn">{e(a['name'])}</h1>
      <p class="status{'' if a['tracks'] else ' soon'}">{e(a['statusrad'])}</p>
      <p class="atmo">{e(a['atmo'])}</p>
      <p class="atmo-tags">{e(a['tags'])}</p>
    </div>
  </div></section>
  <section class="lp-sek lp-album">{latsek}</section>
</div>
<div class="face back" id="baksida">
  <div class="back-head"><button class="mini" type="button" data-flip aria-label="{e(T['vand_tillbaka'])}">{a['mini']}</button><div><p class="lp-baknamn">{e(a['name'])}</p><p class="eyebrow">{e(a['cat'])} · {e(T['baksida'])}</p></div><button class="turn" type="button" data-flip>{e(T['vand_tillbaka'])}</button></div>
  <div class="liner lp-liner lp-album">
    <div class="credits"><h2 class="lp-h2">{e(T['medverkande'])}</h2><dl>{credits}</dl>
    <h3 class="lp-h3">{e(a['dedRubrik'])}</h3><p class="lp-ded">{a['dedHTML']}</p><p class="fine">{a['fine']}</p></div>
    <div class="tdetail">{re.sub(r'<h4>[^<]*</h4>', f'<h2 class="lp-h2">{e(T["texter"])}</h2>', a['detaljer'], count=1)}</div>
  </div>
</div>
</div></div></article>
{relaterat}
{self.vidare(sp, [(T['till_skivor'], sida(sp, 'skiva')), (bandnamn, sida(sp, 'band', bs)), (T['mixa'], bas(sp) + '/mixer')])}"""
        besk = T['sk_desc'] % (a['name'], a['cat'], a['atmo'].split('. ')[0].rstrip('.') + '.')
        titel = f"{a['name']} ({a['cat']}) – {bandnamn} · Vreta Sound System"
        if a['singel']:
            verk = [t['titel'].split(',')[0] for t in a['tracks']]
            sidor_txt = f" {T['och']} ".join(T[k] % v for k, v in zip(('pa_a', 'pa_b'), verk))
            besk = T['singel_desc'] % (a['name'], a['cat'], bandnamn, sidor_txt)
            titel = T['singel_t'] % (a['name'], bandnamn, a['cat'])
        sekunder = lambda l: (lambda p: f"PT{int(p[0])}M{int(p[1])}S")(l.split(':'))
        ld = [{'@type': 'MusicAlbum', '@id': kort(sida(sp, 'skiva', s)) + '#skiva', 'name': a['name'], 'url': kort(sida(sp, 'skiva', s)),
               'identifier': a['cat'], 'description': a['atmo'] + (' AI-skapad musik. ' if sp == 'sv' else ' AI-generated music. ') + AI + '.',
               'recordLabel': {'@id': VSS + '/#label'}, 'byArtist': {'@type': 'MusicGroup', 'name': bandnamn, 'url': kort(sida(sp, 'band', bs))},
               'albumProductionType': 'https://schema.org/StudioAlbum', 'numTracks': len(a['tracks']) or len(a['up']),
               'track': [{'@type': 'MusicRecording', 'name': t['titel'], 'position': n + 1, 'duration': sekunder(t['langd']),
                          'url': kort(sida(sp, 'lat', self.lat_slug[t['i']])) if t['i'] in self.lat_slug else kort(sida(sp, 'skiva', s)) + f'#lat-{t["i"]}'}
                         for n, t in enumerate(a['tracks'])]}]
        if a['singel']:
            ld[0].update({'albumReleaseType': 'https://schema.org/SingleRelease', 'image': VSS + dela(sp, f'skiva-{s}'), 'inLanguage': 'sv'})
            if a['utdatum']:
                ld[0]['datePublished'] = a['utdatum']
        return self.skal(sp, 'skiva', s, titel, besk,
                         dela(sp, f'skiva-{s}'), f"{T['skiva']}: {a['name']}, {a['cat']}. {T['ai_bild']}.",
                         [(T['albumen'], sida(sp, 'skiva')), (a['name'], None)], inneh, ld, og='music.album' if a['singel'] else 'website')

    # ---- sångens egen sida (bara sångerna på en singel)
    def upphov(self, a):
        """Text och musik ur skivans medverkande (Text/Musik, Lyrics/Music)."""
        c = {x['roll']: x['namn'] for x in a['credits']}
        return c.get('Text') or c.get('Lyrics'), c.get('Musik') or c.get('Music')

    def lat(self, sp, a, n):
        T, D = L[sp], self.d[sp]
        t = a['tracks'][n]
        s, ss = self.lat_slug[t['i']], self.album_slug[a['k']]
        singel = a['singel']
        bandnamn = a['band'] or 'Solvarv'
        bs = self.band_slug[self.band_k_av_namn.get(bandnamn) or next(b['k'] for b in self.d['sv']['bands'] if b['name'] == bandnamn)]
        text, musik = self.upphov(a)
        assert text and musik, f"{a['name']}: skivans medverkande saknar text eller musik"
        verk = t['titel'].split(',')[0] if singel else t['titel']
        sidnamn = T['sida'][n] if singel else T['spar'] % (n + 1)
        skivlank = (T['singeln'] if singel else T['skivan']) % a['name']
        om = (a['latom'] or ['', ''])[n] if singel else ''
        vag, skivvag = sida(sp, 'lat', s), sida(sp, 'skiva', ss)
        manad = (lambda d: f"{int(d[2])} {T['manader'][int(d[1]) - 1]} {d[0]}")(a['utdatum'].split('-')) if a['utdatum'] else ''
        credits = ''.join(f'<div><dt>{e(c["roll"])}</dt><dd>{self.lanka(sp, c["namn"])}</dd></div>' for c in a['credits'])
        # samma rad som på skivsidan: den som leder sången är inte den som den är tillägnad, och julsångerna säger
        # vilken sång de tolkar (Barken 2026-12-24)
        vem = (f'{t["vemHTML"]} {e(T["leds_av"])}' if t['leder'] else f'{e(T["tillagnad"])} {t["vemHTML"]}') if t['vem'] else ''
        if t['efter']:
            vem += f' · {e(T["efter"])} {e(t["efter"])}'
        # noten om textversionen står i skivans detaljer, en <details> per sång i samma ordning som spåren
        delar = re.findall(r'<details>.*?</details>', a['detaljer'], re.S)
        assert len(delar) == len(a['tracks']), a['name']
        not_ = re.search(r'<p class="lnote">.*?</p>', delar[n], re.S)
        not_html = not_.group(0) if not_ else ''
        andra = a['tracks'][1 - n] if singel and len(a['tracks']) == 2 else None
        andra_html = ''
        if andra:
            andra_html = (f'<section class="wrap lp-sek"><p class="eyebrow">{e(T["andra_sidan"])}</p><ul class="tracks lp-tracks"><li class="lp-lat">'
                          f'<a class="track lp-track" href="{sida(sp, "lat", self.lat_slug[andra["i"]])}"><span class="art">{andra["art"]}</span>'
                          f'<span><span class="tt">{e(andra["titel"])}</span><span class="wis">{e(andra["wis"])}</span>'
                          f'<span class="lp-vem">{e(T["sida"][1 - n])}</span></span><span class="d">{andra["bpm"]} BPM<br>{e(andra["langd"])}</span></a></li></ul></section>')
        if not singel and len(a['tracks']) > 1:
            # de andra sångerna på skivan, som länkar till sina sidor
            # utan sångernas bilder: med dem vägde varje sida upp till 300 kB
            rader = ''.join(f'<li><a href="{sida(sp, "lat", self.lat_slug[x["i"]])}"><span class="lp-fn">{i + 1:02d}</span>'
                            f'<span class="tt">{e(x["titel"])}</span><span class="d">{x["bpm"]} BPM · {e(x["langd"])}</span></a></li>'
                            for i, x in enumerate(a['tracks']) if i != n)
            andra_html = f'<section class="wrap lp-sek"><h2 class="eyebrow lp-flerh">{e(T["fler"])}</h2><ol class="lp-fler">{rader}</ol></section>'
        etern = next((x for x in D['albums'] if x['k'] == 'etern'), None) if singel else None
        samma = (f'<p class="fine">{e(T["samma_verk"] % ("Solvarv", etern["name"])).replace(e(etern["name"]), f"""<a class="pl" href="{sida(sp, "skiva", self.album_slug["etern"])}">{e(etern["name"])}</a>""")}</p>'
                 if etern else '')
        fakta = ' · '.join(x for x in ((T['pa_singeln'] if singel else T['pa_skivan']) % (sidnamn, a['name']), t['langd'], f"{t['bpm']} BPM", e(t['version']), T['utgiven'] % manad if manad else '') if x)
        inneh = f"""<article class="lp-latsida" style="--ac:{a['ac']}">
<section class="lp-hero lp-skiva"><div class="wrap"><div class="lp-grid"{self.hall_lat(sp, a, t)}>
  <div class="cover lp-cover" role="img" aria-label="{e(T['skiva'])}: {e(a['name'])}, {e(a['cat'])}. {e(T['ai_bild'])}.">{a['cover']}</div>
  <div class="ainfo">
    <p class="eyebrow"><b>{e(sidnamn)} · {e(a['cat'])}</b> · <a href="{sida(sp, 'band', bs)}">{e(bandnamn)}</a> · Vreta Sound System</p>
    <h1 class="lp-albumnamn">{e(t['titel'])}</h1>
    <p class="status">{fakta}</p>
    {f'<p class="atmo">{e(om)}</p>' if om else ''}
    <p class="atmo-tags">{vem}</p>
    <div class="lp-latspel"><audio class="lp-ljud" controls preload="none" src="/audio/{e(t['fil'])}" aria-label="{e(T['lyssna'])}: {e(t['titel'])}"><a href="/audio/{e(t['fil'])}">{e(t['titel'])}</a> – {e(T['ingen_ljud'])}</audio></div>
    <p class="lp-mer"><a href="{skivvag}">{e(skivlank)}</a></p>
  </div>
</div></div></section>
<section class="wrap lp-sek"><div class="lp-latkort"><div class="liner lp-liner lp-album">
  <div class="credits"><h2 class="lp-h2">{e(T['medverkande'])}</h2><dl>{credits}</dl>{samma}<p class="fine">{a['fine']}</p></div>
  <div class="tdetail"><h2 class="lp-h2">{e(T['texten'])}</h2><p class="q">”{e(t['wis'])}”</p><div class="lyr">{t['lyr']}</div>{not_html}</div>
</div></div></section>
</article>
{andra_html}
{self.vidare(sp, [(skivlank, skivvag), (bandnamn, sida(sp, 'band', bs)), (T['till_skivor'], sida(sp, 'skiva')), (T['mixa'], bas(sp) + '/mixer')])}"""
        m, sek = (int(x) for x in t['langd'].split(':'))
        besk = (T['lat_desc'] if singel else T['lat_desc_skiva']) % (verk, bandnamn, sidnamn, a['name'], a['cat'], t['langd'], t['bpm'])
        # singelns sånger har egna delningsbilder; skivornas sånger delar skivans bild
        bild = dela(sp, f'lat-{s}' if singel else f'skiva-{ss}')
        # flera upphovspersoner står var för sig; Virelai får aldrig stå för text eller musik (regel 23 dec 2026, tests/vss-upphov.test.cjs)
        person = lambda namn: [{'@type': 'Person', 'name': x} for x in re.split(r', | och | and ', namn)]
        assert 'Virelai' not in text + musik
        ld = [{'@type': 'MusicRecording', '@id': kort(vag) + '#inspelning', 'name': t['titel'], 'url': kort(vag), 'duration': f'PT{m}M{sek}S',
               'inLanguage': 'sv', **({'genre': 'Gospel'} if singel else {}), 'image': VSS + bild, 'isAccessibleForFree': True,
               'description': (om + ' ' if om else '') + besk + ' ' + AI + '.',
               'byArtist': {'@type': 'MusicGroup', 'name': bandnamn, 'url': kort(sida(sp, 'band', bs))},
               'inAlbum': {'@type': 'MusicAlbum', '@id': kort(skivvag) + '#skiva', 'name': a['name'], 'url': kort(skivvag), 'identifier': a['cat']},
               'recordingOf': {'@type': 'MusicComposition', 'name': verk, 'inLanguage': 'sv', 'lyricist': person(text), 'composer': person(musik)},
               'audio': {'@type': 'AudioObject', 'contentUrl': VSS + '/audio/' + t['fil'], 'encodingFormat': 'audio/mpeg', 'duration': f'PT{m}M{sek}S'},
               **({'datePublished': a['utdatum']} if a['utdatum'] else {})}]
        head = (f'<meta property="og:audio" content="{VSS}/audio/{e(t["fil"])}">\n<meta property="og:audio:type" content="audio/mpeg">\n'
                f'<meta property="music:duration" content="{m * 60 + sek}">\n<meta property="music:album" content="{kort(skivvag)}">\n'
                f'<meta property="music:album:track" content="{n + 1}">\n'
                + (f'<meta property="music:release_date" content="{a["utdatum"]}">\n' if a['utdatum'] else ''))
        return self.skal(sp, 'lat', s, T['lat_t'] % (t['titel'], bandnamn), besk, bild,
                         f"{sidnamn}: {t['titel']}, {a['cat']}. {T['ai_bild']}." if singel else f"{T['skiva']}: {a['name']}, {a['cat']}. {T['ai_bild']}.",
                         [(T['albumen'], sida(sp, 'skiva')), (a['name'], skivvag), (t['titel'], None)], inneh, ld, og='music.song', head=head)

    def vidare(self, sp, lankar):
        return ('<section class="wrap lp-sek lp-vidare"><div class="cta">'
                + ''.join(f'<a class="btn" href="{h}">{e(n)}</a>' for n, h in lankar) + '</div></section>')

    # ---- översikterna
    def hub(self, sp, typ):
        T, D = L[sp], self.d[sp]
        if typ == 'band':
            rad = ''.join(f"""<article class="lp-bandkort"{self.hall(sp, 'band:' + b['k'], b['name'], sida(sp, 'band', self.band_slug[b['k']]))} style="--c:var(--{b['k']})"><a href="{sida(sp, 'band', self.band_slug[b['k']])}">
  <figure class="fphoto"><div class="ph"><img src="{b['photo'][0]}" alt="{e(b['photo'][1])}" loading="lazy" style="object-position:{b['photo'][2]}"></div></figure>
  <h2>{e(b['name'])}</h2><p class="eyebrow">{e(T['nmusiker'](len([m for m in D['musiker'] if m['band'] == b['k']])))} · {e(b['tags'])}</p><p>{e(b['desc'])}</p></a></article>""" for b in D['bands'])
            t, h, l = T['hub_band_t'], T['hub_band_h'], T['hub_band_l']
            kropp = f'<div class="lp-bandlista">{rad}</div>'
        elif typ == 'musiker':
            namn = {b['k']: b['name'] for b in D['bands']}
            kropp = f'<div class="people">{"".join(self.musikerkort(sp, m, namn[m["band"]], oppen=False) for m in D["musiker"])}</div>'
            t, h, l = T['hub_mus_t'], T['hub_mus_h'], T['hub_mus_l']
        else:
            team = [a for a in D['albums'] if not a['band']]
            bnd = [a for a in D['albums'] if a['band']]
            kropp = (f'<h2 class="lp-h2">{e(T["teamens"])}</h2><div class="lp-rader">{"".join(self.albumrad(sp, a) for a in team)}</div>'
                     f'<h2 class="lp-h2">{e(T["bandens"])}</h2><div class="lp-rader">{"".join(self.albumrad(sp, a) for a in bnd)}</div>')
            t, h, l = T['hub_sk_t'], T['hub_sk_h'] % ORD[sp][len(D['albums'])].capitalize(), T['hub_sk_l']
        inneh = f"""<section class="lp-hero"><div class="wrap"><p class="eyebrow"><b>Vreta Sound System</b> · {e(T['ai_kort'])}</p>
<h1>{e(h)}</h1><p class="lead">{e(l)}</p></div></section>
<section class="wrap lp-sek">{kropp}</section>"""
        namn = {'band': T['banden'], 'musiker': T['musikerna'], 'skiva': T['albumen']}[typ]
        bild = {'band': 'band-solvarv', 'musiker': 'band-karavanen', 'skiva': 'skiva-etern'}[typ]
        return self.skal(sp, typ, None, t, l, dela(sp, bild), T['ai_kort'], [(namn, None)], inneh,
                         [{'@type': 'CollectionPage', 'name': t, 'url': kort(sida(sp, typ)), 'description': l, 'isPartOf': {'@id': VSS + '/#label'}}])

    # ---- skriv allt
    def skriv(self):
        skrivna = []
        for sp in ('sv', 'en'):
            D = self.d[sp]
            jobb = [('band', None, self.hub(sp, 'band')), ('musiker', None, self.hub(sp, 'musiker')), ('skiva', None, self.hub(sp, 'skiva'))]
            jobb += [('band', self.band_slug[b['k']], self.band(sp, b)) for b in D['bands']]
            jobb += [('musiker', m['slug'], self.musiker(sp, m)) for m in D['musiker']]
            jobb += [('skiva', self.album_slug[a['k']], self.skiva(sp, a)) for a in D['albums']]
            jobb += [('lat', self.lat_slug[t['i']], self.lat(sp, a, n)) for a in D['albums'] for n, t in enumerate(a['tracks'])]
            for typ, s, text in jobb:
                p = PUB / sida(sp, typ, s).lstrip('/') / 'index.html'
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_text(text)
                skrivna.append(p)
                if sp == 'sv':
                    self.sidor.append([typ, s])
        # huvudsidorna får adresserna till landningssidorna (raden LANDNING)
        rad = 'const LANDNING = ' + json.dumps({'band': self.band_slug, 'skiva': self.album_slug}, ensure_ascii=False, separators=(',', ':')) + ';'
        for f in (VSSDIR / 'index.html', VSSDIR / 'en' / 'index.html'):
            t = f.read_text()
            t2 = re.sub(r'^const LANDNING = .*;$', lambda _: rad, t, count=1, flags=re.M)
            assert t2.count('const LANDNING = ') == 1
            if t2 != t:
                f.write_text(t2)
        (VSSDIR / 'sidor.json').write_text(json.dumps({
            'om': 'Landningssidorna på vretasound.com, byggda av tools/vss-sidor/bygg.py. Läses av tools/seo/bygg_seo.py och middleware.js-testet. ' + AI,
            'sidor': [f'/{t}' + (f'/{s}' if s else '') for t, s in self.sidor]}, ensure_ascii=False, indent=1) + '\n')
        return skrivna


def stilmall():
    s = (VSSDIR / 'index.html').read_text()
    css = re.search(r'<style>\n?(.*?)</style>', s, re.S).group(1)
    (VSSDIR / 'vss.css').write_text('/* Vreta Sound Systems stilmall, utlyft ur vreta-sound-system/index.html av tools/vss-sidor/bygg.py.\n'
                                    '   Ändra i huvudsidan och kör om skriptet. AI-skapat (B-051). ' + AI + ' */\n' + css)


def delningsbilder(by, port):
    """1200×630 per band, musiker, skiva och översikt, på svenska och engelska, med synlig AI-märkning
    (lärdom från granskningen av PR 129). Sidan laddas från den lokala servern (<base>), så att sajtens typsnitt
    hittas; bilder som redan finns görs inte om."""
    from playwright.sync_api import sync_playwright
    css = (VSSDIR / 'vss.css').read_text()
    ai = {'sv': 'AI-skapad bild', 'en': 'AI-created image'}
    with sync_playwright() as pw:
        br = pw.chromium.launch()
        pg = br.new_page(viewport={'width': 1200, 'height': 630})
        pg.goto(f'http://127.0.0.1:{port}/404.html')  # samma ursprung som typsnitten, annars stoppas de
        for sp in ('sv', 'en'):
            D = by.d[sp]
            ut = VSSDIR / 'img' / 'dela' / ('en' if sp == 'en' else '')
            ut.mkdir(parents=True, exist_ok=True)
            bandnamn = {x['k']: x['name'] for x in D['bands']}
            jobb = []
            for b in D['bands']:
                jobb.append((f"band-{by.band_slug[b['k']]}", b['photo'][0], b['name'], 'Band · Vreta Sound System', None))
            for m in D['musiker']:
                jobb.append((f"musiker-{m['slug']}", m['portratt'], m['namn'], f"{m['inst']} · {bandnamn[m['band']]}", None))
            for a in D['albums']:
                jobb.append((f"skiva-{by.album_slug[a['k']]}", None, a['name'], f"{a['cat']} · {a['band'] or 'Solvarv'}", a['cover']))
                if a['singel']:
                    for n, t in enumerate(a['tracks']):
                        jobb.append((f"lat-{by.lat_slug[t['i']]}", None, t['titel'].split(',')[0], f"{L[sp]['sida'][n]} · {a['band']} · {a['cat']}", a['cover']))
            for namn, bild, titel, rad, svg in jobb:
                fil = ut / f'{namn}.jpg'
                if fil.exists():
                    continue
                vis = (f'<div class="b" style="background-image:url({bild})"></div>' if bild else f'<div class="c">{svg}</div>')
                pg.set_content(f"""<html data-theme="natt"><head><link rel="stylesheet" href="/fonts/typsnitt.css"><style>{css}
html,body{{margin:0;width:1200px;height:630px;overflow:hidden;background:var(--ground)}}
.b{{position:absolute;inset:0 0 0 520px;background-size:cover;background-position:50% 30%}}
.b::after{{content:"";position:absolute;inset:0;background:linear-gradient(90deg,var(--ground) 0,transparent 45%)}}
.c{{position:absolute;top:45px;right:60px;width:540px;height:540px;box-shadow:0 30px 60px -30px #000}} .c svg{{width:100%;height:100%;display:block}}
.t{{position:absolute;left:64px;top:0;bottom:0;width:560px;display:flex;flex-direction:column;justify-content:center}}
.t .k{{font:500 15px/1 var(--f-mono);letter-spacing:.2em;text-transform:uppercase;color:var(--gold)}}
.t h1{{font:italic 500 {84 if len(titel) < 14 else 64}px/.95 var(--f-display);margin:22px 0 18px;color:var(--ink)}}
.t p{{font:400 22px/1.3 var(--f-sans);color:var(--ink-muted);margin:0}}
.ai{{position:absolute;left:64px;bottom:34px;font:500 14px/1.4 var(--f-mono);color:var(--ink);background:rgba(15,12,25,.78);padding:8px 12px;border-radius:8px}}
</style></head><body>{vis}<div class="t"><span class="k">Vreta Sound System</span><h1>{e(titel)}</h1><p>{e(rad)}</p></div>
<div class="ai">{ai[sp]} · {AI}</div></body></html>""", wait_until='networkidle')
                pg.evaluate('document.fonts.ready')
                pg.wait_for_timeout(200)
                assert pg.evaluate("document.fonts.load('italic 500 64px \"Bodoni Moda\"').then(l => l.length > 0 && l.every(f => f.status === 'loaded'))"), 'Bodoni Moda laddades inte'
                pg.screenshot(path=str(fil), type='jpeg', quality=78)
        br.close()


def main():
    TEAM.update(team_id())
    data, port, srv = hamta_data()
    try:
        stilmall()
        by = Bygge(data)
        skrivna = by.skriv()
        ai_sok.skriv(by, VSSDIR)   # llms.txt, llms-full.txt och katalogblocket i huvudsidorna (Mattias 2026-12-24)
        delningsbilder(by, port)
    finally:
        srv.terminate()
    print(f'Landningssidor klara: {len(skrivna)} sidor, {len(by.sidor)} per språk')


if __name__ == '__main__':
    main()
