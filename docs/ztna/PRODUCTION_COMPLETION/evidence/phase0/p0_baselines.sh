#!/bin/bash
# PHASE 0 baselines in the DISPOSABLE copy (p0copy: working-tree code, private node_modules, empty data/, no .env).
# Node 22.23.5 (existing runtime). Each test file runs individually with its own disposable SQLITE_DB_PATH,
# so one failure does not hide the others (deviation from the && chains in package.json, recorded).
NS="$1"; C="$NS/p0copy"; OUT="$NS/phase0/baselines"; mkdir -p "$OUT" "$NS/dbs" "$NS/tmp"
N22="/c/Users/karthikeyan.j/AppData/Local/Programs/Skanda-Node22/node-v22.23.5-win-x64/node.exe"
cd "$C" || exit 2
export TMP="$(cygpath -w "$NS/tmp")" TEMP="$(cygpath -w "$NS/tmp")" SKANDA_ZTNA_JOBS=off
unset DATABASE_URL SKANDA_ZTNA_SCHEMA_AUTOCREATE SKANDA_ZTNA_SCHEMA_DB_ALLOWLIST JWT_SECRET NODE_ENV
files() { "$N22" -e "const s=require('./package.json').scripts;console.log([...String(s['$1']).matchAll(/tsx\s+(\S+\.tsx?)/g)].map(m=>m[1]).join('\n'))"; }
{ for g in test test:ztna test:ai-guardian; do files "$g" | sed "s#^#$g\t#"; done
  for f in tests/ztna-decision-schema.test.ts tests/ztna-decision-intelligence.test.ts tests/ztna-decision-equivalence.test.ts tests/ztna-decision-viewer-privacy.test.ts tests/ztna-decision-api-hardening.test.ts tests/ztna-decision-integrity-extended.test.ts tests/ztna-decision-ledger-concurrency.test.ts tests/ztna-decision-adversarial.test.ts tests/ztna-schema-guard.test.ts tests/ztna-decision-audit-double.test.ts; do printf 'item7\t%s\n' "$f"; done
  printf 'ws1\t%s\n' tests/ai-guardian/ws1-webhook-security.test.ts; } > "$OUT/suite_list.tsv"
echo "suite entries: $(wc -l < "$OUT/suite_list.tsv"); unique files: $(cut -f2 "$OUT/suite_list.tsv" | sort -u | wc -l)"
for run in 1 2 3; do
  : > "$OUT/run$run.tsv"
  for f in $(cut -f2 "$OUT/suite_list.tsv" | sort -u); do
    n=$(echo "$f" | tr '/' '_')
    export SQLITE_DB_PATH="$(cygpath -w "$NS/dbs/p0_${run}_$n.sqlite")"
    case "$SQLITE_DB_PATH" in *Downloads*Skandha*) echo ABORT; exit 3;; esac
    start=$(date +%s); timeout 900 "$N22" node_modules/tsx/dist/cli.mjs "$f" > "$OUT/run${run}_$n.log" 2>&1; rc=$?
    # counts: harness RESULT_JSON, node:test TAP (# pass/# fail), or none
    p=$(sed -nE 's/.*"passed":([0-9]+).*/\1/p' "$OUT/run${run}_$n.log" | tail -1); fl=$(sed -nE 's/.*"failed":([0-9]+).*/\1/p' "$OUT/run${run}_$n.log" | tail -1)
    [ -z "$p" ] && p=$(sed -nE 's/^# pass ([0-9]+)/\1/p; s/^ℹ pass ([0-9]+)/\1/p' "$OUT/run${run}_$n.log" | tail -1)
    [ -z "$fl" ] && fl=$(sed -nE 's/^# fail ([0-9]+)/\1/p; s/^ℹ fail ([0-9]+)/\1/p' "$OUT/run${run}_$n.log" | tail -1)
    printf '%s\t%s\t%s\t%s\t%ss\n' "$f" "$rc" "${p:-?}" "${fl:-?}" "$(( $(date +%s) - start ))" >> "$OUT/run$run.tsv"
    rm -rf "$NS"/dbs/p0_${run}_$n.sqlite* "$NS"/tmp/skanda-* 2>/dev/null
  done
  echo "run $run: files=$(wc -l < "$OUT/run$run.tsv") rc0=$(awk -F'\t' '$2==0' "$OUT/run$run.tsv" | wc -l) nonzero=$(awk -F'\t' '$2!=0' "$OUT/run$run.tsv" | wc -l)"
done
echo "== tsc (Node 22)"; timeout 1200 "$N22" node_modules/typescript/bin/tsc --noEmit -p tsconfig.json --pretty false > "$OUT/tsc.txt" 2>&1; echo "tsc rc=$? errors=$(grep -c 'error TS' "$OUT/tsc.txt")"
echo "== production build (Node 22, private node_modules)"; rm -rf dist node_modules/.vite
timeout 1800 "$N22" --max-old-space-size=8192 ./node_modules/vite/bin/vite.js build --logLevel warn > "$OUT/vite_build.log" 2>&1; echo "vite rc=$?"
timeout 600 "$N22" --max-old-space-size=8192 ./node_modules/esbuild/bin/esbuild server.ts --bundle --platform=node --format=cjs --packages=external --sourcemap --outfile=dist/server.cjs --log-level=error > "$OUT/esbuild.log" 2>&1; echo "esbuild rc=$? size=$(wc -c < dist/server.cjs 2>/dev/null)"
ls dist | head -3; find dist -name '*.js' | wc -l
