#!/bin/bash
# Build the disposable copy FCOPY from the current real tree (code + docs, no data/, no node_modules, no dist, no .env, no bundles),
# then MOVE the private node_modules from the previous disposable copy (p0copy) into it. Real tree is read only.
set -u
NS="$1"; R="/c/Users/karthikeyan.j/Downloads/Skandha"; F="$NS/fcopy"
[ -e "$F" ] && { echo "fcopy exists; refusing"; exit 2; }
mkdir -p "$F"
grep -v '^\.aig1-xfer/' "$NS/fin/fcopy.list" > "$NS/fin/fcopy.list2"
( cd "$R" && tar -cf - -T "$NS/fin/fcopy.list2" ) | ( cd "$F" && tar -xf - )
echo "copied files: $(cd "$F" && find . -type f | wc -l)"
mv "$NS/p0copy/node_modules" "$F/node_modules" && echo "node_modules moved from p0copy"
mkdir -p "$F/data"
echo "real fp: $("$NS/fin/fp.sh" "$R" "$NS/fin/fp_real_copytime.txt")"
echo "copy fp: $("$NS/fin/fp.sh" "$F" "$NS/fin/fp_fcopy.txt")"
# node_modules equivalence sample (copy vs real)
for s in better-sqlite3/package.json better-sqlite3/build/Release/better_sqlite3.node vite/package.json tsx/package.json esbuild/package.json typescript/package.json vitest/package.json .package-lock.json jsdom/package.json; do
  a=$(sha256sum "$R/node_modules/$s" 2>/dev/null | cut -c1-16); b=$(sha256sum "$F/node_modules/$s" 2>/dev/null | cut -c1-16)
  [ "$a" = "$b" ] && echo "nm-sample same $s" || echo "nm-sample DIFF $s real=$a copy=$b"
done
echo "nm top-level: real=$(ls "$R/node_modules" | wc -l) copy=$(ls "$F/node_modules" | wc -l)"
ls -A "$F/data"; ls -d "$F/node_modules/.vite" "$F/node_modules/.vite-temp" 2>&1
