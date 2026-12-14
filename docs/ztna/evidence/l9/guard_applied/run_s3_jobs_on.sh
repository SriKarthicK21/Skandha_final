#!/bin/bash
# S3 (guarded tree): base ZTNA schema provisioned (opt-in seed), then a server start with jobs explicitly ON
# (2 s interval) but schema creation NOT enabled. A job tick must not create the item-7 schema.
NS="$1"; WC="$NS/wtcopy2"; OUT="$NS/runs/dbsafety_guard"; mkdir -p "$OUT"
export Z7P_WTCOPY="$(cygpath -w "$WC")"
cd "$WC" || exit 2
printf 'SQLITE_DB_PATH=data/skanda.sqlite\n' > .env
DB="$WC/data/skanda.sqlite"; DBW="$(cygpath -w "$DB")"
snap() { node "$(cygpath -w "$NS/dbsafety/snapshot.mjs")" "$DBW" > "$OUT/$1.json"; }
rm -f "$DB"*
SKANDA_ZTNA_SCHEMA_AUTOCREATE=1 SKANDA_ZTNA_SCHEMA_DB_ALLOWLIST="$(cygpath -w "$WC/data")" SQLITE_DB_PATH="$DBW" Z7P_ENABLE_ZTNA=1 node node_modules/tsx/dist/cli.mjs "$(cygpath -w "$NS/dbsafety/seed_tenant.mts")" > "$OUT/s3_seed.log" 2>&1
snap s3_0_before
( unset SQLITE_DB_PATH DATABASE_URL NODE_ENV SKANDA_ZTNA_SCHEMA_AUTOCREATE SKANDA_ZTNA_SCHEMA_DB_ALLOWLIST; SKANDA_ZTNA_JOBS=on SKANDA_ZTNA_JOB_INTERVAL_MS=2000 APP_PORT=3918 node node_modules/tsx/dist/cli.mjs server.ts > "$OUT/server_s3.log" 2>&1 & echo $! > "$OUT/pid" )
for i in $(seq 1 60); do curl -s -o /dev/null http://127.0.0.1:3918/ && break; sleep 1; done
sleep 10
kill $(cat "$OUT/pid") 2>/dev/null; sleep 2; for p in $(netstat -ano | grep ":3918 " | grep LISTENING | awk '{print $5}' | sort -u); do taskkill //F //PID $p >/dev/null 2>&1; done
snap s3_1_after_jobs_on
grep -c "ztna-jobs\] tenant job failed" "$OUT/server_s3.log" | sed 's/^/job tick failures logged (guard refusals expected): /'
rm -f .env
