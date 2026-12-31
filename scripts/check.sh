#!/usr/bin/env bash
# The one command that says whether this repo is healthy.
# Used by you and by Claude's Stop hook. Needs Docker. Keep it under about two minutes.
# CI uses --skip-browsers, and runs the browser tests at the same time in other jobs.
set -uo pipefail
case "$*" in
  "" | --skip-browsers) ;;
  *) echo "Usage: check.sh [--skip-browsers]"; exit 2 ;;
esac
cd "$(dirname "$0")/.." || exit 1

logs="$(mktemp -d)" || exit 1
trap 'rm -rf "${logs:?}"' EXIT
names=()
pids=()

# Starts a check in the background. Checks started together must not depend on each other.
run() {
  local name="$1" dir="$2"; shift 2
  (cd "$dir" && "$@") >"$logs/$name" 2>&1 &
  names+=("$name")
  pids+=($!)
}

failed=()
finish() {
  local i
  for i in "${!pids[@]}"; do
    if wait "${pids[$i]}"; then
      echo "ok      ${names[$i]}"
    else
      echo "FAILED  ${names[$i]}"
      tail -n 60 "$logs/${names[$i]}"
      failed+=("${names[$i]}")
    fi
  done
  names=()
  pids=()
}

run backend backend ./mvnw -q -B spotless:check verify
run format frontend npm run --silent format:check
run lint frontend npm run --silent lint
run types frontend npm run --silent types
run tests frontend npm run --silent test
run build frontend npm run --silent build
finish

# Drives the whole app in a browser, using the backend that was built above.
if [ "${#failed[@]}" -eq 0 ] && [ "$*" != --skip-browsers ]; then
  run e2e . ./scripts/e2e.sh
  finish
fi

if [ "${#failed[@]}" -gt 0 ]; then
  echo "FAILED: ${failed[*]}"
  exit 1
fi
if [ "$*" = --skip-browsers ]; then
  echo "All checks passed, without the browser tests"
else
  echo "All checks passed"
fi
