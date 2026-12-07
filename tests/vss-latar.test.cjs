// Vreta Sound System: låtarna, skivorna och mixern ska hänga ihop på båda språken.
// Varje låt har fil, titel, takt, visdomsrad, tillägnan och text, ligger på precis en skiva och finns i mixern med uppmätt takt.
// Testet läser bara text. Det ser inte om längden stämmer med ljudfilen eller om en engelsk rad hör till rätt svensk rad; det prövas för hand.
// Skivsektionen ligger ovanför banden, och menyn följer sidans ordning. Tillkom när 20 låtar och fyra skivor lades in 7 dec 2026.
// Leonid, Ek & Lin och Karavanen står med sina egna namn på sina skivomslag; övriga skivor är Husbandets (Mattias 7 dec 2026 kl. 20.51).
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
const { spawnSync } = require('child_process');

const las = (f) => fs.readFileSync(f, 'utf8');
const rad = (src, namn) => { const m = src.match(new RegExp('^const ' + namn + ' = (.*);[ \\t]*$', 'm')); return m ? JSON.parse(m[1]) : null; };
const ORD = { sv: ['noll', 'en', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva', 'tolv', 'tretton', 'fjorton', 'femton'],
  en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen'] };

const slug = (x) => x.toLowerCase().replace(/[åä]/g, 'a').replace(/ö/g, 'o').replace(/é/g, 'e').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const sek = (x) => { const [m, s] = x.split(':').map(Number); return m * 60 + s; };

function sida(src, sprak) {
  const d = {};
  for (const n of ['FILES', 'SONGS', 'ALBUMS', 'WIS', 'DEDI', 'ROLES', 'LYR', 'VERSION_TXT']) d[n] = rad(src, n);
  d.SVT = sprak === 'en' ? rad(src, 'SV_TITLES') : null;
  d.ordning = [...src.matchAll(/<section id="([a-z]+)">/g)].map((m) => m[1]);
  d.meny = [...src.slice(src.indexOf('<nav class="nav"'), src.indexOf('</nav>')).matchAll(/data-go="([a-z]+)"/g)].map((m) => m[1]);
  const lada = src.slice(src.indexOf('<nav class="drawer"'), src.indexOf('</nav>', src.indexOf('<nav class="drawer"')));
  d.lada = [...lada.matchAll(/data-go="([a-z]+)"><i>(\d+)<\/i>/g)].map((m) => [m[1], m[2]]).filter((x) => x[0] !== 'topp');
  d.ladaAntal = (lada.match(/data-go="latarna">.*?<span>(\d+) /) || [])[1];
  d.ingress = (src.match(/<section id="latarna">[\s\S]*?<p class="lead">([\s\S]*?)<\/p>/) || [])[1] || '';
  d.rubrik = (src.match(/<section id="latarna">[\s\S]*?<h2>([\s\S]*?)<\/h2>/) || [])[1] || '';
  return d;
}

function kontroller(t) {
  const sv = sida(t.sv, 'sv'), en = sida(t.en, 'en');
  const n = sv.SONGS ? sv.SONGS.length : -1;
  const k = {};
  const bada = (f) => f(sv, 'sv') && f(en, 'en');
  k.allaListorLikaLanga = bada((d) => ['FILES', 'SONGS', 'WIS', 'DEDI', 'LYR'].every((x) => Array.isArray(d[x]) && d[x].length === n)) && en.SVT.length === n && n >= 35;
  k.varjeLatHelt = bada((d) => d.SONGS.every((s, i) => s[0] && s[1] >= 50 && s[1] <= 100 && /^\d:\d\d$/.test(s[2]) && s[3] && d.WIS[i] && d.DEDI[i][0] && ['Eld', 'Vatten', 'Luft', 'Jord'].includes(d.DEDI[i][1]) && d.ROLES[d.DEDI[i][0]]));
  k.filnamnen = sv.FILES.every((f) => /^[a-z0-9-]+-v\d+\.mp3$/.test(f)) && new Set(sv.FILES).size === n;
  // filnamnet är tillägnan, titel och version, så två filer kan inte byta plats obemärkt
  k.filenFoljerLaten = sv.FILES.every((f, i) => f === `${slug(sv.DEDI[i][0])}-${slug(sv.SONGS[i][0])}-${slug(sv.SONGS[i][3])}-v1.mp3`);
  // filen finns på disk, eller i gits index när mappen inte är utcheckad (gles utcheckning)
  const index = (() => { const g = spawnSync('git', ['ls-files', 'public/audio'], { encoding: 'utf8' }); return g.status === 0 ? new Set(g.stdout.split('\n')) : new Set(); })();
  k.ljudfilernaFinns = sv.FILES.every((f) => fs.existsSync('public/audio/' + f) || index.has('public/audio/' + f));
  k.sammaPaBadaSpraken = JSON.stringify(sv.FILES) === JSON.stringify(en.FILES) && sv.SONGS.every((s, i) => s[1] === en.SONGS[i][1] && s[2] === en.SONGS[i][2])
    && JSON.stringify(sv.DEDI) === JSON.stringify(en.DEDI) && en.SVT.every((x, i) => x === sv.SONGS[i][0])
    && JSON.stringify(sv.ALBUMS.map((a) => [a.k, a.name, a.cat, a.tracks, a.ac, a.bg, a.bg2, a.motif, a.band || '', a.up.map((u) => u[1])])) === JSON.stringify(en.ALBUMS.map((a) => [a.k, a.name, a.cat, a.tracks, a.ac, a.bg, a.bg2, a.motif, a.band || '', a.up.map((u) => u[1])]));
  const spar = sv.ALBUMS.flatMap((a) => a.tracks);
  k.varjeLatPaEnSkiva = spar.length === n && new Set(spar).size === n && spar.every((i) => Number.isInteger(i) && i >= 0 && i < n);
  k.katalognummer = sv.ALBUMS.every((a, i) => a.cat === 'VSS-' + String(i + 1).padStart(3, '0')) && new Set(sv.ALBUMS.map((a) => a.k)).size === sv.ALBUMS.length;
  k.statusStammer = sv.ALBUMS.every((a) => (a.tracks.length > 0) === /^Utgiven /.test(a.status)) && en.ALBUMS.every((a) => (a.tracks.length > 0) === /^Released /.test(a.status));
  // omslaget har ett motiv för varje skiva (den sista grenen, utan namn, är Pollens)
  k.omslagFinns = [t.sv, t.en].every((src) => sv.ALBUMS.every((a) => a.motif === 'pollen' || src.includes('a.motif === "' + a.motif + '"')));
  // bandens egna skivor bär bandets namn på omslaget och i raden bredvid; övriga skivor är Husbandets
  const BAND = { leonid: 'Leonid', eklin: 'Ek & Lin', karavanen: 'Karavanen' };
  k.bandetsNamnPaOmslaget = bada((d) => d.ALBUMS.every((a) => (a.band || '') === (BAND[a.k] || '') && (!a.band || a.band === a.name)))
    && [t.sv, t.en].every((src) => src.includes('fill="${ac}">${esc((a.band || "Husbandet").toUpperCase())}</text>') && !src.includes('>HUSBANDET</text>')
      && src.includes('· ${esc(a.band || "Husbandet")} · Vreta Sound System') && src.split('(al && al.band ? "" : "Husbandet · ")').length === 3 && !src.includes('"Husbandet · " +'));
  k.texternaHarSammaForm = sv.LYR.every((l, i) => l.length > 0 && l.length === en.LYR[i].length && l.every((a, j) => a.l.length === en.LYR[i][j].l.length && !!a.d === !!en.LYR[i][j].d)
    && l.some((a) => /Refräng/.test(a.h)) && en.LYR[i].some((a) => /Chorus/.test(a.h)));
  k.engelskaTexterOversatta = en.LYR.slice(15).every((l, i) => l.every((a, j) => a.l.every((x, m) => x && x !== sv.LYR[i + 15][j].l[m])));
  // inget svenskt kvar på engelska sidan: rubriker, anvisningar, visdomsrader, titlar och versionsord
  k.engelskanArEngelsk = en.LYR.every((l) => l.every((a) => !/^(Vers|Refräng|Bro|Stick)( |$)/.test(a.h)))
    && en.LYR.slice(15).every((l, i) => l.every((a, j) => !a.d || a.d !== sv.LYR[i + 15][j].d))
    && en.WIS.every((w, i) => w !== sv.WIS[i]) && en.SONGS.every((x, i) => x[0] !== sv.SONGS[i][0])
    && en.SONGS.every((x) => x[3] in en.VERSION_TXT) && sv.SONGS.every((x) => x[3] in sv.VERSION_TXT);
  // sidan: skivorna före banden, och menyerna i samma ordning som sidan
  const utanVideo = (o) => o.filter((x) => ['latarna', 'banden', 'musikerna', 'ljudet'].includes(x));
  k.skivornaForeBanden = bada((d) => JSON.stringify(utanVideo(d.ordning)) === '["latarna","banden","musikerna","ljudet"]');
  k.menynFoljerSidan = bada((d) => JSON.stringify(utanVideo(d.meny)) === JSON.stringify(utanVideo(d.ordning)) && JSON.stringify(d.lada.map((x) => x[0]).filter((x) => x !== 'video')) === JSON.stringify(utanVideo(d.ordning))
    && d.lada.slice(0, 4).every((x, i) => +x[1] === i + 1));
  const ute = sv.ALBUMS.filter((a) => a.tracks.length).length, in_ = sv.ALBUMS.length - ute;
  k.antalenIRubrikerna = bada((d, s) => +d.ladaAntal === d.ALBUMS.length && d.rubrik.toLowerCase().includes(ORD[s][d.ALBUMS.length])
    && d.ingress.toLowerCase().includes(s === 'sv' ? `${ORD.sv[ute]} skivor är utgivna och ${ORD.sv[in_]} spelas in` : `${ORD.en[ute]} records are out and ${ORD.en[in_]} are being recorded`));
  k.entalIStatusraden = t.sv.includes('n === 1 ? "1 sång"') && t.en.includes('n === 1 ? "1 song"') && !/\$\{a\.(up|tracks)\.length\} (sånger|songs)/.test(t.sv + t.en);
  k.nastaFoljerSkivorna = [t.sv, t.en].every((src) => src.includes('const ORDER = ALBUMS.flatMap(a => a.tracks);') && !src.includes('% SONGS.length')
    && src.includes('const nasta = () => ORDER[(ORDER.indexOf(cur) + 1) % ORDER.length];')
    && src.includes('$("#nx").addEventListener("click", () => play(nasta()));') && src.includes('audio.addEventListener("ended", () => play(nasta()));'));
  // mixern: samma låtar i samma ordning, med uppmätt takt för var och en
  const g = JSON.parse(t.grid.slice(t.grid.indexOf('['), t.grid.lastIndexOf(']') + 1));
  k.mixernHarSammaLatar = t.mixer.every((m) => JSON.stringify(rad(m, 'FILES')) === JSON.stringify(sv.FILES)
    && JSON.stringify(rad(m, 'SV_T')) === JSON.stringify(sv.SONGS.map((s) => s[0])) && JSON.stringify(rad(m, 'EN_T')) === JSON.stringify(en.SONGS.map((s) => s[0])));
  k.taktFinnsForVarjeLat = g.length === n && g.every((x, i) => x.bpm >= 50 && x.bpm <= 100 && Math.abs(x.bpm - sv.SONGS[i][1]) <= 1 && x.root >= 0 && x.root <= 11 && (x.minor === 0 || x.minor === 1)
    && x.b.length > 100 && x.b.every((v, j) => j === 0 || v > x.b[j - 1]));
  // slagen börjar i låtens början och slutar före dess slut
  k.taktenRymsILaten = g.length === n && g.every((x, i) => x.b[0] < 20 && x.b[x.b.length - 1] <= sek(sv.SONGS[i][2]) + 1 && x.b[x.b.length - 1] >= sek(sv.SONGS[i][2]) - 20);
  k.taktfilenHarVersion = t.mixer.every((m) => /<script src="\/vreta-sound-system\/mixer\/grid\.js\?v=\d+"><\/script>/.test(m));
  return k;
}

const t = {
  sv: las('public/vreta-sound-system/index.html'), en: las('public/vreta-sound-system/en/index.html'),
  mixer: [las('public/vreta-sound-system/mixer/index.html'), las('public/vreta-sound-system/en/mixer/index.html')], grid: las('public/vreta-sound-system/mixer/grid.js'),
};
const krav = kontroller(t);

// Testet ska fånga felen det är till för: varje ändring nedan ska göra minst en kontroll röd.
const bytRad = (src, namn, f) => src.replace(new RegExp('^(const ' + namn + ' = )(.*)(;[ \\t]*)$', 'm'), (_, a, b, c) => a + JSON.stringify(f(JSON.parse(b))) + c);
const bytPlats = (x) => { [x[20], x[21]] = [x[21], x[20]]; return x; };
const mutationer = [
  { ...t, sv: bytRad(t.sv, 'FILES', (x) => x.slice(0, -1)) },                                             // en fil saknas i listan
  { ...t, sv: bytRad(t.sv, 'ALBUMS', (x) => { x[0].tracks.push(x[1].tracks[0]); return x; }) },           // en låt på två skivor
  { ...t, en: bytRad(t.en, 'ALBUMS', (x) => { x[3].tracks = []; return x; }) },                           // engelskan har tappat en skivas låtar
  { ...t, en: bytRad(t.en, 'LYR', (x) => { x[20] = JSON.parse(t.sv.match(/^const LYR = (.*);[ \t]*$/m)[1])[20]; return x; }) }, // svensk text på engelska sidan
  { ...t, sv: t.sv.replace('<section id="latarna">', '<section id="x">').replace('<section id="banden">', '<section id="latarna">').replace('<section id="x">', '<section id="banden">') }, // banden före skivorna
  { ...t, grid: t.grid.slice(0, t.grid.lastIndexOf(',{"bpm"')) + '];' },                                 // sista låten saknar takt
  { ...t, mixer: [t.mixer[0], bytRad(t.mixer[1], 'SV_T', (x) => x.slice().reverse())] },                  // mixern i annan ordning
  { ...t, sv: t.sv.replace('skivor är utgivna', 'skivor är ute') },                                       // ingressens antal går inte att läsa
  { ...t, sv: bytRad(t.sv, 'FILES', bytPlats), en: bytRad(t.en, 'FILES', bytPlats), mixer: t.mixer.map((m) => bytRad(m, 'FILES', bytPlats)) }, // två filer har bytt plats överallt
  { ...t, en: bytRad(t.en, 'LYR', (x) => { x[30][1].h = 'Vers 1'; return x; }) },                         // svensk rubrik på engelska sidan
  { ...t, en: bytRad(t.en, 'LYR', (x) => { x[30][0].d = JSON.parse(t.sv.match(/^const LYR = (.*);[ \t]*$/m)[1])[30][0].d; return x; }) }, // svensk anvisning på engelska sidan
  { ...t, en: bytRad(t.en, 'WIS', (x) => { x[25] = JSON.parse(t.sv.match(/^const WIS = (.*);[ \t]*$/m)[1])[25]; return x; }) },           // svensk visdomsrad på engelska sidan
  { ...t, en: bytRad(t.en, 'SONGS', (x) => { x[33][3] = 'Teamsång'; return x; }) },                       // svenskt versionsord på engelska sidan
  { ...t, sv: t.sv.replace('audio.addEventListener("ended", () => play(nasta()));', 'audio.addEventListener("ended", () => play(cur + 1));') }, // nästa låt efter nummer igen
  { ...t, grid: t.grid.replace(/\{"bpm":[^{]*$/, (m) => m.replace(/"b":\[([^\]]*)\]/, (_, b) => '"b":[' + b.split(',').map((v) => (+v + 30).toFixed(3)).join(',') + ']')) }, // sista låtens slag förskjutna 30 s
  { ...t, mixer: [t.mixer[0].replace('grid.js?v=2', 'grid.js'), t.mixer[1]] },                            // taktfilen hämtas utan versionsnummer
  { ...t, sv: bytRad(t.sv, 'ALBUMS', (x) => { delete x[8].band; return x; }), en: bytRad(t.en, 'ALBUMS', (x) => { delete x[8].band; return x; }) }, // Leonids skiva har tappat bandets namn
  { ...t, en: t.en.replace('${esc((a.band || "Husbandet").toUpperCase())}</text>', 'HUSBANDET</text>') },  // omslaget säger Husbandet på alla skivor igen
  { ...t, sv: bytRad(t.sv, 'ALBUMS', (x) => { x[3].band = 'Leonid'; return x; }), en: bytRad(t.en, 'ALBUMS', (x) => { x[3].band = 'Leonid'; return x; }) }, // en av Husbandets skivor har fått ett annat bandnamn
];
krav.testetFangar = mutationer.every((m) => { try { return Object.values(kontroller(m)).some((v) => v === false); } catch (_) { return true; } });

const ok = Object.values(krav).every(Boolean);
console.log(JSON.stringify({ ...krav, ok }));
process.exit(ok ? 0 : 1);
