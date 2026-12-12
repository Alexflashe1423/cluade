"""Retro / pixel-art toolkit for notacoder.ai shorts.

Frames are drawn at low resolution (e.g. 270x480) with aliased PIL shapes and a
hand-made 5x7 bitmap font, then upscaled with NEAREST to 1080x1920 so every
pixel stays crisp. A moving @notacoder.ai watermark is stamped at full res.
Audio is a tiny chiptune synth + SFX, all generated in numpy.
"""
import math, os, random, subprocess, functools
from multiprocessing import Process
import numpy as np
from PIL import Image, ImageDraw, ImageFont

W, H, FPS, SR = 1080, 1920, 30, 44100
HANDLE = "@NOTACODER.AI"

# ------------------------------------------------------------------ 5x7 font
_G = {
 "A": ".###.|#...#|#...#|#####|#...#|#...#|#...#", "B": "####.|#...#|#...#|####.|#...#|#...#|####.",
 "C": ".###.|#...#|#....|#....|#....|#...#|.###.", "D": "####.|#...#|#...#|#...#|#...#|#...#|####.",
 "E": "#####|#....|#....|####.|#....|#....|#####", "F": "#####|#....|#....|####.|#....|#....|#....",
 "G": ".###.|#...#|#....|#.###|#...#|#...#|.####", "H": "#...#|#...#|#...#|#####|#...#|#...#|#...#",
 "I": ".###.|..#..|..#..|..#..|..#..|..#..|.###.", "J": "..###|...#.|...#.|...#.|...#.|#..#.|.##..",
 "K": "#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#", "L": "#....|#....|#....|#....|#....|#....|#####",
 "M": "#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#", "N": "#...#|#...#|##..#|#.#.#|#..##|#...#|#...#",
 "O": ".###.|#...#|#...#|#...#|#...#|#...#|.###.", "P": "####.|#...#|#...#|####.|#....|#....|#....",
 "Q": ".###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#", "R": "####.|#...#|#...#|####.|#.#..|#..#.|#...#",
 "S": ".####|#....|#....|.###.|....#|....#|####.", "T": "#####|..#..|..#..|..#..|..#..|..#..|..#..",
 "U": "#...#|#...#|#...#|#...#|#...#|#...#|.###.", "V": "#...#|#...#|#...#|#...#|#...#|.#.#.|..#..",
 "W": "#...#|#...#|#...#|#.#.#|#.#.#|#.#.#|.#.#.", "X": "#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#",
 "Y": "#...#|#...#|.#.#.|..#..|..#..|..#..|..#..", "Z": "#####|....#|...#.|..#..|.#...|#....|#####",
 "0": ".###.|#...#|#..##|#.#.#|##..#|#...#|.###.", "1": "..#..|.##..|..#..|..#..|..#..|..#..|.###.",
 "2": ".###.|#...#|....#|...#.|..#..|.#...|#####", "3": "####.|....#|....#|.###.|....#|....#|####.",
 "4": "...#.|..##.|.#.#.|#..#.|#####|...#.|...#.", "5": "#####|#....|####.|....#|....#|#...#|.###.",
 "6": "..##.|.#...|#....|####.|#...#|#...#|.###.", "7": "#####|....#|...#.|..#..|.#...|.#...|.#...",
 "8": ".###.|#...#|#...#|.###.|#...#|#...#|.###.", "9": ".###.|#...#|#...#|.####|....#|...#.|.##..",
 ".": ".....|.....|.....|.....|.....|.##..|.##..", ",": ".....|.....|.....|.....|.##..|..#..|.#...",
 "!": "..#..|..#..|..#..|..#..|..#..|.....|..#..", "?": ".###.|#...#|....#|...#.|..#..|.....|..#..",
 ":": ".....|.##..|.##..|.....|.##..|.##..|.....", "'": "..#..|..#..|.#...|.....|.....|.....|.....",
 "-": ".....|.....|.....|#####|.....|.....|.....", "+": ".....|..#..|..#..|#####|..#..|..#..|.....",
 "/": "....#|....#|...#.|..#..|.#...|#....|#....", "<": "...#.|..#..|.#...|#....|.#...|..#..|...#.",
 ">": ".#...|..#..|...#.|....#|...#.|..#..|.#...", "=": ".....|.....|#####|.....|#####|.....|.....",
 "%": "##..#|##..#|...#.|..#..|.#...|#..##|#..##", "@": ".###.|#...#|#.###|#.#.#|#.###|#....|.####",
 "(": "...#.|..#..|.#...|.#...|.#...|..#..|...#.", ")": ".#...|..#..|...#.|...#.|...#.|..#..|.#...",
 "#": ".#.#.|.#.#.|#####|.#.#.|#####|.#.#.|.#.#.", "_": ".....|.....|.....|.....|.....|.....|#####",
 "}": "#....|##...|###..|####.|###..|##...|#....", "~": ".....|.#.#.|#####|#####|.###.|..#..|.....",
 "*": ".....|#.#.#|.###.|#####|.###.|#.#.#|.....", "[": "#####|#...#|#...#|#...#|#...#|#...#|#####",
 "]": "#####|#####|#####|#####|#####|#####|#####", '"': ".#.#.|.#.#.|.....|.....|.....|.....|.....",
 "^": "..#..|.###.|#.#.#|..#..|..#..|..#..|..#..", "&": ".##..|#..#.|.##..|.#...|#.#.#|#..#.|.##.#",
 " ": ".....|.....|.....|.....|.....|.....|.....",
}
GLYPH = {k: [r for r in v.split("|")] for k, v in _G.items()}


