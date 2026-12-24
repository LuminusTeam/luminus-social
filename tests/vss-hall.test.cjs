// Håll kvar på en låt, en skiva eller ett band på vretasound.com: delning och sex emojier som räknas för alla
// (Mattias 2026-12-23 kl. 23.38–23.40). Prövar att skriptet och stilen finns och laddas av huvudsidorna och
// landningssidorna, att de sex emojierna är desamma i skriptet och i databasens regler, att landningssidorna säger
// vad varje låt, skiva och band är, att tabellen bara nås genom funktionerna, och att ett kort tryck inte öppnar menyn.
// Inget nätverk, inga beroenden. Körs även av tests/kor-alla.cjs.
// Direction, Ideas, text and design by MS, editing and generation by AI
const fs = require('fs');
const path = require('path');
const VSS = 'public/vreta-sound-system';
const AI = 'Direction, Ideas, text and design by MS, editing and generation by AI';
const EMOJI = ['alskar', 'diggar', 'tacksam', 'overvaldigad', 'upphetsad', 'njuter'];
const las = (f) => fs.readFileSync(f, 'utf8');

function kontroll(f) {
  const r = {};
  const laddar = (h) => h.includes('<link rel="stylesheet" href="/vreta-sound-system/hall.css">') && /<script src="\/vreta-sound-system\/hall\.js" defer><\/script>/.test(h);
  r.huvudsidornaLaddar = laddar(f.sv) && laddar(f.en);
  r.landningssidornaLaddar = [f.skiva, f.skivaEn, f.lat, f.band, f.hub].every(laddar);
  // samma sex emojier i skriptet och i databasen, i samma ordning
  const iJs = [...f.js.matchAll(/\["([a-z]+)", "[^"]+", "[^"]+", "[^"]+"\]/g)].map((m) => m[1]);
  const iSql = (f.sql.match(/emoji in \(([^)]+)\)/) || [0, ''])[1].split(',').map((x) => x.trim().replace(/'/g, ''));
  r.sexEmojier = iJs.join() === EMOJI.join() && iSql.join() === EMOJI.join();
  // menyn har delning, går att stänga med Escape och öppnas av långt håll, högerklick och knapp
  r.menynHarAllt = ['navigator.share', 'clipboard', '"Escape"', 'contextmenu', 'pointerdown', 'hall-knapp', 'aria-pressed', 'role", "dialog"'].every((x) => f.js.includes(x));
  // ett kort tryck öppnar inte menyn, och trycket efter ett långt håll spelar inte låten
  r.langtHall = /setTimeout\(function\(\)\{ tid = 0; svalj = Date\.now\(\); oppna\(s, s\.el\); \}, (\d+)\)/.test(f.js) && +RegExp.$1 >= 400 && +RegExp.$1 <= 800
    && f.js.includes('ev.stopImmediatePropagation()')
    // menyn tar inte emot något tryck förrän fingret har släppts efter hållet (granskningen av PR 141)
    && f.js.includes('vantaSlapp = nere') && /if\(vantaSlapp \|\| Date\.now\(\) - slappt < \d+\)\{ ev\.preventDefault\(\); ev\.stopImmediatePropagation\(\); return; \}/.test(f.js);
  // landningssidorna säger vad som hålls: varje låt, skivan och bandet, med rätt adress på rätt språk
  const hall = (h) => [...h.matchAll(/data-hall="((?:lat|skiva|band):[a-z0-9-]+)" data-hall-titel="[^"]+" data-hall-url="(https:\/\/vretasound\.com[^"]*)"/g)].map((m) => [m[1], m[2]]);
  const lat = (h) => hall(h).filter(([s]) => s.startsWith('lat:'));
  r.varjeLatMarkt = lat(f.skiva).length === (f.skiva.match(/<li class="lp-lat"/g) || []).length && lat(f.skiva).length === 2
    && lat(f.skiva).every(([, u]) => /^https:\/\/vretasound\.com\/lat\/[a-z0-9-]+$/.test(u));
  r.engelskaAdresser = hall(f.skivaEn).length > 0 && hall(f.skivaEn).every(([, u]) => u.startsWith('https://vretasound.com/en/'));
  r.skivaOchBandMarkta = hall(f.skiva).some(([s]) => s === 'skiva:mangasjalar') && hall(f.band).some(([s]) => s === 'band:karavanen')
    && hall(f.hub).filter(([s]) => s.startsWith('skiva:')).length >= 15 && hall(f.lat).some(([s]) => s.startsWith('lat:'));
  // låtens nyckel är ljudfilens namn, så samma låt räknas lika på huvudsidan och på landningssidorna
  r.sammaNyckel = lat(f.skiva).every(([s]) => f.sv.includes('"' + s.slice(4) + '.mp3"')) && f.js.includes('"lat:" + FILES[i].replace(/\\.mp3$/, "")');
  // tabellen nås bara genom funktionerna, och de prövar vad som skickas in
  r.databasenSkyddad = /enable row level security/.test(f.sql) && /revoke all on public\.vss_reaktioner from anon, authenticated/.test(f.sql)
    && !/create policy/i.test(f.sql) && /primary key \(sak, besokare\)/.test(f.sql) && (f.sql.match(/security definer set search_path = public/g) || []).length === 2
    && /p_sak !~ '\^\(lat\|skiva\|band\):/.test(f.sql) && !/service_role|eyJ/.test(f.js)
    && (f.sql6.match(/enable row level security/g) || []).length === 3 && (f.sql6.match(/revoke all on public\.vss_(saker|takt|salt) from anon, authenticated/g) || []).length === 3
    && !/create policy/i.test(f.sql6) && (f.sql6.match(/security definer set search_path = public/g) || []).length === 2;
  // spärren gäller per källa, och att ta bort sin reaktion prövas före spärren (granskningen av PR 141)
  r.sparrPerKalla = /t\.kalla = v_kalla/.test(f.sql6) && !/from public\.vss_reaktioner r where r\.skapad > now\(\)/.test(f.sql6)
    && f.sql6.indexOf('delete from public.vss_reaktioner r where r.sak = p_sak and r.besokare = p_besokare') < f.sql6.indexOf('raise exception \'för många')
    && /delete from public\.vss_takt t where t\.tid < now\(\) - interval '1 hour'/.test(f.sql6) && /vss_salt/.test(f.sql6);
  // bara kända saker godtas, och varje låt, skiva och band på sajten står i listan
  const kanda = new Set([...f.sql6.matchAll(/\('((?:lat|skiva|band):[a-z0-9-]+)'\)/g)].map((m) => m[1]));
  const paSajten = [...JSON.parse(f.sv.match(/^const FILES = (\[.*\]);$/m)[1]).map((x) => 'lat:' + x.replace(/\.mp3$/, '')),
    ...JSON.parse(f.sv.match(/^const ALBUMS = (\[.*\]);$/m)[1]).map((a) => 'skiva:' + a.k), ...Object.keys(JSON.parse(f.sv.match(/^const LANDNING = (\{.*\});$/m)[1]).band).map((k) => 'band:' + k)];
  r.allaSakerKanda = paSajten.length > 100 && paSajten.every((s) => kanda.has(s)) && hall(f.hub).every(([s]) => kanda.has(s))
    && /not exists \(select 1 from public\.vss_saker s where s\.sak = p_sak\)/.test(f.sql6);
  r.hjalptext = f.sv.includes('Håll kvar för att dela eller reagera.') && f.en.includes('Hold to share or react.');
  r.aiMarkt = [f.js, f.css, f.sql, f.sql6].every((t) => t.includes(AI));
  return r;
}

const f = { sv: las(VSS + '/index.html'), en: las(VSS + '/en/index.html'), js: las(VSS + '/hall.js'), css: las(VSS + '/hall.css'), sql: las('supabase/005_vss_reaktioner.sql'), sql6: las('supabase/006_vss_reaktioner_sparr.sql'),
  skiva: las(VSS + '/skiva/manga-sjalar/index.html'), skivaEn: las(VSS + '/en/skiva/manga-sjalar/index.html'), lat: las(VSS + '/lat/manga-sjalar-heavy-vintage/index.html'),
  band: las(VSS + '/band/karavanen/index.html'), hub: las(VSS + '/skiva/index.html') };
const ut = kontroll(f);
const fel = [
  { ...f, en: f.en.replace('<script src="/vreta-sound-system/hall.js" defer></script>', '') },
  { ...f, band: f.band.replace('hall.css', 'saknas.css') },
  { ...f, js: f.js.replace('["njuter", ', '["nojd", ') },
  { ...f, sql: f.sql.replace("'upphetsad','njuter')", "'upphetsad')") },
  { ...f, js: f.js.replace('}, 550);', '}, 50);') },
  { ...f, js: f.js.replace(/ev\.stopImmediatePropagation\(\)/g, '') },
  { ...f, js: f.js.replace('vantaSlapp = nere', 'vantaSlapp = false') },
  { ...f, skiva: f.skiva.replace(/ data-hall="lat:[^"]+" data-hall-titel="[^"]+" data-hall-url="[^"]+"/, '') },
  { ...f, skivaEn: f.skivaEn.replace(/data-hall-url="https:\/\/vretasound\.com\/en\//, 'data-hall-url="https://vretasound.com/') },
  { ...f, sql: f.sql.replace('alter table public.vss_reaktioner enable row level security;', '') },
  { ...f, sql: f.sql + "\ncreate policy alla on public.vss_reaktioner for select using (true);" },
  { ...f, sv: f.sv.replace('Håll kvar för att dela eller reagera.', '') },
  { ...f, sql6: f.sql6.replace("('skiva:mangasjalar'),", '') },
  { ...f, sql6: f.sql6.replace('t.kalla = v_kalla and t.tid >', 't.tid >') .replace('where t.kalla = v_kalla)', ')') },
  { ...f, sql6: f.sql6.replace('alter table public.vss_takt enable row level security;', '') },
];
ut.testetFangar = fel.every((x) => !Object.values(kontroll(x)).every(Boolean));
ut.ok = Object.values(ut).every(Boolean);
console.log(JSON.stringify(ut));
process.exit(ut.ok ? 0 : 1);
