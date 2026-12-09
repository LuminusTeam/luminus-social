// Väven: designsystem 3.0 och 3.1 Sju färger på sociala sidan (Mattias 2026-12-04: bort med de välvda porträtten,
// djärvare grepp, hamburgermeny, rörelse och symboler, färger inspirerade av gjutjärnsgrytornas emalj).
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
function kontroll(html, css) {
  const r = {};
  const stilSlut = html.indexOf('</style>');
  const lank = html.indexOf('<link rel="stylesheet" href="/css/vaven.css">');
  r.lankad = lank > -1;
  r.laddasEfterInbyggdStil = lank > stilSlut && stilSlut > -1;
  r.rundaPortratt = /\.arch\{[^}]*border-radius:50%/.test(css);
  r.ingaValvbagar = !/999px 999px 0 0/.test(css);
  r.storaPortratt45 = /\.arch\.big[^{]*\{[^}]*aspect-ratio:4\/5/.test(css);
  r.typsnitt = /--f-display:[^;]*Bodoni/.test(css) && /--f-body:[^;]*Instrument Sans/.test(css);
  r.dagOchNatt = /:root[,{]/.test(css) && /(\[data-theme="?(dark|natt)"?\]|prefers-color-scheme:\s*dark)/.test(css);
  r.hamburger = /id="menyBtn"[^>]*aria-expanded="false"[^>]*aria-controls="huvudmeny"/.test(html) && html.includes('<nav class="main" id="huvudmeny"') && /e\.key==='Escape'/.test(html);
  r.nioTeamfarger = ['etern','kallan','myceliet','blomman','lunden','barken','pollen','tradgard','hantverk'].every(t => new RegExp('\\.post\\[data-team="' + t + '"\\]\\{background:var\\(--t-' + t + '\\)').test(css));
  r.symboler = html.includes('<script src="/js/symboler.js"></script>') && html.includes('VCSymboler.sigil(') && html.includes('VCSymboler.helhet(');
  r.lugntLage = /@media \(prefers-reduced-motion:no-preference\)\{[^]*animation:vc-varv/.test(css);
  r.introEnGang = /h\.classList\.add\('vc-intro'\);setTimeout\(\(\)=>h\.classList\.remove\('vc-intro'\)/.test(html) && /\.vc-intro \.poster-h \.rad\{animation:vc-upp/.test(css) && !/\n  \.poster-h \.rad\{animation/.test(css);
  r.affischenBehalls = html.includes('<div class="wrap" id="affisch" hidden></div>') && html.includes('if(arFlode&&!aff.firstChild)aff.innerHTML=posterHero()') && /\n\.post\{animation:none\}/.test(css);
  r.ingenExternResurs = !/https?:\/\//.test(css) && !/@import/.test(css);
  return r;
}
const html = fs.readFileSync('public/index.html', 'utf8');
const css = fs.readFileSync('public/css/vaven.css', 'utf8');
const ut = kontroll(html, css);
ut.aiMarkt = fs.readFileSync(__filename, 'utf8').includes('Direction, Ideas, text and design by MS, editing and generation by AI');
const nytt = JSON.parse(fs.readFileSync('public/data/nytt.json', 'utf8'));
ut.namnbytetLasbart = !nytt.poster.some(p => /Vreta Collective heter nu Vreta Collective/.test(p.titel));
const varianter = [
  [html.replace('<link rel="stylesheet" href="/css/vaven.css">', ''), css],
  [html.replace('<link rel="stylesheet" href="/css/vaven.css">', '').replace('</style>', '</style>').replace(/<style>/, '<link rel="stylesheet" href="/css/vaven.css"><style>'), css],
  [html, css.replace('border-radius:50%', 'border-radius:999px 999px 0 0')],
  [html, css + '\n@import url("https://fonts.example/x.css");'],
  [html.replace('aria-expanded="false" aria-controls="huvudmeny"', ''), css],
  [html.replaceAll("VCSymboler.sigil(", "VCSymboler.x("), css],
  [html, css.replace('.vc-intro .poster-h .rad{animation:vc-upp', '.poster-h .rad{animation:vc-upp')],
  [html.replace('if(arFlode&&!aff.firstChild)aff.innerHTML=posterHero()', 'aff.innerHTML=posterHero()'), css],
];
ut.testetFangar = varianter.every(([h, c]) => !Object.values(kontroll(h, c)).every(Boolean));
ut.ok = Object.values(ut).every(Boolean);
console.log(JSON.stringify(ut));
process.exit(ut.ok ? 0 : 1);
