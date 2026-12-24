// Spelaren på vretasound.com (Mattias 2026-12-24 kl. 07.29): ingen ingång läggs över sidan, en utfällbar panel med
// spellista och uppspelning, en spelsymbol vid varje låt, kontroller under låten som spelas, och låtar som cachas
// hos besökaren. Prövar att delarna finns och hänger ihop på huvudsidorna (sv och en) och landningssidorna.
// Inget nätverk, inga beroenden. Körs även av tests/kor-alla.cjs.
// Direction, Ideas, text and design by MS, editing and generation by AI
const fs = require('fs');
const VSS = 'public/vreta-sound-system';
const AI = 'Direction, Ideas, text and design by MS, editing and generation by AI';
const las = (f) => fs.readFileSync(f, 'utf8');

function kontroll(f) {
  const r = {};
  // 1. ingen ingång: varken markering, stil eller kod, och ett spärrat ljud lämnar sidan tyst utan att kapa första trycket
  r.ingenIngang = [f.sv, f.en, f.vss].every((t) => !/\bentre\b/i.test(t));
  r.tystNarLjudetSparras = [f.sv, f.en].every((t) => {
    const s = (t.match(/async function signature\(\)\{[\s\S]*?\n\}\n/) || [''])[0];
    return s.includes('await play(0);') && s.includes('if(!audio.paused){ fadeIn(); return; }') && !/addEventListener|muted = true/.test(s);
  });
  // 2–5 laddas av båda huvudsidorna, efter håll-skriptet (vars spärr mot tryck efter ett långt håll ska gå först)
  r.laddas = [f.sv, f.en].every((t) => t.includes('<link rel="stylesheet" href="/vreta-sound-system/spelare.css">')
    && t.indexOf('/vreta-sound-system/hall.js" defer') > 0 && t.indexOf('/vreta-sound-system/hall.js" defer') < t.indexOf('/vreta-sound-system/spelare.js" defer'));
  // huvudsidans spelare säger till när något ändras, och spelare.js lyssnar
  r.hangerIhop = [f.sv, f.en].every((t) => /function mark\(\)\{[\s\S]*?document\.dispatchEvent\(new CustomEvent\("vss-spelare"\)\);\n\}/.test(t))
    && f.js.includes('document.addEventListener("vss-spelare"');
  // 2. panelen: knapp i spelaren, kö med ta bort och töm, härnäst, föregående och nästa, plats i sången, Escape
  r.panelen = ['id = "spanel"', 'aria-expanded', 'aria-controls', 'sp-ko', 'sp-harnast', 'data-bort', 'data-rs="tom"', 'data-rs="forra"', 'data-rs="nasta"', 'type="range"', '"Escape"']
    .every((x) => f.js.includes(x)) && /\.spanel\[hidden\]\{display:none\}/.test(f.css);
  // 4. spelsymbolen: ritas på låtens bild, och ett tryck på den spelar direkt utan att raden också lägger låten i kön
  r.spelsymbol = /\.spelare-pa \.track\.song \.art::after\{/.test(f.css) && /\.track\.song\[data-state="playing"\] \.art::after/.test(f.css)
    && f.js.includes('closest(".track.song[data-i] .art"); if(!a) return;\n    e.preventDefault(); e.stopPropagation();')
    && /\.lp-spelare-pa \.lp-lat \.lp-track \.art::after\{/.test(f.lcss) && f.ljs.includes('if(e.target.closest(".art")){');
  // två snabba tryck på symbolen pausar inte, och på smal skärm stängs panelen innan tempot öppnas (Barken 2026-12-24)
  r.tvaTryckPaSymbolen = f.js.includes('if(Date.now() < sparr) return;') && f.js.includes('sparr = Date.now() + 500; direkt(i);')
    && (f.ljs.match(/if\(Date\.now\(\) < sparr\) return;/g) || []).length === 2 && f.ljs.includes('sparr = Date.now() + 500; spela(n);');
  r.tempoBakomPanelen = /if\(matchMedia\("\(max-width:700px\)"\)\.matches\) oppna\(false\);\s*setTimeout\(function\(\)\{ \$\("#tb"\)\.click\(\); \}, 0\);/.test(f.js);
  // 5. kontroller under låten som spelas, på huvudsidan och på landningssidorna
  r.kontrollerUnderLaten = f.js.includes('if(el.nextElementSibling !== rad) el.after(rad);') && f.ljs.includes('if(lat[nu].k.nextElementSibling !== rs) lat[nu].k.after(rs);')
    && [f.css, f.lcss].every((c) => /\.radspelare\{display:grid/.test(c));
  // raden fungerar som förut: en gång i kön, två gånger spelar
  r.radenSomForut = [f.sv, f.en].every((t) => t.includes('tryckI = i; tryckT = setTimeout(() => { tryckT = 0; ettTryck(i); }, 450);'));
  // 3. cachning: ljudfilerna har versionsnamn och får ligga kvar hos besökaren, och bara det som spelas hämtas
  const ljud = (f.vercel.headers || []).find((h) => h.source === '/audio/(.*)');
  r.ljudetCachas = !!ljud && ljud.headers.some((h) => h.key === 'Cache-Control' && /max-age=31536000/.test(h.value) && /immutable/.test(h.value))
    && JSON.parse(f.sv.match(/^const FILES = (\[.*\]);$/m)[1]).every((x) => /-v\d+\.mp3$/.test(x));
  r.hamtarBaraDetSomSpelas = [f.sv, f.en].every((t) => t.includes('audio.preload = "metadata"') && !t.includes('audio.preload = "auto"')) && f.ljs.includes('ljud.preload = "none"');
  r.hjalptext = f.sv.includes('Tryck på spelsymbolen för att spela en sång direkt.') && f.en.includes('Tap the play symbol to play a song right away.')
    && f.ljs.includes('Tryck på spelsymbolen för att spela en sång direkt.') && f.ljs.includes('Tap the play symbol to play a song right away.');
  r.aiMarkt = [f.js, f.css].every((t) => t.includes(AI));
  return r;
}

const f = { sv: las(VSS + '/index.html'), en: las(VSS + '/en/index.html'), js: las(VSS + '/spelare.js'), css: las(VSS + '/spelare.css'),
  ljs: las(VSS + '/landning.js'), lcss: las(VSS + '/landning.css'), vss: las(VSS + '/vss.css'), vercel: JSON.parse(las('vercel.json')) };
const ut = kontroll(f);
const fel = [
  { ...f, en: f.en + '<div class="entre" id="entre"></div>' },
  { ...f, sv: f.sv.replace('if(!audio.paused){ fadeIn(); return; }', 'if(!audio.paused){ fadeIn(); return; }\n  audio.muted = true;') },
  { ...f, sv: f.sv.replace('<script src="/vreta-sound-system/spelare.js" defer></script>', '') },
  { ...f, en: f.en.replace('  document.dispatchEvent(new CustomEvent("vss-spelare"));\n', '') },
  { ...f, js: f.js.replace(/data-bort/g, 'data-x') },
  { ...f, js: f.js.replace('if(!a) return;\n    e.preventDefault(); e.stopPropagation();', 'if(!a) return;') },
  { ...f, lcss: f.lcss.replace(/\.radspelare\{display:grid/, '.x{display:grid') },
  { ...f, ljs: f.ljs.replace('if(lat[nu].k.nextElementSibling !== rs) lat[nu].k.after(rs);', '') },
  { ...f, sv: f.sv.replace('audio.preload = "metadata"', 'audio.preload = "auto"') },
  { ...f, vercel: { ...f.vercel, headers: f.vercel.headers.filter((h) => h.source !== '/audio/(.*)') } },
  { ...f, sv: f.sv.replace('tryckI = i; tryckT = setTimeout(() => { tryckT = 0; ettTryck(i); }, 450);', 'play(i);') },
  { ...f, en: f.en.replace('Tap the play symbol to play a song right away.', '') },
  { ...f, js: f.js.replace('sparr = Date.now() + 500; direkt(i);', 'direkt(i);') },
  { ...f, ljs: f.ljs.replace('sparr = Date.now() + 500; spela(n);', 'spela(n);') },
  { ...f, js: f.js.replace('if(matchMedia("(max-width:700px)").matches) oppna(false);', '') },
];
ut.testetFangar = fel.every((x) => !Object.values(kontroll(x)).every(Boolean));
ut.ok = Object.values(ut).every(Boolean);
console.log(JSON.stringify(ut));
process.exit(ut.ok ? 0 : 1);
