#!/bin/bash
# code fingerprint: sha256 of the sorted per-file sha256 list of package.json, server.ts, server/, src/, tests/
cd "$1" || exit 2
{ echo package.json; echo server.ts; find server src tests -type f; } | LC_ALL=C sort | xargs -d '\n' sha256sum -b > "$2"
sha256sum "$2" | cut -d' ' -f1
