// Diskografin på profilerna och musiken i relationsklotet (2026-12-22): data mot skivornas baksidor, länkar, integritet.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs'), las = f => fs.readFileSync(f, 'utf8'), js = f => JSON.parse(las(f));
const html = las('public/index.html'), kod = las('public/js/diskografi.js'), css = las('public/css/diskografi.css');
const vss = ['public/vreta-sound-system/index.html', 'public/vreta-sound-system/en/index.html'].map(las);
const sv = js('public/data/diskografi.json'), en = js('public/data/en/diskografi.json'), K = js('public/data/relationer.json');
const i = html.indexOf('const TEAM = ') + 13, TEAM = JSON.parse(html.slice(i, html.indexOf('\n', i)).replace(/;\s*$/, ''));
const id = Object.fromEntries(TEAM.people.map(p => [p.name, p.id])), ids = new Set(TEAM.people.map(p => p.id));
const lista = (s, n) => { const m = s.match(new RegExp('const ' + n + ' = (\\[[\\s\\S]*?\\]);\\n')); return eval(m[1]); };
const A = lista(vss[0], 'ALBUMS'), S = lista(vss[0], 'SONGS'), P = lista(vss[0], 'PERFORMERS'), ute = A.filter(a => a.tracks.length);
const slug = n => n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ /g, '-');
const utan = /const UTAN_PROFIL = (\[.*?\]);/.exec(vss[0]);
// rollerna är alla baksidors rader, PERFORMERS först; en skiva med egen baksida (medv) får bara sina egna
const U = [], uk = {}, ru = ([r, v]) => (uk[r + '|' + v] ??= U.push([r, v]) - 1); P.forEach(ru);
const RIX = Object.fromEntries(A.map(a => [a.k, (a.medv || P).map(ru)]));
function data(d) {
  return {
    allaPersoner: Object.keys(d.personer).length === ids.size && Object.keys(d.personer).every(x => ids.has(x)),
    baraUtgivna: d.skivor.map(a => a.k).join() === ute.map(a => a.k).join() && d.skivor.every((a, n) => a.spar.length === ute[n].tracks.length && a.spar.every((s, m) => d.latar[s].t === S[ute[n].tracks[m]][0])),
    // varje rad på skivans baksida finns hos rätt person, och ingen har något som inte står där
    rollerStammer: d.roller.length === U.length && U.every(([r, v], n) => d.roller[n][2].length && d.roller[n][2].every(p => v.includes(TEAM.people.find(x => x.id === p).name))) && TEAM.people.every(p => d.skivor.every(a => { const x = d.personer[p.id].sk.find(y => y[0] === a.k); return JSON.stringify(x ? x[1] : []) === JSON.stringify(RIX[a.k].filter(n => U[n][1].includes(p.name))); })),
    // varje spår på en utgiven skiva är en egen låt, också när samma sång kommer i en ny version
    unikaLatar: Object.keys(d.latar).length === ute.reduce((n, a) => n + a.tracks.length, 0),
    korenStammer: Object.values(d.latar).every(l => !l.kor || l.kor.every(p => TEAM.people.find(x => x.id === p).teams.includes(TEAM.teams.find(t => 'team-' + t.id === l.till).name))),
    mattiasSjungerInte: !d.personer['mattias-seger'].kor.length,
    filernaFinns: d.skivor.every(a => fs.existsSync('public' + a.bild)) && Object.values(d.latar).every(l => fs.existsSync('public' + l.fil)),
  };
}
const ms = K.n.findIndex(n => n.id === 'mattias-seger'), ix = Object.fromEntries(K.n.map((n, j) => [n.id, j])), bage = new Set(K.e.map(e => e[0] + '>' + e[1]));
const r = { ...data(sv),
  engelskaLika: Object.values(data({ ...en, latar: en.latar })).every(Boolean) && Object.keys(en.latar).join() === Object.keys(sv.latar).join() && Object.values(en.latar).every(l => l.te),
  klotetSkivor: sv.skivor.every(a => ix[a.id] != null && a.spar.every(s => ix[s] != null && bage.has(ix[s] + '>' + ix[a.id]))) && K.n.filter(n => n.g === 'skiva').length === sv.skivor.length,
  klotetBidrag: Object.entries(sv.personer).every(([p, x]) => p === 'mattias-seger' || (x.sk.every(s => bage.has(ix[p] + '>' + ix['skiva-' + s[0]])) && x.kor.every(s => bage.has(ix[p] + '>' + ix[s])))),
  klotetMattias: !K.e.some(e => e[0] === ms || e[1] === ms),
  inkopplad: html.includes("['diskografi','Diskografi']") && html.includes("if(tab==='diskografi')return Diskografi.html(p)") && html.includes('<script src="/js/diskografi.js"></script>') && html.includes('/css/diskografi.css') && html.includes("startsWith('#diskografi-')"),
  baksidanLankar: vss.every(s => s.includes('${lankaNamn(v)}') && s.includes('dedic.map(lankaNamn)') && s.includes('addEventListener("hashchange", franAdress)')),
  // varje namn på skivorna leder till en profil som finns
  namnenFinns: A.flatMap(a => a.up.map(u => u[1])).concat(Object.keys(id).filter(n => P.some(p => p[1].includes(n)))).filter(n => n && !eval(utan[1]).includes(n)).every(n => ids.has(slug(n))),
  ingenLagring: !/localStorage|sessionStorage|document\.cookie/.test(kod),
  ingetExternt: !/https?:\/\//.test(kod + css),
  aiMarkt: [kod, css].every(t => t.includes('Direction, Ideas, text and design by MS, editing and generation by AI')) && kod.includes('AI-skapad musik') && kod.includes('AI-created music'),
};
const fel = JSON.parse(JSON.stringify(sv)); fel.personer['hugo-lindvall'].sk.push(['etern', [0]]);
r.testetFangar = !data(fel).rollerStammer;
r.ok = Object.values(r).every(Boolean);
console.log(JSON.stringify(r)); process.exit(r.ok ? 0 : 1);
