# Tester för luminusloom.net

AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.

- Varje sida har ett eget test `tests/<sida>.test.cjs` som skriver en rad JSON med kontrollerna och `"ok"`, och avslutar med kod 0 eller 1.
- Kör alla på en gång: `node tests/kor-alla.cjs` (F37). Lägg till `--json` för maskinläsbar utdata.
- Testerna läser bara filer i `public/`. De rör inga hemligheter, nycklar eller inställningar och behöver inget nätverk.
- Undantag: `barken-migration` läser `supabase/*.sql` – varje fil i supabase/ börjar med Barkens rad och körraden (F57).
- Undantag: `404` – svensk 404-sida utan skript, inte i sidkartan (F66).
- Undantag: `utskrift` – samma utskriftsblock på alla fristående sidor utom index, 404 och nyhetsbrev (F60).
- Undantag: `sidfot-datum` – datumraden "Senast ändrad" och `lang="en"` på AI-märkningen i sidfoten på de åtta fristående sidorna; `nytt` saknar statisk engelsk rad och undantas från lang-kravet; `grenar` får inga årtal (`grenar.test.cjs`) och har ingen datumrad (F85, F88).
- Undantag: `nytt-forklaring` – förklaringen av "Förhandsgranskning" ovanför listan på `/nytt`, med samma ord som skriptets `STATUS` (F81).
- Undantag: `levande` – rörelselagret `js/levande.js` och `css/levande.css` på startsidan och adventskalendern: följer minska rörelse, inga kakor, ingen lagring, inga externa anrop, pausar i dold flik, dolt i utskrift (k-levande-loom-20261202).
