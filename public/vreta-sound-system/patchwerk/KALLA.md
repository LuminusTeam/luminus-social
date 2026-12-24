# Patchwerk på vretasound.com

Bildmotorn i den här mappen är **Patchwerk**, en modulär visuell synt för musik av **Anders Bjarby**.

- Källa: https://github.com/fltman/patchwerk
- Version: commit `4d6536f45fb3d262e62463c3f2c31d0114183853` (23 december 2026)
- Licens: MIT, se `LICENSE` i den här mappen. Upphovsrätten till Patchwerk är Anders Bjarbys.
- Inlagt: 24 december 2026, på uppdrag av Mattias Seger.

## Vad som ligger här

Bara det som körs i webbläsaren och behövs för att rita en patch till en sång:

| Mapp | Ur Patchwerk | Ändrat här |
|---|---|---|
| `engine/` | `src/engine/` | nej |
| `graph/graph.js` | `src/graph/graph.js` | nej |
| `audio/` | `analysis.js`, `features.js`, `fft.js`, `tempo.js`, `worker.js` ur `src/audio/` | nej |
| `nodes/` | `src/nodes/` | `index.js` (se nedan), plus två nya filer |

Inte med: redigeraren, AI-assistenten, Live DJ, MIDI, DMX, Syphon/Spout/NDI, Quest och servern. De behöver Patchwerks
egen server eller hör till redigeraren.

## Tillägg som inte är Anders Bjarbys

Gjorda för Vreta Sound System den 24 december 2026 och skrivna efter Patchwerks `nodes/CONTRACT.md`:

- `nodes/elements.js` – **Elements**: Fire, Water, Earth, Air (eld, vatten, jord, luft), med reglage som hör till varje element.
- `nodes/epic-waters.js` – **Epic Waters**: elva havsscener (fiskstim, delfiner, val, brottsjöar, dykande fåglar, sälar,
  korallrev, maneter, djuphav med hajar, mantor, lagun med vattenfall). Djuren är silhuetter som ritas av koden.
- `nodes/index.js` – fyra rader: de två filerna läses in, läggs i `imageNodes` och `allNodes`, och kategorin `element`
  ("Elements") finns i `CATEGORIES`.

Filerna går att lägga i ett vanligt Patchwerk (`src/nodes/`) med samma fyra rader i `index.js`. Patchwerks eget shaderprov
(`test/compile.html`) godkänner då kategorin först när `'element'` står i listan `CATS` där.

## Så används den på sajten

`bild.js` (knapp och panel) hämtar `bild-motor.js` först när besökaren öppnar bilden. `bild-regi.js` gör patchen och
partituret för sången. Sidans vanliga spelare spelar ljudet; motorn läser bara var i sången den är.

## Uppdatera Patchwerk

Kopiera mapparna ovan ur en nyare version, lägg tillbaka de fyra raderna i `nodes/index.js`, och kör `node tests/vss-bild.test.cjs`.

Direction, Ideas, text and design by MS, editing and generation by AI
