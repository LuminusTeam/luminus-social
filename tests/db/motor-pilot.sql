-- Prov av 011 efter motor-v2.sql (samma databas).
\set ON_ERROR_STOP on
truncate motor_samtal, pgmq.q_motor_handelser; delete from motor_mejl; delete from motor_turer;
insert into docs (collection, id, data) values ('profilregler','hanna-vik','{"namn":"Hanna Vik","epost":"hanna.vik@vretacollective.com","team":["Pollen"]}'), ('profilregler','lin','{"namn":"Lin","epost":"lin@vretacollective.com","team":["Lunden"]}');
create function pg_temp.kastar(q text) returns boolean language plpgsql as $$ begin execute q; return false; exception when others then return true; end $$;
do $$ declare m text[]; n int; i int; r record; begin
  -- M28: fördelningen håller inom fem procentenheter efter 100 uppgifter
  for i in 1..100 loop m := motor_modeller('polly','meddelande'); insert into motor_turer (medlem, handelse, orsak, modell, utfall) values ('polly','{}','x',m[1],'klar'); end loop;
  for r in select modell, count(*) c from motor_turer where medlem = 'polly' group by 1 loop
    assert abs(r.c - (motor_inst('modellfordelning') #>> array['teamledare', r.modell])::int) <= 5, r.modell || ' ' || r.c; end loop;
  for i in 1..100 loop m := motor_modeller('hanna-vik','kort'); assert not 'claude-fable-5-2' = any (m), 'medlem får inte Fable'; insert into motor_turer (medlem, handelse, orsak, modell, utfall) values ('hanna-vik','{}','x',m[1],'klar'); end loop;
  select count(*) into n from motor_turer where medlem = 'hanna-vik' and modell = 'claude-haiku-5-5'; assert abs(n - 65) <= 5, 'haiku '||n;
  for i in 1..20 loop m := motor_modeller('hanna-vik','mejl'); assert m[1] <> 'claude-haiku-5-5' and 'claude-haiku-5-5' = any (m), 'mejl skrivs inte av minsta modellen, men den finns som reserv'; end loop;
  -- M02: texten stannar i den stängda tabellen, kortet får bara en neutral rad
  insert into docs (collection, id, data) values ('kanban','kb','{"agare":"eon","status":"planerad"}');
  delete from pgmq.q_motor_handelser;
  perform motor_begar('b1','kb','eon','polly','Hemligt underlag', 2, null); perform motor_begar('b1','kb','eon','polly','Hemligt underlag', 2, null);
  perform motor_begar('b2','kb','eon','hanna-vik','Annat', 2, null);
  select count(*) into n from pgmq.q_motor_handelser where message ->> 'mottagare' = 'polly' and (message ->> 'led')::int = 3; assert n = 1, 'begäran väcker en gång, blev '||n;
  select count(*) into n from motor_samtal where id in ('b1','b2') and avsandare = 'eon'; assert n = 2, 'båda begäran finns kvar, blev '||n;
  select jsonb_array_length(data -> 'logg') into n from docs where id = 'kb'; assert n = 2, 'en loggrad per begäran, blev '||n;
  assert (select data::text from docs where id = 'kb') not like '%Hemligt%', 'texten läcker till kortet';
  assert not (select data ? 'led' from docs where id = 'kb'), 'kortet får inget led';
  assert pg_temp.kastar('select motor_begar(''b3'',''kb'',''polly'',''eon'',''x'',1,null)') and pg_temp.kastar('select motor_begar(''b3'',''kb'',''eon'',''eon'',''x'',1,null)') and pg_temp.kastar('select motor_begar(''b3'',''kb'',''eon'',''ingen'',''x'',1,null)'), 'bara eget kort och annan medlem';
  -- Lyft
  delete from pgmq.q_motor_handelser;
  insert into motor_samtal (id, trad, avsandare, lyft_till, text) values ('l1','a','hanna-vik','teamledare','Hjälp'), ('l2','b','lin','teamledare','Hjälp'), ('l3','c','polly','teamledare','Hjälp');
  assert (select mottagare from motor_samtal where id='l1') = 'polly' and (select lyft_till from motor_samtal where id='l2') = 'mattias' and (select lyft_till from motor_samtal where id='l3') = 'mattias', 'lyft når rätt person';
  select count(*) into n from pgmq.q_motor_handelser where message ->> 'typ' = 'lyft'; assert n = 1, 'teamledaren väcks';
  -- M19: ett lyft ur en mejltur väcker ingen. M23: sist i kedjan inte heller.
  delete from pgmq.q_motor_handelser;
  insert into motor_turer (medlem, handelse, orsak, utfall) values ('hanna-vik','{"typ":"mejl"}','mejl','klar') returning id into i;
  insert into motor_samtal (id, trad, avsandare, lyft_till, mottagare, text, tur_id) values ('l4','d','hanna-vik','teamledare','polly','Text utifrån', i);
  insert into motor_samtal (id, trad, avsandare, lyft_till, text, led) values ('l5','e','hanna-vik','teamledare','Lång kedja', 5);
  assert (select bool_and(lyft_till = 'mattias' and mottagare is null) from motor_samtal where id in ('l4','l5')), 'lyft ur mejl och lång kedja går till Mattias';
  select count(*) into n from pgmq.q_motor_handelser; assert n = 0, 'ingen väcks av mejltext, blev '||n;
  insert into motor_turer (medlem, handelse, orsak, utfall) values ('hanna-vik','{"typ":"kort"}','kort','klar') returning id into i;
  insert into motor_samtal (id, trad, avsandare, lyft_till, text, tur_id, led) values ('l6','f','hanna-vik','teamledare','Vanligt', i, 4);
  assert (select mottagare from motor_samtal where id='l6') = 'polly', 'vanligt lyft når teamledaren';
  -- M12: mottagaren är avsändarens teamledare och väcks inte igen av stoppet
  delete from pgmq.q_motor_handelser;
  for i in 1..6 loop insert into motor_samtal (id, trad, avsandare, mottagare, text, skapad) values ('p'||i,'par', 'hanna-vik', 'polly', 'Och nu?', clock_timestamp()); end loop;
  select count(*) into n from pgmq.q_motor_handelser; assert n = 5, 'stoppet väcker inte mottagaren, blev '||n;
  assert (select lyft_till from motor_samtal where id = 'lyft-p6') = 'mattias', 'stoppet går till Mattias';
  -- M12
  delete from pgmq.q_motor_handelser;
  for i in 1..6 loop insert into motor_samtal (id, trad, avsandare, mottagare, text, skapad) values ('t'||i,'cirkel', case when i % 2 = 0 then 'eon' else 'polly' end, case when i % 2 = 0 then 'polly' else 'eon' end, 'Vad tycker du?', clock_timestamp()); end loop;
  select count(*) into n from pgmq.q_motor_handelser; assert n = 5, 'sjätte inlägget väcker ingen, blev '||n;
  assert (select lyft_till from motor_samtal where id = 'lyft-t6') = 'mattias', 'samtalet lyfts';
  -- M07
  insert into minne (id, lager, titel) values ('m1','semantiskt','x'); perform motor_minnen_anvanda(array['m1']); assert (select aterkallningar from minne where id='m1') = 1, 'återkallning';
  for r in select p.oid, p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'motor%' loop
    assert not has_function_privilege('anon', r.oid, 'execute'), r.proname||' öppen'; end loop;
end $$;
select 'OK motor-pilot mot PostgreSQL';
