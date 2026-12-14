#!/bin/bash
# Production assurance Phase 1 (after the Phase 2 fix). Four configurations, ROUNDS rounds,
# order rotated per round (Latin-square style). One run of N timed evaluations per process.
#   A_on  = pre-Item-7 baseline (scratch B0), durable ledger ON
#   B_on  = Item 7 + delta + ledger fix (scratch wt_fix, platform hook applied), ledger ON, full item-7 config
#   A_off = baseline, ledger OFF ;  B_off = Item 7 + fix, ledger OFF (explain hook + schema still ON)
# Raw per-decision latencies are appended to raw_<cfg>.txt; per-run summaries to runs.jsonl.
SC="$1"; ROUNDS="${2:-10}"; N="${3:-2000}"
OUT="$SC/runs/bench2"; rm -rf "$OUT"; mkdir -p "$OUT"
export TMP="$(cygpath -w "$SC/tmp")" TEMP="$(cygpath -w "$SC/tmp")" SKANDA_ZTNA_JOBS=off NODE_ENV=test BENCH_RUNS=1 BENCH_N=$N
unset DATABASE_URL SQLITE_DB_PATH
one() { # cfg tree explain schema ledger round
  local cfg=$1 tree=$2
  (cd "$SC/$tree" && BENCH_EXPLAIN=$3 BENCH_SCHEMA=$4 BENCH_LEDGER=$5 BENCH_OUT="$(cygpath -w "$OUT/tmp.json")" BENCH_RAW_OUT="$(cygpath -w "$OUT/raw_$cfg.txt")" \
    node node_modules/tsx/dist/cli.mjs tests/zz_bench_raw.bench.ts >/dev/null 2>>"$OUT/err_$cfg.log") \
  && node -e "const o=require(process.argv[1]);console.log(JSON.stringify({cfg:process.argv[2],round:+process.argv[3],...o.runs[0]}))" "$(cygpath -w "$OUT/tmp.json")" "$cfg" "$6" >> "$OUT/runs.jsonl"
  rm -rf "$SC"/tmp/skanda-ztna-test-*
}
CFGS=("A_on wt_base 0 0 1" "B_on wt_fix 1 1 1" "A_off wt_base 0 0 0" "B_off wt_fix 1 1 0")
for r in $(seq 1 $ROUNDS); do
  for k in 0 1 2 3; do
    set -- ${CFGS[$(( (k + r) % 4 ))]}
    one "$1" "$2" "$3" "$4" "$5" "$r"
  done
  echo "round $r done ($(date +%H:%M:%S))"
done
wc -l < "$OUT/runs.jsonl"; wc -l "$OUT"/raw_*.txt
