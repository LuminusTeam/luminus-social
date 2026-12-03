#!/usr/bin/env node
// F61 Registerräkning före "alla" (k-174, L078).
// Tar en lista med namn eller id (sånger, porträtt, profiler …) och skriver ut vilka i rollbesättningen som saknas,
// så att "alla" blir en räkning. Rollbesättningen läses ur TEAM i public/index.html; inget nätverk, inga ändringar.
// Användning: node scripts/registerrakning.cjs [--team <namn>] [--json] <fil med ett namn per rad | ->
//   Exempel: ls public/img/portratt | sed 's/\.jpg$//' | node scripts/registerrakning.cjs -
// Utgångskod: 0 alla finns med, 1 någon saknas, 2 fel i anropet.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
const path = require('path');
const { lasTeam } = require('./tomma-falt.cjs');

const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function rakna(team, lista, teamNamn) {
  const har = new Set(lista.map(norm).filter(Boolean));
  const register = team.people.filter((p) => !p.special && p.id !== 'mattias-seger' && (!teamNamn || (p.teams || []).includes(teamNamn)));
  const saknas = register.filter((p) => !har.has(norm(p.id)) && !har.has(norm(p.name)));
  const kanda = new Set(register.flatMap((p) => [norm(p.id), norm(p.name)]));
  const okanda = [...har].filter((n) => !kanda.has(n));
  return { register: register.length, med: register.length - saknas.length, saknas: saknas.map((p) => ({ id: p.id, namn: p.name })), okanda };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const ti = args.indexOf('--team');
  const teamNamn = ti >= 0 ? args[ti + 1] : '';
  const json = args.includes('--json');
  const kalla = args.filter((a, i) => (a === '-' || !a.startsWith('--')) && !(ti >= 0 && i === ti + 1))[0];
  if (!kalla) { console.error('Ange en fil med ett namn per rad, eller - för standard in.'); process.exit(2); }
  const text = fs.readFileSync(kalla === '-' ? 0 : kalla, 'utf8');
  const r = rakna(lasTeam(path.join(__dirname, '..', 'public', 'index.html')), text.split(/\r?\n/), teamNamn);
  if (json) console.log(JSON.stringify(r));
  else {
    console.log(`${r.med} av ${r.register}${teamNamn ? ' i ' + teamNamn : ''} finns med.`);
    for (const s of r.saknas) console.log(`saknas: ${s.namn} (${s.id})`);
    for (const o of r.okanda) console.log(`finns inte i rollbesättningen: ${o}`);
  }
  process.exit(r.saknas.length ? 1 : 0);
}
module.exports = { rakna, norm };
