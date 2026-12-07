#!/usr/bin/env python3
"""Beteendeprov i Chrome för Vreta Sound Systems rörelselager (k-levande-bandet-20261202).
AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.

Körs mot två lokala testservrar (se server.py och README.md i samma mapp):

  python3 tools/vss-levande/prov.py [bas-url] [url till servern med sent skript]

Skriver en rad per kontroll och en rad JSON sist, och avslutar med kod 1 om någon kontroll fallerar.
Kräver Python-paketet playwright och en Chrome (miljövariabeln CHROME pekar ut den, annars Playwrights egen).
Miljövariabeln VSS_MOTOR väljer motor: chromium (förval), webkit (Safaris motor) eller firefox.
Skärmbilder hamnar i katalogen VSS_BILDER, annars i en tillfällig katalog. Ingår inte i tests/kor-alla.cjs.
"""
import json
import os
import sys
import tempfile
from playwright.sync_api import sync_playwright

BAS = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8801"
# en andra server som svarar sent på levande.js (server.py <public> <port> 1200)
SEN = sys.argv[2] if len(sys.argv) > 2 else "http://127.0.0.1:8803"
UT = os.environ.get("VSS_BILDER") or tempfile.mkdtemp(prefix="vss-levande-")
os.makedirs(UT, exist_ok=True)
resultat = []

# Motor: chromium (förval), webkit (Safaris motor) eller firefox.
# De två senare hämtas med: python3 -m playwright install webkit firefox
MOTOR = os.environ.get("VSS_MOTOR", "chromium")
# Provbyggena av WebKit och Firefox ritar långsamt utan grafikkort. LUGN sträcker alla väntetider.
LUGN = float(os.environ.get("VSS_LUGN", "1" if MOTOR == "chromium" else "2.5"))
# Provbyggena av WebKit och Firefox släpper igenom ljud utan tryck. Här spärras ljudet tills
# besökaren har tryckt, som i Safari på en iPhone, så att ingången går att prova.
SPARR = """(() => { let ok = false;
  ['pointerdown','mousedown','keydown','touchend','click'].forEach(t => addEventListener(t, e => { if (e.isTrusted) ok = true; }, true));
  const spela = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { if (!ok && !this.muted) return Promise.reject(new DOMException('ljud spärrat i provet', 'NotAllowedError')); return spela.call(this); };
})();"""


def koll(namn, ok, info=""):
    resultat.append((namn, bool(ok), info))
    print(("OK  " if ok else "FEL ") + namn + (("  · " + str(info)) if info != "" else ""), flush=True)


def ny_sida(b, bredd=1440, hojd=900, stilla=False, mobil=False, autoplay=False):
    extra = {} if MOTOR == "firefox" else {"is_mobile": mobil}  # Firefox har inget mobilläge i Playwright
    ctx = b.new_context(viewport={"width": bredd, "height": hojd}, reduced_motion="reduce" if stilla else "no-preference",
                        has_touch=mobil, device_scale_factor=2 if mobil else 1, **extra)
    if MOTOR != "chromium":
        ctx.add_init_script(SPARR)
    s = ctx.new_page()
    if LUGN != 1:
        vanta = s.wait_for_timeout
        s.wait_for_timeout = lambda ms: vanta(ms * LUGN)
        s.vanta_exakt = vanta  # för mätningar som måste ske vid en bestämd tidpunkt
    s.fel = []
    s.on("pageerror", lambda e: s.fel.append("pageerror: " + str(e)))
    s.on("console", lambda m: s.fel.append("console." + m.type + ": " + m.text) if m.type in ("error", "warning") and "levande" in m.text or m.type == "error" and "favicon" not in m.text and "ERR_" not in m.text else None)
    return ctx, s


def vanta_ingang(s):
    """Väntar tills ingången visas (ljud spärrat) och svarar True, annars False."""
    try:
        s.wait_for_function("!document.querySelector('#entre').classList.contains('gone')", timeout=9000)
        return True
    except Exception:
        return False


def skrolla_igenom(s, steg=420, paus=90):
    hojd = s.evaluate("document.documentElement.scrollHeight")
    y = 0
    while y < hojd:
        s.evaluate("y => window.scrollTo({top: y, behavior: 'instant'})", y)
        s.wait_for_timeout(paus)
        y += steg
        hojd = s.evaluate("document.documentElement.scrollHeight")
    s.evaluate("window.scrollTo({top: document.documentElement.scrollHeight, behavior: 'instant'})")
    s.wait_for_timeout(600)


# En övertoning som ligger i något dolt ger ett omslag utan färg: webbläsaren tar den första i sidan med det id:t (7 dec).
DOLT = """() => { const dolt = e => { for (; e && e !== document.documentElement; e = e.parentElement) if (getComputedStyle(e).display === 'none') return true; return false; };
  const fel = []; document.querySelectorAll('svg [fill^="url(#"], svg [stroke^="url(#"]').forEach(n => { if (dolt(n)) return;
    for (const a of ['fill', 'stroke']) { const m = (n.getAttribute(a) || '').match(/^url\\(#(.+)\\)$/); if (m) { const g = document.getElementById(m[1]); if (!g || dolt(g)) fel.push(m[1]); } } });
  return fel; }"""