@functools.lru_cache(maxsize=2048)
def text_mask(txt, s=1):
    txt = txt.upper()
    w = max(1, len(txt) * 6 * s - s)
    m = Image.new("L", (w, 7 * s), 0)
    d = ImageDraw.Draw(m)
    for i, ch in enumerate(txt):
        g = GLYPH.get(ch, GLYPH["?"])
        for y, row in enumerate(g):
            for x, c in enumerate(row):
                if c == "#":
                    x0 = i * 6 * s + x * s; y0 = y * s
                    d.rectangle((x0, y0, x0 + s - 1, y0 + s - 1), fill=255)
    return m


def tw(txt, s=1): return len(txt) * 6 * s - s


def ptext(img, x, y, txt, col, s=1, anchor="l", shadow=None, bg=None, pad=2, alpha=1.0):
    """Pixel text. anchor l/c/r on x; y is top. shadow=(color) draws 1px drop."""
    m = text_mask(txt, s)
    if anchor == "c": x -= m.width // 2
    elif anchor == "r": x -= m.width
    x, y = int(x), int(y)
    if bg is not None:
        ImageDraw.Draw(img).rectangle((x - pad, y - pad, x + m.width + pad - 1, y + m.height + pad - 1), fill=bg)
    if alpha < 1: m = m.point(lambda v: int(v * alpha))
    if shadow is not None:
        img.paste(Image.new("RGB", m.size, shadow), (x + s, y + s), m)
    img.paste(Image.new("RGB", m.size, col), (x, y), m)
    return m.width


def typed(txt, t, start, cps=18):
    n = int((t - start) * cps)
    return "" if n <= 0 else txt[:n]


# ------------------------------------------------------------------ helpers
def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def lerp(a, b, t): return a + (b - a) * t
def prog(t, a, d): return clamp((t - a) / d)
def ease(t): t = clamp(t); return t * t * (3 - 2 * t)
def ease_out(t): t = clamp(t); return 1 - (1 - t) ** 3
def mixc(c1, c2, t): return tuple(int(lerp(a, b, clamp(t))) for a, b in zip(c1, c2))
def blink(t, hz=2): return int(t * hz * 2) % 2 == 0


def dither_rect(d, box, col, density=0.5, seed=0):
    x0, y0, x1, y1 = [int(v) for v in box]
    for y in range(y0, y1):
        for x in range(x0, x1):
            if ((x + y) % 2 == 0 and density >= 0.5) or ((x * 7 + y * 13 + seed) % 4 == 0 and density < 0.5):
                d.point((x, y), fill=col)


def zoom_lowres(img, z, cx, cy):
    """Zoom low-res image by z around (cx, cy) using nearest (pixel-art zoom)."""
    if z <= 1.001: return img
    w, h = img.size
    nw, nh = w / z, h / z
    x0 = clamp(cx - nw / 2, 0, w - nw); y0 = clamp(cy - nh / 2, 0, h - nh)
    return img.crop((int(x0), int(y0), int(x0 + nw), int(y0 + nh))).resize((w, h), Image.NEAREST)


# ------------------------------------------------------------------ watermark & end card
WM_POS = [(0.75, 0.235), (0.27, 0.53), (0.74, 0.71), (0.28, 0.885)]


