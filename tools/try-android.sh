#!/usr/bin/env bash
# On a running emulator with Chrome: installs tuntun.apk, opens it, types the number of a pretend partner
# (tools/partner.ts), and plays as far as the first puzzle. See .github/workflows/android.yml.
set -uo pipefail
app=app.tuntun.game n=0 ok=0 partner=""
# A phone of modest size, held sideways: 800 by 360, with as few dots as possible, because the emulator has no graphics chip.
W=800 H=360
mkdir -p screens
note() { echo "[$SECONDS s] $*"; }
front() { timeout 20 adb shell dumpsys activity activities | grep -m1 -E "topResumedActivity|mResumedActivity" | grep -oE "[a-zA-Z0-9_.]+/[a-zA-Z0-9_.]+" | head -1; }
picture() { n=$((n + 1)); timeout 30 adb exec-out screencap -p > "screens/$(printf %02d $n)-$1.png"; note "picture $1, in front: $(front)"; }
finish() {
  [ -n "$partner" ] && { kill $partner 2>/dev/null; cat partner.log; }
  timeout 60 adb logcat -d > screens/log.txt
  grep -E "ANR in|Killing [0-9]+:|has died|lowmemorykiller|Fatal signal|FATAL EXCEPTION|TWA|OriginVerifier|DigitalAssetLinks|asset.?links" -i screens/log.txt | grep -iE "tuntun|chrome|twa|origin|asset" | cut -c1-240 | tail -25
  grep -E "chromium.*(CONSOLE|ERROR)" screens/log.txt | cut -c1-240 | tail -12
  # Small copies in the log, so that they can be looked at without downloading anything.
  for f in screens/*.png; do echo "BEGIN $(basename "$f" .png)"; python3 -c "import sys,io,base64; from PIL import Image; i=Image.open(sys.argv[1]).convert('RGB'); i.thumbnail((900,900)); b=io.BytesIO(); i.save(b,'JPEG',quality=55); print(base64.b64encode(b.getvalue()).decode())" "$f"; echo "END"; done
  exit $ok
}
trap finish EXIT; trap 'note "out of time"; ok=1; exit 1' TERM
# tap name x y [wait]: where the thing sits on a screen of this size, as parts of the width and height (tools/e2e measured them).
tap() { note "tap $1"; timeout 20 adb shell input tap $(python3 -c "print(int($W*$2), int($H*$3))"); sleep "${4:-5}"; }
type() { timeout 20 adb shell input text "$1"; sleep 1; timeout 20 adb shell input keyevent 66; }

npx tsx tools/partner.ts "$PUBLIC_URL" host 800 > partner.log 2>&1 & partner=$!
adb shell wm size 360x800; adb shell wm density 160
adb shell settings put secure immersive_mode_confirmations confirmed
# Chrome's own welcome pages, which a phone in use has long since been through.
adb shell "echo '_ --disable-fre --no-first-run --no-default-browser-check' > /data/local/tmp/chrome-command-line"; adb shell am set-debug-app --persistent com.android.chrome
# The phone lets Chrome use the microphone; Chrome still asks about this site, and the script says yes below.
adb shell pm grant com.android.chrome android.permission.RECORD_AUDIO
adb shell dumpsys package com.android.chrome | grep -m1 versionName
adb install -r tuntun.apk || { ok=1; exit 1; }
sleep 12; adb shell pm get-app-links $app | head -8; adb logcat -c
adb shell monkey -p $app -c android.intent.category.LAUNCHER 1 >/dev/null
sleep 8; picture splash; sleep 32; picture opening
tap "Skip the opening" 0.896 0.094; picture landing
tap "Begin the journey" 0.777 0.332 7; picture name
tap "Your name" 0.5 0.503 3; type TestPhone; sleep 14; picture look
tap "That's me" 0.75 0.844 14; picture map
number=$(grep -oE 'number [0-9]{2}' partner.log | grep -oE '[0-9]{2}'); note "the number is $number"
tap "Have a number" 0.691 0.734 3; type "$number"; sleep 8; picture invited
tap "Knock on the door" 0.5 0.624 3; picture knocking; sleep 18; picture lobby
tap "Allow the microphone" 0.745 0.604 8; picture voice
tap "I'm ready" 0.74 0.858 6; tap "Begin the chapter" 0.74 0.858 14; picture intro
tap "Begin" 0.256 0.82 10; picture scene
tap "Skip scene" 0.803 0.092 9; picture choice
tap "Coat" 0.5 0.608 10; tap "Skip scene" 0.803 0.092 18; picture puzzle
grep -q "stage chime" partner.log || { note "They did not get to the first puzzle."; ok=1; }
