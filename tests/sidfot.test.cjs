// Mejlsidfötter (Mattias 2027-01-01): en sidfot per medlem i Vreta Collectives designstil, med foto och kontaktinformation.
// Provet stoppar bygget om en sidfot saknas eller skiljer sig från registret, saknar AI-märkning, mejladress eller
// länk till en medlemssida som finns, eller om fotot pekar på en bild som inte finns.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const ROT = path.join(__dirname, '..');
let ok = true;
const fel = (m) => { ok = false; console.log('FEL ' + m); };

try { execFileSync('python3', [path.join(ROT, 'tools/medlemmar/sidfot.py'), '--kontroll'], { stdio: 'pipe' }); console.log('OK  sidfot.py --kontroll'); }
catch (e) { fel(String(e.stdout || e.message).trim()); }

const AI = 'Direction, Ideas, text and design by MS, editing and generation by AI';
const alla = fs.readdirSync(path.join(ROT, 'content/medlemmar')).filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(ROT, 'content/medlemmar', f), 'utf8'))).filter((o) => o.medlem);
let n = 0;
for (const o of alla) {
  const f = path.join(ROT, 'public/sidfot', o.id + '.html');
  if (!fs.existsSync(f)) { fel(o.id + ': sidfoten saknas'); continue; }
  const t = fs.readFileSync(f, 'utf8');
  if (!t.includes(AI) || !t.includes('är en AI-skapad karaktär')) fel(o.id + ': AI-märkningen saknas');
  if (!t.includes('mailto:' + o.epost)) fel(o.id + ': mejladressen saknas');
  if (!t.includes(`/medlem/${o.id}/`) || !fs.existsSync(path.join(ROT, 'public/medlem', o.id, 'index.html'))) fel(o.id + ': medlemssidan saknas');
  const foto = (o.sajt || {}).photo;
  if (foto && (!t.includes(foto) || !fs.existsSync(path.join(ROT, 'public', foto)))) fel(o.id + ': fotot saknas');
  if (/Monica Edgren|Edgren & Seger/.test(t)) fel(o.id + ': förbjudet namn');
  n++;
}
if (ok) console.log(`OK  ${n} sidfötter med foto eller initialer, mejladress, medlemssida och AI-märkning`);
process.exit(ok ? 0 : 1);
