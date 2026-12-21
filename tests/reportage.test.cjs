// R26 Reportage (Mattias 2026-12-09): fliken visar bara typ reportage, 1–2 foton med AI-märkning, ingress och utfällbar text.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
function kontroll(h) {
  const r = {};
  r.flikFilter = h.includes("t==='reportage'?x.typ==='reportage'") && !/t==='reportage'\?\(x\.typ==='reportage'\|\|x\.author/.test(h);
  r.vyFilter = h.includes("function viewReportage(){\n  const list=sortPosts(state.posts).filter(x=>x.typ==='reportage');");
  r.sidopanel = h.includes("filter(x=>x.typ==='reportage').slice(0,3)");
  const i = h.indexOf('if(Array.isArray(x.bilder)'); const rad = h.slice(i, h.indexOf('\n', i));
  r.bilder = i > 0 && rad.includes('.slice(0,2)') && rad.includes('esc(b.url)') && rad.includes('Foto: ${esc(b.foto)}');
  r.aiAlltid = i > 0 && rad.includes('<span class="ai">AI-skapad bild</span></figcaption>') && !rad.includes('b.ai!==false');
  r.ingressBaraReportage = h.includes("x.typ==='reportage'&&x.ingress?`<p class=\"pingress\"");
  r.lasMer = h.includes('<details class="lasmer"><summary>Läs hela reportaget · ${min} min</summary>') && h.includes("x.typ==='reportage'&&(x.text||'').length>1200");
  return r;
}
const html = fs.readFileSync('public/index.html', 'utf8');
const ut = kontroll(html);
const varianter = [
  html.replace("t==='reportage'?x.typ==='reportage'", "t==='reportage'?(x.typ==='reportage'||x.author==='tor-ekvall')"),
  html.replace('<span class="ai">AI-skapad bild</span></figcaption></figure>`).join(\'\');', "${b.ai!==false?'<span class=\"ai\">AI-skapad bild</span>':''}</figcaption></figure>`).join('');"),
  html.replace('.slice(0,2).map(b=>', '.map(b=>'),
];
ut.testetFangar = varianter.every(v => v !== html && !Object.values(kontroll(v)).every(Boolean));
ut.ok = Object.values(ut).every(Boolean);
console.log(JSON.stringify(ut));
process.exit(ut.ok ? 0 : 1);
