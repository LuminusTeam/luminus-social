// Karaktärsnamnen följer B-092 (karaktärsdata v1.1) på hela sajten, på svenska och engelska (2026-12-23).
// Prövar teamets profiler, inspirationskällorna, den engelska ordlistan och musikerna på Vreta Sound System.
// Sångtexterna prövas inte: de är inspelade och sjungs med de gamla orden.
// Inget nätverk, inga beroenden. Körs även av tests/kor-alla.cjs.
// Direction, Ideas, text and design by MS, editing and generation by AI
const fs = require('fs');

const GAMLA_SV = /(?<![\p{L}-])(Kejsaren|Kejsarinnan|Modern|Prinsessan|Prinsen|Vetenskapsmannen|Narren|Generalen)(?![\p{L}-])/u;
const GAMLA_EN = /(?<![\p{L}-])The (Emperor|Empress|Mother|Princess|Prince|Scientist|Fool|General|Collaborator|Craftsman|Craftsperson|Sage|Steward)(?![\p{L}-])/u;
const las = (f) => fs.readFileSync(f, 'utf8');
const pBlock = (t) => t.slice(t.indexOf('\nconst P = ['), t.indexOf('\n];', t.indexOf('\nconst P = [')));

function kontroll(f) {
  const r = {};
  const team = JSON.parse(f.index.match(/const TEAM = (\{.*?\});\n/s)[1]);
  r.teamSvenska = team.people.every((p) => !GAMLA_SV.test(p.character || '') && !GAMLA_SV.test(JSON.stringify(p.profil || {})));
  r.inspirationSvenska = !GAMLA_SV.test(f.insp);
  const d = JSON.parse(f.data);
  r.ordlistanEngelska = Object.values(d).every((v) => typeof v !== 'string' || !GAMLA_EN.test(v))
    && d['Härskaren'] === 'The Ruler' && d['Gycklaren'] === 'The Jester' && d['Den Vise'] === 'The Wise';
  r.ordlistanSvenskaNycklar = Object.keys(d).every((k) => !GAMLA_SV.test(k));
  r.musikernaSvenska = !GAMLA_SV.test(pBlock(f.vss));
  r.musikernaEngelska = !GAMLA_EN.test(pBlock(f.vssEn));
  r.elementPaEngelska = f.vssEn.includes('<dt>Character and element</dt><dd>${p[7]} · ${ELEM[p[8]]}</dd>');
  // på /en är elementet redan översatt när pillret med karaktär och element ritas (granskningen av PR 131)
  r.pillretPaEngelska = f.index.includes("const EL_EN = {Air:'luft',Fire:'eld',Earth:'jord',Water:'vatten'};")
    && (f.index.match(/\(EL\[p\.element\]\|\|EL_EN\[p\.element\]\)/g) || []).length === 2;
  return r;
}

const f = {
  index: las('public/index.html'), insp: las('public/data/inspiration-kallor.json'), data: las('public/data/en/data.json'),
  vss: las('public/vreta-sound-system/index.html'), vssEn: las('public/vreta-sound-system/en/index.html'),
};
const ut = kontroll(f);
const fel = [
  { ...f, index: f.index.replace('"character":"Gycklaren"', '"character":"Narren"') },
  { ...f, insp: f.insp.replace('Gycklaren', 'Narren') },
  { ...f, index: f.index.replace(/\(EL\[p\.element\]\|\|EL_EN\[p\.element\]\)/, 'EL[p.element]') },
  { ...f, data: f.data.replace('"The Ruler"', '"The Emperor"') },
  { ...f, vss: f.vss.replace(/("Uppskattaren")/, '"Prinsessan"') },
  { ...f, vssEn: f.vssEn.replace('"The Appreciator"', '"The Princess"') },
  { ...f, vssEn: f.vssEn.replace('<dt>Character and element</dt>', '<dt>Archetype and element</dt>') },
];
ut.testetFangar = fel.every((x) => !Object.values(kontroll(x)).every(Boolean));
ut.aiMarkt = las(__filename).includes('Direction, Ideas, text and design by MS, editing and generation by AI');
const ok = Object.values(ut).every(Boolean);
console.log(JSON.stringify({ ...ut, ok }));
process.exit(ok ? 0 : 1);
