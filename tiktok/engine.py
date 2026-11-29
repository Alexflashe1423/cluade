"""Tiny animation engine for vertical (1080x1920) TikTok explainer videos.

Pipeline: Kokoro voiceover per segment -> timeline -> PIL frames (4 processes)
-> ffmpeg chunks -> concat -> mux with mixed audio (voice + synth SFX + music).
"""
import math, os, random, subprocess, sys, functools, json
from multiprocessing import Process
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS, SR = 1080, 1920, 30, 24000
HERE = os.path.dirname(os.path.abspath(__file__))
TTS_DIR = os.environ.get("TTS_DIR", os.path.join(HERE, "tts"))

# ---------------------------------------------------------------- palette
BG1 = (20, 18, 32); BG2 = (44, 26, 58)
PANEL = (36, 33, 50); PANEL2 = (52, 48, 70)
WHITE = (247, 245, 252); GREY = (160, 155, 175); DIM = (110, 105, 128)
ORANGE = (240, 128, 74); YELLOW = (255, 214, 10); GREEN = (80, 220, 130)
RED = (245, 80, 80); TEAL = (70, 210, 220); PINK = (255, 105, 180); BLUE = (90, 140, 255)
BLACK = (0, 0, 0)

FD = "/usr/share/fonts/opentype/inter/"
WEIGHTS = {"black": "InterDisplay-Black.otf", "xbold": "InterDisplay-ExtraBold.otf",
           "bold": "Inter-Bold.otf", "semi": "Inter-SemiBold.otf", "reg": "Inter-Medium.otf"}
EMOJI_FONT = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf"


@functools.lru_cache(maxsize=256)
def font(size, weight="black"):
    if weight == "mono":
        return ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf", size)
    return ImageFont.truetype(FD + WEIGHTS[weight], size)


# ---------------------------------------------------------------- easing
def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def lerp(a, b, t): return a + (b - a) * t
def ease_out(t): t = clamp(t); return 1 - (1 - t) ** 3
def ease_in_out(t): t = clamp(t); return t * t * (3 - 2 * t)
def back_out(t, s=2.2):
    t = clamp(t); t -= 1
    return t * t * ((s + 1) * t + s) + 1
def prog(t, start, dur): return clamp((t - start) / dur)
def pop(t, start, dur=0.38): return back_out(prog(t, start, dur)) if t >= start else 0.0
def mix(c1, c2, t): return tuple(int(lerp(a, b, clamp(t))) for a, b in zip(c1, c2))


