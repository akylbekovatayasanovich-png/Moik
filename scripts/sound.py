#!/usr/bin/env python3
"""
Minecraft Animation: the film's whole soundtrack, made in code: sound effects and an original score.
numpy only. No samples, nothing downloaded, the same result on Windows, macOS and Linux (Python 3.9+).

  python -X utf8 sound.py <project> [--story FILE] [--seed N] [--no-map]
  python -X utf8 sound.py --list                                 every sound effect and music mood
  python -X utf8 sound.py --try FX [--dur S] [--out FILE.wav]    one sound effect alone, to listen to it
  python -X utf8 sound.py --try-mood MOOD [--dur S] [--out FILE.wav]

Reads <project>/story.json ("length", "key", "music", "sounds", "mix"). Writes <project>/assets/audio/:
  mix.wav        the film's sound: 48 kHz, stereo, 16-bit, exactly `length` s, -15 LUFS, true peak <= -1 dBTP
  music.wav, sfx.wav   the two stems, for reference (use mix.wav in the film)
  cues.json      every sound and music change with its time; "sync": true = the picture must hit it on the frame
  sound_map.png  (when Pillow is installed) the waveform with every cue, to cut the picture against
How to write the "music" and "sounds" lists: reference/SOUND.md.
"""
import argparse, difflib, hashlib, json, math, os, sys, time, wave
import numpy as np

try:
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
except Exception:
    pass

SR = 48000
R = np.random.default_rng(7)


def reseed(*keys):
    """Every sound gets its own random stream, so adding a cue never changes the others."""
    global R
    R = np.random.default_rng(int.from_bytes(hashlib.sha256(repr(keys).encode()).digest()[:8], 'little'))


# ------------------------------------------------------------------------------------------------ building blocks
def ns(d): return max(1, int(d * SR))
def T(d): return np.arange(ns(d)) / SR
def db(v): return 10 ** (np.asarray(v, float) / 20) if np.ndim(v) else 10 ** (float(v) / 20)
def mtof(m): return 440. * 2 ** ((m - 69) / 12)
def norm(x, p=1.): return x * p / (np.abs(x).max() + 1e-9)


def fftconv(a, b):
    L = len(a) + len(b) - 1; n = 1 << (L - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(a, n) * np.fft.rfft(b, n), n)[:L]


def band(x, lo, hi, soft=.25):
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-9
    g = 1 / (1 + (lo / f) ** (2 / soft)) / (1 + (f / hi) ** (2 / soft))
    return np.fft.irfft(F * g, len(x))


def noise(d, lo, hi): x = band(R.standard_normal(ns(d)), lo, hi); return x / (np.abs(x).max() + 1e-9)
def wobble(n, hz): x = band(R.standard_normal(n), .01, hz); return x / (np.abs(x).max() + 1e-9)
def env(d, a, tau): t = T(d); return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) / tau)
def sweep(d, f0, f1, tau): t = T(d); f = f1 + (f0 - f1) * np.exp(-t / tau); return np.sin(2 * np.pi * np.cumsum(f) / SR)


def mband(d, f0, f1, width, shape=1.):
    """A band of noise whose centre moves from f0 to f1 (zips, slashes, fly-bys)."""
    t = T(d); f = f0 * (f1 / f0) ** ((t / d) ** shape)
    return noise(d, 1, width) * np.sin(2 * np.pi * np.cumsum(f) / SR)


def fade(x, a, r):
    x = x.copy(); n = len(x); A = min(n, int(a * SR)); Q = min(n, int(r * SR))
    if A: x[:A] *= np.linspace(0, 1, A)[:, None] if x.ndim == 2 else np.linspace(0, 1, A)
    if Q: x[-Q:] *= np.linspace(1, 0, Q)[:, None] if x.ndim == 2 else np.linspace(1, 0, Q)
    return x


def rise(x, a, r): return fade(x, a, r)


def verb(x, size=1.2, wet=.3, lo=150, hi=5000):
    n = ns(size); ir = band(R.standard_normal(n), lo, hi) * np.exp(-np.arange(n) / (size * SR / 5)); ir /= np.sqrt((ir ** 2).sum())
    y = fftconv(x, ir); out = np.zeros(len(y)); out[:len(x)] = x
    return out + wet * y * (np.abs(x).max() / (np.abs(y).max() + 1e-9))


def per_channel(fn, x):
    if x.ndim == 1: return fn(x)
    a, b = fn(x[:, 0]), fn(x[:, 1]); n = min(len(a), len(b)); return np.stack([a[:n], b[:n]], 1)


def lay(*parts):
    """(mono sound, at seconds, dB), ... -> one mono sound."""
    n = max(int(at * SR) + len(x) for x, at, _ in parts); y = np.zeros(n)
    for x, at, v in parts: i = int(at * SR); y[i:i + len(x)] += x * db(v)
    return y


def stereo(x, pan=0., pan_to=None):
    if x.ndim == 2: return x
    p = pan if pan_to is None else np.linspace(pan, pan_to, len(x))
    a = (np.clip(p, -1, 1) + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)], 1) * math.sqrt(2)


def scatter(events, n=None):
    """(mono sound, at s, gain, pan), ... -> one stereo sound."""
    n = n or max(int(at * SR) + len(x) for x, at, g, p in events)
    y = np.zeros((n, 2))
    for x, at, g, p in events:
        i = int(max(0., at) * SR); m = min(len(x), n - i)
        if m > 0: y[i:i + m] += stereo(x[:m] * g, p)
    return y


def repitch(x, k):
    """Play faster (k > 1: higher, shorter) or slower (k < 1: lower, longer)."""
    def one(c): return np.interp(np.arange(0, len(c) - 1, k), np.arange(len(c)), c)
    return per_channel(one, x)


def tone(f, d, bright=2000., tilt=1., vib=0., vib_hz=5.2, formant=None, benv=None, top=9000.):
    """Additive harmonic tone: a band-limited sawtooth with a soft roll-off (bright), optional vowel formants."""
    n = ns(d); t = np.arange(n) / SR
    fa = np.full(n, float(f)) if np.ndim(f) == 0 else np.resize(np.asarray(f, float), n)
    if vib: fa = fa * (1 + vib * np.sin(2 * np.pi * vib_hz * t + R.uniform(0, 6.28)))
    f0 = float(np.median(fa)); K = int(min(64, max(1, min(top, .45 * SR) / max(float(fa.max()), 1.))))
    ph = 2 * np.pi * np.cumsum(fa) / SR + R.uniform(0, 6.28)
    s0 = np.zeros(n); s1 = np.sin(ph); c2 = 2 * np.cos(ph); out = np.zeros(n)
    for k in range(1, K + 1):
        a = (np.exp(-k * f0 / benv) if benv is not None else math.exp(-k * f0 / bright)) / k ** tilt
        if formant: a = a * (sum(g * math.exp(-((k * f0 - F) / W) ** 2) for F, W, g in formant) + .03)
        out += a * s1; s0, s1 = s1, c2 * s1 - s0
    return out


VOW = {'a': ((730, 220, 1.), (1090, 240, .55), (2440, 320, .28)), 'o': ((450, 180, 1.), (800, 200, .45), (2830, 320, .12)),
       'u': ((325, 160, 1.), (700, 180, .22), (2530, 300, .06)), 'e': ((400, 170, 1.), (1900, 260, .4), (2600, 320, .28))}
BRASS = ((520, 300, 1.), (1250, 450, .85), (2500, 600, .35))


# ------------------------------------------------------------------------------------------------ sound effects
FX, ALIAS = {}, {}


def fx(name, level=-12., dur=None, kind='hit', about='', fi=None, fo=None):
    """kind: hit = starts at t; bed = an ambience over `dur` with fades; lead = ENDS at t (a riser into a hit)."""
    def deco(f):
        FX[name] = dict(f=f, db=level, dur=dur, kind=kind, about=about, fi=fi, fo=fo); return f
    return deco


def pebbles(d, n, lo=700, hi=5000):
    x = np.zeros(ns(max(d, .1)))
    for _ in range(int(n)):
        s = norm(noise(.09, lo, hi) * env(.09, .0005, .012)) * R.uniform(.15, .8); i = int(R.beta(1.3, 2.4) * (len(x) - len(s)))
        x[i:i + len(s)] += s
    return norm(x)


def smash(d=1.6, size=1.):
    x = noise(d, 60, 5500) * env(d, .001, .10) * 1.1 + noise(d, 35, 260) * env(d, .002, .32) * 1.3 + sweep(d, 120, 34, .07) * env(d, .001, .30) * 1.1
    x += .5 * pebbles(d, 46); return verb(norm(np.tanh(1.8 * x)), 1.4 * size, .28, 80, 4000)


def boom(d=3.4):
    x = noise(d, 25, 7000) * env(d, .001, .07) + noise(d, 22, 420) * env(d, .004, .75) * 1.7 + sweep(d, 140, 27, .12) * env(d, .002, .8) * 1.5
    x += .35 * np.concatenate([np.zeros(int(.35 * SR)), pebbles(d - .35, 90)])[:len(x)]
    return verb(norm(np.tanh(2.4 * x)), 2.6, .35, 40, 3000)


def roar(d=2.3, base=58.):
    t = T(d); e = np.minimum(1, t / .16) * np.minimum(1, np.maximum(0, d - t) / .8) ** 1.2
    f = base * (1 + .55 * np.sin(np.pi * np.minimum(1, t / d * 1.25)) + .05 * np.cumsum(R.standard_normal(len(t))) / np.sqrt(SR))
    ph = np.cumsum(f) / SR; saw = 2 * (ph % 1) - 1; saw2 = 2 * ((ph * .5) % 1) - 1
    am = .62 + .38 * np.sin(2 * np.pi * np.cumsum(27 + 9 * np.sin(2 * np.pi * 1.7 * t)) / SR)
    src = (saw + .8 * saw2 + .9 * noise(d, 60, 5000)) * am
    x = sum(g * norm(band(src, lo, hi, .35)) for lo, hi, g in ((45, 170, 1.2), (300, 620, 1.0), (850, 1400, .55), (2100, 3300, .18)))
    return verb(norm(np.tanh(2.2 * x)) * e, 2.8, .45, 60, 3000)


def grind(d):
    t = T(d); g = np.abs(band(R.standard_normal(len(t)), 4, 22))
    return norm(noise(d, 40, 900) * (.35 + .65 * g / g.max())) * np.clip(np.sin(np.pi * t / d), 0, 1) ** .6


def rumble(d): return norm(noise(d, 22, 95) + .25 * noise(d, 90, 300))


def ring(d=2.4, base=1318.5, a=.002):
    t = T(d)
    x = sum(g * np.sin(2 * np.pi * base * r * t + p) * np.exp(-t / tau) for r, g, tau, p in
            ((1, 1, .9, 0), (1.5, .6, .7, 1), (2.01, .55, .6, 2), (2.76, .35, .4, .5), (4.07, .25, .25, 1.4), (5.4, .15, .15, .2)))
    return verb(norm(x * np.minimum(1, t / a)), 1.8, .4, 500, 9000)


def wind(d, lo=180, hi=1400): t = T(d); return noise(d, lo, hi) * (.65 + .35 * np.sin(2 * np.pi * .7 * t + 1))


def cart(d):
    x = .33 * noise(d, 180, 2600) * (.7 + .3 * np.sin(2 * np.pi * 13 * T(d))) + .25 * noise(d, 40, 160); t = 0.; gap = .30
    while t < d - .2:
        for o, g in ((0, 1), (.062, .75)):
            c = noise(.12, 500, 4200) * env(.12, .0005, .018) + .6 * np.sin(2 * np.pi * R.uniform(640, 720) * T(.12)) * env(.12, .0005, .03) \
                + .7 * sweep(.12, 150, 70, .02) * env(.12, .001, .03)
            i = int((t + o) * SR); x[i:i + len(c)] += c[:max(0, len(x) - i)] * g * .9
        t += gap; gap = max(.17, gap * .955)
    return norm(x)


