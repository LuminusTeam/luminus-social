// SEO för vretacollective.com och vretasound.com (2026-12-23). Prövar blocken som tools/seo/bygg_seo.py skriver,
// sajtkartorna och robots.txt. Samma filer serveras på båda domänerna, så canonical måste peka på rätt domän.
// Inget nätverk, inga beroenden. Körs även av tests/kor-alla.cjs.
// Direction, Ideas, text and design by MS, editing and generation by AI
const fs = require('fs');
const path = require('path');

const PUB = 'public';
const SITE = 'https://vretacollective.com';
const VSS = 'https://vretasound.com';
const SIDOR = {
  'adventskalender.html': SITE + '/adventskalender', 'besok-vreta.html': SITE + '/besok-vreta',
  'grenar.html': SITE + '/grenar', 'nytt.html': SITE + '/nytt', 'nyhetsbrev.html': SITE + '/nyhetsbrev',
  'sa-marker-vi-ai.html': SITE + '/sa-marker-vi-ai', 'sidkarta.html': SITE + '/sidkarta',
  'symboler.html': SITE + '/symboler', 'tillganglighet.html': SITE + '/tillganglighet',
  // vretasound.com har korta adresser; middleware.js skriver om dem till vreta-sound-system/.
  'vreta-sound-system/index.html': VSS + '/',
  'vreta-sound-system/en/index.html': VSS + '/en',
  'vreta-sound-system/mixer/index.html': VSS + '/mixer',
  'vreta-sound-system/en/mixer/index.html': VSS + '/en/mixer',
};
const STANGDA = ['nyhetsbrev-tack.html', 'nyhetsbrev-fel.html', '404.html', 'marknad.html', 'relationskarta.html'];
const LANDNING = JSON.parse(fs.readFileSync('public/vreta-sound-system/sidor.json', 'utf8')).sidor;
const AI = 'Direction, Ideas, text and design by MS, editing and generation by AI';

function block(html) {
  const m = html.match(/<!-- seo:start -->([\s\S]*?)<!-- seo:end -->/);
  return m ? m[1] : '';
}
function finnsFil(url) {
  if (url.startsWith(VSS)) {
    if (Object.entries(SIDOR).some(([f, u]) => u === url && fs.existsSync(path.join(PUB, f)))) return true;
    // landningssidorna /band/…, /musiker/…, /skiva/… (middleware.js skriver om dem till vreta-sound-system/)
    const v = url.slice(VSS.length);
    if (v === '/patchwerk') return fs.existsSync(path.join(PUB, 'vreta-sound-system', 'patchwerk', 'index.html'));   // Patchwerk-redigeraren (2026-12-24)
    return /^(\/en)?\/((band|musiker|skiva)(\/[a-z0-9-]+)?|lat\/[a-z0-9-]+)$/.test(v) && fs.existsSync(path.join(PUB, 'vreta-sound-system', v, 'index.html'));
  }
  const v = url.replace(/^https:\/\/(vretacollective|vretasound)\.com/, '').replace(/\/$/, '');
  if (v === '') return fs.existsSync(path.join(PUB, 'index.html'));
  if (v === '/en') return true; // omskrivning till startsidan
  return fs.existsSync(path.join(PUB, v + '.html')) || fs.existsSync(path.join(PUB, v, 'index.html')) || fs.existsSync(path.join(PUB, v));
}

