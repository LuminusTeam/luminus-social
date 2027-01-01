// Reflektionsloggen (varpen.js): varje person får en egen reflektionsruta bredvid milstolpar och lärdomar.
// Mattias 2026-12-03: reflektionsraderna ska vara personliga, sparas på servern och sammanfattas per vecka som en logg.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
// 2026-12-03: rutan visar också vem personen inspireras av och reflektionens förslag.
const fs = require('fs');
const vm = require('vm');
const s = fs.readFileSync('public/varpen.js', 'utf8');
const k = {};
k.prenumererar_reflektioner = s.includes("sub('reflektioner', function (a) { REF = a; })");
k.prenumererar_veckor = s.includes("sub('reflektion_vecka', function (a) { REFV = a; })");
k.ruta_bredvid_milstolpar = s.indexOf('<span class="label">Reflektioner</span>') > s.indexOf('<span class="label">Milstolpar</span>');
k.text_escapas = /reflektionsruta[\s\S]*esc\(nu\.sammanfattning/.test(s) && /reflektionsruta[\s\S]*esc\(r\.text/.test(s);
k.tomt_lage = s.includes('Reflektionerna fylls på efter varje avstämning och varje kväll.');
k.laddar_inspiration = s.includes("fetch('/data/inspiration-kallor.json')") && JSON.parse(fs.readFileSync('public/data/inspiration-kallor.json', 'utf8')).length === 112;

// Kör funktionen fristående med två veckor och tre rader för en person och en rad för en annan.
const start = s.indexOf('  function veckoNamn(v)');
const slut = s.indexOf('  function personStats(p, full)');
const kod = s.slice(start, slut);
const ctx = {
  REF: [
    { person: 'eon', vecka: '2026-v49', datum: '2026-11-30', tid: '07', text: 'Rad A', kort: 'k-168' },
    { person: 'eon', vecka: '2026-v49', datum: '2026-11-30', tid: '11', text: 'Rad <B>', kort: 'k-168', forslag: [{ typ: 'vreta', text: 'Framtidskväll <vid> elden' }, { typ: 'sajt', text: '' }] },
    { person: 'eon', vecka: '2026-v48', datum: '2026-11-27', tid: '17', text: 'Gammal rad' },
    { person: 'kelda', vecka: '2026-v49', datum: '2026-11-30', tid: '07', text: 'Keldas rad' }
  ],
  REFV: [
    { person: 'eon', vecka: '2026-v48', sammanfattning: 'Förra veckan.' },
    { person: 'eon', vecka: '2026-v49', sammanfattning: 'Den här veckan.', nasta: 'k-168', status: 'pågående vecka' }
  ],
  INSP: [{ person: 'kelda', inspirationer: [{ namn: 'A', linkedin: true, exempel: [] }, { namn: 'B <x>', status: 'att verifiera', exempel: [{ verk: 'V', insikt: 'I', typ: 'sajt', bidrag: 'B' }] }, { namn: 'C', exempel: [] }] }, { person: 'eon', inspiration: { namn: 'Niclas <Hermansson>', domaner: ['framtid'] }, exempel: [{ verk: 'Learning in 2049', insikt: 'Långt perspektiv', bidrag: 'Brev från 2049' }] }],
  esc: (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'),
  fmtDate: (d) => d,
  window: {}
};
vm.createContext(ctx);
vm.runInContext(kod + '\nthis.ut = reflektionsruta({ id: "eon" }); this.tom = reflektionsruta({ id: "ingen" });', ctx);
const ut = ctx.ut;
k.senaste_veckan_forst = ut.indexOf('Vecka 49') >= 0 && ut.indexOf('Vecka 49') < ut.indexOf('Vecka 48');
k.veckans_rader_nyast_forst = ut.indexOf('Rad &lt;B&gt;') >= 0 && ut.indexOf('Rad &lt;B&gt;') < ut.indexOf('Rad A');
k.bara_egna_rader = !ut.includes('Keldas rad');
k.gamla_rader_inte_i_veckan = !ut.includes('Gammal rad');
k.tidigare_veckor_i_details = ut.includes('<details><summary>Tidigare veckor (1)</summary>') && ut.includes('Förra veckan.');
k.tom_person_far_tomt_lage = ctx.tom.includes('Reflektionerna fylls på');
k.inspiration_visas_escapad = ut.includes('Inspireras av') && ut.includes('Niclas &lt;Hermansson&gt;');
k.forslag_visas_escapat = ut.includes('Vreta:</span> Framtidskväll &lt;vid&gt; elden') && !ut.includes('Sajten:');
k.tom_person_utan_inspiration = !ctx.tom.includes('Inspireras av');
k.profil_inspiration = ctx.window.luminusProfil && ctx.window.luminusProfil.inspiration({ id: 'eon' }).includes('Niclas &lt;Hermansson&gt;') && ctx.window.luminusProfil.reflektioner({ id: 'eon' }) === ut;
const tre = ctx.window.luminusProfil.inspiration({ id: 'kelda', name: 'Kelda' });
k.tre_forebilder = tre.includes('följer 3 förebilder') && tre.includes('B &lt;x&gt;') && tre.includes('följs på LinkedIn') && tre.includes('inte verifierade');
k.rad_markerar_overifierad = ctx.reflektionsruta({ id: 'kelda' }).includes('(inte verifierad)') && ctx.reflektionsruta({ id: 'kelda' }).includes('(LinkedIn)');
// De 75 från 2026-12-03 har minst tre förebilder; fler än tre ska vara märkta tillagd. De 37 som kom senare har en huvudförebild (2027-01-01).
const KALLOR = JSON.parse(fs.readFileSync('public/data/inspiration-kallor.json', 'utf8'));
const FORSTA = KALLOR.filter((r) => r.data.kalla.startsWith('Mattias 2026-12-03'));
k.data_tre_per_person = FORSTA.length === 75 && FORSTA.every((r) => r.data.inspirationer.length >= 3 && r.data.inspirationer.slice(3).every((i) => i.tillagd) && r.data.inspirationer.some((i) => i.linkedin));
k.data_alla_har_forebild = KALLOR.every((r) => r.data.inspirationer.length >= 1);
k.ok = Object.values(k).every(Boolean);
console.log(JSON.stringify(k));
process.exit(k.ok ? 0 : 1);
