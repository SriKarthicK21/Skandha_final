#!/bin/bash
# Phase 0 v3 master pipeline (DISPOSABLE environments only). Real repo: read-only (git archive / ls-files / status only);
# real database: metadata (size, mtime) only. Stops on any probe alert.
set -u
NS="$1"; V="$NS/v3"; C="$NS/cur3"; H="$NS/headenv"; R="/c/Users/karthikeyan.j/Downloads/Skandha"
N22="/c/Users/karthikeyan.j/AppData/Local/Programs/Skanda-Node22/node-v22.23.5-win-x64/node.exe"
EV="$R/docs/ztna/evidence"; DLV="$EV/l9c/L9C_worktree_delivery.patch"
log() { echo "[$(date -u +%H:%M:%SZ)] $*"; }
rmeta() { for x in skanda.sqlite skanda.sqlite-wal skanda.sqlite-shm; do printf '%s:%s;' "$x" "$(stat -c '%s@%y' "$R/data/$x")"; done; }
jn() { powershell -NoProfile -Command "New-Item -ItemType Junction -Path '$(cygpath -w "$1")' -Target '$(cygpath -w "$2")' | Out-Null"; [ -d "$1/vitest" ] || { echo "ABORT: junction failed $1"; exit 6; }; }
run() { bash "$V/run_v3.sh" "$V" "$@" || { rc=$?; [ $rc -eq 9 ] && { log "STOP_AND_REPORT (probe alert)"; exit 9; }; }; }
log "REAL_DB_META start: $(rmeta)"
# ---- suite list (from CURRENT package.json + discovery); used for both trees ----
(cd "$C" && node -e "
const s=require('./package.json').scripts;const seen=new Set();const out=[];
function exp(n,g){for(const p of String(s[n]).split('&&').map(x=>x.trim())){let m;if((m=p.match(/^tsx\s+(\S+)/))){if(!seen.has(m[1])){seen.add(m[1]);out.push(g+'\t'+m[1]);}}else if((m=p.match(/^npm run (\S+)/)))exp(m[1],m[1]);else if(/^vitest run/.test(p))out.push(g+'\tVITEST');}}
exp('test','test');
const {execSync}=require('child_process');const all=execSync('find tests -type f \\( -name \"*.test.ts\" -o -name \"*.test.tsx\" -o -name \"*.test.mjs\" -o -name \"*.test.cjs\" \\)').toString().trim().split('\n').sort();
const vit=f=>/^tests\/(ui|unit)\/.*\.test\.(ts|tsx)$/.test(f);
for(const f of all){if(seen.has(f)||vit(f))continue;seen.add(f);const g=/^tests\/ztna-decision-/.test(f)?'item7':f==='tests/ztna-schema-guard.test.ts'?'item7-L9B':f==='tests/ai-guardian/ws1-webhook-security.test.ts'?'ws1':'discovered:'+f.split('/')[1].replace(/\.test\..*/,'');out.push(g+'\t'+f);}
require('fs').writeFileSync(process.argv[1],out.join('\n')+'\n');console.log('suite entries',out.length);" "$V/suite_list_v3.tsv")
# ---- A. baselines: CURRENT x3, HEAD x3 ----
for i in 1 2 3; do log "CURRENT run $i"; run "$C" "cur$i" "$V/suite_list_v3.tsv"; done
log "CURRENT probe-neutrality run (probe OFF)"; V3_PROBE=off run "$C" cur_noprobe "$V/suite_list_v3.tsv"
for i in 1 2 3; do log "HEAD run $i"; run "$H" "head$i" "$V/suite_list_v3.tsv"; done
printf 'info\tNODETEST:tests/ui/security-architecture-v2.test.ts\n' > "$V/nodetest_list.tsv"; log "node --test security-architecture-v2 (info)"; run "$C" nodetest_secarch "$V/nodetest_list.tsv"
# ---- B. tsc both trees ----
for T in cur3 headenv; do cd "$NS/$T"; log "tsc $T"; timeout 1800 "$N22" --max-old-space-size=4096 node_modules/typescript/bin/tsc --noEmit -p tsconfig.json --pretty false > "$V/runs/tsc_$T.txt" 2>&1; echo "tsc $T rc=$? errors=$(grep -c 'error TS' "$V/runs/tsc_$T.txt")"; done
# ---- C. patch matrix: CURRENT and HEAD ----
declare -A PATCH=( [A]="$EV/l9c/patches/L9C-A_jwt_authMiddleware.patch" [B]="$EV/l9c/patches/L9C-B_nda_trustCenterRoutes.patch" [C]="$EV/l9c/patches/L9C-C_driver_sqliteManager.patch"
  [D]="$EV/l9c/patches/L9C-D_guard_protected_paths.patch" [E]="$EV/l9c/patches/L9C-E_ts_module_schemaGuardChild.patch" [V2]="$EV/production-assurance/webhook/ZTNA-020_isolated_fix_v2.patch" )
declare -A L3=( [A]="tests/l9c-jwt-production.test.ts" [B]="tests/l9c-nda-integrity.test.ts" [C]="tests/l9c-driver-selection.test.ts"
  [D]="tests/l9c-guard-premise.test.ts tests/ztna-schema-guard.test.ts" [E]="tests/ztna-schema-guard.test.ts" [V2]="tests/ai-guardian/ws1-webhook-security.test.ts tests/ztna-decision-intelligence.test.ts tests/ztna-security-verification.test.ts" )
for P in A B C D E V2; do for t in ${L3[$P]}; do printf 'L3\t%s\n' "$t"; done > "$V/L3_$P.tsv"; done; cat "$V"/L3_*.tsv | sort -u > "$V/L3_all.tsv"
mkpc() { local env="$1" P="$2" src="$NS/$1" d="$NS/pc3_$1_$2"; [ -d "$d" ] && return 0; mkdir -p "$d"
  (cd "$src" && tar -cf - --exclude=./node_modules --exclude=./dist --exclude=./data --exclude=./.p0probe .) | tar -xf - -C "$d"; mkdir -p "$d/data"; jn "$d/node_modules" "$src/node_modules"
  (cd "$d" && git apply --include='tests/l9c-*' --include='tests/l9c/*' "$DLV" 2>/dev/null) && echo "pc3_$1_$2: L9C test files added" || echo "pc3_$1_$2: L9C test files NOT added"; }
for env in cur3 headenv; do
  log "== $env comparator (no code patch, L9C tests added)"; mkpc $env BASE; cd "$NS/pc3_${env}_BASE"
  timeout 1800 "$N22" --max-old-space-size=4096 node_modules/typescript/bin/tsc --noEmit -p tsconfig.json --pretty false > "$V/runs/tsc_pc3_${env}_BASE.txt" 2>&1; echo "tsc ${env}_BASE errors=$(grep -c 'error TS' "$V/runs/tsc_pc3_${env}_BASE.txt")"
  V3_MODE=l9c run "$NS/pc3_${env}_BASE" "L3_${env}_BASE" "$V/L3_all.tsv"
  for P in A B C D E V2; do
    log "=== $env patch $P"; mkpc $env $P; cd "$NS/pc3_${env}_$P"
    git apply --check -v "${PATCH[$P]}" > "$V/runs/L1_${env}_$P.txt" 2>&1; l1=$?; echo "L1 $env $P rc=$l1"
    [ $l1 -ne 0 ] && continue
    git apply "${PATCH[$P]}" > /dev/null 2>&1
    timeout 1800 "$N22" --max-old-space-size=4096 node_modules/typescript/bin/tsc --noEmit -p tsconfig.json --pretty false > "$V/runs/tsc_pc3_${env}_$P.txt" 2>&1; echo "L2 $env $P tsc errors=$(grep -c 'error TS' "$V/runs/tsc_pc3_${env}_$P.txt")"
    V3_MODE=l9c run "$NS/pc3_${env}_$P" "L3_${env}_$P" "$V/L3_$P.tsv"
    run "$NS/pc3_${env}_$P" "L4_${env}_$P" "$V/suite_list_v3.tsv"
  done
done
# ---- D. webhook end-to-end (CURRENT comparator vs V2), probe on ----
for T in BASE V2; do log "webhook e2e cur3 $T"; mkdir -p "$V/runs/e2e_probe_$T"; P0_PROBE_DIR="$(cygpath -w "$V/runs/e2e_probe_$T")" NODE_OPTIONS="--import=file:///$(cygpath -m "$V/probe/dbprobe.mjs")" bash "$NS/fin/e2e_run.sh" "$NS" "pc3_cur3_$T" "v3e2e_$T"; done
# ---- E. startup DDL traces (dev modes only; production mode not authorized) ----
log "startup traces"; bash "$V/startup_trace_v3.sh" "$NS"
log "REAL_DB_META end: $(rmeta)"
log "MASTER3 DONE"
