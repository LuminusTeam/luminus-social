// Skivkarusellen ovanför hjälten på vretasound.com (Mattias 2026-12-23: "På Vreta sound, ovanför herobilden,
// skapa en karuell med alla färdiga skivorna. Klickar man på skivan så öppnar man skivan med låtarna.")
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI
const fs = require('fs');
const path = require('path');
const las = (f) => fs.readFileSync(path.join(__dirname, '..', 'public/vreta-sound-system', f), 'utf8');

function kontroll(html, sp) {
  const fel = [];
  const k = html.indexOf('<section class="karusell"'), h = html.indexOf('<div class="hero">');
  if (k < 0) fel.push('karusellen saknas');
  else if (!(k < h && html.indexOf('<main id="topp">') < k)) fel.push('karusellen ligger inte överst, ovanför hjälten');
  if (!html.includes(sp === 'en' ? '>Released albums</p>' : '>Utgivna skivor</p>')) fel.push('rubriken saknas eller är på fel språk');
  if (!html.includes(`ALBUMS.filter(a => /^${sp === 'en' ? 'Released' : 'Utgiven'}/.test(a.status || ""))`)) fel.push('visar inte just de utgivna skivorna');
  if (!html.includes('const dit = "#skiva-" + b.dataset.skiva;') || !html.includes('if(location.hash === dit) franAdress(); else location.hash = dit;')) fel.push('klicket öppnar inte skivan');
  if (!/if\(reduce\) return;\s*\n\s*\/\/ glider fram/.test(html)) fel.push('glider även vid minskad rörelse');
  if (!html.includes('if(stoppad || document.hidden || ram.matches(":hover") || ram.contains(document.activeElement) || Date.now() - rord < 8000) return;')) fel.push('stannar inte vid pekare, fokus, beröring och paus');
  if (!/<button class="kar-paus" type="button" aria-pressed="false">[^<]+<\/button>/.test(html)) fel.push('pausknappen saknas (WCAG 2.2.2)');
  // Tusen ljus först; efter den får fler skivor stå (singeln Många själar, 2026-12-23)
  if (!/const FORST = \["eklinjul"[,\]]/.test(html) || !html.includes('ute.sort((a, b) => (FORST.includes(a.k)')) fel.push('Tusen ljus ligger inte först');
  if (!html.includes('.karusell + .hero{min-height:0;')) fel.push('hjälten trycks ner under vecket');
  // en hög skivrad (Ek & Lin med Tusen ljus inuti) blev aldrig synlig i en låg mobilskärm (2026-12-23)
  if (!html.includes('e.intersectionRect.height >= innerHeight * .25')) fel.push('höga skivrader kan förbli osynliga');
  if (!html.includes('for(let p = rad.parentElement; p; p = p.parentElement) if(p.classList.contains("rev")) p.classList.add("in");')) fel.push('raden runt en underskiva kan stå kvar osynlig');
  if (/\.kar-rubrik\{[^}]*color:var\(--gold\)/.test(html)) fel.push('rubriken i guld har för låg kontrast i Gryning');
  if (!/<button class="kar-pil" data-kar="-1" aria-label="[^"]+">/.test(html) || !/<button class="kar-pil" data-kar="1" aria-label="[^"]+">/.test(html)) fel.push('pilarna saknar etiketter');
  if (!html.includes(`aria-label="${sp === 'en' ? 'Open the album' : 'Öppna skivan'} \${esc(a.name)}`)) fel.push('skivknapparna saknar etikett');
  if (!html.includes('.kar-skiva .kar-omslag{transition:none}')) fel.push('rörelsen stängs inte av vid prefers-reduced-motion');
  // omslagen i karusellen rör sig som de stora omslagen (Mattias 2026-12-24), och pausknappen stannar även dem
  if (!['.spin', '.breathe2', '.mane', '.flyt'].every((k) => html.includes(',.kar-omslag ' + k + '{'))) fel.push('omslagen i karusellen står still');
  if (!html.includes('.karusell:has(.kar-paus[aria-pressed="true"]) .kar-omslag *{animation-play-state:paused}')) fel.push('pausknappen stannar inte omslagens rörelse');
  return fel;
}

const sidor = { sv: las('index.html'), en: las('en/index.html') };
let ok = true;
for (const [sp, html] of Object.entries(sidor)) {
  const f = kontroll(html, sp);
  console.log(f.length ? `FEL ${sp}: ${f.join(', ')}` : `OK  karusellen på ${sp === 'en' ? 'den engelska' : 'den svenska'} sidan`);
  if (f.length) ok = false;
}
// minst åtta utgivna skivor finns att visa
const A = JSON.parse(sidor.sv.match(/^const ALBUMS = (.*);$/m)[1]);
const ute = A.filter((a) => /^Utgiven/.test(a.status || ''));
if (ute.length < 8) { ok = false; console.log('FEL bara ' + ute.length + ' utgivna skivor'); } else console.log(`OK  ${ute.length} utgivna skivor i karusellen`);

const sv = sidor.sv;
const mut = [
  ['omslagen står still', sv.replace(',.kar-omslag .flyt{', '{')],
  ['paus stannar inte omslagen', sv.replace('.kar-omslag *{animation-play-state:paused}', '')],
  ['ingen karusell', sv.replace('<section class="karusell"', '<section class="x"')],
  ['under hjälten', sv.replace(/<section class="karusell"[\s\S]*?<\/section>\n/, '').replace('</main>', '<section class="karusell"></section></main>')],
  ['alla skivor', sv.replace('ALBUMS.filter(a => /^Utgiven/.test(a.status || ""))', 'ALBUMS')],
  ['klick utan adress', sv.replace('if(location.hash === dit) franAdress(); else location.hash = dit;', '')],
  ['rör sig trots lugnt läge', sv.replace(/if\(reduce\) return;(\s*\n\s*\/\/ glider fram)/, '$1')],
  ['hög rad osynlig', sv.replace(' || e.intersectionRect.height >= innerHeight * .25', '')],
  ['förälder osynlig', sv.replace('for(let p = rad.parentElement; p; p = p.parentElement) if(p.classList.contains("rev")) p.classList.add("in");', '')],
  ['Tusen ljus inte först', sv.replace('const FORST = ["eklinjul", ', 'const FORST = [')],
  ['glider trots fokus', sv.replace(' || ram.contains(document.activeElement)', '')],
  ['ingen pausknapp', sv.replace(/<button class="kar-paus"[^>]*>[^<]*<\/button>/, '')],
  ['hjälten en skärmhöjd', sv.replace('.karusell + .hero{min-height:0;', '.karusell + .hero{min-height:calc(100svh - 120px);')],
];
const missade = mut.filter(([, m]) => kontroll(m, 'sv').length === 0).map(([n]) => n);
if (missade.length) { ok = false; console.log('FEL mutationer fångades inte: ' + missade.join(', ')); } else console.log('OK  alla mutationer fångas');
process.exit(ok ? 0 : 1);
