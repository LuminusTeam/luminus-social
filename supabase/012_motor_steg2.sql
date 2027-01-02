-- Barken: Fristående AI-granskare, 2027-01-01
-- Körd: 2027-01-01
-- 012 Motorn, inför pilotens steg 2 (alla nio teamledare). Mattias 2027-01-01: "Nästa steg i AI motorn". Körs efter hans ok.
--   1. motor_minnen: högst hälften av platserna går först till medlemmens egna minnen, resten till det som bäst passar sökningen (M07).
--      Förut tävlade egna minnen på samma villkor som alla andras och försvann i mängden.
--   2. motor_modeller: en modell som nekade räknas också, så att den inte väljs varje gång (M28).
--   3. motor_minnen_in: hämtar medlemmarnas lärdomar, milstolpar och reflektioner till deras egna minnen, varje natt kl. 23.15 UTC.
--      Varje rad syns bara för medlemmen själv och följer med när källan ändras. Rader som en inloggad besökare skrivit tas aldrig med (M19).
--   4. motor_reservera: 10 av månadens 50 USD hålls för mejl, så att kollegornas samtal inte kan ta allt.
-- Filen slår inte på steg 2. Det görs med en egen rad när Mattias säger till. Ingen rad raderas. AI-skapat (B-051).
-- Direction, Ideas, text and design by MS, editing and generation by AI

create or replace function public.motor_minnen(p_medlem text, p_sok text, p_antal integer default 8)
returns table (id text, titel text, gist text, innehall text, synlighet text, agare text)
language sql stable security definer set search_path = public, pg_temp as $$
  with m as (
    select case jsonb_typeof(d.data -> 'team') when 'array' then d.data -> 'team' when 'string' then jsonb_build_array(d.data -> 'team') else '[]'::jsonb end as team, d.data ->> 'namn' as namn, least(greatest(p_antal, 1), 20) as antal
      from public.docs d where d.collection = 'profilregler' and d.id = p_medlem
  ), synliga as (
    select n.id, n.titel, n.gist, n.innehall, n.synlighet, n.agare, n.vikt, n.skapad, m.antal,
      coalesce(n.agare = p_medlem or p_medlem = any (n.personer) or m.namn = any (n.personer), false) as egen,
      ts_rank(coalesce(n.fts, ''::tsvector), websearch_to_tsquery('swedish', coalesce(p_sok, ''))) as traff
    from public.minne n cross join m
    where (n.synlighet = 'organisation'
      or (n.synlighet = 'egen' and n.agare = p_medlem)
      or (n.synlighet = 'team' and exists (select 1 from jsonb_array_elements_text(m.team) t where t = any (n.team))))
      -- Ett hämtat minne visas bara så länge källraden finns kvar.
      and (n.id not like 'docs:%' or exists (select 1 from public.docs k where k.collection = split_part(n.id, ':', 2)
        and k.id = substr(n.id, 7 + length(split_part(n.id, ':', 2))) and k.owner is null))
  ), rad as (
    select s.*, row_number() over (partition by s.egen order by s.traff desc, s.vikt desc, s.skapad desc) as nr from synliga s
  )
  select r.id, r.titel, r.gist, left(r.innehall, 1500), r.synlighet, r.agare from rad r
  order by (r.egen and r.nr <= greatest(1, r.antal / 2)) desc, r.traff desc, r.vikt desc, r.skapad desc
  limit (select antal from m)
$$;
revoke all on function public.motor_minnen(text, text, integer) from public, anon, authenticated;

create or replace function public.motor_modeller(p_medlem text, p_typ text)
returns text[] language sql stable security definer set search_path = public, pg_temp as $$
  with roll as (
    select case when d.data #>> '{mandat,roll_i_motorn}' = 'teamledare' then 'teamledare' else 'medlem' end as r
    from public.docs d where d.collection = 'profilregler' and d.id = p_medlem
  ), andel as (
    select a.key as modell, a.value::numeric / 100 as andel, array_position(array['claude-haiku-5-5', 'claude-sonnet-5-6', 'claude-opus-5-6', 'claude-fable-5-2'], a.key) as steg
    from roll, jsonb_each_text(public.motor_inst('modellfordelning') -> roll.r) a
  ), manad as (
    select t.modell, t.handling from public.motor_turer t
    where t.medlem = p_medlem and t.startad >= date_trunc('month', now() at time zone 'Europe/Stockholm') at time zone 'Europe/Stockholm'
  ), gjort as (
    select x.modell, count(*) as n from (
      select modell from manad where modell is not null
      union all
      select split_part(f, ':', 1) from manad, jsonb_array_elements_text(case jsonb_typeof(handling -> 'modellfel') when 'array' then handling -> 'modellfel' else '[]'::jsonb end) f
    ) x group by 1
  ), val as (
    select a.steg from andel a left join gjort g using (modell)
    where p_typ <> 'mejl' or a.modell in ('claude-opus-5-6', 'claude-sonnet-5-6')
    order by a.andel * ((select coalesce(sum(n), 0) from gjort) + 1) - coalesce(g.n, 0) desc, a.steg limit 1
  )
  select array_agg(a.modell order by a.steg desc) from andel a, val where a.steg <= val.steg
