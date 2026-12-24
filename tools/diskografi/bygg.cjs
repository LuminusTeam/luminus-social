#!/usr/bin/env node
// Bygger diskografierna på profilerna och skivorna i relationsklotet ur skivornas egna data på Vreta Sound System.
// Direction, Ideas, text and design by MS, editing and generation by AI.
//
//   node tools/diskografi/bygg.cjs
//
// Källan är public/vreta-sound-system/index.html (och en/): ALBUMS, SONGS, FILES, DEDI och PERFORMERS, det vill säga det
// som står på skivornas baksidor. Skriver public/data/diskografi.json, public/data/en/diskografi.json, omslagen i
// public/img/skivor/ och lägger skivor, teamsånger och bågar i relationer.json (sv och en). Kan köras om hur ofta som helst.
//
// Regler:
//   Bara utgivna skivor ger bidrag. Sånger som spelas in redovisas för sig, under den person de är tillägnade.
//   Teamsångerna: skivan säger att hela teamet sjunger med, så teamets medlemmar får rollen kör på sitt teams sång.
//   Undantag: Mattias (verklig person), Virelai (står inte för text eller musik, regel 23 dec 2026) och de som kom till efter utgivningen.
//   I klotet får Mattias ingen båge, samma regel som i tools/relationer/bygg.py.
const fs = require('fs'), path = require('path'), vm = require('vm');
const PUB = path.join(__dirname, '..', '..', 'public'), las = f => fs.readFileSync(path.join(PUB, f), 'utf8');
const MS = 'mattias-seger', EFTER_TEAMSANGERNA = ['liv-noren', 'samira-haddad']; // anställda 12 dec, skivan kom 7 dec

/* plockar ut en deklaration ur sidans skript, med hänsyn till strängar och parenteser */
function ta(s, start) {
  const i = s.indexOf(start); if (i < 0) throw new Error('hittar inte ' + start);
  let d = 0, q = null, k = i + start.length;
  for (; k < s.length; k++) { const c = s[k]; if (q) { if (c === '\\') k++; else if (c === q) q = null; continue; } if ('"\'`'.includes(c)) { q = c; continue; } if ('[{('.includes(c)) d++; else if (']})'.includes(c)) d--; else if (c === ';' && !d) break; }
  return s.slice(i + start.length, k);
}
function sida(f) { const s = las(f), o = {}; for (const n of ['ALBUMS', 'SONGS', 'FILES', 'DEDI', 'PERFORMERS']) o[n] = vm.runInNewContext('(' + ta(s, 'const ' + n + ' = ') + ')'); o.src = s; return o; }
const SV = sida('vreta-sound-system/index.html'), EN = sida('vreta-sound-system/en/index.html');
const idx = las('index.html'), i0 = idx.indexOf('const TEAM = ') + 13, TEAM = JSON.parse(idx.slice(i0, idx.indexOf('\n', i0)).replace(/;\s*$/, ''));
const pid = {}; TEAM.people.forEach(p => { pid[p.name] = p.id; });
const tid = {}; TEAM.teams.forEach(t => { tid['Team ' + t.name] = 'team-' + t.id; });
const slug = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const vem = n => { const x = pid[n] || tid[n]; if (!x) throw new Error('okänt namn på skivan: ' + n); return x; };

