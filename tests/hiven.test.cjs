// Hiven (/hiven) och Vretas plan i skymningen (Mattias 2026-12-29).
// Sidan: egen fristående sida utan externa resurser, med textversion av bilden, paus och hänsyn till minska rörelse,
// och en rad om att ljuspunkterna inte är meddelanden i realtid. Data: public/data/hiven.json stämmer med symbolerna
// och relationskartan. Planen: rummen ligger kvar, rörelsen ritas bara utan minska rörelse, inga externa anrop.
// Testet ser inte hur bilden ser ut eller om rörelsen går mjukt; det prövas i webbläsare.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
const utanSeo = require('./seo-block.cjs');
const AI = 'Direction, Ideas, text and design by MS, editing and generation by AI';
function kontroll(html, js, data, sym, plan) {
  const r = {};
  const kod = js.replace(/\/\*[\s\S]*?\*\//g, '');
  r.sidanFinns = /<html lang="sv">/.test(html) && /<h1>Hiven<\/h1>/.test(html) && html.includes('class="hoppa" href="#innehall"');
  r.ingaExternaResurser = !/https?:\/\//.test(html.replace(/<!--[\s\S]*?-->/g, '')) && !/https?:\/\//.test(kod);
  r.ingenLagring = !/localStorage|sessionStorage|document\.cookie|indexedDB/.test(kod);
  r.bildenHarText = /<canvas id="hiven-duk" role="img" aria-label="[^"]{80,}"/.test(html) && html.includes('id="hiven-lista"') && html.includes('id="hiven-principer"');
  r.arligOmLjuspunkterna = html.includes('inte enskilda meddelanden i realtid');
  r.pausOchStilla = html.includes('id="hiven-paus"') && kod.includes("prefers-reduced-motion: reduce") && kod.includes('paus = stilla') && kod.includes('d.hidden');
  r.uppdragBerattasSomText = /id="hiven-logg" role="status" aria-live="polite"/.test(html) && kod.includes("logg.textContent");
  r.texterEscapas = (kod.match(/esc\(p\.namn\)/g) || []).length >= 1 && kod.includes('esc(T.t.samordnare)');
  r.verkligPerson = /Mattias Seger[^<]*verklig person/.test(html);
  const namn = data.team.map((t) => t.namn);
  r.nioTeam = namn.length === 9 && namn.every((t) => sym.personer.some((p) => (p.teams || []).includes(t)));
  r.antalStammer = data.team.every((t) => t.antal === sym.personer.filter((p) => (p.teams || []).includes(t.namn)).length) && data.personer.length >= sym.personer.length && data.direktkanaler === data.personer.length;
  r.kanalerOchPrinciper = data.team.every((t) => t.samordnare && /^#[0-9A-Fa-f]{6}$/.test(t.farg)) && data.principer.length === 21 && data.principer.every((p) => p.namn && p.fraga) && !!data.hive.purpose;
  r.kedjanFinns = data.kedja.length === 7 && data.kedja.every((k) => namn.includes(k.team) && html.includes(k.team + ' ' + k.gor));
  r.planRummenKvar = ['motesplatsen', 'orangeriet', 'verkstaderna', 'cafeet', 'koken', 'odlingen', 'dammen', 'andligheten', 'boendet'].every((k) => new RegExp(k + ': \\{ namn: ').test(plan)) &&
    ['Mötesplatsen', 'Orangeriet', 'Verkstäderna', 'Caféet', 'Köket', 'Boendet', 'Odlingen', 'Dammen', 'Andligheten'].every((n) => plan.includes(n));
  r.planGarAttPausa = plan.includes('pauseAnimations()') && plan.includes('Pausa rörelsen i bilden');
  r.fonsterandringIStilla = kod.includes('karna.x = cx; karna.y = cy;') && kod.includes('f.x += f.T.x - g[0]');
  r.planStillaUtanRorelse = plan.includes("return stilla ? '' : '<animate attributeName") && plan.includes("s += stilla ? '' : stigar.map");
  return r;
}
const html = utanSeo(fs.readFileSync('public/hiven.html', 'utf8'));
const js = fs.readFileSync('public/js/hiven.js', 'utf8');
const data = JSON.parse(fs.readFileSync('public/data/hiven.json', 'utf8'));
const sym = JSON.parse(fs.readFileSync('public/data/team-symboler.json', 'utf8'));
const plan = fs.readFileSync('public/js/kartor.js', 'utf8');
const ut = kontroll(html, js, data, sym, plan);
ut.sidkarta = utanSeo(fs.readFileSync('public/sidkarta.html', 'utf8')).includes('href="/hiven"');
ut.aiMarkt = html.includes('<span lang="en">' + AI + '</span>') && js.includes(AI) && data.ai === AI && fs.readFileSync(__filename, 'utf8').includes(AI);
const utanRad = JSON.parse(JSON.stringify(data)); utanRad.team[0].antal += 1;
const varianter = [
  [html.replace('inte enskilda meddelanden i realtid', 'i realtid'), js, data, sym, plan],
  [html, js + "\nfetch('https://example.com/x')", data, sym, plan],
  [html, js.replace('paus = stilla', 'paus = false'), data, sym, plan],
  [html, js, utanRad, sym, plan],
  [html, js, data, sym, plan.replace("s += stilla ? '' : stigar.map", 's += stigar.map')],
];
ut.testetFangar = varianter.every((v) => !Object.values(kontroll(...v)).every(Boolean));
ut.ok = Object.values(ut).every(Boolean);
console.log(JSON.stringify(ut));
process.exit(ut.ok ? 0 : 1);
