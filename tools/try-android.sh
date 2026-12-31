#!/usr/bin/env bash
# On a running emulator: install the app, open it, tap through the first screens as a person would, and make sure it
# stays open. With SIGN_IN=true it goes on to the map and makes an invitation, which leaves one guest on the server.
set -uo pipefail
app=app.tuntun.game; n=0; mkdir -p screens
picture() { n=$((n + 1)); adb exec-out screencap -p > "screens/$n-$1.png"; echo "picture $n: $1"; }
# Find a button or a box by what a screen reader would call it, and tap the middle of it.
tap() {
  for _ in 1 2 3 4 5 6; do
    adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb pull -q /sdcard/ui.xml screens/ui.xml >/dev/null 2>&1
    if at=$(python3 - "$1" <<'P'
import re, sys, xml.etree.ElementTree as X
want = sys.argv[1].lower()
# A box and its caption have the same name: prefer the box.
for e in sorted(X.parse("screens/ui.xml").iter("node"), key=lambda e: "EditText" not in e.get("class", "")):
    if want in (e.get("content-desc", "") + "|" + e.get("text", "") + "|" + e.get("resource-id", "") + "|" + e.get("hint", "")).lower():
        a, b, c, d = map(int, re.findall(r"\d+", e.get("bounds")))
        if c > a and d > b: print((a + c) // 2, (b + d) // 2); sys.exit(0)
sys.exit(1)
P
    ); then adb shell input tap $at; echo "tapped $1 at $at"; return 0; fi
    sleep 3
  done
  echo "could not find $1"; return 1
}
adb install -r emulator.apk || exit 1
adb logcat -c
adb shell monkey -p $app -c android.intent.category.LAUNCHER 1 >/dev/null
sleep 25; picture opening; adb shell dumpsys window displays | grep -m1 -oE "cur=[0-9]+x[0-9]+"
ok=0
tap "Skip the opening" && sleep 5 && picture landing && tap "Begin the journey" && sleep 5 && picture name || ok=1
if [ "${SIGN_IN:-false}" = true ] && [ $ok = 0 ]; then
  tap "Your name" && adb shell input text TestPhone && sleep 1 && adb shell input keyevent 4 && sleep 1 && tap "Start playing" && sleep 9 && picture look \
    && tap "That's me" && sleep 10 && picture map && tap "Invite someone" && sleep 9 && picture number || ok=1
fi
adb logcat -d > screens/log.txt
grep -E "FATAL EXCEPTION|Fatal signal|ReactNativeJS: .*(Error|Invariant)" -A14 screens/log.txt | cut -c1-300 | head -60
[ -n "$(adb shell pidof $app)" ] || { echo "The app is not running any more."; ok=1; }
grep -qE "FATAL EXCEPTION|Fatal signal" screens/log.txt && ok=1
# Small copies in the log, so that they can be looked at without downloading anything.
for f in screens/*.png; do echo "BEGIN $(basename "$f" .png)"; python3 -c "import sys,io,base64; from PIL import Image; i=Image.open(sys.argv[1]).convert('RGB'); i.thumbnail((900,900)); b=io.BytesIO(); i.save(b,'JPEG',quality=55); print(base64.b64encode(b.getvalue()).decode())" "$f"; echo "END"; done
exit $ok
