-- Prov av 013 efter motor-steg2.sql (samma databas).
\set ON_ERROR_STOP on
delete from motor_samtal; delete from motor_mejl; delete from motor_vantar_ok; delete from motor_turer; delete from motor_handelse_nycklar; delete from pgmq.q_motor_handelser; delete from motor_paus;
do $$ declare n int; i int; v jsonb; m text; dag timestamptz := '2027-01-04 10:00+01'; antal int; begin
  select count(*) into antal from docs where collection = 'profilregler' and motor_ingar(id); assert antal >= 2, 'minst två i piloten, är '||antal;
  assert motor_egen_tid_till_kon(dag) = 0, 'avstängd från början';
  update motor_installningar set varde = 'true' where nyckel = 'egna_initiativ_pa';
  assert motor_egen_tid_till_kon('2027-01-04 08:59+01') = 0 and motor_egen_tid_till_kon('2027-01-04 16:00+01') = 0, 'bara på dagen';
  assert motor_egen_tid_till_kon(dag) = 1, 'en i taget'; for i in 1..20 loop perform motor_egen_tid_till_kon(dag); end loop;
  select count(*) into n from pgmq.q_motor_handelser where message ->> 'typ' = 'egen_tid'; assert n = antal, 'en gång per medlem och dag, blev '||n;
  delete from pgmq.q_motor_handelser; insert into motor_turer (medlem, handelse, orsak, utfall) select id, '{"typ":"kort"}', 'x', 'klar' from docs where collection = 'profilregler' and motor_ingar(id) and id <> 'polly';
  for i in 1..20 loop perform motor_egen_tid_till_kon(dag + interval '1 day'); end loop;
  select count(*) into n from pgmq.q_motor_handelser; assert n = 1, 'bara den som haft lugnt väcks, blev '||n;
  delete from pgmq.q_motor_handelser; insert into motor_paus (omfang, mal, skal, av) values ('medlem', 'polly', 'x', 'y'); assert motor_egen_tid_till_kon(dag + interval '2 days') = 0, 'pausad väcks inte'; delete from motor_paus;
  update motor_installningar set varde = 'false' where nyckel = 'motor_pa'; assert motor_egen_tid_till_kon(dag + interval '2 days') = 0, 'huvudbrytaren gäller'; update motor_installningar set varde = 'true' where nyckel = 'motor_pa';

  -- Taket: notis en gång, och ingen egen tid över 80 procent
  delete from motor_turer; assert motor_kostnad_notis() = 0, 'ingen notis i början';
  insert into motor_turer (medlem, handelse, orsak, utfall, kostnad_usd, startad) select 'polly', '{"typ":"kort"}', 'x', 'klar', case when d.data #>> '{mandat,roll_i_motorn}' = 'teamledare' then 20 else 8 end, greatest(date_trunc('month', now() at time zone 'Europe/Stockholm') at time zone 'Europe/Stockholm', now() - interval '7 hours') from docs d where d.collection = 'profilregler' and d.id = 'polly';
  assert (motor_andel('polly') ->> 'medlem')::numeric = 0.8, 'andelen: '||motor_andel('polly')::text;
  assert motor_kostnad_notis() = 1 and motor_kostnad_notis() = 0, 'en notis per månad';
  assert (select lyft_till = 'mattias' and mottagare is null from motor_samtal where id like 'tak80-polly-%') and not exists (select 1 from pgmq.q_motor_handelser), 'notisen går till Mattias och väcker ingen';
  -- Andelen räknar som spärren i 012: alla turer, också mejl, mot 40 USD. Granskarens fall: 9 USD mejl och 29,70 övrigt.
  delete from motor_turer; delete from motor_samtal;
  insert into motor_turer (medlem, handelse, orsak, utfall, kostnad_usd) values ('eon', '{"typ":"mejl"}', 'x', 'klar', 9), ('hanna-vik', '{"typ":"kort"}', 'x', 'klar', 9.7), ('lin', '{"typ":"kort"}', 'x', 'klar', 10), ('eon', '{"typ":"kort"}', 'x', 'klar', 10);
  assert (motor_andel('eon') ->> 'alla')::numeric = round(38.7 / 40, 3), 'andelen som spärren: '||motor_andel('eon')::text;
  insert into motor_turer (medlem, handelse, orsak) values ('polly','{"typ":"kort"}','x') returning id into i; assert not motor_reservera(i, 1.40), 'spärren nekar'; delete from motor_turer where id = i;
  n := motor_kostnad_notis(); assert n >= 1 and exists (select 1 from motor_samtal where id like 'tak80-alla-%'), 'notis när spärren är nära'; assert motor_egen_tid_till_kon(dag + interval '3 days') = 0, 'ingen egen tid då';
  -- Egen tid ges bara under halva taket
  delete from motor_turer; delete from motor_samtal; delete from pgmq.q_motor_handelser; insert into motor_turer (medlem, handelse, orsak, utfall, kostnad_usd, startad) values ('hanna-vik', '{"typ":"kort"}', 'x', 'klar', 20, now() - interval '7 hours');
  assert motor_egen_tid_till_kon(dag + interval '4 days') = 0, 'ingen egen tid vid halva taket';
  update motor_turer set kostnad_usd = 19.9; assert motor_egen_tid_till_kon(dag + interval '4 days') = 1, 'egen tid strax under halva taket'; delete from pgmq.q_motor_handelser;

  -- Den egna tavlan
  delete from docs where collection = 'kanban';
  insert into docs (collection, id, data) values ('kanban','k-mo-1','{"titel":"Eget","agare":"polly","kalla":"motor","status":"planerad","prioritet":9,"varde":4,"grund":{"typ":"intresse","text":"Gatufoto"},"logg":[]}'),
    ('kanban','k-varpen','{"titel":"Varpens","agare":"polly","kalla":"Varpen","status":"planerad","prioritet":2,"personer":["polly"]}'), ('kanban','k-eons','{"titel":"Eons","agare":"eon","kalla":"motor","status":"planerad","prioritet":1,"personer":["eon","polly"]}'),
    ('kanban','k-lyft','{"titel":"Lyft","agare":"team:Pollen","status":"pagar","prioritet":50,"personer":["polly"],"lyft":{"av":"hive"}}'), ('kanban','k-klart','{"titel":"Klart","agare":"polly","status":"klar"}'), ('kanban','k-annan','{"titel":"Annan","agare":"eon","status":"pagar","personer":"polly"}');
  delete from pgmq.q_motor_handelser;
  assert (select string_agg(id, ',') from motor_tavla('polly')) = 'k-lyft,k-varpen,k-mo-1,k-eons', 'tavlans ordning: '||(select string_agg(id, ',') from motor_tavla('polly'));
  assert (select egen and motor and grund = 'intresse' and varde = 4 and not lyft and not begard from motor_tavla('polly') where id = 'k-mo-1') and (select lyft and varde is null from motor_tavla('polly') where id = 'k-lyft') and (select egen and not motor from motor_tavla('polly') where id = 'k-varpen') and (select not egen and not motor from motor_tavla('polly') where id = 'k-eons'), 'eget, motor och medverkan';
  perform motor_kort_andra('a1','k-mo-1','polly','pagar','Börjat'); perform motor_kort_andra('a1','k-mo-1','polly','pagar','Börjat'); perform motor_kort_andra('a2','k-mo-1','polly',null,'Halvvägs');
  select data into v from docs where id = 'k-mo-1'; assert v ->> 'status' = 'pagar' and v ->> 'pagar_sedan' is not null and jsonb_array_length(v -> 'logg') = 2 and v #>> '{logg,0,av}' = 'Polly', 'kortet förs framåt en gång per handling: '||v::text;
  perform motor_kort_andra('a3','k-mo-1','polly','klar','Klart'); select data into v from docs where id = 'k-mo-1'; assert v ->> 'status' = 'klar' and v ->> 'klar' is not null, 'klart';
  perform motor_kort_andra('a4','k-varpen','polly',null,'Läget på Varpens kort'); select data into v from docs where id = 'k-varpen'; assert v ->> 'status' = 'planerad' and v #>> '{logg,0,andring}' = 'Läget på Varpens kort', 'lägesrad på eget kort utan logg sedan förut';
  assert not exists (select 1 from pgmq.q_motor_handelser), 'egna ändringar väcker ingen';
  n := 0;
  begin perform motor_kort_andra('b','k-varpen','polly','klar','x'); exception when others then n := n + 1; end;
  begin perform motor_kort_andra('b','k-eons','polly',null,'x'); exception when others then n := n + 1; end;
  begin perform motor_kort_andra('b','k-mo-1','polly','pagar','x'); exception when others then n := n + 1; end;
  begin perform motor_kort_andra('b','saknas','polly','klar','x'); exception when others then n := n + 1; end;
  begin perform motor_kort_andra('b','k-lyft','polly',null,'x'); exception when others then n := n + 1; end;
  assert n = 5, 'andras, teamets, klara och okända kort går inte att ändra, och Varpens kort byter inte läge. Stoppade '||n;
  -- Nya kort: tre öppna motorkort som mest, räknat i databasen, och samma kort skapas en gång
  delete from docs where collection = 'kanban';
  insert into docs (collection, id, data) select 'kanban','k-v'||x, jsonb_build_object('titel','V'||x,'agare','polly','status','pagar','kalla','Varpen','prioritet',x) from generate_series(1,22) x; delete from pgmq.q_motor_handelser;
  assert motor_kort_nytt('k-mo-5-0','polly','{"titel":"Ett","agare":"eon","status":"klar","kalla":"Varpen","prioritet":1}') = 'kort' and motor_kort_nytt('k-mo-5-0','polly','{"titel":"Ett"}') = 'kort', 'samma kort en gång';
  select data into v from docs where id = 'k-mo-5-0'; assert v ->> 'agare' = 'polly' and v ->> 'status' = 'planerad' and v ->> 'kalla' = 'motor' and v -> 'prioritet' = 'null'::jsonb and v -> 'personer' = '["polly"]', 'databasen sätter ägare, källa och läge: '||v::text;
  perform motor_kort_nytt('k-mo-6-0','polly','{"titel":"Två"}'); perform motor_kort_nytt('k-mo-7-0','polly','{"titel":"Tre"}');
  assert (select count(*) from motor_tavla('polly')) = 23 and (select count(*) from motor_tavla('polly') where motor) = 3, 'motorkorten syns fast tavlan är full: '||(select count(*) from motor_tavla('polly'));
  assert motor_motorkort('polly') = 3 and motor_motorkort('polly', 'k-mo-7-') = 2 and motor_motorkort('eon') = 0, 'räknas utan tavlans gräns';
  n := 0; begin perform motor_kort_nytt('k-mo-8-0','polly','{"titel":"Fyra"}'); exception when others then n := n + 1; end;
  begin perform motor_kort_nytt('k-annat','polly','{"titel":"Fel id"}'); exception when others then n := n + 1; end;
  begin perform motor_kort_nytt('k-mo-9-0','eon','{}'); exception when others then n := n + 1; end;
  assert n = 3 and motor_kort_nytt('k-mo-7-0','polly','{"titel":"Tre"}') = 'kort', 'det fjärde stoppas, omförsök av det tredje går igenom';
  perform motor_kort_andra('d1','k-mo-7-0','polly','klar','Klart'); assert motor_kort_andra('d1','k-mo-7-0','polly','klar','Klart') = 'kortet uppdaterat' and motor_kort_nytt('k-mo-8-0','polly','{"titel":"Fyra"}') = 'kort', 'klart kort ger plats, och omförsöket av klar går igenom';
  assert not exists (select 1 from pgmq.q_motor_handelser), 'nya egna kort väcker ingen';
  update docs set data = data - 'status' where id = 'k-mo-6-0'; n := 0; begin perform motor_kort_andra('d2','k-mo-6-0','polly','pagar','x'); exception when others then n := 1; end;
  assert (select data ->> 'status' from docs where id = 'k-mo-6-0') = 'ko', 'kort utan läge går inte förbi kön';
  delete from docs where collection = 'kanban';
  -- Högst tre pågår (R21 punkt 11): det fjärde ställs i kö
  insert into docs (collection, id, data) select 'kanban','k-p'||x, jsonb_build_object('agare','polly','status','pagar','kalla','Varpen') from generate_series(1,3) x;
  insert into docs (collection, id, data) values ('kanban','k-mo-2','{"agare":"polly","kalla":"motor","status":"planerad"}');
  m := motor_kort_andra('c1','k-mo-2','polly','pagar','Börjar'); assert m like 'kortet står i kö%' and (select data ->> 'status' = 'ko' and data ->> 'ko_sedan' is not null from docs where id = 'k-mo-2'), 'det fjärde kortet ställs i kö: '||m||' '||(select data::text from docs where id = 'k-mo-2');
  update docs set data = data || '{"status":"klar"}' where id = 'k-p1'; m := motor_kort_andra('c2','k-mo-2','polly','pagar','Nu'); assert m = 'kortet uppdaterat' and (select data ->> 'status' = 'pagar' from docs where id = 'k-mo-2'), 'plats ledig';

  -- Tömd källtext
  insert into docs (collection, id, data) values ('lardomar','l20','{"person":"polly","titel":"Töms","text":"Ordet skymningsblå"}'); perform motor_minnen_in(); assert exists (select 1 from motor_minnen('polly','skymningsblå',20) x where x.id = 'docs:lardomar:l20'), 'finns först';
  update docs set data = data || '{"text":""}' where id = 'l20'; assert not exists (select 1 from motor_minnen('polly','skymningsblå',20) x where x.id = 'docs:lardomar:l20'), 'tömd text visas inte';
  assert motor_kor() is not null, 'motor_kor fungerar';
  assert not has_function_privilege('anon','public.motor_kort_andra(text,text,text,text,text)','execute') and not has_function_privilege('authenticated','public.motor_egen_tid_till_kon(timestamptz)','execute') and not has_function_privilege('anon','public.motor_andel(text)','execute') and not has_function_privilege('anon','public.motor_tavla(text)','execute') and not has_function_privilege('anon','public.motor_kort_nytt(text,text,jsonb)','execute') and not has_function_privilege('authenticated','public.motor_motorkort(text,text)','execute') and not has_function_privilege('anon','public.motor_kostnad_notis()','execute') and not has_function_privilege('anon','public.motor_kor()','execute'), 'stängda';
  assert has_function_privilege('service_role','public.motor_kort_andra(text,text,text,text,text)','execute') and has_function_privilege('service_role','public.motor_andel(text)','execute') and has_function_privilege('service_role','public.motor_tavla(text)','execute') and has_function_privilege('service_role','public.motor_kort_nytt(text,text,jsonb)','execute') and has_function_privilege('service_role','public.motor_motorkort(text,text)','execute'), 'motorn når dem';
end $$;
select 'OK motor-egen-tid mot PostgreSQL';
