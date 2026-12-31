#!/usr/bin/env bash
# Small copies of our typefaces for the first page: only the letters it uses. Run again after changing its words.
# Needs Python with fonttools and brotli (pip install fonttools brotli).
set -euo pipefail
cd "$(dirname "$0")/.."
out=apps/game/public/welcome fonts=node_modules/@expo-google-fonts
cut_() { python3 -m fontTools.subset "$1" --text-file=apps/game/public/welcome.html --unicodes="$2" --flavor=woff2 --layout-features='*' --output-file="$out/$3.woff2"; }
latin="U+0020-007E,U+2018-201D,U+2026"
cut_ $fonts/young-serif/400Regular/YoungSerif_400Regular.ttf "$latin" serif
cut_ $fonts/alegreya-sans/400Regular/AlegreyaSans_400Regular.ttf "$latin" sans
cut_ $fonts/alegreya-sans/700Bold/AlegreyaSans_700Bold.ttf "$latin" sans-bold
cut_ apps/game/assets/fonts/HindSiliguri-Bangla-400Regular.ttf "U+0964,U+200C-200D" bangla
cut_ apps/game/assets/fonts/HindSiliguri-Bangla-700Bold.ttf "U+0964,U+200C-200D" bangla-bold
