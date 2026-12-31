"""Every one-shot sound in the game. Names match the ids the engine sends."""
import numpy as np
from synth import SR, bell, block, bp, env, hp, hz, kick, level, lp, marimba, musicbox, noise, partials, piano, pluck, reed, strings, sweep, t, tom


def N(sec):
    return int(sec * SR)


def mix(*parts):
    """(start seconds, samples, gain)"""
    n = max(int(a * SR) + len(x) for a, x, _ in parts)
    out = np.zeros(n)
    for a, x, g in parts:
        i = int(a * SR)
        out[i:i + len(x)] += x * g
    return out


def nz(sec, fc, q=1.5, a=0.004, d=None, r=0.03):
    n = N(sec)
    return bp(noise(n), fc, q) * env(n, a, d or sec * 0.35, r) * 3


def hit(sec, f, d=0.06, body=1.0):
    return partials(f, sec, [(1, body, d), (2.3, 0.5, d * 0.6), (3.9, 0.3, d * 0.4)], 0.001) + nz(sec, f * 6, 1, 0.001, d * 0.4) * 0.4


def metal(f, sec=0.5, d=0.16):
    return partials(f, sec, [(1, 0.8, d), (1.51, 0.6, d * 0.8), (2.31, 0.6, d * 0.6), (3.77, 0.4, d * 0.4), (5.2, 0.3, d * 0.25)], 0.001)


def chirp(lo, hi, sec=0.17):
    """Tuntun: a whistle with a brass body behind it."""
    x = sweep(lo, hi, sec, 0.7)
    n = len(x)
    trem = 1 + 0.18 * np.sin(2 * np.pi * 34 * np.arange(n) / SR)
    return x * trem * env(n, 0.012, None, 0.05) + 0.22 * partials(lo / 2, sec, [(1, 1, 0.08), (2.76, 0.6, 0.05)])[:n]


def water(sec, f=700, n=26, seed=1):
    rg = np.random.default_rng(seed)
    out = nz(sec, 1400, 0.7, 0.03, sec * 0.4) * 0.5
    for _ in range(n):
        g = rg.uniform(f * 0.6, f * 2.2)
        d = sweep(g, g * rg.uniform(1.2, 1.8), 0.05) * env(N(0.05), 0.004, 0.02, 0.01)
        i = int(rg.uniform(0, sec - 0.06) * SR)
        out[i:i + len(d)] += d * rg.uniform(0.2, 0.7)
    return out


def rattle(sec, make, times, seed=2):
    rg = np.random.default_rng(seed)
    return mix(*[(a, make(rg), rg.uniform(0.5, 1)) for a in sorted(rg.uniform(0, sec, times))])


def tune(notes, step, inst, gain=0.6):
    return mix(*[(i * step, inst(hz(n)), gain) for i, n in enumerate(notes) if n])


