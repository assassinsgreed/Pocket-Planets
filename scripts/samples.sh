#!/usr/bin/env bash
# Prints a batch of planets as plain text, with lint flags, for self-review before a review round.
# Usage: bash scripts/samples.sh ["n=30&seed=batch-1&has=w-flat&tag=volcanic"] > .superpowers/samples.txt
cd "$(dirname "$0")/.." || exit 2
PORT=${PORT:-$(${PY:-python} -c "import socket; s=socket.socket(); s.bind(('127.0.0.1', 0)); print(s.getsockname()[1])")}
${PY:-python} -c "
import sys, http.server as h
h.ThreadingHTTPServer.allow_reuse_address = False
h.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1])), h.SimpleHTTPRequestHandler).serve_forever()
" "$PORT" >/dev/null 2>&1 &
SRV=$!
trap 'kill $SRV 2>/dev/null' EXIT
sleep 1
BROWSER="${BROWSER:-/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe}"
PROFILE="$(mktemp -d)"
"$BROWSER" --headless=new --disable-gpu --no-first-run --user-data-dir="$PROFILE" \
  --virtual-time-budget=60000 --dump-dom "http://127.0.0.1:$PORT/samples.html${1:+?$1}" 2>/dev/null > "$PROFILE/out.html"
PYTHONIOENCODING=utf-8 ${PY:-python} -c "
import html, re, sys
s = open(sys.argv[1], encoding='utf-8', errors='replace').read()
m = re.search(r'<pre id=\"report\">(.*?)</pre>', s, re.S)
print(html.unescape(m.group(1)) if m else '(no report found)')
" "$PROFILE/out.html"
