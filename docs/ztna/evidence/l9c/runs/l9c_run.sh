#!/bin/bash
# L9C suite runner: runs test files in the isolated worktree with a chosen Node binary, each against a
# disposable database (SQLITE_DB_PATH set before any module loads), jobs off, temp in scratch.
# Writes per-test results (suite<TAB>test<TAB>PASS|FAIL) to $OUT/per_test.tsv.
# Usage: l9c_run.sh <NS> <label> <node-binary> <test files...>   (tree: $L9C_TREE, default wt_l9c)
NS="$1"; LABEL="$2"; NODE="$3"; shift 3
W="$NS/${L9C_TREE:-wt_l9c}"; OUT="$NS/runs/$LABEL"; rm -rf "$OUT"; mkdir -p "$OUT" "$NS/dbs" "$NS/tmp"
cd "$W" || exit 2
export SKANDA_ZTNA_JOBS=off NODE_ENV=test TMP="$(cygpath -w "$NS/tmp")" TEMP="$(cygpath -w "$NS/tmp")"
unset DATABASE_URL SKANDA_ZTNA_SCHEMA_AUTOCREATE SKANDA_ZTNA_SCHEMA_DB_ALLOWLIST
: > "$OUT/summary.txt"; : > "$OUT/per_test.tsv"
for t in "$@"; do
  name=$(echo "$t" | tr '/' '_')
  export SQLITE_DB_PATH="$(cygpath -w "$NS/dbs/${LABEL}_${name}.sqlite")"
  case "$SQLITE_DB_PATH" in *Downloads*Skandha*) echo "ABORT: db path in repo"; exit 3;; esac
  timeout 900 "$NODE" node_modules/tsx/dist/cli.mjs "$t" > "$OUT/$name.log" 2>&1
  echo "$t rc=$?" >> "$OUT/summary.txt"
  # harness format
  sed -nE 's/^  (PASS|FAIL)  (.*)$/\1\t\2/p' "$OUT/$name.log" | awk -F'\t' -v s="$t" '{print s"\t"$2"\t"$1}' >> "$OUT/per_test.tsv"
  # node:test spec reporter (TTY-like) and TAP reporter (Node 22, non-TTY)
  sed -nE 's/^  ✔ (.*) \([0-9.]+ms\)$/PASS\t\1/p; s/^  ✖ (.*) \([0-9.]+ms\)$/FAIL\t\1/p' "$OUT/$name.log" | awk -F'\t' -v s="$t" '{print s"\t"$2"\t"$1}' >> "$OUT/per_test.tsv"
  sed -nE 's/^    ok [0-9]+ - (.*)$/PASS\t\1/p; s/^    not ok [0-9]+ - (.*)$/FAIL\t\1/p' "$OUT/$name.log" | awk -F'\t' -v s="$t" '{print s"\t"$2"\t"$1}' >> "$OUT/per_test.tsv"
  rm -rf "$NS"/dbs/${LABEL}_${name}.sqlite* "$NS"/tmp/skanda-* "$NS"/tmp/l9c-* 2>/dev/null
done
echo "tests=$(wc -l < "$OUT/per_test.tsv") pass=$(grep -c $'\tPASS$' "$OUT/per_test.tsv") fail=$(grep -c $'\tFAIL$' "$OUT/per_test.tsv") nonzero_rc=$(grep -vc 'rc=0' "$OUT/summary.txt")"