function kontroll(filer, sprak, karta, kartaVss, robots) {
  const r = {};
  r.ettBlockPerSida = Object.keys(SIDOR).every((f) => (filer[f].match(/<!-- seo:start -->/g) || []).length === 1);
  r.rattCanonical = Object.entries(SIDOR).every(([f, url]) => {
    const c = [...filer[f].matchAll(/<link rel="canonical" href="([^"]+)">/g)].map((m) => m[1]);
    return c.length === 1 && c[0] === url;
  });
  r.baraEgnaDomaner = Object.keys(SIDOR).concat('index.html').every((f) => {
    const urls = block(filer[f]).match(/https?:\/\/[^"\s<>]+/g) || [];
    return urls.every((u) => /^https:\/\/(vretacollective\.com|vretasound\.com|schema\.org)(\/|$)/.test(u));
  });
  r.delningsbildFinns = Object.keys(SIDOR).concat('index.html').every((f) => {
    const b = block(filer[f]);
    if (/name="robots" content="noindex"/.test(filer[f]) && !/og:image/.test(b)) return true;
    const m = b.match(/<meta property="og:image" content="https:\/\/[^/]+(\/img\/dela\/[^"]+\.jpg)">/);
    return !!m && fs.existsSync(path.join(PUB, m[1])) && /og:image:alt" content="[^"]{20,}"/.test(b);
  });
  r.vssPaVretasound = Object.entries(SIDOR).filter(([f]) => f.startsWith('vreta-sound-system')).every(([f]) =>
    /og:image" content="https:\/\/vretasound\.com\//.test(block(filer[f])) && /hreflang="x-default"/.test(block(filer[f])));
  r.startsidanUtanFastCanonical = !/rel="canonical"/.test(filer['index.html']) && /hreflang="x-default"/.test(block(filer['index.html']));
  r.sprakSatterCanonical = /'https:\/\/vretacollective\.com' \+ \(en \? '\/en' : '\/'\)/.test(sprak) && /link\[rel="canonical"\]/.test(sprak);
  r.strukturdataGiltig = ['index.html', 'vreta-sound-system/index.html', 'vreta-sound-system/en/index.html'].every((f) => {
    const m = filer[f].match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    if (!m) return false;
    try { const d = JSON.parse(m[1]); return Array.isArray(d['@graph']) && m[1].includes(AI); } catch (e) { return false; }
  });
  r.skivorMedLatar = ['vreta-sound-system/index.html', 'vreta-sound-system/en/index.html'].every((f) => {
    const album = JSON.parse(filer[f].match(/^const ALBUMS = (.*);$/m)[1]);
    const d = JSON.parse(filer[f].match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const skivor = d['@graph'].filter((x) => x['@type'] === 'MusicAlbum');
    const utgivna = album.filter((a) => a.tracks.length);
    return skivor.length === utgivna.length && skivor.every((s) => {
      const a = utgivna.find((x) => x.cat === s.identifier);
      return a && s.numTracks === a.tracks.length && s.url.endsWith('#skiva-' + a.k);
    });
  });
  const attr = (h, re) => (h.match(re) || [])[1];
  r.ogUrlLikaCanonical = Object.keys(SIDOR).every((f) =>
    attr(filer[f], /<meta property="og:url" content="([^"]+)">/) === SIDOR[f]);
  r.rattSprakkod = Object.keys(SIDOR).every((f) =>
    attr(filer[f], /og:locale" content="([^"]+)"/) === (f.includes('/en/') ? 'en_GB' : 'sv_SE'));
  r.vssHreflangRatt = Object.keys(SIDOR).filter((f) => f.startsWith('vreta-sound-system')).every((f) => {
    const sv = SIDOR[f.replace('/en/', '/')];
    const en = SIDOR[f.includes('/en/') ? f : f.replace('vreta-sound-system/', 'vreta-sound-system/en/')];
    return attr(filer[f], /hreflang="sv" href="([^"]+)"/) === sv && attr(filer[f], /hreflang="en" href="([^"]+)"/) === en
      && attr(filer[f], /hreflang="x-default" href="([^"]+)"/) === sv;
  });
  r.enBeskrivningPerSida = Object.keys(SIDOR).concat('index.html', 'nyhetsbrev-tack.html', 'nyhetsbrev-fel.html').every((f) =>
    (filer[f].match(/<meta name="description"/g) || []).length === 1);
  r.stangdaSidorNoindex = STANGDA.every((f) => /<meta name="robots" content="noindex">/.test(filer[f]));
  r.delningskortMarktAI = Object.keys(SIDOR).concat('index.html').every((f) =>
    /AI/.test(attr(filer[f], /og:description" content="([^"]*)"/) || ''));
  const loc = (x) => [...x.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  r.kartorPekarPaSidor = loc(karta).length >= 10 && loc(karta).every((u) => u.startsWith(SITE) && finnsFil(u))
    // start och mixer på två språk, Patchwerk-redigeraren (en sida) och landningssidorna
    && loc(kartaVss).length === 5 + 2 * LANDNING.length && loc(kartaVss).every((u) => u.startsWith(VSS + '/') && !u.includes('/vreta-sound-system') && finnsFil(u));
  r.kartorUtanStangdaSidor = !/nyhetsbrev-(tack|fel)|marknad|relationskarta|404/.test(karta);
  r.robotsVisarKartorna = robots.includes('Sitemap: ' + SITE + '/sitemap.xml') && robots.includes('Sitemap: ' + VSS + '/sitemap-vretasound.xml')
    && !/^Disallow: \/\s*$/m.test(robots);
  return r;
}

const las = (f) => fs.readFileSync(path.join(PUB, f), 'utf8');
const filer = {};
for (const f of Object.keys(SIDOR).concat('index.html', ...STANGDA)) filer[f] = las(f);
const sprak = las('js/sprak.js');
const karta = las('sitemap.xml');
const kartaVss = las('sitemap-vretasound.xml');
const robots = las('robots.txt');

const ut = kontroll(filer, sprak, karta, kartaVss, robots);
ut.aiMarkt = fs.readFileSync(__filename, 'utf8').includes(AI);
// Skriptet ska gå att köra om utan att något ändras (lastmod undantaget).
const omkorning = require('child_process').spawnSync('python3', ['tools/seo/bygg_seo.py', '--kontroll'], { encoding: 'utf8' });
ut.skriptetAktuellt = omkorning.status === 0;
if (!ut.skriptetAktuellt) console.error((omkorning.stdout || '') + (omkorning.stderr || '') + (omkorning.error || ''));
const med = (f, fn) => ({ ...filer, [f]: fn(filer[f]) });
const fel = [
  [med('nytt.html', (h) => h.replace('href="https://vretacollective.com/nytt"', 'href="https://vretasound.com/nytt"')), sprak, karta, kartaVss, robots],
  [med('vreta-sound-system/index.html', (h) => h.replace('<link rel="canonical" href="https://vretasound.com/">', '<link rel="canonical" href="https://vretasound.com/vreta-sound-system">')), sprak, karta, kartaVss, robots],
  [med('grenar.html', (h) => h.replace('/img/dela/vretacollective.jpg', '/img/dela/finns-inte.jpg')), sprak, karta, kartaVss, robots],
  [med('index.html', (h) => h.replace('<!-- seo:end -->', '<link rel="canonical" href="https://vretacollective.com/">\n<!-- seo:end -->')), sprak, karta, kartaVss, robots],
  [med('vreta-sound-system/en/index.html', (h) => h.replace('"@type":"MusicAlbum"', '"@type":"MusicRecording"')), sprak, karta, kartaVss, robots],
  [med('symboler.html', (h) => h.replace('<!-- seo:end -->', '<meta property="og:image" content="https://cdn.example.com/x.jpg">\n<!-- seo:end -->')), sprak, karta, kartaVss, robots],
  [filer, sprak, karta.replace('</urlset>', '  <url><loc>https://vretacollective.com/relationskarta</loc></url>\n</urlset>'), kartaVss, robots],
  [filer, sprak, karta, kartaVss, robots.replace(/Sitemap: https:\/\/vretasound[^\n]*\n/, '')],
  [med('nyhetsbrev-tack.html', (h) => h.replace('<meta name="robots" content="noindex">\n', '')), sprak, karta, kartaVss, robots],
  [med('nyhetsbrev.html', (h) => h.replace(/<meta name="description"[^>]*>\n/, '')), sprak, karta, kartaVss, robots],
  [med('vreta-sound-system/index.html', (h) => h.replace('hreflang="en" href="https://vretasound.com/en"', 'hreflang="en" href="https://vretasound.com/vreta-sound-system/en"')), sprak, karta, kartaVss, robots],
  [med('vreta-sound-system/mixer/index.html', (h) => h.replace('hreflang="x-default" href="https://vretasound.com/mixer"', 'hreflang="x-default" href="https://vretasound.com/"')), sprak, karta, kartaVss, robots],
  [med('nytt.html', (h) => h.replace('og:url" content="https://vretacollective.com/nytt"', 'og:url" content="https://vretacollective.com/"')), sprak, karta, kartaVss, robots],
  [med('vreta-sound-system/en/index.html', (h) => h.replace('og:locale" content="en_GB"', 'og:locale" content="sv_SE"')), sprak, karta, kartaVss, robots],
  [med('marknad.html', (h) => h.replace(/<meta name="robots" content="noindex">/, '')), sprak, karta, kartaVss, robots],
  [med('symboler.html', (h) => h.replace(/(og:description" content="[^"]*?) AI-skapat\./, '$1')), sprak, karta, kartaVss, robots],
  [filer, sprak.replace("link[rel=\"canonical\"]", 'link[rel="x"]'), karta, kartaVss, robots],
];
ut.testetFangar = fel.every((a) => !Object.values(kontroll(...a)).every(Boolean));
const ok = Object.values(ut).every(Boolean);
console.log(JSON.stringify({ ...ut, ok }));
process.exit(ok ? 0 : 1);
