// F56 veckovy på /nytt (k-167), F77 "senast ändrad" på profilen (k-202) och k-184 live-raderna.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
const nytt = fs.readFileSync('public/nytt.html', 'utf8');
const idx = fs.readFileSync('public/index.html', 'utf8');
const data = JSON.parse(fs.readFileSync('public/data/nytt.json', 'utf8'));
const k = {};
k.vecka_funktion = nytt.includes('function vecka(iso)') && nytt.includes('"Vecka " + nr');
k.vecka_rubrik_h2 = nytt.includes('el("h2", "vecka-rubrik"');
k.post_rubrik_h3 = nytt.includes('var h = el("h3")') && /\n  h3 \{/.test(nytt);
k.profil_andrad_las = idx.includes("select('id,updated_at').eq('collection',c)");
k.profil_andrad_rad = idx.includes('Profilen senast ändrad') && idx.includes("db.andrad('profilregler')");
const titel = (t) => data.poster.find((p) => p.titel.startsWith(t));
k.sidkarta_live = (titel('Sidkarta') || {}).status === 'live';
k.marknad_live = (titel('Marknadssida') || {}).status === 'live';
k.barken_rad_live = (titel('Varje databasändring') || {}).status === 'live';
k.alla_ai_markta = data.poster.every((p) => p.ai !== false);
k.ok = Object.values(k).every(Boolean);
console.log(JSON.stringify(k));
process.exit(k.ok ? 0 : 1);
