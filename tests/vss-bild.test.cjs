// Bilden till musiken på vretasound.com (Mattias 2026-12-24 kl. 14.10–14.20): Patchwerk av Anders Bjarby ritar en bild som
// följer sången, med helskärm, Automatisera, modulerna Elements (eld, vatten, jord, luft) och Epic Waters (elva havsscener).
// Prövar att delarna finns och hänger ihop, att licensen och källan följer med, och kör regissören på varje sång på sajten:
// varje patch ska gå att läsa in i Patchwerks graf och varje värde ligga inom modulens gränser. Shadrarna kompileras inte här
// och panelens beteende (Escape, helskärm, laddning) provas inte här: båda kräver en webbläsare. Inget nätverk, inga beroenden. Körs även av tests/kor-alla.cjs.
// Direction, Ideas, text and design by MS, editing and generation by AI
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const VSS = 'public/vreta-sound-system';
const AI = 'Direction, Ideas, text and design by MS, editing and generation by AI';
const las = (f) => fs.readFileSync(f, 'utf8');
const mod = (f) => import(pathToFileURL(path.resolve(f)).href);

// en analys som Patchwerks, utan ljud: energi som stiger och faller, och några sektioner med etiketter
function konstgjord(langd, i) {
  const frameRate = 62.5, frames = Math.floor(langd * frameRate), energy = new Float32Array(frames);
  for (let n = 0; n < frames; n++) energy[n] = Math.max(0, Math.min(1, 0.5 + 0.5 * Math.sin(n / frames * 9 + i)));
  const delar = ['intro', 'groove', 'drop', 'breakdown', 'build', 'drop', 'outro'];
  return { duration: langd, frameRate, frames, energy, beats: [], sections: delar.map((label, n) => ({ start: n * langd / 7, end: (n + 1) * langd / 7, label, energy: 0.5 })) };
}

// en JSON-tabell ur sidans skript: const NAMN = [...]
function tabell(html, namn) {
  const js = html.slice(html.lastIndexOf('<script>'));
  const start = js.indexOf('const ' + namn + ' = ') + namn.length + 9;
  let djup = 0, i = start;
  for (;; i++) {
    const c = js[i];
    if (c === '"') { i++; while (js[i] !== '"') { if (js[i] === '\\') i++; i++; } }
    else if (c === '[' || c === '{') djup++;
    else if (c === ']' || c === '}') { djup--; if (!djup) break; }
  }
  return JSON.parse(js.slice(start, i + 1));
}

