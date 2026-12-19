#!/usr/bin/env bash
# Loads the demo season into the LOCAL Supabase stack (never the live project):
# a skier, Sam T., signed in as season@test.local, with four pairs of skis,
# 20 shared waxes and about 80 rated days at Canmore and Peter Lougheed.
# Run from the repository root, with `npx supabase start` already up:
#
#     bash scripts/demo-season/load.sh
#
# It replaces the account's skis, waxes, wax jobs and conditions each time, so
# a rerun gives the same season. Sign in to the local app with
#     season@test.local   LocalOnly-2026!
# (a password for the local copy only).
set -euo pipefail
cd "$(dirname "$0")"

DB_HOST=127.0.0.1 DB_PORT=54322 API=http://127.0.0.1:54321
EMAIL=season@test.local PASSWORD='LocalOnly-2026!'
export PGPASSWORD=postgres
P="psql -h $DB_HOST -p $DB_PORT -U postgres -v ON_ERROR_STOP=1 -q"

# The account: made through the local auth admin API the first time.
U=$($P -Atc "select id from auth.users where email='$EMAIL'")
if [ -z "$U" ]; then
  KEY=$(cd ../.. && npx supabase status -o env 2>/dev/null | sed -n 's/^SECRET_KEY="\{0,1\}\([^"]*\)"\{0,1\}$/\1/p')
  $P -c "insert into public.signup_invites (email) values ('$EMAIL') on conflict do nothing"
  curl -sf -X POST "$API/auth/v1/admin/users" -H "apikey: $KEY" -H "Authorization: Bearer $KEY" -H 'Content-Type: application/json' \
    -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\",\"email_confirm\":true}" >/dev/null
  U=$($P -Atc "select id from auth.users where email='$EMAIL'")
fi

venue() { $P -Atc "select id from public.venues where user_id is null and name='$1' limit 1"; }
CANMORE=$(venue 'Canmore Nordic Centre')
POCATERRA=$(venue 'Peter Lougheed (Pocaterra)')

$P -c "begin;
delete from public.wax_session_layers where user_id='$U';
delete from public.wax_sessions where user_id='$U';
delete from public.conditions where user_id='$U';
delete from public.user_products where user_id='$U';
delete from public.skis where user_id='$U';
commit;"
python3 -I gen.py "$U" "$CANMORE" "$POCATERRA" | $P -f -
$P -Atc "select count(*) || ' sessions, ' || count(*) filter (where technique='skate' and venue_id='$POCATERRA') || ' skate days at Pocaterra' from public.wax_sessions where user_id='$U'"
