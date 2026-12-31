#!/usr/bin/env bash
# Build the web app into apps/game/dist. TEST=1 also exposes the state the browser tests read.
set -euo pipefail
cd "$(dirname "$0")/../apps/game"
export EXPO_NO_TELEMETRY=1 CI=1
[ "${TEST:-}" = 1 ] && export EXPO_PUBLIC_TEST=1 || unset EXPO_PUBLIC_TEST
# Built to one side and then copied in, so a running local server never sees a half-empty folder.
npx expo export --platform web --output-dir .expo/web ${CLEAR:+--clear}
node ../../tools/plain-names.mjs .expo/web
mkdir -p dist && cp -R .expo/web/. dist/
(cd dist && find . -type f | while read -r f; do [ -e "../.expo/web/$f" ] || rm "$f"; done)
find dist -type d -empty -delete
