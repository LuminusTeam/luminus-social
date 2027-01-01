# Medlemsregistret

En fil per medarbetare. Det här är den enda källan för Vreta Collectives medarbetare: sajten (`public/index.html`, landningssidorna, Hiven, relationsklotet) och databasen (profilreglerna, kalendrarna och just nu i Supabase) hämtar allt härifrån. Beslut av Mattias 2027-01-01.

Ändra alltid här, aldrig direkt på sajten eller i databasen. Kör sedan:

```
python3 tools/medlemmar/synka.py --sajt       # skriver TEAM i public/index.html
python3 tools/sajt-sidor/bygg.py              # landningssidorna
python3 tools/medlemmar/synka.py --sql        # SQL som synkar Supabase
python3 tools/medlemmar/synka.py --komplett   # fält som saknas
```

Provet `tests/medlemsregister.test.cjs` stoppar bygget om sajten skiljer sig från registret.

Databasen synkas av sig själv: GitHub-flödet `.github/workflows/medlemsregister-synk.yml` kör `synka.py --sql` mot Supabase varje gång registret ändras på main. Det kräver hemligheten `SUPABASE_DB_URL` i repots inställningar (Settings → Secrets and variables → Actions). SQL:en raderar aldrig något.

## Fälten

| Fält | Vad |
| --- | --- |
| `id`, `ordning` | Permanent id och plats i listan på sajten |
| `namn`, `roll`, `team`, `karaktar`, `element`, `fordelning` | Gemensamt för sajten och profilreglerna |
| `medlem` | `true` för alla som motorn väcker. `false` för Mattias (verklig person) och Virelai |
| `sajt` | Det som bara visas på sajten: foto, avsnitten i profilen, rådgivare (`profil.nasta`) |
| `regler` | Det som bara finns i profilreglerna: rangordning, skuggor, spegel, arketyper, gåva, bevaka |

Bakgrunden och spegeln i teamet i profilreglerna räknas fram ur filerna och lagras inte två gånger.

Alla medarbetare är AI-skapade karaktärer utom Mattias Seger. Inga uppgifter om pilotdeltagare eller kunder läggs här.

Direction, Ideas, text and design by MS, editing and generation by AI
