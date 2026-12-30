#!/usr/bin/env python3
"""Render every sound in the game: python3 tools/audio/build.py [only...]
Needs numpy and ffmpeg. Writes apps/game/assets/audio, the require() map the app loads from, and the audio half of the asset manifest."""
import hashlib, json, os, subprocess, sys, wave
from concurrent.futures import ProcessPoolExecutor

os.environ.setdefault("OMP_NUM_THREADS", "1")
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import ambience, music, sfx, synth
from synth import SR

APP = os.path.join(HERE, "..", "..", "apps", "game")
OUT = os.path.join(APP, "assets", "audio")
ROLL = 0.1  # seconds of the loop repeated before and after it, so encoder padding never lands on the seam


def encode(x, path, kbps):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    raw = (np.clip(x, -1, 1).T * 32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", str(x.shape[0]), "-i", "-", "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", f"{kbps}k", path], input=raw, check=True)


def job(j):
    kind, name, stem = j
    synth.rng = np.random.default_rng(int(hashlib.sha256("/".join(j).encode()).hexdigest()[:8], 16))
    if kind == "sfx":
        x = sfx.S[name]()
        p = np.abs(x).max()
        x = x / p * 0.9 if p > 0 else x
        # Short sounds are matched by their loudest moment, not their average.
        w = int(0.05 * SR)
        loud = np.sqrt(np.convolve(x ** 2, np.ones(w) / w, "same").max())
        x = np.clip(x * min(1.0, sfx.LOUD.get(name, 0.2) / loud), -0.95, 0.95)
        encode(np.stack([x]), f"{OUT}/sfx/{name}.mp3", 56)
        return j, len(x) / SR
    x = music.render(name, stem) if kind == "music" else ambience.make(name)
    n, r = x.shape[1], int(ROLL * SR)
    assert np.isfinite(x).all()
    encode(np.concatenate([x[:, -r:], x, x[:, :r]], axis=1), f"{OUT}/{kind}/{name}{'-' + stem if stem else ''}.mp3", 64 if kind == "music" else 56)
    return j, n / SR


if __name__ == "__main__":
    jobs = [("music", n, s) for n in music.SCORES for s in music.STEMS] + [("ambience", p, "") for p in ambience.PLACES] + [("sfx", n, "") for n in sfx.S]
    only = sys.argv[1:]
    run = [j for j in jobs if not only or any(o in "/".join(j) for o in only)]
    with ProcessPoolExecutor(os.cpu_count()) as ex:
        done = dict(ex.map(job, run))
    lengths = {f"music/{n}": round(music.parse(s)[3], 6) for n, s in music.SCORES.items()}
    line = lambda k, n: f'  {json.dumps(n)}: require("../../assets/audio/{k}/{n}.mp3"),'
    with open(os.path.join(APP, "src", "audio", "files.ts"), "w") as f:
        f.write("// Written by tools/audio/build.py. Do not edit.\n/* eslint-disable @typescript-eslint/no-require-imports */\n")
        f.write(f"/** Seconds of the loop repeated before and after it. */\nexport const ROLL = {ROLL};\n")
        f.write("export const STEMS = " + json.dumps(music.STEMS) + " as const;\nexport type Stem = (typeof STEMS)[number];\n")
        f.write("export const MUSIC: Record<string, { seconds: number; stems: Record<Stem, number> }> = {\n")
        for n in music.SCORES:
            f.write(f'  {n}: {{ seconds: {lengths[f"music/{n}"]}, stems: {{ ' + ", ".join(f'{s}: require("../../assets/audio/music/{n}-{s}.mp3")' for s in music.STEMS) + " } },\n")
        f.write("};\nexport const AMBIENCE: Record<string, number> = {\n" + "\n".join(line("ambience", p) for p in ambience.PLACES) + f"\n}};\nexport const AMBIENCE_SECONDS = {ambience.L};\n")
        f.write("export const SFX: Record<string, number> = {\n" + "\n".join(line("sfx", n) for n in sfx.S) + "\n};\n")
    total = sum(os.path.getsize(os.path.join(d, x)) for d, _, fs in os.walk(OUT) for x in fs)
    print(f"{len(run)} sounds rendered; {total / 1e6:.1f} MB in all")