# ---------------------------------------------------------------- text & sprites
@functools.lru_cache(maxsize=512)
def text_sprite(txt, size, color, weight="black", stroke=0, stroke_color=BLACK):
    f = font(size, weight)
    l, t, r, b = f.getbbox(txt, stroke_width=stroke)
    im = Image.new("RGBA", (r - l + 8, b - t + 8), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((4 - l, 4 - t), txt, font=f, fill=color,
                            stroke_width=stroke, stroke_fill=stroke_color)
    return im


@functools.lru_cache(maxsize=128)
def emoji_sprite(ch, px):
    f = ImageFont.truetype(EMOJI_FONT, 109)
    im = Image.new("RGBA", (160, 160), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((8, 8), ch, font=f, embedded_color=True)
    im = im.crop(im.getbbox() or (0, 0, 1, 1))
    return im.resize((px, int(px * im.height / im.width)), Image.LANCZOS)


def place(canvas, sprite, cx, cy, scale=1.0, alpha=1.0, rot=0.0):
    """Paste an RGBA sprite centred at (cx, cy) with scale / alpha / rotation."""
    if scale <= 0.01 or alpha <= 0.01:
        return
    im = sprite
    if abs(scale - 1) > 0.01:
        im = im.resize((max(1, int(im.width * scale)), max(1, int(im.height * scale))), Image.BILINEAR)
    if abs(rot) > 0.1:
        im = im.rotate(rot, resample=Image.BICUBIC, expand=True)
    if alpha < 0.99:
        a = im.getchannel("A").point(lambda v: int(v * alpha))
        im = im.copy(); im.putalpha(a)
    canvas.paste(im, (int(cx - im.width / 2), int(cy - im.height / 2)), im)


def wrap(txt, f, maxw):
    out = []
    for para in txt.split("\n"):
        line = ""
        for w in para.split(" "):
            test = (line + " " + w).strip()
            if f.getlength(test) <= maxw or not line:
                line = test
            else:
                out.append(line); line = w
        out.append(line)
    return out


@functools.lru_cache(maxsize=256)
def rrect_sprite(w, h, r, fill, outline=None, width=0, shadow=False):
    pad = 30 if shadow else 0
    im = Image.new("RGBA", (w + 2 * pad, h + 2 * pad), (0, 0, 0, 0))
    if shadow:
        sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(sh).rounded_rectangle((pad, pad + 12, pad + w, pad + h + 12), r, fill=(0, 0, 0, 120))
        im = sh.filter(ImageFilter.GaussianBlur(14))
    ImageDraw.Draw(im).rounded_rectangle((pad, pad, pad + w - 1, pad + h - 1), r, fill=fill,
                                         outline=outline, width=width)
    return im


def card(canvas, cx, cy, w, h, fill=PANEL, r=34, scale=1, alpha=1, rot=0, outline=None, width=0, shadow=True):
    place(canvas, rrect_sprite(int(w), int(h), r, fill, outline, width, shadow), cx, cy, scale, alpha, rot)


def text_block(txt, size, color, maxw, weight="bold", align="center", spacing=1.18):
    f = font(size, weight)
    lines = wrap(txt, f, maxw)
    lh = int(size * spacing)
    im = Image.new("RGBA", (int(maxw) + 10, lh * len(lines) + 10), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for i, ln in enumerate(lines):
        x = 5 if align == "left" else 5 + (maxw - f.getlength(ln)) / 2
        d.text((x, 5 + i * lh), ln, font=f, fill=color)
    return im


text_block = functools.lru_cache(maxsize=256)(text_block)


# ---------------------------------------------------------------- background
@functools.lru_cache(maxsize=1)
def bg_base():
    g = np.linspace(0, 1, H)[:, None, None]
    arr = (np.array(BG1) * (1 - g) + np.array(BG2) * g) * np.ones((1, W, 1))
    im = Image.fromarray(arr.astype(np.uint8), "RGB")
    d = ImageDraw.Draw(im)
    for x in range(0, W, 60):  # faint dot grid
        for y in range(0, H, 60):
            d.point((x, y), fill=(70, 62, 92))
    return im


@functools.lru_cache(maxsize=4)
def blob(color, r):
    im = Image.new("RGBA", (r * 4, r * 4), (0, 0, 0, 0))
    ImageDraw.Draw(im).ellipse((r, r, 3 * r, 3 * r), fill=color + (70,))
    return im.filter(ImageFilter.GaussianBlur(r * 0.45))


def background(t, accent=ORANGE):
    im = bg_base().copy()
    for i, (col, r, sx, sy) in enumerate([(accent, 260, 0.13, 0.09), (TEAL, 220, 0.08, 0.12), (PINK, 200, 0.1, 0.07)]):
        b = blob(col, r)
        x = W * (0.5 + 0.42 * math.sin(t * sx * 2 + i * 2.1))
        y = H * (0.35 + 0.3 * math.cos(t * sy * 2 + i * 1.3))
        im.paste(b, (int(x - b.width / 2), int(y - b.height / 2)), b)
    return im


# ---------------------------------------------------------------- narrator
def _narrator_img(t, talk, wave, look, blink, hype):
    S = 2  # supersample
    im = Image.new("RGBA", (440 * S, 560 * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    def E(box, **kw): d.ellipse([v * S for v in box], **kw)
    def R(box, r, **kw): d.rounded_rectangle([v * S for v in box], r * S, **kw)
    SKIN = (226, 170, 128); HAIR = (46, 30, 28); HOOD = ORANGE; SHADE = (205, 105, 58)
    E((40, 60, 400, 470), fill=HAIR)                       # back hair
    R((50, 390, 390, 640), 120, fill=HOOD)                 # body
    R((175, 330, 265, 420), 30, fill=(205, 150, 110))      # neck
    d.polygon([(150 * S, 395 * S), (220 * S, 450 * S), (290 * S, 395 * S)], fill=SHADE)
    d.line([(195 * S, 440 * S), (190 * S, 520 * S)], fill=WHITE, width=6 * S)
    d.line([(245 * S, 440 * S), (250 * S, 520 * S)], fill=WHITE, width=6 * S)
    if wave > 0:  # raised waving arm
        ang = math.radians(-20 + 22 * math.sin(t * 14))
        sx, sy = 360, 470
        ex, ey = sx + 60, sy - 150 * wave
        hx, hy = ex + 40 * math.sin(ang), ey - 40 * math.cos(ang)
        d.line([(sx * S, sy * S), (ex * S, ey * S)], fill=HOOD, width=58 * S)
        E((hx - 34, hy - 34, hx + 34, hy + 34), fill=SKIN)
    E((95, 70, 345, 360), fill=SKIN)                       # face
    d.pieslice([85 * S, 40 * S, 355 * S, 290 * S], 180, 360, fill=HAIR)  # bangs
    d.polygon([(90 * S, 165 * S), (150 * S, 120 * S), (130 * S, 200 * S)], fill=HAIR)
    d.polygon([(350 * S, 165 * S), (290 * S, 120 * S), (310 * S, 200 * S)], fill=HAIR)
    lx, ly = look
    brow = 8 + 10 * hype
    for ex in (170, 270):
        if blink:
            d.line([((ex - 24) * S, 225 * S), ((ex + 24) * S, 225 * S)], fill=HAIR, width=7 * S)
        else:
            E((ex - 26, 198, ex + 26, 252), fill=WHITE)
            E((ex - 14 + lx, 210 + ly, ex + 14 + lx, 240 + ly), fill=(40, 28, 30))
            E((ex - 5 + lx, 214 + ly, ex + 3 + lx, 222 + ly), fill=WHITE)
        d.arc([(ex - 30) * S, (176 - brow) * S, (ex + 30) * S, (206 - brow) * S], 200, 340, fill=HAIR, width=8 * S)
    E((128, 262, 168, 290), fill=(240, 130, 130, 140))     # cheeks
    E((272, 262, 312, 290), fill=(240, 130, 130, 140))
    o = clamp(talk)
    if o < 0.08:
        d.arc([180 * S, 262 * S, 260 * S, 312 * S], 20, 160, fill=(120, 40, 40), width=7 * S)
    else:
        mh = 10 + 46 * o
        E((220 - 30 - 6 * o, 288 - mh / 2, 220 + 30 + 6 * o, 288 + mh / 2), fill=(110, 30, 40))
        E((200, 288 + mh / 2 - 16 * o - 4, 240, 288 + mh / 2 + 2), fill=(230, 110, 120))
    return im.resize((440, 560), Image.LANCZOS)


class Narrator:
    def __init__(self, env):
        self.env = env  # per-frame mouth openness array

    def sprite(self, fi, t, wave=0.0, hype=0.0):
        talk = self.env[fi] if fi < len(self.env) else 0
        blink = (t % 3.7) < 0.12
        look = (6 * math.sin(t * 0.9), 2 * math.sin(t * 1.3))
        return _narrator_img(t, talk, wave, look, blink, hype)


# ---------------------------------------------------------------- chat mockup
def chat_panel(canvas, x, y, w, h, msgs, t, title="AI Chat", fsize=38):
    """msgs: list of dicts {role, text, start, cps (chars/sec, None=instant), color?}."""
    panel = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(panel).rounded_rectangle((0, 0, w - 1, h - 1), 40, fill=PANEL, outline=PANEL2, width=3)
    d = ImageDraw.Draw(panel)
    d.rounded_rectangle((0, 0, w - 1, 96), 40, fill=PANEL2)
    d.rectangle((0, 60, w - 1, 96), fill=PANEL2)
    for i, c in enumerate((RED, YELLOW, GREEN)):
        d.ellipse((30 + i * 38, 36, 54 + i * 38, 60), fill=c)
    d.text((w / 2, 48), title, font=font(34, "bold"), fill=WHITE, anchor="mm")
    f = font(fsize, "semi")
    bw = int(w * 0.8)
    items = []
    for m in msgs:
        if t < m["start"]:
            continue
        el = t - m["start"]
        txt = m["text"]
        if m.get("cps"):
            n = int(el * m["cps"])
            typing_dots = m["role"] == "ai" and n == 0
            txt = txt[:n] if n < len(txt) else txt
        else:
            typing_dots = False
        if m["role"] == "ai" and m.get("think", 0) and el < m["think"]:
            typing_dots, txt = True, ""
        elif m["role"] == "ai" and m.get("think", 0) and m.get("cps"):
            n = int((el - m["think"]) * m["cps"]); txt = m["text"][:n]
        items.append((m, txt, typing_dots, el))
    blocks = []
    for m, txt, dots, el in items:
        lines = wrap(txt, f, bw - 56) if txt else [""]
        bh = int(len(lines) * fsize * 1.28) + 44 if not dots else 90
        blocks.append((m, lines, dots, bh, el))
    total = sum(b[3] + 26 for b in blocks)
    avail = h - 130
    yy = 120 - max(0, total - avail)
    for m, lines, dots, bh, el in blocks:
        user = m["role"] == "user"
        fill = m.get("color", ORANGE if user else PANEL2)
        tw = max([f.getlength(l) for l in lines] + [60]) + 56 if not dots else 150
        bx = w - 30 - tw if user else 30
        a = ease_out(el / 0.25)
        oy = int((1 - a) * 30)
        if yy + bh > 100:
            d.rounded_rectangle((bx, yy + oy, bx + tw, yy + bh + oy), 30, fill=fill)
            if dots:
                for k in range(3):
                    r = 9 + 4 * max(0, math.sin(t * 9 - k * 0.9))
                    cx = bx + 45 + k * 32
                    d.ellipse((cx - r, yy + 45 - r + oy, cx + r, yy + 45 + r + oy), fill=GREY)
            else:
                for i, l in enumerate(lines):
                    d.text((bx + 28, yy + 22 + i * fsize * 1.28 + oy), l, font=f,
                           fill=(25, 18, 18) if user else WHITE)
        yy += bh + 26
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), 40, fill=255)
    panel.putalpha(Image.composite(panel.getchannel("A"), Image.new("L", (w, h), 0), mask))
    sh = rrect_sprite(w, h, 40, (0, 0, 0, 0), shadow=True)
    canvas.paste(sh, (x - 30, y - 30), sh)
    canvas.paste(panel, (x, y), panel)


# ---------------------------------------------------------------- frame context
class Ctx:
    def __init__(self, img, t, dur, gt, fi):
        self.img, self.t, self.dur, self.gt, self.fi = img, t, dur, gt, fi
        self.d = ImageDraw.Draw(img)
        self.shake = 0.0; self.zoom = 1.0; self.flash = 0.0
        self.narr = "corner"; self.wave = 0.0; self.hype = 0.0; self.captions = True

    def w(self, at, off=0.0):
        return word_at(self.seg, at) + off

    def text(self, txt, size, color, cx, cy, scale=1, alpha=1, rot=0, weight="black", stroke=0, stroke_color=BLACK):
        place(self.img, text_sprite(txt, size, color, weight, stroke, stroke_color), cx, cy, scale, alpha, rot)

    def emoji(self, ch, px, cx, cy, scale=1, alpha=1, rot=0):
        place(self.img, emoji_sprite(ch, px), cx, cy, scale, alpha, rot)

    def block(self, txt, size, color, cx, cy, maxw, scale=1, alpha=1, weight="bold", align="center"):
        place(self.img, text_block(txt, size, color, maxw, weight, align), cx, cy, scale, alpha)


def word_at(seg, at):
    """Local time (s) within a segment: float as-is, or a word ("word" / "word#2") from the voiceover."""
    if isinstance(at, tuple):
        return word_at(seg, at[0]) + at[1]
    if not isinstance(at, str):
        return at
    key, _, nth = at.partition("#"); nth = int(nth or 1)
    k = 0
    for w, a, b in seg["words"]:
        if w.strip(".,!?:;\"'").lower() == key.lower():
            k += 1
            if k == nth:
                return a - seg["start"]
    raise KeyError(f"word {at!r} not in {seg.get('say')!r}")


# ---------------------------------------------------------------- audio synthesis
def _t(d): return np.arange(int(d * SR)) / SR
def _band_noise(n, lo, hi, rng):
    x = rng.standard_normal(n); X = np.fft.rfft(x); fr = np.fft.rfftfreq(n, 1 / SR)
    X[(fr < lo) | (fr > hi)] = 0; y = np.fft.irfft(X, n); return y / (np.abs(y).max() + 1e-9)


def sfx(name, rng=None):
    rng = rng or np.random.default_rng(7)
    if name == "whoosh":
        d = 0.45; t = _t(d); n = len(t)
        y = _band_noise(n, 300, 5000, rng) * np.sin(np.pi * t / d) ** 2
        return 0.55 * y
    if name == "boom":
        d = 1.1; t = _t(d); f = 70 * np.exp(-t * 3) + 32
        y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 3.2)
        y += 0.35 * _band_noise(len(t), 50, 2000, rng) * np.exp(-t * 18)
        return 0.95 * np.tanh(2.2 * y)
    if name == "hit":
        d = 0.5; t = _t(d); f = 120 * np.exp(-t * 10) + 45
        y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8) + 0.5 * _band_noise(len(t), 200, 6000, rng) * np.exp(-t * 30)
        return 0.85 * np.tanh(2 * y)
    if name == "pop":
        d = 0.12; t = _t(d); f = np.linspace(500, 1100, len(t))
        return 0.5 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 30)
    if name == "ding":
        d = 1.0; t = _t(d)
        return 0.35 * (np.sin(2 * np.pi * 1318 * t) + 0.5 * np.sin(2 * np.pi * 2637 * t) + 0.3 * np.sin(2 * np.pi * 1975 * t)) * np.exp(-t * 4.5)
    if name == "click":
        d = 0.025; t = _t(d)
        return 0.22 * _band_noise(len(t), 2000, 9000, rng) * np.exp(-t * 200)
    if name == "riser":
        d = 1.2; t = _t(d); f = 200 + 1400 * (t / d) ** 2
        y = 0.25 * np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.35 * _band_noise(len(t), 800, 8000, rng)
        return 0.5 * y * (t / d) ** 1.5
    if name == "fail":
        parts = []
        for f0, f1 in ((392, 370), (370, 349), (349, 262)):
            dd = 0.32 if f1 != 262 else 0.75; t = _t(dd)
            f = np.linspace(f0, f1, len(t)) * (1 + 0.02 * np.sin(2 * np.pi * 6 * t))
            ph = 2 * np.pi * np.cumsum(f) / SR
            parts.append((np.sign(np.sin(ph)) * 0.25 + np.sin(ph) * 0.5) * np.minimum(1, (dd - t) * 8))
        return 0.32 * np.concatenate(parts)
    if name == "success":
        out = []
        for i, f0 in enumerate((523, 659, 784, 1047)):
            t = _t(0.11 if i < 3 else 0.5)
            out.append(np.sin(2 * np.pi * f0 * t) * np.exp(-t * (14 if i < 3 else 5)))
        return 0.35 * np.concatenate(out)
    if name == "scratch":
        d = 0.38; t = _t(d); n = len(t)
        y = _band_noise(n, 300, 4000, rng) * (0.5 + 0.5 * np.sin(2 * np.pi * (6 + 20 * t) * t)) * np.exp(-t * 3)
        return 0.6 * y
    if name == "stamp":
        a = sfx("hit", rng); return a
    if name == "cash":
        d = 0.6; t = _t(d)
        y = (np.sin(2 * np.pi * 2093 * t) + np.sin(2 * np.pi * 2637 * t)) * np.exp(-t * 7)
        y[: int(0.05 * SR)] += _band_noise(int(0.05 * SR), 3000, 10000, rng) * 0.6
        return 0.3 * y
    raise KeyError(name)


