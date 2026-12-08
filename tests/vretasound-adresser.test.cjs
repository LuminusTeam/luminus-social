// vretasound.com: adresserna leder till rätt sida, med och utan snedstreck på slutet.
// Läser vercel.json och går igenom reglerna i samma ordning som Vercel: först omdirigeringar,
// sedan omskrivningar. Här räcker exakt jämförelse av sökvägen, eftersom reglerna för dessa
// adresser är skrivna utan mönster. Kort k-vss-snedstreck-20261208.
// Före rättningen gav vretasound.com/en/ Vreta Collectives startsida (omskrivningen /en/ till /
// gäller alla domäner) och /mixer/ och /en/mixer/ gav 404.
// Inget nätverk, inga beroenden. Körs även av tests/kor-alla.cjs.
// Direction, Ideas, text and design by MS, editing and generation by AI
const fs = require('fs');

function vartGar(v, vard, sokvag) {
  for (const r of v.redirects || []) {
    const vardar = (r.has || []).filter((h) => h.type === 'host').map((h) => h.value);
    if (vardar.length && !vardar.includes(vard)) continue;
    if (r.source === sokvag) return { typ: 'omdirigering', till: r.destination };
    if (r.source === '/(.*)') return { typ: 'omdirigering', till: r.destination.replace('$1', sokvag.slice(1)) };
  }
  for (const r of v.rewrites || []) {
    const vardar = (r.has || []).filter((h) => h.type === 'host').map((h) => h.value);
    if (vardar.length && !vardar.includes(vard)) continue;
    if (r.source === sokvag) return { typ: 'omskrivning', till: r.destination };
  }
  return { typ: 'fil', till: sokvag };
}

const ska = [
  ['vretasound.com', '/', 'omdirigering', '/vreta-sound-system'],
  ['vretasound.com', '/en', 'omdirigering', '/vreta-sound-system/en'],
  ['vretasound.com', '/en/', 'omdirigering', '/vreta-sound-system/en'],
  ['vretasound.com', '/mixer', 'omdirigering', '/vreta-sound-system/mixer'],
  ['vretasound.com', '/mixer/', 'omdirigering', '/vreta-sound-system/mixer'],
  ['vretasound.com', '/en/mixer', 'omdirigering', '/vreta-sound-system/en/mixer'],
  ['vretasound.com', '/en/mixer/', 'omdirigering', '/vreta-sound-system/en/mixer'],
  ['www.vretasound.com', '/en/', 'omdirigering', 'https://vretasound.com/en/'],
  ['vretacollective.com', '/en', 'omskrivning', '/'],
  ['vretacollective.com', '/en/', 'omskrivning', '/'],
  ['vretacollective.com', '/mixer', 'fil', '/mixer'],
];

function kontroll(text) {
  const v = JSON.parse(text);
  const r = {};
  for (const [vard, sokvag, typ, till] of ska) {
    const u = vartGar(v, vard, sokvag);
    r[vard + sokvag] = u.typ === typ && u.till === till;
  }
  r.tillfalligaOmdirigeringar = (v.redirects || []).every((x) => x.permanent === false);
  return r;
}

const text = fs.readFileSync('vercel.json', 'utf8');
const ut = kontroll(text);
const v = JSON.parse(text);
const utan = (kalla) => { const k = JSON.parse(text); k.redirects = k.redirects.filter((x) => x.source !== kalla); return JSON.stringify(k); };
const fel = [
  utan('/en/'),
  utan('/mixer/'),
  utan('/en/mixer/'),
  (() => { const k = JSON.parse(text); const r = k.redirects.find((x) => x.source === '/en/'); if (r) r.has[0].value = 'vretacollective.com'; return JSON.stringify(k); })(),
  (() => { const k = JSON.parse(text); k.rewrites = k.rewrites.filter((x) => x.source !== '/en/'); return JSON.stringify(k); })(),
];
ut.testetFangar = fel.every((f) => !Object.values(kontroll(f)).every(Boolean));
ut.aiMarkt = fs.readFileSync(__filename, 'utf8').includes('Direction, Ideas, text and design by MS, editing and generation by AI');
ut.ok = Object.values(ut).every(Boolean) && Array.isArray(v.redirects);
console.log(JSON.stringify(ut));
process.exit(ut.ok ? 0 : 1);