/* roller på baksidan. lat: står också på varje låt. tek: gäller låtarna, men står bara på skivan. */
const LAT = ['Text', 'Musik', 'Sång', 'Gästsång, baryton', 'Didgeridoo', 'Sitar', 'Bas och tabla', 'Harmonium', 'Gitarr och sång, alt', 'Gitarr och sång, baryton', 'Producent'], TEK = ['Inspelning och mix', 'Redigering', 'Mastering'];
/* En skiva kan ha egen baksida (medv); annars gäller PERFORMERS. Rollerna är alla baksidors rader, PERFORMERS först, så att numren står still. */
const roller = [], rnr = {};
function roll([r, v], e) {
  const k = r + '|' + v; if (rnr[k] != null) return rnr[k];
  const vilka = TEAM.people.filter(p => v.includes(p.name)).map(p => p.id); if (!vilka.length) throw new Error('ingen person för ' + r);
  return (rnr[k] = roller.push({ r: [r, e[0]], vem: vilka, n: LAT.includes(r) ? 2 : TEK.includes(r) ? 1 : 0 }) - 1);
}
SV.PERFORMERS.forEach((p, n) => roll(p, EN.PERFORMERS[n]));
const skivroller = {};
SV.ALBUMS.forEach((a, n) => { const s = a.medv || SV.PERFORMERS, e = EN.ALBUMS[n].medv || EN.PERFORMERS; if (s.length !== e.length) throw new Error('baksidorna skiljer sig: ' + a.k); skivroller[a.k] = s.map((p, m) => roll(p, e[m])); });
const KOR = ['Kör', 'Choir'];

const latar = {}, skivor = [], latId = [];
// samma sång i en ny version (Unplugged) får versionen i sitt id; de först utgivna behåller sina
SV.SONGS.forEach((s, i) => { const v = vem(SV.DEDI[i][0]), id = 'lat-' + slug(s[0]) + '-' + v; latId[i] = latId.includes(id) ? id + '-' + slug(s[3]) : id; });
SV.ALBUMS.forEach((a, n) => {
  if (!a.tracks.length) return;
  const b = EN.ALBUMS[n]; if (b.k !== a.k) throw new Error('skivorna har olika ordning');
  skivor.push({ k: a.k, id: 'skiva-' + a.k, namn: [a.name, b.name], kat: a.cat, status: [a.status, b.status], band: a.band || 'Solvarv', farg: a.ac, bild: '/img/skivor/' + a.k + '-v1.svg', spar: a.tracks.map(i => latId[i]) });
  a.tracks.forEach((i, m) => { const s = SV.SONGS[i], e = EN.SONGS[i]; latar[latId[i]] = { t: s[0], te: e[0], v: s[2], bpm: s[1], ver: [s[3], e[3]], fil: '/audio/' + SV.FILES[i], s: a.k, nr: m + 1, till: vem(SV.DEDI[i][0]), ...((a.leds || (a.egna || []).includes(i)) ? { led: 1 } : {}) }; });
});

const pers = {}; TEAM.people.forEach(p => { pers[p.id] = { sk: [], kor: [], till: [], vag: [] }; });
skivor.forEach(a => { skivroller[a.k].forEach(n => roller[n].vem.forEach(p => { const l = pers[p].sk; let x = l.find(y => y[0] === a.k); if (!x) l.push(x = [a.k, []]); x[1].push(n); })); });
for (const [id, l] of Object.entries(latar)) {
  // en sång som personen leder (julskivan, bandets egen sång) syns under skivan, inte som en sång till personen
  if (!l.till.startsWith('team-')) { if (!l.led) pers[l.till].till.push(id); continue; }
  const namn = TEAM.teams.find(t => 'team-' + t.id === l.till).name;
  l.kor = TEAM.people.filter(p => p.teams.includes(namn) && p.id !== MS && !p.special && !EFTER_TEAMSANGERNA.includes(p.id)).map(p => p.id);
  l.kor.forEach(p => pers[p].kor.push(id));
}
SV.ALBUMS.forEach((a, n) => a.up.forEach(([t, v], m) => { if (v && !pid[v] && !tid[v]) { console.log('har ingen profil på sajten:', v); return; } if (v) pers[vem(v)].vag.push([[t, EN.ALBUMS[n].up[m][0]], [a.name, EN.ALBUMS[n].name], a.cat, a.k]); }));

