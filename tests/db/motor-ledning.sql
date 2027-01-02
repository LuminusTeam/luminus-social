-- Prov av 014 efter motor-egen-tid.sql (samma databas).
\set ON_ERROR_STOP on
delete from motor_samtal; delete from motor_mejl; delete from motor_vantar_ok; delete from motor_turer; delete from motor_handelse_nycklar; delete from pgmq.q_motor_handelser; delete from motor_paus;
create function pg_temp.kastar(q text) returns boolean language plpgsql as $$ begin execute q; return false; exception when others then return true; end $$;
do $$ declare n int; i int; v jsonb; ledare int; mandag timestamptz := '2027-01-04 10:00+01'; f text := '{"titel":"Ljudvandring","verksamhet":"Vreta Sound System","kravspec":"Vad","nytta":"Varför","demo":"Så här"}'; begin
  update docs set data = data || '{"team":["Pollen"]}' where collection = 'profilregler' and id = 'polly';
  update docs set data = jsonb_set(data || '{"team":["Etern"]}', '{mandat,roll_i_motorn}', '"teamledare"') where collection = 'profilregler' and id = 'eon';
  assert motor_etern() = 'eon', 'Eon leder Etern: '||coalesce(motor_etern(), 'ingen');
  select count(*) into ledare from docs d where d.collection = 'profilregler' and d.data #>> '{mandat,roll_i_motorn}' = 'teamledare' and motor_ingar(d.id) and (motor_team(d.id))[1] is not null;
  assert ledare >= 2, 'minst två teamledare i piloten, är '||ledare;
  -- Ledningsmötet: avstängt från början, bara på mötesdagen och på dagen, en gång per ledare och vecka
  assert motor_ledningsmote_till_kon(mandag) = 0, 'avstängt från början';
  update motor_installningar set varde = 'true' where nyckel = 'ledningsmote_pa';
  assert motor_ledningsmote_till_kon('2027-01-05 10:00+01') = 0 and motor_ledningsmote_till_kon('2027-01-04 08:59+01') = 0 and motor_ledningsmote_till_kon('2027-01-04 16:00+01') = 0, 'bara måndag kl. 9–16';
  assert motor_ledningsmote_till_kon(mandag) = 1, 'en i taget'; for i in 1..30 loop perform motor_ledningsmote_till_kon(mandag); end loop;
  select count(*) into n from pgmq.q_motor_handelser where message ->> 'typ' = 'ledningsmote'; assert n = ledare, 'en gång per teamledare och vecka, blev '||n||' av '||ledare;
  assert (select message ->> 'orsak' from pgmq.q_motor_handelser where message ->> 'mottagare' = 'polly') = 'Pollens ledningsmöte, vecka 01', 'orsaken namnger teamet och veckan';
  for i in 1..30 loop perform motor_ledningsmote_till_kon(mandag + interval '7 days'); end loop;
  select count(*) into n from pgmq.q_motor_handelser where message ->> 'typ' = 'ledningsmote'; assert n = 2 * ledare, 'nästa vecka ett nytt möte, blev '||n;
  delete from pgmq.q_motor_handelser; assert motor_kor() is not null, 'motor_kor fungerar';
  -- Demotillfället: fredag kl. 13, minst två dygn bort
  assert motor_demo_nasta('2027-01-04 10:00+01') = '2027-01-08 13:00+01' and motor_demo_nasta('2027-01-07 10:00+01') = '2027-01-15 13:00+01' and motor_demo_nasta('2027-01-06 12:59+01') = '2027-01-08 13:00+01', 'nästa demo: '||motor_demo_nasta('2027-01-07 10:00+01')::text;
  -- Större förslag: bara teamledaren, bara ett uppdrag, alla tre delarna, inte Etern själv, högst två som väntar
  assert motor_forslag_nytt('fs-mo-1-0','polly', f::jsonb) = 'förslag till Etern' and motor_forslag_nytt('fs-mo-1-0','polly', f::jsonb) = 'förslag till Etern', 'ett förslag en gång';
  assert (select count(*) from motor_forslag) = 1 and (select team = 'Pollen' and fran = 'polly' and uppdrag = 'Vreta Sound System' and status = 'skickat' from motor_forslag where id = 'fs-mo-1-0'), 'förslaget sparas med team och uppdrag';
  assert (select count(*) from pgmq.q_motor_handelser where message ->> 'typ' = 'forslag' and message ->> 'mottagare' = 'eon' and message #>> '{kalla,id}' = 'fs-mo-1-0') = 1, 'Etern väcks en gång';
  n := 0;
  begin perform motor_forslag_nytt('fs-mo-2-0','hanna-vik', f::jsonb); exception when others then n := n + 1; end;
  begin perform motor_forslag_nytt('fs-mo-2-0','polly', (f::jsonb - 'demo')); exception when others then n := n + 1; end;
  begin perform motor_forslag_nytt('fs-mo-2-0','polly', f::jsonb || '{"verksamhet":"Något annat"}'); exception when others then n := n + 1; end;
  begin perform motor_forslag_nytt('fs-mo-2-0','eon', f::jsonb); exception when others then n := n + 1; end;
  begin perform motor_forslag_nytt('annat-id','polly', f::jsonb); exception when others then n := n + 1; end;
  assert n = 5, 'vanlig medlem, förslag utan demo, okänt uppdrag, Etern själv och fel id stoppas, stoppade '||n;
  perform motor_forslag_nytt('fs-mo-2-0','polly', f::jsonb || '{"titel":"Två"}');
  n := 0; begin perform motor_forslag_nytt('fs-mo-3-0','polly', f::jsonb || '{"titel":"Tre"}'); exception when others then n := 1; end; assert n = 1, 'det tredje väntande förslaget stoppas';
  -- Läsa: den som skickade och den som leder Etern, ingen annan
  assert motor_forslag_las('fs-mo-1-0','eon') ->> 'kravspec' = 'Vad' and (motor_forslag_las('fs-mo-1-0','eon') ->> 'hogst')::int = 2 and motor_forslag_las('fs-mo-1-0','polly') ->> 'titel' = 'Ljudvandring' and motor_forslag_las('fs-mo-1-0','hanna-vik') is null, 'bara avsändaren och Etern läser';
  assert motor_ledning_underlag('polly') ->> 'team' = 'Pollen' and jsonb_array_length(motor_ledning_underlag('polly') -> 'storforslag') = 2 and (motor_ledning_underlag('polly') ->> 'medlemmar')::int >= 1 and motor_ledning_underlag('polly') ? 'forslag', 'underlaget: '||motor_ledning_underlag('polly')::text;
  -- Beslut: bara Etern, förstudie ger kort, besked till teamet och lyft till Mattias
  delete from pgmq.q_motor_handelser;
  n := 0; begin perform motor_forslag_beslut('mo-9-0','fs-mo-1-0','polly','forstudie','Ja',2,null); exception when others then n := n + 1; end;
  begin perform motor_forslag_beslut('mo-9-0','fs-mo-1-0','eon','kanske','Ja',2,null); exception when others then n := n + 1; end;
  begin perform motor_forslag_beslut('mo-9-0','fs-mo-1-0','eon','forstudie','',2,null); exception when others then n := n + 1; end;
  begin perform motor_forslag_beslut('mo-9-0','finns-inte','eon','forstudie','Ja',2,null); exception when others then n := n + 1; end;
  assert n = 4, 'annan än Etern, okänt beslut, beslut utan skäl och okänt förslag stoppas, stoppade '||n;
  perform motor_forslag_beslut('mo-9-0','fs-mo-1-0','eon','forstudie','Stor nytta för lyssnarna.',2,null);
  assert motor_forslag_beslut('mo-9-0','fs-mo-1-0','eon','avsla','Ångrar mig',2,null) = 'förslaget är redan avgjort', 'ett beslut per förslag';
  assert (select status = 'forstudie' and kort = 'k-fs-mo-1-0' and beslut_av = 'eon' and demo_tid is not null from motor_forslag where id = 'fs-mo-1-0'), 'förslaget blev förstudie';
  select data into v from docs where collection = 'kanban' and id = 'k-fs-mo-1-0';
  assert v ->> 'agare' = 'team:Pollen' and v ->> 'slag' = 'forstudie' and v ->> 'status' = 'pagar' and v ->> 'samordnare' = 'polly' and v ->> 'verksamhet' = 'Vreta Sound System' and v ->> 'forfaller' ~ '^\d{4}-\d{2}-\d{2}$'
    and v ->> 'titel' = 'Förstudie: Ljudvandring' and v::text not like '%Varför%' and v::text not like '%Så här%', 'kortet är teamets och bär inte förslagets text: '||v::text;
  assert (select count(*) from motor_samtal where trad = 'forslag--fs-mo-1-0' and mottagare = 'polly' and avsandare = 'eon') = 1 and (select count(*) from motor_samtal where trad = 'forslag--fs-mo-1-0' and lyft_till = 'mattias' and text like '%Du kan stoppa den.') = 1, 'besked till teamet och lyft till Mattias';
  assert (select egen and slag = 'forstudie' from motor_tavla('polly') where id = 'k-fs-mo-1-0') and exists (select 1 from motor_initiativ('hanna-vik') where id = 'k-fs-mo-1-0') and motor_kort_andra('fsu1','k-fs-mo-1-0','polly',null,'Skiss klar') = 'kortet uppdaterat', 'ledaren samordnar förstudien, och teamet kan bygga på den';
  assert motor_forslag_beslut('mo-10-0','fs-mo-2-0','eon','avsla','För stort just nu.',2,null) = 'förslaget avslaget', 'avslag';
  assert (select status = 'avslaget' from motor_forslag where id = 'fs-mo-2-0') and (select count(*) from motor_samtal where id = 'mo-10-0' and mottagare = 'polly') = 1
    and not exists (select 1 from docs where id = 'k-fs-mo-2-0'), 'avslag ger besked men inget kort';
  -- Högst två förstudier samtidigt
  perform motor_forslag_nytt('fs-mo-4-0','polly', f::jsonb || '{"titel":"Fyra"}'); perform motor_forslag_nytt('fs-mo-5-0','polly', f::jsonb || '{"titel":"Fem"}');
  perform motor_forslag_beslut('mo-11-0','fs-mo-4-0','eon','forstudie','Ja.',2,null);
  n := 0; begin perform motor_forslag_beslut('mo-12-0','fs-mo-5-0','eon','forstudie','Ja.',2,null); exception when others then n := 1; end; assert n = 1 and (select status = 'skickat' from motor_forslag where id = 'fs-mo-5-0'), 'den tredje förstudien stoppas och förslaget väntar';
  -- Platsen blir ledig när förstudien har visats: kortet klart eller demotiden passerad
  update docs set data = data || '{"status":"klar"}' where collection = 'kanban' and id = 'k-fs-mo-1-0';
  assert motor_forstudier_pagar() = 1, 'ett klart kort håller ingen plats: '||motor_forstudier_pagar();
  perform motor_forstudier_visade(); assert (select status = 'visat' from motor_forslag where id = 'fs-mo-1-0'), 'förslaget blev visat';
  update motor_forslag set demo_tid = now() - interval '1 hour' where id = 'fs-mo-4-0'; assert motor_forstudier_pagar() = 0, 'passerad demo håller ingen plats';
  update motor_forslag set demo_tid = now() + interval '3 days' where id = 'fs-mo-4-0'; assert motor_forstudier_pagar() = 1 and (motor_forslag_las('fs-mo-5-0','eon') ->> 'pagaende')::int = 1, 'pågående räknas';
  -- Ett väntande förslag tas upp igen nästa vardag, ett i taget, men inte när alla platser är upptagna och inte på helgen
  delete from pgmq.q_motor_handelser; update motor_forslag set skapad = '2027-01-04 10:00+01' where id = 'fs-mo-5-0';
  assert motor_forslag_vack('2027-01-04 15:00+01') = 0 and motor_forslag_vack('2027-01-09 10:00+01') = 0 and motor_forslag_vack('2027-01-05 08:00+01') = 0, 'inte samma dag, inte på helgen, inte före nio';
  assert motor_forslag_vack('2027-01-05 10:00+01') = 1, 'väcks nästa vardag'; assert motor_forslag_vack('2027-01-05 11:00+01') = 0, 'en gång per dag';
  assert (select count(*) from pgmq.q_motor_handelser where message ->> 'typ' = 'forslag' and message ->> 'mottagare' = 'eon' and message #>> '{kalla,id}' = 'fs-mo-5-0') = 1, 'Etern väcks för det väntande förslaget';
  delete from pgmq.q_motor_handelser; update motor_installningar set varde = '1' where nyckel = 'forstudier_hogst';
  assert motor_forslag_vack('2027-01-06 10:00+01') = 0, 'ingen väcks när alla platser är upptagna'; update motor_installningar set varde = '2' where nyckel = 'forstudier_hogst';
  update docs set data = jsonb_set(data, '{mandat,pilot}', 'false') where collection = 'profilregler' and id = 'eon'; assert motor_forslag_vack('2027-01-06 10:00+01') = 0, 'utan Etern väcks ingen';
  update docs set data = jsonb_set(data, '{mandat,pilot}', 'true') where collection = 'profilregler' and id = 'eon'; assert motor_forslag_vack('2027-01-06 10:00+01') = 1, 'när Etern är tillbaka tas förslaget upp';
  delete from pgmq.q_motor_handelser;
  -- Mattias stoppar: kortet arkiveras, teamet får besked, och platsen blir ledig
  assert motor_forslag_stoppa('fs-mo-4-0','Inte nu.') = 'förstudien stoppad', 'stopp'; assert motor_forslag_stoppa('fs-mo-4-0','Inte nu.') = 'redan stoppad', 'stopp en gång';
  assert (select status = 'stoppat' from motor_forslag where id = 'fs-mo-4-0')
    and (select data ->> 'status' = 'arkiverad' from docs where id = 'k-fs-mo-4-0') and (select count(*) from motor_samtal where id = 'stopp-fs-mo-4-0' and mottagare = 'polly') = 1, 'stoppad förstudie';
  assert pg_temp.kastar('select motor_forslag_stoppa(''fs-mo-2-0'',''x'')') and motor_forslag_beslut('mo-12-0','fs-mo-5-0','eon','forstudie','Ja.',2,null) = 'förstudie beslutad', 'bara pågående förstudier stoppas, och platsen blev ledig';
  -- Stängt utåt
  assert not has_table_privilege('anon','public.motor_forslag','select') and not has_table_privilege('authenticated','public.motor_forslag','select') and not has_function_privilege('anon','public.motor_forslag_nytt(text,text,jsonb)','execute')
    and not has_function_privilege('authenticated','public.motor_forslag_beslut(text,text,text,text,text,int,bigint)','execute') and not has_function_privilege('anon','public.motor_forslag_las(text,text)','execute')
    and not has_function_privilege('anon','public.motor_ledning_underlag(text)','execute') and not has_function_privilege('anon','public.motor_forslag_stoppa(text,text)','execute') and not has_function_privilege('service_role','public.motor_forslag_stoppa(text,text)','execute')
    and not has_function_privilege('service_role','public.motor_forstudier_visade()','execute') and not has_function_privilege('anon','public.motor_forslag_vack(timestamptz)','execute') and not has_function_privilege('anon','public.motor_etern()','execute') and not has_function_privilege('anon','public.motor_demo_nasta(timestamptz)','execute') and not has_function_privilege('anon','public.motor_ledningsmote_till_kon(timestamptz)','execute'), 'stängda, och motorn kan inte stoppa åt Mattias';
  assert has_function_privilege('service_role','public.motor_forslag_nytt(text,text,jsonb)','execute') and has_function_privilege('service_role','public.motor_forslag_beslut(text,text,text,text,text,int,bigint)','execute') and has_function_privilege('service_role','public.motor_forslag_las(text,text)','execute') and has_function_privilege('service_role','public.motor_ledning_underlag(text)','execute'), 'motorn når dem';
end $$;
select 'OK motor-ledning mot PostgreSQL';
