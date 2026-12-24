// Landningssidorna på vretasound.com: en sida per band, musiker och skiva, på svenska och engelska (2026-12-23).
// Byggs av tools/vss-sidor/bygg.py. Prövar att varje sida finns på båda språken, pekar på sin korta adress,
// har delningsbild med AI-märkning, länkar till låtarna (ljudfilerna finns) och till musikerns profil på
// vretacollective.com (profilen finns), att huvudsidorna länkar hit och att middleware.js når sidorna.
// Inget nätverk, inga beroenden. Körs även av tests/kor-alla.cjs.
// Direction, Ideas, text and design by MS, editing and generation by AI
const fs = require('fs');
const path = require('path');

const PUB = 'public';
const VSS = 'https://vretasound.com';
const AI = 'Direction, Ideas, text and design by MS, editing and generation by AI';
const lista = JSON.parse(fs.readFileSync(path.join(PUB, 'vreta-sound-system/sidor.json'), 'utf8')).sidor;
const team = JSON.parse(fs.readFileSync(path.join(PUB, 'index.html'), 'utf8').match(/const TEAM = (\{.*?\});\n/s)[1]);
const profiler = new Set(team.people.map((p) => p.id));
const attr = (h, re) => ((h || '').match(re) || [])[1];

function las(vag) {
  const f = path.join(PUB, 'vreta-sound-system', vag, 'index.html');
  return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null;
}

