// Kontrollerar nyhetsbrevsformuläret (SM-12, k-045): sidorna och funktionen /api/prenumerera med låtsad MailerLite.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
const utanSeo = require('./seo-block.cjs');
const path = require('path');
const { pathToFileURL } = require('url');
const sida = utanSeo(fs.readFileSync('public/nyhetsbrev.html', 'utf8'));
const utanKommentarer = sida.replace(/<!--[\s\S]*?-->/g, '');
const alla = ['nyhetsbrev.html', 'nyhetsbrev-tack.html', 'nyhetsbrev-fel.html'].map((f) => utanSeo(fs.readFileSync('public/' + f, 'utf8')));
(async () => {
  const { default: handler } = await import(pathToFileURL(path.resolve('api/prenumerera.js')).href);
  let anrop = [];
  let svarOk = true;
  global.fetch = async (url, o) => { anrop.push({ url, o }); return { ok: svarOk, status: svarOk ? 201 : 500 }; };
  const tyst = console.error; console.error = () => {};
  const kor = async (body, { method = 'POST', ip = '10.0.0.1' } = {}) => {
    const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, end() { return this; } };
    await handler({ method, body, headers: { 'x-forwarded-for': ip } }, res);
    return { kod: res.statusCode, till: res.headers.Location };
  };
  const giltig = { epost: ' Test@Example.org ', samtycke: 'ja', webbplats: '' };
  delete process.env.MAILERLITE_API_KEY; delete process.env.MAILERLITE_GROUP_ID;
  const utanNyckel = await kor(giltig);
  const anropUtanNyckel = anrop.length;
  process.env.MAILERLITE_API_KEY = 'testnyckel'; process.env.MAILERLITE_GROUP_ID = '123';
  const get = await kor(giltig, { method: 'GET' });
  const utanSamtycke = await kor({ epost: 'a@example.org' });
  const felAdress = await kor({ epost: 'inte-en-adress', samtycke: 'ja' });
  const robot = await kor({ ...giltig, webbplats: 'http://spam' });
  const anropForeGiltig = anrop.length;
  const bra = await kor(giltig);
  const skickat = anrop[anrop.length - 1] || { o: { headers: {}, body: '{}' } };
  const kropp = JSON.parse(skickat.o.body);
  svarOk = false;
  const uppstromsfel = await kor(giltig, { ip: '10.0.0.2' });
  svarOk = true;
  let sista;
  for (let i = 0; i < 6; i++) sista = await kor(giltig, { ip: '10.0.0.3' });
  console.error = tyst;
  const krav = {
    formularPostarTillFunktionen: /<form method="post" action="\/api\/prenumerera">/.test(sida),
    epostfaltMedEtikett: /<label for="epost">E-postadress<\/label>/.test(sida) && /id="epost" name="epost" type="email"[^>]*required/.test(sida),
    samtyckeKravsOchArInteForkryssat: /id="samtycke" name="samtycke" type="checkbox" value="ja" required>/.test(sida) && !/checked/.test(utanKommentarer),
    sagerDubbelBekraftelse: sida.includes('Prenumerationen börjar när du har klickat på länken.'),
    namnerMailerLiteOchAvslut: sida.includes('MailerLite') && sida.includes('avsluta när du vill'),
    ingetSkriptPaSidorna: alla.every((h) => !/<script/i.test(h)),
    ingaExternaResurser: alla.every((h) => !/(src|href|action)="https?:\/\//.test(h) && !/@import|url\(/.test(h)),
    aiMarkning: alla.every((h) => (h.match(/Direction, Ideas, text and design by MS, editing and generation by AI/g) || []).length >= 2 && h.includes('class="etikett">AI-skapat<')),
    renaLankar: alla.every((h) => !/href="\/[^"]*\.html"/.test(h.replace(/<!--[\s\S]*?-->/g, ''))),
    avstangtUtanNyckel: utanNyckel.kod === 303 && utanNyckel.till === '/nyhetsbrev-fel' && anropUtanNyckel === 0,
    baraPost: get.kod === 405,
    kraverSamtycke: utanSamtycke.till === '/nyhetsbrev-fel',
    avvisarFelAdress: felAdress.till === '/nyhetsbrev-fel',
    robotfallaSkickarInget: robot.till === '/nyhetsbrev-tack' && anropForeGiltig === 0,
    giltigGarTillTack: bra.kod === 303 && bra.till === '/nyhetsbrev-tack',
    skickarBaraAdressOchGrupp: JSON.stringify(Object.keys(kropp).sort()) === '["email","groups"]' && kropp.email === 'test@example.org' && kropp.groups[0] === '123',
    ingenStatusSaKontotStyrDubbelOptIn: !('status' in kropp) && !('double_optin' in kropp),
    rattAdressOchNyckelIHuvud: skickat.url === 'https://connect.mailerlite.com/api/subscribers' && skickat.o.headers.authorization === 'Bearer testnyckel',
    uppstromsfelGerFelsida: uppstromsfel.till === '/nyhetsbrev-fel',
    spärrEfterFemPerTimme: sista.till === '/nyhetsbrev-fel',
    nyckelnStarInteIKoden: !/Bearer [A-Za-z0-9_\-.]{20,}/.test(fs.readFileSync('api/prenumerera.js', 'utf8')),
  };
  const ok = Object.values(krav).every(Boolean);
  console.log(JSON.stringify({ ...krav, ok }));
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.log(JSON.stringify({ ok: false, fel: String(e) })); process.exit(1); });
