#!/usr/bin/env bash
# Replaces a forgotten password of an account, and logs the account out everywhere.
set -euo pipefail
cd "$(dirname "$0")/.."

if ! grep -qsE '^MYSQL_PASSWORD=.+' .env; then
  echo "There is no .env with the password of the database, so no accounts can be opened." >&2
  echo "See 'Accounts and passwords' in README.md." >&2
  exit 1
fi
set -a
# shellcheck disable=SC1091
. ./.env
set +a

docker compose up -d --wait mysql
export MYSQL_USER="${MYSQL_USER:-languagelearn}"
export DATABASE_URL="jdbc:mysql://127.0.0.1:${MYSQL_PORT:-3307}/${MYSQL_DATABASE:-languagelearn}"
cd backend
./mvnw -q -B compile exec:java -Dcommand=com.languagelearn.account.ResetPasswordCommand
