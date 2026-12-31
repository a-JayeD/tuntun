"""The score. Original themes; Tuntun's rising two-note call (and its falling answer) runs through all of them."""
import numpy as np
from synth import SR, Tape, bass, bell, block, bp, brush, chord, hz, kick, level, lp, marimba, midi, musicbox, noise, piano, pluck, reed, reverb, strings, sweep, tom, env

SCORES = {
    "theme": dict(bpm=76, beats=4, lead="musicbox", chords="D A Bm G D A G A Bm G D A G A D D", tune="""
A4:1 D5:2 E5:1 | E5:1 C#5:2 A4:1 | B4:1 D5:2 F#5:1 | E5:1.5 D5:.5 B4:2 | A4:1 D5:2 E5:1 | A5:1.5 F#5:.5 E5:2 | D5:1 B4:1 G4:1 B4:1 | A4:4 |
F#5:1 D5:1 B4:1 D5:1 | G5:1.5 F#5:.5 D5:2 | F#5:1 E5:1 D5:1 A4:1 | E5:3 C#5:1 | D5:1 B4:1 G4:2 | E5:1 C#5:1 A4:2 | A4:1 D5:3 | r:4"""),
    "ch1": dict(bpm=204, beats=6, lead="accordion", chords="Dm Dm C Dm Dm F C A Bb F Gm A Dm C Bb A Dm F C Dm Bb C Dm Dm", tune="""
A4:2 D5:1 D5:2 E5:1 | F5:2 E5:1 D5:3 | E5:2 C5:1 G4:2 C5:1 | D5:3 A4:3 | A4:2 D5:1 D5:2 E5:1 | F5:2 G5:1 A5:3 | G5:2 E5:1 C5:2 E5:1 | C#5:3 A4:3 |
D5:2 Bb4:1 F4:2 Bb4:1 | C5:2 A4:1 F4:3 | G4:2 Bb4:1 D5:2 G5:1 | E5:3 A4:3 | F5:2 E5:1 D5:2 A4:1 | G5:2 E5:1 C5:3 | F5:1 E5:1 D5:1 Bb4:3 | A4:3 C#5:3 |
D5:2 A4:1 D5:2 E5:1 | F5:2 C5:1 A4:3 | E5:2 D5:1 C5:2 G4:1 | A4:3 D5:3 | Bb4:2 D5:1 F5:2 D5:1 | E5:2 G5:1 E5:3 | D5:6 | r:6"""),
    "ch2": dict(bpm=100, beats=4, lead="flute", chords="G G F G C G F D Em C G F C D G G", tune="""
D5:1.5 G5:.5 A5:2 | B5:1 A5:1 G5:2 | F5:1 A5:1 C6:1 A5:1 | G5:3 r:1 | E5:1.5 G5:.5 C6:2 | B5:1 G5:1 D5:2 | F5:1 E5:1 D5:1 C5:1 | D5:3 r:1 |
B5:1.5 A5:.5 G5:1 E5:1 | G5:1 E5:1 C5:2 | D5:1 G5:1 B5:1 D6:1 | C6:1 A5:1 F5:2 | E5:1 G5:1 C6:1 B5:1 | A5:2 F#5:2 | G5:3 D5:1 | r:4"""),
    "ch3": dict(bpm=152, beats=3, lead="accordion", chords="F F C7 C7 C7 C7 F F F F7 Bb Bb Bbm F C7 F Dm Dm A A A7 A7 Dm Dm Gm C F Dm Gm C F F", tune="""
C5:1 A4:1 C5:1 | F5:2 E5:1 | G5:2 E5:1 | C5:3 | Bb4:1 C5:1 D5:1 | E5:2 G5:1 | F5:2 C5:1 | A4:3 | C5:1 A4:1 C5:1 | Eb5:2 C5:1 | D5:2 F5:1 | Bb5:3 | Db5:1 F5:1 Bb5:1 | A5:2 F5:1 | G5:1 E5:1 D5:1 | F5:3 |
F5:1 E5:1 D5:1 | A5:2 F5:1 | E5:1 C#5:1 E5:1 | A5:3 | G5:1 E5:1 C#5:1 | Bb4:2 C#5:1 | D5:1 F5:1 A5:1 | D5:3 | Bb4:1 D5:1 G5:1 | E5:2 C5:1 | A4:1 C5:1 F5:1 | D5:3 | G5:1 F5:1 D5:1 | E5:1 D5:1 E5:1 | F5:3 | r:3"""),
    "ch4": dict(bpm=106, beats=4, lead="clarinet", swing=True, chords="Cm Cm Ab7 G7 Cm Cm Fm G7 Ab Eb Fm C Dm7b5 G7 Cm Cm", tune="""
r:1 G4:.67 C5:.33 Eb5:2 | D5:.67 Eb5:.33 D5:1 C5:2 | r:1 C5:.67 Eb5:.33 Gb5:2 | F5:1 D5:1 B4:2 | r:1 G4:.67 C5:.33 Eb5:1 G5:1 | F5:.67 Eb5:.33 D5:1 C5:2 | Ab5:1.67 G5:.33 F5:2 | D5:1 F5:1 B4:2 |
C5:1 Eb5:1 Ab5:2 | G5:1.67 F5:.33 Eb5:2 | Ab4:1 C5:1 F5:2 | E5:3 C5:1 | D5:1 F5:1 Ab5:1 F5:1 | G5:1 F5:1 D5:1 B4:1 | C5:3 r:1 | r:4"""),
    "ch5": dict(bpm=98, beats=3, lead="musicbox", chords="Gm Gm D D D7 D7 Gm Gm Eb Bb Cm G Cm Gm D7 Gm Eb F Bb Gm Cm D7 Gm Gm", tune="""
D5:2 G5:1 | Bb5:2 A5:1 | A5:2 F#5:1 | D5:3 | C5:2 F#5:1 | A5:2 G5:1 | G5:1 Bb5:1 D6:1 | D5:3 | G5:2 Eb5:1 | F5:2 D5:1 | Eb5:1 C5:1 G5:1 | B4:3 |
Eb5:2 G5:1 | D5:2 Bb4:1 | A4:1 C5:1 F#5:1 | G5:3 | Bb5:2 G5:1 | A5:2 F5:1 | D6:1 Bb5:1 F5:1 | D5:3 | Eb5:1 G5:1 C6:1 | A5:1 F#5:1 D5:1 | G5:3 | r:3"""),
    # Chapters 6 and 9: a long way up, or a long way down.
    "orbit": dict(bpm=80, beats=4, lead="musicbox", chords="Em C G D Em C Am B Em C G D Am B Em Em", tune="""
B4:1 E5:3 | G5:2 E5:2 | D5:1 B4:1 G4:2 | A4:3 r:1 | B4:1 E5:3 | G5:1 A5:1 G5:2 | E5:1 C5:1 A4:2 | B4:4 |
E5:1 B5:3 | A5:1 G5:1 E5:2 | D5:2 G5:2 | F#5:3 D5:1 | E5:1 C5:1 A4:1 C5:1 | D#5:2 B4:2 | E5:4 | r:4"""),
    # Chapters 7 and 15: small, busy, and very sure of itself.
    "toy": dict(bpm=138, beats=4, lead="flute", chords="C C F G C Am Dm G C E7 Am F C G C C F F C C D7 D7 G G", tune="""
G4:1 C5:1 G4:1 C5:1 | E5:1 D5:.5 C5:.5 G4:2 | A4:1 C5:1 F5:1 A5:1 | G5:3 r:1 | G5:.5 A5:.5 G5:1 E5:1 C5:1 | E5:1 C5:1 A4:2 | F5:.5 E5:.5 D5:1 A4:1 D5:1 | B4:2 G4:2 |
G4:1 C5:1 G4:1 C5:1 | E5:1 G#5:1 B5:2 | A5:1 E5:1 C5:1 E5:1 | F5:1 A5:1 F5:2 | E5:1 G5:.5 E5:.5 C5:1 E5:1 | D5:1 B4:1 G4:2 | C5:3 r:1 | r:4 |
A5:1 F5:1 C5:1 F5:1 | A5:.5 C6:.5 A5:1 F5:2 | G5:1 E5:1 C5:1 E5:1 | G5:3 r:1 | F#5:1 A5:1 F#5:1 D5:1 | C6:1 A5:1 F#5:2 | G5:1 D5:1 B4:1 D5:1 | G5:2 r:2"""),
    # Chapters 8, 11 and 12: wheels, and somewhere to be.
    "rail": dict(bpm=126, beats=4, lead="accordion", chords="Gm Gm F F Eb Bb Cm D Gm Gm F Bb Eb Cm D Gm Bb F Gm Dm Eb Bb D D", tune="""
D5:1 G5:1.5 F5:.5 G5:1 | Bb5:2 A5:1 G5:1 | A5:1 F5:1 C5:2 | F5:1.5 G5:.5 A5:2 | G5:1 Eb5:1 Bb4:1 Eb5:1 | F5:1 D5:1 Bb4:2 | C5:1 Eb5:1 G5:1 Eb5:1 | D5:3 r:1 |
D5:1 G5:1.5 F5:.5 G5:1 | Bb5:1 C6:1 D6:2 | C6:1 A5:1 F5:1 A5:1 | Bb5:3 F5:1 | G5:1 Bb5:1 G5:1 Eb5:1 | C5:1 Eb5:1 G5:2 | F#5:1 A5:1 D5:2 | G5:3 r:1 |
D6:1.5 C6:.5 Bb5:1 F5:1 | A5:1 C6:1 A5:2 | Bb5:1 A5:1 G5:1 D5:1 | F5:1 E5:1 D5:2 | Eb5:1 G5:1 Bb5:1 G5:1 | F5:1 D5:1 Bb4:2 | A4:1 D5:1 F#5:1 A5:1 | D5:2 r:2"""),
    # Chapters 10 and 13: somebody has lit the oven.
    "hearth": dict(bpm=132, beats=3, lead="clarinet", chords="D D G D Bm Em A A D D G D Em A D D G G D Bm Em E7 A A", tune="""
A4:1 D5:2 | F#5:1 E5:1 D5:1 | B4:1 D5:1 G5:1 | F#5:3 | D5:1 F#5:1 B5:1 | G5:2 E5:1 | C#5:1 E5:1 A5:1 | E5:3 |
A4:1 D5:2 | F#5:1 G5:1 A5:1 | B5:2 G5:1 | A5:1 F#5:1 D5:1 | E5:1 G5:1 F#5:1 | E5:1 C#5:1 A4:1 | D5:3 | r:3 |
B5:2 A5:1 | G5:1 D5:1 G5:1 | F#5:2 A5:1 | D5:3 | E5:1 G5:1 B5:1 | G#5:2 E5:1 | A5:1 C#5:1 E5:1 | A4:3"""),
    # Chapters 14 and 17: older than any of the machines.
    "wild": dict(bpm=168, beats=6, lead="flute", chords="Am Am G Am F C G E Am Am G C F G Am Am", tune="""
E5:2 A5:1 A5:2 B5:1 | C6:2 B5:1 A5:3 | G5:2 B5:1 D6:2 B5:1 | A5:3 E5:3 | F5:2 A5:1 C6:2 A5:1 | G5:2 E5:1 C5:3 | D5:2 G5:1 B5:2 A5:1 | G#5:3 E5:3 |
E5:2 A5:1 A5:2 B5:1 | C6:2 D6:1 E6:3 | D6:2 B5:1 G5:2 B5:1 | C6:3 G5:3 | A5:2 F5:1 C5:2 F5:1 | G5:2 D5:1 B4:3 | A4:2 C5:1 E5:3 | r:6"""),
    # Chapters 16 and 18: everything so far, and what it was for.
    "last": dict(bpm=84, beats=4, lead="clarinet", chords="Dm Bb F C Dm Bb Gm A D A Bm G D G A D", tune="""
A4:1 D5:2 E5:1 | F5:2 D5:2 | C5:1 F5:2 A5:1 | G5:3 E5:1 | A4:1 D5:2 E5:1 | F5:1 G5:1 F5:2 | D5:1 Bb4:1 G4:1 Bb4:1 | A4:2 C#5:2 |
A4:1 D5:2 E5:1 | A5:1.5 F#5:.5 E5:2 | F#5:1 D5:1 B4:1 D5:1 | G5:1.5 F#5:.5 D5:2 | F#5:1 A5:1 D6:2 | B5:1 A5:1 G5:2 | E5:2 C#5:1 A4:1 | D5:4"""),
}
STEMS = ["pad", "lead", "soft", "pulse", "dark", "drums"]


