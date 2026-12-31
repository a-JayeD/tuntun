#!/usr/bin/env bash
# Cuts the Bangla letters out of Hind Siliguri for the web. Needs Python with fonttools (pip install fonttools).
set -euo pipefail
cd "$(dirname "$0")/.."
for w in 400Regular 700Bold; do
  python3 -m fontTools.subset node_modules/@expo-google-fonts/hind-siliguri/$w/HindSiliguri_$w.ttf --unicodes="U+0964-0965,U+0980-09FF,U+200C-200D,U+20B9,U+25CC" --layout-features='*' --output-file=apps/game/assets/fonts/HindSiliguri-Bangla-$w.ttf
done
