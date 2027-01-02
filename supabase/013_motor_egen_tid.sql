-- Barken: Fristående AI-granskare, 2027-01-02
-- Körd: 2027-01-02
-- 013 Motorn, steg 3: egen tid, egna kort som går att föra framåt och kostnadsnotis. Mattias 2027-01-02: "Bygg vidare på AI motorn".
-- Obs: motor_begar omdefinieras här. Körs 011 om efter den här filen återställs den gamla versionen; kör då den här filen igen. Körs den här filen om efter 014 måste 014 köras igen.
--   1. Egen tid (M15): en teamledare som haft lugnt i sex timmar väcks högst en gång per dag, kl. 09–16 svensk tid, och väljer själv
--      ur sin egen tavla, som bygger på de egna intressena, drivkrafterna och ansvaret (Mattias 2027-01-02).
--      Nya idéer kommer ur inspiration, förväntningar, analys och önskemål, och också ett kort ur ett eget intresse vägs mot värde,
--      komplexitet och omfattning. Avstängd (egna_initiativ_pa = false) tills Mattias säger till.
--   2. motor_tavla: hela medlemmens tavla enligt R21, kort som medlemmen äger eller medverkar i, i tavlans ordning.
--      motor_kort_andra: medlemmen skriver lägesrader på kort den äger och för sina egna motorkort framåt. Högst tre pågår (R21 punkt 11).
--      Teamets initiativ: teamledaren kan skapa större initiativ som teamet äger (högst tre öppna). Ungefär 70 procent av en medlems
--      egna kort ska bygga på teamets initiativ, mål och kort. Databasen håller andelen.
--   3. Notis till Mattias när en medlem eller hela motorn har använt 80 procent av månadens tak (kravspecen, När pengarna tar slut).
--   4. motor_minnen: ett hämtat minne visas inte heller när källradens text har tömts.
-- Kör den här filen före funktionen luminus-motor. Läggs funktionen ut först faller alla turer utom mejl, eftersom motor_tavla saknas. Ingen rad raderas. AI-skapat (B-051).
-- Direction, Ideas, text and design by MS, editing and generation by AI

insert into public.motor_installningar (nyckel, varde, andrad_av) values
  ('egna_initiativ_pa', 'false', 'migration 013'),
  -- Egen tid ges bara medan högst hälften av taket är använt, så att svar till kollegor alltid har plats.
  ('egen_tid_hogst_andel', '0.5', 'migration 013'),
  -- Så stor del av en medlems egna kort ska bygga på teamets initiativ, mål och kort (Mattias 2027-01-02).
  ('andel_teamets', '0.7', 'migration 013'),
  -- Uppdragen är de koncept och sajter som Vreta Collective arbetar med och gör sajter av (Mattias 2027-01-02). Varje initiativ pekar på ett av dem.
  ('uppdrag', '["Vreta Collective","Vreta Sound System","Vreta Regenerative Initiative","Luminusprofilen","Regenerative Voices","Systemic Actions","Sverigespåret","Luminus Journeys","Bevara gjuteriet"]', 'migration 013'),
  -- Teamets roll: samma text som teamens mission på sajten. Provet i tests/motor-v2.test.cjs larmar om de skiljer sig.
  ('team_roll', '{"Etern": "Håller samman, prioriterar och avgör vad som är sant om metoden.", "Källan": "Det allt flyter från: poängmotorn, enkäten, kalibreringen och beviset.", "Myceliet": "Nätverket under ytan som bygger, lagrar, säkrar och släpper – och köket som håller alla igång.", "Blomman": "Det som syns: flöden, skärmar, rapporter, bilder och designsystem.", "Lunden": "Där saker växer i skydd: VCoL, övning, coachning och spel.", "Barken": "Skyddar och släpper inget skadligt igenom; granskar allt innan det når Mattias.", "Pollen": "Sprider och får nytt att gro – får användare in och håller dem kvar, och bär bilderna, berättelsen och musiken.", "Myllan": "Ritar, bygger och odlar Vreta: husen, trädgården och kartan över tomten.", "Frukten": "Gör det som går att ta i och det som går att se: trä, lera, textil, målningar och planscher."}', 'migration 013')