S = {
    # interface
    "tap": lambda: mix((0, block(1250), 0.5), (0, nz(0.03, 3800), 0.25)),
    "open": lambda: mix((0, nz(0.22, 1500, 1, 0.08), 0.5), (0.05, musicbox(hz("A5"), 0.6), 0.25)),
    "ping": lambda: tune(["D6", "A6"], 0.07, lambda f: musicbox(f, 0.7)),
    "chat": lambda: tune(["A5", "E6"], 0.06, lambda f: marimba(f, 0.4)),
    "join": lambda: tune(["A4", "D5", "F#5", "A5"], 0.09, lambda f: musicbox(f * 2, 1.2)),
    "leave": lambda: tune(["A5", "F#5", "D5"], 0.12, lambda f: musicbox(f, 1.0), 0.5),
    "hint": lambda: tune(["E6", "B6", "G#6"], 0.08, lambda f: musicbox(f, 0.9), 0.45),
    "no": lambda: tune(["Eb4", "D4"], 0.1, lambda f: marimba(f, 0.35), 0.8),
    "chapter": lambda: mix((0, tune(["A4", "D5", "E5", "F#5", "A5", "D6"], 0.16, lambda f: musicbox(f, 2.2)), 0.7), (0, sum(strings(hz(n), 3.2, 0.7, 1.4) for n in ("D3", "A3", "F#4")), 0.22)),
    "step": lambda: mix((0, nz(0.09, 420, 1, 0.004, 0.02), 0.6), (0.01, tom(92, 0.09), 0.3)),
    "step-run": lambda: mix((0, nz(0.08, 640, 1, 0.002, 0.016), 0.7), (0, tom(110, 0.09), 0.4)),
    "typewriter": lambda: mix((0, block(1900), 0.3), (0, nz(0.02, 5200), 0.3)),
    # Tuntun
    "chirp-lo": lambda: mix((0, chirp(1050, 1180), 0.8)),
    "chirp-hi": lambda: mix((0, chirp(1570, 1780), 0.8)),
    "tuntun": lambda: mix((0, chirp(1050, 1200, 0.13), 0.7), (0.16, chirp(1560, 1800, 0.18), 0.8)),
    "tuntun-sleepy": lambda: mix((0, chirp(980, 860, 0.3), 0.5), (0.34, chirp(860, 620, 0.5), 0.45)),
    "yelp": lambda: mix((0, chirp(1500, 2600, 0.1), 0.8), (0.11, chirp(2500, 1100, 0.22), 0.7)),
    # rewards
    "solve": lambda: mix((0, tune(["D5", "F#5", "A5", "D6"], 0.085, lambda f: musicbox(f, 1.5)), 0.8), (0, tune(["D3", None, "A3"], 0.085, lambda f: piano(f, 1.6), 0.5), 0.6)),
    "discover": lambda: tune(["E5", "G#5", "B5", "E6", "D#6"], 0.11, lambda f: musicbox(f, 1.6), 0.55),
    "keepsake": lambda: tune(["A5", "C#6", "E6", "A6", "E6", "A6"], 0.075, lambda f: musicbox(f, 1.4), 0.5),
    "unlock": lambda: mix((0, metal(620, 0.3, 0.07), 0.5), (0.09, metal(840, 0.3, 0.08), 0.6), (0.16, hit(0.25, 190), 0.8)),
    "beacon": lambda: mix((0, sweep(110, 220, 0.5) * env(N(0.5), 0.1, None, 0.3), 0.5), (0.05, bell(hz("D5"), 1.4), 0.4)),
    "beacon-full": lambda: mix((0, sum(strings(hz(n), 3.6, 0.5, 1.6, 2600) for n in ("D3", "A3", "D4", "F#4", "A4")), 0.35), (0.25, bell(hz("D5"), 3), 0.5), (0.5, bell(hz("A5"), 3), 0.35)),
    # machines and materials
    "ratchet": lambda: mix(*[(i * 0.045, block(1500 + 60 * i), 0.5) for i in range(5)]),
    "sproing": lambda: (sweep(180, 620, 0.55, 0.5) * (1 + 0.8 * np.sin(2 * np.pi * np.cumsum(np.linspace(26, 9, N(0.55))) / SR))) * env(N(0.55), 0.004, 0.22, 0.08) * 0.7,
    "spring": lambda: (sweep(240, 520, 0.4, 0.5) * (1 + 0.7 * np.sin(2 * np.pi * 21 * t(0.4)))) * env(N(0.4), 0.004, 0.16, 0.06) * 0.7,
    "pump": lambda: mix((0, metal(170, 0.35, 0.06), 0.5), (0.03, water(0.4, 420, 14, 3), 0.8), (0.0, nz(0.3, 500, 1, 0.08), 0.5)),
    "splash": lambda: water(0.75, 760, 44, 4) * 1.2,
    "drip": lambda: sweep(850, 1500, 0.09, 0.5) * env(N(0.09), 0.002, 0.03, 0.02),
    "valve": lambda: mix((0, metal(310, 0.4, 0.09), 0.35), (0, sweep(560, 700, 0.32) * nz(0.32, 900, 4, 0.05, 0.2) * 0.8, 0.8), (0.3, hit(0.2, 210), 0.5)),
    "clunk": lambda: mix((0, hit(0.3, 130, 0.07), 0.9), (0.02, metal(260, 0.3, 0.06), 0.4)),
    "click": lambda: mix((0, block(1700), 0.6), (0.035, block(1300), 0.4)),
    "switch": lambda: mix((0, block(900), 0.6), (0.03, metal(700, 0.12, 0.02), 0.4), (0.05, hit(0.12, 240, 0.03), 0.5)),
    "zap": lambda: np.tanh((noise(N(0.35)) * (np.random.default_rng(5).random(N(0.35) // 160 + 1).repeat(160)[:N(0.35)] > 0.45) + np.sign(np.sin(2 * np.pi * 100 * t(0.35)))) * 0.7) * env(N(0.35), 0.002, 0.12, 0.05) * 0.5,
    "gear": lambda: mix(*[(i * 0.09, metal(330 + 40 * (i % 2), 0.16, 0.03), 0.5) for i in range(5)], *[(i * 0.09 + 0.045, block(620), 0.4) for i in range(5)]),
    "glass": lambda: rattle(0.35, lambda r: partials(r.uniform(2100, 5200), 0.5, [(1, 1, 0.11), (1.7, 0.5, 0.06)]), 9, 6),
    "steam": lambda: hp(noise(N(0.9)), 2400) * env(N(0.9), 0.05, 0.35, 0.3) * 0.5,
    "creak": lambda: np.tanh(sum(np.sin(2 * np.pi * np.cumsum(f * (1 + 0.12 * np.sin(2 * np.pi * 2.2 * t(0.7)))) / SR * k) / k for f in (92,) for k in range(1, 16)) * (np.sin(2 * np.pi * 23 * t(0.7)) > -0.4)) * env(N(0.7), 0.12, None, 0.25) * 0.35,
    "door": lambda: mix((0, S["creak"](), 0.8), (0.62, hit(0.35, 105, 0.09), 1)),
    "stone": lambda: mix((0, hit(0.2, 240, 0.03), 0.6), (0, nz(0.2, 1900, 1, 0.002, 0.04), 0.6)),
    "stone-door": lambda: mix((0, lp(noise(N(1.6)), 260) * env(N(1.6), 0.2, None, 0.4) * 3.2, 0.8), (0, nz(1.6, 900, 0.8, 0.2, 1.2, 0.4) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t(1.6))), 0.4), (1.5, kick(0.5, 40), 1)),
    "step-stone": lambda: mix((0, hit(0.14, 300, 0.025), 0.5), (0, nz(0.1, 2400, 1, 0.002, 0.02), 0.5)),
    "clatter": lambda: rattle(0.5, lambda r: metal(r.uniform(420, 1500), 0.25, 0.05), 10, 7),
    "thud": lambda: mix((0, kick(0.4, 44), 1), (0, nz(0.16, 300, 1, 0.002, 0.04), 0.7)),
    "wood": lambda: mix((0, hit(0.2, 330, 0.035), 0.9)),
    "plank": lambda: mix((0, hit(0.3, 210, 0.05), 0.9), (0.09, hit(0.25, 250, 0.04), 0.5)),
    "build": lambda: mix(*[(i * 0.17, hit(0.2, 280 + 30 * i, 0.03), 0.8) for i in range(4)], (0.75, tune(["G4", "D5"], 0.08, lambda f: marimba(f)), 0.5)),
    "chop": lambda: mix((0, hit(0.18, 420, 0.03), 0.8), (0, nz(0.09, 2600, 1, 0.001, 0.02), 0.7)),
    "rustle": lambda: rattle(0.42, lambda r: hp(noise(N(0.07)), 2600) * env(N(0.07), 0.02, None, 0.03), 11, 8) * 0.8,
    "paper": lambda: rattle(0.26, lambda r: bp(noise(N(0.06)), r.uniform(2600, 5200), 1) * env(N(0.06), 0.015, None, 0.03) * 2, 7, 9) * 0.7,
    "fire": lambda: mix((0, nz(1.2, 420, 0.6, 0.3, 0.9, 0.4), 0.6), (0, rattle(1.0, lambda r: hp(noise(N(0.012)), 1800) * env(N(0.012), 0.001, 0.004, 0.004), 34, 10), 0.5)),
    "sizzle": lambda: hp(noise(N(1.0)), 3800) * (0.6 + 0.4 * lp(np.abs(noise(N(1.0))), 40) * 6) * env(N(1.0), 0.03, 0.5, 0.35) * 0.35,
    "shutter": lambda: mix((0, block(2100), 0.7), (0.02, metal(1500, 0.08, 0.015), 0.4), (0.08, block(1500), 0.6), (0.1, hp(noise(N(0.18)), 3000) * env(N(0.18), 0.02, 0.08, 0.05), 0.2)),
    "drawer": lambda: mix((0, nz(0.35, 700, 1, 0.1, 0.3, 0.1), 0.7), (0.32, hit(0.2, 170, 0.05), 0.9)),
    "stamp": lambda: mix((0, hit(0.22, 150, 0.05), 1), (0.0, nz(0.08, 1300, 1, 0.001, 0.02), 0.5)),
    "coin": lambda: mix((0, partials(2350, 0.5, [(1, 1, 0.14), (1.48, 0.6, 0.1)]), 0.5), (0.06, partials(3130, 0.6, [(1, 1, 0.18), (1.5, 0.5, 0.1)]), 0.5)),
    "plate": lambda: mix((0, partials(1320, 0.5, [(1, 1, 0.09), (2.4, 0.6, 0.06), (4.1, 0.4, 0.03)]), 0.6), (0.05, hit(0.12, 420, 0.02), 0.4)),
    "pot-lo": lambda: partials(hz("G4"), 0.9, [(1, 1, 0.24), (2.6, 0.5, 0.12), (4.3, 0.3, 0.06)], 0.001) * 0.8,
    "pot-hi": lambda: partials(hz("D5"), 0.9, [(1, 1, 0.24), (2.6, 0.5, 0.12), (4.3, 0.3, 0.06)], 0.001) * 0.8,
    # bells
    "doorbell": lambda: mix((0, bell(hz("E6"), 1.0), 0.5), (0.12, bell(hz("G6"), 1.1), 0.4), (0.24, bell(hz("E6"), 1.0), 0.25)),
    "desk-bell": lambda: bell(hz("B6"), 1.8) * 0.7,
    "bell": lambda: mix((0, bell(hz("G4"), 3.2), 0.8), (0, bell(hz("G3"), 3.2), 0.5)),
    "clock-stop": lambda: mix(*[(i * (0.3 + 0.07 * i), block(700 if i % 2 else 900), 0.7) for i in range(5)], (2.6, hit(0.8, 74, 0.25), 1.1)),
    # creatures
    "honk": lambda: mix(*[(a, np.tanh(reed(f, d, "clarinet") * 3.2) * env(N(d), 0.01, None, 0.05), g) for a, f, d, g in [(0, 392, 0.2, 0.8), (0.24, 466, 0.32, 1.0)]]),
    "cluck": lambda: mix(*[(a, np.tanh(sweep(f, f * 0.62, d, 0.6) * 2.4) * env(N(d), 0.004, None, 0.03), g) for a, f, d, g in [(0, 820, 0.07, 0.7), (0.13, 860, 0.07, 0.7), (0.25, 840, 0.06, 0.6), (0.36, 980, 0.24, 1.0)]]),
    "purr": lambda: lp(noise(N(1.7)), 260) * (0.5 + 0.5 * np.maximum(0, np.sin(2 * np.pi * 23 * t(1.7)))) * env(N(1.7), 0.25, None, 0.4) * 3,
    "whistle": lambda: sum(reed(f, 1.15, "accordion") * g for f, g in [(466, 0.5), (554, 0.5), (698, 0.4)]) * env(N(1.15), 0.06, None, 0.35) + hp(noise(N(1.15)), 3000) * env(N(1.15), 0.05, 0.6, 0.3) * 0.12,
    "whale": lambda: mix((0, sweep(150, 96, 1.5, 0.8) * env(N(1.5), 0.3, None, 0.5), 0.9), (0.9, sweep(98, 176, 1.2, 1.2) * env(N(1.2), 0.3, None, 0.6), 0.7), (0.2, sweep(302, 190, 1.4, 0.8) * env(N(1.4), 0.4, None, 0.5), 0.2)),
    "goat": lambda: np.tanh(sum(np.sin(2 * np.pi * np.cumsum(330 * (1 + 0.05 * np.sign(np.sin(2 * np.pi * 11 * t(0.75)))) * np.linspace(1.06, 0.9, N(0.75))) / SR * k) / k ** 0.8 for k in range(1, 12)) * 0.6) * (0.65 + 0.35 * np.sin(2 * np.pi * 11 * t(0.75))) * env(N(0.75), 0.05, None, 0.2) * 0.5,
    "crab": lambda: mix(*[(i * 0.055, block(2300 + 250 * (i % 3)), 0.5) for i in range(7)]),
    "munch": lambda: mix(*[(i * 0.19, nz(0.1, 1100, 1, 0.006, 0.03), 0.8) for i in range(3)]),
    # weather, sea, sky
    "wave": lambda: lp(noise(N(2.6)), 900) * env(N(2.6), 0.9, None, 1.4) * 2.4 + hp(noise(N(2.6)), 2200) * env(N(2.6), 1.2, None, 1.2) * 0.25,
    "gust": lambda: bp(noise(N(1.4)), 520, 2) * env(N(1.4), 0.5, None, 0.8) * 3.4,
    "thunder": lambda: mix((0, lp(noise(N(3.2)), 130, 1) * env(N(3.2), 0.02, 0.9, 1.2) * 5, 1), (0, nz(0.35, 900, 0.6, 0.002, 0.09), 0.6), (0.4, lp(noise(N(2.4)), 90) * env(N(2.4), 0.3, 0.8, 1.0) * 5, 0.8)),
    "thunder-far": lambda: lp(noise(N(3.0)), 95, 1) * env(N(3.0), 0.7, 1.2, 1.3) * 5,
    "night": lambda: mix((0, tune(["A4", "E5", "C5", "G4"], 0.32, lambda f: piano(f, 2.4, 1.0)), 0.7), (0.2, sum(strings(hz(n), 2.8, 0.9, 1.4, 900) for n in ("A2", "E3", "C4")), 0.25)),
    # signals
    "radio": lambda: mix((0, bp(noise(N(0.9)), 1800, 1.2) * env(N(0.9), 0.02, None, 0.2) * 1.4, 0.35), (0.15, sweep(600, 1900, 0.5) * env(N(0.5), 0.05, None, 0.1), 0.25), (0.6, np.sin(2 * np.pi * 1000 * t(0.22)) * env(N(0.22), 0.01, None, 0.05), 0.3)),
    "power-down": lambda: mix((0, np.tanh(sum(np.sin(2 * np.pi * np.cumsum(np.geomspace(220, 28, N(1.6))) / SR * k) / k for k in range(1, 8))) * env(N(1.6), 0.02, None, 0.5), 0.6), (1.3, kick(0.4, 40), 0.7)),
    # the hotel
    "echo": lambda: mix(*[(i * 0.22, reed(hz("D5"), 0.5, "flute") * env(N(0.5), 0.12, None, 0.3), 0.5 * 0.55 ** i) for i in range(5)]),
    "lift": lambda: mix((0, lp(np.tanh(np.sin(2 * np.pi * np.cumsum(np.linspace(58, 84, N(1.2))) / SR) * 3), 700) * env(N(1.2), 0.2, None, 0.4), 0.5), (1.15, bell(hz("E6"), 1.1), 0.4)),
    "cart": lambda: mix((0, lp(noise(N(0.9)), 500) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * t(0.9))) * env(N(0.9), 0.1, None, 0.3) * 2, 0.6), *[(0.1 + i * 0.19, partials(1900 + i * 90, 0.2, [(1, 1, 0.05)]), 0.2) for i in range(4)]),
    "shoe": lambda: mix((0, hit(0.14, 260, 0.02), 0.6), (0.13, hit(0.12, 340, 0.016), 0.4)),
    "waltz": lambda: tune(["G4", "D5", "Bb4"], 0.24, lambda f: musicbox(f * 2, 1.2), 0.6),
    "heartbeat": lambda: mix((0, kick(0.3, 42), 1), (0.2, kick(0.32, 36), 0.75)),
    "heart-lo": lambda: mix((0, kick(0.3, 40), 0.9), (0, bell(hz("G3"), 1.4), 0.4)),
    "heart-hi": lambda: mix((0, kick(0.3, 46), 0.7), (0, bell(hz("D4"), 1.4), 0.45)),
    # story cues
    "map": lambda: S["chapter"](),
}
LOUD = {"tap": 0.05, "typewriter": 0.035, "step": 0.05, "step-run": 0.06, "chat": 0.09, "open": 0.05}
