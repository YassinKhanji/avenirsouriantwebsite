#!/usr/bin/env bash
# Tests the backend end to end on this machine only: a new Postgres, both sites built, no real mailbox and no real data.
set -euo pipefail
cd "$(dirname "$0")/.."
root=$PWD; work=$(mktemp -d); bin=$(ls -d /usr/lib/postgresql/*/bin | tail -1); pids=()
chmod 755 "$work"; mkdir "$work/pg"
as() { if [ "$(id -u)" = 0 ]; then su postgres -c "$*"; else bash -c "$*"; fi; }
[ "$(id -u)" = 0 ] && chown postgres "$work/pg"
stop() { for p in "${pids[@]}"; do kill "$p" 2>/dev/null || true; done; as "$bin/pg_ctl -D $work/pg/data stop -m immediate" >/dev/null 2>&1 || true; rm -rf "$work"; }
trap stop EXIT
as "$bin/initdb -D $work/pg/data -A trust -U postgres" >/dev/null
as "$bin/pg_ctl -D $work/pg/data -o '-p 5544 -k $work/pg' -l $work/pg/log -w start" >/dev/null
db="host=localhost port=5544 user=postgres dbname=postgres"
psql "$db" -q -v ON_ERROR_STOP=1 -c "create role avenir_site login" -c "create role avenir_admin login"
for i in 1 2; do psql "$db" -q -v ON_ERROR_STOP=1 -f db/001_centre.sql -f db/002_roles.sql 2>/dev/null; done # safe to run twice

mkdir "$work/site" "$work/admin"
for s in site admin; do cp -r src public next.config.ts tsconfig.json package.json postcss.config.mjs "$work/$s/"; cp -rl node_modules "$work/$s/node_modules"; done
(cd "$work/site" && node node_modules/next/dist/bin/next build > build.log 2>&1) & a=$!
(cd "$work/admin" && SITE=admin node node_modules/next/dist/bin/next build > build.log 2>&1) & b=$!
wait $a || { tail -40 "$work/site/build.log"; exit 1; }
wait $b || { tail -40 "$work/admin/build.log"; exit 1; }
sed -n '/^Route/,$p' "$work/admin/build.log"

export NEXT_TELEMETRY_DISABLED=1
export SITE_URL=http://localhost:3811 ADMIN_URL=http://localhost:3812 SMTP_PORT=3813 GOOGLE_PORT=3814 STAFF_GATE_SECRET=test-only-0123456789-0123456789-0123
export TEST_DB="postgres://postgres@localhost:5544/postgres" TEST_SITE_DB="postgres://avenir_site@localhost:5544/postgres"
export SMTP_HOST=localhost SMTP_USER=test@test.ca SMTP_PASS=test CONTACT_EMAIL=centre@test.ca
(cd "$work/site" && DATABASE_URL="$TEST_SITE_DB" SITE_ORIGIN=$SITE_URL GOOGLE_SIGNIN_CLIENT_ID=id GOOGLE_SIGNIN_CLIENT_SECRET=test STRIPE_SECRET_KEY=sk_test_pretend STRIPE_WEBHOOK_SECRET=whsec_pretend PRETEND_STRIPE=http://localhost:3815 NODE_OPTIONS="--import $root/test/pretend-stripe.mjs" exec node node_modules/next/dist/bin/next start -p 3811 > run.log 2>&1) & pids+=($!)
(cd "$work/admin" && SITE=admin DATABASE_URL="postgres://avenir_admin@localhost:5544/postgres" ADMIN_ORIGIN=https://other.test,$ADMIN_URL GOOGLE_SIGNIN_CLIENT_ID=id PRETEND_GOOGLE_KEYS=http://localhost:3814 NODE_OPTIONS="--import $root/test/pretend-google.mjs" exec node node_modules/next/dist/bin/next start -p 3812 > run.log 2>&1) & pids+=($!)
for port in 3811 3812; do for _ in $(seq 60); do curl -s -o /dev/null "localhost:$port/" && break; sleep .25; done; done
node --test test/typed.test.mjs test/backend.test.mjs || { grep -hE "failed|Error|not s" "$work"/*/run.log | sort | uniq -c | head -30; exit 1; }