def music(dur, bpm=100, seed=1):
    beat = 60 / bpm
    out = np.zeros(int((dur + 1) * SR))
    chords = [(220, 261.6, 329.6), (174.6, 220, 261.6), (261.6, 329.6, 392), (196, 246.9, 293.7)]
    bar = 4 * beat
    rng = np.random.default_rng(seed)
    nb = int(dur / bar) + 1
    for b in range(nb):
        s0 = b * bar
        ch = chords[b % 4]
        t = _t(bar); env = np.minimum(1, t * 4) * np.minimum(1, (bar - t) * 3)
        pad = sum(np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t) for f in ch) * env * 0.05
        bass = np.sin(2 * np.pi * ch[0] / 2 * t) * 0.10 * env
        i0 = int(s0 * SR); seg = out[i0:i0 + len(t)]; seg += (pad + bass)[: len(seg)]
        for k in range(8):
            ts = s0 + k * beat / 2; i = int(ts * SR)
            if k % 4 == 0 or k == 6:
                kt = _t(0.3); kk = np.sin(2 * np.pi * np.cumsum(110 * np.exp(-kt * 25) + 45) / SR) * np.exp(-kt * 12) * 0.35
            elif k % 4 == 2:
                kt = _t(0.18); kk = _band_noise(len(kt), 1500, 8000, rng) * np.exp(-kt * 22) * 0.14
            else:
                kk = np.zeros(1)
            hk = _band_noise(int(0.04 * SR), 6000, 11000, rng) * np.exp(-_t(0.04) * 90) * 0.05
            seg = out[i:i + len(kk)]; seg += kk[: len(seg)]
            seg = out[i:i + len(hk)]; seg += hk[: len(seg)]
    return out[: int(dur * SR)]


