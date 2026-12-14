#!/bin/bash
# §4A dynamic startup traces on DISPOSABLE databases in the disposable copy (fcopy). Production mode is NOT run (Invocation: not allowed).
# Modes: M1 dev/jobs off; M2 dev/jobs on; M3 first ZTNA HTTP request (unauthenticated) after M1-style start;
#        M4 lazy ZTNA repository access in-process (default guard config, then AUTOCREATE opt-in on an allowlisted scratch dir);
#        M5 startup against an EXISTING schema missing the HIPAA tables (does startup alter an existing schema?).
set -u
NS="$1"; F="$NS/cur3"; FIN="$NS/v3"; OUT="$FIN/runs/startup"; rm -rf "$OUT"; mkdir -p "$OUT" "$FIN/sdb" "$FIN/tmp"
N22="/c/Users/karthikeyan.j/AppData/Local/Programs/Skanda-Node22/node-v22.23.5-win-x64/node.exe"
BS="$(cygpath -w "$F/node_modules/better-sqlite3")"; PORT=3921
RDB=/c/Users/karthikeyan.j/Downloads/Skandha/data
rproxy() { for x in skanda.sqlite skanda.sqlite-wal skanda.sqlite-shm; do printf "%s:%s;" "$x" "$(stat -c %s@%Y "$RDB/$x")"; done; }
cd "$F" || exit 2
export P0_PROBE_DIR="$(cygpath -w "$OUT/probe")" NODE_OPTIONS="--import=file:///$(cygpath -m "$FIN/probe/dbprobe.mjs")"; mkdir -p "$OUT/probe"
export TMP="$(cygpath -w "$FIN/tmp")" TEMP="$(cygpath -w "$FIN/tmp")"
unset DATABASE_URL SKANDA_ZTNA_SCHEMA_AUTOCREATE SKANDA_ZTNA_SCHEMA_DB_ALLOWLIST NODE_ENV SKANDA_ENV JWT_SECRET
netstat -ano | grep -q ":$PORT .*LISTENING" && { echo "ABORT: port busy"; exit 5; }
start_stop() { # $1 label, $2 db, $3 extra-request(yes/no)
  local L="$1" DB="$2"; export SQLITE_DB_PATH="$(cygpath -w "$DB")"; case "$SQLITE_DB_PATH" in *Downloads*Skandha*) echo ABORT; exit 3;; esac
  local pb=$(rproxy)
  APP_PORT=$PORT "$N22" node_modules/tsx/dist/cli.mjs server.ts > "$OUT/$L.server.log" 2>&1 &
  local SPID=$! up=no
  for i in $(seq 1 150); do curl -s -o /dev/null "http://127.0.0.1:$PORT/" && { up="yes(${i}s)"; break; }; kill -0 $SPID 2>/dev/null || { up=exited; break; }; sleep 1; done
  sleep 3
  if [ "$3" = yes ]; then curl -s -o "$OUT/$L.ztna_resp.txt" -w '%{http_code}' "http://127.0.0.1:$PORT/api/ztna/decisions" > "$OUT/$L.ztna_code.txt"; sleep 2; fi
  kill $SPID 2>/dev/null; sleep 2; taskkill //F //T //PID $(ps -p $SPID -o winpid= 2>/dev/null | tr -d ' ') >/dev/null 2>&1
  for p in $(netstat -ano | grep ":$PORT " | grep LISTENING | awk '{print $5}' | sort -u); do taskkill //F //PID $p >/dev/null 2>&1; done; sleep 2
  local pa=$(rproxy)
  echo "$L: up=$up ztna_http=$(cat "$OUT/$L.ztna_code.txt" 2>/dev/null) connect=$(grep -o 'Connecting to SQLite database at: .*' "$OUT/$L.server.log" | sort -u | sed 's/.*at: //' | tr '\n' ' ') real_db_proxy=$([ "$pb" = "$pa" ] && echo UNCHANGED || echo "CHANGED[$pb=>$pa]")"
  "$N22" "$NS/fin/snapshot.cjs" "$BS" "$(cygpath -w "$DB")" "$OUT/$L.schema.json"
}
echo "== M1 dev, jobs off"; export SKANDA_ZTNA_JOBS=off; start_stop M1_dev_jobsoff "$FIN/sdb/m1.sqlite" no
echo "== M2 dev, jobs on"; export SKANDA_ZTNA_JOBS=on; start_stop M2_dev_jobson "$FIN/sdb/m2.sqlite" no; export SKANDA_ZTNA_JOBS=off
echo "== M3 dev, first ZTNA HTTP request (unauthenticated)"; start_stop M3_first_ztna_request "$FIN/sdb/m3.sqlite" yes
echo "== M4 lazy ZTNA repository access in-process"
mkdir -p .p0probe; cat > .p0probe/lazy.ts <<'EOF'
import { ztnaRepository } from '../server/repositories/ZtnaRepository';
import { ztnaDecisionRepository } from '../server/repositories/ZtnaDecisionRepository';
const r: any = {};
try { r.getSecurityEvents = (ztnaRepository as any).getSecurityEvents('tenant-trace', 5).length; } catch (e: any) { r.getSecurityEvents = 'THREW ' + (e.code || e.name) + ': ' + String(e.message).slice(0, 120); }
try { (ztnaDecisionRepository as any).ensureSchema(); r.decisionEnsureSchema = 'OK'; } catch (e: any) { r.decisionEnsureSchema = 'THREW ' + (e.code || e.name) + ': ' + String(e.message).slice(0, 120); }
console.log('LAZY ' + JSON.stringify(r));
EOF
for cfg in default optin; do
  DB="$FIN/sdb/m4_$cfg.sqlite"; export SQLITE_DB_PATH="$(cygpath -w "$DB")"
  if [ $cfg = optin ]; then export SKANDA_ZTNA_SCHEMA_AUTOCREATE=1 SKANDA_ZTNA_SCHEMA_DB_ALLOWLIST="$(cygpath -w "$FIN/sdb")"; fi
  pb=$(rproxy); "$N22" node_modules/tsx/dist/cli.mjs .p0probe/lazy.ts > "$OUT/M4_$cfg.log" 2>&1; pa=$(rproxy)
  echo "M4_$cfg: $(grep -o 'LAZY .*' "$OUT/M4_$cfg.log") real_db_proxy=$([ "$pb" = "$pa" ] && echo UNCHANGED || echo CHANGED)"
  "$N22" "$NS/fin/snapshot.cjs" "$BS" "$(cygpath -w "$DB")" "$OUT/M4_$cfg.schema.json"
  unset SKANDA_ZTNA_SCHEMA_AUTOCREATE SKANDA_ZTNA_SCHEMA_DB_ALLOWLIST
done
rm -rf .p0probe
echo "== M5 existing schema without HIPAA tables -> restart"
cp "$FIN/sdb/m1.sqlite" "$FIN/sdb/m5.sqlite"; rm -f "$FIN/sdb/m5.sqlite-wal" "$FIN/sdb/m5.sqlite-shm"
"$N22" -e "const D=require(process.argv[1]);const d=new D(process.argv[2]);const t=d.prepare(\"select name from sqlite_master where type='table' and name like 'hipaa_%'\").all().map(r=>r.name);for(const n of t)d.exec('DROP TABLE \"'+n+'\"');d.close();console.log('dropped hipaa tables: '+t.length)" "$BS" "$(cygpath -w "$FIN/sdb/m5.sqlite")"
"$N22" "$NS/fin/snapshot.cjs" "$BS" "$(cygpath -w "$FIN/sdb/m5.sqlite")" "$OUT/M5_before.schema.json"
start_stop M5_existing_schema_restart "$FIN/sdb/m5.sqlite" no
echo "STARTUP TRACE DONE"
