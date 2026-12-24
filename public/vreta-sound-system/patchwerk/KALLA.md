# Patchwerk på vretasound.com

Bildmotorn i den här mappen är **Patchwerk**, en modulär visuell synt för musik av **Anders Bjarby**.

- Källa: https://github.com/fltman/patchwerk
- Version: commit `4d6536f45fb3d262e62463c3f2c31d0114183853` (23 december 2026)
- Licens: MIT, se `LICENSE` i den här mappen. Upphovsrätten till Patchwerk är Anders Bjarbys.
- Inlagt: 24 december 2026, på uppdrag av Mattias Seger.

## Vad som ligger här

Hela `src/` ur Patchwerk, fil för fil och orört (utom `nodes/index.js`, se nedan), lagt direkt i den här mappen:
`main.js`, `style.css`, `presets.js`, `engine/`, `graph/`, `audio/`, `nodes/`, `ai/`, `ui/`, `dj/`, `midi/`, `dmx/`, `quest/`.

- **Redigeraren** ligger på vretasound.com/patchwerk. `index.html` här är Patchwerks egen `index.html` med tre ändringar:
  titel och beskrivning, sajtens adresser till `style.css` och `main.js`, och en rad som läser in `vss.js` före `main.js`.
- **Bilden till musiken** på huvudsidan och på skivornas och sångernas sidor använder bara motorn (`engine/`, `graph/graph.js`,
  `audio/`, `nodes/`) genom `bild-motor.js`.

Inte med: Patchwerks server (`server.mjs`, `server/`), verktyg och prov. Därför finns inte Soundwerk (Live), Syphon/Spout/NDI
och Quest på sajten; `vss.js` stänger de tre uttagen och `vss.css` gömmer knapparna. MIDI, DMX (Web Serial), inspelning,
ljudingång och helskärm går som vanligt, i webbläsare som har dem.

## AI-assistenten och Live DJ

I Patchwerk talar de med Patchwerks egen server, som frågar OpenRouter. Här svarar `api/chat.js` och `api/decide.js` på samma
adresser (`/api/chat`, `/api/decide`) och frågar Anthropic med sajtens befintliga nyckel `ANTHROPIC_API_KEY`. Klienten i `ai/`
och `dj/` är orörd. Assistenten får Patchwerks egen instruktion och katalog (`ai/catalog.js`), så den känner Elements och
Epic Waters. Bara sajtens ägare får använda dem: varje anrop måste bära koden som står i `PATCHWERK_KOD` hos Vercel. Utan kod eller
nyckel svarar funktionerna 503. Knapparna ✦ AI och ◉ DJ visas bara i en webbläsare där koden är sparad (♪ Vreta → Owner: unlock
AI), men det är servern som avgör.

Så slås det på, hos Vercel (Settings → Environment Variables), och sedan en ny deploy:

1. `PATCHWERK_KOD`: en slumpad kod på minst 24 tecken, till exempel ur en lösenordshanterare. Inte en mening eller ett ord:
   kodens slump är det som skyddar.
2. `PATCHWERK_ANTHROPIC_KEY` (rekommenderas): en egen Anthropic-nyckel i en arbetsyta med månadsgräns. Det är det enda riktiga
   kostnadstaket. Sätts den inte används sajtens `ANTHROPIC_API_KEY`, som också driver svaren på vretacollective.com.
3. Valfritt: `PATCHWERK_MODEL` (förvalt `claude-sonnet-5-6`) och `PATCHWERK_DJ_MODEL` (förvalt `claude-haiku-5-5`).

Spärrarna i funktionerna (fem felaktiga koder per nätadress och tio minuter, trettio frågor i minuten, tak för samtalets
storlek) ligger i minnet hos varje instans och är broms, inte tak. Inte provat: modellerna har aldrig anropats från sajten,
så svarstiden för Live DJ (svaret måste hinna inom en takt), tidsgränsen 120 s för assistenten och modellnamnen är oprövade.
Live DJ visar alltid kostnaden $0, eftersom Anthropic inte svarar med en kostnad.

## Tillägg till redigeraren

`vss.js` och `vss.css` (inte Anders Bjarbys): knappen ♪ Vreta med sajtens sånger, "Director's patch" som öppnar den patch
regissören (`bild-regi.js`) gör för sången, ägarens AI-kod, länken hem och raden om upphov.

## Tillägg som inte är Anders Bjarbys

Gjorda för Vreta Sound System den 24 december 2026 och skrivna efter Patchwerks `nodes/CONTRACT.md`:

- `nodes/elements.js` – **Elements**: Fire, Water, Earth, Air (eld, vatten, jord, luft), med reglage som hör till varje element.
- `nodes/epic-waters.js` – **Epic Waters**: elva havsscener (fiskstim, delfiner, val, brottsjöar, dykande fåglar, sälar,
  korallrev, maneter, djuphav med hajar, mantor, lagun med vattenfall). Djuren är silhuetter som ritas av koden.
- `nodes/index.js` – sex rader: de två filerna läses in, läggs i `imageNodes` och `allNodes`, och kategorin `element`
  ("Elements") finns i `CATEGORIES`.

Filerna går att lägga i ett vanligt Patchwerk (`src/nodes/`) med samma rader i `index.js`. Patchwerks eget shaderprov
(`test/compile.html`) godkänner då kategorin först när `'element'` står i listan `CATS` där.

## Så används motorn i bilden till musiken

`bild.js` (knapp och panel) hämtar `bild-motor.js` först när besökaren öppnar bilden. `bild-regi.js` gör patchen och
partituret för sången. Sidans vanliga spelare spelar ljudet; motorn läser bara var i sången den är.

## Uppdatera Patchwerk

Kopiera hela `src/` ur en nyare version hit, lägg tillbaka raderna i `nodes/index.js`, gör om `index.html` ur Patchwerks egen
(de tre ändringarna ovan), och kör `node tests/vss-bild.test.cjs` och `node tests/vss-patchwerk.test.cjs`. Det senare jämför inte
mot Patchwerk på nätet; jämför filerna mot källan för hand.

`KALLA.sha256` har kontrollsumman för varje fil som ska vara densamma som i Patchwerk (alla utom `nodes/index.js`). Provet
`tests/vss-patchwerk.test.cjs` larmar om någon av dem har ändrats här.

Direction, Ideas, text and design by MS, editing and generation by AI
