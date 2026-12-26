#!/usr/bin/env bash
# Runs when Claude tries to finish. Cloud sessions only; on your Mac it does nothing.
# Check passes -> Claude may stop. Check fails -> Claude is sent back, up to 3 times.
#
# It answers with JSON instead of "exit 2" on purpose: Claude Code can ignore an
# exit 2 whose error text contains "No such file", which failing tests often print.

[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0

root="${CLAUDE_PROJECT_DIR:-$PWD}"
key=$(printf '%s' "$root" | cksum | cut -d' ' -f1)
tries_file="${TMPDIR:-/tmp}/claude-check-$key.tries"
log="${TMPDIR:-/tmp}/claude-check-$key.log"
max=3

if ( cd "$root" && bash scripts/check.sh ) >"$log" 2>&1; then
  rm -f "$tries_file"
  exit 0
fi

tries=$(( $(cat "$tries_file" 2>/dev/null || echo 0) + 1 ))
echo "$tries" >"$tries_file"
[ "$tries" -gt "$max" ] && rm -f "$tries_file"

python3 - "$tries" "$max" "$log" <<'PY'
import json, sys
tries, limit, log = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
tail = open(log, errors="replace").read()[-4000:]
if tries > limit:
    print(json.dumps({"systemMessage":
        f"scripts/check.sh still fails after {limit} tries. This work is NOT done."}))
else:
    print(json.dumps({"decision": "block", "reason":
        f"scripts/check.sh failed (try {tries} of {limit}). Fix the cause, not the check.\n\n{tail}"}))
PY
