// Relationsklotet (vyn #relationer, 2026-12-22): data, integritet och inkoppling.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
const las = f => fs.readFileSync(f, 'utf8');
const html = las('public/index.html'), js = las('public/js/relationsklot.js'), css = las('public/css/relationsklot.css');
const sv = JSON.parse(las('public/data/relationer.json')), en = JSON.parse(las('public/data/en/relationer.json'));
const i = html.indexOf('const TEAM = ') + 13, TEAM = JSON.parse(html.slice(i, html.indexOf('\n', i)).replace(/;\s*$/, ''));
const ids = new Set(TEAM.people.map(p => p.id));
function data(d) {
  const N = d.n, E = d.e, ms = N.findIndex(n => n.id === 'mattias-seger');
  const samtal = E.filter(e => e[3] === 'samtal');
  return {
    allaPersoner: N.filter(n => n.g === 'person').length === TEAM.people.length && N.filter(n => n.g === 'person').every(n => ids.has(n.id)),
    allaTeam: N.filter(n => n.g === 'team').length === TEAM.teams.length,
    // Mattias är en verklig person: ingen plats, inga citat, ingen beskrivning.
    mattiasSkyddad: ms >= 0 && !E.some(e => e[0] === ms || e[1] === ms) && !N[ms].om,
    baraTeamet: samtal.every(e => N[e[0]].g === 'person' && N[e[1]].g === 'person' && !/^u:/.test(N[e[0]].id + N[e[1]].id)),
    talenStammer: samtal.every(e => e[2] === e[5][0] + e[5][1] && e[4].length <= Math.min(3, e[2])),
    ingaUppgifter: samtal.every(e => e[4].every(c => !/@|https?:|[0-9a-f]{8}-[0-9a-f]{4}-|\bk-\d/i.test(c[0]) && !/(^|\s)PR[\s:]/.test(c[0]))),
    paKlotet: N.every(n => Math.abs(Math.hypot(...n.p) - 1) < 0.001),
    ingenDubblett: new Set(E.map(e => [e[0], e[1]].sort().join())).size === E.length,
  };
}
function kod(html, js, css) {
  return {
    inkopplad: html.includes('<a href="#relationer">Relationer</a>') && html.includes('<script src="/js/relationsklot.js"></script>') && html.includes('/css/relationsklot.css') && html.includes('id="relvy"'),
    lugntLage: js.includes('prefers-reduced-motion: reduce'),
    // Medarbetarna är punkter kring sitt team; ansiktet ritas bara för den som är vald, dess relationer och den man pekar på.
    punkterKringTeam: /function ansikte\(j\) \{ return j === hov \|\| j === sel \|\| j === sel2 \|\| \(sel >= 0 && akt\[j\]\); \}/.test(js) && /if \(n\.pr && !n\.s && !ansikte\(j\)\)/.test(js) && /n\.pr && n\.h === t\.id/.test(js),
    pausarDold: js.includes('visibilitychange') && js.includes('IntersectionObserver'),
    ingenLagring: !/localStorage|sessionStorage|document\.cookie/.test(js),
    ingetExternt: !/https?:\/\//.test(js) && !/https?:\/\/|@import/.test(css),
    aiMarkt: [js, css].every(t => t.includes('Direction, Ideas, text and design by MS, editing and generation by AI')) && /AI-skapade/.test(js) && /AI-created/.test(js),
  };
}
const r = { ...data(sv), ...kod(html, js, css) };
r.engelskaLika = Object.values(data(en)).every(Boolean) && en.n.length === sv.n.length && en.e.every((e, k) => e[0] === sv.e[k][0] && e[1] === sv.e[k][1] && e[2] === sv.e[k][2]);
r.arketFinns = fs.existsSync('public' + sv.ark.src);
const fel1 = JSON.parse(JSON.stringify(sv)); fel1.e.push([fel1.n.findIndex(n => n.id === 'mattias-seger'), 0, 1, 'plats', []]);
r.testetFangar = !data(fel1).mattiasSkyddad && !kod(html.replace('id="relvy"', ''), js, css).inkopplad && !kod(html, js + 'localStorage', css).ingenLagring && !kod(html, js.replace('if (n.pr && !n.s && !ansikte(j))', 'if (false)'), css).punkterKringTeam;
r.ok = Object.values(r).every(Boolean);
console.log(JSON.stringify(r)); process.exit(r.ok ? 0 : 1);