function skriv(f, o) { fs.writeFileSync(path.join(PUB, f), JSON.stringify(o)); console.log(f, fs.statSync(path.join(PUB, f)).size, 'byte'); }
[0, 1].forEach(L => skriv(L ? 'data/en/diskografi.json' : 'data/diskografi.json', {
  roller: roller.map(r => [r.r[L], r.n, r.vem]), kor: KOR[L],
  skivor: skivor.map(a => ({ ...a, namn: a.namn[L], status: a.status[L] })),
  latar: Object.fromEntries(Object.entries(latar).map(([k, l]) => { const { te, ver, ...x } = l; return [k, { ...x, ver: ver[L], ...(L ? { te } : {}) }]; })),
  personer: Object.fromEntries(Object.entries(pers).map(([k, p]) => [k, { ...p, vag: p.vag.map(v => [v[0][0], v[1][L], v[2], v[3], ...(L ? [v[0][1]] : [])]) }])),
}));

/* omslagen: samma ritning som på Vreta Sound System, utan text, som stillbild */
const fn = (() => { const i = SV.src.indexOf('let omslagNr = 0;'), j = SV.src.indexOf('// låtbild:', i); return SV.src.slice(i, j); })();
const rit = vm.runInNewContext(SV.src.match(/^(const|function) rnd.*$/m)[0] + ';\nconst esc = s => s;' + fn + ';(a) => { omslagNr = 0; return coverArt(a, 1, true); }', { Math });
fs.mkdirSync(path.join(PUB, 'img/skivor'), { recursive: true });
skivor.forEach(a => fs.writeFileSync(path.join(PUB, a.bild), rit(SV.ALBUMS.find(x => x.k === a.k)).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')));

/* ---------- relationsklotet ---------- */
const nytt = {};
function klot(f, L) {
  const D = JSON.parse(las(f)), egna = n => n.g === 'skiva' || n.ny || /^lat-.*-team-/.test(n.id), slag = ['skiva', 'spar', 'kor', 'teamlat'];
  /* egna punkter ligger alltid sist, så de andras nummer ändras inte när de tas bort */
  const kvar = D.n.findIndex(egna) < 0 ? D.n.length : D.n.findIndex(egna); if (D.n.slice(kvar).some(n => !egna(n))) throw new Error('egna punkter ligger inte sist');
  D.n = D.n.slice(0, kvar); D.e = D.e.filter(e => !slag.includes(e[3]) && e[0] < kvar && e[1] < kvar); D.grp = D.grp.filter(g => g[0] !== 'skiva');
  const N = D.n, ix = {}; N.forEach((n, i) => { ix[n.id] = i; }); const bas = N.length;
  const lagg = n => { ix[n.id] = N.push(n) - 1; };
  skivor.forEach(a => lagg({ id: a.id, g: 'skiva', name: a.namn[L], p: null, kat: a.kat, st: a.status[L], band: a.band, img: a.bild, farg: a.farg, rol: skivroller[a.k].map(n => roller[n]).map(r => [r.r[L], r.vem.map(p => ix[p]), r.n]) }));
  for (const [id, l] of Object.entries(latar)) {
    if (l.till.startsWith('team-')) lagg({ id, g: 'musik', name: l.t, p: null, ljud: l.fil, v: l.v });
    else if (ix[id] == null) { lagg({ id, g: 'musik', ny: 1, name: l.t, p: null, ljud: l.fil, v: l.v }); D.e.push([ix[l.till], ix[id], 1, 'lat', []]); } // utgiven efter att klotet byggdes
    N[ix[id]].nr = l.nr; if (L) N[ix[id]].te = l.te;
  }
  skivor.forEach(a => {
    const R = skivroller[a.k].map(n => roller[n]);
    R.flatMap(r => r.vem).filter((p, i, l) => l.indexOf(p) === i && p !== MS).forEach(p => D.e.push([ix[p], ix[a.id], 1, 'skiva', [], R.filter(r => r.vem.includes(p)).map(r => r.r[L]).join(', ')]));
    a.spar.forEach(s => D.e.push([ix[s], ix[a.id], 1, 'spar', []]));
  });
  for (const [id, l] of Object.entries(latar)) if (l.kor) { D.e.push([ix[l.till], ix[id], 1, 'teamlat', []]); l.kor.forEach(p => D.e.push([ix[p], ix[id], 1, 'kor', [], KOR[L]])); }
  /* läge: det som redan ligger på klotet flyttas inte. Nya punkter dras mot sina låtar och sitt team och hålls isär från allt annat. */
  if (!nytt.klar) {
    const nya = N.slice(bas), P = N.map(n => n.p && n.p.slice()), dra = nya.map(n => {
      if (n.g === 'musik') { const l = latar[n.id]; return [[ix[l.till], 1]].concat((l.kor || []).filter(p => N[ix[p]].h === l.till).map(p => [ix[p], .1])); }
      const a = skivor.find(x => x.id === n.id); return a.spar.map(s => [ix[s], 1]).concat(ix['team-' + a.k] != null ? [[ix['team-' + a.k], 2]] : []);
    });
    const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
    const ord = nya.map((_, i) => i).sort((a, b) => (nya[a].g === 'musik' ? 0 : 1) - (nya[b].g === 'musik' ? 0 : 1));
    ord.forEach(i => { const m = [0, 0, 0]; dra[i].forEach(([j, w]) => { if (P[j]) for (let c = 0; c < 3; c++) m[c] += P[j][c] * w; }); P[bas + i] = norm(m.map((x, c) => x + .01 * (c + i))); });
    for (let it = 0; it < 900; it++) {
      const steg = .03 * (1 - it / 900) + .001;
      ord.forEach(i => {
        const me = P[bas + i], f = [0, 0, 0], tung = nya[i].g === 'skiva' ? 1 : .5;
        N.forEach((n, j) => { if (j === bas + i) return; const d = me.map((x, c) => x - P[j][c]), l = Math.hypot(...d) + 1e-6; if (l > .9) return; const k = .03 * tung * (n.g === 'person' || n.g === 'team' || n.g === 'skiva' ? 1 : .4) / l ** 2.6; d.forEach((x, c) => { f[c] += x / l * k; }); });
        const W = dra[i].reduce((s, x) => s + x[1], 0);
        dra[i].forEach(([j, w]) => { const d = P[j].map((x, c) => x - me[c]), l = Math.hypot(...d) + 1e-6, k = 1.6 * w / W * Math.max(0, l - .2); d.forEach((x, c) => { f[c] += x / l * k; }); });
        P[bas + i] = norm(me.map((x, c) => x + Math.max(-steg, Math.min(steg, f[c]))));
      });
    }
    nya.forEach((n, i) => { nytt[n.id] = P[bas + i].map(x => +x.toFixed(4)); }); nytt.klar = true;
    const min = nya.map((n, i) => Math.min(...P.map((q, j) => j === bas + i || !['person', 'team', 'skiva'].includes(N[j].g) ? 9 : Math.hypot(...q.map((x, c) => x - P[bas + i][c])))));
    console.log('minsta avstånd till ansikte, team eller skiva:', Math.min(...min).toFixed(3));
  }
  N.slice(bas).forEach(n => { n.p = nytt[n.id]; });
  D.grp.splice(D.grp.findIndex(g => g[0] === 'musik'), 0, ['skiva', L ? 'Albums' : 'Skivor']);
  skriv(f, D); return D;
}
const K = klot('data/relationer.json', 0); klot('data/en/relationer.json', 1);
console.log(skivor.length, 'skivor', Object.keys(latar).length, 'låtar', K.n.length, 'punkter', K.e.length, 'bågar;',
  Object.values(pers).filter(p => p.sk.length).length, 'på baksidan,', Object.values(pers).filter(p => p.kor.length).length, 'i kör,', Object.values(pers).filter(p => p.vag.length).length, 'med sång på väg');
console.log('utan bidrag och utan sång:', Object.entries(pers).filter(([, p]) => !p.sk.length && !p.kor.length && !p.till.length && !p.vag.length).map(x => x[0]).join(', '));
