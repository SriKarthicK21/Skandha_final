#!/bin/bash
# Webhook end-to-end (ZTNA-020) against a DISPOSABLE tree: synthetic tenant, disposable DB, secrets generated in-process only.
# Adapted from the L9C harness (docs/ztna/evidence/production-assurance/webhook/run_e2e2.sh; old scratch e2e/run_e2e_n22.sh).
set -u
NS="$1"; TREE="$2"; LABEL="$3"; FIN="$NS/fin"; OLD="/c/Users/KARTHI~1.J/AppData/Local/Temp/claude/f6f36b70257a32ec/952cde1d-0f0f-4a40-9092-300b99762d6a/scratchpad"
N22="/c/Users/karthikeyan.j/AppData/Local/Programs/Skanda-Node22/node-v22.23.5-win-x64/node.exe"
WT="$NS/$TREE"; OUT="$FIN/runs/$LABEL"; E="$FIN/e2e_$LABEL"; rm -rf "$OUT" "$E"; mkdir -p "$OUT" "$E" "$FIN/dbs" "$FIN/tmp"
OLDW='C:/Users/KARTHI~1.J/AppData/Local/Temp/claude/f6f36b70257a32ec/952cde1d-0f0f-4a40-9092-300b99762d6a/scratchpad/wt'
NEWW="$(cygpath -m "$WT")"
NSM="$(cygpath -m "$NS")"; export Z7P_TREE="$TREE"
for f in seed_t.mts count_t.mts client2.mjs; do sed -E "s#C:/Users/[^/]+/AppData/Local/Temp/claude/f6f36b70257a32ec/[^/]+/scratchpad/#$NSM/#g" "$OLD/e2e/$f" > "$E/$f"; done
grep -l 'f6f36b70257a32ec' "$E"/* && { echo "ABORT: old path remains"; exit 4; }
DB_U="$FIN/dbs/${LABEL}.sqlite"; rm -f "$DB_U"*
export SQLITE_DB_PATH="$(cygpath -w "$DB_U")"
case "$SQLITE_DB_PATH" in *Downloads*Skandha*) echo "ABORT: db path in repo"; exit 3;; esac
unset DATABASE_URL SKANDA_ENV
export SKANDA_ZTNA_SCHEMA_AUTOCREATE=1 SKANDA_ZTNA_SCHEMA_DB_ALLOWLIST="$(cygpath -w "$FIN/dbs")" SKANDA_ZTNA_JOBS=off NODE_ENV=test APP_PORT=3917 Z7P_PORT=3917 Z7P_TENANT="tenant-synthetic-$(date +%s)"
export TMP="$(cygpath -w "$FIN/tmp")" TEMP="$(cygpath -w "$FIN/tmp")"
export JWT_SECRET="$(node -e "process.stdout.write(require('crypto').randomBytes(48).toString('hex'))")"
export ZTNA_WEBHOOK_SECRET="$(node -e "process.stdout.write(require('crypto').randomBytes(32).toString('hex'))")"
export Z7P_SERVER_LOG="$(cygpath -w "$OUT/server.log")"
netstat -ano | grep -q ":3917 .*LISTENING" && { echo "ABORT: port 3917 busy"; exit 5; }
cd "$WT" || exit 2
mkdir -p dist && [ -f dist/index.html ] || echo '<!doctype html><title>scratch</title>' > dist/index.html
"$N22" node_modules/tsx/dist/cli.mjs "$E/seed_t.mts" > "$OUT/seed.log" 2>&1; echo "seed rc=$?"; grep -E "seeded|ABORT" "$OUT/seed.log"
"$N22" node_modules/tsx/dist/cli.mjs server.ts > "$OUT/server.log" 2>&1 &
SPID=$!
for i in $(seq 1 120); do
  if curl -s -o /dev/null "http://127.0.0.1:3917/" ; then echo "server up after ${i}s"; break; fi
  if ! kill -0 $SPID 2>/dev/null; then echo "server exited early"; break; fi
  sleep 1
done
node "$E/client2.mjs" > "$OUT/client.json" 2>&1; echo "client rc=$?"
kill $SPID 2>/dev/null; sleep 2; taskkill //F //T //PID $(ps -p $SPID -o winpid= 2>/dev/null | tr -d ' ') >/dev/null 2>&1
for p in $(netstat -ano | grep ":3917 " | grep LISTENING | awk '{print $5}' | sort -u); do taskkill //F //PID $p >/dev/null 2>&1; done
node -e "const d=JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'));const c=d.cases||[];console.log('cases='+c.length+' pass='+c.filter(x=>x.pass).length+' fail='+c.filter(x=>!x.pass).map(x=>x.id||x.name).join(',')+' leak='+JSON.stringify(d.leak))" "$OUT/client.json" 2>&1
grep -o 'Connecting to SQLite database at: .*' "$OUT/server.log" | sort -u | sed 's/^/server_db: /'
unset JWT_SECRET ZTNA_WEBHOOK_SECRET
