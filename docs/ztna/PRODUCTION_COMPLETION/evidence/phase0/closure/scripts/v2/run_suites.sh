#!/bin/bash
# Phase 0 finalization suite runner (DISPOSABLE trees only).
# Usage: run_suites.sh <NS> <tree-dir> <label> <envmode: npm|l9c> <listfile: group<TAB>file>
# Writes $NS/fin/runs/<label>/{results.tsv,per_test.tsv,*.log}. Every file runs individually with its own disposable SQLITE_DB_PATH.
# Proof of override: the "[SqliteManager] Connecting to SQLite database at:" lines in each log are captured and checked.
set -u
NS="$1"; T="$2"; LABEL="$3"; MODE="$4"; LIST="$5"
N22="/c/Users/karthikeyan.j/AppData/Local/Programs/Skanda-Node22/node-v22.23.5-win-x64/node.exe"
OUT="$NS/fin/runs/$LABEL"; rm -rf "$OUT"; mkdir -p "$OUT" "$NS/fin/dbs" "$NS/fin/tmp"
cd "$T" || exit 2
case "$(cygpath -w "$PWD")" in *Downloads*Skandha*) echo "ABORT: tree is the real repo"; exit 3;; esac
export TMP="$(cygpath -w "$NS/fin/tmp")" TEMP="$(cygpath -w "$NS/fin/tmp")" SKANDA_ZTNA_JOBS=off
unset DATABASE_URL SKANDA_ZTNA_SCHEMA_AUTOCREATE SKANDA_ZTNA_SCHEMA_DB_ALLOWLIST JWT_SECRET NODE_ENV SKANDA_ENV
if [ "$MODE" = l9c ]; then export NODE_ENV=test SKANDA_ENV=test L9C_ALT_NODE="$(cygpath -w "$(which node)")"; fi
NV=$("$N22" -v)
RDB=/c/Users/karthikeyan.j/Downloads/Skandha/data
rproxy() { for x in skanda.sqlite skanda.sqlite-wal skanda.sqlite-shm; do printf "%s:%s:%s;" "$x" "$(stat -c %s.%Y "$RDB/$x")" "$(sha256sum "$RDB/$x" | cut -c1-12)"; done; }
# driver probe (same node, disposable db) -> driver, support level, sqlite version, resolved db path
export SQLITE_DB_PATH="$(cygpath -w "$NS/fin/dbs/${LABEL}_probe.sqlite")"
mkdir -p .p0probe; cat > .p0probe/probe.ts <<'EOF'
import { getSqliteDriverInfo, sqliteManager } from '../server/db/sqliteManager';
const d = getSqliteDriverInfo(); const v = (sqliteManager.getDb().prepare('select sqlite_version() v').get() as any).v;
console.log('PROBE ' + JSON.stringify({ ...d, sqlite: v, dbPath: sqliteManager.getDbPath() }));
EOF
"$N22" node_modules/tsx/dist/cli.mjs .p0probe/probe.ts > "$OUT/probe.log" 2>&1
PROBE=$(grep -o 'PROBE .*' "$OUT/probe.log" | cut -c7-); DRV=$(echo "$PROBE" | sed -nE 's/.*"driver":"([^"]+)".*/\1/p')
[ -f "$(cygpath -u "$SQLITE_DB_PATH")" ] && PROBE_OVR=created || PROBE_OVR=NOT_CREATED
echo "probe: $PROBE override_file=$PROBE_OVR" > "$OUT/probe.txt"; rm -rf "$NS"/fin/dbs/${LABEL}_probe.sqlite*
printf 'group\tfile\tcmd\tnode\tdriver\tdb_path\tutc_start\trc\texecuted\tpassed\tfailed\tskipped\tcount_source\tverdict\tlog\tlog_sha256\tdb_override_check\tsecs\treal_db_proxy_during\n' > "$OUT/results.tsv"
: > "$OUT/per_test.tsv"
while IFS=$'\t' read -r grp f; do
  [ -z "$f" ] && continue
  n=$(echo "$grp-$f" | tr '/:' '__')
  export SQLITE_DB_PATH="$(cygpath -w "$NS/fin/dbs/${LABEL}_$n.sqlite")"
  case "$SQLITE_DB_PATH" in *Downloads*Skandha*) echo ABORT; exit 3;; esac
  if [ "$f" = VITEST ]; then cmd="node node_modules/vitest/vitest.mjs run --reporter=verbose"; else cmd="node node_modules/tsx/dist/cli.mjs $f"; fi
  pb=$(rproxy); utc=$(date -u +%Y-%m-%dT%H:%M:%SZ); start=$(date +%s)
  if [ "$f" = VITEST ]; then timeout 1200 "$N22" node_modules/vitest/vitest.mjs run --reporter=verbose > "$OUT/$n.log" 2>&1; rc=$?
  else timeout 900 "$N22" node_modules/tsx/dist/cli.mjs "$f" > "$OUT/$n.log" 2>&1; rc=$?; fi
  secs=$(( $(date +%s) - start )); pa=$(rproxy); [ "$pb" = "$pa" ] && rp=UNCHANGED || rp="CHANGED[$pb=>$pa]"
  # override proof: every SqliteManager connect line must name a path outside the repo; record what was seen
  conn=$(grep -o 'Connecting to SQLite database at: .*' "$OUT/$n.log" | sed 's/Connecting to SQLite database at: //' | sort -u)
  if [ -z "$conn" ]; then ovr="NO_SQLITEMANAGER_CONNECT"; elif echo "$conn" | grep -qi 'Downloads.Skandha'; then ovr="REAL_REPO_PATH_SEEN"; else
    if echo "$conn" | grep -qiF "$(basename "$SQLITE_DB_PATH")"; then ovr="OVERRIDE_PATH($(echo "$conn" | wc -l) distinct)"; else ovr="OTHER_DISPOSABLE($(echo "$conn" | wc -l) distinct)"; fi; fi
  IFS=$'\t' read -r e p fl s src verdict < <(node "$NS/fin/counts.cjs" "$OUT/$n.log")
  printf '%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\n' "$grp" "$f" "$cmd" "$NV" "$DRV" "$SQLITE_DB_PATH" "$utc" "$rc" "$e" "$p" "$fl" "$s" "$src" "$verdict" "runs/$LABEL/$n.log" "$(sha256sum "$OUT/$n.log" | cut -c1-64)" "$ovr" "$secs" "$rp" >> "$OUT/results.tsv"
  # per-test lines: harness, ✓/✗ PASS [TEST n], TAP, vitest verbose
  { sed -nE 's/^  (PASS|FAIL)  (.*)$/\1\t\2/p' "$OUT/$n.log"
    sed -nE 's/^\s*✓ PASS (.*)$/PASS\t\1/p; s/^\s*✗ FAIL (.*)$/FAIL\t\1/p' "$OUT/$n.log"
    sed -nE 's/^    ok [0-9]+ - (.*)$/PASS\t\1/p; s/^    not ok [0-9]+ - (.*)$/FAIL\t\1/p' "$OUT/$n.log"
    sed -E 's/\x1b\[[0-9;]*m//g' "$OUT/$n.log" | sed -nE 's/^ +✓ (.*) [0-9]+ms$/PASS\t\1/p; s/^ +× (.*) [0-9]+ms$/FAIL\t\1/p; s/^ +↓ (.*)$/SKIP\t\1/p'
  } | sed -E 's/ \([0-9.]+ ?m?s\)$//' | awk -F'\t' -v s="$f" '{print s"\t"$2"\t"$1}' >> "$OUT/per_test.tsv"
  rm -rf "$NS"/fin/dbs/${LABEL}_$n.sqlite* 2>/dev/null; rm -rf "$NS"/fin/tmp/* 2>/dev/null
done < "$LIST"
rm -rf .p0probe
echo "$LABEL: files=$(($(wc -l < "$OUT/results.tsv")-1)) rc0=$(awk -F'\t' 'NR>1&&$8==0' "$OUT/results.tsv" | wc -l) nonzero=$(awk -F'\t' 'NR>1&&$8!=0' "$OUT/results.tsv" | wc -l) per_test=$(wc -l < "$OUT/per_test.tsv") fail_lines=$(grep -c $'\tFAIL$' "$OUT/per_test.tsv") data_dir_entries=$(ls -A data 2>/dev/null | wc -l)"
