// Levande sajt, Vreta Sound System (k-levande-bandet-20261202): rörelselagret på vretasound.com,
// svenska och engelska sidan samt övergången till mixerbordet.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
const rot = 'public/vreta-sound-system/';
const js = fs.readFileSync(rot + 'levande.js', 'utf8');
const css = fs.readFileSync(rot + 'levande.css', 'utf8');
const sidor = [rot + 'index.html', rot + 'en/index.html'].map((f) => fs.readFileSync(f, 'utf8'));
const mixer = [rot + 'mixer/index.html', rot + 'en/mixer/index.html'].map((f) => fs.readFileSync(f, 'utf8'));
const MARKNING = 'Direction, Ideas, text and design by MS, editing and generation by AI';

// Alla väljare i stilmallen, utan kommentarer, @keyframes och innehållet i parenteser.
function valjare(css) {
  const ren = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  const ut = [];
  for (const m of ren.matchAll(/([^{}]+)\{/g)) {
    let s = m[1].trim();
    if (!s || s.startsWith('@')) continue;
    while (/\([^()]*\)/.test(s)) s = s.replace(/\([^()]*\)/g, '');
    s.split(',').map((d) => d.trim()).filter(Boolean).forEach((d) => ut.push(d));
  }
  return ut;
}
const FRIA = [/^:root$/, /^\.lv-ring$/, /^\.lv-pollen$/, /^::view-transition-(old|new)$/];

function kontroll(js, css) {
  const v = valjare(css);
  return {
    // Minskad rörelse: skriptet slutar innan .lv sätts, och sidbytet tonar bara utan den inställningen.
    stillaRespekteras: /prefers-reduced-motion: reduce\)'\)\.matches\) return;/.test(js)
      && js.indexOf("prefers-reduced-motion: reduce)').matches) return;") < js.indexOf("classList.add('lv')")
      && css.includes('@media (prefers-reduced-motion: reduce)')
      && /@media \(prefers-reduced-motion: no-preference\) \{\s*@view-transition/.test(css),
    ingenLagring: !/localStorage|sessionStorage|document\.cookie|indexedDB/.test(js),
    ingetExternt: !/https?:\/\//.test(js) && !/fetch\(|XMLHttpRequest|import\(|sendBeacon|WebSocket/.test(js),
    pausarDold: js.includes('visibilitychange') && /if \(d\.hidden\) return;/.test(js),
    // Granskningen av Looms lager 2 dec: högst en ritslinga, även efter dold och synlig flik.
    enSlinga: /if \(!raf && !d\.hidden\)/.test(js) && /raf = requestAnimationFrame\(rita\)/.test(js) && !/\n\s*requestAnimationFrame\(rita\);/.test(js),
    // Layouten läses en gång per bildruta när pekaren rör sig.
    pekarenPerBildruta: /if \(!vantar\) vantar = requestAnimationFrame\(flytta\)/.test(js),
    // Utan skriptet får inget döljas: varje regel står under html.lv, utom de få som bara gäller lagrets egna element.
    alltUnderLv: v.length > 40 && v.every((s) => /^html\.lv[\s.:-]/.test(s) || FRIA.some((r) => r.test(s))),
    // Menyraden ska sitta kvar: lagret får aldrig sätta position på den.
    menyradenSitterKvar: !/\.top\s*[,{][^}]*position\s*:/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')),
    utskriftDold: /@media print[^}]*lv-pollen/.test(css),
    aiMarkt: js.includes(MARKNING) && css.includes(MARKNING),
  };
}
const ut = kontroll(js, css);

// Sidorna: stilmallen efter sidans egen stil, skriptet sist, och samma kod på båda språken.
ut.sidornaLaddarLagret = sidor.every((h) => {
  const stil = h.indexOf('<link rel="stylesheet" href="/vreta-sound-system/levande.css">');
  const skript = h.indexOf('<script src="/vreta-sound-system/levande.js" defer></script>');
  return stil > h.indexOf('</style>') && stil < h.indexOf('</head>') && skript > h.lastIndexOf('</script>', skript) && skript > h.indexOf('const HERO = window.VSS_HERO');
});
// Toppens ringar: en enda slinga som vilar ur bild och i dold flik.
ut.enSlingaIToppen = sidor.every((h) => (h.match(/requestAnimationFrame\(frame\)/g) || []).length === 2
  && (h.match(/HERO\.raf = requestAnimationFrame\(frame\)/g) || []).length === 2
  && h.includes('if(!reduce && !HERO.raf && HERO.on && !document.hidden)') && h.includes('document.addEventListener("visibilitychange", HERO.wake)'));
// Mobilens adressfält får inte nollställa flödena mitt i en skroll.
ut.storlekBaraVidAndring = sidor.every((h) => h.includes('if(w === W && h === H && d === dpr) return false;') && h.includes('if(!size()) return;'));
// Smal skärm: menyknappen ryms och skivorna håller inte sidan bredare än skärmen (felet fanns till 2 dec).
ut.smalSkarm = sidor.every((h) => /@media\(max-width:380px\)\{\.top\{[^}]*\}[^@]*\.menu-btn\{[^}]*flex:none/.test(h)
  && h.includes('.albums,.album,.flipper,.face,.front,.ainfo,.liner,.credits,.tdetail{min-width:0}'));
// Skivans dolda sida går inte att nå med tangentbordet (sju omslag hade fokusbara knappar bakom aria-hidden till 2 dec).
ut.doldSidaInert = sidor.every((h) => h.includes('<div class="face back" aria-hidden="true" inert>')
  && h.includes('al.querySelector(".back").inert = !on; al.querySelector(".front").inert = on;'));
ut.mixernTonarOver =mixer.every((h) => /@media \(prefers-reduced-motion:no-preference\)\{@view-transition\{navigation:auto\}/.test(h));

const varianter = [
  [js.replace("matches) return;", 'matches) {}'), css],
  [js + '\nlocalStorage.x=1', css],
  [js + '\nfetch("https://x.example")', css],
  [js.replace('if (!raf && !d.hidden)', 'if (!d.hidden)'), css],
  [js.replace('if (!vantar) vantar = requestAnimationFrame(flytta)', 'flytta()'), css],
  [js, css.replace(/@media print[^\n]*\n/, '')],
  [js, css + '\n.band { opacity: 0; }'],
  [js, css + '\nhtml.lv .top { position: relative; }'],
  [js, css.replace('@media (prefers-reduced-motion: no-preference) {', '@media all {')],
];
const fangar = varianter.map(([j, c]) => !Object.values(kontroll(j, c)).every(Boolean));
ut.testetFangar = fangar.every(Boolean);
if (!ut.testetFangar) console.error('Variant som inte fångas:', fangar.indexOf(false));
ut.ok = Object.values(ut).every(Boolean);
console.log(JSON.stringify(ut));
process.exit(ut.ok ? 0 : 1);
