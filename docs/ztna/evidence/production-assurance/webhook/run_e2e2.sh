#!/bin/bash
# WS-C end-to-end webhook run against the FULL scratch application (server.ts), disposable DB, synthetic data.
# Secrets are generated here, live only in this process environment, and are never written to disk.
SC="$1"; LABEL="${2:-e2e}"
WT="$SC/wt"; OUT="$SC/runs/$LABEL"; mkdir -p "$OUT" "$SC/dbs"
DB_U="$SC/dbs/${LABEL}.sqlite"; rm -f "$DB_U"*
export SQLITE_DB_PATH="$(cygpath -w "$DB_U")"
case "$SQLITE_DB_PATH" in *Downloads*Skandha*) echo "ABORT: db path in repo"; exit 3;; esac
unset DATABASE_URL
export SKANDA_ZTNA_JOBS=off NODE_ENV=test APP_PORT=3917 Z7P_PORT=3917 Z7P_TENANT="tenant-synthetic-$(date +%s)"
export TMP="$(cygpath -w "$SC/tmp")" TEMP="$(cygpath -w "$SC/tmp")"
export JWT_SECRET="$(node -e "process.stdout.write(require('crypto').randomBytes(48).toString('hex'))")"
if [ -z "$Z7P_NOSECRET" ]; then export ZTNA_WEBHOOK_SECRET="$(node -e "process.stdout.write(require('crypto').randomBytes(32).toString('hex'))")"; else unset ZTNA_WEBHOOK_SECRET; fi
export Z7P_SERVER_LOG="$(cygpath -w "$OUT/server.log")"
AUTH_BEFORE=$(sha256sum /c/Users/karthikeyan.j/Downloads/Skandha/data/skanda.sqlite | cut -c1-16)
cd "$WT" || exit 2
mkdir -p dist && [ -f dist/index.html ] || echo '<!doctype html><title>scratch</title>' > dist/index.html
node node_modules/tsx/dist/cli.mjs "$SC/e2e/seed.mts" > "$OUT/seed.log" 2>&1; echo "seed rc=$?"; cat "$OUT/seed.log" | grep -E "seed_db_target|seeded|ABORT"
node node_modules/tsx/dist/cli.mjs server.ts > "$OUT/server.log" 2>&1 &
SPID=$!
for i in $(seq 1 90); do
  if curl -s -o /dev/null "http://127.0.0.1:3917/" ; then echo "server up after ${i}s"; break; fi
  if ! kill -0 $SPID 2>/dev/null; then echo "server exited early"; break; fi
  sleep 1
done
node "$SC/e2e/${Z7P_CLIENT:-client.mjs}" > "$OUT/client.json" 2>&1; echo "client rc=$?"
kill $SPID 2>/dev/null; sleep 2; taskkill //F //T //PID $(ps -p $SPID -o winpid= 2>/dev/null | tr -d ' ') >/dev/null 2>&1
# make sure nothing still listens on 3917
for p in $(netstat -ano | grep ":3917 " | grep LISTENING | awk '{print $5}' | sort -u); do taskkill //F //PID $p >/dev/null 2>&1; done
node node_modules/tsx/dist/cli.mjs "$SC/e2e/count.mts" > "$OUT/count.log" 2>&1; cat "$OUT/count.log" | grep -E "security_events|item7_schema|ABORT"
grep -c -i "skanda.sqlite" "$OUT/server.log" | sed 's/^/server_log_mentions_skanda_sqlite=/'
grep -i "SqliteManager\|database" "$OUT/server.log" | grep -i "path\|fallback\|open" | head -3
AUTH_AFTER=$(sha256sum /c/Users/karthikeyan.j/Downloads/Skandha/data/skanda.sqlite | cut -c1-16)
echo "authoritative_main_before=$AUTH_BEFORE after=$AUTH_AFTER"
unset JWT_SECRET ZTNA_WEBHOOK_SECRET
