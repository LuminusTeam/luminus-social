// Förklaring av "Förhandsgranskning" på /nytt (F81), 2026-12-02.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
const utanSeo = require('./seo-block.cjs');
const RAD = '<p class="forklaring"><span class="status forhandsgranskning">Förhandsgranskning</span> betyder att ändringen är byggd men inte granskad och godkänd än.</p>';
function kontroll(html) {
  const r = {};
  r.enRad = html.split('class="forklaring"').length - 1 === 1;
  r.exaktText = html.includes(RAD);
  const m = html.match(/forhandsgranskning:\s*"([^"]+)"/);
  r.sammaOrd = !!m && m[1] === 'Förhandsgranskning' && RAD.includes('>' + m[1] + '<');
  const main = html.indexOf('<main id="innehall">'), rad = html.indexOf(RAD), ol = html.indexOf('<ol id="lista"');
  r.rattPlats = main >= 0 && rad > main && ol > rad;
  const stil = html.indexOf('.forklaring {'), f60 = html.indexOf('/* F60 utskrift start');
  r.stilFinns = stil >= 0 && f60 > stil;
  r.ingetNyttHamtas = (html.match(/<script/g) || []).length === 1 && !/<link[^>]+https?:/.test(html);
  return r;
}
const html = utanSeo(fs.readFileSync('public/nytt.html', 'utf8'));
const ut = kontroll(html);
ut.aiMarkt = fs.readFileSync(__filename, 'utf8').includes('Direction, Ideas, text and design by MS, editing and generation by AI');
const varianter = [
  html.replace(RAD + '\n', ''),
  html.replace('  ' + RAD + '\n', '').replace('<ol id="lista" aria-live="polite">', '<ol id="lista" aria-live="polite">' + RAD),
  html.replace('godkänd än.', 'godkänd ännu.'),
  html.replace(/  \.forklaring \{[^\n]*\n/, ''),
];
ut.testetFangar = varianter.every(v => !Object.values(kontroll(v)).every(Boolean));
ut.ok = Object.values(ut).every(Boolean);
console.log(JSON.stringify(ut));
process.exit(ut.ok ? 0 : 1);
