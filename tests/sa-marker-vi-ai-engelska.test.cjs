// F94: engelsk sammanfattning på "Så märker vi AI" (Produktrytm 2026-12-04 avsnitt 4, överförd 2026-12-07).
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
const utanSeo = require('./seo-block.cjs');
const SIG = 'Direction, Ideas, text and design by MS, editing and generation by AI';
const OPEN = '<section lang="en" aria-labelledby="in-english">';
const LANK = '<a href="#in-english" hreflang="en" lang="en">Summary in English</a>';
function antal(s, t) { return s.split(t).length - 1; }
function kontroll(html) {
  const r = {};
  r.ettAvsnitt = antal(html, OPEN) === 1;
  const a = html.indexOf(OPEN), b = html.indexOf('</section>', a);
  const sek = a >= 0 && b > a ? html.slice(a, b) : '';
  r.rubrik = antal(html, '<h2 id="in-english">In English</h2>') === 1 && sek.includes('<h2 id="in-english">In English</h2>');
  r.placering = a > html.indexOf('<h2>Varför</h2>') && html.indexOf('<h2>Varför</h2>') >= 0 && a < html.indexOf('</main>');
  const l = html.indexOf(LANK), h1 = html.indexOf('<h1>'), h2 = html.indexOf('<h2');
  r.lankForst = antal(html, LANK) === 1 && l > h1 && h1 >= 0 && l < h2;
  r.texten = ['Everything on vretacollective.com is made with AI.', 'you should never have to guess', 'Images are generated with ChatGPT', 'no cookies, no tracking, no personal data', 'B-051'].every(t => sek.includes(t));
  r.svenskaOrdet = sek.includes('<span lang="sv">AI-skapat</span>');
  r.sidanSvensk = html.includes('<html lang="sv">');
  r.ingetNytt = !/<script/i.test(html) && !/(src|href)="http/.test(html) && !/localStorage|sessionStorage|document\.cookie/.test(html);
  // Rytmen skrev "exakt 2", men main har sedan PR 77 tre: kommentaren, förklaringen i märkningslistan och sidfoten.
  // Kravets syfte är att F94 inte lägger till någon, så antalet ska vara oförändrat: 3.
  r.signaturOrord = antal(html, SIG) === 3;
  r.datum = html.includes('datetime="2026-12-07"') && html.includes('7 december 2026');
  return r;
}
const html = utanSeo(fs.readFileSync('public/sa-marker-vi-ai.html', 'utf8'));
const ut = kontroll(html);
const a = html.indexOf(OPEN), b = html.indexOf('</section>', a) + '</section>'.length;
const varianter = [
  html.slice(0, a) + html.slice(b),
  html.replace(OPEN, '<section aria-labelledby="in-english">'),
  html.replace('<p>The labelling follows', '<p>' + SIG + '. The labelling follows'),
  html.replace('  <p>' + LANK + '</p>\n', '').replace('<h2>Varför</h2>', '<h2>Varför</h2>\n  <p>' + LANK + '</p>'),
];
ut.testetFangar = varianter.every(v => !Object.values(kontroll(v)).every(Boolean));
ut.aiMarkt = fs.readFileSync(__filename, 'utf8').includes(SIG);
ut.ok = Object.values(ut).every(Boolean);
console.log(JSON.stringify(ut));
process.exit(ut.ok ? 0 : 1);
