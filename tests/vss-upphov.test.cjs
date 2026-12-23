// Regel för vretasound.com (Mattias 2026-12-23 kl. 22.57 och 23.06): Virelai står inte som kompositör eller textförfattare
// på någon sång. Text och musik ska ändå finnas på varje skiva, och får vara flera namn: bandets musiker.
// (Hos distributören står en verklig person, Mattias Seger. Det är en annan sak och prövas inte här.)
// Prövar skivornas medverkande på svenska och engelska, berättande text som säger att Virelai skrivit sångerna,
// och strukturdatan på landningssidorna. Inget nätverk, inga beroenden. Körs även av tests/kor-alla.cjs.
// Direction, Ideas, text and design by MS, editing and generation by AI
const fs = require('fs');
const path = require('path');
const VSS = 'public/vreta-sound-system';
const TEXT = ['Text', 'Lyrics'], MUSIK = ['Musik', 'Music'];
const SKRIVER = /Virelai(s|'s)? (har skrivit|skriver|skrev|har gett|första version|has written|writes|wrote|has given|first version)|(Text|Musik|Lyrics|Music|Kompositör|Composer)( och musik| and music)?: Virelai|(av|by) Virelai/;

function las(f) { return fs.readFileSync(path.join(VSS, f), 'utf8'); }
function filer(dir, ut = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!['img', 'audio'].includes(e.name)) filer(p, ut); } else if (/\.(html|js|json)$/.test(e.name)) ut.push(p);
  }
  return ut;
}

function kontroll(sidor, alla) {
  const r = {};
  const data = sidor.map((s) => {
    const album = JSON.parse(s.match(/^const ALBUMS = (\[.*\]);$/m)[1]);
    const perf = JSON.parse(s.match(/const PERFORMERS = (\[[\s\S]*?\]);\n/)[1]);
    return { album, perf, musiker: new Set(JSON.parse(s.match(/^const P = (\[[\s\S]*?\]);$/m)[1]).map((p) => p[0])) };
  });
  const rader = data.flatMap((d) => d.album.map((a) => ({ k: a.k, medv: a.medv || d.perf, musiker: d.musiker })));
  const rad = (x, roller) => x.medv.filter(([k]) => roller.includes(k));
  const namn = (v) => v.split(/, | och | and /);
  // varje skiva har en rad för text och en för musik, på båda språken
  r.textOchMusikFinns = rader.length >= 30 && rader.every((x) => rad(x, TEXT).length === 1 && rad(x, MUSIK).length === 1);
  // raderna namnger musiker i banden, minst en, gärna flera
  r.upphovArMusiker = rader.every((x) => [...rad(x, TEXT), ...rad(x, MUSIK)].every(([, v]) => namn(v).length >= 1 && namn(v).every((n) => x.musiker.has(n))));
  // Virelai står inte på någon rad för text, musik eller bearbetning
  r.inteVirelaiIMedverkande = rader.every((x) => x.medv.every(([k, v]) => !/Virelai/.test(v) || !/(text|musik|lyrics|music|kompos|compos|bearbet|adapt|arrang)/i.test(k)));
  // ingen berättande text säger att Virelai skrivit sångerna
  r.inteVirelaiSomSkriver = Object.values(alla).every((t) => !SKRIVER.test(t));
  // tillåtlista: på vretasound.com får Virelai bara nämnas som den som beskriver en sång (granskningen av PR 139)
  r.virelaiBaraBeskriver = Object.values(alla).every((t) => [...t.matchAll(/virelai/gi)].every((m) => /^Virelai (beskriver|describes) /.test(t.slice(m.index, m.index + 20))));
  // strukturdatan anger aldrig Virelai som textförfattare eller kompositör
  r.inteVirelaiIStrukturdata = Object.values(alla).every((t) => !/"(lyricist|composer|author|creator)"\s*:\s*(\[[^\]]*|\{[^}]*)"name"\s*:\s*"Virelai"/.test(t));
  // svenska och engelska har samma namn på raderna
  r.sammaNamnPaBadaSprak = data[0].album.every((a, i) => {
    const b = data[1].album[i], m = (x, roller, d) => ((x.medv || d.perf).find(([k]) => roller.includes(k)) || [0, ''])[1].split(/, | och | and /).join('|');
    return b && b.k === a.k && m(a, TEXT, data[0]) === m(b, TEXT, data[1]) && m(a, MUSIK, data[0]) === m(b, MUSIK, data[1]);
  });
  return r;
}

const sidor = [las('index.html'), las('en/index.html')];
const alla = Object.fromEntries(filer(VSS).map((f) => [f, fs.readFileSync(f, 'utf8')]));
const ut = kontroll(sidor, alla);
const en = path.join(VSS, 'skiva/etern/index.html');
const fel = [
  [[sidor[0].replace('["Text", "Anjali Varma och Marco Bautista"], ["Musik"', '["Text", "Virelai"], ["Musik"'), sidor[1]], alla],
  [[sidor[0], sidor[1].replace('["Music", "Callum Reid, Anjali Varma, Arvid Lönn and Lina Morales"], ["Vocals"', '["Vocals"')], alla],
  [[sidor[0].replace('["Musik", "Elsa Rydén och Micke Strand"]', '["Musik", "Elsa Rydén"]'), sidor[1]], alla],
  [sidor, { ...alla, [en]: alla[en] + 'Virelai skriver en sång till var och en i teamet.' }],
  [sidor, { ...alla, [en]: alla[en] + 'Text: Virelai' }],
  [sidor, { ...alla, [en]: alla[en] + 'Virelais sånger' }],
  [sidor, { ...alla, [en]: alla[en] + 'Låtskrivare: virelai' }],
  [sidor, { ...alla, [en]: alla[en] + '"composer":[{"@type":"Person","name":"Virelai"}]' }],
  [[sidor[0].replace('["Bearbetning för kall och kör", "Grace Achieng Otieno,', '["Bearbetning för kall och kör", "Virelai,'), sidor[1]], alla],
];
ut.testetFangar = fel.every(([s, a]) => !Object.values(kontroll(s, a)).every(Boolean));
ut.aiMarkt = fs.readFileSync(__filename, 'utf8').includes('Direction, Ideas, text and design by MS, editing and generation by AI');
ut.ok = Object.values(ut).every(Boolean);
console.log(JSON.stringify(ut));
process.exit(ut.ok ? 0 : 1);
