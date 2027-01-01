// Medlemsregistret: en fil per medarbetare i content/medlemmar/ är den enda källan (Mattias 2027-01-01:
// "Skapa en källa för alla medarbetare som de olika sajterna, registren etc hämtar sin info ifrån" och
// "På så vis kan det aldrig bli missmatch mellan olika platser").
// Provet stoppar bygget om sajten skiljer sig från källan, om en fil är trasig eller om ett team saknar en medlem.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const ROT = path.join(__dirname, '..');
const KALLA = path.join(ROT, 'content/medlemmar');

function team(html) {
  const m = html.match(/const TEAM = (\{.*?\});\n/s);
  return JSON.parse(m[1]);
}

function kontroll(html, filer) {
  const fel = [];
  const T = team(html);
  const alla = filer.map(([namn, text]) => {
    let o;
    try { o = JSON.parse(text); } catch (e) { fel.push(namn + ': ogiltig JSON'); return null; }
    if (o.id + '.json' !== namn) fel.push(namn + ': id stämmer inte med filnamnet');
    for (const k of ['namn', 'roll', 'team', 'karaktar', 'element', 'ordning']) if ((o.medlem || !['karaktar', 'element'].includes(k)) && (o[k] == null || o[k] === '')) fel.push(namn + ': saknar ' + k);
    return o;
  }).filter(Boolean);
  // Hjulet (B-092, B-093): karaktären ligger i sitt elements kvadrant, och elementet är det största i fördelningen.
  const EL = { Luft: ['Gycklaren', 'Charmören', 'Visionären', 'Magikern', 'Den Vise'], Eld: ['Äventyraren', 'Krigaren', 'Befälhavaren', 'Rebellen', 'Hantverkaren'],
    Jord: ['Strategen', 'Förvaltaren', 'Analytikern', 'Forskaren', 'Härskaren'], Vatten: ['Omsorgsgivaren', 'Helaren', 'Samverkaren', 'Värden', 'Uppskattaren'] };
  for (const o of alla.filter((x) => x.medlem)) {
    const e = Object.keys(EL).find((k) => EL[k].includes(o.karaktar));
    const storst = Object.entries(o.fordelning || {}).sort((x, y) => y[1] - x[1])[0];
    if (e !== o.element || !storst || storst[0] !== o.element) fel.push(`${o.id}: ${o.karaktar} hör till ${e}, men elementet är ${o.element} och störst i fördelningen är ${storst && storst[0]}`);
    // En rangordning: sajtens rådgivare står närmast efter ordföranden, och profilreglernas rådgivare är plats 2–5.
    const r = o.regler || {}, rk = r.rangordning || [], n = (o.sajt && o.sajt.profil && o.sajt.profil.nasta) || [];
    if (rk[0] !== o.karaktar || JSON.stringify(rk.slice(1, 1 + n.length)) !== JSON.stringify(n) || JSON.stringify(r.radgivare) !== JSON.stringify(rk.slice(1, 5))) fel.push(o.id + ': rangordningen, rådgivarna och sajtens rådgivare stämmer inte');
    if ((r.skuggor || []).some((s) => rk.slice(0, 5).includes(s))) fel.push(o.id + ': en skugga står bland de fem första');
  }
  // Mandatet (motorn, M17–M21): nivå 3 för de nio teamledarna i piloten, nivå 4 för övriga, och kod i drift och radering kräver alltid ok.
  const ledare = alla.filter((o) => o.medlem && o.regler && o.regler.mandat && o.regler.mandat.roll_i_motorn === 'teamledare').map((o) => o.id).sort();
  if (ledare.join() !== ['aurora-velez', 'bjarke', 'eon', 'flora', 'ingrid-mwangi-berg', 'kelda', 'linde', 'mykel', 'polly'].join()) fel.push('teamledarna i motorn är inte de nio i piloten');
  for (const o of alla.filter((x) => x.medlem)) {
    const m = (o.regler || {}).mandat;
    const tl = m && m.roll_i_motorn === 'teamledare';
    const externaOk = m && Array.isArray(m.externa) && m.externa.every((x) => (tl ? ['mejl', 'inlagg', 'kop'] : ['mejl', 'inlagg']).includes(x));
    if (!m || ![3, 4].includes(m.niva) || (m.niva === 3) !== tl || m.pilot !== tl || (tl ? ![1, 2].includes(m.pilot_steg) : m.pilot_steg !== null)
        || !externaOk || !['kod_i_drift', 'radering'].every((k) => (m.kraver_ok || []).includes(k)) || !(m.kalla || '').trim()) fel.push(o.id + ': mandatet saknas eller är fel');
  }
  // Mejladressen (Mattias 2027-01-01, "Skapa en mejladress för var och en av medlemmarna"): fornamn.efternamn@vretacollective.com,
  // gemener utan diakritiska tecken, och varje adress finns bara en gång.
  const BYTE = { 'ø': 'o', 'Ø': 'O', 'æ': 'ae', 'Æ': 'AE', 'ł': 'l', 'Ł': 'L', 'ß': 'ss', 'đ': 'd', 'Đ': 'D', 'þ': 'th', 'Þ': 'Th', 'ð': 'd', 'Ð': 'D', 'ı': 'i', 'œ': 'oe', 'Œ': 'OE' }; // samma tabell som BOKSTAVSBYTE i synka.py
  const adr = (n) => n.replace(/[øØæÆłŁßđĐþÞðÐıœŒ]/g, (c) => BYTE[c]).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '') + '@vretacollective.com';
  for (const o of alla) {
    if (o.medlem && o.epost !== adr(o.namn)) fel.push(o.id + ': mejladressen saknas eller följer inte regeln');
    if (!o.medlem && o.epost) fel.push(o.id + ': har mejladress men är inte medlem');
  }
  const ep = alla.filter((o) => o.epost).map((o) => o.epost);
  if (new Set(ep).size !== ep.length) fel.push('två medlemmar har samma mejladress');
  // Förebilden (Mattias 2027-01-01, "Identifiera förebild för samtliga"): varje medlem, även nya, har minst tre (Mattias 2027-01-01: "Allt som gäller de 75 skall gälla alla 112 plus alla nya"), med namn, land, domän och exempel.
  for (const o of alla.filter((x) => x.medlem)) {
    const f = (o.inspiration || {}).inspirationer || [];
    if (f.length < 3 || new Set(f.map((i) => i.namn)).size !== f.length || f.some((i) => !i.namn || !i.land || !(i.domaner || []).length || !['verifierad', 'offentlig profil', 'att verifiera'].includes(i.status)
      || !(i.exempel || []).length || i.exempel.some((e) => !e.verk || !e.insikt || !e.bidrag))) fel.push(o.id + ': förebilden saknas eller är ofullständig');
  }
  // Årskalendern och favoriterna (Mattias 2027-01-01, "Detta skall finnas för varje medlem"): alla har dem, och sajtens filer är byggda ur registret.
  for (const o of alla.filter((x) => x.medlem)) {
    const k = o.arskalender || [], v = o.favoriter || {};
    if (k.length < 12 || k.some((e) => e.length !== 6 || !['ledig', 'hogtid'].includes(e[0]) || !(Date.parse(e[2]) > Date.parse(e[1])) || !e[3] || !e[4] || !e[5])) fel.push(o.id + ': årskalendern saknas eller är ofullständig');
    // Tiderna ska vara svensk tid (sommartid 28 mars–31 oktober 2027), och två lediga veckor får inte krocka.
    const vagg = (x) => new Date(x).toLocaleString('sv-SE', { timeZone: 'Europe/Stockholm' }).replace(' ', 'T');
    if (k.some((e) => vagg(e[1]) !== e[1].slice(0, 19) || vagg(e[2]) !== e[2].slice(0, 19))) fel.push(o.id + ': årskalendern har fel tidszon');
    const led = k.filter((e) => e[0] === 'ledig').map((e) => [Date.parse(e[1]), Date.parse(e[2])]).sort((x, y) => x[0] - y[0]);
    if (led.some((e, n) => n && e[0] < led[n - 1][1])) fel.push(o.id + ': två lediga veckor krockar');
    if ((v.smultron || []).length !== 3 || (v.evenemang || []).length !== 3) fel.push(o.id + ': favoriterna saknas');
  }
  const ordning = alla.map((o) => o.ordning);
  if (new Set(ordning).size !== ordning.length) fel.push('två filer har samma ordning');
  const paSajten = alla.filter((o) => o.sajt).sort((a, b) => a.ordning - b.ordning);
  if (paSajten.map((o) => o.id).join() !== T.people.map((p) => p.id).join()) fel.push('sajtens personer är inte samma som registrets, i samma ordning');
  for (const o of paSajten) {
    const p = T.people.find((x) => x.id === o.id);
    if (!p) continue;
    if (p.name !== o.namn || p.role !== o.roll || p.character !== o.karaktar || p.element !== o.element || JSON.stringify(p.teams) !== JSON.stringify(o.team)) fel.push(o.id + ': sajten skiljer sig från registret');
    if (p.profil && JSON.stringify(p.profil.fordelning) !== JSON.stringify(o.fordelning)) fel.push(o.id + ': elementfördelningen skiljer sig');
  }
  for (const t of T.teams) {
    const namn = new Set([t.lead, ...t.members.map((m) => m.name)]);
    const tnamn = t.name.split(' ').pop();
    for (const o of alla) if (o.medlem && o.team.includes(tnamn) && !namn.has(o.namn)) fel.push(`${o.namn} saknas i teamlistan för ${tnamn}`);
  }
  return fel;
}

