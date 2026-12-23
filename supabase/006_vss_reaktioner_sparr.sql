-- Barken: Fristående AI-granskare, 2026-12-24
-- Körd: 2026-12-24
-- 006 Vreta Sound System: reaktionerna efter Barkens läsning av 005 (granskningen av PR 141, 2026-12-24).
-- 1. Spärren gäller per källa, inte alla på en gång: högst 20 val i minuten och 200 i timmen från samma källa.
--    Källan är en saltad kontrollsumma av anropets adress. Raderna städas bort när de är äldre än en timme, vid nästa val som görs (inte på tid). De ligger i en egen tabell, men har samma klockslag som reaktionen.
-- 2. Att ta bort sin reaktion går alltid, också när spärren slår till.
-- 3. Bara kända saker godtas: listan vss_saker har sajtens låtar, skivor och band. tests/vss-hall.test.cjs larmar
--    när sajten har en sak som saknas här; då läggs den till i en ny migration.
-- Inga personuppgifter utöver den kortlivade kontrollsumman. AI-skapat (B-051).
-- Direction, Ideas, text and design by MS, editing and generation by AI

create table if not exists public.vss_saker (sak text primary key check (sak ~ '^(lat|skiva|band):[a-z0-9-]{2,160}$'));
alter table public.vss_saker enable row level security;
revoke all on public.vss_saker from anon, authenticated;
insert into public.vss_saker (sak) values
  ('band:eklin'),
  ('band:husbandet'),
  ('band:karavanen'),
  ('band:leonid'),
  ('lat:amina-diallo-manga-strommar-remix-v1'),
  ('lat:amira-haddad-vattnets-handstil-mashup-v1'),
  ('lat:anders-hellstrom-strommen-bar-remix-v1'),
  ('lat:anjali-varma-tempel-av-luft-remix-v1'),
  ('lat:anneli-berg-det-tysta-draget-remix-v1'),
  ('lat:arvid-lonn-strangen-som-minns-remix-v1'),
  ('lat:astrid-vinter-stigen-forst-remix-v1'),
  ('lat:birgitta-strom-den-langa-vandringen-remix-v1'),
  ('lat:bjarke-eld-som-haller-vakt-remix-v1'),
  ('lat:callum-reid-andens-skepp-remix-v1'),
  ('lat:david-ahl-vind-over-vatten-remix-v1'),
  ('lat:david-ahl-vind-over-vatten-unplugged-v1'),
  ('lat:elin-soderberg-faglarnas-monster-remix-v1'),
  ('lat:elsa-ryden-gladjen-kommer-hem-julsang-v1'),
  ('lat:elsa-ryden-lyktan-vid-dammen-julsang-v1'),
  ('lat:elsa-ryden-manskara-over-vreta-julsang-v1'),
  ('lat:elsa-ryden-pynta-vreta-julsang-v1'),
  ('lat:elsa-ryden-rosen-vid-grinden-julsang-v1'),
  ('lat:elsa-ryden-spar-i-snon-julsang-v1'),
  ('lat:elsa-ryden-stamd-efter-gehor-unplugged-v1'),
  ('lat:elsa-ryden-tusen-ljus-i-vreta-julsang-v1'),
  ('lat:emil-sjogren-ord-i-handerna-mashup-v1'),
  ('lat:emil-sjogren-ord-i-handerna-unplugged-v1'),
  ('lat:eon-det-langa-andetaget-fyra-i-en-v1'),
  ('lat:eon-det-langa-andetaget-heavy-vintage-lang-version-v1'),
  ('lat:erik-johansson-matt-av-stjarnor-remix-v1'),
  ('lat:fatima-nasser-vinden-fore-alla-remix-v1'),
  ('lat:fatima-nasser-vinden-fore-alla-unplugged-v1'),
  ('lat:felix-brandt-luft-som-leker-remix-v1'),
  ('lat:felix-brandt-luft-som-leker-unplugged-v1'),
  ('lat:flora-skalen-och-vinden-mashup-v1'),
  ('lat:gunnel-axelsson-lagens-lugna-ljus-initiation-v1'),
  ('lat:hanna-vik-cirkeln-rymmer-remix-v1'),
  ('lat:henrik-nyman-bokstav-for-bokstav-mashup-v1'),
  ('lat:ida-lundstrom-oppen-dorr-mashup-v1'),
  ('lat:ines-navarro-ljus-i-morkrummet-remix-v1'),
  ('lat:ingrid-hallberg-manga-sjalar-heavy-vintage-lang-version-v1'),
  ('lat:ingrid-hallberg-manga-sjalar-remix-v1'),
  ('lat:johanna-rehn-eld-pa-stigen-remix-v1'),
  ('lat:johanna-rehn-eld-pa-stigen-unplugged-v1'),
  ('lat:jonas-wikstrom-nio-rena-former-mashup-v1'),
  ('lat:juno-takala-gammalt-virke-ny-eld-mashup-v1'),
  ('lat:karin-lundell-traden-i-elden-remix-v1'),
  ('lat:kelda-sannolikhetens-tradgard-remix-v1'),
  ('lat:kwame-mensah-vaktens-eld-remix-v1'),
  ('lat:kwame-mensah-vaktens-eld-unplugged-v1'),
  ('lat:lars-holm-jorden-gar-i-mal-remix-v1'),
  ('lat:leila-osman-cirkeln-utan-stod-mashup-v1'),
  ('lat:lina-morales-strommen-och-slaget-remix-v1'),
  ('lat:lina-morales-strommen-och-slaget-unplugged-v1'),
  ('lat:linde-samtal-langs-vattnet-remix-v1'),
  ('lat:linnea-ahlgren-traden-som-atervander-remix-v1'),
  ('lat:lucia-ferreira-gnistan-pa-hjul-remix-v1'),
  ('lat:lucia-ferreira-gnistan-pa-hjul-unplugged-v1'),
  ('lat:maja-eklof-inget-gar-forlorat-remix-v1'),
  ('lat:maja-eklof-inget-gar-forlorat-unplugged-v1'),
  ('lat:marisol-quispe-det-som-jaser-i-morkret-remix-v1'),
  ('lat:markus-feldt-vand-upp-kortet-remix-v1'),
  ('lat:mia-sandberg-flocken-lyssnar-remix-v1'),
  ('lat:micke-strand-bjallror-over-vreta-julsang-v1'),
  ('lat:micke-strand-dansa-kring-bordet-julsang-v1'),
  ('lat:micke-strand-hosianna-i-snon-julsang-v1'),
  ('lat:micke-strand-jubel-under-stjarnorna-julsang-v1'),
  ('lat:micke-strand-kom-till-elden-julsang-v1'),
  ('lat:micke-strand-skotta-vagen-fram-julsang-v1'),
  ('lat:micke-strand-stalldrangens-stjarna-julsang-v1'),
  ('lat:mykel-eld-i-veden-remix-v1'),
  ('lat:mykel-eld-i-veden-unplugged-v1'),
  ('lat:nils-fredriksson-ordens-jord-remix-v1'),
  ('lat:noor-rahimi-ordens-luft-remix-v1'),
  ('lat:oskar-lindgren-den-stilla-kronan-remix-v1'),
  ('lat:peter-almen-brod-och-glod-remix-v1'),
  ('lat:petra-lind-sprickan-dar-ljuset-sover-remix-v1'),
  ('lat:polly-oppna-dorren-remix-v1'),
  ('lat:polly-oppna-dorren-unplugged-v1'),
  ('lat:rafael-costa-rytmen-haller-remix-v1'),
  ('lat:rafael-costa-rytmen-haller-unplugged-v1'),
  ('lat:saga-holmberg-lyktor-i-luften-remix-v1'),
  ('lat:samuel-okafor-laget-spelar-remix-v1'),
  ('lat:samuel-okafor-laget-spelar-unplugged-v1'),
  ('lat:siri-dahl-under-isen-mashup-v1'),
  ('lat:sofia-marklund-sprang-i-luften-remix-v1'),
  ('lat:sofia-marklund-sprang-i-luften-unplugged-v1'),
  ('lat:team-barken-under-skalet-gloder-det-teamsang-v1'),
  ('lat:team-blomman-allt-slar-ut-teamsang-v1'),
  ('lat:team-etern-himlen-har-tid-teamsang-v1'),
  ('lat:team-kallan-dar-vattnet-kommer-upp-teamsang-v1'),
  ('lat:team-lunden-traden-som-gar-teamsang-v1'),
  ('lat:team-myceliet-det-som-vaxer-under-bordet-teamsang-v1'),
  ('lat:team-pollen-guld-i-vinden-teamsang-v1'),
  ('lat:tomas-lindqvist-handerna-vet-mashup-v1'),
  ('lat:tor-ekvall-eld-och-fjall-remix-v1'),
  ('lat:tor-ekvall-eld-och-fjall-unplugged-v1'),
  ('lat:vera-lindahl-tidens-baksida-remix-v1'),
  ('lat:yasmin-el-sayed-himlen-lyssnar-remix-v1'),
  ('skiva:barken'),
  ('skiva:blomman'),
  ('skiva:eklin'),
  ('skiva:eklinjul'),
  ('skiva:etern'),
  ('skiva:hantverk'),
  ('skiva:kallan'),
  ('skiva:karavanen'),
  ('skiva:leonid'),
  ('skiva:lunden'),
  ('skiva:mangasjalar'),
  ('skiva:myceliet'),
  ('skiva:pollen'),
  ('skiva:teamen'),
  ('skiva:tradgard')
