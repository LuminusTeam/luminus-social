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

Databasen synkas efter varje sammanslagning som ändrar registret: agenten exporterar profilreglerna, kör `synka.py --sql-andringar <export.json>` och kör den SQL:en mot Supabase, och kontrollerar sedan med `--jamfor` att inget skiljer sig. GitHub-flödet `.github/workflows/medlemsregister-synk.yml` ger samma resultat av sig självt (det skriver hela posten) om hemligheten `SUPABASE_DB_URL` någon gång läggs in; utan den hoppar det över synken. SQL:en raderar aldrig någon rad.

## Fälten

| Fält | Vad |
| --- | --- |
| `id`, `ordning` | Permanent id och plats i listan på sajten |
| `namn`, `roll`, `team`, `karaktar`, `element`, `fordelning` | Gemensamt för sajten och profilreglerna |
| `medlem` | `true` för alla som motorn väcker. `false` för Mattias (verklig person) och Virelai |
| `sajt` | Det som bara visas på sajten: foto, avsnitten i profilen, rådgivare (`profil.nasta`) |
| `regler` | Det som bara finns i profilreglerna: rangordning, skuggor, spegel, arketyper, gåva, bevaka, mandat |

### Mandatet (`regler.mandat`)

Motorns mandat per medlem, enligt konstitutionens mandatnivåer (lägre nummer är mer grundläggande: 0 axiom, 1 konstitution, 2 system, 3 organisering, 4 drift). Teamledarna har nivå 3 och får alltså besluta om organiseringen i sitt team. Övriga har nivå 4. `pilot` och `pilot_steg` är den enda källan för vem som ingår i motorns pilot (steg 1: Polly, Mykel och Eon; steg 2: alla nio teamledare). Bara teamledaren köper, inom teamets budget. Kod i drift och radering kräver alltid Mattias ok.

Spegeln i teamet räknas fram ur filerna. Bakgrunden står bara på sajten, och databasen får ingen kopia av den.

Alla medarbetare är AI-skapade karaktärer utom Mattias Seger. Inga uppgifter om pilotdeltagare eller kunder läggs här.

Direction, Ideas, text and design by MS, editing and generation by AI

## Förebilder

Fältet `inspiration` håller medlemmens förebilder. Den första i `inspirationer` är huvudförebilden. Sajtens `public/data/inspiration-kallor.json` byggs härifrån med `synka.py --sajt` och ändras aldrig för hand. `status` är `att verifiera` tills uppgifterna är kontrollerade mot en källa, och då visar sajten det.
