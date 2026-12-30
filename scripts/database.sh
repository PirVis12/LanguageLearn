# Used by other scripts: finds the password of the database and starts it.
# shellcheck shell=bash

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

# Runs a MySQL program in the container, as the user of the app. The password is not in the command.
in_database() {
  # shellcheck disable=SC2016
  docker compose exec -T mysql \
    sh -c 'export MYSQL_PWD="$MYSQL_PASSWORD"; program="$1"; shift; exec "$program" -h 127.0.0.1 -u"$MYSQL_USER" "$@"' sh "$@"
}
