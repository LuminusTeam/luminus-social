-- F89 Alt-textkoll för flödets bilder (k-221). Läsfråga, ändrar inget.
-- Ett inlägg har bild om det har data.bild.url eller en klar bildbeställning med bild_url.
-- Alt-texten är data.bild.alt, annars data.bild.text, annars bildbeställningens motiv (samma ordning som postCard i public/index.html).
-- Resultat: en rad – med_bild, utan_alt, kort_alt (under 20 tecken). Läggs som en rad i Varpen 07.
-- 2026-11-29: med_bild 165, utan_alt 0, kort_alt 0.
-- AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
with bild as (
  select p.id,
    coalesce(nullif(trim(p.data->'bild'->>'alt'), ''), nullif(trim(p.data->'bild'->>'text'), ''),
             case when r.data->>'status' = 'klar' and coalesce(r.data->>'bild_url', '') <> '' then nullif(trim(r.data->>'motiv'), '') end) as alt,
    (p.data->'bild'->>'url' is not null) or (r.data->>'status' = 'klar' and coalesce(r.data->>'bild_url', '') <> '') as har
  from docs p
  left join docs r on r.collection = 'photo_requests' and r.id = p.data->>'bildbestallning'
  where p.collection = 'posts' and p.data->>'status' = 'publicerad'
)
select count(*) filter (where har) as med_bild,
       count(*) filter (where har and alt is null) as utan_alt,
       count(*) filter (where har and length(alt) < 20) as kort_alt
from bild;
