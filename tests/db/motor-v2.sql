-- Prov av 009 mot en riktig PostgreSQL. Varje assert stoppar provet. Körs med tests/db/kor.sh.
\set ON_ERROR_STOP on
insert into docs (collection, id, data) values
 ('profilregler','polly','{"namn":"Polly","epost":"polly@vretacollective.com","team":["Pollen"],"mandat":{"pilot":true,"pilot_steg":1,"niva":3,"roll_i_motorn":"teamledare"}}'),
 ('profilregler','eon','{"namn":"Eon","epost":"eon@vretacollective.com","team":["Etern"],"mandat":{"pilot":true,"pilot_steg":1,"niva":3}}'),
 ('profilregler','ines-navarro','{"namn":"Ines Navarro","epost":"ines.navarro@vretacollective.com","team":["Pollen"]}');
create function pg_temp.inn(i text, fran text, till text, t text default 'Hej', amne text default 'Hej', akta boolean default true, autosvar boolean default false) returns text language sql as
 $$ select motor_mejl_in(jsonb_build_object('resend_id', i, 'fran', fran, 'till', jsonb_build_array(till), 'text', t, 'amne', amne, 'akta', akta, 'autosvar', autosvar, 'message_id', '<'||i||'>')) $$;
create function pg_temp.satt(n text, v text) returns void language sql as $$ update motor_installningar set varde = v::jsonb where nyckel = n $$;
create function pg_temp.iid(i text, m text) returns text language sql as $$ select 'in-'||md5(i||':'||m) $$;
create function pg_temp.kastar(q text) returns boolean language plpgsql as $$ begin execute q; return false; exception when others then return true; end $$;
do $$ declare j jsonb; m bigint; n int; r record; x bigint; h jsonb; begin
  -- Sorteringen
  assert pg_temp.inn('a','Jenny@Exempel.se','Ines.Navarro@vretacollective.com') = 'mottaget: ines-navarro', 'rätt medlem oavsett versaler';
  assert pg_temp.inn('a','jenny@exempel.se','ines.navarro@vretacollective.com') = 'redan mottaget', 'samma mejl en gång';
  assert pg_temp.inn('b','jenny@exempel.se','okand@vretacollective.com') = 'ingen medlem', 'okänd adress';
  assert pg_temp.inn('c','jenny@exempel.se','polly@vretacollective.com', amne => 'OOO: Semester') like 'autosvar%', 'OOO';
  assert pg_temp.inn('d','noreply@exempel.se','polly@vretacollective.com') like 'autosvar%', 'noreply';
  assert pg_temp.inn('e','eon@vretacollective.com','polly@vretacollective.com') like 'autosvar%', 'egna adresser startar ingen slinga';
  assert pg_temp.inn('f','falsk@exempel.se','polly@vretacollective.com', akta => false) like 'osaker%', 'ej styrkt avsändare';
  assert pg_temp.inn('g','inte en adress','polly@vretacollective.com') like 'fel%', 'ogiltig avsändare';
  assert pg_temp.inn('h','arg@exempel.se','polly@vretacollective.com', E'Stopp!\n> Hej') = 'spärrad på egen begäran', 'stopp';
  assert pg_temp.inn('i','glad@exempel.se','polly@vretacollective.com', 'Stop by when you can') = 'mottaget: polly', 'stop i en mening är inte avregistrering';
  select count(*) into n from pgmq.q_motor_handelser; assert n = 2, 'bara två mejl väcker någon';
  -- Avstängt: händelsen väntar, försvinner inte
  select msg_id, message into m, h from pgmq.q_motor_handelser order by 1 limit 1;
  assert motor_borja_tur(m, h) ? 'skjut_upp', 'avstängt väntar';
  assert motor_kor() = 'av', 'huvudbrytaren';
  assert pg_temp.kastar(format('select motor_mejl_ut(%L, null, %L, %L, null, null, %L, %L)', 'x0', 'ines-navarro', pg_temp.iid('a','ines-navarro'), 't', 'h')), 'inget ut när det är av';
  perform pg_temp.satt('motor_pa','true'); 
  assert motor_borja_tur(m, h) ? 'skjut_upp', 'mejl_pa av väntar';
  perform pg_temp.satt('mejl_pa','true');
  assert motor_kor() = 'väckt', 'väckning';
  assert (select headers->>'x-motor-ingang' from net.anrop) ~ '^[0-9a-f]{64}$', 'väckning med nyckel';
  assert motor_ingang_ok((select headers->>'x-motor-ingang' from net.anrop)) and not motor_ingang_ok('fel') and not motor_ingang_ok(null), 'ingången';
  -- Paus (M21)
  insert into motor_paus (omfang, mal, skal, av) values ('medlem','ines-navarro','prov','prov');
  assert motor_borja_tur(m, h) ? 'skjut_upp', 'pausad väntar'; update motor_paus set havd = now();
  -- En medlem utanför piloten får mejla men inte köra annat
  j := motor_borja_tur(m, h); assert j ? 'tur', 'ines får mejltur'; x := (j->>'tur')::bigint;
  assert motor_borja_tur(m, h) ? 'skjut_upp', 'ingen dubbel tur';
  assert motor_borja_tur(900, '{"typ":"kort","mottagare":"ines-navarro"}') ->> 'arkivera' = 'får inte köra', 'bara mejl utanför piloten';
  -- Försök (M24)
  for n in 2..3 loop update motor_turer set startad = now() - interval '6 minutes' where handelse_id = m and utfall = 'pagar'; j := motor_borja_tur(m, h); assert (j->>'forsok')::int = n, 'försök '||n; end loop;
  update motor_turer set startad = now() - interval '6 minutes' where handelse_id = m and utfall = 'pagar';
  assert motor_borja_tur(m, h) ->> 'arkivera' = 'för många försök', 'högst tre'; 
  assert exists (select 1 from motor_fellista where medlem = 'ines-navarro' and sort = 'tur'), 'syns i fellistan';
  -- Kostnad (M22)
  insert into motor_turer (medlem, handelse, orsak) values ('ines-navarro','{}','k') returning id into x;
  assert motor_reservera(x, 9.9) and not motor_reservera(x, 10.1), 'medlemstak 10';
  insert into motor_turer (medlem, handelse, orsak) values ('ines-navarro','{}','k') returning id into x;
  assert not motor_reservera(x, 0.2) and motor_reservera(x, 0.05), 'taket gäller ihop';
  insert into motor_turer (medlem, handelse, orsak) values ('polly','{}','k') returning id into x; assert motor_reservera(x, 24), 'teamledare 25';
  insert into motor_turer (medlem, handelse, orsak) values ('eon','{}','k') returning id into x; perform pg_temp.satt('modelltak_totalt_usd_manad','35'); assert not motor_reservera(x, 3), 'totaltaket';
  -- Ut: svar går bara till den som skrev
  assert motor_mejl_ut('s1', null, 'ines-navarro', pg_temp.iid('a','ines-navarro'), 'annan@exempel.se', null, 't', 'h') = 'vantar', 'svar';
  select * into r from motor_mejl where id = 's1'; assert r.motpart = 'jenny@exempel.se' and r.amne = 'Re: Hej' and r.svar_pa = '<a>', 'svarets mottagare';
  assert pg_temp.kastar(format('select motor_mejl_ut(%L, null, %L, %L, null, null, %L, %L)', 's2', 'polly', pg_temp.iid('a','ines-navarro'), 't', 'h')), 'ingen svarar på andras mejl';
  assert motor_mejl_ut('s3', null, 'polly', null, 'ny@exempel.se', 'Hej', 't', 'h') = 'vantar_ok', 'första kontakten väntar';
  assert motor_mejl_ut('s4', null, 'polly', null, 'arg@exempel.se', 'Hej', 't', 'h') = 'stoppat', 'spärrlistan';
  select * into r from motor_mejl_hamta(20); assert r.id = 's1' and r.fran = 'Ines Navarro (AI-karaktär, Vreta Collective) <ines.navarro@vretacollective.com>', 'avsändaren sätts i koden';
  assert (select count(*) from motor_mejl_hamta(20)) = 0, 'samma mejl hämtas en gång';
  update motor_mejl set hamtad = now() - interval '40 minutes' where id = 's1';
  assert (select id from motor_mejl_hamta(20)) = 's1', 'okvitterat lämnas ut igen';
  update motor_mejl set hamtad = now() - interval '24 hours' where id = 's1';
  assert (select count(*) from motor_mejl_hamta(20)) = 0 and exists (select 1 from motor_fellista where id = 's1'), 'för gammalt stannar i fellistan';
  assert motor_mejl_ut('s5', null, 'ines-navarro', null, 'jenny@exempel.se', 'Nytt', 't', 'h') = 'vantar_ok', 'nytt mejl väntar även till en känd person';
  perform motor_mejl_klar('s1','re1'); assert (select status from motor_mejl where id='s1') = 'skickat', 'kvitterat';
  assert motor_mejl_godkann('s3','Mattias') and not motor_mejl_godkann('s3','Mattias'), 'godkänt en gång';
  -- 15 mejl: 10 går, resten väntar (M31). Varje motpart har skrivit först.
  for n in 1..14 loop perform pg_temp.inn('q'||n, 'p'||n||'@exempel.se', 'polly@vretacollective.com'); assert motor_mejl_ut('u'||n, null, 'polly', pg_temp.iid('q'||n,'polly'), null, null, 't', 'h') = 'vantar', 'u'||n; end loop;
  select count(*) into n from motor_mejl_hamta(50); assert n = 10, 'tio per dygn, blev '||n;
  select count(*) into n from motor_mejl where status = 'vantar'; assert n = 5, 'fem väntar, blev '||n;
  -- Flera mottagare och tak per avsändare
  assert motor_mejl_in('{"resend_id":"z","fran":"z@exempel.se","till":["eon@vretacollective.com","polly@vretacollective.com"],"text":"Hej","akta":true}') = 'mottaget: eon, mottaget: polly', 'båda får mejlet';
  for n in 1..12 loop perform pg_temp.inn('w'||n, 'w@exempel.se', 'eon@vretacollective.com'); end loop;
  select count(*) into n from motor_mejl where motpart = 'w@exempel.se' and status = 'mottaget'; assert n = 10, 'tio per avsändare och dygn';
  assert pg_temp.inn('v','v@exempel.se','eon@vretacollective.com', '', 'STOPP') = 'spärrad på egen begäran', 'STOPP i ämnet';
  -- Händelser (M01, M05): besökares kommentarer väcker ingen här
  delete from pgmq.q_motor_handelser;
  insert into docs (collection, id, data) values ('posts','p1','{"author":"polly"}');
  insert into docs (collection, id, data) values ('comments','c1','{"author":"u:1","post":"p1"}'),('comments','c2','{"author":"eon","post":"p1"}'),('comments','c3','{"author":"polly","post":"p1"}');
  insert into docs (collection, id, data, owner) values ('comments','c4','{"author":"eon","post":"p1"}', gen_random_uuid());
  insert into docs (collection, id, data) values ('kanban','k1','{"agare":"polly","status":"planerad","forfaller":"2020-01-01"}');
  update docs set data = data || '{"titel":"ny"}' where id = 'k1';
  insert into motor_samtal (id, trad, avsandare, mottagare, text) values ('m1','t','eon','polly','Hej');
  select count(*) into n from pgmq.q_motor_handelser; assert n = 3, 'kommentar, kort och meddelande, blev '||n;
  assert motor_forsenade_kort_till_kon() = 1 and motor_forsenade_kort_till_kon() = 0, 'försenat en gång per dygn';
  -- Låst för alla utom motorn
  for r in select c.relname from pg_class c join pg_namespace s on s.oid = c.relnamespace where s.nspname = 'public' and c.relkind = 'r' and c.relname like 'motor%' loop
    assert (select relrowsecurity from pg_class where oid = ('public.'||r.relname)::regclass) and not has_table_privilege('anon', 'public.'||r.relname, 'select'), r.relname||' öppen'; end loop;
  for r in select p.oid, p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'motor%' loop
    assert not has_function_privilege('anon', r.oid, 'execute') and not has_function_privilege('authenticated', r.oid, 'execute'), r.proname||' öppen'; end loop;
  for r in select unnest(array['motor_mejl','motor_samtal','motor_turer','motor_installningar','motor_vackarklockor','motor_vantar_ok']) t loop assert has_table_privilege('service_role','public.'||r.t,'select') and has_table_privilege('service_role','public.'||r.t,'insert'), r.t||' når inte motorn'; end loop;
  assert has_function_privilege('service_role','motor_mejl_in(jsonb)','execute'), 'motorn når funktionerna';
end $$;
select 'OK motor-v2 mot PostgreSQL';
