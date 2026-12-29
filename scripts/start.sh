#!/usr/bin/env bash
# Starts the app. With --dev it also shows words nobody has approved, clearly marked.
set -euo pipefail
cd "$(dirname "$0")/.."

profile=default
if [ "${1:-}" = "--dev" ]; then profile=dev; fi
if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  . ./.env
  set +a
fi

docker compose up -d --wait mysql
[ -d frontend/node_modules ] || (cd frontend && npm ci)
(cd backend && ./mvnw -q -B -DskipTests package)

# Stops both programs, however this script ends.
trap 'kill $(jobs -p) 2>/dev/null || true' EXIT
trap 'exit 130' INT TERM
CONTENT_DIR="$PWD/content" SPRING_PROFILES_ACTIVE="$profile" \
  java -jar backend/target/backend-0.0.1-SNAPSHOT.jar &
backend=$!
until curl -sf "http://127.0.0.1:${BACKEND_PORT:-8080}/api/themes" >/dev/null; do
  kill -0 "$backend" 2>/dev/null || { echo "The backend did not start. See the message above." >&2; exit 1; }
  sleep 0.5
done
echo "Open http://127.0.0.1:${FRONTEND_PORT:-5173}. Stop with Ctrl+C."
(cd frontend && exec ./node_modules/.bin/vite) &
wait $!