def logo_icon(s=4):
    """Pixel logo mask: '</>' inside a rounded badge outline (20x13 cells)."""
    lt = ["...#", "..#.", ".#..", "#...", ".#..", "..#.", "...#"]
    sl = ["...#", "...#", "..#.", "..#.", ".#..", ".#..", "#..."]
    gt = ["#...", ".#..", "..#.", "...#", "..#.", ".#..", "#..."]
    rows = ["." * 20] * 3 + [".." + l + ".." + m + ".." + r + ".." for l, m, r in zip(lt, sl, gt)] + ["." * 20] * 3
    rows = [list(r) for r in rows]
    for x in range(2, 18): rows[0][x] = rows[12][x] = "#"
    for y in range(2, 11): rows[y][0] = rows[y][19] = "#"
    for (x, y) in ((1, 1), (18, 1), (1, 11), (18, 11)): rows[y][x] = "#"
    m = Image.new("L", (20 * s, 13 * s), 0)
    d = ImageDraw.Draw(m)
    for y, row in enumerate(rows):
        for x, c in enumerate(row):
            if c == "#": d.rectangle((x * s, y * s, x * s + s - 1, y * s + s - 1), fill=255)
    return m


def watermark(img, t, total, alpha=0.55):
    """Stamp moving @NOTACODER.AI on the full-res frame (jumps every 5 s, like creator watermarks)."""
    i = int(t / 5.0) % len(WM_POS)
    fx, fy = WM_POS[i]
    s = 3
    m = text_mask(HANDLE, s)
    ic = logo_icon(2)
    x = int(fx * W - (m.width + ic.width + 12) / 2); y = int(fy * H)
    a = lambda mm: mm.point(lambda v: int(v * alpha))
    sh = Image.new("RGB", m.size, (0, 0, 0))
    img.paste(Image.new("RGB", ic.size, (0, 0, 0)), (x + 3, y - 6 + 3), a(ic))
    img.paste(Image.new("RGB", ic.size, (255, 255, 255)), (x, y - 6), a(ic))
    img.paste(sh, (x + ic.width + 12 + 3, y + 3), a(m))
    img.paste(Image.new("RGB", m.size, (255, 255, 255)), (x + ic.width + 12, y), a(m))


