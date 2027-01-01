-- Barken: Fristående AI-granskare, 2027-01-01
-- Körd: 2027-01-01
-- 009 Motorn för Vretas medlemmar v2.0, steg 2 och 3 (kravspec v3 och gapanalysen 2027-01-01) och mejl för alla 112.
-- Mattias 2027-01-01: "Ja, bygg motorn", "Fortsätt med ai-motorn" och "Öppna upp så att alla kan mejla och ta emot mejl".
-- Körs först efter hans ok (kod i drift kräver ok). Inget startar av sig självt: huvudbrytaren motor_pa och
-- mejl_pa är av, och inget cron-jobb skapas här (det gör 010_motor_start.sql efter ok).
-- Innehåll:
--   1–2. Varje händelse läggs i kön en gång (M05).
--   3. motor_las, motor_arkivera och motor_skjut_upp: motorns väg till kön.
--   4. motor_minnen: egna minnen bara för ägaren (M09 del 2).
--   5. motor_samtal (M10) och motor_mejl: egna låsta tabeller. De ligger inte i docs, för docs kan läsas av vem som helst.
--   6. Vem som får köra och mejla: pilot, paus (M21) och mejl för alla medlemmar i registret.
--   7. motor_borja_tur och motor_reservera: en tur per händelse, tre försök (M24) och kostnadstak före anropet (M22).
--   8. Mejl in och ut: sortering till rätt medlem, gräns per dygn (M31), skydd mot slingor och avregistrering.
--   9. Väckning från kommentarer mellan medlemmar och ändrade kort (M01, M02).
--  10. Väckarklockor och försenade kort (M03, M04).
--  11. Hemlig nyckel för motorns ingång. Den skapas i databasen och visas aldrig.
-- Alla funktioner är security definer med fast search_path och stängda för public, anon och authenticated.
-- Ingen rad raderas. AI-skapat (B-051).
-- Direction, Ideas, text and design by MS, editing and generation by AI

insert into public.motor_installningar (nyckel, varde, andrad_av) values
  ('mejl_pa', 'false', 'migration 009'),
  ('mejl_forsta_kontakt', '"ok_kravs"', 'migration 009'),
  ('mejl_per_motpart_dygn', '5', 'migration 009'),
  ('mejl_totalt_dygn', '200', 'migration 009'),
  ('modelltak_totalt_usd_manad', '50', 'migration 009')
on conflict (nyckel) do nothing;

create or replace function public.motor_inst(p_nyckel text)
returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select i.varde from public.motor_installningar i where i.nyckel = p_nyckel
$$;
revoke all on function public.motor_inst(text) from public, anon, authenticated;

-- 1. Nycklar för engångshändelser
create table if not exists public.motor_handelse_nycklar (
  nyckel text primary key,
  skapad timestamptz not null default now()
);
alter table public.motor_handelse_nycklar enable row level security;
revoke all on public.motor_handelse_nycklar from anon, authenticated;

-- 2. Lägg i kön (en gång per nyckel)
create or replace function public.motor_lagg_i_kon(p_handelse jsonb, p_nyckel text, p_fordrojning_s int default 0)
returns bigint language plpgsql security definer set search_path = public, pg_temp as $$
declare v_ny text;
begin
  if p_nyckel is null or p_handelse ->> 'mottagare' is null then return null; end if;
  insert into public.motor_handelse_nycklar (nyckel) values (p_nyckel) on conflict do nothing returning nyckel into v_ny;
  if v_ny is null then return null; end if;
  return pgmq.send('motor_handelser', p_handelse || jsonb_build_object('nyckel', p_nyckel), greatest(0, coalesce(p_fordrojning_s, 0)));
end $$;
revoke all on function public.motor_lagg_i_kon(jsonb, text, int) from public, anon, authenticated;

-- 3. Läs och arkivera
create or replace function public.motor_las(p_antal int default 5, p_synlighet_s int default 300)
returns table (msg_id bigint, read_ct int, message jsonb)
language sql security definer set search_path = public, pg_temp as $$
  select m.msg_id, m.read_ct, m.message from pgmq.read('motor_handelser', least(greatest(p_synlighet_s, 30), 900), least(greatest(p_antal, 1), 20)) m
$$;
revoke all on function public.motor_las(int, int) from public, anon, authenticated;

