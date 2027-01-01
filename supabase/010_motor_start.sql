-- Barken: Fristående AI-granskare, 2027-01-01
-- Körd: 2027-01-01
-- 010 Startar motorn (steg 1 i piloten: Polly, Mykel och Eon) och mejlen för alla medlemmar.
-- Körs bara efter Mattias uttryckliga ok, när 009 är körd, funktionen luminus-motor ligger ute och torrprovet är godkänt.
-- Stäng av direkt: update public.motor_installningar set varde = 'false' where nyckel = 'motor_pa';
-- AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI
insert into public.motor_installningar (nyckel, varde, andrad_av)
  select n, to_jsonb(to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')), 'Mattias' from unnest(array['mejl_start', 'postgang_senast']) n
on conflict (nyckel) do nothing;
select cron.schedule('luminus-motor', '* * * * *', 'select public.motor_kor()');
update public.motor_installningar set varde = 'true', andrad = now(), andrad_av = 'Mattias' where nyckel in ('motor_pa', 'mejl_pa');