def clank():
    d = .6; x = noise(d, 900, 7000) * env(d, .0005, .015) + sum(a * np.sin(2 * np.pi * f * T(d)) * env(d, .0005, tau)
                                                              for f, a, tau in ((410, .7, .12), (987, .5, .16), (1630, .35, .1), (2790, .2, .07)))
    return verb(norm(x), .9, .25)


def shell():
    d = .25
    return norm(noise(d, 2200, 11000) * env(d, .0004, .012) + .5 * np.sin(2 * np.pi * 3100 * T(d)) * env(d, .0004, .02)
                + np.pad(pebbles(.2, 7, 2500, 9000) * .5, (0, ns(d) - ns(.2))))


def chirp(d, f0, f1, vib=0):
    t = T(d); f = f0 + (f1 - f0) * (t / d) ** .7 + vib * np.sin(2 * np.pi * 24 * t); p = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(p) + .35 * np.sin(2 * p) + .15 * np.sin(3 * p)) * np.sin(np.pi * t / d) ** .7


def bird():
    return np.concatenate([np.concatenate([chirp(R.uniform(.04, .09), R.uniform(3200, 4600), R.uniform(2800, 5200)), np.zeros(int(R.uniform(.02, .06) * SR))])
                           for _ in range(int(R.integers(2, 6)))])


def whoosh(d, lo=300, hi=3500): t = T(d); return norm(noise(d, lo, hi) * np.sin(np.pi * (t / d) ** 1.6) ** 2)
def thud(): d = .7; return norm(sweep(d, 130, 42, .05) * env(d, .001, .16) + .7 * noise(d, 40, 700) * env(d, .001, .07))


def step1(heavy=1., lo=300, hi=3200):
    d = .25; x = .9 * heavy * sweep(d, 120, 55, .02) * env(d, .001, .035) + noise(d, lo, hi) * env(d, .002, .03)
    g = pebbles(.12, 4, 1500, 7000); x[:len(g)] += .3 * g * env(.12, .002, .03)
    return norm(x)


def creature(f, d, vowel, rasp=.4, am=0., bright=3500., top=4500.):
    t = T(d); x = tone(f, d, bright, .75, 0., 5., VOW[vowel], top=top)
    if am: x = x * (.6 + .4 * np.sin(2 * np.pi * np.cumsum(am * (1 + .3 * wobble(len(t), 3))) / SR))
    x = norm(x) + rasp * noise(d, 200, 3000) * (.5 + .5 * np.abs(wobble(len(t), 30)))
    return norm(np.tanh(1.8 * x))


def punch_snd():
    d = .5; x = 1.3 * sweep(d, 160, 55, .03) * env(d, .001, .07) + .8 * noise(d, 900, 5000) * env(d, .0005, .012) + .7 * noise(d, 80, 700) * env(d, .001, .04)
    return verb(norm(np.tanh(1.7 * x)), .4, .15)


def crash(vel=1., d=2.5):
    t = T(d); x = noise(d, 3000, 15000) * env(d, .001, .7)
    x += .4 * sum(np.sin(2 * np.pi * R.uniform(3000, 9000) * t + R.uniform(0, 6.3)) for _ in range(24)) / 24 ** .5 * env(d, .001, .5)
    x += .3 * noise(d, 400, 3000) * env(d, .001, .15)
    return norm(x) * vel


def clinks(d, lo, hi, per=(3, 8), gap=(.25, .6)):
    ev = []; t = 0.
    while t < d - .1:
        for _ in range(int(R.integers(per[0], per[1]))):
            L = .2; lt = T(L)
            c = sum(np.sin(2 * np.pi * R.uniform(lo, hi) * lt) * env(L, .0004, R.uniform(.02, .08)) for _ in range(3)) + .4 * noise(L, 2000, 9000) * env(L, .0003, .004)
            ev.append((c, t + R.uniform(0, .18), R.uniform(.3, 1.), R.uniform(-.4, .4)))
        t += R.uniform(*gap)
    return scatter(ev, ns(d + .3))


# --- impacts, digging, blocks
@fx('pickaxe', -9, about='iron pickaxe on stone: click, knock, ring. Give "t" a list of times for a dig: each hit a little deeper')
def _(p):
    i = min(int(p.get('i', 0)), 14); k = 1 - .035 * i; d = .45
    x = noise(d, 1800, 9000) * env(d, .0005, .012) + .9 * noise(d, 250 * k, 1500 * k) * env(d, .001, .05)
    for f, a, tau in ((2350, .22, .09), (3710, .14, .06), (5230, .08, .04)): x += a * np.sin(2 * np.pi * f * k * T(d)) * env(d, .0005, tau)
    x += .7 * sweep(d, 190 * k, 85 * k, .03) * env(d, .001, .06)
    return lay((verb(norm(x), .35 + .09 * min(i, 10), .12 + .03 * min(i, 10)), 0, 0), (pebbles(.35, 9), .03, -12))


@fx('dig', -10, about='a shovel or hand digging into dirt')
def _(p): d = .45; return norm(noise(d, 120, 2500) * env(d, .003, .07) + .5 * pebbles(d, 14, 500, 4000) + .6 * sweep(d, 140, 70, .02) * env(d, .001, .04))


@fx('block_break', -8, about='a block breaking into chips')
def _(p):
    d = .7; x = noise(d, 150, 6000) * env(d, .001, .05) + .6 * pebbles(d, 30) + .7 * sweep(d, 150, 70, .03) * env(d, .001, .06)
    return verb(norm(np.tanh(1.5 * x)), .5, .2)


@fx('block_place', -12, about='a block set down: soft thump and click')
def _(p):
    d = .3; return norm(sweep(d, 170, 95, .02) * env(d, .001, .03) + .5 * noise(d, 1000, 5000) * env(d, .0005, .006) + .3 * noise(d, 150, 900) * env(d, .001, .02))


@fx('hollow', -5, about='a knock that sounds hollow: there is nothing under this floor')
def _(p): d = .8; return verb(norm(noise(d, 70, 900) * env(d, .001, .11) + sweep(d, 160, 62, .05) * env(d, .001, .2)), 2.2, .55, 60, 2500)


@fx('crack', -9, about='one sharp crack (stone, ice, a crystal egg)')
def _(p): return shell()


@fx('cracks', -13, .6, about='cracks racing across a floor, faster and faster (n = how many)')
def _(p):
    d = p['dur']; n = int(p.get('n', 7)); u = np.linspace(0, 1, max(2, n))
    return scatter([(shell() * .8, d * (1 - (1 - uk) ** 1.7), R.uniform(.6, 1.), R.uniform(-.5, .5)) for uk in u], ns(d + .3))


@fx('smash', -5, 1.5, about='rock or timber smashing: crack, low body, debris (size = room)')
def _(p): return smash(p['dur'], float(p.get('size', 1.)))


@fx('pebbles', -16, .8, about='small rocks and debris falling and rolling (n = how many)')
def _(p): return pebbles(p['dur'], int(p.get('n', 22)), float(p.get('lo', 700)), float(p.get('hi', 5000)))


@fx('thud', -3, about='a body landing hard on the ground')
def _(p): return verb(thud(), 1.6, .35, 60, 2500)


@fx('step_heavy', -6, about='a giant or beast footstep: deep thump, ground shake, debris (far: true for distant)')
def _(p):
    d = 1.3; x = 1.4 * sweep(d, 80, 28, .1) * env(d, .002, .35) + noise(d, 30, 260) * env(d, .002, .25) + .5 * noise(d, 300, 2500) * env(d, .001, .03)
    return verb(norm(lay((np.tanh(1.6 * x), 0, 0), (pebbles(1., 25, 600, 4000), .05, -10))), 1.6, .3, 40, 3000)


@fx('footsteps', -14, 2., about='steps on dirt or grass; rate = steps per second (2 walk, 3.5 run)')
def _(p):
    d = p['dur']; rate = float(p.get('rate', 2.1)); ev = []; t = .02; k = 0
    while t < d - .05:
        ev.append((step1(1. + .2 * (k % 2)), t, R.uniform(.75, 1.), (-.12, .12)[k % 2])); t += R.uniform(.94, 1.06) / rate; k += 1
    return scatter(ev, ns(d + .3))


@fx('stampede', -12, 4., 'bed', 'an army or a herd running: dozens of overlapping steps, armour jingle, ground rumble')
def _(p):
    d = p['dur']; ev = [(step1(R.uniform(.6, 1.4), 200, 2400), R.uniform(0, d - .1), R.uniform(.25, 1.), R.uniform(-.9, .9)) for _ in range(int(d * float(p.get('density', 28))))]
    ev += [(norm(noise(.15, 2500, 7000) * env(.15, .001, .03)), R.uniform(0, d - .2), .15, R.uniform(-.9, .9)) for _ in range(int(d * 4))]
    y = scatter(ev, ns(d + .3)); return y + stereo(.5 * rumble(d + .3))[:len(y)]


@fx('hay', -8, .9, about='crashing into hay or bushes: dense rustle and crunch')
def _(p):
    d = p['dur']; x = .8 * pebbles(d, int(150 * d), 1500, 9000) + .6 * noise(d, 400, 4000) * env(d, .002, d * .3)
    k = min(len(x), ns(.4)); x[:k] += (.8 * sweep(.4, 100, 50, .04) * env(.4, .001, .08))[:k]
    return norm(x)


@fx('punch', -6, about='a punch or hard hit on a body')
def _(p): return punch_snd()


@fx('poof', -8, about='a puff of smoke: something vanishes (a mob defeated, a magic exit)')
def _(p):
    d = .6; x = mband(d, 2400, 400, 1500, .6) * env(d, .004, .12) + .8 * noise(d, 200, 3000) * env(d, .003, .07) + .5 * sweep(d, 420, 140, .01) * env(d, .0005, .015)
    return verb(norm(x), .6, .3, 200, 6000)


@fx('pop', -12, about='a small pop (a cork, a bubble, something hatching)')
def _(p):
    d = .12; t = T(d)
    return norm(np.sin(2 * np.pi * np.cumsum(260 * 4. ** np.minimum(1, t / .025)) / SR) * env(d, .0005, .025) + .4 * noise(d, 2000, 8000) * env(d, .0002, .002))


@fx('bite', -14, about='biting and crunching food (n = bites)')
def _(p):
    parts = []
    for k in range(int(p.get('n', 3))):
        parts.append((pebbles(.12, 14, 1500, 8000) * env(.12, .001, .04) + .6 * noise(.12, 500, 3000) * env(.12, .001, .02), k * .17, -1.5 * k))
    return norm(lay(*parts))


# --- explosions, fire, big moments
@fx('boom', 0, 3.4, about='a big explosion: blast, long low rumble, debris raining down (TNT)')
def _(p): return boom(p['dur'])


@fx('small_explosion', -4, about='a smaller blast (one TNT block, a firework)')
def _(p):
    d = 1.6; x = noise(d, 40, 6000) * env(d, .001, .06) + noise(d, 35, 300) * env(d, .003, .35) * 1.4 + sweep(d, 120, 40, .08) * env(d, .002, .35)
    x += .4 * pebbles(d, 30); return verb(norm(np.tanh(2 * x)), 1.4, .3, 60, 4000)


@fx('fuse', -15, 1.2, about='a TNT fuse hissing and spitting sparks')
def _(p):
    d = p['dur']; x = .5 * noise(d, 3500, 12000) + pebbles(d, int(60 * d), 4000, 14000); return norm(rise(x, .05, .03))


