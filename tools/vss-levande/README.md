# Beteendeprov för Vreta Sound Systems rörelselager

AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.

`tests/vss-levande.test.cjs` läser bara filerna. Det här provet öppnar sajten i Chrome, WebKit eller Firefox och kontrollerar det som bara syns när den körs: att toppen vaknar utan att blinka till, att inget blir kvar osynligt efter skroll, att flikarna, fällningen av skivor och band, "Läs mer", skivorna, låttexterna och temabytet fungerar, att minskad rörelse ger dagens sida, att sidan ryms på 320 px och att sidan klarar sig utan skriptet.

## Kör

```
python3 tools/vss-levande/server.py public 8801 &
python3 tools/vss-levande/server.py public 8803 1200 &
python3 tools/vss-levande/prov.py http://127.0.0.1:8801 http://127.0.0.1:8803
```

- Kräver Python 3 med paketet `playwright` och en Chrome. Sätt `CHROME=/sökväg/till/chrome` om Playwrights egen saknas.
- Provet ingår inte i `node tests/kor-alla.cjs`, som ska gå utan beroenden och utan webbläsare.
- `VSS_MOTOR=webkit` kör provet i WebKit, Safaris motor, och `VSS_MOTOR=firefox` i Firefox. Hämta dem med `python3 -m playwright install webkit firefox`. Utan variabeln körs Chrome som förut.
- I WebKit och Firefox spärrar provet ljudet tills besökaren har tryckt, som i Safari på en iPhone, och alla väntetider sträcks 2,5 gånger eftersom provbyggena ritar långsamt (`VSS_LUGN` ändrar talet).
- Firefox i en maskin utan ljudkort ger ljudfel så fort musiken blir hörbar. Det är maskinen, inte sajten.
- Firefox skrev länge en varning om rullankring under skroll, först på smal skärm och sedan #103 också på bred. Orsaken var att det som glider in i bild kunde väljas till rullankare. Sedan 7 dec är `.rev` och `.lv-st` undantagna (`overflow-anchor: none`), och provet ska vara helt grönt också i Firefox.
- Sista raden är JSON med antal kontroller och vilka som fallerade. Utgångskod 1 betyder att något är rött.
- Talen för bildtakt i en pull request kommer från mjukvaruritad Chrome och går bara att jämföra med varandra.

## Lärdomar som provet bevakar

- En yta som lutas i djupled inne i skivans 3D-rum hamnar delvis bakom sin egen sida, och då når trycket inte knappen. Provet mäter träffytan på omslag och kort med pekaren vilande på dem.
- Två temabyten i varandra kan fälla fliken. Provet trycker Enter två gånger med 300 ms mellanrum.
- Oskärpa och förflyttning i samma rörelse på rubrikernas ord fällde sidan i WebKit vid skroll (7 dec). Lagret har ingen oskärpa, och det statiska testet bevakar det. Kör provet i WebKit före varje ändring av rörelsen.
- Designsystemet gäller även rörelsen: långsamt och andat (600 till 1200 ms), inget studsar, ringen är det enda ornamentet och korten står raka.
- Det som är stängt ritas inte (7 dec): en skiva och ett band ritas först när raden öppnas. Provet ser att en stängd skiva saknas i sidan, att den fälls ut mjukt med tangentbordet, att en stängd panel är helt dold, och att flikarna följer piltangenterna. Kort som ritas senare kommer in först när de når bild, så provet går till dem innan det läser om de syns.
- Två omslag som delar id för sin övertoning delar den första i sidan, och ligger den i något dolt blir det andra omslaget utan färg i Chrome och Firefox (granskningen av #103). Provet letar efter övertoningar som ligger i något dolt, på båda språken. Det prövar också tre snabba tryck på en rad, Tab förbi ett stängt band, och flikar och rader på engelska sidan.
