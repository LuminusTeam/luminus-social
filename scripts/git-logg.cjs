#!/usr/bin/env node
// F58 Git-loggen som första rad i Varpen 07 (k-168, L074).
// Sparad fråga över commits på main sedan förra avstämningen: Varpen börjar med vad som faktiskt ändrats.
// Användning: node scripts/git-logg.cjs [--sedan "2026-11-28 17:00"] [--ref origin/main] [--json]
//   Utan --sedan: senaste 24 timmarna. Kör "git fetch origin main" först om klonen är gammal.
// Skriver en rad per commit (tid, kort hash, ämnesrad) och sist en summeringsrad. Läser bara git, ändrar inget.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const { spawnSync } = require('child_process');

function logg(ref, sedan) {
  const r = spawnSync('git', ['log', ref, `--since=${sedan}`, '--format=%cI%x09%h%x09%s'], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error((r.stderr || '').trim() || 'git log misslyckades');
  return r.stdout.split('\n').filter(Boolean).map((l) => { const [tid, hash, ...amne] = l.split('\t'); return { tid, hash, amne: amne.join('\t') }; });
}

function rad(commits, sedan) {
  if (!commits.length) return `Git: inga commits på main sedan ${sedan}.`;
  return `Git: ${commits.length} commit${commits.length === 1 ? '' : 's'} på main sedan ${sedan} – senast ${commits[0].hash} "${commits[0].amne}".`;
}

if (require.main === module) {
  const a = process.argv.slice(2);
  const val = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
  const sedan = val('--sedan', '24 hours ago');
  const commits = logg(val('--ref', 'origin/main'), sedan);
  if (a.includes('--json')) console.log(JSON.stringify({ sedan, commits }));
  else { for (const c of commits) console.log(`${c.tid.slice(0, 16).replace('T', ' ')}  ${c.hash}  ${c.amne}`); console.log(rad(commits, sedan)); }
}
module.exports = { logg, rad };
