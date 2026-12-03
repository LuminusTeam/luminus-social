// Vretas adventskalender (2026-11-29): sidan, datan och att luckorna låses per datum.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
const html = fs.readFileSync('public/adventskalender.html', 'utf8');
const d = JSON.parse(fs.readFileSync('public/data/adventskalender.json', 'utf8'));
const finns = p => fs.existsSync('public' + p);
const L = d.luckor, F = d.fika;
const krav = {
  tjugosjuLuckor: L.length === 27 && L.every((x, i) => x.n === i + 1),
  forstaOchSista: L[0].d === '2026-11-29' && L[26].d === '2026-12-25',
  datumIOrdning: L.every((x, i) => i === 0 || x.d > L[i - 1].d),
  musikerPerLucka: L.every(x => Array.isArray(x.trio) && x.trio.length >= 2),
  bilderFinns: L.filter(x => x.bild).every(x => finns(x.bild)) && F.every(f => finns(f.bild)),
  ljudFinns: L.filter(x => x.ljud).every(x => finns(x.ljud)),
  julbakTillJulafton: F.length === 26 && F.every(f => f.ingr.length && f.steg.length) && L.filter(x => x.fika).length === 26 && L.find(x => x.fika === 26).d === '2026-12-24',
  lasesPerDatum: html.includes("timeZone:'Europe/Stockholm'") && html.includes('x.d <= idag'),
  aiMarkt: html.includes('Direction, Ideas, text and design by MS, editing and generation by AI') && html.includes('AI-skapat'),
  rutaPaStartsidan: fs.readFileSync('public/index.html','utf8').includes('<script src="/advent-ruta.js"></script>') && fs.readFileSync('public/advent-ruta.js','utf8').includes('/adventskalender?ruta') && fs.readFileSync('public/advent-ruta.js','utf8').includes('aria-label="Stäng adventskalendern"'),
  ingenGoogle: !/fonts\.googleapis|fonts\.gstatic/.test(html),
};
const ok = Object.values(krav).every(Boolean);
console.log(JSON.stringify({ ...krav, ok }));
process.exit(ok ? 0 : 1);
