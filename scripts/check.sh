#!/usr/bin/env bash
# The one definition of "done". The cloud stop hook and GitHub both run this file.
# It must work from a fresh Linux copy of the repo, with no .env and no real keys.
set -euo pipefail
cd "$(dirname "$0")/.."

# --- 1. Install what the check needs ---
# This project has no package.json and no dependencies: `make check` needs only
# `make` and `node` (tests use Node built-ins: assert, fs, path, vm).
need=()
command -v make >/dev/null || need+=(make)
command -v node >/dev/null || need+=(nodejs)
if [ ${#need[@]} -gt 0 ]; then
  if command -v apt-get >/dev/null; then
    sudo=""; [ "$(id -u)" -ne 0 ] && sudo="sudo"
    $sudo apt-get update -qq
    DEBIAN_FRONTEND=noninteractive $sudo apt-get install -y -qq "${need[@]}" >/dev/null
  else
    echo "check.sh: missing ${need[*]} and no apt-get to install it" >&2
    exit 1
  fi
fi

# --- 2. Run the gate ---
make check
