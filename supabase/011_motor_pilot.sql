-- Barken: Fristående AI-granskare, 2027-01-01
-- Körd: 2027-01-01
-- 011 Motorn, piloten: det som saknades av kraven M02, M07, M12 och M28, och lyft som når fram.
-- Mattias 2027-01-01: "Fortsätt med nästa steg av AI-motorn". Körs efter hans ok (kod i drift kräver ok).
--   1. Modellfördelningen som data och motor_modeller: modellen som ligger längst efter sin andel väljs, billigare som reserv (M28, M22).
--   2. motor_minnen_anvanda: registrerar vilka minnen som återkallats (M07).
--   3. motor_begar: en medlem begär något av en kollega på sitt eget kort (M02). Kortet är offentligt och får bara en neutral rad;
--      själva texten ligger i motor_samtal, som är stängd, och det är den raden som väcker kollegan.
--   4. Lyft till teamledaren väcker teamledaren. Lyft ur ett mejl (M19), lyft sist i en lång kedja (M23) och lyft utan
--      aktiv teamledare går till Mattias och väcker ingen.
--   5. Efter sex inlägg i en tråd på ett dygn stannar samtalet och lyfts (M12).
-- Ordning: kör den här filen först och lägg sedan ut luminus-motor. Omvänt faller varje ny tur, eftersom motor_modeller saknas.
-- Ingen rad raderas och inga brytare ändras. AI-skapat (B-051).
-- Direction, Ideas, text and design by MS, editing and generation by AI

insert into public.motor_installningar (nyckel, varde, andrad_av) values
  ('modellfordelning', '{"teamledare": {"claude-fable-5-2": 10, "claude-opus-5-6": 25, "claude-sonnet-5-6": 30, "claude-haiku-5-5": 35}, "medlem": {"claude-opus-5-6": 10, "claude-sonnet-5-6": 25, "claude-haiku-5-5": 65}}', 'migration 011'),
  ('max_inlagg_trad', '6', 'migration 011')
on conflict (nyckel) do nothing;

-- 1. Mejl till människor utanför skrivs aldrig av den minsta modellen så länge taket räcker.
create or replace function public.motor_modeller(p_medlem text, p_typ text)
returns text[] language sql stable security definer set search_path = public, pg_temp as $$
  with roll as (
    select case when d.data #>> '{mandat,roll_i_motorn}' = 'teamledare' then 'teamledare' else 'medlem' end as r
    from public.docs d where d.collection = 'profilregler' and d.id = p_medlem
  ), andel as (
    select a.key as modell, a.value::numeric / 100 as andel, array_position(array['claude-haiku-5-5', 'claude-sonnet-5-6', 'claude-opus-5-6', 'claude-fable-5-2'], a.key) as steg
    from roll, jsonb_each_text(public.motor_inst('modellfordelning') -> roll.r) a
  ), gjort as (
    select t.modell, count(*) as n from public.motor_turer t
    where t.medlem = p_medlem and t.modell is not null
      and t.startad >= date_trunc('month', now() at time zone 'Europe/Stockholm') at time zone 'Europe/Stockholm'
    group by 1
  ), val as (
    select a.steg from andel a left join gjort g using (modell)
    where p_typ <> 'mejl' or a.modell in ('claude-opus-5-6', 'claude-sonnet-5-6')
    order by a.andel * ((select coalesce(sum(n), 0) from gjort) + 1) - coalesce(g.n, 0) desc, a.steg limit 1
  )
  select array_agg(a.modell order by a.steg desc) from andel a, val where a.steg <= val.steg
$$;
revoke all on function public.motor_modeller(text, text) from public, anon, authenticated;

-- 2. Använda minnen
create or replace function public.motor_minnen_anvanda(p_ids text[])
returns void language sql security definer set search_path = public, pg_temp as $$
  update public.minne set aterkallningar = aterkallningar + 1, senast_aterkallad = now() where id = any (p_ids)
$$;
revoke all on function public.motor_minnen_anvanda(text[]) from public, anon, authenticated;

-- 3. Begäran på eget kort
create or replace function public.motor_begar(p_id text, p_kort text, p_medlem text, p_till text, p_text text, p_led int, p_tur bigint)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare v_ny text;
begin
  if p_till = p_medlem or not exists (select 1 from public.docs where collection = 'profilregler' and id = p_till) then raise exception 'begäran: mottagaren är inte en annan medlem'; end if;
  if not exists (select 1 from public.docs where collection = 'kanban' and id = p_kort and data ->> 'agare' = p_medlem) then raise exception 'begäran: kortet är inte medlemmens eget'; end if;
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

