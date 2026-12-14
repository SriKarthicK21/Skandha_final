#!/bin/bash
# Build the v3 disposable environments. CURRENT = fresh copy of the working tree now (no data/, no node_modules, no dist, no .env),
# node_modules = the private copy moved from fcopy. HEAD = git archive HEAD (already extracted) + its OWN copy of node_modules
# with node_modules/22 removed (the only lockfile delta vs HEAD). npm ci from the HEAD lockfile failed offline (ENOTCACHED); network not authorized.
set -u
NS="$1"; V="$NS/v3"; R="/c/Users/karthikeyan.j/Downloads/Skandha"; C="$NS/cur3"; H="$NS/headenv"
[ -e "$C" ] && { echo "cur3 exists"; exit 2; }
(cd "$R" && git --no-optional-locks ls-files -co --exclude-standard -z) | tr '\0' '\n' | grep -v -E '^(data/|node_modules/|dist/|release/|\.aig1-xfer/)|\.sqlite|(^|/)\.env' > "$V/cur3.list"
mkdir -p "$C"; ( cd "$R" && tar -cf - -T "$V/cur3.list" 2>/dev/null ) | ( cd "$C" && tar -xf - ); mkdir -p "$C/data"
echo "cur3 files: $(find "$C" -type f | wc -l); real fp: $(bash "$NS/fin/fp.sh" "$R" "$V/fp_real_cur3time.txt"); cur3 fp: $(bash "$NS/fin/fp.sh" "$C" "$V/fp_cur3.txt")"
mv "$NS/fcopy/node_modules" "$C/node_modules" && echo "node_modules moved fcopy->cur3"
rm -rf "$C/node_modules/.vite" "$C/node_modules/.vite-temp" "$C/node_modules/.vitest" 2>/dev/null
# HEAD env: remove npm's partial node_modules (verify it is a plain directory, not a junction), then copy CURRENT's
lt=$(powershell -NoProfile -Command "(Get-Item '$(cygpath -w "$H/node_modules")' -ErrorAction SilentlyContinue).LinkType")
if [ -z "$lt" ]; then rm -rf "$H/node_modules"; else echo "ABORT: headenv/node_modules is a link ($lt)"; exit 4; fi
s=$(date +%s); cp -r "$C/node_modules" "$H/node_modules"; echo "copied node_modules to headenv in $(( $(date +%s)-s ))s"
rm -rf "$H/node_modules/22"; mkdir -p "$H/data"
echo "lockfiles: HEAD $(sha256sum "$H/package-lock.json" | cut -c1-16) CURRENT $(sha256sum "$C/package-lock.json" | cut -c1-16)"
echo "nm top-level: cur3=$(ls "$C/node_modules" | wc -l) headenv=$(ls "$H/node_modules" | wc -l)"
for s in better-sqlite3/package.json better-sqlite3/build/Release/better_sqlite3.node vitest/package.json tsx/package.json typescript/package.json; do echo "$s cur=$(sha256sum "$C/node_modules/$s" | cut -c1-12) head=$(sha256sum "$H/node_modules/$s" | cut -c1-12)"; done
ls -A "$C/data" "$H/data"
echo PREP_DONE