@fx('thunder', -6, about='a thunder crack and a long rolling rumble')
def _(p):
    d = 4.5; t = T(d)
    x = noise(d, 300, 8000) * env(d, .002, .09) * 1.2 + noise(d, 25, 260) * (.5 + .5 * np.abs(wobble(len(t), 3))) * env(d, .05, 1.6) * 1.6 + .8 * sweep(d, 80, 30, .3) * env(d, .005, .8)
    return verb(norm(np.tanh(1.5 * x)), 3., .4, 40, 3000)


@fx('title_hit', -4, about='the big low hit on the title card')
def _(p):
    b = boom(1.8)[:ns(1.4)] * np.linspace(1, 0, ns(1.4)) ** 1.5; d = 2.2
    return lay((norm(b), 0, 0), (norm(sweep(d, 60, 32, .4) * env(d, .002, .8)), 0, -4), (noise(.3, 2000, 10000) * env(.3, .0005, .03), 0, -10))


@fx('sub_drop', -4, about='a deep downward boom that you feel more than hear (a giant eye opens, a reveal)')
def _(p): d = 1.6; return verb(norm(sweep(d, 70, 30, .2) * env(d, .003, .5)), 1.5, .2, 30, 800)


@fx('riser', -12, 2., 'lead', 'a rising whoosh and tone that ENDS at t, right on the hit it leads into')
def _(p):
    d = p['dur']; t = T(d); u = t / d
    x = .5 * tone(160 * 10 ** (u ** 1.6), d, 3000., 1.) * u ** 2 + mband(d, 400, 6000, 1400, 1.8) * u ** 2.2 + .6 * noise(d, 3000, 12000) * u ** 3
    return norm(x)


@fx('swell', -14, 1.5, 'lead', 'a reverse cymbal that swells up and ENDS at t (into a cut or a hit)')
def _(p): d = p['dur']; return fade(crash(1., d + .05)[::-1][-ns(d):], d * .3, 0)


# --- metal, weapons, mechanisms
@fx('clank', -8, about='a metal clank (a mine cart, armour, a gate)')
def _(p): return clank()


@fx('lever', -6, about='a lever flipped: click-clack')
def _(p):
    def clk(g):
        d = .07; t = T(d)
        return g * (noise(d, 1500, 9000) * env(d, .0003, .004) + .7 * np.sin(2 * np.pi * 1150 * t) * env(d, .0005, .012)
                    + .4 * np.sin(2 * np.pi * 2600 * t) * env(d, .0005, .006) + .6 * sweep(d, 240, 120, .01) * env(d, .001, .012))
    return verb(lay((clk(.55), 0, 0), (clk(1.), .045, 0)), .4, .15)


@fx('sword_draw', -6, about='a sword pulled from its sheath: metal scrape, then a clear ring (shing)')
def _(p):
    d = .55; t = T(d); e = np.minimum(1, t / .04) * np.exp(-np.maximum(0, t - .32) / .05)
    sc = noise(d, 2500, 9000) * e * (.65 + .35 * np.sin(2 * np.pi * 37 * t)) + .35 * mband(d, 1800, 4200, 500) * e
    return lay((norm(sc), 0, -3), (ring(1.6, 2217, .002), .3, 0))


@fx('sword_slash', -6, about='a fast blade swing through the air; "hit": true adds the impact 0.1 s in (see slash_hit)')
def _(p):
    d = .32; t = T(d)
    sw = mband(d, 5200, 1100, 1100, .8) * np.sin(np.pi * np.minimum(1, t / d)) ** 2 + .4 * noise(d, 3000, 10000) * np.sin(np.pi * t / d) ** 4
    parts = [(norm(sw), 0, -2), (ring(.8, 3520, .001), .02, -18)]
    if p.get('hit'): parts += [(punch_snd(), .1, 0), (noise(.3, 1500, 8000) * env(.3, .0005, .03), .1, -6)]
    return lay(*parts)


@fx('sword_clash', -6, about='two blades striking: bright metal hit with a ringing tail')
def _(p):
    d = 1.4; t = T(d)
    x = noise(d, 2000, 12000) * env(d, .0003, .008) * 1.2 + .4 * noise(d, 300, 2000) * env(d, .0005, .03)
    x += sum(a * np.sin(2 * np.pi * f * t + R.uniform(0, 6)) * env(d, .0003, tau) for f, a, tau in
             ((1480, .6, .35), (2230, .5, .5), (3110, .45, .4), (4370, .35, .3), (5920, .25, .2), (7750, .15, .12)))
    return verb(norm(x), 1.2, .3, 600, 10000)


@fx('arrow', -9, about='a bow or crossbow twang and an arrow zipping past')
def _(p):
    d = .3; t = T(d); tw = tone(140 * (1 + .25 * np.exp(-t / .01)), d, 2500., 1.) * env(d, .001, .07) + .5 * noise(d, 800, 5000) * env(d, .0005, .008)
    z = .55; zt = T(z); zp = mband(z, 3800, 1700, 700, 1.4) * np.sin(np.pi * zt / z) ** 1.5
    return lay((norm(tw), 0, -2), (norm(zp), .06, 0))


@fx('arrow_hit', -8, about='an arrow thunking into wood and quivering')
def _(p):
    d = .7; t = T(d)
    th = sum(a * np.sin(2 * np.pi * f * t) * env(d, .0005, tau) for f, a, tau in ((230, 1, .05), (520, .6, .03), (1100, .3, .015))) + .8 * noise(d, 1000, 6000) * env(d, .0003, .006)
    return verb(norm(th + .35 * np.sin(2 * np.pi * 95 * t) * (.5 + .5 * np.sin(2 * np.pi * 26 * t)) * env(d, .01, .18)), .5, .2)


@fx('minecart', -10, 4., 'bed', 'a mine cart rattling down the rails, clacks speeding up', fi=.12, fo=.05)
def _(p): return cart(p['dur'])


@fx('grind', -10, .8, about='stone grinding on stone (a heavy lid, a secret door, a giant eyelid)')
def _(p): return grind(p['dur'])


@fx('door_slam', -5, about='a wooden door slammed shut: hard knock, low thump, latch rattle')
def _(p):
    d = .9; t = T(d)
    wood = sum(a * np.sin(2 * np.pi * f * t + R.uniform(0, 6)) * env(d, .0005, tau) for f, a, tau in ((182, .8, .09), (415, .6, .06), (690, .4, .045), (1210, .25, .03)))
    x = 1.2 * sweep(d, 120, 58, .04) * env(d, .001, .12) + wood + 1.1 * noise(d, 600, 6000) * env(d, .0003, .012) + .6 * noise(d, 60, 400) * env(d, .001, .08)
    return verb(norm(np.tanh(1.6 * norm(lay((norm(x), 0, 0), (pebbles(.25, 6, 1500, 6000), .035, -15))))), .9, .3, 100, 5000)


@fx('door_creak', -9, 1.3, about='a wooden door creaking open slowly')
def _(p):
    d = p['dur']; t = T(d)
    rate = 48 + 45 * np.sin(np.pi * t / d) ** 2 + 14 * wobble(len(t), 3)
    imp = np.diff(np.floor(np.cumsum(rate) / SR), prepend=0.) * (.55 + .45 * R.random(len(t)))
    tt = T(.04); ir = sum(a * np.sin(2 * np.pi * f * tt) * np.exp(-tt / tau) for f, a, tau in ((640, 1., .012), (1190, .7, .008), (2380, .45, .005), (3500, .2, .003)))
    x = fftconv(imp, ir)[:len(t)] * np.minimum(1, t / .08) * np.minimum(1, (d - t) / .2)
    return verb(norm(x), .7, .25, 200, 6000)


@fx('metal_door', -5, about='a heavy iron door or prison gate slamming: clang, boom, long metal ring')
def _(p):
    d = 2.; t = T(d)
    x = sum(a * np.sin(2 * np.pi * f * t + R.uniform(0, 6)) * env(d, .0005, tau) for f, a, tau in
            ((212, .9, .6), (338, .7, .5), (523, .6, .45), (877, .45, .35), (1271, .35, .25), (1953, .25, .15), (2870, .15, .1)))
    x = x + 1.2 * noise(d, 500, 7000) * env(d, .0003, .015) + 1.3 * sweep(d, 95, 45, .05) * env(d, .001, .15)
    return verb(lay((norm(np.tanh(1.3 * x)), 0, 0), (pebbles(.4, 10, 2000, 8000), .05, -14)), 1.6, .4, 150, 6000)


@fx('chains', -12, 1.5, about='chains rattling and clinking')
def _(p): return clinks(p['dur'], 900, 5500)


@fx('keys', -14, .8, about='a ring of keys jingling')
def _(p): return clinks(p['dur'], 2500, 7500, (5, 10), (.12, .3))


@fx('alarm', -14, 3., 'bed', 'an alarm: two-tone (default) or "style": "siren" (rising and falling)')
def _(p):
    d = p['dur']; t = T(d)
    f = 650 + 350 * (.5 - .5 * np.cos(2 * np.pi * t / 2.2)) if p.get('style') == 'siren' else np.where((t % 1.) < .5, 660., 880.)
    return verb(norm(band(tone(f, d, 2500., 1., top=5000.), 300, 4000)), 1.8, .45, 300, 5000)


# --- crystals, magic, small musical sounds
@fx('crystal', -9, 2.6, about='a crystal ringing out clear (it comes free, it glows)')
def _(p): return ring(p['dur'], float(p.get('hz', 1318.5)))


@fx('crystal_hum', -22, 2., 'bed', 'a soft glassy hum of a glowing crystal', fi=.6, fo=.4)
def _(p): return ring(p['dur'], float(p.get('hz', 1046.5)), .5)


@fx('shatter', -8, about='glass or a crystal pillar shattering: burst and tinkling shards')
def _(p):
    d = 1.; x = 1.2 * noise(d, 2000, 12000) * env(d, .0005, .04) + .7 * sweep(d, 180, 80, .02) * env(d, .001, .05)
    for _ in range(45):
        L = R.uniform(.08, .35); pt = T(L); ping = np.sin(2 * np.pi * R.uniform(2500, 9000) * pt) * env(L, .0005, L / 4)
        i = int(R.beta(1.1, 3.) * (len(x) - len(ping))); x[i:i + len(ping)] += R.uniform(.1, .5) * ping
    return verb(norm(x + .4 * pebbles(d, 30, 3000, 11000)), .8, .25, 1000, 12000)


@fx('sparkle', -14, 1.2, about='magic sparkles: high bell pings (a power-up, something enchanted, a wish)')
def _(p):
    d = p['dur']; x = np.zeros(ns(d + .6))
    for _ in range(int(p.get('n', 14))):
        m = 79 + (0, 2, 4, 7, 9)[int(R.integers(5))] + 12 * int(R.integers(2)); L = .5; tt = T(L)
        ping = (np.sin(2 * np.pi * mtof(m) * tt) + .3 * np.sin(2 * np.pi * mtof(m) * 2.76 * tt)) * env(L, .001, .12)
        i = int(R.beta(1.5, 2.) * d * SR); x[i:i + len(ping)] += R.uniform(.3, 1.) * ping[:len(x) - i]
    return verb(norm(x), 1.6, .5, 1500, 12000)


@fx('magic', -18, 4., 'bed', 'a magic hum: low drone, shimmering highs, a swirling whoosh (a portal, an enchanted place)')
def _(p):
    d = p['dur']; n = ns(d); t = T(d)
    hum = tone(55., d, 400., 1.) * (.7 + .3 * np.sin(2 * np.pi * .5 * t))
    sh = sum(np.sin(2 * np.pi * f * t + 3 * np.sin(2 * np.pi * R.uniform(.1, .4) * t)) for f in R.uniform(1800, 3200, 6)) / 6
    sw = noise(d, 1, 700) * np.sin(2 * np.pi * np.cumsum(900 + 700 * np.sin(2 * np.pi * .35 * t)) / SR)
    return norm(.5 * norm(hum) + .25 * sh * (.5 + .5 * np.sin(2 * np.pi * .3 * t)) + .3 * norm(sw))


