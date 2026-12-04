// Väven: designsystem 3.0 på sociala sidan (Mattias 2026-12-04: bort med de välvda "gravstens"-porträtten).
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
function kontroll(html, css) {
  const r = {};
  const stilSlut = html.indexOf('</style>');
  const lank = html.indexOf('<link rel="stylesheet" href="/css/vaven.css">');
  r.lankad = lank > -1;
  r.laddasEfterInbyggdStil = lank > stilSlut && stilSlut > -1;
  r.rundaPortratt = /\.arch\{[^}]*border-radius:50%/.test(css);
  r.ingaValvbagar = !/999px 999px 0 0/.test(css);
  r.storaPortratt45 = /\.arch\.big[^{]*\{[^}]*aspect-ratio:4\/5/.test(css);
  r.typsnitt = /--f-display:[^;]*Bodoni/.test(css) && /--f-body:[^;]*Instrument Sans/.test(css);
  r.dagOchNatt = /:root\{/.test(css) && /(\[data-theme="?(dark|natt)"?\]|prefers-color-scheme:\s*dark)/.test(css);
  r.ingenExternResurs = !/https?:\/\//.test(css) && !/@import/.test(css);
  return r;
}
const html = fs.readFileSync('public/index.html', 'utf8');
const css = fs.readFileSync('public/css/vaven.css', 'utf8');
const ut = kontroll(html, css);
ut.aiMarkt = fs.readFileSync(__filename, 'utf8').includes('Direction, Ideas, text and design by MS, editing and generation by AI');
const nytt = JSON.parse(fs.readFileSync('public/data/nytt.json', 'utf8'));
ut.namnbytetLasbart = !nytt.poster.some(p => /Vreta Collective heter nu Vreta Collective/.test(p.titel));
const varianter = [
  [html.replace('<link rel="stylesheet" href="/css/vaven.css">', ''), css],
  [html.replace('<link rel="stylesheet" href="/css/vaven.css">', '').replace('</style>', '</style>').replace(/<style>/, '<link rel="stylesheet" href="/css/vaven.css"><style>'), css],
  [html, css.replace('border-radius:50%', 'border-radius:999px 999px 0 0')],
  [html, css + '\n@import url("https://fonts.example/x.css");'],
];
ut.testetFangar = varianter.every(([h, c]) => !Object.values(kontroll(h, c)).every(Boolean));
ut.ok = Object.values(ut).every(Boolean);
console.log(JSON.stringify(ut));
process.exit(ut.ok ? 0 : 1);
