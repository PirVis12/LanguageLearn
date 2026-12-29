#!/usr/bin/env bash
# Runs scripts/check.sh when Claude wants to finish, and sends it back if a check fails.
# Skips the run when nothing changed since the last pass, so questions stay fast.
set -uo pipefail
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
[ -x scripts/check.sh ] || exit 0
state_dir="$(git rev-parse --absolute-git-dir 2>/dev/null)" || exit 0

input="$(cat)"
tries_file="$state_dir/claude-check-tries"
pass_file="$state_dir/claude-check-pass"
log="$state_dir/claude-check.log"

# A fresh stop (not one caused by this hook) starts a new count.
printf '%s' "$input" | grep -Eq '"stop_hook_active"[[:space:]]*:[[:space:]]*true' || rm -f "$tries_file"

fingerprint() {
  {
    git rev-parse HEAD 2>/dev/null
    git diff HEAD --binary 2>/dev/null || git diff --cached --binary
    git ls-files --others --exclude-standard
    git ls-files --others --exclude-standard | git hash-object --stdin-paths 2>/dev/null
  } | git hash-object --stdin
}

now="$(fingerprint)"
[ "$(cat "$pass_file" 2>/dev/null)" = "$now" ] && exit 0
# First run on a clean tree: remember this commit as the starting point.
if [ ! -f "$pass_file" ] && [ -z "$(git status --porcelain)" ]; then
  echo "$now" >"$pass_file"
  exit 0
fi

if ./scripts/check.sh >"$log" 2>&1 </dev/null; then
  fingerprint >"$pass_file"
  rm -f "$tries_file"
  exit 0
fi

echo x >>"$tries_file"
if [ "$(wc -l <"$tries_file")" -gt 3 ]; then
  rm -f "$tries_file"
  echo '{"systemMessage": "scripts/check.sh is still failing after three attempts. The work is not done."}'
  exit 0
fi

{
  echo "scripts/check.sh failed:"
  tail -n 80 "$log" | tail -c 8000
  echo "Fix the cause. Do not weaken or skip a check to get past it. If a check is wrong, or something is out of reach, say what is blocking you."
} >&2
exit 2
