// Flödets första laddning: de 50 senaste inläggen hämtas och visas först, resten fylls på i bakgrunden.
// Mattias 2026-11-29: flödet laddade inte och personalen syntes inte – max 50 inlägg per laddning.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
const s = fs.readFileSync('public/index.html', 'utf8');
const k = {};
k.forsta_50_inlagg = /FORSTA_LADDNING=\{posts:50,/.test(s);
k.forsta_kommentarer_begransade = /FORSTA_LADDNING=\{[^}]*comments:\d+/.test(s);
k.senaste_forst = s.includes(".order('created_at',{ascending:false}).range(0,FORST-1)");
k.planerade_inte_forst = s.includes("q=q.neq('data->>status','planerad')");
k.visar_innan_resten = /range\(0,FORST-1\);[\s\S]{0,120}emit\(\);/.test(s);
k.visningssida_50 = /FEED_PAGE=50\b/.test(s);
k.visa_fler_finns = s.includes("feedUi.limit+=FEED_PAGE");
k.ok = Object.values(k).every(Boolean);
console.log(JSON.stringify(k));
process.exit(k.ok ? 0 : 1);
