#!/usr/bin/env bash
# Headless screenshot of a page. Usage: scripts/shot.sh <path?query> <out.png> [WxH]
cd "$(dirname "$0")/.." || exit 2
PORT=${PORT:-8766}
python -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1 &
SRV=$!; trap 'kill $SRV 2>/dev/null' EXIT; sleep 1
BROWSER="${BROWSER:-/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe}"
PROFILE="$(mktemp -d)"
"$BROWSER" --headless=new --no-first-run --user-data-dir="$PROFILE" --enable-unsafe-swiftshader --use-angle=swiftshader \
  --hide-scrollbars --window-size="${3:-1280,900}" --virtual-time-budget=4000 --screenshot="$(cygpath -w "$PWD/$2" 2>/dev/null || echo "$2")" \
  "http://127.0.0.1:$PORT/$1" 2>/dev/null
"$BROWSER" --headless=new --no-first-run --user-data-dir="$PROFILE" --enable-unsafe-swiftshader --use-angle=swiftshader \
  --virtual-time-budget=4000 --dump-dom "http://127.0.0.1:$PORT/$1" 2>/dev/null > "$PROFILE/dom.html"; grep -o "<div id=\"err\">[^<]*" "$PROFILE/dom.html" | head -3; grep -c "class=\"planet-card\|class=\"detail\"" "$PROFILE/dom.html"
