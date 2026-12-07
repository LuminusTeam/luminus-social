// Vreta Collective på engelska under /en (Mattias 2026-12-07: "Gör den engelska versionen", gränssnitt + inlägg).
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
const vm = require('vm');
function korSprak(js, vag, ui, data) {
  const doc = { documentElement: {}, readyState: 'complete', body: null, title: 'Vreta Collective – sociala sidan',
    getElementById: () => null, querySelector: () => null, addEventListener() {}, createTreeWalker() {} };
  const win = { addEventListener() {} };
  const filer = { '/data/en/ui.json': ui, '/data/en/data.json': data };
  function XMLHttpRequest() {}
  XMLHttpRequest.prototype.open = function (m, u) { this.u = u; };
  XMLHttpRequest.prototype.send = function () { this.status = filer[this.u] ? 200 : 404; this.responseText = filer[this.u] || ''; };
  const ctx = { window: win, document: doc, location: { pathname: vag, hash: '', origin: 'https://vretacollective.com' }, XMLHttpRequest,
    MutationObserver: function () { this.observe = () => {}; }, NodeFilter: {}, Response: function () {}, fetch: () => Promise.resolve() };
  win.fetch = ctx.fetch;
  vm.createContext(ctx);
  vm.runInContext(js, ctx);
  return { win, doc };
}
function kontroll(html, js, ui, data, vercel) {
  const r = {};
  const head = html.slice(0, html.indexOf('<script>'));
  r.laddasForst = head.includes('<script src="/js/sprak.js"></script>') && html.indexOf('/js/sprak.js') < html.indexOf('const TEAM = ');
  r.hreflang = html.includes('hreflang="en" href="https://vretacollective.com/en"') && html.includes('hreflang="sv" href="https://vretacollective.com/"');
  r.sprakval = html.includes('id="sprakBtn"') && html.includes('translate="no"');
  r.profilerOversatts = html.includes('oversattData(TEAM);') && html.indexOf('oversattData(TEAM);') < html.indexOf('const P = ');
  r.radernaLokala = (html.match(/data:lokalt\(/g) || []).length >= 4;
  r.innehallLamnas = html.includes('<div class="ptext" data-innehall>') && html.includes('<span data-innehall>${esc(c.text)}</span>');
  r.datumPaEngelska = html.includes("toLocaleString(window.LOC||'sv-SE'") && html.includes("toLocaleDateString(window.LOC||'sv-SE'");
  const v = JSON.parse(vercel);
  r.enRoute = (v.rewrites || []).some(x => x.source === '/en' && (x.destination === '/' || x.destination === '/index.html'));
  let U, D;
  try { U = JSON.parse(ui); D = JSON.parse(data); r.ordlistorGiltiga = Object.keys(U.fraser).length > 250 && Object.keys(D).length > 2000 && U.monster.every(m => { new RegExp(m[0]); return true; }); } catch (e) { r.ordlistorGiltiga = false; return r; }
  const en = korSprak(js, '/en', ui, data).win;
  const sv = korSprak(js, '/', ui, data).win;
  const T = en.T;
  r.svenskaOrort = sv.SPRAK === 'sv' && sv.T('Flöde') === 'Flöde' && sv.lokalt({ text: 'Hej', text_en: 'Hi' }).text === 'Hej';
  r.granssnitt = en.SPRAK === 'en' && en.LOC === 'en-GB' && T('Flöde') === 'Feed' && T('Logga in för att kommentera') === 'Sign in to comment';
  r.monster = T('Gilla: 3') === 'Like: 3' && T('Etern · 9 medarbetare') === 'Etern · 9 people' && T('Arbetar, inte tillgänglig: Resa till Vreta – bil, 25 min') === 'Working, not available: Travelling to Vreta – car, 25 min';
  r.data = T('Den Vise') === 'The Sage' && T('Körkort: Ja. 40 % distans eller resor, 60 % på Vreta.') === 'Driving licence: Yes. 40% remote or travelling, 60% at Vreta.';
  r.namnLamnas = T('Tor Ekvall') === 'Tor Ekvall' && T('anneli-berg') === 'anneli-berg';
  const rad = en.lokalt({ text: 'Hej', text_en: 'Hi', plats: 'Hemma', plats_en: 'Home', handelser: [{ titel: 'Fika', titel_en: 'Coffee break' }] });
  r.inlaggPaEngelska = rad.text === 'Hi' && rad._sv === 'Hej' && rad.plats === 'Home' && rad.handelser[0].titel === 'Coffee break' && en.lokalt({ text: 'Hej' }).text === 'Hej';
  const ov = en.lokalt({ text: 'Hej', bidrag: [{ text: 'Förslag' }], en: { text: 'Hi', bidrag: [{ text: 'Proposal' }] } });
  r.overlagring = ov.text === 'Hi' && ov._sv === 'Hej' && ov.bidrag[0].text === 'Proposal';
  const walk = en.oversattData({ name: 'Eon', character: 'Den Vise', id: 'eon' });
  r.objektOversatts = walk.character === 'The Sage' && walk.name === 'Eon' && walk.id === 'eon';
  r.karaktarerInteTyper = !/\btypes?\b/i.test(ui) && !/\btyper\b/.test(ui);
  r.ingaExternaResurser = !/https?:\/\/(?!vretacollective\.com)/.test(js.replace(/\/\*[\s\S]*?\*\//g, ''));
  return r;
}
const html = fs.readFileSync('public/index.html', 'utf8');
const js = fs.readFileSync('public/js/sprak.js', 'utf8');
const ui = fs.readFileSync('public/data/en/ui.json', 'utf8');
const data = fs.readFileSync('public/data/en/data.json', 'utf8');
const vercel = fs.readFileSync('vercel.json', 'utf8');
const ut = kontroll(html, js, ui, data, vercel);
ut.aiMarkt = fs.readFileSync(__filename, 'utf8').includes('Direction, Ideas, text and design by MS, editing and generation by AI') && js.includes('Direction, Ideas, text and design by MS, editing and generation by AI');
const varianter = [
  [html.replace('oversattData(TEAM);', ''), js, ui, data, vercel],
  [html, js.replace("var en = vag === '/en' || vag.indexOf('/en/') === 0;", 'var en = true;'), ui, data, vercel],
  [html, js, ui.replace('"Flöde": "Feed"', '"Flöde": "Flow"'), data, vercel],
  [html, js, ui, data, vercel.replaceAll('"source": "/en"', '"source": "/eng"')],
  [html.replace('<div class="ptext" data-innehall>', '<div class="ptext">'), js, ui, data, vercel],
];
ut.testetFangar = varianter.every(v => !Object.values(kontroll(...v)).every(Boolean));
ut.ok = Object.values(ut).every(Boolean);
console.log(JSON.stringify(ut));
process.exit(ut.ok ? 0 : 1);
