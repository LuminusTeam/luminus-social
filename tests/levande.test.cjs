// Levande sajt (k-levande-loom-20261202): rörelselagret på startsidan och adventskalendern.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
const js = fs.readFileSync('public/js/levande.js', 'utf8');
const css = fs.readFileSync('public/css/levande.css', 'utf8');
const index = fs.readFileSync('public/index.html', 'utf8');
const advent = fs.readFileSync('public/adventskalender.html', 'utf8');
function kontroll(js, css) {
  return {
    stillaRespekteras: js.includes("prefers-reduced-motion: reduce") && css.includes('@media (prefers-reduced-motion: reduce)'),
    ingenLagring: !/localStorage|sessionStorage|document\.cookie/.test(js),
    ingetExternt: !/https?:\/\//.test(js) && !/fetch\(|XMLHttpRequest|import\(/.test(js),
    pausarDold: js.includes('visibilitychange'),
    // Granskningen 2 dec: högst en ritslinga, även efter dold → synlig flik.
    enSlinga: /if \(!raf\b/.test(js) && /raf = requestAnimationFrame\(rita\)/.test(js) && !/\n\s*requestAnimationFrame\(rita\);/.test(js),
    // Med partikelyta ritas aldrig över hela sidan.
    ingenHelskarmMedYta: /if \(!ny\) \{ if \(c\.parentNode\) c\.parentNode\.removeChild\(c\)/.test(js),
    // Omrendering i samma vy visas direkt i stället för att glida in igen.
    omritningDirekt: /inglidning\(direkt\);/.test(js),
    utskriftDold: /@media print[^}]*lv-partiklar/.test(css),
    aiMarkt: js.includes('Direction, Ideas, text and design by MS, editing and generation by AI') && css.includes('Direction, Ideas, text and design by MS, editing and generation by AI'),
  };
}
const ut = kontroll(js, css);
ut.startsidan = index.includes('<script src="/js/levande.js" defer></script>') && index.includes('href="/css/levande.css"') && index.includes('bevaka: "#app"');
// Granskningen 2 dec: menyraden ska sitta kvar; ingen senare regel får sätta position på header.top.
ut.menyradenSitterKvar = !/[,{}\s]header\.top\s*[,{][^}]*position:\s*relative/.test(index.split('header.top{position:sticky')[1] || '');
ut.adventskalendern = advent.includes('<script src="/js/levande.js" defer></script>') && advent.includes('partikelyta: ".scen"');
const varianter = [
  [js.replace(/prefers-reduced-motion: reduce/g, 'x'), css],
  [js + '\nlocalStorage.x=1', css],
  [js + '\nfetch("https://x.example")', css],
  [js, css.replace(/@media print[^\n]*\n/, '')],
  [js.replace('if (!raf', 'if (true'), css],
  [js.replace('if (!ny) { if (c.parentNode) c.parentNode.removeChild(c)', 'if (!ny) { d.body.appendChild(c)'), css],
  [js.replace('inglidning(direkt);', 'inglidning();'), css],
];
const fangar = varianter.map(([j, c]) => !Object.values(kontroll(j, c)).every(Boolean));
ut.testetFangar = fangar.every(Boolean);
if (!ut.testetFangar) console.error("Variant som inte fångas:", fangar.indexOf(false));
ut.ok = Object.values(ut).every(Boolean);
console.log(JSON.stringify(ut));
process.exit(ut.ok ? 0 : 1);