$$;
revoke all on function public.motor_modeller(text, text) from public, anon, authenticated;
create or replace function public.motor_minnen_in()
returns int language plpgsql security definer set search_path = public, pg_temp as $$
declare n int;
begin
  -- Kolumnen fts räknas ut av databasen och sätts aldrig här. Ett datum som inte finns blir tomt och stoppar inte de andra raderna.
  insert into public.minne as gammal (id, lager, typ, titel, kalla, personer, team, datum, innehall, vikt, agare, synlighet, skapad)
  select 'docs:' || d.collection || ':' || d.id,
    case d.collection when 'lardomar' then 'semantiskt' else 'episodiskt' end,
    case d.collection when 'lardomar' then 'lardom' when 'milstolpar' then 'milstolpe' else 'reflektion' end,
    left(coalesce(nullif(d.data ->> 'titel', ''), 'Reflektion ' || coalesce(d.data ->> 'datum', '')), 160), 'docs:' || d.collection,
    array[d.data ->> 'person'], case when d.data ->> 'team' is null then '{}'::text[] else array[d.data ->> 'team'] end, dag.datum,
    left(d.data ->> 'text', 2000), case d.collection when 'lardomar' then 0.7 when 'milstolpar' then 0.5 else 0.4 end, d.data ->> 'person', 'egen',
    least(coalesce(dag.datum::timestamptz, d.created_at, now()), now())
  from public.docs d
  cross join lateral (select case when d.data ->> 'datum' ~ '^(19|20)\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$'
    then (left(d.data ->> 'datum', 7) || '-01')::date + right(d.data ->> 'datum', 2)::int - 1 end as dag) ra
  cross join lateral (select case when to_char(ra.dag, 'YYYY-MM-DD') = d.data ->> 'datum' then ra.dag end as datum) dag
  where d.collection in ('lardomar', 'milstolpar', 'reflektioner') and d.owner is null and coalesce(d.data ->> 'text', '') <> ''
    and exists (select 1 from public.docs r where r.collection = 'profilregler' and r.id = d.data ->> 'person')
  on conflict (id) do update set titel = excluded.titel, innehall = excluded.innehall, agare = excluded.agare, personer = excluded.personer,
      team = excluded.team, datum = excluded.datum, skapad = excluded.skapad
    where (gammal.titel, gammal.innehall, gammal.agare, gammal.datum) is distinct from (excluded.titel, excluded.innehall, excluded.agare, excluded.datum);
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.motor_minnen_in() from public, anon, authenticated;
select public.motor_minnen_in();

-- 4. Mejlen har en egen del av månadens kostnadstak. Övriga turer stannar innan den delen är använd, så att mejl utifrån kan få svar.
insert into public.motor_installningar (nyckel, varde) values ('modelltak_mejl_usd_manad', '10') on conflict (nyckel) do nothing;
create or replace function public.motor_reservera(p_tur bigint, p_hogst_usd numeric)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare v_medlem text; v_roll text; v_tak numeric; v_summa numeric; v_alla numeric; v_hela numeric;
begin
  select medlem into v_medlem from public.motor_turer where id = p_tur and utfall = 'pagar';
  if v_medlem is null or p_hogst_usd is null or p_hogst_usd < 0 then return false; end if;
  perform pg_advisory_xact_lock(hashtext('motor_kostnad'));
  select case when data #>> '{mandat,roll_i_motorn}' = 'teamledare' then 'teamledare' else 'medlem' end into v_roll
    from public.docs where collection = 'profilregler' and id = v_medlem;
  v_tak := coalesce((public.motor_inst('modelltak_usd_manad') ->> v_roll)::numeric, 0);
  select coalesce(sum(kostnad_usd) filter (where medlem = v_medlem), 0), coalesce(sum(kostnad_usd), 0) into v_summa, v_alla from public.motor_turer
   where id <> p_tur
     and startad >= date_trunc('month', now() at time zone 'Europe/Stockholm') at time zone 'Europe/Stockholm';
  v_hela := coalesce((public.motor_inst('modelltak_totalt_usd_manad') #>> '{}')::numeric, 0);
  if not exists (select 1 from public.motor_turer where id = p_tur and handelse ->> 'typ' = 'mejl') then
    v_hela := v_hela - coalesce((public.motor_inst('modelltak_mejl_usd_manad') #>> '{}')::numeric, 0);
  end if;
  if v_summa + p_hogst_usd > v_tak or v_alla + p_hogst_usd > v_hela then return false; end if;
  update public.motor_turer set kostnad_usd = p_hogst_usd where id = p_tur;
  return true;
end $$;
revoke all on function public.motor_reservera(bigint, numeric) from public, anon, authenticated;

create index if not exists minne_agare on public.minne (agare) where agare is not null;
do $$ begin
  if exists (select 1 from pg_namespace where nspname = 'cron') then
    perform cron.schedule('luminus-motor-minnen', '15 23 * * *', 'select public.motor_minnen_in()');
  end if;
end $$;

grant execute on function public.motor_reservera(bigint, numeric), public.motor_minnen(text, text, integer), public.motor_modeller(text, text) to service_role;
