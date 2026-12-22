#!/usr/bin/env bash
# Runs tests.html in headless Edge/Chrome against a local static server.
# Usage: scripts/test.sh [only]   (only = core|gen|balance|state|render|game|themes|ui|poll|legacy|abstract|lint|surveyor)
cd "$(dirname "$0")/.." || exit 2
# A free port by default, so a server left running elsewhere (another checkout, say)
# can never answer in place of this one.
PORT=${PORT:-$(${PY:-python} -c "import socket; s=socket.socket(); s.bind(('127.0.0.1', 0)); print(s.getsockname()[1])")}
# Not `python -m http.server`: it sets SO_REUSEADDR, which on Windows lets it share a
# port that is already taken, and then the other server answers. Without it, a taken
# port makes the server exit, which the check below reports.
${PY:-python} -c "
import sys, http.server as h
h.ThreadingHTTPServer.allow_reuse_address = False
h.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1])), h.SimpleHTTPRequestHandler).serve_forever()
" "$PORT" >/dev/null 2>&1 &
SRV=$!
trap 'kill $SRV 2>/dev/null' EXIT
sleep 1
if ! kill -0 "$SRV" 2>/dev/null; then
  echo "FAIL could not start the test server on port $PORT (is something else using it?)"
  echo "SUMMARY FAIL server did not start"
  exit 2
fi
BROWSER="${BROWSER:-/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe}"
PROFILE="$(mktemp -d)"
URL="http://127.0.0.1:$PORT/tests.html${1:+?only=$1}"
"$BROWSER" --headless=new --disable-gpu --no-first-run $EXTRA_FLAGS --user-data-dir="$PROFILE" \
  --virtual-time-budget=60000 --dump-dom "$URL" 2>/dev/null > "$PROFILE/out.html"
PYTHONIOENCODING=utf-8 ${PY:-python} scripts/extract_results.py "$PROFILE/out.html"
