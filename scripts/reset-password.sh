#!/usr/bin/env bash
# Replaces a forgotten password of an account, and logs the account out everywhere.
set -euo pipefail
cd "$(dirname "$0")/.."

# shellcheck source=scripts/database.sh
. scripts/database.sh
export MYSQL_USER="${MYSQL_USER:-languagelearn}"
export DATABASE_URL="jdbc:mysql://127.0.0.1:${MYSQL_PORT:-3307}/${MYSQL_DATABASE:-languagelearn}"
cd backend
./mvnw -q -B compile exec:java -Dcommand=com.languagelearn.account.ResetPasswordCommand
