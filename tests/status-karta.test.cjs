// Läget just nu (plats, arbete, tillgänglighet), kartorna och favoriterna (Mattias 2026-12-04).
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
function kontroll(html, js, kartor, fav) {
  const r = {};
  r.treDelar = /platsText:rorelse\?'På väg':paVreta\?'På Vreta':'Annan ort'/.test(html) && /arbeteText:jobb\?'På jobb':'Ledig'/.test(html) && html.includes("{tillganglig:'Tillgänglig',upptagen:'Upptagen',franvarande:'Frånvarande'}");
  r.verkligPersonVisasInte = html.includes("p.id==='mattias-seger')return null;");
  r.kartorLaddas = html.includes('<script src="/js/kartor.js"></script>') && html.includes('VCKartor.rita($(\'#kartor\'),kartLista())');
  r.ingenKarttjanst = !/https?:\/\//.test(js.replace(/\/\*[\s\S]*?\*\//g, '')) && !/googleapis|openstreetmap|mapbox/i.test(js + html);
  r.rorelseBage = js.includes("'M' + a[0] + ' ' + a[1] + ' Q'") && js.includes('animateMotion') && js.includes('if (!stilla)');
  r.hovringOchFokus = js.includes('km-tip') && js.includes('aria-label=');
  r.texterEscapas = (js.match(/esc\(p\.namn\)/g) || []).length >= 2 && js.includes('esc(st.vad)');
  r.treKartor = ['narheten', 'norden', 'varlden'].every(k => kartor.kartor[k] && kartor.kartor[k].land.length > 1000 && Object.keys(kartor.kartor[k].orter).length > 10);
  const P = Object.entries(fav.personer);
  r.favoriterPerPerson = P.length >= 70 && P.every(([, v]) => v.smultron.length === 3 && v.evenemang.length === 3 && new Set(v.evenemang).size === 3) && !fav.personer['mattias-seger'];
  r.evenemang3till7dagar = Object.values(fav.evenemang).every(e => e.dagar >= 3 && e.dagar <= 7 && e.namn && e.ort && e.manad);
  return r;
}
const html = fs.readFileSync('public/index.html', 'utf8');
const js = fs.readFileSync('public/js/kartor.js', 'utf8');
const kartor = JSON.parse(fs.readFileSync('public/data/kartor.json', 'utf8'));
const fav = JSON.parse(fs.readFileSync('public/data/favoriter.json', 'utf8'));
const ut = kontroll(html, js, kartor, fav);
ut.aiMarkt = fs.readFileSync(__filename, 'utf8').includes('Direction, Ideas, text and design by MS, editing and generation by AI') && js.includes('Direction, Ideas, text and design by MS, editing and generation by AI');
const favDag = JSON.parse(JSON.stringify(fav)); Object.values(favDag.evenemang)[0].dagar = 2;
const varianter = [
  [html.replace("p.id==='mattias-seger')return null;", ')return null;'), js, kartor, fav],
  [html, js + "\nfetch('https://maps.googleapis.com/x')", kartor, fav],
  [html, js.replace('if (!stilla)', 'if (true)'), kartor, fav],
  [html, js, kartor, favDag],
];
ut.testetFangar = varianter.every(v => !Object.values(kontroll(...v)).every(Boolean));
ut.ok = Object.values(ut).every(Boolean);
console.log(JSON.stringify(ut));
process.exit(ut.ok ? 0 : 1);
