#!/usr/bin/env bash
# Stamps the release version and build date into a built index.html, and versions
# the URLs of its JavaScript modules.
# Usage: scripts/stamp.sh _site/index.html
# Version is the latest release tag (v1.2.0, ...), or the short commit if there are none yet.
# Needs full history to see tags (actions/checkout with fetch-depth: 0).
set -euo pipefail
FILE="$1"
VERSION="$(git describe --tags --abbrev=0 2>/dev/null || git rev-parse --short HEAD)"
BUILT="$(date -u +%Y-%m-%d)"
sed -i \
  -e "s|<!--VERSION-->[^<]*<!--/VERSION-->|${VERSION}|" \
  -e "s|<!--BUILT-->[^<]*<!--/BUILT-->|built ${BUILT}|" \
  "$FILE"
# Version every module URL, so a browser holding cached files from an older release never
# mixes them with new ones (Pages lets browsers cache files for about ten minutes).
SITE="$(dirname "$FILE")"
sed -i -E "s#(<script type=\"module\" src=\")([^\"]+\.js)(\")#\1\2?v=${VERSION}\3#" "$FILE"
find "$SITE/js" -name '*.js' -exec sed -i -E "s#(from +['\"])(\.{1,2}/[^'\"]+\.js)(['\"])#\1\2?v=${VERSION}\3#g" {} +
if ! grep -q "app.js?v=${VERSION}" "$FILE"; then
  echo "stamp.sh: module script not versioned in $FILE" >&2; exit 1
fi
if grep -q '<!--VERSION-->\|<!--BUILT-->' "$FILE"; then
  echo "stamp.sh: placeholders not replaced in $FILE" >&2; exit 1
fi
echo "Stamped $FILE: $VERSION, built $BUILT"
