// Flödets flikar Flöde · Reportage · Inspiration, förslag från inspirationen och Vreta-märket (Mattias 2026-12-04).
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
function kontroll(html) {
  const r = {};
  const f = html.match(/function flodesFlikar\(akt\)\{[^\n]*/);
  r.flikfunktion = !!f;
  const ord = f ? [...f[0].matchAll(/\['(flode|reportage|inspiration)','([^']+)'\]/g)].map(m => m[1] + ':' + m[2]).join(',') : '';
  r.ordning = ord === 'flode:Flöde,reportage:Reportage,inspiration:Inspiration';
  r.antal = !!f && f[0].includes('<small>${n(k)} inlägg</small>');
  r.aktivMarkerad = !!f && f[0].includes('aria-current="page"');
  r.treVyer = ["flodesFlikar('flode')", "flodesFlikar('reportage')", "flodesFlikar('inspiration')"].every(x => html.includes(x));
  r.storaMal = /\.flodesflikar a\{[^}]*min-height:48px/.test(html);
  r.synligFokus = /\.flodesflikar a:focus-visible\{outline:2px/.test(html);
  r.forslagIFlodet = html.includes("${flodesFlikar('flode')}\n   ${inspTeaser()}") && /function inspTeaser\(\)\{[^\n]*href="#inspiration"/.test(html);
  r.forslagEscapas = /function inspTeaser\(\)\{[^\n]*esc\(b\.text\)/.test(html);
  r.vretaMarke = html.includes('${vretaChip(x)}') && /function vretaChip\(x\)\{[^\n]*esc\(d\.join/.test(html);
  r.ingenExternResurs = !/flodesflikar[^\n]*https?:\/\//.test(html);
  return r;
}
const html = fs.readFileSync('public/index.html', 'utf8');
const ut = kontroll(html);
ut.aiMarkt = fs.readFileSync(__filename, 'utf8').includes('Direction, Ideas, text and design by MS, editing and generation by AI');
const varianter = [
  html.replace("[['flode','Flöde'],['reportage','Reportage'],['inspiration','Inspiration']]", "[['flode','Flöde'],['inspiration','Inspiration'],['reportage','Reportage']]"),
  html.replace("   ${inspTeaser()}\n", ''),
  html.replace('${vretaChip(x)}', ''),
  html.replace('min-height:48px', 'min-height:30px'),
  html.replace('esc(b.text)', 'b.text'),
];
ut.testetFangar = varianter.every(v => !Object.values(kontroll(v)).every(Boolean));
ut.ok = Object.values(ut).every(Boolean);
console.log(JSON.stringify(ut));
process.exit(ut.ok ? 0 : 1);