def parse(s):
    beat = 60 / s["bpm"]
    chords = s["chords"].split()
    bars = [b.split() for b in s["tune"].replace("\n", " ").split("|")]
    assert len(bars) == len(chords), (len(bars), len(chords))
    notes, at = [], 0.0
    for i, b in enumerate(bars):
        tot = 0
        for n in b:
            p, d = n.split(":")
            if p != "r":
                notes.append((at + tot * beat, float(d) * beat, p))
            tot += float(d)
        assert abs(tot - s["beats"]) < 0.02, (i + 1, b, tot)
        at += s["beats"] * beat
    return beat, chords, notes, at


def render(name, stem):
    s = SCORES[name]
    beat, chords, notes, total = parse(s)
    bar = beat * s["beats"]
    T = Tape(total)
    rg = np.random.default_rng(sum(map(ord, name + stem)))
    six, three, four = s["beats"] == 6, s["beats"] == 3, s["beats"] == 4
    if stem == "pad":
        for i, c in enumerate(chords):
            root, iv = chord(c)
            for j, v in enumerate(iv[:4]):
                m = root + 12 + v + (12 if v < 4 and j else 0)
                T.add(i * bar - 0.18, strings(hz(m), bar + 0.75, 0.42, 0.65, 900 if name in ("ch4", "ch5", "orbit") else 1300), 0.3, (j - 1) * 0.45)
            T.add(i * bar - 0.05, strings(hz(root), bar + 0.4, 0.2, 0.4, 420), 0.5)
        return level(reverb(T.x, 0.35, 2.4, 3000, True), 0.075)
    if stem == "lead":
        for at, d, p in notes:
            f = hz(p)
            if s["lead"] == "musicbox":
                T.add(at, musicbox(f * 2, 2.2), 0.5, rg.uniform(-0.3, 0.3))
                T.add(at, musicbox(f, 2.4), 0.3)
            else:
                T.add(at, reed(f, d * 0.96, s["lead"]), 0.5, -0.1)
                if s["lead"] == "accordion":
                    T.add(at, reed(f / 2, d * 0.96, "accordion"), 0.16, 0.15)
        return level(reverb(T.x, 0.3, 2.0, 4200, True), 0.08)
    if stem == "soft":
        for at, d, p in notes:
            T.add(at + rg.uniform(0, 0.012), piano(hz(p), max(d * 1.6, 1.2), 0.9), 0.5, 0.12)
        for i, c in enumerate(chords):
            root, iv = chord(c)
            seq = [0, 7, 12, 12 + iv[1], 19, 12 + iv[1]] if six else [0, 7, 12 + iv[1]] if three else [0, 7, 12, 12 + iv[1]]
            step = bar / len(seq)
            for j, v in enumerate(seq):
                T.add(i * bar + j * step + rg.uniform(0, 0.015), piano(hz(root + v), 2.4, 1.0), 0.26 if j else 0.36, -0.25)
        return level(reverb(T.x, 0.42, 2.8, 2600, True), 0.075)
    if stem == "pulse":
        for i, c in enumerate(chords):
            root, iv = chord(c)
            tones = [root + 24 + v for v in iv] + [root + 36]
            if name in ("ch2", "toy"):
                pat = [0, 2, 1, 3, 0, 2, 3, 1]
                for j, k in enumerate(pat):
                    T.add(i * bar + j * bar / 8, marimba(hz(tones[k % len(tones)])), 0.5 if j % 2 == 0 else 0.33, (-1) ** j * 0.4)
                    if j in (0, 3, 6):
                        T.add(i * bar + j * bar / 8, marimba(hz(tones[0] - 12), 1.1), 0.5)
            elif three:
                T.add(i * bar, pluck(hz(root + 12), 0.9, 0.25, 0.993), 0.62)
                for b in (1, 2):
                    for j, v in enumerate(tones[:3]):
                        T.add(i * bar + b * beat + j * 0.007, pluck(hz(v), 0.42, 0.55, 0.985), 0.27, (j - 1) * 0.4)
            elif s.get("swing"):
                walk = [root + 12, root + 12 + iv[1], root + 12 + iv[2], root + 12 + iv[-1] + (2 if len(iv) == 3 else 0)]
                for b, v in enumerate(walk):
                    T.add(i * bar + b * beat, pluck(hz(v), 0.62, 0.2, 0.992), 0.75)
                for b in (1.67, 3.67):
                    for j, v in enumerate(tones[1:4]):
                        T.add(i * bar + b * beat, pluck(hz(v), 0.22, 0.6, 0.97), 0.2, (j - 1) * 0.5)
            else:
                n = 6 if six else 8
                for j in range(n):
                    k = [0, 2, 3, 1, 3, 2, 0, 2][j]
                    T.add(i * bar + j * bar / n, pluck(hz(tones[k % len(tones)]), 1.3, 0.6, 0.996), 0.4 if j % 3 else 0.55, np.sin(j) * 0.5)
        return level(reverb(T.x, 0.2, 1.3, 4200, True), 0.06 if name == "wild" else 0.075)
    if stem == "dark":
        root, _ = chord(chords[0])
        N = T.n
        x = np.arange(N) / SR
        # Every wobble fits a whole number of times into the loop, so there is no seam.
        lfo = lambda k, p=0: np.sin(2 * np.pi * k * x / total + p)
        cyc = lambda f: round(f * total) / total
        for m, g, k in [(root, 0.6, 3), (root + 7, 0.3, 5), (root + 12, 0.3, 4), (root + 13, 0.14, 7), (root + 18, 0.1, 5)]:
            f = cyc(hz(m))
            v = np.sin(2 * np.pi * f * x) + 0.4 * np.sin(4 * np.pi * f * x + 1) + 0.2 * np.sin(6 * np.pi * f * x + 2)
            T.add(0, v * (0.55 + 0.45 * lfo(k, m)), g * 0.4, np.sin(m) * 0.5)
        wind = bp(noise(N), 700, 3) * (0.5 + 0.5 * lfo(4)) * 0.35
        T.add(0, wind, 0.6, -0.4)
        for i in range(0, len(chords), 3):
            m = root + 36 + [0, 1, 6, 7, 3][i % 5]
            T.add(i * bar + rg.uniform(0, bar), bell(hz(m), 3.0), 0.12, rg.uniform(-0.8, 0.8))
            T.add(i * bar, (sweep(hz(m) * 0.5, hz(m) * 0.49, 2.2) * np.linspace(0, 1, int(2.2 * SR)) ** 2) * env(int(2.2 * SR), 0.2, None, 0.08), 0.06, 0.6)
        return level(reverb(T.x, 0.5, 3.2, 2200, True), 0.07)
    # drums
    for i, c in enumerate(chords):
        root, iv = chord(c)
        at = i * bar
        steps = 6 if six else 6 if three else 8
        for j in range(steps):
            a = at + j * bar / steps + (bar / steps * 0.33 if s.get("swing") and j % 2 else 0)
            T.add(a, brush(), 0.55 if j % 2 else 0.9, 0.35)
            if j in ((0, 3) if six or three else (0, 3, 4, 7)):
                T.add(a, bass(hz(root + (0 if j != 7 else 7)), bar / steps * 1.6), 0.6)
        T.add(at, kick(), 0.95)
        T.add(at + bar / 2, tom(96), 0.55, -0.3)
        if i % 4 == 3:
            for j in range(3):
                T.add(at + bar - (3 - j) * bar / steps, tom(140 - 22 * j), 0.5, 0.5 - j * 0.4)
        if name == "ch4":
            for j in range(4):
                T.add(at + j * beat, block(980 if j % 2 else 760), 0.25, 0.6)
    return level(reverb(T.x, 0.14, 0.9, 3000, True), 0.09)
