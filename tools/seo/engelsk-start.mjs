// Bygger public/en/index.html: startsidan med engelskt huvud (titel, beskrivning, Open Graph, delningsbild).
// Mattias 2026-12-23: "Korrigera så engelsk text visas på sociala medier".
// Facebook, LinkedIn med flera läser bara HTML:en och kör inte js/sprak.js, så /en behöver engelska taggar i filen.
// Körs av Vercel vid varje bygge (buildCommand i vercel.json). Filen checkas inte in, så den följer alltid public/index.html.
// Huvudet skrivs av tools/seo/bygg_seo.py till tools/seo/start-en.html.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const START = '<!-- seo:start -->', SLUT = '<!-- seo:end -->';

export function engelskStart(sv, mall) {
  const titel = mall.match(/<title>[^<]*<\/title>/);
  const i = mall.indexOf(START), j = mall.indexOf(SLUT);
  const a = sv.indexOf(START), b = sv.indexOf(SLUT);
  if (!titel || i < 0 || j < i || a < 0 || b < a) throw new Error('engelsk-start: titel eller seo-block saknas');
  const ut = sv.slice(0, a) + mall.slice(i, j + SLUT.length) + sv.slice(b + SLUT.length);
  if (!/<title>[^<]*<\/title>/.test(ut)) throw new Error('engelsk-start: startsidan saknar <title>');
  return ut.replace(/<title>[^<]*<\/title>/, () => titel[0]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ut = process.argv[2] || join(ROT, 'public/en/index.html');
  const html = engelskStart(readFileSync(join(ROT, 'public/index.html'), 'utf8'),
                            readFileSync(join(ROT, 'tools/seo/start-en.html'), 'utf8'));
  mkdirSync(dirname(ut), { recursive: true });
  writeFileSync(ut, html);
  console.log('Engelska startsidan byggd:', ut);
}
