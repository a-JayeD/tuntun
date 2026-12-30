"""Instruments and effects made from arithmetic. No samples, no recordings, no third-party sounds."""
import re
import numpy as np

SR = 32000
rng = np.random.default_rng(817)
NAMES = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def hz(n):
    if not isinstance(n, str):
        return 440.0 * 2 ** ((n - 69) / 12)
    m = re.fullmatch(r"([A-G])([#b]?)(-?\d)", n)
    return 440.0 * 2 ** ((midi(m) - 69) / 12)


def midi(m):
    if isinstance(m, str):
        m = re.fullmatch(r"([A-G])([#b]?)(-?\d)", m)
    return NAMES[m[1]] + {"#": 1, "b": -1, "": 0}[m[2]] + 12 * (int(m[3]) + 1)


CH = {"": [0, 4, 7], "m": [0, 3, 7], "7": [0, 4, 7, 10], "m7": [0, 3, 7, 10], "m7b5": [0, 3, 6, 10], "sus": [0, 5, 7], "maj7": [0, 4, 7, 11]}


def chord(name):
    m = re.fullmatch(r"([A-G][#b]?)(.*)", name)
    root = midi(m[1] + "2")
    return root, CH[m[2]]


def t(sec):
    return np.arange(int(sec * SR)) / SR


def env(n, a=0.005, d=None, r=0.05, curve=4.0):
    """Attack, optional exponential decay over the whole length, short release."""
    x = np.ones(n)
    k = max(1, int(a * SR))
    x[:k] = np.linspace(0, 1, k)[:n]
    if d:
        x *= np.exp(-np.arange(n) / (d * SR))
    k = min(n, max(1, int(r * SR)))
    x[-k:] *= np.linspace(1, 0, k) ** 1.5
    return x


def noise(n):
    return rng.standard_normal(n)


def shape(x, f):
    """Filter in the frequency domain with any gain curve f(hz). Circular, so loops stay loops."""
    X = np.fft.rfft(x, axis=-1)
    return np.fft.irfft(X * f(np.fft.rfftfreq(x.shape[-1], 1 / SR) + 1e-6), x.shape[-1], axis=-1)


def lp(x, fc, n=2):
    return shape(x, lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * n)))


def hp(x, fc, n=2):
    return shape(x, lambda f: 1 / np.sqrt(1 + (fc / f) ** (2 * n)))


def bp(x, fc, q=4):
    return shape(x, lambda f: 1 / np.sqrt(1 + (q * (f / fc - fc / f)) ** 2))


def sweep(f0, f1, sec, curve=1.0):
    k = np.linspace(0, 1, int(sec * SR)) ** curve
    return np.sin(2 * np.pi * np.cumsum(f0 * (f1 / f0) ** k) / SR)


def partials(f, sec, ps, a=0.003, r=0.05):
    """ps: (ratio, gain, decay seconds)"""
    x = t(sec)
    out = sum(g * np.sin(2 * np.pi * f * q * x) * np.exp(-x / d) for q, g, d in ps if f * q < SR * 0.45)
    return out * env(len(x), a, None, r)


def pluck(f, sec, bright=0.5, damp=0.996):
    n, p = int(sec * SR), max(2, int(round(SR / f)))
    buf = lp(noise(p * 4), 900 + 7000 * bright)[:p]
    buf -= buf.mean()
    out = np.empty(n + p)
    for i in range(0, n, p):
        out[i:i + p] = buf
        buf = damp * 0.5 * (buf + np.roll(buf, 1))
    return out[:n] * env(n, 0.001, None, 0.04) * 2.2


def bell(f, sec=2.4):
    return partials(f, sec, [(1, 1, 0.9), (2.76, 0.45, 0.5), (5.4, 0.22, 0.25), (8.93, 0.1, 0.12), (0.5, 0.2, 1.1)])


def musicbox(f, sec=1.8):
    x = partials(f, sec, [(1, 1, 0.55), (2, 0.3, 0.3), (3.93, 0.32, 0.16), (6.6, 0.1, 0.07)])
    k = int(0.006 * SR)
    x[:k] += hp(noise(k * 4), 2500)[:k] * 0.12 * np.linspace(1, 0, k)
    return x


def marimba(f, sec=0.9):
    return partials(f, sec, [(1, 1, 0.24), (3.95, 0.35, 0.07), (9.2, 0.12, 0.03)])


def piano(f, sec, soft=0.6):
    ps = [(k * np.sqrt(1 + 0.0004 * k * k), (1 / k ** (1.1 + soft)), 1.9 / k ** 0.55 * (330 / max(f, 110)) ** 0.35) for k in range(1, 11)]
    x = partials(f, sec, ps, 0.004 + 0.008 * soft, 0.14)
    return x + 0.35 * partials(f * 1.0012, sec, ps[:4], 0.006, 0.14)


