#!/usr/bin/env bash
# Replaces everything in the database with a file from scripts/backup.sh.
set -euo pipefail
cd "$(dirname "$0")/.."

file="${1:-}"
if [ ! -f "$file" ]; then
  echo "Which file? For example: ./scripts/restore.sh backups/languagelearn-2026-01-02-120000.sql" >&2
  exit 1
fi
# Each of the two parts of a backup ends with this line.
if [ "$(grep -c '^-- Dump completed' "$file")" -ne 2 ] || ! grep -q '^CREATE TABLE `account`' "$file"; then
  echo "$file is not a whole backup. Nothing was changed." >&2
  exit 1
fi
# shellcheck source=scripts/database.sh
. scripts/database.sh
if curl -s -o /dev/null "http://127.0.0.1:${BACKEND_PORT:-8080}/"; then
  echo "The app is open. Stop it first. Nothing was changed." >&2
  exit 1
fi

echo "This replaces all accounts, children and stars with those in $file."
echo "What is there now is saved first."
read -r -p "Write yes to go on: " answer
if [ "$answer" != yes ]; then
  echo "Nothing was changed."
  exit 1
fi
./scripts/backup.sh

database="${MYSQL_DATABASE:-languagelearn}"
if ! { echo "drop database \`$database\`; create database \`$database\`; use \`$database\`;"; cat "$file"; } |
  in_database mysql; then
  echo "It failed. Run this script again with the file that was just saved." >&2
  exit 1
fi
echo "Done. Everybody has to log in again. Start the app with ./scripts/start.sh."
