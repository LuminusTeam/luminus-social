// Bygger public/data/favoriter.json: tre smultronställen och tre årliga favoritevenemang (3–7 dagar) per karaktär.
// Smultronställena kommer från profilens fält Favoritplatser. Evenemangen är verkliga och återkommande;
// längd och månad är ungefärliga och kan skifta mellan åren. Mattias (verklig person) och Virelai får inga.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'public/index.html'), 'utf8');
const TEAM = JSON.parse(html.match(/const TEAM = (\{.*?\});\n/s)[1]);
const E = [
  ['way-out-west', 'Way Out West', 'Göteborg', 'augusti', 3, 'festival', ['Myceliet', 'Pollen', 'Blomman']],
  ['sweden-rock', 'Sweden Rock Festival', 'Sölvesborg', 'juni', 4, 'festival', ['Myceliet', 'Barken']],
  ['storsjoyran', 'Storsjöyran', 'Östersund', 'juli', 3, 'festival', ['Lunden', 'Pollen']],
  ['urkult', 'Urkult', 'Näsåker', 'augusti', 3, 'festival', ['Lunden', 'Etern', 'Pollen']],
  ['falun-folk', 'Falun Folk Music Festival', 'Falun', 'juli', 4, 'festival', ['Pollen', 'Lunden']],
  ['bokmassan', 'Bokmässan', 'Göteborg', 'september', 4, 'mässa', ['Etern', 'Källan', 'Barken', 'Blomman']],
  ['olands-skordefest', 'Ölands skördefest', 'Öland', 'september', 4, 'marknad', ['Lunden', 'Barken', 'Myceliet']],
  ['jokkmokks-marknad', 'Jokkmokks marknad', 'Jokkmokk', 'februari', 3, 'marknad', ['Lunden']],
  ['tonder', 'Tønder Festival', 'Tønder', 'augusti', 4, 'festival', ['Pollen']],
  ['oya', 'Øyafestivalen', 'Oslo', 'augusti', 4, 'festival', ['Myceliet', 'Pollen']],
  ['flow', 'Flow Festival', 'Helsingfors', 'augusti', 3, 'festival', ['Blomman', 'Myceliet', 'Källan']],
  ['kaustinen', 'Kaustinen Folk Music Festival', 'Kaustinen', 'juli', 6, 'festival', ['Pollen', 'Lunden', 'Källan']],
  ['womad', 'WOMAD', 'Charlton Park, England', 'juli', 4, 'festival', ['Pollen', 'Lunden']],
  ['glastonbury', 'Glastonbury Festival', 'Pilton, England', 'juni', 5, 'festival', ['Lunden', 'Pollen', 'Myceliet']],
  ['salone', 'Salone del Mobile', 'Milano', 'april', 6, 'mässa', ['Blomman']],
  ['ars-electronica', 'Ars Electronica Festival', 'Linz', 'september', 5, 'festival', ['Myceliet', 'Källan', 'Etern']],
  ['buchmesse', 'Frankfurter Buchmesse', 'Frankfurt', 'oktober', 5, 'mässa', ['Etern', 'Källan', 'Barken']],
  ['riddu-riddu', 'Riddu Riđđu', 'Manndalen, Norge', 'juli', 4, 'festival', ['Etern']],
  ['stockholm-design-week', 'Stockholm Design Week', 'Stockholm', 'februari', 6, 'mässa', ['Blomman']],
  ['osterlen-konstrunda', 'Österlens konstrunda', 'Österlen', 'påsk', 4, 'konstrunda', ['Blomman', 'Etern', 'Barken']],
  ['stockholm-pride', 'Stockholm Pride', 'Stockholm', 'augusti', 6, 'festival', ['Barken', 'Källan']],
  ['musikhjalpen', 'Musikhjälpen', 'olika städer', 'december', 6, 'insamling', ['Barken', 'Pollen']],
  ['ystad-jazz', 'Ystad Sweden Jazz Festival', 'Ystad', 'juli–augusti', 5, 'festival', ['Barken', 'Etern', 'Pollen']],
  ['lafolk', 'LaFolk Festival', 'Vasa', 'augusti', 7, 'festival', ['Pollen', 'Lunden']],
  ['fordefestivalen', 'Førdefestivalen', 'Førde, Norge', 'juli', 5, 'festival', ['Pollen', 'Lunden']],
  ['kelburn', 'Kelburn Garden Party', 'Largs, Skottland', 'juli', 5, 'festival', ['Myceliet', 'Blomman']],
].map(([id, namn, ort, manad, dagar, typ, team]) => ({ id, namn, ort, manad, dagar, typ, team }));
const SAPMI = new Set(['elle-marja-nutti']);
function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function field(p, label) { for (const s of p.sections || []) for (const i of s.items || []) if (i.label === label) return i.text; return null; }
const RESERV = { 'linnea-ahlgren': ['Ledskärs fågelskyddsområde', 'Tierps köping', 'Linnéträdgården i Uppsala'] };
const personer = {};
for (const p of TEAM.people) {
  if (p.special || p.id === 'mattias-seger') continue;
  const fp = field(p, 'Favoritplatser');
  const smultron = fp ? fp.split(/,\s*/).slice(0, 3) : (RESERV[p.id] || []);
  let pool = E.filter(e => e.team.some(t => (p.teams || []).includes(t)));
  if (pool.length < 3) pool = E;
  const val = [];
  if (SAPMI.has(p.id)) val.push('jokkmokks-marknad', 'riddu-riddu');
  const ordnad = pool.slice().sort((a, b) => hash(p.id + a.id) - hash(p.id + b.id));
  for (const e of ordnad) { if (val.length >= 3) break; if (!val.includes(e.id)) val.push(e.id); }
  personer[p.id] = { smultron, evenemang: val.slice(0, 3) };
}
const ut = { uppdaterad: '2026-12-04', ai: 'Direction, Ideas, text and design by MS, editing and generation by AI', not: 'Evenemangen återkommer varje år; längd och månad är ungefärliga och kan skifta mellan åren.', evenemang: Object.fromEntries(E.map(e => [e.id, { namn: e.namn, ort: e.ort, manad: e.manad, dagar: e.dagar, typ: e.typ }])), personer };
fs.writeFileSync(path.join(__dirname, '..', 'public/data/favoriter.json'), JSON.stringify(ut, null, 1) + '\n');
console.log(Object.keys(personer).length, 'personer', E.length, 'evenemang', 'utan smultron:', Object.entries(personer).filter(([, v]) => v.smultron.length < 3).map(([k]) => k));