# ---------------------------------------------------------------- TTS
_kokoro = None
def tts(text, path, voice="af_heart", speed=1.12):
    global _kokoro
    if os.path.exists(path):
        import soundfile as sf
        a, _ = sf.read(path); return a
    if _kokoro is None:
        from kokoro_onnx import Kokoro
        _kokoro = Kokoro(os.path.join(TTS_DIR, "kokoro.onnx"), os.path.join(TTS_DIR, "voices.bin"))
    a, sr = _kokoro.create(text, voice=voice, speed=speed, lang="en-us")
    assert sr == SR
    import soundfile as sf
    sf.write(path, a, SR)
    return a


# ---------------------------------------------------------------- captions
def word_times(text, start, dur):
    words = text.split()
    wts = [len(w) + (5 if w[-1] in ".?!" else 3 if w[-1] in ",:;" else 1) for w in words]
    tot = sum(wts); out = []; acc = start
    for w, k in zip(words, wts):
        d = dur * k / tot; out.append((w, acc, acc + d)); acc += d
    return out


def chunk_words(wt, maxc=16, maxw=3):
    chunks, cur = [], []
    for w in wt:
        cur.append(w)
        if len(cur) >= maxw or sum(len(x[0]) + 1 for x in cur) > maxc or w[0][-1] in ".?!,":
            chunks.append(cur); cur = []
    if cur: chunks.append(cur)
    return chunks


