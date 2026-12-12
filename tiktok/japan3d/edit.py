"""Assemble 'how japan must feel like:' following STYLE_country_feel_ps2.md exactly.

frames/s0..s6 (24 fps, 720x1280) -> hard cuts -> title on shot 1 -> watermark -> freeze+darken
outro with colour-cycling logo -> music (stops 10.8 s) + logo sting -> loudnorm.
"""
import os, sys, glob, math, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "retro"))
from retro import logo_icon  # the </> badge used on every notacoder.ai video

W, H, FPS, SR = 720, 1280, 24, 44100
TITLE = "how japan must feel like:"
HANDLE = "@NOTACODER.AI"
OUTRO = 4.0
PIX = ImageFont.truetype(os.path.join(HERE, "fonts", "PixelifySans.ttf"), 40)
BOLD = ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-Bold.otf", 13)
BOLD_BIG = ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-Bold.otf", 24)

FRAMES = os.environ.get("FRAMES_DIR", os.path.join(HERE, "frames"))
shots = [sorted(glob.glob(os.path.join(FRAMES, f"s{i}", "f*.png"))) for i in range(7)]
frames = [p for s in shots for p in s]
cuts = np.cumsum([len(s) for s in shots])            # frame index where each shot ends
N_FOOT = len(frames); N_OUT = int(OUTRO * FPS)
print("footage frames", N_FOOT, "cuts at", [round(c / FPS, 3) for c in cuts])


