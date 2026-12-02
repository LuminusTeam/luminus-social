#!/usr/bin/env node
// F65 Tomt fält syns som tomt (k-181, L081).
// Listar biografiska fält som saknas i medarbetarnas profiler innan text genereras om dem:
// ursprung, ort (Bor i), utbildning, familj och ålder/född. Läser TEAM i public/index.html; inget nätverk, inga ändringar.
// Användning: node scripts/tomma-falt.cjs [--json] [id ...]
// Utgångskod 0 alltid (listan är ett underlag, inte en grind).
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
const path = require('path');

const FALT = [
  ['ursprung', ['Ursprung']],
  ['ort', ['Bor i']],
  ['utbildning', ['Utbildning']],
  ['familj', ['Familj']],
  ['alder', ['Ålder', 'Född']],
];

function lasTeam(fil) {
  const s = fs.readFileSync(fil, 'utf8');
  const i = s.indexOf('const TEAM = ');
  if (i < 0) throw new Error('hittar inte TEAM i ' + fil);
  const j = s.indexOf('\n', i);
  return JSON.parse(s.slice(i + 'const TEAM = '.length, j).replace(/;\s*$/, ''));
}

function etiketter(p) {
  const m = new Map();
  for (const sek of p.sections || []) for (const it of sek.items || []) if (it.label && String(it.text || '').trim()) m.set(it.label, it.text);
  return m;
}

function tomma(team, ids) {
  return team.people
    .filter((p) => !p.special && p.id !== 'mattias-seger' && (!ids.length || ids.includes(p.id)))
    .map((p) => {
      const e = etiketter(p);
      const saknas = FALT.filter(([, lab]) => !lab.some((l) => e.has(l))).map(([n]) => n);
      return { id: p.id, namn: p.name, saknas };
    })
    .filter((r) => r.saknas.length);
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const json = args.includes('--json');
  const ids = args.filter((a) => !a.startsWith('--'));
  const rader = tomma(lasTeam(path.join(__dirname, '..', 'public', 'index.html')), ids);
  if (json) console.log(JSON.stringify(rader));
  else {
    for (const r of rader) console.log(`${r.namn} (${r.id}): tomt – ${r.saknas.join(', ')}`);
    console.log(`${rader.length} profiler har tomma fält.`);
  }
}
module.exports = { tomma, lasTeam, FALT };
