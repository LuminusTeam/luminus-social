// Symbolerna (Mattias 2026-12-04): sigill per medarbetare, emblem per team, gemensam symbol.
// Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
const utanSeo = require('./seo-block.cjs');
const vm = require('vm');
const r = {};
const html = utanSeo(fs.readFileSync('public/symboler.html', 'utf8'));
const js = fs.readFileSync('public/js/symboler.js', 'utf8');
const data = JSON.parse(fs.readFileSync('public/data/team-symboler.json', 'utf8'));
const ctx = { window: {} }; vm.createContext(ctx); vm.runInContext(js, ctx);
const S = ctx.window.VCSymboler;
r.bibliotek = !!S && typeof S.sigil === 'function' && typeof S.teamEmblem === 'function' && typeof S.helhet === 'function';
r.nioTeam = S.ORDNING.length === 9 && S.ORDNING.every(t => S.TEAMS[t] && /^#[0-9A-F]{6}$/i.test(S.TEAMS[t].farg));
// samma färger som skivorna på Vreta Sound System
const vss = utanSeo(fs.readFileSync('public/vreta-sound-system/index.html', 'utf8'));
r.skivfarger = S.ORDNING.every(t => vss.includes('"name": "' + t + '"') ? vss.includes('"ac": "' + S.TEAMS[t].farg + '"') : true);
// datan stämmer med TEAM i index.html
const idx = utanSeo(fs.readFileSync('public/index.html', 'utf8'));
r.dataISynk = data.personer.length > 0 && data.personer.every(p => idx.includes('"id":"' + p.id + '"'));
// sigillen är unika och deterministiska
const a = data.personer.map(p => S.sigil(p.name, p.role, p.element));
r.unikaSigill = new Set(a).size === a.length;
r.samma = S.sigil('Lucia Ferreira', 'x', 'Eld') === S.sigil('Lucia Ferreira', 'x', 'Eld');
// varje team-emblem har en punkt per medarbetare och escapar namn
const lag = {}; S.ORDNING.forEach(t => lag[t] = data.personer.filter(p => (p.teams || []).includes(t)));
r.enPunktPerMedarbetare = S.ORDNING.every(t => (S.teamEmblem(t, lag[t]).match(/class="vc-nod"/g) || []).length === lag[t].length);
r.escapar = !S.teamEmblem('Pollen', [{ name: '<b>x</b>', element: 'Eld' }]).includes('<b>x</b>');
r.helhetNio = (S.helhet(lag).match(/class="vc-lag"/g) || []).length === 9;
// sidan: språk, hopplänk, AI-märkning, minskad rörelse, inga externa resurser, rad i sidkartan
r.sidan = /<html lang="sv">/.test(html) && html.includes('href="#innehall"') && html.includes('Direction, Ideas, text and design by MS, editing and generation by AI') && html.includes('prefers-reduced-motion');
r.ingetExternt = !/(src|href)="https?:\/\//i.test(html) && !/https?:\/\//.test(js);
r.sidkarta = utanSeo(fs.readFileSync('public/sidkarta.html', 'utf8')).includes('href="/symboler"');
r.aiMarkt = fs.readFileSync(__filename, 'utf8').includes('Direction, Ideas, text and design by MS, editing and generation by AI');
r.ok = Object.values(r).every(Boolean);
console.log(JSON.stringify(r));
process.exit(r.ok ? 0 : 1);
