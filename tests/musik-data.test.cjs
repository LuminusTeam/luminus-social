// Vreta Collective: sångerna under personerna (public/data/musik.json) ska höra ihop med personerna och med skivorna på vretasound.com.
// Varje post har en person som finns på sajten, en ljudfil som finns och samma titel, längd och version som låten har på skivan.
// Varje sång på skivorna som är tillägnad en person finns under den personen. Teamsångerna har ingen person och står inte här.
// De femton första låtarna bär äldre tempovärden i musik.json än på skivorna, så tempot jämförs bara för låtar som lagts in efter dem.
// Testet läser bara text. Det ser inte om sången syns och hörs på personens sida; det prövas i webbläsare.
// Tillkom när tretton nya personsånger lades in 7 dec 2026. AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
const { spawnSync } = require('child_process');

const las = (f) => fs.readFileSync(f, 'utf8');
const rad = (src, namn) => { const m = src.match(new RegExp('^const ' + namn + ' = (.*);[ \\t]*$', 'm')); return m ? JSON.parse(m[1]) : null; };
const GAMLA = 15; // de femton första låtarna på skivorna, med äldre tempovärden i musik.json
// filen finns på disk, eller i gits index när mappen inte är utcheckad (gles utcheckning)
const index = (() => { const g = spawnSync('git', ['ls-files', 'public/audio'], { encoding: 'utf8' }); return g.status === 0 ? new Set(g.stdout.split('\n')) : new Set(); })();

function kontroller(t) {
  const k = {};
  const mu = JSON.parse(t.musik);
  const team = JSON.parse(t.sida.match(/^const TEAM = (\{.*\});?[ \t]*$/m)[1]);
  const person = Object.fromEntries(team.people.map((p) => [p.id, p]));
  const idAv = Object.fromEntries(team.people.map((p) => [p.name, p.id]));
  const FILES = rad(t.vss, 'FILES'), SONGS = rad(t.vss, 'SONGS'), DEDI = rad(t.vss, 'DEDI');
  const plats = (x) => FILES.indexOf(String(x.fil).replace(/^\/audio\//, ''));
  k.arEnLista = Array.isArray(mu) && mu.length >= 28;
  k.varjePostHel = mu.every((x) => x.person && x.titel && /^\/audio\/[a-z0-9-]+-v\d+\.mp3$/.test(x.fil) && Number.isInteger(x.bpm) && x.bpm >= 50 && x.bpm <= 100
    && /^\d:\d\d$/.test(x.langd) && x.version && !Number.isNaN(Date.parse(x.utgivning)));
  k.personenFinns = mu.every((x) => !!person[x.person]);
  k.enFilEnGang = new Set(mu.map((x) => x.fil)).size === mu.length;
  k.ljudfilenFinns = mu.every((x) => fs.existsSync('public' + x.fil) || index.has('public' + x.fil));
  // samma uppgifter som på skivan, så att de två sajterna inte säger olika saker om samma låt
  k.sammaSomPaSkivan = mu.every((x) => { const i = plats(x); return i >= 0 && x.titel === SONGS[i][0] && x.langd === SONGS[i][2] && x.version === SONGS[i][3] && (i < GAMLA || x.bpm === SONGS[i][1]); });
  // sången ligger under den person den är tillägnad
  k.rattPerson = mu.every((x) => { const i = plats(x); return i >= 0 && idAv[DEDI[i][0]] === x.person; });
  k.varjePersonsangFinns = FILES.every((f, i) => !idAv[DEDI[i][0]] || mu.some((x) => x.fil === '/audio/' + f));
  // musik.js visar en sång först när utgivningstiden har passerat, och spellistan följer filens ordning
  k.utgivnaIOrdning = mu.every((x, i) => i === 0 || Date.parse(x.utgivning) >= Date.parse(mu[i - 1].utgivning));
  return k;
}

const t = { musik: las('public/data/musik.json'), sida: las('public/index.html'), vss: las('public/vreta-sound-system/index.html') };
const krav = kontroller(t);

// Testet ska fånga felen det är till för: varje ändring nedan ska göra minst en kontroll röd.
// Varje felväg byggs först när den prövas: är listan för kort för att bygga den är felet redan fångat av kontrollerna ovan.
const bytMusik = (f) => () => ({ ...t, musik: JSON.stringify(f(JSON.parse(t.musik))) });
const mutationer = [
  bytMusik((x) => x.slice(0, -1)),                                                  // en person har tappat sin sång
  bytMusik((x) => { x[20].person = x[21].person; return x; }),                      // sången ligger under fel person
  bytMusik((x) => { x[16].person = 'finns-inte'; return x; }),                      // personen finns inte på sajten
  bytMusik((x) => { x[18].fil = '/audio/finns-inte-v1.mp3'; return x; }),           // ljudfilen finns inte
  bytMusik((x) => { x.push(x[3]); return x; }),                                     // samma sång två gånger
  bytMusik((x) => { x[25].bpm += 3; return x; }),                                   // ny sång med annat tempo än på skivan
  bytMusik((x) => { x[2].langd = '9:59'; return x; }),                              // annan längd än på skivan
  bytMusik((x) => { x[27].version = 'Remix '; return x; }),                         // annat versionsord än på skivan
  bytMusik((x) => { x[19].utgivning = 'snart'; return x; }),                        // utgivningstiden går inte att läsa
  bytMusik((x) => { x[15].utgivning = '2026-11-01T12:00:00+01:00'; return x; }),    // ny sång daterad före de gamla
];
krav.testetFangar = mutationer.every((m) => { try { return Object.values(kontroller(m())).some((v) => v === false); } catch (_) { return true; } });

const ok = Object.values(krav).every(Boolean);
console.log(JSON.stringify({ ...krav, ok }));
process.exit(ok ? 0 : 1);
