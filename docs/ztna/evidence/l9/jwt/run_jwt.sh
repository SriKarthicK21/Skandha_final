#!/bin/bash
# ASA-02 production-configuration evidence on the working-tree COPY's server bundle (dist/server.cjs).
# Disposable DB per case; port 3919; no .env in the copy. Secrets generated here, never printed.
NS="$1"; WC="$NS/wtcopy"; OUT="$NS/runs/jwt"; mkdir -p "$OUT"
cd "$WC" || exit 2
case_run() { # label, then env assignments via env(1)
  local label=$1; shift
  rm -f "$NS/dbs/jwt_$label.sqlite"* "$WC/data/.dev-jwt-secret"
  [ "$label" = "prod_devfile_only" ] && { mkdir -p "$WC/data"; node -e "require('fs').writeFileSync(process.argv[1], require('crypto').randomBytes(48).toString('hex'))" "$(cygpath -w "$WC/data/.dev-jwt-secret")"; }
  env -u NODE_ENV -u JWT_SECRET -u DATABASE_URL APP_PORT=3919 SQLITE_DB_PATH="$(cygpath -w "$NS/dbs/jwt_$label.sqlite")" SKANDA_ZTNA_JOBS=off "$@" \
    node dist/server.cjs > "$OUT/$label.log" 2>&1 & local pid=$!
  local up=no
  for i in $(seq 1 40); do
    if curl -s -o /dev/null http://127.0.0.1:3919/; then up=yes; break; fi
    kill -0 $pid 2>/dev/null || break
    sleep 1
  done
  kill $pid 2>/dev/null; sleep 1
  for p in $(netstat -ano | grep ":3919 " | grep LISTENING | awk '{print $5}' | sort -u); do taskkill //F //PID $p >/dev/null 2>&1; done
  local fatal=$(grep -c "FATAL: JWT_SECRET" "$OUT/$label.log")
  local devgen=$(grep -c "development-only JWT secret" "$OUT/$label.log")
  local devfile=$([ -f "$WC/data/.dev-jwt-secret" ] && echo yes || echo no)
  echo "{\"case\":\"$label\",\"serverListening\":\"$up\",\"fatalJwtSecretMessage\":$fatal,\"devSecretGeneratedMessage\":$devgen,\"devSecretFilePresentAfter\":\"$devfile\"}" | tee -a "$OUT/results.jsonl"
  rm -f "$NS/dbs/jwt_$label.sqlite"*
}
: > "$OUT/results.jsonl"
SHORT=$(node -e "process.stdout.write('dev-'+require('crypto').randomBytes(6).toString('hex'))")   # < 32 chars
case_run npm_start_default                                   # as `npm start`: no NODE_ENV, no JWT_SECRET
case_run prod_missing           NODE_ENV=production
case_run prod_empty             NODE_ENV=production JWT_SECRET=
case_run prod_short_dev_style   NODE_ENV=production JWT_SECRET=$SHORT
case_run prod_devfile_only      NODE_ENV=production          # only a development secret file present
unset SHORT
rm -f "$WC/data/.dev-jwt-secret"
