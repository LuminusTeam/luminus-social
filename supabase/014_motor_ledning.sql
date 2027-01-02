-- Barken: inte läst
-- Körd: nej
-- 014 Motorn, steg 4: teamens ledningsmöte varje vecka, större förslag till Etern och förstudier. Mattias 2027-01-02 kl. 05.51:
-- "Initiativ skapas av resp team på deras ledningsmöten varje vecka. Där kommer också förslag av större karaktär som skickas till
-- Etern för utvärdering. Förslagen levereras i form av kravspec, nyttoanalys och en simpel demo/presentation. På högsta ledningsnivå
-- fattas beslut om vilka det skall göras en första förstudie om med en kraftfull MVP och grafisk demonstrator. Förstudien skall kunna
-- presenteras inom en vecka på Varpens demotillfälle." Och om vem som beslutar: "Etern beslutar, jag kan stoppa".
--   1. Ledningsmötet: varje teamledare i piloten väcks en gång per vecka med händelsen ledningsmote. Avstängt (ledningsmote_pa = false)
--      tills Mattias säger till. Bara där kan initiativ skapas och större förslag skickas.
--   2. motor_forslag: större förslag med kravspec, nyttoanalys och demo. Tabellen är låst, som motor_samtal.
--   3. Etern beslutar: förstudie eller avslag. En förstudie blir ett kort som teamet äger, med frist vid Varpens demotillfälle.
--      Mattias får ett lyft vid varje förstudie och kan stoppa den (motor_forslag_stoppa, körs bara på hans ord).
-- Obs: motor_samordnar och motor_kor omdefinieras här. Körs 013 om efter den här filen återställs de gamla versionerna: då upphör
-- ledningsmötena och förstudier går inte att samordna. Kör i så fall den här filen igen.
-- Kör den här filen före funktionen luminus-motor. Feedbackrundan efter demon byggs i nästa steg. Ingen rad raderas. AI-skapat (B-051).
-- Direction, Ideas, text and design by MS, editing and generation by AI

insert into public.motor_installningar (nyckel, varde, andrad_av) values
  ('ledningsmote_pa', 'false', 'migration 014'),
  -- Veckodag enligt ISO (1 = måndag) och tidigaste klockslag, svensk tid.
  ('ledningsmote', '{"veckodag": 1, "fran": "09:00"}', 'migration 014'),
  -- Varpens demotillfälle (fredagsdemon, k-162).
  ('demo', '{"veckodag": 5, "tid": "13:00"}', 'migration 014'),
  -- Så många förstudier får pågå samtidigt i hela kollektivet.
  ('forstudier_hogst', '2', 'migration 014')
on conflict (nyckel) do nothing;

create table if not exists public.motor_forslag (
  id text primary key,
  skapad timestamptz not null default now(),
  team text not null,
  fran text not null,
  uppdrag text not null,
  titel text not null check (length(titel) between 1 and 200),
  kravspec text not null check (length(kravspec) between 1 and 2000),
  nytta text not null check (length(nytta) between 1 and 2000),
  demo text not null check (length(demo) between 1 and 2000),
  status text not null default 'skickat' check (status in ('skickat', 'forstudie', 'avslaget', 'stoppat', 'visat')),
  beslut_av text,
  beslut_text text,
  beslut_tid timestamptz,
  kort text,
  demo_tid timestamptz
);
alter table public.motor_forslag enable row level security;
revoke all on public.motor_forslag from anon, authenticated;
create index if not exists motor_forslag_team on public.motor_forslag (team, status);

-- Den som leder Etern i motorn utvärderar förslagen.
create or replace function public.motor_etern()
returns text language sql stable security definer set search_path = public, pg_temp as $$
  select d.id from public.docs d
   where d.collection = 'profilregler' and d.data #>> '{mandat,roll_i_motorn}' = 'teamledare' and (public.motor_team(d.id))[1] = 'Etern' and public.motor_ingar(d.id)
   order by d.id limit 1
