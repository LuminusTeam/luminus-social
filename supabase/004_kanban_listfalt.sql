-- Barken: Gunnel Axelsson, 2026-11-29
-- Körd: nej
-- 004 Kanbankortens listfält (k-kortfalt-verktyg-20261129).
-- 2026-11-29 skrevs kort med verktyg som text i stället för lista, och tavlan på luminusloom.net kraschade.
-- Triggern gör om text till lista i verktyg, beroenden och personer när ett kanbankort skrivs:
-- "GitHub, Playwright" blir ["GitHub","Playwright"], och "", "–" eller "-" blir [].
-- Kommatecken inom parentes delar inte, så "Drive (R22, R23)" förblir en post.
-- Rör bara collection = 'kanban'. Inga nya data, inga personuppgifter.
-- AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.

create or replace function public.kanban_listfalt() returns trigger
language plpgsql set search_path = public as $$
declare f text;
begin
  if new.collection <> 'kanban' or new.data is null then return new; end if;
  foreach f in array array['verktyg','beroenden','personer'] loop
    if jsonb_typeof(new.data->f) = 'string' then
      new.data := jsonb_set(new.data, array[f],
        case when trim(new.data->>f) in ('', '–', '-') then '[]'::jsonb
             else to_jsonb(regexp_split_to_array(new.data->>f, ',\s+(?![^()]*\))')) end);
    end if;
  end loop;
  return new;
end $$;

drop trigger if exists kanban_listfalt on public.docs;
create trigger kanban_listfalt before insert or update on public.docs
  for each row when (new.collection = 'kanban') execute function public.kanban_listfalt();
