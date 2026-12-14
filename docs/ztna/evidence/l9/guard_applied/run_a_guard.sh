#!/bin/bash
# Workstream A reproduction on the working-tree COPY with disposable databases only.
# S1: default configuration (no SQLITE_DB_PATH in the process env; scratch .env mirrors the real one:
#     SQLITE_DB_PATH=data/skanda.sqlite, resolved against the copy's cwd), jobs default ON, interval default 60 s.
# S2: API trigger only (jobs OFF): one authenticated GET to an item-7 route.
NS="$1"; WC="$NS/wtcopy2"; OUT="$NS/runs/dbsafety_guard"; mkdir -p "$OUT"
export Z7P_WTCOPY="$(cygpath -w "$WC")"
cd "$WC" || exit 2
mkdir -p dist && [ -f dist/index.html ] || echo '<!doctype html><title>scratch</title>' > dist/index.html
printf 'SQLITE_DB_PATH=data/skanda.sqlite\n' > .env      # mirrors the real .env variable (a path, not a secret)
DB="$WC/data/skanda.sqlite"; DBW="$(cygpath -w "$DB")"
snap() { node "$(cygpath -w "$NS/dbsafety/snapshot.mjs")" "$DBW" > "$OUT/$1.json"; }
start_server() { # $1 label, extra env in caller
  APP_PORT=3918 node node_modules/tsx/dist/cli.mjs server.ts > "$OUT/server_$1.log" 2>&1 & echo $! > "$OUT/pid"
}
stop_server() { kill $(cat "$OUT/pid") 2>/dev/null; sleep 2; for p in $(netstat -ano | grep ":3918 " | grep LISTENING | awk '{print $5}' | sort -u); do taskkill //F //PID $p >/dev/null 2>&1; done; }

### S1 ###
rm -f "$DB"*
SQLITE_DB_PATH="$DBW" node node_modules/tsx/dist/cli.mjs "$(cygpath -w "$NS/dbsafety/seed_tenant.mts")" > "$OUT/s1_seed0.log" 2>&1; snap s1_0_platform_init
SKANDA_ZTNA_SCHEMA_AUTOCREATE=1 SKANDA_ZTNA_SCHEMA_DB_ALLOWLIST="$(cygpath -w "$WC/data")" SQLITE_DB_PATH="$DBW" Z7P_ENABLE_ZTNA=1 node node_modules/tsx/dist/cli.mjs "$(cygpath -w "$NS/dbsafety/seed_tenant.mts")" > "$OUT/s1_seed1.log" 2>&1; snap s1_1_ztna_tenant
( unset SQLITE_DB_PATH DATABASE_URL SKANDA_ZTNA_JOBS SKANDA_ZTNA_JOB_INTERVAL_MS NODE_ENV; start_server s1 )
for i in $(seq 1 60); do curl -s -o /dev/null http://127.0.0.1:3918/ && break; sleep 1; done
echo "S1 server up; waiting 75 s (one default 60 s job tick)"; sleep 75
stop_server; snap s1_2_after_default_start
grep -i "SqliteManager\] Connecting\|ztna-jobs\|ensureSchema\|schema" "$OUT/server_s1.log" | head -5 | sed -E 's#[A-Z]:\\\\[^ ]*#<path>#g'

### S2 ###
rm -f "$DB"*
SKANDA_ZTNA_SCHEMA_AUTOCREATE=1 SKANDA_ZTNA_SCHEMA_DB_ALLOWLIST="$(cygpath -w "$WC/data")" SQLITE_DB_PATH="$DBW" Z7P_ENABLE_ZTNA=1 node node_modules/tsx/dist/cli.mjs "$(cygpath -w "$NS/dbsafety/seed_tenant.mts")" > "$OUT/s2_seed.log" 2>&1; snap s2_0_before
export JWT_SECRET="$(node -e "process.stdout.write(require('crypto').randomBytes(48).toString('hex'))")"
( unset SQLITE_DB_PATH DATABASE_URL NODE_ENV; SKANDA_ZTNA_JOBS=off start_server s2 )
for i in $(seq 1 60); do curl -s -o /dev/null http://127.0.0.1:3918/ && break; sleep 1; done
snap s2_1_after_start_no_request
TOKEN=$(node -e "const c=require('crypto');const b=o=>Buffer.from(JSON.stringify(o)).toString('base64url');const n=Math.floor(Date.now()/1000);const i=b({alg:'HS256',typ:'JWT'})+'.'+b({iss:'skanda-grc-auth',aud:'skanda-grc-api',sub:'syn',email:'syn@invalid',tenantId:'tenant-dbsafety-synthetic',orgId:'org',role:'CUSTOM',permissions:['ztna.viewer','ztna.analyst'],iat:n,nbf:n-5,exp:n+600});process.stdout.write(i+'.'+c.createHmac('sha256',process.env.JWT_SECRET).update(i).digest('base64url'))")
code=$(curl -s -o /dev/null -w '%{http_code}' -H "Authorization: Bearer $TOKEN" "http://127.0.0.1:3918/api/v1/ztna/decisions/explorer")
echo "S2 GET /decisions/explorer -> $code"
stop_server; snap s2_2_after_one_request; unset JWT_SECRET TOKEN
rm -f .env
echo done
