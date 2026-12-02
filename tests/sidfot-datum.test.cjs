// Sidfotens datumrad och engelska AI-märkning (F85 + F88), 2026-12-01.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
const path = require('path');
const SIDOR = ['adventskalender','besok-vreta','grenar','marknad','nytt','sa-marker-vi-ai','sidkarta','tillganglighet'];
// nytt.html har ingen statisk AI-märkningsrad i sidfoten (märkningen hämtas ur nytt.json), så den undantas från lang-kravet.
const UTAN_ENGELSK_RAD = ['nytt'];
// grenar.html får inte visa årtal (tests/grenar.test.cjs, ingaDatum), så den undantas från datumraden.
const UTAN_DATUM = ['grenar'];
const MAN = ['januari','februari','mars','april','maj','juni','juli','augusti','september','oktober','november','december'];
const SPAN = '<span lang="en">Direction, Ideas, text and design by MS, editing and generation by AI</span>';

function sidfot(html) {
  const a = html.indexOf('<footer>'), b = html.indexOf('</footer>', a);
  return a < 0 || b < 0 ? '' : html.slice(a, b);
}

function kontroll(sida, html, idag) {
  const f = sidfot(html);
  const rader = [...f.matchAll(/<p>Senast ändrad <time datetime="(\d{4}-\d{2}-\d{2})">([^<]+)<\/time>\.<\/p>/g)];
  if (UTAN_DATUM.includes(sida)) {
    const spans0 = f.split(SPAN).length - 1;
    return { ettDatum: rader.length === 0, giltigtDatum: true, textMatcharDatum: true, engelskaRaden: spans0 === 1 && !f.replace(SPAN, '').includes('Direction, Ideas, text and design by MS, editing and generation by AI') };
  }
  const r = { ettDatum: rader.length === 1 };
  let giltigt = false, matchar = false;
  if (rader.length === 1) {
    const [, iso, txt] = rader[0];
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    giltigt = dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d && iso <= idag && iso >= '2026-11-01';
    matchar = txt === `${d} ${MAN[m - 1]} ${y}`;
  }
  r.giltigtDatum = giltigt;
  r.textMatcharDatum = matchar;
  const spans = f.split(SPAN).length - 1;
  const losa = f.replace(SPAN, '').includes('Direction, Ideas, text and design by MS, editing and generation by AI');
  r.engelskaRaden = UTAN_ENGELSK_RAD.includes(sida) ? true : spans === 1 && !losa;
  return r;
}

const idag = new Date().toISOString().slice(0, 10);
const ut = {};
let alla = true;
const per = {};
for (const s of SIDOR) {
  const html = fs.readFileSync(path.join('public', s + '.html'), 'utf8');
  per[s] = kontroll(s, html, idag);
  if (!Object.values(per[s]).every(Boolean)) alla = false;
}
ut.allaSidorMed = Object.keys(per).length === 8 && alla;
ut.sidor = Object.keys(per).length;
for (const k of ['ettDatum','giltigtDatum','textMatcharDatum','engelskaRaden']) ut[k] = Object.values(per).every(v => v[k]);
ut.aiMarkt = fs.readFileSync(__filename, 'utf8').includes('Direction, Ideas, text and design by MS, editing and generation by AI');
ut.ingetNyttHamtas = SIDOR.every(s => !/<footer>[\s\S]*?(<script|<link|https?:\/\/)[\s\S]*?<\/footer>/.test(fs.readFileSync(path.join('public', s + '.html'), 'utf8')));
// Självtest: fyra trasiga varianter ska fångas.
const bas = fs.readFileSync('public/sidkarta.html', 'utf8');
const varianter = [
  bas.replace(/\n  <p>Senast ändrad[^\n]*/, ''),
  bas.replace(/datetime="\d{4}-\d{2}-\d{2}"/, 'datetime="2027-01-01"'),
  bas.replace(SPAN, 'Direction, Ideas, text and design by MS, editing and generation by AI'),
  bas.replace(/(<time datetime="[^"]+">)\d+/, '$199'),
];
ut.testetFangar = varianter.every(v => !Object.values(kontroll('sidkarta', v, idag)).every(Boolean));
ut.ok = ut.allaSidorMed && ut.ettDatum && ut.giltigtDatum && ut.textMatcharDatum && ut.engelskaRaden && ut.aiMarkt && ut.ingetNyttHamtas && ut.testetFangar;
console.log(JSON.stringify(ut));
process.exit(ut.ok ? 0 : 1);
