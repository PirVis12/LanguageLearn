#!/usr/bin/env bash
# Makes computer-made sound for development, with the Mac's Indian Tamil voice.
# It is only heard with ./scripts/start.sh --dev, and can never be approved.
set -euo pipefail
cd "$(dirname "$0")/.."
out=content/audio-placeholder
mkdir -p "$out"
raw="$(mktemp -d)"
trap 'rm -rf "${raw:?}"' EXIT
for theme in content/themes/*.json; do
  node -e '
    const theme = JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8"))
    for (const lesson of theme.lessons)
      for (const word of lesson.words) console.log(`${word.id}\t${word.tamil}`)
  ' "$theme" | while IFS=$'\t' read -r id tamil; do
    say -v Vani -o "$raw/$id.aiff" "$tamil" </dev/null
    ffmpeg -v error -y -i "$raw/$id.aiff" "$out/$id.mp3" </dev/null
    echo "$id"
  done
done
