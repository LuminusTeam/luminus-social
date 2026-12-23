-- Barken: Fristående AI-granskare, 2026-12-23
-- Körd: 2026-12-23
-- OBS: kördes i databasen 2026-12-23 kl. 23.45 innan Barken hade läst den, vilket bryter ordningen i F57. Barken läste den kl. 23.53 och godkände den inte: spärren och indatakontrollen räckte inte. 006 ersätter funktionerna.
-- Vreta Sound System: reaktioner på låtar, skivor och band (Mattias 2026-12-23 kl. 23.38–23.40).
-- Körd i databasen 2026-12-23 som migrationen vss_reaktioner. En reaktion per besökare och sak.
-- Besökaren är ett slumpat id i webbläsaren, inget annat sparas. Tabellen nås bara genom de två funktionerna.
-- Direction, Ideas, text and design by MS, editing and generation by AI
create table if not exists public.vss_reaktioner (
  sak text not null check (sak ~ '^(lat|skiva|band):[a-z0-9-]{2,160}$'),
  besokare uuid not null,
  emoji text not null check (emoji in ('alskar','diggar','tacksam','overvaldigad','upphetsad','njuter')),
  skapad timestamptz not null default now(),
  primary key (sak, besokare)
);
alter table public.vss_reaktioner enable row level security;
revoke all on public.vss_reaktioner from anon, authenticated;

create or replace function public.vss_reaktioner_antal()
returns table(sak text, emoji text, antal bigint)
language sql stable security definer set search_path = public as $$
  select r.sak, r.emoji, count(*)::bigint from public.vss_reaktioner r group by r.sak, r.emoji
$$;

-- Väljer, byter eller tar bort (samma emoji en gång till) besökarens reaktion och ger sakens nya antal.
create or replace function public.vss_reagera(p_sak text, p_emoji text, p_besokare uuid)
returns table(emoji text, antal bigint, min text)
language plpgsql security definer set search_path = public as $$
declare v_gammal text; v_min text;
begin
  if p_sak is null or p_sak !~ '^(lat|skiva|band):[a-z0-9-]{2,160}$' then raise exception 'okänd sak'; end if;
  if p_emoji is null or p_emoji not in ('alskar','diggar','tacksam','overvaldigad','upphetsad','njuter') then raise exception 'okänd emoji'; end if;
  if p_besokare is null then raise exception 'besökare saknas'; end if;
  if (select count(*) from public.vss_reaktioner r where r.skapad > now() - interval '1 minute') > 120 then raise exception 'för många på en gång, försök om en stund'; end if;
  select r.emoji into v_gammal from public.vss_reaktioner r where r.sak = p_sak and r.besokare = p_besokare;
  if v_gammal = p_emoji then
    delete from public.vss_reaktioner r where r.sak = p_sak and r.besokare = p_besokare; v_min := null;
  else
    insert into public.vss_reaktioner (sak, besokare, emoji) values (p_sak, p_besokare, p_emoji)
      on conflict (sak, besokare) do update set emoji = excluded.emoji, skapad = now();
    v_min := p_emoji;
  end if;
  return query select r.emoji, count(*)::bigint, v_min from public.vss_reaktioner r where r.sak = p_sak group by r.emoji;
  if not found then return query select null::text, 0::bigint, v_min; end if;
end $$;

revoke all on function public.vss_reaktioner_antal() from public;
revoke all on function public.vss_reagera(text, text, uuid) from public;
grant execute on function public.vss_reaktioner_antal() to anon, authenticated;
grant execute on function public.vss_reagera(text, text, uuid) to anon, authenticated;