@fx('ding', -12, about='a clean bell ding (an idea, a reveal, "got it")')
def _(p):
    d = 1.6; t = T(d); f = mtof(int(p.get('note', 93)))
    return verb(norm(sum(a * np.sin(2 * np.pi * f * r * t) * env(d, .001, tau) for r, a, tau in ((1, 1, .7), (2, .35, .35), (3, .12, .2), (4.2, .08, .12)))), .9, .25, 800, 12000)


@fx('bell', -8, about='a big town or church bell (note = MIDI pitch, default 60)')
def _(p):
    d = 5.; t = T(d); f = mtof(int(p.get('note', 60)))
    x = sum(a * np.sin(2 * np.pi * f * r * t + R.uniform(0, 6)) * env(d, .002, tau) for r, a, tau in
            ((.5, .5, 3.5), (1, 1, 2.2), (1.19, .6, 1.6), (1.5, .45, 1.3), (2, .55, 1.), (2.52, .25, .7), (3., .2, .5), (4.2, .15, .3)))
    return verb(norm(x + .3 * noise(d, 1000, 6000) * env(d, .0005, .01)), 2.5, .35, 200, 7000)


@fx('boing', -12, about='a cartoon boing (a bounce, a silly fall)')
def _(p):
    d = .8; t = T(d); f = 190 * (1 + .45 * np.exp(-t / .3) * np.sin(2 * np.pi * 10 * t)) * (1 + .4 * np.exp(-t / .03))
    return norm(tone(f, d, 1200., 1.2) * env(d, .002, .3))


@fx('horn', -6, 2.6, about='a war horn blowing in the distance: the raid begins')
def _(p):
    d = p['dur']; t = T(d); f = 98 * 2 ** (-2 * np.exp(-t / .12) / 12) * (1 + .004 * np.sin(2 * np.pi * 4.6 * t))
    e = np.minimum(1, t / .18) * np.minimum(1, np.maximum(0, d - t) / .6)
    x = norm((tone(f, d, 2500., .6, formant=BRASS, top=4000.) + .5 * tone(f / 2, d, 600., 1., top=800.)) * e) + .05 * noise(d, 800, 3000) * e
    return verb(norm(np.tanh(1.5 * x)), 3., .55, 150, 4000)


@fx('heartbeat', -10, 3., about='a heartbeat, lub-dub (bpm = speed)')
def _(p):
    d = p['dur']; bpm = float(p.get('bpm', 72)); x = np.zeros(ns(d + .5)); t = .05
    while t < d:
        for o, g in ((0, 1.), (.27, .7)):
            b = norm(sweep(.16, 75, 38, .03) * env(.16, .004, .045) + .3 * noise(.16, 30, 200) * env(.16, .003, .03)) * g
            i = int((t + o) * SR); x[i:i + len(b)] += b[:max(0, len(x) - i)]
        t += 60 / bpm
    return norm(x)


@fx('ear_ring', -16, 2., about='ears ringing after a blast: a thin high tone fading out')
def _(p):
    d = p['dur']; t = T(d); f = float(p.get('hz', 3700))
    x = (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * (f + 11) * t)) * np.minimum(1, t / .08) * np.exp(-t / (d * .45))
    return norm(x + .25 * noise(d, 30, 200) * np.exp(-t / (d * .3)))


@fx('sizzle', -14, 3., 'bed', 'an electric sizzle running along a wire or a redstone line (use pan and pan_to to move it)', fi=.05, fo=.3)
def _(p):
    d = p['dur']; n = ns(d); t = T(d); x = np.zeros(n)
    for _ in range(int(d * 45)):
        c = noise(.015, 3000, 11000) * env(.015, .0002, .003); i = int(R.integers(0, max(1, n - len(c)))); x[i:i + len(c)] += R.uniform(.2, 1.) * c
    buzz = tone(110 * (1 + .25 * t / d), d, 2500., 1.) * (.5 + .5 * np.abs(wobble(n, 60)))
    return norm(.6 * norm(x) + .35 * norm(buzz) + .25 * noise(d, 5000, 12000))


# --- air and movement
@fx('whoosh', -14, .35, about='a fast swing or something flying past (a throw, a jump, a camera whip)')
def _(p): return whoosh(p['dur'], float(p.get('lo', 300)), float(p.get('hi', 3500)))


@fx('wind', -18, 3., 'bed', 'wind; lo/hi set the colour (falling = 250/2600, a soft breeze = 250/1600, a low moan = 80/500)')
def _(p): return wind(p['dur'], float(p.get('lo', 180)), float(p.get('hi', 1400)))


@fx('rumble', -18, 3., 'bed', 'a deep ground rumble (the earth shakes, a cavern, something huge nearby)')
def _(p): return rumble(p['dur'])


@fx('wings', -12, 1.6, about='a flock of birds bursting out of a tree, wings flapping')
def _(p):
    d = p['dur']; ev = []
    for _ in range(int(p.get('n', 7))):
        st = R.uniform(0, .35); L = R.uniform(.7, 1.3); rate = R.uniform(13, 20); pn = R.uniform(-.9, .9); g0 = R.uniform(.5, 1.); t = 0.
        while t < L: ev.append((noise(.06, 300, 2800) * env(.06, .003, .014), st + t, (1 - t / L) * g0, pn)); t += 1 / rate
    ev += [(verb(norm(bird()), .6, .2, 800, 9000), R.uniform(0, .5), .6, R.uniform(-.8, .8)) for _ in range(3)]
    return scatter(ev, ns(d + .8))


# --- places (beds)
@fx('meadow', -18, 6., 'bed', 'a meadow: soft breeze and birds (birds = calls per second)')
def _(p):
    d = p['dur']; n = ns(d)
    ev = [(verb(norm(bird()), .8, .25, 800, 9000), R.uniform(0, max(.1, d - .6)), R.uniform(.5, 1.), R.uniform(-.8, .8)) for _ in range(max(2, int(d * float(p.get('birds', .8)))))]
    return stereo(wind(d, 250, 1600) * db(-8)) + scatter(ev, n)


@fx('cave', -22, 6., 'bed', 'a cave: low rumble, a moaning draft, water dripping in the dark')
def _(p):
    d = p['dur']; n = ns(d); ev = []; t = R.uniform(.1, .6)
    while t < d - .2:
        L = .25; dt = T(L); f0 = R.uniform(700, 1300)
        dr = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 1.2 * np.minimum(1, dt / .015))) / SR) * env(L, .001, .03)
        ev.append((verb(dr, 1.8, .6, 400, 6000), t, R.uniform(.4, 1.), R.uniform(-.8, .8))); t += R.uniform(.5, 1.3)
    return stereo(.6 * (.55 * rumble(d) + .45 * wind(d, 80, 450))) + scatter(ev, n)


@fx('lava', -22, 6., 'bed', 'a lava lake: deep rumble, slow bubbling, popping and hiss')
def _(p):
    d = p['dur']; n = ns(d); x = .6 * rumble(d) + .22 * noise(d, 250, 2200) * (.55 + .45 * wobble(n, 1.5))
    for _ in range(int(d * 3.5)):
        L = R.uniform(.12, .3); bt = T(L)
        b = np.sin(2 * np.pi * np.cumsum(R.uniform(70, 140) * (1 + 1.8 * bt / L)) / SR) * np.minimum(1, bt / .01) * np.exp(-bt / (L / 3))
        i = int(R.integers(0, max(1, n - len(b)))); x[i:i + len(b)] += R.uniform(.25, .6) * b[:n - i]
    return norm(x + .25 * pebbles(d, int(d * 5), 800, 5000)[:n])


@fx('fire', -20, 4., 'bed', 'a fire: low roar and crackling')
def _(p):
    d = p['dur']; n = ns(d); x = .7 * noise(d, 60, 700) * (.6 + .4 * wobble(n, .8))
    for _ in range(int(d * 14)):
        c = noise(.02, 1500, 9000) * env(.02, .0002, .003); i = int(R.integers(0, max(1, n - len(c)))); x[i:i + len(c)] += R.uniform(.2, 1.) * c
    return norm(x)


@fx('river', -24, 6., 'bed', 'a stream or river: running water and little bubbles')
def _(p):
    d = p['dur']; n = ns(d); x = .5 * noise(d, 300, 3000) * (.7 + .3 * wobble(n, 2)) + .3 * noise(d, 80, 400)
    for _ in range(int(d * 45)):
        L = R.uniform(.015, .05); bt = T(L); b = np.sin(2 * np.pi * np.cumsum(R.uniform(400, 2200) * (1 + 1.5 * bt / L)) / SR) * np.exp(-bt / (L / 3))
        i = int(R.integers(0, max(1, n - len(b)))); x[i:i + len(b)] += R.uniform(.05, .25) * b
    return norm(x)


@fx('rain', -22, 6., 'bed', 'rain falling: steady hiss and drops')
def _(p):
    d = p['dur']; n = ns(d); x = .5 * noise(d, 1500, 12000) + .3 * noise(d, 400, 2000) * (.8 + .2 * wobble(n, 1))
    for _ in range(int(d * 60)):
        c = noise(.01, 2000, 10000) * env(.01, .0002, .002); i = int(R.integers(0, max(1, n - len(c)))); x[i:i + len(c)] += R.uniform(.1, .6) * c
    return norm(x)


@fx('splash', -8, about='something falling into water')
def _(p):
    d = 1.4; x = 1.2 * noise(d, 150, 2500) * env(d, .004, .12) + .5 * noise(d, 2000, 11000) * env(d, .01, .35) + .6 * sweep(d, 95, 50, .05) * env(d, .002, .08)
    for _ in range(28):
        L = R.uniform(.02, .06); bt = T(L); b = np.sin(2 * np.pi * np.cumsum(R.uniform(600, 2600) * (1 + 2.5 * bt / L)) / SR) * np.exp(-bt / (L / 3))
        i = int(R.beta(1.2, 3.) * (len(x) - len(b))); x[i:i + len(b)] += R.uniform(.1, .4) * b
    return verb(norm(x), .7, .2)


@fx('birds', -24, 1., about='a few bird calls (n = how many, spread over dur)')
def _(p):
    d = p['dur']
    return scatter([(verb(norm(bird()), .8, .25, 800, 9000), R.uniform(0, max(.05, d - .3)), R.uniform(.6, 1.), R.uniform(-.8, .8)) for _ in range(int(p.get('n', 2)))])


# --- creatures and voices (no words)
@fx('roar', -2, 2.3, about='a huge creature roaring (base = pitch in Hz: 58 a titan, 75 a beast, 110 a smaller monster)')
def _(p): return roar(p['dur'], float(p.get('base', 58)))


@fx('far_roar', -15, about='a giant roaring far away (an answer from the mountain)')
def _(p): return verb(rise(roar(1.1, 44)[:ns(.75)], .25, .35), 2.5, .5, 40, 2000)


@fx('growl', -10, 1.4, about='a wolf or dog growling low')
def _(p):
    d = p['dur']; t = T(d); f = 78 * (1 + .06 * np.sin(2 * np.pi * .9 * t)) * (1 + .04 * wobble(len(t), 20))
    return verb(creature(f, d, 'o', .5, 26.) * np.minimum(1, t / .15) * np.minimum(1, np.maximum(0, d - t) / .3), .5, .15)