let ok = true;
const html = fs.readFileSync(path.join(ROT, 'public/index.html'), 'utf8');
const filer = fs.readdirSync(KALLA).filter((f) => f.endsWith('.json')).map((f) => [f, fs.readFileSync(path.join(KALLA, f), 'utf8')]);
const fel = kontroll(html, filer);
if (fel.length) { ok = false; console.log('FEL ' + fel.slice(0, 10).join('; ')); } else console.log('OK  sajten stämmer med medlemsregistret');

try { execFileSync('python3', [path.join(ROT, 'tools/medlemmar/synka.py'), '--kontroll'], { stdio: 'pipe' }); console.log('OK  synka.py --kontroll'); }
catch (e) { ok = false; console.log('FEL synka.py --kontroll: ' + String(e.stdout || e.message).trim()); }

// Provet måste fånga fel: ändra en roll på sajten, ta bort en fil och ta bort en teammedlem.
const T = team(html);
const mut = (f) => { const t = JSON.parse(JSON.stringify(T)); f(t); return html.replace(/const TEAM = \{.*?\};\n/s, () => 'const TEAM = ' + JSON.stringify(t) + ';\n'); };
const fall = [
  ['ändrad roll', mut((t) => { t.people[1].role += ' x'; }), filer],
  ['borttagen person på sajten', mut((t) => { t.people.splice(2, 1); }), filer],
  ['saknad teammedlem', mut((t) => { t.teams[0].members.pop(); }), filer],
  ['fil som saknas', html, filer.slice(1)],
  ['karaktär i fel element', html, filer.map(([n, x]) => [n, n === 'eon.json' ? x.replace('"element": "Luft"', '"element": "Jord"') : x])],
  ['pilot för en vanlig medlem', html, filer.map(([n, x]) => { if (n !== 'siri-dahl.json') return [n, x]; const o = JSON.parse(x); o.regler.mandat.pilot = true; return [n, JSON.stringify(o)]; })],
  ['radering som extern handling', html, filer.map(([n, x]) => { if (n !== 'eon.json') return [n, x]; const o = JSON.parse(x); o.regler.mandat.externa.push('radering'); return [n, JSON.stringify(o)]; })],
  ['mandat utan källa', html, filer.map(([n, x]) => { if (n !== 'eon.json') return [n, x]; const o = JSON.parse(x); o.regler.mandat.kalla = ''; return [n, JSON.stringify(o)]; })],
  ['mandat utan ok för radering', html, filer.map(([n, x]) => { if (n !== 'eon.json') return [n, x]; const o = JSON.parse(x); o.regler.mandat.kraver_ok = ['kod_i_drift']; return [n, JSON.stringify(o)]; })],
  ['mejladress som saknas', html, filer.map(([n, x]) => { if (n !== 'eon.json') return [n, x]; const o = JSON.parse(x); delete o.epost; return [n, JSON.stringify(o)]; })],
  ['fel mejladress', html, filer.map(([n, x]) => { if (n !== 'leila-osman.json') return [n, x]; const o = JSON.parse(x); o.epost = 'leila@vretacollective.com'; return [n, JSON.stringify(o)]; })],
  ['icke-medlem med mejladress', html, filer.map(([n, x]) => { if (n !== 'virelai.json') return [n, x]; const o = JSON.parse(x); o.epost = 'virelai@vretacollective.com'; return [n, JSON.stringify(o)]; })],
  ['två med samma mejladress', html, filer.map(([n, x]) => { if (n !== 'leila-osman.json') return [n, x]; const o = JSON.parse(x); o.namn = 'Polly'; o.epost = 'polly@vretacollective.com'; return [n, JSON.stringify(o)]; })],
  ['medlem utan förebild', html, filer.map(([n, x]) => { if (n !== 'hedda-jonsson.json') return [n, x]; const o = JSON.parse(x); delete o.inspiration; return [n, JSON.stringify(o)]; })],
  ['medlem utan årskalender', html, filer.map(([n, x]) => { if (n !== 'omar-haddadi.json') return [n, x]; const o = JSON.parse(x); delete o.arskalender; return [n, JSON.stringify(o)]; })],
  ['kalender med fel tidszon', html, filer.map(([n, x]) => { if (n !== 'omar-haddadi.json') return [n, x]; const o = JSON.parse(x); const e = o.arskalender.find((y) => y[1].endsWith('+02:00')); e[1] = e[1].replace('+02:00', '+01:00'); return [n, JSON.stringify(o)]; })],
  ['två lediga veckor som krockar', html, filer.map(([n, x]) => { if (n !== 'omar-haddadi.json') return [n, x]; const o = JSON.parse(x); o.arskalender.push(o.arskalender.find((y) => y[0] === 'ledig')); return [n, JSON.stringify(o)]; })],
  ['medlem med två smultronställen', html, filer.map(([n, x]) => { if (n !== 'kelda.json') return [n, x]; const o = JSON.parse(x); o.favoriter.smultron.pop(); return [n, JSON.stringify(o)]; })],
  ['medlem med två förebilder', html, filer.map(([n, x]) => { if (n !== 'omar-haddadi.json') return [n, x]; const o = JSON.parse(x); o.inspiration.inspirationer.length = 2; return [n, JSON.stringify(o)]; })],
  ['förebild utan exempel', html, filer.map(([n, x]) => { if (n !== 'eon.json') return [n, x]; const o = JSON.parse(x); o.inspiration.inspirationer[0].exempel = []; return [n, JSON.stringify(o)]; })],
  ['rådgivare som inte stämmer', html, filer.map(([n, x]) => { if (n !== 'eon.json') return [n, x]; const o = JSON.parse(x); o.regler.radgivare = o.regler.radgivare.slice().reverse(); return [n, JSON.stringify(o)]; })],
];
const missade = fall.filter(([, h, f]) => kontroll(h, f).length === 0).map(([n]) => n);
if (missade.length) { ok = false; console.log('FEL mutationer fångades inte: ' + missade.join(', ')); } else console.log('OK  alla mutationer fångas');
process.exit(ok ? 0 : 1);