def end_card(img_full, k, sub="FOLLOW FOR MORE"):
    """Full-res end card overlay: darken + logo + handle. k = 0..1 fade."""
    dark = Image.new("RGB", (W, H), (8, 6, 14))
    out = Image.blend(img_full, dark, 0.92 * k)
    if k > 0.3:
        a = ease((k - 0.3) / 0.4)
        ic = logo_icon(12)
        col = mixc((8, 6, 14), (255, 140, 60), a)
        out.paste(Image.new("RGB", ic.size, col), (W // 2 - ic.width // 2, 700), ic)
        m = text_mask(HANDLE, 8)
        out.paste(Image.new("RGB", m.size, mixc((8, 6, 14), (255, 255, 255), a)), (W // 2 - m.width // 2, 920), m)
        m2 = text_mask(sub, 5)
        out.paste(Image.new("RGB", m2.size, mixc((8, 6, 14), (255, 200, 80), a)), (W // 2 - m2.width // 2, 1040), m2)
    return out


# ------------------------------------------------------------------ audio
def _t(d): return np.arange(int(d * SR)) / SR
def midi(n): return 440 * 2 ** ((n - 69) / 12)


def sq(f, d, duty=0.5, vib=0.0):
    t = _t(d)
    ph = np.cumsum(f * (1 + vib * np.sin(2 * np.pi * 6 * t))) / SR if vib else f * t
    return np.where((ph % 1) < duty, 1.0, -1.0)


def tri(f, d):
    t = _t(d); ph = (f * t) % 1
    return 4 * np.abs(ph - 0.5) - 1


def noise(d, seed=0):
    return np.random.default_rng(seed).uniform(-1, 1, int(d * SR))


def env(n, a=0.005, r=0.08, d=None):
    e = np.ones(n); na = max(1, int(a * SR)); nr = max(1, int(r * SR))
    e[:na] = np.linspace(0, 1, na)
    if nr < n: e[-nr:] *= np.linspace(1, 0, nr)
    if d: e *= np.exp(-np.arange(n) / SR * d)
    return e


def lp(x, k=0.15):
    """One-pole lowpass (k in 0..1, lower = darker)."""
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)):  # small buffers only
        acc += k * (x[i] - acc); y[i] = acc
    return y


def lp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** 4)
    return np.fft.irfft(X, len(x))


def hp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 - 1 / (1 + (f / cutoff) ** 4)
    return np.fft.irfft(X, len(x))


class Track:
    def __init__(self, dur):
        self.buf = np.zeros(int((dur + 2) * SR)); self.dur = dur

    def add(self, at, a, g=1.0):
        i = int(at * SR)
        if i < 0: a = a[-i:]; i = 0
        seg = self.buf[i:i + len(a)]; seg += a[: len(seg)] * g

    def out(self):
        b = self.buf[: int(self.dur * SR)]
        return b / max(1e-9, np.abs(b).max()) * 0.9


def chiptune(dur, bpm=128, root=57, prog_=((0, 3, 7), (-4, 0, 3), (3, 7, 10), (-2, 2, 5)), lead=None,
             mood="up", drums=True, seed=1):
    """Square-lead/triangle-bass chiptune loop. prog_ = chord offsets per bar (minor-ish by default)."""
    tr = Track(dur); beat = 60 / bpm; bar = 4 * beat; rng = random.Random(seed)
    nb = int(dur / bar) + 1
    if lead is None:  # generate a hooky 2-bar motif from chord tones, repeated with variation
        motif = [rng.choice([0, 1, 2, 3, 2, 1]) for _ in range(8)]
    for b in range(nb):
        ch = prog_[b % len(prog_)]; s0 = b * bar
        for k in range(8):  # bass 8ths (triangle)
            n = root - 12 + ch[0] + (12 if k % 2 else 0)
            tr.add(s0 + k * beat / 2, tri(midi(n), beat / 2 * 0.9) * env(int(beat / 2 * 0.9 * SR), r=0.02) * 0.33)
        for k in range(16):  # arp 16ths (25% duty, quiet)
            n = root + 12 + ch[k % 3] + (12 if (k // 3) % 2 and mood == "up" else 0)
            tr.add(s0 + k * beat / 4, sq(midi(n), beat / 4 * 0.8, 0.25) * env(int(beat / 4 * 0.8 * SR), r=0.02) * 0.06)
        if b % 8 >= 2 or mood != "up":  # lead enters after 2 bars
            for k in range(8):
                if lead is None:
                    idx = motif[(k + (b % 2) * 3) % 8]
                    if (k + b) % 5 == 4: continue
                    n = root + 12 + list(ch)[idx % 3] + (12 if idx == 3 else 0)
                    L = beat / 2 * (2 if k % 4 == 3 else 0.9)
                    tr.add(s0 + k * beat / 2, sq(midi(n), L, 0.5, vib=0.004) * env(int(L * SR), a=0.004, r=0.05) * 0.11)
        if drums:
            for k in range(16):
                at = s0 + k * beat / 4
                if k in (0, 8) or (k == 10 and mood == "up"):
                    kt = _t(0.18); kick = np.sin(2 * np.pi * np.cumsum(150 * np.exp(-kt * 30) + 45) / SR) * np.exp(-kt * 14)
                    tr.add(at, kick, 0.55)
                if k in (4, 12):
                    tr.add(at, noise(0.12, k + b) * env(int(0.12 * SR), d=25), 0.25)
                if k % 2 == 0:
                    tr.add(at, hp_fast(noise(0.03, k), 7000) * env(int(0.03 * SR), d=120), 0.12)
    b = tr.buf[: int(dur * SR)]
    return b


def lofi(dur, bpm=84, seed=2):
    """Lo-fi hip hop: swung drums, warm electric-piano 7th chords, vinyl crackle."""
    tr = Track(dur); beat = 60 / bpm; bar = 4 * beat
    chords = [(57, 60, 64, 67), (53, 57, 60, 64), (55, 59, 62, 65), (52, 55, 59, 62)]  # Am7 Fmaj7 G7 Em7
    for b in range(int(dur / bar) + 1):
        s0 = b * bar; ch = chords[b % 4]
        L = bar * 0.98; t = _t(L)
        ep = sum(np.sin(2 * np.pi * midi(n) * t) * (1 + 0.3 * np.sin(2 * np.pi * 2 * midi(n) * t)) for n in ch)
        ep *= np.exp(-t * 0.9) * env(len(t), a=0.01, r=0.2) * 0.07
        tr.add(s0, ep)
        tr.add(s0 + beat * 2.5, ep[: int(beat * 1.4 * SR)] * 0.6)
        bt = _t(bar * 0.9); tr.add(s0, np.sin(2 * np.pi * midi(ch[0] - 24) * bt) * env(len(bt), r=0.3) * 0.22)
        for k, (pos, kind) in enumerate([(0, "k"), (1, "s"), (1.75, "k"), (2.25, "k"), (3, "s")]):
            at = s0 + pos * beat
            if kind == "k":
                kt = _t(0.3); tr.add(at, np.sin(2 * np.pi * np.cumsum(110 * np.exp(-kt * 20) + 48) / SR) * np.exp(-kt * 9), 0.6)
            else:
                tr.add(at, lp_fast(noise(0.2, b * 7 + k), 3500) * env(int(0.2 * SR), d=14), 0.35)
        for k in range(8):
            sw = 0.12 * beat if k % 2 else 0
            tr.add(s0 + k * beat / 2 + sw, hp_fast(noise(0.04, k + b), 6000) * env(int(0.04 * SR), d=80), 0.08)
    out = tr.buf[: int(dur * SR)]
    crackle = (np.random.default_rng(seed).random(len(out)) > 0.9993) * np.random.default_rng(seed + 1).uniform(-0.3, 0.3, len(out))
    return lp_fast(out, 5000) + crackle * 0.3 + lp_fast(noise(dur, 9), 1500)[: len(out)] * 0.01


SFX_CACHE = {}
def sfx(name):
    if name in SFX_CACHE: return SFX_CACHE[name]
    if name == "blip":   a = sq(midi(84), 0.06, 0.5) * env(int(0.06 * SR), r=0.02) * 0.35
    elif name == "blip2": a = np.concatenate([sq(midi(79), 0.04), sq(midi(91), 0.06)]) * 0.3
    elif name == "select": a = np.concatenate([sq(midi(72), 0.05, .25), sq(midi(79), 0.05, .25), sq(midi(84), 0.1, .25)]) * 0.3
    elif name == "coin": a = np.concatenate([sq(midi(83), 0.07), sq(midi(88), 0.25) * env(int(0.25 * SR), d=8)]) * 0.3
    elif name == "power":
        a = np.concatenate([sq(midi(60 + i), 0.035, 0.5) for i in range(0, 25, 2)]) * 0.28
    elif name == "down":
        a = np.concatenate([sq(midi(76 - i), 0.05, 0.5) for i in range(0, 20, 2)]) * 0.28
    elif name == "hit":
        a = noise(0.25, 3) * env(int(0.25 * SR), d=18) * 0.6
        kt = _t(0.25); a += np.sin(2 * np.pi * np.cumsum(200 * np.exp(-kt * 25) + 40) / SR) * np.exp(-kt * 10) * 0.7
    elif name == "rewind":
        t = _t(0.9); f = 900 - 700 * t / 0.9 + 120 * np.sin(2 * np.pi * 14 * t)
        a = sq(1, 0.9) * 0; a = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.18 + hp_fast(noise(0.9, 5), 3000) * 0.12
        a *= env(len(a), a=0.02, r=0.1)
    elif name == "whoosh":
        t = _t(0.5); a = lp_fast(noise(0.5, 4), 2500) * np.sin(np.pi * t / 0.5) ** 2 * 1.4
    elif name == "zoom":
        t = _t(0.6); f = 200 + 1600 * (t / 0.6) ** 2
        a = (np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.15 + lp_fast(noise(0.6, 8), 4000) * 0.5) * (t / 0.6)
    elif name == "glitch":
        parts = [sq(random.Random(i).choice([200, 400, 800, 1600, 120]), 0.03, 0.3) * 0.3 for i in range(10)]
        a = np.concatenate(parts) + noise(0.3, 6)[: 10 * int(0.03 * SR)] * 0.15
    elif name == "type":
        a = hp_fast(noise(0.03, 11), 2500) * env(int(0.03 * SR), d=150) * 0.4
    elif name == "tick":
        a = sq(midi(96), 0.015, 0.5) * 0.15
    elif name == "buzz":
        t = _t(0.5); a = sq(140, 0.5, 0.5) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 9 * t))) * 0.16
    elif name == "gameover":
        notes = [(67, .25), (66, .25), (65, .25), (64, .7)]
        a = np.concatenate([sq(midi(n), d, 0.5, vib=0.01) * env(int(d * SR), r=0.05) for n, d in notes]) * 0.25
    elif name == "clear":
        notes = [(72, .1), (76, .1), (79, .1), (84, .3), (79, .1), (84, .45)]
        a = np.concatenate([sq(midi(n), d, 0.5) * env(int(d * SR), r=0.03) for n, d in notes]) * 0.25
    elif name == "slot":
        a = np.concatenate([sq(midi(72 + (i % 3) * 4), 0.04, 0.25) * env(int(0.04 * SR), r=0.01) for i in range(24)]) * 0.2
    elif name == "heart":
        kt = _t(0.12); b1 = np.sin(2 * np.pi * 60 * kt) * np.exp(-kt * 30)
        a = np.concatenate([b1, np.zeros(int(0.1 * SR)), b1 * 0.7]) * 0.8
    elif name == "spark":
        a = hp_fast(noise(0.35, 12), 4000) * env(int(0.35 * SR), d=10) * 0.35 + sq(midi(100), 0.35, .1) * env(int(.35 * SR), d=20) * 0.08
    elif name == "grind":
        t = _t(1.4); a = hp_fast(noise(1.4, 13), 1800) * (0.6 + 0.4 * np.sin(2 * np.pi * 37 * t)) * env(len(t), a=0.02, r=0.2) * 0.35
    elif name == "clack":
        a = hp_fast(noise(0.08, 14), 800) * env(int(0.08 * SR), d=60) * 0.9
        kt = _t(0.15); a = np.concatenate([a, np.zeros(1)]); a2 = np.sin(2 * np.pi * 180 * kt) * np.exp(-kt * 40) * 0.6
        a = np.pad(a, (0, max(0, len(a2) - len(a)))); a[: len(a2)] += a2
    elif name == "roll":
        t = _t(1.0); a = lp_fast(noise(1.0, 15), 900) * 0.5 * (1 + 0.2 * np.sin(2 * np.pi * 11 * t))
    elif name == "land":
        kt = _t(0.3); a = np.sin(2 * np.pi * np.cumsum(120 * np.exp(-kt * 20) + 40) / SR) * np.exp(-kt * 12) * 0.8 + \
            lp_fast(noise(0.3, 16), 2500) * env(int(0.3 * SR), d=20) * 0.5
    elif name == "city":
        a = lp_fast(noise(3.0, 17), 600) * 0.25
    else: raise KeyError(name)
    SFX_CACHE[name] = a
    return a


# ------------------------------------------------------------------ render
class Clip:
    def __init__(self, name, dur, frame_fn, lw, lh, out_dir, end_at=None, end_sub="FOLLOW FOR MORE"):
        self.name, self.dur, self.fn, self.lw, self.lh = name, dur, frame_fn, lw, lh
        self.out_dir = os.path.abspath(out_dir); os.makedirs(self.out_dir, exist_ok=True)
        self.end_at = end_at if end_at is not None else dur - 2.5
        self.end_sub = end_sub

    def frame(self, fi):
        t = fi / FPS
        low = self.fn(t)
        img = low.resize((W, H), Image.NEAREST) if low.size != (W, H) else low
        if t >= self.end_at:
            img = end_card(img, prog(t, self.end_at, 0.6), self.end_sub)
        else:
            watermark(img, t, self.dur)
        return img

    def _chunk(self, a, b, path):
        p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                              "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "18",
                              "-pix_fmt", "yuv420p", path], stdin=subprocess.PIPE)
        for fi in range(a, b):
            p.stdin.write(self.frame(fi).tobytes())
        p.stdin.close(); p.wait()

    def stills(self, times):
        paths = []
        for tt in times:
            p = os.path.join(self.out_dir, f"_still_{tt:05.1f}.png"); self.frame(int(tt * FPS)).save(p); paths.append(p)
        return paths

    def render(self, audio, workers=4):
        import soundfile as sf
        ap = os.path.join(self.out_dir, "_mix.wav"); sf.write(ap, audio, SR)
        n = int(self.dur * FPS); step = math.ceil(n / workers); procs, parts = [], []
        for k in range(workers):
            path = os.path.join(self.out_dir, f"_part{k}.mp4"); parts.append(path)
            pr = Process(target=self._chunk, args=(k * step, min(n, (k + 1) * step), path)); pr.start(); procs.append(pr)
        for pr in procs: pr.join()
        lst = os.path.join(self.out_dir, "_parts.txt")
        open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
        out = os.path.join(self.out_dir, f"{self.name}.mp4")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-i", ap,
                        "-c:v", "copy", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:a", "aac", "-b:a", "192k",
                        "-ar", "48000", "-shortest", "-movflags", "+faststart",
                        "-metadata", "title=" + self.name.replace("_", " "), "-metadata", "artist=notacoder.ai",
                        "-metadata", "copyright=(c) notacoder.ai - original animation, do not repost",
                        "-metadata", "comment=Made by @notacoder.ai", out], check=True)
        for p in parts + [lst, ap]: os.remove(p)
        return out
