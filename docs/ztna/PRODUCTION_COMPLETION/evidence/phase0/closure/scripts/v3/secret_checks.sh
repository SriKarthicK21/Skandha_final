#!/bin/bash
# §5 secret checks. Prints EXIT CODES and metadata only; never prints, copies or hashes secret content.
# grep -rqF -f <secret> <targets>: exit 0 = MATCH FOUND (leak), 1 = no match, 2 = error.
# cmp -s <real> <disposable>: exit 0 = identical (real file copied), 1 = different.
set -u
NS="$1"; R="/c/Users/karthikeyan.j/Downloads/Skandha"
REAL="$R/data/.dev-jwt-secret"
echo "real: size=$(stat -c %s "$REAL") mtime=$(stat -c %y "$REAL" | cut -c1-19) birth=$(stat -c %w "$REAL" | cut -c1-19)"
(cd "$R" && echo "real tracked(ls-files)=$(git --no-optional-locks ls-files -- data/.dev-jwt-secret | wc -l) staged=$(git --no-optional-locks diff --cached --name-only -- data/.dev-jwt-secret | wc -l) commits_all_refs=$(git --no-optional-locks log --all --oneline -- data/.dev-jwt-secret | wc -l) ignored_by=$(git --no-optional-locks check-ignore -v data/.dev-jwt-secret | cut -f1)")
TARGETS=( "$R/docs/ztna/PRODUCTION_COMPLETION" "$R/docs/ztna/evidence" "$NS/fin/runs" "$NS/v3/runs" "$NS/v3/css" "$R/dist" "$NS/cur3/dist" "$NS/fcopy/dist" )
for t in "${TARGETS[@]}"; do [ -e "$t" ] || echo "target absent: $t"; done
EXIST=(); for t in "${TARGETS[@]}"; do [ -e "$t" ] && EXIST+=("$t"); done
echo "secret_file	env	size	cmp_vs_real_rc	grep_leak_rc"
for s in "$REAL" "$NS"/fcopy/data/.dev-jwt-secret "$NS"/p0copy/data/.dev-jwt-secret "$NS"/cur3/data/.dev-jwt-secret "$NS"/headenv/data/.dev-jwt-secret "$NS"/pc_*/data/.dev-jwt-secret "$NS"/pc3_*/data/.dev-jwt-secret "$NS"/headcopy/data/.dev-jwt-secret; do
  [ -f "$s" ] || continue
  env=$(echo "$s" | sed -E 's#.*/scratchpad/([^/]+)/data/.*#\1#; s#.*/Skandha/data/.*#REAL#')
  if [ "$s" = "$REAL" ]; then c=NA; else cmp -s "$REAL" "$s"; c=$?; fi
  grep -rqF -f "$s" "${EXIST[@]}" 2>/dev/null; g=$?
  echo "$(basename "$(dirname "$(dirname "$s")")")/data/.dev-jwt-secret	$env	$(stat -c %s "$s")	$c	$g"
done
# pairwise: does any disposable secret equal another (shared file)?
mapfile -t D < <(ls "$NS"/{fcopy,cur3,headenv}/data/.dev-jwt-secret "$NS"/pc3_*/data/.dev-jwt-secret 2>/dev/null)
same=0; for ((i=0;i<${#D[@]};i++)); do for ((j=i+1;j<${#D[@]};j++)); do cmp -s "${D[$i]}" "${D[$j]}" && same=$((same+1)); done; done
echo "disposable secret files: ${#D[@]}; identical pairs: $same"
# ACL of one disposable secret (permissions only)
[ -n "${D[0]:-}" ] && icacls "$(cygpath -w "${D[0]}")" | head -5
