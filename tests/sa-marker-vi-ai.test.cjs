// Kontrollerar F18 "Så märker vi AI": språk, märkning, hopplänk, inga externa resurser, ingen lagring,
// och F34: interna länkar utan .html (vercel.json har cleanUrls).
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
const utanSeo = require('./seo-block.cjs');
const html = utanSeo(fs.readFileSync('public/sa-marker-vi-ai.html', 'utf8'));
const utanKommentarer = html.replace(/<!--[\s\S]*?-->/g, '');
const krav = {
  svenska: /<html lang="sv">/.test(html),
  titel: /<title>Så märker vi AI/.test(html),
  hopplankForst: html.indexOf('class="hoppa"') > -1 && html.indexOf('class="hoppa"') < html.indexOf('<header'),
  mainId: /<main id="innehall">/.test(html),
  aiEtiketter: (html.match(/class="etikett">AI-skapat</g) || []).length >= 3,
  signatur: (html.match(/Direction, Ideas, text and design by MS, editing and generation by AI/g) || []).length >= 2,
  b051: html.includes('B-051'),
  chatgpt: html.includes('ChatGPT'),
  ingaExterna: !/(src|href)="https?:\/\//.test(html) && !/@import|url\(/.test(html),
  ingetSkript: !/<script/i.test(html),
  ingenLagring: !/localStorage|sessionStorage|document\.cookie/.test(html),
  morktLage: html.includes('prefers-color-scheme: dark'),
  renaLankar: !/href="\/[^"]*\.html"/.test(utanKommentarer),
};
const ok = Object.values(krav).every(Boolean);
console.log(JSON.stringify({ ...krav, ok }));
process.exit(ok ? 0 : 1);
