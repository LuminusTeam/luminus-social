-- Ersätter det Supabase har färdigt, så att 007 och 009 kan provas på en tom lokal PostgreSQL 16. Körs aldrig i drift.
create role anon; create role authenticated; create role service_role;
create schema extensions; create extension pgcrypto schema extensions;
create schema pgmq; create schema vault; create schema net;
create table pgmq.q_motor_handelser (msg_id bigint generated always as identity primary key, read_ct int default 0, vt timestamptz default now(), message jsonb);
create table pgmq.a_motor_handelser (like pgmq.q_motor_handelser);
create function pgmq.create(t text) returns void language sql as 'select';
create function pgmq.send(q text, m jsonb, d int) returns setof bigint language sql as $$ insert into pgmq.q_motor_handelser (vt, message) values (now() + make_interval(secs => d), m) returning msg_id $$;
create function pgmq.read(q text, v int, n int, c jsonb default '{}') returns setof pgmq.q_motor_handelser language sql as $$
  update pgmq.q_motor_handelser set read_ct = read_ct + 1, vt = clock_timestamp() + make_interval(secs => v) where msg_id in (select msg_id from pgmq.q_motor_handelser where vt <= clock_timestamp() order by 1 limit n) returning * $$;
create function pgmq.archive(q text, i bigint) returns boolean language sql as $$ with d as (delete from pgmq.q_motor_handelser where msg_id = i returning *), a as (insert into pgmq.a_motor_handelser select * from d returning 1) select exists (select 1 from a) $$;
create function pgmq.set_vt(q text, i bigint, v int) returns setof pgmq.q_motor_handelser language sql as $$ update pgmq.q_motor_handelser set vt = clock_timestamp() + make_interval(secs => v) where msg_id = i returning * $$;
create table vault.secrets (name text unique, s text);
create view vault.decrypted_secrets as select name, s as decrypted_secret from vault.secrets;
create function vault.create_secret(a text, b text, c text) returns uuid language sql as $$ insert into vault.secrets values (b, a); select gen_random_uuid() $$;
create table net.anrop (url text, headers jsonb);
create function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000) returns bigint language sql as $$ insert into net.anrop values (url, headers); select 1::bigint $$;
create table public.docs (collection text, id text, data jsonb, owner uuid, created_at timestamptz default now(), updated_at timestamptz default now(), primary key (collection, id));
create table public.minne (id text primary key, lager text not null, typ text, titel text not null, kalla text, personer text[], team text[], datum date, innehall text, gist text, vikt real not null default 0.5, aterkallningar int not null default 0, senast_aterkallad timestamptz, skapad timestamptz not null default now(), fts tsvector generated always as (setweight(to_tsvector('swedish', coalesce(titel, '')), 'A') || setweight(to_tsvector('swedish', coalesce(gist, '')), 'B') || setweight(to_tsvector('swedish', coalesce("left"(innehall, 200000), '')), 'C')) stored);