create or replace function public.motor_arkivera(p_msg_id bigint)
returns boolean language sql security definer set search_path = public, pg_temp as $$
  select pgmq.archive('motor_handelser', p_msg_id)
$$;
revoke all on function public.motor_arkivera(bigint) from public, anon, authenticated;

create or replace function public.motor_skjut_upp(p_msg_id bigint, p_sekunder int)
returns void language sql security definer set search_path = public, pg_temp as $$
  select pgmq.set_vt('motor_handelser', p_msg_id, least(greatest(p_sekunder, 30), 86400))
$$;
revoke all on function public.motor_skjut_upp(bigint, int) from public, anon, authenticated;

-- 4. Minnen som medlemmen får läsa: organisationens, det egna teamets och de egna.
create or replace function public.motor_minnen(p_medlem text, p_sok text, p_antal int default 8)
returns table (id text, titel text, gist text, innehall text, synlighet text, agare text)
language sql stable security definer set search_path = public, pg_temp as $$
  with m as (
    select d.data -> 'team' as team from public.docs d where d.collection = 'profilregler' and d.id = p_medlem
  )
  select n.id, n.titel, n.gist, left(n.innehall, 1500), n.synlighet, n.agare
  from public.minne n
  where exists (select 1 from m)
    and (n.synlighet = 'organisation'
      or (n.synlighet = 'egen' and n.agare = p_medlem)
      or (n.synlighet = 'team' and exists (select 1 from m, jsonb_array_elements_text(m.team) t where t = any (n.team))))
  order by ts_rank(n.fts, websearch_to_tsquery('swedish', coalesce(p_sok, ''))) desc, n.vikt desc, n.skapad desc
  limit least(greatest(p_antal, 1), 20)
$$;
revoke all on function public.motor_minnen(text, text, int) from public, anon, authenticated;

-- 5. Samtal mellan medlemmar och mejl. Låsta: bara service role når dem.
create table if not exists public.motor_samtal (
  id text primary key,
  skapad timestamptz not null default now(),
  trad text not null,
  avsandare text not null,
  mottagare text,
  lyft_till text check (lyft_till in ('teamledare', 'hiven', 'mattias')),
  team text[] not null default '{}',
  text text not null check (length(text) between 1 and 4000),
  fraga boolean not null default false,
  led int not null default 1,
  tur_id bigint references public.motor_turer (id),
  check (mottagare is not null or lyft_till is not null)
);
alter table public.motor_samtal enable row level security;
revoke all on public.motor_samtal from anon, authenticated;
create index if not exists motor_samtal_trad on public.motor_samtal (trad, skapad desc);

create table if not exists public.motor_mejl (
  id text primary key,
  skapad timestamptz not null default now(),
  riktning text not null check (riktning in ('in', 'ut')),
  medlem text not null,
  motpart text not null check (motpart = lower(motpart) and motpart ~ '^[^@\s<>,;]+@[^@\s<>,;]+\.[a-z]{2,}$'),
  amne text not null default '',
  text text not null default '',
  html text,
  resend_id text,
  message_id text,
  svar_pa text,
  status text not null check (status in ('mottaget', 'autosvar', 'osaker', 'vantar', 'skickas', 'skickat', 'vantar_ok', 'stoppat', 'fel')),
  skal text,
  hamtad timestamptz,
  skickad timestamptz,
  tur_id bigint references public.motor_turer (id),
  unique (resend_id, medlem)
);
alter table public.motor_mejl enable row level security;
revoke all on public.motor_mejl from anon, authenticated;
create index if not exists motor_mejl_motpart on public.motor_mejl (motpart, medlem, skapad desc);
create index if not exists motor_mejl_att_skicka on public.motor_mejl (skapad) where status in ('vantar', 'skickas');

create table if not exists public.motor_mejl_sparr (
  motpart text primary key check (motpart = lower(motpart)),
  skal text not null,
  skapad timestamptz not null default now()
);
alter table public.motor_mejl_sparr enable row level security;
revoke all on public.motor_mejl_sparr from anon, authenticated;

-- 6. Vem får köra
create or replace function public.motor_pausad(p_medlem text)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from public.motor_paus p
    where p.havd is null
      and (p.omfang = 'alla'
           or (p.omfang = 'medlem' and p.mal = p_medlem)
           or (p.omfang = 'team' and exists (
                 select 1 from public.docs d where d.collection = 'profilregler' and d.id = p_medlem
                   and d.data -> 'team' ? p.mal))))
