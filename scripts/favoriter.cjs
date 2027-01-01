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
// Handvalda 2027-01-01: de 36 nya medlemmarna, valda efter yrke och intressen i den egna profilen. De skrivs över det uträknade.
const HANDVALDA = {"linnea-ahlgren": {"smultron": ["Ledskärs fågelskyddsområde", "Tierps köping", "Linnéträdgården i Uppsala"], "evenemang": ["osterlen-konstrunda", "ars-electronica", "buchmesse"]}, "hugo-lindvall": {"smultron": ["Fjällnora", "Gamla Uppsala", "Upplandsmuseet"], "evenemang": ["stockholm-design-week", "ystad-jazz", "salone"]}, "camille-durand-ek": {"smultron": ["Linnéträdgården", "Botaniska trädgårdens orangeri", "Wiks slott"], "evenemang": ["salone", "olands-skordefest", "stockholm-design-week"]}, "tariq-benali": {"smultron": ["Ulva kvarn", "Walmstedtska gården", "Österbybruk"], "evenemang": ["stockholm-design-week", "salone", "osterlen-konstrunda"]}, "sanna-rautio": {"smultron": ["Fjällnora", "Hammarskog", "Ulva kvarn"], "evenemang": ["kaustinen", "way-out-west", "stockholm-design-week"]}, "aurora-velez": {"smultron": ["Årike Fyris", "Uppsala kungsäng", "Hågadalen"], "evenemang": ["osterlen-konstrunda", "stockholm-design-week", "olands-skordefest"]}, "jens-holmgaard": {"smultron": ["Linnés Hammarby", "Hågadalen", "Norra Lunsen"], "evenemang": ["kelburn", "olands-skordefest", "osterlen-konstrunda"]}, "ruth-okonjo": {"smultron": ["Linnéträdgården", "Stadsträdgården", "Sala silvergruva"], "evenemang": ["musikhjalpen", "ystad-jazz", "way-out-west"]}, "mikael-strand-vu": {"smultron": ["Stadsskogen", "Sunnerstaåsen", "Lövstabruk"], "evenemang": ["way-out-west", "ars-electronica", "stockholm-design-week"]}, "beatrice-hallstrom": {"smultron": ["Disagården", "Linnés Hammarby", "Skokloster slott"], "evenemang": ["falun-folk", "osterlen-konstrunda", "stockholm-design-week"]}, "omar-haddadi": {"smultron": ["Fyrishov", "Botaniska trädgårdens orangeri", "Uppsala konstmuseum"], "evenemang": ["salone", "stockholm-design-week", "ystad-jazz"]}, "gustav-odman": {"smultron": ["Fyrisån vid Ulva", "Siggeforasjön", "Österbybruk"], "evenemang": ["sweden-rock", "storsjoyran", "falun-folk"]}, "ayasha-lind": {"smultron": ["Fyrisån vid Ulva", "Tämnaren", "Fjällnora"], "evenemang": ["urkult", "falun-folk", "olands-skordefest"]}, "elias-brandt-nyqvist": {"smultron": ["Ekoln", "Wiks slott", "Lövstabruk"], "evenemang": ["falun-folk", "way-out-west", "stockholm-design-week"]}, "keiko-arnesen": {"smultron": ["Norra Lunsen", "Botaniska trädgården", "Bror Hjorths hus"], "evenemang": ["fordefestivalen", "oya", "salone"]}, "fatou-ceesay": {"smultron": ["Botaniska trädgården", "Linnéträdgården", "Linnés Hammarby"], "evenemang": ["olands-skordefest", "way-out-west", "kelburn"]}, "per-olof-danielsson": {"smultron": ["Uppsala kungsäng", "Hjälstaviken", "Linnés Hammarby"], "evenemang": ["olands-skordefest", "falun-folk", "osterlen-konstrunda"]}, "lin-qiao": {"smultron": ["Botaniska trädgården", "Uppsala konstmuseum", "Gustavianum"], "evenemang": ["osterlen-konstrunda", "salone", "stockholm-design-week"]}, "arvo-kallas": {"smultron": ["Hågadalen", "Fjällnora", "Ulva kvarn"], "evenemang": ["kaustinen", "osterlen-konstrunda", "urkult"]}, "hedda-jonsson": {"smultron": ["Gamla Uppsala", "Hågadalen", "Upplandsmuseet"], "evenemang": ["jokkmokks-marknad", "riddu-riddu", "storsjoyran"]}, "rosa-mbeki-larsson": {"smultron": ["Upplandsmuseet", "Bror Hjorths hus", "Stadsträdgården"], "evenemang": ["osterlen-konstrunda", "musikhjalpen", "stockholm-design-week"]}, "signe-arvidsson": {"smultron": ["Norra Lunsen", "Hågadalen", "Bror Hjorths hus"], "evenemang": ["osterlen-konstrunda", "jokkmokks-marknad", "urkult"]}, "mateo-rinaldi": {"smultron": ["Uppsala domkyrka", "Skokloster slott", "Ulva kvarn"], "evenemang": ["salone", "osterlen-konstrunda", "ystad-jazz"]}, "nkechi-adeyemi": {"smultron": ["Österbybruk", "Uppsala konstmuseum", "Lövstabruk"], "evenemang": ["bokmassan", "osterlen-konstrunda", "stockholm-design-week"]}, "tove-lindqvist": {"smultron": ["Fjällnora", "Sunnerstaåsen", "Färnebofjärden nationalpark"], "evenemang": ["jokkmokks-marknad", "way-out-west", "osterlen-konstrunda"]}, "dex-okafor-lund": {"smultron": ["Uppsala konstmuseum", "Fyrishov", "Stadsträdgården"], "evenemang": ["way-out-west", "flow", "stockholm-design-week"]}, "yuna-park": {"smultron": ["Vaksala torg", "Uppsala konstmuseum", "Pumphuset"], "evenemang": ["way-out-west", "flow", "osterlen-konstrunda"]}, "ingrid-mwangi-berg": {"smultron": ["Årike Fyris", "Stadsskogen", "Hammarskog"], "evenemang": ["bokmassan", "musikhjalpen", "ars-electronica"]}, "jakob-fernandez": {"smultron": ["Sunnerstaåsen", "Uppsala slott", "Gustavianum"], "evenemang": ["ars-electronica", "flow", "stockholm-design-week"]}, "aiko-tanabe": {"smultron": ["Uppsala stadsbibliotek", "Fjällnora", "Uppsala konstmuseum"], "evenemang": ["bokmassan", "buchmesse", "flow"]}, "marcus-vale": {"smultron": ["Österbybruk", "Forsmarks bruk", "Biotopia i Uppsala"], "evenemang": ["glastonbury", "sweden-rock", "bokmassan"]}, "wilhelmina-sjostedt": {"smultron": ["Biotopia i Uppsala", "Linnéträdgården", "Hjälstaviken"], "evenemang": ["bokmassan", "osterlen-konstrunda", "buchmesse"]}, "anselm-borg": {"smultron": ["Carolina Rediviva", "Gräsö", "Ekoln"], "evenemang": ["bokmassan", "buchmesse", "osterlen-konstrunda"]}, "theodora-kask": {"smultron": ["Uppsala slott", "Ekoln", "Skokloster slott"], "evenemang": ["osterlen-konstrunda", "stockholm-design-week", "salone"]}, "rafael-mendoza-ek": {"smultron": ["Årike Fyris", "Botaniska trädgården", "Linnéträdgården"], "evenemang": ["ystad-jazz", "olands-skordefest", "osterlen-konstrunda"]}, "liv-noren": {"smultron": ["Ekoln", "Fjällnora", "Färnebofjärden nationalpark"], "evenemang": ["falun-folk", "bokmassan", "kaustinen"]}, "samira-haddad": {"smultron": ["Gustavianum", "Engelska parken i Uppsala", "Årike Fyris"], "evenemang": ["ystad-jazz", "bokmassan", "ars-electronica"]}};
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
Object.assign(personer, HANDVALDA);
const ut = { uppdaterad: '2027-01-01', ai: 'Direction, Ideas, text and design by MS, editing and generation by AI', not: 'Evenemangen återkommer varje år; längd och månad är ungefärliga och kan skifta mellan åren.', evenemang: Object.fromEntries(E.map(e => [e.id, { namn: e.namn, ort: e.ort, manad: e.manad, dagar: e.dagar, typ: e.typ }])), personer };
fs.writeFileSync(path.join(__dirname, '..', 'public/data/favoriter.json'), JSON.stringify(ut, null, 1) + '\n');
console.log(Object.keys(personer).length, 'personer', E.length, 'evenemang', 'utan smultron:', Object.entries(personer).filter(([, v]) => v.smultron.length < 3).map(([k]) => k));