def saws(f, sec, voices=5, spread=0.006, top=14):
    x = t(sec)
    out = np.zeros(len(x))
    for v in np.linspace(-1, 1, voices):
        ff, ph = f * (1 + v * spread), rng.random() * 6.28
        for k in range(1, top + 1):
            if ff * k < SR * 0.42:
                out += np.sin(2 * np.pi * ff * k * x + ph * k) / k ** 1.35
    return out / voices


def strings(f, sec, a=0.5, r=0.6, bright=1400):
    return lp(saws(f, sec), bright, 1) * env(int(sec * SR), a, None, r)


def reed(f, sec, kind="accordion"):
    x = t(sec)
    vib = 1 + 0.0035 * np.sin(2 * np.pi * 5.2 * x) * np.clip(x * 3 - 0.5, 0, 1)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    if kind == "clarinet":
        out = sum(np.sin(ph * k) / k ** 1.5 for k in (1, 3, 5, 7, 9) if f * k < SR * 0.42) + 0.12 * np.sin(ph * 2)
        return out * env(len(x), 0.045, None, 0.07) * (0.85 + 0.15 * np.clip(x * 4, 0, 1))
    if kind == "flute":
        out = np.sin(ph) + 0.28 * np.sin(2 * ph) + 0.08 * np.sin(3 * ph)
        breath = bp(noise(len(x)), min(f * 2, 6000), 2) * 0.12
        return (out + breath) * env(len(x), 0.06, None, 0.09)
    out = 0
    for det in (0.9965, 1.0, 1.0045):
        out = out + sum(np.sin(ph * det * k + k) / k ** 1.05 for k in range(1, 10) if f * k < SR * 0.42)
    return lp(out / 3, 3600, 1) * env(len(x), 0.05, None, 0.08)


def bass(f, sec):
    x = t(sec)
    return (np.sin(2 * np.pi * f * x) + 0.5 * np.sin(4 * np.pi * f * x) * np.exp(-x * 5) + 0.25 * np.sin(6 * np.pi * f * x) * np.exp(-x * 9)) * env(len(x), 0.006, 0.55, 0.06)


def kick(sec=0.35, f=48):
    x = t(sec)
    return np.sin(2 * np.pi * (f * x + 26 * (1 - np.exp(-x * 34)) / 34 * 6)) * env(len(x), 0.002, 0.1, 0.04)


def tom(f=90, sec=0.5):
    x = t(sec)
    return (np.sin(2 * np.pi * (f * x + f * 0.5 * (1 - np.exp(-x * 20)) / 20)) + 0.06 * lp(noise(len(x)), 1800) * np.exp(-x * 40)) * env(len(x), 0.002, 0.15, 0.05)


def brush(sec=0.16, fc=5200):
    n = int(sec * SR)
    return hp(noise(n), fc * 0.5) * env(n, 0.006, sec * 0.28, 0.03) * 0.3


def block(f=820):
    return partials(f, 0.12, [(1, 1, 0.022), (2.4, 0.4, 0.012)], 0.001, 0.02)


def reverb_ir(sec=1.8, bright=3800, pre=0.012):
    n = int(sec * SR)
    ir = np.stack([lp(noise(n), bright, 1) for _ in range(2)]) * np.exp(-np.arange(n) / (sec * 0.21 * SR))
    ir = np.concatenate([np.zeros((2, int(pre * SR))), ir], axis=1)
    return ir / np.sqrt((ir ** 2).sum(axis=1, keepdims=True))


def reverb(x, amount=0.25, sec=1.8, bright=3800, loop=False):
    """x: (2, n). With loop=True the tail wraps round to the start."""
    ir = reverb_ir(sec, bright)
    n = x.shape[1] if loop else x.shape[1] + ir.shape[1]
    if ir.shape[1] > n:
        ir = ir[:, :n]
    wet = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)
    dry = x if loop else np.pad(x, ((0, 0), (0, ir.shape[1])))
    return dry * (1 - amount * 0.4) + wet * amount * 1.9


class Tape:
    """A stereo loop. Whatever runs past the end comes back in at the start."""

    def __init__(self, sec):
        self.n = int(round(sec * SR))
        self.x = np.zeros((2, self.n))

    def add(self, at, s, gain=1.0, pan=0.0):
        i = np.arange(len(s))
        i = (i + int(at * SR)) % self.n
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        if len(s) > self.n:
            np.add.at(self.x[0], i, s * gain * l)
            np.add.at(self.x[1], i, s * gain * r)
        else:
            self.x[0, i] += s * gain * l
            self.x[1, i] += s * gain * r
        return self


def level(x, rms=0.12, peak=0.89):
    r = np.sqrt((x ** 2).mean()) + 1e-9
    x = x * rms / r
    p = np.abs(x).max()
    return np.tanh(x / peak * 1.0) * peak if p > peak else x
