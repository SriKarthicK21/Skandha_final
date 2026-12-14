#!/bin/bash
# Runs suites in the REAL repository working tree against disposable databases only.
NS="$1"; LABEL="$2"; shift 2
R=/c/Users/karthikeyan.j/Downloads/Skandha
cd "$R" || exit 2
export SKANDA_ZTNA_JOBS=off NODE_ENV=test TMP="$(cygpath -w "$NS/tmp")" TEMP="$(cygpath -w "$NS/tmp")"
unset DATABASE_URL
OUT="$NS/runs/$LABEL"; mkdir -p "$OUT"; : > "$OUT/summary.txt"
for t in "$@"; do
  name=$(echo "$t" | tr '/' '_')
  export SQLITE_DB_PATH="$(cygpath -w "$NS/dbs/${LABEL}_${name}.sqlite")"
  case "$SQLITE_DB_PATH" in *Downloads*Skandha*) echo "ABORT: db path in repo"; exit 3;; esac
  timeout 900 node node_modules/tsx/dist/cli.mjs "$t" > "$OUT/$name.log" 2>&1
  echo "$t rc=$?" >> "$OUT/summary.txt"
  rm -rf "$NS"/tmp/skanda-ztna-test-* "$NS"/dbs/${LABEL}_${name}.sqlite* 2>/dev/null
done
