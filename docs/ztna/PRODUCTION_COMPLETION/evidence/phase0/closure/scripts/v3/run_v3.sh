#!/bin/bash
# Phase 0 v3 suite runner (DISPOSABLE trees only). Usage: run_v3.sh <V3dir> <tree> <label> <listfile: group<TAB>file>
# Per file: own SQLITE_DB_PATH, NODE_OPTIONS --import dbprobe.mjs (records every SQLite open + PRAGMA database_list at exit,
# children included), real-DB metadata (size+mtime ONLY; content never read) before/after, disposable-DB fingerprints.
# Any probe ALERT (open of a real-repository path) => stop-and-report (exit 9).
set -u
V="$1"; T="$2"; LABEL="$3"; LIST="$4"
N22="/c/Users/karthikeyan.j/AppData/Local/Programs/Skanda-Node22/node-v22.23.5-win-x64/node.exe"
RDB=/c/Users/karthikeyan.j/Downloads/Skandha/data
OUT="$V/runs/$LABEL"; rm -rf "$OUT"; mkdir -p "$OUT/probe" "$V/dbs" "$V/tmp"
cd "$T" || exit 2
case "$(cygpath -w "$PWD")" in *Downloads*Skandha*) echo "ABORT: real repo"; exit 3;; esac
export TMP="$(cygpath -w "$V/tmp")" TEMP="$(cygpath -w "$V/tmp")" SKANDA_ZTNA_JOBS=off
unset DATABASE_URL SKANDA_ZTNA_SCHEMA_AUTOCREATE SKANDA_ZTNA_SCHEMA_DB_ALLOWLIST JWT_SECRET NODE_ENV SKANDA_ENV CM_PG_ADMIN_URL
[ "${V3_MODE:-npm}" = l9c ] && export NODE_ENV=test SKANDA_ENV=test L9C_ALT_NODE="$(cygpath -w "$(which node)")"
PROBE_URL="file:///$(cygpath -m "$V/probe/dbprobe.mjs")"
NV=$("$N22" -v)
rmeta() { for x in skanda.sqlite skanda.sqlite-wal skanda.sqlite-shm; do printf '%s:%s;' "$x" "$(stat -c '%s@%Y' "$RDB/$x")"; done; }
# runtime/driver record (disposable db)
export SQLITE_DB_PATH="$(cygpath -w "$V/dbs/${LABEL}_drv.sqlite")"
mkdir -p .p0probe; cat > .p0probe/drv.ts <<'EOF'
import { getSqliteDriverInfo, sqliteManager } from '../server/db/sqliteManager';
const d = getSqliteDriverInfo(); const v = (sqliteManager.getDb().prepare('select sqlite_version() v').get() as any).v;
console.log('DRV ' + JSON.stringify({ ...d, sqlite: v, node: process.version }));
EOF
"$N22" node_modules/tsx/dist/cli.mjs .p0probe/drv.ts > "$OUT/driver.log" 2>&1; DRVJ=$(grep -o 'DRV .*' "$OUT/driver.log" | cut -c5-); DRV=$(echo "$DRVJ" | sed -nE 's/.*"driver":"([^"]+)".*/\1/p'); SQLV=$(echo "$DRVJ" | sed -nE 's/.*"sqlite":"([^"]+)".*/\1/p')
echo "$DRVJ" > "$OUT/driver.json"; rm -rf .p0probe "$V"/dbs/${LABEL}_drv.sqlite*
printf 'group\tfile\tcmd\tnode\tdriver\tsqlite\tdb_path\tutc_start\trc\texecuted\tpassed\tfailed\tskipped\tcount_source\tverdict\tlog\tlog_sha256\tprobe_procs\tprobe_opens\tprobe_distinct_files\tprobe_alerts\tprobe_drivers\tdisposable_db_fingerprints\treal_db_meta\tsecs\n' > "$OUT/results.tsv"
: > "$OUT/per_test.tsv"
while IFS=$'\t' read -r grp f; do
  [ -z "$f" ] && continue
  n=$(echo "$grp-$f" | tr '/:' '__')
  if [ "$f" != VITEST ] && [ "$f" != "NODETEST:${f#NODETEST:}" ] && [ ! -f "$f" ]; then
    printf '%s\t%s\t-\t%s\t%s\t%s\t-\t%s\tNA\t0\t0\t0\t0\tFILE_ABSENT_IN_TREE\tMISSING_FILE\t-\t-\t0\t0\t0\t0\t-\t-\t-\t0\n' "$grp" "$f" "$NV" "$DRV" "$SQLV" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" >> "$OUT/results.tsv"; continue; fi
  export SQLITE_DB_PATH="$(cygpath -w "$V/dbs/${LABEL}_$n.sqlite")"; case "$SQLITE_DB_PATH" in *Downloads*Skandha*) echo ABORT; exit 3;; esac
  PD="$OUT/probe/$n"; mkdir -p "$PD"; if [ "${V3_PROBE:-on}" = on ]; then export P0_PROBE_DIR="$(cygpath -w "$PD")" NODE_OPTIONS="--import=$PROBE_URL"; fi
  pre=$([ -e "$(cygpath -u "$SQLITE_DB_PATH")" ] && echo EXISTED || echo absent)
  mb=$(rmeta); utc=$(date -u +%Y-%m-%dT%H:%M:%SZ); start=$(date +%s)
  case "$f" in
    VITEST) cmd="node node_modules/vitest/vitest.mjs run --reporter=verbose"; timeout 1200 "$N22" node_modules/vitest/vitest.mjs run --reporter=verbose > "$OUT/$n.log" 2>&1; rc=$?;;
    NODETEST:*) ff="${f#NODETEST:}"; cmd="node --import tsx --test $ff"; timeout 900 "$N22" --import tsx --test "$ff" > "$OUT/$n.log" 2>&1; rc=$?;;
    *) cmd="node node_modules/tsx/dist/cli.mjs $f"; timeout 900 "$N22" node_modules/tsx/dist/cli.mjs "$f" > "$OUT/$n.log" 2>&1; rc=$?;;
  esac
  secs=$(( $(date +%s) - start )); ma=$(rmeta); unset NODE_OPTIONS P0_PROBE_DIR
  [ "$mb" = "$ma" ] && rm_="UNCHANGED" || rm_="CHANGED[$mb=>$ma]"
  # probe summary + disposable fingerprints (never hashes a real-repo path)
  ps=$(node "$V/probe/summarise.cjs" "$PD" "$(cygpath -w "$V")" "$pre" "$SQLITE_DB_PATH")
  IFS=$'\t' read -r pprocs popens pfiles palerts pdrivers pfp <<< "$ps"
  IFS=$'\t' read -r e p fl s src verdict < <(node "$V/counts.cjs" "$OUT/$n.log")
  printf '%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\n' "$grp" "$f" "$cmd" "$NV" "$DRV" "$SQLV" "$SQLITE_DB_PATH" "$utc" "$rc" "$e" "$p" "$fl" "$s" "$src" "$verdict" "runs/$LABEL/$n.log" "$(sha256sum "$OUT/$n.log" | cut -c1-64)" "$pprocs" "$popens" "$pfiles" "$palerts" "$pdrivers" "$pfp" "$rm_" "$secs" >> "$OUT/results.tsv"
  { sed -nE 's/^  (PASS|FAIL)  (.*)$/\1\t\2/p' "$OUT/$n.log"
    sed -nE 's/^\s*✓ PASS (.*)$/PASS\t\1/p; s/^\s*✗ FAIL (.*)$/FAIL\t\1/p' "$OUT/$n.log"
    sed -nE 's/^    ok [0-9]+ - (.*)$/PASS\t\1/p; s/^    not ok [0-9]+ - (.*)$/FAIL\t\1/p; s/^ok [0-9]+ - (.*)$/PASS\t\1/p; s/^not ok [0-9]+ - (.*)$/FAIL\t\1/p' "$OUT/$n.log"
    sed -E 's/\x1b\[[0-9;]*m//g' "$OUT/$n.log" | sed -nE 's/^ +✓ (.*) [0-9]+ms$/PASS\t\1/p; s/^ +× (.*) [0-9]+ms$/FAIL\t\1/p; s/^ +↓ (.*)$/SKIP\t\1/p'
  } | sed -E 's/ \([0-9.]+ ?m?s\)$//' | awk -F'\t' -v s="$f" '{print s"\t"$2"\t"$1}' >> "$OUT/per_test.tsv"
  if [ "$palerts" != "0" ]; then echo "STOP_AND_REPORT: probe alert in $f ($palerts)"; exit 9; fi
  rm -rf "$V"/dbs/${LABEL}_$n.sqlite* 2>/dev/null; rm -rf "$V"/tmp/* 2>/dev/null
done < "$LIST"
echo "$LABEL: files=$(($(wc -l < "$OUT/results.tsv")-1)) rc0=$(awk -F'\t' 'NR>1&&$9==0' "$OUT/results.tsv" | wc -l) nonzero=$(awk -F'\t' 'NR>1&&$9!=0&&$9!="NA"' "$OUT/results.tsv" | wc -l) absent=$(awk -F'\t' 'NR>1&&$9=="NA"' "$OUT/results.tsv" | wc -l) alerts=$(awk -F'\t' 'NR>1{a+=$21}END{print a+0}' "$OUT/results.tsv") per_test=$(wc -l < "$OUT/per_test.tsv") fail_lines=$(grep -c $'\tFAIL$' "$OUT/per_test.tsv")"
