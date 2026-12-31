#!/usr/bin/env bash
# On a running emulator: install the app, open it, and make sure it stays open and draws something.
set -uo pipefail
app=app.tuntun.game; mkdir -p screens
adb install -r tuntun.apk || exit 1
adb logcat -c
adb shell monkey -p $app -c android.intent.category.LAUNCHER 1 >/dev/null
for n in 1 2 3 4; do sleep 12; adb exec-out screencap -p > screens/$n.png; done
adb shell dumpsys window displays | grep -m1 -oE "cur=[0-9]+x[0-9]+" | tee screens/size.txt
adb logcat -d > screens/log.txt
grep -E "FATAL EXCEPTION|ReactNativeJS.*(Error|Invariant)|Fatal signal" -A12 screens/log.txt | head -60
[ -n "$(adb shell pidof $app)" ] || { echo "The app is not running any more."; exit 1; }
! grep -qE "FATAL EXCEPTION.*|Fatal signal" screens/log.txt || exit 1