function kontroll(sidor0, huvud) {
  const r = {};
  r.allaSidorFinns = Object.values(sidor0).every(Boolean);
  const sidor = Object.fromEntries(Object.entries(sidor0).map(([k, v]) => [k, v || '']));
  const typ = (t) => lista.filter((v) => v.startsWith('/' + t + '/'));
  r.allaTyper = typ('band').length === 4 && typ('musiker').length === 23 && typ('skiva').length === 15 && typ('lat').length >= 95 && !lista.includes('/lat')
    && ['/band', '/musiker', '/skiva'].every((v) => lista.includes(v));
  r.bådaSpråken = lista.every((v) => sidor[v] && sidor['/en' + v]);
  r.kortCanonical = Object.entries(sidor).every(([v, h]) => h && attr(h, /<link rel="canonical" href="([^"]+)">/) === VSS + v);
  r.hreflangPar = Object.entries(sidor).every(([v, h]) => {
    const sv = v.replace(/^\/en/, ''), en = '/en' + sv;
    return attr(h, /hreflang="sv" href="([^"]+)"/) === VSS + sv && attr(h, /hreflang="en" href="([^"]+)"/) === VSS + en
      && attr(h, /hreflang="x-default" href="([^"]+)"/) === VSS + sv;
  });
  r.ettH1 = Object.values(sidor).every((h) => (h.match(/<h1[\s>]/g) || []).length === 1);
  // delningsbilden finns, och de engelska sidorna har egna bilder med engelsk text (img/dela/en/)
  r.delningsbild = Object.entries(sidor).every(([v, h]) => {
    const m = attr(h, /og:image" content="https:\/\/vretasound\.com(\/[^"]+)"/);
    return m && fs.existsSync(path.join(PUB, m)) && m.includes('/img/dela/en/') === v.startsWith('/en');
  });
  // varje bild har en alt-text som säger att den är AI-skapad (dekor i SVG räknas inte)
  r.altTexter = Object.values(sidor).every((h) => [...h.matchAll(/<img\b[^>]*>/g)].every((m) =>
    /alt="[^"]{12,}"/.test(m[0]) && /alt="[^"]*AI-(skapad|created|generated)[^"]*"/.test(m[0])));
  r.aiMarktSida = Object.values(sidor).every((h) => h.includes(AI) && /AI-(skapad|created|generated)/.test(h));
  r.strukturdata = Object.values(sidor).every((h) => {
    const m = h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    try { return m && JSON.parse(m[1])['@graph'].some((x) => x['@type'] === 'BreadcrumbList'); } catch (e) { return false; }
  });
  // sångernas egna sidor: en spelare, strukturdata för inspelningen med samma upphov som originalet, länk till singeln och tillbaka
  const latsidor = Object.entries(sidor).filter(([v]) => /\/lat\/./.test(v));
  // varje sång har en egen sida (Mattias 2026-12-24); singelns fyra sidor finns bland dem
  r.latsidorna = latsidor.length >= 190 && latsidor.filter(([, h]) => h.includes('/skiva/manga-sjalar"')).length === 4 && latsidor.every(([v, h]) => {
    const m = h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    let g = []; try { g = JSON.parse(m[1])['@graph']; } catch (e) { return false; }
    const rec = g.find((x) => x['@type'] === 'MusicRecording');
    const skiva = '/vreta-sound-system' + (((JSON.parse(m[1])['@graph'].find((x) => x['@type'] === 'MusicRecording') || {}).inAlbum || {}).url || '').replace(VSS, '');
    if (!/^\/vreta-sound-system(\/en)?\/skiva\/[a-z0-9-]+$/.test(skiva) || skiva.startsWith('/vreta-sound-system/en/') !== v.startsWith('/en')) return false;
    return rec && rec.url === VSS + v && rec.inAlbum && rec.inAlbum.url === VSS + skiva.replace('/vreta-sound-system', '')
      && rec.recordingOf && ['lyricist', 'composer'].every((k) => Array.isArray(rec.recordingOf[k]) && rec.recordingOf[k].length >= 1
        && rec.recordingOf[k].every((p) => p['@type'] === 'Person' && p.name && p.name !== 'Virelai' && h.includes('>' + p.name + '</a>')))
      && /^PT\d+M\d+S$/.test(rec.duration) && (h.match(/<audio /g) || []).length === 1
      && h.includes('href="' + skiva + '"') && h.includes('class="lyr"') && /property="og:type" content="music\.song"/.test(h)
      && (sidor[skiva.replace('/vreta-sound-system', '')] || '').includes('href="/vreta-sound-system' + v + '"');
  });
  // sångens sida säger samma sak som skivsidan om vem som leder eller tillägnas, vilken sång som tolkas och om texten
  // är en tidigare version (Barken 2026-12-24: 30 sidor sa "Tillägnad" om den som leder)
  let jamforda = 0, noter = 0;
  r.sammaSomSkivsidan = Object.entries(sidor).filter(([v]) => /\/skiva\/./.test(v)).every(([, h]) => {
    const li = [...h.matchAll(/<li class="lp-lat" id="lat-\d+"[\s\S]*?<\/li>/g)].map((m) => m[0]);
    const det = [...h.matchAll(/<details>[\s\S]*?<\/details>/g)].map((m) => m[0]);
    if (li.length !== det.length) return false;
    return li.every((x, n) => {
      const vem = (x.match(/<span class="lp-vem">([\s\S]*?)<\/span><\/span><span class="d">/) || [])[1];
      const till = (x.match(/<p class="lp-mer lp-latlank"><a href="\/vreta-sound-system((?:\/en)?\/lat\/[a-z0-9-]+)"/) || [])[1];
      const sang = sidor[till];
      if (vem === undefined || !sang) return false;
      const note = (det[n].match(/<p class="lnote">[\s\S]*?<\/p>/) || [''])[0];
      jamforda++; if (note) noter++;
      return sang.includes('<p class="atmo-tags">' + vem + '</p>') && (note ? sang.includes(note) : !sang.includes('class="lnote"'));
    });
  }) && jamforda >= 190 && noter >= 16;
  r.latarnaGarAttSpela = Object.entries(sidor).filter(([v]) => /\/(skiva|lat)\/./.test(v)).every(([, h]) => {
    const src = [...h.matchAll(/<audio[^>]+src="(\/audio\/[^"]+)"/g)].map((m) => m[1]);
    return src.every((s) => fs.existsSync(path.join(PUB, decodeURIComponent(s))));
  }) && Object.entries(sidor).filter(([v]) => /\/skiva\/./.test(v)).reduce((n, [, h]) => n + (h.match(/<audio /g) || []).length, 0) > 0;
  r.profilPaCollective = Object.entries(sidor).filter(([v]) => /\/musiker\/./.test(v)).every(([, h]) => {
    const ids = [...h.matchAll(/href="https:\/\/vretacollective\.com\/(?:en)?#p-([a-z0-9-]+)"/g)].map((m) => m[1]);
    return ids.length >= 1 && ids.every((i) => profiler.has(i));
  });
  r.musikerLankarLatar = Object.entries(sidor).filter(([v]) => /^\/(en\/)?musiker\/(elsa-ryden|micke-strand)$/.test(v))
    .every(([, h]) => /href="\/vreta-sound-system(\/en)?\/skiva\/[a-z0-9-]+#lat-\d+"/.test(h));
  r.internaLankarFinns = Object.values(sidor).every((h) => [...h.matchAll(/<a [^>]*href="(\/vreta-sound-system[^"#]*)/g)].every((m) => {
    const v = m[1].replace(/\/$/, '');
    return v === '/vreta-sound-system' || v === '/vreta-sound-system/en' || /\/mixer$/.test(v)
      || fs.existsSync(path.join(PUB, v, 'index.html'));
  }));
  r.inteTyper = Object.values(sidor).every((h) => !/\b(typer|typpar)\b/i.test(h));
  // B-092 (karaktärsdata v1.1): nya namn på båda språken, elementen på engelska på /en
  r.nyaKaraktarsnamn = Object.entries(sidor).every(([v, h]) => v.startsWith('/en')
    ? !/<dd>The (Emperor|Empress|Mother|Princess|Prince|Scientist|Fool|General|Collaborator|Craftsman|Sage|Steward) ·/.test(h) && !/<dd>The [A-Za-z]+ · (Eld|Vatten|Luft|Jord)<\/dd>/.test(h)
    : !/<dd>(Kejsaren|Kejsarinnan|Modern|Prinsessan|Prinsen|Vetenskapsmannen|Narren|Generalen) ·/.test(h));
  // varje låt har en egen spelare
  r.varjeLatSpelare = Object.entries(sidor).filter(([v]) => /\/skiva\/./.test(v)).every(([, h]) =>
    (h.match(/<li class="lp-lat"/g) || []).length === (h.match(/<audio class="lp-ljud"[^>]+src="\/audio\//g) || []).length);
  // rubrikerna i avsnitten visas: sidan sätter .in på avsnitten (levande.js gömmer .sec-head tills dess)
  r.avsnittVisas = Object.values(sidor).every((h) => h.includes("x.target.classList.add('in')") && h.includes("sek.forEach(function(x){x.classList.add('in')})"));
  r.huvudsidanLankar = huvud.every((h) => /^const LANDNING = \{"band":\{.*"husbandet":"solvarv".*\},"skiva":\{.*"eklinjul":"tusen-ljus".*\}\};$/m.test(h)
    && h.includes('LP("musiker", slug(p[0]))') && h.includes('LP("band", LANDNING.band[k])') && h.includes('LP("skiva", LANDNING.skiva[a.k])'));
  return r;
}

(async () => {
  const sidor = {};
  for (const v of lista) { sidor[v] = las(v); sidor['/en' + v] = las('en' + v); }
  const huvud = ['vreta-sound-system/index.html', 'vreta-sound-system/en/index.html'].map((f) => fs.readFileSync(path.join(PUB, f), 'utf8'));
  const ut = kontroll(sidor, huvud);

  const mw = await import(path.resolve('middleware.js'));
  ut.adressernaNas = lista.every((v) => mw.vart('vretasound.com', v) === '/vreta-sound-system' + v
    && mw.vart('vretasound.com', '/en' + v) === '/vreta-sound-system/en' + v
    && mw.vart('vretasound.com', v + '/') === '/vreta-sound-system' + v)
    && mw.vart('vretasound.com', '/band/a/b') === null && mw.vart('vretacollective.com', '/band/solvarv') === null
    && mw.vart('vretasound.com', '/lat') === null && mw.vart('vretasound.com', '/en/lat/') === null
    && ['/band/:path*', '/en/skiva/:path*', '/musiker', '/lat/:path*', '/en/lat/:path*'].every((m) => mw.config.matcher.includes(m));

  const med = (v, fn) => ({ ...sidor, [v]: fn(sidor[v]) });
  const fel = [
    [{ ...sidor, '/en/band/leonid': null }, huvud],
    [med('/lat/tusen-ljus-i-vreta', (h) => h.replace(/(<p class="atmo-tags">)[\s\S]*?<\/p>/, '$1Tillägnad Elsa Rydén</p>')), huvud],
    [med('/en/lat/ordens-luft', (h) => h.replace(/<p class="lnote">[\s\S]*?<\/p>/, '')), huvud],
    [med('/lat/stigen-forst', (h) => h.replace('<div class="lyr">', '<p class="lnote">x</p><div class="lyr">')), huvud],
    [med('/skiva/etern', (h) => h.replace('<link rel="canonical" href="https://vretasound.com/skiva/etern">', '<link rel="canonical" href="https://vretasound.com/vreta-sound-system/skiva/etern">')), huvud],
    [med('/en/musiker/callum-reid', (h) => h.replace('hreflang="sv" href="https://vretasound.com/musiker/callum-reid"', 'hreflang="sv" href="https://vretasound.com/"')), huvud],
    [med('/skiva/barken', (h) => h.replace(/src="\/audio\/[^"]+"/, 'src="/audio/finns-inte.mp3"')), huvud],
    [med('/musiker/grace-achieng-otieno', (h) => h.replace(/#p-grace-otieno/g, '#p-grace-achieng-otieno')), huvud],
    [med('/band/solvarv', (h) => h.replace(/\/img\/dela\/band-solvarv\.jpg/, '/img/dela/saknas.jpg')), huvud],
    [med('/en/band/solvarv', (h) => h.replace('/img/dela/en/band-solvarv.jpg', '/img/dela/band-solvarv.jpg')), huvud],
    [med('/musiker/arvid-lonn', (h) => h.replace(/(<img [^>]*?)alt="[^"]*"/, '$1alt=""')), huvud],
    [med('/musiker/elsa-ryden', (h) => h.replace('<dd>Uppskattaren ·', '<dd>Prinsessan ·')), huvud],
    [med('/en/musiker/elsa-ryden', (h) => h.replace('<dd>The Appreciator ·', '<dd>The Princess ·')), huvud],
    [med('/en/musiker/callum-reid', (h) => h.replace(/ · Fire<\/dd>/, ' · Eld</dd>')), huvud],
    [med('/skiva/etern', (h) => h.replace(/<audio class="lp-ljud"[^>]*>[\s\S]*?<\/audio>/, '')), huvud],
    [med('/band/leonid', (h) => h.replace("x.target.classList.add('in')", '')), huvud],
    [med('/musiker/micke-strand', (h) => h.replace(/#lat-\d+"/g, '"')), huvud],
    [med('/band/ek-lin', (h) => h.replace('/vreta-sound-system/musiker/elsa-ryden"', '/vreta-sound-system/musiker/elsa-rydn"')), huvud],
    [sidor, [huvud[0].replace('LP("band", LANDNING.band[k])', '""'), huvud[1]]],
    [{ ...sidor, '/en/lat/det-langa-andetaget-heavy-vintage': null }, huvud],
    [med('/lat/manga-sjalar-heavy-vintage', (h) => h.replace('"composer":[{"@type":"Person","name":"Callum Reid"', '"composer":[{"@type":"Person","name":"Virelai"')), huvud],
    [med('/skiva/manga-sjalar', (h) => h.replace('href="/vreta-sound-system/lat/det-langa-andetaget-heavy-vintage"', 'href="/vreta-sound-system/skiva/manga-sjalar"')), huvud],
  ];
  ut.testetFangar = fel.every(([s, h]) => !Object.values(kontroll(s, h)).every(Boolean));
  ut.aiMarkt = fs.readFileSync(__filename, 'utf8').includes(AI);
  ut.ok = Object.values(ut).every(Boolean);
  console.log(JSON.stringify(ut));
  process.exit(ut.ok ? 0 : 1);
})();
