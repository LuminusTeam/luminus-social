# Tester för vretacollective.com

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
- Undantag: `vss-levande` – rörelselagret `vreta-sound-system/levande.js` och `levande.css` på Vreta Sound Systems svenska och engelska sida och övergången till mixerbordet: följer minska rörelse, ingen lagring, inga externa anrop, en ritslinga i taget, varje regel under `html.lv` så att sidan fungerar utan skriptet, menyraden sitter kvar och sidan ryms på 320 px (k-levande-bandet-20261202).
- Undantag: `vss-latar` – Vreta Sound Systems låtar, skivor och mixer på båda språken: varje låt har fil, takt, visdomsrad, tillägnan och text och ligger på precis en skiva, filnamnet är tillägnan, titel och version, engelskan har samma skivor och översatta texter utan svenska rubriker eller rader kvar, skivsektionen ligger ovanför banden och menyerna följer sidans ordning, nästa låt följer skivornas ordning, och mixern har samma låtar med uppmätt takt som ryms i låtens längd. Testet ser inte om längden stämmer med ljudfilen eller om en engelsk rad hör till rätt svensk rad. Ljudfilerna räknas som funna om de ligger på disk eller i gits index, så testet går också i en gles utcheckning (k-vss-nya-latar-20261207).
- `flodesflikar` – flikarna Flöde, Reportage och Inspiration i den ordningen med antal och 48 px mål, förslagen från inspirationen överst i flödet och Vreta-märket på inlägg med fältet `vreta` (Mattias 2026-12-04).
- `symboler` – sidan Symbolerna: sigill per medarbetare, emblem per team med en punkt per medarbetare, gemensam symbol med sju team, skivornas färger, data i synk med TEAM, rad i sidkartan (Mattias 2026-12-04).