$$;
revoke all on function public.motor_etern() from public, anon, authenticated;

-- Nästa demotillfälle som ligger minst två dygn bort, så att förstudien hinner göras. Det är aldrig mer än nio dygn dit.
create or replace function public.motor_demo_nasta(p_nu timestamptz default now())
returns timestamptz language sql stable security definer set search_path = public, pg_temp as $$
  select min(x.t) from (
    select ((date_trunc('day', p_nu at time zone 'Europe/Stockholm') + make_interval(days => g)
      + coalesce(nullif(public.motor_inst('demo') ->> 'tid', ''), '13:00')::time) at time zone 'Europe/Stockholm') as t
    from generate_series(0, 13) g
  ) x
  where extract(isodow from x.t at time zone 'Europe/Stockholm') = coalesce((public.motor_inst('demo') ->> 'veckodag')::int, 5)
    and x.t >= p_nu + interval '2 days'
$$;
revoke all on function public.motor_demo_nasta(timestamptz) from public, anon, authenticated;

-- En förstudie håller sin plats tills den har visats: när demotiden har passerat eller kortet är klart blir förslaget visat.
create or replace function public.motor_forstudier_visade()
returns int language plpgsql security definer set search_path = public, pg_temp as $$
declare n int;
begin
  update public.motor_forslag s set status = 'visat'
   where s.status = 'forstudie' and (s.demo_tid < now()
      or exists (select 1 from public.docs k where k.collection = 'kanban' and k.id = s.kort and k.data ->> 'status' in ('klar', 'arkiverad')));
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.motor_forstudier_visade() from public, anon, authenticated, service_role;

create or replace function public.motor_forstudier_pagar()
returns int language sql stable security definer set search_path = public, pg_temp as $$
  select count(*)::int from public.motor_forslag s
   where s.status = 'forstudie' and s.demo_tid >= now()
     and not exists (select 1 from public.docs k where k.collection = 'kanban' and k.id = s.kort and k.data ->> 'status' in ('klar', 'arkiverad'))
$$;
revoke all on function public.motor_forstudier_pagar() from public, anon, authenticated, service_role;