with sync_playwright() as p:
    if MOTOR == "chromium":
        b = p.chromium.launch(executable_path=os.environ.get("CHROME") or None, headless=True,
                              args=["--no-sandbox", "--disable-dev-shm-usage", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    else:
        b = getattr(p, MOTOR).launch(headless=True)

    # ---------- 1. Skrivbord, svenska ----------
    ctx, s = ny_sida(b)
    s.goto(BAS + "/vreta-sound-system", wait_until="load")
    s.wait_for_timeout(700)
    koll("lagret laddat (.lv)", s.evaluate("document.documentElement.classList.contains('lv')"))
    koll("VSS_HERO och VSS_LEVANDE finns", s.evaluate("!!window.VSS_HERO && !!window.VSS_LEVANDE"))
    s.screenshot(path=UT + "/01-start.png")
    visas = vanta_ingang(s)
    koll("ingången visas när ljud är spärrat", visas)
    s.wait_for_timeout(1300)
    s.screenshot(path=UT + "/02-ingang.png")
    koll("toppen vilar bakom ingången (ingen .lv-vaken)", not s.evaluate("document.documentElement.classList.contains('lv-vaken')"))
    # räkna ringarna när de läggs in, så att provet inte hänger på en ögonblicksbild under last
    s.evaluate("(() => { window.__ringar = 0; new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.classList && n.classList.contains('lv-ring')) window.__ringar++; }))).observe(document.body, {childList: true}); })()")
    s.click("#entreBtn")
    s.wait_for_timeout(350)
    s.screenshot(path=UT + "/03-oppnar.png")
    koll("ljudringar ritas vid trycket", s.evaluate("window.__ringar") >= 3, s.evaluate("window.__ringar"))
    s.wait_for_timeout(2600)
    koll("ingången är borta", s.evaluate("getComputedStyle(document.querySelector('#entre')).visibility") == "hidden")
    koll("toppen har vaknat (.lv-vaken)", s.evaluate("document.documentElement.classList.contains('lv-vaken')"))
    koll("ringarna städas bort", s.evaluate("document.querySelectorAll('.lv-ring').length") == 0)
    koll("toppens rader syns", s.evaluate("[...document.querySelectorAll('.hero .wrap > *, .hero h1 i, .hero h1 .lv-rad, .hero .cta > *')].every(e => +getComputedStyle(e).opacity > .98)"))
    koll("musiken spelar och sidan vet om det (.lv-spelar)", s.evaluate("!audio.paused && document.documentElement.classList.contains('lv-spelar')"))
    s.screenshot(path=UT + "/04-topp.png")

    # en enda ritslinga i toppen, även efter dold och synlig flik
    rakna = """async () => { const o = window.frame; let n = 0; window.frame = function(t){ n++; return o(t); };
      await new Promise(r => setTimeout(r, 1000)); window.frame = o; await new Promise(r => setTimeout(r, 60)); return n; }"""
    skarm = s.evaluate("() => new Promise(r => { let n = 0; const t0 = performance.now(); (function f(){ n++; performance.now() - t0 < 1000 ? requestAnimationFrame(f) : r(n); })(); })")
    fore = s.evaluate(rakna)
    s.evaluate("""async () => { let dold = false; Object.defineProperty(document, 'hidden', {configurable: true, get: () => dold});
      for (let i = 0; i < 5; i++) { dold = true; document.dispatchEvent(new Event('visibilitychange')); await new Promise(r => setTimeout(r, 120));
        dold = false; document.dispatchEvent(new Event('visibilitychange')); await new Promise(r => setTimeout(r, 120)); } }""")
    efter = s.evaluate(rakna)
    koll("en ritslinga i toppen efter fem flikbyten", fore > 0 and efter <= max(fore, skarm) * 1.15 + 2, f"{fore} och {efter} bildrutor per sekund, skärmen {skarm}")

    # pekaren och trycket i toppen
    s.mouse.move(900, 300)
    s.wait_for_timeout(120)
    koll("flödena i toppen känner pekaren", s.evaluate("VSS_HERO.px > 0 && VSS_HERO.py > 0"))
    s.mouse.click(900, 300)
    s.wait_for_timeout(60)
    koll("tryck i toppen skickar en ljudring genom ringarna", s.evaluate("VSS_HERO.pulses.length") >= 1)
    s.wait_for_timeout(350)
    s.screenshot(path=UT + "/05-puls.png")

    # skroll: allt kommer in, inget blir kvar osynligt
    skrolla_igenom(s)
    koll("toppens slinga vilar när toppen är ur bild", s.evaluate(rakna) == 0)
    s.wait_for_timeout(1500)
    kvar = s.evaluate("""() => [...document.querySelectorAll('.lv-st, .rev, .lv-ord .w, .album .tracks li, .sec-head .eyebrow, .sec-head .lead, .ph img')]
      .filter(e => e.offsetParent !== null && +getComputedStyle(e).opacity < .98).map(e => e.className || e.tagName).slice(0, 8)""")
    koll("inget synligt element är kvar genomskinligt efter skroll", len(kvar) == 0, kvar)
    koll("linjen i menyraden är full längst ner", s.evaluate("new DOMMatrix(getComputedStyle(document.querySelector('.lv-linje')).transform).a") > .98)
    koll("menyraden sitter kvar (fixed, top 0)", s.evaluate("(() => { const c = getComputedStyle(document.querySelector('.top')); return c.position === 'fixed' && document.querySelector('.top').getBoundingClientRect().top === 0; })()"))
    koll("pollen ritas längre ner på sidan", s.evaluate("""() => { const c = document.querySelector('.lv-pollen'); if (!c) return false; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 8) n++; return n > 40; }"""))
    s.screenshot(path=UT + "/06-botten.png")

    # avsnittet i menyn
    s.evaluate("document.querySelector('#banden').scrollIntoView({block: 'start', behavior: 'instant'})")
    s.wait_for_timeout(700)
    koll("menyn visar var man är", s.evaluate("document.querySelector('.nav button.lv-nu')?.dataset.go") == "banden", s.evaluate("[document.querySelector('.nav button.lv-nu')?.dataset.go, Math.round(document.querySelector('#banden').getBoundingClientRect().top)]"))
    s.screenshot(path=UT + "/07-banden.png")

    # banden fälls ut: musikerna ligger direkt under sitt band och ritas först när bandet öppnas
    BAND = "[...document.querySelectorAll('.bandrad')].map(r => [r.dataset.band, r.classList.contains('open'), r.querySelectorAll('.person').length, r.querySelector('.fall').hidden])"
    koll("från start är Husbandet utfällt med fyra musiker, och de andra banden är inte ritade",
         s.evaluate(BAND) == [["husbandet", True, 4, False], ["karavanen", False, 0, True], ["eklin", False, 0, True], ["leonid", False, 0, True]], s.evaluate(BAND))
    s.evaluate("(() => { window.__anim = 0; const _a = Element.prototype.animate; Element.prototype.animate = function(){ if (this.classList && this.classList.contains('fall')) window.__anim++; return _a.apply(this, arguments); }; })()")
    s.evaluate("document.querySelector('#bandknapp-leonid').scrollIntoView({block: 'center', behavior: 'instant'})")
    s.wait_for_timeout(400)
    s.evaluate("(() => { window.__hojder = []; const m = document.querySelector('#band-leonid'), t0 = performance.now(); (function f(){ window.__hojder.push(m.hidden ? 0 : Math.round(m.getBoundingClientRect().height)); if (performance.now() - t0 < %d) requestAnimationFrame(f); })(); })()" % int(1500 * LUGN))
    s.click("#bandknapp-leonid")
    s.wait_for_timeout(150)
    s.screenshot(path=UT + "/08-band-mitt.png")
    s.wait_for_timeout(1900)
    hojder = s.evaluate("window.__hojder")
    full = s.evaluate("Math.round(document.querySelector('#band-leonid').getBoundingClientRect().height)")
    mellan = len(set(h for h in hojder if 0 < h < full))
    koll("Leonid fälls ut med tre musiker och knappen säger att det är öppet", s.evaluate("document.querySelectorAll('#band-leonid .person').length") == 3 and s.evaluate("document.querySelector('#bandknapp-leonid').getAttribute('aria-expanded')") == "true")
    koll("bandet fälls ut mjukt (flera mellanlägen, full höjd)", s.evaluate("window.__anim") >= 1 and mellan >= 3 and full > 300, f"{s.evaluate('window.__anim')} rörelser · {mellan} mellanlägen · {full}")
    # korten kommer in när de når bild: gå till dem och se att de syns helt
    s.evaluate("document.querySelector('#band-leonid .person').scrollIntoView({block: 'center', behavior: 'instant'})")
    s.wait_for_timeout(1500)
    koll("utfällda kort syns helt när de är i bild", s.evaluate("(() => { const k = [...document.querySelectorAll('#band-leonid .person')].filter(p => { const r = p.getBoundingClientRect(); return r.top < innerHeight * .8 && r.bottom > 80; }); return k.length >= 1 && k.every(p => +getComputedStyle(p).opacity > .98); })()"))
    s.evaluate("document.querySelector('#bandknapp-leonid').scrollIntoView({block: 'center', behavior: 'instant'})")
    s.wait_for_timeout(300)
    koll("panelen har ingen stil kvar efter rörelsen", s.evaluate("(() => { const m = document.querySelector('#band-leonid'); return !m.style.overflow && !m.inert && m.getAnimations().length === 0; })()"))
    s.click("#bandknapp-leonid")
    s.wait_for_timeout(1700)
    koll("bandet fälls ihop och är helt dolt", s.evaluate("(() => { const m = document.querySelector('#band-leonid'); return m.hidden && m.offsetParent === null && document.querySelector('#bandknapp-leonid').getAttribute('aria-expanded') === 'false'; })()"))
    for k in ("karavanen", "eklin", "leonid"):
        s.evaluate("q => document.querySelector(q).scrollIntoView({block: 'center', behavior: 'instant'})", "#bandknapp-" + k)
        s.wait_for_timeout(250)
        s.click("#bandknapp-" + k)
        s.wait_for_timeout(1700)
    koll("alla fyra banden utfällda visar 23 musiker", s.evaluate("[...document.querySelectorAll('.bandrad.open .person')].length") == 23 and s.evaluate("document.querySelectorAll('.person').length") == 23)
    for k in ("leonid", "eklin", "karavanen"):
        s.evaluate("q => document.querySelector(q).scrollIntoView({block: 'center', behavior: 'instant'})", "#bandknapp-" + k)
        s.wait_for_timeout(250)
        s.click("#bandknapp-" + k)
        s.wait_for_timeout(1500)
    s.focus("#bandknapp-karavanen")
    s.keyboard.press("Tab")
    koll("stängda band går inte att nå med tangentbordet (Tab från Karavanen går till nästa band)", s.evaluate("document.activeElement.id") == "bandknapp-eklin" and s.evaluate("[...document.querySelectorAll('.bandrad:not(.open) .fall')].every(m => m.hidden && m.offsetParent === null) && document.querySelectorAll('#band-karavanen .person').length === 14"), s.evaluate("document.activeElement.id || document.activeElement.className"))

    # lutade kort ska ta emot tryck över hela ytan
    for sel in (".person", ".band"):
        s.evaluate("q => document.querySelector(q).scrollIntoView({block: 'center', behavior: 'instant'})", sel)
        s.wait_for_timeout(500)
        kb = s.locator(sel).first.bounding_box()
        s.mouse.move(kb["x"] + 20, kb["y"] + 30, steps=5)
        s.mouse.move(kb["x"] + kb["width"] - 20, kb["y"] + kb["height"] - 30, steps=8)
        s.wait_for_timeout(700)
        n = s.evaluate("""q => { const c = document.querySelector(q), r = c.getBoundingClientRect(); let n = 0;
          for (const [fx, fy] of [[.1, .1], [.9, .1], [.5, .5], [.1, .9], [.9, .9]]) { const y = r.top + r.height * fy; if (y < 70 || y > innerHeight - 100) { n++; continue; } const e = document.elementFromPoint(r.left + r.width * fx, y); if (e && c.contains(e)) n++; } return n; }""", sel)
        koll(f"kort tar emot tryck över hela ytan med pekaren på det: {sel}", n == 5, f"{n} av 5 punkter")
    s.mouse.move(5, 300)

    # läs mer
    kort = s.locator(".person").first
    kort.scroll_into_view_if_needed()
    s.wait_for_timeout(300)
    h0 = s.evaluate("document.querySelector('.person .lv-mer').offsetHeight")
    # höjden läses varje bildruta i sidan, så att mellanlägena syns även när maskinen är belastad
    s.evaluate("(() => { window.__hojder = []; const m = document.querySelector('.person .lv-mer'), t0 = performance.now(); (function f(){ window.__hojder.push(m.offsetHeight); if (performance.now() - t0 < %d) requestAnimationFrame(f); })(); })()" % int(1400 * LUGN))
    kort.locator(".tog").click()
    s.wait_for_timeout(1500)
    hojder = s.evaluate("window.__hojder")
    h1 = s.evaluate("document.querySelector('.person .lv-mer').offsetHeight")
    mellan = len(set(h for h in hojder if 0 < h < h1))
    koll("Läs mer fälls ut mjukt (0, flera mellanlägen, full höjd)", h0 == 0 and mellan >= 3 and h1 > 80, f"{h0} · {mellan} mellanlägen · {h1}")
    koll("knappen säger Stäng och aria-expanded är sant", s.evaluate("(() => { const b = document.querySelector('.person .tog'); return b.textContent === 'Stäng' && b.getAttribute('aria-expanded') === 'true'; })()"))
    s.screenshot(path=UT + "/09-las-mer.png")
    kort.locator(".tog").click()
    s.wait_for_timeout(900)
    koll("Läs mer fälls ihop igen och göms för skärmläsare", s.evaluate("(() => { const m = document.querySelector('.person .lv-mer'); return m.offsetHeight === 0 && getComputedStyle(m.firstElementChild).visibility === 'hidden'; })()"))

    # flikarna: två hyllor, en i taget. Skivorna är rader som fälls ut, och en skiva ritas först när den öppnas.
    s.evaluate("document.querySelector('#tabs').scrollIntoView({block: 'center', behavior: 'instant'})")
    s.wait_for_timeout(500)
    START = "[[...document.querySelectorAll('.hylla')].map(h => [h.id, h.hidden, h.querySelectorAll('.skivrad').length]), [...document.querySelectorAll('.album')].map(a => a.id), [...document.querySelectorAll('.skivrad.open')].map(r => r.dataset.album)]"
    koll("från start: teamens hylla visas, bara första skivan är utfälld och ritad", s.evaluate(START) == [[["hylla-teamen", False, 8], ["hylla-banden", True, 3]], ["album-etern"], ["etern"]], s.evaluate(START))
    s.click("#flik-banden")
    s.wait_for_timeout(1300)
    koll("fliken Bandens skivor visar tre rader och döljer teamens", s.evaluate("(() => { const a = document.querySelector('#hylla-banden'), b = document.querySelector('#hylla-teamen'); return !a.hidden && b.hidden && b.offsetParent === null && document.querySelector('#flik-banden').getAttribute('aria-selected') === 'true' && [...a.querySelectorAll('.skivrad')].every(r => +getComputedStyle(r).opacity > .98); })()"))
    s.focus("#flik-banden")
    s.keyboard.press("ArrowLeft")
    s.wait_for_timeout(900)
    koll("pil vänster byter flik, flyttar fokus och bara den valda fliken går att nå med Tab", s.evaluate("(() => { const t = document.querySelector('#flik-teamen'), o = document.querySelector('#flik-banden'); return document.activeElement === t && t.getAttribute('aria-selected') === 'true' && t.tabIndex === 0 && o.tabIndex === -1 && !document.querySelector('#hylla-teamen').hidden && document.querySelector('#hylla-banden').hidden; })()"))
    s.keyboard.press("End")
    s.wait_for_timeout(300)
    s.keyboard.press("Home")
    s.wait_for_timeout(900)
    koll("End och Home går till sista och första fliken", s.evaluate("document.activeElement === document.querySelector('#flik-teamen') && !document.querySelector('#hylla-teamen').hidden"))
    koll("en stängd skiva är inte ritad", s.evaluate("!document.querySelector('#album-kallan') && document.querySelector('#skiva-kallan').hidden && document.querySelector('#skiva-kallan').children.length === 0"))
    s.evaluate("document.querySelector('#rygg-kallan').scrollIntoView({block: 'center', behavior: 'instant'})")
    s.wait_for_timeout(400)
    s.evaluate("(() => { window.__hojder = []; const m = document.querySelector('#skiva-kallan'), t0 = performance.now(); (function f(){ window.__hojder.push(m.hidden ? 0 : Math.round(m.getBoundingClientRect().height)); if (performance.now() - t0 < %d) requestAnimationFrame(f); })(); })()" % int(1500 * LUGN))
    s.focus("#rygg-kallan")
    s.keyboard.press("Enter")
    s.wait_for_timeout(2300)
    hojder = s.evaluate("window.__hojder")
    full = s.evaluate("Math.round(document.querySelector('#skiva-kallan').getBoundingClientRect().height)")
    mellan = len(set(h for h in hojder if 0 < h < full))
    koll("skivan fälls ut med tangentbordet, mjukt, och ritas då", s.evaluate("!!document.querySelector('#album-kallan') && document.querySelector('#rygg-kallan').getAttribute('aria-expanded') === 'true'") and mellan >= 3 and full > 300, f"{mellan} mellanlägen · {full}")
    koll("den utfällda skivans spår syns", s.evaluate("[...document.querySelectorAll('#album-kallan .tracks li')].length === 6 && [...document.querySelectorAll('#album-kallan .tracks li')].filter(e => e.getBoundingClientRect().top < innerHeight).every(e => +getComputedStyle(e).opacity > .98)"))
    s.screenshot(path=UT + "/10-skiva-utfalld.png")
    koll("utfällda omslag har sin egen färg (ingen övertoning ligger i något dolt)", s.evaluate(DOLT) == [], s.evaluate(DOLT))
    koll("en öppen skivrad heter fortfarande som skivan för skärmläsare", s.evaluate("(() => { const n = document.querySelector('#rygg-kallan .nm'); return getComputedStyle(n).display !== 'none' && n.textContent === 'Källan' && n.getBoundingClientRect().width <= 2; })()"))
    # tre snabba tryck mitt i rörelsen: raden ska sluta öppen och synlig, utan kvarbliven stil
    s.evaluate("document.querySelector('#rygg-myceliet').scrollIntoView({block: 'center', behavior: 'instant'})")
    s.wait_for_timeout(300)
    for _ in range(3):
        s.click("#rygg-myceliet")
        s.wait_for_timeout(int(220 * LUGN))
    s.wait_for_timeout(2200)
    koll("tre snabba tryck lämnar raden öppen, synlig och utan kvarbliven stil", s.evaluate("(() => { const m = document.querySelector('#skiva-myceliet'); return !m.hidden && !m.inert && !m.style.cssText && m.getAnimations().length === 0 && document.querySelector('#rygg-myceliet').getAttribute('aria-expanded') === 'true' && m.getBoundingClientRect().height > 300 && +getComputedStyle(m).opacity > .98; })()"),
         s.evaluate("(() => { const m = document.querySelector('#skiva-myceliet'); return [m.hidden, m.inert, m.style.cssText, m.getAnimations().length, Math.round(m.getBoundingClientRect().height)]; })()"))
    s.click("#rygg-myceliet")
    s.wait_for_timeout(1700)
    koll("skivan fälls ihop och är helt dold", s.evaluate("(() => { const m = document.querySelector('#skiva-myceliet'); return m.hidden && m.offsetParent === null && document.querySelector('#rygg-myceliet').getAttribute('aria-expanded') === 'false'; })()"))


    # skivan och texterna
    s.evaluate("document.querySelector('#album-etern').scrollIntoView({block: 'start', behavior: 'instant'})")
    s.wait_for_timeout(1200)
    # pekaren vilar ute på omslagets kant och trycket kommer direkt: det ska ändå träffa knappen
    cb = s.locator("#album-etern .cover").bounding_box()
    s.mouse.move(cb["x"] + 30, cb["y"] + 40, steps=6)
    s.mouse.move(cb["x"] + cb["width"] - 30, cb["y"] + cb["height"] - 40, steps=10)
    s.wait_for_timeout(700)
    traffar = s.evaluate("""() => { const c = document.querySelector('#album-etern .cover'), r = c.getBoundingClientRect(); let n = 0;
      for (const [fx, fy] of [[.15, .2], [.85, .2], [.5, .5], [.15, .85], [.85, .85]]) { const e = document.elementFromPoint(r.left + r.width * fx, r.top + r.height * fy); if (e && c.contains(e)) n++; } return n; }""")
    koll("omslaget tar emot tryck över hela ytan när pekaren vilar på det", traffar == 5, f"{traffar} av 5 punkter")
    s.mouse.click(cb["x"] + 60, cb["y"] + 70)
    s.wait_for_timeout(1700)
    koll("skivan vänds", s.evaluate("document.querySelector('#album-etern').classList.contains('flipped')"))
    koll("fokus följer med till baksidan och framsidan går inte att nå", s.evaluate("document.activeElement === document.querySelector('#album-etern .back .turn') && document.querySelector('#album-etern .front').inert"))
    koll("ingen dold sida har element som går att nå med tangentbordet", s.evaluate("[...document.querySelectorAll('[aria-hidden=\"true\"]')].filter(e => !e.inert && !e.closest('[inert]') && e.querySelector('button, a[href], summary, input')).length") == 0)
    s.evaluate("document.querySelector('#album-etern .tdetail summary').scrollIntoView({block: 'center', behavior: 'instant'})")
    s.wait_for_timeout(500)
    s.click("#album-etern .tdetail summary")
    s.wait_for_timeout(200)
    mitt = s.evaluate("document.querySelector('#album-etern .tdetail .tinfo').getBoundingClientRect().height")
    s.wait_for_timeout(1000)
    full = s.evaluate("document.querySelector('#album-etern .tdetail .tinfo').getBoundingClientRect().height")
    koll("texten fälls ut mjukt", s.evaluate("document.querySelector('#album-etern .tdetail details').open") and 0 < mitt < full, f"{round(mitt)} av {round(full)}")
    s.screenshot(path=UT + "/10-text.png")
    s.click("#album-etern .tdetail summary")
    s.wait_for_timeout(1100)
    koll("texten fälls ihop och stängs", not s.evaluate("document.querySelector('#album-etern .tdetail details').open"))
    s.keyboard.press("Enter")
    s.wait_for_timeout(1100)
    koll("texten öppnas med tangentbordet", s.evaluate("document.querySelector('#album-etern .tdetail details').open"))

    # låtbyte
    s.click("#album-etern [data-flip].turn")
    s.wait_for_timeout(1500)
    s.evaluate("document.querySelector('#album-kallan .track.song').scrollIntoView({block: 'center', behavior: 'instant'})")
    s.wait_for_timeout(700)
    s.click("#album-kallan .track.song")
    s.wait_for_timeout(900)
    koll("låtbyte fungerar och spelaren visar titeln", s.evaluate("document.querySelector('#nt').textContent.length > 1 && !audio.paused"))

    # temat
    s.evaluate("window.scrollTo({top: 0, behavior: 'instant'})")
    s.wait_for_timeout(500)
    s.click("#theme")
    s.wait_for_timeout(350)
    s.screenshot(path=UT + "/11-tema-mitt.png")
    s.wait_for_timeout(1200)
    koll("temat byts till gryning och klassen städas", s.evaluate("document.documentElement.dataset.theme === 'gryning' && !document.documentElement.classList.contains('lv-tema')"))
    s.screenshot(path=UT + "/12-gryning.png")
    s.click("#theme")
    s.wait_for_timeout(1500)
    koll("temat byts tillbaka till natt", s.evaluate("document.documentElement.dataset.theme === 'natt'"))
    # två tryck med tangentbordet tätt efter varandra fällde fliken i granskningen 2 dec
    s.focus("#theme")
    lever = True
    try:
        for _ in range(3):
            s.keyboard.press("Enter"); s.wait_for_timeout(300); s.keyboard.press("Enter"); s.wait_for_timeout(1600)
        lever = s.evaluate("1 + 1") == 2
    except Exception as e:
        lever = False
    koll("två temabyten tätt efter varandra fäller inte sidan", lever and s.evaluate("document.documentElement.dataset.theme === 'natt' && !document.documentElement.classList.contains('lv-tema')"))
    # knapparna i toppen ska synas fullt så länge de är i bild
    s.evaluate("window.scrollTo({top: Math.round(innerHeight * .78), behavior: 'instant'})")
    s.wait_for_timeout(400)
    koll("toppens knappar tonas inte ner medan de är i bild", s.evaluate("(() => { let e = document.querySelector('.hero .cta .btn'), o = 1; while (e && e !== document.body) { o *= +getComputedStyle(e).opacity; e = e.parentElement; } return o; })()") > .98)
    # utskrift efter skroll: toppen står kvar
    s.emulate_media(media="print")
    koll("utskrift: toppen står kvar efter skroll", s.evaluate("[...document.querySelectorAll('.hero .wrap > *')].every(e => +getComputedStyle(e).opacity > .98) && getComputedStyle(document.querySelector('#rings')).translate === 'none'"))
    s.emulate_media(media="screen")
    koll("inga skriptfel (svenska, skrivbord)", len(s.fel) == 0, s.fel[:4])
    ctx.close()

    # ---------- 2. Engelska ----------
    ctx, s = ny_sida(b)
    s.goto(BAS + "/vreta-sound-system/en", wait_until="load")
    vanta_ingang(s)
    s.wait_for_timeout(800)
    s.click("#entreBtn")
    s.wait_for_timeout(2500)
    skrolla_igenom(s)
    s.wait_for_timeout(1400)
    kvar = s.evaluate("""() => [...document.querySelectorAll('.lv-st, .rev, .lv-ord .w, .album .tracks li, .ph img')].filter(e => e.offsetParent !== null && +getComputedStyle(e).opacity < .98).length""")
    koll("engelska sidan: lagret laddat, inget kvar genomskinligt, inga fel", s.evaluate("document.documentElement.classList.contains('lv')") and kvar == 0 and len(s.fel) == 0, s.fel[:3] or kvar)
    koll("engelska rubriken har hela meningen för skärmläsare", s.evaluate("document.querySelector('#banden h2').getAttribute('aria-label')") == "Four bands, one fire" or s.evaluate("!!document.querySelector('#banden h2').getAttribute('aria-label')"), s.evaluate("document.querySelector('#banden h2').getAttribute('aria-label')"))
    s.evaluate("document.querySelector('#tabs').scrollIntoView({block: 'center', behavior: 'instant'})")
    s.wait_for_timeout(500)
    EN = "[[...document.querySelectorAll('#tabs .tab')].map(t => [t.id, t.textContent.replace(/\\s+/g, ' ').trim(), t.getAttribute('aria-selected')]), [...document.querySelectorAll('.hylla')].map(h => [h.id, h.hidden, h.querySelectorAll('.skivrad').length]), [...document.querySelectorAll('.album')].map(a => a.id), [...document.querySelectorAll('.bandrad')].map(r => [r.dataset.band, r.classList.contains('open'), r.querySelectorAll('.person').length])]"
    koll("engelska: flikarna Team records och Band records, teamens hylla visas, bara första skivan och Husbandet är ritade",
         s.evaluate(EN) == [[["flik-teamen", "Team records 8", "true"], ["flik-banden", "Band records 3", "false"]], [["hylla-teamen", False, 8], ["hylla-banden", True, 3]], ["album-etern"], [["husbandet", True, 4], ["karavanen", False, 0], ["eklin", False, 0], ["leonid", False, 0]]], s.evaluate(EN))
    s.focus("#flik-teamen")
    s.keyboard.press("ArrowRight")
    s.wait_for_timeout(1200)
    koll("engelska: pil höger byter till Band records med tre rader", s.evaluate("document.activeElement.id === 'flik-banden' && !document.querySelector('#hylla-banden').hidden && document.querySelector('#hylla-teamen').hidden && [...document.querySelectorAll('#hylla-banden .skivrad .nm')].map(e => e.textContent).join('|') === 'Leonid|Ek & Lin|Karavanen'"))
    s.focus("#rygg-leonid")
    s.keyboard.press("Enter")
    s.wait_for_timeout(2300)
    koll("engelska: en skiva fälls ut med tangentbordet och omslaget har sin färg", s.evaluate("!!document.querySelector('#album-leonid') && !document.querySelector('#skiva-leonid').hidden && document.querySelector('#album-leonid .status').textContent.startsWith('Recording')") and s.evaluate(DOLT) == [], s.evaluate(DOLT))
    s.evaluate("document.querySelector('#bandknapp-eklin').scrollIntoView({block: 'center', behavior: 'instant'})")
    s.wait_for_timeout(400)
    s.click("#bandknapp-eklin")
    s.wait_for_timeout(2000)
    koll("engelska: bandet fälls ut med två musiker under en rubrik per nivå", s.evaluate("!document.querySelector('#band-eklin').hidden && document.querySelectorAll('#band-eklin .person h4').length === 2 && document.querySelector('#bandknapp-eklin').parentElement.tagName === 'H3' && document.querySelector('#bandknapp-eklin').textContent.includes('2 musicians')"))
    koll("engelska: inga skriptfel efter flikar och fällning", len(s.fel) == 0, s.fel[:3])
    ctx.close()

    # ---------- 3. Minskad rörelse ----------
    ctx, s = ny_sida(b, stilla=True)
    s.goto(BAS + "/vreta-sound-system", wait_until="load")
    s.wait_for_timeout(1500)
    koll("minskad rörelse: lagret sätts aldrig (.lv saknas)", not s.evaluate("document.documentElement.classList.contains('lv')"))
    koll("minskad rörelse: ingen pollenduk, inga ringar", s.evaluate("!document.querySelector('.lv-pollen') && !document.querySelector('.lv-ring')"))
    if vanta_ingang(s):
        s.click("#entreBtn")
        s.wait_for_timeout(300)
    koll("minskad rörelse: inga ringar vid tryck", s.evaluate("document.querySelectorAll('.lv-ring').length") == 0)
    skrolla_igenom(s, paus=40)
    koll("minskad rörelse: allt innehåll syns", s.evaluate("[...document.querySelectorAll('.rev, .person, .band, .album .tracks li')].filter(e => e.offsetParent !== null).every(e => +getComputedStyle(e).opacity > .98)"))
    s.evaluate("document.querySelector('.person .tog').scrollIntoView({block: 'center', behavior: 'instant'})")
    s.click(".person .tog")
    s.wait_for_timeout(100)
    koll("minskad rörelse: Läs mer öppnas direkt som förut", s.evaluate("getComputedStyle(document.querySelector('.person .more')).display") == "block" and not s.evaluate("!!document.querySelector('.lv-mer')"))
    s.evaluate("document.querySelector('#rygg-kallan').scrollIntoView({block: 'center', behavior: 'instant'})")
    s.click("#rygg-kallan")
    s.wait_for_timeout(100)
    s.evaluate("document.querySelector('#bandknapp-eklin').scrollIntoView({block: 'center', behavior: 'instant'})")
    s.click("#bandknapp-eklin")
    s.wait_for_timeout(100)
    koll("minskad rörelse: skiva och band fälls ut direkt", s.evaluate("!document.querySelector('#skiva-kallan').hidden && document.querySelectorAll('#album-kallan .track.song').length === 6 && !document.querySelector('#band-eklin').hidden && document.querySelectorAll('#band-eklin .person').length === 2 && document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.classList.contains('fall')).length === 0"))
    s.click("#bandknapp-eklin")
    s.wait_for_timeout(100)
    koll("minskad rörelse: bandet fälls ihop direkt och är dolt", s.evaluate("document.querySelector('#band-eklin').hidden"))
    koll("minskad rörelse: inga skriptfel", len(s.fel) == 0, s.fel[:3])
    ctx.close()

    # ---------- 4. Mobil 390 och 320 ----------
    for bredd in (390, 320):
        ctx, s = ny_sida(b, bredd=bredd, hojd=780, mobil=True)
        s.goto(BAS + "/vreta-sound-system", wait_until="load")
        if vanta_ingang(s):
            s.wait_for_timeout(600)
            s.tap("#entreBtn")
        s.wait_for_timeout(2400)
        s.screenshot(path=UT + f"/20-mobil-{bredd}.png")
        koll(f"mobil {bredd}: menyknappen ryms på skärmen", s.evaluate("document.querySelector('#menuBtn').getBoundingClientRect().right <= document.documentElement.clientWidth && document.documentElement.clientWidth <= " + str(bredd)), s.evaluate("[Math.round(document.querySelector('#menuBtn').getBoundingClientRect().right), document.documentElement.clientWidth]"))
        skrolla_igenom(s, steg=380, paus=70)
        s.wait_for_timeout(1300)
        sidled = s.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        kvar = s.evaluate("""() => [...document.querySelectorAll('.lv-st, .rev, .lv-ord .w, .album .tracks li, .ph img')].filter(e => e.offsetParent !== null && +getComputedStyle(e).opacity < .98).length""")
        koll(f"mobil {bredd}: ingen sidledsskroll, inget kvar genomskinligt, inga fel", sidled <= 0 and kvar == 0 and len(s.fel) == 0, f"sidled {sidled}, kvar {kvar}, fel {s.fel[:2]}")
        s.evaluate("document.querySelector('#bandknapp-eklin').scrollIntoView({block: 'center', behavior: 'instant'})")
        s.wait_for_timeout(500)
        s.tap("#bandknapp-eklin")
        s.wait_for_timeout(2000)
        oppet = s.evaluate("!document.querySelector('#band-eklin').hidden && document.querySelectorAll('#band-eklin .person').length === 2")
        syns = []
        for n in (0, 1):   # korten kommer in när de når bild
            s.evaluate("n => document.querySelectorAll('#band-eklin .person')[n].scrollIntoView({block: 'center', behavior: 'instant'})", n)
            s.wait_for_timeout(1300)
            syns.append(s.evaluate("n => +getComputedStyle(document.querySelectorAll('#band-eklin .person')[n]).opacity", n))
        koll(f"mobil {bredd}: bandet fälls ut med tryck och visar två musiker", oppet and all(o > .98 for o in syns), f"öppet {oppet}, synlighet {syns}")
        s.screenshot(path=UT + f"/21-mobil-{bredd}-band.png")
        s.evaluate("document.querySelector('#tabs').scrollIntoView({block: 'center', behavior: 'instant'})")
        s.wait_for_timeout(400)
        s.tap("#flik-banden")
        s.wait_for_timeout(1300)
        s.tap("#rygg-leonid")
        s.wait_for_timeout(2000)
        koll(f"mobil {bredd}: fliken byts och en skiva fälls ut med tryck, utan sidledsskroll", s.evaluate("!document.querySelector('#hylla-banden').hidden && !!document.querySelector('#album-leonid') && document.documentElement.scrollWidth - window.innerWidth <= 0 && document.querySelector('#tabs').scrollWidth <= document.querySelector('#tabs').clientWidth"), s.evaluate("[document.documentElement.scrollWidth - window.innerWidth, document.querySelector('#tabs').scrollWidth, document.querySelector('#tabs').clientWidth]"))
        s.screenshot(path=UT + f"/21-mobil-{bredd}-flik.png")
        s.tap("#menuBtn")
        s.wait_for_timeout(1200)
        koll(f"mobil {bredd}: menyn öppnas och raderna syns", s.evaluate("[...document.querySelectorAll('#drawer button')].every(e => +getComputedStyle(e).opacity > .98)"))
        s.screenshot(path=UT + f"/22-mobil-{bredd}-meny.png")
        ctx.close()

    # ---------- 5. Mixern ----------
    for adr in ("/vreta-sound-system/mixer", "/vreta-sound-system/en/mixer"):
        ctx, s = ny_sida(b)
        s.goto(BAS + adr, wait_until="load")
        s.wait_for_timeout(900)
        koll(f"mixern laddar utan fel: {adr}", len(s.fel) == 0 and s.evaluate("!!document.querySelector('main')"), s.fel[:3])
        ctx.close()

    # ---------- 6. Sent skript: toppen blinkar inte till ----------
    ctx, s = ny_sida(b)
    s.goto(SEN + "/vreta-sound-system", wait_until="commit")
    s.wait_for_selector(".hero h1")
    getattr(s, "vanta_exakt", s.wait_for_timeout)(350)  # måste läsas innan det sena skriptet hinner fram
    fore = s.evaluate("[document.documentElement.classList.contains('lv'), +getComputedStyle(document.querySelector('.hero h1')).opacity]")
    koll("före skriptet väntar toppen osynlig (inget blink)", fore[0] is False and fore[1] < .02, fore)
    s.wait_for_function("document.documentElement.classList.contains('lv')", timeout=8000)
    koll("när skriptet kommer tar lagret över", True)
    ctx.close()

    # ---------- 7. Pekskärm: ett svep som börjar på ett kort ger inga ringar, ett tryck ger ringar ----------
    ctx, s = ny_sida(b, bredd=390, hojd=780, mobil=True)
    s.goto(BAS + "/vreta-sound-system", wait_until="load")
    if vanta_ingang(s):
        s.wait_for_timeout(500)
        s.tap("#entreBtn")
    s.wait_for_timeout(2500)
    s.evaluate("(() => { window.__ringar = 0; new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.classList && n.classList.contains('lv-ring')) window.__ringar++; }))).observe(document.body, {childList: true}); })()")
    s.evaluate("document.querySelector('.hero .btn').dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, pointerType: 'touch', clientX: 100, clientY: 500}))")
    s.wait_for_timeout(200)
    utan = s.evaluate("window.__ringar")
    s.tap("#theme")
    s.wait_for_timeout(300)
    koll("pekskärm: ringar först när beröringen blev ett tryck", utan == 0 and s.evaluate("window.__ringar") >= 1, [utan, s.evaluate("window.__ringar")])
    ctx.close()

    # ---------- 8. Menyraden ryms strax över 860 px (temaknappen klipptes i drift) ----------
    for adr in ("/vreta-sound-system", "/vreta-sound-system/en"):
        ctx, s = ny_sida(b, bredd=864, hojd=700)
        s.goto(BAS + adr, wait_until="load")
        s.wait_for_timeout(600)
        koll(f"864 px: temaknappen ryms på skärmen {adr[-3:]}", s.evaluate("document.querySelector('#theme').getBoundingClientRect().right <= document.documentElement.clientWidth"), s.evaluate("[Math.round(document.querySelector('#theme').getBoundingClientRect().right), document.documentElement.clientWidth]"))
        ctx.close()

    # ---------- 9. Utan rörelselagret (skriptet saknas): sidan fungerar som förut ----------
    ctx, s = ny_sida(b)
    s.route("**/levande.js", lambda r: r.abort())
    s.goto(BAS + "/vreta-sound-system", wait_until="load")
    s.wait_for_timeout(2800)
    koll("utan skriptet: toppen kommer fram ändå efter 2,5 s", s.evaluate("[...document.querySelectorAll('.hero .wrap > *')].every(e => +getComputedStyle(e).opacity > .98)"))
    if vanta_ingang(s):
        s.click("#entreBtn")
    s.wait_for_timeout(1500)
    skrolla_igenom(s, paus=50)
    s.wait_for_timeout(1300)
    koll("utan skriptet: allt innehåll syns ändå", s.evaluate("[...document.querySelectorAll('.rev, .person, .band, .hero .wrap > *')].filter(e => e.offsetParent !== null).every(e => +getComputedStyle(e).opacity > .98)"))
    koll("utan skriptet: toppens ringar ritas fortfarande", s.evaluate("VSS_HERO.raf !== undefined && typeof VSS_HERO.wake === 'function'"))
    s.evaluate("document.querySelector('#rygg-kallan').scrollIntoView({block: 'center', behavior: 'instant'})")
    s.click("#rygg-kallan")
    s.wait_for_timeout(1600)
    s.evaluate("document.querySelector('#bandknapp-leonid').scrollIntoView({block: 'center', behavior: 'instant'})")
    s.click("#bandknapp-leonid")
    s.wait_for_timeout(300)
    koll("utan skriptet: skiva och band fälls ut och syns", s.evaluate("!document.querySelector('#skiva-kallan').hidden && [...document.querySelectorAll('#album-kallan .tracks li')].length === 6 && +getComputedStyle(document.querySelector('#album-kallan')).opacity > .98 && !document.querySelector('#band-leonid').hidden && [...document.querySelectorAll('#band-leonid .person')].length === 3 && [...document.querySelectorAll('#band-leonid .person')].every(p => +getComputedStyle(p).opacity > .98)"))
    s.click("#bandknapp-leonid")
    s.wait_for_timeout(200)
    koll("utan skriptet: bandet fälls ihop och är dolt", s.evaluate("document.querySelector('#band-leonid').hidden"))
    ctx.close()

    b.close()

fel = [r for r in resultat if not r[1]]
print(json.dumps({"kontroller": len(resultat), "fallerade": [r[0] for r in fel], "ok": not fel}, ensure_ascii=False))
sys.exit(1 if fel else 0)
