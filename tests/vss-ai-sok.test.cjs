// AI-sök för vretasound.com (Mattias 2026-12-24: "Optimera hela vretasound.com för ai-sök med chatgpt, cloud ... och metas
// assistent"). AI-tjänsternas robotar kör oftast inte skript, så det de ska läsa måste finnas som vanlig text:
// robots.txt släpper in dem vid namn, llms.txt och llms-full.txt beskriver katalogen, och huvudsidorna har frågor och
// svar och länkar till alla skivor och band som vanlig HTML (tools/vss-sidor/ai_sok.py).
// Inget nätverk, inga beroenden. Körs även av tests/kor-alla.cjs.
// Direction, Ideas, text and design by MS, editing and generation by AI
const fs = require('fs');
const VSS = 'public/vreta-sound-system';
const AI = 'Direction, Ideas, text and design by MS, editing and generation by AI';
const las = (f) => fs.readFileSync(f, 'utf8');
const SOK = ['OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'meta-webindexer', 'meta-externalfetcher', 'bingbot'];

function kontroll(f) {
  const r = {};
  const sidor = f.sidor.sidor;
  // robots.txt: sökrobotarna för AI står vid namn i en grupp som släpper in dem, med samma förbud som alla andra
  const grupp = (f.robots.split(/\n\s*\n/).find((g) => /User-agent: OAI-SearchBot/.test(g)) || '');
  r.robotarnaSlappsIn = SOK.every((n) => grupp.includes('User-agent: ' + n + '\n')) && /^Allow: \/$/m.test(grupp)
    && /^Disallow: \/seed\/$/m.test(grupp) && /^Disallow: \/api\/$/m.test(grupp) && !/^Disallow: \/\s*$/m.test(f.robots);
  r.robotsPekarPaLlms = f.robots.includes('https://vretasound.com/llms.txt');
  // llms.txt: börjar med namnet och en sammanfattning, länkar till varje band och skiva, och är AI-märkt
  const band = sidor.filter((s) => /^\/band\//.test(s)), skivor = sidor.filter((s) => /^\/skiva\//.test(s)), mus = sidor.filter((s) => /^\/musiker\//.test(s));
  r.llmsBorjarRatt = /^# Vreta Sound System\n\n> \S/.test(f.llms) && /^# Vreta Sound System\n\n> \S/.test(f.full);
  r.llmsLankarAllt = band.length >= 4 && skivor.length >= 15 && [...band, ...skivor].every((s) => f.llms.includes('(https://vretasound.com/en' + s + ')'));
  r.fullHarMusikerOchSanger = mus.length >= 23 && mus.every((s) => f.full.includes('(https://vretasound.com/en' + s + ')')) && (f.full.match(/ BPM\./g) || []).length >= 90;
  r.llmsAiMarkt = f.llms.includes(AI) && f.full.includes(AI) && /AI-created/.test(f.llms);
  // inga sångtexter i klartextfilerna, och bara riktiga adresser
  r.ingaTrasigaLankar = [f.llms, f.full].every((t) => (t.match(/\]\((https:\/\/vretasound\.com[^)]*)\)/g) || []).every((l) => {
    const v = l.slice(2, -1).replace('https://vretasound.com', '').replace(/^\/en(?=\/|$)/, '') || '/';
    return v === '/' || v === '/mixer' || v === '/sitemap-vretasound.xml' || sidor.includes(v);
  }));
  // huvudsidorna: blocket finns en gång, som vanlig HTML före </main>, med frågor och svar och länkar till alla skivor och band
  for (const [sp, html] of [['sv', f.sv], ['en', f.en]]) {
    const m = html.match(/<!-- katalog:start -->([\s\S]*?)<!-- katalog:end -->/);
    const b = m ? m[1] : '', pre = 'https://vretasound.com' + (sp === 'en' ? '/en' : '');
    r['blocket_' + sp] = !!m && html.split('<!-- katalog:start -->').length === 2 && html.indexOf('<!-- katalog:end -->') < html.indexOf('</main>')
      && (b.match(/<dt>/g) || []).length === 5 && [...band, ...skivor].every((s) => b.includes('<a href="' + pre + s + '">'));
    let ld = null; try { ld = JSON.parse((b.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/) || [])[1].replace(/<\\\//g, '</')); } catch (e) {}
    const dd = [...b.matchAll(/<dt>([\s\S]*?)<\/dt><dd>([\s\S]*?)<\/dd>/g)].map((x) => [x[1], x[2]]);
    const av = (t) => t.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
    // den strukturerade datan säger samma sak som det som syns
    r['fragorSomSyns_' + sp] = !!ld && ld['@type'] === 'FAQPage' && ld.mainEntity.length === 5
      && ld.mainEntity.every((q, i) => dd[i] && q.name === av(dd[i][0]) && q.acceptedAnswer.text === av(dd[i][1]));
    r['aiSagsRakt_' + sp] = b.includes(AI);
  }
  // Mattias Seger märks aldrig som AI: ingen fil säger att allt är AI-skapat, och båda säger att han är en verklig person
  r.mattiasInteAi = [f.llms, f.full].every((t) => !/Everything[^\n]*AI-created/i.test(t) && /Mattias Seger[^\n]*is a real person/.test(t)
    && !t.split('\n').some((l) => /Mattias Seger/.test(l) && /AI-created/.test(l) && !/is a real person/.test(l)));
  // inga sångtexter: ingen av sångernas rader (wis i sidans data) står i klartextfilerna
  const wis = [...new Set(JSON.parse(f.en.match(/^const WIS = (.*);$/m)[1]).concat(JSON.parse(f.sv.match(/^const WIS = (.*);$/m)[1])).filter((x) => x && x.length > 12))];
  r.ingaSangtexter = wis.length > 50 && ![f.llms, f.full].some((t) => wis.some((w) => t.includes(w)));
  // Virelai står inte som upphov någonstans i det nya (regeln vss-upphov-v1)
  r.virelaiInteUpphov = ![f.llms, f.full].some((t) => /(Lyrics|Music|Text|Musik): [^\n]*Virelai/.test(t));
  return r;
}

const f = { robots: las('public/robots.txt'), llms: las(VSS + '/llms.txt'), full: las(VSS + '/llms-full.txt'), sv: las(VSS + '/index.html'), en: las(VSS + '/en/index.html'),
  sidor: JSON.parse(las(VSS + '/sidor.json')) };
const ut = kontroll(f);
const fel = [
  { ...f, robots: f.robots.replace('User-agent: Claude-SearchBot\n', '') },
  { ...f, robots: f.robots.replace('Allow: /\n', 'Disallow: /\n') },
  { ...f, robots: f.robots.replace(/(User-agent: CCBot\nAllow: \/\n)Disallow: \/seed\/\n/, '$1') },
  { ...f, llms: f.llms.replace('(https://vretasound.com/en/skiva/etern)', '(https://vretasound.com/en/skiva/finns-inte)') },
  { ...f, llms: f.llms.split(AI).join('') },
  { ...f, full: f.full.replace(/\(https:\/\/vretasound\.com\/en\/musiker\/callum-reid\)/, '') },
  { ...f, full: f.full.replace(/- Lyrics: /, '- Lyrics: Virelai and ') },
  { ...f, llms: f.llms.replace('Vreta is a real place', 'Everything on the site is AI-created. Vreta is a real place') },
  { ...f, full: f.full.replace(' is a real person', '') },
  { ...f, full: f.full.replace(' BPM.\n', ' BPM. ' + JSON.parse(f.en.match(/^const WIS = (.*);$/m)[1]).find((x) => x && x.length > 12) + '\n') },
  { ...f, sv: f.sv.replace(/<!-- katalog:start -->[\s\S]*?<!-- katalog:end -->\n/, '') },
  { ...f, en: f.en.replace('<a href="https://vretasound.com/en/band/karavanen">', '<a href="#">') },
  { ...f, sv: f.sv.replace(/(<!-- katalog:start -->[\s\S]*?<dd>)/, '$1Något annat. ') },
  { ...f, en: f.en.replace(/(<!-- katalog:start -->[\s\S]*?)Direction, Ideas, text and design by MS, editing and generation by AI/, '$1') },
];
ut.testetFangar = fel.every((x) => !Object.values(kontroll(x)).every(Boolean));
ut.ok = Object.values(ut).every(Boolean);
console.log(JSON.stringify(ut));
process.exit(ut.ok ? 0 : 1);
