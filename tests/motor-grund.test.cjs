// Motorn för Vretas medlemmar, steg 1: migrationen 007 (kravspec v3 och gapanalysen 2027-01-01).
// Provet läser SQL:en och kontrollerar att grunden är avstängd och säker innan den körs: huvudbrytaren av,
// externa handlingar av (beslut av Mattias 2027-01-01), radnivåskydd på varje ny tabell, inga raderingar,
// inga triggrar och inga cron-jobb, och att pausen gäller medlem, team och allt.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI
const fs = require('fs');
const path = require('path');
const sql = fs.readFileSync(path.join(__dirname, '..', 'supabase/007_motor_grund.sql'), 'utf8');

function kontroll(s) {
  const fel = [];
  const kod = s.split('\n').filter((l) => !l.trim().startsWith('--')).join('\n');
  const tabeller = [...kod.matchAll(/create table if not exists public\.(\w+)/g)].map((m) => m[1]);
  for (const t of tabeller) {
    if (!kod.includes(`alter table public.${t} enable row level security`)) fel.push(t + ' saknar radnivåskydd');
    if (!new RegExp(`revoke all on public\\.${t} from anon, authenticated`).test(kod)) fel.push(t + ' är öppen för anon');
  }
  if (!/\('motor_pa', 'false'\)/.test(kod)) fel.push('huvudbrytaren är inte av');
  if (!/\('externa_handlingar_pa', 'false'\)/.test(kod)) fel.push('externa handlingar är inte av');
  if (/\b(delete\s+from|drop\s+(table|column|function|view)|truncate)\b/i.test(kod)) fel.push('SQL:en raderar');
  if (/create\s+trigger/i.test(kod) || /cron\.schedule/i.test(kod)) fel.push('SQL:en startar något av sig självt');
  if (!/omfang in \('alla', 'team', 'medlem'\)/.test(kod)) fel.push('pausen täcker inte medlem, team och allt');
  if (!/motor_turer_en_per_handelse/.test(kod)) fel.push('samma händelse kan ge två turer');
  if (!/synlighet in \('egen', 'team', 'organisation'\)/.test(kod)) fel.push('minnets synlighet saknas');
  if (!/revoke all on function public\.motor_far_kora/.test(kod)) fel.push('motor_far_kora är öppen');
  return fel;
}

let ok = true;
const fel = kontroll(sql);
if (fel.length) { ok = false; console.log('FEL ' + fel.join('; ')); } else console.log('OK  grunden är avstängd och säker');
const mut = [
  ['motorn på', sql.replace("('motor_pa', 'false')", "('motor_pa', 'true')")],
  ['externa på', sql.replace("('externa_handlingar_pa', 'false')", "('externa_handlingar_pa', 'true')")],
  ['utan radnivåskydd', sql.replace('alter table public.motor_paus enable row level security;', '')],
  ['radering', sql + '\ndelete from public.minne;'],
  ['trigger', sql + '\ncreate trigger x after insert on public.docs for each row execute function public.motor_far_kora();'],
];
const missade = mut.filter(([, m]) => kontroll(m).length === 0).map(([n]) => n);
if (missade.length) { ok = false; console.log('FEL mutationer fångades inte: ' + missade.join(', ')); } else console.log('OK  alla mutationer fångas');
process.exit(ok ? 0 : 1);