(async () => {
  const r = {};
  const f = { sv: las(VSS + '/index.html'), en: las(VSS + '/en/index.html'), js: las(VSS + '/bild.js'), css: las(VSS + '/bild.css'), motor: las(VSS + '/bild-motor.js'),
    regi: las(VSS + '/bild-regi.js'), kalla: las(VSS + '/patchwerk/KALLA.md'), index: las(VSS + '/patchwerk/nodes/index.js') };

  // laddas av båda huvudsidorna, efter spelaren (knappen sätts bredvid spellistans knapp), och motorn hämtas först när panelen öppnas
  r.laddas = [f.sv, f.en].every((t) => t.includes('<link rel="stylesheet" href="/vreta-sound-system/bild.css">')
    && t.indexOf('/vreta-sound-system/spelare.js" defer') > 0 && t.indexOf('/vreta-sound-system/spelare.js" defer') < t.indexOf('/vreta-sound-system/bild.js" defer'));
  r.motornHamtasSent = f.js.includes('import("/vreta-sound-system/bild-motor.js")') && [f.sv, f.en].every((t) => !t.includes('bild-motor.js') && !t.includes('patchwerk/'));
  // panelen: knapp i spelaren, helskärm med reserv för iPhone, Automatisera, ny tolkning, moduler, Apple TV, Escape, stäng
  r.panelen = ['id = "bildknapp"', 'id = "bildpanel"', 'aria-expanded', 'aria-controls', 'data-bp="auto"', 'data-bp="ny"', 'data-bp="hel"', 'data-bp="stang"', 'requestFullscreen', 'webkitRequestFullscreen',
    'bild-fyll', 'wakeLock', '"Escape"', 'bp-tv', '"vss-spelare"'].every((x) => f.js.includes(x)) && /\.bildpanel\[hidden\]\{display:none\}/.test(f.css) && f.css.includes('.bild-fyll .bp-scen{position:fixed;inset:0');
  // ljudet rörs inte: motorn läser spelarens klocka och spelar inget själv
  r.ljudetRorsInte = f.motor.includes('audio.currentTime') && !/audio\.(play|pause)\(|createMediaElementSource|audio\.src\s*=/.test(f.motor + f.js);
  // minskad rörelse ger en lugn bild, och inget i bilden blinkar: inga strobe- eller glitchmoduler i regissörens patchar
  r.minskadRorelse = f.js.includes('prefers-reduced-motion: reduce') && f.motor.includes('lugn') && /@media\(prefers-reduced-motion:reduce\)/.test(f.css);
  // inget i bilden blinkar, så långt det går att se i texten: regissören använder inga strobe- eller glitchmoduler, och de nya
  // modulernas klockor gångras aldrig med ett reglage (då hoppar bilden när reglaget rör sig, se CONTRACT.md)
  const nya = ['elements.js', 'epic-waters.js'].map((n) => las(VSS + '/patchwerk/nodes/' + n));
  r.ingetBlinkar = !/'(strobe|glitch|datamosh|vhs|lightning)'/.test(f.regi) && nya.every((t) => !t.split('\n').some((rad) => /u_time\s*\*[^;]*\bp_[a-z]/.test(rad)));
  // smoothstep med fallande kanter och pow med negativ bas är odefinierade i GLSL ES 3.00: de nya modulerna går genom sin egen hjälpare
  r.shadrarnaArDefinierade = nya.every((t) => (t.match(/smoothstep\(/g) || []).length === 2 && /float e[lw]_ss\(float a, float b, float x\) \{ return a < b \? smoothstep/.test(t)) && !/pow\(\(/.test(nya.join(''));
  // Escape stänger ett lager i taget, och panelen ligger under spellistan och tempot
  r.ettLagerITaget = /annatOppet = !!\(\$\("\.hall-meny:not\(\[hidden\]\)"\) \|\| \$\("#tempo\.open"\) \|\| \(\$\("#spanel"\)[^\n]*\}, true\);/.test(f.js) && /\.bildpanel\{[^}]*z-index:30;/.test(f.css) && /\.spanel\{[^}]*z-index:32;/.test(las(VSS + '/spelare.css'));
  // Patchwerk: licensen, upphovet och källan följer med, och det som är tillägg sägs vara tillägg
  const licens = las(VSS + '/patchwerk/LICENSE');
  r.licens = licens.includes('MIT License') && licens.includes('Anders Bjarby') && f.kalla.includes('https://github.com/fltman/patchwerk') && /commit `[0-9a-f]{40}`/.test(f.kalla)
    && f.js.includes('https://github.com/fltman/patchwerk') && f.js.includes('Anders Bjarby');
  r.tillaggSagsVaraTillagg = ['elements.js', 'epic-waters.js'].every((n) => las(VSS + '/patchwerk/nodes/' + n).includes("not part of Anders Bjarby's")) && f.kalla.includes('Tillägg som inte är Anders Bjarbys');
  r.aiMarkning = [f.js, f.css, f.motor, f.regi, f.kalla, las(VSS + '/patchwerk/nodes/elements.js'), las(VSS + '/patchwerk/nodes/epic-waters.js')].every((t) => t.includes(AI)) && f.js.includes('bp-ai');

  // modulerna finns i Patchwerks nodbibliotek och följer kontraktet
  const noder = await mod(VSS + '/patchwerk/nodes/index.js');
  const { Graph } = await mod(VSS + '/patchwerk/graph/graph.js');
  const R = await mod(VSS + '/bild-regi.js');
  const element = ['fire', 'water', 'earth', 'air'].map((t) => noder.getDef(t));
  r.elements = element.every((d) => d && d.category === 'element' && /vec4\s+render\s*\(\s*vec2/.test(d.glsl) && d.params.length >= 8 && d.params.filter((q) => q.type === 'color').length === 2)
    && noder.CATEGORIES.element.label === 'Elements';
  const ew = noder.getDef('epic-waters');
  r.epicWaters = !!ew && ew.params.find((q) => q.name === 'scene').options.length === 11 && R.HAV.length === 11 && R.SEA.length === 11
    && [...ew.glsl.matchAll(/scene == (\d+)/g)].map((m) => +m[1]).join() === '0,1,2,3,4,5,6,7,8,9';
  r.reglagenFinns = Object.values(R.REGLAGE).every((x) => { const d = noder.getDef(x.nod); return d && x.reglage.length === 4 && [...x.reglage.map((q) => q[0]), x.sla[0]].every((n) => d.params.some((q) => q.name === n)); });

  // regissören på varje sång, på båda språken: patchen går att läsa in och alla värden ligger inom gränserna
  let fel = [];
  const elementAntal = {};
  for (const [sprak, html] of [['sv', f.sv], ['en', f.en]]) {
    const SONGS = tabell(html, 'SONGS'), FILES = tabell(html, 'FILES'), LYR = tabell(html, 'LYR'), ALBUMS = tabell(html, 'ALBUMS');
    const g = {}; new Function('window', las(VSS + '/mixer/grid.js'))(g);
    if (g.GRID.length !== SONGS.length) fel.push(sprak + ': mixerns mätningar har ' + g.GRID.length + ' låtar, sidan ' + SONGS.length);
    SONGS.forEach((s, i) => {
      const al = ALBUMS.find((a) => a.tracks.includes(i)) || {};
      const lat = { titel: s[0], fil: FILES[i], bpm: s[1], version: s[3], band: al.band || 'Solvarv', album: al, lyr: LYR[i], sprak, grid: g.GRID[i] };
      const langd = 60 * +s[2].split(':')[0] + +s[2].split(':')[1];
      for (const variant of [0, 1]) {
        const p = R.profil(lat, variant);
        if (!variant && sprak === 'sv') elementAntal[p.ordning[0]] = (elementAntal[p.ordning[0]] || 0) + 1;
        for (const val of [{}, { lugn: true }, ...['eld', 'vatten', 'jord', 'luft', 'hav'].map((m) => ({ manuell: m }))]) {
          const b = R.byggPatch(p, val);
          const graf = new Graph(); graf.load(b.patch);
          if (graf.nodes.size !== b.patch.nodes.length || graf.links.size !== b.patch.links.length) fel.push(s[0] + ': noder eller kablar föll bort');
          if (!graf.outputNode() || !graf.upstream([graf.outputNode().id]).has('e0')) fel.push(s[0] + ': bilden når inte utgången');
          const kolla = (nod, namn, v) => { const q = noder.getDef(nod.type).params.find((x) => x.name === namn); if (!q || (typeof v === 'number' && q.min !== undefined && !(v >= q.min - 1e-9 && v <= q.max + 1e-9))) fel.push(s[0] + ': ' + nod.type + '.' + namn + ' = ' + v); };
          for (const n of b.patch.nodes) for (const [k, v] of Object.entries(n.params)) kolla(n, k, v);
          for (const n of b.patch.nodes) for (const [k, v] of Object.entries(n.depth)) if (!(Math.abs(v) <= 1) || !noder.getDef(n.type).params.some((x) => x.name === k)) fel.push(s[0] + ': djup ' + n.type + '.' + k + ' = ' + v);
          // med och utan analys av ljudet, vid lägsta och högsta styrka
          for (const [analys, styrka] of [[null, 1], [konstgjord(langd, i), 0.3], [konstgjord(langd, i), 1.5]]) for (const h of R.partitur(p, b, analys, { styrka })) for (const [id, satt] of Object.entries(h.satt)) { const n = b.patch.nodes.find((x) => x.id === id); if (!n) fel.push(s[0] + ': partituret pekar på ' + id); else for (const [k, v] of Object.entries(satt)) kolla(n, k, v); }
        }
      }
    });
  }
  r.regissorenPaAllaSanger = fel.length === 0;
  // samma sång ger samma bild, en ny tolkning ger en annan, och alla fyra elementen kommer till användning
  const sv = { SONGS: tabell(f.sv, 'SONGS'), FILES: tabell(f.sv, 'FILES'), LYR: tabell(f.sv, 'LYR'), ALBUMS: tabell(f.sv, 'ALBUMS') };
  const forsta = { titel: sv.SONGS[0][0], fil: sv.FILES[0], bpm: sv.SONGS[0][1], version: sv.SONGS[0][3], band: 'Solvarv', album: sv.ALBUMS[0], lyr: sv.LYR[0], grid: null };
  const patch = (v) => JSON.stringify(R.byggPatch(R.profil(forsta, v)).patch);
  r.sammaSangSammaBild = patch(0) === patch(0) && patch(0) !== patch(1);
  r.allaElementAnvands = ['eld', 'vatten', 'jord', 'luft'].every((e) => elementAntal[e] >= 3);
  // texten styr: en sång om eld blir eld, och arrangemanget ger delarna i ordning
  const prov = R.lasText([{ h: 'Vers 1', d: 'tabla glest', l: ['Elden brinner, gnistor i natten'] }, { h: 'Refräng', d: '', l: ['Glöden håller oss varma'] }, { h: 'Instrumental Dub Break', d: 'sitar ekar', l: [] }]);
  r.textenStyr = prov.teman.eld >= 4 && prov.teman.eld > prov.teman.vatten && prov.delar.map((d) => d.typ).join() === 'vers,refrang,dub' && prov.instrument.tabla === 1 && prov.instrument.sitar === 1;
  // språken hålls isär: engelskans "have" är inte hav, och en engelsk text läses med engelska ord
  const eng = [{ h: 'Verse 1', d: '', l: ['We have to have what we have'] }, { h: 'Chorus', d: '', l: ['The fire burns'] }];
  r.sprakenHallsIsar = R.lasText(eng, 'en').teman.vatten === 0 && R.lasText(eng, 'en').teman.eld >= 2 && R.lasText(eng, 'sv').teman.vatten > 0;
  // partituret följer arrangemanget: en dubpaus mitt i sången ger den särskilda scenen och långa ekon
  const dubsang = { ...forsta, lyr: [{ h: 'Vers 1', d: '', l: ['a', 'b', 'c', 'd'] }, { h: 'Instrumental Dub Break', d: '', l: [] }, { h: 'Vers 2', d: '', l: ['a', 'b', 'c', 'd'] }] };
  const dp = R.profil(dubsang, 0), dh = R.partitur(dp, R.byggPatch(dp), null);
  const mitt = dh[Math.floor(dh.length / 2)];
  r.arrangemangetStyr = mitt.del === 'dub' && mitt.roll === 'sarskild' && mitt.satt.f.decay > 0.8 && dh[0].del === 'vers' && dh[0].satt.f.decay < 0.5;

  r.ok = Object.values(r).every(Boolean);
  if (!r.ok) console.error('FEL: ' + Object.keys(r).filter((k) => r[k] === false).join(', ') + (fel.length ? '\n' + fel.slice(0, 10).join('\n') : ''));
  console.log(JSON.stringify(r));
  process.exit(r.ok ? 0 : 1);
})();
