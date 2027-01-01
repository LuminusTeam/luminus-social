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
  if (!/synlighet in \('egen', 'team', 'organisation'\)/.test(kod)) fel.push('minnets synlighet saknas');
  if (!/revoke all on function public\.motor_far_kora\(text\) from public, anon, authenticated/.test(kod)) fel.push('motor_far_kora är öppen');
  const vyer = [...kod.matchAll(/create or replace view public\.(\w+)( with \(security_invoker = true\))?/g)];
  for (const v of vyer) if (!v[2]) fel.push('vyn ' + v[1] + ' saknar security_invoker');
  if (vyer.length && !new RegExp('revoke all on ' + vyer.map((v) => 'public\\.' + v[1]).join(', ') + ' from anon, authenticated').test(kod)) fel.push('vyerna är öppna');
  const fn = [...kod.matchAll(/security definer([^\n]*)/g)];
  for (const f of fn) if (!/set search_path = public, pg_temp/.test(f[1])) fel.push('security definer utan search_path');
  if (/\bgrant\b/i.test(kod) || /create\s+policy/i.test(kod)) fel.push('SQL:en öppnar rättigheter eller regler');
  if (!/create unique index if not exists motor_turer_en_per_handelse/.test(kod)) fel.push('samma händelse kan ge två turer');
  if (/update\s+public\.motor_installningar/i.test(kod)) fel.push('SQL:en ändrar inställningarna i efterhand');
  if (/net\.http_(post|get)|extensions\.http/i.test(kod)) fel.push('SQL:en gör anrop ut');
  if (!/mandat,pilot\}'\)::boolean/.test(kod) || !/mandat,pilot_steg/.test(kod)) fel.push('motor_far_kora kräver inte piloten ur medlemsregistret');
  if (/\('pilot', /.test(kod)) fel.push('piloten står på två ställen');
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
  ['utan security_invoker', sql.replace('create or replace view public.motor_kostnad_manad with (security_invoker = true)', 'create or replace view public.motor_kostnad_manad')],
  ['utan search_path', sql.replace('security definer set search_path = public, pg_temp', 'security definer')],
  ['grant till anon', sql + '\ngrant select on public.motor_turer to anon;'],
  ['policy', sql + '\ncreate policy x on public.motor_turer for select using (true);'],
  ['icke-unikt index', sql.replace('create unique index if not exists motor_turer_en_per_handelse', 'create index if not exists motor_turer_en_per_handelse')],
  ['påslagen i efterhand', sql + "\nupdate public.motor_installningar set varde = 'true' where nyckel = 'motor_pa';"],
  ['anrop ut', sql + "\nselect net.http_post(url := 'https://x');"],
  ['spärr bara för anon', sql.replace('revoke all on function public.motor_far_kora(text) from public, anon, authenticated', 'revoke all on function public.motor_far_kora(text) from anon')],
  ['utan pilotkrav', sql.replace("coalesce((d.data #>> '{mandat,pilot}')::boolean, false)", 'true')],
  ['pilot på två ställen', sql.replace("('pilot_steg', '1'),", "('pilot_steg', '1'),\n  ('pilot', '[]'),")],
];
const missade = mut.filter(([, m]) => kontroll(m).length === 0).map(([n]) => n);
if (missade.length) { ok = false; console.log('FEL mutationer fångades inte: ' + missade.join(', ')); } else console.log('OK  alla mutationer fångas');
process.exit(ok ? 0 : 1);
