#!/bin/sh
# Provar motorns migrationer mot en tillfällig lokal PostgreSQL 16. Rör aldrig Supabase.
set -e
cd "$(dirname "$0")/../.."
B=/usr/lib/postgresql/16/bin; D=$(mktemp -d); chmod 755 "$D"
SOM=""; if [ "$(id -u)" = 0 ]; then chown postgres "$D"; SOM="runuser -u postgres --"; fi
$SOM $B/initdb -D "$D/d" -A trust -U postgres >/dev/null
$SOM $B/pg_ctl -D "$D/d" -o "-k $D -p 5499 -c listen_addresses=''" -l "$D/logg" -w start >/dev/null
trap '$SOM $B/pg_ctl -D "$D/d" -m immediate stop >/dev/null; rm -rf "$D"' EXIT
P="psql -h $D -p 5499 -U postgres -v ON_ERROR_STOP=1 -q -t"
$P -f tests/db/stubbar.sql
grep -v '^create extension if not exists pgmq' supabase/007_motor_grund.sql | $P >/dev/null
$P -f supabase/009_motor_v2.sql >/dev/null; $P -f supabase/009_motor_v2.sql >/dev/null 2>&1
$P -f tests/db/motor-v2.sql
$P -f supabase/011_motor_pilot.sql >/dev/null 2>&1; $P -f supabase/011_motor_pilot.sql >/dev/null 2>&1
$P -f tests/db/motor-pilot.sql
$P -f supabase/012_motor_steg2.sql >/dev/null 2>&1; $P -f supabase/012_motor_steg2.sql >/dev/null
$P -f tests/db/motor-steg2.sql
$P -f supabase/013_motor_egen_tid.sql >/dev/null 2>&1; $P -f supabase/013_motor_egen_tid.sql >/dev/null
$P -f tests/db/motor-egen-tid.sql
$P -f supabase/014_motor_ledning.sql >/dev/null 2>&1; $P -f supabase/014_motor_ledning.sql >/dev/null
$P -f tests/db/motor-ledning.sql
