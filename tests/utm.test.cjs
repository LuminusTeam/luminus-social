// Kontrollerar UTM-standarden (SM-19, k-052) och att mätskriptet är Vercels eget, utan kakor och utan extern domän.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
const vm = require('vm');
const lada = { URL };
vm.runInNewContext(fs.readFileSync('public/js/utm.js', 'utf8'), lada);
const U = lada.LuminusUtm;
const html = fs.readFileSync('public/index.html', 'utf8');
const kastar = (f) => { try { f(); return false; } catch { return true; } };
const krav = {
  exempletUrDokumentet: U.lank('https://vretacollective.com/', { source: 'instagram', medium: 'social', campaign: 'vreta-kok-v47', content: '3f2a' })
    === 'https://vretacollective.com/?utm_source=instagram&utm_medium=social&utm_campaign=vreta-kok-v47&utm_content=3f2a',
  profilUtanContent: U.lank('https://vretacollective.com/', { source: 'instagram', medium: 'profil', campaign: 'luminus-loom' })
    === 'https://vretacollective.com/?utm_source=instagram&utm_medium=profil&utm_campaign=luminus-loom',
  profilMedContentAvvisas: kastar(() => U.lank('https://vretacollective.com/', { source: 'instagram', medium: 'profil', campaign: 'x', content: 'a1' })),
  socialUtanContentAvvisas: kastar(() => U.lank('https://vretacollective.com/', { source: 'instagram', medium: 'social', campaign: 'x' })),
  okandKanalAvvisas: kastar(() => U.lank('https://vretacollective.com/', { source: 'tiktok', medium: 'social', campaign: 'x', content: 'a1' })),
  versalerAvvisas: kastar(() => U.lank('https://vretacollective.com/', { source: 'instagram', medium: 'social', campaign: 'Vreta', content: 'a1' })),
  aaoAvvisas: kastar(() => U.lank('https://vretacollective.com/', { source: 'instagram', medium: 'social', campaign: 'vreta-kök', content: 'a1' })),
  rensar: U.rensa('Vreta kök v47') === 'vreta-kok-v47' && U.rensa('  Ek & Lin ') === 'ek-lin' && U.rensa('Årsringen') === 'arsringen',
  behallerSokvagOchErsatterGammalUtm: U.lank('https://vretacollective.com/besok-vreta?a=1&utm_source=x', { source: 'facebook', medium: 'social', campaign: 'luminus-loom', content: 'b2' })
    === 'https://vretacollective.com/besok-vreta?a=1&utm_source=facebook&utm_medium=social&utm_campaign=luminus-loom&utm_content=b2',
  matskriptEttOchEget: (html.match(/_vercel\/insights\/script\.js/g) || []).length === 1 && html.includes('<script defer src="/_vercel/insights/script.js"></script>'),
  ingenExternMatning: !/googletagmanager|google-analytics|plausible\.io|facebook\.net|hotjar/i.test(html),
  policynNamnerMatningen: html.includes('<b>Besöksstatistik.</b>') && html.includes('Vercel Web Analytics'),
  policynLovarFortfarandeIngaSparningskakor: html.includes('Vi använder inga reklam- eller spårningscookies.'),
};
const ok = Object.values(krav).every(Boolean);
console.log(JSON.stringify({ ...krav, ok }));
process.exit(ok ? 0 : 1);
