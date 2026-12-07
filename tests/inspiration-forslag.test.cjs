// Varje inspiration leder till ett förslag i flödet (Mattias 2026-12-04).
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
function kontroll(html) {
  const r = {};
  const f = html.match(/function forslagUrInspiration\(\)\{[\s\S]*?\n\}/);
  r.funktion = !!f;
  r.enPerInspiration = !!f && /state\.posts\.filter\(x=>x\.typ==='inspiration'\)\.map\(/.test(f[0]);
  r.iFlodet = html.includes("state.posts.filter(x=>x.typ!=='inspiration').concat(forslagUrInspiration())");
  r.lankTillInspirationen = html.includes('<a href="#inspiration">Läs inspirationen</a>');
  r.arsringen = html.includes('Årsringen prövar förslaget');
  r.etikett = html.includes("forslag:'Förslag till Vreta Collective'");
  r.foljerPlanering = !!f && /planerad_tid:x\.planerad_tid,status:x\.status/.test(f[0]);
  r.escapas = html.includes('${x.rubrik?`<h2 class="ptitle">${esc(x.rubrik)}</h2>`') && html.includes('<div class="ptext" data-innehall>${esc(x.text)}</div>');
  return r;
}
const html = fs.readFileSync('public/index.html', 'utf8');
const ut = kontroll(html);
ut.aiMarkt = fs.readFileSync(__filename, 'utf8').includes('Direction, Ideas, text and design by MS, editing and generation by AI');
const varianter = [
  html.replace(".concat(forslagUrInspiration())", ''),
  html.replace('planerad_tid:x.planerad_tid,status:x.status', 'status:"publicerad"'),
  html.replace('<a href="#inspiration">Läs inspirationen</a>', ''),
  html.replace('<div class="ptext" data-innehall>${esc(x.text)}</div>', '<div class="ptext" data-innehall>${x.text}</div>'),
];
ut.testetFangar = varianter.every(v => !Object.values(kontroll(v)).every(Boolean));
ut.ok = Object.values(ut).every(Boolean);
console.log(JSON.stringify(ut));
process.exit(ut.ok ? 0 : 1);
