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
// Mattias 2027-01-01: högst tre pågående kort per nod, resten i kön. Kön har en egen kolumn, och okänd status visas under Övrigt.
k.ko_kolumn = s.includes("['ko', 'Kö']");
k.okand_status_syns = s.includes("function kolFor(k)") && s.includes("['ovrigt', 'Övrigt']") && s.includes('kolFor(k) === c[0]');
k.agare_visas = s.includes("Ägare: ' + esc(agareNamn(k.agare))") && s.includes('function agareNamn(a)');
k.kolumner_pa_en_rad = s.includes('repeat(var(--vp-n,6),minmax(0,1fr))') && s.includes('--vp-n:\' + kol.length');
k.teamets_egna_kort = s.includes("k.agare === 'team:' + level.id");
k.ok = Object.values(k).every(Boolean);
console.log(JSON.stringify(k));
process.exit(k.ok ? 0 : 1);
