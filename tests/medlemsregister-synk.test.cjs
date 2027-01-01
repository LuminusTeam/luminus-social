// Synken till databasen: synka.py --sql-andringar skriver bara det som ändrats, tar bara bort fält som inte finns i källan,
// lägger in nya medlemmar med kalender och just nu, citerar citattecken och raderar aldrig (Mattias 2027-01-01).
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI
const { execFileSync } = require('child_process');
const path = require('path');
try {
  const ut = execFileSync('python3', [path.join(__dirname, '..', 'tools/medlemmar/prov_andringar.py')], { encoding: 'utf8' });
  console.log('OK  ' + ut.trim()); process.exit(0);
} catch (e) { console.log('FEL ' + String(e.stdout || e.message).trim()); process.exit(1); }
