# Beteendeprov för Vreta Sound Systems rörelselager

AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.

`tests/vss-levande.test.cjs` läser bara filerna. Det här provet öppnar sajten i Chrome och kontrollerar det som bara syns när den körs: att toppen vaknar utan att blinka till, att inget blir kvar osynligt efter skroll, att filtret, "Läs mer", skivorna, låttexterna och temabytet fungerar, att minskad rörelse ger dagens sida, att sidan ryms på 320 px och att sidan klarar sig utan skriptet.

## Kör

```
python3 tools/vss-levande/server.py public 8801 &
python3 tools/vss-levande/server.py public 8803 1200 &
python3 tools/vss-levande/prov.py http://127.0.0.1:8801 http://127.0.0.1:8803
```

- Kräver Python 3 med paketet `playwright` och en Chrome. Sätt `CHROME=/sökväg/till/chrome` om Playwrights egen saknas.
- Provet ingår inte i `node tests/kor-alla.cjs`, som ska gå utan beroenden och utan webbläsare.
- Sista raden är JSON med antal kontroller och vilka som fallerade. Utgångskod 1 betyder att något är rött.
- Talen för bildtakt i en pull request kommer från mjukvaruritad Chrome och går bara att jämföra med varandra.

## Lärdomar som provet bevakar

- En yta som lutas i djupled inne i skivans 3D-rum hamnar delvis bakom sin egen sida, och då når trycket inte knappen. Provet mäter träffytan på omslag och kort med pekaren vilande på dem.
- Två temabyten i varandra kan fälla fliken. Provet trycker Enter två gånger med 300 ms mellanrum.
- Designsystemet gäller även rörelsen: långsamt och andat (600 till 1200 ms), inget studsar, ringen är det enda ornamentet och korten står raka.
