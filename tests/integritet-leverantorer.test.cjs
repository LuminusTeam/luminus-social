// k-265 Integritetspolicyn nämner alla leverantörer som behandlar personuppgifter, också MailerLite
// för nyhetsbrevet, och nyhetsbrevssidan länkar till policyn.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
'use strict';
const fs = require('node:fs');
const html = fs.readFileSync('public/index.html', 'utf8');
const brev = fs.readFileSync('public/nyhetsbrev.html', 'utf8');

function policy(src) {
  const a = src.indexOf('function viewPrivacy(');
  const b = src.indexOf('function viewTerms(');
  return a >= 0 && b > a ? src.slice(a, b) : '';
}
function kolla(src) {
  const p = policy(src);
  const lev = (p.match(/Vilka får del av uppgifterna\?<\/h2><p>([^]*?)<\/p>/) || [])[1] || '';
  return {
    policyFinns: p.length > 0,
    leverantorerMailerLite: /MailerLite \(utskick av nyhetsbrevet\)/.test(lev),
    allaLeverantorer: ['Supabase', 'Vercel', 'MailerLite', 'Anthropic'].every(n => lev.includes(n)),
    nyhetsbrevPunkt: /<li><b>E-postadress för nyhetsbrevet\.<\/b>[^<]*samtycke/.test(p),
    ingenMatning: /mäter inte vad enskilda läsare öppnar/.test(p),
  };
}
const krav = kolla(html);
krav.brevLankar = brev.includes('href="/#integritet"') && brev.includes('MailerLite');
const utan = kolla(html.replace(', MailerLite (utskick av nyhetsbrevet)', ''));
krav.testetFangar = utan.leverantorerMailerLite === false && utan.allaLeverantorer === false;
krav.ok = Object.values(krav).every(v => v === true);
console.log(JSON.stringify(krav));
process.exit(krav.ok ? 0 : 1);