EMPH = {"stop", "wrong", "never", "one", "this", "free", "same", "everything", "roast", "brutal", "a", "b", "ten", "seconds", "minutes"}

def draw_captions(img, chunks, gt, y=1265):
    for ch in chunks:
        if ch[0][1] <= gt < ch[-1][2] + 0.05:
            f = font(84, "black")
            ws = [w for w, _, _ in ch]
            widths = [f.getlength(w) + 34 for w in ws]
            x = W / 2 - sum(widths) / 2
            age = gt - ch[0][1]
            s0 = 0.85 + 0.15 * back_out(age / 0.18)
            for (w, a, b), wd in zip(ch, widths):
                cur = a <= gt < b + 0.03
                key = w.strip(".,!?:;\"'").lower()
                col = YELLOW if cur else (ORANGE if key in EMPH else WHITE)
                sc = s0 * (1.12 if cur else 1)
                spr = text_sprite(w, 84, col, "black", 9, BLACK)
                place(img, spr, x + (wd - 34) / 2, y - (6 if cur else 0), sc)
                x += wd
            return


# ---------------------------------------------------------------- build
class Video:
    def __init__(self, name, segments, accent=ORANGE, tag="AI TIP", voice="af_heart", speed=1.12):
        self.name, self.segs, self.accent, self.tag = name, segments, accent, tag
        self.voice, self.speed = voice, speed
        self.out_dir = os.path.join(HERE, name); os.makedirs(self.out_dir, exist_ok=True)

    def prepare(self):
        t = 0.0; self.voice_tracks = []; self.chunks = []
        for i, s in enumerate(self.segs):
            a = tts(s["say"], os.path.join(self.out_dir, f"vo_{i:02d}.wav"), self.voice, s.get("speed", self.speed))
            lead = s.get("lead", 0.15)
            s["start"] = t; s["vo_start"] = t + lead; s["vo_dur"] = len(a) / SR
            s["dur"] = max(s.get("min", 0), lead + len(a) / SR + s.get("pad", 0.35))
            self.voice_tracks.append((s["vo_start"], a))
            wt = word_times(s.get("cap", s["say"]), s["vo_start"] + 0.05, s["vo_dur"] - 0.15)
            s["words"] = wt
            self.chunks += chunk_words(wt)
            t += s["dur"]
        self.total = t
        self.nframes = int(math.ceil(t * FPS))
        # mouth envelope
        voice = np.zeros(int((t + 1) * SR))
        for st, a in self.voice_tracks:
            i = int(st * SR); voice[i:i + len(a)] += a
        self.voice = voice
        hop = SR // FPS
        env = np.array([np.sqrt(np.mean(voice[i * hop:(i + 1) * hop] ** 2)) for i in range(self.nframes)])
        env = env / (np.percentile(env[env > 0.01], 90) + 1e-9) if (env > 0.01).any() else env
        jitter = 0.75 + 0.25 * np.abs(np.sin(np.arange(self.nframes) * 1.7))
        self.env = np.clip(env * jitter, 0, 1)
        self.narrator = Narrator(self.env)

    def mix_audio(self):
        n = int(self.total * SR) + SR
        out = np.zeros(n)
        out[: len(self.voice)] += self.voice[:n] * 1.0
        m = music(self.total) * 0.14
        out[: len(m)] += m
        rng = np.random.default_rng(3)
        def add(name, at, gain=1.0):
            a = sfx(name, rng) * gain; i = int(at * SR); seg = out[i:i + len(a)]; seg += a[: len(seg)]
        for k, s in enumerate(self.segs):
            if k > 0 and s.get("whoosh", True):
                add("whoosh", s["start"] - 0.12, 0.7)
            for at, name, *g in s.get("sfx", []):
                add(name, s["start"] + word_at(s, at), g[0] if g else 1.0)
        out = out[: int(self.total * SR)]
        out = out / max(1.0, np.abs(out).max() / 0.95)
        import soundfile as sf
        p = os.path.join(self.out_dir, "mix.wav"); sf.write(p, out, SR); return p

    def seg_at(self, gt):
        for s in self.segs:
            if gt < s["start"] + s["dur"]:
                return s
        return self.segs[-1]

    def frame(self, fi):
        gt = fi / FPS
        s = self.seg_at(gt); t = gt - s["start"]
        img = background(gt, self.accent)
        c = Ctx(img, t, s["dur"], gt, fi); c.seg = s
        # header pill
        if s.get("header", True):
            card(img, W / 2, 132, 330, 74, fill=self.accent, r=37, shadow=False)
            c.text(self.tag, 38, (25, 15, 15), W / 2, 132, weight="black")
        s["scene"](c)
        # transition wipe
        if s is not self.segs[0] and t < 0.22:
            k = t / 0.22
            x = int(lerp(-200, W + 200, k))
            c.d.polygon([(x - 260, 0), (x + 120, 0), (x - 60, H), (x - 440, H)], fill=self.accent)
        # narrator
        mode = s.get("narr", c.narr) if c.narr == "corner" else c.narr
        if mode != "hide":
            spr = self.narrator.sprite(fi, gt, c.wave, c.hype)
            bob = 6 * math.sin(gt * 3) + 10 * self.env[min(fi, len(self.env) - 1)]
            if mode == "big":
                place(img, spr, W / 2, 1560 - bob, 1.25, rot=2 * math.sin(gt * 1.5))
            else:
                place(img, spr, 230, 1720 - bob, 0.82, rot=2 * math.sin(gt * 1.5))
        if c.captions and s.get("captions", True):
            draw_captions(img, self.chunks, gt, s.get("cap_y", 1265))
        # progress bar
        c.d.rectangle((0, 0, int(W * gt / self.total), 12), fill=self.accent)
        # post fx
        if c.zoom != 1.0:
            z = c.zoom; nw, nh = int(W * z), int(H * z)
            big = img.resize((nw, nh), Image.BILINEAR)
            img = big.crop(((nw - W) // 2, (nh - H) // 2, (nw - W) // 2 + W, (nh - H) // 2 + H))
        if c.shake > 0:
            rnd = random.Random(fi)
            dx, dy = int(rnd.uniform(-1, 1) * c.shake), int(rnd.uniform(-1, 1) * c.shake)
            sh = Image.new("RGB", (W, H), BG1); sh.paste(img, (dx, dy)); img = sh
        if c.flash > 0:
            img = Image.blend(img, Image.new("RGB", (W, H), WHITE), clamp(c.flash) * 0.85)
        return img

    def _render_chunk(self, a, b, path):
        p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
                              "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264",
                              "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", path],
                             stdin=subprocess.PIPE)
        for fi in range(a, b):
            p.stdin.write(self.frame(fi).tobytes())
        p.stdin.close(); p.wait()

    def stills(self, times):
        for tt in times:
            self.frame(int(tt * FPS)).save(os.path.join(self.out_dir, f"_still_{tt}.png"))

    def render(self, workers=4):
        audio = self.mix_audio()
        n = self.nframes; step = math.ceil(n / workers); procs = []; parts = []
        for k in range(workers):
            a, b = k * step, min(n, (k + 1) * step)
            path = os.path.join(self.out_dir, f"_part{k}.mp4"); parts.append(path)
            pr = Process(target=self._render_chunk, args=(a, b, path)); pr.start(); procs.append(pr)
        for pr in procs: pr.join()
        lst = os.path.join(self.out_dir, "_parts.txt")
        open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
        out = os.path.join(self.out_dir, f"{self.name}.mp4")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-i", audio,
                        "-c:v", "copy", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest",
                        "-movflags", "+faststart", out], check=True)
        for p in parts: os.remove(p)
        os.remove(lst)
        return out


def main(video):
    video.prepare()
    print(video.name, "total", round(video.total, 2), [round(s["start"], 2) for s in video.segs])
    if len(sys.argv) > 1 and sys.argv[1] == "stills":
        video.stills([float(x) for x in sys.argv[2:]])
    elif len(sys.argv) > 1 and sys.argv[1] == "prep":
        pass
    else:
        print("done:", video.render())
