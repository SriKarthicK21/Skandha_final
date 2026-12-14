#!/bin/bash
# Phase 0 finalization master pipeline (DISPOSABLE copies only; never the real repo). Re-runs everything; resumes nothing.
set -u
NS="$1"; F="$NS/fcopy"; FIN="$NS/fin"; R="/c/Users/karthikeyan.j/Downloads/Skandha"
N22="/c/Users/karthikeyan.j/AppData/Local/Programs/Skanda-Node22/node-v22.23.5-win-x64/node.exe"
EV="$R/docs/ztna/evidence"; DLV="$EV/l9c/L9C_worktree_delivery.patch"
dbproxy() { for f in skanda.sqlite skanda.sqlite-wal skanda.sqlite-shm; do printf '%s %s %s | ' "$f" "$(sha256sum "$R/data/$f" | cut -c1-16)" "$(stat -c '%s %y' "$R/data/$f")"; done; echo; }
log() { echo "[$(date -u +%H:%M:%SZ)] $*"; }
log "DB proxy start: $(dbproxy)"
# ---------- 1. baselines x3 (npm env) ----------
for i in 1 2 3; do log "baseline run $i"; bash "$FIN/run_suites.sh" "$NS" "$F" "base$i" npm "$FIN/suite_list.tsv"; done
# ---------- 2. tsc + build on fcopy ----------
cd "$F"; log "tsc"; s=$(date +%s); timeout 1800 "$N22" --max-old-space-size=4096 node_modules/typescript/bin/tsc --noEmit -p tsconfig.json --pretty false > "$FIN/runs/tsc_base.txt" 2>&1; echo "tsc rc=$? errors=$(grep -c 'error TS' "$FIN/runs/tsc_base.txt") secs=$(( $(date +%s)-s ))"
log "build (split steps of npm run build: rm node_modules/.vite, vite build, esbuild bundle) in fcopy"; rm -rf dist "$F/node_modules/.vite"
timeout 1800 "$N22" --max-old-space-size=8192 ./node_modules/vite/bin/vite.js build > "$FIN/runs/vite_build.log" 2>&1; echo "vite rc=$?"
timeout 900 "$N22" --max-old-space-size=8192 ./node_modules/esbuild/bin/esbuild server.ts --bundle --platform=node --format=cjs --packages=external --sourcemap --outfile=dist/server.cjs > "$FIN/runs/esbuild.log" 2>&1; echo "esbuild rc=$? size=$(wc -c < dist/server.cjs 2>/dev/null) js_assets=$(find dist -name '*.js' | wc -l)"
# ---------- 3. HEAD export: vitest only (classification of UI failures) ----------
log "HEAD export vitest"; H="$NS/headcopy"; if [ ! -d "$H" ]; then mkdir -p "$H"; (cd "$R" && git --no-optional-locks archive HEAD) | tar -xf - -C "$H"; cmd //c mklink /J "$(cygpath -w "$H/node_modules")" "$(cygpath -w "$F/node_modules")" > /dev/null; fi
printf 'test:ui@HEAD\tVITEST\n' > "$FIN/head_list.tsv"; bash "$FIN/run_suites.sh" "$NS" "$H" head_vitest npm "$FIN/head_list.tsv"
# ---------- 4. patch copies ----------
mkpc() { local d="$NS/pc_$1"; [ -d "$d" ] && return 0; mkdir -p "$d"; (cd "$F" && tar -cf - --exclude=./node_modules --exclude=./dist --exclude=./data --exclude=./.p0probe .) | tar -xf - -C "$d"; mkdir -p "$d/data"
  cmd //c mklink /J "$(cygpath -w "$d/node_modules")" "$(cygpath -w "$F/node_modules")" > /dev/null
  (cd "$d" && git apply --include='tests/l9c-*' --include='tests/l9c/*' "$DLV") && echo "pc_$1: L9C test files added: $(ls "$d"/tests/l9c-*.test.ts "$d"/tests/l9c/* | wc -l)"; }
