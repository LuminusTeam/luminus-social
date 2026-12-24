// Hela Patchwerk på vretasound.com (Mattias 2026-12-24 kl. 15.31: "fortsätt med den fulla integrationen"): redigeraren på
// /patchwerk, AI-assistenten och Live DJ bara för ägaren, och bilden till musiken även på skivornas och sångernas sidor.
// Prövar att Patchwerks filer är orörda, att sidan och adressen hänger ihop, att låset på /api/chat och /api/decide håller,
// och att översättningen mellan Patchwerks frågor och Anthropics API stämmer. Modellerna anropas inte här, och redigeraren
// körs inte: det kräver en nyckel och en webbläsare. Inget nätverk, inga beroenden. Körs även av tests/kor-alla.cjs.
// Direction, Ideas, text and design by MS, editing and generation by AI
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { pathToFileURL } = require('url');
const VSS = 'public/vreta-sound-system', PW = VSS + '/patchwerk';
const AI = 'Direction, Ideas, text and design by MS, editing and generation by AI';
const las = (f) => fs.readFileSync(f, 'utf8');
const mod = (f) => import(pathToFileURL(path.resolve(f)).href);
const svar = () => ({ kod: 0, body: null, status(c) { this.kod = c; return this; }, json(b) { this.body = b; return this; } });

