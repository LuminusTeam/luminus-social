// Tavlan och statistiken (varpen.js): kortfält som text kraschar inte tavlan, och statistiken räknas via ett index.
// Mattias 2026-11-29: "Tomt i tavlan, tomt överallt" och "samma problem med statistik".
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
const s = fs.readFileSync('public/varpen.js', 'utf8');
const k = {};
k.lista_helper = s.includes('function lista(v) { return Array.isArray(v) ?');
k.verktyg_tal_text = s.includes('lista(k.verktyg).join(') && !/[^(]k\.verktyg\.join\(/.test(s);
k.beroenden_tal_text = s.includes('lista(k.beroenden).join(') && !/[^(]k\.beroenden\.join\(/.test(s);
k.vyfel_fangas = s.includes("console.error('Varpen', e)");
k.index_finns = s.includes('function idx()') && s.includes('IDX.ps === ps && IDX.cs === cs');
k.ingen_find_per_kommentar = !s.includes('(state.posts || []).find(');
k.statistik_memo = s.includes("MEMO[mk]");
k.omritning_samlas = s.includes('function fixSnart()');
k.ok = Object.values(k).every(Boolean);
console.log(JSON.stringify(k));
process.exit(k.ok ? 0 : 1);
