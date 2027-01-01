-- Barken: inte läst
-- Körd: nej
-- 008 Motorn för Vretas medlemmar v2.0, steg 2 (kravspec v3 och gapanalysen 2027-01-01).
-- Mattias 2027-01-01: "Ja, bygg motorn" och "Fortsätt bygg motorn". Körs först efter hans ok (kod i drift kräver ok).
-- Inget startar av sig självt: huvudbrytaren (motor_installningar.motor_pa) är fortfarande av, triggern lägger
-- inget i kön så länge den är av, och inget cron-jobb skapas här. Externa handlingar stoppas i motorns kod.
-- Innehåll:
--   1. motor_handelse_nycklar: varje händelse läggs i kön en gång (M05).
--   2. motor_lagg_i_kon: lägger en händelse i kön, med fördröjning vid behov.
--   3. motor_las / motor_arkivera: motorns enda väg till kön (Edge Functionen luminus-motor).
--   4. motor_minnen: minnen som medlemmen får läsa. Egna minnen bara för ägaren (M09 del 2).
--   5. motor_fran_docs + trigger: kommentar på eget inlägg, meddelande från en kollega och ändrat eget kort väcker
--      medlemmen (M01, M02). Bara när motorn är på, och ett fel här stoppar aldrig skrivningen i docs.
--   6. motor_vackarklockor_till_kon och motor_forsenade_kort_till_kon (M03, M04). Körs av cron först efter ok.
-- Alla nya funktioner är security definer med fast search_path och stängda för public, anon och authenticated.
-- Ingen rad i befintliga tabeller raderas. AI-skapat (B-051).
-- Direction, Ideas, text and design by MS, editing and generation by AI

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

-- 5. Händelser från docs
create or replace function public.motor_fran_docs()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_pa boolean;
  v_mottagare text;
  v_typ text;
  v_orsak text;
begin
  select coalesce((select varde = 'true'::jsonb from public.motor_installningar where nyckel = 'motor_pa'), false) into v_pa;
  if not v_pa then return new; end if;
  if new.data ->> 'kalla' = 'motor' and tg_op = 'UPDATE' then return new; end if;
  if new.collection = 'comments' and tg_op = 'INSERT' then
    select p.data ->> 'author' into v_mottagare from public.docs p where p.collection = 'posts' and p.id = new.data ->> 'post';
    if v_mottagare is null or v_mottagare = new.data ->> 'author' then return new; end if;
    v_typ := 'kommentar'; v_orsak := 'kommentar på ditt inlägg';
  elsif new.collection = 'samtal' and tg_op = 'INSERT' then
    v_mottagare := new.data ->> 'mottagare'; v_typ := 'meddelande'; v_orsak := 'meddelande från ' || coalesce(new.data ->> 'avsandare', 'en kollega');
  elsif new.collection = 'kanban' and (tg_op = 'INSERT'
        or new.data ->> 'status' is distinct from old.data ->> 'status'
        or new.data -> 'begaran' is distinct from old.data -> 'begaran') then
    v_mottagare := coalesce(new.data #>> '{begaran,till}', new.data ->> 'agare'); v_typ := 'kort'; v_orsak := 'ändrat eller begärt kort';
  else
    return new;
  end if;
  if v_mottagare is null or not exists (select 1 from public.docs r where r.collection = 'profilregler' and r.id = v_mottagare) then
    return new;
  end if;
  perform public.motor_lagg_i_kon(
    jsonb_build_object('typ', v_typ, 'orsak', v_orsak, 'mottagare', v_mottagare,
      'kalla', jsonb_build_object('collection', new.collection, 'id', new.id),
      'led', coalesce((new.data ->> 'led')::int, 0) + 1),
    v_typ || ':' || new.collection || ':' || new.id || ':' || v_mottagare || ':' || coalesce(new.updated_at, new.created_at, now())::text);
  return new;
exception when others then
  raise warning 'motor_fran_docs: %', sqlerrm;
  return new;
end $$;
revoke all on function public.motor_fran_docs() from public, anon, authenticated;

drop trigger if exists docs_motor on public.docs;
create trigger docs_motor after insert or update on public.docs
  for each row when (new.collection in ('comments', 'samtal', 'kanban'))
  execute function public.motor_fran_docs();

-- 6. Väckarklockor och försenade kort till kön (anropas av cron efter Mattias ok)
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
             and exists (select 1 from public.docs p where p.collection = 'profilregler' and p.id = d.data ->> 'agare')
           limit 50 loop
    perform public.motor_lagg_i_kon(jsonb_build_object('typ', 'forsenat_kort', 'orsak', 'kortet har passerat sin tid', 'mottagare', r.agare,
      'kalla', jsonb_build_object('collection', 'kanban', 'id', r.id), 'led', 1),
      'forsenat:' || r.id || ':' || (now() at time zone 'Europe/Stockholm')::date::text);
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.motor_forsenade_kort_till_kon() from public, anon, authenticated;
