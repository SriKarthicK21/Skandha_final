#!/bin/bash
# Export Phase 0 v2+v3 evidence into NEW files under docs/ztna/PRODUCTION_COMPLETION/evidence/phase0/closure/ (never overwrite).
# Writes EVIDENCE_INDEX.tsv (path, sha256, producing command) and runs the secret checks (exit codes only) against the export.
set -u
NS="$1"; V="$NS/v3"; FIN="$NS/fin"; R="/c/Users/karthikeyan.j/Downloads/Skandha"; D="$R/docs/ztna/PRODUCTION_COMPLETION/evidence/phase0/closure"
[ -e "$D" ] && { echo "ABORT: $D exists"; exit 2; }
mkdir -p "$D"; declare -A CMD
cp_new() { local src="$1" dst="$D/$2" why="$3"; [ -f "$src" ] || return 0; mkdir -p "$(dirname "$dst")"; [ -e "$dst" ] && return 0; cp "$src" "$dst"; CMD["$2"]="$why"; }
for f in run_v3.sh master3.sh prep_envs.sh probe/dbprobe.mjs probe/summarise.cjs counts.cjs tsdelta.cjs secret_checks.sh state_v3.cjs startup_trace_v3.sh export_v3.sh css/attrib.cjs css/origin.cjs; do cp_new "$V/$f" "scripts/v3/$f" "harness source (v3)"; done
for f in state.cjs recon.cjs fp.sh run_suites.sh master.sh master2.sh e2e_run.sh mkcopy.sh fallbacks.cjs snapshot.cjs startup_trace.sh; do cp_new "$FIN/$f" "scripts/v2/$f" "harness source (v2)"; done
for f in state_entry.json entries_entry.tsv recon_entry.tsv dist_entry.txt fp_real_entry.txt fp_fcopy.txt fp_real_copytime.txt suite_list.tsv fallbacks.tsv audit_importers.txt master_attempt1_stopped.log master_attempt2_base_tsc_build.log master2.log; do cp_new "$FIN/$f" "v2/$f" "v2 harness (state.cjs / recon.cjs / fp.sh / master*.sh / fallbacks.cjs)"; done
for f in state_exit.json entries_exit.tsv recon_exit.tsv dist_exit.txt fp_real_cur3time.txt fp_cur3.txt suite_list_v3.tsv master3.log master3_attempt1_probe_defect.log prep.log headenv_npm_ci.log secret_checks.out L3_all.tsv; do cp_new "$V/$f" "v3/$f" "v3 harness (state_v3.cjs / recon.cjs / master3.sh / prep_envs.sh / secret_checks.sh)"; done
cp_new "$V/css/index.css.diff_vs_HEAD.patch" "v3/css/index.css.diff_vs_HEAD.patch" "git --no-optional-locks diff HEAD -- src/index.css"
cp_new "$V/css/hunk_attribution.tsv" "v3/css/hunk_attribution.tsv" "css/attrib.cjs"
node "$V/css/origin.cjs" "$V/css" > "$V/css/origin_summary.txt" 2>&1; cp_new "$V/css/origin_summary.txt" "v3/css/origin_summary.txt" "css/origin.cjs"
(cd "$V/css" && sha256sum *_index.css > snapshot_hashes.txt); cp_new "$V/css/snapshot_hashes.txt" "v3/css/snapshot_hashes.txt" "sha256sum of the five index.css snapshots"
for r in "$FIN"/runs/*/ "$V"/runs/*/; do L=$(basename "$r"); base=$([ "${r#$V}" != "$r" ] && echo v3 || echo v2)
  for f in results.tsv per_test.tsv probe.txt driver.json client.json seed.log; do cp_new "$r$f" "$base/runs/$L/$f" "$base runner label=$L"; done
  [ -f "$r/results.tsv" ] && awk -F'\t' 'NR>1' "$r/results.tsv" | while IFS=$'\t' read -r -a c; do
    lg=""; for x in "${c[@]}"; do case "$x" in runs/*.log) lg="$x";; esac; done
    rcv=$([ "$base" = v3 ] && echo "${c[8]}" || echo "${c[7]}")
    if [ -n "$lg" ] && [ "$rcv" != 0 ] && [ "$rcv" != NA ]; then cp_new "$([ $base = v3 ] && echo "$V" || echo "$FIN")/$lg" "$base/$lg" "failing-file log ($base runner)"; fi; done
  if [ -d "$r/probe" ]; then node -e "
const fs=require('fs'),p=require('path');const d=process.argv[1];const out=[];for(const t of fs.readdirSync(d)){const L=[];for(const f of fs.readdirSync(p.join(d,t)))for(const l of fs.readFileSync(p.join(d,t,f),'utf8').split('\n'))if(l)try{L.push(JSON.parse(l))}catch{}
const opens=L.filter(x=>x.ev==='open');out.push([t,new Set(L.map(x=>x.pid)).size,opens.length,[...new Set(opens.map(x=>x.driver))].join('+')||'none',L.filter(x=>x.alert||(Array.isArray(x.list)&&x.list.some(r=>r.alert))).length,[...new Set(opens.map(x=>x.file))].join(' ; ').slice(0,900)].join('\t'))}
fs.writeFileSync(process.argv[2],'test\tprocesses\topens\tdrivers\talerts\tdistinct_files\n'+out.join('\n')+'\n')" "$r/probe" "$r/probe_summary.tsv"; cp_new "$r/probe_summary.tsv" "$base/runs/$L/probe_summary.tsv" "probe JSONL summarised (dbprobe.mjs)"; fi
done
for f in "$FIN"/runs/*.txt "$FIN"/runs/*.log; do cp_new "$f" "v2/runs/$(basename "$f")" "v2 master (tsc / build / L1 / L2)"; done
for f in "$V"/runs/*.txt "$V"/runs/*.tsv; do cp_new "$f" "v3/runs/$(basename "$f")" "v3 master (tsc / tsdelta / L1)"; done
for f in "$V"/runs/startup/*.json "$V"/runs/startup/*.txt; do cp_new "$f" "v3/runs/startup/$(basename "$f")" "startup_trace_v3.sh"; done
for e in v3e2e_BASE v3e2e_V2; do for f in client.json seed.log; do cp_new "$FIN/runs/$e/$f" "v3/runs/$e/$f" "e2e_run.sh (probe on)"; done; done
# secret checks over the export (exit codes only)
for s in "$R/data/.dev-jwt-secret" "$NS"/{fcopy,p0copy,cur3,headenv}/data/.dev-jwt-secret "$NS"/pc3_*/data/.dev-jwt-secret; do [ -f "$s" ] || continue; grep -rqF -f "$s" "$D"; echo "grep_export $(echo "$s" | sed -E 's#.*/(scratchpad|Downloads)/([^/]+)/data/.*#\2#') rc=$?"; done > "$D/SECRET_CHECK_EXPORT.txt"
grep -rIl -E "(-----BEGIN [A-Z ]*PRIVATE KEY-----|AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9]{20,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.)" "$D" | wc -l | sed 's/^/secret_pattern_files=/' >> "$D/SECRET_CHECK_EXPORT.txt"; CMD["SECRET_CHECK_EXPORT.txt"]="export_v3.sh (grep -rqF per secret file; exit codes only)"
{ printf 'path\tsha256\tproduced_by\n'; (cd "$D" && find . -type f ! -name EVIDENCE_INDEX.tsv | sed 's#^\./##' | LC_ALL=C sort) | while read -r p; do printf '%s\t%s\t%s\n' "$p" "$(sha256sum "$D/$p" | cut -c1-64)" "${CMD[$p]:-copied by export_v3.sh}"; done; } > "$D/EVIDENCE_INDEX.tsv"
cat "$D/SECRET_CHECK_EXPORT.txt"; echo "exported files: $(find "$D" -type f | wc -l); size: $(du -sh "$D" | cut -f1); index sha256: $(sha256sum "$D/EVIDENCE_INDEX.tsv" | cut -c1-64)"
