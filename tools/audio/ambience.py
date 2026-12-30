"""Places. Each is a 24-second loop of shaped noise and small events."""
import numpy as np
from synth import SR, Tape, bell, block, bp, chord, env, hp, hz, level, lp, noise, partials, reverb, sweep, t, tom

L = 24.0
N = int(L * SR)
X = np.arange(N) / SR


def lfo(k, p=0.0):
    return 0.5 + 0.5 * np.sin(2 * np.pi * k * X / L + p)


def bed(T, fc, q, gain, k=0, p=0.0, pan=0.0, low=False):
    x = lp(noise(N), fc) if low else bp(noise(N), fc, q)
    x /= np.sqrt((x ** 2).mean())
    T.add(0, x * (lfo(k, p) if k else 1), gain, pan)


def gull(f=1500):
    a = sweep(f, f * 1.5, 0.12) * env(int(0.12 * SR), 0.02, None, 0.02)
    b = sweep(f * 1.5, f * 0.8, 0.4) * env(int(0.4 * SR), 0.01, None, 0.2)
    x = np.concatenate([a, b])
    return np.tanh(x * 2.2) * 0.5


def cricket(f=4200):
    return np.concatenate([np.concatenate([np.sin(2 * np.pi * f * t(0.03)) * env(int(0.03 * SR), 0.005, None, 0.01), np.zeros(int(0.02 * SR))]) for _ in range(4)])


def drip(f=1200):
    return sweep(f, f * 1.7, 0.07, 0.5) * env(int(0.07 * SR), 0.002, 0.025, 0.02)


def bird(rg):
    f = rg.uniform(1900, 3400)
    return np.concatenate([_chirp(f * a, f * b, rg.uniform(0.05, 0.13)) for a, b in [(1, 1.2), (1.15, 0.9), (1, 1.3)][: rg.integers(1, 4)]])


def _chirp(a, b, d):
    x = sweep(a, b, d)
    return np.concatenate([x * env(len(x), 0.008, None, 0.03), np.zeros(int(0.03 * SR))])