-- Ett förslag som väntar på Etern tas upp igen en gång per vardag, kl. 09–16, ett i taget: när Etern inte fanns, när turen föll,
-- eller när Etern avstod för att inga platser var lediga. Så länge alla platser är upptagna väcks ingen.
create or replace function public.motor_forslag_vack(p_nu timestamptz default now())
returns int language plpgsql security definer set search_path = public, pg_temp as $$
declare r record; n int := 0; v_nu timestamp := p_nu at time zone 'Europe/Stockholm'; v_etern text := public.motor_etern();
begin
  if v_etern is null or not coalesce(public.motor_inst('motor_pa') = 'true'::jsonb, false) or extract(isodow from v_nu) > 5 or v_nu::time < '09:00' or v_nu::time >= '16:00'
     or public.motor_forstudier_pagar() >= coalesce((public.motor_inst('forstudier_hogst') #>> '{}')::int, 2) then return 0; end if;
  for r in select s.id, s.team from public.motor_forslag s
           where s.status = 'skickat' and s.skapad < p_nu - interval '20 hours'
             and not exists (select 1 from public.motor_handelse_nycklar k where k.nyckel = 'forslag:' || s.id || ':' || v_nu::date::text)
             and not exists (select 1 from pgmq.q_motor_handelser q where q.message #>> '{kalla,id}' = s.id)
           order by s.skapad limit 1 loop
    perform public.motor_lagg_i_kon(jsonb_build_object('typ', 'forslag', 'orsak', 'större förslag från ' || r.team || ' väntar på beslut', 'mottagare', v_etern, 'led', 1,
      'kalla', jsonb_build_object('collection', 'motor_forslag', 'id', r.id)), 'forslag:' || r.id || ':' || v_nu::date::text);
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.motor_forslag_vack(timestamptz) from public, anon, authenticated, service_role;

-- 1. Ledningsmötet. En teamledare i taget, en gång per ledare och vecka, på mötesdagen från angivet klockslag till kl. 16.
create or replace function public.motor_ledningsmote_till_kon(p_nu timestamptz default now())
returns int language plpgsql security definer set search_path = public, pg_temp as $$
declare r record; n int := 0; v_nu timestamp := p_nu at time zone 'Europe/Stockholm'; v_vecka text := to_char(p_nu at time zone 'Europe/Stockholm', 'IYYY-IW');
begin
  if not coalesce(public.motor_inst('motor_pa') = 'true'::jsonb and public.motor_inst('ledningsmote_pa') = 'true'::jsonb, false)
     or extract(isodow from v_nu) <> coalesce((public.motor_inst('ledningsmote') ->> 'veckodag')::int, 1)
     or v_nu::time < coalesce(nullif(public.motor_inst('ledningsmote') ->> 'fran', ''), '09:00')::time or v_nu::time >= '16:00' then return 0; end if;
  for r in select d.id, (public.motor_team(d.id))[1] as team from public.docs d
           where d.collection = 'profilregler' and d.data #>> '{mandat,roll_i_motorn}' = 'teamledare' and public.motor_ingar(d.id) and not public.motor_pausad(d.id)
             and (public.motor_team(d.id))[1] is not null
             and not exists (select 1 from public.motor_handelse_nycklar k where k.nyckel = 'ledningsmote:' || d.id || ':' || v_vecka)
           order by d.id limit 1 loop
    perform public.motor_lagg_i_kon(jsonb_build_object('typ', 'ledningsmote', 'orsak', r.team || 's ledningsmöte, vecka ' || right(v_vecka, 2), 'mottagare', r.id, 'led', 1),
      'ledningsmote:' || r.id || ':' || v_vecka);
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.motor_ledningsmote_till_kon(timestamptz) from public, anon, authenticated;

-- Underlaget till mötet: medlemmarnas senaste förslag (R25), teamets större förslag och nästa demotillfälle.
create or replace function public.motor_ledning_underlag(p_medlem text)
returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  with t as (select (public.motor_team(p_medlem))[1] as team)
  select jsonb_build_object(
    'team', t.team,
    'medlemmar', (select count(*) from public.docs m where m.collection = 'profilregler' and t.team = any (public.motor_team(m.id))),
    'forslag', coalesce((select jsonb_agg(x) from (
        select f.data ->> 'person' as person, f.data ->> 'datum' as datum, f.data ->> 'status' as status, left(f.data ->> 'text', 300) as text
        from public.docs f
        where f.collection = 'forslag' and f.owner is null and coalesce(f.data ->> 'text', '') <> ''
          and exists (select 1 from public.docs m where m.collection = 'profilregler' and m.id = f.data ->> 'person' and t.team = any (public.motor_team(m.id)))
        order by f.data ->> 'datum' desc nulls last, f.id limit 8) x), '[]'::jsonb),
    'storforslag', coalesce((select jsonb_agg(y) from (
        select s.id, s.titel, s.uppdrag, s.status, left(s.beslut_text, 300) as beslut from public.motor_forslag s where s.team = t.team order by s.skapad desc limit 5) y), '[]'::jsonb),
    'demo', public.motor_demo_nasta())
  from t
$$;
revoke all on function public.motor_ledning_underlag(text) from public, anon, authenticated;

-- 2. Nytt större förslag. Bara teamledaren, bara till ett av uppdragen, högst två obesvarade per team. Etern skickar inga egna, eftersom
-- Etern utvärderar. Samma förslag (p_id) skapas en gång. Etern väcks av händelsen forslag.
create or replace function public.motor_forslag_nytt(p_id text, p_medlem text, p_data jsonb)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare v_team text; v_etern text := public.motor_etern();
begin
  if p_id !~ '^fs-mo-\d+-\d+$' or jsonb_typeof(p_data) is distinct from 'object' or coalesce(p_data ->> 'titel', '') = '' or coalesce(p_data ->> 'kravspec', '') = ''
     or coalesce(p_data ->> 'nytta', '') = '' or coalesce(p_data ->> 'demo', '') = '' then raise exception 'förslaget är ofullständigt: titel, kravspec, nyttoanalys och demo krävs'; end if;
  if not exists (select 1 from public.docs where collection = 'profilregler' and id = p_medlem and data #>> '{mandat,roll_i_motorn}' = 'teamledare') then raise exception 'bara teamledaren kan skicka ett större förslag'; end if;
  if jsonb_typeof(public.motor_inst('uppdrag')) is distinct from 'array' or not public.motor_inst('uppdrag') ? (p_data ->> 'verksamhet') then raise exception 'förslaget måste gälla ett av kollektivets uppdrag'; end if;
  v_team := (public.motor_team(p_medlem))[1];
  if v_team is null then raise exception 'medlemmen har inget team'; end if;
  if p_medlem = v_etern then raise exception 'Etern utvärderar förslagen och skickar inga egna'; end if;
  perform pg_advisory_xact_lock(hashtext('motor_forslag:' || v_team));
  if exists (select 1 from public.motor_forslag where id = p_id) then return 'förslag till Etern'; end if;
  if (select count(*) from public.motor_forslag where team = v_team and status = 'skickat') >= 2 then raise exception 'teamet har redan två förslag som väntar på Etern'; end if;
  insert into public.motor_forslag (id, team, fran, uppdrag, titel, kravspec, nytta, demo)
  values (p_id, v_team, p_medlem, p_data ->> 'verksamhet', left(p_data ->> 'titel', 200), left(p_data ->> 'kravspec', 2000), left(p_data ->> 'nytta', 2000), left(p_data ->> 'demo', 2000));
  if v_etern is not null then
    perform public.motor_lagg_i_kon(jsonb_build_object('typ', 'forslag', 'orsak', 'större förslag från ' || v_team, 'mottagare', v_etern, 'led', 1,
      'kalla', jsonb_build_object('collection', 'motor_forslag', 'id', p_id)), 'forslag:' || p_id);
  end if;
  return 'förslag till Etern';
end $$;
revoke all on function public.motor_forslag_nytt(text, text, jsonb) from public, anon, authenticated;

-- Förslaget kan läsas av den som skickade det och av den som leder Etern.
create or replace function public.motor_forslag_las(p_forslag text, p_medlem text)
returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select to_jsonb(s) || jsonb_build_object('pagaende', public.motor_forstudier_pagar(),
      'hogst', coalesce((public.motor_inst('forstudier_hogst') #>> '{}')::int, 2), 'demo_nasta', public.motor_demo_nasta())
  from public.motor_forslag s where s.id = p_forslag and p_medlem in (s.fran, public.motor_etern())
$$;
revoke all on function public.motor_forslag_las(text, text) from public, anon, authenticated;

-- En förstudie samordnas av den som skickade förslaget eller av teamets ledare, som ett initiativ.
create or replace function public.motor_samordnar(p_medlem text, p_kort jsonb)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(p_kort ->> 'slag' in ('initiativ', 'forstudie') and p_kort ->> 'kalla' = 'motor' and (p_kort ->> 'samordnare' = p_medlem
    or (p_kort ->> 'agare' = 'team:' || (public.motor_team(p_medlem))[1]
      and exists (select 1 from public.docs r where r.collection = 'profilregler' and r.id = p_medlem and r.data #>> '{mandat,roll_i_motorn}' = 'teamledare'))), false)
$$;
revoke all on function public.motor_samordnar(text, jsonb) from public, anon, authenticated;

-- 3. Eterns beslut. Bara den som leder Etern, bara en gång per förslag. En förstudie blir ett kort som teamet äger, med frist vid
-- nästa demotillfälle. Kortet är offentligt och får bara titel och uppdrag, inte förslagets text. Mattias får ett lyft och kan stoppa.
create or replace function public.motor_forslag_beslut(p_id text, p_forslag text, p_medlem text, p_beslut text, p_text text, p_led int, p_tur bigint)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare s public.motor_forslag; v_demo timestamptz; v_kort text; v_namn text; v_dag text;
begin
  if p_medlem is distinct from public.motor_etern() then raise exception 'bara den som leder Etern beslutar om förslag'; end if;
  if p_beslut not in ('forstudie', 'avsla') or coalesce(trim(p_text), '') = '' then raise exception 'beslutet kräver forstudie eller avsla och ett skäl'; end if;
  perform pg_advisory_xact_lock(hashtext('motor_forstudie'));
  select * into s from public.motor_forslag where id = p_forslag for update;
  if s.id is null then raise exception 'förslaget finns inte'; end if;
  if s.status <> 'skickat' then return 'förslaget är redan avgjort'; end if;
  select data ->> 'namn' into v_namn from public.docs where collection = 'profilregler' and id = p_medlem;
  if p_beslut = 'avsla' then
    update public.motor_forslag set status = 'avslaget', beslut_av = p_medlem, beslut_text = left(p_text, 1200), beslut_tid = now() where id = p_forslag;
    insert into public.motor_samtal (id, trad, avsandare, mottagare, text, led, tur_id)
    values (p_id, 'forslag--' || p_forslag, p_medlem, s.fran, left('Etern har avslagit förslaget ' || s.titel || '. Skäl: ' || p_text, 1300), p_led, p_tur) on conflict (id) do nothing;
    return 'förslaget avslaget';
  end if;
  perform public.motor_forstudier_visade();
  if public.motor_forstudier_pagar() >= coalesce((public.motor_inst('forstudier_hogst') #>> '{}')::int, 2) then
    raise exception 'det pågår redan så många förstudier som ryms, avslå eller vänta';
  end if;
  v_demo := public.motor_demo_nasta(); v_kort := 'k-' || p_forslag; v_dag := to_char(v_demo at time zone 'Europe/Stockholm', 'YYYY-MM-DD');
  insert into public.docs (collection, id, owner, data)
  values ('kanban', v_kort, null, jsonb_build_object('id', v_kort, 'titel', 'Förstudie: ' || s.titel, 'syfte', 'MVP och grafisk demonstrator till Varpens demotillfälle ' || v_dag || '.',
    'agare', 'team:' || s.team, 'team', s.team, 'slag', 'forstudie', 'niva', 'team', 'samordnare', s.fran, 'personer', jsonb_build_array(s.fran), 'kalla', 'motor',
    'status', 'pagar', 'pagar_sedan', now(), 'skapad', now(), 'forfaller', v_dag, 'verksamhet', s.uppdrag, 'forslag', p_forslag, 'prioritet', null, 'tur', p_tur,
    'ai', 'Direction, Ideas, text and design by MS, editing and generation by AI',
    'logg', jsonb_build_array(jsonb_build_object('av', coalesce(v_namn, p_medlem), 'tid', now(), 'andring', 'Etern beslutade om förstudie.'))))
  on conflict (collection, id) do nothing;
  update public.motor_forslag set status = 'forstudie', beslut_av = p_medlem, beslut_text = left(p_text, 1200), beslut_tid = now(), kort = v_kort, demo_tid = v_demo where id = p_forslag;
  insert into public.motor_samtal (id, trad, avsandare, mottagare, text, led, tur_id)
  values (p_id, 'forslag--' || p_forslag, p_medlem, s.fran, left('Etern har beslutat om en förstudie av ' || s.titel || ': en MVP och en grafisk demonstrator som visas på Varpens demo ' || v_dag
    || '. Kortet ' || v_kort || ' är teamets. Skäl: ' || p_text, 1300), p_led, p_tur) on conflict (id) do nothing;
  insert into public.motor_samtal (id, trad, avsandare, lyft_till, text, led, tur_id)
  values (p_id || '-lyft', 'forslag--' || p_forslag, p_medlem, 'mattias', left('Etern har beslutat om en förstudie: ' || s.titel || ' (' || s.team || ', ' || s.uppdrag || '). Den visas på Varpens demo ' || v_dag
    || '. Skäl: ' || p_text || ' Du kan stoppa den.', 1300), p_led, p_tur) on conflict (id) do nothing;
  return 'förstudie beslutad';
end $$;
revoke all on function public.motor_forslag_beslut(text, text, text, text, text, int, bigint) from public, anon, authenticated;

-- Mattias stoppar en förstudie. Körs bara på hans ord, aldrig av motorn: funktionen ges inte till service_role.
create or replace function public.motor_forslag_stoppa(p_forslag text, p_text text)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare s public.motor_forslag;
begin
  select * into s from public.motor_forslag where id = p_forslag for update;
  if s.id is null then raise exception 'förslaget finns inte'; end if;
  if s.status = 'stoppat' then return 'redan stoppad'; end if;
  if s.status <> 'forstudie' then raise exception 'bara en pågående förstudie kan stoppas'; end if;
  update public.motor_forslag set status = 'stoppat', beslut_text = left(coalesce(beslut_text, '') || ' Stoppad av Mattias: ' || coalesce(p_text, ''), 1200) where id = p_forslag;
  update public.docs d set data = d.data || jsonb_build_object('status', 'arkiverad', 'logg', case jsonb_typeof(d.data -> 'logg') when 'array' then d.data -> 'logg' else '[]'::jsonb end
      || jsonb_build_array(jsonb_build_object('av', 'Mattias Seger', 'tid', now(), 'andring', 'Förstudien stoppades.')))
   where d.collection = 'kanban' and d.id = s.kort;
  insert into public.motor_samtal (id, trad, avsandare, mottagare, text)
  values ('stopp-' || p_forslag, 'forslag--' || p_forslag, 'motorn', s.fran, left('Mattias har stoppat förstudien av ' || s.titel || '. ' || coalesce(p_text, ''), 1300)) on conflict (id) do nothing;
  return 'förstudien stoppad';
end $$;
revoke all on function public.motor_forslag_stoppa(text, text) from public, anon, authenticated, service_role;

-- Samma som i 013, med ledningsmötet.
create or replace function public.motor_kor()
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare v_nyckel text;
begin
  if not coalesce(public.motor_inst('motor_pa') = 'true'::jsonb, false) then return 'av'; end if;
  perform public.motor_vackarklockor_till_kon();
  perform public.motor_forsenade_kort_till_kon();
  -- Tillägg i 013 och 014. Ett fel här får aldrig stoppa mejl och samtal.
  begin
    perform public.motor_egen_tid_till_kon();
    if extract(minute from now())::int = 7 then perform public.motor_kostnad_notis(); end if; -- en gång i timmen räcker
  exception when others then raise warning 'motor_kor 013: %', sqlerrm;
  end;
  begin
    perform public.motor_ledningsmote_till_kon();
    if extract(minute from now())::int = 7 then perform public.motor_forstudier_visade(); end if;
    perform public.motor_forslag_vack();
  exception when others then raise warning 'motor_kor 014: %', sqlerrm;
  end;
  if not exists (select 1 from pgmq.q_motor_handelser where vt <= now()) then return 'tom'; end if;
  select decrypted_secret into v_nyckel from vault.decrypted_secrets where name = 'motor_ingang';
  perform net.http_post(url := 'https://ckthqsrgoebmhgaoosjt.supabase.co/functions/v1/luminus-motor',
    headers := jsonb_build_object('content-type', 'application/json', 'x-motor-ingang', v_nyckel), body := '{}'::jsonb, timeout_milliseconds := 5000);
  return 'väckt';
end $$;
revoke all on function public.motor_kor() from public, anon, authenticated;

grant execute on function public.motor_ledning_underlag(text), public.motor_forslag_nytt(text, text, jsonb), public.motor_forslag_las(text, text),
  public.motor_forslag_beslut(text, text, text, text, text, int, bigint), public.motor_kor() to service_role;