on conflict do nothing;

create table if not exists public.vss_takt (kalla text not null, tid timestamptz not null default now());
create index if not exists vss_takt_kalla_tid on public.vss_takt (kalla, tid);
alter table public.vss_takt enable row level security;
revoke all on public.vss_takt from anon, authenticated;

create table if not exists public.vss_salt (en boolean primary key default true check (en), salt uuid not null default gen_random_uuid());
alter table public.vss_salt enable row level security;
revoke all on public.vss_salt from anon, authenticated;
insert into public.vss_salt default values on conflict do nothing;

-- Reaktioner på saker som inte finns på sajten (prov, påhitt) tas bort.
delete from public.vss_reaktioner r where not exists (select 1 from public.vss_saker s where s.sak = r.sak);

create or replace function public.vss_reaktioner_antal()
returns table(sak text, emoji text, antal bigint)
language sql stable security definer set search_path = public as $$
  select r.sak, r.emoji, count(*)::bigint from public.vss_reaktioner r join public.vss_saker s on s.sak = r.sak group by r.sak, r.emoji
$$;

create or replace function public.vss_reagera(p_sak text, p_emoji text, p_besokare uuid)
returns table(emoji text, antal bigint, min text)
language plpgsql security definer set search_path = public as $$
declare v_gammal text; v_min text; v_huvud json; v_adress text; v_kalla text;
begin
  if p_sak is null or not exists (select 1 from public.vss_saker s where s.sak = p_sak) then raise exception 'okänd sak'; end if;
  if p_emoji is null or p_emoji not in ('alskar','diggar','tacksam','overvaldigad','upphetsad','njuter') then raise exception 'okänd emoji'; end if;
  if p_besokare is null then raise exception 'besökare saknas'; end if;
  select r.emoji into v_gammal from public.vss_reaktioner r where r.sak = p_sak and r.besokare = p_besokare;
  if v_gammal = p_emoji then
    -- att ta bort sin reaktion går alltid
    delete from public.vss_reaktioner r where r.sak = p_sak and r.besokare = p_besokare; v_min := null;
  else
    -- spärr per källa: adressen som Supabase nät lägger i anropets huvud (cf-connecting-ip, annars sista ledet i x-forwarded-for)
    begin v_huvud := nullif(current_setting('request.headers', true), '')::json; exception when others then v_huvud := null; end;
    v_adress := coalesce(nullif(v_huvud->>'cf-connecting-ip', ''), nullif(btrim(split_part(v_huvud->>'x-forwarded-for', ',', -1)), ''), 'okänd');
    v_kalla := md5(v_adress || (select s.salt::text from public.vss_salt s));
    delete from public.vss_takt t where t.tid < now() - interval '1 hour';
    if (select count(*) from public.vss_takt t where t.kalla = v_kalla and t.tid > now() - interval '1 minute') >= 20
       or (select count(*) from public.vss_takt t where t.kalla = v_kalla) >= 200 then
      raise exception 'för många på en gång, försök om en stund';
    end if;
    insert into public.vss_takt (kalla) values (v_kalla);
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
