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
refuse_if_open() {
  if curl -s -o /dev/null "http://127.0.0.1:${BACKEND_PORT:-8080}/"; then
    echo "The app is open. Stop it first. Nothing was changed." >&2
    exit 1
  fi
}
refuse_if_open

database="${MYSQL_DATABASE:-languagelearn}"
# The last table in a backup is missing if an earlier restore stopped halfway. Then there is nothing
# whole to save, and the file from before that restore is still in the folder backups.
whole="$(in_database mysql -N -e "select count(*) from information_schema.tables
  where table_schema = '$database' and table_name = 'SPRING_SESSION_ATTRIBUTES'" </dev/null)"

echo "This replaces all accounts, children, stars and classrooms with those in $file."
echo "Children who have left a classroom since then are in it again, and old codes work again."
if [ "$whole" = 1 ]; then
  echo "What is there now is saved first."
else
  echo "The database is empty or not whole, so it is not saved first."
fi
read -r -p "Write yes to go on: " answer
if [ "$answer" != yes ]; then
  echo "Nothing was changed."
  exit 1
fi
if [ "$whole" = 1 ]; then ./scripts/backup.sh; fi
# Again, because it can have been started while the question was open.
refuse_if_open

if ! {
  echo "drop database if exists \`$database\`; create database \`$database\`; use \`$database\`;"
  cat "$file"
  # Children that were added after the backup had ids that would be used again. A browser can still
  # have stars for them. The time is higher than any id before.
  echo "alter table child auto_increment = $(date +%s);"
} | in_database mysql; then
  echo "It failed, and the database is not whole. Run this script again with the same file." >&2
  exit 1
fi
echo "Done. Everybody has to log in again. Start the app with ./scripts/start.sh."
