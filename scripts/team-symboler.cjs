// Skriver public/data/team-symboler.json ur TEAM i public/index.html (namn, roll, team, element).
// Direction, Ideas, text and design by MS, editing and generation by AI
const fs = require('fs');
const s = fs.readFileSync('public/index.html', 'utf8');
const i = s.indexOf('const TEAM = ') + 'const TEAM = '.length;
let depth = 0, j = i;
for (; j < s.length; j++) { if (s[j] === '{') depth++; else if (s[j] === '}') { depth--; if (!depth) { j++; break; } } }
const team = JSON.parse(s.slice(i, j));
const ut = team.people.map(p => ({ id: p.id, name: p.name, role: p.role || '', teams: p.teams || [], element: p.element || '' }));
fs.writeFileSync('public/data/team-symboler.json', JSON.stringify({ uppdaterad: '2026-12-04', kalla: 'TEAM i public/index.html', ai: 'Direction, Ideas, text and design by MS, editing and generation by AI', personer: ut }, null, 1) + '\n');
console.log(ut.length + ' personer');