def make(name):
    T = Tape(L)
    rg = np.random.default_rng(sum(map(ord, name)))
    some = lambda n: np.sort(rg.uniform(0, L, n))
    if name in ("storm", "sea", "shore"):
        g = {"storm": 1.0, "sea": 0.7, "shore": 0.75}[name]
        bed(T, 260, 1, 0.55 * g, low=True)
        bed(T, 520, 1.0, 0.5 * g, 3, 0, -0.3)
        bed(T, 1500, 0.8, 0.34 * g, 3, 0.9, 0.3)
        bed(T, 3600, 0.8, 0.2 * g, 4, 2.0)
        if name == "storm":
            bed(T, 2600, 0.6, 0.4)
            bed(T, 430, 6, 0.4, 5, 1.0, 0.5)
        else:
            for a in some(5):
                T.add(a, gull(rg.uniform(1100, 1700)), 0.1, rg.uniform(-0.9, 0.9))
    elif name == "tower":
        bed(T, 180, 1, 0.5, low=True)
        bed(T, 380, 7, 0.4, 5)
        bed(T, 2400, 0.7, 0.14)
        for a in some(5):
            T.add(a, partials(rg.uniform(170, 260), 0.5, [(1, 1, 0.12), (2.3, 0.6, 0.08)], 0.05), 0.14, rg.uniform(-0.7, 0.7))
        for a in some(9):
            T.add(a, drip(rg.uniform(900, 1500)), 0.1, rg.uniform(-0.8, 0.8))
    elif name == "engine":
        bed(T, 140, 1, 0.6, low=True)
        for i in range(int(L * 2)):
            T.add(i / 2, tom(58, 0.3), 0.35, -0.2)
            T.add(i / 2 + 0.25, lp(noise(int(0.14 * SR)), 1800) * env(int(0.14 * SR), 0.02, 0.05, 0.03), 0.3, 0.3)
        bed(T, 4200, 1, 0.1, 6)
    elif name == "jungle":
        bed(T, 900, 0.7, 0.18, 2)
        bed(T, 5200, 3, 0.1)
        for a in some(26):
            T.add(a, bird(rg), 0.13, rg.uniform(-0.95, 0.95))
        for a in some(18):
            T.add(a, cricket(rg.uniform(3600, 4700)), 0.045, rg.uniform(-0.9, 0.9))
    elif name == "night":
        bed(T, 300, 1, 0.22, 2, low=True)
        for i in range(30):
            T.add(i * 0.8, cricket(4300), 0.06, -0.5)
            T.add(i * 0.8 + 0.37, cricket(3900), 0.045, 0.6)
        for i in range(140):
            T.add(rg.uniform(0, L), hp(noise(int(0.012 * SR)), 1500) * env(int(0.012 * SR), 0.001, 0.004, 0.004), rg.uniform(0.02, 0.12), rg.uniform(-0.3, 0.3))
    elif name == "cave":
        bed(T, 120, 1, 0.4, 2, low=True)
        bed(T, 300, 8, 0.14, 3)
        for a in some(22):
            T.add(a, drip(rg.uniform(700, 1900)), rg.uniform(0.1, 0.3), rg.uniform(-0.95, 0.95))
    elif name == "town":
        bed(T, 420, 0.8, 0.22, 2, low=True)
        bed(T, 620, 2.4, 0.2, 7, 0, -0.4)
        bed(T, 900, 3, 0.12, 9, 1.3, 0.4)
        for a in some(3):
            T.add(a, gull(rg.uniform(1100, 1600)), 0.05, rg.uniform(-0.9, 0.9))
        for a in some(10):
            T.add(a, block(rg.uniform(300, 700)), 0.07, rg.uniform(-0.8, 0.8))
    elif name == "kitchen":
        bed(T, 5200, 0.8, 0.12, 3)
        bed(T, 260, 1, 0.24, low=True)
        bed(T, 640, 2.2, 0.14, 8, 0, 0.5)
        for a in some(14):
            T.add(a, partials(rg.uniform(1800, 3600), 0.25, [(1, 1, 0.06), (2.7, 0.5, 0.03)]), 0.04, rg.uniform(-0.8, 0.8))
        for a in some(50):
            T.add(a, drip(rg.uniform(300, 520)), 0.05, 0.3)
    elif name == "clock":
        bed(T, 160, 1, 0.26, 2, low=True)
        for i in range(24):
            T.add(i, block(700 if i % 2 else 900), 0.2, -0.2)
            T.add(i + 0.02, tom(120, 0.12), 0.08, 0.2)
        bed(T, 520, 6, 0.08, 3)
    elif name == "square":
        bed(T, 300, 1, 0.22, 2, low=True)
        bed(T, 520, 5, 0.16, 3, 0, 0.4)
        for a in some(7):
            T.add(a, cricket(4100), 0.03, rg.uniform(-0.9, 0.9))
        for i in range(24):
            T.add(i, block(560), 0.05, 0.5)
    elif name == "hotel":
        bed(T, 150, 1, 0.3, 2, low=True)
        bed(T, 460, 9, 0.12, 3, 0, -0.5)
        for a in some(6):
            T.add(a, partials(rg.uniform(110, 170), 0.8, [(1, 1, 0.2), (1.5, 0.5, 0.12), (2.7, 0.3, 0.07)], 0.12), 0.1, rg.uniform(-0.8, 0.8))
        for a in some(5):
            T.add(a, bell(hz(rg.choice(["G5", "Bb5", "D6"])), 2.4), 0.02, rg.uniform(-0.9, 0.9))
    return level(reverb(T.x, 0.3 if name in ("cave", "tower", "hotel", "clock") else 0.12, 2.6 if name == "cave" else 1.4, 3400, True), 0.06)


PLACES = ["storm", "sea", "shore", "tower", "engine", "jungle", "night", "cave", "town", "kitchen", "clock", "square", "hotel"]
