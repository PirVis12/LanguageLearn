#!/usr/bin/env bash
# Runs the browser tests against a real backend and its own temporary MySQL.
# Uses its own ports, so the app can stay open meanwhile. Build the backend first.
# Passes what comes after it on to Playwright, such as: ./scripts/e2e.sh --project='firefox *'
set -euo pipefail
cd "$(dirname "$0")/.."

export COMPOSE_PROJECT_NAME=languagelearn-e2e
export MYSQL_PORT=3317 BACKEND_PORT=8090 FRONTEND_PORT=5183
export MYSQL_DATABASE=languagelearn MYSQL_USER=languagelearn MYSQL_PASSWORD=e2e-only
root="$PWD"
content="$(mktemp -d)"
backend=""
cleanup() {
  if [ -n "$backend" ]; then kill "$backend" 2>/dev/null || true; fi
  docker compose -f "$root/compose.yaml" down -v >/dev/null 2>&1 || true
  rm -rf "${content:?}"
}
trap cleanup EXIT

node frontend/e2e/createContent.ts "$content"
docker compose up -d --wait mysql
# No profile, so this is the mode children use: only approved words.
CONTENT_DIR="$content" java -jar backend/target/backend-0.0.1-SNAPSHOT.jar >"$content/backend.log" 2>&1 &
backend=$!
for _ in $(seq 1 60); do
  curl -sf "http://127.0.0.1:$BACKEND_PORT/api/themes" >/dev/null && break
  kill -0 "$backend" 2>/dev/null || { cat "$content/backend.log"; exit 1; }
  sleep 0.5
done
cd frontend
npx playwright test "$@"