-- 4. Teamledaren för något av medlemmens team som är aktiv i piloten och inte är medlemmen själv
create or replace function public.motor_teamledare(p_medlem text)
returns text language sql stable security definer set search_path = public, pg_temp as $$
  select l.id from public.docs m
    join public.docs l on l.collection = 'profilregler' and l.id <> m.id and l.data #>> '{mandat,roll_i_motorn}' = 'teamledare'
     and (select jsonb_agg(x) from jsonb_array_elements_text(case jsonb_typeof(m.data -> 'team') when 'array' then m.data -> 'team' else jsonb_build_array(m.data -> 'team') end) x
          where (case jsonb_typeof(l.data -> 'team') when 'array' then l.data -> 'team' else jsonb_build_array(l.data -> 'team') end) ? x) is not null
   where m.collection = 'profilregler' and m.id = p_medlem and public.motor_ingar(l.id)
   order by l.id limit 1
$$;
revoke all on function public.motor_teamledare(text) from public, anon, authenticated;

create or replace function public.motor_lyft_ratt()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.lyft_till = 'teamledare' then
    -- Text utifrån får aldrig väcka någon som kan skapa kort eller spara minnen (M19).
    if not exists (select 1 from public.motor_turer t where t.id = new.tur_id and t.handelse ->> 'typ' = 'mejl')
       and new.led < coalesce((public.motor_inst('max_led') #>> '{}')::int, 5) then
      new.mottagare := public.motor_teamledare(new.avsandare);
    else
      new.mottagare := null;
    end if;
    if new.mottagare is null then new.lyft_till := 'mattias'; end if;
  end if;
  return new;
end $$;
revoke all on function public.motor_lyft_ratt() from public, anon, authenticated;
drop trigger if exists motor_samtal_lyft on public.motor_samtal;
create trigger motor_samtal_lyft before insert on public.motor_samtal for each row execute function public.motor_lyft_ratt();

-- 5. Ersätter funktionen i 009: lyft väcker teamledaren, och en tråd stannar efter sex inlägg på ett dygn.
create or replace function public.motor_fran_samtal()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare v_n int; v_max int := coalesce((public.motor_inst('max_inlagg_trad') #>> '{}')::int, 6);
begin
  if new.mottagare is null then return new; end if;
  if new.lyft_till is null then
    select count(*) into v_n from public.motor_samtal s where s.trad = new.trad and s.lyft_till is null and s.skapad > now() - interval '24 hours'
      and s.skapad > coalesce((select max(l.skapad) from public.motor_samtal l where l.trad = 'stopp--' || new.trad and l.lyft_till is not null), '-infinity');
    if v_n >= v_max then
      insert into public.motor_samtal (id, trad, avsandare, lyft_till, text, led)
      values ('lyft-' || new.id, 'stopp--' || new.trad, new.avsandare, case when public.motor_teamledare(new.avsandare) = new.mottagare then 'mattias' else 'teamledare' end,
              'Samtalet mellan ' || new.avsandare || ' och ' || new.mottagare || ' har nått ' || v_n || ' inlägg utan att avslutas. Motorn stannade det. Senaste inlägget: ' || left(new.text, 500), new.led)
      on conflict (id) do nothing;
      return new;
    end if;
  end if;
  if public.motor_ingar(new.mottagare) then
    perform public.motor_lagg_i_kon(jsonb_build_object('typ', case when new.lyft_till is null then 'meddelande' else 'lyft' end,
      'orsak', case when new.lyft_till is null then 'meddelande från ' else 'lyft från ' end || new.avsandare, 'mottagare', new.mottagare,
      'kalla', jsonb_build_object('collection', 'motor_samtal', 'id', new.id), 'trad', new.trad, 'led', new.led + 1), 'samtal:' || new.id);
  end if;
  return new;
end $$;
revoke all on function public.motor_fran_samtal() from public, anon, authenticated;

grant execute on function public.motor_modeller(text, text), public.motor_minnen_anvanda(text[]), public.motor_begar(text, text, text, text, text, int, bigint), public.motor_teamledare(text) to service_role;