on conflict (nyckel) do nothing;

-- Hur stor del av taket som är använd den här månaden. Räknas på samma summor som spärren motor_reservera i 012:
-- alla turer, också mejl, mot det gemensamma taket med mejlens del borträknad.
create or replace function public.motor_andel(p_medlem text)
returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  with s as (
    select coalesce(sum(kostnad_usd) filter (where medlem = p_medlem), 0) as egen, coalesce(sum(kostnad_usd), 0) as ovriga
    from public.motor_turer where startad >= date_trunc('month', now() at time zone 'Europe/Stockholm') at time zone 'Europe/Stockholm'
  ), t as (
    select (public.motor_inst('modelltak_usd_manad') ->> case when d.data #>> '{mandat,roll_i_motorn}' = 'teamledare' then 'teamledare' else 'medlem' end)::numeric as egen,
      (public.motor_inst('modelltak_totalt_usd_manad') #>> '{}')::numeric - coalesce((public.motor_inst('modelltak_mejl_usd_manad') #>> '{}')::numeric, 0) as alla
    from public.docs d where d.collection = 'profilregler' and d.id = p_medlem
  )
  select jsonb_build_object('medlem', round(s.egen / nullif(t.egen, 0), 3), 'alla', round(s.ovriga / nullif(t.alla, 0), 3)) from s, t
$$;
revoke all on function public.motor_andel(text) from public, anon, authenticated;

create or replace function public.motor_egen_tid_till_kon(p_nu timestamptz default now())
returns int language plpgsql security definer set search_path = public, pg_temp as $$
declare r record; n int := 0; v_nu timestamp := p_nu at time zone 'Europe/Stockholm';
begin
  if not coalesce(public.motor_inst('motor_pa') = 'true'::jsonb and public.motor_inst('egna_initiativ_pa') = 'true'::jsonb, false)
     or v_nu::time < '09:00' or v_nu::time >= '16:00' then return 0; end if;
  -- En i taget, så att inte alla nio väcks samma minut.
  for r in select d.id from public.docs d
           where d.collection = 'profilregler' and public.motor_ingar(d.id) and not public.motor_pausad(d.id)
             and not exists (select 1 from public.motor_handelse_nycklar k where k.nyckel = 'egen_tid:' || d.id || ':' || v_nu::date::text)
             and not exists (select 1 from public.motor_turer t where t.medlem = d.id and t.startad > now() - interval '6 hours')
             and not exists (select 1 from pgmq.q_motor_handelser q where q.message ->> 'mottagare' = d.id)
             and greatest((public.motor_andel(d.id) ->> 'medlem')::numeric, (public.motor_andel(d.id) ->> 'alla')::numeric) < coalesce((public.motor_inst('egen_tid_hogst_andel') #>> '{}')::numeric, 0.5)
           order by d.id limit 1 loop
    perform public.motor_lagg_i_kon(jsonb_build_object('typ', 'egen_tid', 'orsak', 'egen tid', 'mottagare', r.id, 'led', 1), 'egen_tid:' || r.id || ':' || v_nu::date::text);
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.motor_egen_tid_till_kon(timestamptz) from public, anon, authenticated;

-- 2. Teamets initiativ och medlemmens tavla.
-- Ett initiativ är ett större kort som teamet äger och som pågår över tid (Mattias 2027-01-02). Det skapar värde i ett av kollektivets uppdrag,
-- alltså de koncept och sajter som kollektivet arbetar med (inställningen uppdrag). Medlemmarna hämtar sina egna aktiviteter därifrån: ungefär 70 procent av en medlems
-- egna kort ska bygga på teamets initiativ, mål och kort.
create or replace function public.motor_team(p_medlem text)
returns text[] language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((select array_agg(x) from jsonb_array_elements_text(case jsonb_typeof(d.data -> 'team') when 'array' then d.data -> 'team'
      when 'string' then jsonb_build_array(d.data -> 'team') else '[]'::jsonb end) x), '{}'::text[])
  from public.docs d where d.collection = 'profilregler' and d.id = p_medlem
$$;
revoke all on function public.motor_team(text) from public, anon, authenticated;

-- Öppna kort som medlemmens team äger. Initiativen står först.
create or replace function public.motor_initiativ(p_medlem text)
returns table (id text, titel text, status text, initiativ boolean, varde int, verksamhet text)
language sql stable security definer set search_path = public, pg_temp as $$
  select d.id, d.data ->> 'titel', d.data ->> 'status', coalesce(d.data ->> 'slag' = 'initiativ', false),
    case when d.data ->> 'varde' ~ '^[1-5]$' then (d.data ->> 'varde')::int end, d.data ->> 'verksamhet'
  from public.docs d
  where d.collection = 'kanban' and d.data ->> 'status' not in ('klar', 'arkiverad')
    and d.data ->> 'agare' in (select 'team:' || t from unnest(public.motor_team(p_medlem)) t)
  order by coalesce(d.data ->> 'slag' = 'initiativ', false) desc,
    case when d.data ->> 'prioritet' ~ '^\d{1,6}$' then (d.data ->> 'prioritet')::int end nulls last, d.id
  limit 12
$$;
revoke all on function public.motor_initiativ(text) from public, anon, authenticated;

-- Hur många av medlemmens egna motorkort som bygger på teamets initiativ och kort, och om nästa kort får vara fritt.
-- Har teamet inga öppna kort att bygga på får kortet vara fritt, så att ingen blir låst innan teamet har haft sitt ledningsmöte.
-- Bara kort som är skapade med regeln räknas (motor_kort_nytt sätter alltid fältet initiativ), så att äldre motorkort inte låser den.
create or replace function public.motor_kortandel(p_medlem text)
returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('kort', count(*), 'fria', count(*) filter (where d.data ->> 'initiativ' is null),
    'far_fritt', (count(*) filter (where d.data ->> 'initiativ' is null) + 1)
      <= (1 - coalesce((public.motor_inst('andel_teamets') #>> '{}')::numeric, 0.7)) * (count(*) + 1)
      or not exists (select 1 from public.motor_initiativ(p_medlem)))
  from public.docs d where d.collection = 'kanban' and d.data ->> 'agare' = p_medlem and d.data ->> 'kalla' = 'motor' and d.data ? 'initiativ'
$$;
revoke all on function public.motor_kortandel(text) from public, anon, authenticated;

-- Medlemmen samordnar ett initiativ om den skapade det, eller om den är teamledare i motorn för det team som äger det. Då följer
-- initiativet med när teamet byter ledare.
create or replace function public.motor_samordnar(p_medlem text, p_kort jsonb)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(p_kort ->> 'slag' = 'initiativ' and p_kort ->> 'kalla' = 'motor' and (p_kort ->> 'samordnare' = p_medlem
    or (p_kort ->> 'agare' = 'team:' || (public.motor_team(p_medlem))[1]
      and exists (select 1 from public.docs r where r.collection = 'profilregler' and r.id = p_medlem and r.data #>> '{mandat,roll_i_motorn}' = 'teamledare'))), false)
$$;
revoke all on function public.motor_samordnar(text, jsonb) from public, anon, authenticated;

-- Medlemmens tavla (R21 punkt 2 och 11): lyfta kort först, sedan egna före dem medlemmen medverkar i, egen ordning och prioritet.
-- Ett initiativ som medlemmen samordnar räknas som eget, så att teamledaren kan föra det framåt.
create or replace function public.motor_tavla(p_medlem text)
returns table (id text, titel text, status text, forfaller text, egen boolean, motor boolean, grund text, varde int, lyft boolean, begard boolean, slag text, bygger_pa text)
language sql stable security definer set search_path = public, pg_temp as $$
  select t.id, t.titel, t.status, t.forfaller, t.egen, t.motor, t.grund, t.varde, t.lyft, t.begard, t.slag, t.bygger_pa from (
    select d.id, d.data ->> 'titel' as titel, d.data ->> 'status' as status, d.data ->> 'forfaller' as forfaller, x.egen,
      x.egen and coalesce(d.data ->> 'kalla' = 'motor', false) as motor, d.data #>> '{grund,typ}' as grund,
      case when d.data ->> 'varde' ~ '^[1-5]$' then (d.data ->> 'varde')::int end as varde, coalesce(jsonb_typeof(d.data -> 'lyft') = 'object', false) as lyft,
      coalesce(d.data ->> 'begard_av' is not null or jsonb_typeof(d.data -> 'begaran') = 'object', false) as begard,
      d.data ->> 'slag' as slag, d.data ->> 'initiativ' as bygger_pa,
      row_number() over (order by coalesce(jsonb_typeof(d.data -> 'lyft') = 'object', false) desc, x.egen desc,
        case when d.data ->> 'egen_ordning' ~ '^\d{1,6}$' then (d.data ->> 'egen_ordning')::int end nulls last,
        case when d.data ->> 'prioritet' ~ '^\d{1,6}$' then (d.data ->> 'prioritet')::int end nulls last, d.id) as nr
    from public.docs d
    cross join lateral (select coalesce(d.data ->> 'agare' = p_medlem, false) or public.motor_samordnar(p_medlem, d.data) as egen) x
    where d.collection = 'kanban' and d.data ->> 'status' not in ('klar', 'arkiverad')
      and (x.egen or (jsonb_typeof(d.data -> 'personer') = 'array' and d.data -> 'personer' ? p_medlem))
  ) t
  -- De tjugo första i tavlans ordning. Medlemmens egna motorkort visas alltid, så att de går att föra framåt.
  where t.nr <= 20 or t.motor
  order by t.nr
$$;
revoke all on function public.motor_tavla(text) from public, anon, authenticated;

-- Öppna kort som medlemmen själv har skapat i motorn. Kort från den pågående händelsen (p_utom) räknas inte, så att ett omförsök inte fäller sig självt.
create or replace function public.motor_motorkort(p_medlem text, p_utom text default null)
returns int language sql stable security definer set search_path = public, pg_temp as $$
  select count(*)::int from public.docs d where d.collection = 'kanban' and d.data ->> 'agare' = p_medlem and d.data ->> 'kalla' = 'motor'
    and coalesce(d.data ->> 'status', '') not in ('klar', 'arkiverad') and (p_utom is null or left(d.id, length(p_utom)) <> p_utom)
$$;
revoke all on function public.motor_motorkort(text, text) from public, anon, authenticated;

-- Nytt eget kort. Gränsen på tre öppna motorkort och andelen som ska bygga på teamets arbete hålls här, under samma lås som
-- motor_kort_andra, så att två turer inte kan passera dem ihop. Bara kända fält tas med. Samma kort (p_kort) skapas en gång.
create or replace function public.motor_kort_nytt(p_kort text, p_medlem text, p_data jsonb)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare v jsonb; v_init text := nullif(p_data ->> 'initiativ', '');
begin
  if p_kort !~ '^k-mo-\d+-\d+$' or jsonb_typeof(p_data) is distinct from 'object' or coalesce(p_data ->> 'titel', '') = '' then raise exception 'kortet är ofullständigt'; end if;
  perform pg_advisory_xact_lock(hashtext('motor_kort:' || p_medlem));
  if exists (select 1 from public.docs where collection = 'kanban' and id = p_kort) then return 'kort'; end if;
  if public.motor_motorkort(p_medlem) >= 3 then raise exception 'medlemmen har redan tre egna kort från motorn'; end if;
  if v_init is not null then
    if not exists (select 1 from public.docs d where d.collection = 'kanban' and d.id = v_init and d.data ->> 'status' not in ('klar', 'arkiverad')
        and d.data ->> 'agare' in (select 'team:' || t from unnest(public.motor_team(p_medlem)) t)) then
      raise exception 'initiativet är inte ett öppet kort hos medlemmens team';
    end if;
  elsif not (public.motor_kortandel(p_medlem) ->> 'far_fritt')::boolean then
    raise exception 'kortet måste bygga på ett av teamets initiativ eller kort: högst 30 procent av medlemmens egna kort får vara fria';
  end if;
  select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) into v from jsonb_each(p_data) e
   where e.key in ('tur', 'ai', 'titel', 'syfte', 'ansvarig', 'team', 'grund', 'skapad', 'klar', 'pagar_sedan', 'dator', 'verktyg', 'beroenden', 'varde', 'komplexitet', 'kapacitet', 'logg');
  insert into public.docs (collection, id, owner, data)
  values ('kanban', p_kort, null, v || jsonb_build_object('id', p_kort, 'agare', p_medlem, 'personer', jsonb_build_array(p_medlem), 'kalla', 'motor', 'status', 'planerad',
    'niva', 'medlem', 'prioritet', null, 'initiativ', v_init));
  return 'kort';
end $$;
revoke all on function public.motor_kort_nytt(text, text, jsonb) from public, anon, authenticated;

-- Nytt initiativ för teamet. Bara teamledaren i motorn kan skapa det, och teamet har högst tre öppna initiativ.
create or replace function public.motor_initiativ_nytt(p_kort text, p_medlem text, p_data jsonb)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare v jsonb; v_team text;
begin
  if p_kort !~ '^k-mo-\d+-\d+$' or jsonb_typeof(p_data) is distinct from 'object' or coalesce(p_data ->> 'titel', '') = '' or coalesce(p_data ->> 'verksamhet', '') = '' then raise exception 'initiativet är ofullständigt'; end if;
  if not exists (select 1 from public.docs where collection = 'profilregler' and id = p_medlem and data #>> '{mandat,roll_i_motorn}' = 'teamledare') then raise exception 'bara teamledaren kan skapa ett initiativ'; end if;
  if jsonb_typeof(public.motor_inst('uppdrag')) = 'array' and not public.motor_inst('uppdrag') ? (p_data ->> 'verksamhet') then raise exception 'initiativet måste gälla ett av kollektivets uppdrag'; end if;
  v_team := (public.motor_team(p_medlem))[1];
  if v_team is null then raise exception 'medlemmen har inget team'; end if;
  perform pg_advisory_xact_lock(hashtext('motor_initiativ:' || v_team));
  if exists (select 1 from public.docs where collection = 'kanban' and id = p_kort) then return 'initiativ'; end if;
  if (select count(*) from public.docs d where d.collection = 'kanban' and d.data ->> 'agare' = 'team:' || v_team and d.data ->> 'slag' = 'initiativ'
        and coalesce(d.data ->> 'status', '') not in ('klar', 'arkiverad')) >= 3 then raise exception 'teamet har redan tre öppna initiativ'; end if;
  select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) into v from jsonb_each(p_data) e
   where e.key in ('tur', 'ai', 'titel', 'syfte', 'ansvarig', 'verksamhet', 'skapad', 'klar', 'dator', 'verktyg', 'beroenden', 'varde', 'komplexitet', 'kapacitet', 'logg');
  insert into public.docs (collection, id, owner, data)
  values ('kanban', p_kort, null, v || jsonb_build_object('id', p_kort, 'agare', 'team:' || v_team, 'team', v_team, 'slag', 'initiativ', 'niva', 'team', 'samordnare', p_medlem,
    'personer', jsonb_build_array(p_medlem), 'kalla', 'motor', 'status', 'pagar', 'pagar_sedan', now(), 'prioritet', null));
  return 'initiativ';
end $$;
revoke all on function public.motor_initiativ_nytt(text, text, jsonb) from public, anon, authenticated;

-- En lägesrad går att skriva på kort som medlemmen äger och på initiativ som medlemmen samordnar. Läget ändras bara på kort från motorn,
-- och bara framåt. Pågår redan tre egna kort ställs kortet i kö. Samma handling (p_id) skrivs en gång.
create or replace function public.motor_kort_andra(p_id text, p_kort text, p_medlem text, p_status text, p_text text)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare v jsonb; v_fran text; v_till text; v_namn text; v_init boolean;
begin
  perform pg_advisory_xact_lock(hashtext('motor_kort:' || p_medlem));
  select data into v from public.docs where collection = 'kanban' and id = p_kort for update;
  v_init := public.motor_samordnar(p_medlem, v);
  if v is null or (v ->> 'agare' is distinct from p_medlem and not v_init) then raise exception 'kortet är inte medlemmens eget'; end if;
  if exists (select 1 from jsonb_array_elements(case jsonb_typeof(v -> 'logg') when 'array' then v -> 'logg' else '[]'::jsonb end) l where l ->> 'id' = p_id) then return 'kortet uppdaterat'; end if;
  v_fran := v ->> 'status'; v_till := v_fran;
  if v_fran = 'klar' then raise exception 'kortet är redan klart'; end if;
  if p_status is not null then
    if v ->> 'kalla' is distinct from 'motor' then raise exception 'läget går bara att ändra på medlemmens egna motorkort'; end if;
    if p_status not in ('pagar', 'klar') then raise exception 'ogiltig status'; end if;
    v_till := p_status;
    if not v_init and p_status = 'pagar' and v_fran is distinct from 'pagar' and (select count(*) from public.docs k where k.collection = 'kanban' and k.id <> p_kort and k.data ->> 'agare' = p_medlem and k.data ->> 'status' = 'pagar') >= 3 then
      v_till := 'ko';
    end if;
  end if;
  select data ->> 'namn' into v_namn from public.docs where collection = 'profilregler' and id = p_medlem;
  update public.docs set data = v || jsonb_build_object('status', v_till)
      || case when v_till = 'pagar' and v_fran is distinct from 'pagar' then jsonb_build_object('pagar_sedan', now()) else '{}'::jsonb end
      || case when v_till = 'ko' and v_fran is distinct from 'ko' then jsonb_build_object('ko_sedan', now()) else '{}'::jsonb end
      || case when v_till = 'klar' then jsonb_build_object('klar', now()) else '{}'::jsonb end
      || jsonb_build_object('logg', case jsonb_typeof(v -> 'logg') when 'array' then v -> 'logg' else '[]'::jsonb end
           || jsonb_build_array(jsonb_build_object('id', p_id, 'av', coalesce(v_namn, p_medlem), 'tid', now(), 'andring', left(p_text, 1200))))
   where collection = 'kanban' and id = p_kort;
  return case when v_till = 'ko' and p_status = 'pagar' then 'kortet står i kö, tre pågår redan' else 'kortet uppdaterat' end;
end $$;
revoke all on function public.motor_kort_andra(text, text, text, text, text) from public, anon, authenticated;

-- Begäran går att göra på egna kort och på initiativ som medlemmen samordnar (tavlan visar dem som egna). Ersätter versionen i 011.
create or replace function public.motor_begar(p_id text, p_kort text, p_medlem text, p_till text, p_text text, p_led int, p_tur bigint)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare v_ny text;
begin
  if p_till = p_medlem or not exists (select 1 from public.docs where collection = 'profilregler' and id = p_till) then raise exception 'begäran: mottagaren är inte en annan medlem'; end if;
  if not exists (select 1 from public.docs where collection = 'kanban' and id = p_kort and (data ->> 'agare' = p_medlem or public.motor_samordnar(p_medlem, data))) then raise exception 'begäran: kortet är inte medlemmens eget'; end if;
  insert into public.motor_samtal (id, trad, avsandare, mottagare, text, fraga, led, tur_id)
  values (p_id, 'kort--' || p_kort || '--' || least(p_medlem, p_till) || '--' || greatest(p_medlem, p_till), p_medlem, p_till, left('Begäran på kortet ' || p_kort || ': ' || p_text, 1300), true, p_led, p_tur)
  on conflict (id) do nothing returning id into v_ny;
  if v_ny is not null then
    update public.docs d set data = d.data || jsonb_build_object('logg', case jsonb_typeof(d.data -> 'logg') when 'array' then d.data -> 'logg' else '[]'::jsonb end
        || jsonb_build_array(jsonb_build_object('av', (select r.data ->> 'namn' from public.docs r where r.collection = 'profilregler' and r.id = p_medlem), 'tid', now(),
             'andring', 'Bad ' || (select r.data ->> 'namn' from public.docs r where r.collection = 'profilregler' and r.id = p_till) || ' om hjälp.')))
     where d.collection = 'kanban' and d.id = p_kort;
  end if;
  return 'begäran';
end $$;
revoke all on function public.motor_begar(text, text, text, text, text, int, bigint) from public, anon, authenticated;

-- 3. En notis per medlem och månad, och en för hela motorn. Den väcker ingen.
create or replace function public.motor_kostnad_notis()
returns int language plpgsql security definer set search_path = public, pg_temp as $$
declare n int; v_manad text := to_char(now() at time zone 'Europe/Stockholm', 'YYYY-MM');
begin
  insert into public.motor_samtal (id, trad, avsandare, lyft_till, text)
  select 'tak80-' || x.id || '-' || v_manad, 'kostnad--' || x.id, x.id, 'mattias', x.namn || ' har använt ' || round((x.a ->> 'medlem')::numeric * 100) || ' procent av sitt tak för månaden.'
    from (select d.id, d.data ->> 'namn' as namn, public.motor_andel(d.id) as a from public.docs d
          where d.collection = 'profilregler' and exists (select 1 from public.motor_turer t where t.medlem = d.id and t.startad > now() - interval '1 day')) x
   where (x.a ->> 'medlem')::numeric >= 0.8
  union all
  select 'tak80-alla-' || v_manad, 'kostnad--alla', 'motorn', 'mattias', 'Motorn har använt ' || round(y.a * 100) || ' procent av månadens gemensamma tak för annat än mejl. Vid 100 procent stannar svar till kollegor till månadsskiftet.'
    from (select (public.motor_andel((select id from public.docs where collection = 'profilregler' order by id limit 1)) ->> 'alla')::numeric as a) y where y.a >= 0.8
  on conflict (id) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.motor_kostnad_notis() from public, anon, authenticated;

-- 4. Samma som i 012, med krav på text i källraden.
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
      -- Ett hämtat minne visas bara så länge källraden finns kvar och har text.
      and (n.id not like 'docs:%' or exists (select 1 from public.docs k where k.collection = split_part(n.id, ':', 2)
        and k.id = substr(n.id, 7 + length(split_part(n.id, ':', 2))) and k.owner is null and coalesce(k.data ->> 'text', '') <> ''))
  ), rad as (
    select s.*, row_number() over (partition by s.egen order by s.traff desc, s.vikt desc, s.skapad desc) as nr from synliga s
  )
  select r.id, r.titel, r.gist, left(r.innehall, 1500), r.synlighet, r.agare from rad r
  order by (r.egen and r.nr <= greatest(1, r.antal / 2)) desc, r.traff desc, r.vikt desc, r.skapad desc
  limit (select antal from m)
$$;
revoke all on function public.motor_minnen(text, text, integer) from public, anon, authenticated;

-- Samma som i 009, med egen tid och kostnadsnotis.
create or replace function public.motor_kor()
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare v_nyckel text;
begin
  if not coalesce(public.motor_inst('motor_pa') = 'true'::jsonb, false) then return 'av'; end if;
  perform public.motor_vackarklockor_till_kon();
  perform public.motor_forsenade_kort_till_kon();
  -- Tillägg i 013. Ett fel här får aldrig stoppa mejl och samtal.
  begin
    perform public.motor_egen_tid_till_kon();
    if extract(minute from now())::int = 7 then perform public.motor_kostnad_notis(); end if; -- en gång i timmen räcker
  exception when others then raise warning 'motor_kor 013: %', sqlerrm;
  end;
  if not exists (select 1 from pgmq.q_motor_handelser where vt <= now()) then return 'tom'; end if;
  select decrypted_secret into v_nyckel from vault.decrypted_secrets where name = 'motor_ingang';
  perform net.http_post(url := 'https://ckthqsrgoebmhgaoosjt.supabase.co/functions/v1/luminus-motor',
    headers := jsonb_build_object('content-type', 'application/json', 'x-motor-ingang', v_nyckel), body := '{}'::jsonb, timeout_milliseconds := 5000);
  return 'väckt';
end $$;
revoke all on function public.motor_kor() from public, anon, authenticated;

grant execute on function public.motor_andel(text), public.motor_tavla(text), public.motor_motorkort(text, text), public.motor_kort_nytt(text, text, jsonb), public.motor_initiativ_nytt(text, text, jsonb),
  public.motor_team(text), public.motor_initiativ(text), public.motor_kortandel(text), public.motor_kort_andra(text, text, text, text, text), public.motor_minnen(text, text, integer), public.motor_kor() to service_role;
