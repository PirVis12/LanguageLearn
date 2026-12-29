#!/usr/bin/env bash
# Goes through words that are not approved yet: look, listen, answer yes or no.
# Restart the app afterwards to load the approved words.
set -euo pipefail
cd "$(dirname "$0")/.."
content="$PWD/content"
cd backend
./mvnw -q -B compile exec:java -Dexec.arguments="$content"