@fx('bark', -8, about='a dog or wolf barking (n = barks)')
def _(p):
    parts = []
    for k in range(int(p.get('n', 2))):
        L = .22; t = T(L); f = (380 + 170 * np.exp(-t / .05)) * R.uniform(.93, 1.07)
        b = creature(f, L, 'a', .35, 0., 4000.) * np.minimum(1, t / .006) * np.exp(-np.maximum(0, t - .03) / .07)
        parts.append((norm(b + .5 * sweep(L, 160, 80, .02) * env(L, .001, .03)), k * .3, -1.5 * k))
    return verb(lay(*parts), .5, .2)


@fx('howl', -9, 2.6, about='a wolf howling at the moon')
def _(p):
    d = p['dur']; t = T(d); s = lambda u: np.clip(u, 0, 1) ** 2 * (3 - 2 * np.clip(u, 0, 1))
    f = (390 + 260 * s(t / .5) - 160 * s((t - (d - .6)) / .6)) * (1 + .012 * np.sin(2 * np.pi * 5 * t))
    return verb(creature(f, d, 'u', .12, 0., 3000.) * np.minimum(1, t / .3) * np.minimum(1, np.maximum(0, d - t) / .5), 2.6, .5, 200, 5000)


@fx('groan', -10, 1.7, about='a monster or zombie groaning')
def _(p):
    d = p['dur']; t = T(d); f = (92 - 18 * t / d) * (1 + .03 * wobble(len(t), 10))
    return verb(creature(f, d, 'a', .6, 9., 2500.) * np.minimum(1, t / .2) * np.minimum(1, np.maximum(0, d - t) / .4), .8, .3)


@fx('crowd', -16, 5., 'bed', 'a crowd yelling a battle cry, wide and a little far (raiders charging, a cheering village)')
def _(p):
    d = p['dur']; ev = []
    for _ in range(int(d * float(p.get('density', 12)))):
        L = R.uniform(.5, 1.4); f0 = R.uniform(115, 240); t = T(L)
        f = f0 * (1 + .22 * np.sin(np.pi * np.minimum(1, t / L) ** .7)) * (1 + .015 * wobble(len(t), 15))
        x = tone(f, L, 3500., .7, 0., 5., VOW[str(R.choice(['a', 'o', 'e', 'a']))], top=4000.)
        x = norm(x * (.7 + .3 * wobble(len(t), 40))) + .25 * noise(L, 800, 4000)
        ev.append((x * np.minimum(1, t / .06) * np.minimum(1, (L - t) / .25), R.uniform(-.3, d - .4), R.uniform(.3, 1.), R.uniform(-.9, .9)))
    y = scatter(ev, ns(d + .3))
    return per_channel(lambda c: verb(c, 1.6, .45, 150, 4500), y)


@fx('yelp', -16, about='a fox or small animal yelp')
def _(p): return verb(chirp(.16, 1250, 720), .8, .3, 500, 6000)


@fx('creature_chirp', -9, about='a cute baby creature chirping twice')
def _(p): return verb(np.concatenate([chirp(.11, 900, 1500, 30), np.zeros(1800), chirp(.2, 1150, 1750, 50)]), .5, .2, 400, 7000)


ALIAS = {'explosion': ('boom', {}), 'tnt': ('fuse', {}), 'tnt_fuse': ('fuse', {}), 'cart': ('minecart', {}), 'mine_cart': ('minecart', {}),
         'knock': ('hollow', {}), 'shing': ('sword_draw', {}), 'slash': ('sword_slash', {}), 'slash_hit': ('sword_slash', {'hit': True}),
         'clash': ('sword_clash', {}), 'land': ('thud', {}), 'debris': ('pebbles', {}), 'war_horn': ('horn', {}), 'siren': ('alarm', {'style': 'siren'}),
         'swoosh': ('whoosh', {}), 'jump': ('whoosh', {}), 'throw': ('whoosh', {}), 'break': ('block_break', {}), 'place': ('block_place', {}),
         'steps': ('footsteps', {}), 'walk': ('footsteps', {}), 'run': ('footsteps', {'rate': 3.4}), 'army': ('stampede', {}),
         'battle_cry': ('crowd', {}), 'battle_cries': ('crowd', {}), 'cheer': ('crowd', {}), 'eat': ('bite', {}), 'crunch': ('bite', {}),
         'smoke_puff': ('poof', {}), 'click': ('lever', {}), 'beast_step': ('step_heavy', {}), 'giant_step': ('step_heavy', {}),
         'tinnitus': ('ear_ring', {}), 'redstone': ('sizzle', {}), 'electric': ('sizzle', {}), 'glass': ('shatter', {}), 'water': ('river', {}),
         'stream': ('river', {}), 'portal': ('magic', {}), 'birds_burst': ('wings', {}), 'flutter': ('wings', {}), 'cell_door': ('metal_door', {}),
         'gate': ('metal_door', {}), 'zombie': ('groan', {}), 'dog': ('bark', {}), 'title': ('title_hit', {}), 'reverse_cymbal': ('swell', {}),
         'build': ('riser', {}), 'heart': ('heartbeat', {}), 'breeze': ('wind', {'lo': 250, 'hi': 1600}), 'falling': ('wind', {'lo': 250, 'hi': 2600}),
         'baby_chirp': ('creature_chirp', {}), 'chirp': ('creature_chirp', {}), 'fox': ('yelp', {}), 'braam': ('sub_drop', {}), 'impact': ('thud', {})}


def resolve_fx(name):
    k = str(name).strip().lower().replace(' ', '_').replace('-', '_')
    if k in FX: return k, {}
    if k in ALIAS: return ALIAS[k][0], dict(ALIAS[k][1])
    near = difflib.get_close_matches(k, list(FX) + list(ALIAS), 4, .5)
    raise SystemExit('Unknown sound effect "%s".%s Run: python sound.py --list' % (name, (' Did you mean: ' + ', '.join(near) + '?') if near else ''))


# ------------------------------------------------------------------------------------------------ the score
MINOR = (0, 2, 3, 5, 7, 8, 10)
QUAL = {'maj': (0, 4, 7), 'min': (0, 3, 7), 'dim': (0, 3, 6), 'maj9': (0, 4, 7, 11, 14), 'add9': (0, 4, 7, 14), 'min9': (0, 3, 7, 10, 14), 'sus2': (0, 2, 7)}
PROG = {'calm': [(3, 'maj'), (10, 'maj'), (0, 'min'), (8, 'maj')], 'sad': [(0, 'min'), (8, 'maj'), (5, 'min'), (7, 'maj')],
        'wonder': [(8, 'maj9'), (3, 'add9'), (10, 'sus2'), (0, 'min9')], 'comedy': [(3, 'maj'), (8, 'maj'), (10, 'maj'), (3, 'maj')],
        'tension': [(0, 'min'), (1, 'maj')], 'horror': [(0, 'dim')], 'epic': [(0, 'min'), (8, 'maj'), (3, 'maj'), (10, 'maj')],
        'awe': [(8, 'maj'), (3, 'maj'), (10, 'maj'), (0, 'min')], 'triumph': [(8, 'maj'), (10, 'maj'), (3, 'maj'), (3, 'maj')], 'hold': [(0, 'min')]}
MOODS = {
    'silence': dict(e=0, about='no music: let the sound effects (and the ringing ears) carry it'),
    'hush': dict(e=.5, about='almost silent: one soft high note and a low hum (the smirk, the calm before)'),
    'calm': dict(e=1, bpm=84, beats=4, prog='calm', about='gentle piano arpeggios, warm strings, the film\'s little tune on celesta (a peaceful morning, the farm)'),
    'sad': dict(e=1, bpm=66, beats=4, prog='sad', about='slow piano chords and strings, the tune at half speed'),
    'wonder': dict(e=1.5, bpm=72, beats=4, prog='wonder', about='soft choir, sparkling celesta, a deep hum (a discovery, the crystal, magic)'),
    'comedy': dict(e=1.5, bpm=116, beats=4, prog='comedy', about='bouncy pizzicato, wood block, the tune on celesta (a gag, a sheepish grin)'),
    'tension': dict(e=2, bpm=96, beats=8, prog='tension', about='low pulsing strings that grow, a high dissonant shimmer, ticking (something is wrong)'),
    'horror': dict(e=2, bpm=60, beats=8, prog='horror', about='dark drones, scraping high strings, far booms (dread, a monster in the dark)'),
    'drive': dict(e=3, bpm=128, beats=4, prog='epic', about='driving string ostinato, drums, brass stabs (marching in, getting ready)'),
    'awe': dict(e=3, bpm=70, beats=6, prog='awe', about='huge slow choir, strings and brass, sparkles (the wow shot, a giant reveal)'),
    'triumph': dict(e=3.5, bpm=96, beats=4, prog='triumph', about='big major strings, brass, choir and the tune (victory, flying, the hero moment)'),
    'chase': dict(e=4, bpm=144, beats=4, prog='epic', about='fast double ostinato, pounding drums, brass and choir (a chase, the charge)'),
    'epic': dict(e=4, bpm=132, beats=4, prog='epic', about='full battle: brass chords, choir, big drums, cymbals, the tune on horns (the fight, the roar)'),
    'sting': dict(e=4, about='one big orchestral hit that rings out (the title card, a hard cut)')}
MOOD_ALIAS = {'peaceful': 'calm', 'gentle': 'calm', 'mystery': 'wonder', 'magic': 'wonder', 'discovery': 'wonder', 'suspense': 'tension',
              'dread': 'tension', 'creepy': 'horror', 'scary': 'horror', 'action': 'drive', 'battle': 'epic', 'fight': 'epic', 'victory': 'triumph',
              'hero': 'triumph', 'funny': 'comedy', 'playful': 'comedy', 'none': 'silence', 'off': 'silence', 'quiet': 'hush', 'button': 'sting',
              'title': 'sting', 'reveal': 'awe', 'wow': 'awe'}


def resolve_mood(m):
    k = str(m).strip().lower()
    k = MOOD_ALIAS.get(k, k)
    if k in MOODS: return k
    near = difflib.get_close_matches(k, list(MOODS) + list(MOOD_ALIAS), 3, .5)
    raise SystemExit('Unknown music mood "%s". Moods: %s.%s' % (m, ', '.join(MOODS), (' Did you mean: ' + ', '.join(near) + '?') if near else ''))


def adsr(n, a, hold, r):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-3)) * np.clip(1 - (t - hold) / max(r, 1e-3), 0, 1) ** 1.5


def strings(notes, d, bright=1600., att=.4, rel=.5, vib=.0035, top=7000., spread=.6):
    n = ns(d + rel); y = np.zeros((n, 2)); e = adsr(n, att, d, rel)
    for m in notes:
        for j, p in enumerate((-spread, 0, spread)):
            y += stereo(tone(mtof(m) * (1 + .0035 * (j - 1) + R.uniform(-.0008, .0008)), d + rel, bright, 1., vib, R.uniform(4.5, 5.8), top=top) * e, p)
    return norm(y)


def brass(notes, d, att=.06, rel=.35, bright=1800., punch=1.8):
    n = ns(d + rel); t = np.arange(n) / SR; y = np.zeros((n, 2)); e = adsr(n, att, d, rel)
    B = bright * (1 + (punch - 1) * np.exp(-t / .3)) * np.minimum(1, .2 + t / max(att, .01))
    for m in notes:
        for p in (-.35, .35):
            f = mtof(m) * (1 + R.uniform(-.002, .002)) * (1 - .02 * np.exp(-t / .05))
            y += stereo(tone(f, d + rel, tilt=.8, vib=.0025, benv=B, top=6000.) * e, p)
    return np.tanh(1.6 * norm(y)) / math.tanh(1.6)


