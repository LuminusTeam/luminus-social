-- Barken: inte läst
-- Körd: nej
-- 010 Startar motorn (steg 1 i piloten: Polly, Mykel och Eon) och mejlen för alla medlemmar.
-- Körs bara efter Mattias uttryckliga ok, när 009 är körd, funktionen luminus-motor ligger ute och torrprovet är godkänt.
-- Stäng av direkt: update public.motor_installningar set varde = 'false' where nyckel = 'motor_pa';
-- AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI
select cron.schedule('luminus-motor', '* * * * *', 'select public.motor_kor()');
update public.motor_installningar set varde = 'true', andrad = now(), andrad_av = 'Mattias' where nyckel in ('motor_pa', 'mejl_pa');
