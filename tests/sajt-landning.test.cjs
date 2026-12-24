// Landningssidor på vretacollective.com: en sida per medlem och team, på svenska och engelska
// (Mattias 2026-12-23: "Uppdatera nu Vreta Collective så varje medlems sida blir optimal för seo. Vidare, skapa
// relevanta landningssidor på Vreta Collective - teamen etc"). Sidorna byggs av tools/sajt-sidor/bygg.py.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROT = path.join(__dirname, '..');
const PUB = path.join(ROT, 'public');
const SITE = 'https://vretacollective.com';
const las = (f) => { try { return fs.readFileSync(path.join(PUB, f), 'utf8'); } catch (e) { return null; } };
const team = JSON.parse(las('index.html').match(/^const TEAM = (\{.*\});\s*$/m)[1]);

const meta = (h, a, n) => { const m = h.match(new RegExp(`<meta ${a}="${n}" content="([^"]*)"`)); return m ? m[1] : null; };
const fil = (vag) => (vag.replace(/^\//, '') + '/index.html');

function kontrollera(sida, vag, sp, typ, p) {
  const fel = [];
  const url = SITE + (sp === 'en' ? '/en' : '') + vag;
  if (!sida) return ['saknas'];
  if (!sida.includes(`<html lang="${sp}">`)) fel.push('fel språk');
  if (!sida.includes(`<link rel="canonical" href="${url}">`)) fel.push('canonical');
  if (!sida.includes(`hreflang="sv" href="${SITE}${vag}"`) || !sida.includes(`hreflang="en" href="${SITE}/en${vag}"`)) fel.push('hreflang');
  if ((sida.match(/<h1[ >]/g) || []).length !== 1) fel.push('inte exakt en h1');
  const t = (sida.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
  if (t.length < 10 || t.length > 90) fel.push('titelns längd ' + t.length);
  const b = meta(sida, 'name', 'description') || '';
  if (b.length < 50 || b.length > 320) fel.push('beskrivningens längd ' + b.length);
  if (/\b(team (etern|källan|myceliet|blomman|lunden|barken|pollen|myllan|frukten)|luminusprofilen|vreta regenerative|ek &amp; lin|ai-system)/.test(b)) fel.push('egennamn med gemener i beskrivningen');
  const bild = meta(sida, 'property', 'og:image') || '';
  if (!bild.startsWith(SITE + (sp === 'en' ? '/img/dela/en/' : '/img/dela/'))) fel.push('delningsbild på fel språk: ' + bild);
  else if (sp === 'sv' && bild.startsWith(SITE + '/img/dela/en/')) fel.push('svensk sida med engelsk delningsbild');
  else if (!fs.existsSync(path.join(PUB, bild.replace(SITE + '/', '')))) fel.push('delningsbilden finns inte: ' + bild);
  if (meta(sida, 'property', 'og:locale') !== (sp === 'en' ? 'en_GB' : 'sv_SE')) fel.push('og:locale');
  if (meta(sida, 'property', 'og:url') !== url) fel.push('og:url');
  if (!sida.includes('Direction, Ideas, text and design by MS, editing and generation by AI')) fel.push('AI-raden saknas');
  if (/\btyp(er|par)?\b/i.test(sida.replace(/<script[\s\S]*?<\/script>/g, '')) && sp === 'sv') fel.push('ordet typ om karaktärer');
  if (/Kejsaren|Kejsarinnan|Prinsessan|Vetenskapsmannen|Narren|Generalen|The Emperor|The Empress|The Princess|The Scientist|The Jester's|The General\b/.test(sida)) fel.push('gammalt karaktärsnamn');
  const ld = sida.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  let graf = [];
  try { graf = JSON.parse(ld[1])['@graph']; } catch (e) { fel.push('JSON-LD går inte att läsa'); }
  for (const img of sida.matchAll(/<img [^>]*>/g)) {
    const alt = (img[0].match(/alt="([^"]*)"/) || [])[1];
    if (alt === undefined) fel.push('bild utan alt');
    const src = (img[0].match(/src="([^"]*)"/) || [])[1] || '';
    if (src.startsWith('/') && !fs.existsSync(path.join(PUB, src))) fel.push('bilden finns inte: ' + src);
  }
  for (const a of sida.matchAll(/<a [^>]*href="(\/[^"#]*)[^"]*"/g)) {
    const h = a[1].replace(/\/$/, '');
    if (!h) continue;
    const kandidater = [h.slice(1) + '/index.html', h.slice(1) + '.html', h.slice(1)];
    if (h === '/en') continue;   // byggs av Vercel (tools/seo/engelsk-start.mjs)
    if (!kandidater.some((k) => fs.existsSync(path.join(PUB, k)))) fel.push('trasig intern länk: ' + a[1]);
  }
  if (typ === 'medlem') {
    const verklig = p.id === 'mattias-seger';
    const person = graf.find((x) => x['@type'] === 'Person');
    if (!person || person.name !== p.name) fel.push('Person saknas i JSON-LD');
    if (verklig) {
      if (/AI-skapad karaktär|AI-created character|AI-skapat porträtt|AI-created portrait/.test(((sida.split('<main')[1] || '').split('<section')[0].replace(/<p class="verklig">[^<]*<\/p>/, '')))) fel.push('Mattias märks som AI');
      if (person && person.additionalType) fel.push('Mattias märks som fiktiv');
      if (/Nacka|Bor i|Lives in/.test(sida.split('<main')[1] || '')) fel.push('Mattias plats visas');
    } else if (!p.special) {
      if (!sida.includes(sp === 'en' ? 'AI-created character' : 'AI-skapad karaktär')) fel.push('AI-märkning saknas');
      if (!person || !person.additionalType) fel.push('karaktären märks inte som fiktiv i JSON-LD');
    }
    if (p.photo && !sida.includes(`alt="${p.name}, ${verklig ? (sp === 'en' ? 'photo' : 'foto') : (sp === 'en' ? 'AI-created portrait' : 'AI-skapat porträtt')}"`)) fel.push('porträttets alt-text');
    for (const n of p.teams) {
      const tid = team.teams.find((x) => x.name === n).id;
      if (!sida.includes(`href="${sp === 'en' ? '/en' : ''}/team/${tid}"`)) fel.push('länk till teamet saknas');
    }
  }
  if (sp === 'en') {
    // Svenska titlar på böcker och filmer får stå kvar när de följs av en engelsk översättning inom parentes.
    const text = (sida.split('<main')[1] || '').split('</main>')[0].replace(/<[^>]+>/g, ' ').replace(/[^.,;:>]*\([^)]*\)/g, ' ');
    const sv = text.match(/\b(och|på|med|för|som|inte|gärna|hon|han|när|ser|hur|blir|till|av|är)\b/g) || [];
    if (sv.length) fel.push(`svensk text på engelska sidan (${sv.slice(0, 5).join(', ')})`);
  }
  return fel;
}

const sidor = [['/team', 'hub'], ['/medlem', 'hub']]
  .concat(team.teams.map((t) => ['/team/' + t.id, 'team', t]))
  .concat(team.people.map((p) => ['/medlem/' + p.id, 'medlem', p]));
let ok = true;
const rapport = [];
for (const [vag, typ, x] of sidor) {
  for (const sp of ['sv', 'en']) {
    const f = kontrollera(las((sp === 'en' ? 'en' : '') + (sp === 'en' ? vag : vag.slice(1)) + '/index.html'.replace(/^/, '')), vag, sp, typ, x);
    if (f.length) { ok = false; rapport.push(`${sp} ${vag}: ${f.join(', ')}`); }
  }
}
console.log(ok ? `OK  ${sidor.length * 2} landningssidor` : 'FEL ' + rapport.slice(0, 20).join('\n    ') + (rapport.length > 20 ? `\n    … och ${rapport.length - 20} till` : ''));

// Förteckningen och sajtkartan
const forteckning = JSON.parse(las('sidor.json')).sidor;
if (forteckning.length !== sidor.length) { ok = false; console.log('FEL sidor.json har ' + forteckning.length + ' sidor'); }
const karta = las('sitemap.xml');
const saknas = forteckning.filter((v) => !karta.includes(`<loc>${SITE}${v}</loc>`) || !karta.includes(`<loc>${SITE}/en${v}</loc>`));
if (saknas.length) { ok = false; console.log('FEL saknas i sitemap.xml: ' + saknas.slice(0, 5).join(', ')); }
else console.log('OK  alla landningssidor finns i sitemap.xml');

// Appen länkar till sidorna
const app = las('index.html');
if (!app.includes('/medlem/${esc(p.id)}">Profilens egen sida') || !app.includes('/team/${esc(t.id)}">Teamets egen sida')) { ok = false; console.log('FEL appen länkar inte till landningssidorna'); }
else console.log('OK  appen länkar till landningssidorna');

// Sidorna är aktuella mot TEAM
const k = spawnSync('python3', ['tools/sajt-sidor/bygg.py', '--kontroll'], { cwd: ROT, encoding: 'utf8' });
if (k.status !== 0) { ok = false; console.log('FEL ' + (k.stdout || k.stderr).trim()); } else console.log('OK  ' + k.stdout.trim());

// Mutationer: varje fel ska fångas.
const p0 = team.people.find((p) => p.id === 'grace-otieno');
const m0 = team.people.find((p) => p.id === 'mattias-seger');
const g = las('medlem/grace-otieno/index.html'), ge = las('en/medlem/grace-otieno/index.html'), ms = las('medlem/mattias-seger/index.html');
const mut = [
  ['ingen canonical', () => kontrollera(g.replace(/<link rel="canonical"[^>]*>/, ''), '/medlem/grace-otieno', 'sv', 'medlem', p0)],
  ['två h1', () => kontrollera(g.replace('</main>', '<h1>x</h1></main>'), '/medlem/grace-otieno', 'sv', 'medlem', p0)],
  ['svensk bild på engelsk sida', () => kontrollera(ge.replace('/img/dela/en/medlem/', '/img/dela/medlem/'), '/medlem/grace-otieno', 'en', 'medlem', p0)],
  ['ingen AI-märkning', () => kontrollera(g.split('AI-skapad karaktär').join('karaktär'), '/medlem/grace-otieno', 'sv', 'medlem', p0)],
  ['Mattias märkt som AI', () => kontrollera(ms.replace('</h1>', '</h1><p>AI-skapad karaktär</p>'), '/medlem/mattias-seger', 'sv', 'medlem', m0)],
  ['svensk text på engelska', () => kontrollera(ge.replace('</main>', '<p>Hon spelar gärna och sjunger när hon kan, med och för alla.</p></main>'), '/medlem/grace-otieno', 'en', 'medlem', p0)],
  ['en halvöversatt mening', () => kontrollera(ge.replace('</main>', '<p>Visiting historiska växthus och fotograferar ventilationsluckor.</p></main>'), '/medlem/grace-otieno', 'en', 'medlem', p0)],
  ['gemen i egennamn', () => kontrollera(g.replace(/(<meta name="description" content="[^"]*?)Team Pollen/, '$1team pollen'), '/medlem/grace-otieno', 'sv', 'medlem', p0)],
  ['trasig länk', () => kontrollera(g.replace('</main>', '<a href="/medlem/finns-inte">x</a></main>'), '/medlem/grace-otieno', 'sv', 'medlem', p0)],
  ['gammalt namn', () => kontrollera(g.replace('</main>', '<p>Narren</p></main>'), '/medlem/grace-otieno', 'sv', 'medlem', p0)],
  ['trasig JSON-LD', () => kontrollera(g.replace('"@graph":', '"@graph":,'), '/medlem/grace-otieno', 'sv', 'medlem', p0)],
];
const missade = mut.filter(([, f]) => f().length === 0).map(([n]) => n);
if (missade.length) { ok = false; console.log('FEL mutationer fångades inte: ' + missade.join(', ')); } else console.log('OK  alla mutationer fångas');
process.exit(ok ? 0 : 1);
