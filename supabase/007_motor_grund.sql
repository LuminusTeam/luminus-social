-- Barken: Fristående AI-granskare, 2027-01-01
-- Körd: 2027-01-01
-- 007 Motorn för Vretas medlemmar: grunden (kravspec v3 2027-01-01, gapanalysen samma dag, steg 1).
-- Körs först efter Mattias ok (kod i drift kräver ok).
-- Inget körs av sig självt efter den här migrationen: motorn är avstängd (motor_installningar.motor_pa = false),
-- inga triggrar läggs på docs, och inget cron-jobb skapas. Det kommer i steg 2 (motorn v2.0) och steg 3 (skydd).
-- Innehåll:
--   1. Kön motor_handelser (Supabase Queues, pgmq). Varje händelse läggs in en gång (M05) och arkiveras efter turen.
--   2. motor_installningar: huvudbrytaren (M26) och taken (M22, M29, M31) som data.
--   3. motor_paus: paus för en medlem, ett team eller allt (M21). Motorn startar aldrig om av sig själv.
--   4. motor_turer: turloggen med orsak, använda minnen, modell, val, skäl, handling, kostnad och utfall (M25, M14).
--   5. motor_vackarklockor: medlemmens egna väckningar (M03).
--   6. motor_vantar_ok: handlingar som väntar på Mattias ok, som kod i drift och radering (M18).
--   7. Vyer för kostnad per medlem och månad (M22), köp per team och månad (M29) och externa handlingar per dygn (M31).
--   8. Minnets ägare och synlighet (M09 del 1): egen, team eller organisation. Befintliga minnen blir organisation.
--      Att motorn bara läser egna minnen för ägaren (M09 del 2) kommer i steg 2.
--   9. Hjälpfunktionen motor_far_kora(medlem): huvudbrytare, pilotsteg och paus i ett anrop.
-- Alla tabeller har radnivåskydd utan regler: bara service role (motorn) når dem.
-- Ingen rad i befintliga tabeller raderas. AI-skapat (B-051).
-- Direction, Ideas, text and design by MS, editing and generation by AI

-- 1. Kön
create extension if not exists pgmq;
select pgmq.create('motor_handelser');

-- 2. Inställningar
create table if not exists public.motor_installningar (
  nyckel text primary key,
  varde jsonb not null,
  andrad timestamptz not null default now(),
  andrad_av text not null default 'migration 007'
);
alter table public.motor_installningar enable row level security;
revoke all on public.motor_installningar from anon, authenticated;
insert into public.motor_installningar (nyckel, varde) values
  ('motor_pa', 'false'),
  ('pilot_steg', '1'),
  ('modelltak_usd_manad', '{"teamledare": 25, "medlem": 10}'),
  ('extern_budget_usd_team_manad', '5'),
  ('externa_handlingar_per_dygn', '10'),
  ('max_led', '5'),
  ('max_forsok', '3'),
  ('externa_handlingar_pa', 'false')
on conflict (nyckel) do nothing;
comment on table public.motor_installningar is 'Motorns huvudbrytare och tak. Vilka som ingår i piloten står bara i medlemsregistret (profilreglernas mandat.pilot och mandat.pilot_steg); pilot_steg här säger vilket steg som är påslaget (1 = Polly, Mykel och Eon, 2 = alla nio teamledare). externa_handlingar_pa är false tills proven för mandatet (M17–M20) är godkända, beslut av Mattias 2027-01-01.';

-- 3. Paus
create table if not exists public.motor_paus (
  id bigint generated always as identity primary key,
  omfang text not null check (omfang in ('alla', 'team', 'medlem')),
  mal text,
  skal text not null,
  av text not null,
  startad timestamptz not null default now(),
  havd timestamptz,
  havd_av text,
  check ((omfang = 'alla') = (mal is null))
);
alter table public.motor_paus enable row level security;
revoke all on public.motor_paus from anon, authenticated;
create index if not exists motor_paus_aktiv on public.motor_paus (omfang, mal) where havd is null;

-- 4. Turloggen
create table if not exists public.motor_turer (
  id bigint generated always as identity primary key,
  startad timestamptz not null default now(),
  klar timestamptz,
  medlem text not null,
  handelse_id bigint,
  handelse jsonb not null,
  orsak text not null,
  led int not null default 1 check (led >= 1),
  minnen text[] not null default '{}',
  modell text,
  val text check (val in ('agera', 'fraga', 'avsta', 'lyfta')),
  skal text,
  handling jsonb,
  extern boolean not null default false,
  kostnad_usd numeric(10, 5) not null default 0,
  utfall text not null default 'pagar' check (utfall in ('pagar', 'klar', 'stoppad', 'fel', 'vantar_ok')),
  fel text,
  forsok int not null default 1
);
alter table public.motor_turer enable row level security;
revoke all on public.motor_turer from anon, authenticated;
create index if not exists motor_turer_medlem_tid on public.motor_turer (medlem, startad desc);
create unique index if not exists motor_turer_en_per_handelse on public.motor_turer (handelse_id, medlem) where handelse_id is not null and utfall <> 'fel';

