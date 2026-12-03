// F75 Tackrad på /marknad: tackraden finns direkt under rubriken, rubrik och länkar är oförändrade,
// inget nytt hämtas (inga bilder, skript, länkade filer, url( eller andra värdar), rutan har sin stilregel
// ovanför utskriftsblocket (F60), AI-märkningen står kvar och marknadstestet är fortfarande grönt.
// Självprov på trasiga varianter. AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const fil = path.join('public', 'marknad.html');
const TACK = '<p class="tack"><strong>Tack för att du kom förbi oss på adventsmarknaden den 26 november.</strong> Sidan finns kvar, så lappen fungerar även efter marknaden.</p>';
const RUBRIK = '<h1>Välkommen från adventsmarknaden</h1>';
const LANKAR = ['#innehall', '/', '/', '/vreta-sound-system', '/sa-marker-vi-ai', '/tillganglighet'];

function kontrollera(html) {
  const utan = html.replace(/<!--[\s\S]*?-->/g, '');
  const hrefs = [...utan.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
  const style = (utan.match(/<style>([\s\S]*?)<\/style>/) || [, ''])[1];
  const tackRegel = style.indexOf('.tack{');
  const utskrift = style.indexOf('/* F60 utskrift start');
  const rubrik = utan.indexOf(RUBRIK);
  const tack = utan.indexOf(TACK);
  return {
    tackradFinns: utan.split(TACK).length === 2,
    ordning: rubrik >= 0 && tack > rubrik && /^\s*$/.test(utan.slice(rubrik + RUBRIK.length, tack)),
    rubrikenKvar: utan.split(RUBRIK).length === 2 && utan.includes('<title>') && !/<h1>[^<]*Tack/.test(utan),
    sammaLankar: JSON.stringify(hrefs) === JSON.stringify(LANKAR),
    ingetNyttHamtas: !/<script|<img|<link|<iframe|<form/i.test(utan) && !/url\(/i.test(utan) && !/(src|href)="https?:/i.test(utan),
    tackStil: tackRegel >= 0 && (utskrift < 0 || tackRegel < utskrift) && /\.tack\{[^}]*border-left:4px solid var\(--fokus\)[^}]*background:var\(--etikett\)/.test(style),
    aiMarkt: html.includes('Direction, Ideas, text and design by MS, editing and generation by AI') && html.includes('AI-skapat') && html.includes('Tackrad efter marknaden (F75)'),
  };
}

const html = fs.readFileSync(fil, 'utf8');
const krav = kontrollera(html);

// Självprov: varje trasig variant ska ge minst ett rött krav.
const varianter = [
  html.replace(TACK, ''),
  html.replace(/\s*\.tack\{[^}]*\}/, ''),
  html.replace(TACK, TACK.replace('</p>', '<img src="https://exempel.se/a.png" alt=""></p>')),
  html.replace(RUBRIK + '\n  ' + TACK, TACK + '\n  ' + RUBRIK),
  html.replace('href="/vreta-sound-system"', 'href="/vreta-sound-system?utm_source=lapp"'),
];
krav.testetFangar = Object.values(krav).every(Boolean) &&
  varianter.every((v) => v !== html && !Object.values(kontrollera(v)).every(Boolean));

// Marknadstestet (F59) ska vara grönt med tackraden.
const m = spawnSync(process.execPath, [path.join('tests', 'marknad.test.cjs')], { encoding: 'utf8' });
krav.marknadGron = m.status === 0;

const ok = Object.values(krav).every(Boolean);
const roda = Object.keys(krav).filter((k) => !krav[k]);
if (!ok) console.error('Röda: ' + roda.join(', '));
console.log(JSON.stringify({ ...krav, ok }));
process.exit(ok ? 0 : 1);
