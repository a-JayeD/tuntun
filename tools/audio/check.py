#!/usr/bin/env python3
"""Listen with numbers: decode every file and look for silence, clipping, harsh balance and bad loop seams."""
import glob, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "apps", "game", "assets", "audio")


def read(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-f", "f32le", "-ac", "1", "-ar", "32000", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, "<f4")


def look(p):
    x = read(p)
    kind = p.split(os.sep)[-2]
    rms, peak = np.sqrt((x ** 2).mean()), np.abs(x).max()
    loud = rms
    spec = np.abs(np.fft.rfft(x)) ** 2
    f = np.fft.rfftfreq(len(x), 1 / 32000)
    centre = (spec * f).sum() / spec.sum()
    bad = []
    if rms < 0.004: bad.append("nearly silent")
    if peak > 1.02: bad.append("clips")
    if kind != "sfx":
        # The same instant, one loop apart, must hold the same sound. Compared below 700 Hz: MP3 keeps the shape of
        # low tones but redraws the grain of high noise each time, which nobody can hear.
        X = np.fft.rfft(x); X[np.fft.rfftfreq(len(x), 1 / 32000) > 700] = 0
        x = np.fft.irfft(X, len(x)); rms = np.sqrt((x ** 2).mean()); k = 32000 // 20
        L = len(x) - int(0.2 * 32000)
        best = min(np.sqrt(((x[1000:1000 + k] - x[1000 + n:1000 + n + k]) ** 2).mean()) for n in range(L - 2400, min(L + 200, len(x) - k - 1000), 1)) / (rms + 1e-9)
        if best > 0.35: bad.append(f"seam {best:.2f}")
    return kind, os.path.basename(p)[:-4], len(x) / 32000, loud, peak, centre, bad


with ThreadPoolExecutor(4) as ex:
    rows = list(ex.map(look, sorted(glob.glob(f"{ROOT}/*/*.mp3"))))
for r in rows:
    if r[6] or "-v" in sys.argv: print(f"{r[0]:9}{r[1]:16}{r[2]:6.2f}s rms {r[3]:.3f} peak {r[4]:.2f} centre {r[5]:6.0f} Hz {', '.join(r[6])}")
print(f"{len(rows)} files, {sum(bool(r[6]) for r in rows)} with problems")
sys.exit(any(r[6] for r in rows))
