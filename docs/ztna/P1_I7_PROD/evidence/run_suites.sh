#!/bin/bash
# Runs ZTNA/Item 7 suites in the scratch tree against disposable databases only.
SC="$1"; LABEL="$2"; shift 2
cd "$SC/wt" || exit 2
export SKANDA_ZTNA_JOBS=off TMP="$(cygpath -w "$SC/tmp")" TEMP="$(cygpath -w "$SC/tmp")" NODE_ENV=test
unset DATABASE_URL
OUT="$SC/runs/$LABEL"; mkdir -p "$OUT"
for t in "$@"; do
  name=$(echo "$t" | tr '/' '_')
  export SQLITE_DB_PATH="$(cygpath -w "$SC/dbs/${LABEL}_${name}.sqlite")"
  case "$SQLITE_DB_PATH" in *Downloads*Skandha*) echo "ABORT: db path in repo"; exit 3;; esac
  start=$(date +%s)
  timeout 900 node node_modules/tsx/dist/cli.mjs "$t" > "$OUT/$name.log" 2>&1
  rc=$?
  echo "$t rc=$rc secs=$(( $(date +%s) - start ))" | tee -a "$OUT/summary.txt"
  rm -rf "$SC/tmp"/skanda-ztna-test-* 2>/dev/null
done
