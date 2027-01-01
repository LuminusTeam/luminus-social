-- Barken: Fristående AI-granskare, 2027-01-01
-- Körd: 2027-01-01
-- Barkens läsning gav godkänd med villkor. Villkoren är införda före körningen: varje ändring prövar kortets läge på nytt,
-- registret löser upp kolonier som tappat sina kort, och bara id-formade namn utan mattias eller seger förs in som medlemmar.
-- Körs av pg_cron var femtonde minut: select public.kanban_hall_gransen('Gränsvakten'). Ett prov i en återrullad
-- deltransaktion kördes i samma transaktion som funktionen skapades i.
-- 007 Kanbantavlans gränser och nodregistret (regel kanban-v1 punkt 10–15, Mattias 2027-01-01).
-- Funktionen kanban_hall_gransen håller gränserna på tavlan, så att det inte hänger på att en
-- schemalagd avstämning läser regeln rätt:
--   1. Hiven har högst tre öppna kort. Överskjutande kort tilldelas en ny koloni.
--   2. En medlem, en koloni och Hiven har högst tre kort som pågår, en sprite ett. Övriga går till kö.
--   3. En ledig plats fylls från nodens kö.
--   4. Har Hiven eller en koloni fler än tre kort i kö tar en ny koloni de överskjutande.
--   5. Kolonier och sprites förs i registret docs(collection = 'noder').
-- Ordning på en nods tavla: lyft först, sedan egen_ordning, sedan prioritet (1 = högst), sedan id.
-- Team har ingen gräns. Kort utan ägare och kort som ägs av mattias-seger rörs inte.
-- Rör bara collection 'kanban' (fälten status, agare, niva, pagar_sedan, ko_sedan, logg) och 'noder'.
-- Inga personuppgifter: alla noder är AI-skapade (B-051), och mattias-seger förs aldrig in som medlem.
-- Funktionen får bara köras av databasens ägare (pg_cron var femtonde minut); anon, authenticated och service_role har ingen rätt.
-- AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.

create or replace function public.kanban_tal(t text) returns numeric
language sql immutable set search_path = public, pg_temp as $$
  select case when t ~ '^-?[0-9]+(\.[0-9]+)?$' then t::numeric end
$$;

create or replace function public.kanban_logg(l jsonb) returns jsonb
language sql immutable set search_path = public, pg_temp as $$
  select case when l is null or jsonb_typeof(l) = 'null' then '[]'::jsonb
              when jsonb_typeof(l) = 'array' then l else jsonb_build_array(l) end
$$;

create or replace function public.kanban_grans(agare text) returns int
language sql immutable set search_path = public, pg_temp as $$
  select case
    when agare is null or agare = '' or agare = 'mattias-seger' or agare like 'team:%' then null
    when agare like 'sprite:%' then 1
    else 3 end
$$;

create or replace function public.kanban_hall_gransen(p_av text default 'Gränsvakten')
returns table(kort text, fran text, till text, skal text)
language plpgsql security invoker set search_path = public, pg_temp as $$
declare
  v_tid text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
  v_av text := left(coalesce(nullif(trim(p_av), ''), 'Gränsvakten'), 60);
  v_ny text;
  v_n int;
  v_varv int := 0;
  v_andrat int;
  r record;
