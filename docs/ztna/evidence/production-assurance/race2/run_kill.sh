#!/bin/bash
# Crash scenario: two sweeping workers, one killed (SIGKILL) at a random point mid-sweep, then a
# fresh recovery worker sweeps (restart), then SQL invariants. Disposable DB; SYNTHETIC data.
# Usage: run_kill.sh <SC> <label> <tree> <reps>
SC="$1"; LABEL="$2"; TREEDIR="$3"; R="$4"
OUT="$SC/runs/race2/$LABEL"; mkdir -p "$OUT" "$SC/dbs"; : > "$OUT/results.jsonl"
cd "$SC/$TREEDIR" || exit 2
for rep in $(seq 1 $R); do
  DB="$SC/dbs/race2_${LABEL}_$rep.sqlite"; rm -f "$DB"* "$SC/go.flag"
  export SQLITE_DB_PATH="$(cygpath -w "$DB")" SKANDA_ZTNA_JOBS=off NODE_ENV=test Z7P_TREE="$TREEDIR" Z7P_TENANT="tenant-k-$rep"
  export Z7P_GO="$(cygpath -w "$SC/go.flag")" Z7P_SCENARIO=explain Z7P_INNER=1 Z7P_N=400
  export JWT_SECRET="$(node -e "process.stdout.write(require('crypto').randomBytes(48).toString('hex'))")"
  node node_modules/tsx/dist/cli.mjs "$SC/race2/seed.mts" > "$OUT/seed_$rep.log" 2>&1
  node node_modules/tsx/dist/cli.mjs "$SC/race2/worker.mts" > "$OUT/victim_$rep.log" 2>&1 & VICTIM=$!
  node node_modules/tsx/dist/cli.mjs "$SC/race2/worker.mts" > "$OUT/peer_$rep.log" 2>&1 & PEER=$!
  sleep 5; touch "$SC/go.flag"
  delay=$(node -e "process.stdout.write(String(Number(process.env.Z7P_KILL_MIN || 150) + Math.floor(Math.random() * Number(process.env.Z7P_KILL_SPAN || 900))))")
  node -e "setTimeout(()=>{}, $delay)"
  kill -9 $VICTIM 2>/dev/null; killed=$?
  wait $PEER
  # Restart: a fresh worker recovers whatever is still pending.
  node node_modules/tsx/dist/cli.mjs "$SC/race2/worker.mts" > "$OUT/recovery_$rep.log" 2>&1
  victimFinished=$(grep -c '^\[' "$OUT/victim_$rep.log")
  res=$(node node_modules/tsx/dist/cli.mjs "$SC/race2/check.mts" 2>"$OUT/check_$rep.err" | tail -1)
  echo "{\"rep\":$rep,\"procs\":2,\"inner\":1,\"scenario\":\"kill\",\"killDelayMs\":$delay,\"killSignalSent\":$((killed==0)),\"victimFinishedBeforeKill\":$victimFinished,\"check\":${res:-null}}" >> "$OUT/results.jsonl"
  rm -f "$DB"*; unset JWT_SECRET
done
node "$SC/race2/summarize.cjs" "$(cygpath -w "$OUT/results.jsonl")"
node -e 'const r=require("fs").readFileSync(process.argv[1],"utf8").trim().split("\n").map(JSON.parse);console.log(JSON.stringify({killDelays:r.map(x=>x.killDelayMs),victimFinished:r.map(x=>x.victimFinishedBeforeKill)}))' "$(cygpath -w "$OUT/results.jsonl")"