def title(img):
    d = ImageDraw.Draw(img)
    d.text((W // 2, 170), TITLE, font=PIX, fill="white", anchor="mm", stroke_width=3, stroke_fill="black")


def badge(px, col):
    m = logo_icon(1)
    m = m.resize((px, int(px * m.height / m.width)), Image.NEAREST)
    return m, Image.new("RGB", m.size, col)


def watermark(img, fi):
    # top-right like the original; jumps to mid-left for ~0.5 s during the last shot (anti-crop)
    left = cuts[5] + 8 <= fi < cuts[5] + 20
    cx, cy = (95, 470) if left else (630, 160)
    m, solid = badge(40, (255, 255, 255))
    a = m.point(lambda v: int(v * 0.85))
    img.paste(Image.new("RGB", m.size, (0, 0, 0)), (cx - m.width // 2 + 1, cy - m.height // 2 + 1), a.point(lambda v: v // 3))
    img.paste(solid, (cx - m.width // 2, cy - m.height // 2), a)
    d = ImageDraw.Draw(img)
    d.text((cx, cy + 26), HANDLE, font=BOLD, fill=(255, 255, 255), anchor="mm", stroke_width=1, stroke_fill=(40, 40, 40))


def outro(base, k, t):
    dark = Image.blend(base, Image.new("RGB", (W, H), (0, 0, 0)), 0.75 * min(1, k / 0.2))
    # logo colour cycle: orange -> pink -> purple gradient feel -> settles to white (like an animated story sticker)
    phases = [(0.0, (255, 140, 60)), (0.8, (255, 80, 140)), (1.6, (170, 90, 255)), (2.4, (255, 190, 120)), (3.0, (255, 255, 255))]
    col = phases[-1][1]
    for (t0, c0), (t1, c1) in zip(phases, phases[1:]):
        if t0 <= t < t1:
            u = (t - t0) / (t1 - t0); col = tuple(int(a + (b - a) * u) for a, b in zip(c0, c1)); break
    s = 1.0 + 0.12 * max(0, 1 - t / 0.25) if t < 0.25 else 1.0
    m, solid = badge(int(96 * s), col)
    dark.paste(solid, (W // 2 - m.width // 2, 460 - m.height // 2), m)
    ImageDraw.Draw(dark).text((W // 2, 530), HANDLE, font=BOLD_BIG, fill="white", anchor="mm")
    return dark


# ------------------------------------------------------------------ music: J-pop / matsuri festival groove
def ks(freq, dur, bright=0.5, seed=0):
    """Karplus-Strong pluck (koto/shamisen-ish)."""
    n = int(dur * SR); p = max(2, int(SR / freq))
    buf = np.random.default_rng(seed).uniform(-1, 1, p)
    out = np.empty(n); decay = 0.993 + 0.005 * bright
    for i in range(n):
        j = i % p
        out[i] = buf[j]
        buf[j] = 0.5 * (buf[j] + buf[(j + 1) % p]) * decay
    return out * np.linspace(1, 0.3, n)


def midi(n): return 440 * 2 ** ((n - 69) / 12)


def add(buf, at, a, g=1.0):
    i = int(at * SR); seg = buf[i:i + len(a)]; seg += a[: len(seg)] * g


def tt(d): return np.arange(int(d * SR)) / SR


def music():
    dur = 10.8; bpm = 128; beat = 60 / bpm
    buf = np.zeros(int(14 * SR))
    rng = np.random.default_rng(4)
    prog = [(62, 66, 69, 73), (59, 62, 66, 69), (55, 59, 62, 66), (57, 61, 64, 67)]  # Dmaj7 Bm7 Gmaj7 A7 (city-pop)
    yo = [62, 64, 67, 69, 71, 74, 76, 79]                                            # D yo/major pentatonic
    melody = [5, 4, 3, 4, 2, 3, 1, 2, 3, 5, 6, 5, 4, 3, 2, 3]
    nbar = int(dur / (4 * beat)) + 1
    for b in range(nbar):
        s0 = b * 4 * beat; ch = prog[b % 4]
        t = tt(4 * beat)
        pad = sum(np.sin(2 * np.pi * midi(n) * t) + 0.25 * np.sign(np.sin(2 * np.pi * midi(n) * t)) for n in ch) * 0.025 * np.minimum(1, t * 8)
        add(buf, s0, pad)
        for k in range(8):                                   # syncopated bass
            if k in (0, 3, 4, 6):
                bt = tt(beat * 0.45); add(buf, s0 + k * beat / 2, np.sin(2 * np.pi * midi(ch[0] - 24) * bt) * np.exp(-bt * 5) * 0.5)
        for k in range(8):                                   # koto melody 8ths
            n = yo[melody[(b * 8 + k) % 16]] + (12 if b % 2 else 0)
            add(buf, s0 + k * beat / 2, ks(midi(n), 0.45, 0.6, b * 8 + k), 0.32)
        for k in range(16):                                  # drums
            at = s0 + k * beat / 4
            if k % 4 == 0:
                kt = tt(0.25); add(buf, at, np.sin(2 * np.pi * np.cumsum(140 * np.exp(-kt * 28) + 48) / SR) * np.exp(-kt * 10), 0.9)
            if k in (4, 12):
                add(buf, at, rng.uniform(-1, 1, int(0.15 * SR)) * np.exp(-tt(0.15) * 22), 0.45)
            if k % 2 == 1:
                hh = rng.uniform(-1, 1, int(0.03 * SR)); hh = np.diff(hh, prepend=0); add(buf, at, hh * np.exp(-tt(0.03) * 100), 0.18)
    for c in cuts[:-1]:                                      # taiko hit on every cut
        at = c / FPS; kt = tt(0.6)
        taiko = np.sin(2 * np.pi * np.cumsum(95 * np.exp(-kt * 6) + 55) / SR) * np.exp(-kt * 5) + rng.uniform(-1, 1, len(kt)) * np.exp(-kt * 40) * 0.3
        add(buf, at - 0.01, taiko, 0.9)
    buf[int(dur * SR):] = 0                                  # hard stop like the original
    # logo sting at 11.3 s: rising whoosh + pop + shimmer tail
    st = 11.05; wt = tt(0.3)
    whoosh = rng.uniform(-1, 1, len(wt)) * (wt / 0.3) ** 2
    whoosh = np.convolve(whoosh, np.ones(8) / 8, mode="same")
    add(buf, st, whoosh, 0.6)
    pt = tt(0.9)
    pop = np.sin(2 * np.pi * np.cumsum(np.linspace(900, 500, len(pt))) / SR) * np.exp(-pt * 30) * 0.8
    shimmer = sum(np.sin(2 * np.pi * f * pt) for f in (1568, 2093, 2637)) * np.exp(-pt * 4) * 0.12
    add(buf, st + 0.3, pop + shimmer)
    total = (N_FOOT + N_OUT) / FPS
    out = buf[: int(total * SR)]
    return out / np.abs(out).max() * 0.95


def main():
    import soundfile as sf
    out_dir = os.path.join(HERE, "out"); os.makedirs(out_dir, exist_ok=True)
    wav = os.path.join(out_dir, "_music.wav")
    if os.environ.get("MUSIC_WAV"):          # pre-rendered soundfont track (music.py), trimmed to the video length
        a, sr = sf.read(os.environ["MUSIC_WAV"]); n = int((N_FOOT + N_OUT) / FPS * sr); a = a[:n]
        fade = int(0.4 * sr); a[-fade:] *= np.linspace(1, 0, fade)[:, None] if a.ndim == 2 else np.linspace(1, 0, fade)
        sf.write(wav, a, sr)
    else:
        sf.write(wav, music(), SR)
    mp4 = os.path.join(out_dir, os.environ.get("OUT_NAME", "how_japan_must_feel_like.mp4"))
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                          "-i", wav, "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p",
                          "-af", "loudnorm=I=-13:TP=-1.0:LRA=9", "-c:a", "aac", "-b:a", "192k", "-ar", "44100", "-shortest",
                          "-movflags", "+faststart", "-metadata", "title=how japan must feel like", "-metadata", "artist=notacoder.ai",
                          "-metadata", "copyright=(c) notacoder.ai - original animation, do not repost", mp4], stdin=subprocess.PIPE)
    last = None
    for fi, path in enumerate(frames):
        img = Image.open(path).convert("RGB")
        last = img.copy()
        if fi < cuts[0]: title(img)
        watermark(img, fi)
        p.stdin.write(img.tobytes())
    for k in range(N_OUT):
        p.stdin.write(outro(last, k / FPS, k / FPS).tobytes())
    p.stdin.close(); p.wait(); os.remove(wav)
    print("done:", mp4)


if __name__ == "__main__":
    main()
