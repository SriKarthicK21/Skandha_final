#!/bin/bash
# Ledger race harness. Usage: run.sh <SC> <label> <tree> <explain|replay> <procs> <reps> [inner] [n]
# Disposable DB per repetition; SYNTHETIC data; DB removed after each repetition.
SC="$1"; LABEL="$2"; TREEDIR="$3"; SCEN="$4"; P="$5"; R="$6"; INNER="${7:-1}"; N="${8:-400}"
OUT="$SC/runs/race2/$LABEL"; mkdir -p "$OUT" "$SC/dbs"; : > "$OUT/results.jsonl"
cd "$SC/$TREEDIR" || exit 2
for rep in $(seq 1 $R); do
  DB="$SC/dbs/race2_${LABEL}_$rep.sqlite"; rm -f "$DB"* "$SC/go.flag"
  export SQLITE_DB_PATH="$(cygpath -w "$DB")" SKANDA_ZTNA_JOBS=off NODE_ENV=test Z7P_TREE="$TREEDIR" Z7P_TENANT="tenant-r-$rep"
  export Z7P_GO="$(cygpath -w "$SC/go.flag")" Z7P_SCENARIO="$SCEN" Z7P_INNER="$INNER" Z7P_N="$N"
  export JWT_SECRET="$(node -e "process.stdout.write(require('crypto').randomBytes(48).toString('hex'))")"
  node node_modules/tsx/dist/cli.mjs "$SC/race2/seed.mts" > "$OUT/seed_$rep.log" 2>&1
  pids=""
  for p in $(seq 1 $P); do
    node node_modules/tsx/dist/cli.mjs "$SC/race2/worker.mts" > "$OUT/w_${rep}_$p.log" 2>&1 &
    pids="$pids $!"
  done
  sleep 5; touch "$SC/go.flag"; wait $pids
  res=$(node node_modules/tsx/dist/cli.mjs "$SC/race2/check.mts" 2>"$OUT/check_$rep.err" | tail -1)
  echo "{\"rep\":$rep,\"procs\":$P,\"inner\":$INNER,\"scenario\":\"$SCEN\",\"check\":${res:-null}}" >> "$OUT/results.jsonl"
  rm -f "$DB"*; unset JWT_SECRET
done
node "$SC/race2/summarize.cjs" "$(cygpath -w "$OUT/results.jsonl")"