def choir(notes, d, vowel='a', att=.6, rel=.7, voices=4):
    n = ns(d + rel); y = np.zeros((n, 2)); e = adsr(n, att, d, rel)
    for m in notes:
        for _ in range(voices):
            x = tone(mtof(m) * (1 + R.uniform(-.004, .004)), d + rel, 5000., .5, R.uniform(.004, .007), R.uniform(4.8, 6.), VOW[vowel], top=5000.)
            y += stereo(x * e, R.uniform(-.8, .8))
    y = norm(y); y += stereo(noise(d + rel, 2000, 6000)[:n] * e * .03)
    return norm(y)


def piano(m, d, vel=.7):
    f = mtof(m); t = T(d); x = np.zeros(len(t)); tau0 = 1.8 * (261.6 / f) ** .45
    for k in range(1, 13):
        fk = f * k * math.sqrt(1 + .00035 * k * k)
        if fk > 12000: break
        x += vel ** (1 + .15 * k) / k ** 1.1 * (np.sin(2 * np.pi * fk * t + R.uniform(0, 6.3)) + .6 * np.sin(2 * np.pi * fk * 1.0012 * t)) * np.exp(-t / (tau0 / (1 + .35 * (k - 1))))
    k = min(len(x), ns(.05)); x[:k] += (.12 * vel * noise(.05, 800, 5000) * env(.05, .0005, .006))[:k]
    return x * np.minimum(1, t / .002) * np.minimum(1, np.maximum(0, d - t) / .12)


def celesta(m, d=1.2, vel=.7):
    f = mtof(m); t = T(d)
    x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / tau) for r, a, tau in ((1, 1, .9), (2, .25, .35), (3, .08, .2), (4.05, .2, .25), (6.9, .05, .08)))
    return x * vel * np.minimum(1, t / .001) * np.minimum(1, np.maximum(0, d - t) / .05)


def pizz(m, d=.5, vel=.7):
    f = mtof(m); t = T(d); x = np.zeros(len(t))
    for k in range(1, 12):
        if f * k > 9000: break
        x += np.sin(2 * np.pi * f * k * t + R.uniform(0, 6.3)) * abs(math.sin(math.pi * k * .22)) / k ** 1.3 * np.exp(-t / (.35 * (196 / f) ** .3 / (1 + .5 * (k - 1))))
    return x * vel * np.minimum(1, t / .002) * np.minimum(1, np.maximum(0, d - t) / .04)


def spicc(m, d=.14, vel=.7):
    f = mtof(m); return sum(tone(f * (1 + o), d, 2600., 1., top=5000.) for o in (-.003, .003)) * env(d, .006, d * .35) * np.minimum(1, (d - T(d)) / .02) * vel


def sub(m, d, rel=.4):
    n = ns(d + rel); t = np.arange(n) / SR; f = mtof(m)
    return (np.sin(2 * np.pi * f * t) + .25 * np.sin(4 * np.pi * f * t)) * adsr(n, .08, d, rel)


def taiko(vel=1., size=1.):
    d = 1.2; x = 1.2 * sweep(d, 150 / size, 52 / size, .06) * env(d, .002, .32) + noise(d, 50, 500) * env(d, .002, .06) + .3 * noise(d, 1500, 6000) * env(d, .0005, .006)
    return np.tanh(1.4 * x) * vel


def snare(vel=1.): d = .4; return (noise(d, 900, 8000) * env(d, .001, .09) + .5 * np.sin(2 * np.pi * 190 * T(d)) * env(d, .001, .04)) * vel
def hat(vel=1.): d = .08; return noise(d, 7000, 15000) * env(d, .0005, .018) * vel
def wood(): d = .12; return np.sin(2 * np.pi * 1750 * T(d)) * env(d, .0005, .025) + .3 * noise(d, 2000, 8000) * env(d, .0003, .004)
def boomhit(): d = 2.2; return np.tanh(1.5 * (sweep(d, 90, 30, .25) * env(d, .002, .7) + .5 * noise(d, 25, 200) * env(d, .002, .4)))
def swell(d): return fade(crash(1., d + .05)[::-1][-ns(d):], d * .3, 0)


def roll(d, instrument=snare, step=.09):
    ev = []; t = 0.
    while t < d: ev.append((instrument(1.), t, .1 + .9 * (t / d) ** 2, R.uniform(-.2, .2))); t += step; step = max(.035, step * .93)
    return scatter(ev, ns(d + 1.3))


def riser_tone(d): t = T(d); return tone(180 * 8 ** ((t / d) ** 2), d, 3000., 1.) * (t / d) ** 2


def low(p, lo): return lo + (p - lo) % 12


def vc(key, r, q, lo, hi):
    out = []
    for iv in QUAL[q]:
        m = key + r + iv
        while m < lo: m += 12
        while m >= hi: m -= 12
        out.append(m)
    return sorted(set(out))


def make_motif():
    """The film's own little tune: 2 bars in the key, made from the story's seed."""
    rhythms = [(1, 1, 1, 1), (1.5, .5, 1, 1), (1, .5, .5, 2), (.5, .5, 1, 2), (2, 1, 1), (1, 1, 2)]
    notes = []; t = 0.; dg = int(R.choice([4, 2, 7]))
    for _ in range(2):
        for L in rhythms[int(R.integers(len(rhythms)))]:
            notes.append((t, dg, L)); t += L; dg = int(np.clip(dg + int(R.choice([-2, -1, -1, 1, 1, 2, 3, -3])), 0, 9))
    b, last, L = notes[-1]; notes[-1] = (b, min((0, 2, 4, 7), key=lambda s: abs(s - last)), L)
    return notes


def arrange(mood, d, key, motif):
    M = MOODS[mood]; out = np.zeros((ns(d) + ns(4.), 2))

    def add(x, at, v=0., pan=0.):
        if at >= d - .01: return
        x = stereo(x, pan); i = int(max(0., at) * SR); m = min(len(x), len(out) - i)
        if m > 0: out[i:i + m] += x[:m] * db(v)
    if mood == 'silence': return out, add
    spb = 60. / M.get('bpm', 90); Lc = M.get('beats', 4) * spb; prog = PROG[M.get('prog', 'hold')]
    chords = []; t = 0.; j = 0
    while t < d - .05: r, q = prog[j % len(prog)]; chords.append((t, min(Lc, d - t), r, q)); t += Lc; j += 1

    def theme(inst, at0, lo, v, pan=0., speed=1.):
        base = low(key, lo)
        for b, dg, L in motif:
            at = at0 + b * spb * speed
            if at >= d - .05: break
            o, s = divmod(dg, 7); add(inst(base + MINOR[s] + 12 * o, L * spb * speed), at, v, pan)

    def sub_n(L, div): return int(L / div + 1e-6)
    if mood == 'calm':
        for at, L, r, q in chords:
            add(strings(vc(key, r, q, 55, 69), L, 1300., .7, .7), at, -24)
            add(sub(low(key + r, 36), L), at, -27)
            add(piano(low(key + r, 43), min(L + .5, 3.), .6), at, -18, -.25)
            arp = vc(key, r, q, 60, 76); pat = arp + arp[-2:0:-1]
            for s in range(sub_n(L, spb / 2)):
                add(piano(pat[s % len(pat)], 1.4, .45 + .1 * (s % 4 == 0)), at + s * spb / 2 + R.uniform(0, .012), -19, R.uniform(-.4, .4))
        theme(lambda m, L: celesta(m, max(1.2, L)), 2 * spb if d > 4 else 0, 72, -16, .2)
    elif mood == 'sad':
        for at, L, r, q in chords:
            add(strings(vc(key, r, q, 52, 67), L, 1000., .9, .8), at, -23)
            add(piano(low(key + r, 36), L + .8, .55), at, -17, -.2)
            for k, m in enumerate(vc(key, r, q, 55, 70)): add(piano(m, L + .8, .42), at + .02 * k, -19, .1)
        theme(lambda m, L: piano(m, L + .9, .55), 0, 67, -15, .15, 2.)
    elif mood == 'wonder':
        add(sub(low(key, 36), d), 0, -21)
        for at, L, r, q in chords:
            add(choir(vc(key, r, q, 57, 72), L, 'o', .9, .9), at, -16)
            add(strings(vc(key, r, q, 69, 84), L, 3200., 1., .8, .005), at, -24)
            arp = vc(key, r, q, 74, 92)
            for s in range(sub_n(L, spb / 4)):
                if R.random() < .5: add(celesta(int(R.choice(arp)), 1.4, R.uniform(.35, .7)), at + s * spb / 4, -18, R.uniform(-.7, .7))
    elif mood == 'comedy':
        for at, L, r, q in chords:
            b = low(key + r, 41)
            for s in range(sub_n(L, spb)):
                tt = at + s * spb
                if s % 2 == 0: add(pizz(b if s % 4 == 0 else b + 7, .6, .8), tt, -12, -.15)
                else:
                    for m in vc(key, r, q, 60, 74): add(pizz(m, .35, .55), tt, -19, .2)
                add(wood(), tt + spb / 2, -27, .4)
        theme(lambda m, L: celesta(m, .45), 0, 76, -15, .1)
    elif mood == 'tension':
        for at, L, r, q in chords:
            add(strings(vc(key, r, q, 38, 55), L, 650., .8, .6), at, -15); add(taiko(.8), at, -13)
        n = ns(d + .5); cl = low(key, 74)
        hi = (tone(mtof(cl), d + .5, 4000.) + tone(mtof(cl + 1), d + .5, 4000.)) * (.6 + .4 * np.sin(2 * np.pi * 8.5 * np.arange(n) / SR)) * np.minimum(1, np.arange(n) / SR / max(.5, d * .6))
        add(hi, 0, -30, .3)
        b = low(key, 43); k = sub_n(d, spb / 2)
        for s in range(k):
            add(spicc(b, .16, .4 + .6 * s / max(1, k - 1)), s * spb / 2, -10 if s % 2 == 0 else -13, -.2)
            if s % 2 == 0: add(hat(.6), s * spb / 2, -25, .3)
    elif mood == 'horror':
        b = low(key, 36); add(strings([b, b + 1, b + 6], d, 500., 1.2, .8), 0, -17)
        n = ns(d + .5); hb = low(key, 84)
        hi = sum(tone(mtof(hb + iv), d + .5, 5000., 1., .012, 6.5) for iv in (0, 1, 6)) * (.55 + .45 * np.sin(2 * np.pi * 11 * np.arange(n) / SR)) * np.minimum(1, np.arange(n) / SR / max(.6, d * .7))
        add(hi, 0, -31, -.3)
        t = R.uniform(.3, 1.)
        while t < d - .3: add(verb(taiko(.7, 1.7), 2.5, .6, 60, 1500), t, -17, R.uniform(-.6, .6)); t += R.uniform(1.8, 3.2)
        if d > 2: L = min(2.5, d * .5); add(swell(L), d - L, -24)
    elif mood in ('drive', 'chase', 'epic'):
        for ci, (at, L, r, q) in enumerate(chords):
            b = low(key + r, 43 if mood == 'chase' else 45); pat = (0, 0, 7, 0, 12, 0, 7, 0)
            for s in range(sub_n(L, spb / 4)):
                add(spicc(b + pat[s % 8], .13, .55 + .45 * (s % 4 == 0)), at + s * spb / 4, -14 if mood == 'drive' else -15, -.3)
                if mood == 'chase': add(spicc(b + 12 + pat[(s + 2) % 8], .11, .45 + .4 * (s % 4 == 0)), at + s * spb / 4, -19, .35)
            if mood == 'drive':
                add(strings(vc(key, r, q, 55, 69), L, 1800., .25, .4), at, -21); add(brass(vc(key, r, q, 50, 64), .42, .03, .25), at, -14)
            else:
                add(brass(vc(key, r, q, 50, 65), L, .08, .35), at, -12 if mood == 'epic' else -14); add(brass([low(key + r, 38)], L, .08, .35), at, -16)
                add(choir(vc(key, r, q, 62, 76), L, 'a', .3, .5, 3), at, -17 if mood == 'epic' else -19)
                if ci > 0: add(crash(.8, 2.), at, -21)
            for s in range(sub_n(L, spb / 2)): add(sub(b - 12, spb / 2 * .9, .05), at + s * spb / 2, -18)
        groove = {'drive': (1, 0, .6, 0, .9, 0, .5, .7), 'chase': (1, .5, .8, .5, 1, .6, .8, .7), 'epic': (1, .45, .7, .5, 1, .45, .8, .9)}[mood]
        for s in range(sub_n(d, spb / 2)):
            g = groove[s % 8]
            if g: add(taiko(g, 1. if g > .8 else .8), s * spb / 2, -11 if mood == 'drive' else -10, R.uniform(-.15, .15))
            if mood == 'drive' and s % 4 == 2: add(snare(.8), s * spb / 2, -22)
            add(hat(.5 + .3 * (s % 2 == 0)), s * spb / 2, -27, .3)
            if mood == 'chase': add(hat(.35), s * spb / 2 + spb / 4, -30, .35)
        if mood == 'epic': theme(lambda m, L: brass([m], L * .92, .05, .25, 2200.), 0, 57, -13)
    elif mood == 'awe':
        add(sub(low(key, 36), d), 0, -21); add(roll(min(1.2, d * .4), lambda v: taiko(v, .9), .12), 0, -16)
        for ci, (at, L, r, q) in enumerate(chords):
            add(choir(vc(key, r, q, 57, 77), L, 'a', .8, 1., 4), at, -14)
            add(strings(vc(key, r, q, 52, 79), L, 2600., .9, .9), at, -17)
            add(brass(vc(key, r, q, 45, 62), L, .6, .8, 1300., 1.2), at, -18)
            if ci > 0: add(crash(.6, 3.), at, -22)
        for _ in range(int(d * 3)): add(celesta(low(key, 79) + MINOR[int(R.integers(7))] + 12 * int(R.integers(2)), 1.6, R.uniform(.3, .6)), R.uniform(0, d), -24, R.uniform(-.8, .8))
    elif mood == 'triumph':
        for at, L, r, q in chords:
            add(strings(vc(key, r, q, 55, 74), L, 2600., .25, .6), at, -16); add(brass(vc(key, r, q, 48, 64), L, .06, .5, 2000.), at, -15)
            add(choir(vc(key, r, q, 62, 77), L, 'a', .4, .7, 3), at, -19); add(sub(low(key + r, 36), L), at, -19)
            add(taiko(1.), at, -11); add(taiko(.6), at + 2 * spb, -15)
        theme(lambda m, L: strings([m], L * .95, 3200., .07, .35, .006), 0, 72, -12)
        theme(lambda m, L: brass([m], L * .92, .05, .3, 2000.), 0, 60, -17)
    elif mood == 'hush':
        a = low(key, 74); add(strings([a, a + 7], d, 2600., min(1., d * .5), .6, .005), 0, -33); add(sub(low(key, 36), d), 0, -31)
    elif mood == 'sting':
        add(taiko(1., 1.3), 0, -6); add(taiko(.9, 1.), 0, -9, .2); add(crash(1., 3.), 0, -12); add(boomhit(), 0, -9)
        add(brass(vc(key, 0, 'min', 50, 64), 1.6, .02, 1.4, 2200., 2.), 0, -9); add(brass([low(key, 38)], 1.6, .02, 1.4), 0, -12)
        add(choir(vc(key, 0, 'min', 62, 76), 1.8, 'a', .05, 1.4, 3), 0, -15)
    return out, add