begin
  -- En körning i taget.
  perform pg_advisory_xact_lock(hashtext('kanban_hall_gransen'));

  -- 1. Hiven: högst tre öppna kort, överskjutande till en ny koloni.
  if (select count(*) from docs where collection = 'kanban' and data->>'agare' = 'hive' and data->>'status' <> 'klar') > 3 then
    v_n := 1;
    while exists (select 1 from docs where (collection = 'noder' and id = 'koloni:fran-hiven-' || v_n)
                     or (collection = 'kanban' and data->>'agare' = 'koloni:fran-hiven-' || v_n)) loop
      v_n := v_n + 1;
    end loop;
    v_ny := 'koloni:fran-hiven-' || v_n;
    return query
    with o as (
      select d.id, row_number() over (order by
        (case when jsonb_typeof(d.data->'lyft') = 'object' then 0 else 1 end),
        kanban_tal(d.data->>'egen_ordning') nulls last, kanban_tal(d.data->>'prioritet') nulls last, d.id) rn
      from docs d where d.collection = 'kanban' and d.data->>'agare' = 'hive' and d.data->>'status' <> 'klar')
    update docs d set data = d.data || jsonb_build_object('agare', v_ny, 'niva', 'koloni',
      'logg', kanban_logg(d.data->'logg')
        || jsonb_build_array(jsonb_build_object('av', v_av, 'tid', v_tid,
             'andring', 'Hiven → ' || v_ny || ': Hiven har högst tre kort (regel 15)')))
    from o where d.collection = 'kanban' and d.id = o.id and o.rn > 3
      and d.data->>'agare' = 'hive' and d.data->>'status' <> 'klar'
    returning d.id, 'hive'::text, v_ny, 'Hiven har högst tre kort'::text;
  end if;

  loop
    v_varv := v_varv + 1;
    v_andrat := 0;

    -- 2. Högst tre pågående per medlem, koloni och Hiven, ett per sprite.
    return query
    with o as (
      select d.id, kanban_grans(d.data->>'agare') g, row_number() over (partition by d.data->>'agare' order by
        (case when jsonb_typeof(d.data->'lyft') = 'object' then 0 else 1 end),
        kanban_tal(d.data->>'egen_ordning') nulls last, kanban_tal(d.data->>'prioritet') nulls last, d.id) rn
      from docs d where d.collection = 'kanban' and d.data->>'status' = 'pagar'
        and kanban_grans(d.data->>'agare') is not null)
    update docs d set data = d.data || jsonb_build_object('status', 'ko', 'ko_sedan', v_tid,
      'logg', kanban_logg(d.data->'logg')
        || jsonb_build_array(jsonb_build_object('av', v_av, 'tid', v_tid,
             'andring', 'Pågår → Kö: noden har högst ' || o.g || ' pågående (regel 11)')))
    from o where d.collection = 'kanban' and d.id = o.id and o.rn > o.g and d.data->>'status' = 'pagar'
    returning d.id, 'pagar'::text, 'ko'::text, 'fler pågående än gränsen'::text;
    get diagnostics v_n = row_count;
    v_andrat := v_andrat + v_n;

    -- 3. Lediga platser fylls från nodens kö.
    return query
    with p as (
      select d.data->>'agare' ag, count(*) n from docs d
      where d.collection = 'kanban' and d.data->>'status' = 'pagar' group by 1),
    o as (
      select d.id, kanban_grans(d.data->>'agare') - coalesce(p.n, 0) ledigt,
        row_number() over (partition by d.data->>'agare' order by
          (case when jsonb_typeof(d.data->'lyft') = 'object' then 0 else 1 end),
          kanban_tal(d.data->>'egen_ordning') nulls last, kanban_tal(d.data->>'prioritet') nulls last, d.id) rn
      from docs d left join p on p.ag = d.data->>'agare'
      where d.collection = 'kanban' and d.data->>'status' = 'ko'
        and kanban_grans(d.data->>'agare') is not null)
    update docs d set data = d.data || jsonb_build_object('status', 'pagar', 'pagar_sedan', v_tid,
      'logg', kanban_logg(d.data->'logg')
        || jsonb_build_array(jsonb_build_object('av', v_av, 'tid', v_tid,
             'andring', 'Kö → Pågår: en plats blev ledig (regel 11)')))
    from o where d.collection = 'kanban' and d.id = o.id and o.rn <= o.ledigt and d.data->>'status' = 'ko'
    returning d.id, 'ko'::text, 'pagar'::text, 'ledig plats'::text;
    get diagnostics v_n = row_count;
    v_andrat := v_andrat + v_n;

    -- 4. Fler än tre kort i kö hos Hiven eller en koloni: en ny koloni tar de överskjutande.
    for r in
      select d.data->>'agare' ag from docs d
      where d.collection = 'kanban' and d.data->>'status' = 'ko'
        and (d.data->>'agare' = 'hive' or d.data->>'agare' like 'koloni:%')
      group by 1 having count(*) > 3 order by 1
    loop
      v_n := 2;
      while exists (select 1 from docs where (collection = 'noder' and id = (case when r.ag = 'hive' then 'koloni:fran-hiven' else r.ag end) || '-' || v_n)
                       or (collection = 'kanban' and data->>'agare' = (case when r.ag = 'hive' then 'koloni:fran-hiven' else r.ag end) || '-' || v_n)) loop
        v_n := v_n + 1;
      end loop;
      v_ny := (case when r.ag = 'hive' then 'koloni:fran-hiven' else r.ag end) || '-' || v_n;
      return query
      with o as (
        select d.id, row_number() over (order by
          (case when jsonb_typeof(d.data->'lyft') = 'object' then 0 else 1 end),
          kanban_tal(d.data->>'egen_ordning') nulls last, kanban_tal(d.data->>'prioritet') nulls last, d.id) rn
        from docs d where d.collection = 'kanban' and d.data->>'status' = 'ko' and d.data->>'agare' = r.ag)
      update docs d set data = d.data || jsonb_build_object('agare', v_ny, 'niva', 'koloni',
        'logg', kanban_logg(d.data->'logg')
          || jsonb_build_array(jsonb_build_object('av', v_av, 'tid', v_tid,
               'andring', r.ag || ' → ' || v_ny || ': fler än tre kort i kö (regel 15)')))
      from o where d.collection = 'kanban' and d.id = o.id and o.rn > 3
        and d.data->>'status' = 'ko' and d.data->>'agare' = r.ag
      returning d.id, r.ag, v_ny, 'fler än tre kort i kö'::text;
      get diagnostics v_n = row_count;
      v_andrat := v_andrat + v_n;
    end loop;

    exit when v_andrat = 0 or v_varv >= 25;
  end loop;

  -- 5. Registret över kolonier och sprites.
  insert into docs (collection, id, data)
  select 'noder', k.ag, jsonb_build_object(
      'typ', split_part(k.ag, ':', 1), 'namn', split_part(k.ag, ':', 2), 'hem', 'hive',
      'skapad', v_tid, 'uppdaterad', v_tid, 'medlemmar', coalesce(m.medlemmar, '[]'::jsonb), 'kort', k.kort,
      'upplost', case when jsonb_array_length(k.kort) = 0 then to_jsonb(v_tid) else 'null'::jsonb end)
  from (
    select u.ag, coalesce(jsonb_agg(u.id order by u.id) filter (where u.st <> 'klar'), '[]'::jsonb) kort
    from (
      select d.data->>'agare' ag, d.id, d.data->>'status' st from docs d
      where d.collection = 'kanban' and (d.data->>'agare' like 'koloni:%' or d.data->>'agare' like 'sprite:%')
      union all
      select n.id, null, null from docs n where n.collection = 'noder') u
    group by 1) k
  left join (
    select x.ag, jsonb_agg(distinct x.m order by x.m) medlemmar from (
      select e.data->>'agare' ag, jsonb_array_elements_text(case when jsonb_typeof(e.data->'personer') = 'array' then e.data->'personer' else '[]'::jsonb end) m
      from docs e where e.collection = 'kanban' and e.data->>'status' <> 'klar'
      union
      select e.data->>'agare', e.data->>'samordnare'
      from docs e where e.collection = 'kanban' and e.data->>'status' <> 'klar' and e.data->>'samordnare' is not null) x
    where x.ag is not null and x.m ~ '^[a-z0-9-]+$' and x.m not like '%mattias%' and x.m not like '%seger%'
    group by 1) m on m.ag = k.ag
  on conflict (collection, id) do update
    set data = docs.data || jsonb_build_object(
      'uppdaterad', excluded.data->'uppdaterad', 'medlemmar', excluded.data->'medlemmar', 'kort', excluded.data->'kort',
      'upplost', case when jsonb_array_length(excluded.data->'kort') = 0
                      then coalesce(nullif(docs.data->'upplost', 'null'::jsonb), excluded.data->'upplost')
                      else 'null'::jsonb end)
    where docs.data->'medlemmar' is distinct from excluded.data->'medlemmar'
       or docs.data->'kort' is distinct from excluded.data->'kort';
end $$;

revoke all on function public.kanban_hall_gransen(text) from public, anon, authenticated, service_role;
revoke all on function public.kanban_grans(text) from public, anon, authenticated, service_role;
revoke all on function public.kanban_tal(text) from public, anon, authenticated, service_role;
revoke all on function public.kanban_logg(jsonb) from public, anon, authenticated, service_role;
