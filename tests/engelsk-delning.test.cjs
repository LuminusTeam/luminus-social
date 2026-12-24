// Engelska startsidan delas med engelsk text på sociala medier (Mattias 2026-12-23:
// "Korrigera så engelsk text visas på sociala medier").
// Delningstjänsterna kör inte JavaScript. Därför byggs public/en/index.html vid Vercel-bygget av
// tools/seo/engelsk-start.mjs med huvudet i tools/seo/start-en.html. Testet kontrollerar bygget och resultatet.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI
const fs = require('fs');
const path = require('path');
const ROT = path.join(__dirname, '..');
const las = (f) => fs.readFileSync(path.join(ROT, f), 'utf8');

function meta(html, attr, namn) {
  const m = html.match(new RegExp(`<meta ${attr}="${namn}" content="([^"]*)"`));
  return m ? m[1] : null;
}

function kontroller(sv, mall, vercel, bygg) {
  const fel = [];
  let en = '';
  try { en = bygg(sv, mall); } catch (e) { fel.push('bygget: ' + e.message); return fel; }
  const head = en.slice(0, en.indexOf('<!-- seo:end -->'));
  const titel = (en.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
  if (!/the collective at Vreta/.test(titel)) fel.push('titeln är inte engelsk: ' + titel);
  const ogt = meta(head, 'property', 'og:title') || '';
  const ogd = meta(head, 'property', 'og:description') || '';
  const besk = meta(head, 'name', 'description') || '';
  for (const [n, v] of [['og:title', ogt], ['og:description', ogd], ['description', besk]]) {
    if (!v) fel.push(n + ' saknas');
    else if (/[åäö]|kollektiv(et)? av|karaktärer/i.test(v.replace(/Vreta|Uppland/g, ''))) fel.push(n + ' är svensk: ' + v);
  }
  if (meta(head, 'property', 'og:locale') !== 'en_GB') fel.push('og:locale är inte en_GB');
  if (meta(head, 'property', 'og:url') !== 'https://vretacollective.com/en') fel.push('og:url pekar inte på /en');
  if (!head.includes('<link rel="canonical" href="https://vretacollective.com/en">')) fel.push('canonical pekar inte på /en');
  const bild = meta(head, 'property', 'og:image') || '';
  if (bild !== 'https://vretacollective.com/img/dela/en/vretacollective.jpg') fel.push('og:image är inte den engelska bilden: ' + bild);
  else if (!fs.existsSync(path.join(ROT, 'public', bild.replace('https://vretacollective.com/', '')))) fel.push('engelska delningsbilden saknas');
  if (!/^AI-created image/.test(meta(head, 'property', 'og:image:alt') || '')) fel.push('og:image:alt saknar AI-märkning på engelska');
  if ((en.match(/<!-- seo:start -->/g) || []).length !== 1) fel.push('fel antal seo-block');
  const ta = (s) => s.replace(/<!-- seo:start -->[\s\S]*?<!-- seo:end -->/, '').replace(/<title>[^<]*<\/title>/, '');
  if (ta(en) !== ta(sv)) fel.push('sidan i övrigt skiljer sig från den svenska startsidan');
  let v = {};
  try { v = JSON.parse(vercel); } catch (e) { fel.push('vercel.json går inte att läsa'); }
  if (v.buildCommand !== 'node tools/seo/engelsk-start.mjs') fel.push('Vercel bygger inte den engelska startsidan');
  if (v.outputDirectory !== 'public') fel.push('outputDirectory är inte public');
  return fel;
}

(async () => {
  const { engelskStart } = await import(path.join(ROT, 'tools/seo/engelsk-start.mjs'));
  const sv = las('public/index.html'), mall = las('tools/seo/start-en.html'), vercel = las('vercel.json');
  const fel = kontroller(sv, mall, vercel, engelskStart);
  let ok = fel.length === 0;
  console.log(ok ? 'OK  engelska startsidan har engelska delningstaggar' : 'FEL ' + fel.join('\n    '));
  if (!las('.gitignore').split('\n').includes('public/en/index.html')) { ok = false; console.log('FEL public/en/index.html checkas in i stället för att byggas'); }

  // Mutationer: varje fel ska fångas.
  const mut = [
    ['svensk og:title', mall.replace(/(og:title" content=")[^"]*/, '$1Vreta Collective – kollektivet på Vreta i Uppland')],
    ['svensk bild', mall.replace('/img/dela/en/vretacollective.jpg', '/img/dela/vretacollective.jpg')],
    ['sv-locale', mall.replace('en_GB', 'sv_SE')],
    ['canonical på /', mall.replace('<link rel="canonical" href="https://vretacollective.com/en">', '<link rel="canonical" href="https://vretacollective.com/">')],
    ['svensk alt', mall.replace(/(og:image:alt" content=")[^"]*/, '$1AI-skapad bild: karaktärerna')],
    ['ingen titel', mall.replace(/<title>[^<]*<\/title>/, '')],
  ];
  for (const [namn, m] of mut) {
    if (kontroller(sv, m, vercel, engelskStart).length === 0) { ok = false; console.log('FEL mutationen fångades inte: ' + namn); }
  }
  if (kontroller(sv, mall, vercel.replace('"node tools/seo/engelsk-start.mjs"', '""'), engelskStart).length === 0) { ok = false; console.log('FEL mutationen fångades inte: inget bygge'); }
  const trasig = (s, m) => engelskStart(s, m).replace('<div', '<div data-x="1"');
  if (kontroller(sv, mall, vercel, trasig).length === 0) { ok = false; console.log('FEL mutationen fångades inte: sidan skiljer sig'); }
  console.log(ok ? 'OK  alla mutationer fångas' : '');
  process.exit(ok ? 0 : 1);
})();
