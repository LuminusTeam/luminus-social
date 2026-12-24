// vretasound.com: adresserna visar rätt sida direkt, utan omdirigering, med och utan snedstreck på slutet.
// Mattias 2026-12-23: "Kan du göra så att besökare inte skickas vidare, uppdatera vretasound.com".
// Prövar middleware.js (som skriver om adressen i Vercel innan filerna slås upp) och vercel.json
// (www.vretasound.com och luminusloom.net omdirigeras fortfarande, /en på vretacollective.com skrivs om).
// Tidigare kort: k-vss-snedstreck-20261208.
// Inget nätverk, inga beroenden. Körs även av tests/kor-alla.cjs.
// Direction, Ideas, text and design by MS, editing and generation by AI
const fs = require('fs');
const path = require('path');

const ska = [
  ['vretasound.com', '/', '/vreta-sound-system'],
  ['vretasound.com', '/en', '/vreta-sound-system/en'],
  ['vretasound.com', '/en/', '/vreta-sound-system/en'],
  ['vretasound.com', '/mixer', '/vreta-sound-system/mixer'],
  ['vretasound.com', '/mixer/', '/vreta-sound-system/mixer'],
  ['vretasound.com', '/en/mixer', '/vreta-sound-system/en/mixer'],
  ['vretasound.com', '/en/mixer/', '/vreta-sound-system/en/mixer'],
  ['VRETASOUND.COM:443', '/en', '/vreta-sound-system/en'],
  ['vretacollective.com', '/', null],
  ['vretacollective.com', '/en', null],
  ['vretacollective.com', '/mixer', null],
  ['vretasound.com', '/img/dela/vretasound.jpg', null],
];

function kontroll(mw, vercel) {
  const r = {};
  for (const [vard, sokvag, till] of ska) r[vard + sokvag] = mw.vart(vard, sokvag) === till;
  // matchern måste släppa igenom alla korta adresser
  r.matcherTackerAllt = ska.filter((s) => s[2]).every((s) => mw.config.matcher.includes(s[1]));
  // sångernas sidor (/lat/<namn>) nås på båda språken, med och utan snedstreck; /lat ensamt har ingen sida
  r.latsidorNas = mw.vart('vretasound.com', '/lat/manga-sjalar-heavy-vintage') === '/vreta-sound-system/lat/manga-sjalar-heavy-vintage'
    && mw.vart('vretasound.com', '/en/lat/det-langa-andetaget-heavy-vintage/') === '/vreta-sound-system/en/lat/det-langa-andetaget-heavy-vintage'
    && mw.vart('vretasound.com', '/lat') === null && mw.vart('vretacollective.com', '/lat/manga-sjalar-heavy-vintage') === null
    && ['/lat/:path*', '/en/lat/:path*'].every((m) => mw.config.matcher.includes(m));
  // målsidorna finns
  r.malenFinns = Object.values(mw.SIDOR).every((m) => fs.existsSync(/\.txt$/.test(m) ? path.join('public', m) : path.join('public', m, 'index.html')));
  // vägvisarna för språkmodeller (Mattias 2026-12-24) nås på vretasound.com, inte på vretacollective.com
  r.llmsNas = mw.vart('vretasound.com', '/llms.txt') === '/vreta-sound-system/llms.txt' && mw.vart('vretasound.com', '/llms-full.txt') === '/vreta-sound-system/llms-full.txt'
    && mw.vart('vretacollective.com', '/llms.txt') === null && ['/llms.txt', '/llms-full.txt'].every((m) => mw.config.matcher.includes(m));
  // inga omdirigeringar kvar för vretasound.com, men www och luminusloom.net skickas vidare som förut
  const omd = vercel.redirects || [];
  const vardar = (x) => (x.has || []).filter((h) => h.type === 'host').map((h) => h.value);
  r.ingenOmdirigeringPaVretasound = !omd.some((x) => vardar(x).includes('vretasound.com'));
  r.wwwSkickasVidare = omd.some((x) => vardar(x).includes('www.vretasound.com') && x.destination === 'https://vretasound.com/$1');
  r.collectiveEnSkrivsOm = (vercel.rewrites || []).some((x) => x.source === '/en/' && x.destination === '/' && !vardar(x).length);
  return r;
}

(async () => {
  const mw = await import(path.resolve('middleware.js'));
  const vercel = JSON.parse(fs.readFileSync('vercel.json', 'utf8'));
  const ut = kontroll(mw, vercel);

  // middleware ger Vercels omskrivningssvar
  const svar = mw.default(new Request('https://vretasound.com/en/', { headers: { host: 'vretasound.com' } }));
  ut.svarSkriverOm = !!svar && svar.headers.get('x-middleware-rewrite') === 'https://vretasound.com/vreta-sound-system/en';
  ut.collectiveOrord = mw.default(new Request('https://vretacollective.com/', { headers: { host: 'vretacollective.com' } })) === undefined;

  const andrad = (f) => ({ ...mw, ...f });
  const fel = [
    [andrad({ vart: (h, p) => (p === '/en/' ? null : mw.vart(h, p)) }), vercel],
    [andrad({ vart: (h, p) => mw.vart('vretasound.com', p) }), vercel],
    [andrad({ config: { matcher: mw.config.matcher.filter((m) => m !== '/mixer/') } }), vercel],
    [andrad({ config: { matcher: mw.config.matcher.filter((m) => m !== '/en/lat/:path*') } }), vercel],
    [andrad({ vart: (h, p) => (/\/lat\//.test(p) ? null : mw.vart(h, p)) }), vercel],
    [mw, { ...vercel, redirects: [...vercel.redirects, { source: '/', has: [{ type: 'host', value: 'vretasound.com' }], destination: '/vreta-sound-system', permanent: false }] }],
    [mw, { ...vercel, redirects: vercel.redirects.filter((x) => !(x.has || []).some((h) => h.value === 'www.vretasound.com')) }],
  ];
  ut.testetFangar = fel.every(([m, v]) => !Object.values(kontroll(m, v)).every(Boolean));
  ut.aiMarkt = fs.readFileSync(__filename, 'utf8').includes('Direction, Ideas, text and design by MS, editing and generation by AI');
  ut.ok = Object.values(ut).every(Boolean);
  console.log(JSON.stringify(ut));
  process.exit(ut.ok ? 0 : 1);
})();
