#!/usr/bin/env bash
# Starts the app. With --dev it also shows words nobody has approved, clearly marked.
set -euo pipefail
cd "$(dirname "$0")/.."

profile=default
if [ "${1:-}" = "--dev" ]; then profile=dev; fi

# The database gets its own password on each computer.
if ! grep -qsE '^MYSQL_PASSWORD=.+' .env; then
  # Without Docker, nobody can tell whether there is a database already.
  docker info >/dev/null 2>&1 || { echo "Docker is not running. Start it and try again." >&2; exit 1; }
  if docker volume inspect "${COMPOSE_PROJECT_NAME:-languagelearn}_database" >/dev/null 2>&1; then
    echo "The database has accounts, but its password is missing: .env has no MYSQL_PASSWORD." >&2
    echo "Put the old .env back. Without it, see 'If .env is lost' in README.md." >&2
    exit 1
  fi
  password="$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')"
  touch .env
  chmod 600 .env
  printf '\nMYSQL_PASSWORD=%s\n' "$password" >>.env
fi
if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  . ./.env
  set +a
fi

docker compose up -d --wait mysql
# Older versions had a log of all changes, also about accounts that are deleted. It is off now, see
# compose.yaml, but MySQL leaves the old files.
docker compose exec -T mysql sh -c 'rm -f /var/lib/mysql/binlog.[0-9]* /var/lib/mysql/binlog.index'
[ -d frontend/node_modules ] || (cd frontend && npm ci)
(cd backend && ./mvnw -q -B -DskipTests package)
# Copies of their own, so that the checks can build again while the app is open.
cp backend/target/backend-0.0.1-SNAPSHOT.jar backend/target/app.jar
export PAGE_DIR=dist-app
(cd frontend && ./node_modules/.bin/vite build --logLevel warn)

# Stops both programs, however this script ends.
trap 'kill $(jobs -p) 2>/dev/null || true' EXIT
trap 'exit 130' INT TERM
CONTENT_DIR="$PWD/content" SPRING_PROFILES_ACTIVE="$profile" \
  java -jar backend/target/app.jar &
backend=$!
until curl -sf "http://127.0.0.1:${BACKEND_PORT:-8080}/api/themes" >/dev/null; do
  kill -0 "$backend" 2>/dev/null || { echo "The backend did not start. See the message above." >&2; exit 1; }
  sleep 0.5
done
echo "Open http://127.0.0.1:${FRONTEND_PORT:-5173}. Stop with Ctrl+C."
(cd frontend && exec ./node_modules/.bin/vite preview) &
wait $!
