#!/usr/bin/env bash
# On a running emulator: install the app, open it, and tap through the first screens as a person would. The app has to
# stay open. With SIGN_IN=true it goes on: a pretend partner (tools/partner.ts) sends an invitation, the phone types the
# number, and the two of them play as far as the first puzzle. That leaves two guests on the server.
set -uo pipefail
app=app.tuntun.game n=0 ok=0 blind=0 pid="" partner=""
# A phone of modest size, held sideways: 800 by 360, with as few dots as possible, because the emulator has no graphics chip.
W=800 H=360
mkdir -p screens
note() { echo "[$SECONDS s] $*"; }
picture() { [ "$(timeout 20 adb shell pidof $app)" = "$pid" ] || note "it is not running any more"; n=$((n + 1)); timeout 30 adb exec-out screencap -p > "screens/$(printf %02d $n)-$1.png"; note "picture $1"; }
finish() {
  [ -n "$partner" ] && { kill $partner 2>/dev/null; cat partner.log; }
  [ -n "$pid" ] && [ "$(timeout 20 adb shell pidof $app)" = "$pid" ] || { note "The app closed at some point."; ok=1; }
  timeout 60 adb logcat -d > screens/log.txt
  # Why Android ended it, if it did: a crash, no answer for too long, or no memory left.
  grep -E "ANR in|Killing [0-9]+:|am_kill|am_anr|lowmemorykiller|Fatal signal|has died|Reason: |F DEBUG|CPU usage from|Force finishing" screens/log.txt | cut -c1-260 | tail -40
  timeout 20 adb shell "free -m | head -3; dumpsys meminfo $app | grep -E 'TOTAL|Native Heap|GL mtrack|EGL' | head -6"
  grep -E "Process: $app" -B1 -A14 screens/log.txt | cut -c1-300 | head -60; grep -E "ReactNativeJS: " screens/log.txt | cut -c1-300 | tail -15
  # Small copies in the log, so that they can be looked at without downloading anything.
  for f in screens/*.png; do echo "BEGIN $(basename "$f" .png)"; python3 -c "import sys,io,base64; from PIL import Image; i=Image.open(sys.argv[1]).convert('RGB'); i.thumbnail((900,900)); b=io.BytesIO(); i.save(b,'JPEG',quality=55); print(base64.b64encode(b.getvalue()).decode())" "$f"; echo "END"; done
  exit $ok
}
trap finish EXIT; trap 'note "out of time"; ok=1; exit 1' TERM

# tap "what a screen reader calls it" x y. A busy emulator cannot always say what is on its screen; then tap where the
# thing sits on a phone of this size, given as parts of the width and height.
tap() {
  local at=""
  if [ $blind = 0 ]; then for _ in 1 2; do
    rm -f screens/ui.xml; timeout 20 adb shell "rm -f /sdcard/ui.xml; uiautomator dump /sdcard/ui.xml" >/dev/null 2>&1; timeout 10 adb pull -q /sdcard/ui.xml screens/ui.xml >/dev/null 2>&1
    [ -s screens/ui.xml ] || continue
    at=$(python3 - "$1" <<'P'
import re, sys, xml.etree.ElementTree as X
want = sys.argv[1].lower()
# A box and its caption have the same name: prefer the box.
for e in sorted(X.parse("screens/ui.xml").iter("node"), key=lambda e: "EditText" not in e.get("class", "")):
    if want in (e.get("content-desc", "") + "|" + e.get("text", "") + "|" + e.get("hint", "")).lower():
        a, b, c, d = map(int, re.findall(r"\d+", e.get("bounds")))
        if c > a and d > b: print((a + c) // 2, (b + d) // 2); break
P
    ); [ -n "$at" ] && break; sleep 3
  done; [ -s screens/ui.xml ] || { blind=1; note "tapping by position from here on"; }; fi
  if [ -n "$at" ]; then note "tap $1 at $at"; else at=$(python3 -c "print(int($W*$2), int($H*$3))"); note "tap where $1 should be, $at"; fi
  timeout 20 adb shell input tap $at; sleep "${4:-4}"
}
type() { timeout 20 adb shell input text "$1"; sleep 1; timeout 20 adb shell input keyevent 66; sleep 2; }

if [ "${SIGN_IN:-false}" = true ]; then npx tsx tools/partner.ts "$PUBLIC_URL" host 800 > partner.log 2>&1 & partner=$!; fi
adb shell wm size 360x800; adb shell wm density 160
# Android explains full screen once, on top of the app, and that would swallow the first taps.
adb shell settings put secure immersive_mode_confirmations confirmed
adb install -r emulator.apk || { ok=1; exit 1; }
sleep 15; adb logcat -c
adb shell monkey -p $app -c android.intent.category.LAUNCHER 1 >/dev/null
sleep 25; pid=$(adb shell pidof $app); note "running as $pid"; adb shell dumpsys window displays | grep -m1 -oE "cur=[0-9]+x[0-9]+"; picture opening
tap "Skip the opening" 0.896 0.094; picture landing
tap "Begin the journey" 0.777 0.332; picture name
if [ "${SIGN_IN:-false}" = true ]; then
  tap "Your name" 0.5 0.503 2; picture typing; type TestPhone; sleep 9; picture look
  tap "That's me" 0.75 0.844 12; picture map
  number=$(grep -oE 'number [0-9]{2}' partner.log | grep -oE '[0-9]{2}'); note "the number is $number"
  tap "Have a number" 0.691 0.734 2; type "$number"; sleep 5; picture invited
  tap "Knock on the door" 0.5 0.624 2; picture knocking; sleep 14; picture lobby
  tap "I'm ready" 0.74 0.858 5; tap "Begin the chapter" 0.74 0.858 12; picture intro
  tap "Begin" 0.256 0.82 8; picture scene
  tap "Skip scene" 0.803 0.092 7; picture choice
  tap "Coat" 0.5 0.608 8; tap "Skip scene" 0.803 0.092 14; picture puzzle
  grep -q "stage chime" partner.log || { note "They did not get to the first puzzle."; ok=1; }
fi
