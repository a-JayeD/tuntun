#!/usr/bin/env bash
# On a running emulator: install the app, open it, tap through the first screens as a person would, and make sure it
# stays open. With SIGN_IN=true it goes on to the map and makes an invitation; a pretend partner (tools/partner.ts) joins, and
# they play as far as the first puzzle. That leaves two guests on the server.
set -uo pipefail
app=app.tuntun.game; n=0; mkdir -p screens
picture() { n=$((n + 1)); adb exec-out screencap -p > "screens/$n-$1.png"; echo "picture $n: $1"; }
# Find a button or a box by what a screen reader would call it, and tap the middle of it. A busy emulator sometimes cannot
# say what is on its screen; then tap where the thing is known to be, given as parts of the width and height.
tap() {
  for try in 1 2 3 4 5 6 7 8; do
    rm -f screens/ui.xml; adb shell rm -f /sdcard/ui.xml; timeout 40 adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb pull -q /sdcard/ui.xml screens/ui.xml >/dev/null 2>&1
    if at=$(python3 - "$1" 2>/dev/null <<'P'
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
    if [ $try = 4 ] && [ -n "${2:-}" ]; then at=$(python3 -c "print(int($W*$2), int($H*$3))"); adb shell input tap $at; echo "tapped where $1 should be, at $at"; return 0; fi
    sleep 4
  done
  echo "could not find $1"; [ -f screens/ui.xml ] && grep -oE '(text|content-desc)="[^"]+"' screens/ui.xml | sort -u | head -20; return 1
}
# A phone of modest size: 800 by 360, which is also less for the emulator to draw. No messages about other apps being slow.
W=1600 H=720
adb shell wm size 720x1600; adb shell wm density 320; adb shell settings put global hide_error_dialogs 1; adb shell settings put secure anr_show_background 0
adb install -r emulator.apk || exit 1
adb logcat -c
adb shell monkey -p $app -c android.intent.category.LAUNCHER 1 >/dev/null
sleep 25; pid=$(adb shell pidof $app); picture opening; adb shell dumpsys window displays | grep -m1 -oE "cur=[0-9]+x[0-9]+"
ok=0
tap "Skip the opening" 0.9 0.13 && sleep 5 && picture landing && tap "Begin the journey" 0.78 0.42 && sleep 5 && picture name || ok=1
if [ "${SIGN_IN:-false}" = true ] && [ $ok = 0 ]; then
  tap "Your name" && adb shell input text TestPhone && sleep 1 && adb shell input keyevent 4 && sleep 1 && tap "Start playing" && sleep 9 && picture look \
    && tap "That's me" && sleep 10 && picture map && tap "Invite someone" && sleep 9 && picture number || ok=1
  number=$(grep -oE 'Your number is [0-9] [0-9]' screens/ui.xml | grep -oE '[0-9]' | tr -d '\n'); [ -n "$number" ] || { adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb pull -q /sdcard/ui.xml screens/ui.xml; number=$(grep -oE 'Your number is [0-9] [0-9]' screens/ui.xml | grep -oE '[0-9]' | tr -d '\n'); }
  if [ $ok = 0 ] && [ -n "$number" ]; then
    # Somebody else joins, and the two of them go as far as the first puzzle.
    echo "number $number"; npx tsx tools/partner.ts "$PUBLIC_URL" "$number" 420 & partner=$!
    sleep 6; picture knock; tap "Let them in" && sleep 6 && tap "Back to the map" && sleep 5 && picture map-together && tap "Meet in the lobby" && sleep 7 && picture lobby && tap "I'm ready" && sleep 4 \
      && tap "Begin the chapter" && sleep 9 && picture intro && tap "Begin" && sleep 7 && picture scene && tap "Skip scene" && sleep 6 && picture choice && tap "Coat" && sleep 7 && tap "Skip scene" && sleep 10 && picture puzzle || ok=1
    kill $partner 2>/dev/null
  else ok=1; fi
fi
adb logcat -d > screens/log.txt
grep -E "Process: $app" -B1 -A14 screens/log.txt | cut -c1-300 | head -60; grep -E "ReactNativeJS: " screens/log.txt | cut -c1-300 | tail -15
[ -n "$pid" ] && [ "$(adb shell pidof $app)" = "$pid" ] || { echo "The app closed at some point."; ok=1; }
# Small copies in the log, so that they can be looked at without downloading anything.
for f in screens/*.png; do echo "BEGIN $(basename "$f" .png)"; python3 -c "import sys,io,base64; from PIL import Image; i=Image.open(sys.argv[1]).convert('RGB'); i.thumbnail((900,900)); b=io.BytesIO(); i.save(b,'JPEG',quality=55); print(base64.b64encode(b.getvalue()).decode())" "$f"; echo "END"; done
exit $ok