$$;
revoke all on function public.motor_pausad(text) from public, anon, authenticated;

-- Mejl är öppet för alla medlemmar i registret (Mattias 2027-01-01), även dem som inte ingår i piloten.
create or replace function public.motor_far_mejla(p_medlem text)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(public.motor_inst('motor_pa') = 'true'::jsonb, false)
     and coalesce(public.motor_inst('mejl_pa') = 'true'::jsonb, false)
     and exists (select 1 from public.docs d where d.collection = 'profilregler' and d.id = p_medlem and d.data ->> 'epost' is not null)
     and not public.motor_pausad(p_medlem)
$$;
revoke all on function public.motor_far_mejla(text) from public, anon, authenticated;

-- 7. En tur per händelse. Svar: {tur} att köra, {skjut_upp} vid paus, {arkivera} när händelsen är färdigbehandlad.
create or replace function public.motor_borja_tur(p_msg_id bigint, p_handelse jsonb)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_medlem text := p_handelse ->> 'mottagare';
  v_far boolean;
  v_fel int;
  v_id bigint;
begin
  if v_medlem is null then return jsonb_build_object('arkivera', 'mottagare saknas'); end if;
  perform pg_advisory_xact_lock(hashtext('motor_tur:' || p_msg_id));
  if public.motor_pausad(v_medlem) then return jsonb_build_object('skjut_upp', 3600); end if;
  v_far := case when p_handelse ->> 'typ' = 'mejl' then public.motor_far_mejla(v_medlem) else public.motor_far_kora(v_medlem) end;
  if exists (select 1 from public.motor_turer where handelse_id = p_msg_id and medlem = v_medlem and utfall in ('klar', 'vantar_ok', 'stoppad')) then
    return jsonb_build_object('arkivera', 'redan gjord');
  end if;
  if not coalesce(public.motor_inst('motor_pa') = 'true'::jsonb, false)
     or (p_handelse ->> 'typ' = 'mejl' and not coalesce(public.motor_inst('mejl_pa') = 'true'::jsonb, false)) then
    return jsonb_build_object('skjut_upp', 3600); -- avstängt: händelsen ligger kvar, den försvinner inte
  end if;
  if not v_far then
    insert into public.motor_turer (medlem, handelse_id, handelse, orsak, led, utfall, fel, klar)
    values (v_medlem, p_msg_id, p_handelse, coalesce(p_handelse ->> 'orsak', p_handelse ->> 'typ', 'okänd'), greatest(1, coalesce((p_handelse ->> 'led')::int, 1)), 'stoppad', 'motorn är av eller medlemmen ingår inte', now());
    return jsonb_build_object('arkivera', 'får inte köra');
  end if;
  -- En tur som dog mitt i (funktionen föll) räknas som ett misslyckat försök. Händelsen försvinner inte (M24).
  if exists (select 1 from public.motor_turer where handelse_id = p_msg_id and medlem = v_medlem and utfall = 'pagar' and startad > now() - interval '5 minutes') then
    return jsonb_build_object('skjut_upp', 120);
  end if;
  update public.motor_turer set utfall = 'fel', fel = 'turen avbröts', klar = now()
   where handelse_id = p_msg_id and medlem = v_medlem and utfall = 'pagar';
  select count(*) into v_fel from public.motor_turer where handelse_id = p_msg_id and medlem = v_medlem and utfall = 'fel';
  if v_fel >= coalesce((public.motor_inst('max_forsok') #>> '{}')::int, 3) then return jsonb_build_object('arkivera', 'för många försök'); end if;
  insert into public.motor_turer (medlem, handelse_id, handelse, orsak, led, forsok)
  values (v_medlem, p_msg_id, p_handelse, coalesce(p_handelse ->> 'orsak', p_handelse ->> 'typ', 'okänd'), greatest(1, coalesce((p_handelse ->> 'led')::int, 1)), v_fel + 1)
  returning id into v_id;
  return jsonb_build_object('tur', v_id, 'forsok', v_fel + 1);
end $$;
revoke all on function public.motor_borja_tur(bigint, jsonb) from public, anon, authenticated;

-- Reserverar den högsta möjliga kostnaden innan modellen anropas (M22). Låset gör att två turer inte kan passera taket ihop.
create or replace function public.motor_reservera(p_tur bigint, p_hogst_usd numeric)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare v_medlem text; v_roll text; v_tak numeric; v_summa numeric; v_alla numeric;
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
  if v_summa + p_hogst_usd > v_tak or v_alla + p_hogst_usd > coalesce((public.motor_inst('modelltak_totalt_usd_manad') #>> '{}')::numeric, 0) then return false; end if;
  update public.motor_turer set kostnad_usd = p_hogst_usd where id = p_tur;
  return true;
end $$;
revoke all on function public.motor_reservera(bigint, numeric) from public, anon, authenticated;

-- 8a. Mejl in. Anropas av postgången med ett mottaget mejl. Lägger det hos rätt medlem och väcker hen.
create or replace function public.motor_mejl_in(p jsonb)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare
  r record;
  v_motpart text := lower(trim(p ->> 'fran'));
  v_amne text := left(coalesce(p ->> 'amne', ''), 300);
  v_text text := left(coalesce(p ->> 'text', ''), 20000);
  v_stopp text := '^\s*(stopp|stop|avregistrera|unsubscribe|sluta mejla|mejla mig inte)[\s.!]*(\n|$)';
  v_grund text := 'mottaget';
  v_skal text; v_status text; v_id text; v_ny text; v_ut text;
begin
  if coalesce(p ->> 'resend_id', '') = '' then return 'fel: resend_id saknas'; end if;
  if v_motpart is null or v_motpart !~ '^[^@\s<>,;]+@[^@\s<>,;]+\.[a-z]{2,}$' then return 'fel: avsändaren är ogiltig'; end if;
  -- Autosvar, studsar och våra egna adresser väcker ingen, så att två automater inte svarar varandra.
  if coalesce((p ->> 'autosvar')::boolean, false) or v_motpart ~ '^(no-?reply|mailer-daemon|postmaster|bounce)'
     or v_motpart like '%@vretacollective.com' or v_amne ~* '^\s*(ooo\M|out of office|autosvar|automatiskt svar|automatic reply|auto:|undeliver|delivery status)' then
    v_grund := 'autosvar';
  elsif not coalesce((p ->> 'akta')::boolean, false) then
    v_grund := 'osaker'; v_skal := 'avsändaren kunde inte styrkas';
  end if;
  -- Ett mejl till flera medlemmar läggs hos var och en, högst fem.
  for r in select d.id from public.docs d where d.collection = 'profilregler' and jsonb_typeof(p -> 'till') = 'array'
             and lower(d.data ->> 'epost') = any (select lower(trim(x)) from jsonb_array_elements_text(p -> 'till') x) order by d.id limit 5 loop
    v_status := v_grund; v_ny := null;
    v_id := 'in-' || md5((p ->> 'resend_id') || ':' || r.id);
    perform pg_advisory_xact_lock(hashtext('motor_mejl_in:' || v_motpart));
    -- En avsändare kan väcka tio turer per dygn. Resten sparas och syns, men kostar inget.
    if v_status = 'mottaget' and (select count(*) from public.motor_mejl m where m.motpart = v_motpart and m.riktning = 'in' and m.status = 'mottaget' and m.skapad > now() - interval '24 hours') >= 10 then
      v_status := 'osaker'; v_skal := 'fler än tio mejl på ett dygn';
    end if;
    insert into public.motor_mejl (id, riktning, medlem, motpart, amne, text, resend_id, message_id, svar_pa, status, skal)
    values (v_id, 'in', r.id, v_motpart, v_amne, v_text, p ->> 'resend_id', p ->> 'message_id', p ->> 'svar_pa', v_status, v_skal)
    on conflict do nothing returning id into v_ny;
    if v_ny is null then v_ut := concat_ws(', ', v_ut, 'redan mottaget'); continue; end if;
    if v_text ~* v_stopp or v_amne ~* v_stopp then
      insert into public.motor_mejl_sparr (motpart, skal) values (v_motpart, 'bad själv om det') on conflict do nothing;
      v_ut := concat_ws(', ', v_ut, 'spärrad på egen begäran'); continue;
    end if;
    if v_status = 'mottaget' then -- är mejlen avstängd väntar händelsen i kön tills den slås på
      perform public.motor_lagg_i_kon(jsonb_build_object('typ', 'mejl', 'orsak', 'mejl till dig', 'mottagare', r.id,
        'kalla', jsonb_build_object('collection', 'motor_mejl', 'id', v_id), 'led', 1), 'mejl:' || v_id);
    end if;
    v_ut := concat_ws(', ', v_ut, v_status || ': ' || r.id);
  end loop;
  return coalesce(v_ut, 'ingen medlem');
end $$;
revoke all on function public.motor_mejl_in(jsonb) from public, anon, authenticated;

-- 8b. Mejl ut. Motorn sätter avsändare och mottagare, aldrig modellen (M17). Ett svar går bara till den som skrev.
create or replace function public.motor_mejl_ut(p_id text, p_tur bigint, p_medlem text, p_svar_pa text, p_motpart text, p_amne text, p_text text, p_html text)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare v_in public.motor_mejl; v_motpart text; v_status text := 'vantar'; v_skal text;
begin
  -- Ett fel här gör turen misslyckad, så att händelsen ligger kvar i kön i stället för att se klar ut.
  if not public.motor_far_mejla(p_medlem) then raise exception 'mejlen är avstängd eller medlemmen pausad'; end if;
  if p_svar_pa is not null then
    select * into v_in from public.motor_mejl where id = p_svar_pa and riktning = 'in' and medlem = p_medlem;
    if v_in.id is null then raise exception 'mejlet tillhör inte medlemmen'; end if;
    v_motpart := v_in.motpart;
  else
    v_motpart := lower(trim(p_motpart));
  end if;
  if exists (select 1 from public.motor_mejl_sparr where motpart = v_motpart) then
    v_status := 'stoppat'; v_skal := 'mottagaren vill inte ha mejl';
  elsif p_svar_pa is null and coalesce(public.motor_inst('mejl_forsta_kontakt') #>> '{}', 'ok_kravs') <> 'fritt' then
    v_status := 'vantar_ok'; v_skal := 'nytt mejl som inte är ett svar';
  end if;
  insert into public.motor_mejl (id, riktning, medlem, motpart, amne, text, html, svar_pa, status, skal, tur_id)
  values (p_id, 'ut', p_medlem, v_motpart, left(coalesce(nullif(trim(p_amne), ''), case when v_in.amne ~* '^(re|sv):' then v_in.amne else 'Re: ' || coalesce(v_in.amne, '') end), 300),
          p_text, p_html, coalesce(v_in.message_id, null), v_status, v_skal, p_tur)
  on conflict (id) do nothing;
  return v_status;
end $$;
revoke all on function public.motor_mejl_ut(text, bigint, text, text, text, text, text, text) from public, anon, authenticated;

-- Hämtar mejl som får skickas nu. Gränserna räknas här, precis före sändningen. Det som inte ryms väntar till nästa dygn (M31).
create or replace function public.motor_mejl_hamta(p_antal int default 20)
returns table (id text, fran text, till text, amne text, text text, html text, svar_pa text)
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  r record;
  v_dygn timestamptz := date_trunc('day', now() at time zone 'Europe/Stockholm') at time zone 'Europe/Stockholm';
  v_per int := coalesce((public.motor_inst('externa_handlingar_per_dygn') #>> '{}')::int, 10);
  v_motp int := coalesce((public.motor_inst('mejl_per_motpart_dygn') #>> '{}')::int, 5);
  v_tot int := coalesce((public.motor_inst('mejl_totalt_dygn') #>> '{}')::int, 200);
  n int := 0;
begin
  perform pg_advisory_xact_lock(hashtext('motor_mejl_hamta'));
  -- Hämtade men aldrig kvitterade (postgången föll) lämnas ut igen. Resend känner igen idempotencyKey i 24 timmar,
  -- så samma mejl går inte två gånger. Äldre än 23 timmar stannar de i fellistan.
  for r in select m.* from public.motor_mejl m where m.riktning = 'ut' and m.status = 'skickas'
             and m.hamtad between now() - interval '23 hours' and now() - interval '30 minutes'
             and public.motor_far_mejla(m.medlem) and not exists (select 1 from public.motor_mejl_sparr s where s.motpart = m.motpart)
           order by m.skapad limit least(greatest(p_antal, 1), 50) loop
    n := n + 1;
    return query select r.id, (d.data ->> 'namn') || ' (AI-karaktär, Vreta Collective) <' || (d.data ->> 'epost') || '>', r.motpart, r.amne, r.text, r.html, r.svar_pa
      from public.docs d where d.collection = 'profilregler' and d.id = r.medlem;
  end loop;
  for r in select m.* from public.motor_mejl m where m.riktning = 'ut' and m.status = 'vantar' order by m.skapad for update loop
    exit when n >= least(greatest(p_antal, 1), 50);
    continue when not public.motor_far_mejla(r.medlem);
    if exists (select 1 from public.motor_mejl_sparr s where s.motpart = r.motpart) then
      update public.motor_mejl m set status = 'stoppat', skal = 'mottagaren vill inte ha mejl' where m.id = r.id; continue;
    end if;
    exit when (select count(*) from public.motor_mejl m where m.riktning = 'ut' and m.hamtad >= v_dygn) >= v_tot;
    continue when (select count(*) from public.motor_mejl m where m.riktning = 'ut' and m.medlem = r.medlem and m.hamtad >= v_dygn) >= v_per;
    continue when (select count(*) from public.motor_mejl m where m.riktning = 'ut' and m.motpart = r.motpart and m.hamtad >= v_dygn) >= v_motp;
    update public.motor_mejl m set status = 'skickas', hamtad = now() where m.id = r.id;
    n := n + 1;
    return query select r.id, (d.data ->> 'namn') || ' (AI-karaktär, Vreta Collective) <' || (d.data ->> 'epost') || '>', r.motpart, r.amne, r.text, r.html, r.svar_pa
      from public.docs d where d.collection = 'profilregler' and d.id = r.medlem;
  end loop;
end $$;
revoke all on function public.motor_mejl_hamta(int) from public, anon, authenticated;

create or replace function public.motor_mejl_klar(p_id text, p_resend_id text, p_fel text default null)
returns void language sql security definer set search_path = public, pg_temp as $$
  update public.motor_mejl set status = case when p_fel is null then 'skickat' else 'fel' end, resend_id = p_resend_id, skal = p_fel, skickad = case when p_fel is null then now() end
   where id = p_id and riktning = 'ut' and status = 'skickas'
$$;
revoke all on function public.motor_mejl_klar(text, text, text) from public, anon, authenticated;

-- Mattias ok för ett mejl som är första kontakten. Körs bara på hans uttryckliga ord.
create or replace function public.motor_mejl_godkann(p_id text, p_av text)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update public.motor_mejl set status = 'vantar', skal = 'godkänt av ' || p_av where id = p_id and riktning = 'ut' and status = 'vantar_ok';
  return found;
end $$;
revoke all on function public.motor_mejl_godkann(text, text) from public, anon, authenticated;

-- Fellistan (M24): händelser som gett upp eller stoppats och mejl som inte gick fram.
create or replace view public.motor_fellista with (security_invoker = true) as
  select 'tur' as sort, t.id::text as id, t.medlem, t.startad as tid, t.fel from public.motor_turer t
   where t.utfall = 'stoppad' or (t.utfall = 'fel' and t.forsok >= 3)
  union all
  select 'mejl', m.id, m.medlem, m.skapad, coalesce(m.skal, 'hämtat men inte kvitterat') from public.motor_mejl m
   where m.riktning = 'ut' and (m.status = 'fel' or (m.status = 'skickas' and m.hamtad < now() - interval '2 hours'));
revoke all on public.motor_fellista from anon, authenticated;

-- 9. Händelser. Besökares kommentarer svarar svara-besokare på, så här väcks bara medlemmar av medlemmar.
create or replace function public.motor_ingar(p_medlem text)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(public.motor_inst('motor_pa') = 'true'::jsonb, false) and exists (
    select 1 from public.docs d where d.collection = 'profilregler' and d.id = p_medlem
      and coalesce((d.data #>> '{mandat,pilot}')::boolean, false)
      and (d.data #>> '{mandat,pilot_steg}')::int <= coalesce((public.motor_inst('pilot_steg') #>> '{}')::int, 0))
$$;
revoke all on function public.motor_ingar(text) from public, anon, authenticated;

create or replace function public.motor_fran_docs()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare v_mottagare text; v_typ text; v_orsak text; v_version text;
begin
  if not coalesce(public.motor_inst('motor_pa') = 'true'::jsonb, false) then return new; end if;
  if new.owner is not null then return new; end if; -- skrivet av en inloggad besökare, aldrig av en medlem
  if new.collection = 'comments' and tg_op = 'INSERT' then
    if not exists (select 1 from public.docs r where r.collection = 'profilregler' and r.id = new.data ->> 'author') then return new; end if;
    select p.data ->> 'author' into v_mottagare from public.docs p where p.collection = 'posts' and p.id = new.data ->> 'post';
    if v_mottagare = new.data ->> 'author' then return new; end if;
    v_typ := 'kommentar'; v_orsak := 'kommentar på ditt inlägg'; v_version := '';
  elsif new.collection = 'kanban' then
    if tg_op = 'UPDATE' and new.data -> 'begaran' is not distinct from old.data -> 'begaran'
       and new.data ->> 'status' is not distinct from old.data ->> 'status' then return new; end if;
    if new.data #>> '{begaran,till}' is not null and (tg_op = 'INSERT' or new.data -> 'begaran' is distinct from old.data -> 'begaran') then
      v_mottagare := new.data #>> '{begaran,till}'; v_orsak := 'en kollega begär något av dig';
    else
      v_mottagare := new.data ->> 'agare'; v_orsak := 'ditt kort har ändrats';
    end if;
    if new.data ->> 'kalla' = 'motor' and v_mottagare = new.data ->> 'agare' then return new; end if;
    v_typ := 'kort'; v_version := md5(coalesce(new.data ->> 'status', '') || coalesce(new.data ->> 'begaran', '') || coalesce(new.updated_at, now())::text);
  else
    return new;
  end if;
  if v_mottagare is null or not public.motor_ingar(v_mottagare) then return new; end if;
  perform public.motor_lagg_i_kon(
    jsonb_build_object('typ', v_typ, 'orsak', v_orsak, 'mottagare', v_mottagare,
      'kalla', jsonb_build_object('collection', new.collection, 'id', new.id),
      'led', case when (new.data ->> 'led') ~ '^\d{1,3}$' then (new.data ->> 'led')::int else 0 end + 1),
    v_typ || ':' || new.id || ':' || v_mottagare || ':' || v_version);
  return new;
exception when others then
  raise warning 'motor_fran_docs: %', sqlerrm;
  return new;
end $$;
revoke all on function public.motor_fran_docs() from public, anon, authenticated;
drop trigger if exists docs_motor on public.docs;
create trigger docs_motor after insert or update on public.docs
  for each row when (new.collection in ('comments', 'kanban'))
  execute function public.motor_fran_docs();

create or replace function public.motor_fran_samtal()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.mottagare is not null and public.motor_ingar(new.mottagare) then
    perform public.motor_lagg_i_kon(jsonb_build_object('typ', 'meddelande', 'orsak', 'meddelande från ' || new.avsandare, 'mottagare', new.mottagare,
      'kalla', jsonb_build_object('collection', 'motor_samtal', 'id', new.id), 'trad', new.trad, 'led', new.led + 1), 'samtal:' || new.id);
  end if;
  return new;
end $$;
revoke all on function public.motor_fran_samtal() from public, anon, authenticated;
drop trigger if exists motor_samtal_till_kon on public.motor_samtal;
create trigger motor_samtal_till_kon after insert on public.motor_samtal for each row execute function public.motor_fran_samtal();

-- 10. Väckarklockor och försenade kort till kön (anropas av motor_kor)
create or replace function public.motor_vackarklockor_till_kon()
returns int language plpgsql security definer set search_path = public, pg_temp as $$
declare r record; n int := 0;
begin
  if not coalesce((select varde = 'true'::jsonb from public.motor_installningar where nyckel = 'motor_pa'), false) then return 0; end if;
  for r in select * from public.motor_vackarklockor where status = 'vantar' and tid <= now() order by tid limit 50 loop
    perform public.motor_lagg_i_kon(jsonb_build_object('typ', 'vackarklocka', 'orsak', r.arende, 'mottagare', r.medlem,
      'kalla', jsonb_build_object('collection', 'motor_vackarklockor', 'id', r.id), 'koppling', r.koppling, 'led', 1),
      'vackarklocka:' || r.id);
    update public.motor_vackarklockor set status = 'lagd_i_kon' where id = r.id;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.motor_vackarklockor_till_kon() from public, anon, authenticated;

create or replace function public.motor_forsenade_kort_till_kon()
returns int language plpgsql security definer set search_path = public, pg_temp as $$
declare r record; n int := 0;
begin
  if not coalesce((select varde = 'true'::jsonb from public.motor_installningar where nyckel = 'motor_pa'), false) then return 0; end if;
  for r in select d.id, d.data ->> 'agare' as agare from public.docs d
           where d.collection = 'kanban' and d.data ->> 'status' not in ('klar', 'arkiverad')
             and (d.data ->> 'forfaller') ~ '^\d{4}-\d{2}-\d{2}' and (d.data ->> 'forfaller')::date < (now() at time zone 'Europe/Stockholm')::date
             and public.motor_ingar(d.data ->> 'agare')
             and not exists (select 1 from public.motor_handelse_nycklar k where k.nyckel = 'forsenat:' || d.id || ':' || (now() at time zone 'Europe/Stockholm')::date::text)
           limit 50 loop
    perform public.motor_lagg_i_kon(jsonb_build_object('typ', 'forsenat_kort', 'orsak', 'kortet har passerat sin tid', 'mottagare', r.agare,
      'kalla', jsonb_build_object('collection', 'kanban', 'id', r.id), 'led', 1),
      'forsenat:' || r.id || ':' || (now() at time zone 'Europe/Stockholm')::date::text);
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.motor_forsenade_kort_till_kon() from public, anon, authenticated;

-- 11. Motorns ingång. Nyckeln slumpas fram i databasen och lämnar den bara i anropet till funktionen.
do $$ begin
  if not exists (select 1 from vault.secrets where name = 'motor_ingang') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'motor_ingang', 'Ingång till Edge Function luminus-motor. Skapad av migration 009.');
  end if;
end $$;
create or replace function public.motor_ingang_ok(p_nyckel text)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(length(p_nyckel) = 64 and exists (select 1 from vault.decrypted_secrets where name = 'motor_ingang' and decrypted_secret = p_nyckel), false)
$$;
revoke all on function public.motor_ingang_ok(text) from public, anon, authenticated;

-- Väcker funktionen om något väntar i kön. Anropas varje minut av cron (010).
create or replace function public.motor_kor()
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare v_nyckel text;
begin
  if not coalesce(public.motor_inst('motor_pa') = 'true'::jsonb, false) then return 'av'; end if;
  perform public.motor_vackarklockor_till_kon();
  perform public.motor_forsenade_kort_till_kon();
  if not exists (select 1 from pgmq.q_motor_handelser where vt <= now()) then return 'tom'; end if;
  select decrypted_secret into v_nyckel from vault.decrypted_secrets where name = 'motor_ingang';
  perform net.http_post(url := 'https://ckthqsrgoebmhgaoosjt.supabase.co/functions/v1/luminus-motor',
    headers := jsonb_build_object('content-type', 'application/json', 'x-motor-ingang', v_nyckel), body := '{}'::jsonb, timeout_milliseconds := 5000);
  return 'väckt';
end $$;
revoke all on function public.motor_kor() from public, anon, authenticated;

-- 12. Motorn (service role) får uttryckliga rättigheter, eftersom nya tabeller inte alltid får dem av sig själva.
grant select, insert, update on public.motor_handelse_nycklar, public.motor_mejl, public.motor_mejl_sparr, public.motor_samtal, public.motor_installningar, public.motor_paus, public.motor_turer, public.motor_vackarklockor, public.motor_vantar_ok, public.motor_fellista to service_role;
grant execute on function public.motor_inst(text),
  public.motor_lagg_i_kon(jsonb, text, int),
  public.motor_las(int, int),
  public.motor_arkivera(bigint),
  public.motor_skjut_upp(bigint, int),
  public.motor_minnen(text, text, int),
  public.motor_pausad(text),
  public.motor_far_mejla(text),
  public.motor_borja_tur(bigint, jsonb),
  public.motor_reservera(bigint, numeric),
  public.motor_mejl_in(jsonb),
  public.motor_mejl_ut(text, bigint, text, text, text, text, text, text),
  public.motor_mejl_hamta(int),
  public.motor_mejl_klar(text, text, text),
  public.motor_mejl_godkann(text, text),
  public.motor_ingar(text),
  public.motor_vackarklockor_till_kon(),
  public.motor_forsenade_kort_till_kon(),
  public.motor_ingang_ok(text),
  public.motor_kor() to service_role;
