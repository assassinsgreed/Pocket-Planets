#!/usr/bin/env bash
# Runs tests.html in headless Edge/Chrome against a local static server.
# Usage: scripts/test.sh [only]   (only = core|gen|balance|state)
cd "$(dirname "$0")/.." || exit 2
PORT=${PORT:-8765}
${PY:-python} -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1 &
SRV=$!
trap 'kill $SRV 2>/dev/null' EXIT
sleep 1
BROWSER="${BROWSER:-/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe}"
PROFILE="$(mktemp -d)"
URL="http://127.0.0.1:$PORT/tests.html${1:+?only=$1}"
"$BROWSER" --headless=new --disable-gpu --no-first-run $EXTRA_FLAGS --user-data-dir="$PROFILE" \
  --virtual-time-budget=60000 --dump-dom "$URL" 2>/dev/null > "$PROFILE/out.html"
PYTHONIOENCODING=utf-8 ${PY:-python} scripts/extract_results.py "$PROFILE/out.html"
