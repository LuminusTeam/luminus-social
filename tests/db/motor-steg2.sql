-- Prov av 012 efter motor-pilot.sql (samma databas).
\set ON_ERROR_STOP on
truncate motor_samtal; delete from motor_mejl; delete from motor_vantar_ok; delete from motor_turer; delete from minne;
insert into minne (id, lager, titel, innehall, agare, personer, team, synlighet, fts) select 'o'||i, 'episodiskt', 'Bilder', 'Bilder i flödet', null, '{}', '{}', 'organisation', to_tsvector('swedish','Bilder i flödet') from generate_series(1,30) i;
insert into minne (id, lager, titel, innehall, agare, personer, team, synlighet, fts) values
 ('p1','episodiskt','Egen','Mitt löfte till Eon','polly','{}','{}','egen',to_tsvector('swedish','Mitt löfte till Eon')), ('p2','episodiskt','Logg','Polly skrev schemat',null,'{Polly}','{}','organisation',null),
 ('e1','episodiskt','Eons','Eons hemlighet om bilder','eon','{}','{}','egen',to_tsvector('swedish','Eons hemlighet om bilder')), ('t1','episodiskt','Team','Lundens bilder',null,'{}','{Lunden}','team',to_tsvector('swedish','Lundens bilder'));
do $$ declare ids text[]; n int; i int; m text[]; begin
  select array_agg(id) into ids from motor_minnen('polly','bilder',8);
  assert array_length(ids,1) = 8 and ids @> array['p1','p2'], 'egna minnen kommer med: '||array_to_string(ids,',');
  assert not ids && array['e1','t1'], 'andras egna och andra teams minnen syns aldrig';
  insert into minne (id, lager, titel, innehall, agare, synlighet) select 'q'||x, 'episodiskt','Egen','x','polly','egen' from generate_series(1,10) x;
  select count(*) into n from motor_minnen('polly','bilder',8) where agare = 'polly' or id = 'p2'; assert n = 4, 'högst hälften egna när annat passar bättre, blev '||n;
  select count(*) into n from motor_minnen('polly','',1); assert n = 1, 'ett minne';
  select count(*) into n from motor_minnen('finns-inte','bilder',8); assert n = 0, 'okänd medlem får inget';
  -- M28: en modell som alltid nekar väljs inte mer än sin andel
  n := 0;
  for i in 1..100 loop m := motor_modeller('polly','kort');
    if m[1] = 'claude-fable-5-2' then n := n + 1; insert into motor_turer (medlem, handelse, orsak, modell, handling, utfall) values ('polly','{}','x',m[2],'{"modellfel":["claude-fable-5-2: modellen svarade 404: nej"]}','klar');
    else insert into motor_turer (medlem, handelse, orsak, modell, utfall) values ('polly','{}','x',m[1],'klar'); end if; end loop;
  assert n between 5 and 15, 'nekande modell prövas '||n||' gånger';
  assert not has_function_privilege('anon', 'public.motor_minnen(text,text,integer)', 'execute'), 'stängd';
end $$;
select 'OK motor-steg2 mot PostgreSQL';