def hall(x, size=2.3, wet=.32):
    n = ns(size); out = x.copy(); pre = np.zeros(ns(.02))
    for c in range(2):
        ir = band(R.standard_normal(n), 200, 6500) * np.exp(-np.arange(n) / (size * SR / 6.5)); ir /= np.sqrt((ir ** 2).sum())
        out[:, c] += wet * fftconv(x[:, c], np.concatenate([pre, ir]))[:len(x)]
    return out


def render_music(story, N, length, key, motif, seed):
    secs = sorted(story.get('music') or [{'t': 0, 'mood': 'calm'}], key=lambda s: float(s['t']))
    moods = [resolve_mood(s['mood']) for s in secs]
    bus = np.zeros((N + ns(4.), 2)); cues = []; spans = []
    for i, s in enumerate(secs):
        mood = moods[i]; t0 = max(0., float(s['t'])); t1 = min(length, float(secs[i + 1]['t']) if i + 1 < len(secs) else length); d = t1 - t0
        if d < .05: continue
        e = MOODS[mood]['e']; pe = MOODS[moods[i - 1]]['e'] if i else 0.; nm = moods[i + 1] if i + 1 < len(secs) else None
        ne = MOODS[nm]['e'] if nm else 0.
        hit = bool(s.get('hit', i > 0 and mood not in ('sting', 'silence') and e >= 3 and e - pe >= .9))
        build = bool(s.get('build', nm is not None and ne - e >= .9 and d >= 1. and mood != 'silence'))
        cut = bool(s.get('cut', nm in ('silence', 'hush') and e >= 2))
        reseed(seed, 'music', i, mood)
        x, add = arrange(mood, d, key, motif)
        if hit: add(taiko(1., 1.25), 0, -7); add(crash(1., 2.5), 0, -14); add(boomhit(), 0, -11)
        if build:
            L = min(1.8, .6 * d); add(swell(L), d - L, -15); add(riser_tone(L), d - L, -26)
            if ne >= 3: add(roll(L), d - L, -19)
        if nm is not None or mood != 'sting':
            k = ns(d); f = ns(.04 if cut else .35); x[k:k + f] *= np.linspace(1, 0, len(x[k:k + f]))[:, None]; x[k + f:] = 0
        x *= db(float(s.get('db', 0)))
        i0 = int(t0 * SR); m = min(len(x), len(bus) - i0); bus[i0:i0 + m] += x[:m]
        cue = {'t': round(t0, 2), 'sound': 'music: ' + mood + (' (hit)' if hit else '') + (', builds into the next' if build else ''), 'music': mood}
        if hit or mood == 'sting': cue['sync'] = True
        cues.append(cue); spans.append((t0, t1, mood))
    reseed(seed, 'hall')
    return hall(bus)[:N], cues, spans


# ------------------------------------------------------------------------------------------------ placing the sounds
SKIP = ('t', 'fx', 'label', 'db', 'pan', 'pan_to', 'sync', 'accent', 'verb', 'wet', 'far', 'pitch', 'fade_in', 'fade_out', 'until', 'note_for_picture')


def render_one(name, preset, s, key_seed, i=0, count=1):
    spec = FX[name]; p = dict(preset); p.update({k: v for k, v in s.items() if k not in SKIP}); p.setdefault('i', i); p['count'] = count
    if 'until' in s and 't' in s and not isinstance(s['t'], list): p['dur'] = max(.05, float(s['until']) - float(s['t']))
    if spec['dur'] is not None: p['dur'] = max(.05, float(p.get('dur', spec['dur'])))
    reseed(*key_seed)
    x = np.nan_to_num(np.asarray(spec['f'](p), float))
    if spec['kind'] == 'bed':
        dd = len(x) / SR; x = fade(x, float(s.get('fade_in', spec['fi'] if spec['fi'] is not None else min(1., dd / 4))),
                                   float(s.get('fade_out', spec['fo'] if spec['fo'] is not None else min(1.2, dd / 3))))
    if float(s.get('pitch', 1)) != 1: x = repitch(x, float(s['pitch']))
    if s.get('far'): x = per_channel(lambda c: verb(band(c, 20, 1800), 2.6, .6, 60, 2500), x)
    if s.get('verb'): x = per_channel(lambda c: verb(c, float(s['verb']), float(s.get('wet', .35))), x)
    return norm(x), p


def place_sounds(story, N, length, seed):
    bus = np.zeros((N, 2)); cues = []
    for ci, s in enumerate(story.get('sounds') or []):
        if 'fx' not in s or 't' not in s: raise SystemExit('Every entry in "sounds" needs "t" and "fx": %s' % json.dumps(s))
        name, preset = resolve_fx(s['fx']); spec = FX[name]
        times = [float(v) for v in (s['t'] if isinstance(s['t'], list) else [s['t']])]
        for i, t0 in enumerate(times):
            if not 0 <= t0 < length: print('  ! skipped %s at %.2f s: outside the film (0-%.1f s)' % (name, t0, length)); continue
            x, p = render_one(name, preset, s, (seed, 'sfx', ci, i, name), i, len(times))
            x = stereo(x * db(float(s.get('db', spec['db']))), float(s.get('pan', 0)), s.get('pan_to'))
            at = t0 - (p.get('dur', len(x) / SR) if spec['kind'] == 'lead' else 0.)
            if at < 0: x = x[int(-at * SR):]; at = 0.
            k = int(at * SR); m = min(len(x), N - k)
            if m > 0: bus[k:k + m] += x[:m]
            label = s.get('label') or name.replace('_', ' ')
            cue = {'t': round(t0, 2), 'sound': label + (' (%d of %d)' % (i + 1, len(times)) if len(times) > 1 else ''), 'fx': name}
            if s.get('sync', s.get('accent')): cue['sync'] = True
            if spec['kind'] == 'bed' or 'until' in s: cue['until'] = round(min(length, t0 + p.get('dur', len(x) / SR)), 2)
            cues.append(cue)
    return bus, cues


# ------------------------------------------------------------------------------------------------ loudness, limiter, files
def lufs(x):
    """Integrated loudness, ITU-R BS.1770-4 (K-weighting, 400 ms blocks, -70 LUFS and -10 LU gates)."""
    n = len(x); blk = int(.4 * SR); hop = int(.1 * SR)
    if n < blk or not np.any(x): return -70.
    f = np.fft.rfftfreq(n, 1 / SR); z = np.exp(-2j * np.pi * f / SR)
    def H(b, a): return (b[0] + b[1] * z + b[2] * z * z) / (a[0] + a[1] * z + a[2] * z * z)
    g = np.abs(H((1.53512485958697, -2.69169618940638, 1.19839281085285), (1, -1.69065929318241, .73248077421585)) * H((1, -2, 1), (1, -1.99004745483398, .99007225036621)))
    y = np.fft.irfft(np.fft.rfft(x, axis=0) * g[:, None], n, axis=0)
    c = np.concatenate([[0.], np.cumsum((y ** 2).sum(1))]); st = np.arange(0, n - blk + 1, hop); ms = (c[st + blk] - c[st]) / blk
    L = -.691 + 10 * np.log10(ms + 1e-20); keep = L > -70
    if not keep.any(): return -70.
    keep &= L > -.691 + 10 * np.log10(ms[keep].mean()) - 10
    return float(-.691 + 10 * np.log10(ms[keep].mean()))


def tp_env(x, os_=4):
    y = np.abs(np.fft.irfft(np.fft.rfft(x, axis=0), len(x) * os_, axis=0) * os_).max(1)
    return y.reshape(len(x), os_).max(1)


def true_peak(x): return float(20 * np.log10(tp_env(x).max() + 1e-12))


