// Kompletta profiler och kalenderns veckobläddring fyra veckor bakåt (Mattias 2027-01-01).
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
function team(html) { const i = html.indexOf('=', html.indexOf('const TEAM')) + 1; let d = 0, s = false, e = false, j = html.indexOf('{', i); for (let k = j; k < html.length; k++) { const c = html[k]; if (s) { if (e) e = false; else if (c === '\\') e = true; else if (c === '"') s = false; } else if (c === '"') s = true; else if (c === '{') d++; else if (c === '}' && --d === 0) return JSON.parse(html.slice(j, k + 1)); } }
function kontroll(html, fav, ui) {
  const r = {}; const T = team(html);
  const P = T.people.filter(p => !p.special && p.id !== 'mattias-seger');
  r.allaFaltIfyllda = P.every(p => p.role && p.character && p.element && p.photo && p.sections.every(x => x.title === 'Om Virelai' || x.items.length && x.items.every(i => i.text && String(i.text).trim())));
  r.minstTvaJobbOchPrestationer = P.every(p => ['Tidigare jobb', 'Achievements'].every(t => p.sections.find(x => x.title === t).items.length >= 2));
  r.elementSummerarTillHundra = P.every(p => Object.values(p.profil.fordelning).reduce((a, b) => a + b, 0) === 100 && p.profil.nasta.length >= 2);
  r.favoriterForAlla = P.every(p => fav.personer[p.id]) && !fav.personer['mattias-seger'];
  r.veckoblaedring = html.includes('const CAL_BAKAT=4;') && html.includes('aria-describedby="calvrub" data-calvecka="${off+1}"${off>=CAL_BAKAT?\' disabled\':\'\'}') && html.includes("Math.max(0,Math.min(CAL_BAKAT,cv.dataset.calvecka|0))");
  r.veckanFiltreras = html.includes('b<now&&a<vb.getTime()&&b>va.getTime()');
  r.tillganglig = html.includes('aria-label="Bläddra bland veckor"') && html.includes('.chip:disabled{opacity:.45');
  // Veckologiken körs på riktigt, i svensk tid: årsskifte, ny vecka och veckan då sommartiden börjar
  try {
    const kod = ['function sthlm(', 'function calVecka(', 'function veckoNr('].map(n => { const i = html.indexOf(n); return html.slice(i, html.indexOf('\n', i)); }).join('\n');
    const { calVecka, veckoNr } = new Function(kod + '\nreturn {calVecka,veckoNr};')();
    const v = (iso, off) => { const [x, y, m] = calVecka(off, Date.parse(iso)); return [x.toISOString(), y.toISOString(), veckoNr(m), new Date(m.getTime() + 6 * 864e5).toISOString().slice(0, 10)].join(' '); };
    r.arsskifte = v('2027-01-01T12:10:00Z', 0) === '2026-12-27T23:00:00.000Z 2027-01-03T23:00:00.000Z 53 2027-01-03' && v('2027-01-01T12:10:00Z', 4).includes(' 49 2026-12-06');
    r.nyVeckaISvenskTid = v('2027-01-03T23:30:00Z', 0).includes(' 1 2027-01-10') && v('2027-01-03T23:30:00Z', 1).includes(' 53 ');
    r.sommartid = v('2027-04-01T10:00:00Z', 1) === '2027-03-21T23:00:00.000Z 2027-03-28T22:00:00.000Z 12 2027-03-28';
  } catch (e) { r.arsskifte = r.nyVeckaISvenskTid = r.sommartid = false; }
  r.engelska = ['Den här veckan', 'Veckan före', 'Veckan efter', 'Inget i kalendern den här veckan.', 'Inget i kalendern den veckan.'].every(k => ui.fraser[k]) && ui.monster.some(m => m[0] === '^Vecka (\\d+) · (.+)$');
  return r;
}
const html = fs.readFileSync('public/index.html', 'utf8');
const fav = JSON.parse(fs.readFileSync('public/data/favoriter.json', 'utf8'));
const ui = JSON.parse(fs.readFileSync('public/data/en/ui.json', 'utf8'));
const ut = kontroll(html, fav, ui);
const fav2 = JSON.parse(JSON.stringify(fav)); delete fav2.personer['hugo-lindvall'];
const enVar = i => { const v = kontroll(...varianter[i]); return !Object.values(v).every(Boolean); };
const varianter = [
  [html.replace('const CAL_BAKAT=4;', 'const CAL_BAKAT=9;'), fav, ui],
  [html.replace('"Eld":41,"Luft":27,"Jord":18,"Vatten":14', '"Eld":41,"Luft":27,"Jord":18,"Vatten":13'), fav, ui],
  [html.replace('{"text":"Därefter studiomusiker åt visartister","label":null}', '{"text":"","label":null}'), fav, ui],
  [html.replace("-((v.getUTCDay()+6)%7)", "-v.getUTCDay()"), fav, ui],
  [html, fav2, ui],
];
ut.testetFangar = varianter.every((_, i) => enVar(i));
ut.ok = Object.values(ut).every(Boolean);
console.log(JSON.stringify(ut));
process.exit(ut.ok ? 0 : 1);
