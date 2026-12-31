#!/usr/bin/env bash
# Saves all accounts, children, stars and classrooms in a file in the folder backups. The app can be open.
# The file is not encrypted. Bring it back with scripts/restore.sh.
set -euo pipefail
cd "$(dirname "$0")/.."
# shellcheck source=scripts/database.sh
. scripts/database.sh

# Only for the user of this computer.
umask 077
mkdir -p backups
file="backups/languagelearn-$(date +%Y-%m-%d-%H%M%S).sql"
trap 'rm -f "$file.part"' EXIT

database="${MYSQL_DATABASE:-languagelearn}"
options=(--single-transaction --no-tablespaces)
{
  # Without the logins, so that nobody gets one back.
  in_database mysqldump "${options[@]}" --ignore-table="$database.SPRING_SESSION" \
    --ignore-table="$database.SPRING_SESSION_ATTRIBUTES" "$database"
  in_database mysqldump "${options[@]}" --no-data "$database" SPRING_SESSION SPRING_SESSION_ATTRIBUTES
} >"$file.part"
mv "$file.part" "$file"

echo "Saved $file"
echo "It has nicknames, classrooms and password hashes. Keep a copy in a safe place outside this computer."
