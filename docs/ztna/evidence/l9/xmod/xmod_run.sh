#!/bin/bash
# Cross-module compatibility: run each listed test file in the working-tree COPY, twice:
# (a) with the L8 audit-service change, (b) with EnterpriseAuditService.ts reverted to HEAD. Disposable DBs.
NS="$1"; WC="$NS/wtcopy"; R=/c/Users/karthikeyan.j/Downloads/Skandha
cd "$WC" || exit 2
export TMP="$(cygpath -w "$NS/tmp")" TEMP="$(cygpath -w "$NS/tmp")" SKANDA_ZTNA_JOBS=off NODE_ENV=test
unset DATABASE_URL
for variant in with without; do
  if [ $variant = without ]; then git -C "$R" --no-optional-locks show HEAD:server/services/EnterpriseAuditService.ts > server/services/EnterpriseAuditService.ts; else cp "$NS/eas.L8.ts" server/services/EnterpriseAuditService.ts; fi
  echo "variant=$variant eas=$(sha256sum server/services/EnterpriseAuditService.ts | cut -c1-16)" > "$NS/xmod_$variant.txt"
  while read t; do
    n=$(echo "$t" | tr '/' '_')
    export SQLITE_DB_PATH="$(cygpath -w "$NS/dbs/xmod_${variant}_$n.sqlite")"
    timeout 300 node node_modules/tsx/dist/cli.mjs "$t" > "$NS/runs/xmod_${variant}_$n.log" 2>&1
    echo "$t rc=$?" >> "$NS/xmod_$variant.txt"
    rm -rf "$NS"/dbs/xmod_${variant}_$n.sqlite* "$NS"/tmp/skanda-* 2>/dev/null
  done < "$NS/xmod_tests.txt"
done
cp "$NS/eas.L8.ts" server/services/EnterpriseAuditService.ts
echo "restored eas=$(sha256sum server/services/EnterpriseAuditService.ts | cut -c1-16)"
diff <(tail -n +2 "$NS/xmod_with.txt") <(tail -n +2 "$NS/xmod_without.txt") && echo "IDENTICAL rc per file with vs without the audit-service change"
echo "with: $(grep -c 'rc=0' "$NS/xmod_with.txt") pass / $(grep -vc 'rc=0' "$NS/xmod_with.txt") nonzero(incl header)"; echo "without: $(grep -c 'rc=0' "$NS/xmod_without.txt") pass / $(grep -vc 'rc=0' "$NS/xmod_without.txt") nonzero(incl header)"
