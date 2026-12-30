// Hiven (/hiven) och Vretas plan i skymningen (Mattias 2026-12-29).
// Sidan: egen fristående sida utan externa resurser, med textversion av bilden, paus och hänsyn till minska rörelse,
// och en rad om att ljuspunkterna inte är meddelanden i realtid. Sidan följer Vretas Hive-koncept (Systemdokument 0.7):
// formspråket, de sex skedena som går att stega utan rörelse, och en tydlig rad om att kolonierna i bilden är ett exempel. Data: public/data/hiven.json stämmer med symbolerna
// och relationskartan. Planen: rummen ligger kvar, rörelsen ritas bara utan minska rörelse, inga externa anrop.
// Testet ser inte hur bilden ser ut eller om rörelsen går mjukt; det prövas i webbläsare.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
const utanSeo = require('./seo-block.cjs');
const AI = 'Direction, Ideas, text and design by MS, editing and generation by AI';
function kontroll(html, js, data, sym, plan, samtal, klot) {
  const r = {};
  const kod = js.replace(/\/\*[\s\S]*?\*\//g, '');
  r.sidanFinns = /<html lang="sv">/.test(html) && /<h1>Hiven<\/h1>/.test(html) && html.includes('class="hoppa" href="#innehall"');
  r.ingaExternaResurser = !/https?:\/\//.test(html.replace(/<!--[\s\S]*?-->/g, '')) && !/https?:\/\//.test(kod);
  r.ingenLagring = !/localStorage|sessionStorage|document\.cookie|indexedDB/.test(kod);
  r.bildenHarText = /<canvas id="hiven-duk" role="img" aria-label="[^"]{80,}"/.test(html) && html.includes('id="hiven-lista"') && html.includes('id="hiven-principer"') && html.includes('id="hiven-skeden"');
  r.arligOmLjuspunkterna = html.includes('inte enskilda meddelanden i realtid');
  r.pausOchStilla = html.includes('id="hiven-paus"') && kod.includes("prefers-reduced-motion: reduce") && kod.includes('paus = stilla') && kod.includes('d.hidden');
  r.skedenBerattasSomText = /id="hiven-logg" role="status" aria-live="polite"/.test(html) && kod.includes("logg.textContent") && /id="hiven-skede" role="status" aria-live="polite"/.test(html);
  r.sexSkeden = ['Signal', 'Mobilisering', 'Dialog', 'Leverans', 'Återkoppling', 'Utveckling'].every((n, i, a) => kod.includes("namn: '" + n + "'") && (i === 0 || kod.indexOf("namn: '" + a[i - 1] + "'") < kod.indexOf("namn: '" + n + "'")));
  r.skedenGarAttStega = html.includes('id="hiven-nasta"') && html.includes('id="hiven-forra"') && kod.includes('function pil(') && kod.includes('sk.hidden = stilla');
  r.exempletArMarkt = html.includes('ännu inga') && /kolonierna i den är ett exempel/.test(html) && kod.includes("' (exempel)'") && kod.includes('Exempel · skede') && kod.includes('finns ännu inga kolonier');
  r.formspraket = ['Vreta Collective', 'Hiven', 'Koloni', 'Team', 'Medlem', 'Sprite', 'Uppdrag'].every((n) => html.includes('<b>' + n + '</b>')) && ['Guld', 'Lila', 'Blått', 'Grönt'].every((n) => html.includes('<b>' + n + '</b>')) && kod.includes('function stjarna(');
  r.skyddetRattAtergivet = html.includes('högst en timme per öppet ärende') && html.includes('eller den oberoende granskaren');
  r.provbarhetIAterkoppling = /namn: 'Återkoppling', text: '[^']*minst två parter/.test(kod) && !/namn: 'Utveckling', text: '[^']*minst två parter/.test(kod);
  // Klotet och klustren: tre sätt att klustra, valet går att göra med tangentbord och läses upp, punkterna flyttas utan rörelse för den
  // som valt det, och klotet står stilla då. Relationskartan har samma val och låter bli att animera när rörelsen är pausad.
  const kn = [...html.matchAll(/<button type="button" data-kluster="(\w+)" aria-pressed="(true|false)">/g)];
  r.kluster = kn.map((m) => m[1]).join() === 'team,element,samtal' && kn.filter((m) => m[2] === 'true').length === 1 &&
    /id="hiven-kluster-rad" role="status" aria-live="polite"/.test(html) && ['team', 'element', 'samtal'].every((k) => new RegExp('\\b' + k + ": \\{ namn: '" + k + "'").test(js)) &&
    /if \(paus\) \{ for \(var n = 0; n < \d+; n\+\+\) svarm\(/.test(js) && /saknar angivet element och ligger kvar/.test(js);
  r.klotStilla = /vy = stilla \? 0 :/.test(js) && /vx = stilla \? 0 :/.test(js) && /gl2 = stilla \? /.test(js) && /snurr = stilla \? /.test(js);
  const rk = fs.readFileSync('public/relationskarta.html', 'utf8');
  r.kartanKlustrar = /<select id="klustra" aria-label="Klustra efter">/.test(rk) && ['team', 'typ', 'uppgift'].every((k) => rk.includes('<option value="' + k + '">')) && /if\(glid&&prev&&!paused&&map\.animate\)/.test(rk) && /prefers-reduced-motion:reduce\)\{\.tw,\.sf\{animation:none/.test(rk);
  // Klustren körs på riktigt: koden för samlingspunkterna lyfts ur sidan och får samma underlag som den, och talen jämförs med en egen räkning.
  r.klusterRaknarRatt = (() => { try {
    const kalla = js.slice(js.indexOf('var KLUSTER = {'), js.indexOf('function klustra('));
    const T = {}, folk = data.personer.map((p) => ({ p, T: T[p.team] || (T[p.team] = { t: { namn: p.team } }) })), av = {};
    folk.forEach((f) => { av[f.p.id] = f; });
    samtal.par.forEach((q) => { const o = { a: av[samtal.personer[q[0]]], b: av[samtal.personer[q[1]]], na: q[2], nb: q[3] }; if (o.a && o.b) { (o.a.par = o.a.par || []).push(o); (o.b.par = o.b.par || []).push(o); } });
    const gruppAv = {}; ['Eld', 'Luft', 'Vatten', 'Jord'].forEach((n) => { gruppAv[n] = { t: { namn: n } }; });
    const K = new Function('gruppAv', 'andra', 'antal', kalla + '; return KLUSTER;')(gruppAv, (q, f) => (q.a === f ? q.b : q.a), (q) => q.na + q.nb);
    const flyttat = (k) => folk.filter((f) => K[k].mal(f) !== f.T).length;
    const medElement = data.personer.filter((p) => gruppAv[p.element]).length;
    const lag = {}; data.personer.forEach((p) => { lag[p.id] = p.team; });
    const ute = new Set(); samtal.par.forEach((q) => { const a = samtal.personer[q[0]], b = samtal.personer[q[1]]; if (lag[a] && lag[b] && lag[a] !== lag[b] && q[2] + q[3] > 0) { ute.add(a); ute.add(b); } });
    const tillRatt = folk.every((f) => { const m = K.samtal.mal(f); return m === f.T || (f.par || []).some((q) => (q.a === f ? q.b : q.a).T === m); });
    return flyttat('team') === 0 && flyttat('element') === medElement && medElement > 100 && flyttat('samtal') === ute.size && ute.size > 50 && tillRatt &&
      folk.every((f) => !gruppAv[f.p.element] || K.element.mal(f) === gruppAv[f.p.element]);
  } catch (e) { return false; } })();
  // Klotet: varje punkt på planet hamnar på klotets framsida, också långt utanför ringen och när klotet vaggar som mest
  r.klotetHaller = (() => { try {
    const kalla = js.slice(js.indexOf('function klot(lx, ly) {'), js.indexOf('function lagg(o)'));
    for (const [vy, vx] of [[0, 0], [0.1, 0.05], [-0.1, -0.05]]) {
      const klot = new Function('cx', 'cy', 'R', 'G', 'RMAX', 'TMAX', 'vy', 'vx', kalla + '; return klot;')(200, 200, 150, 150, 1.34, 1.36, vy, vx);
      for (let x = -400; x <= 800; x += 50) for (let y = -400; y <= 800; y += 50) { const q = klot(x, y); if (!q.every(Number.isFinite) || Math.hypot(q[0] - 200, q[1] - 200) > 150.01 || q[2] < -0.2) return false; }
      const m = klot(200, 200); if (Math.abs(m[2]) < 0.9) return false;
    }
    return /klustra\(b\.dataset\.kluster\)/.test(js) && /b\.setAttribute\('aria-pressed', String\(b\.dataset\.kluster === slag\)\)/.test(js) && /-dx \/ av \* drag/.test(js);
  } catch (e) { return false; } })();
  // Relationskartan: uppgifterna räknas ur registrets relationer och summerar till alla medlemmar, och klotet håller
  r.kartanRaknarRatt = (() => { try {
    const rk = fs.readFileSync('public/relationskarta.html', 'utf8');
    const d = JSON.parse(rk.slice(rk.indexOf('let data=') + 9, rk.indexOf('\nconst glyphs=')).replace(/;\s*$/, ''));
    const kalla = rk.slice(rk.indexOf(' const lag=id=>'), rk.indexOf(' put(dict.get(root)'));
    const dict = new Map(d.nodes.map((n) => [n.id, n]));
    const uppgift = new Function('edges', 'dict', kalla + '; return uppgift;')(d.edges, dict);
    const tal = {}; d.nodes.filter((n) => n.kind === 'medlem').forEach((n) => { const u = uppgift(n.id); tal[u] = (tal[u] || 0) + 1; });
    const sam = new Set(d.edges.filter((e) => e.type === 'Samordnar').map((e) => e.a)).size, medl = d.nodes.filter((n) => n.kind === 'medlem').length;
    const globe = new Function(rk.slice(rk.indexOf('const GR=385;'), rk.indexOf('const sky=')) + '; return globe;')();
    for (let x = -300; x <= 1300; x += 100) for (let y = -300; y <= 1100; y += 100) { const q = globe(x, y); if (!q.every(Number.isFinite) || Math.hypot(q[0] - 500, q[1] - 400) > 385.01) return false; }
    return tal.Samordnare === sam && sam > 0 && Object.values(tal).reduce((a, b) => a + b, 0) === medl && Object.keys(tal).length === 4 && /\$\('klustra'\)\.onchange=\(\)=>\{stopReplay\(\);glid=true;draw\(\);lage\(\)\}/.test(rk) && /\.pausad \.tw,\.pausad \.sf\{animation:none\}/.test(rk) && /classList\.toggle\('pausad',paused\)/.test(rk);
  } catch (e) { return false; } })();
  // Dragningskraften: den som väljs drar till sig dem den har samtal med. Valet anropar den i alla tre fall, den flyttar punkterna
  // direkt när rörelsen är pausad, och stjärnfall och månar står stilla då. Relationskartan drar grannarna mot vald nod och låter månarna stå vid paus.
  r.dragning = (js.match(/blixt = null;(?: T\.glod = paus \? 0 : 1;)? dra\(\);/g) || []).length === 3 && /function dra\(\) \{[\s\S]*?if \(paus\) \{ for \(var n = 0; n < \d+; n\+\+\) svarm\(/.test(js) &&
    /var nar = f\.nara \? 0\.5 : 0\.1; ox \+= \(f\.G\.lx - ox\) \* nar;/.test(js) && /if \(!o\.G && o !== mitt && o\.T !== mitt && o\.A !== mitt\) o\.G = mitt;/.test(js) && /var a = m\[1\] \+ \(stilla \? 0 : tid \* m\[0\]\)/.test(js) && /fallOm -= dt;/.test(js) && !/fallOm -= dt;/.test(js.slice(js.indexOf('function rita('))) &&
    (() => { const rk = fs.readFileSync('public/relationskarta.html', 'utf8'); return /const sol=!routeView&&!cluster&&selected&&pos\.get\(selected\)/.test(rk) && /if\(selected!==lastSel\)\{glid=true;lastSel=selected\}/.test(rk) && /paused\?'<circle cx=/.test(rk) && /Math\.max\(Math\.min\(d,54\),d\*\(1-f\)\)/.test(rk); })();
  // Samtalen i flödet: samma tal som relationsklotets underlag, bara teamets karaktärer, aldrig Mattias, och tydligt märkta
  const iKlot = klot.e.filter((e) => e[3] === 'samtal');
  r.samtalSammaSomKlotet = samtal.par.length === iKlot.length && samtal.par.reduce((s, q) => s + q[2] + q[3], 0) === iKlot.reduce((s, e) => s + e[2], 0) && samtal.till === klot.till;
  r.genitivOchFokus = kod.includes("/[sxzSXZ]$/") && kod.includes("$('hiven-panel').focus()");
  r.urvalSagsUt = html.includes('Ett urval: den senaste utvalda repliken') && !html.includes('Senaste replikerna');
  r.samtalUtanMattias = !samtal.personer.includes('mattias-seger') && samtal.par.every((q) => samtal.personer[q[0]] !== 'mattias-seger' && samtal.personer[q[1]] !== 'mattias-seger');
  r.samtalArMarkta = html.includes('Det här är verkliga tal') && html.includes('uppdateras inte i realtid') && html.includes('flödet på vretacollective.com');
  r.hivensKanalerArligaNollor = html.includes('Inga har publicerats, så här står noll') && kod.includes("[0, 'kolonier'], [0, 'uppdrag'], [0, 'psi-lån'], [0, 'anrop till Hiven']");
  r.lagerOchVal = ['samtal', 'samordning', 'direkt'].every((l) => html.includes('data-lager="' + l + '" aria-pressed="true"')) && kod.includes('function visaPerson(') && kod.includes('function visaReplik(');
  r.replikerEscapas = kod.includes('esc(q.text)') && kod.includes('esc(fr.p.namn)');
  r.mandat = ['Mattias', 'Linnea Ahlgren', 'Årsringen', 'Etern', 'Hiven', 'Koloni och sprite', 'Medlem och team'].every((n) => html.includes('<dt>' + n + '</dt>'));
  r.texterEscapas = (kod.match(/esc\(p\.namn\)/g) || []).length >= 1 && kod.includes('esc(T.t.samordnare)');
  r.verkligPerson = /Mattias Seger[^<]*verklig person/.test(html);
  const namn = data.team.map((t) => t.namn);
  r.nioTeam = namn.length === 9 && namn.every((t) => sym.personer.some((p) => (p.teams || []).includes(t)));
  r.antalStammer = data.team.every((t) => t.antal === sym.personer.filter((p) => (p.teams || []).includes(t.namn)).length) && data.personer.length >= sym.personer.length && data.direktkanaler === data.personer.length;
  r.kanalerOchPrinciper = data.team.every((t) => t.samordnare && /^#[0-9A-Fa-f]{6}$/.test(t.farg)) && data.principer.length === 21 && data.principer.every((p) => p.namn && p.fraga) && !!data.hive.purpose;
  r.planRummenKvar = ['motesplatsen', 'orangeriet', 'verkstaderna', 'cafeet', 'koken', 'odlingen', 'dammen', 'andligheten', 'boendet'].every((k) => new RegExp(k + ': \\{ namn: ').test(plan)) &&
    ['Mötesplatsen', 'Orangeriet', 'Verkstäderna', 'Caféet', 'Köket', 'Boendet', 'Odlingen', 'Dammen', 'Andligheten'].every((n) => plan.includes(n));
  r.planGarAttPausa = plan.includes('pauseAnimations()') && plan.includes('Pausa rörelsen i bilden');
  r.fonsterandringIStilla = kod.includes('karna.lx = cx; karna.ly = cy;') && kod.includes('f.lx = cx + (f.lx - x0) * R / r0');
  r.planStillaUtanRorelse = plan.includes("return stilla ? '' : '<animate attributeName") && plan.includes("s += stilla ? '' : stigar.map");
  return r;
}
const html = utanSeo(fs.readFileSync('public/hiven.html', 'utf8'));
const js = fs.readFileSync('public/js/hiven.js', 'utf8');
const data = JSON.parse(fs.readFileSync('public/data/hiven.json', 'utf8'));
const sym = JSON.parse(fs.readFileSync('public/data/team-symboler.json', 'utf8'));
const plan = fs.readFileSync('public/js/kartor.js', 'utf8');
const samtal = JSON.parse(fs.readFileSync('public/data/hiven-samtal.json', 'utf8'));
const klot = JSON.parse(fs.readFileSync('public/data/relationer.json', 'utf8'));
const ut = kontroll(html, js, data, sym, plan, samtal, klot);
ut.sidkarta = utanSeo(fs.readFileSync('public/sidkarta.html', 'utf8')).includes('href="/hiven"');
ut.aiMarkt = html.includes('<span lang="en">' + AI + '</span>') && js.includes(AI) && data.ai === AI && fs.readFileSync(__filename, 'utf8').includes(AI);
const utanRad = JSON.parse(JSON.stringify(data)); utanRad.team[0].antal += 1;
const varianter = [
  [html.replace('inte enskilda meddelanden i realtid', 'i realtid'), js, data, sym, plan, samtal, klot],
  [html, js + "\nfetch('https://example.com/x')", data, sym, plan, samtal, klot],
  [html, js.replace('paus = stilla', 'paus = false'), data, sym, plan, samtal, klot],
  [html, js, utanRad, sym, plan, samtal, klot],
  [html, js, data, sym, plan, Object.assign({}, samtal, { par: samtal.par.slice(1) }), klot],
  [html.replace('Inga har publicerats, så här står noll', 'Nollor'), js, data, sym, plan, samtal, klot],
  [html.replace(/kolonierna i den är ett exempel/, 'kolonierna'), js, data, sym, plan, samtal, klot],
  [html, js.replace("namn: 'Dialog'", "namn: 'Samtal'"), data, sym, plan, samtal, klot],
  [html.replace('data-kluster="element" aria-pressed="false"', 'data-kluster="element" aria-pressed="true"'), js, data, sym, plan, samtal, klot],
  [html, js.replace('vy = stilla ? 0 :', 'vy ='), data, sym, plan, samtal, klot],
  [html, js.replace("return gruppAv[f.p.element] || f.T;", "return gruppAv.Eld;"), data, sym, plan, samtal, klot],
  [html, js.replace("if (o === f.T) return; sum[k]", "return; sum[k]"), data, sym, plan, samtal, klot],
  [html, js.replace("var x = Math.sin(th) * Math.cos(fi), y", "var x = Math.sin(th) / 0 * 0, y"), data, sym, plan, samtal, klot],
  [html, js.replace("klustra(b.dataset.kluster); return;", "return;"), data, sym, plan, samtal, klot],
  [html, js.replace('valdP = f; vald = null; blixt = null; dra();', 'valdP = f; vald = null; blixt = null;'), data, sym, plan, samtal, klot],
  [html, js, data, sym, plan.replace("s += stilla ? '' : stigar.map", 's += stigar.map'), samtal, klot],
];
ut.testetFangar = varianter.every((v) => !Object.values(kontroll(...v)).every(Boolean));
ut.ok = Object.values(ut).every(Boolean);
console.log(JSON.stringify(ut));
process.exit(ut.ok ? 0 : 1);
