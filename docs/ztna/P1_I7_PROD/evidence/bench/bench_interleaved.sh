#!/bin/bash
# WS-G: interleaved A/B latency benchmark. A = pre-Item-7 baseline (scratch B0), B = Item 7 + this
# directive's delta (scratch L6), full Item-7 production configuration. Disposable DBs (tests/ztna/env.ts),
# synthetic corpus. 10 rounds; order alternates per round; one run of N evaluations per process.
SC="$1"; ROUNDS="${2:-10}"; N="${3:-2000}"
OUT="$SC/runs/bench"; mkdir -p "$OUT"; : > "$OUT/raw.jsonl"
export TMP="$(cygpath -w "$SC/tmp")" TEMP="$(cygpath -w "$SC/tmp")" SKANDA_ZTNA_JOBS=off NODE_ENV=test BENCH_RUNS=1 BENCH_N=$N BENCH_LEDGER=1
unset DATABASE_URL SQLITE_DB_PATH
runA() { (cd "$SC/wt_base" && BENCH_EXPLAIN=0 BENCH_SCHEMA=0 BENCH_OUT="$(cygpath -w "$OUT/tmp.json")" node node_modules/tsx/dist/cli.mjs tests/ztna-decision-latency.bench.ts >/dev/null 2>"$OUT/errA.log") && node -e "const o=require(process.argv[1]);console.log(JSON.stringify({cfg:'A_baseline',round:+process.argv[2],...o.runs[0]}))" "$(cygpath -w "$OUT/tmp.json")" "$1" >> "$OUT/raw.jsonl"; rm -rf "$SC"/tmp/skanda-ztna-test-*; }
runB() { (cd "$SC/wt" && BENCH_EXPLAIN=1 BENCH_SCHEMA=1 BENCH_OUT="$(cygpath -w "$OUT/tmp.json")" node node_modules/tsx/dist/cli.mjs tests/ztna-decision-latency.bench.ts >/dev/null 2>"$OUT/errB.log") && node -e "const o=require(process.argv[1]);console.log(JSON.stringify({cfg:'B_item7',round:+process.argv[2],...o.runs[0]}))" "$(cygpath -w "$OUT/tmp.json")" "$1" >> "$OUT/raw.jsonl"; rm -rf "$SC"/tmp/skanda-ztna-test-*; }
for r in $(seq 1 $ROUNDS); do
  if [ $((r % 2)) -eq 1 ]; then runA $r; runB $r; else runB $r; runA $r; fi
  echo "round $r done"
done
wc -l < "$OUT/raw.jsonl"