(async () => {
  const r = {};
  // Patchwerks egna filer är orörda: varje fil i KALLA.sha256 finns och har samma kontrollsumma som i källan
  const rader = las(PW + '/KALLA.sha256').trim().split('\n').map((x) => x.split('  '));
  r.patchwerkOrort = rader.length >= 60 && rader.every(([sum, fil]) => fs.existsSync(PW + '/' + fil) && crypto.createHash('sha256').update(fs.readFileSync(PW + '/' + fil)).digest('hex') === sum);
  // sidan: Patchwerks index.html med sajtens adresser, och tillägget läses in före main.js
  const sida = las(PW + '/index.html');
  r.sidan = sida.includes('<script src="/vreta-sound-system/patchwerk/vss.js"></script>') && sida.indexOf('patchwerk/vss.js') < sida.indexOf('patchwerk/main.js')
    && sida.includes('<link rel="stylesheet" href="/vreta-sound-system/patchwerk/style.css">') && !/(src|href)="src\//.test(sida)
    && sida.includes('<link rel="canonical" href="https://vretasound.com/patchwerk">') && sida.includes(AI) && sida.includes('Anders Bjarby');
  // adressen: vretasound.com/patchwerk, bara där, och i sajtkartan
  const mw = await mod('middleware.js');
  r.adressen = mw.vart('vretasound.com', '/patchwerk') === '/vreta-sound-system/patchwerk' && mw.vart('vretasound.com', '/patchwerk/') === '/vreta-sound-system/patchwerk'
    && mw.vart('vretacollective.com', '/patchwerk') === null && mw.config.matcher.includes('/patchwerk') && las('public/sitemap-vretasound.xml').includes('<loc>https://vretasound.com/patchwerk</loc>');
  // tillägget: det som kräver Patchwerks server är avstängt, sångerna och regissörens patch finns, AI visas bara med kod
  const vss = las(PW + '/vss.js'), css = las(PW + '/vss.css');
  r.tillagget = /\^\\\/api\\\/\(live\|out\|quest\)\$/.test(vss) && vss.includes('"x-patchwerk-kod"') && vss.includes('loadTrackUrl("/audio/"') && vss.includes('bild-regi.js')
    && /\["ai-btn", "dj-btn"\]\.forEach\(function\(id\)\{ var b = document\.getElementById\(id\); if\(b\) b\.hidden = !har; \}\);/.test(vss) && vss.includes('type="password"')
    && css.includes('#live-btn,#outputs,label:has(#quest-on),#quest{display:none !important}') && [vss, css].every((t) => t.includes(AI)) && vss.includes('Anders Bjarby');
  // låset: utan inställning 503, utan kod eller med fel kod 401, från annan sajt 403, bara POST
  const chat = (await mod('api/chat.js')).default, decide = (await mod('api/decide.js')).default;
  const prova = async (h, env, headers, method = 'POST', body = {}) => {
    const spar = { k: process.env.PATCHWERK_KOD, n: process.env.ANTHROPIC_API_KEY };
    process.env.PATCHWERK_KOD = env.kod || ''; process.env.ANTHROPIC_API_KEY = env.nyckel || '';
    const s = svar(); await h({ method, headers, url: '/api/x' + Math.random(), body }, s);
    process.env.PATCHWERK_KOD = spar.k || ''; process.env.ANTHROPIC_API_KEY = spar.n || '';
    return s.kod;
  };
  const KOD = 'en-lang-provkod-0123', pa = { kod: KOD, nyckel: 'x' };
  const las_ = [];
  for (const h of [chat, decide]) {
    las_.push(await prova(h, {}, { 'x-patchwerk-kod': KOD }) === 503, await prova(h, { kod: KOD }, { 'x-patchwerk-kod': KOD }) === 503, await prova(h, { kod: 'kort', nyckel: 'x' }, { 'x-patchwerk-kod': 'kort' }) === 503,
      await prova(h, pa, {}) === 401, await prova(h, pa, { 'x-patchwerk-kod': KOD + 'x' }) === 401, await prova(h, pa, { 'x-patchwerk-kod': KOD, origin: 'https://annan.example', host: 'vretasound.com' }) === 403,
      await prova(h, pa, { 'x-patchwerk-kod': KOD }, 'GET') === 405, await prova(h, pa, { 'x-patchwerk-kod': KOD, origin: 'https://vretasound.com', host: 'vretasound.com' }) === 400);
  }
  r.laset = las_.length === 16 && las_.every(Boolean);
  // nyckeln och koden står aldrig i koden, och når aldrig webbläsaren
  r.ingaHemligheterIKoden = ['api/_patchwerk.js', 'api/chat.js', 'api/decide.js', PW + '/vss.js'].every((f) => !/sk-ant-|sk-or-/.test(las(f))) && !/ANTHROPIC_API_KEY|process\.env/.test(vss);
  // översättningen: Patchwerks frågor (OpenAI-form) → Anthropic och tillbaka
  const P = await mod('api/_patchwerk.js');
  const fragor = [{ role: 'user', content: 'ctx\n\nmake fire' },
    { role: 'assistant', content: '', tool_calls: [{ id: 'c1', type: 'function', function: { name: 'edit_patch', arguments: '{"operations":[{"op":"clear"}]}' } }, { id: 'c2', type: 'function', function: { name: 'look', arguments: '{}' } }] },
    { role: 'tool', tool_call_id: 'c1', content: 'ok' }, { role: 'tool', tool_call_id: 'c2', content: 'Snapshot taken' },
    { role: 'user', content: [{ type: 'text', text: 'Snapshot of the output:' }, { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,AAAA' } }] }];
  const a = P.tillAnthropic(fragor);
  r.oversattningenDit = a.length === 3 && a.map((m) => m.role).join() === 'user,assistant,user' && a[1].content.map((b) => b.type).join() === 'tool_use,tool_use' && a[1].content[0].input.operations[0].op === 'clear'
    && a[2].content.map((b) => b.type).join() === 'tool_result,tool_result,text,image' && a[2].content[0].tool_use_id === 'c1' && a[2].content[3].source.data === 'AAAA' && a[2].content[3].source.media_type === 'image/jpeg';
  const hem = P.franAnthropic({ content: [{ type: 'text', text: 'Done.' }, { type: 'tool_use', id: 't1', name: 'look', input: {} }], stop_reason: 'tool_use', model: 'm', usage: { input_tokens: 1 } });
  r.oversattningenHem = hem.message.content === 'Done.' && hem.message.tool_calls[0].function.name === 'look' && hem.message.tool_calls[0].function.arguments === '{}' && hem.finish === 'tool_calls'
    && P.franAnthropic({ content: [{ type: 'text', text: 'x' }], stop_reason: 'max_tokens' }).finish === 'length' && !('tool_calls' in P.franAnthropic({ content: [{ type: 'text', text: 'x' }], stop_reason: 'end_turn' }).message);
  // assistenten känner sajtens moduler: verktygen och katalogen byggs ur nodbiblioteket
  const kat = await mod(PW + '/ai/catalog.js');
  const sys = kat.systemPrompt(), verktyg = P.verktyg(kat.TOOLS);
  r.assistentenKannerModulerna = ['fire — Fire', 'water — Water', 'earth — Earth', 'air — Air', 'epic-waters — Epic Waters', '### Elements'].every((x) => sys.includes(x))
    && verktyg.some((v) => v.name === 'edit_patch' && v.input_schema.type === 'object') && verktyg.every((v) => v.name && v.description && v.input_schema);
  // Live DJ: frågorna som choose.js ställer, och svaret i den form pickMove läser
  const val = await mod(PW + '/dj/choose.js');
  const grupper = [{ name: 'look', question: 'Which look?', every: 4, moves: [{ name: 'calm', description: 'still water' }, { name: 'wild', description: 'breakers' }] },
    { name: 'intensity', question: 'How strong?', every: 4, ordered: true, moves: [{ name: 'low', description: 'dim' }, { name: 'mid', description: 'even' }, { name: 'high', description: 'bright' }] }];
  const q = val.questionsFor(grupper), fraga = P.djFraga({ music: { bpm: 66 } }, q);
  const djs = P.djSvar('Here you go: {"look":{"probabilities":{"calm":0.8,"wild":0.2,"okand":9}},"intensity":{"score":7,"probabilities":[0.1,0.2,0.7]}}', q);
  r.liveDj = fraga.includes('"look" (choice)') && fraga.includes('"intensity" (score)') && fraga.includes('wild: breakers') && djs.look.probabilities.calm === 0.8 && !('okand' in djs.look.probabilities)
    && djs.intensity.score === 2 && val.pickMove(grupper[1], djs.intensity, { current: 'low' }).move.name === 'high' && ['calm', null].includes(val.pickMove(grupper[0], djs.look, { current: 'calm', random: () => 0.1 }).move)
    && P.djSvar('no json here', q) === null && P.djSvar('{"look":"calm"}', q) === null;
  // bilden på skivornas och sångernas sidor: skriptet laddas där (efter landning.js) och bara där, och skivsidans spelare går att läsa
  const sidor = JSON.parse(las(VSS + '/sidor.json')).sidor;
  const fil = (v, en) => VSS + (en ? '/en' : '') + v + '/index.html';
  const harBild = (t) => t.includes('<link rel="stylesheet" href="/vreta-sound-system/bild.css"><script src="/vreta-sound-system/bild.js" defer></script>');
  const medBild = sidor.filter((v) => /^\/(skiva|lat)\/./.test(v)), utan = sidor.filter((v) => !/^\/(skiva|lat)\/./.test(v));
  r.bildPaSkivorOchSanger = medBild.length >= 100 && [false, true].every((en) => medBild.every((v) => harBild(las(fil(v, en)))) && utan.every((v) => !las(fil(v, en)).includes('bild.js')))
    && medBild.filter((v) => v.startsWith('/skiva/')).every((v) => { const t = las(fil(v)); return !t.includes('landning.js') || t.indexOf('landning.js') < t.indexOf('bild.js'); })
    && las(VSS + '/landning.js').includes('window.vssLjud = ljud;') && las(VSS + '/bild.js').includes('window.vssLjud') && las('tools/vss-sidor/bygg.py').includes("if typ in ('skiva', 'lat') and s:");
  // källan säger vad som är Patchwerks och vad som är tillägg
  const kalla = las(PW + '/KALLA.md');
  r.kallan = ['api/chat.js', 'PATCHWERK_KOD', 'ANTHROPIC_API_KEY', 'vss.js', 'KALLA.sha256', 'Soundwerk', AI].every((x) => kalla.includes(x)) && las(PW + '/LICENSE').includes('Anders Bjarby')
    && ['api/_patchwerk.js', 'api/chat.js', 'api/decide.js'].every((f) => las(f).includes(AI));

  r.ok = Object.values(r).every(Boolean);
  if (!r.ok) console.error('FEL: ' + Object.keys(r).filter((k) => r[k] === false).join(', '));
  console.log(JSON.stringify(r));
  process.exit(r.ok ? 0 : 1);
})();