declare -A PATCH=( [A]="$EV/l9c/patches/L9C-A_jwt_authMiddleware.patch" [B]="$EV/l9c/patches/L9C-B_nda_trustCenterRoutes.patch" [C]="$EV/l9c/patches/L9C-C_driver_sqliteManager.patch"
  [D]="$EV/l9c/patches/L9C-D_guard_protected_paths.patch" [E]="$EV/l9c/patches/L9C-E_ts_module_schemaGuardChild.patch" [V2]="$EV/production-assurance/webhook/ZTNA-020_isolated_fix_v2.patch" )
declare -A L3=( [A]="tests/l9c-jwt-production.test.ts" [B]="tests/l9c-nda-integrity.test.ts" [C]="tests/l9c-driver-selection.test.ts"
  [D]="tests/l9c-guard-premise.test.ts tests/ztna-schema-guard.test.ts" [E]="tests/ztna-schema-guard.test.ts" [V2]="tests/ai-guardian/ws1-webhook-security.test.ts tests/ztna-decision-intelligence.test.ts tests/ztna-security-verification.test.ts" )
L9CT="tests/l9c-guard-premise.test.ts tests/l9c-jwt-production.test.ts tests/l9c-nda-integrity.test.ts tests/l9c-driver-selection.test.ts"
# BASE = current tree + L9C test files, no code patch (the L9C snapshot tree and the L2/L3 comparator)
mkpc BASE; cd "$NS/pc_BASE"; log "BASE tsc"; timeout 1800 "$N22" --max-old-space-size=4096 node_modules/typescript/bin/tsc --noEmit -p tsconfig.json --pretty false > "$FIN/runs/tsc_pc_BASE.txt" 2>&1; echo "BASE tsc rc=$? errors=$(grep -c 'error TS' "$FIN/runs/tsc_pc_BASE.txt")"
for t in $L9CT; do printf 'l9c\t%s\n' "$t"; done > "$FIN/l9c_list.tsv"
for i in 1 2 3; do log "L9C snapshot run $i"; bash "$FIN/run_suites.sh" "$NS" "$NS/pc_BASE" "l9csnap$i" l9c "$FIN/l9c_list.tsv"; done
for P in A B C D E V2; do for t in ${L3[$P]}; do printf 'L3\t%s\n' "$t"; done > "$FIN/L3_list_$P.tsv"; done
log "BASE L3 comparator runs"; cat "$FIN"/L3_list_*.tsv | sort -u > "$FIN/L3_list_all.tsv"; bash "$FIN/run_suites.sh" "$NS" "$NS/pc_BASE" L3_BASE l9c "$FIN/L3_list_all.tsv"
for P in A B C D E V2; do
  log "=== patch $P"; mkpc "$P"; cd "$NS/pc_$P"
  git apply --check -v "${PATCH[$P]}" > "$FIN/runs/L1_$P.txt" 2>&1; l1=$?; echo "L1 $P git apply --check rc=$l1"
  [ $l1 -ne 0 ] && continue
  git apply "${PATCH[$P]}" > "$FIN/runs/L2apply_$P.txt" 2>&1; echo "L2 $P apply rc=$?"
  timeout 1800 "$N22" --max-old-space-size=4096 node_modules/typescript/bin/tsc --noEmit -p tsconfig.json --pretty false > "$FIN/runs/tsc_pc_$P.txt" 2>&1; echo "L2 $P tsc rc=$? errors=$(grep -c 'error TS' "$FIN/runs/tsc_pc_$P.txt")"
  bash "$FIN/run_suites.sh" "$NS" "$NS/pc_$P" "L3_$P" l9c "$FIN/L3_list_$P.tsv"
  bash "$FIN/run_suites.sh" "$NS" "$NS/pc_$P" "L4_$P" npm "$FIN/suite_list.tsv"
done
# ---------- 5. webhook end-to-end (BASE vs V2) ----------
for T in BASE V2; do log "webhook e2e $T"; bash "$FIN/e2e_run.sh" "$NS" "pc_$T" "e2e_$T"; done
log "DB proxy end: $(dbproxy)"
log "MASTER DONE"
