#!/usr/bin/env bash
# Builds the Android download and puts it where the website serves it. Needs Java 17+, the Android SDK (ANDROID_HOME),
# and the signing key in ~/tuntun-signing or the folder of $TUNTUN_SIGNING. Only needed when the app's name, icon or
# address changes: the game itself is always the live website.
set -euo pipefail
cd "$(dirname "$0")/../apps/android"
[ -f "${TUNTUN_SIGNING:-$HOME/tuntun-signing/signing.properties}" ] || { echo "No signing key. An app signed with a different key cannot replace the one people already have."; exit 1; }
./gradlew --console=plain :app:assembleRelease
cp app/build/outputs/apk/release/app-release.apk ../game/public/tuntun.apk
ls -l ../game/public/tuntun.apk
