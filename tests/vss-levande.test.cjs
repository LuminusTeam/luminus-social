// Levande sajt, Vreta Sound System (k-levande-bandet-20261202): rörelselagret på vretasound.com,
// svenska och engelska sidan samt övergången till mixerbordet.
// Det här testet läser bara filerna. Beteendet i webbläsaren provas med tools/vss-levande/prov.py.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
const rot = 'public/vreta-sound-system/';
const js = fs.readFileSync(rot + 'levande.js', 'utf8');
const css = fs.readFileSync(rot + 'levande.css', 'utf8');
const sidor = [rot + 'index.html', rot + 'en/index.html'].map((f) => fs.readFileSync(f, 'utf8'));
const mixer = [rot + 'mixer/index.html', rot + 'en/mixer/index.html'].map((f) => fs.readFileSync(f, 'utf8'));
const MARKNING = 'Direction, Ideas, text and design by MS, editing and generation by AI';

// Alla regler i stilmallen som [väljare, innehåll], utan kommentarer och @keyframes. Innehållet i parenteser tas bort ur väljarna.
function regler(css) {
  const ren = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  const ut = [];
  for (const m of ren.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    let s = m[1].trim();
    if (!s || s.startsWith('@')) continue;
    while (/\([^()]*\)/.test(s)) s = s.replace(/\([^()]*\)/g, '');
    s.split(',').map((d) => d.trim()).filter(Boolean).forEach((d) => ut.push([d, m[2]]));
  }
  return ut;
}
// Det enda som får stå utanför html.lv: lagrets egna element, sidbytet, temabytet och toppens väntan före skriptet.
const UNDER_LV = /^html\.lv(\s|\.lv-|:not|:is)/;
const FRIA = [/^:root$/, /^\.lv-ring$/, /^\.lv-pollen$/, /^::view-transition-(old|new)$/,
  /^html\.lv-tema$/, /^html\.lv-tema \*(::before|::after)?$/, /^html\.lv-tema::view-transition-(old|new)$/,
  /^html:not \.hero \.wrap > \*$/, /^html:not #rings$/];
const sista = (s) => s.split(/[\s>+~]+/).filter(Boolean).pop() || '';

function kontroll(js, css) {
  const r = regler(css);
  const utanKommentarer = css.replace(/\/\*[\s\S]*?\*\//g, '');
  return {
    // Minskad rörelse: skriptet slutar innan .lv sätts, och sidbytet tonar bara utan den inställningen.
    stillaRespekteras: /prefers-reduced-motion: reduce\)'\)\.matches\) return;/.test(js)
      && js.indexOf("prefers-reduced-motion: reduce)').matches) return;") < js.indexOf("classList.add('lv')")
      && css.includes('@media (prefers-reduced-motion: reduce)')
      && /@media \(prefers-reduced-motion: no-preference\) \{\s*@view-transition/.test(css),
    // Utan stilmallen rör skriptet inte sidan.
    kraverStilmallen: js.indexOf("getPropertyValue('--lv-ease').trim()) return;") > 0
      && js.indexOf("getPropertyValue('--lv-ease').trim()) return;") < js.indexOf("classList.add('lv')") && /:root \{[^}]*--lv-ease:/.test(css),
    ingenLagring: !/localStorage|sessionStorage|document\.cookie|indexedDB/.test(js),
    ingetExternt: !/https?:\/\//.test(js) && !/fetch\(|XMLHttpRequest|import\(|sendBeacon|WebSocket/.test(js),
    pausarDold: js.includes('visibilitychange') && /if \(d\.hidden\) return;/.test(js),
    // Granskningen av Looms lager 2 dec: högst en ritslinga, även efter dold och synlig flik.
    enSlinga: /if \(!raf && !d\.hidden\)/.test(js) && /raf = requestAnimationFrame\(rita\)/.test(js) && !/\n\s*requestAnimationFrame\(rita\);/.test(js),
    // Layouten läses en gång per bildruta, både när pekaren rör sig och när sidan skrollar.
    enGangPerBildruta: /if \(!vantar\) vantar = requestAnimationFrame\(flytta\)/.test(js)
      && js.includes("w.addEventListener('scroll', function () { if (!vantar) vantar = requestAnimationFrame(skroll); }, { passive: true });"),
    // Utan skriptet får inget döljas: varje regel står under html.lv, utom den uttryckliga listan.
    alltUnderLv: r.length > 40 && r.every(([s]) => UNDER_LV.test(s) || FRIA.some((f) => f.test(s))),
    // Toppens väntan före skriptet tar slut av sig själv efter 2,5 sekunder.
    vantanTarSlut: utanKommentarer.includes('html:not(.lv) .hero .wrap > *, html:not(.lv) #rings { animation: lv-vanta 2.5s step-end backwards; }')
      && utanKommentarer.includes('@keyframes lv-vanta { from { opacity: 0; } }'),
    // Menyraden ska sitta kvar: ingen regel får sätta position på .top eller header, vilken väg väljaren än tar.
    menyradenSitterKvar: !r.some(([s, b]) => /(^|[^\w-])(header|\.top)(?![\w-])/.test(sista(s)) && /(^|[;\s])position\s*:/.test(b)),
    // will-change bara vid hovring.
    willChangeBaraVidHovring: r.filter(([, b]) => /will-change/.test(b)).every(([s]) => /:hover/.test(s)),
    // Det som göms måste också visas: följden, sidans uppvaknande och bilderna.
    visasIgen: css.includes('html.lv .lv-st.lv-syns { opacity: 1;') && (js.match(/el\.classList\.add\('lv-syns'\)/g) || []).length === 2 && js.includes("rot.classList.add('lv-vaken')")
      && js.includes("t.classList.add('lv-klar')") && js.includes("if (i.complete) i.classList.add('lv-klar')"),
    // Ett temabyte i taget (två övergångar i varandra fällde fliken i granskningen 2 dec).
    ettTemabyteITaget: js.includes('if (pagar) { gammalt(t); return; }') && js.includes('pagar = false;'),
    // Det som glider in i bild är aldrig rullankare. Firefox följde annars glidningen med små skrollsteg, stängde av ankringen
    // och skrev en varning i konsolen, på smal skärm sedan #78 och på bred skärm sedan raderna kom i #103.
    ingaGlidandeAnkare: /html\.lv \.lv-st \{[^}]*overflow-anchor: none;/.test(css),
    // Fällningen av band och skivor: 600 till 1200 ms som texterna, det som fälls ihop går inte att nå under rörelsen
    // och döljs helt efteråt, och det som ritas först när en rad öppnas tas om hand av lagret.
    fallningenMjuk: js.includes('w.vikPanel = function (p, oppna) {') && js.includes('p.inert = !oppna;') && js.split('klamp(450 + h * .35, 600, 1200)').length === 3
      && js.split('if (!oppna) gammal(p, false);').length === 3 && js.includes("d.addEventListener('vss:ritat', function (e) {") && !js.includes('setFilter'),
    // Utskrift: inget av lagret syns, och toppen står kvar även efter skroll.
    utskrift: /@media print[^}]*lv-pollen/.test(css) && /@media print \{[^\n]*html\.lv \.hero \.wrap > \*, html\.lv #rings \{ opacity: 1 !important; translate: none !important;/.test(css),
    // Ingen oskärpa: oskärpa och förflyttning i samma rörelse på rubrikernas ord fällde sidan i WebKit (Safaris motor) vid skroll (funnet 7 dec).
    ingenOskarpa: !/blur\(\s*[\d.]/.test(utanKommentarer) && !/blur\(\s*[\d.]/.test(js),
    aiMarkt: js.includes(MARKNING) && css.includes(MARKNING),
  };
}
const ut = kontroll(js, css);

function sidkontroll(h) {
  const stil = h.indexOf('<link rel="stylesheet" href="/vreta-sound-system/levande.css">');
  const skript = h.indexOf('<script src="/vreta-sound-system/levande.js" defer></script>');
  return {
    // Stilmallen efter sidans egen stil, skriptet med defer i head, och bara en gång.
    laddarLagret: stil > h.indexOf('</style>') && skript > stil && skript < h.indexOf('</head>') && h.split('levande.js" defer').length === 2,
    // Toppens ringar: en enda slinga som nollställs i varje bildruta och vilar ur bild och i dold flik.
    enSlingaIToppen: h.includes('function frame(t){\n  HERO.raf = 0;') && (h.match(/requestAnimationFrame\(frame\)/g) || []).length === 2
      && (h.match(/HERO\.raf = requestAnimationFrame\(frame\)/g) || []).length === 2
      && h.includes('if(!reduce && !HERO.raf && HERO.on && !document.hidden)') && h.includes('document.addEventListener("visibilitychange", HERO.wake)') && h.includes('addEventListener("pageshow", HERO.wake)'),
    // Mobilens adressfält får inte nollställa flödena mitt i en skroll.
    storlekBaraVidAndring: h.includes('if(w === W && h === H && d === dpr) return false;') && h.includes('if(!size()) return;'),
    // Smal skärm: menyknappen ryms, skivorna håller inte sidan bredare än skärmen och långa ord bryts (felen fanns till 2 dec).
    smalSkarm: /@media\(max-width:380px\)\{\.top\{[^}]*\}[^@]*\.menu-btn\{[^}]*flex:none/.test(h)
      && h.includes('.albums,.album,.flipper,.face,.front,.ainfo,.liner,.credits,.tdetail{min-width:0}')
      && /@media\(max-width:380px\)\{\.track>span,\.credits dd,\.tdetail summary b\{overflow-wrap:anywhere;/.test(h),
    // Skivans dolda sida går inte att nå med tangentbordet (sju omslag hade fokusbara knappar bakom aria-hidden till 2 dec).
    glidandeArInteAnkare: /\.rev\{opacity:0;transform:translateY\(22px\);[^}]*overflow-anchor:none\}/.test(h),
    doldSidaInert: h.includes('<div class="face back" aria-hidden="true" inert>')
      && h.includes('al.querySelector(".back").inert = !on; al.querySelector(".front").inert = on;'),
  };
}
const perSida = sidor.map(sidkontroll);
for (const n of Object.keys(perSida[0])) ut[n] = perSida.every((p) => p[n]);
// Inline-koden för ringarna är densamma på båda språken.
const ringkod = (h) => h.slice(h.indexOf('const HERO = window.VSS_HERO'), h.indexOf('// mjuk infasning'));
ut.sammaKodPaBadaSpraken = ringkod(sidor[0]).length > 1500 && ringkod(sidor[0]) === ringkod(sidor[1]);
ut.mixernTonarOver = mixer.every((h) => /@media \(prefers-reduced-motion:no-preference\)\{@view-transition\{navigation:auto\}/.test(h));

// Felvägar: var och en av de här ändringarna ska göra testet rött.
const varianter = [
  [js.replace("matches) return;", 'matches) {}'), css],
  [js.replace("getPropertyValue('--lv-ease').trim()) return;", "getPropertyValue('--lv-ease').trim()) {}"), css],
  [js + '\nlocalStorage.x=1', css],
  [js + '\nfetch("https://x.example")', css],
  [js.replace('if (!raf && !d.hidden)', 'if (!d.hidden)'), css],
  [js.replace('if (!vantar) vantar = requestAnimationFrame(flytta)', 'flytta()'), css],
  [js.replace("w.addEventListener('scroll', function () { if (!vantar) vantar = requestAnimationFrame(skroll); }", "w.addEventListener('scroll', function () { skroll(); }"), css],
  [js.replace("el.classList.add('lv-syns')", ''), css],
  [js.replace("t.classList.add('lv-klar')", ''), css],
  [js.replace('if (pagar) { gammalt(t); return; }', ''), css],
  [js, css.replace(/@media print[^\n]*\n/, '')],
  [js, css.replace('html.lv .hero .wrap > *, html.lv #rings { opacity: 1 !important; translate: none !important; animation: none !important; } ', '')],
  [js, css + '\n.band { opacity: 0; }'],
  [js, css + '\nhtml.lv-fel main { opacity: 0; }'],
  [js, css + '\nhtml:not(.lv) main { opacity: 0; }'],
  [js, css + '\nhtml.lv .top { position: relative; }'],
  [js, css + '\nhtml.lv header { position: relative; }'],
  [js, css + '\nhtml.lv body > header.top { position: sticky; }'],
  [js, css + '\nhtml.lv .band { will-change: transform; }'],
  [js, css.replace('html.lv .lv-st.lv-syns { opacity: 1;', 'html.lv .lv-st.lv-borta { opacity: 1;')],
  [js, css.replace('lv-vanta 2.5s step-end backwards', 'lv-vanta 2.5s step-end both')],
  [js, css.replace('@media (prefers-reduced-motion: no-preference) {', '@media all {')],
  [js, css + '\nhtml.lv .lv-ord .w { filter: blur(6px); }'],
  [js.replace('p.inert = !oppna;', ''), css],
  [js, css.replace(' overflow-anchor: none;', '')],
  [js.replace("d.addEventListener('vss:ritat'", "d.addEventListener('vss:annat'"), css],
  [js.replace('a.onfinish = function () { p.style.overflow = \'\'; if (p._lvA === a) p._lvA = null; if (!oppna) gammal(p, false); };', 'a.onfinish = function () { p.style.overflow = \'\'; };'), css],
];
const fangar = varianter.map(([j, c]) => !Object.values(kontroll(j, c)).every(Boolean));
const sidvarianter = [
  sidor[0].replace('function frame(t){\n  HERO.raf = 0;', 'function frame(t){'),
  sidor[0].replace('if(!size()) return;', 'size();'),
  sidor[0].replace(' inert>', '>'),
  sidor[0].replace(';overflow-anchor:none}', '}'),
  sidor[0].replace('<script src="/vreta-sound-system/levande.js" defer></script>', '<script src="/vreta-sound-system/levande.js"></script>'),
  sidor[0].replace('.albums,.album,.flipper,.face,.front,.ainfo,.liner,.credits,.tdetail{min-width:0}', ''),
];
const sidfangar = sidvarianter.map((h) => !Object.values(sidkontroll(h)).every(Boolean));
ut.testetFangar = fangar.every(Boolean) && sidfangar.every(Boolean);
if (!ut.testetFangar) console.error('Variant som inte fångas:', fangar.indexOf(false), 'sidvariant:', sidfangar.indexOf(false));
ut.ok = Object.values(ut).every(Boolean);
console.log(JSON.stringify(ut));
process.exit(ut.ok ? 0 : 1);