def slide_min(x, w):
    n = len(x); m = -(-(n + w) // w) * w; p = np.full(m, np.inf); p[:n] = x; B = p.reshape(-1, w)
    pre = np.minimum.accumulate(B, 1).ravel(); suf = np.minimum.accumulate(B[:, ::-1], 1)[:, ::-1].ravel(); i = np.arange(n)
    return np.minimum(suf[i], pre[np.minimum(i + w - 1, m - 1)])


def limit(x, ceil_db, rel=.12):
    """True-peak look-ahead limiter: the gain never lets a 4x-oversampled peak pass ceil_db."""
    need = np.minimum(1., db(ceil_db) / np.maximum(tp_env(x), 1e-9))
    if need.min() >= 1: return x
    a = ns(.005); h = ns(.05); n = len(x)
    m = slide_min(np.concatenate([np.ones(h), need]), h + a + 1)[:n]
    k = np.hanning(2 * a + 1); g = fftconv(np.concatenate([np.ones(a), m, np.ones(a)]), k / k.sum())[2 * a:2 * a + n]
    fr = 32; q = -(-n // fr); pg = np.ones(q * fr); pg[:n] = g; fm = pg.reshape(q, fr).min(1); out = np.empty(q); cur = 1.; dec = math.exp(-fr / (rel * SR))
    for j in range(q):
        v = fm[j]; cur = v if v < cur else v + (cur - v) * dec; out[j] = cur
    return x * np.minimum(g, np.repeat(out, fr)[:n])[:, None]


def master(x, target=-15., ceil=-1.):
    gain = 1.
    for _ in range(6):
        g = db(target - lufs(x)); x = x * g; gain *= g; x = limit(x, ceil - .3)
        if abs(lufs(x) - target) < .1: break
    for _ in range(4):
        q = np.round(np.clip(x, -1, 1) * 32767) / 32767; tp = true_peak(q)
        if tp <= ceil - .02: break
        x = x * db(ceil - .1 - tp)
    return x, gain


def duck(sfx, depth):
    """Music gain that dips under loud sound effects (fast down, slow back up)."""
    n = len(sfx); fr = ns(.01); m = n // fr
    if m < 2 or depth <= 0 or not np.any(sfx): return np.ones(n)
    e = 10 * np.log10((sfx[:m * fr] ** 2).sum(1).reshape(m, fr).mean(1) + 1e-12); top = np.percentile(e, 99.5)
    want = -depth * np.clip((e - (top - 16)) / 10, 0, 1); out = np.empty(m); cur = 0.; atk = math.exp(-1 / 2.); rl = math.exp(-1 / 30.)
    for k in range(m):
        w = want[k]; cur = w + (cur - w) * (atk if w < cur else rl); out[k] = cur
    return db(np.interp(np.arange(n), np.arange(m) * fr + fr / 2, out))


def save(path, x):
    w = wave.open(path, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.round(np.clip(x, -1, 1) * 32767)).astype('<i2').tobytes()); w.close()


NOTE = {'c': 0, 'd': 2, 'e': 4, 'f': 5, 'g': 7, 'a': 9, 'b': 11}


def parse_key(k, title):
    s = str(k or '').strip().lower()
    if s[:1] in NOTE:
        pc = NOTE[s[0]] + (1 if s[1:2] in ('#', '♯') else -1 if s[1:2] in ('b', '♭') else 0)
        return 48 + pc % 12
    return 48 + (2, 4, 9, 0, 7, 5)[int(hashlib.sha256(str(title).encode()).hexdigest(), 16) % 6]


def sound_map(path, mix, cues, spans, length):
    try:
        from PIL import Image, ImageDraw
    except Exception:
        return False
    W, H, top, wh = 2000, 430, 44, 170; img = Image.new('RGB', (W, H), (20, 21, 26)); dr = ImageDraw.Draw(img)
    X = lambda t: int(40 + (W - 80) * t / length)
    col = {'silence': (40, 40, 46), 'hush': (60, 70, 90), 'calm': (60, 120, 80), 'sad': (70, 80, 120), 'wonder': (60, 110, 150), 'comedy': (150, 130, 50),
           'tension': (130, 90, 40), 'horror': (100, 40, 60), 'drive': (150, 80, 40), 'awe': (90, 90, 170), 'triumph': (180, 140, 40), 'chase': (170, 60, 40),
           'epic': (190, 50, 40), 'sting': (220, 220, 220)}
    for t0, t1, md in spans:
        dr.rectangle([X(t0), 8, X(t1) - 1, 34], fill=col.get(md, (90, 90, 90))); dr.text((X(t0) + 4, 15), md, fill=(255, 255, 255) if md != 'sting' else (0, 0, 0))
    a = np.abs(mix).max(1); cols = np.array_split(a, W - 80); mid = top + wh // 2
    for i, c in enumerate(cols):
        v = float(c.max()) if len(c) else 0.; dr.line([40 + i, mid - int(v * wh / 2), 40 + i, mid + int(v * wh / 2)], fill=(150, 160, 175))
    for s in range(int(length) + 1):
        dr.line([X(s), top + wh, X(s), top + wh + 6], fill=(120, 120, 120)); dr.text((X(s) - 4, top + wh + 8), str(s), fill=(150, 150, 150))
    y0 = top + wh + 26; k = 0
    for c in cues:
        if 'music' in c: continue
        x = X(c['t']); row = k % 9; k += 1; clr = (255, 90, 70) if c.get('sync') else (200, 200, 120)
        dr.line([x, top, x, y0 + row * 18], fill=clr); dr.text((x + 3, y0 + row * 18), ('%.2f ' % c['t']) + c['sound'][:34], fill=clr)
    img.save(path); return True


def build(project, story_path=None, seed=None, plot=True):
    t_start = time.time()
    story_path = story_path or os.path.join(project, 'story.json')
    with open(story_path, encoding='utf-8') as f: story = json.load(f)
    length = float(story.get('length', 30)); N = int(round(length * SR))
    if not 2 <= length <= 600: raise SystemExit('"length" must be between 2 and 600 seconds')
    title = story.get('title', 'film'); seed = seed if seed is not None else story.get('seed', title)
    key = parse_key(story.get('key'), title); reseed(seed, 'motif'); motif = make_motif()
    music, mcues, spans = render_music(story, N, length, key, motif, seed)
    sfx, scues = place_sounds(story, N, length, seed)
    mc = story.get('mix') or {}
    if np.any(sfx): sfx = sfx * db(-17 - lufs(sfx) + float(mc.get('sfx_db', 0)))
    if np.any(music): music = music * db(-19.5 - lufs(music) + float(mc.get('music_db', 0)))
    music = music * duck(sfx, float(mc.get('duck_db', 4)))[:, None]
    music, sfx = fade(music, .005, .2), fade(sfx, .005, .2)
    # Optional timed dry dialogue. Keep legacy projects bit-compatible.
    voice = np.zeros_like(sfx)
    end = 0
    for line in sorted(story.get('voice', []), key=lambda x:x['t']):
        name = line['file']
        if os.path.basename(name) != name or not name.endswith('.wav'):
            raise ValueError('Expected a WAV name in assets/voice')
        with wave.open(os.path.join(project,'assets','voice',name),'rb') as f:
            if f.getsampwidth()!=2: raise ValueError('Expected PCM16')
            y=np.frombuffer(f.readframes(f.getnframes()),'<i2').reshape(-1,f.getnchannels()).mean(axis=1)/32768.
            rate=f.getframerate()
        j=round(line['t']*SR)
        x=np.interp(np.arange(round(len(y)*SR/rate))*rate/SR,np.arange(len(y)),y)
        if j<end or j+len(x)>N: raise ValueError('Overlapping or out-of-range voice: '+name)
        end=j+len(x)
        voice[j:end]=x[:,None]*db(line.get('db',0))
        scues.append(dict(t=line['t'],sound='VO '+line['text'],sync=True))
    if story.get('voice'):
        if not np.any(voice): raise ValueError('Silent voice')
        voice *= db(-16-lufs(voice))
        music *= duck(voice,7)[:,None]
        sfx *= duck(voice,4)[:,None]
    mix, gain = master(music + sfx + voice)
    out = os.path.join(project, 'assets', 'audio'); os.makedirs(out, exist_ok=True)
    save(os.path.join(out, 'mix.wav'), mix)
    for nm, stem in (('music', music), ('sfx', sfx)):
        st = stem * gain; save(os.path.join(out, nm + '.wav'), limit(st, -1.3) if true_peak(st) > -1.3 else st)
    if story.get('voice'): save(os.path.join(out,'voice.wav'), voice*gain)
    cues = sorted(mcues + scues, key=lambda c: (c['t'], 'music' not in c))
    with open(os.path.join(out, 'cues.json'), 'w', encoding='utf-8') as f: json.dump(cues, f, indent=1, ensure_ascii=False)
    q = np.round(np.clip(mix, -1, 1) * 32767) / 32767; L = lufs(q); tp = true_peak(q)
    drew = plot and sound_map(os.path.join(out, 'sound_map.png'), mix, cues, spans, length)
    print('mix.wav  %.3f s, %.1f LUFS, %.1f dBTP | %d sound cues (%d sync), %d music sections | key %s minor | %.1f s'
          % (N / SR, L, tp, len(scues), sum(1 for c in scues if c.get('sync')), len(spans), 'C C# D Eb E F F# G Ab A Bb B'.split()[key % 12], time.time() - t_start))
    print('wrote', out, '(mix.wav music.wav sfx.wav cues.json' + (' sound_map.png)' if drew else ')'))
    return dict(lufs=L, tp=tp, seconds=N / SR, cues=len(cues))


def main():
    ap = argparse.ArgumentParser(description='Make the film\'s soundtrack (sound effects + original score) from story.json, in code.')
    ap.add_argument('project', nargs='?'); ap.add_argument('--story'); ap.add_argument('--seed')
    ap.add_argument('--no-map', action='store_true'); ap.add_argument('--list', action='store_true')
    ap.add_argument('--try', dest='try_fx'); ap.add_argument('--try-mood'); ap.add_argument('--dur', type=float); ap.add_argument('--out')
    a = ap.parse_args()
    if a.list:
        print('SOUND EFFECTS (fx)   kind: hit = starts at t | bed = ambience over dur | lead = ENDS at t')
        for k in sorted(FX):
            s = FX[k]; print('  %-16s %-4s %-6s %4d dB  %s' % (k, s['kind'], ('%.1fs' % s['dur']) if s['dur'] else '', s['db'], s['about']))
        print('\nALSO UNDERSTOOD: ' + ', '.join('%s=%s' % (k, v[0]) for k, v in sorted(ALIAS.items())))
        print('\nMUSIC MOODS')
        for k, v in MOODS.items(): print('  %-8s %s' % (k, v['about']))
        print('  also: ' + ', '.join('%s=%s' % kv for kv in sorted(MOOD_ALIAS.items())))
        return
    if a.try_fx:
        name, preset = resolve_fx(a.try_fx); s = {'dur': a.dur} if a.dur else {}
        x, _ = render_one(name, preset, s, ('try', name)); x = stereo(x * db(-1.5)); x = np.concatenate([np.zeros((ns(.15), 2)), x, np.zeros((ns(.3), 2))])
        out = a.out or 'try_%s.wav' % name; save(out, x); print('wrote %s (%.2f s)' % (out, len(x) / SR)); return
    if a.try_mood:
        mood = resolve_mood(a.try_mood); d = a.dur or 8.; reseed('try', mood); motif = make_motif(); key = 50
        x, _ = arrange(mood, d, key, motif); x = hall(x)[:ns(d + 1.5)]
        if np.any(x): x, _ = master(fade(x, 0, 1.2), -16.)
        out = a.out or 'try_%s.wav' % mood; save(out, x); print('wrote %s (%.1f s)' % (out, len(x) / SR)); return
    if not a.project: ap.error('give the project folder (it holds story.json), or --list / --try FX / --try-mood MOOD')
    build(a.project, a.story, a.seed, not a.no_map)


if __name__ == '__main__':
    main()