-- 5. Väckarklockor
create table if not exists public.motor_vackarklockor (
  id bigint generated always as identity primary key,
  medlem text not null,
  tid timestamptz not null,
  arende text not null,
  koppling jsonb not null default '{}',
  status text not null default 'vantar' check (status in ('vantar', 'lagd_i_kon', 'avbruten')),
  skapad timestamptz not null default now()
);
alter table public.motor_vackarklockor enable row level security;
revoke all on public.motor_vackarklockor from anon, authenticated;
create index if not exists motor_vackarklockor_forfallna on public.motor_vackarklockor (tid) where status = 'vantar';

-- 6. Väntar på Mattias ok
create table if not exists public.motor_vantar_ok (
  id bigint generated always as identity primary key,
  skapad timestamptz not null default now(),
  medlem text not null,
  tur_id bigint references public.motor_turer (id),
  handling jsonb not null,
  skal text not null,
  status text not null default 'vantar' check (status in ('vantar', 'godkand', 'avslagen')),
  beslut timestamptz,
  beslut_av text
);
alter table public.motor_vantar_ok enable row level security;
revoke all on public.motor_vantar_ok from anon, authenticated;

-- 7. Vyer (kalendermånad och dygn i svensk tid)
create or replace view public.motor_kostnad_manad with (security_invoker = true) as
  select medlem, date_trunc('month', startad at time zone 'Europe/Stockholm')::date as manad,
         sum(kostnad_usd) as kostnad_usd, count(*) as turer
  from public.motor_turer group by 1, 2;
create or replace view public.motor_externa_dygn with (security_invoker = true) as
  select medlem, (startad at time zone 'Europe/Stockholm')::date as dygn, count(*) as externa
  from public.motor_turer where extern and utfall in ('pagar', 'vantar_ok', 'klar') group by 1, 2;
create or replace view public.motor_kop_manad with (security_invoker = true) as
  select handling ->> 'team' as team, date_trunc('month', startad at time zone 'Europe/Stockholm')::date as manad,
         sum((handling ->> 'belopp_usd')::numeric) as belopp_usd
  from public.motor_turer where handling ->> 'typ' = 'kop' and utfall in ('pagar', 'vantar_ok', 'klar') group by 1, 2;
revoke all on public.motor_kostnad_manad, public.motor_externa_dygn, public.motor_kop_manad from anon, authenticated;

-- 8. Minnets ägare och synlighet
alter table public.minne add column if not exists agare text;
alter table public.minne add column if not exists synlighet text not null default 'organisation';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'minne_synlighet_giltig') then
    alter table public.minne add constraint minne_synlighet_giltig check (synlighet in ('egen', 'team', 'organisation'));
  end if;
end $$;
create index if not exists minne_agare on public.minne (agare) where agare is not null;
comment on column public.minne.agare is 'Medlemmens id i medlemsregistret (content/medlemmar) när minnet är medlemmens eget (M09).';

-- 9. Får motorn köra för medlemmen? Huvudbrytaren på, medlemmen finns i registret och ingår i det påslagna
--    pilotsteget (medlemsregistret är enda källan för vilka som ingår), och ingen paus gäller medlemmen, dess team eller allt.
create or replace function public.motor_far_kora(p_medlem text)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((select i.varde = 'true'::jsonb from public.motor_installningar i where i.nyckel = 'motor_pa'), false)
     and exists (
       select 1 from public.docs d
       where d.collection = 'profilregler' and d.id = p_medlem
         and coalesce((d.data #>> '{mandat,pilot}')::boolean, false)
         and (d.data #>> '{mandat,pilot_steg}')::int <= coalesce((select (i.varde #>> '{}')::int from public.motor_installningar i where i.nyckel = 'pilot_steg'), 0))
     and not exists (
       select 1 from public.motor_paus p
       where p.havd is null
         and (p.omfang = 'alla'
              or (p.omfang = 'medlem' and p.mal = p_medlem)
              or (p.omfang = 'team' and exists (
                    select 1 from public.docs d where d.collection = 'profilregler' and d.id = p_medlem
                      and d.data -> 'team' ? p.mal))))
$$;
revoke all on function public.motor_far_kora(text) from public, anon, authenticated;
